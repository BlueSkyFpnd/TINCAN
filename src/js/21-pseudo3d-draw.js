/* ============================================================
   3D 渲染层
   ------------------------------------------------------------
   投影：屏幕 y = 世界 y × cos(TILT) − 高度 z × sin(TILT)。
   等价于：在压扁后的 2D 空间里，高度 z 就是向上平移 z×tan(TILT)。
   所以所有绘制仍然是 fillRect / quad，只是先算好「抬升量」。
   碰撞、弹道、AI 全部留在原始平面坐标，渲染层单独立体化。
   ============================================================ */

/** 高度 z 在压扁空间里对应的纵向位移 */
function lift(z){ return (z||0) * TAN_T; }

/** '#rrggbb' 明暗 */
function shadeOf(hex, f){
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n>>16)&255)*f, 0, 255)|0;
  const g = clamp(((n>>8)&255)*f, 0, 255)|0;
  const b = clamp((n&255)*f, 0, 255)|0;
  return 'rgb('+r+','+g+','+b+')';
}

/* 方向光：来自左上前方（-x, +y, +z），用于给各个面做动态明暗 */
const LIGHT_X = -0.42, LIGHT_Y = -0.56, LIGHT_Z = 0.71;
let _ptE = 0;
const LIGHT_AMB = 0.88, LIGHT_DIFF = 0.26;
function litFactor(nx, ny, nz){
  const d = nx*LIGHT_X + ny*LIGHT_Y + nz*LIGHT_Z;
  return LIGHT_AMB + LIGHT_DIFF * Math.max(0, d);
}
/** 查询某点受到的动态点光强度（爆炸 / 枪口闪光），返回 0..1 左右与主导色调 */
function pointLightAt(x, y){
  if((OPT.perf | 0) === 0) return {e:0, tint:0};
  let e = 0, tint = 0, best = 0;
  for(const L of lights){
    const a = clamp(L.life / L.max, 0, 1);
    const rr = L.r * (0.70 + 0.55 * a);
    const dx = x - L.x, dy = y - L.y;
    const d2 = dx*dx + dy*dy;
    if(d2 > rr*rr) continue;
    const f = 1 - Math.sqrt(d2) / rr;
    const v = f * f * a;
    e += v;
    if(v > best){ best = v; tint = L.tint; }
  }
  return { e: Math.min(1.4, e), tint: tint };
}
const _rgbCache = new Map();
function parseRGB(col){
  let v = _rgbCache.get(col);
  if(v) return v;
  if(col[0] === '#'){
    const n = parseInt(col.slice(1), 16);
    v = [(n>>16)&255, (n>>8)&255, n&255];
  } else {
    const m = col.match(/rgba?\(([^)]+)\)/);
    if(m){ const q = m[1].split(','); v = [parseFloat(q[0]), parseFloat(q[1]), parseFloat(q[2])]; }
    else v = [255,255,255];
  }
  if(_rgbCache.size > 4000) _rgbCache.clear();
  _rgbCache.set(col, v);
  return v;
}
function mulRGB(col, f){
  const c = parseRGB(col);
  return 'rgb(' + clamp(Math.round(c[0]*f),0,255) + ',' + clamp(Math.round(c[1]*f),0,255) + ',' + clamp(Math.round(c[2]*f),0,255) + ')';
}

/** 四边形填充（坐标已是压扁空间） */
function quad(x1,y1,x2,y2,x3,y3,x4,y4,col){
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.lineTo(x4,y4);
  ctx.closePath(); ctx.fill();
}

/**
 * 长方体：绕竖直轴旋转 ang，占据高度 z0..z1。
 * 正交俯视下只有三个面可见：顶面 + 法线朝向相机的两个侧面。
 * 顶面最后画，压住侧面顶缘，边缘再描一圈深色线保证可读性。
 */
