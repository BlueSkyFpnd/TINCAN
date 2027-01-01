function glFxUpdate(){
  const FX = GL && GL.fx; if(!FX || !FX.enabled) return;
  const q = OPT.perf | 0;
  // FX stretch① muzzle 懒建：qlt=0 起步不建；运行中切 q≥1 在此补建（失败则保持无池不绘制）
  if(q >= 1 && !FX.muzzleMesh && !FX.muzzleBroken){
    try{ if(!glFxBuildMuzzlePool(FX)) FX.muzzleBroken = true; }catch(e){ FX.muzzleBroken = true; console.warn('[GL] fx muzzle pool init failed', e); }
  }
  // P2 懒建：qlt=0 起步时未生成烟图集；若运行中切回 q≥1，在创建任何依赖它的池之前补建并挂到 pAlp（尾烟池随后创建时直接取用新图集）
  if(q >= 1 && !FX.smokeAtlas){
    try{ const _t0 = performance.now(); FX.smokeAtlas = _fxBuildSmokeAtlasEmbedded(); FX.smokeAtlasMs = +(performance.now() - _t0).toFixed(1); _fxApplySmokeDiag(FX, FX.smokeAtlas); }catch(e){ FX.smokeAtlas = FX.atlas; }
    if(FX.pMatAlp) FX.pMatAlp.uniforms.tAtlas.value = FX.smokeAtlas;
  }
  // FX4a：qlt≥1 且 GL 时懒创建 3D 弹壳池（qlt=0 / gl=0 不创建；若创建失败保持 null → overlay 自动回落 2D）
  if(q >= 1 && !FX.casings && !FX.casingsBroken){
    try{ if(!glFxBuildCasingPool(FX)) FX.casingsBroken = true; }catch(e){ FX.casingsBroken = true; console.warn('[GL] fx casing pool init failed', e); }
  }
  // FX4b：qlt≥1 且 GL 时懒创建独立玩家尾烟池（qlt=0 / gl=0 不创建；创建失败则保持 null，不发射）
  if(q >= 1 && !FX.trail && !FX.trailBroken){
    try{ if(!glFxBuildTrailPool(FX)) FX.trailBroken = true; }catch(e){ FX.trailBroken = true; console.warn('[GL] fx trail pool init failed', e); }
  }
  // FX stretch② damage_smoke：qlt≥1 才建 JS 定长64视觉池（无GPU对象）；q0/gl0 不建不发
  if(q >= 1 && !FX.dmgSmoke && !FX.dmgBroken){
    try{ if(!glFxBuildDamageSmoke(FX)) FX.dmgBroken = true; }catch(e){ FX.dmgBroken = true; console.warn('[GL] fx damage smoke init failed', e); }
  }
  if(q >= 1 && FX.trail && !FX.dashSmoke && !FX.dashBroken){ try{ if(!glFxBuildDashTail(FX)) FX.dashBroken=true; }catch(e){ FX.dashBroken=true; console.warn('[GL] fx dash tail init failed', e); } }
  if(q>=1 && !FX.treadDecal && !FX.treadBroken){ try{ glFxBuildTread(FX); }catch(e){ FX.treadBroken=true; console.warn('[GL] fx tread init failed', e); } }
  const now = S.t;
  let dt = now - FX.lastT; const rawDtTread = dt; FX.lastT = now;
  if(!(dt > 0)) dt = 0; if(dt > 0.05) dt = 0.05;
  try{ glFxUpdateTread(FX, dt, q, rawDtTread); }catch(e){ FX.treadBroken=true; console.warn('[GL] fx tread update failed', e); }
  const pwx = P.x - W / 2, pwy = P.y - H / 2;      // 玩家 GL 世界坐标（x, z）
  glFxUpdateDamageSmoke(FX, dt, now, q);           // FX stretch② damage_smoke：只读受损镜像/龄推进（q0清空不发射）
  const lay1 = 1;
  // P1b-6：同屏多爆炸限幅——按活跃火球/冲击环数给单个面片亮度与尺寸递减（总加色 ≈ √n 而非 n），f1 瞬态过曝留余量
  let nFireAct = 0, nRingAct = 0;
  for(const f of FX.fires){ const kk = (now - f.t0) / 0.22; if(f.t0 >= 0 && kk >= 0 && kk < 1) nFireAct++; }
  for(const r of FX.rings){ const kk = (now - r.t0) / FX_RING_LIFE; if(r.t0 >= 0 && kk >= 0 && kk < 1) nRingAct++; }
  const fireBudget = nFireAct > 1 ? Math.pow(nFireAct, -0.35) : 1;   // 2→0.78, 3→0.68, 4→0.62
  const fireSizeK = nFireAct > 1 ? Math.pow(nFireAct, -0.12) : 1;    // 2→0.92, 3→0.88
  const ringBudget = nRingAct > 1 ? Math.pow(nRingAct, -0.35) : 1;
  const syncBudget = nFireAct > 1 ? Math.pow(nFireAct, -0.30) : 1;   // 同步闪光/余烬同口径
  // ---- 实例：炮口焰（8 槽合批 1 个 InstancedMesh；玩家细短琥珀热矛 / 普通敌炮短钝克制 / BOSS 宽矮收束团）----
  {
    const mm = FX.muzzleMesh, mat = FX.muzzleMat;
    let nAct = 0;
    if(mm && mat){
      const ga = mm.geometry.attributes, aTA = ga.aTintA.array, aTB = ga.aTintB.array, aPA = ga.aParam.array;
      for(const m of FX.muzzles){
        const dur = m.dur || 0.060;
        const age = now - (m.t0 === undefined ? -9 : m.t0);
        if(m.until > now && age >= 0 && age < dur){
          const k = age / dur;
          const f = Math.min(3, (k * 4) | 0);
          let len, wid, op, A, B, cy;
          if(!m.enemy){ len = 34 * (0.94 + 0.14 * k); wid = 15 * (0.90 + 0.16 * k); op = 0.98 * (1 - 0.55 * k); A = FX.cEnergy; B = FX.cCore; cy = 14.2 - k * 1.2; }
          else if(m.boss){ len = 40 * (0.94 + 0.12 * k); wid = 32 * (0.92 + 0.14 * k); op = 0.96 * (1 - 0.60 * k); A = FX.cEnemy; B = FX.cCore; cy = 14.2 - k * 0.9; }
          else { len = 27 * (0.94 + 0.12 * k); wid = 20 * (0.90 + 0.14 * k); op = 0.94 * (1 - 0.62 * k); A = FX.cEnemy; B = FX.cCore; cy = 14.2 - k * 1.0; }
          _fxMuzPos.set(m.x - W / 2, cy, m.y - H / 2);
          /* v49.2：camera-facing billboard——朝向相机，并在屏幕平面内沿炮管投影方向旋转（roll） */
          if(GL.camera){
            _fxMuzQuat.copy(GL.camera.quaternion);
            const _dx = Math.cos(m.ang), _dz = Math.sin(m.ang), _cm = GL.camera.matrixWorld.elements;
            const _sx = _dx * _cm[0] + _dz * _cm[2], _sy = _dx * _cm[4] + _dz * _cm[6];
            _fxMuzQuat.multiply(_fxMuzQz.setFromAxisAngle(_fxMuzZAxis, Math.atan2(_sy, _sx)));
          } else {
            _fxMuzQuat.setFromAxisAngle(_fxMuzYAxis, -m.ang);
          }
          _fxMuzScl.set(len, wid, 1);
          _fxMuzM4.compose(_fxMuzPos, _fxMuzQuat, _fxMuzScl);
          mm.setMatrixAt(nAct, _fxMuzM4);
          aTA[nAct * 3] = A[0]; aTA[nAct * 3 + 1] = A[1]; aTA[nAct * 3 + 2] = A[2];
          aTB[nAct * 3] = B[0]; aTB[nAct * 3 + 1] = B[1]; aTB[nAct * 3 + 2] = B[2];
          aPA[nAct * 2] = op; aPA[nAct * 2 + 1] = f;
          nAct++;
        }
      }
      mm.count = nAct; mm.visible = nAct > 0;
      FX.muzzleActive = nAct;
      if(nAct > 0){
        mm.instanceMatrix.needsUpdate = true;
        ga.aTintA.needsUpdate = true; ga.aTintB.needsUpdate = true; ga.aParam.needsUpdate = true;
        mat.uniforms.uPlayer.value.set(pwx, pwy); mat.uniforms.uFade.value.set(10, 34); mat.uniforms.uCutMin.value = 0.20;
      }
      if(nAct > (FX.muzzlePeak || 0)) FX.muzzlePeak = nAct;
    }
  }
  // ---- 面片：冲击波环 ----
  for(const r of FX.rings){
    if(r.t0 < 0){ r.mesh.visible = false; continue; }
    const k = (now - r.t0) / FX_RING_LIFE;
    if(k < 0 || k >= 1){ r.mesh.visible = false; r.t0 = -1; continue; }
    r.mesh.visible = true;
    const rad = (15 + 56 * (1 - (1 - k) * (1 - k))) * r.sc;      // P1-01：0.20s 扩到约 71·sc（v43 为 94·sc），更短更克制
    r.mesh.position.set(r.x - W / 2, 1.6, r.y - H / 2);
    if(GL.camera){ r.mesh.quaternion.copy(GL.camera.quaternion); } else { r.mesh.rotation.set(0, 0, 0); }   // v49.2：camera-facing billboard
    r.mesh.scale.set(rad * 2, rad * 2, 1);
    r.mat.uniforms.uCell.value.set(0, 0, 1, 1);
    r.mat.uniforms.opacity.value = Math.pow(1 - k, 1.55) * 0.58 * ringBudget;   // 峰值 0.85→0.58（0.55–0.65 建议带内），更高次衰减更快散
    r.mat.uniforms.uPlayer.value.set(pwx, pwy); r.mat.uniforms.uFade.value.set(FX_P1_ADD_FADE[0], FX_P1_ADD_FADE[1]); r.mat.uniforms.uCutMin.value = FX_P1_ADD_MIN;
    r.mat.uniforms.tintA.value.set(1.0, 0.66, 0.36); r.mat.uniforms.tintB.value.set(1.0, 0.93, 0.80);
  }
  // ---- 面片：火球翻页（4 帧 0.22s）----
  for(const f of FX.fires){
    if(f.t0 < 0){ f.mesh.visible = false; continue; }
    const k = (now - f.t0) / 0.22;
    if(k < 0 || k >= 1){ f.mesh.visible = false; f.t0 = -1; continue; }
    f.mesh.visible = true;
    const fr = Math.min(3, (k * 4) | 0);
    const rad = (33 + 15 * k) * f.sc * fireSizeK;                 // 不扩最大半径（≤ v43 的 50·sc）
    f.mesh.position.set(f.x - W / 2, 2.6, f.y - H / 2);
    if(GL.camera){ f.mesh.quaternion.copy(GL.camera.quaternion); f.mesh.rotateZ((f.x * 0.13 + f.y * 0.07) % 6.28); } else { f.mesh.rotation.set(0, (f.x * 0.13 + f.y * 0.07) % 6.28, 0); }   // v49.2：camera-facing billboard + 屏幕内自转
    f.mesh.scale.set(rad * 2, rad * 2, 1);
    f.mat.uniforms.uCell.value.set(fr * 0.25, 0, 0.25, 0.25);
    f.mat.uniforms.opacity.value = Math.pow(1 - k, 1.05) * 0.75 * fireBudget;   // P1-01：面积/峰值双收敛，压 6 连爆过曝（≤0.5% 目标）同时保住小白热芯+橙外焰
    f.mat.uniforms.uPlayer.value.set(pwx, pwy); f.mat.uniforms.uFade.value.set(FX_P1_ADD_FADE[0], FX_P1_ADD_FADE[1]); f.mat.uniforms.uCutMin.value = FX_P1_ADD_MIN;
    f.mat.uniforms.tintA.value.set(1.0, 0.32, 0.09); f.mat.uniforms.tintB.value.set(1.0, 0.92, 0.77);
  }
  // ---- 粒子模拟 ----
  const pl = FX.parts;
  for(let i = pl.length - 1; i >= 0; i--){
    const p = pl[i];
    p.life -= dt;
    if(p.life <= 0){ pl.splice(i, 1); continue; }
    const dr = Math.max(0, 1 - p.drag * dt);
    p.vx *= dr; p.vy *= dr; p.vz *= dr; p.vz -= p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if(p.z < 0.6){ p.z = 0.6; p.vz = 0; }
  }
  // ---- 履带尘（FX5）：玩家移动时在车尾喷尘（0.5s），主题量：熔炉 1.0 / 泥沼 1.2 / 砂岩 1.2 ----
  const spd = Math.hypot(P.vx, P.vy);
  FX.dustT -= dt;
  if(q >= 1 && spd > 45 && FX.dustT <= 0 && pl.length < 500 && S.mode === 'play' && !paused){
    FX.dustT = 0.075;
    const thI = S.theme | 0, mul = (thI === 2 || thI === 4) ? 1.2 : 1.0;
    if(grndVis() < 0.85 * Math.min(1.25, mul)){   // v49.2：尘走视觉私有流，不再扰动玩法随机数
      const a = P.ang + Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      const side = (grndVis() < 0.5 ? 1 : -1) * 9;
      pl.push({ add:false, x:P.x + ca * 12 - sa * side * 0.4, y:P.y + sa * 12 + ca * side * 0.4, z:1.2, vx:ca * 20 + rndV(-9, 9), vy:sa * 20 + rndV(-9, 9), vz:6 + rndV(0, 8),
        grav:-2, drag:2.6, life:0.42 + rndV(0, 0.14), max:0.56, s0:5.5 + rndV(0, 2), s1:15 + rndV(0, 5), frame:(FX.seed++) & 7,
        r:0.42, g:0.39, b:0.33, a0:0.26 });
      // P1-01 尘：统一走新烟图集——沿车体轴向椭圆拉伸、主题低饱和色（写入时取 FX_P1_DUST_TINT）、边缘侵蚀
      const _pd = pl[pl.length - 1];
      if(_pd){
        _pd.dust2 = true; _pd.max = _pd.life;
        _pd.s0 = 4.6 + _ar(FX.seed++ * 8.11) * 1.8; _pd.s1 = 13 + _ar(FX.seed++ * 8.37) * 4.5;
        _pd.a0 = 0.24 + _ar(FX.seed++ * 8.61) * 0.05;
        _pd.rot0 = P.ang + (_ar(FX.seed++ * 8.87) - 0.5) * 0.7; _pd.rotV = (_ar(FX.seed++ * 9.13) - 0.5) * 0.5;
        _pd.elong = 1.55; _pd.var = Math.floor(_ar(FX.seed++ * 9.39) * 4);
      }
    }
  }
  // ---- 同步游戏 parts（GL 模式接管 2D overlay 粒子段；互斥：GL 走 GPU）----
  const maxSync = q === 0 ? 0 : 320;
  let nA = 0, nB = 0;
  if(maxSync > 0 && typeof parts !== 'undefined' && parts.length){
    const A = pwx, B = pwy;
    for(let i = 0; i < parts.length && nA < 900; i++){
      const p = parts[i];
      const a = p.life / (p.max || 1);
      if(p.t === 'smoke' || p.t === 'dust' || p.t === 'spark' || p.t === 'flash' || p.t === 'casing'){
        const tc = hexRgb(p.col || '#ffffff');
        const P2 = { x:p.x, y:p.y, z:p.t === 'smoke' ? 16 : (p.t === 'dust' ? 3 : 14), vx:p.vx || 0, vy:p.vy || 0, vz:0 };
        // 不直接改动游戏粒子；这里只做渲染副本：推入短寿命镜像粒子（每帧重建由 parts 决定，故不入 pl，单独渲染）
        if(p.t === 'spark'){
          if(nB < GL_FX_ATLAS_CAP){
            // P1-01 火花：按速度方向对齐并拉伸（速度越大越长越细），颜色随龄白热→橙→暗红褐；仍走加色 pAdd
            const _vx = p.vx || 0, _vy = p.vy || 0, _sp = Math.hypot(_vx, _vy), _el = clamp(_sp / 80, 0.9, 3.2);
            _fxEmberRgb(clamp(1 - a, 0, 1), _fxColTmp);
            syncBufA[nB++] = { x:p.x, y:p.y, z:10 + (p.size || 1), s:(p.size || 1) * 2.4 * (0.6 + 0.6 * a), rot:-Math.atan2(_vy, _vx), lenK:0.95 + 0.58 * _el, widK:1.02 - 0.11 * Math.min(_el, 2.6), r:_fxColTmp.r, g:_fxColTmp.g, b:_fxColTmp.b, al:a, fr:12 + (i & 3) };
          }
        } else if(p.t === 'flash'){
          if(nB < GL_FX_ATLAS_CAP){ syncBufA[nB++] = { x:p.x, y:p.y, z:13, s:(10 + 16 * a) * (0.8 + 0.4 * a) * fireSizeK, rot:0, r:tc[0] / 255, g:tc[1] / 255, b:tc[2] / 255, al:Math.min(1, a * 1.3) * syncBudget, fr:8 + (i & 3) }; }
        } else if(p.t === 'smoke'){
          const r = (p.size || 5) * (2.0 - a);
          if(nA < GL_FX_ATLAS_CAP){
            // P1-01：同步烟走 512² 新烟图集（龄驱动翻页 + 侵蚀）；tint 去紫偏暖灰（游戏原色 → 暖灰拉 58%）
            const _l = (0.299 * tc[0] + 0.587 * tc[1] + 0.114 * tc[2]) / 255, _ak = clamp(1 - a, 0, 1);
            const _nr = _l * 1.03 + 0.02, _ng = _l * 0.985 + 0.015, _nb = _l * 0.93 + 0.01;
            syncBufB[nA++] = { x:p.x, y:p.y, z:12 + (p.size || 5) * 0.6, s:r * 2.3 * 1.12, rot:-((p.x * 0.07 + p.y * 0.05) % 6.28), el:1.0, r:(tc[0] / 255) * 0.42 + _nr * 0.58, g:(tc[1] / 255) * 0.42 + _ng * 0.58, b:(tc[2] / 255) * 0.42 + _nb * 0.58, al:a * 0.42, fr:Math.min(15, Math.floor(_ak * 15.99)), ageK:_ak, heat:0, var:i & 3 };
          }
        } else if(p.t === 'dust'){
          if(nA < GL_FX_ATLAS_CAP){
            // P1-01：同步尘走新烟图集，去紫向冷灰、顺速度方向椭圆拉伸 1.45×
            const _l = (0.299 * tc[0] + 0.587 * tc[1] + 0.114 * tc[2]) / 255, _ak = clamp(1 - a, 0, 1);
            syncBufB[nA++] = { x:p.x, y:p.y, z:3, s:(p.size || 4) * 2.6 * 1.12, rot:-Math.atan2(p.vy || -1, p.vx || 0), el:1.45, r:(tc[0] / 255) * 0.35 + (_l * 0.96 + 0.02) * 0.65, g:(tc[1] / 255) * 0.35 + (_l * 1.00 + 0.02) * 0.65, b:(tc[2] / 255) * 0.35 + (_l * 1.06 + 0.03) * 0.65, al:a * 0.22, fr:Math.min(15, Math.floor(_ak * 15.99)), ageK:_ak, heat:0, var:i & 3 };
          }
        } else if(p.t === 'casing'){
          // FX4a：仅把玩法粒子当作“已开火/抛壳”事件源镜像派生 3D 实例；只读 p 的出生数据，不写回、不改 life/字段、不入 pAlp/pAdd
          const C = FX.casings;
          if(C && C.ready && !C.seen.has(p)){ C.seen.add(p); glFxSpawnCasing(FX, p); }
        }
      }
    }
  }
  // ---- 写入实例缓冲（P1-01）：pAdd=加色火花/闪光（旧 256² 图集）；pAlp=烟/尘（新 512² 翻页烟图集 + aSmoke=ageK/heat/seed） ----
  const d = GL.dummy;
  const geoA = FX.pAdd.geometry, geoB = FX.pAlp.geometry;
  const tintA = geoA.attributes.aTint.array, parA = geoA.attributes.aParam.array;
  const tintB = geoB.attributes.aTint.array, parB = geoB.attributes.aParam.array;
  const smkB = geoB.attributes.aSmoke.array;
  let ca = 0, cb = 0;
  for(let i = 0; i < pl.length; i++){
    const p = pl[i];
    const kRem = clamp(p.life / p.max, 0, 1);
    if(p.add){
      // ——加色余烬：沿速度方向拉长、变细；白热→橙→暗红褐；快速衰减 ——
      if(ca >= GL_FX_ATLAS_CAP) continue;
      const sz = p.s0 + (p.s1 - p.s0) * (1 - kRem);
      const al = p.a0 * Math.pow(kRem, 0.8) * syncBudget;
      const sp = Math.hypot(p.vx || 0, p.vy || 0);
      const el = clamp(sp / 80, 0.9, 3.2);
      const lenK = 0.95 + 0.58 * el, widK = 1.02 - 0.11 * Math.min(el, 2.6);
      const ang = Math.atan2(p.vy || 0, p.vx || 0);
      d.position.set(p.x - W / 2, p.z, p.y - H / 2);
      d.rotation.set(0, -ang, 0);
      d.scale.set(sz * 2.0 * lenK, 1, sz * 2.0 * widK); d.updateMatrix();
      FX.pAdd.setMatrixAt(ca, d.matrix);
      _fxEmberRgb(clamp(1 - kRem, 0, 1), _fxColTmp);
      tintA[ca * 3] = _fxColTmp.r; tintA[ca * 3 + 1] = _fxColTmp.g; tintA[ca * 3 + 2] = _fxColTmp.b;
      parA[ca * 2] = al; parA[ca * 2 + 1] = p.frame; ca++;
      continue;
    }
    // ——alpha 烟/尘：NormalBlending，烘焙受光 + 火照 heat + 随龄侵蚀 ——
    if(cb >= GL_FX_ATLAS_CAP) continue;
    const ageK = clamp(1 - kRem, 0, 1);
    let sz, al, heat = 0, rr = p.r, gg = p.g, bb = p.b;
    const el2 = p.elong || 1.0;
    if(p.smoke2){
      sz = p.s0 + (p.s1 - p.s0) * Math.pow(ageK, 0.62);                   // 先快后慢膨胀
      al = p.a0 * (0.60 + 0.40 * Math.min(1, ageK / 0.10)) * Math.pow(1 - ageK, 1.10);   // 出生即可见、快速达峰、后段衰减
      const elapsed = p.max - p.life;
      heat = clamp(1 - elapsed / 0.30, 0, 1); heat = heat * heat * (3 - 2 * heat);        // 0.30s 内被火照亮 → 渐冷
      // 近玩家 alpha 烟只收紧：爆心/烟团距玩家 28px 内不可见，28–80px 渐显（只作用于本步新烟，不影响履带尘/弹壳/尾烟）
      al *= clamp((Math.hypot(p.x - P.x, p.y - P.y) - 28) / 52, 0, 1);
    } else if(p.dust2){
      sz = p.s0 + (p.s1 - p.s0) * Math.pow(ageK, 0.72);
      al = p.a0 * (0.65 + 0.35 * Math.min(1, ageK / 0.10)) * Math.pow(1 - ageK, 1.2);
      const dt5 = FX_P1_DUST_TINT[S.theme | 0] || FX_P1_DUST_TINT[1];
      rr = dt5[0]; gg = dt5[1]; bb = dt5[2];
    } else {
      sz = p.s0 + (p.s1 - p.s0) * (1 - kRem);
      al = p.a0 * Math.pow(kRem, 0.8);
    }
    const fr = Math.max(0, Math.min(15, Math.floor(ageK * 15.99)));
    const rot0 = p.rot0 !== undefined ? p.rot0 : (p.x * 0.03 + i * 0.7);
    const rotV = p.rotV || 0;
    d.position.set(p.x - W / 2, p.z, p.y - H / 2);
    d.rotation.set(0, rot0 + rotV * ageK, 0);
    d.scale.set(sz * 2.0 * el2, 1, sz * 2.0); d.updateMatrix();
    FX.pAlp.setMatrixAt(cb, d.matrix);
    tintB[cb * 3] = rr; tintB[cb * 3 + 1] = gg; tintB[cb * 3 + 2] = bb;
    parB[cb * 2] = al; parB[cb * 2 + 1] = fr;
    smkB[cb * 3] = ageK; smkB[cb * 3 + 1] = heat; smkB[cb * 3 + 2] = p.var || 0;
    cb++;
  }
  for(let i = 0; i < nB && ca < GL_FX_ATLAS_CAP; i++){
    const s = syncBufA[i];
    d.position.set(s.x - W / 2, s.z, s.y - H / 2);
    if(s.fr >= 12){ d.rotation.set(0, s.rot || 0, 0); d.scale.set(s.s * (s.lenK || 1), 1, s.s * (s.widK || 1)); }
    else { d.rotation.set(0, 0, 0); d.scale.set(s.s, 1, s.s); }
    d.updateMatrix();
    FX.pAdd.setMatrixAt(ca, d.matrix); tintA[ca * 3] = s.r; tintA[ca * 3 + 1] = s.g; tintA[ca * 3 + 2] = s.b; parA[ca * 2] = s.al; parA[ca * 2 + 1] = s.fr; ca++;
  }
  for(let i = 0; i < nA && cb < GL_FX_ATLAS_CAP; i++){
    const s = syncBufB[i];
    d.position.set(s.x - W / 2, s.z, s.y - H / 2);
    d.rotation.set(0, s.rot || 0, 0);
    d.scale.set(s.s * (s.el || 1), 1, s.s); d.updateMatrix();
    FX.pAlp.setMatrixAt(cb, d.matrix);
    tintB[cb * 3] = s.r; tintB[cb * 3 + 1] = s.g; tintB[cb * 3 + 2] = s.b;
    parB[cb * 2] = s.al; parB[cb * 2 + 1] = s.fr;
    smkB[cb * 3] = s.ageK || 0; smkB[cb * 3 + 1] = s.heat || 0; smkB[cb * 3 + 2] = s.var || 0;
    cb++;
  }
  // FX stretch② damage_smoke：低优先级尾部配额。cbBase 前既有 pAlp 索引/属性/字节完全不动；仅闲置尾部追加 damage 自定义缕。
  // 硬守卫：cbBase===0 时 dmgWritten=0（否则 pAlp 0→绘制会新增 +1 call，未获批）；记 dmgSuppressedNoBase 诊断。
  const cbBase = cb;
  let cdDmg = 0;
  {
    const ds = FX.dmgSmoke;
    if(ds && ds.ready){
      if(q < 1){ ds.written = 0; }
      else if(cbBase === 0){
        ds.written = 0;
        if(ds.active > 0){ ds.suppressedFrames++; ds.suppressedNoBase += ds.active; }
      } else if(ds.active > 0){
        const room = Math.min(FX_DMG_CAP, GL_FX_ATLAS_CAP - cbBase);
        const _seenCid = [];
        for(let i = 0; i < FX_DMG_CAP; i++){
          const w0 = ds.pool[i]; if(!w0.active) continue;
          if(_seenCid.indexOf(w0.cid) >= 0) continue;
          _seenCid.push(w0.cid);
          const members = [];
          for(let j = 0; j < FX_DMG_CAP; j++){ const m = ds.pool[j]; if(m.active && m.cid === w0.cid) members.push(m); }
          const csz = members.length;
          if(cdDmg + csz > room){ ds.clustersSkippedTailIncomplete++; ds.skippedTailInstances += csz; ds.truncatedTail += csz; continue; }
          for(const w of members){
            const ageK = Math.max(0, Math.min(1, w.age / Math.max(0.001, w.max)));
            const sz = w.s0 + (w.s1 - w.s0) * Math.pow(ageK, 0.72);
            const al = w.a0 * (0.99 + 0.01 * Math.min(1, ageK / 0.05)) * Math.pow(1 - ageK, 0.10);
            const fr = Math.max(0, Math.min(15, Math.floor((0.12 + 0.88 * ageK) * 15.99)));
            d.position.set(w.x - W / 2, w.z, w.y - H / 2);
            d.rotation.set(0, w.rot0 + w.rotV * ageK, 0);
            d.scale.set(sz * 2.0 * (w.elong || 1.0), 1, sz * 2.0 * (w.widK || 1.0)); d.updateMatrix();
            FX.pAlp.setMatrixAt(cb, d.matrix);
            tintB[cb * 3] = w.tr; tintB[cb * 3 + 1] = w.tg; tintB[cb * 3 + 2] = w.tb;
            parB[cb * 2] = al; parB[cb * 2 + 1] = fr;
            smkB[cb * 3] = ageK * 0.18; smkB[cb * 3 + 1] = 0; smkB[cb * 3 + 2] = w.var;
            cb++; cdDmg++;
          }
        }
        ds.written = cdDmg;
        if(cdDmg > ds.peakDrawn) ds.peakDrawn = cdDmg;
      } else { ds.written = 0; }
      FX.dmgWritten = cdDmg; FX.dmgActive = ds.active; FX.dmgPeak = ds.peak; FX.dmgSpawned = ds.spawned;
      FX.dmgOverwritten = ds.overwritten; FX.dmgExpired = ds.expired; FX.dmgSuppressedNoBase = ds.suppressedNoBase;
      FX.dmgSuppressedFrames = ds.suppressedFrames; FX.dmgTruncatedTail = ds.truncatedTail; FX.dmgPeakDrawn = ds.peakDrawn;
      FX.dmgDeferredOwnerCap = ds.deferredOwnerCap;
    }
  }
  FX.pAdd.count = ca; FX.pAlp.count = cb;
  if(ca > 0){ FX.pAdd.instanceMatrix.needsUpdate = true; geoA.attributes.aTint.needsUpdate = true; geoA.attributes.aParam.needsUpdate = true; }
  if(cb > 0){ FX.pAlp.instanceMatrix.needsUpdate = true; geoB.attributes.aTint.needsUpdate = true; geoB.attributes.aParam.needsUpdate = true; geoB.attributes.aSmoke.needsUpdate = true; }
  FX.pMatAdd.uniforms.uPlayer.value.set(pwx, pwy); FX.pMatAlp.uniforms.uPlayer.value.set(pwx, pwy);
  FX.counts = { add:ca, alp:cb, base:cbBase, dmg:cdDmg };
  glFxUpdateCasings(FX, dt, q);   // FX4a：独立 3D 黄铜弹壳池（视觉积分/弹跳/躺平/淡出；q=0 时隐藏并清空）
  glFxUpdateTrail(FX, dt, q, pwx, pwy);   // FX4b：独立玩家尾烟 alpha 池（≤96；只读观察量；q=0 时隐藏并清空）
}
const syncBufA = [], syncBufB = [];
/* 渲染侧观察钩子：只读取事件坐标/方向/尺度并生成视觉特效，不改变任何玩法逻辑/数值（原函数照常执行） */
(function(){
  try{
    const _ms = muzzleSmoke;
    muzzleSmoke = function(x, y, ang, size){ try{ if(GL && GL.fx) glFxOnMuzzle(x, y, ang, size || 1); }catch(e){} return _ms.apply(this, arguments); };
    const _ex = explode;
    explode = function(x, y, scale, col){ try{ if(GL && GL.fx) glFxOnExplode(x, y, scale || 1, col); }catch(e){} return _ex.apply(this, arguments); };
  }catch(e){}
})();

