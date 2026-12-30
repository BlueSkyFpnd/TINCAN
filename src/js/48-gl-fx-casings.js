/* ============================================================
   FX4a（v44 P1-02 / R1a）：3D 黄铜弹壳 —— 独立 InstancedMesh 池（64 槽）
   - 纯渲染镜像：只读取玩法自行生成的 parts[] 中 t==='casing' 粒子作为“已开火”事件源；
     不写 parts / 不改其字段 / 不改 shoot()/updateParts()；3D 弹壳的飞行、弹跳、静置全部在独立视觉池内积分。
   - 视觉随机一律 _ar(FX.seed++)（独立确定性序列），不调用 grnd()/rnd()/_grnd。
   - 仅在 GL 且 qlt≥1 时懒创建/绘制（+1 draw call，仅活跃时）；qlt=0 或 ?gl=0 不创建，原 2D casing 照旧。
   - 深度/层级：layer 1（主相机可见，不进水面反射/阴影 pass）；castShadow=false；不挂点光、不进 Bloom 专用通道、无新贴图。
   - 几何：6 边六棱柱，24 tri（侧面 12 + 两端盖各 6），底缘外扩/口部略收，顶点色给出底火与黄铜受光层次。
   ============================================================ */
const FX_CAS_CAP = 64;
const FX_CAS_G = 640;            // 视觉重力（单位/秒²；与 2D deb/casing 的 680 同量级，仅作用于视觉池）
const FX_CAS_TRIS = 24;
function _fxCasAng(a, b){
  let d0 = (b - a) % TAU;
  if(d0 > Math.PI) d0 -= TAU;
  if(d0 < -Math.PI) d0 += TAU;
  return d0;
}
function glFxBuildCasingGeo(){
  const src = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, false);
  const g2 = src.toNonIndexed(); src.dispose();          // 72 顶点 / 24 三角形
  const pos = g2.attributes.position;
  for(let i = 0; i < pos.count; i++){
    let x = pos.getX(i);
    const y = pos.getY(i), z = pos.getZ(i);
    // 原轴向 Y：y=-0.5 底缘外扩 1.10、y=+0.5 口部收 0.93；再绕 Z 转 -90° 令长轴沿 +X（底缘在 -X）
    const k = y < -0.25 ? 1.10 : (y > 0.25 ? 0.93 : 1.0);
    x *= k;
    pos.setXYZ(i, y, -x, z);
  }
  g2.computeVertexNormals();   // 非索引几何 → 每面平直法线：六棱切面在金属高光下可读
  const nor = g2.attributes.normal;
  const cBody = new THREE.Color(ART.tok.brass || '#C8A468');
  const cRim  = new THREE.Color(ART.tok.brassRim || '#E8CE96');
  const cDark = new THREE.Color(ART.tok.brassDark || '#6E5630');
  const cPrim = new THREE.Color(ART.tok.brassPrimer || '#4E3B20');
  const col = new Float32Array(pos.count * 3);
  const tc = new THREE.Color();
  for(let i = 0; i < pos.count; i++){
    const nx = nor.getX(i), py = pos.getY(i), pz = pos.getZ(i), px = pos.getX(i);
    if(nx < -0.7){
      // 底缘端盖：中心深色底火 → 六边外缘渐亮到黄铜底缘
      const rr = Math.min(1, Math.hypot(py, pz) / 0.55);
      tc.copy(cPrim).lerp(cRim, rr * rr * (3 - 2 * rr) * 0.88);
    } else if(nx > 0.7){
      // 口部端盖：略暗的黄铜口，读作中空壳口
      tc.copy(cBody).lerp(cDark, 0.5);
    } else {
      // 侧壁：底缘亮 → 壳身黄铜 → 近口微暗
      const t = clamp((px + 0.56) / 1.03, 0, 1);
      if(t < 0.16) tc.copy(cRim).lerp(cBody, t / 0.16);
      else tc.copy(cBody).lerp(cDark, clamp((t - 0.16) / 0.84, 0, 1) * 0.35);
    }
    col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b;
  }
  g2.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g2.computeBoundingSphere();
  g2.userData.fxTris = FX_CAS_TRIS;
  return g2;
}
function glFxBuildCasingPool(FX){
  if(!GL || !GL.scene || !GL.renderer) return null;
  const geo = glFxBuildCasingGeo();
  const cBody = new THREE.Color(ART.tok.brass || '#C8A468');
  // 黄铜受光材质：高金属度/中低粗糙度，环境球 + 场景主/补光提供明暗；仅极低自反射底（非发光件）
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true,
    metalness: 0.70, roughness: 0.48, envMapIntensity: 0.58,   // P1 统一材质：吸收锈笔 FX4a P2（高光收 ~10–15%，往旧黄铜棕铜收；不加 Bloom）
    emissive: cBody.clone().multiplyScalar(0.02), emissiveIntensity: 1.0
  });
  mat.name = 'fx-brass-casing';
  const mesh = new THREE.InstancedMesh(geo, mat, FX_CAS_CAP);
  mesh.name = 'fx-casings';
  mesh.frustumCulled = false;          // 实例位置每帧由视觉池写入，包围球不随实例更新
  mesh.count = 0; mesh.visible = false;
  mesh.layers.set(1);
  mesh.renderOrder = 2;
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  GL.scene.add(mesh);
  const pool = new Array(FX_CAS_CAP);
  for(let i = 0; i < FX_CAS_CAP; i++){
    pool[i] = { active:false, id:0, slot:i, age:0, x:0, y:0, z:0, vx:0, vy:0, vz:0,
      size:4.6, len:9.2, radius:3.9, rad:1.7, z0:0, vz0:0, peak:0,
      rx:0, ry:0, rz:0, wx:0, wy:0, wz:0, bounces:0, settled:false, restT:0, hold:2.4, fadeDur:0.38, fadeK:0,
      settleRx:0, settleRy:0, settleRz:0, restRoll:0, restYaw:0 };
  }
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';       // 落地躺平：先绕局部 X 滚到“面朝下”，再绕 Y 定朝向
  const C = { ready:false, mesh, mat, geo, pool, dummy, seen:new WeakSet(),
    active:0, peak:0, peakAll:0, spawned:0, drop:0, overwritten:0, expired:0, bouncesTotal:0, settledTotal:0, ids:0,
    warm:1, warmDone:false, cap:FX_CAS_CAP, tris:FX_CAS_TRIS, maxTris:FX_CAS_CAP * FX_CAS_TRIS,
    trisPerInstance:FX_CAS_TRIS, layers:1 };
  // 预热帧标记：首帧在场景下方渲染 1 个不可见实例以编译 Standard+顶点色程序，随后 count=0/visible=false（稳态不占 draw call）
  C.ready = true;
  FX.casings = C;
  return C;
}
function glFxSpawnCasing(FX, p){
  const C = FX.casings; if(!C || !C.ready || !p) return null;
  let slot = null;
  for(let i = 0; i < C.cap; i++){ if(!C.pool[i].active){ slot = C.pool[i]; break; } }
  if(!slot){
    // 池满：覆盖最旧（age 最大）的槽；drop 仅作诊断计数（正常 8 发/秒远达不到 64 槽）
    let oldest = C.pool[0];
    for(let i = 1; i < C.cap; i++){ if(C.pool[i].age > oldest.age) oldest = C.pool[i]; }
    slot = oldest; C.drop++; C.overwritten++;
  }
  const sz = clamp(p.size || 4.6, 4.0, 5.4);
  const sY = sz * 0.86;                                // 六边形外接圆半径 = 0.5*sY（底缘 ×1.10）
  slot.id = ++C.ids;
  slot.active = true; slot.age = 0;
  slot.x = p.x; slot.y = p.y;
  slot.size = sz; slot.len = sz * 1.95; slot.radius = sY;
  slot.rad = sY * 0.55 * 0.8660254;                    // 躺平后中心离地 = 底缘六边形内切半径（底缘着地；口部收窄略抬，视觉 <1px）
  slot.z0 = 9.0 + _ar(FX.seed++ * 2.07) * 2.3;         // 抛壳口高度 9.0–11.3
  slot.vz0 = 60 + _ar(FX.seed++ * 2.63) * 34;          // 上抛初速 60–94 → 顶点后约 0.28–0.36s 首次落地
  slot.z = slot.z0; slot.vz = slot.vz0; slot.peak = slot.z0;
  slot.vx = (p.vx || 0); slot.vy = (p.vy || 0);        // 水平初速镜像玩法粒子（不新增随机；方向为抛壳口侧后方）
  slot.rx = _ar(FX.seed++ * 3.11) * TAU;
  slot.ry = _ar(FX.seed++ * 3.37) * TAU;
  slot.rz = _ar(FX.seed++ * 3.61) * TAU;
  slot.wx = 9 + _ar(FX.seed++ * 4.03) * 8;             // 翻滚/自转角速度（视觉）
  slot.wy = 14 + _ar(FX.seed++ * 4.29) * 11;
  slot.wz = 10 + _ar(FX.seed++ * 4.57) * 9;
  slot.restYaw = _ar(FX.seed++ * 4.81) * TAU;
  slot.restRoll = Math.floor(_ar(FX.seed++ * 5.13) * 6) * (Math.PI / 3);   // 绕局部 X 滚到 k×60°：六棱柱某一平面朝下（几何顶点在 θ=k×60°，rx=0 即一平面朝下）
  slot.bounces = 0; slot.settled = false; slot.restT = 0; slot.fadeK = 0;
  slot.hold = 2.30 + _ar(FX.seed++ * 5.47) * 0.30;     // 躺平静置 2.30–2.60s，再 0.38s 缩小沉入地面淡出
  slot.fadeDur = 0.38;
  C.spawned++;
  return slot;
}
function glFxUpdateCasings(FX, dt, q){
  const C = FX && FX.casings; if(!C) return;
  const mesh = C.mesh;
  if((q | 0) < 1){
    // qlt=0：隐藏并清空槽（原 2D casing 由 overlay 继续绘制），回到 q≥1 时重新预热
    if(C.active > 0 || mesh.visible){
      for(let i = 0; i < C.cap; i++) C.pool[i].active = false;
      C.active = 0; mesh.count = 0; mesh.visible = false;
    }
    C._shown = false;
    C.warm = 1;
    return;
  }
  const d = C.dummy;
  if(C.warm > 0){
    // 预热帧：唯一实例放在场景地面以下（不可见），让渲染器提前编译该 Standard+顶点色程序；稳态由正常路径接管
    d.position.set(0, -600, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix();
    mesh.setMatrixAt(0, d.matrix); mesh.instanceMatrix.needsUpdate = true;
    mesh.count = 1; mesh.visible = true; C._shown = true; C.warm--;
    if(C.warm === 0) C.warmDone = true;
    return;
  }
  let n = 0;
  for(let i = 0; i < C.cap; i++){
    const s = C.pool[i];
    if(!s.active) continue;
    s.age += dt;
    if(!s.settled){
      // ——飞行/弹跳段：重力 + 轻水平阻尼 + 自转——
      s.vz -= FX_CAS_G * dt;
      const drag = Math.max(0, 1 - 0.35 * dt);
      s.vx *= drag; s.vy *= drag;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      const spinK = s.bounces ? 0.55 : 1.0;
      s.rx += s.wx * spinK * dt; s.ry += s.wy * spinK * dt; s.rz += s.wz * spinK * dt;
      if(s.z > s.peak) s.peak = s.z;
      if(s.z <= s.rad && s.vz < 0){
        s.z = s.rad;
        if(s.bounces === 0){
          // 首次落地：一次阻尼弹跳（保留一次反弹，水平速度衰减）
          s.bounces = 1;
          s.vz = Math.max(20, -s.vz * 0.42);
          s.vx *= 0.55; s.vy *= 0.55;
          C.bouncesTotal++;
        } else {
          // 第二次触地：不再反弹 → 进入躺平静置
          s.settled = true; s.restT = 0; s.vx = 0; s.vy = 0; s.vz = 0;
          s.settleRx = s.rx; s.settleRy = s.ry; s.settleRz = s.rz;
          C.settledTotal++;
        }
      }
    } else {
      s.restT += dt;
    }
    // ——静置→末尾淡出：0.38s 内缩到 0.55× 并沉入地面（不透明小件用缩小+下沉代替 alpha，避免透明排序与新材质通道）——
    let k = 0;
    if(s.settled && s.restT > s.hold) k = Math.min(1, (s.restT - s.hold) / s.fadeDur);
    s.fadeK = k;
    if(k >= 1){ s.active = false; C.expired++; continue; }
    // ——姿态：落地后用 0.12s 从翻滚姿态平滑倒向“某一平面朝下”的躺平姿态——
    let rx = s.rx, ry = s.ry, rz = s.rz;
    if(s.settled){
      const e = Math.min(1, s.restT / 0.12), ee = e * e * (3 - 2 * e);
      rx = s.settleRx + _fxCasAng(s.settleRx, s.restRoll) * ee;
      ry = s.settleRy + _fxCasAng(s.settleRy, s.restYaw) * ee;
      rz = s.settleRz + _fxCasAng(s.settleRz, 0) * ee;
      s.rx = rx; s.ry = ry; s.rz = rz;
    }
    const sc = 1 - 0.45 * k;
    d.position.set(s.x - W / 2, s.z - s.rad * 1.55 * k, s.y - H / 2);
    d.rotation.set(rx, ry, rz);
    d.scale.set(s.len * sc, s.radius * sc, s.radius * sc);
    d.updateMatrix();
    mesh.setMatrixAt(n, d.matrix);
    n++;
  }
  C.active = n; if(n > C.peak) C.peak = n; if(n > C.peakAll) C.peakAll = n;
  mesh.count = n;
  // 可见性只在自己的状态翻转时改写：外部对 FX.casings.mesh.visible 做 on/off 探针切换时不会被下一帧覆盖（池空/回到 q≥1 时自动复位）
  const wantVis = n > 0;
  if(C._shown !== wantVis){ mesh.visible = wantVis; C._shown = wantVis; }
  if(n > 0) mesh.instanceMatrix.needsUpdate = true;
}