function box3(cx, cy, ang, w, d, z0, z1, colTop, colFront, colSide, edge){
  const c = Math.cos(ang), s = Math.sin(ang);
  const hw = w/2, hd = d/2;
  const lx = [-hw,  hw,  hw, -hw];
  const ly = [-hd, -hd,  hd,  hd];
  const wx = [0,0,0,0], wy = [0,0,0,0];
  for(let i=0;i<4;i++){
    wx[i] = cx + lx[i]*c - ly[i]*s;
    wy[i] = cy + lx[i]*s + ly[i]*c;
  }
  const o1 = lift(z1), o0 = lift(z0);
  const dx1 = -o1*SIN_YAW, dy1 = -o1*COS_YAW;
  const dx0 = -o0*SIN_YAW, dy0 = -o0*COS_YAW;
  const tx = [wx[0]+dx1, wx[1]+dx1, wx[2]+dx1, wx[3]+dx1];
  const ty = [wy[0]+dy1, wy[1]+dy1, wy[2]+dy1, wy[3]+dy1];
  const bx = [wx[0]+dx0, wx[1]+dx0, wx[2]+dx0, wx[3]+dx0];
  const by = [wy[0]+dy0, wy[1]+dy0, wy[2]+dy0, wy[3]+dy0];
  // 相机水平朝向 (sinYaw, cosYaw)，用于判断哪些竖直面可见
  const c2 = Math.cos(ang + YAW), s2 = Math.sin(ang + YAW);
  const pb = 1 + _ptE * 0.35;
  // 局部 +y 面 / -y 面：外法线 (−s, c) 与 (s, −c)
  if(c2 >  0.001) quad(tx[3],ty[3], tx[2],ty[2], bx[2],by[2], bx[3],by[3], mulRGB(colFront, litFactor(-s, c, 0) * pb));
  if(c2 < -0.001) quad(tx[0],ty[0], tx[1],ty[1], bx[1],by[1], bx[0],by[0], mulRGB(colFront, litFactor(s, -c, 0) * pb));
  // 局部 ±x 面：外法线 (c, s) 与 (−c, −s)
  if(s2 >  0.001) quad(tx[1],ty[1], tx[2],ty[2], bx[2],by[2], bx[1],by[1], mulRGB(colSide, litFactor(c, s, 0) * pb));
  if(s2 < -0.001) quad(tx[0],ty[0], tx[3],ty[3], bx[3],by[3], bx[0],by[0], mulRGB(colSide, litFactor(-c, -s, 0) * pb));
  quad(tx[0],ty[0], tx[1],ty[1], tx[2],ty[2], tx[3],ty[3], mulRGB(colTop, litFactor(0, 0, 1) * pb));
  if(edge){
    ctx.strokeStyle = edge; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tx[0],ty[0]); ctx.lineTo(tx[1],ty[1]);
    ctx.lineTo(tx[2],ty[2]); ctx.lineTo(tx[3],ty[3]);
    ctx.closePath(); ctx.stroke();
  }
}

