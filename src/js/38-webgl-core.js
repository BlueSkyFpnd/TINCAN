/* ============================================================
   WebGL 3D 渲染器（Three.js r147 UMD / 正交相机）
   - 世界几何（地面、砖/钢墙、坦克、子弹）走 WebGL 真 3D
   - 粒子/灯光/血条/预警/天气/HUD 继续用上层透明 Canvas2D 叠加
   - 开关：URL ?gl=1（失败自动回退 Canvas2D）
   ============================================================ */
let GL = null;
let RENDER_GL = false;

/* 与 drawTank3 里 BARRELS 保持一致 */
const GL_BARRELS = [
  [{y:0, len:30, w:8, brake:true}],
  [{y:-3.4, len:26, w:5}, {y:3.4, len:26, w:5}],
  [{y:0, len:38, w:7, brake:true}],
  [{y:-4.5, len:17, w:4}, {y:0, len:17, w:4}, {y:4.5, len:17, w:4}],
  [{y:0, len:42, w:5, glow:true}],
  [{y:-4.5, len:28, w:5}, {y:4.5, len:28, w:5}],
  [{y:-4.8, len:15, w:3.5}, {y:-1.6, len:15, w:3.5}, {y:1.6, len:15, w:3.5}, {y:4.8, len:15, w:3.5}],
  [{y:0, len:34, w:11, brake:true}]
];

function enableGL(){
  if(!initGLRender()) return false;
  RENDER_GL = true;
  GL.canvas.style.display = 'block';
  glFit();
  return true;
}
function disableGL(){
  RENDER_GL = false;
  if(GL) GL.canvas.style.display = 'none';
}

/* v47.2 无障碍：色弱配色切换时刷新 GL 侧按 token 缓存的敌方/预警色（敌弹材质 GL.be、火焰池 FX.cEnemy/FX.cCore/FX.cEnergy）。
   不重建 GL、不重编译材质：直接改 THREE.Color / 池颜色数组，下一帧生效；GL 未初始化时静默跳过。 */
function glApplyAlertColors(){
  if(typeof GL === 'undefined' || !GL || typeof THREE === 'undefined') return false;
  const ec = hexRgb(ART.tok.energyCore), ac = hexRgb(ART.tok.enemyCore), ar = hexRgb(ART.tok.enemyAlert);
  if(GL.bf && GL.bf.material && GL.bf.material.color)
    GL.bf.material.color.setRGB(ec[0]/255 * 1.0, (ec[0]*0.72 + ac[1]*0.28)/255 * 1.0, ec[2]/255 * 0.92);
  if(GL.be && GL.be.material && GL.be.material.color)
    GL.be.material.color.setRGB(Math.min(1, ar[0]/255 * 1.0 + 0.12), ar[1]/255 * 0.78, ar[2]/255 * 0.80);
  const FX = GL.fx;
  if(FX){
    const e0 = hexRgb(ART.tok.energy), en = ar;
    FX.cEnergy = [e0[0]/255, e0[1]/255, e0[2]/255];
    FX.cCore = [ec[0]/255, ec[1]/255, ec[2]/255];
    FX.cEnemy = [en[0]/255, en[1]/255 * 0.72 + 0.1, en[2]/255 * 0.72 + 0.08];
  }
  return true;
}

