/* ============================================================
   v44 地表去程序化 · 面工 lane（P0-03a）
   仅 ART_KEY==='forge' 的地面烘焙改走本段；旧画风(gilded/steel)与 2D 回退仍走 v43 原路径。
   纯视觉：全部为整数 hash / 周期 value-noise 的自有确定性噪声，不调用 grnd()/rnd()/_grnd()/Math.random()，
   不读写玩法状态；只改「地面烘焙贴图 + 平铺细节贴图」两张既有画布（不新增纹理通道、draw call、shader）。
   ============================================================ */
function _surfHash2(ix, iy, salt){
  let h = Math.imul(ix | 0, 0x27d4eb2d) ^ Math.imul(iy | 0, 0x165667b1) ^ Math.imul(salt | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function _surfNoise(x, y, salt){
  const ix = Math.floor(x), iy = Math.floor(y), fx0 = x - ix, fy0 = y - iy;
  const fx = fx0 * fx0 * (3 - 2 * fx0), fy = fy0 * fy0 * (3 - 2 * fy0);
  const a = _surfHash2(ix, iy, salt), b = _surfHash2(ix + 1, iy, salt), c = _surfHash2(ix, iy + 1, salt), d = _surfHash2(ix + 1, iy + 1, salt);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function _surfFbm(x, y, oct, salt, gain){
  let s = 0, amp = 0.5, norm = 0, fx = x, fy = y;
  const g = gain || 0.5;
  for(let o = 0; o < oct; o++){
    s += amp * _surfNoise(fx, fy, salt + o * 131);
    norm += amp; fx = fx * 2.03 + 17.13; fy = fy * 1.97 - 9.41; amp *= g;
  }
  return s / norm;
}
/* 周期 value noise（平铺 detail 512² 无缝；px/py 为格数） */
function _surfPNoise(x, y, px, py, salt){
  const ix = Math.floor(x), iy = Math.floor(y), fx0 = x - ix, fy0 = y - iy;
  const fx = fx0 * fx0 * (3 - 2 * fx0), fy = fy0 * fy0 * (3 - 2 * fy0);
  const x0 = ((ix % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((iy % py) + py) % py, y1 = (y0 + 1) % py;
  const a = _surfHash2(x0, y0, salt), b = _surfHash2(x1, y0, salt), c = _surfHash2(x0, y1, salt), d = _surfHash2(x1, y1, salt);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function _surfMix3(a, b, t){ return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function _surfClamp01(v){ return v < 0 ? 0 : (v > 1 ? 1 : v); }
function _surfSmooth(a, b, v){ const t = _surfClamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); }
/* 软边椭圆色斑（径向渐变；中心色 a0，midPos 处 aMid，边缘 0） */
function _surfSoftBlob(g, x, y, rx, ry, rot, rgb, a0, aMid, midPos){
  if(!(rx > 0) || !(ry > 0)) return;
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, 'rgba(' + rgb + ',' + a0.toFixed(4) + ')');
  gr.addColorStop(midPos || 0.55, 'rgba(' + rgb + ',' + aMid.toFixed(4) + ')');
  gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
  g.restore();
}
/* 两端渐隐的软笔触（擦痕/细丝；不做高频点状噪声） */
function _surfSoftStroke(g, x0, y0, x1, y1, bend, rgb, a, width){
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, 'rgba(' + rgb + ',0)');
  gr.addColorStop(0.25, 'rgba(' + rgb + ',' + (a * 0.65).toFixed(4) + ')');
  gr.addColorStop(0.6, 'rgba(' + rgb + ',' + a.toFixed(4) + ')');
  gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.save(); g.lineCap = 'round'; g.strokeStyle = gr; g.lineWidth = width;
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) * 0.5 + bend, (y0 + y1) * 0.5 + bend * 0.4, x1, y1); g.stroke(); g.restore();
}
/* 熔炉(1) / 荒野(0) 宏观地面基底：非对齐、连续、有方向的大块磨损（替代 floorCells 整格方斑）。
   2px 步长采样 → 双线性放大；平均明度贴近 v43 底色 token 派生值（不靠全局曝光补偿）。 */
function surfFloorForgeBase(g, th, theme){
  if(ART_KEY !== 'forge' || theme < 0 || theme > 4) return false;   // v3：五主题统一去棋盘
  const B = hexRgb(th.base), C = hexRgb(th.cell);
  // v2 性能：宏观场特征尺度 ≥17px，4px 步长采样后双线性放大在观感上等价（相位/形态不变，只省采样点）
  const ST = 4, cw = Math.ceil(W / ST), ch = Math.ceil(H / ST);
  const oc = document.createElement('canvas'); oc.width = cw; oc.height = ch;
  const og = oc.getContext('2d'), oid = og.createImageData(cw, ch), od = oid.data;
  const wild = theme === 0;
  /* 色阶（全部由主题 base/cell token 派生） */
  let L, D;
  if(wild){ L = _surfMix3(B, C, 0.62); D = [B[0] * 0.79, B[1] * 0.80, B[2] * 0.80]; }
  else if(theme === 1){ L = _surfMix3(B, C, 0.74); D = [B[0] * 0.62 + 1, B[1] * 0.64 + 1, B[2] * 0.65 + 1]; }
  else if(theme === 2){ L = _surfMix3(B, C, 0.60); L = [L[0] * 0.94, L[1] * 1.035, L[2] * 0.96]; D = [B[0] * 0.52 + 1, B[1] * 0.68, B[2] * 0.72]; }   // 泥沼：苔绿浅滩岛 / 深青湿陷
  else if(theme === 3){ L = _surfMix3(B, C, 0.82); L = [L[0] * 0.97, L[1] * 0.99, L[2] * 1.0]; D = [B[0] * 0.62 + 1.5, B[1] * 0.62 + 1.5, B[2] * 0.65 + 1.5]; }   // v4 废墟：抬底值/灰尘浅岛更亮；烧蚀暗岛收敛（保持棕灰底，不改全局曝光）
  else { L = _surfMix3(B, C, 0.72); D = [B[0] * 0.70, B[1] * 0.70, B[2] * 0.72]; }   // 砂岩：风磨沙脊浅岛 / 背风暗槽
  for(let cy = 0; cy < ch; cy++){
    const py = (cy + 0.5) * ST;
    for(let cx = 0; cx < cw; cx++){
      const px = (cx + 0.5) * ST;
      let wear, dark, drift, col;
      if(theme === 1){
        /* 熔炉：铸造车间旧钢板/炉前地坪——沿主搬运方向拉长的磨亮岛 + 烟炱/冷却暗岛，5–9 格尺度，域扭曲破规则 */
        const wa = _surfFbm(px * 0.0042 + 3.1, py * 0.0043 - 1.7, 2, 101);
        const wx = px + (wa - 0.5) * 132, wy = py + (wa - 0.5) * 98;
        drift = _surfFbm(px * 0.0031 + 9.2, py * 0.0027 + 4.4, 2, 211);            // ~320px 大尺度色温漂移
        wear = _surfFbm(wx * 0.0072 + 5.3, wy * 0.0046 - 2.1, 3, 331, 0.52);         // x 向拉长 ~139×217px
        dark = _surfFbm(wx * 0.0061 - 7.7 + (drift - 0.5) * 0.9, wy * 0.0083 + 1.1, 3, 443, 0.5);
        col = B;
        // 可读性地基：出生位/玩家常驻视野下缘的「炉前工位」保持较暗低对比——磨亮岛在该区域被柔和抑制（非对称、噪声破边，不是暗角/黑圈）
        const _adx = (px - W * 0.5) / (W * 0.167), _ady = (py - H * 0.916) / (H * 0.185);
        const _an = _surfNoise(px * 0.0125 + 31.7, py * 0.0115 - 8.9, 97) - 0.5;
        const apron = 1 - _surfSmooth(0.92, 1.72, Math.sqrt(_adx * _adx + _ady * _ady) + _an * 0.55);
        // 炉前工位之外：磨亮岛 + 一层次级氧化浅膜（随大尺度漂移呼吸，避免大面死黑/均匀）
        const island = 0.96 * _surfSmooth(0.49, 0.75, wear + (drift - 0.5) * 0.24) * (1 - 0.72 * apron);
        const film = (1 - apron) * (0.19 + 0.33 * _surfSmooth(0.34, 0.74, drift + (wear - 0.5) * 0.18));
        col = _surfMix3(col, L, Math.min(1, island + film));
        col = _surfMix3(col, D, 0.84 * _surfSmooth(0.46, 0.74, dark + (drift - 0.5) * 0.20));
        // 极轻的冷暖漂移：磨亮处偏冷青、沉积处偏暖灰
        const dshift = (drift - 0.5);
        col[0] += dshift * 2.6 - 0.2; col[1] += dshift * 1.2; col[2] += dshift * 0.4;
      } else if(wild){
        /* 荒野：冷灰旧混凝土地坪——顺同一主风向（约 -12°）的宽缓风磨带 + 不规则暗湿/积尘岛；冷灰底保持安静 */
        const wa = _surfFbm(px * 0.0036 + 13.7, py * 0.0039 - 5.1, 2, 511);
        const wx = px + (wa - 0.5) * 118, wy = py + (wa - 0.5) * 86;
        const ax = wx * 0.976 + wy * 0.219, ay = -wx * 0.219 + wy * 0.976;
        drift = _surfFbm(px * 0.0025 + 2.3, py * 0.0031 + 8.6, 2, 523);
        wear = _surfFbm(ax * 0.0050 + 4.7, ay * 0.0100 - 3.3, 3, 547, 0.5);
        dark = _surfFbm(wx * 0.0064 - 6.1, wy * 0.0060 + 2.9, 3, 557, 0.5);
        col = B;
        // 可读性地基：玩家出生位/常驻下缘视域进一步收掉风磨亮带（柔和大范围、噪声破边；不提亮、不是暗角）
        const _wdx = (px - W * 0.5) / (W * 0.167), _wdy = (py - H * 0.916) / (H * 0.185);
        const _wn = _surfNoise(px * 0.0125 + 71.3, py * 0.0115 + 19.1, 397) - 0.5;
        const wApron = 1 - _surfSmooth(0.80, 1.62, Math.sqrt(_wdx * _wdx + _wdy * _wdy) + _wn * 0.55);
        col = _surfMix3(col, L, 0.62 * _surfSmooth(0.49, 0.76, wear + (drift - 0.5) * 0.24) * (1 - 0.42 * wApron));
        col = _surfMix3(col, D, 0.72 * _surfSmooth(0.48, 0.75, dark + (drift - 0.5) * 0.22));
        col = _surfMix3(col, D, 0.32 * wApron);   // 工位下缘略偏冷湿暗（柔和过渡，压低琥珀主体的邻域底噪）
        const dshift = (drift - 0.5);
        col[0] += dshift * 1.8; col[1] += dshift * 1.0; col[2] += dshift * 0.2;
      } else if(theme === 2){
        /* 泥沼：湿泥苔原——柔和深色湿陷 + 低饱和苔绿/腐殖浅滩，形状不规则不落格 */
        const wa = _surfFbm(px * 0.0038 + 23.1, py * 0.0041 - 7.7, 2, 601);
        const wx = px + (wa - 0.5) * 134, wy = py + (wa - 0.5) * 100;
        drift = _surfFbm(px * 0.0027 + 3.3, py * 0.0033 + 1.1, 2, 611);
        wear = _surfFbm(wx * 0.0050 - 8.2, wy * 0.0078 + 3.6, 3, 641, 0.5);    // 苔绿浅滩/腐殖岛
        dark = _surfFbm(wx * 0.0062 + 4.4, wy * 0.0055 - 2.2, 3, 631, 0.5);    // 深青湿陷
        const adx = (px - W * 0.5) / (W * 0.167), ady = (py - H * 0.916) / (H * 0.185);
        const an = _surfNoise(px * 0.0125 + 41.3, py * 0.0115 + 9.7, 463) - 0.5;
        const ap = 1 - _surfSmooth(0.82, 1.64, Math.sqrt(adx * adx + ady * ady) + an * 0.55);
        col = B;
        col = _surfMix3(col, L, 0.62 * _surfSmooth(0.49, 0.76, wear + (drift - 0.5) * 0.24) * (1 - 0.30 * ap));
        col = _surfMix3(col, D, 0.80 * _surfSmooth(0.47, 0.75, dark + (drift - 0.5) * 0.22));
        col = _surfMix3(col, D, 0.14 * ap);
        const ds = drift - 0.5; col[0] += ds * 1.2; col[1] += ds * 2.2; col[2] += ds * 0.6;
      } else if(theme === 3){
        /* 废墟：旧混凝土地坪——棕灰底保持，灰尘/残渣浅岛 + 烧蚀暗岛，低饱和不刷冷灰 */
        const wa = _surfFbm(px * 0.0040 + 31.1, py * 0.0044 - 2.3, 2, 701);
        const wx = px + (wa - 0.5) * 128, wy = py + (wa - 0.5) * 96;
        drift = _surfFbm(px * 0.0029 + 6.1, py * 0.0034 + 9.2, 2, 711);
        wear = _surfFbm(wx * 0.0052 + 2.2, wy * 0.0072 - 5.1, 3, 731, 0.5);    // 灰尘/碎屑沉积浅岛
        dark = _surfFbm(wx * 0.0058 - 9.4, wy * 0.0050 + 4.4, 3, 741, 0.5);    // 烧蚀/焦黑暗岛
        const adx = (px - W * 0.5) / (W * 0.167), ady = (py - H * 0.916) / (H * 0.185);
        const an = _surfNoise(px * 0.0125 - 17.3, py * 0.0115 + 27.9, 467) - 0.5;
        const ap = 1 - _surfSmooth(0.82, 1.64, Math.sqrt(adx * adx + ady * ady) + an * 0.55);
        // v4：仅废墟地面材质底值/局部低频层次——全幅底色由 B 向灰尘浅色 L 抬 0.34（含工位），湿暗/烧蚀暗岛减权；不再大片压黑
        col = _surfMix3(B, L, 0.14 + (drift - 0.5) * 0.10);
        col = _surfMix3(col, L, 0.68 * _surfSmooth(0.48, 0.76, wear + (drift - 0.5) * 0.24) * (1 - 0.16 * ap));
        col = _surfMix3(col, D, 0.64 * _surfSmooth(0.49, 0.77, dark + (drift - 0.5) * 0.22));
        col = _surfMix3(col, D, 0.09 * ap);
        const ds = drift - 0.5; col[0] += ds * 2.0; col[1] += ds * 1.5; col[2] += ds * 0.6;
      } else {
        /* 砂岩：风成沙坪——顺主风向（约 +21°）的细长风蚀纹/沙脊亮带 + 背风暗槽，低对比连续 */
        const wa = _surfFbm(px * 0.0034 + 11.1, py * 0.0037 - 4.4, 2, 801);
        const wx = px + (wa - 0.5) * 112, wy = py + (wa - 0.5) * 84;
        const ax = wx * 0.933 + wy * 0.359, ay = -wx * 0.359 + wy * 0.933;
        drift = _surfFbm(px * 0.0024 + 7.7, py * 0.0030 + 3.1, 2, 811);
        wear = _surfFbm(ax * 0.0038 + 1.2, ay * 0.0170 - 4.6, 3, 831, 0.55);   // 顺风长脊
        dark = _surfFbm(ax * 0.0048 - 3.3, ay * 0.0130 + 7.9, 3, 841, 0.5);    // 背风槽/暗纹
        const adx = (px - W * 0.5) / (W * 0.167), ady = (py - H * 0.916) / (H * 0.185);
        const an = _surfNoise(px * 0.0125 + 5.9, py * 0.0115 + 43.3, 471) - 0.5;
        const ap = 1 - _surfSmooth(0.82, 1.64, Math.sqrt(adx * adx + ady * ady) + an * 0.55);
        col = B;
        col = _surfMix3(col, L, 0.72 * _surfSmooth(0.45, 0.73, wear + (drift - 0.5) * 0.26) * (1 - 0.32 * ap));
        col = _surfMix3(col, D, 0.66 * _surfSmooth(0.48, 0.75, dark + (drift - 0.5) * 0.22));
        col = _surfMix3(col, D, 0.14 * ap);
        const ds = drift - 0.5; col[0] += ds * 2.2; col[1] += ds * 1.4; col[2] += ds * 0.5;
      }
      const o = (cy * cw + cx) * 4;
      od[o] = col[0] < 0 ? 0 : (col[0] > 255 ? 255 : Math.round(col[0]));
      od[o + 1] = col[1] < 0 ? 0 : (col[1] > 255 ? 255 : Math.round(col[1]));
      od[o + 2] = col[2] < 0 ? 0 : (col[2] > 255 ? 255 : Math.round(col[2]));
      od[o + 3] = 255;
    }
  }
  og.putImageData(oid, 0, 0);
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(oc, 0, 0, cw, ch, 0, 0, cw * ST, ch * ST);
  g.restore();
  if(wild) surfFloorWildsStains(g, B, C); else if(theme === 1) surfFloorFurnaceStains(g, B, C); else surfFloorOtherStains(g, B, C, theme);
  return true;
}
/* 熔炉主题污渍：烟熏晕 / 低反光油渍 / 锈渣炉灰沉积 / 顺向擦痕 / 少数接缝的偶发暗红热痕(α≤0.10) */
function surfFloorFurnaceStains(g, B, C){
  // 1) 烟熏晕：多瓣软晕，暖炭色，低 α，边缘自然消散
  for(let i = 0; i < 15; i++){
    const cx = _ar(i * 9.17 + 401.3) * W, cy = _ar(i * 9.17 + 402.9) * H;
    const main = 54 + _ar(i * 9.17 + 403.7) * 92, rot = _ar(i * 11.3 + 404.1) * TAU;
    const lobes = 3 + Math.floor(_ar(i * 11.3 + 405.3) * 3);
    const baseA = 0.052 + _ar(i * 11.3 + 406.9) * 0.052;
    for(let k = 0; k < lobes; k++){
      const t = k === 0 ? 0 : (_ar(i * 23.1 + k * 7.7 + 411.1) - 0.5) * 1.7;
      const off = k === 0 ? 0 : main * (0.32 + _ar(i * 23.1 + k * 5.3 + 412.7) * 0.55);
      const ang = rot + (k ? (_ar(i * 23.1 + k * 3.1 + 413.3) - 0.5) * 2.4 : 0);
      const rx = main * (k === 0 ? 1 : 0.45 + _ar(i * 23.1 + k * 8.9 + 414.7) * 0.38);
      const ry = rx * (0.58 + _ar(i * 23.1 + k * 4.1 + 415.9) * 0.34);
      _surfSoftBlob(g, cx + Math.cos(rot) * t * main * 0.95 + Math.cos(ang) * off, cy + Math.sin(rot) * t * main * 0.55 + Math.sin(ang) * off, rx, ry, rot + (_ar(i * 23.1 + k * 2.7 + 416.3) - 0.5) * 0.9, '11,11,10', baseA * (k === 0 ? 1 : 0.62), baseA * (k === 0 ? 0.5 : 0.3), 0.5);
    }
  }
  // 2) 低反光油渍：顺主方向拉长的深色多瓣斑，中心更实；仅极淡冷色油膜反光，不做亮点
  for(let i = 0; i < 8; i++){
    const cx = _ar(i * 13.71 + 431.3) * W, cy = _ar(i * 13.71 + 433.9) * H;
    const rx = 20 + _ar(i * 13.71 + 435.7) * 30, stretch = 1.5 + _ar(i * 13.71 + 437.1) * 1.1;
    const rot = -0.16 + (_ar(i * 13.71 + 438.3) - 0.5) * 0.7;
    const a0 = 0.15 + _ar(i * 13.71 + 439.9) * 0.12;
    const lobes = 4 + Math.floor(_ar(i * 13.71 + 441.7) * 3);
    for(let k = 0; k < lobes; k++){
      const t = (k / (lobes - 1) - 0.5) * 1.55;
      const ox = Math.cos(rot) * t * rx * stretch + (_ar(i * 29.3 + k * 3.1 + 451.1) - 0.5) * rx * 0.5;
      const oy = Math.sin(rot) * t * rx * stretch + (_ar(i * 29.3 + k * 5.7 + 452.9) - 0.5) * rx * 0.42;
      const rr = rx * (0.62 + _ar(i * 29.3 + k * 7.1 + 453.7) * 0.42) * (1 - Math.abs(t) * 0.35);
      _surfSoftBlob(g, cx + ox, cy + oy, rr, rr * (0.55 + _ar(i * 29.3 + k * 2.3 + 455.1) * 0.25), rot + (_ar(i * 29.3 + k * 6.1 + 456.3) - 0.5) * 0.7, '7,11,13', a0 * (k === 0 || k === lobes - 1 ? 0.75 : 1), a0 * 0.52, 0.62);
    }
    _surfSoftBlob(g, cx - rx * 0.25, cy - rx * 0.18, rx * 0.9, rx * 0.36, rot, '118,148,156', 0.045, 0.018, 0.55);
  }
  // 3) 锈渣/炉灰沉积：很淡的暖褐尘晕，小面积
  for(let i = 0; i < 12; i++){
    const cx = _ar(i * 7.91 + 471.3) * W, cy = _ar(i * 7.91 + 473.1) * H;
    const rx = 26 + _ar(i * 7.91 + 475.7) * 52, rot = -0.3 + (_ar(i * 7.91 + 477.9) - 0.5) * 1.5;
    const rgb = _ar(i * 7.91 + 478.7) > 0.45 ? '112,70,46' : '96,60,42';
    const a0 = 0.035 + _ar(i * 7.91 + 479.3) * 0.04;
    for(let k = 0; k < 3; k++){
      _surfSoftBlob(g, cx + (_ar(i * 17.7 + k * 3.3 + 481.1) - 0.5) * rx * 1.3, cy + (_ar(i * 17.7 + k * 4.9 + 483.7) - 0.5) * rx * 0.6, rx * (0.5 + _ar(i * 17.7 + k * 6.1 + 485.3) * 0.45), rx * (0.25 + _ar(i * 17.7 + k * 8.3 + 487.9) * 0.22), rot, rgb, a0 * (k === 0 ? 1 : 0.7), a0 * 0.42, 0.55);
    }
  }
  // 4) 磨擦/划痕：顺主方向的稀疏长擦痕（低对比冷灰亮痕与暗擦痕，两端渐隐）
  for(let i = 0; i < 30; i++){
    const x0 = _ar(i * 5.71 + 501.1) * W, y0 = _ar(i * 5.71 + 503.3) * H;
    const len = 26 + _ar(i * 5.71 + 505.7) * 120, ang = -0.18 + (_ar(i * 5.71 + 507.1) - 0.5) * 0.5;
    const light = _ar(i * 5.71 + 511.7) > 0.42;
    const a = light ? 0.04 + _ar(i * 5.71 + 513.1) * 0.045 : 0.045 + _ar(i * 5.71 + 514.9) * 0.05;
    _surfSoftStroke(g, x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len, (_ar(i * 5.71 + 509.3) - 0.5) * len * 0.16, light ? '150,178,180' : '7,10,12', a, 0.8 + _ar(i * 5.71 + 515.3) * 1.6);
  }
  // 5) 偶发暗红热痕：只在少数接缝的局部区段（峰值 α≤0.095，渐变收尾；不再整排/整列亮线）
  const heat = (x0, y0, x1, y1, a, wdt) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, 'rgba(236,98,44,0)'); gr.addColorStop(0.22, 'rgba(236,98,44,' + (a * 0.55).toFixed(4) + ')'); gr.addColorStop(0.5, 'rgba(240,104,46,' + a.toFixed(4) + ')'); gr.addColorStop(0.78, 'rgba(236,98,44,' + (a * 0.5).toFixed(4) + ')'); gr.addColorStop(1, 'rgba(236,98,44,0)');
    g.strokeStyle = gr; g.lineWidth = wdt; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  for(let i = 0; i < 4; i++){
    const gx = 3 + Math.floor(_ar(i * 6.13 + 601.7) * (GW - 6));
    const L2 = 64 + _ar(i * 6.13 + 603.9) * 132, y0 = _ar(i * 6.13 + 605.3) * (H - L2), x = gx * T + 0.5;
    const a = 0.05 + _ar(i * 6.13 + 607.1) * 0.045;
    heat(x, y0, x, y0 + L2, a * 0.32, 3.2);
    heat(x, y0, x, y0 + L2, a, 1.05);
  }
  for(let i = 0; i < 2; i++){
    const gy = 3 + Math.floor(_ar(i * 5.37 + 611.3) * (GH - 6));
    const L2 = 70 + _ar(i * 5.37 + 613.1) * 140, x0 = _ar(i * 5.37 + 615.7) * (W - L2), y = gy * T + 0.5;
    const a = 0.045 + _ar(i * 5.37 + 617.3) * 0.04;
    heat(x0, y, x0 + L2, y, a * 0.3, 3.0);
    heat(x0, y, x0 + L2, y, a, 1.0);
  }
}
/* 荒野主题污渍：顺风宽擦痕 / 盐渍(碱霜) / 锈水渍 / 枯草根痕 / 稀疏细裂 —— 全部小面积、低对比、冷灰底保持安静 */
function surfFloorWildsStains(g, B, C){
  const dirA = -0.20;
  // 1) 风磨宽擦痕：宽而软、两端渐隐，沿同一主风向（冷亮/冷暗成对，低 α）
  for(let i = 0; i < 22; i++){
    const x0 = _ar(i * 5.31 + 701.1) * W, y0 = _ar(i * 5.31 + 703.7) * H;
    const len = 70 + _ar(i * 5.31 + 705.9) * 150, ang = dirA + (_ar(i * 5.31 + 707.3) - 0.5) * 0.16;
    const light = _ar(i * 5.31 + 711.7) > 0.48;
    const a = light ? 0.035 + _ar(i * 5.31 + 713.3) * 0.035 : 0.038 + _ar(i * 5.31 + 715.1) * 0.04;
    _surfSoftStroke(g, x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len, (_ar(i * 5.31 + 709.1) - 0.5) * len * 0.16, light ? '126,144,150' : '9,13,17', a, 2.4 + _ar(i * 5.31 + 717.9) * 7);
  }
  // 2) 盐渍/碱霜：不规则多瓣浅冷灰斑 + 少量柔软霜点（小面积，不呈方形）
  for(let i = 0; i < 6; i++){
    const cx = _ar(i * 11.23 + 731.1) * W, cy = _ar(i * 11.23 + 733.7) * H;
    const R = 30 + _ar(i * 11.23 + 735.9) * 52, rot = _ar(i * 11.23 + 737.3) * TAU;
    const a0 = 0.06 + _ar(i * 11.23 + 739.1) * 0.045;
    const lobes = 3 + Math.floor(_ar(i * 11.23 + 741.7) * 3);
    for(let k = 0; k < lobes; k++){
      const ang = rot + k * 2.1 + _ar(i * 21.7 + k * 3.1 + 743.3) * 0.8;
      const off = k === 0 ? 0 : R * (0.3 + _ar(i * 21.7 + k * 5.3 + 745.9) * 0.45);
      const rr = R * (k === 0 ? 1 : 0.42 + _ar(i * 21.7 + k * 7.7 + 747.1) * 0.35);
      _surfSoftBlob(g, cx + Math.cos(ang) * off, cy + Math.sin(ang) * off * 0.7, rr, rr * (0.62 + _ar(i * 21.7 + k * 2.9 + 749.3) * 0.3), rot + k, '150,163,164', a0 * (k === 0 ? 1 : 0.72), a0 * 0.48, 0.55);
    }
    const nsp = 5 + Math.floor(_ar(i * 3.7 + 751.1) * 6);
    for(let k = 0; k < nsp; k++){
      const ang = _ar(i * 31.1 + k * 2.3 + 753.7) * TAU, rad = R * Math.sqrt(_ar(i * 31.1 + k * 4.7 + 755.3)) * 0.72;
      _surfSoftBlob(g, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.7, 1.6 + _ar(i * 31.1 + k * 8.1 + 757.9) * 2.4, 1.4 + _ar(i * 31.1 + k * 6.3 + 759.1) * 1.6, ang, '176,188,186', 0.09 + _ar(i * 31.1 + k * 9.7 + 761.3) * 0.075, 0.04, 0.5);
    }
  }
  // 3) 锈水渍：少量暗哑锈褐渗痕（顺风向略拉长，深色湿芯；低饱和，不形成暖色块）
  for(let i = 0; i < 5; i++){
    const cx = _ar(i * 13.57 + 771.1) * W, cy = _ar(i * 13.57 + 773.3) * H;
    const R = 22 + _ar(i * 13.57 + 775.7) * 34, rot = dirA + (_ar(i * 13.57 + 777.1) - 0.5) * 0.5;
    const a0 = 0.08 + _ar(i * 13.57 + 779.3) * 0.05;
    for(let k = 0; k < 4; k++){
      const t = k === 0 ? 0 : (k - 1.2) * R * 0.62;
      const rr = R * (k === 0 ? 1 : 0.5 + _ar(i * 27.3 + k * 3.9 + 781.7) * 0.32);
      _surfSoftBlob(g, cx + Math.cos(rot) * t, cy + Math.sin(rot) * t + (_ar(i * 27.3 + k * 5.1 + 783.1) - 0.5) * R * 0.4, rr * 0.95, rr * 0.6, rot + (_ar(i * 27.3 + k * 7.3 + 785.9) - 0.5) * 0.6, '144,90,58', a0 * (k === 0 ? 1 : 0.62), a0 * 0.45, 0.55);
    }
    _surfSoftBlob(g, cx + (_ar(i * 9.1 + 787.7) - 0.5) * R * 0.3, cy + (_ar(i * 9.1 + 789.1) - 0.5) * R * 0.25, R * 0.42, R * 0.3, rot, '90,57,40', a0 * 0.6, a0 * 0.3, 0.5);
  }
  // 4) 枯草根痕：成簇、弯曲渐细的浅茎痕 + 暗蚀影 + 少量分叉须根（ muted straw，低 α）
  for(let i = 0; i < 9; i++){
    const cx = _ar(i * 8.83 + 811.1) * W, cy = _ar(i * 8.83 + 813.7) * H;
    const strands = 3 + Math.floor(_ar(i * 8.83 + 815.3) * 4);
    const baseA = dirA + (_ar(i * 8.83 + 817.9) - 0.5) * 2.6;
    for(let k = 0; k < strands; k++){
      const ang = baseA + (k - (strands - 1) / 2) * (0.34 + _ar(i * 19.3 + k * 3.1 + 821.1) * 0.22) + (_ar(i * 19.3 + k * 5.7 + 823.9) - 0.5) * 0.3;
      const len = 18 + _ar(i * 19.3 + k * 7.9 + 825.7) * 46;
      const bend = (_ar(i * 19.3 + k * 2.3 + 827.1) - 0.5) * len * 0.75;
      const ex = cx + Math.cos(ang) * len, ey = cy + Math.sin(ang) * len;
      const mx = cx + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend, my = cy + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend;
      g.save(); g.lineCap = 'round';
      g.lineWidth = 1.1; g.strokeStyle = 'rgba(8,11,13,' + (0.16 + _ar(i * 19.3 + k * 4.1 + 829.7) * 0.1).toFixed(3) + ')';
      g.beginPath(); g.moveTo(cx + 0.8, cy + 1.0); g.quadraticCurveTo(mx + 0.8, my + 1.0, ex + 0.8, ey + 1.0); g.stroke();
      const gr = g.createLinearGradient(cx, cy, ex, ey);
      const ra = 0.115 + _ar(i * 19.3 + k * 6.7 + 831.3) * 0.085;
      gr.addColorStop(0, 'rgba(148,138,102,' + (ra * 0.95).toFixed(3) + ')'); gr.addColorStop(0.55, 'rgba(148,138,102,' + (ra * 0.8).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(148,138,102,0)');
      g.strokeStyle = gr; g.lineWidth = 0.9 + _ar(i * 19.3 + k * 9.1 + 833.9) * 0.6;
      g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      if(_ar(i * 19.3 + k * 1.9 + 835.7) > 0.45){
        const bx = cx + (mx - cx) * 0.85, by = cy + (my - cy) * 0.85, a2 = ang + (_ar(i * 19.3 + k * 8.3 + 837.1) - 0.5) * 1.1, l2 = len * 0.34;
        g.lineWidth = 0.8; g.strokeStyle = 'rgba(142,134,100,' + (ra * 0.6).toFixed(3) + ')';
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a2) * l2 * 0.6 + 2, by + Math.sin(a2) * l2 * 0.6 - 2, bx + Math.cos(a2) * l2, by + Math.sin(a2) * l2); g.stroke();
      }
      g.restore();
    }
  }
  // 5) 稀疏细裂：暗冷色、短折线、低 α（比 v43 更少更轻，不抢主体）
  for(let i = 0; i < 11; i++){
    let x = _ar(i * 6.31 + 851.1) * W, y = _ar(i * 6.31 + 853.7) * H;
    const segs = 3 + Math.floor(_ar(i * 6.31 + 855.9) * 3);
    let ang = _ar(i * 6.31 + 857.3) * TAU;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(12,16,19,' + (0.18 + _ar(i * 6.31 + 859.1) * 0.09).toFixed(3) + ')'; g.lineWidth = 0.9 + _ar(i * 6.31 + 861.7) * 0.5;
    g.beginPath(); g.moveTo(x, y);
    for(let k = 0; k < segs; k++){
      ang += (_ar(i * 6.31 + 863.3 + k * 2.7) - 0.5) * 1.15;
      const L2 = 9 + _ar(i * 6.31 + 865.9 + k * 3.1) * 22;
      x += Math.cos(ang) * L2; y += Math.sin(ang) * L2; g.lineTo(x, y);
    }
    g.stroke(); g.restore();
  }
}
/* v44 P0-03c：岸线外侧地面潮痕/苔/砂沉积（烘进既有地面贴图，同通道无新增 pass）——只沿水格真正外露的岸线边绘制 */
function surfPaintWaterTide(g, th, theme){
  if(ART_KEY !== 'forge') return;
  const TIDE = ['10,16,20', '8,12,14', '9,20,18', '17,13,11', '38,27,18'];
  const RIM = ['86,96,88', '58,58,50', '64,88,60', '118,96,76', '134,110,76'];
  const tide = TIDE[theme] || TIDE[0], rim = RIM[theme] || RIM[0];
  const isW = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && grid[y * GW + x] === WATER;
  const strip = (rx, ry, rw, rh, x0, y0, x1, y1, alpha) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, 'rgba(' + tide + ',0)'); gr.addColorStop(0.55, 'rgba(' + tide + ',' + (alpha * 0.55).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + tide + ',' + alpha.toFixed(3) + ')');
    g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
  };
  const blobs = (ex, ey, dx, dy, w, seed) => {
    for(let k = 0; k < 3; k++){
      const tpos = _ar(seed + k * 3.17 + 0.4), off = 1.5 + _ar(seed + k * 5.31 + 1.7) * (w * 0.55);
      const along = (_ar(seed + k * 7.13 + 2.9) - 0.5) * 16;
      const r = 3.5 + _ar(seed + k * 9.7 + 3.3) * 5.5;
      const px = ex + (dx === 0 ? along : 0) + dx * off, py = ey + (dy === 0 ? along : 0) + dy * off;
      _surfSoftBlob(g, px, py, r, r * (0.55 + _ar(seed + k * 4.3) * 0.35), _ar(seed + k) * TAU, k === 0 ? rim : tide, 0.06 + _ar(seed + k * 2.1 + 7) * 0.10, 0.05, 0.55);
    }
  };
  for(let gy = 0; gy < GH; gy++) for(let gx = 0; gx < GW; gx++){
    if(grid[gy * GW + gx] !== WATER) continue;
    const x = gx * T, y = gy * T;
    // 左岸
    if(!isW(gx - 1, gy)){ const w = 7 + _ar(gx * 3.1 + gy * 7.7 + theme * 2.3 + 1.1) * 5, a = 0.12 + _ar(gx * 5.3 + gy * 2.9 + theme + 3.7) * 0.10; strip(x - w, y, w, T, x - w, y, x, y, a); g.fillStyle = 'rgba(' + rim + ',' + (a * 0.50).toFixed(3) + ')'; g.fillRect(x - 2, y, 2, T); blobs(x, y + _ar(gx + gy * 3.1 + 5) * T, -1, 0, w, gx * 7.1 + gy * 3.3 + theme * 10 + 1); }
    // 右岸
    if(!isW(gx + 1, gy)){ const w = 7 + _ar(gx * 4.7 + gy * 3.3 + theme * 1.7 + 2.2) * 5, a = 0.12 + _ar(gx * 2.7 + gy * 6.1 + theme + 4.9) * 0.10; strip(x + T, y, w, T, x + T + w, y, x + T, y, a); g.fillStyle = 'rgba(' + rim + ',' + (a * 0.50).toFixed(3) + ')'; g.fillRect(x + T, y, 2, T); blobs(x + T, y + _ar(gx * 3.7 + gy + 6) * T, 1, 0, w, gx * 5.9 + gy * 8.1 + theme * 11 + 2); }
    // 上岸（画布上方 = 世界后侧）
    if(!isW(gx, gy - 1)){ const w = 7 + _ar(gx * 6.3 + gy * 4.1 + theme * 2.9 + 5.4) * 5, a = 0.12 + _ar(gx * 3.9 + gy * 5.3 + theme + 6.1) * 0.10; strip(x, y - w, T, w, x, y - w, x, y, a); g.fillStyle = 'rgba(' + rim + ',' + (a * 0.50).toFixed(3) + ')'; g.fillRect(x, y - 2, T, 2); blobs(x + _ar(gx * 2.3 + gy * 4.9 + 7) * T, y, 0, -1, w, gx * 4.3 + gy * 6.7 + theme * 12 + 3); }
    // 下岸
    if(!isW(gx, gy + 1)){ const w = 7 + _ar(gx * 2.9 + gy * 6.7 + theme * 3.1 + 8.4) * 5, a = 0.12 + _ar(gx * 4.1 + gy * 2.3 + theme + 7.7) * 0.10; strip(x, y + T, T, w, x, y + T + w, x, y + T, a); g.fillStyle = 'rgba(' + rim + ',' + (a * 0.50).toFixed(3) + ')'; g.fillRect(x, y + T, 1.8, 2); blobs(x + _ar(gx * 4.7 + gy * 3.1 + 8) * T, y + T, 0, 1, w, gx * 6.1 + gy * 4.9 + theme * 13 + 4); }
  }
}
/* v3 泥沼(2)/废墟(3)/砂岩(4) 主题污渍：小面积、低对比、全部非对齐确定性 _ar 布点 */
function surfFloorOtherStains(g, B, C, theme){
  if(theme === 2){
    // 泥沼：大面积柔和深色湿斑 + 局部苔绿嵌斑 + 少量浅水洼（带极淡冷膜反光）
    for(let i = 0; i < 12; i++){
      const cx = _ar(i * 9.31 + 2101.1) * W, cy = _ar(i * 9.31 + 2103.7) * H, R = 46 + _ar(i * 9.31 + 2105.9) * 74, rot = _ar(i * 11.7 + 2107.3) * TAU, a0 = 0.10 + _ar(i * 11.7 + 2109.1) * 0.09;
      for(let k = 0; k < 4; k++){
        const ang = rot + k * 1.9 + _ar(i * 23.1 + k * 3.1 + 2111.3) * 0.9, off = k ? R * (0.25 + _ar(i * 23.1 + k * 5.7 + 2113.9) * 0.45) : 0, rr = R * (k ? 0.45 + _ar(i * 23.1 + k * 7.3 + 2115.1) * 0.4 : 1);
        _surfSoftBlob(g, cx + Math.cos(ang) * off, cy + Math.sin(ang) * off * 0.68, rr, rr * (0.55 + _ar(i * 23.1 + k * 2.7 + 2117.7) * 0.3), rot + k * 0.7, '8,20,24', a0 * (k ? 0.62 : 1), a0 * 0.45, 0.55);
      }
    }
    for(let i = 0; i < 10; i++){
      const cx = _ar(i * 7.77 + 2131.1) * W, cy = _ar(i * 7.77 + 2133.9) * H, R = 22 + _ar(i * 7.77 + 2135.3) * 40, rot = _ar(i * 8.17 + 2137.1) * Math.PI;
      const a0 = 0.07 + _ar(i * 8.17 + 2139.7) * 0.06;
      for(let k = 0; k < 3; k++){
        const off = (k - 1) * R * 0.55;
        _surfSoftBlob(g, cx + Math.cos(rot) * off, cy + Math.sin(rot) * off, R * (0.55 + _ar(i * 17.9 + k * 3.3 + 2141.1) * 0.35), R * (0.24 + _ar(i * 17.9 + k * 5.1 + 2143.7) * 0.2), rot, '80,104,70', a0 * (k === 1 ? 1 : 0.7), a0 * 0.4, 0.55);
      }
    }
    for(let i = 0; i < 7; i++){
      const cx = _ar(i * 12.13 + 2151.1) * W, cy = _ar(i * 12.13 + 2153.7) * H, rx = 13 + _ar(i * 12.13 + 2155.9) * 22, rot = _ar(i * 12.13 + 2157.3) * Math.PI, a0 = 0.22 + _ar(i * 12.13 + 2159.1) * 0.1;
      _surfSoftBlob(g, cx, cy, rx, rx * (0.4 + _ar(i * 12.13 + 2161.7) * 0.18), rot, '9,28,34', a0, a0 * 0.62, 0.68);
      _surfSoftBlob(g, cx - rx * 0.18, cy - rx * 0.12, rx * 0.72, rx * 0.16, rot, '128,166,158', 0.055, 0.02, 0.6);
    }
    for(let i = 0; i < 14; i++){
      const x0 = _ar(i * 5.31 + 2171.1) * W, y0 = _ar(i * 5.31 + 2173.7) * H, len = 40 + _ar(i * 5.31 + 2175.9) * 90, ang = -0.2 + (_ar(i * 5.31 + 2177.3) - 0.5) * 0.6;
      _surfSoftStroke(g, x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len, (_ar(i * 5.31 + 2179.1) - 0.5) * len * 0.18, (_ar(i * 5.31 + 2181.3) > 0.5 ? '112,140,118' : '8,18,18'), 0.045 + _ar(i * 5.31 + 2183.9) * 0.04, 1.6 + _ar(i * 5.31 + 2185.1) * 2.6);
    }
  } else if(theme === 3){
    // 废墟：灰尘浅晕 / 烧蚀暗斑 / 焦黑核心 / 细裂 / 碎砖屑（棕灰底不刷冷）
    for(let i = 0; i < 10; i++){
      const cx = _ar(i * 8.71 + 2201.1) * W, cy = _ar(i * 8.71 + 2203.7) * H, R = 40 + _ar(i * 8.71 + 2205.9) * 66, rot = _ar(i * 9.13 + 2207.3) * TAU, a0 = 0.05 + _ar(i * 9.13 + 2209.1) * 0.045;
      for(let k = 0; k < 3; k++){
        _surfSoftBlob(g, cx + (_ar(i * 19.3 + k * 3.3 + 2211.1) - 0.5) * R * 1.2, cy + (_ar(i * 19.3 + k * 5.9 + 2213.7) - 0.5) * R * 0.7, R * (0.5 + _ar(i * 19.3 + k * 7.1 + 2215.3) * 0.4), R * (0.28 + _ar(i * 19.3 + k * 2.9 + 2217.9) * 0.22), rot + k * 0.6, '152,138,122', a0 * (k ? 0.7 : 1), a0 * 0.42, 0.55);
      }
    }
    for(let i = 0; i < 9; i++){
      const cx = _ar(i * 6.93 + 2231.1) * W, cy = _ar(i * 6.93 + 2233.7) * H, R = 24 + _ar(i * 6.93 + 2235.9) * 46, rot = _ar(i * 7.31 + 2237.3) * TAU, a0 = 0.13 + _ar(i * 7.31 + 2239.1) * 0.1;
      for(let k = 0; k < 4; k++){
        const ang = rot + k * 1.7, off = k ? R * (0.3 + _ar(i * 21.1 + k * 3.7 + 2241.1) * 0.4) : 0, rr = R * (k ? 0.46 + _ar(i * 21.1 + k * 5.3 + 2243.9) * 0.34 : 1);
        _surfSoftBlob(g, cx + Math.cos(ang) * off, cy + Math.sin(ang) * off * 0.7, rr, rr * (0.55 + _ar(i * 21.1 + k * 2.9 + 2245.1) * 0.3), rot + k * 0.5, '15,13,12', a0 * (k ? 0.68 : 1), a0 * 0.5, 0.58);
      }
      _surfSoftBlob(g, cx + R * 0.1, cy - R * 0.05, R * 0.36, R * 0.24, rot, '7,7,8', a0 * 0.68, a0 * 0.35, 0.55);
    }
    for(let i = 0; i < 16; i++){
      let x = _ar(i * 6.37 + 2261.1) * W, y = _ar(i * 6.37 + 2263.7) * H; const segs = 3 + Math.floor(_ar(i * 6.37 + 2265.9) * 4); let ang = _ar(i * 6.37 + 2267.3) * TAU;
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 0.9 + _ar(i * 6.37 + 2269.1) * 0.7; g.strokeStyle = 'rgba(10,8,7,' + (0.24 + _ar(i * 6.37 + 2271.3) * 0.12).toFixed(3) + ')';
      g.beginPath(); g.moveTo(x, y);
      for(let k = 0; k < segs; k++){ ang += (_ar(i * 6.37 + 2273.9 + k * 2.7) - 0.5) * 1.05; const L2 = 12 + _ar(i * 6.37 + 2275.1 + k * 3.3) * 30; x += Math.cos(ang) * L2; y += Math.sin(ang) * L2; g.lineTo(x, y); }
      g.stroke(); g.restore();
    }
    for(let cl = 0; cl < 9; cl++){
      const bx = _ar(cl * 5.53 + 2291.1) * W, by = _ar(cl * 5.53 + 2293.7) * H, n = 4 + Math.floor(_ar(cl * 5.53 + 2295.9) * 4);
      for(let i = 0; i < n; i++){
        const x = bx + (_ar(cl * 17.3 + i * 3.1 + 2297.1) - 0.5) * 34, y = by + (_ar(cl * 17.3 + i * 5.7 + 2299.9) - 0.5) * 26, w = 2.2 + _ar(cl * 17.3 + i * 7.9 + 2301.3) * 5.2, h = w * (0.45 + _ar(cl * 17.3 + i * 2.3 + 2303.7) * 0.3), rot = _ar(cl * 17.3 + i * 3.7 + 2305.1) * 3.14;
        g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(14,10,8,0.30)'; g.fillRect(-w * 0.5 + 1, -h * 0.5 + 1.4, w, h);
        g.fillStyle = 'rgba(132,92,68,' + (0.34 + _ar(cl * 17.3 + i * 8.3 + 2307.9) * 0.16).toFixed(3) + ')'; g.fillRect(-w * 0.5, -h * 0.5, w, h);
        g.fillStyle = 'rgba(196,162,132,0.20)'; g.fillRect(-w * 0.5, -h * 0.5, w, Math.max(1, h * 0.28)); g.restore();
      }
    }
    for(let i = 0; i < 6; i++){
      const x0 = _ar(i * 7.31 + 2311.1) * W, y0 = _ar(i * 7.31 + 2313.7) * H, len = 34 + _ar(i * 7.31 + 2315.9) * 70, ang = 0.5 + (_ar(i * 7.31 + 2317.3) - 0.5) * 1.6;
      _surfSoftStroke(g, x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len, (_ar(i * 7.31 + 2319.1) - 0.5) * 12, '9,8,7', 0.10 + _ar(i * 7.31 + 2321.3) * 0.08, 1.1);
    }
  } else {
    // 砂岩：顺主风向（+21°）的细长风蚀纹（亮脊/暗槽成对）+ 沙尘软带 + 少量卵石点
    const dir = 0.365;
    for(let i = 0; i < 26; i++){
      const x0 = _ar(i * 5.77 + 2401.1) * W, y0 = _ar(i * 5.77 + 2403.7) * H, len = 60 + _ar(i * 5.77 + 2405.9) * 130, ang = dir + (_ar(i * 5.77 + 2407.3) - 0.5) * 0.06;
      const light = _ar(i * 5.77 + 2411.7) > 0.42;
      _surfSoftStroke(g, x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len, (_ar(i * 5.77 + 2409.1) - 0.5) * len * 0.05, light ? '236,212,170' : '44,32,20', light ? 0.065 + _ar(i * 5.77 + 2413.3) * 0.045 : 0.07 + _ar(i * 5.77 + 2415.1) * 0.05, light ? 1.0 : 1.1 + _ar(i * 5.77 + 2417.9) * 0.8);
    }
    for(let i = 0; i < 9; i++){
      const cx = _ar(i * 8.31 + 2431.1) * W, cy = _ar(i * 8.31 + 2433.7) * H, rx = 58 + _ar(i * 8.31 + 2435.9) * 82, rot = dir + (_ar(i * 8.31 + 2437.3) - 0.5) * 0.1, a0 = 0.045 + _ar(i * 8.31 + 2439.1) * 0.035;
      _surfSoftBlob(g, cx, cy, rx, rx * (0.12 + _ar(i * 8.31 + 2441.7) * 0.07), rot, '232,206,162', a0, a0 * 0.5, 0.55);
    }
    for(let cl = 0; cl < 10; cl++){
      const bx = _ar(cl * 4.91 + 2451.1) * W, by = _ar(cl * 4.91 + 2453.7) * H, n = 2 + Math.floor(_ar(cl * 4.91 + 2455.9) * 3);
      for(let i = 0; i < n; i++){
        const x = bx + (_ar(cl * 15.7 + i * 3.3 + 2457.1) - 0.5) * 40, y = by + (_ar(cl * 15.7 + i * 5.1 + 2459.9) - 0.5) * 28, r = 2 + _ar(cl * 15.7 + i * 7.7 + 2461.3) * 4.4, rot = _ar(cl * 15.7 + i * 2.9 + 2463.7) * 3.14;
        g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(26,18,12,0.30)'; g.beginPath(); g.ellipse(0.9, 1.2, r, r * 0.62, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(118,96,72,' + (0.30 + _ar(cl * 15.7 + i * 8.1 + 2465.1) * 0.16).toFixed(3) + ')'; g.beginPath(); g.ellipse(0, 0, r, r * 0.62, 0, 0, TAU); g.fill(); g.restore();
      }
    }
  }
}
/* 平铺细节 512²（原 256²）：只承载「无特征的材料级」中频肌理——不再放裂纹/草丝等可识别图案（避免每 120px 重复盖章）。
   中性灰 128 = ×1.0；与 shader 既有 uDetail*2 相乘；RGB 等值，均值归一 ≈1。 */
