/* ============================================================
   v44 P1-04a · 巨像：BOSS 独占造型（纯视觉；只读既有实体姿态/阶段状态）
   - 不新增可见炮口/不接管炮管：原 4 管、真实开火点、弹道、碰撞、AI、血量与阈值全不动。
   - 宽肩非对称肩舱 + 左重右前探的推土前甲 + 后置反应堆笼/散热梁 + 双烟囱，全是装饰装甲。
   - 深铁/炭黑主体、冷青铸铁镶边；品红仅核心球/旋转环及阶段过载。
   - 二阶段：只读 opts.phase2 / opts.phase2T，掀开罩甲露核（shroud 外翻）、双烟囱出两缕细烟。
   - 细烟占位：独立 InstancedMesh + 独立确定性相位（_ar(整数) 与 S.t），不调用 grnd/rnd/_grnd，
     不写 FX.parts/pAlp，不新增灯光/阴影 pass；qlt=0 不显示细烟（只保留 3D 装甲本体）。
   - 待 Chief 集成 P1-FX 烟材质后可替换 glBossFx* 的贴图/着色器，BOSS 几何/姿态接口不变。
   ============================================================ */
function glBossMat(kind, variant){
  if(!GL._bossMats) GL._bossMats = {};
  const vk = (typeof variant === 'string' && BOSS_IRON[variant]) ? (kind + '|' + variant) : kind;   // v47：缓存键扩为 kind+variant；未启用变体沿用原键
  if(GL._bossMats[vk]) return GL._bossMats[vk];
  const IRV = (typeof variant === 'string' && BOSS_IRON[variant]) ? BOSS_IRON[variant] : null;
  const S0 = kind === 'trim'
    ? { hex: IRV ? IRV.trim : '#56768d', metal:0.52, rough:0.50, env:0.72, emi:0.09 }
    : { hex: IRV ? IRV.armor : '#405b6e', metal:0.32, rough:0.62, env:0.50, emi:0.10 };
  const c = new THREE.Color(S0.hex);
  const m = new THREE.MeshStandardMaterial({ color:c.clone(), metalness:S0.metal, roughness:S0.rough, envMapIntensity:S0.env, emissive:c.clone().multiplyScalar(S0.emi) });
  m.userData.cached = true; m.userData.bossEnv = S0.env; m.userData.bossEmi = S0.emi;
  GL._bossMats[vk] = m;
  return m;
}
/* 局部坐标：+X 车头 / +Z 画面右侧（车体局部），Y 向上；坐标围绕现有 BOSS（size=1.7, HULLF=1.10）标定 */
function glBossArtSpecs(sc, hf, hullL, hullWd, HH, TH){
  const armor = [], trim = [];
  // ---- 左重肩舱（局部 z<0）：离开车体的独立重装甲翼，两条窄连接梁留出剪影负空间 ----
  armor.push([30, 16, 13, -4.0, 15.0, -40.5]);
  armor.push([9, 12, 13, 13.5, 15.0, -40.2, 0, 0.42, 0]);
  armor.push([8, 11, 12.5, -21.0, 14.8, -39.8, 0, -0.38, 0]);
  armor.push([5.8, 5.2, 8.8, -11.0, 12.2, -30.2]);
  armor.push([5.4, 5.2, 8.2, 5.0, 12.2, -30.4]);
  // ---- 右快肩舱（局部 z>0）：整体前移、更短，斜切前缘，与左侧不对称 ----
  armor.push([28, 13, 12.5, 8.0, 14.6, 41.5]);
  armor.push([8.5, 11, 12.5, 22.8, 14.4, 40.9, 0, -0.42, 0]);
  armor.push([5.6, 5.2, 9.2, -1.5, 12.0, 30.7]);
  armor.push([5.2, 5.2, 8.8, 12.5, 12.0, 30.8]);
  // ---- 后置反应堆舱体（加长后探，与两翼之间留缺口） ----
  armor.push([16, 9, 28, -35.0, 21.7, 0]);
  armor.push([19, 7, 30, -33.0, 20.2, 0]);
  armor.push([12, 5.5, 22, -36.0, 25.2, 0]);
  // ---- 双烟囱：竖向排气管（仅排气，不是武器；顶部由暗色内帽收口） ----
  for(const sgn of [-1, 1]){
    armor.push({ g:'cyl', rt:2.35, rb:2.85, h:11.6, seg:8, x:-39.0, y:27.8, z:sgn*15.4 });
    armor.push({ g:'cyl', rt:2.05, rb:2.1, h:0.55, seg:8, x:-39.0, y:33.65, z:sgn*15.4 });
  }
  // ---- 后侧环状散热鳍片（左大右小；竖向薄板，无武器形态） ----
  armor.push([12, 12, 2.2, -36.5, 25.2, -21.0]);
  armor.push([9, 10.5, 2.2, -35.8, 24.6, 21.0]);
  // ---- 不对称推土前甲：左大右小的 V 形宽铲刃 + 低矮连接座（低矮宽刃，无炮管/无炮口） ----
  armor.push([8, 6, 17, 27.8, 9.8, -2.0]);
  armor.push([8, 5.5, 7, 29.3, 10.0, 15.0]);
  armor.push([5.0, 10, 30, 36.5, 8.6, -14.5, 0, 0.62, 0]);
  armor.push([4.8, 9, 19, 34.8, 8.2, 15.5, 0, -0.60, 0]);

  // ---- 冷钢镶边/顶板/散热肋：更亮的冷铸铁层（layer1，仅主场景绘制） ----
  trim.push([26, 2.5, 11.0, -4.0, 23.3, -40.5]);
  trim.push([7.5, 2.0, 10.5, 13.8, 23.5, -40.2, 0, 0.42, 0]);
  trim.push([25, 1.7, 2.8, -4.5, 24.6, -46.0]);
  for(const rx of [-13.0, -4.0, 5.0]) trim.push([2.2, 1.3, 11.0, rx, 24.8, -40.5]);
  // 右肩舱斜向脊甲 + 短外轨
  trim.push([23, 2.5, 10.5, 8.2, 21.0, 41.5]);
  trim.push([7.0, 2.0, 10.2, 23.0, 20.8, 40.9, 0, -0.42, 0]);
  trim.push([16, 1.8, 2.8, 4.0, 23.2, 39.0, 0, 0, 0.35]);
  trim.push([20, 1.6, 2.6, 8.5, 22.4, 47.4]);
  // 反应堆笼：三道门式肋拱（x=-42/-36.5/-31）+ 纵向顶轨
  for(const rx of [-42.0, -36.5, -31.0]){
    trim.push([2.8, 12.6, 3.0, rx, 25.6, -13.6]);
    trim.push([2.8, 12.6, 3.0, rx, 25.6, 13.6]);
    trim.push([2.8, 2.5, 29.8, rx, 32.0, 0]);
  }
  trim.push([13.8, 2.2, 2.8, -36.5, 32.9, -13.6]);
  trim.push([13.8, 2.2, 2.8, -36.5, 32.9, 13.6]);
  // 烟囱上下箍环
  for(const sgn of [-1, 1]){
    trim.push({ g:'cyl', rt:2.9, rb:3.05, h:1.45, seg:8, x:-39.0, y:32.7, z:sgn*15.4 });
    trim.push({ g:'cyl', rt:2.65, rb:2.85, h:1.25, seg:8, x:-39.0, y:26.3, z:sgn*15.4 });
  }
  // 散热鳍片冷钢顶缘/加强肋
  trim.push([11.5, 1.6, 2.6, -36.5, 31.6, -21.0]);
  trim.push([8.6, 1.5, 2.6, -35.8, 30.2, 21.0]);
  // 推土前甲顶缘冷钢压条
  trim.push([3.8, 1.2, 27.0, 36.6, 13.75, -14.5, 0, 0.62, 0]);
  trim.push([3.8, 1.1, 16.8, 34.9, 12.85, 15.5, 0, -0.60, 0]);

  // 二阶段露核罩甲：两片可动屋脊式反应堆护板（绕炮塔局部 X 外翻；每片合并为 1 网格）
  const shroud = [
    [10.8, 1.8, 6.4, 0, 0, 0],
    [9.0, 1.2, 1.55, 0, 1.28, 0.25],
    [1.6, 1.15, 3.6, 4.05, 1.05, 0],
    [1.6, 1.15, 3.6, -4.05, 1.05, 0],
    [8.6, 0.6, 0.9, 0, 0.98, -2.05]
  ];
  return { armor:armor, trim:trim, shroud:shroud };
}
/* 独立确定性细烟（二阶段 2 缕，最多 18 实例 = 2×9；不占 FX.pAtlas 池/FX.parts/pAlp） */
const GL_BOSS_SMOKE_N = 18;
const _v492ZAxis = new THREE.Vector3(0, 0, 1), _v492Qz = new THREE.Quaternion();
function glBossArtInit(){
  if(!GL || GL.bossFx) return;
  try{
    const geo = new THREE.PlaneGeometry(1, 1);   // v49.2：camera-facing billboard（BOSS 烟）
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(GL_BOSS_SMOKE_N * 3), 3));
    geo.setAttribute('aParam', new THREE.InstancedBufferAttribute(new Float32Array(GL_BOSS_SMOKE_N * 2), 2));
    const vs = [
      'attribute vec3 aTint; attribute vec2 aParam;',
      'uniform vec2 uPlayer; uniform vec2 uFade;',
      'varying vec2 vUv; varying float vA; varying vec2 vCell; varying vec3 vTint;',
      'void main(){',
      '  vUv = uv; vTint = aTint;',
      '  vec4 wp = instanceMatrix * vec4(position, 1.0);',
      '  wp = modelMatrix * wp;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '  float dP = distance(wp.xz, uPlayer);',
      '  float cut = clamp((dP - uFade.x) / max(0.001, uFade.y - uFade.x), 0.0, 1.0);',
      '  vA = aParam.x * cut;',
      '  vCell = vec2(mod(aParam.y, 4.0), floor(aParam.y / 4.0));',
      '}'
    ].join('\n');
    const fs = [
      'uniform sampler2D tAtlas; varying vec2 vUv; varying float vA; varying vec2 vCell; varying vec3 vTint;',
      'void main(){ vec4 t = texture2D(tAtlas, (vUv + vCell) * 0.25); if(t.a * vA < 0.004) discard; gl_FragColor = vec4(vTint * t.rgb, t.a * vA); }'
    ].join('\n');
    const mat = new THREE.ShaderMaterial({
      uniforms:{ tAtlas:{ value:(GL.fx && GL.fx.atlas) ? GL.fx.atlas : null }, uPlayer:{ value:new THREE.Vector2(0, 0) }, uFade:{ value:new THREE.Vector2(34, 120) } },
      vertexShader:vs, fragmentShader:fs, transparent:true, depthWrite:false, depthTest:true, blending:THREE.NormalBlending
    });
    const mesh = new THREE.InstancedMesh(geo, mat, GL_BOSS_SMOKE_N);
    mesh.frustumCulled = false; mesh.count = 0; mesh.layers.set(1); mesh.renderOrder = 6; mesh.castShadow = false; mesh.receiveShadow = false;
    GL.scene.add(mesh);
    GL.bossFx = { mesh:mesh, mat:mat, geo:geo, count:0, stamp:-1, enabled:!!(GL.fx && GL.fx.atlas), dummy:new THREE.Object3D() };
    GL.bossArtInfo = function(){
      const out = { stats:GL._bossStats || null, smoke:{ count:GL.bossFx ? GL.bossFx.count : 0, cap:GL_BOSS_SMOKE_N, enabled:!!(GL.bossFx && GL.bossFx.enabled) } };
      let v = null;
      for(const [k, t] of GL.tanks){ if(t && t.bossArt && k && k.type === 'boss'){ v = t; break; } }
      if(v){
        const cp = new THREE.Vector3(), rp = new THREE.Vector3();
        v.core.getWorldPosition(cp); if(v.ring) v.ring.getWorldPosition(rp);
        out.open = +(v.bossArt.open || 0).toFixed(3); out.phase = !!v.bossArt.phase; out.visible = !!v.group.visible;
        out.coreWorld = [+cp.x.toFixed(3), +cp.y.toFixed(3), +cp.z.toFixed(3)];
        out.coreRadius = (v.core.geometry && v.core.geometry.parameters) ? v.core.geometry.parameters.radius : null;
        out.ringRadius = (v.ring && v.ring.geometry && v.ring.geometry.parameters) ? v.ring.geometry.parameters.radius : null;
        out.coreIntensity = +v.coreMat.emissiveIntensity.toFixed(3); out.ringOpacity = v.ringMat ? +v.ringMat.opacity.toFixed(3) : null;
        out.shrouds = v.bossArt.shroudState.map(s => ({ side:s.side, pos:[+v.bossArt.coreX.toFixed(3), +s.y.toFixed(3), +s.z.toFixed(3)], rotX:+s.rotX.toFixed(3) }));
      }
      return out;
    };
  }catch(e){ GL.bossFx = null; }
}
function glBossFxClear(){
  if(!GL || !GL.bossFx) return;
  GL.bossFx.count = 0; GL.bossFx.mesh.count = 0; GL.bossFx.stamp = GL._bossFrame || 0;
}
function glBossFxPose(v, ph, p2t, gx, gy, ang, active){
  const B = GL && GL.bossFx; if(!B) return;
  B.stamp = GL._bossFrame || 0;
  const q = OPT.perf | 0;
  if(!B.enabled || !ph || !active || p2t < 0.06 || q < 1){ B.count = 0; B.mesh.count = 0; return; }
  const emit = clamp((p2t - 0.06) / 0.22, 0, 1);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const cx = gx - W / 2, cz = gy - H / 2;
  const tint = B.geo.attributes.aTint.array, par = B.geo.attributes.aParam.array;
  const d = B.dummy; let n = 0;
  for(let si = 0; si < 2; si++){
    const sgn = si === 0 ? -1 : 1;
    for(let k = 0; k < 9; k++){
      const life = 1.28 + 0.18 * _ar(13.7 + k * 2.13 + si * 5.7);
      const a0 = (k / 9 + si * 0.31 + 0.13) + S.t / life;
      const a = a0 - Math.floor(a0);
      const rise = 44.0 + 8.0 * _ar(31.1 + k * 1.77 + si * 3.3);
      const lx = -39.0 - 3.0 * a - 2.2 * a * a + Math.sin(a * 4.2 + k * 1.37) * 0.55 * a;
      const lz = sgn * (15.4 + (2.6 + 1.4 * _ar(k * 4.1 + si)) * a + 1.3 * a * a) + Math.sin(S.t * 1.15 + k * 1.9 + si * 2.2) * 0.85 * a;
      const wx = cx + ca * lx - sa * lz, wz = cz + sa * lx + ca * lz;
      const wy = 33.8 + rise * (a - 0.08 * a * a);
      const sz = 2.6 + 9.0 * Math.pow(a, 0.86);
      d.position.set(wx, wy, wz);
      if(GL.camera){
        /* v49.2：camera-facing billboard（面向相机 + 屏幕平面自转） */
        d.quaternion.copy(GL.camera.quaternion);
        d.quaternion.multiply(_v492Qz.setFromAxisAngle(_v492ZAxis, k * 1.41 + si * 0.83 + a * 0.65));
        d.scale.set(sz * 1.28, sz * 0.92, 1);
      } else {
        d.rotation.set(0, k * 1.41 + si * 0.83 + a * 0.65, 0);
        d.scale.set(sz * 1.28, 1, sz * 0.92);
      }
      d.updateMatrix();
      B.mesh.setMatrixAt(n, d.matrix);
      const t0 = clamp(a / 0.12, 0, 1), fin = t0 * t0 * (3 - 2 * t0), fout = Math.pow(1 - a, 1.35);
      const al = 0.82 * emit * fin * fout;
      const vr = 0.94 + 0.12 * _ar(7.3 + k * 2.9 + si * 4.7);
      tint[n * 3] = (0.82 - 0.10 * a) * vr; tint[n * 3 + 1] = (0.78 - 0.08 * a) * vr; tint[n * 3 + 2] = (0.74 - 0.05 * a) * vr;
      par[n * 2] = al; par[n * 2 + 1] = (k * 3 + si * 2 + 1) & 7;
      n++;
    }
  }
  B.count = n; B.mesh.count = n;
  B.mesh.instanceMatrix.needsUpdate = true;
  B.geo.attributes.aTint.needsUpdate = true; B.geo.attributes.aParam.needsUpdate = true;
  B.mat.uniforms.uPlayer.value.set(P.x - W / 2, P.y - H / 2);
}
