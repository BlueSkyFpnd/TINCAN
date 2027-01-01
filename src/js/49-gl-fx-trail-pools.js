/* ============================================================
   FX4b（v44 P1-03 / R1b）：玩家车尾两条细烟 —— 独立 alpha 粒子池（≤96 槽）
   - 完全独立：自己的 InstancedMesh / ShaderMaterial / 实例属性 / 槽数组；不复用 pAlp/pAdd、不写 FX.parts、不改玩法 parts。
   - 发射只读渲染侧观察量：P.x/P.y 帧间位移求速度（阈值 70 px/s）、P.ang、P.vx/P.vy、S.mode/paused、主题、OPT.load.hull；
     不写任何玩法字段。视觉随机一律 _ar(FX.seed++)（独立确定性序列）。
   - 两条细烟从玩家车尾两侧排气管（glBuildTank darkParts 的排气筒同位：x=-(15·hf+1.5), y=HH·0.70, z=±5.6·hf）冒出，
     世界系积分 → 车前进时烟自然落后成细尾；z 起始约 9.2–10（低于炮塔顶），随龄缓升，靠场景深度遮挡不盖玩家轮廓。
   - 仅 qlt≥1 且 GL 时懒创建；NormaBlending + 独立近玩家淡出（uFade 10–34, uCutMin 0.20），复用既有 256² 烟图集帧 0–7（无新贴图）。
   - 池上限 96；活跃时 +1 draw call（2 tri/粒）；静止（观测速度≤70）后不再发射，剩余粒子寿命 ≤0.41s → 0.5s 内归零；
     泥沼(theme 2)/砂岩(theme 4) themeK=1.2：发射频率 ×1.2、α ×1.2。qlt=0 不创建不发烟（保留既有履带尘）；gl=0 不涉及。
   ============================================================ */
