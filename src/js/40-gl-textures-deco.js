function _prewarmThemeCaches(){
  const curTh = S.theme | 0;
  try{
    GL.floorDetailCache = GL.floorDetailCache || {};
    for(let t = 0; t < THEMES.length; t++){
      const key = W + 'x' + H + '|' + t + '|' + ART_KEY + '|0';
      if(!_floorBaseCache.has(key)){
        S.theme = t;
        _floorBaseCache.set(key, buildArtFloorBase(TH(t)));
      }
      const dk = t + '|' + ART_KEY;
      if(!GL.floorDetailCache[dk]){
        const dt = new THREE.CanvasTexture(buildFloorDetailCanvas(t));
        dt.wrapS = THREE.RepeatWrapping; dt.wrapT = THREE.RepeatWrapping;
        dt.magFilter = THREE.LinearFilter; dt.minFilter = THREE.LinearMipmapLinearFilter;
        dt.anisotropy = 4;
        GL.floorDetailCache[dk] = dt;
      }
    }
  }catch(e){ /* 预热失败不致命：对局中按原路径惰性构建 */ }
  finally{ S.theme = curTh; }
}
/* 坦克共享磨损贴图（乘在车体/炮塔基色上）：暗斑 + 划痕；强度由 ART.mat.wear 控制 */
/* 高度画布（灰度）→ 法线贴图（Sobel，平铺） */
function normalFromHeight(cvH, strength){
  const S = cvH.width, H2 = cvH.height;
  const src = cvH.getContext('2d').getImageData(0, 0, S, H2).data;
  const out = new Uint8Array(S * H2 * 4);
  const hv = (x, y) => { x = (x + S) % S; y = (y + H2) % H2; return src[(y * S + x) * 4] / 255; };
  const k = strength || 3.0;
  for(let y = 0; y < H2; y++) for(let x = 0; x < S; x++){
    const dx = (hv(x + 1, y) - hv(x - 1, y)) * k, dy = (hv(x, y + 1) - hv(x, y - 1)) * k;
    const nx = -dx, ny = -dy, nz = 1, il = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
    const i = (y * S + x) * 4;
    out[i] = Math.round((nx * il * 0.5 + 0.5) * 255);
    out[i + 1] = Math.round((ny * il * 0.5 + 0.5) * 255);
    out[i + 2] = Math.round((nz * il * 0.5 + 0.5) * 255);
    out[i + 3] = 255;
  }
  const t = new THREE.DataTexture(out, S, H2, THREE.RGBAFormat);
  t.flipY = true; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
/* M2 车体三件套（256²）：① 颜色（底白乘基色 + 斑驳/划痕/铆钉/焊缝/编号）② 粗糙度（磨损处更光滑）③ 法线（高度 Sobel） */
function buildTankTexSet(){
  const S = 256, w = Math.max(0.2, ART.mat.wear || 0.5);
  const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  const hc = document.createElement('canvas'); hc.width = S; hc.height = S; const hg = hc.getContext('2d');
  const rc = document.createElement('canvas'); rc.width = S; rc.height = S; const rg = rc.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  rg.fillStyle = '#ececec'; rg.fillRect(0, 0, S, S);       // 基础粗糙度 ≈ 0.93×scalar（几乎不改）
  // 斑驳（颜色略暗 / 高度略低 / 粗糙度略高=油污）
  for(let i = 0; i < 80; i++){
    const x = _ar(i * 5 + 1) * S, y = _ar(i * 5 + 2) * S, rr = 6 + _ar(i * 5 + 3) * 22;
    const gr = g.createRadialGradient(x, y, 1, x, y, rr);
    gr.addColorStop(0, 'rgba(40,34,30,' + (0.06 * w + _ar(i * 5 + 4) * 0.08 * w).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(40,34,30,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
    hg.fillStyle = 'rgba(104,104,104,0.10)'; hg.beginPath(); hg.arc(x, y, rr, 0, TAU); hg.fill();
  }
  // 划痕（颜色深 + 高度凹 + 磨损处更光滑）
  for(let i = 0; i < 44; i++){
    const x = _ar(i * 9 + 1) * S, y = _ar(i * 9 + 2) * S, l = 12 + _ar(i * 9 + 3) * 46, a = _ar(i * 9 + 4) * Math.PI;
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
    g.strokeStyle = 'rgba(34,28,24,' + ((0.20 + _ar(i * 9 + 5) * 0.22) * w).toFixed(3) + ')'; g.lineWidth = 1 + (_ar(i * 9 + 6) > 0.72 ? 1 : 0);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    hg.strokeStyle = 'rgba(36,36,36,0.6)'; hg.lineWidth = 1.6; hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x2, y2); hg.stroke();
    rg.strokeStyle = 'rgba(70,70,70,0.55)'; rg.lineWidth = 1.8; rg.beginPath(); rg.moveTo(x, y); rg.lineTo(x2, y2); rg.stroke();
  }
  // 铆钉（圆环 + 高度凸 + 磨亮边）
  for(const [rx, ry] of [[34,40],[222,40],[34,216],[222,216],[128,128]]){
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.arc(rx + 1.5, ry + 1.5, 5.2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(236,236,236,0.96)'; g.beginPath(); g.arc(rx, ry, 4.2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(rx - 1.3, ry - 1.3, 1.5, 0, TAU); g.fill();
    hg.fillStyle = '#f2f2f2'; hg.beginPath(); hg.arc(rx, ry, 5, 0, TAU); hg.fill();
    rg.fillStyle = 'rgba(70,70,70,0.8)'; rg.beginPath(); rg.arc(rx, ry, 5.4, 0, TAU); rg.fill();
  }
  // 焊缝（横线 + 鱼鳞点）与军需编号
  g.strokeStyle = 'rgba(30,24,20,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 170.5); g.lineTo(S, 170.5); g.stroke();
  hg.strokeStyle = 'rgba(220,220,220,0.7)'; hg.lineWidth = 2; hg.beginPath(); hg.moveTo(0, 170.5); hg.lineTo(S, 170.5); hg.stroke();
  for(let x = 0; x < S; x += 8){ g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, 167, 4, 2); }
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(44, 96, 34, 8); g.fillRect(44, 108, 22, 8);
  g.fillStyle = 'rgba(20,16,14,0.5)'; g.font = 'bold 30px monospace'; g.fillText('07', 170, 118);
  return { color: _texFromCanvas(c), rough: _texFromCanvas(rc), normal: normalFromHeight(hc, 2.6) };
}
/* 胶片颗粒（C 方向高档用，2D 覆盖层，仅作用于 GL 世界之上、UI 之下） */
function buildGrainCanvas(){
  const c = document.createElement('canvas'); c.width = 160; c.height = 160; const g = c.getContext('2d');
  const id = g.createImageData(160, 160), d = id.data;
  for(let i = 0; i < d.length; i += 4){
    const v = _ar(i * 0.731 + 3.3) > 0.5 ? 255 : 0;
    d[i] = d[i+1] = d[i+2] = v; d[i+3] = Math.floor(_ar(i * 0.317 + 7.7) * 255);
  }
  g.putImageData(id, 0, 0);
  return c;
}

/* F2：地面平铺细节贴图挂到 floorMat —— 片元里把 128 灰中性的细节图乘到烘焙底色（vUv*repeat，repeat = 世界尺寸/120） */
function glFloorDetailPatch(mat){
  mat.userData.detail = { t:{ value:null }, rep:{ value:new THREE.Vector2(1, 1) } };
  mat.onBeforeCompile = function(shader){
    const dt = mat.userData.detail;
    shader.uniforms.uDetail = dt.t; shader.uniforms.uDetailRep = dt.rep;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDetail;\nuniform vec2 uDetailRep;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\n  diffuseColor.rgb *= texture2D( uDetail, vUv * uDetailRep ).rgb * 2.0;\n#endif');
  };
  mat.customProgramCacheKey = function(){ return 'glFloorDetail'; };
  mat.needsUpdate = true;
}
/* F2 细节图（256²，平铺 1 张 = 4 格 = 120 世界 px；#808080 为中性，亮/暗图案按主题切换） */
function buildFloorDetailCanvas(theme){
  // v44 P0-03a（面工）：forge 画风五主题统一走 512² 材料级无缝肌理；旧画风仍走 v43 256²
  if(ART_KEY === 'forge') return surfBuildDetailCanvas(theme);
  const S = 256, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for(let i = 0; i < 2600; i++){
    const x = _ar(i * 3.1 + 1) * S, y = _ar(i * 3.1 + 2) * S, v = _ar(i * 3.1 + 3);
    g.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
    g.fillRect(x, y, 1 + (v > 0.86 ? 1 : 0), 1 + (v < 0.1 ? 1 : 0));
  }
  const wrapLine = (x0, y0, x1, y1, col, lw) => {
    g.strokeStyle = col; g.lineWidth = lw || 1;
    for(const ox of [-S, 0, S]) for(const oy of [-S, 0, S]){
      if(x0 + ox > S + 4 || x1 + ox < -4 || y0 + oy > S + 4 || y1 + oy < -4) continue;
      g.beginPath(); g.moveTo(x0 + ox, y0 + oy); g.lineTo(x1 + ox, y1 + oy); g.stroke();
    }
  };
  if(theme === 1){
    // 熔炉：焦黑斑 + 余烬亮点
    for(let i = 0; i < 16; i++){
      const x = _ar(i * 7 + 11) * S, y = _ar(i * 7 + 12) * S, r = 8 + _ar(i * 7 + 13) * 22;
      const sg = g.createRadialGradient(x, y, 1, x, y, r);
      sg.addColorStop(0, 'rgba(20,16,14,0.20)'); sg.addColorStop(1, 'rgba(20,16,14,0)');
      g.fillStyle = sg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for(let i = 0; i < 34; i++){
      g.fillStyle = 'rgba(255,196,128,0.40)'; g.fillRect(_ar(i * 5 + 51) * S, _ar(i * 5 + 52) * S, 2, 1);
    }
  } else if(theme === 2){
    // 泥沼：苔绿斑点 + 湿痕
    for(let i = 0; i < 60; i++){
      const x = _ar(i * 6 + 3) * S, y = _ar(i * 6 + 4) * S, r = 3 + _ar(i * 6 + 5) * 9;
      g.fillStyle = 'rgba(110,150,110,0.22)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    for(let i = 0; i < 10; i++){
      const x = _ar(i * 9 + 21) * S, y = _ar(i * 9 + 22) * S, r = 14 + _ar(i * 9 + 23) * 22;
      const sg = g.createRadialGradient(x, y, 1, x, y, r);
      sg.addColorStop(0, 'rgba(30,44,40,0.30)'); sg.addColorStop(1, 'rgba(30,44,40,0)');
      g.fillStyle = sg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  } else if(theme === 3){
    // 废墟：细裂纹 + 碎屑
    for(let i = 0; i < 16; i++){
      let x = _ar(i * 8 + 1) * S, y = _ar(i * 8 + 2) * S;
      g.strokeStyle = 'rgba(12,10,8,0.42)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
      for(let k = 0; k < 4; k++){ x += (_ar(i * 8 + 3 + k) - 0.5) * 42; y += (_ar(i * 8 + 7 + k) - 0.5) * 42; g.lineTo(x, y); }
      g.stroke();
    }
    for(let i = 0; i < 40; i++){ g.fillStyle = 'rgba(220,200,170,0.20)'; g.fillRect(_ar(i * 4 + 61) * S, _ar(i * 4 + 62) * S, 2 + _ar(i * 4 + 63) * 3, 2); }
  } else if(theme === 4){
    // 砂岩：风纹短线 + 浮尘亮粒
    for(let i = 0; i < 44; i++){
      const x0 = _ar(i * 9 + 1) * S, y0 = _ar(i * 9 + 2) * S, l = 14 + _ar(i * 9 + 3) * 26, sl = (_ar(i * 9 + 4) - 0.5) * 5;
      wrapLine(x0, y0, x0 + l, y0 + sl, 'rgba(255,232,190,0.20)', 1);
    }
    for(let i = 0; i < 70; i++){ g.fillStyle = 'rgba(255,240,205,0.22)'; g.fillRect(_ar(i * 4 + 71) * S, _ar(i * 4 + 72) * S, 1, 1); }
  } else {
    // 荒野：干草细丝 + 细裂纹
    for(let i = 0; i < 46; i++){
      const x0 = _ar(i * 9 + 5) * S, y0 = _ar(i * 9 + 6) * S, l = 8 + _ar(i * 9 + 7) * 16, a = _ar(i * 9 + 8) * Math.PI;
      wrapLine(x0, y0, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l, 'rgba(220,208,150,0.24)', 1);
    }
    for(let i = 0; i < 10; i++){
      let x = _ar(i * 8 + 31) * S, y = _ar(i * 8 + 32) * S;
      g.strokeStyle = 'rgba(14,14,12,0.30)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
      for(let k = 0; k < 3; k++){ x += (_ar(i * 8 + 33 + k) - 0.5) * 30; y += (_ar(i * 8 + 37 + k) - 0.5) * 30; g.lineTo(x, y); }
      g.stroke();
    }
  }
  return c;
}
/* P1-4 墙根锈带贴图（64×48；底边最浓向上渐隐 + 竖向流痕；白色 = 强度，颜色取材质 color=ART.tok.rust） */
function buildRustBandTex(){
  const W2 = 64, H2 = 48, c = document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d');
  g.fillStyle = '#000000'; g.fillRect(0, 0, W2, H2);
  const gr = g.createLinearGradient(0, 0, 0, H2);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.30)'); gr.addColorStop(1, 'rgba(255,255,255,0.95)');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(6, H2); g.lineTo(9, 18); g.lineTo(16, 22); g.lineTo(22, 8); g.lineTo(28, 20); g.lineTo(36, 14); g.lineTo(44, 24); g.lineTo(52, 16); g.lineTo(58, H2); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for(const dx of [18, 34, 50]) g.fillRect(dx, 14 + (dx % 7), 2, H2 - 14);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
/* W3 装饰小件：每主题一套合并几何（盒/柱/锥），InstancedMesh 单 draw call，纯视觉无碰撞 */
function buildDecoGeo(theme){
  const P2 = [];
  if(theme === 1){
    // 熔炉：火花格栅（立柱 + 横条）+ 铁链坠
    P2.push([5.0, 1.2, 0.8, 0, 5.2, 0]); P2.push([5.0, 1.2, 0.8, 0, 2.8, 0]); P2.push([5.4, 0.9, 1.2, 0, 0.5, 0]);
    for(const sx of [-2.2, 2.2]) P2.push({ g:'cyl', rt:0.5, rb:0.6, h:6.6, seg:5, x:sx, y:3.3, z:0 });
    P2.push({ g:'cyl', rt:0.28, rb:0.34, h:5, seg:5, x:5.2, y:5.4, z:0 });
    P2.push([1.6, 1.4, 1.6, 5.2, 2.6, 0]);
  } else if(theme === 2){
    // 泥沼：芦苇交叉面片（三片薄盒）+ 木桩
    for(const a of [0, 1.05, -1.05]) P2.push({ g:'box', w:0.5, h:8.5, d:2.6, x:0, y:4.25, z:0, ry:a, rz:a === 0 ? 0 : 0.08 });
    P2.push({ g:'cyl', rt:1.0, rb:1.25, h:5.5, seg:6, x:4.6, y:2.75, z:0 });
    P2.push({ g:'cone', r:1.05, h:1.4, seg:6, x:4.6, y:6.0, z:0 });
  } else if(theme === 4){
    // 砂岩：碎石堆 + 沙袋（两只扁盒叠放）
    P2.push({ g:'cone', r:2.2, h:2.6, seg:5, x:0, y:1.3, z:0 }); P2.push({ g:'cone', r:1.5, h:2.0, seg:5, x:2.6, y:1.0, z:1.0 }); P2.push({ g:'cone', r:1.1, h:1.6, seg:5, x:-2.2, y:0.8, z:1.2 });
    P2.push([4.6, 1.6, 2.2, 6.4, 0.8, 0]); P2.push([4.2, 1.5, 2.1, 6.6, 2.2, 0.2, 0, 0.25, 0]);
  } else if(theme === 3){
    // 废墟：断柱（粗柱 + 裂顶小块）+ 钢筋（三根细柱斜插）
    P2.push({ g:'cyl', rt:2.0, rb:2.3, h:7.5, seg:7, x:0, y:3.75, z:0 });
    P2.push([3.4, 1.2, 3.0, 0.5, 8.0, 0, 0, 0.3, 0.25]);
    for(const [dx, a] of [[2.8, 0.4], [3.4, -0.3], [-3.0, 0.2]]) P2.push({ g:'cyl', rt:0.22, rb:0.28, h:7.5, seg:4, x:dx, y:3.0, z:0.6, rz:a });
  } else {
    // 荒野：枯草束（四根细锥）+ 路牌（立柱 + 斜牌）
    for(const [dx, a] of [[-1.0, 0.30], [0.2, -0.20], [1.2, 0.42], [0.6, -0.45]]) P2.push({ g:'cone', r:0.55, h:6.4, seg:4, x:dx, y:3.0, z:0, rz:a });
    P2.push({ g:'cyl', rt:0.35, rb:0.45, h:7.4, seg:5, x:5.2, y:3.7, z:0 });
    P2.push([4.2, 2.2, 0.5, 5.8, 6.2, 0, 0, 0.25, 0]);
  }
  return glMergeParts(P2);
}
/* W3：按 grid 派生装饰实例（只落在「空地板且贴着墙」的格角，避开格中心与地图中心；每主题 22–34 实例） */
function glBuildDeco(theme){
  if(!GL) return;
  if(GL.deco && GL.deco.mesh){
    try{
      GL.scene.remove(GL.deco.mesh); GL.deco.mesh.material.dispose();   /* v46.1 perf P2：几何体按主题缓存复用（GL.decoGeoCache），不再逐波 dispose */
      if(GL.deco.shadow){ GL.scene.remove(GL.deco.shadow); GL.deco.shadow.geometry.dispose(); GL.deco.shadow.material.map.dispose(); GL.deco.shadow.material.dispose(); }
      if(GL.deco.glow){ GL.scene.remove(GL.deco.glow); GL.deco.glow.material.dispose(); }
    }catch(e){}
    GL.deco = null;
  }
  const counts = { 0:28, 1:28, 2:26, 3:24, 4:30 };
  const n = counts[theme] || 26;
  // v44 P0-01 R4-D2：分级加强（锈笔审片：熔炉/砂岩需真可辨；泥沼/荒野 D1 已显眼仅微提体积/受光，荒野不转亮金；废墟微提）。
  // 逐主题配置：col 基色 / rough,metal,env 受光 / ambS,ancS 尺度倍率 / ambC,ancC 实例色 / glow 是否加极小低强度发光芯（仅熔炉/砂岩锚点）
  const cfgMap = {
    0: { col:'#8E8F5C', rough:0.87, metal:0.10, env:0.34, ambS:1.02, ancS:1.55, ambC:[0.82,0.85,0.82], ancC:[1.30,1.28,1.10], glow:null },
    1: { col:'#647D94', rough:0.82, metal:0.14, env:0.42, ambS:1.20, ancS:1.85, ambC:[0.94,0.97,1.00], ancC:[1.45,1.38,1.26], glow:'#B5622E' },
    // v44 R4-D2 v3（锈笔 REWORK 定向调色）：泥沼锚点压橄榄；废墟回到哑光冷灰旧石、锚点色 1.48→1.16；砂岩回到旧麻布/风化赭石、氛围/锚点整体压暗，去掉暖光芯
    2: { col:'#6C8C50', rough:0.88, metal:0.09, env:0.32, ambS:1.03, ancS:1.58, ambC:[0.82,0.86,0.83], ancC:[1.20,1.21,1.08], glow:null },
    3: { col:'#6E635A', rough:0.90, metal:0.06, env:0.24, ambS:1.04, ancS:1.58, ambC:[0.81,0.82,0.84], ancC:[1.16,1.15,1.08], glow:null },
    4: { col:'#B28F60', rough:0.86, metal:0.09, env:0.32, ambS:1.20, ancS:1.85, ambC:[0.80,0.82,0.84], ancC:[1.16,1.12,1.02], glow:null }
  };
  const cfg = cfgMap[theme] || cfgMap[1];
  const colMap = { 0:cfgMap[0].col, 1:cfgMap[1].col, 2:cfgMap[2].col, 3:cfgMap[3].col, 4:cfgMap[4].col };
  const strong = (theme === 1 || theme === 4);
  const fxOn = (OPT.perf | 0) >= 1;   // 红线：qlt=0 不新增接触影/发光芯 draw call（D0 低档保持原装饰数量与单网格）
  GL.decoGeoCache = GL.decoGeoCache || {};
  let geo = GL.decoGeoCache[theme];
  if(!geo){ geo = buildDecoGeo(theme); GL.decoGeoCache[theme] = geo; }   /* v46.1 perf P2：合并几何体按主题缓存（纯主题相关，与 grid 无关） */
  const mat = new THREE.MeshStandardMaterial({ color:new THREE.Color(cfg.col), roughness:cfg.rough, metalness:cfg.metal, envMapIntensity:cfg.env });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false; mesh.count = 0; mesh.castShadow = false; mesh.receiveShadow = true; mesh.layers.set(1);
  // D2 附属实例 ①：贴地接触影（每实例 2 tri，透明深色径向渐变，layer 1 不进反射/阴影）
  const shCv = document.createElement('canvas'); shCv.width = 64; shCv.height = 64;
  {
    const sg = shCv.getContext('2d');
    const gr = sg.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0.0, 'rgba(0,0,0,0.82)'); gr.addColorStop(0.50, 'rgba(0,0,0,0.50)'); gr.addColorStop(0.80, 'rgba(0,0,0,0.18)'); gr.addColorStop(1.0, 'rgba(0,0,0,0)');
    sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);
  }
  const shTex = new THREE.CanvasTexture(shCv);
  const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
  const shMat = new THREE.MeshBasicMaterial({ map:shTex, transparent:true, opacity:0.30, depthWrite:false, depthTest:true, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
  const shadowMesh = new THREE.InstancedMesh(shGeo, shMat, n);
  shadowMesh.frustumCulled = false; shadowMesh.count = 0; shadowMesh.castShadow = false; shadowMesh.receiveShadow = false; shadowMesh.layers.set(1); shadowMesh.renderOrder = 0.45;
  // D2 附属实例 ②：主题低强度发光芯（仅熔炉/砂岩的锚点，2–3 个；颜色最大通道<0.80 不触发 Bloom 阈值、不闪烁不抢预警/敌车；其余主题不加）
  const glowMat = (cfg.glow && fxOn) ? new THREE.MeshBasicMaterial({ color:new THREE.Color(cfg.glow), transparent:true, opacity:0.55, depthWrite:false, depthTest:true }) : null;
  const glowMesh = new THREE.InstancedMesh(GL.boxGeo, glowMat || new THREE.MeshBasicMaterial({ color:0x000000, visible:false }), 3);
  glowMesh.frustumCulled = false; glowMesh.count = 0; glowMesh.castShadow = false; glowMesh.receiveShadow = false; glowMesh.layers.set(1); glowMesh.renderOrder = 2;
  const d = GL.dummy; const cand = [];
  // v44 P0-01 R4-D1：去掉候选早停（旧逻辑 cand.length<n 使候选只取行优先扫描前 n 个 → 全部挤在地图左上角）。
  // 全图扫描收集全部贴墙空格候选，随后完全确定性地选锚点 + 最远点采样铺满全图；仅用 _ar 视觉散列，不调用 grnd/rnd。
  for(let gy = 2; gy < GH - 2; gy++) for(let gx = 2; gx < GW - 2; gx++){
    const t = grid[gy * GW + gx]; if(t !== 0) continue;
    let adj = 0; if(solidTile(gx, gy - 1)) adj |= 1; if(solidTile(gx + 1, gy)) adj |= 2; if(solidTile(gx, gy + 1)) adj |= 4; if(solidTile(gx - 1, gy)) adj |= 8;
    if(!adj) continue;
    const h = _ar(gx * 4.13 + gy * 8.71 + theme * 3.3);
    let ox = 0, oy = 0;
    if(adj & 1) oy = -1; else if(adj & 4) oy = 1;
    if(adj & 8) ox = -1; else if(adj & 2) ox = 1;
    if(!ox) ox = (h < 0.17) ? -1 : 1;
    const px = (gx + 0.5 + ox * 0.34 + (_ar(gx * 1.7 + gy * 2.9) - 0.5) * 0.10) * T;
    const py = (gy + 0.5 + oy * 0.34 + (_ar(gx * 2.3 + gy * 1.3) - 0.5) * 0.10) * T;
    if(Math.abs(px - W / 2) < T * 1.2 && Math.abs(py - H / 2) < T * 1.6) continue;   // 避开地图中心出生走廊
    // steel=贴邻钢墙数（钢墙高40会遮住墙根小件）；adj 记录贴墙方向（bit4=南侧有墙→小件在墙后，不作为锚点首选）
    let steel = 0; if(tileIdx(gx, gy - 1) === STEEL) steel++; if(tileIdx(gx + 1, gy) === STEEL) steel++; if(tileIdx(gx, gy + 1) === STEEL) steel++; if(tileIdx(gx - 1, gy) === STEEL) steel++;
    cand.push({ px:px, py:py, rot:_ar(gx * 6.1 + gy * 3.7 + 1.1) * TAU, sc:1.08 + _ar(gx * 3.3 + gy * 5.1 + 2.2) * 0.52,
      dist:Math.hypot(px - W / 2, py - H / 2), adj:adj, steel:steel });
  }
  // 候选不足（开阔地图：泥沼/荒野等贴墙空格很少，旧规则只能得到个位数实例）→ 补充确定性空地板散点：
  // 仅取空地板（不占墙/水格、不贴墙的格子单独成池）、避开出生走廊与玩家周围 2.2T；位置/朝向/尺度全部由 _ar 决定。
  const softNeed = n * 4;
  if(cand.length < softNeed){
    for(let gy = 2; gy < GH - 2; gy++) for(let gx = 2; gx < GW - 2; gx++){
      if(grid[gy * GW + gx] !== 0) continue;
      let adj = 0; if(solidTile(gx, gy - 1)) adj |= 1; if(solidTile(gx + 1, gy)) adj |= 2; if(solidTile(gx, gy + 1)) adj |= 4; if(solidTile(gx - 1, gy)) adj |= 8;
      if(adj) continue;                                   // 已由「贴墙」池覆盖的格子不重复
      const px = (gx + 0.5 + (_ar(gx * 2.7 + gy * 4.3 + theme * 1.9) - 0.5) * 0.36) * T;
      const py = (gy + 0.5 + (_ar(gx * 4.9 + gy * 1.7 + theme * 2.3) - 0.5) * 0.36) * T;
      const dist = Math.hypot(px - W / 2, py - H / 2);
      if(dist < T * 2.2) continue;                        // 避开出生走廊近旁
      cand.push({ px:px, py:py, rot:_ar(gx * 6.1 + gy * 3.7 + 1.1) * TAU, sc:1.08 + _ar(gx * 3.3 + gy * 5.1 + 2.2) * 0.52, dist:dist, adj:0, steel:0 });
    }
  }
  // 锚点：每主题 2–3 个，必须落在出生点默认视野内（zoom 默认 1.4，留 1 格边距）且在出生走廊外缘（≥2.2T），彼此间距 ≥4T
  const nAnchor = ({ 0:2, 1:3, 2:2, 3:2, 4:3 })[theme] || 2;
  const zDef = clamp(OPT.zoom || 1, 1, 2.2), halfW = W / zDef / 2 - T, halfH = H / zDef / 2 - T;
  const chosen = [], anchorIdx = [];
  const pickAnchor = () => {
    let best = -1, bestScore = 1e9;
    for(let i = 0; i < cand.length; i++){
      if(chosen[i] !== undefined) continue;
      const c = cand[i], dx = c.px - W / 2, dy = c.py - H / 2;
      if(Math.abs(dx) > halfW || Math.abs(dy) > halfH) continue;     // 默认视野外
      if(c.dist < T * 2.2) continue;                                  // 避开出生走廊近旁
      let ok = true;
      for(const ai of anchorIdx){ const a = cand[ai]; if(Math.hypot(c.px - a.px, c.py - a.py) < T * 4.0){ ok = false; break; } }
      if(!ok) continue;
      // 评分：优先离出生走廊外缘较近（约 3.5T）、且落在视野内圈；同分用确定性的视觉散列打破
      // 可见性优先：避开贴钢墙（高40遮挡）与被南墙挡住的墙后位；空地板散点(steel0/adj0)天然可见
      const score = Math.abs(c.dist - T * 3.5) + 0.12 * Math.max(Math.abs(dx) / halfW, Math.abs(dy) / halfH) * T + (c.steel ? 90 * c.steel : 0) + ((c.adj & 4) ? 46 : 0) + _ar(i * 1.913 + theme * 2.7) * 0.01;
      if(score < bestScore){ bestScore = score; best = i; }
    }
    return best;
  };
  for(let a = 0; a < nAnchor; a++){
    const i = pickAnchor(); if(i < 0) break;
    chosen[i] = 'anchor'; anchorIdx.push(i);
  }
  // 其余实例：最远点采样（FPS）——每一步选「到已选集合最小距离」最大的候选，并强制最小间距 ≥2.0T（不足时退化为纯最远点）
  /* v46.1 perf P2：FPS 最远点采样提速（结果与旧 minDistToChosen 逐点等价）
     - 旧：每步对每个候选再遍历全部已选点做 Math.hypot → O(n_cand² · n_chosen)（实测 90–110ms/次）
     - 新：候选坐标放 Float64Array；维护 nearSq[i] = 到已选集合的最小「平方距离」，每选 1 点只 O(n_cand) 更新一次 → 总计 O(n_cand²)；
       比较改用平方距离（sqrt 单调，顺序/阈值 |d|≥minSep ⇔ d²≥minSep² 等价；严格 > 平局取低索引不变），不调用 Math.hypot。 */
  const minSep = T * 2.0, minSepSq = minSep * minSep;
  const nCand = cand.length;
  const cxs = new Float64Array(nCand), cys = new Float64Array(nCand);
  for(let i = 0; i < nCand; i++){ cxs[i] = cand[i].px; cys[i] = cand[i].py; }
  const nearSq = new Float64Array(nCand); nearSq.fill(1e18);
  const updNear = (idx) => {
    const qx = cxs[idx], qy = cys[idx];
    for(let i = 0; i < nCand; i++){
      if(chosen[i] !== undefined) continue;
      const dx = cxs[i] - qx, dy = cys[i] - qy, d = dx * dx + dy * dy;
      if(d < nearSq[i]) nearSq[i] = d;
    }
  };
  for(let a = 0; a < anchorIdx.length; a++) updNear(anchorIdx[a]);
  let filled = anchorIdx.length;
  while(filled < n){
    let best = -1, bestMd = -1, bestAll = -1, bestAllMd = -1;
    for(let i = 0; i < nCand; i++){
      if(chosen[i] !== undefined) continue;
      const md = nearSq[i];
      if(md > bestAllMd){ bestAllMd = md; bestAll = i; }
      if(md < minSepSq) continue;                         // 与所有已选实例保持 ≥2.0T；不足时下方退化为纯最远点
      if(md > bestMd){ bestMd = md; best = i; }
    }
    const pick = best >= 0 ? best : bestAll;
    if(pick < 0) break;
    chosen[pick] = 'ambient'; filled++;
    updNear(pick);
  }
  // 输出顺序：锚点在前（索引小），其余按 FPS 选择顺序
  const order = anchorIdx.slice(); for(let i = 0; i < cand.length; i++) if(chosen[i] === 'ambient') order.push(i);
  let k = 0; const cA = new THREE.Color(), cB = new THREE.Color();
  const anchors = [];
  const put = (c, anchor) => {
    // D2 分级尺度：熔炉/砂岩 锚点×1.85(≤2.6) 氛围件×1.20(≤1.95)；其余主题仅微提（锚点≈旧版1.55–1.62，氛围件×1.02–1.06）
    const s = anchor ? Math.min(c.sc * cfg.ancS, strong ? 2.6 : 1.85) : Math.min(c.sc * cfg.ambS, strong ? 1.95 : 1.65);
    d.position.set(c.px - W / 2, 0, c.py - H / 2);
    d.rotation.set(0, c.rot, 0);
    d.scale.set(s, s, s); d.updateMatrix();
    mesh.setMatrixAt(k, d.matrix);
    mesh.setColorAt(k, anchor ? cA.setRGB(cfg.ancC[0], cfg.ancC[1], cfg.ancC[2]) : cB.setRGB(cfg.ambC[0], cfg.ambC[1], cfg.ambC[2]));
    // 接触影：柔和低 α 椭圆，约 1.2× 物件占地（锚点 10.5×6.0 / 氛围件 7.5×4.4 × s），随装饰朝向旋转，落在 y=0.056 地面
    d.position.set(c.px - W / 2, 0.056, c.py - H / 2); d.scale.set(s * (anchor ? 10.5 : 7.5), 1, s * (anchor ? 6.0 : 4.4)); d.updateMatrix();
    shadowMesh.setMatrixAt(k, d.matrix);
    // 主题发光芯：仅熔炉/砂岩锚点，置于基座上方的小条（低强度、不闪）
    if(anchor && glowMat && fxOn){
      d.position.set(c.px - W / 2, s * 1.55, c.py - H / 2); d.scale.set(s * 2.0, s * 0.50, s * 0.70); d.updateMatrix();
      glowMesh.setMatrixAt(glowMesh.count++, d.matrix);
    }
    if(anchor) anchors.push({ px:+c.px.toFixed(1), py:+c.py.toFixed(1), dx:+(c.px - W / 2).toFixed(1), dy:+(c.py - H / 2).toFixed(1), dist:+c.dist.toFixed(1) });
    k++;
  };
  for(let j = 0; j < order.length; j++) put(cand[order[j]], j < anchorIdx.length);
  // 分布探针（只读调试数据）：四象限计数、最小两两间距、候选总数
  const quads = [0, 0, 0, 0]; let minPair = 1e9;
  for(let i = 0; i < k; i++){
    const c = cand[order[i]], q = (c.px >= W / 2 ? 1 : 0) + (c.py >= H / 2 ? 2 : 0); quads[q]++;
    for(let j = i + 1; j < k; j++){ const o = cand[order[j]]; const dd = Math.hypot(c.px - o.px, c.py - o.py); if(dd < minPair) minPair = dd; }
  }
  mesh.count = k;
  if(k > 0){
    mesh.instanceMatrix.needsUpdate = true; if(mesh.instanceColor) mesh.instanceColor.needsUpdate = true; GL.scene.add(mesh);
    if(fxOn){ shadowMesh.count = k; shadowMesh.instanceMatrix.needsUpdate = true; GL.scene.add(shadowMesh); }
    if(fxOn && glowMesh.count > 0){ glowMesh.instanceMatrix.needsUpdate = true; GL.scene.add(glowMesh); }
    GL.deco = { mesh:mesh, shadow:shadowMesh, glow:glowMesh, n:k, anchor:anchorIdx.length, anchors:anchors, quads:quads, minPair:(k > 1 ? +minPair.toFixed(1) : null), candidates:cand.length, halfW:+halfW.toFixed(1), halfH:+halfH.toFixed(1), viewW:+(W / zDef).toFixed(0), viewH:+(H / zDef).toFixed(0), extraCalls:(fxOn ? (glowMesh.count > 0 ? 2 : 1) : 0), fxOn:fxOn, colMap:colMap[theme], accent:cfg.glow || null, tier:strong ? 'strong' : 'subtle', cfg:cfg };
  }
  else { try{ mat.dispose(); shGeo.dispose(); shTex.dispose(); shMat.dispose(); if(glowMat) glowMat.dispose(); }catch(e){} }
}

