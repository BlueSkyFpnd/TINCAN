/* ============================================================
   轻量 Bloom 后处理（高/中画质启用，低画质关闭）
   - 场景先渲染到 1/4 或 1/6 分辨率的 RT 作为亮度源
   - 9-tap 高斯分离模糊（阈值预滤 ×1 + 水平/垂直各两轮）
   - 正常渲染主画面后，用加色混合全屏四边形叠加 bloom 纹理
   - 全部使用 Three r147 核心 API（WebGLRenderTarget + ShaderMaterial）
   ============================================================ */
const GL_BLOOM_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const GL_BLOOM_FS_PRE = [
  'uniform sampler2D tDiffuse; uniform vec2 texel; uniform float threshold; uniform float knee; varying vec2 vUv;',
  'vec3 bright(vec3 c){ float br = max(c.r, max(c.g, c.b)); float f = smoothstep(threshold, threshold + knee, br); return c * f; }',
  'void main(){',
  '  vec3 s = bright(texture2D(tDiffuse, vUv).rgb) * 0.227027;',
  '  s += bright(texture2D(tDiffuse, vUv + vec2(texel.x, 0.0) * 1.0).rgb) * 0.1945946;',
  '  s += bright(texture2D(tDiffuse, vUv - vec2(texel.x, 0.0) * 1.0).rgb) * 0.1945946;',
  '  s += bright(texture2D(tDiffuse, vUv + vec2(texel.x, 0.0) * 2.0).rgb) * 0.1216216;',
  '  s += bright(texture2D(tDiffuse, vUv - vec2(texel.x, 0.0) * 2.0).rgb) * 0.1216216;',
  '  s += bright(texture2D(tDiffuse, vUv + vec2(texel.x, 0.0) * 3.0).rgb) * 0.054054;',
  '  s += bright(texture2D(tDiffuse, vUv - vec2(texel.x, 0.0) * 3.0).rgb) * 0.054054;',
  '  s += bright(texture2D(tDiffuse, vUv + vec2(texel.x, 0.0) * 4.0).rgb) * 0.016216;',
  '  s += bright(texture2D(tDiffuse, vUv - vec2(texel.x, 0.0) * 4.0).rgb) * 0.016216;',
  '  gl_FragColor = vec4(s, 1.0);',
  '}'
].join('\n');
const GL_BLOOM_FS_BLUR = [
  'uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv;',
  'void main(){',
  '  vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227027;',
  '  s += texture2D(tDiffuse, vUv + vec2(texel.x, texel.y) * 1.0).rgb * 0.1945946;',
  '  s += texture2D(tDiffuse, vUv - vec2(texel.x, texel.y) * 1.0).rgb * 0.1945946;',
  '  s += texture2D(tDiffuse, vUv + vec2(texel.x, texel.y) * 2.0).rgb * 0.1216216;',
  '  s += texture2D(tDiffuse, vUv - vec2(texel.x, texel.y) * 2.0).rgb * 0.1216216;',
  '  s += texture2D(tDiffuse, vUv + vec2(texel.x, texel.y) * 3.0).rgb * 0.054054;',
  '  s += texture2D(tDiffuse, vUv - vec2(texel.x, texel.y) * 3.0).rgb * 0.054054;',
  '  s += texture2D(tDiffuse, vUv + vec2(texel.x, texel.y) * 4.0).rgb * 0.016216;',
  '  s += texture2D(tDiffuse, vUv - vec2(texel.x, texel.y) * 4.0).rgb * 0.016216;',
  '  gl_FragColor = vec4(s, 1.0);',
  '}'
].join('\n');
const GL_BLOOM_FS_COMP = [
  'uniform sampler2D tDiffuse; uniform float strength; varying vec2 vUv;',
  'void main(){ vec3 b = texture2D(tDiffuse, vUv).rgb; gl_FragColor = vec4(b * strength, 1.0); }'
].join('\n');