function surfBuildDetailCanvas(theme){
  const S2 = 512, NS = 256;   // v2 性能：周期噪声在 256² 网格求值后双线性放大到 512²（最细周期≈19 texel，观感等价），CPU 降为 1/4
  const c = document.createElement('canvas'); c.width = S2; c.height = S2; const g = c.getContext('2d');
  const nc = document.createElement('canvas'); nc.width = NS; nc.height = NS; const ng = nc.getContext('2d');
  const id = ng.createImageData(NS, NS), d = id.data;
  const wild = theme === 0;
  let sum = 0;
  for(let y = 0; y < NS; y++){
    const v = y / NS;
    for(let x = 0; x < NS; x++){
      const u = x / NS;
      let k;
      if(theme === 1){
        // v2：2 层周期噪声合成（大块氧化皮云斑 + 沿主方向拉长的细拉丝肌理），观感等价、每像素少采样一半
        const m1 = _surfPNoise(u * 5, v * 5, 5, 5, 1701) - 0.5;
        const m2 = _surfPNoise(u * 9, v * 27, 9, 27, 1709) - 0.5;
        k = 1 + m1 * 0.23 + m2 * 0.175;
      } else if(wild){
        // v2：2 层周期噪声合成（极轻云斑 + 微弱顺风磨纹），安静冷灰基面
        const m1 = _surfPNoise(u * 4, v * 4, 4, 4, 1801) - 0.5;
        const m2 = _surfPNoise(u * 2, v * 43, 2, 43, 1827) - 0.5;
        k = 1 + m1 * 0.13 + m2 * 0.095;
      } else if(theme === 2){
        // 泥沼：湿润腐殖/苔膜微肌理（大块柔软斑 + 细碎水膜纹），低对比
        const m1 = _surfPNoise(u * 4, v * 4, 4, 4, 2201) - 0.5;
        const m2 = _surfPNoise(u * 9, v * 27, 9, 27, 2209) - 0.5;
        k = 1 + m1 * 0.16 + m2 * 0.075;
      } else if(theme === 3){
        // 废墟：旧混凝土/积尘微颗粒（云斑 + 细砂）
        const m1 = _surfPNoise(u * 5, v * 5, 5, 5, 2301) - 0.5;
        const m2 = _surfPNoise(u * 13, v * 13, 13, 13, 2309) - 0.5;
        k = 1 + m1 * 0.17 + m2 * 0.12;
      } else {
        // 砂岩：顺风细砂纹（云斑 + 顺风向拉长）
        const m1 = _surfPNoise(u * 4, v * 4, 4, 4, 2401) - 0.5;
        const m2 = _surfPNoise(u * 5, v * 21, 5, 21, 2409) - 0.5;
        k = 1 + m1 * 0.15 + m2 * 0.145;
      }
      let val = Math.round(128 * k);
      if(val < 0) val = 0; else if(val > 255) val = 255;
      const o = (y * S2 + x) * 4; d[o] = val; d[o + 1] = val; d[o + 2] = val; d[o + 3] = 255;
      sum += val;
    }
  }
  ng.putImageData(id, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(nc, 0, 0, NS, NS, 0, 0, S2, S2);
  c._surfMeanK = +(sum / (NS * NS) / 128).toFixed(4);
  if(!wild){
    // 铸渣微孔：暗、软、成小簇（4 个一簇），仅 16 簇
    for(let i = 0; i < 64; i++){
      const cl = Math.floor(i / 4), x = (_ar(cl * 5.17 + 1901.3) + (_ar(i * 3.31 + 1911.7) - 0.5) * 0.09) * S2, y = (_ar(cl * 5.17 + 1903.9) + (_ar(i * 3.31 + 1913.1) - 0.5) * 0.09) * S2;
      const r = 1.6 + _ar(i * 3.31 + 1917.3) * 3.2, a = 0.09 + _ar(i * 3.31 + 1919.7) * 0.09;
      _surfSoftBlob(g, x, y, r, r * 0.8, 0, '30,32,32', a, a * 0.45, 0.5);
    }
    // 磨亮擦丝：极淡冷灰短线（默认缩放不形成闪烁点）
    for(let i = 0; i < 12; i++){
      const x0 = _ar(i * 7.19 + 1931.1) * S2, y0 = _ar(i * 7.19 + 1933.7) * S2, L2 = 22 + _ar(i * 7.19 + 1935.9) * 62, ang = -0.16 + (_ar(i * 7.19 + 1937.3) - 0.5) * 0.5;
      _surfSoftStroke(g, x0, y0, x0 + Math.cos(ang) * L2, y0 + Math.sin(ang) * L2, (_ar(i * 7.19 + 1939.1) - 0.5) * 8, '176,190,190', 0.08 + _ar(i * 7.19 + 1941.3) * 0.05, 0.9);
    }
  } else {
    // 盐霜微点：稀疏、柔软、低对比
    for(let i = 0; i < 40; i++){
      const x = _ar(i * 4.73 + 2001.1) * S2, y = _ar(i * 4.73 + 2003.7) * S2, r = 1.2 + _ar(i * 4.73 + 2005.9) * 2.2, a = 0.04 + _ar(i * 4.73 + 2007.3) * 0.05;
      _surfSoftBlob(g, x, y, r, r * 0.8, 0, '170,180,182', a, a * 0.5, 0.5);
    }
    // 风磨细丝：很淡的细擦丝
    for(let i = 0; i < 10; i++){
      const x0 = _ar(i * 6.11 + 2011.1) * S2, y0 = _ar(i * 6.11 + 2013.7) * S2, L2 = 26 + _ar(i * 6.11 + 2015.9) * 54, ang = -0.20 + (_ar(i * 6.11 + 2017.3) - 0.5) * 0.18;
      _surfSoftStroke(g, x0, y0, x0 + Math.cos(ang) * L2, y0 + Math.sin(ang) * L2, (_ar(i * 6.11 + 2019.1) - 0.5) * 5, '150,166,172', 0.05 + _ar(i * 6.11 + 2021.3) * 0.035, 1.4);
    }
  }
  return c;
}
/* 地面烘焙：主题底色/纹色 + 颗粒噪点 + 墙根接触暗带 + 网格线 + 油渍 */
/* v46.1 perf P2：buildArtFloorCanvas 拆为「主题静态底」buildArtFloorBase + 合成器 buildArtFloorCanvas（见函数后）
   - 静态底只依赖 W/H/theme/ART_KEY/floorCells（不依赖本波 grid），按主题缓存，每主题只烘焙一次（含 getImageData/putImageData 颗粒）；
   - 潮痕/墙根 AO/格线仍逐波按当前 grid 重画，绘制顺序与旧版完全一致。 */
function buildArtFloorBase(th){
  const K = ART_KEY;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  /* v46.1 perf P2：静态底每主题只构建一次，用 CPU 后备画布（willReadFrequently）让颗粒 getImageData 不再走 GPU→CPU 同步回读（实测 ~220ms → 数 ms）；
     该画布只在缓存未命中时构建/读回，后续每波由 buildArtFloorCanvas 用 drawImage 合成本波贴图。像素结果与默认 GPU 画布一致（verify-equiv 逐像素哈希校验）。 */
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = th.base; g.fillRect(0, 0, W, H);
  // v44 P0-03a（面工）：forge 画风的熔炉(1)/荒野(0) 取消整格双色/数码迷彩方块，改连续非对齐低频磨损+主题污渍；其余主题暂走 v43 原路径
  const _surfNew = surfFloorForgeBase(g, th, S.theme | 0);
  if(!_surfNew && floorCells){
    const alt = shadeHex(th.cell, 0.82);
    for(const cell of floorCells){ g.fillStyle = cell.n ? th.cell : alt; g.fillRect(cell.x, cell.y, cell.s, cell.s); }
  }
  if(K === 'gilded'){
    // 磨光陶砖格的斜向暖高光带
    g.save(); g.globalCompositeOperation = 'lighter';
    const lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0.08, 'rgba(255,220,150,0)');
    lg.addColorStop(0.30, 'rgba(255,220,150,0.06)');
    lg.addColorStop(0.56, 'rgba(255,220,150,0)');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.restore();
  }
  if(K === 'steel'){
    // 混凝土细碎划痕
    g.strokeStyle = 'rgba(200,210,215,0.055)'; g.lineWidth = 1;
    for(let i = 0; i < 70; i++){
      const x = _ar(i * 5 + 1) * W, y = _ar(i * 5 + 2) * H, l = 12 + _ar(i * 5 + 3) * 44, a = _ar(i * 5 + 4) * 3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }
  // F1/F2 主题化地面烘焙细节（A 骨架；五主题可指认：热缝/积水苔缝/风纹/裂缝碎砖/草籽细裂）
  if(!_surfNew){
    const thI = S.theme | 0;
    if(thI === 1){
      // 熔炉：热缝反光（暗红 #FF7A2E α0.10 沿格线 1px）+ 焦黑斑
      g.fillStyle = 'rgba(255,122,46,0.10)';
      for(let gx = 2; gx < GW; gx += 2) g.fillRect(gx * T, 0, 1, H);
      for(let gy = 2; gy < GH; gy += 3) g.fillRect(0, gy * T, W, 1);
      for(let i = 0; i < 46; i++){
        const x = _ar(i * 6.7 + 2.1) * W, y = _ar(i * 6.7 + 3.3) * H, r = 14 + _ar(i * 6.7 + 4.4) * 34;
        const sg = g.createRadialGradient(x, y, 2, x, y, r);
        sg.addColorStop(0, 'rgba(8,8,9,0.34)'); sg.addColorStop(1, 'rgba(8,8,9,0)');
        g.fillStyle = sg; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, TAU); g.fill();
      }
    } else if(thI === 2){
      // 泥沼：苔绿嵌缝 + 积水斑（低反光深色水洼，少量格）
      g.fillStyle = 'rgba(88,122,68,0.26)';
      for(let gy = 0; gy < GH; gy += 2) g.fillRect(0, gy * T + 28, W, 2);
      for(let cy = 0; cy < GH; cy += 3) for(let cx = 0; cx < GW; cx += 3){
        if(_ar(cx * 5.1 + cy * 3.7 + 1.3) > 0.38) continue;
        const x = (cx + 0.5 + (_ar(cx + cy * 7) - 0.5) * 0.5) * T, y = (cy + 0.5 + (_ar(cx * 3 + cy) - 0.5) * 0.5) * T;
        const rx = T * (0.42 + _ar(cx * 2.1 + cy * 1.9) * 0.28), ry = rx * 0.62;
        const pg = g.createRadialGradient(x, y, 2, x, y, rx);
        pg.addColorStop(0, 'rgba(18,38,42,0.62)'); pg.addColorStop(0.7, 'rgba(18,38,42,0.40)'); pg.addColorStop(1, 'rgba(18,38,42,0)');
        g.fillStyle = pg; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(150,190,170,0.20)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y - 1, rx * 0.7, ry * 0.6, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      }
    } else if(thI === 3){
      // 废墟：裂缝 + 碎砖块
      for(let i = 0; i < 34; i++){
        let x = _ar(i * 8.3 + 1) * W, y = _ar(i * 8.3 + 2) * H;
        g.strokeStyle = 'rgba(8,7,6,0.42)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
        for(let k = 0; k < 5; k++){ x += (_ar(i * 8.3 + 3 + k) - 0.5) * 46; y += (_ar(i * 8.3 + 8 + k) - 0.5) * 46; g.lineTo(x, y); }
        g.stroke();
      }
      for(let i = 0; i < 70; i++){
        const x = _ar(i * 4.1 + 31) * W, y = _ar(i * 4.1 + 32) * H, s = 4 + _ar(i * 4.1 + 33) * 9;
        g.save(); g.translate(x, y); g.rotate(_ar(i * 4.1 + 34) * 3);
        g.fillStyle = 'rgba(126,86,64,0.42)'; g.fillRect(-s * 0.5, -s * 0.32, s, s * 0.64);
        g.fillStyle = 'rgba(200,160,130,0.20)'; g.fillRect(-s * 0.5, -s * 0.32, s, 1);
        g.restore();
      }
    } else if(thI === 4){
      // 砂岩：风纹短线 + 浮尘亮边
      g.strokeStyle = 'rgba(232,200,150,0.16)'; g.lineWidth = 1;
      for(let i = 0; i < 90; i++){
        const x = _ar(i * 7.7 + 1) * W, y = _ar(i * 7.7 + 2) * H, l = 18 + _ar(i * 7.7 + 3) * 52;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y + 4, x + l, y + (_ar(i * 7.7 + 4) - 0.5) * 8); g.stroke();
      }
      g.fillStyle = 'rgba(232,205,160,0.07)';
      for(let gy = 1; gy < GH; gy += 2) g.fillRect(0, gy * T, W, 2);
    } else if(thI === 0){
      // 荒野：细裂纹 + 干草籽点
      for(let i = 0; i < 20; i++){
        let x = _ar(i * 6.1 + 11) * W, y = _ar(i * 6.1 + 12) * H;
        g.strokeStyle = 'rgba(10,12,12,0.36)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
        for(let k = 0; k < 4; k++){ x += (_ar(i * 6.1 + 13 + k) - 0.5) * 40; y += (_ar(i * 6.1 + 17 + k) - 0.5) * 40; g.lineTo(x, y); }
        g.stroke();
      }
      g.fillStyle = 'rgba(170,160,110,0.30)';
      for(let i = 0; i < 260; i++) g.fillRect(_ar(i * 3.3 + 71) * W, _ar(i * 3.3 + 72) * H, 1 + (_ar(i * 3.3 + 73) > 0.6 ? 1 : 0), 1);
    }
  }
  // 颗粒噪点（2×2 像素块同一随机量，±floorGrain）
  try{
    const id = g.getImageData(0, 0, W, H), d = id.data, amt = (ART.mat.floorGrain || 0.02) * 255;
    for(let y = 0; y < H; y += 2) for(let x = 0; x < W; x += 2){
      const n = (_ar(x * 0.37 + y * 12.9898 + 4.1) - 0.5) * amt;
      for(let dy = 0; dy < 2 && y + dy < H; dy++) for(let dx = 0; dx < 2 && x + dx < W; dx++){
        const i = ((y + dy) * W + (x + dx)) * 4;
        d[i] = Math.max(0, Math.min(255, d[i] + n));
        d[i+1] = Math.max(0, Math.min(255, d[i+1] + n));
        d[i+2] = Math.max(0, Math.min(255, d[i+2] + n));
      }
    }
    g.putImageData(id, 0, 0);
  }catch(e){}
  // M7 油渍：约每 24 格 1 处低反光深色斑（4×4 格块内确定性 hash）
  if(K === 'forge' && !_surfNew){
    for(let cy = 0; cy < GH; cy += 4) for(let cx = 0; cx < GW; cx += 4){
      if(_ar(cx * 7.3 + cy * 3.1 + 1.7) > 0.62) continue;
      const x = cx * T + T * 2, y = cy * T + T * 2;
      const gr = g.createRadialGradient(x, y, 4, x, y, 48);
      gr.addColorStop(0, 'rgba(6,8,10,0.30)'); gr.addColorStop(0.6, 'rgba(6,8,10,0.13)'); gr.addColorStop(1, 'rgba(6,8,10,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 48, 30, 0, 0, TAU); g.fill();
    }
  }
  c._surfNew = !!_surfNew;
  c._v461base = true;
  return c;
}
/* v46.1 perf P2：地面贴图合成器 = 静态底（按主题缓存）+ 本波 grid 相关层（潮痕 / 墙根接触暗带 AO / 格线）。
   输出与旧版 buildArtFloorCanvas 逐像素一致：drawImage(静态底) 后再依原顺序执行潮痕→AO→格线。 */