/* 程序化环境球（equirect Canvas → PMREM），给 MeshStandardMaterial 金属反射用；每个画风一套色温 */
function buildArtEnv(renderer){
  try{
    const L = ART.light;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    const ch = v => '#' + ('000000' + (v>>>0).toString(16)).slice(-6);
    gr.addColorStop(0.00, ch(L.envTop));
    gr.addColorStop(0.38, ch(L.envMid));
    gr.addColorStop(0.56, ch(L.envHorizon));
    gr.addColorStop(1.00, ch(L.envBottom));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    const rg = g.createRadialGradient(76, 30, 2, 76, 30, 70);
    rg.addColorStop(0, 'rgba(255,255,255,' + (0.75 * L.envGlow).toFixed(3) + ')');
    rg.addColorStop(0.35, 'rgba(' + hexRgb(L.envMid).join(',') + ',' + (0.35 * L.envGlow).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 256, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();
    const rt = pm.fromEquirectangular(tex);
    tex.dispose(); pm.dispose();
    return rt.texture;
  }catch(e){ return null; }
}
function initGLRender(){
  if(GL) return GL;
  if(!window.THREE) return null;
  try{
    const canvas = document.getElementById('glcv');
    const renderer = new THREE.WebGLRenderer({ canvas:canvas, antialias:false, alpha:false, powerPreference:'high-performance' });
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;   // 每帧只在 glRenderWorld 开头更新一次阴影（避免反射/Bloom 重画阴影）
    renderer.shadowMap.needsUpdate = true;
    // r147 legacy 颜色模式：保持 LinearEncoding，材质/贴图颜色直接按 sRGB 数值输出，避免坦克被 gamma 洗白
    // 画风调色（对比度/饱和度/亮度）用 CSS filter 只作用于 GL 画布，UI 在 #cv 上不受影响
    if(ART.post.css && ART.post.css !== 'none') canvas.style.filter = ART.post.css;
    const LT = ART.light;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(ART.tok.voidColor);
    scene.fog = new THREE.Fog(ART.tok.voidColor, 1900, 5600);   // v49.2：轻雾（远侧/板外轻微向雾色融合，增加纵深；不改变近景）
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4200);
    const artEnv = buildArtEnv(renderer);
    if(artEnv) scene.environment = artEnv;

    const hemi = new THREE.HemisphereLight(LT.hemiSky, LT.hemiGround, LT.hemiInt);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(LT.keyColor, LT.keyInt);
    dir.position.set(LT.keyDir[0] * 760, LT.keyDir[1] * 760, LT.keyDir[2] * 760);
    dir.castShadow = true;
    const sh = dir.shadow;
    sh.mapSize.set(LT.shadow[2], LT.shadow[2]);
    sh.camera.left = -W/2 - 80; sh.camera.right = W/2 + 80;
    sh.camera.top = H/2 + 80; sh.camera.bottom = -H/2 - 80;
    sh.camera.near = 1; sh.camera.far = 3200;
    sh.camera.updateProjectionMatrix();
    sh.bias = LT.bias; sh.normalBias = LT.normalBias;
    scene.add(dir); scene.add(dir.target);
    // 冷/暖补光（无阴影）：fill 负责暗面层次，rim 勾轮廓
    const fill = new THREE.DirectionalLight(LT.fillColor, LT.fillInt);
    fill.position.set(LT.fillDir[0] * 760, LT.fillDir[1] * 760, LT.fillDir[2] * 760);
    scene.add(fill); scene.add(fill.target);
    const rim = new THREE.DirectionalLight(LT.rimColor, LT.rimInt);
    rim.position.set(LT.rimDir[0] * 760, LT.rimDir[1] * 760, LT.rimDir[2] * 760);
    scene.add(rim); scene.add(rim.target);
    // 反射专用补光：平时强度 0，只在镜像相机渲染时临时打开（照亮底面/侧面，避免倒影全黑）
    const reflAmbient = new THREE.AmbientLight(LT.reflAmbient, 0);
    scene.add(reflAmbient);
    const reflDir = new THREE.DirectionalLight(LT.reflDirColor, 0);
    reflDir.position.set(-0.35 * 760, -0.72 * 760, -0.50 * 760);
    scene.add(reflDir); scene.add(reflDir.target);

    const baseMat = new THREE.MeshLambertMaterial({ color:ART.tok.voidColor });
    const baseMesh = new THREE.Mesh(new THREE.PlaneGeometry(1,1), baseMat);
    baseMesh.rotation.x = -Math.PI/2; baseMesh.position.y = -0.06;
    baseMesh.scale.set(W+700, H+700, 1); baseMesh.receiveShadow = true; scene.add(baseMesh);

    const floorMat = new THREE.MeshStandardMaterial({ color:0xffffff, metalness:ART.mat.floor.metal, roughness:ART.mat.floor.rough, envMapIntensity:ART.mat.floor.env, side:THREE.DoubleSide });
    glFloorDetailPatch(floorMat);   // F2：平铺细节贴图（世界坐标 UV，乘在烘焙底色上；qlt=0 无 map 时自动跳过）
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(1,1), floorMat);
    floorMesh.rotation.x = -Math.PI/2; floorMesh.position.y = 0;
    floorMesh.scale.set(W, H, 1); floorMesh.receiveShadow = true; scene.add(floorMesh);

    /* v49.2「2.5D 打磨」看板底板厚度 / 底面材质 / 板外远景：低角与底面视角下看板不再是纸片 */
    const _baseTex = (function(){
      const S = 256, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
      g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, S, S);
      for(let i = 0; i < 26; i++){
        const x = (i * 97 + 13) % S, y = (i * 53 + 7) % S, r = 1 + (i % 3);
        g.fillStyle = 'rgba(70,80,95,' + (0.16 + (i % 4) * 0.07) + ')';
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(90,100,115,0.30)'; g.lineWidth = 2;
      for(let i = 0; i <= 2; i++){ g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, S); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(S, i * 128); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
    })();
    baseMat.map = _baseTex; baseMat.needsUpdate = true;   // 板外远景：暗色底 + 极轻的程序化碎点/网格（随主题色 tint）
    const _underTex = (function(){
      const S = 512, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
      g.fillStyle = '#161a1f'; g.fillRect(0, 0, S, S);
      for(let i = 0; i < 4; i++) for(let j = 0; j < 4; j++){
        const x = i * 128, y = j * 128, v = 34 + ((i * 7 + j * 13) % 14);
        g.fillStyle = 'rgb(' + (v - 6) + ',' + (v - 2) + ',' + (v + 5) + ')';
        g.fillRect(x + 4, y + 4, 120, 120);
        g.strokeStyle = 'rgba(4,6,9,0.85)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, 124, 124);
        g.strokeStyle = 'rgba(190,205,220,0.07)'; g.lineWidth = 1.5; g.strokeRect(x + 7, y + 7, 114, 114);
        g.fillStyle = 'rgba(170,184,198,0.35)';
        for(const p of [[14,14],[114,14],[14,114],[114,114]]){ g.beginPath(); g.arc(x + p[0], y + p[1], 2.4, 0, Math.PI * 2); g.fill(); }
      }
      g.strokeStyle = 'rgba(6,8,12,0.55)'; g.lineWidth = 5;
      for(let k = -S; k < S * 2; k += 160){ g.beginPath(); g.moveTo(k, 0); g.lineTo(k + S, S); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
    })();
    const underMat = new THREE.MeshStandardMaterial({ map:_underTex, color:0xffffff, metalness:0.35, roughness:0.78, envMapIntensity:0.6 });
    const underMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), underMat);
    underMesh.rotation.x = Math.PI / 2;   // 朝下：底面展示 / 水面镜像相机可见；顶面视角被地板遮住
    underMesh.position.y = -0.05; underMesh.receiveShadow = false; scene.add(underMesh);
    floorMat.side = THREE.FrontSide;      // v49.2：底面交由 underMesh 独立材质接管（原 DoubleSide 会直接透出顶面贴图）
    floorMat.needsUpdate = true;
    const _rimMat = new THREE.MeshStandardMaterial({ color:0x2a3037, metalness:0.45, roughness:0.62, emissive:0x04060a, emissiveIntensity:0.5 });
    const _rimN = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), _rimMat), _rimS = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), _rimMat);
    const _rimW = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), _rimMat), _rimE = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), _rimMat);
    for(const m of [_rimN, _rimS, _rimW, _rimE]){ m.castShadow = false; m.receiveShadow = true; scene.add(m); }
    const boardRim = { n:_rimN, s:_rimS, w:_rimW, e:_rimE, thick:16, edge:5 };
    function v492BoardLayout(){
      const T2 = boardRim.thick, E = boardRim.edge, cy = -T2 / 2 - 0.05;
      _rimN.position.set(0, cy, -(H / 2 + E / 2)); _rimN.scale.set(W + E * 2, T2, E);
      _rimS.position.set(0, cy,  (H / 2 + E / 2)); _rimS.scale.set(W + E * 2, T2, E);
      _rimW.position.set(-(W / 2 + E / 2), cy, 0); _rimW.scale.set(E, T2, H);
      _rimE.position.set( (W / 2 + E / 2), cy, 0); _rimE.scale.set(E, T2, H);
      underMesh.scale.set(W, H, 1);
      if(underMat.map){ underMat.map.repeat.set(Math.max(1, W / 240), Math.max(1, H / 240)); }
      if(baseMat.map){ baseMat.map.repeat.set(Math.max(1, (W + 700) / 200), Math.max(1, (H + 700) / 200)); }
    }

    const pointLights = [];
    for(let i = 0; i < 4; i++){
      const pl = new THREE.PointLight(0xffffff, 0, 240, 2);
      pl.position.set(0, -500, 0);
      scene.add(pl); pointLights.push(pl);
    }
    // 履带滚动贴图（亮底 × 材质颜色，深色凹槽随 tread 滚动）
    const treadCanvas = document.createElement('canvas'); treadCanvas.width = 64; treadCanvas.height = 32;
    {
      const tg = treadCanvas.getContext('2d');
      tg.fillStyle = ART.mat.treadBase; tg.fillRect(0, 0, 64, 32);
      for(let i = 0; i < 8; i++){
        tg.fillStyle = ART.mat.treadGroove; tg.fillRect(i * 8 + 2, 0, 3, 32);
        tg.fillStyle = 'rgba(12,14,16,0.55)'; tg.fillRect(i * 8 + 5, 0, 1, 32);
      }
      tg.fillStyle = 'rgba(255,255,255,0.26)'; tg.fillRect(0, 3, 64, 2); tg.fillRect(0, 27, 64, 2);
    }
    const boxGeo = new THREE.BoxGeometry(1,1,1);
    const dummy = new THREE.Object3D();
    const maxInst = 4096;
    const wallBrickMat = new THREE.MeshStandardMaterial({ color:0xffffff, metalness:ART.mat.brick.metal, roughness:ART.mat.brick.rough, envMapIntensity:ART.mat.brick.env });
    const wallSteelMat = new THREE.MeshStandardMaterial({ color:0xffffff, metalness:ART.mat.steel.metal, roughness:ART.mat.steel.rough, envMapIntensity:ART.mat.steel.env });
    glWallUvPatch(wallBrickMat); glWallUvPatch(wallSteelMat);
    // W1：墙盒侧面 UV 按高度平铺（v = h/T），顶面保持 0..1；带每实例图集变体属性 aUvOff
    const wallGeoS = glWallGeo(WALL_H_STEEL, maxInst);
    const wallsBrick = new THREE.InstancedMesh(glWallGeo(WALL_H_BRICK, maxInst), wallBrickMat, maxInst);
    const wallsSteel = new THREE.InstancedMesh(wallGeoS, wallSteelMat, maxInst);
    for(const m of [wallsBrick, wallsSteel]){ m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); }
    // P0-1：≤10% 钢墙实例嵌能量缝（琥珀 ART.tok.energy×1.1、强度 1.15、不发白；缝位按实例 hash 错开，emissiveMap 由 glEnsureTextures 注入）
    const wallSteelGlowMat = wallSteelMat.clone();
    glWallUvPatch(wallSteelGlowMat);
    wallSteelGlowMat.emissive = new THREE.Color(ART.tok.energy); wallSteelGlowMat.emissive.multiplyScalar(1.1); wallSteelGlowMat.emissiveIntensity = 1.15;
    const wallsSteelGlow = new THREE.InstancedMesh(wallGeoS.clone(), wallSteelGlowMat, maxInst);
    wallsSteelGlow.castShadow = true; wallsSteelGlow.receiveShadow = true; wallsSteelGlow.frustumCulled = false; wallsSteelGlow.count = 0; scene.add(wallsSteelGlow);
    // P1-4 墙根锈带：每格底部按 hash 叠加不同宽/高/浓淡的锈痕（加色面片，纯视觉；layer 1 不进反射/阴影 pass）
    const wallRustMat = new THREE.MeshBasicMaterial({ map:null, color:new THREE.Color(ART.tok.rust), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0.9 });
    const wallRust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), wallRustMat, maxInst);
    wallRust.frustumCulled = false; wallRust.count = 0; wallRust.layers.set(1); wallRust.renderOrder = 1; scene.add(wallRust);
    // 水面：自定义 ShaderMaterial —— 解析式波纹扰动 + 平面反射 RT + 深青渐变/高光（颜色/反射强度由画风 token 注入）
    const fallbackRefl = new THREE.DataTexture(new Uint8Array([10, 26, 32, 255]), 1, 1, THREE.RGBAFormat);
    fallbackRefl.needsUpdate = true;
    const wc = k => { const q = hexRgb(ART.tok[k]); return new THREE.Vector3(q[0]/255, q[1]/255, q[2]/255); };
    const wcHex = h => { const q = hexRgb(h); return new THREE.Vector3(q[0]/255, q[1]/255, q[2]/255); };
    // WA2/WA3：水面改 PlaneGeometry 实例（2 tri）；shader 加 Fresnel + 2 层程序化噪声法线 + 4-tap 反射扰动 + 主题波峰高光
    const waterMat = new THREE.ShaderMaterial({
      uniforms: {
        tReflect: { value:fallbackRefl },
        uTime: { value:0 },
        uStrength: { value:0.62 },
        uDebug: { value:0 },
        uDeep: { value:wc('waterDeep') },
        uShallow: { value:wc('waterShallow') },
        uGlint: { value:wc('waterGlint') },
        uHi: { value:wcHex(TH(1).waterHi || '#E8B27E') },
        uHiAmt: { value:TH(1).waterHiAmt || 0.06 },
        uView: { value:new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT)) },
        uReflMul: { value:ART.water.reflMul },
        uWave: { value:ART.water.wave },
        uGlintAmt: { value:ART.water.glint }
      },
      vertexShader: [
        'attribute vec4 aShore;',
        'varying vec2 vUv;',
        'varying vec4 vShore;',
        'varying vec4 vScreen;',
        'varying vec2 vW;',
        'void main(){',
        '  vUv = uv;',
        '  vShore = aShore;',
        '  vec4 wp = vec4(position, 1.0);',
        '  #ifdef USE_INSTANCING',
        '    wp = instanceMatrix * wp;',
        '  #endif',
        '  wp = modelMatrix * wp;',
        '  vW = wp.xz;',
        '  vScreen = projectionMatrix * viewMatrix * wp;',
        '  gl_Position = vScreen;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tReflect;',
        'uniform float uTime;',
        'uniform float uStrength;',
        'uniform float uDebug;',
        'uniform vec3 uDeep;',
        'uniform vec3 uShallow;',
        'uniform vec3 uGlint;',
        'uniform vec3 uHi;',
        'uniform vec3 uView;',
        'uniform float uHiAmt;',
        'uniform float uReflMul;',
        'uniform float uWave;',
        'uniform float uGlintAmt;',
        'varying vec2 vUv;',
        'varying vec4 vShore;',
        'varying vec4 vScreen;',
        'varying vec2 vW;',
        'float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        'float vnoise(vec2 p){',
        '  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
        '  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));',
        '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
        '}',
        'float waveH(vec2 p, float t){',
        '  float n1 = vnoise(p * 0.95 + vec2(t * 0.42, t * 0.20));',
        '  float n2 = vnoise(p * 2.30 - vec2(t * 0.34, -t * 0.48));',
        '  float s = sin(p.x * 0.85 + t * 1.05 + sin(p.y * 0.62 + t * 0.55) * 1.1) * 0.5 + 0.5;',
        '  return n1 * 0.52 + n2 * 0.24 + s * 0.24;',
        '}',
        'void main(){',
        '  vec2 ruv = (vScreen.xy / vScreen.w) * 0.5 + 0.5;',
        '  // r147 RT 纹理坐标与 NDC 同向（v 向上）：v 不翻转；虚拟相机 x 轴 = -S(x)，镜像 RT 的 u 与主相机左右相反 → 只翻 u',
        '  ruv.x = 1.0 - ruv.x;',
        '  vec2 p = vW * 0.045;',
        '  float t = uTime * (0.55 + 0.45 * uWave);',
        '  float e = 0.22;',
        '  float h0 = waveH(p, t), hx = waveH(p + vec2(e, 0.0), t), hz = waveH(p + vec2(0.0, e), t);',
        '  vec3 N = normalize(vec3(-(hx - h0) * 2.6 * uWave, 1.0, -(hz - h0) * 2.6 * uWave));',
        '  float facing = clamp(dot(N, normalize(uView)), 0.0, 1.0);',
        '  float fres = mix(0.40, 1.0, pow(1.0 - facing, 1.6));',
        '  // v44 P0-03c（面工）：水瓦片内侧 2–4px 不规则深湿边（vUv 边缘距离 + 细噪声破直边）',
        '  // v44 P0-03c v2：湿边只画在真正外露的池岸（aShore 四向标记），池内相接瓦片不再画湿边/格线 → 大水体连续',
        '  float exL = vShore.x > 0.5 ? vUv.x : 1.0;',
        '  float exR = vShore.y > 0.5 ? (1.0 - vUv.x) : 1.0;',
        '  float exB = vShore.z > 0.5 ? vUv.y : 1.0;',
        '  float exT = vShore.w > 0.5 ? (1.0 - vUv.y) : 1.0;',
        '  float tedge = min(min(exL, exR), min(exB, exT));',
        '  float en = vnoise(vec2(vW.x * 0.37 + 3.1, vW.y * 0.41 - 1.7) + vec2(t * 0.10, 0.0));',
        '  float edgePx = tedge * 30.0 + (en - 0.5) * 2.2;',
        '  float wetEdge = 1.0 - smoothstep(0.4, 3.0, edgePx);',
        '  // 倒影：保留 4-tap；采样沿屏幕竖向拉长（沿墙竖向倒影），横向只留微小抖动',
        '  vec2 distort = N.xz * vec2(0.008, 0.020) * uWave;',
        '  float stretch = (0.009 + 0.011 * uWave) * (0.68 + 0.64 * vnoise(vec2(vW.x * 0.21 + t * 0.15, vW.y * 0.05 - 0.3)));',
        '  vec2 rb = ruv + distort;',
        '  vec4 acc = texture2D(tReflect, clamp(rb + vec2(0.0, -stretch), vec2(0.002), vec2(0.998)));',
        '  acc += texture2D(tReflect, clamp(rb + vec2(0.0014, -stretch * 0.08), vec2(0.002), vec2(0.998)));',   // v2：保留 4-tap，其中一 tap 贴近原位，保住墙垛口竖向轮廓
        '  acc += texture2D(tReflect, clamp(rb + vec2(-0.0014, stretch * 0.34), vec2(0.002), vec2(0.998)));',
        '  acc += texture2D(tReflect, clamp(rb + vec2(0.0, stretch), vec2(0.002), vec2(0.998)));',
        '  vec3 refl = acc.rgb * 0.25;',
        '  if(uDebug > 0.5){ gl_FragColor = vec4(refl * 1.9 + vec3(0.03), 1.0); return; }',
        '  // 竖向水纹柱（主要随 x 变化）：把大块圆斑/贴片切成沿墙竖向拉长的倒影条；去饱和 + 压缩高光上限 0.30（低于玩家/墙亮部）',
        '  float streak = vnoise(vec2(vW.x * 0.46 + t * 0.22, vW.y * 0.030 - t * 0.16));',
        '  float streak2 = vnoise(vec2(vW.x * 0.93 - t * 0.18, vW.y * 0.052 + 4.7));',
        '  float colMask = smoothstep(0.30, 0.74, streak * 0.72 + streak2 * 0.28);',
        '  float rl = dot(refl, vec3(0.299, 0.587, 0.114));',
        '  refl = mix(vec3(rl), refl, 0.45);',
        '  refl = refl * (1.0 + max(max(refl.r, refl.g), refl.b) * 0.9);',
        '  refl = min(refl, vec3(0.32)) * mix(0.55, 1.0, colMask);',
        '  // 水体底色：压低低频浅色块幅度，深青为底只留很轻呼吸；不再是大块蓝绿/白迷彩',
        '  float bodyMix = clamp(0.16 + 0.52 * smoothstep(0.30, 0.82, h0), 0.0, 1.0);',
        '  float fine = vnoise(vec2(vW.x * 0.34 + t * 0.20, vW.y * 0.085 - t * 0.14));',
        '  vec3 base = mix(uDeep, uShallow, bodyMix * (0.78 + 0.22 * fine));',
        '  // 波峰高光：收紧阈值并由细碎水纹调制（只留小面积 glint，不形成大亮斑）',
        '  float crest = smoothstep(0.70, 0.90, h0 + (hx - h0) * 3.0) * smoothstep(0.52, 0.80, streak2 * 0.65 + fine * 0.35);',
        '  float fresK = uStrength > 0.001 ? (0.34 + 0.66 * fres) : 0.0;',
        '  vec3 col = base * (0.92 + 0.26 * fres) + refl * uStrength * uReflMul * fresK * (0.82 + 0.18 * colMask) + uGlint * (crest * uGlintAmt * 0.9) + uHi * (crest * uHiAmt * 1.0);',
        '  // 内侧深湿边（低档无反射时仍为深青） + 最外沿一丝冷青湿亮，不做白环',
        '  col *= mix(0.80, 1.0, 1.0 - wetEdge);',
        '  col += uShallow * (wetEdge * smoothstep(0.75, 0.98, en) * 0.10);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    waterMat.polygonOffset = true; waterMat.polygonOffsetFactor = -2; waterMat.polygonOffsetUnits = -2;
    const waterGeo = new THREE.PlaneGeometry(1, 1); waterGeo.rotateX(-Math.PI / 2);
    // v44 P0-03c v2：每实例外露岸线标记 (left,right,v0→gy+1,v1→gy-1)，供湿边只沿岸线绘制
    waterGeo.setAttribute('aShore', new THREE.InstancedBufferAttribute(new Float32Array(maxInst * 4), 4));
    const water = new THREE.InstancedMesh(waterGeo, waterMat, maxInst);
    water.receiveShadow = false; water.frustumCulled = false; water.count = 0; scene.add(water);

    const bulletGeo = new THREE.SphereGeometry(1, 8, 6);
    // 子弹颜色由画风 token 派生（LDR 下最高通道 ≈1，触发 Bloom 靠亮度阈值）
    const ec = hexRgb(ART.tok.energyCore), ac = hexRgb(ART.tok.enemyCore), ar = hexRgb(ART.tok.enemyAlert);
    const bfCol = new THREE.Color(ec[0]/255 * 1.0, (ec[0]*0.72 + ac[1]*0.28)/255 * 1.0, ec[2]/255 * 0.92);
    const beCol = new THREE.Color(Math.min(1, ar[0]/255 * 1.0 + 0.12), ar[1]/255 * 0.78, ar[2]/255 * 0.80);
    const bf = new THREE.InstancedMesh(bulletGeo, new THREE.MeshBasicMaterial({ color:bfCol }), 420);
    const be = new THREE.InstancedMesh(bulletGeo, new THREE.MeshBasicMaterial({ color:beCol }), 520);
    // 可读性叠加层（layer 1）：主相机可见，但不进水面反射/阴影 pass（避免把亮弹/描边当“贴片”倒映进水里）
    for(const m of [bf, be]){ m.frustumCulled = false; m.count = 0; m.layers.set(1); scene.add(m); }
    scene.add(camera);

    GL = {
      canvas:canvas, renderer:renderer, scene:scene, camera:camera, hemi:hemi, dir:dir, sh:sh, fill:fill, rim:rim,
      reflAmbient:reflAmbient, reflDir:reflDir, artEnv:artEnv,
      baseMesh:baseMesh, baseMat:baseMat, floorMesh:floorMesh, floorMat:floorMat, floorSig:'', floorTex:null,
      underMesh:underMesh, underMat:underMat, boardRim:boardRim, boardLayout:v492BoardLayout,
      wallsBrick:wallsBrick, wallsSteel:wallsSteel, wallsSteelGlow:wallsSteelGlow, wallSteelGlowMat:wallSteelGlowMat, water:water, waterMat:waterMat,
      wallBrickMat:wallBrickMat, wallSteelMat:wallSteelMat, wallTexSig:'',
      wallRust:wallRust, wallRustMat:wallRustMat, deco:null, decoSig:'', floorDetailTex:null,
      boxGeo:boxGeo, dummy:dummy, pointLights:pointLights, bf:bf, be:be, bulletGeo:bulletGeo, treadCanvas:treadCanvas,
      tanks:new Map(),
      ray:new THREE.Raycaster(), plane:new THREE.Plane(new THREE.Vector3(0,1,0), 0),
      v3:new THREE.Vector3(), ndc:new THREE.Vector2(),
      reflFwd:new THREE.Vector3(), reflLook:new THREE.Vector3(), reflUp:new THREE.Vector3(), reflRot:new THREE.Matrix4(),
      shadowW:0, shadowH:0
    };
    try{ v492BoardLayout(); }catch(e){}
    camera.layers.enable(1);
    glEnsureTextures();
    glInitBloom();
    if(typeof glInitPost === 'function') glInitPost();
    if(typeof glFxInit === 'function') glFxInit();
    if(typeof glBossArtInit === 'function') glBossArtInit();
    glInitWaterReflection();
    if(typeof glPreheatTanks === 'function') glPreheatTanks();
    return GL;
  }catch(err){
    console.warn('[GL] init failed', err);
    GL = null; RENDER_GL = false;
    return null;
  }
}