const FX_TRL_CAP = 96;
const FX_TRL_SPEED = 70;         // 观测速度阈值（px/s）：低于即停止发射
const FX_TRL_INT_Q2 = 0.040;     // 高档每对发射间隔（s；约每 2–3 帧一对，首尾相叠成连续细缕）
const FX_TRL_INT_Q1 = 0.060;     // 中档减配：更稀
const FX_TRL_LIFE_MIN = 0.30, FX_TRL_LIFE_MAX = 0.41;   // 寿命 0.30–0.41s → 停发后 ≤0.41s 全部消散（<0.5s 归零）
const FX_TRL_FADE = [10, 34];    // 独立近玩家淡出窗口（px）：排气口距车心约 17px → cut≈0.31 起步，不盖车体
const FX_TRL_CUTMIN = 0.20;
function glFxBuildTrailPool(FX){
  if(!GL || !GL.scene) return null;
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);   // 水平面片，局部 XZ 为烟团展开面
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(FX_TRL_CAP * 3), 3));
  geo.setAttribute('aParam', new THREE.InstancedBufferAttribute(new Float32Array(FX_TRL_CAP * 2), 2));
  geo.setAttribute('aSmoke', new THREE.InstancedBufferAttribute(new Float32Array(FX_TRL_CAP * 2), 2));   // P1-01 统一烟材质：x=ageK（侵蚀/翻页），y=heat=0
  const TV = [
    'attribute vec3 aTint; attribute vec2 aParam; attribute vec2 aSmoke;',
    'uniform vec2 uPlayer; uniform vec2 uFade; uniform float uCutMin;',
    'varying vec2 vUv; varying float vA; varying vec2 vCell; varying vec3 vTint; varying float vAge;',
    'void main(){',
    '  vUv = uv; vTint = aTint; vAge = aSmoke.x;',
    '  vec4 wp = instanceMatrix * vec4(position, 1.0);',
    '  wp = modelMatrix * wp;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '  float dP = distance(wp.xz, uPlayer);',
    '  float cut = clamp((dP - uFade.x) / max(0.001, uFade.y - uFade.x), uCutMin, 1.0);',
    '  vA = aParam.x * cut;',
    '  vCell = vec2(mod(aParam.y, 4.0), floor(aParam.y / 4.0));',
    '}'
  ].join('\n');
  const TF = [
    'uniform sampler2D tAtlas; varying vec2 vUv; varying float vA; varying vec2 vCell; varying vec3 vTint; varying float vAge;',
    'void main(){',
    '  vec4 t = texture2D(tAtlas, (vUv + vCell) * 0.25);',
    '  float age = clamp(vAge, 0.0, 1.0);',
    '  float thr = mix(0.01, 0.34, pow(age, 1.6));',
    '  float shape = smoothstep(thr, thr + 0.20, t.a);',
    '  float lum = dot(t.rgb, vec3(0.299, 0.587, 0.114));',
    '  vec3 base = mix(t.rgb, vec3(lum), 0.72);',               // 尾缕非火照烟：去掉烘焙暖橙，只取卷曲明暗 → 暖灰/砂岩冷灰
    '  gl_FragColor = vec4(base * vTint, shape * t.a * vA);',   // P1-01 统一新烟图集：卷曲/内含明暗/随龄侵蚀；NormalBlending 低α，不进 Bloom
    '}'
  ].join('\n');
  const mat = new THREE.ShaderMaterial({
    uniforms:{ tAtlas:{ value:FX.smokeAtlas }, uPlayer:{ value:new THREE.Vector2(0, 0) }, uFade:{ value:new THREE.Vector2(FX_TRL_FADE[0], FX_TRL_FADE[1]) }, uCutMin:{ value:FX_TRL_CUTMIN } },
    vertexShader:TV, fragmentShader:TF, transparent:true, depthWrite:false, depthTest:true, blending:THREE.NormalBlending
  });
  mat.name = 'fx-trail-smoke';
  const mesh = new THREE.InstancedMesh(geo, mat, FX_TRL_CAP);
  mesh.name = 'fx-trail';
  mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false;
  mesh.layers.set(1); mesh.renderOrder = 6;
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  GL.scene.add(mesh);
  const parts = new Array(FX_TRL_CAP);
  for(let i = 0; i < FX_TRL_CAP; i++){
    parts[i] = { active:false, id:0, side:0, age:0, life:0, max:0, x:0, y:0, z:0, vx:0, vy:0, vz:0, drag:0,
      s0:0, s1:0, a0:0, rot:0, rv:0, frame:0, r:0, g:0, b:0 };
  }
  const tint = hexRgb(ART.tok.tailSmoke || '#B4B2AE');
  const tintSand = hexRgb(ART.tok.tailSmokeSand || '#8893A8');   // P1-01/锈笔P2：砂岩暖亮底上改用略冷深灰，拉出与地面的明度/色温差
  const T = { ready:false, mesh, mat, geo, parts, cap:FX_TRL_CAP, cursor:0, active:0, peak:0, emitted:0, overwritten:0, expired:0, ids:0,
    emitT:0, hasLast:false, lastX:0, lastY:0, obsSpeed:0, themeK:1, interval:FX_TRL_INT_Q2, _shown:false, warm:1, warmDone:false,
    trisPerInstance:2, tint:[tint[0] / 255, tint[1] / 255, tint[2] / 255], tintSand:[tintSand[0] / 255, tintSand[1] / 255, tintSand[2] / 255], fade:[FX_TRL_FADE[0], FX_TRL_FADE[1]], cutMin:FX_TRL_CUTMIN, speedThreshold:FX_TRL_SPEED };
  T.ready = true;
  FX.trail = T;
  return T;
}
function glFxEmitTrailPair(FX){
  const T = FX.trail; if(!T || !T.ready) return;
  const th = S.theme | 0, themeK = (th === 2 || th === 4) ? 1.2 : 1.0;   // 泥沼/砂岩 ×1.2
  const hIdx = (OPT.load && OPT.load.hull) | 0, hf = HULLF[hIdx] || 1;   // 与 glBuildTank 同一车体长度因子（只读）
  const ca = Math.cos(P.ang), sa = Math.sin(P.ang);
  const bvx = P.vx || 0, bvy = P.vy || 0;
  for(let si = 0; si < 2; si++){
    const side = si === 0 ? -1 : 1;
    // 车尾两侧排气管口（本地 -X 为车尾、本地 ±Z 为左右）→ 世界系；加极小抖动避免两缕完全重合
    const lx = -(15 * hf + 1.5) - _ar(FX.seed++ * 1.11) * 0.8;
    const lz = side * 5.6 * hf + (_ar(FX.seed++ * 1.29) - 0.5) * 1.0;
    const wx = P.x + lx * ca - lz * sa;
    const wy = P.y + lx * sa + lz * ca;
    const slot = T.parts[T.cursor]; T.cursor = (T.cursor + 1) % T.cap;
    if(slot.active) T.overwritten++;
    const back = 10 + _ar(FX.seed++ * 1.73) * 10;                   // 相对车尾向后轻喷 10–20
    const lat = (_ar(FX.seed++ * 2.07) - 0.5) * 6;                 // 侧向微散 ±3
    const latOut = side * (3.2 + _ar(FX.seed++ * 2.19) * 5.4);     // 左右各自向外飘 3.2–8.6 → 两缕细烟随尾迹分离可辨
    const fwdK = 0.08 + _ar(FX.seed++ * 2.31) * 0.04;              // 保留 8%–12% 车速 → 其余相对速度形成尾迹长度
    const life = FX_TRL_LIFE_MIN + _ar(FX.seed++ * 2.59) * (FX_TRL_LIFE_MAX - FX_TRL_LIFE_MIN);
    slot.id = ++T.ids; slot.side = side; slot.active = true; slot.age = 0; slot.life = life; slot.max = life;
    slot.x = wx; slot.y = wy; slot.z = 9.2 + _ar(FX.seed++ * 3.07) * 0.8;   // 排气口高度（车体高 13，炮塔顶 17.5；低于车顶）
    slot.vx = bvx * fwdK - ca * back - sa * (lat + latOut);
    slot.vy = bvy * fwdK - sa * back + ca * (lat + latOut);
    slot.vz = 9 + _ar(FX.seed++ * 2.83) * 9;                       // 缓升 9–18 /s（低于车体顶部，避免升到车体正上方盖轮廓）
    slot.drag = 0.9 + _ar(FX.seed++ * 4.61) * 0.5;                 // 水平阻尼 0.9–1.4 /s
    slot.s0 = 4.0 + _ar(FX.seed++ * 3.31) * 1.0;                   // 出生直径 4.0–5.0（细）
    slot.s1 = 11.5 + _ar(FX.seed++ * 3.59) * 3.5;                  // 寿命末直径 11.5–15.0（渐散但保持“缕”形，不糊成一大团）
    slot.a0 = (0.62 + _ar(FX.seed++ * 3.83) * 0.12) * themeK;      // α 系数 0.62–0.74（×themeK）；实际再乘快进慢出/近玩家 cut/图集软边
    // 烟丝沿出生时的车体轴向拉长（update 中 X:Z=1.75:0.80），带极小随机偏角/慢旋 → 多粒首尾叠成两条连续细缕，而非散点圆斑
    slot.rot = P.ang + (_ar(FX.seed++ * 4.09) - 0.5) * 0.45; slot.rv = (_ar(FX.seed++ * 4.37) - 0.5) * 0.5;
    slot.frame = (FX.seed++) & 7;                                  // 既有 256² 图集烟团帧 0–7
    // P1-01/锈笔P2：砂岩暖亮底改用略冷深灰 tint（薄雾仍 NormalBlending 低α、不进 Bloom）；其余主题暖灰
    const _tc = (th === 4) ? T.tintSand : T.tint;
    slot.r = _tc[0]; slot.g = _tc[1]; slot.b = _tc[2];
    T.emitted++;
  }
}
function glFxUpdateTrail(FX, dt, q, pwx, pwy){
  const T = FX && FX.trail; if(!T) return;
  const mesh = T.mesh;
  if((q | 0) < 1){
    // qlt=0：不发烟、清空并隐藏本池（既有履带尘/2D 回退不受影响）
    if(T.active > 0 || mesh.visible){ for(let i = 0; i < T.cap; i++) T.parts[i].active = false; T.active = 0; mesh.count = 0; mesh.visible = false; }
    T._shown = false; T.emitT = 0; T.hasLast = false; T.warm = 1;
    return;
  }
  const d = GL.dummy;
  if(T.warm > 0){
    // 预热 1 帧：场景地面以下的不可见实例，提前编译本 ShaderMaterial 程序；之后 count=0/visible=false
    d.position.set(0, -600, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix();
    mesh.setMatrixAt(0, d.matrix); mesh.instanceMatrix.needsUpdate = true;
    mesh.count = 1; mesh.visible = true; T._shown = true; T.warm--;
    if(T.warm === 0) T.warmDone = true;
    return;
  }
  const th = S.theme | 0, themeK = (th === 2 || th === 4) ? 1.2 : 1.0;
  T.themeK = themeK;
  T.interval = ((q >= 2) ? FX_TRL_INT_Q2 : FX_TRL_INT_Q1) / themeK;
  // 渲染侧观察：只用上一帧到本帧的玩家位移/dt 估算速度（只读 P.x/P.y；不改 P.vx/P.vy/任何玩法字段）
  let spdObs = 0;
  if(dt > 0){
    if(T.hasLast) spdObs = Math.hypot(P.x - T.lastX, P.y - T.lastY) / dt;
    T.lastX = P.x; T.lastY = P.y; T.hasLast = true;
  }
  T.obsSpeed = spdObs;
  const moving = dt > 0 && spdObs > FX_TRL_SPEED && S.mode === 'play' && !paused && P.hp > 0;
  if(moving){
    T.emitT -= dt;
    if(T.emitT < -0.10) T.emitT = 0;                 // 长时间暂停/恢复后不突发性补发
    let guard = 0;
    while(T.emitT <= 0 && guard < 4){ guard++; glFxEmitTrailPair(FX); T.emitT += T.interval; }
  } else {
    T.emitT = 0;                                     // 停发：下次移动立即起烟
  }
  // 积分 + 写实例（全部原地写入预分配槽/属性缓冲，无逐帧分配）
  const tint = T.geo.attributes.aTint.array, par = T.geo.attributes.aParam.array;
  const trlSmk = T.geo.attributes.aSmoke.array;
  let n = 0;
  for(let i = 0; i < T.cap; i++){
    const p = T.parts[i]; if(!p.active) continue;
    p.age += dt;
    if(p.age >= p.life){ p.active = false; T.expired++; continue; }
    const dr = Math.max(0, 1 - p.drag * dt);
    p.vx *= dr; p.vy *= dr; p.vz *= Math.max(0, 1 - 0.6 * dt);
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const k = p.age / p.life;
    const sz = p.s0 + (p.s1 - p.s0) * Math.pow(k, 0.72);          // 先快后慢膨胀：出生细、渐散
    const a = p.a0 * Math.min(1, k / 0.12) * Math.pow(1 - k, 1.25);   // 快进慢出；alpha 类 NormalBlending 不参与加色
    d.position.set(p.x - W / 2, p.z, p.y - H / 2);
    d.rotation.set(0, -(p.rot + p.rv * p.age), 0);          // 局部 +X 对齐车体轴向 → 烟丝沿尾迹方向拉长
    d.scale.set(sz * 1.85, 1, sz * 0.72); d.updateMatrix();
    mesh.setMatrixAt(n, d.matrix);
    tint[n * 3] = p.r; tint[n * 3 + 1] = p.g; tint[n * 3 + 2] = p.b;
    const fr = Math.max(0, Math.min(15, Math.floor(k * 15.99)));   // P1-01：新烟图集线性翻页（幼龄卷曲 → 老龄侵蚀）
    par[n * 2] = a; par[n * 2 + 1] = fr;
    trlSmk[n * 2] = k; trlSmk[n * 2 + 1] = 0;
    n++;
  }
  const _tb0 = n;
  glFxUpdateDashTail(FX, dt, q, T);
  n = glFxDashTailAppend(FX, T, d, mesh, tint, par, trlSmk, n, _tb0);
  T.active = n; if(n > T.peak) T.peak = n;
  mesh.count = n;
  const wantVis = n > 0;
  if(T._shown !== wantVis){ mesh.visible = wantVis; T._shown = wantVis; }   // 支持外部同帧 on/off 探针（与 FX4a 同策略）
  if(n > 0){ mesh.instanceMatrix.needsUpdate = true; T.geo.attributes.aTint.needsUpdate = true; T.geo.attributes.aParam.needsUpdate = true; T.geo.attributes.aSmoke.needsUpdate = true; }
  T.mat.uniforms.uPlayer.value.set(pwx, pwy);
}
function glFxOnMuzzle(x, y, ang, size){
  const FX = GL && GL.fx; if(!FX || !FX.enabled || (OPT.perf | 0) < 1) return;
  const c = Math.cos(ang), s = Math.sin(ang);
  const d = 26 * (size || 1);
  const ex = x + c * d, ey = y + s * d;
  // 选一个空闲（或最早结束）的炮口池位
  let slot = null, oldest = null;
  for(const m of FX.muzzles){ if(m.until <= S.t){ if(!slot || m.until < slot.until) slot = m; } if(!oldest || m.until < oldest.until) oldest = m; }
  const m = slot || oldest; if(!m) return;
  const isPlayer = Math.hypot(x - P.x, y - P.y) < 8;
  const fsize = size || 1;
  const isBoss = !isPlayer && fsize >= 1.5;
  const dur = isPlayer ? 0.060 : (isBoss ? 0.068 : 0.056);   // 仅渲染面片寿命（短促收束）；玩法 muzzleSmoke/发射速率不变
  m.until = S.t + dur; m.t0 = S.t; m.x = ex; m.y = ey; m.ang = ang; m.size = fsize; m.enemy = !isPlayer; m.boss = isBoss; m.dur = dur;
  FX.muzzleSpawns = (FX.muzzleSpawns || 0) + 1;
  if(!slot && m) FX.muzzleOverwritten = (FX.muzzleOverwritten || 0) + 1;   // 诊断：全 8 槽仍忙时复用最旧槽
  // 暖点光（视觉灯光：0.12s）
  try{ addLight(ex, ey, 46, 0.12, isPlayer ? 0 : 0); }catch(e){}
}
function glFxOnExplode(x, y, scale, col){
  const FX = GL && GL.fx; if(!FX || !FX.enabled || (OPT.perf | 0) < 1) return;
  const sc = scale || 1;
  let slot = null, oldest = null;
  for(const r of FX.rings){ if(r.t0 < 0 || S.t - r.t0 > FX_RING_LIFE){ if(!slot) slot = r; } if(!oldest || (r.t0 >= 0 && (S.t - r.t0) > (S.t - oldest.t0))) oldest = r; }
  const rg = slot || oldest; if(rg){ rg.t0 = S.t; rg.x = x; rg.y = y; rg.sc = sc; }
  let fslot = null, fold = null;
  for(const f of FX.fires){ if(f.t0 < 0 || S.t - f.t0 > 0.22){ if(!fslot) fslot = f; } if(!fold || (f.t0 >= 0 && (S.t - f.t0) > (S.t - fold.t0))) fold = f; }
  const fb = fslot || fold; if(fb){ fb.t0 = S.t; fb.x = x; fb.y = y; fb.sc = sc; }
  // 余烬（GPU 加色粒子）+ 烟柱（GPU alpha 粒子，暖灰 #3A3532）
  const nE = Math.min(26, Math.round(12 * sc)), nS = Math.min(18, Math.round(9 * sc));
  const ec = hexRgb(col || ART.tok.energy);
  for(let i = 0; i < nE && FX.parts.length < 520; i++){
    const a = _ar(FX.seed++ * 1.37) * TAU, sp = 46 + _ar(FX.seed++ * 2.11) * 170 * sc;
    const _nE0 = FX.parts.length;
    FX.parts.push({ add:true, x:x + rndV(-4, 4), y:y + rndV(-4, 4), z:2 + _ar(FX.seed++) * 6, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, vz:10 + _ar(FX.seed++) * 46,
      grav:150, drag:2.2, life:0.45 + _ar(FX.seed++) * 0.45, max:0.9, s0:3.2 + _ar(FX.seed++) * 2.6, s1:1.0, frame:12 + (i & 1),
      r:Math.min(1, ec[0] / 255 * 1.15 + 0.12), g:Math.min(1, ec[1] / 255 * 1.05 + 0.10), b:Math.min(1, ec[2] / 255 * 0.85 + 0.05), a0:0.95 });
    // P1-01：余烬改为细碎屑核（写入时按速度拉长成流线、按龄白热→橙→暗红褐）；rnd 调用保持原型不变以维持玩法随机流一致
    const _pe = FX.parts[_nE0];
    if(_pe){
      _pe.frame = 12 + (i & 3);
      _pe.s0 = 2.2 + _ar(FX.seed++ * 5.17) * 1.7;
      _pe.s1 = 0.65;
      _pe.a0 = 0.92;
      _pe.vx *= 1.16; _pe.vy *= 1.16;
    }
  }
  for(let i = 0; i < nS && FX.parts.length < 520; i++){
    const a = _ar(FX.seed++ * 3.17) * TAU, r = _ar(FX.seed++) * 10 * sc;
    const _nS0 = FX.parts.length;
    FX.parts.push({ add:false, x:x + Math.cos(a) * r, y:y + Math.sin(a) * r, z:3 + _ar(FX.seed++) * 5, vx:Math.cos(a) * 15 * sc + rndV(-8, 8), vy:Math.sin(a) * 15 * sc + rndV(-8, 8) - 10, vz:18 + _ar(FX.seed++) * 30,
      grav:-8, drag:1.5, life:1.02 + _ar(FX.seed++) * 0.48, max:1.5, s0:12 + _ar(FX.seed++) * 7, s1:34 + _ar(FX.seed++) * 14, frame:(i + ((x | 0) & 7)) & 7,
      r:0.290, g:0.250, b:0.220, a0:0.54 });   // P1b-6：暖褐 #4A4038 + α 0.54 / 尺寸 ↑（烟柱更可见但仍克制）
    // P1-01 新烟：512² 翻页图集（龄驱动帧）+ 烘焙受光/火照 heat；从爆心外缘即刻出现，初始 α 可见、先快后慢膨胀、边缘随龄侵蚀
    const _ps = FX.parts[_nS0];
    if(_ps){
      _ps.smoke2 = true;
      _ps.life = 1.00 + _ar(FX.seed++ * 5.53) * 0.30; _ps.max = _ps.life;   // 1.00–1.30s：1.4s 内烟全部消散回落
      _ps.s0 = 8.5 + _ar(FX.seed++ * 5.71) * 4.5;
      _ps.s1 = 27 + _ar(FX.seed++ * 6.13) * 11;
      _ps.a0 = 0.44 + _ar(FX.seed++ * 6.47) * 0.08;
      _ps.r = 1.00; _ps.g = 0.98; _ps.b = 0.95;
      _ps.rot0 = _ar(FX.seed++ * 6.79) * TAU;
      _ps.rotV = (_ar(FX.seed++ * 7.03) - 0.5) * 1.1;
      _ps.elong = 1.0; _ps.var = Math.floor(_ar(FX.seed++ * 7.31) * 4);
      const _dx = _ps.x - x, _dy = _ps.y - y, _dl = Math.hypot(_dx, _dy) || 1;
      const _out = _dl + (3 + _ar(FX.seed++ * 5.93) * 9) * sc;      // 推到爆心外缘 3–12·sc 之外，f1 起即可见烟被火照亮
      _ps.x = x + _dx / _dl * _out; _ps.y = y + _dy / _dl * _out;
      _ps.vx += _dx / _dl * (10 + _ar(FX.seed++ * 6.29) * 16) * sc;
      _ps.vy += _dy / _dl * (10 + _ar(FX.seed++ * 6.31) * 16) * sc;
    }
  }
}
/* 每帧更新 FX：炮口焰/冲击波/火球面片 + GPU 粒子（含同步游戏 parts 与履带尘） */
// FX stretch① muzzle：实例矩阵/属性写入用暂存对象（避免每帧分配）
const _fxMuzM4 = new THREE.Matrix4(), _fxMuzPos = new THREE.Vector3(), _fxMuzQuat = new THREE.Quaternion(), _fxMuzScl = new THREE.Vector3(), _fxMuzYAxis = new THREE.Vector3(0, 1, 0), _fxMuzZAxis = new THREE.Vector3(0, 0, 1), _fxMuzQz = new THREE.Quaternion();
// FX stretch① muzzle：原 8 个独立 Mesh（每枚1call/2tri）合批为 1 个 InstancedMesh（cap 8；单枚1call↔基线1call，N枚→1call只减不增；tri=2×active≤16；纹理仍同一张 FX.tFlame，无新灯/无新2D层）
// 懒建：qlt=0 不创建；q0→q≥1 在 glFxUpdate 顶部补建；gl=0 不调用。槽位/寿命/覆盖选择/addLight 原语义；layer1/renderOrder7/blending Additive/depthWrite false/depthTest true/frustumCulled false/castShadow false 同旧。
// FX stretch② damage_smoke：纯视觉池（JS定长64，无新GPU对象/材质/贴图/几何/program/灯/pass）；只读敌人 hp 下降。
function fxDmgSyncDiag(FX, ds){
  FX.dmgActive = ds.active; FX.dmgWritten = ds.written; FX.dmgPeak = ds.peak; FX.dmgSpawned = ds.spawned;
  FX.dmgOverwritten = ds.overwritten; FX.dmgExpired = ds.expired; FX.dmgSuppressedNoBase = ds.suppressedNoBase;
  FX.dmgSuppressedFrames = ds.suppressedFrames; FX.dmgTruncatedTail = ds.truncatedTail; FX.dmgPeakDrawn = ds.peakDrawn;
  FX.dmgDeferredOwnerCap = ds.deferredOwnerCap; FX.dmgParents = ds.parents || 0; FX.dmgInstancesSpawned = ds.spawned; FX.dmgClusterSkippedTailIncomplete = ds.clustersSkippedTailIncomplete || 0; FX.dmgClusterSkippedOwnerCap = ds.clustersSkippedOwnerCap || 0; FX.dmgClustersOverwritten = ds.clustersOverwritten || 0; FX.dmgSkippedTailInstances = ds.skippedTailInstances || 0;
}
function glFxBuildDamageSmoke(FX){
  if(!FX) return null;
  if(FX.dmgSmoke) return FX.dmgSmoke;
  const ds = { ready:true, pool:new Array(FX_DMG_CAP), obs:new WeakMap(), nextId:1,
    active:0, peak:0, written:0, peakDrawn:0, spawned:0, overwritten:0, expired:0,
    suppressedNoBase:0, suppressedFrames:0, truncatedTail:0, deferredOwnerCap:0, frames:0,
    parents:0, clustersSpawned:0, clustersOverwritten:0, clustersSkippedTailIncomplete:0, clustersSkippedOwnerCap:0, skippedTailInstances:0, cidNext:1 };
  for(let i = 0; i < FX_DMG_CAP; i++){
    ds.pool[i] = { active:false, owner:null, id:0, age:0, max:0.5, x:0, y:0, z:10, vx:0, vy:0,
      s0:3, s1:8, a0:0.2, rot0:0, rotV:0, var:0, tr:0, tg:0, tb:0, dying:false, kind:0 };
  }
  FX.dmgSmoke = ds; FX.dmgBroken = false;
  ds.active = 0; ds.written = 0; ds.peak = 0; ds.peakDrawn = 0;
  fxDmgSyncDiag(FX, ds);
  return ds;
}
function glFxUpdateDamageSmoke(FX, dt, now, q){
  const ds = FX && FX.dmgSmoke; if(!ds || !ds.ready) return;
  if(q < 1){
    for(let i = 0; i < FX_DMG_CAP; i++){ const w = ds.pool[i]; if(w.active){ w.active = false; w.owner = null; } }
    ds.active = 0; ds.written = 0; fxDmgSyncDiag(FX, ds); return;
  }
  if(!(dt > 0)) dt = 0;
  ds.frames++;
  const en = (typeof enemies !== 'undefined') ? enemies : null;
  let active = 0;
  // 更新既有 visual wisps：龄/缓慢漂移/死亡或移除后≤0.12s加速淡出
  for(let i = 0; i < FX_DMG_CAP; i++){
    const w = ds.pool[i]; if(!w.active) continue;
    const ow = w.owner;
    if(!w.dying && ow){
      const dead = (ow.hp <= 0) || !en || en.indexOf(ow) < 0;
      if(dead){
        w.dying = true;
        const lim = Math.min(w.max, w.age + 0.10);   // 内部目标0.10s，按60fps量化后 ≤0.12s 淡尽
        w.max = Math.max(w.age + 0.001, lim);
      }
    }
    w.age += dt;
    if(w.age >= w.max){ w.active = false; w.owner = null; ds.expired++; continue; }
    const dr = Math.max(0, 1 - 1.35 * dt);
    w.vx *= dr; w.vy *= dr;
    w.x += w.vx * dt; w.y += w.vy * dt;
    w.vy -= 2.6 * dt;
    active++;
  }
  ds.active = active;
  // 只读观察 heavy/BOSS hp 下降（不写敌人/不调玩法函数/不耗玩法RNG）
  if(en && en.length){
    for(let i = 0; i < en.length; i++){
      const e = en[i]; if(!e || (e.type !== 'heavy' && e.type !== 'boss')) continue;
      let ob = ds.obs.get(e);
      if(!ob){ ob = { id:ds.nextId++, hp:e.hp, smoke:0, emitT:0, k:0, phase2:!!e.phase2, side:(_ar(ds.nextId * 5.17 + 0.91) < 0.5 ? -1 : 1) }; ds.obs.set(e, ob); continue; } // 首帧只记hp
      const isBoss = e.type === 'boss';
      if(e.hp > ob.hp){ ob.hp = e.hp; }
      if(e.hp < ob.hp - 1e-6){
        const drop = ob.hp - e.hp;
        const ref = (e.maxhp || 1) * (isBoss ? 0.06 : 0.10);
        const k = Math.max(0, Math.min(1, drop / ref));
        ob.smoke = Math.min(1.20, (ob.smoke || 0) + 0.34 + 0.66 * k);
      }
      ob.hp = e.hp;
      if(e.hp <= 0) continue;
      if((e.spawn || 0) > 0) continue;
      if(isBoss && (((e.phasePause || 0) > 0) || ((e.charge || 0) > 0))) continue;
      ob.phase2 = !!e.phase2;
      ob.smoke = Math.max(0, (ob.smoke || 0) - (isBoss ? 0.03 : 0.04) * dt);
      ob.emitT -= dt;
      const cost = isBoss ? 0.085 : 0.10;
      if(ob.emitT > 0 || ob.smoke < cost) continue;
      const perCap = isBoss ? 8 : 4; let own = 0;
      for(let j = 0; j < FX_DMG_CAP; j++){ const w = ds.pool[j]; if(w.active && w.owner === e) own++; }
      const baseI = isBoss ? (ob.phase2 ? 0.085 : 0.12) : 0.17;
      const jit = 0.9 + 0.2 * _ar(ob.id * 7.31 + ob.k * 3.17 + 1.33);   // 确定性 ±10%；纯常量hash不推FX.seed
      const subN = isBoss ? 3 : 2;   // 每个受损羽缕簇占用的 pAlp 实例数（heavy 2 / boss 3）；每实例都计入池/上限/tri
      if(own + subN > perCap){ ds.deferredOwnerCap++; ds.clustersSkippedOwnerCap++; ob.emitT = 0.035; continue; } // 满员按实例延后，不提前回收自身新缕
      const h1 = _ar(ob.id * 11.13 + ob.k * 5.71 + 0.21), h2 = _ar(ob.id * 13.37 + ob.k * 7.19 + 1.47);
      const h3 = _ar(ob.id * 17.23 + ob.k * 9.41 + 2.63), h4 = _ar(ob.id * 19.61 + ob.k * 11.27 + 3.19);
      const h5 = _ar(ob.id * 23.09 + ob.k * 13.83 + 4.37), h6 = _ar(ob.id * 27.47 + ob.k * 15.29 + 5.11);
      const h7 = _ar(ob.id * 31.73 + ob.k * 17.59 + 6.07), h8 = _ar(ob.id * 37.19 + ob.k * 19.97 + 7.23);
      ob.k++; ds.parents = (ds.parents || 0) + 1;
      const isP2 = isBoss && !!e.phase2;
      const life = isBoss ? (isP2 ? 0.46 + h4 * 0.14 : 0.46 + h4 * 0.20) : (0.40 + h4 * 0.14); // heavy .40-.54；boss p1 .46-.66 / p2 .46-.60
      const s0b = isBoss ? (4.2 + h5 * 0.8) : (3.6 + h5 * 0.6);
      const s1b = isBoss ? (isP2 ? 11.0 + h6 * 1.5 : 10.0 + h6 * 1.5) : (8.5 + h6 * 1.0);
      // v1art2b a0 唯一来源（构建后校验必须与源码表达式/尾注释/报告一致）：heavy .34-.36；boss p1 .35-.37；p2 .36-.38
      const a0base = isBoss ? (isP2 ? 0.36 + h7 * 0.02 : 0.35 + h7 * 0.02) : (0.34 + h7 * 0.02); // heavy .34-.36 / boss p1 .35-.37 / p2 .36-.38
      const ec = e.ang || 0, ce = Math.cos(ec), se = Math.sin(ec), ez = e.size || 1;
      const side = ob.side;
      const back = ((isBoss ? 12 : 8) + h2 * 6) * ez;          // boss 12–18·size；heavy 8–14·size（贴后/侧轮廓）
      const lat = side * ((isBoss ? 8 : 5) + h3 * (isBoss ? 6 : 4)) * ez;   // boss 8–14·size；heavy 5–9·size
      const ax = e.x - ce * back - se * lat, ay = e.y - se * back + ce * lat;
      const ztop = (typeof glTankTopZ === 'function') ? glTankTopZ(ez, isBoss) : 14;
      const stepW = isBoss ? (5.0 + h6 * 1.8) : (6.0 + h5 * 2.0);   // 子实例沿背离方向错位（world）
      const elong = isBoss ? 1.7 : 1.5, widK = isBoss ? 0.72 : 0.68;
      const backYaw = Math.PI - ec;   // local +x 对齐背离方向 (-cos e.ang, -sin e.ang)
      const T = isBoss ? FX_DMG_TINT_B : FX_DMG_TINT_H;
      const kind = isBoss ? (isP2 ? 2 : 1) : 0;
      // 整簇原子占槽：若空闲槽<subN，整簇驱逐最旧damage簇直到空闲足够（绝不半簇/绝不挤既有pAlp）
      let freeCnt = 0; for(let j = 0; j < FX_DMG_CAP; j++){ if(!ds.pool[j].active) freeCnt++; }
      while(freeCnt < subN){
        let oldCid = -1, oldK = -1;
        for(let j = 0; j < FX_DMG_CAP; j++){ const w = ds.pool[j]; if(!w.active) continue; const kk = w.age / Math.max(0.001, w.max); if(kk > oldK){ oldK = kk; oldCid = w.cid; } }
        if(oldCid < 0) break;
        for(let j = 0; j < FX_DMG_CAP; j++){ const w = ds.pool[j]; if(w.active && w.cid === oldCid){ w.active = false; w.owner = null; ds.overwritten++; freeCnt++; } }
        ds.clustersOverwritten++;
      }
      if(freeCnt < subN) continue;
      const cid = ds.cidNext++; ds.clustersSpawned++;
      for(let sj = 0; sj < subN; sj++){
        let slot = null;
        for(let j = 0; j < FX_DMG_CAP; j++){ if(!ds.pool[j].active){ slot = ds.pool[j]; break; } }
        if(!slot) break;
        ds.spawned++;
        slot.cid = cid; slot.csz = subN; slot.sub = sj;
        const fs = 1 + 0.28 * sj;         // 内小外大
        const af = 1 - 0.20 * sj;         // 内浓外淡（外层渐淡）
        const dist = sj * stepW;
        const jitLat = (_ar(ob.id * 41.3 + ob.k * 3.7 + sj * 17.9 + 0.51) - 0.5) * 3.0 * ez;
        slot.active = true; slot.owner = e; slot.id = ++ds.nextId; slot.age = 0; slot.max = life; slot.dying = false;
        slot.x = ax - ce * dist - se * jitLat; slot.y = ay - se * dist + ce * jitLat;
        slot.z = ztop + 3.0 + h8 * 4.0 + sj * 0.9;
        const drift = 2.0 + sj * 1.5 + h5 * 2.0;
        slot.vx = -ce * drift - se * side * (0.5 + h6 * 1.2) + (h1 - 0.5) * 1.5;
        slot.vy = -se * drift + ce * side * (0.5 + h6 * 1.2) - (0.8 + h7 * 1.2) + (h3 - 0.5) * 1.5;
        slot.s0 = s0b * fs; slot.s1 = s1b * fs; slot.a0 = a0base * af;
        slot.rot0 = backYaw + (h1 - 0.5) * 0.22; slot.rotV = (h2 - 0.5) * 0.10; slot.var = Math.floor(h3 * 4) + sj;
        slot.elong = elong * (1 + 0.10 * sj); slot.widK = widK;
        slot.tr = T[0]; slot.tg = T[1]; slot.tb = T[2]; slot.kind = kind;
      }
      ob.smoke = Math.max(0, ob.smoke - cost);
      ob.emitT = baseI * jit;
    }
  }
  // 以定长池实际占用为准（全局满时覆盖最旧槽，不把被替换的旧缕重复计数）；ds.active/peak 恒≤64
  let realActive = 0;
  for(let i = 0; i < FX_DMG_CAP; i++){ if(ds.pool[i].active) realActive++; }
  ds.active = realActive;
  if(realActive > ds.peak) ds.peak = realActive;
  fxDmgSyncDiag(FX, ds);
}
function glFxBuildMuzzlePool(FX){
  if(!FX || FX.muzzleMesh) return FX && FX.muzzleMesh;
  const MUZ_CAP = 8;
  const mg = new THREE.PlaneGeometry(1, 1);   // v49.2：camera-facing billboard 面片（炮口焰朝向相机，不再贴地）
      mg.setAttribute('aTintA', new THREE.InstancedBufferAttribute(new Float32Array(MUZ_CAP * 3), 3));
      mg.setAttribute('aTintB', new THREE.InstancedBufferAttribute(new Float32Array(MUZ_CAP * 3), 3));
      mg.setAttribute('aParam', new THREE.InstancedBufferAttribute(new Float32Array(MUZ_CAP * 2), 2));
      const MV = [
        'attribute vec3 aTintA; attribute vec3 aTintB; attribute vec2 aParam;',
        'uniform vec2 uPlayer; uniform vec2 uFade; uniform float uCutMin;',
        'varying vec2 vUv; varying float vA; varying float vFrame; varying vec3 vTA; varying vec3 vTB;',
        'void main(){',
        '  vUv = uv; vA = aParam.x; vFrame = aParam.y; vTA = aTintA; vTB = aTintB;',
        '  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '  float dP = distance(wp.xz, uPlayer);',
        '  vA *= clamp((dP - uFade.x) / max(0.001, uFade.y - uFade.x), uCutMin, 1.0);',
        '}'
      ].join('\n');
      const MF = [
        'uniform sampler2D tAtlas; varying vec2 vUv; varying float vA; varying float vFrame; varying vec3 vTA; varying vec3 vTB;',
        'void main(){',
        '  vec4 t = texture2D(tAtlas, vec2(vUv.x * 0.25 + vFrame * 0.25, vUv.y));',
        '  vec3 col = mix(vTA, vTB, clamp(t.r, 0.0, 1.0));',
        '  gl_FragColor = vec4(col * t.a * vA, 1.0);',
        '}'
      ].join('\n');
  const mzmMat = new THREE.ShaderMaterial({ uniforms:{ tAtlas:{ value:FX.tFlame }, uPlayer:{ value:new THREE.Vector2(0, 0) }, uFade:{ value:new THREE.Vector2(10, 34) }, uCutMin:{ value:0.20 } }, vertexShader:MV, fragmentShader:MF, transparent:true, depthWrite:false, depthTest:true, blending:THREE.AdditiveBlending });
  const mzm = new THREE.InstancedMesh(mg, mzmMat, MUZ_CAP);
  mzm.count = 0; mzm.visible = false; mzm.frustumCulled = false; mzm.layers.set(1); mzm.renderOrder = 7;
  if(mzm.instanceMatrix && THREE.DynamicDrawUsage) mzm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  GL.scene.add(mzm);
  FX.muzzleMesh = mzm; FX.muzzleMat = mzmMat; FX.muzzleCap = MUZ_CAP; FX.muzzlePeak = 0; FX.muzzleSpawns = 0; FX.muzzleOverwritten = 0; FX.muzzleActive = 0;
  FX.muzzles.length = 0;
  for(let i = 0; i < MUZ_CAP; i++) FX.muzzles.push({ until:-1 });
  return mzm;
}
// FX stretch③ dash_tail：仅 type==='fast' 敌兵快速移动的冷灰蓝/钢青灰细短速度尘线；复用 FX.trail 尾部配额（≤32实例/≤64tri）；只读镜像，不改AI/移动/RNG。
const FX_DASH_CAP = 32, FX_DASH_SPEED_MIN = 90, FX_DASH_SPEED_MAX = 430, FX_DASH_INT = 0.028, FX_DASH_PER_CAP = 6;
const FX_DASH_TINT = [1.01, 1.15, 1.29];
function glFxBuildDashTail(FX){
  if(!FX || !FX.trail) return null; if(FX.dashSmoke) return FX.dashSmoke;
  const pool = new Array(FX_DASH_CAP);
  for(let i=0;i<FX_DASH_CAP;i++) pool[i] = { active:false, owner:null, age:0, life:0.15, x:0,y:0,z:3, vx:0,vy:0,vz:0, drag:0.8, s0:3,s1:9,a0:0.2, rot:0, rv:0, elong:1.85, widK:0.72, r:0,g:0,b:0, side:0 };
  const ds = { ready:true, pool, cap:FX_DASH_CAP, obs:new WeakMap(), nextId:1, active:0, written:0, peak:0, peakDrawn:0, spawned:0, overwritten:0, expired:0, suppressedNoBase:0, suppressedFrames:0, truncatedTail:0, deferredOwnerCap:0, skippedTeleport:0, frames:0 };
  FX.dashSmoke = ds; return ds;
}
function glFxUpdateDashTail(FX, dt, q, T){
  const ds = FX && FX.dashSmoke; if(!ds || !ds.ready) return;
  if(q < 1){ for(const w of ds.pool){ if(w.active){ w.active=false; w.owner=null; } } ds.active=0; ds.written=0; return; }
  if(!(dt>0) || dt>0.05){ ds.skippedTeleport++; for(const ob of ds.obs ? [] : []){} return; }
  ds.frames++;
  // age/move existing dash instances
  for(let i=0;i<FX_DASH_CAP;i++){
    const w=ds.pool[i]; if(!w.active) continue;
    w.age += dt;
    if(w.age >= w.life){ w.active=false; w.owner=null; ds.expired++; continue; }
    const dr=Math.max(0,1-w.drag*dt); w.vx*=dr; w.vy*=dr; w.vz*=dr;
    w.x+=w.vx*dt; w.y+=w.vy*dt; w.z+=w.vz*dt;
  }
  // read-only fast enemy mirror
  const en = (typeof enemies!=='undefined') ? enemies : null;
  if(en && en.length){
    for(let i=0;i<en.length;i++){
      const e=en[i]; if(!e || e.type!=='fast') continue;
      let ob=ds.obs.get(e);
      if(!ob){ ob={ id:ds.nextId++, lastX:e.x, lastY:e.y, has:true, emitT:0, pulse:0 }; ds.obs.set(e,ob); continue; } // first frame only record
      const dx=e.x-ob.lastX, dy=e.y-ob.lastY; ob.lastX=e.x; ob.lastY=e.y;
      if(!(e.hp>0) || en.indexOf(e)<0 || (e.spawn||0)>0){
        ob.emitT=0; continue;
      }
      const spd=Math.hypot(dx,dy)/dt;
      if(!(spd>=FX_DASH_SPEED_MIN) || spd>FX_DASH_SPEED_MAX){
        if(spd>FX_DASH_SPEED_MAX){ ds.skippedTeleport++; }
        ob.emitT=0; continue;
      }
      ob.emitT -= dt;
      if(ob.emitT < -0.08) ob.emitT=0;
      if(ob.emitT > 0) continue;
      let own=0; for(let j=0;j<FX_DASH_CAP;j++){ const w=ds.pool[j]; if(w.active && w.owner===e) own++; }
      if(own >= FX_DASH_PER_CAP){ ds.deferredOwnerCap++; ob.emitT=0.010; continue; }
      ob.emitT += FX_DASH_INT;
      const h1=_ar(ob.id*17.13+ob.pulse*5.71+0.37), h2=_ar(ob.id*23.37+ob.pulse*7.19+1.47), h3=_ar(ob.id*29.23+ob.pulse*9.41+2.63), h4=_ar(ob.id*31.61+ob.pulse*11.27+3.19);
      const pulse=ob.pulse++; const side=(pulse & 1) ? 1 : -1;
      let slot=null; for(let j=0;j<FX_DASH_CAP;j++){ if(!ds.pool[j].active){ slot=ds.pool[j]; break; } }
      if(!slot){ let oldest=null, oldK=-1; for(let j=0;j<FX_DASH_CAP;j++){ const w=ds.pool[j]; if(!w.active) continue; const kk=w.age/Math.max(0.001,w.life); if(kk>oldK){ oldK=kk; oldest=w; } } slot=oldest; if(slot) ds.overwritten++; }
      if(!slot) continue;
      const ux=dx/Math.max(0.001,Math.hypot(dx,dy)), uy=dy/Math.max(0.001,Math.hypot(dx,dy)); const ez=e.size||1;
      const back=(16+h1*8)*ez, lat=side*(8+h2*4)*ez;
      slot.active=true; slot.owner=e; slot.age=0; slot.life=0.13+h3*0.03; slot.max=slot.life;
      slot.x=e.x-ux*back-uy*lat; slot.y=e.y-uy*back+ux*lat; slot.z=15+h4*3;
      slot.vx=-ux*(24+h1*10)-uy*side*(8+h2*6); slot.vy=-uy*(24+h1*10)+ux*side*(8+h2*6); slot.vz=(h3-0.5)*0.8; slot.drag=0.6+h4*0.3;
      slot.s0=3.2+h1*0.6; slot.s1=10+h2*4; slot.a0=0.30+h3*0.06;
      slot.rot=Math.atan2(uy,ux)+(h4-0.5)*0.12; slot.rv=(h2-0.5)*0.18; slot.elong=2.05; slot.widK=0.64; slot.side=side;
      slot.r=FX_DASH_TINT[0]; slot.g=FX_DASH_TINT[1]; slot.b=FX_DASH_TINT[2]; ds.spawned++;
    }
  }
  let act=0; for(let i=0;i<FX_DASH_CAP;i++){ if(ds.pool[i].active) act++; }
  ds.active=act; if(act>ds.peak) ds.peak=act;
  FX.dashActive=act; FX.dashPeak=ds.peak; FX.dashSpawned=ds.spawned; FX.dashOverwritten=ds.overwritten; FX.dashDeferredOwnerCap=ds.deferredOwnerCap; FX.dashSkippedTeleport=ds.skippedTeleport; FX.dashSuppressedNoBase=ds.suppressedNoBase; FX.dashSuppressedFrames=ds.suppressedFrames; FX.dashTruncatedTail=ds.truncatedTail; FX.dashPeakDrawn=ds.peakDrawn;
}
function glFxDashTailAppend(FX, T, d, mesh, tintArr, parArr, smkArr, n, tb0){
  const ds=FX && FX.dashSmoke; if(!ds || !ds.ready) return n;
  let dw=0;
  if(tb0===0){ ds.written=0; if(ds.active>0){ ds.suppressedFrames++; ds.suppressedNoBase+=ds.active; } }
  else if(ds.active>0){
    const room=Math.min(ds.cap, FX_TRL_CAP - tb0);
    for(let i=0;i<FX_DASH_CAP && dw<room;i++){
      const p=ds.pool[i]; if(!p.active) continue;
      const k=Math.max(0,Math.min(1,p.age/Math.max(0.001,p.life)));
      const sz=p.s0+(p.s1-p.s0)*Math.pow(k,0.72);
      const a=p.a0*Math.min(1,k/0.12)*Math.pow(1-k,1.25);
      d.position.set(p.x-W/2,p.z,p.y-H/2);
      d.rotation.set(0,-(p.rot+p.rv*p.age),0);
      d.scale.set(sz*p.elong,1,sz*p.widK); d.updateMatrix();
      mesh.setMatrixAt(n,d.matrix);
      tintArr[n*3]=p.r; tintArr[n*3+1]=p.g; tintArr[n*3+2]=p.b;
      parArr[n*2]=a; parArr[n*2+1]=Math.max(0,Math.min(15,Math.floor(k*15.99)));
      smkArr[n*2]=k; smkArr[n*2+1]=0; n++; dw++;
    }
    ds.written=dw; if(dw>ds.peakDrawn) ds.peakDrawn=dw; if(ds.active>dw) ds.truncatedTail += (ds.active-dw);
  } else ds.written=0;
  return n;
}
// FX stretch④ tread：仅玩家坦克可通行地履带压痕；独立InstancedMesh整对双轨quad，1实例=1整对=2tri，池96实例=96整对≤192tri；可见+1call；只读P.tread/P位移，不改玩法/RNG。
const FX_TRD_CAP = 96, FX_TRD_STEP = 7.5, FX_TRD_MINSPD = 24, FX_TRD_MAXSPD = 375;
const FX_TRD_TINTS = [[0.205,0.165,0.126],[0.155,0.120,0.092],[0.150,0.140,0.114],[0.170,0.135,0.105],[0.215,0.172,0.132]]; // v1d 主题序=荒野,熔炉,泥沼,废墟,砂岩：熔炉保持v1c收淡参数；荒野/泥沼/废墟微校防黑重；亮砂暖灰褐回提
const FX_TRD_ALPHAS = [0.46,0.50,0.46,0.48,0.44]; // v1d 熔炉保持.50；荒野/泥沼/废墟按实测ROI微校；亮砂目标luma −5.5~−6.5
function glFxBuildTread(FX){
  if(FX.treadDecal) return FX.treadDecal;
  const cap=FX_TRD_CAP;
  const geo=new THREE.PlaneGeometry(1,1,1,1); geo.rotateX(-Math.PI/2);
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3));
  geo.setAttribute('aParam', new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2));
  const mat=new THREE.ShaderMaterial({
    uniforms:{}, transparent:true, depthWrite:false, depthTest:true, blending:THREE.NormalBlending, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader:['attribute vec3 aTint; attribute vec2 aParam; varying vec2 vUv; varying vec3 vTint; varying float vA; varying float vSeed;','void main(){ vUv=uv; vTint=aTint; vA=aParam.x; vSeed=aParam.y; vec4 wp=instanceMatrix*vec4(position,1.0); gl_Position=projectionMatrix*modelViewMatrix*wp; }'].join('\n'),
    fragmentShader:['uniform float uDummy; varying vec2 vUv; varying vec3 vTint; varying float vA; varying float vSeed;','float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }','void main(){ float x=vUv.x, y=vUv.y; float d1=abs(x-0.255), d2=abs(x-0.745); float d=min(d1,d2); float band=1.0-smoothstep(0.120,0.195,d); float ey=smoothstep(0.0,0.12,y)*(1.0-smoothstep(0.88,1.0,y)); float row=floor(y*5.6+vSeed*2.3); float fy=fract(y*5.6+vSeed*2.3); float jit=h21(vec2(row,floor(vSeed*71.0))); float barShape=smoothstep(0.12,0.27,fy)*(1.0-smoothstep(0.52,0.76,fy)); float breakMask=h21(vec2(row+7.3,floor(x*6.0)+floor(vSeed*97.0))); float bar=0.56+0.44*barShape*(0.40+0.60*jit)*(0.55+0.45*smoothstep(0.12,0.62,breakMask)); float grain=h21(vec2(floor(x*43.0),floor(y*57.0+vSeed*19.0))); float wear=0.76+0.24*grain; float speck=0.82+0.18*h21(vec2(floor(x*9.0+vSeed*5.0),floor(y*13.0))); float a=band*ey*bar*wear*speck*vA; vec3 col=vTint*(0.82+0.24*grain); gl_FragColor=vec4(col,a); }'].join('\n')
  });
  mat.name='fx-tread-decal';
  const mesh=new THREE.InstancedMesh(geo,mat,cap); mesh.name='fx-tread'; mesh.frustumCulled=false; mesh.count=0; mesh.visible=false; mesh.renderOrder=2; mesh.layers.set(1); mesh.castShadow=false; mesh.receiveShadow=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); GL.scene.add(mesh);
  const pool=new Array(cap); for(let i=0;i<cap;i++) pool[i]={active:false,age:0,life:0,x:0,y:0,z:0.28,ang:0,len:7.6,wid:21,a0:0,seed:0,r:0,g:0,b:0,frame:0};
  const D={ready:true,mesh,geo,mat,pool,cap,active:0,written:0,peak:0,peakDrawn:0,spawnedPairs:0,overwrittenPairs:0,expiredPairs:0,suppressed:{water:0,wall:0,oob:0,invalid:0},skipped:{noDisp:0,dt:0,speed:0,teleport:0},observer:{has:false,lastX:0,lastY:0,lastTread:0,acc:0},frames:0,trisPerPair:2}; FX.treadDecal=D; FX.treadBroken=false;
  // v1e 启动/切档预热：q>=1首次构建tread池时，用1个零scale且全零attr的dummy实例参与当帧真实GL渲染，
  // 让新ShaderMaterial在真实HDR/透明管线中编译+上传一次（renderer.compile离屏变体与主HDR管线不一致，实测仍会在首可见重编译）；
  // dummy alpha=0/零矩阵不产生可见像素，下一帧立即恢复count0/visible=false后才允许正常发射；q0不建不预热。
  D.prewarm={mode:'dummy-warm-draw',attempted:true,ok:false,frames:0,err:''};
  D.warm={active:true,frames:0,done:false};
  try{ const wm=new THREE.Matrix4(); wm.makeScale(0,0,0); mesh.count=1; mesh.visible=true; mesh.setMatrixAt(0,wm); mesh.instanceMatrix.needsUpdate=true; }
  catch(e){ D.prewarm.err=String(e&&e.message||e); D.warm.active=false; mesh.count=0; mesh.visible=false; }
  return D;
}
function glFxUpdateTread(FX, dt, q, rawDt){
  const D=FX&&FX.treadDecal; if(!D||!D.ready) return;
  if(q<1){ for(const p of D.pool){ p.active=false; } D.active=0; D.written=0; D.mesh.count=0; D.mesh.visible=false; D.observer.has=false; D.observer.acc=0; if(D.warm && D.warm.active){ D.warm.active=false; D.warm.aborted=true; D.prewarm.attempted=false; } return; }
  if(D.warm && D.warm.active){
    if(D.warm.frames===0){ D.warm.frames=1; D.prewarm.frames=1; if(D.warm.aborted){ D.warm.aborted=false; D.warm.active=false; D.warm.done=true; D.prewarm.ok=true; D.mesh.count=0; D.mesh.visible=false; } return; }
    D.warm.active=false; D.warm.done=true; D.prewarm.ok=true; D.mesh.count=0; D.mesh.visible=false; D.observer.has=false; D.observer.acc=0;
  }
  if(!(dt>0)) return;
  D.frames++;
  const ob=D.observer;
  // age
  for(const p of D.pool){ if(!p.active) continue; p.age+=dt; if(p.age>=p.life){ p.active=false; D.expiredPairs++; } }
  // trigger (read-only P)
  let emitted=0;
  const canPlay=(typeof S!=='undefined')&&S.mode==='play'&&!paused&&P.hp>0;
  const dtOk=rawDt>0&&rawDt<=0.05;
  const dx=P.x-ob.lastX, dy=P.y-ob.lastY, dist=Math.hypot(dx,dy), spd=dt>0?dist/dt:0;
  if(!canPlay||!dtOk){ D.skipped.teleport++; D.skipped.dt+=dtOk?0:1; ob.has=true; ob.lastX=P.x; ob.lastY=P.y; ob.lastTread=P.tread||0; ob.acc=0; }
  else if(!ob.has){ ob.has=true; ob.lastX=P.x; ob.lastY=P.y; ob.lastTread=P.tread||0; ob.acc=0; }
  else {
    if(dt>0 && dt<=0.05 && (spd>FX_TRD_MAXSPD || spd<0)){ D.skipped.teleport++; ob.lastX=P.x; ob.lastY=P.y; ob.lastTread=P.tread||0; ob.acc=0; }
    else {
      const dTread=Math.abs((P.tread||0)-ob.lastTread); ob.lastTread=P.tread||0;
      if(dist<=0.02 || spd<FX_TRD_MINSPD){ if(dist<=0.02) D.skipped.noDisp++; else D.skipped.speed++; ob.acc=0; }
      else {
        ob.acc += dTread;
        if(ob.acc>=FX_TRD_STEP){
          ob.acc=0; // 每帧最多1整对，多余丢弃不补发
          const ux=dx/Math.max(1e-4,dist), uy=dy/Math.max(1e-4,dist); const pxv=-uy, pyv=ux;
          const len=7.6, wid=21.0, back=5.4; const cx=P.x-ux*back, cy=P.y-uy*back;
          const th=S.theme|0; const T=FX_TRD_TINTS[Math.max(0,Math.min(4,th))]||FX_TRD_TINTS[0];
          const pass=(x,y)=>{ if(x<0||y<0) return false; let tt; try{ tt=tileAt(x,y); }catch(e){ return false; } return tt===0||tt===3; };
          // sample: quad four corners + midpoints along both track centers (left/right at x=.27/.73 => perp ±(wid*0.23)) front/mid/rear
          let ok=true, sawWater=false;
          const pts=[];
          for(const sy of [-0.5,0,0.5]){ for(const sx of [-0.5,-0.23,0.23,0.5]){ pts.push([cx+ux*len*sy+pxv*wid*sx, cy+uy*len*sy+pyv*wid*sx]); } }
          for(const [qx,qy] of pts){ let tt; try{ tt=tileAt(qx,qy); }catch(e){ tt=2; } if(tt===4) sawWater=true; if(!(tt===0||tt===3)){ ok=false; break; } }
          if(!ok){ if(sawWater) D.suppressed.water++; else D.suppressed.wall++; }
          else {
            let slot=null; for(let i=0;i<D.cap;i++){ if(!D.pool[i].active){ slot=D.pool[i]; break; } }
            if(!slot){ let old=null, okk=-1; for(const p of D.pool){ if(!p.active) continue; const k=p.age/Math.max(0.001,p.life); if(k>okk){ okk=k; old=p; } } slot=old; if(slot) D.overwrittenPairs++; }
            if(slot){ const h=_ar((D.spawnedPairs+1)*17.13+ob.acc*0.1+3.7); const hv=_ar((D.spawnedPairs+1)*5.17+2.1); slot.active=true; slot.age=0; slot.life=2.2+h*0.6; slot.x=cx; slot.y=cy; slot.z=0.28+ h*0.03; slot.ang=Math.atan2(ux,uy); slot.len=7.2+hv*0.9; slot.wid=21.0; slot.a0=(FX_TRD_ALPHAS[Math.max(0,Math.min(4,th))]||0.50)*(0.88+0.20*hv); slot.seed=h; slot.r=T[0]; slot.g=T[1]; slot.b=T[2]; D.spawnedPairs++; emitted=1; }
            else D.suppressed.invalid++;
          }
        }
      }
    }
    ob.lastX=P.x; ob.lastY=P.y;
  }
  // write instances
  const dummy=glFxTreadDummy||(glFxTreadDummy=new THREE.Object3D());
  const tint=D.geo.attributes.aTint.array, par=D.geo.attributes.aParam.array; let n=0;
  for(let i=0;i<D.cap;i++){ const p=D.pool[i]; if(!p.active) continue; const fin=Math.min(1,p.age/0.10); const fout=Math.max(0,Math.min(1,(p.life-p.age)/1.0)); const env=fin*fout*fout*(3-2*fout)*0.5+fin*fout*0.5; // smooth in/out; max ~1 at hold
    dummy.position.set(p.x-W/2,p.z,p.y-H/2); dummy.rotation.set(0,p.ang,0); dummy.scale.set(p.wid,1,p.len); dummy.updateMatrix(); D.mesh.setMatrixAt(n,dummy.matrix);
    tint[n*3]=p.r; tint[n*3+1]=p.g; tint[n*3+2]=p.b; par[n*2]=p.a0*Math.max(0,Math.min(1,env)); par[n*2+1]=p.seed; n++;
  }
  D.written=n; D.active=n; if(n>D.peakDrawn) D.peakDrawn=n; if(n>D.peak) D.peak=n; D.mesh.count=n; const vis=n>0; if(D.mesh.visible!==vis) D.mesh.visible=vis;
  if(n>0){ D.mesh.instanceMatrix.needsUpdate=true; D.geo.attributes.aTint.needsUpdate=true; D.geo.attributes.aParam.needsUpdate=true; }
  FX.treadActivePairs=n; FX.treadWrittenPairs=n; FX.treadPeakPairs=D.peak; FX.treadSpawnedPairs=D.spawnedPairs; FX.treadOverwrittenPairs=D.overwrittenPairs; FX.treadExpiredPairs=D.expiredPairs; FX.treadTriDrawn=2*n; FX.treadSuppressed=D.suppressed; FX.treadSkipped=D.skipped;
}
let glFxTreadDummy=null;