/** 墙体在地面上的定向投影：每块墙按高度生成六边形轮廓，合并成一条路径一次填充 */
function drawWallShadows(gx0, gx1, gy0, gy1){
  if((OPT.perf | 0) === 0) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  for(let gy=gy0; gy<=gy1; gy++) for(let gx=gx0; gx<=gx1; gx++){
    const t = grid[gy*GW+gx];
    if(t!==BRICK && t!==STEEL) continue;
    if(!tileVisible(gx, gy, 60)) continue;
    const h3 = wallH3(t);
    const dx = h3 * 0.50, dy = h3 * 0.65;
    const x = gx*T, y = gy*T;
    ctx.moveTo(x, y);
    ctx.lineTo(x+T, y);
    ctx.lineTo(x+T+dx, y+dy);
    ctx.lineTo(x+T+dx, y+T+dy);
    ctx.lineTo(x+dx, y+T+dy);
    ctx.lineTo(x, y+T);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

/** 相邻高墙在低墙顶面/正面投下的遮挡（光从左上来） */
function wallNeighborShade(gx, gy, h){
  let sh = 0;
  const probes = [[-1,0],[0,-1],[-1,-1],[-2,0],[0,-2],[-2,-1],[-1,-2]];
  for(const [dx,dy] of probes){
    const nx=gx+dx, ny=gy+dy;
    if(nx<0||ny<0||nx>=GW||ny>=GH) continue;
    const nt = grid[ny*GW+nx];
    if(nt!==BRICK && nt!==STEEL) continue;
    const nh = wallH3(nt);
    if(nh > h) sh = Math.max(sh, Math.min(0.42, (nh - h) / 42));
  }
  return sh;
}

let wallFaceSprites = null;
/** 预烘焙四种墙面（砖/钢 × 正面/侧面），y=0 为墙顶；倾斜角变化时由 rebuildFilters 重建 */
function buildWallFaceSprites(){
  const sc = 4;
  const mk = (steel, sideStyle) => {
    const t = steel ? STEEL : BRICK;
    const off = Math.abs(lift(wallH3(t)));   // v49.1：俯仰 >180° 后 lift 为负（高度朝屏幕下方），贴图高度取绝对值
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(T*sc));
    c.height = Math.max(1, Math.round(off*sc));
    const g = c.getContext('2d');
    g.scale(sc, sc);
    g.fillStyle = sideStyle
      ? (steel ? '#141a24' : '#1d1109')
      : (steel ? '#2b3547' : '#44291a');
    g.fillRect(0, 0, T, off);
    if(sideStyle){
      g.fillStyle = steel ? 'rgba(160,180,214,0.10)' : 'rgba(0,0,0,0.16)';
      for(let k=6; k<T; k+=10) g.fillRect(k, 0, 1.5, off);
    } else {
      // 顶部受光、底部压暗（图像 y=0 是墙顶）
      g.fillStyle = 'rgba(255,255,255,0.055)';
      g.fillRect(0, 0, T, off*0.38);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(0, off*0.55, T, off*0.45);
      if(steel){
        g.fillStyle = 'rgba(160,180,214,0.10)';
        for(let k=6; k<T; k+=10) g.fillRect(k, 0, 1.5, off);
      } else {
        g.fillStyle = 'rgba(0,0,0,0.22)';
        for(let yy=6; yy<off-3; yy+=6) g.fillRect(0, yy, T, 1);
      }
    }
    g.fillStyle = steel
      ? (sideStyle ? 'rgba(120,140,170,0.30)' : 'rgba(150,172,206,0.40)')
      : (sideStyle ? 'rgba(190,140,100,0.20)' : 'rgba(226,170,124,0.36)');
    g.fillRect(0, 0, T, 1.5);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(0, off-2, T, 2);
    return c;
  };
  wallFaceSprites = {
    brickFront: mk(false, false), brickSide: mk(false, true),
    steelFront: mk(true, false), steelSide: mk(true, true)
  };
}

/* 墙顶装饰：钢墙散热栅/警示条/检修灯，砖墙裂纹/苔藓/磨损角（纯视觉，由坐标哈希决定） */
function drawWallTopDressing(gx, gy, tx0, ty0, steel){
  const h = ((gx * 73856093) ^ (gy * 19349663)) >>> 0;
  if(steel){
    const kind = h % 7;
    if(kind === 0 || kind === 3){
      ctx.fillStyle = 'rgba(255,176,96,0.30)';
      ctx.fillRect(tx0+5, ty0+6, 12, 3);
      ctx.fillRect(tx0+8, ty0+11, 12, 3);
      ctx.fillStyle = 'rgba(10,14,22,0.30)';
      ctx.fillRect(tx0+5, ty0+17, 16, 2);
    } else if(kind === 1){
      ctx.fillStyle = 'rgba(10,14,22,0.42)';
      for(let k=0;k<3;k++) ctx.fillRect(tx0+8, ty0+7+k*5, 14, 2);
      ctx.fillStyle = 'rgba(160,190,230,0.20)';
      ctx.fillRect(tx0+7, ty0+6, 16, 1);
    } else if(kind === 2 || kind === 5){
      ctx.fillStyle = 'rgba(240,190,90,0.24)';
      ctx.fillRect(tx0+4, ty0+3, 22, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(tx0+4, ty0+5, 22, 1);
    } else if(kind === 4){
      ctx.fillStyle = 'rgba(120,220,255,0.28)';
      ctx.beginPath(); ctx.arc(tx0+T-8, ty0+8, 2.6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(220,250,255,0.7)';
      ctx.beginPath(); ctx.arc(tx0+T-8, ty0+8, 1.1, 0, TAU); ctx.fill();
    }
  } else {
    const kind = h % 6;
    if(kind === 0 || kind === 2){
      ctx.strokeStyle = 'rgba(20,10,6,0.28)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx0+7, ty0+5); ctx.lineTo(tx0+12, ty0+11); ctx.lineTo(tx0+10, ty0+17); ctx.lineTo(tx0+16, ty0+23);
      ctx.moveTo(tx0+12, ty0+11); ctx.lineTo(tx0+19, ty0+9);
      ctx.stroke();
    } else if(kind === 1 || kind === 4){
      ctx.fillStyle = 'rgba(105,150,80,0.22)';
      ctx.beginPath(); ctx.arc(tx0+8, ty0+21, 4.5, 0, TAU); ctx.arc(tx0+14, ty0+23, 3.2, 0, TAU); ctx.arc(tx0+21, ty0+22, 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(150,190,100,0.16)';
      ctx.beginPath(); ctx.arc(tx0+9, ty0+20, 1.8, 0, TAU); ctx.fill();
    } else if(kind === 3){
      ctx.fillStyle = 'rgba(30,15,8,0.28)';
      ctx.fillRect(tx0+3, ty0+T-6, 8, 3);
      ctx.fillStyle = 'rgba(255,210,170,0.12)';
      ctx.fillRect(tx0+3, ty0+T-7, 8, 1);
    }
  }
}

/**
 * 墙体：顶面用预烘焙贴图（保留砖/钢纹理），竖直面用预烘焙墙面纹理经局部仿射变换绘制。
 * 只在「该方向邻居不是实体」且该面朝向相机时绘制，连续墙块不会出现内缝。
 */
function drawWall3(gx, gy){
  const t = grid[gy*GW+gx];
  if(t!==BRICK && t!==STEEL) return;
  const x = gx*T, y = gy*T;
  const h3 = wallH3(t);
  const off = lift(h3);
  const steel = (t===STEEL);
  const fvx = -off*SIN_YAW, fvy = -off*COS_YAW;
  const nvx = fvx/off, nvy = fvy/off;
  const shade = wallNeighborShade(gx, gy, h3);
  const pt = pointLightAt(x + T/2, y + T/2);
  const litCol = pt.tint===1 ? '120,200,255' : (pt.tint===2 ? '255,246,220' : '255,180,90');
  const litA = Math.min(0.36, pt.e * 0.40);

  const drawFace = (ox, oy, ax, ay, sideStyle) => {
    ctx.save();
    // 局部坐标以墙面上缘为原点，y 向下；与预烘焙纹理方向一致
    ctx.transform(ax, ay, -nvx, -nvy, ox + fvx, oy + fvy);
    const sp = wallFaceSprites && (steel
      ? (sideStyle ? wallFaceSprites.steelSide : wallFaceSprites.steelFront)
      : (sideStyle ? wallFaceSprites.brickSide : wallFaceSprites.brickFront));
    if(sp){
      ctx.drawImage(sp, 0, 0, T, off);
    } else {
      ctx.fillStyle = sideStyle
        ? (steel ? '#141a24' : '#1d1109')
        : (steel ? '#2b3547' : '#44291a');
      ctx.fillRect(0, 0, T, off);
    }
    if(shade > 0.01){
      ctx.fillStyle = 'rgba(0,0,0,' + shade.toFixed(3) + ')';
      ctx.fillRect(0, 0, T, off);
    }
    if(litA > 0.005){
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(' + litCol + ',' + litA.toFixed(3) + ')';
      ctx.fillRect(0, 0, T, off);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  };

  // 朝相机的竖直面
  if(COS_YAW > 0.001 && !solidTile(gx, gy+1)) drawFace(x, y+T, 1, 0, false);
  if(COS_YAW < -0.001 && !solidTile(gx, gy-1)) drawFace(x, y, 1, 0, false);
  if(SIN_YAW > 0.001 && !solidTile(gx+1, gy)) drawFace(x+T, y, 0, 1, true);
  if(SIN_YAW < -0.001 && !solidTile(gx-1, gy)) drawFace(x, y, 0, 1, true);

  // 顶面贴图
  const tx0 = x + fvx, ty0 = y + fvy;
  const sprite = steel ? (tileSprites && tileSprites.steel)
                       : (tileSprites && tileSprites.brick[(gx*3+gy*5)&3]);
  if(sprite){
    ctx.drawImage(sprite, tx0, ty0, T, T);
  } else {
    ctx.fillStyle = steel ? '#4e5769' : '#7a4b32';
    ctx.fillRect(tx0, ty0, T, T);
  }
  // 顶面装饰（低画质跳过）
  if((OPT.perf | 0) > 0) drawWallTopDressing(gx, gy, tx0, ty0, steel);
  // 顶面北缘受光棱
  if(!solidTile(gx, gy-1)){
    ctx.fillStyle = steel ? 'rgba(190,206,240,0.34)' : 'rgba(255,198,152,0.26)';
    ctx.fillRect(tx0, ty0, T, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(tx0, ty0+T-4, T, 4);
  }
  // 顶面遮挡/点光
  if(shade > 0.01){
    ctx.fillStyle = 'rgba(0,0,0,' + shade.toFixed(3) + ')';
    ctx.fillRect(tx0, ty0, T, T);
  }
  if(litA > 0.005){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(' + litCol + ',' + litA.toFixed(3) + ')';
    ctx.fillRect(tx0, ty0, T, T);
    ctx.restore();
  }
}

/** 一辆坦克的 3D 总装：履带 → 车体 → 炮塔 → 炮管 */
function drawTank3(cx, cy, ang, tang, base, opts){
  const flash = opts.flash;
  const lk = opts.look || null;                 // 仅玩家传改装数据，敌人用默认外观
  const hullIdx = lk ? (lk.hull|0) : 0;
  const turIdx  = lk ? (lk.turret|0) : 0;
  const trackIdx= lk ? (lk.track|0) : 0;
  const gadgetIdx = lk ? (lk.gadget|0) : 0;
  const decalIdx = lk ? (lk.decal|0) : 0;
  const sc = opts.size || 1;
  const hf = (HULLF[hullIdx] || 1) * sc;         // 车体尺寸系数（含敌人尺寸）
  const trackW = Math.max(4, TRACKW[trackIdx] || 6) * sc;
  // P1-9：2D 回退同步 D7 BOSS 高度（hs=ts=1+0.5*(sc-1)；普通车 hs=sc、ts=1，与 glTankHeights 同式）
  const HH3 = hullH3 * (opts.boss ? 1 + 0.5 * (sc - 1) : sc);
  const TH3 = turretH3 * (opts.boss ? 1 + 0.5 * (sc - 1) : 1);

  const hullHSL = base.hull;
  const turHSL  = base.turret || base.hull;
  const top   = flash ? '#ffffff' : shadeOf(hullHSL, 1.00);
  const front = flash ? '#f2f2f2' : shadeOf(hullHSL, 0.60);
  const side  = flash ? '#d8d8d8' : shadeOf(hullHSL, 0.42);
  const trk   = flash ? '#e8e8e8' : shadeOf(base.track, 1.00);
  const trkF  = flash ? '#d0d0d0' : shadeOf(base.track, 0.58);
  const trkS  = flash ? '#c0c0c0' : shadeOf(base.track, 0.40);
  const edge  = 'rgba(4,3,8,0.72)';
  const hullL = 30*hf, hullWd = 20*hf;
  const _prevPtE = _ptE;
  _ptE = Math.min(0.9, pointLightAt(cx, cy).e);

  // 履带：局部 ±y 两条，比车体装甲低一档，露出外缘
  const px = -Math.sin(ang), py = Math.cos(ang);
  const trackOff = 11*hf;
  for(const sgn of [-1, 1]){
    box3(cx + px*trackOff*sgn, cy + py*trackOff*sgn, ang, 27*hf, trackW, 0, HH3 - 1, trk, trkF, trkS, edge);
  }
  // 履带滚动的纹路：沿履带顶面按行驶距离滚动
  {
    const tLen = 27*hf, wrap = 6*sc;
    const phase = (((opts.tread || 0) % wrap) + wrap) % wrap;
    const zMark = HH3 - 1 + 0.12;
    const mx2 = hx(zMark), my2 = hy(zMark);
    const cc2 = Math.cos(ang), ss2 = Math.sin(ang);
    const markCol = 'rgba(0,0,0,0.42)';
    for(const sgn of [-1,1]){
      const lyC = trackOff*sgn;
      const hwy = trackW*0.38;
      for(let lx = -tLen/2 + phase - wrap; lx < tLen/2; lx += wrap){
        if(lx < -tLen/2 || lx > tLen/2 - 2) continue;
        const cxl = lx + 0.9*sc, hwx = 1.2*sc;
        const pts = [[cxl-hwx, lyC-hwy],[cxl+hwx, lyC-hwy],[cxl+hwx, lyC+hwy],[cxl-hwx, lyC+hwy]];
        const q = pts.map(([lx2, ly2]) => [
          cx + lx2*cc2 - ly2*ss2 + mx2,
          cy + lx2*ss2 + ly2*cc2 + my2
        ]);
        quad(q[0][0],q[0][1], q[1][0],q[1][1], q[2][0],q[2][1], q[3][0],q[3][1], markCol);
      }
    }
  }
  // 车体装甲
  box3(cx, cy, ang, hullL, hullWd, 0, HH3, top, front, side, edge);
  // 装甲板接缝 + 铆钉
  {
    const cc = Math.cos(ang), ss = Math.sin(ang);
    const ox2 = hx(HH3), oy2 = hy(HH3);
    const P2 = (lx, ly) => [cx + lx*cc - ly*ss + ox2, cy + lx*ss + ly*cc + oy2];
    const seamY = hullWd*0.4, seamX = hullL*0.37;
    ctx.strokeStyle = 'rgba(0,0,0,0.20)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    let a1 = P2(-seamX, -seamY), a2 = P2(seamX, -seamY);
    ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]);
    a1 = P2(-seamX, seamY); a2 = P2(seamX, seamY);
    ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]);
    ctx.stroke();
    ctx.fillStyle = flash ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.38)';
    for(const [lx, ly] of [[-seamX, -seamY*0.75],[seamX, -seamY*0.75],[-seamX, seamY*0.75],[seamX, seamY*0.75]]){
      const pp = P2(lx, ly);
      ctx.fillRect(pp[0]-1.1, pp[1]-1.1, 2.2, 2.2);
    }
    if(decalIdx) drawDecal3(cx, cy, ang, HH3, hullL, hullWd, decalIdx, flash ? '#ffffff' : shadeOf(hullHSL, 1.55));
  }

  // 炮塔略偏车尾
  const tcx = cx - Math.cos(ang)*3*hf, tcy = cy - Math.sin(ang)*3*hf;
  const turSize = ((turIdx===7 || turIdx===3 || turIdx===6) ? 11 : 10) * sc;
  // 炮管规格（每个炮塔对应的炮管列表）
  const BARRELS = [
    [{y:0, len:30, w:8, brake:true}],
    [{y:-3.4, len:26, w:5}, {y:3.4, len:26, w:5}],
    [{y:0, len:38, w:7, brake:true}],
    [{y:-4.5, len:17, w:4}, {y:0, len:17, w:4}, {y:4.5, len:17, w:4}],
    [{y:0, len:42, w:5, glow:true}],
    [{y:-4.5, len:28, w:5}, {y:4.5, len:28, w:5}],
    [{y:-4.8, len:15, w:3.5}, {y:-1.6, len:15, w:3.5}, {y:1.6, len:15, w:3.5}, {y:4.8, len:15, w:3.5}],
    [{y:0, len:34, w:11, brake:true}]
  ];
  const specs = BARRELS[turIdx] || BARRELS[0];
  const bz0 = HH3 + 1.2, bz1 = HH3 + 2.8;
  const tpx = -Math.sin(tang), tpy = Math.cos(tang);
  const kickN = clamp((opts.kick || 0) / 0.12, 0, 1);
  const recoil = kickN * 3.4;
  const barrelTop = flash ? '#ffffff' : shadeOf(base.track, 1.00);
  const barrelFront = flash ? '#e0e0e0' : shadeOf(base.track, 0.52);
  const barrelSide = flash ? '#c8c8c8' : shadeOf(base.track, 0.34);
  for(const b of specs){
    const L = b.len*sc, W = b.w*sc, Y = b.y*sc, RC = recoil*sc;
    const bx = tcx + Math.cos(tang)*(L/2 - RC) + tpx*Y;
    const by = tcy + Math.sin(tang)*(L/2 - RC) + tpy*Y;
    box3(bx, by, tang, L, W, bz0, bz1, barrelTop, barrelFront, barrelSide, edge);
    if(b.brake){
      const mx = tcx + Math.cos(tang)*(L-3*sc - RC) + tpx*Y;
      const my = tcy + Math.sin(tang)*(L-3*sc - RC) + tpy*Y;
      box3(mx, my, tang, 6*sc, W+3*sc, bz0, bz1,
           flash ? '#ffffff' : shadeOf(base.track, 1.08),
           shadeOf(base.track, 0.5), shadeOf(base.track, 0.32), edge);
    }
    if(b.glow){
      const gx1 = tcx + Math.cos(tang)*(L*0.55 - RC) + tpx*Y;
      const gy1 = tcy + Math.sin(tang)*(L*0.55 - RC) + tpy*Y;
      const gx2 = tcx + Math.cos(tang)*(L-4*sc - RC) + tpx*Y;
      const gy2 = tcy + Math.sin(tang)*(L-4*sc - RC) + tpy*Y;
      const oz = bz1 + 0.3;
      const ogx = hx(oz), ogy = hy(oz);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(140,210,255,0.85)';
      ctx.lineWidth = 2*sc;
      ctx.beginPath(); ctx.moveTo(gx1 + ogx, gy1 + ogy); ctx.lineTo(gx2 + ogx, gy2 + ogy); ctx.stroke();
      ctx.restore();
    }
  }

  // 炮塔底座
  box3(tcx, tcy, tang, 15*sc, 15*sc, HH3, HH3 + 1.4,
       shadeOf(turHSL, 0.55), shadeOf(turHSL, 0.36), shadeOf(turHSL, 0.26), null);
  const tTop = flash ? '#ffffff' : shadeOf(turHSL, 1.00);
  box3(tcx, tcy, tang, turSize, turSize, HH3 + 1, HH3 + TH3,
       tTop, flash ? '#f0f0f0' : shadeOf(turHSL, 0.54), flash ? '#dcdcdc' : shadeOf(turHSL, 0.34), edge);
  box3(tcx, tcy, tang, 4*sc, 4*sc, HH3 + TH3, HH3 + TH3 + 1.4,
       flash ? '#ffffff' : shadeOf(turHSL, 1.30), shadeOf(turHSL, 0.72), shadeOf(turHSL, 0.52), edge);

  // ---- BOSS 额外结构：两侧炮舱 + 反应核心环 ----
  if(opts.boss){
    const ccB = Math.cos(ang), ssB = Math.sin(ang);
    const hot = !!opts.phase2;
    for(const sgn of [-1,1]){
      const lx = -hullL*0.08, ly = sgn*(hullWd/2 + 4*sc);
      const wx = cx + lx*ccB - ly*ssB, wy = cy + lx*ssB + ly*ccB;
      box3(wx, wy, tang, 16*sc, 8*sc, HH3*0.4, HH3*0.95, top, front, side, edge);
      const bx2 = wx + Math.cos(tang)*(13*sc), by2 = wy + Math.sin(tang)*(13*sc);
      box3(bx2, by2, tang, 14*sc, 4*sc, HH3*0.55, HH3*0.85, barrelTop, barrelFront, barrelSide, edge);
    }
    const zc = HH3 + 0.6;
    const gx0b = cx + hx(zc), gy0b = cy + hy(zc);
    const pul = 0.65 + 0.35*Math.sin(S.t*(hot ? 9 : 4));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hot
      ? 'rgba(255,105,80,'+(0.48+0.35*pul).toFixed(3)+')'
      : 'rgba(255,120,170,'+(0.40+0.30*pul).toFixed(3)+')';
    ctx.lineWidth = (hot ? 3.0 : 2.2)*sc;
    ctx.beginPath(); ctx.ellipse(gx0b, gy0b, hullL*0.36, hullWd*0.30*COS_TA, 0, 0, TAU); ctx.stroke();
    if(hot){
      ctx.strokeStyle = 'rgba(255,220,140,'+(0.22+0.28*pul).toFixed(3)+')';
      ctx.lineWidth = 1.6*sc;
      ctx.beginPath(); ctx.ellipse(gx0b, gy0b, hullL*0.47, hullWd*0.39*COS_TA, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  // 枪口闪光（开火瞬间）
  if(kickN > 0.02){
    const fz2 = bz1 + 0.5;
    const fxoff = hx(fz2), fyoff = hy(fz2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for(const b of specs){
      const L = b.len*sc, Y = b.y*sc, RC = recoil*sc;
      const fx2 = tcx + Math.cos(tang)*(L - 4*sc - RC) + tpx*Y + fxoff;
      const fy2 = tcy + Math.sin(tang)*(L - 4*sc - RC) + tpy*Y + fyoff;
      const rr = (4 + 5.5*kickN) * (specs.length > 2 ? 0.8 : 1) * (0.75 + 0.25*sc);
      ctx.fillStyle = 'rgba(255,220,150,' + (0.65*kickN).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(fx2, fy2, rr, rr*0.62, tang, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,230,' + (0.75*kickN).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(fx2, fy2, rr*0.45, rr*0.32, tang, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ---- 附件外观 ----
  if(lk){
    const g = PARTS.gadget[gadgetIdx] || null;
    const fx = g ? g.fx : '';
    const cc = Math.cos(ang), ss = Math.sin(ang);
    const l2w = (lx, ly, z) => [cx + lx*cc - ly*ss + hx(z||0), cy + lx*ss + ly*cc + hy(z||0)];
    if(fx === 'turbo'){
      const p = 0.55 + 0.45*Math.sin(S.t*16);
      const [wx, wy] = l2w(-hullL/2 - 2, 0, 4);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,170,80,'+(0.45*p)+')';
      ctx.beginPath(); ctx.ellipse(wx, wy, 7*(0.7+0.5*p), 7*(0.7+0.5*p)*COS_TA, ang, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,190,'+(0.7*p)+')';
      ctx.beginPath(); ctx.ellipse(wx, wy, 3.5*(0.7+0.4*p), 3.5*(0.7+0.4*p)*COS_TA, ang, 0, TAU); ctx.fill();
      ctx.restore();
    } else if(fx === 'sidegun'){
      for(const sgn of [-1,1]){
        const [wx, wy] = l2w(4, sgn*(hullWd/2 + 2), HH3*0.5);
        box3(wx, wy, tang, 12, 4, HH3*0.4, HH3*0.4 + 4, barrelTop, barrelFront, barrelSide, edge);
      }
    } else if(fx === 'bumper'){
      for(const [sx, sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        const [wx, wy] = l2w(sx*(hullL/2 - 3), sy*(hullWd/2 - 2), 3);
        ctx.fillStyle = flash ? '#ffffff' : shadeOf(base.track, 1.0);
        ctx.beginPath(); ctx.ellipse(wx, wy, 3.2, 3.2*COS_TA, 0, 0, TAU); ctx.fill();
      }
    } else if(fx === 'wings'){
      const flp = Math.sin(S.t*6)*1.2;
      for(const sgn of [-1,1]){
        const pts = [[-hullL/2+4, sgn*3], [-hullL/2-8-flp, sgn*(hullWd/2+8)],
                     [-hullL/2-8-flp, sgn*(hullWd/2+1)], [-hullL/2+4, sgn*(hullWd/2-1)]];
        ctx.beginPath();
        pts.forEach(([lx, ly], k) => { const [wx, wy] = l2w(lx, ly, 6); if(k===0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy); });
        ctx.closePath();
        ctx.fillStyle = flash ? '#ffffff' : shadeOf(turHSL, 0.85);
        ctx.fill();
      }
    } else if(fx === 'plates'){
      for(const sgn of [-1,1]){
        const [wx, wy] = l2w(0, sgn*(hullWd/2 + 1), HH3*0.85);
        box3(wx, wy, ang, hullL*0.86, 3, HH3*0.55, HH3*0.85, trk, trkF, trkS, edge);
      }
    } else if(fx === 'reactor'){
      const p = 0.55 + 0.45*Math.sin(S.t*5);
      const zr = HH3 + TH3 + 2;
      const rcx = tcx + hx(zr), rcy = tcy + hy(zr);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(120,220,255,'+(0.5*p)+')';
      ctx.beginPath(); ctx.ellipse(rcx, rcy, (6+3*p)*sc, (6+3*p)*sc*COS_TA, 0, 0, TAU); ctx.fill();
      ctx.restore();
    } else if(fx === 'drone'){
      const a = S.t*1.5;
      const [dx, dy] = l2w(Math.cos(a)*11, Math.sin(a)*9, HH3 + 9);
      ctx.fillStyle = '#7fe0a8';
      ctx.beginPath(); ctx.ellipse(dx, dy, 3.5, 3.5*COS_TA, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx-1, dy-1, 2, 2);
    } else if(fx === 'shield'){
      const p = 0.5 + 0.5*Math.sin(S.t*4);
      const rr = 21 + 2*p;
      ctx.strokeStyle = 'rgba(140,220,255,'+(0.35+0.3*p)+')';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx + hx(2), cy + hy(2), rr, rr*COS_TA, 0, 0, TAU); ctx.stroke();
    } else if(fx === 'radar'){
      const a = S.t*2.2;
      const [rx, ry] = l2w(Math.cos(a)*10, Math.sin(a)*10, HH3 + TH3 + 1);
      ctx.strokeStyle = '#9fe6c8'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      const rz = HH3 + TH3 + 1;
      ctx.moveTo(tcx + hx(rz), tcy + hy(rz));
      ctx.lineTo(rx, ry);
      ctx.stroke();
    }
  }

  // 词缀环
  if(opts.affix){
    const zr = HH3 + TH3 + 4;
    const rcx = cx + hx(zr), rcy = cy + hy(zr);
    const ac = opts.affix==='shield' ? 'rgba(120,200,255,0.85)'
             : opts.affix==='swift'  ? 'rgba(255,224,110,0.85)'
             : opts.affix==='split'  ? 'rgba(127,224,168,0.85)'
             : 'rgba(255,110,110,0.9)';
    ctx.strokeStyle = ac; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(rcx, rcy, 19*(opts.size||1), 11*(opts.size||1), 0, 0, TAU); ctx.stroke();
  }
  // 血条（屏幕对齐，不随相机旋转/倾斜）
  if(opts.maxhp && opts.hp < opts.maxhp){
    const zBar = HH3 + TH3 + 12;
    const dv = projectDevice(cx, cy, zBar);
    const bw = 20*(opts.size||1);
    ctx.save();
    ctx.setTransform(ZS, 0, 0, ZS, dv.x, dv.y);
    ctx.fillStyle='rgba(0,0,0,0.65)'; ctx.fillRect(-bw/2, 0, bw, 3);
    ctx.fillStyle=opts.barCol||'#ffffff';
    ctx.fillRect(-bw/2, 0, bw*clamp(opts.hp/opts.maxhp,0,1), 3);
    ctx.restore();
  }
  _ptE = _prevPtE;
}

/** 车体顶面的 3D 徽记：局部坐标手动投影，保证倾斜下不变形 */
function drawDecal3(cx, cy, ang, z, len, wid, idx, col){
  const cc = Math.cos(ang), ss = Math.sin(ang);
  const dz = z + 0.15;
  const P2 = (lx, ly) => [cx + lx*cc - ly*ss + hx(dz), cy + lx*ss + ly*cc + hy(dz)];
  const poly = (pts) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    pts.forEach(([lx, ly], i) => { const [x, y] = P2(lx, ly); if(i===0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath(); ctx.fill();
  };
  const L = len*0.5, W = wid*0.5;
  if(idx===1){
    poly([[-L*0.45, -W*0.65],[L*0.45, -W*0.65],[L*0.45, -W*0.45],[-L*0.45, -W*0.45]]);
    poly([[-L*0.45, W*0.45],[L*0.45, W*0.45],[L*0.45, W*0.65],[-L*0.45, W*0.65]]);
  } else if(idx===2){
    poly([[-3,-3],[3,-3],[3,3],[-3,3]]);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    for(const [dx,dy] of [[-1.2,-1],[1.2,-1]]){ const [x,y]=P2(dx,dy); ctx.fillRect(x-0.8,y-0.8,1.6,1.6); }
  } else if(idx===3){
    poly([[L*0.5, 0],[0, -W*0.4],[-L*0.4, 0],[0, W*0.4]]);
  } else if(idx===4){
    poly([[0, -W*0.5],[L*0.35, 0],[0, W*0.5],[-L*0.35, 0]]);
  } else if(idx===5){
    poly([[-L*0.3,-1.2],[L*0.3,-1.2],[L*0.3,1.2],[-L*0.3,1.2]]);
    ctx.strokeStyle = col; ctx.lineWidth = 1.4;
    let [x1,y1]=P2(-L*0.3,-W*0.5), [x2,y2]=P2(L*0.3,W*0.5);
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    [x1,y1]=P2(-L*0.3,W*0.5); [x2,y2]=P2(L*0.3,-W*0.5);
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  } else if(idx===6){
    for(let i=-2;i<=2;i++){ const [x,y]=P2(L*0.3, i*W*0.3); ctx.fillStyle = col; ctx.fillRect(x-1,y-1,2,2); }
  } else if(idx===7){
    poly([[-L*0.3, W*0.3],[-L*0.1, -W*0.5],[0, -W*0.1],[L*0.15, -W*0.55],[L*0.35, W*0.3]]);
  } else if(idx===8){
    poly([[L*0.05,-W*0.6],[-L*0.2, W*0.1],[0, W*0.1],[-L*0.05, W*0.6],[L*0.25,-W*0.1],[L*0.05,-W*0.1]]);
  } else if(idx===9){
    for(let i=0;i<3;i++) for(let j=0;j<3;j++){
      if((i+j)%2===0){
        const x0=(i-1.5)*L*0.28, y0=(j-1.5)*W*0.28;
        poly([[x0,y0],[x0+L*0.28,y0],[x0+L*0.28,y0+W*0.28],[x0,y0+W*0.28]]);
      }
    }
  } else if(idx===10){
    poly([[-L*0.35,-1.5],[L*0.35,-1.5],[L*0.35,1.5],[-L*0.35,1.5]]);
    poly([[-1.5,-W*0.5],[1.5,-W*0.5],[1.5,W*0.5],[-1.5,W*0.5]]);
  }
}