function glFit(){
  if(!GL) return;
  const w = cv.width, h = cv.height;
  if(GL.canvas.width !== w || GL.canvas.height !== h){
    GL.canvas.width = w; GL.canvas.height = h;
    GL.renderer.setSize(w, h, false);
  }
  GL.canvas.style.width = cv.style.width; GL.canvas.style.height = cv.style.height;
  GL.canvas.style.left = cv.style.left; GL.canvas.style.top = cv.style.top;
}

/* ---------- 画风程序化贴图（全部 Canvas 生成，不引外部资源；每张 ≤128px） ---------- */
function _ar(seed){ const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function _texFromCanvas(cv0){
  const t = new THREE.CanvasTexture(cv0);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}
/* W1/W2 墙面 UV 图集：每类材质 2×2 四变体（破损 / 污渍 / 铆钉 / 磨亮），onBeforeCompile 让
   map / normalMap / roughnessMap / emissiveMap 共用「每实例变体偏移 + 局部 fract 平铺」的 UV。
   几何体带 InstancedBufferAttribute aUvOff（由 glUpdateWalls 按实例 hash 写入）。 */
function glWallUvPatch(mat){
  mat.onBeforeCompile = function(shader){
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aUvOff;\nvarying vec2 vUvOff;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_UV\n  vUvOff = aUvOff;\n#endif');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vUvOff;')
      .replace('#include <map_fragment>', '#ifdef USE_UV\n  vec2 auv = min(fract(vUv), vec2(0.999)) * 0.5 + vUvOff;\n#endif\n#include <map_fragment>')
      .replace(/texture2D\(\s*map,\s*vUv\s*\)/g, 'texture2D( map, auv )')
      .replace(/texture2D\(\s*normalMap,\s*vUv\s*\)/g, 'texture2D( normalMap, auv )')
      .replace(/texture2D\(\s*roughnessMap,\s*vUv\s*\)/g, 'texture2D( roughnessMap, auv )')
      .replace(/texture2D\(\s*emissiveMap,\s*vUv\s*\)/g, 'texture2D( emissiveMap, auv )');
  };
  mat.customProgramCacheKey = function(){ return 'glWallAtlas'; };
  mat.needsUpdate = true;
}
/* 墙盒几何：侧面 4 面 v 按高度平铺（v *= h/T → repeat.y = h/T），顶/底面保持 0..1；附 aUvOff 实例属性 */
function glWallGeo(h, maxInst){
  const g = new THREE.BoxGeometry(1, 1, 1);   // 实例矩阵再按 (T, h, T) 缩放；UV 的 v 平铺系数仍按世界尺寸 h/T
  const uv = g.attributes.uv, k = h / T;
  for(let i = 0; i < 24; i++){
    if(i >= 8 && i < 16) continue;          // +y / -y 面保持 0..1
    uv.setY(i, uv.getY(i) * k);
  }
  uv.needsUpdate = true;
  g.setAttribute('aUvOff', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, maxInst) * 2), 2));
  return g;
}
/* 高度画布（灰度）→ 法线画布（Sobel，平铺包装） */
function normalCanvasFromHeight(cvH, strength){
  const S = cvH.width, H2 = cvH.height;
  const src = cvH.getContext('2d').getImageData(0, 0, S, H2).data;
  const c = document.createElement('canvas'); c.width = S; c.height = H2;
  const g = c.getContext('2d'), id = g.createImageData(S, H2), out = id.data;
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
  g.putImageData(id, 0, 0);
  return c;
}
/* 高度画布（灰度）→ 法线贴图（Sobel，平铺） */
function normalFromHeight(cvH, strength){
  const c = normalCanvasFromHeight(cvH, strength);
  const S = c.width, H2 = c.height;
  const out = new Uint8Array(c.getContext('2d').getImageData(0, 0, S, H2).data);
  const t = new THREE.DataTexture(out, S, H2, THREE.RGBAFormat);
  t.flipY = true; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
/* 墙面单变体绘制（128² 象限，四象限各自可垂直/水平平铺；v=0 破损 1 污渍 2 铆钉 3 磨亮） */
function drawWallVariant(kind, v){
  const Tk = ART.tok, K = ART_KEY, S = 128;
  const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  const hc = document.createElement('canvas'); hc.width = S; hc.height = S; const h = hc.getContext('2d');
  const rc = document.createElement('canvas'); rc.width = S; rc.height = S; const rg = rc.getContext('2d');
  h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  if(kind === 'steel'){
    rg.fillStyle = '#d0d0d0'; rg.fillRect(0, 0, S, S);
    // 冷青铸铁底（无纵向渐变，保证侧身按 h/T 平铺时接缝不出现明暗断层）
    g.fillStyle = Tk.steelBase; g.fillRect(0, 0, S, S);
    let gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0.00, 'rgba(0,0,0,0)'); gr.addColorStop(0.16, 'rgba(255,255,255,0.11)'); gr.addColorStop(0.42, 'rgba(0,0,0,0)');
    gr.addColorStop(0.66, 'rgba(0,0,0,0.20)'); gr.addColorStop(0.90, 'rgba(0,0,0,0)'); gr.addColorStop(1.00, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    if(v === 3){ g.fillStyle = 'rgba(150,190,205,0.12)'; g.fillRect(0, 0, S, S); }
    if(v === 1){ g.fillStyle = 'rgba(10,12,14,0.16)'; g.fillRect(0, 0, S, S); }
    // 拉丝纹
    for(let i = 0; i < 46; i++){
      const x = Math.floor(_ar(i * 3 + 1) * S);
      g.fillStyle = _ar(i * 3 + 2) > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
      g.fillRect(x, 0, 1, S);
    }
    // 板缝（中竖线，通高 → 平铺连续）
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(63, 0, 2, S);
    g.fillStyle = 'rgba(200,225,235,' + (v === 3 ? 0.34 : 0.16) + ')'; g.fillRect(65, 0, 1, S);
    h.fillStyle = '#2a2a2a'; h.fillRect(63, 0, 2, S);
    // 四角铆钉（冷白高光，不偏暖金）
    for(const [rx, ry] of [[15,15],[113,15],[15,113],[113,113]]){
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.arc(rx + 1.3, ry + 1.3, 5, 0, TAU); g.fill();
      g.fillStyle = Tk.steelHi; g.beginPath(); g.arc(rx, ry, 4.2, 0, TAU); g.fill();
      g.fillStyle = 'rgba(225,240,248,0.50)'; g.beginPath(); g.arc(rx - 1.4, ry - 1.4, 1.7, 0, TAU); g.fill();
      h.fillStyle = '#f2f2f2'; h.beginPath(); h.arc(rx, ry, 4.5, 0, TAU); h.fill();
      rg.fillStyle = 'rgba(56,56,56,0.9)'; rg.beginPath(); rg.arc(rx, ry, 5.6, 0, TAU); rg.fill();
    }
    // 上下边：顶边磨亮 / 底边暗（平铺后相邻格形成板缝明暗）
    g.fillStyle = Tk.steelHi; g.globalAlpha = v === 3 ? 0.85 : 0.62; g.fillRect(0, 0, S, 2); g.globalAlpha = 1;
    g.fillStyle = Tk.steelDark; g.globalAlpha = 0.7; g.fillRect(0, S - 4, S, 4); g.globalAlpha = 1;
    // 细划痕 + 拼缝冷高光（通用 A 骨架）
    for(let i = 0; i < 7; i++){
      const x = _ar(i * 7 + 1) * S, y = _ar(i * 7 + 2) * S, l = 8 + _ar(i * 7 + 3) * 22;
      g.strokeStyle = 'rgba(160,190,200,0.18)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * 0.35); g.stroke();
    }
    g.fillStyle = 'rgba(200,225,235,0.12)'; g.fillRect(65, 8, 1, S - 16);
    if(v === 0){
      // 破损：补丁板 + 两处磕口 + 短裂
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(8, 76, 44, 30);
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1; g.strokeRect(8.5, 76.5, 44, 30);
      h.fillStyle = '#9a9a9a'; h.fillRect(8, 76, 44, 30);
      for(const [bx, by, br] of [[92, 36, 7], [34, 22, 5]]){
        g.fillStyle = 'rgba(12,16,18,0.55)'; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
        g.fillStyle = 'rgba(190,215,225,0.22)'; g.beginPath(); g.arc(bx - 1, by - 1, br * 0.55, 0, TAU); g.fill();
        h.fillStyle = '#3a3a3a'; h.beginPath(); h.arc(bx, by, br, 0, TAU); h.fill();
      }
      g.strokeStyle = 'rgba(8,10,12,0.5)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(92, 43); g.lineTo(98, 56); g.lineTo(94, 66); g.stroke();
    } else if(v === 1){
      // 污渍：烟炱云 + 流痕 + 铆钉锈水 + 粗颗粒
      for(const [sx, sy, sr, sa] of [[40, 44, 34, 0.34], [96, 92, 30, 0.30], [22, 104, 26, 0.26]]){
        const sg = g.createRadialGradient(sx, sy, 2, sx, sy, sr);
        sg.addColorStop(0, 'rgba(10,12,13,' + sa + ')'); sg.addColorStop(1, 'rgba(10,12,13,0)');
        g.fillStyle = sg; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      }
      for(let i = 0; i < 7; i++){
        const x = 10 + _ar(i * 5 + 2) * 108, y0 = _ar(i * 5 + 4) * 40;
        g.fillStyle = 'rgba(10,12,13,0.30)'; g.fillRect(x, y0, 1 + _ar(i * 5 + 3) * 2, 18 + _ar(i * 5 + 5) * 30);
      }
      for(const rx of [15, 113]){ g.fillStyle = 'rgba(110,62,40,0.50)'; g.fillRect(rx - 2, 20, 3, 20 + Math.floor(_ar(rx) * 14)); }
      rg.fillStyle = 'rgba(250,250,250,0.5)'; rg.fillRect(24, 60, 20, 14); rg.fillRect(84, 30, 16, 18);
    } else if(v === 2){
      // 铆钉：中腰加强板 + 一排 5 铆钉
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 60, S, 16);
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(0, 60, S, 1.5); g.fillRect(0, 75, S, 2);
      g.fillStyle = 'rgba(220,238,246,0.18)'; g.fillRect(0, 62, S, 1);
      h.fillStyle = '#b0b0b0'; h.fillRect(0, 60, S, 16);
      for(let i = 0; i < 5; i++){
        const rx = 14 + i * 25;
        g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.arc(rx + 1.2, 69.2, 3.6, 0, TAU); g.fill();
        g.fillStyle = Tk.steelHi; g.beginPath(); g.arc(rx, 68, 3.1, 0, TAU); g.fill();
        g.fillStyle = 'rgba(228,242,250,0.55)'; g.beginPath(); g.arc(rx - 1, 67, 1.2, 0, TAU); g.fill();
        h.fillStyle = '#f4f4f4'; h.beginPath(); h.arc(rx, 68, 3.4, 0, TAU); h.fill();
        rg.fillStyle = 'rgba(60,60,60,0.85)'; rg.beginPath(); rg.arc(rx, 68, 3.8, 0, TAU); rg.fill();
      }
    } else {
      // 磨亮：斜向抛光带 + 磨白边 + 细高光划痕
      g.save(); g.globalAlpha = 0.13; g.fillStyle = '#DCF0F8';
      g.beginPath(); g.moveTo(0, 54); g.lineTo(S, 20); g.lineTo(S, 36); g.lineTo(0, 70); g.closePath(); g.fill(); g.restore();
      for(let i = 0; i < 8; i++){
        const x = _ar(i * 9 + 31) * S, y = _ar(i * 9 + 32) * S, l = 14 + _ar(i * 9 + 33) * 26;
        g.strokeStyle = 'rgba(215,236,246,0.30)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.4); g.stroke();
        h.strokeStyle = '#c8c8c8'; h.lineWidth = 1; h.beginPath(); h.moveTo(x, y); h.lineTo(x + l, y - l * 0.4); h.stroke();
      }
      rg.fillStyle = 'rgba(70,70,70,0.55)'; rg.beginPath(); rg.moveTo(0, 54); rg.lineTo(S, 20); rg.lineTo(S, 36); rg.lineTo(0, 70); rg.closePath(); rg.fill();
    }
  } else {
    // v44 P0-03b 砖墙重制：干净实体砖为主；烟炱改为墙顶下缘渐变；砖顶高光收敛、砖面略去饱和
    rg.fillStyle = '#e8e8e8'; rg.fillRect(0, 0, S, S);
    g.fillStyle = Tk.brickBase; g.fillRect(0, 0, S, S);
    h.fillStyle = '#1e1e1e'; h.fillRect(0, 0, S, S);
    const rows = 4, bh = S / rows;
    const mix2 = (a, b, t) => 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
    for(let r = 0; r < rows; r++){
      const y = r * bh, off = (r % 2) ? -32 : 0;
      for(let ci = 0; ci < 3; ci++){
        const x = off + ci * 64;
        for(const wx of [x, x + S]){
          if(wx >= S || wx + 64 <= 0) continue;
          const s = r * 3 + ci + 1;
          const fb = hexRgb(Tk.brickBase), ff = hexRgb(Tk.brickFace), tt = 0.32 + _ar(s) * 0.48;
          const fr = [fb[0] + (ff[0] - fb[0]) * tt, fb[1] + (ff[1] - fb[1]) * tt, fb[2] + (ff[2] - fb[2]) * tt];
          const gly = Math.round(fr[0] * 0.30 + fr[1] * 0.59 + fr[2] * 0.11);
          const face = mix2(fr, [gly, gly, gly], v === 3 ? 0.14 : 0.20);
          const shadeAmt = 0.07 + _ar(s + 21) * 0.08 + (v === 2 ? 0.04 : 0);
          g.fillStyle = face; g.fillRect(wx + 2, y + 2, 60, bh - 4);
          g.fillStyle = 'rgba(0,0,0,' + shadeAmt.toFixed(2) + ')'; g.fillRect(wx + 2, y + 2, 60, bh - 4);
          g.fillStyle = 'rgba(214,202,184,' + (v === 3 ? 0.34 : 0.24).toFixed(2) + ')'; g.fillRect(wx + 3, y + 2, 58, 1);
          g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(wx + 2, y + bh - 4, 60, 1.5);
          h.fillStyle = '#c4c4c4'; h.fillRect(wx + 2, y + 2, 60, bh - 4);
          for(let k = 0; k < 3; k++){
            const px2 = wx + 5 + _ar(s * 7.1 + k * 3.3 + 11) * 52, py2 = y + 5 + _ar(s * 5.3 + k * 4.7 + 17) * (bh - 12);
            g.fillStyle = (_ar(s + k * 9 + 31) > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,235,210,0.045)'); g.fillRect(px2, py2, 4 + _ar(s + k) * 8, 2 + _ar(s + k * 2) * 3);
          }
          if(v === 2){ g.fillStyle = 'rgba(20,18,16,0.14)'; g.fillRect(wx + 2, y + 2, 60, bh - 4); }
        }
      }
    }
    // 烟炱：墙顶下缘向下渐隐的暖炭色渐变（替代旧版砖面中央黑斑/竖孔）
    const sg = g.createLinearGradient(0, 0, 0, S * 0.52);
    sg.addColorStop(0, 'rgba(14,12,11,' + (v === 2 ? 0.42 : 0.30) + ')'); sg.addColorStop(0.42, 'rgba(14,12,11,0.12)'); sg.addColorStop(1, 'rgba(14,12,11,0)');
    g.fillStyle = sg; g.fillRect(0, 0, S, S * 0.52);
    if(v === 2){
      for(const [sx, sy, sr] of [[96, 86, 26], [28, 92, 22]]){
        const sg2 = g.createRadialGradient(sx, sy, 2, sx, sy, sr); sg2.addColorStop(0, 'rgba(16,15,14,0.26)'); sg2.addColorStop(1, 'rgba(16,15,14,0)');
        g.fillStyle = sg2; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      }
    }
    if(v === 0){
      // 破损变体（低权重 ≤1/8）：整墙仅一块砖只缺一角 + 缺口下缘碎砖/落灰（重力可信），不再两列黑洞
      const br = _ar(77.1) > 0.5 ? 1 : 2, bc = _ar(88.3) > 0.5 ? 2 : 1;
      const y0 = br * bh, x0 = (br % 2 ? -32 : 0) + bc * 64;
      for(const wx of [x0, x0 + S]){
        if(wx >= S || wx + 64 <= 0) continue;
        const yy = y0, cw = 11 + Math.floor(_ar(91.7) * 5), chh = 8 + Math.floor(_ar(93.1) * 4);
        g.fillStyle = Tk.brickBase; g.beginPath(); g.moveTo(wx + 2, yy + 2); g.lineTo(wx + 2 + cw, yy + 2); g.lineTo(wx + 2, yy + 2 + chh); g.closePath(); g.fill();
        h.fillStyle = '#1e1e1e'; h.beginPath(); h.moveTo(wx + 2, yy + 2); h.lineTo(wx + 2 + cw, yy + 2); h.lineTo(wx + 2, yy + 2 + chh); h.closePath(); h.fill();
        g.fillStyle = 'rgba(196,150,112,0.30)'; g.fillRect(wx + 2, yy + 2 + chh, 1.5, cw * 0.7);
        g.fillStyle = 'rgba(120,84,62,0.85)'; g.fillRect(wx + 4, yy + bh - 4, 9, 3); g.fillRect(wx + 15, yy + bh - 3, 5, 2);
        g.fillStyle = 'rgba(28,22,18,0.28)'; g.fillRect(wx + 4, yy + bh - 1, 16, 1.5);
      }
    }
  }
  return { c, h: hc, r: rc };
}
/* 颜色/法线/粗糙度三张 256² 图集（2×2 四变体） */
function buildArtWallAtlas(kind){
  const S = 128, A = 256;
  const cc = document.createElement('canvas'); cc.width = A; cc.height = A; const cg = cc.getContext('2d');
  const nc = document.createElement('canvas'); nc.width = A; nc.height = A; const ng = nc.getContext('2d');
  const rc = document.createElement('canvas'); rc.width = A; rc.height = A; const rgc = rc.getContext('2d');
  for(let v = 0; v < 4; v++){
    const q = drawWallVariant(kind, v);
    const ox = (v & 1) * S, oy = ((v >> 1) & 1) ? 0 : S;
    cg.drawImage(q.c, ox, oy);
    rc.getContext('2d').drawImage(q.r, ox, oy);
    const nq = normalCanvasFromHeight(q.h, kind === 'steel' ? 2.4 : 3.0);
    ng.drawImage(nq, ox, oy);
  }
  return { map: _texFromCanvas(cc), normal: _texFromCanvas(nc), rough: _texFromCanvas(rc) };
}
/* 钢墙能量缝图集（P0-1：2×2 四变体，缝的位置/高度按实例 hash 错开；白色为发光蒙版，颜色由 emissive 决定） */
function buildSeamAtlas(){
  const S = 128, A = 256, c = document.createElement('canvas'); c.width = A; c.height = A; const g = c.getContext('2d');
  g.fillStyle = '#000000'; g.fillRect(0, 0, A, A);
  // [x, y, w, h]（128 象限内，y 向下=墙高向下；变体 0..3 缝高度错开）
  const defs = [[63, 44, 3, 40], [40, 24, 3, 26], [88, 60, 3, 34], [63, 84, 3, 20]];
  for(let v = 0; v < 4; v++){
    const ox = (v & 1) * S, oy = ((v >> 1) & 1) ? 0 : S, d = defs[v];
    g.save(); g.translate(ox, oy);
    g.fillStyle = 'rgba(255,255,255,0.42)'; g.fillRect(d[0] - 3, d[1], d[2] + 6, d[3]);
    g.fillStyle = '#ffffff'; g.fillRect(d[0], d[1] + 2, d[2], d[3] - 4);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(d[0] - 1, d[1] + 4, d[2] + 2, d[3] - 8);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  return t;
}