function glInitBloom(){
  if(!GL) return;
  const mkRT = (depth) => new THREE.WebGLRenderTarget(64, 64, {
    minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter,
    format:THREE.RGBAFormat, depthBuffer:!!depth, stencilBuffer:false
  });
  const B = {
    w:0, h:0, src:mkRT(true), a:mkRT(false), b:mkRT(false),
    scene:new THREE.Scene(), cam:new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad:null, matPre:null, matBlur:null, matComp:null
  };
  const geo = new THREE.PlaneGeometry(2, 2);
  B.quad = new THREE.Mesh(geo, null);
  B.quad.frustumCulled = false;
  B.scene.add(B.quad);
  B.matPre = new THREE.ShaderMaterial({
    uniforms:{ tDiffuse:{ value:null }, texel:{ value:new THREE.Vector2(1/64,1/64) }, threshold:{ value:0.66 }, knee:{ value:0.22 } },
    vertexShader:GL_BLOOM_VS, fragmentShader:GL_BLOOM_FS_PRE, depthTest:false, depthWrite:false
  });
  B.matBlur = new THREE.ShaderMaterial({
    uniforms:{ tDiffuse:{ value:null }, texel:{ value:new THREE.Vector2(1/64,1/64) } },
    vertexShader:GL_BLOOM_VS, fragmentShader:GL_BLOOM_FS_BLUR, depthTest:false, depthWrite:false
  });
  B.matComp = new THREE.ShaderMaterial({
    uniforms:{ tDiffuse:{ value:null }, strength:{ value:0.95 } },
    vertexShader:GL_BLOOM_VS, fragmentShader:GL_BLOOM_FS_COMP,
    depthTest:false, depthWrite:false, transparent:true, blending:THREE.AdditiveBlending
  });
  GL.bloom = B;
}

function glRenderBloom(){
  const B = GL.bloom, r = GL.renderer;
  const q = OPT.perf | 0;
  const P = ART.post, pq = q >= 2 ? P.bloomHigh : P.bloomMid;
  const scale = Math.max(2, pq.scale | 0);
  const bw = Math.max(64, Math.floor(cv.width / scale)), bh = Math.max(36, Math.floor(cv.height / scale));
  if(B.w !== bw || B.h !== bh){
    B.w = bw; B.h = bh;
    B.src.setSize(bw, bh); B.a.setSize(bw, bh); B.b.setSize(bw, bh);
  }
  // 1) 场景 → 低分辨率亮度源
  r.setRenderTarget(B.src);
  r.render(GL.scene, GL.camera);
  // 2) 阈值预滤 + 水平模糊 → A
  B.quad.material = B.matPre;
  B.matPre.uniforms.tDiffuse.value = B.src.texture;
  B.matPre.uniforms.texel.value.set(1 / bw, 1 / bh);
  B.matPre.uniforms.threshold.value = pq.th;
  B.matPre.uniforms.knee.value = pq.knee;
  r.setRenderTarget(B.a);
  r.render(B.scene, B.cam);
  // 3) 垂直/水平分离高斯：iters 轮（画风 token：A 2 轮 · B 2–3 轮 · C 1–2 轮）；结束在 A
  B.quad.material = B.matBlur;
  const iters = Math.max(1, Math.min(4, pq.iters | 0));
  for(let i = 0; i < iters; i++){
    B.matBlur.uniforms.tDiffuse.value = B.a.texture;
    B.matBlur.uniforms.texel.value.set(0, 1 / bh);
    r.setRenderTarget(B.b);
    r.render(B.scene, B.cam);
    B.matBlur.uniforms.tDiffuse.value = B.b.texture;
    B.matBlur.uniforms.texel.value.set(1 / bw, 0);
    r.setRenderTarget(B.a);
    r.render(B.scene, B.cam);
  }
  // 4) 正常渲染主画面
  r.setRenderTarget(null);
  r.render(GL.scene, GL.camera);
  // 5) 加色叠加 bloom
  B.quad.material = B.matComp;
  B.matComp.uniforms.tDiffuse.value = B.a.texture;
  B.matComp.uniforms.strength.value = pq.st;
  const prevAuto = r.autoClear;
  r.autoClear = false;
  r.render(B.scene, B.cam);
  r.autoClear = prevAuto;
}

