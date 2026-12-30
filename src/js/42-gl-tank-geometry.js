/* ---------- 坦克：P1b-2 几何（盒/柱/球规格 → 合并 BufferGeometry） ---------- */
/* 部件规格：数组 [w,h,d,x,y,z,rx?,ry?,rz?]（盒）或对象 {g:'cyl'|'sph'|'cone'|'box', …, x,y,z, rx,ry,rz} */
function glSpecGeo(p){
  let geo, rx = 0, ry = 0, rz = 0, x = 0, y = 0, z = 0;
  if(Array.isArray(p)){
    geo = new THREE.BoxGeometry(p[0], p[1], p[2]);
    x = p[3]; y = p[4]; z = p[5]; rx = p[6] || 0; ry = p[7] || 0; rz = p[8] || 0;
  } else {
    rx = p.rx || 0; ry = p.ry || 0; rz = p.rz || 0; x = p.x || 0; y = p.y || 0; z = p.z || 0;
    if(p.g === 'cyl') geo = new THREE.CylinderGeometry(p.rt, (p.rb === undefined ? p.rt : p.rb), p.h, p.seg || 8, 1, !!p.open);
    else if(p.g === 'sph') geo = new THREE.SphereGeometry(p.r, p.ws || 10, p.hs || 8);
    else if(p.g === 'cone') geo = new THREE.ConeGeometry(p.r, p.h, p.seg || 8);
    else geo = new THREE.BoxGeometry(p.w || 1, p.h || 1, p.d || 1);
  }
  if(rz) geo.rotateZ(rz);
  if(rx) geo.rotateX(rx);
  if(ry) geo.rotateY(ry);
  geo.translate(x, y, z);
  return geo;
}
function glMergeParts(parts){
  const pos = [], norm = [], uv = [], idx = []; let vo = 0;
  for(const p of parts){
    const geo = glSpecGeo(p);
    const gp = geo.attributes.position.array, gn = geo.attributes.normal.array;
    const gu = geo.attributes.uv ? geo.attributes.uv.array : null, gi = geo.index ? geo.index.array : null;
    for(let i = 0; i < gp.length; i++) pos.push(gp[i]);
    for(let i = 0; i < gn.length; i++) norm.push(gn[i]);
    if(gu){ for(let i = 0; i < gu.length; i++) uv.push(gu[i]); }
    else { const nv = gp.length / 3; for(let i = 0; i < nv * 2; i++) uv.push(0); }
    if(gi){ for(let i = 0; i < gi.length; i++) idx.push(gi[i] + vo); }
    else { const nv = gp.length / 3; for(let i = 0; i < nv; i++) idx.push(i + vo); }
    vo += gp.length / 3;
    geo.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
/* 兼容旧名：盒合并 */
function glMergeBoxes(parts){ return glMergeParts(parts); }
/* 合并为 1 个 Mesh；P1b-2 起几何来自模板缓存（geos 参数可空，不再逐车 dispose） */
function glAddMerged(parent, parts, mat, geos){
  if(!parts || !parts.length) return null;
  const geo = glMergeParts(parts);
  if(geos) geos.push(geo);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
/* 徽记贴图缓存（白色图形 × 材质颜色；贴在前甲板平面） */
function glGetDecalTex(idx){
  if(!GL.decalTexs) GL.decalTexs = {};
  if(GL.decalTexs[idx]) return GL.decalTexs[idx];
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d'); x.clearRect(0, 0, 64, 64); x.fillStyle = '#ffffff'; x.strokeStyle = '#ffffff';
  const poly = (pts) => { x.beginPath(); pts.forEach((pt, i) => i ? x.lineTo(pt[0], pt[1]) : x.moveTo(pt[0], pt[1])); x.closePath(); x.fill(); };
  if(idx === 1){ x.fillRect(6, 20, 52, 7); x.fillRect(6, 37, 52, 7); }
  else if(idx === 2){ x.fillRect(17, 12, 30, 27); x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(22, 20, 8, 9); x.fillRect(34, 20, 8, 9); x.fillRect(27, 32, 10, 5); x.fillStyle = '#ffffff'; x.fillRect(23, 42, 5, 8); x.fillRect(30, 42, 5, 8); x.fillRect(37, 42, 5, 8); }
  else if(idx === 3){ poly([[54,32],[16,10],[24,32],[16,54]]); }
  else if(idx === 4){ poly([[32,6],[56,32],[32,58],[8,32]]); }
  else if(idx === 5){ x.lineWidth = 8; x.beginPath(); x.moveTo(14,14); x.lineTo(50,50); x.moveTo(50,14); x.lineTo(14,50); x.stroke(); }
  else if(idx === 6){ for(let i = 0; i < 5; i++){ x.beginPath(); x.arc(12 + i * 10, 32 + (i % 2 ? -5 : 3), 4, 0, Math.PI * 2); x.fill(); } }
  else if(idx === 7){ poly([[38,4],[14,35],[29,35],[23,60],[50,27],[34,27]]); }
  else if(idx === 8){ poly([[32,4],[39,24],[58,16],[45,34],[58,50],[38,44],[32,60],[26,44],[6,50],[19,34],[6,16],[25,24]]); }
  else if(idx === 9){ for(let i = 0; i < 4; i++) for(let j = 0; j < 4; j++){ if((i + j) % 2 === 0) x.fillRect(8 + i * 12, 8 + j * 12, 12, 12); } }
  else { x.beginPath(); x.arc(32, 32, 18, 0, Math.PI * 2); x.fill(); }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
  GL.decalTexs[idx] = tex;
  return tex;
}

/* 敌方车体颜色按画风微调（B 提亮 / C 降饱和），玩家色保持 PAL 不变 */
function artEnemyColor(hex, isTurret){
  const M = ART.mat;
  if(M.enemySat === 1 && M.enemyLight === 1) return new THREE.Color(hex);
  const c = new THREE.Color(hex), hsl = { h:0, s:0, l:0 };
  c.getHSL(hsl);
  const s = clamp(hsl.s * (isTurret ? Math.min(1, M.enemySat + 0.04) : M.enemySat), 0, 1);
  const l = clamp(hsl.l * (isTurret ? Math.min(1.3, M.enemyLight + 0.05) : M.enemyLight), 0.02, 0.95);
  return new THREE.Color().setHSL(hsl.h, s, l);
}
/* 坦克材质工厂（M3 缓存：按 kind+颜色+敌我+炮塔位 复用；不随单辆车销毁，整局常驻） */
function glTankMat(kind, colorHex, enemy, isTurret, overrideColor){
  const M = ART.mat;
  const ck = overrideColor ? overrideColor.getHexString() : (colorHex || '');
  const key = kind + '|' + ck + '|' + (enemy ? 1 : 0) + '|' + (isTurret ? 1 : 0);
  if(!GL.tankMatCache) GL.tankMatCache = {};
  const hit = GL.tankMatCache[key];
  if(hit){ hit.refs++; return hit.mat; }
  let m;
  if(kind === 'rim'){
    // 可读性亮条：无光照纯色（P1b-1 口径），不进光照计算
    m = new THREE.MeshBasicMaterial({ color:overrideColor ? overrideColor.clone() : new THREE.Color(0xffffff) });
  } else {
    let mp;
    if(kind === 'hull') mp = enemy ? M.enemy : M.hull;
    else if(kind === 'turret') mp = enemy ? M.enemyTurret : M.turret;
    else mp = M[kind] || M.dark;
    let col;
    if(overrideColor) col = overrideColor.clone();
    else {
      col = enemy ? artEnemyColor(colorHex, isTurret) : new THREE.Color(colorHex);
      if(!enemy && M.playerMix && (kind === 'hull' || kind === 'turret')) col.lerp(new THREE.Color(ART.tok.player), M.playerMix);
      // P0-2：玩家车体基色压一档（0.74×），避免强光+泛光把车体顶面洗成纯黄；亮可读性由顶缘亮条/2D 描边承担。
      // 「暗件」（挡泥板/炮盾/炮管/负重轮）此前直接取玩家履带色（琥珀）→ 亮黄大片盖住车体；改为压暗的暖青铜暗钢。
      if(!enemy && (kind === 'hull' || kind === 'turret')) col.multiplyScalar(0.74);
      if(!enemy && kind === 'dark') col.multiplyScalar(0.40);
      if(!enemy && kind === 'track') col.multiplyScalar(0.52);
    }
    const lowQ = (OPT.perf | 0) === 0;
    m = new THREE.MeshStandardMaterial({ color:col, metalness:mp.metal, roughness:mp.rough, envMapIntensity:lowQ ? 0 : mp.env });
    // qlt=0 无环境球/无贴图：给车体一个低强度自发光补亮（敌车更高），让低画质下敌车/玩家仍从地面里拎出来
    // P1b-6：低档玩家自发光 0.10→0.17（暗件 0.05→0.08），目标低档玩家模拟 ≥4.5；不动地面
    if(lowQ) m.emissive = col.clone().multiplyScalar(enemy ? ((kind === 'hull' || kind === 'turret') ? 0.42 : 0.16) : ((kind === 'hull' || kind === 'turret') ? 0.17 : 0.08));
    if(!enemy && (kind === 'dark' || kind === 'track')){ m.metalness = Math.min(mp.metal, 0.45); m.roughness = Math.max(mp.rough, 0.62); m.envMapIntensity = lowQ ? 0 : Math.min(mp.env, 0.28); }
    if(!lowQ && (kind === 'hull' || kind === 'turret')){
      const ts = GL.tankTexSet;
      // P0-2：玩家与敌车都不乘颜色磨损图（避免高光/泛光把车体洗白，保留模型细节可见），只挂粗糙度/法线
      if(ts){ m.roughnessMap = ts.rough; m.normalMap = ts.normal; m.normalScale.set(enemy ? 0.45 : 0.8, enemy ? 0.45 : 0.8); }
      m.userData.keepMap = true;
    }
    if(kind === 'track' && !lowQ && GL.treadTex){ m.map = GL.treadTex; m.userData.keepMap = true; }
  }
  GL.tankMatCache[key] = { mat:m, refs:1 };
  m.userData.cached = true;
  return m;
}
/* 车体/炮塔高度缩放（D7 / G2）：BOSS 的 size 1.7 同时拔高车体与炮塔；普通车 hs=ts=1 */
function glTankHeights(size, boss){
  const sc = size || 1;
  return boss ? { hs:1 + 0.5 * (sc - 1), ts:1 + 0.5 * (sc - 1) } : { hs:sc, ts:1 };
}
function glTankTopZ(size, boss){
  const hh = glTankHeights(size, boss);
  return hullH3 * hh.hs + turretH3 * hh.ts;
}
/* 附件外观规格（3D 暗件 + 发光小件）：属性/数值逻辑仍由原游戏 PARTS/PARTS.gadget 处理 */
function glGadgetSpec(fx, hullL, hullWd, hf, sc, scH, HH){
  const dark = [], out = { aux:null };
  if(fx === 'turbo'){
    dark.push([5.5*sc, 3.2*sc, 5.5*sc, -hullL/2 + 1.8*sc, HH + 1.2*sc, -(hullWd*0.27)]);
    dark.push([5.5*sc, 3.2*sc, 5.5*sc, -hullL/2 + 1.8*sc, HH + 1.2*sc, +(hullWd*0.27)]);
    out.aux = { kind:'turbo', x:-hullL/2 - 2.5*sc, y:HH*0.56, z:0, sx:4.2*sc, sy:5.4*sc, sz:4.6*sc, rgb:[1.65, 0.78, 0.24] };
  } else if(fx === 'sidegun'){
    dark.push([12*sc, 3.4*sc, 4.2*sc, -1*sc, HH*0.56, -(hullWd/2 + 2.4*sc)]);
    dark.push([12*sc, 3.4*sc, 4.2*sc, -1*sc, HH*0.56, +(hullWd/2 + 2.4*sc)]);
    dark.push([8*sc, 2*sc, 2*sc, 5*sc, HH*0.56, -(hullWd/2 + 2.4*sc)]);
    dark.push([8*sc, 2*sc, 2*sc, 5*sc, HH*0.56, +(hullWd/2 + 2.4*sc)]);
  } else if(fx === 'bumper'){
    for(const sx of [-1, 1]) for(const sz of [-1, 1]) dark.push([4.4*sc, 4.4*sc, 4.4*sc, sx*(hullL/2 - 2.6*sc), 3.4*sc, sz*(hullWd*0.32)]);
  } else if(fx === 'wings'){
    for(const sgn of [-1, 1]){
      dark.push([11*sc, 1.4*sc, 4.5*sc, -hullL/2 - 3.2*sc, HH*0.72, sgn*(hullWd/2 + 1.6*sc)]);
      dark.push([4*sc, 1.4*sc, 7*sc, -hullL/2 + 1*sc, HH*0.72, sgn*(hullWd/2 + 4.8*sc)]);
    }
  } else if(fx === 'plates'){
    for(const sgn of [-1, 1]) dark.push([hullL*0.86, 3.4*sc, 2.6*sc, 0, HH*0.62, sgn*(hullWd/2 + 1.4*sc)]);
  } else if(fx === 'reactor'){
    dark.push([7*sc, 3*sc, 9*sc, -hullL*0.30, HH + 1.5*sc, 0]);
    out.aux = { kind:'reactor', x:-hullL*0.30, y:HH + 4.6*sc, z:0, sx:4.6*sc, sy:4.2*sc, sz:5.4*sc, rgb:[1.55, 0.62, 0.20] };
  } else if(fx === 'drone'){
    dark.push([6*sc, 2.4*sc, 6*sc, -hullL*0.28, HH + 1.2*sc, hullWd*0.22]);
    out.aux = { kind:'drone', x:-hullL*0.28, y:HH + 8.5*sc, z:hullWd*0.22, sx:3.4*sc, sy:1.3*sc, sz:4.8*sc, rgb:[1.0, 1.16, 0.5] };
  } else if(fx === 'shield'){
    dark.push([7*sc, 2.6*sc, 7*sc, -hullL*0.28, HH + 1.3*sc, 0]);
    out.aux = { kind:'shield', x:-hullL*0.28, y:HH + 4.2*sc, z:0, sx:3.8*sc, sy:3.2*sc, sz:6.0*sc, rgb:[0.32, 1.08, 1.5] };
  } else if(fx === 'radar'){
    dark.push([2.4*sc, 7*sc, 2.4*sc, -hullL*0.26, HH + 3.5*sc, 0]);
    out.aux = { kind:'radar', x:-hullL*0.26, y:HH + 7.1*sc, z:0, sx:5.4*sc, sy:0.9*sc, sz:3.2*sc, offX:2.7*sc, rgb:[0.55, 1.05, 1.3] };
  }
  return { dark: dark, aux: out.aux };
}