const _floorBaseCache = new Map();
function buildArtFloorCanvas(th){
  const K = ART_KEY;
  // 非 forge 画风（gilded/steel）的静态底会用到 floorCells 斑块（每波由 grnd 重建），把它的内容哈希放进 key；forge 五主题不使用 floorCells
  let fcH = 0;
  if(K !== 'forge' && floorCells){
    for(let i = 0; i < floorCells.length; i++){ const fc = floorCells[i]; fcH = (fcH * 31 + (fc.n ? 1 : 0) + ((fc.x | 0) << 2) + ((fc.y | 0) >> 1)) | 0; }
  }
  const key = W + 'x' + H + '|' + (S.theme | 0) + '|' + K + '|' + fcH;
  let base = _floorBaseCache.get(key);
  if(!base || base._v461base !== true){
    base = buildArtFloorBase(th);
    _floorBaseCache.set(key, base);
    while(_floorBaseCache.size > 6){ _floorBaseCache.delete(_floorBaseCache.keys().next().value); }
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  const _surfNew = base._surfNew;
  // v44 P0-03c：水格外侧地面潮痕/苔/砂沉积（仅 forge 五主题；依赖本波 grid 水格，逐波重画）
  surfPaintWaterTide(g, th, S.theme | 0);
  // 墙根接触暗带（Cheap AO；A 方向 0.20）
  {
    const a = (K === 'forge') ? Math.min(ART.mat.contact, 0.20) : ART.mat.contact;
    g.fillStyle = 'rgba(0,0,0,' + a + ')';
    for(let gy = 0; gy < GH; gy++) for(let gx = 0; gx < GW; gx++){
      const tile = grid[gy * GW + gx]; if(tile !== BRICK && tile !== STEEL) continue;
      const x = gx * T, y = gy * T;
      g.fillRect(x - 5, y, 5, T); g.fillRect(x + T, y, 5, T); g.fillRect(x, y - 5, T, 5); g.fillRect(x, y + T, T, 5);
    }
  }
  g.strokeStyle = th.grid; g.lineWidth = 1; g.beginPath();
  if(_surfNew) g.globalAlpha = 0.80;   // v44：新地表下格线只作极淡尺度参考（α×0.80）
  for(let gx = 1; gx < W/T; gx++){ g.moveTo(gx*T + 0.5, 0); g.lineTo(gx*T + 0.5, H); }
  for(let gy = 1; gy < H/T; gy++){ g.moveTo(0, gy*T + 0.5); g.lineTo(W, gy*T + 0.5); }
  g.stroke();
  if(_surfNew) g.globalAlpha = 1;
  return c;
}
/* v46.1 perf P1/P2：加载阶段一次性预热「其余主题」的地面静态底 + 细节贴图。
   动机：buildArtFloorBase 每主题首次构建含一次昂贵的 getImageData/CPU 栅格（主题1 首次实测 267–290ms；暖态仅 ~55ms），
   若不预热，首次切主题（wave5→6，主题0→1）会在战斗/选卡帧内同步支付 300–480ms。
   这里把每主题一次的构建成本前移到加载阶段；对局中换波/换主题只做本波 AO/潮痕合成 + 纹理上传。像素结果不变（verify-equiv 校验）。
   仅 forge 画风启用：gilded/steel 的静态底含 floorCells（随波次变化）缓存不命中，预热无意义。 */