/* ============================================================
   水面平面反射：镜像正交相机渲染到低分辨率 RT
   - 高画质 1/2 分辨率每帧更新；中画质 1/3 分辨率隔帧更新；低画质关闭（uStrength=0）
   - 反射相机关于水面 y=0.12 镜像；渲染时隐藏水面与焦痕 decal
   - 水面 shader 用主相机屏幕坐标采样 tReflect，并叠加波纹扰动
   ============================================================ */
function glInitWaterReflection(){
  if(!GL) return;
  GL.waterRT = new THREE.WebGLRenderTarget(64, 64, {
    minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, format:THREE.RGBAFormat, depthBuffer:true
  });
  GL.mirrorCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4600);
  GL.waterMat.uniforms.tReflect.value = GL.waterRT.texture;
  GL.reflectFrame = 0;
}
function glRenderWaterReflection(){
  const q = OPT.perf | 0;
  const strength = (COS_T < 0) ? 0.0 : (q >= 2 ? ART.water.reflHigh : (q === 1 ? ART.water.reflMid : 0.0));   // v49.1：从底面看（cos<0）时不做水面反射
  GL.waterMat.uniforms.uStrength.value = strength;
  GL.waterMat.uniforms.uTime.value = S.t;
  GL.waterMat.uniforms.uView.value.set(Math.sin(YAW) * Math.sin(TILT), Math.cos(TILT), Math.cos(YAW) * Math.sin(TILT));   // WA3 Fresnel 视线方向（正交）
  if(!GL.waterRT || strength <= 0 || !GL.water.count) return;
  GL.reflectFrame++;
  if(q < 2 && (GL.reflectFrame & 1)) return;   // 中画质隔帧更新反射
  const r = GL.renderer, cam = GL.camera, mc = GL.mirrorCam;
  const scale = q >= 2 ? 2 : 3;
  const rw = Math.max(64, Math.floor(cv.width / scale)), rh = Math.max(36, Math.floor(cv.height / scale));
  if(GL.waterRT.width !== rw || GL.waterRT.height !== rh) GL.waterRT.setSize(rw, rh);
  const wy = 0.12;
  GL.reflRot.extractRotation(cam.matrixWorld);
  GL.reflFwd.set(0, 0, -1).applyMatrix4(GL.reflRot);
  GL.reflLook.copy(cam.position).addScaledVector(GL.reflFwd, 100);
  GL.reflLook.y = 2 * wy - GL.reflLook.y;
  mc.position.set(cam.position.x, 2 * wy - cam.position.y, cam.position.z);
  GL.reflUp.set(0, 1, 0).applyMatrix4(GL.reflRot);
  GL.reflUp.y = -GL.reflUp.y;
  mc.up.copy(GL.reflUp);
  mc.lookAt(GL.reflLook);
  mc.projectionMatrix.copy(cam.projectionMatrix);
  mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  mc.updateMatrixWorld();
  mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
  const wVis = GL.water.visible, dVis = GL.decalsMesh ? GL.decalsMesh.visible : false;
  GL.water.visible = false; if(GL.decalsMesh) GL.decalsMesh.visible = false;
  const LT = ART.light;
  GL.reflAmbient.intensity = LT.reflAmbientInt; GL.reflDir.intensity = LT.reflDirInt;
  r.setRenderTarget(GL.waterRT);
  r.render(GL.scene, mc);
  GL.reflAmbient.intensity = 0; GL.reflDir.intensity = 0;
  GL.water.visible = wVis; if(GL.decalsMesh) GL.decalsMesh.visible = dVis;
  r.setRenderTarget(null);
}

