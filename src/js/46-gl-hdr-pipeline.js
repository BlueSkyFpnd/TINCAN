/* ============================================================
   P1b-4 管线 H（HDR）：场景 → HalfFloat RT → 三级降采样 Bloom → 合成（ACES / 对比 / 饱和 / 阴影·高光染色 / 暗角 / 颗粒 / 手动 sRGB OETF）→ LDR RT → FXAA → 默认帧缓冲
   - 仅 WebGL2 + 可渲染 HalfFloat RT 时启用；初始化失败自动回退 LDR 路径（GL.bloom 或直接渲染）
   - 高(qlt=2)：3 级 Bloom + FXAA + 颗粒；中(qlt=1)：2 级 Bloom、无 FXAA / 颗粒；低(qlt=0)：旧 LDR 无 Bloom / FXAA
   - 色彩纪律：场景保持 display-referred（与 L 管线同源，避免双重 gamma）；合成在入口 sRGB→线性、ACES、出口手动 sRGB OETF
   - 调试：?hdr=0 强制 L 路径（同机位对比）
   ============================================================ */
const GL_FXAA_FS = [
  'uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv;',
  'void main(){',
  '  vec3 rgbM = texture2D(tDiffuse, vUv).rgb;',
  '  vec3 rgbNW = texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * texel).rgb;',
  '  vec3 rgbNE = texture2D(tDiffuse, vUv + vec2( 1.0, -1.0) * texel).rgb;',
  '  vec3 rgbSW = texture2D(tDiffuse, vUv + vec2(-1.0,  1.0) * texel).rgb;',
  '  vec3 rgbSE = texture2D(tDiffuse, vUv + vec2( 1.0,  1.0) * texel).rgb;',
  '  const vec3 luma = vec3(0.299, 0.587, 0.114);',
  '  float lumaM = dot(rgbM, luma), lumaNW = dot(rgbNW, luma), lumaNE = dot(rgbNE, luma), lumaSW = dot(rgbSW, luma), lumaSE = dot(rgbSE, luma);',
  '  float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));',
  '  float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));',
  '  // FXAA 亮度阈值：相对 0.10 / 绝对 0.03',
  '  if(lumaMax - lumaMin < max(0.03, lumaMax * 0.10)){ gl_FragColor = vec4(rgbM, 1.0); return; }',
  '  vec2 dir; dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE)); dir.y = ((lumaNW + lumaSW) - (lumaNE + lumaSE));',
  '  float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.0625, 0.0078125);',
  '  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);',
  '  dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * texel;',
  '  vec3 rgbA = 0.5 * (texture2D(tDiffuse, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tDiffuse, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);',
  '  vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tDiffuse, vUv - dir * 0.5).rgb + texture2D(tDiffuse, vUv + dir * 0.5).rgb);',
  '  float lumaB = dot(rgbB, luma);',
  '  gl_FragColor = vec4(((lumaB < lumaMin) || (lumaB > lumaMax)) ? rgbA : rgbB, 1.0);',
  '}'
].join('\n');
const GL_HDR_BRIGHT_FS = [
  'uniform sampler2D tDiffuse; uniform vec2 texel; uniform float threshold; uniform float knee; varying vec2 vUv;',
  'vec3 bright(vec3 c){ float br = max(c.r, max(c.g, c.b)); return c * smoothstep(threshold, threshold + knee, br); }',
  'void main(){',
  '  vec3 s = bright(texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb) + bright(texture2D(tDiffuse, vUv + vec2(texel.x, -texel.y)).rgb)',
  '         + bright(texture2D(tDiffuse, vUv + vec2(-texel.x, texel.y)).rgb) + bright(texture2D(tDiffuse, vUv + vec2(texel.x, texel.y)).rgb);',
  '  gl_FragColor = vec4(min(s * 0.25, vec3(8.0)), 1.0);',
  '}'
].join('\n');
const GL_HDR_DOWN_FS = [
  'uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv;',
  'void main(){',
  '  vec3 s = texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb + texture2D(tDiffuse, vUv + vec2(texel.x, -texel.y)).rgb',
  '         + texture2D(tDiffuse, vUv + vec2(-texel.x, texel.y)).rgb + texture2D(tDiffuse, vUv + vec2(texel.x, texel.y)).rgb;',
  '  gl_FragColor = vec4(s * 0.25, 1.0);',
  '}'
].join('\n');
const GL_HDR_COMP_FS = [
  'uniform sampler2D tScene; uniform sampler2D tB0; uniform sampler2D tB1; uniform sampler2D tB2;',
  'uniform float st; uniform float exposure; uniform float contrast; uniform float saturation; uniform float vignette; uniform float grain; uniform float frame; uniform float whiteBoost;',
  'uniform float w0; uniform float w1; uniform float w2; uniform vec2 res;',
  'uniform vec3 shadowTint; uniform vec3 highTint;',
  'varying vec2 vUv;',
  'vec3 s2l(vec3 c){ c = max(c, vec3(0.0)); return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }',
  'vec3 l2s(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }',
  'vec3 aces(vec3 x){ x = max(x, vec3(0.0)); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
  'float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
  'void main(){',
  '  vec3 sc = s2l(texture2D(tScene, vUv).rgb);',
  '  vec3 bl = s2l(texture2D(tB0, vUv).rgb) * w0 + s2l(texture2D(tB1, vUv).rgb) * w1 + s2l(texture2D(tB2, vUv).rgb) * w2;',
  '  vec3 x = (sc + bl * st) * exposure;',
  '  vec3 d = l2s(aces(x));',
  '  // 对比度（以 0.42 为支点）/ 饱和度（display 空间，与 CSS filter 语义一致）',
  '  d = clamp((d - 0.42) * contrast + 0.42, 0.0, 1.0);',
  '  float lm = dot(d, vec3(0.299, 0.587, 0.114));',
  '  d = mix(vec3(lm), d, saturation);',
  '  // 阴影 / 高光染色（线性乘子，1 = 不变）：暗部冷青、高光暖琥珀（A 方向色彩纪律）',
  '  d *= mix(shadowTint, highTint, smoothstep(0.12, 0.82, lm));',
  '  // 白点补偿：ACES 渐近线约 0.93（sRGB 0.936），对 lm>0.62 的亮部做肩部提亮，让纯白可读像素（玩家亮条/弹芯/预警芯）保持接近 255',
  '  d += smoothstep(0.62, 0.93, dot(d, vec3(0.299, 0.587, 0.114))) * whiteBoost;',
  '  // 暗角（GL 合成内；只作用于 3D 世界，不盖 HUD/预警）',
  '  vec2 q = vUv - 0.5; q.x *= res.x / res.y * 0.62;',
  '  float v = smoothstep(0.30, 0.78, length(q));',
  '  d *= 1.0 - vignette * v;',
  '  // 颗粒（仅高档；按帧扰动）',
  '  d += (hash12(vUv * res + frame) - 0.5) * grain;',
  '  gl_FragColor = vec4(clamp(d, 0.0, 1.0), 1.0);',
  '}'
].join('\n');
function glInitPost(){
  if(!GL) return false;
  try{
    const r = GL.renderer, gl = r.getContext();
    const hq = (new URLSearchParams(location.search)).get('hdr');
    if(hq === '0'){ GL.hdrReqOff = true; }
    if(!r.capabilities || !r.capabilities.isWebGL2) return false;
    const hasF = (r.extensions && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')));
    if(!hasF) return false;
    const mk = (type, depth) => new THREE.WebGLRenderTarget(4, 4, { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, format:THREE.RGBAFormat, type:type, depthBuffer:!!depth, stencilBuffer:false });
    const B = GL.bloom;
    if(!B) return false;
    const H = {
      enabled:false, forcedOff:!!GL.hdrReqOff, w:0, h:0,
      sceneRT:mk(THREE.HalfFloatType, true), ldrRT:mk(THREE.UnsignedByteType, false), lvRT:[], lvTmp:[],
      quad:B.quad, scene:B.scene, cam:B.cam
    };
    for(let i = 0; i < 3; i++){ H.lvRT.push(mk(THREE.HalfFloatType, false)); H.lvTmp.push(mk(THREE.HalfFloatType, false)); }
    H.matBright = new THREE.ShaderMaterial({ uniforms:{ tDiffuse:{ value:null }, texel:{ value:new THREE.Vector2() }, threshold:{ value:0.84 }, knee:{ value:0.22 } }, vertexShader:GL_BLOOM_VS, fragmentShader:GL_HDR_BRIGHT_FS, depthTest:false, depthWrite:false });
    H.matDown = new THREE.ShaderMaterial({ uniforms:{ tDiffuse:{ value:null }, texel:{ value:new THREE.Vector2() } }, vertexShader:GL_BLOOM_VS, fragmentShader:GL_HDR_DOWN_FS, depthTest:false, depthWrite:false });
    H.matBlur = B.matBlur;
    H.matComp = new THREE.ShaderMaterial({ uniforms:{
      tScene:{ value:null }, tB0:{ value:null }, tB1:{ value:null }, tB2:{ value:null },
      st:{ value:0.8 }, exposure:{ value:1.0 }, contrast:{ value:1.0 }, saturation:{ value:1.0 }, vignette:{ value:0.0 }, grain:{ value:0.0 }, frame:{ value:0 },
      whiteBoost:{ value:0.0 },
      w0:{ value:0.5 }, w1:{ value:0.3 }, w2:{ value:0.2 }, res:{ value:new THREE.Vector2(1, 1) },
      shadowTint:{ value:new THREE.Vector3(1, 1, 1) }, highTint:{ value:new THREE.Vector3(1, 1, 1) }
    }, vertexShader:GL_BLOOM_VS, fragmentShader:GL_HDR_COMP_FS, depthTest:false, depthWrite:false });
    H.matFxaa = new THREE.ShaderMaterial({ uniforms:{ tDiffuse:{ value:null }, texel:{ value:new THREE.Vector2() } }, vertexShader:GL_BLOOM_VS, fragmentShader:GL_FXAA_FS, depthTest:false, depthWrite:false });
    // 能力探测：渲染一帧极小的 HalfFloat 链并检查 GL 错误
    const oldTarget = r.getRenderTarget();
    H.sceneRT.setSize(8, 8); H.lvRT[0].setSize(4, 4); H.lvTmp[0].setSize(4, 4);
    H.quad.material = H.matDown; H.matDown.uniforms.tDiffuse.value = H.sceneRT.texture; H.matDown.uniforms.texel.value.set(0.125, 0.125);
    r.setRenderTarget(H.lvRT[0]); r.render(H.scene, H.cam);
    r.setRenderTarget(oldTarget);
    const err = gl.getError();
    if(err !== gl.NO_ERROR && err !== 0){ try{ gl.getError(); }catch(e2){} return false; }
    H.sceneRT.setSize(64, 64); H.lvRT[0].setSize(32, 32); H.lvTmp[0].setSize(32, 32);
    H.w = 0; H.h = 0;
    H.enabled = true;
    GL.hdr = H;
    return true;
  }catch(e){ console.warn('[GL] HDR init failed, fallback LDR', e); GL.hdr = null; return false; }
}
function glRenderHdr(){
  const H = GL.hdr, r = GL.renderer, q = OPT.perf | 0;
  const W0 = cv.width, H0 = cv.height;
  if(H.w !== W0 || H.h !== H0){
    H.w = W0; H.h = H0;
    H.sceneRT.setSize(W0, H0); H.ldrRT.setSize(W0, H0);
    for(let i = 0; i < 3; i++){
      const w = Math.max(16, W0 >> (i + 1)), h = Math.max(16, H0 >> (i + 1));
      H.lvRT[i].setSize(w, h); H.lvTmp[i].setSize(w, h);
    }
  }
  const P = ART.post, pq = q >= 2 ? P.bloomHigh : P.bloomMid;
  const levels = q >= 2 ? 3 : 2;
  const quad = H.quad, sc = H.scene, cam = H.cam;
  // 1) 场景 → HalfFloat RT（display-referred 原值，>1 的高光在 RT 中保留）
  r.setRenderTarget(H.sceneRT);
  r.render(GL.scene, GL.camera);
  // 2) 降采样 Bloom：L0=阈值预滤(1/2) → L1(1/4) → L2(1/8)
  quad.material = H.matBright;
  H.matBright.uniforms.tDiffuse.value = H.sceneRT.texture;
  H.matBright.uniforms.texel.value.set(1 / W0, 1 / H0);
  H.matBright.uniforms.threshold.value = pq.th;
  H.matBright.uniforms.knee.value = pq.knee;
  r.setRenderTarget(H.lvRT[0]); r.render(sc, cam);
  for(let i = 1; i < levels; i++){
    const src = H.lvRT[i - 1];
    quad.material = H.matDown;
    H.matDown.uniforms.tDiffuse.value = src.texture;
    H.matDown.uniforms.texel.value.set(1 / src.width, 1 / src.height);
    r.setRenderTarget(H.lvRT[i]); r.render(sc, cam);
  }
  // 3) 每级 9-tap 分离高斯（iters 轮）
  quad.material = H.matBlur;
  const iters = Math.max(1, Math.min(4, pq.iters | 0));
  for(let i = 0; i < levels; i++){
    const rt = H.lvRT[i], tmp = H.lvTmp[i];
    for(let k = 0; k < iters; k++){
      H.matBlur.uniforms.tDiffuse.value = rt.texture;
      H.matBlur.uniforms.texel.value.set(1 / rt.width, 0);
      r.setRenderTarget(tmp); r.render(sc, cam);
      H.matBlur.uniforms.tDiffuse.value = tmp.texture;
      H.matBlur.uniforms.texel.value.set(0, 1 / rt.height);
      r.setRenderTarget(rt); r.render(sc, cam);
    }
  }
  // 4) 合成 → LDR RT →（高档）FXAA → 默认帧缓冲；中档直接合成到默认帧缓冲
  const hd = ART.hdr || ART_DEFS.forge.hdr;
  const useFxaa = q >= 2 && hd.fxaa !== false;
  const C = H.matComp.uniforms;
  C.tScene.value = H.sceneRT.texture;
  C.tB0.value = H.lvRT[0].texture; C.tB1.value = H.lvRT[1].texture; C.tB2.value = H.lvRT[levels - 1].texture;
  C.st.value = pq.st;
  if(levels >= 3){ C.w0.value = 0.50; C.w1.value = 0.30; C.w2.value = 0.20; }
  else { C.w0.value = 0.58; C.w1.value = 0.42; C.w2.value = 0.0; }
  // hd 在函数开头已取（ART.hdr 或 forge 默认）
  // W30：主题级曝光校准撤回（合成曝光恒为 hd.exposure=1.18）；非熔炉主题改由 glThemeLightMul() 降灯光强度，保全 unlit 亮条/2D 环
  C.exposure.value = hd.exposure; C.contrast.value = hd.contrast; C.saturation.value = hd.saturation;
  C.whiteBoost.value = hd.whiteBoost || 0;
  C.vignette.value = P.vignette || 0;
  C.grain.value = (q >= 2 ? (P.grain || 0) : 0);
  C.frame.value = (S.t * 60) % 1000;
  C.res.value.set(W0, H0);
  C.shadowTint.value.set(hd.shadowTint[0], hd.shadowTint[1], hd.shadowTint[2]);
  C.highTint.value.set(hd.highTint[0], hd.highTint[1], hd.highTint[2]);
  quad.material = H.matComp;
  if(useFxaa){
    r.setRenderTarget(H.ldrRT); r.render(sc, cam);
    H.matFxaa.uniforms.tDiffuse.value = H.ldrRT.texture;
    H.matFxaa.uniforms.texel.value.set(1 / W0, 1 / H0);
    quad.material = H.matFxaa;
    r.setRenderTarget(null); r.render(sc, cam);
  } else {
    r.setRenderTarget(null); r.render(sc, cam);
  }
}

function glRenderWorld(){
  if(!GL) return;
  // H 一帧多 pass（阴影/反射/场景/Bloom/合成/FXAA）：关闭 autoReset 并在帧首 reset，让 renderer.info 统计整帧 calls/tris
  const qNow0 = OPT.perf | 0;
  const useH0 = qNow0 >= 1 && GL.hdr && GL.hdr.enabled && !GL.hdr.forcedOff;
  if(useH0){ GL.renderer.info.autoReset = false; GL.renderer.info.reset(); }
  glEnsureTextures();
  if(typeof glUpdateLandmarks === 'function') glUpdateLandmarks();
  glUpdateCamera();
  glUpdatePointLights();
  // 画风灯光（含熔炉主题的主光/半球光/点光修正；W30：H 下非熔炉主题另乘 glThemeLightMul 压 mean L*，不改合成曝光）
  {
    const LT = ART.light, thMod = (S.theme === 1 && LT.theme1) ? LT.theme1 : null, tlm = glThemeLightMul();
    const uf = (COS_T < 0) ? -1 : 1;   // v49.1 俯仰 360°：cos<0 即相机在看板底面 → 主光/补光/轮廓光自下而上、半球光天/地色对调，底面与墙体底视正常受光
    GL.hemi.color.set(uf < 0 ? LT.hemiGround : LT.hemiSky); GL.hemi.groundColor.set(uf < 0 ? LT.hemiSky : LT.hemiGround);
    GL.hemi.intensity = LT.hemiInt * (thMod ? (thMod.hemiMul || 1) : 1) * tlm * (uf < 0 ? 1.35 : 1);
    GL.dir.color.set(thMod ? thMod.keyColor : LT.keyColor);
    GL.dir.intensity = LT.keyInt * (thMod ? (thMod.keyMul || 1) : 1) * tlm;
    GL.dir.position.set(LT.keyDir[0]*760, uf * Math.abs(LT.keyDir[1])*760, LT.keyDir[2]*760);
    GL.fill.color.set(LT.fillColor); GL.fill.intensity = LT.fillInt * tlm;
    GL.fill.position.set(LT.fillDir[0]*760, uf * Math.abs(LT.fillDir[1])*760, LT.fillDir[2]*760);
    GL.rim.color.set(LT.rimColor); GL.rim.intensity = LT.rimInt * tlm;
    GL.rim.position.set(LT.rimDir[0]*760, uf * Math.abs(LT.rimDir[1])*760, LT.rimDir[2]*760);
  }
  const sq = OPT.perf | 0, ssz = ART.light.shadow[sq >= 2 ? 2 : (sq === 1 ? 1 : 0)];
  if(GL.shadowSize !== ssz){
    GL.shadowSize = ssz;
    GL.sh.mapSize.set(ssz, ssz);
    if(GL.sh.map){ GL.sh.map.dispose(); GL.sh.map = null; }
  }
  if(GL.shadowW !== W || GL.shadowH !== H){
    GL.shadowW = W; GL.shadowH = H;
    const sh = GL.sh;
    sh.camera.left = -W/2 - 80; sh.camera.right = W/2 + 80;
    sh.camera.top = H/2 + 80; sh.camera.bottom = -H/2 - 80;
    sh.camera.updateProjectionMatrix();
  }
  glUpdateDecals();
  glUpdateWalls();
  glUpdateTanks();
  glUpdateBullets();
  if(typeof glFxUpdate === 'function') glFxUpdate();   // P1b-4 特效层：炮口焰/爆炸分层/GPU 粒子/履带尘
  GL.renderer.shadowMap.needsUpdate = true;   // 本帧只更新一次阴影（反射/Bloom 复用）
  glRenderWaterReflection();
  // 管线选择：高/中档优先 H（HDR+FXAA）；H 不可用/被 ?hdr=0 关闭时回退旧 L（LDR+Bloom）/直接渲染（低档）
  const qNow = OPT.perf | 0;
  const useH = qNow >= 1 && GL.hdr && GL.hdr.enabled && !GL.hdr.forcedOff;
  const wantFilter = useH ? 'none' : (ART.post.css || 'none');   // H：调色在合成 pass 内完成（sRGB OETF），不再叠加 CSS filter
  if(GL._glFilter !== wantFilter){ GL._glFilter = wantFilter; GL.canvas.style.filter = wantFilter; }
  if(useH) glRenderHdr();
  else if(GL.bloom && qNow >= 1) glRenderBloom();
  else GL.renderer.render(GL.scene, GL.camera);
  if(useH) GL.renderer.info.autoReset = true;
}

