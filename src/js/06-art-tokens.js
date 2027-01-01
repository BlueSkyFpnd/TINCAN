/* ============================================================
   v43 三方向画风 token（docs/art_directions_v43.md）
   URL: ?art=forge|gilded|steel（别名 a/b/c、1/2/3、rustforge/forged）缺省 forge
   画风与五主题正交：主题只决定地图/色相/氛围，画风决定材质/灯光/后处理/UI。
   ============================================================ */
function hexRgb(h){
  if(typeof h === 'number') return [(h>>16)&255, (h>>8)&255, h&255];
  h = String(h).replace('#','');
  if(h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  const n = parseInt(h, 16) || 0;
  return [(n>>16)&255, (n>>8)&255, n&255];
}
function rgbCss(c, a){
  if(a === undefined) return 'rgb('+c[0]+','+c[1]+','+c[2]+')';
  return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';
}
function shadeHex(h, k){
  const c = hexRgb(h), f = v => Math.max(0, Math.min(255, Math.round(v*k)));
  return 'rgb('+f(c[0])+','+f(c[1])+','+f(c[2])+')';
}
function mixHex(h1, h2, t){
  const a = hexRgb(h1), b = hexRgb(h2);
  return 'rgb('+Math.round(a[0]+(b[0]-a[0])*t)+','+Math.round(a[1]+(b[1]-a[1])*t)+','+Math.round(a[2]+(b[2]-a[2])*t)+')';
}
/* 每方向 × 五主题（0 荒野 1 熔炉 2 泥沼 3 废墟 4 砂岩）：地面 base/cell、强调色、雾色 */
const ART_THEME_COLORS = {
  forge: [
    { base:'#252B31', cell:'#36414A', accent:'#D0788E', fog:'#10141A' },
    { base:'#1E2528', cell:'#2B3539', accent:'#FF7A2E', fog:'#180C08' },
    { base:'#1D302E', cell:'#2A463E', accent:'#7FB58A', fog:'#0A1614' },
    { base:'#2A2420', cell:'#3E342C', accent:'#C25B3A', fog:'#12100E' },
    { base:'#35281D', cell:'#473526', accent:'#E0A45C', fog:'#2A1E14' }
  ],
  gilded: [
    { base:'#2A2024', cell:'#3A2C30', accent:'#F28AA0', fog:'#3A2824' },
    { base:'#3A2418', cell:'#4C3020', accent:'#FF8A2E', fog:'#3A2012' },
    { base:'#2A2A1C', cell:'#3A3A26', accent:'#B8C85A', fog:'#2A2A16' },
    { base:'#322418', cell:'#46301E', accent:'#E8934A', fog:'#2E2014' },
    { base:'#402C1C', cell:'#54381F', accent:'#FFC65A', fog:'#4A3220' }
  ],
  steel: [
    { base:'#161A1D', cell:'#22292E', accent:'#C08692', fog:'#0F1316' },
    { base:'#1E1917', cell:'#2C221D', accent:'#E0702E', fog:'#14100D' },
    { base:'#151C1A', cell:'#202B27', accent:'#8FA878', fog:'#0E1614' },
    { base:'#191817', cell:'#272420', accent:'#B06848', fog:'#111416' },
    { base:'#201B16', cell:'#2E261E', accent:'#D2A066', fog:'#1E1914' }
  ]
};
const ART_DEFS = {
  /* ---------- 方向 A · 锈炉余烬 RUSTFORGE：冷青铸铁暗色工业 + 暖锈砖 + 余烬点光 ---------- */
  forge: {
    key:'forge', id:'A', name:'锈炉余烬',
    tok: {
      void:'#0B0E11', voidRgb:'#050709', voidColor:0x0B0E11,
      player:'#F2A33C', playerHi:'#FFE0A8', enemyAlert:'#FF4D5E', enemyCore:'#FFE9C4',
      rim:'#FFF4DC', alertHot:'#FFFFFF',
      energy:'#FFB24A', energyCore:'#FFE9C4',
      brass:'#C8A468', brassRim:'#E8CE96', brassDark:'#6E5630', brassPrimer:'#4E3B20',
      tailSmoke:'#B4B2AE', tailSmokeSand:'#8893A8',
      brickBase:'#4C3830', brickFace:'#8E6249', brickHi:'#B48A6B',
      steelBase:'#46565F', steelFace:'#6C8290', steelHi:'#A6C0CC', steelDark:'#1C252B',
      waterDeep:'#061A20', waterShallow:'#0D3038', waterGlint:'#8FB8B0',
      rust:'#8A4B2A', rustDark:'#5A2E1C', soot:'#0A0C0D', ivory:'#F5F1E8',
      primary:'#E8A24A', primaryHi:'#FFE0A8', accent:'#6FC9C0', text:'#F5F1E8', muted:'#AEB9BF',
      danger:'#FF5A5F', good:'#9FE6C8', border:'#3A4A52',
      panel:'rgba(16,20,24,0.86)', panelSolid:'#101418', panelRgb:'#101418', panel2Rgb:'#171C20',
      panelHiRgb:'#263038', overlayRgb:'#080A0C'
    },
    css:{ glow:'rgba(255,170,90,0.10)', frame:'#1A2228' },
    themeGrid:'rgba(140,190,200,0.10)', themeTintA:0.07,
    atmoTop:0.05, atmoBottom:0.0,
    light: {
      hemiSky:0x8FA6B6, hemiGround:0x30271F, hemiInt:0.92,
      keyColor:0xFFB46B, keyDir:[-0.58,0.74,-0.34], keyInt:0.92,
      fillColor:0xD2E2FF, fillDir:[0.50,0.30,0.60], fillInt:0.36,
      rimColor:0xFFFFFF, rimDir:[0,0.3,-0.6], rimInt:0.0,
      bias:-0.0006, normalBias:1.4, shadow:[512,1024,2048],
      pointTints:[[255,138,60],[111,201,192],[255,233,196]], pointBase:1.25, pointDistMul:1.0,
      theme1:{ keyColor:0xFFA45C, keyMul:1.10, hemiMul:0.95, pointMul:1.2 },
      reflAmbient:0xFFF2E6, reflAmbientInt:0.58, reflDirColor:0xD2E2FF, reflDirInt:0.55,
      atmoLight:[111,201,192], atmoLightAmt:0.06,
      envTop:0x9DB4C4, envMid:0xFFC27A, envHorizon:0x4A362A, envBottom:0x201812, envGlow:0.85
    },
    post: {
      bloomHigh:{ th:0.84, st:0.85, knee:0.22, iters:2, scale:4 },
      bloomMid: { th:0.88, st:0.62, knee:0.22, iters:2, scale:6 },
      css:'saturate(1.05)', vignette:0.09, grain:0.010   // P1b-6：暗角 0.09 / 颗粒 0.010（A 规范 0.08–0.10 / 0.008–0.012；H 合成内生效，颗粒仅高档）
    },
    // 管线 H（HDR）合成参数：ACES 曝光/对比/饱和 + 暗部冷青/高光暖琥珀染色；fxaa 高档开启
    hdr:{ exposure:1.18, contrast:1.0, saturation:1.02, whiteBoost:0.08, shadowTint:[0.97, 1.0, 1.03], highTint:[1.02, 1.0, 0.97], fxaa:true },
    mat: {
      floor:{ metal:0.12, rough:0.86, env:0.42 },
      brick:{ metal:0.0, rough:0.90, env:0.30, bump:0.05 },
      steel:{ metal:0.72, rough:0.42, env:1.05, bump:0.06 },
      hull:{ metal:0.38, rough:0.52, env:0.22 }, turret:{ metal:0.42, rough:0.50, env:0.22 },
      dark:{ metal:0.50, rough:0.55, env:0.50 }, track:{ metal:0.70, rough:0.60, env:0.50 },
      enemy:{ metal:0.60, rough:0.45, env:0.45 }, enemyTurret:{ metal:0.62, rough:0.42, env:0.45 },
      enemySat:1.0, enemyLight:1.0,
      treadBase:'#9AA3AB', treadGroove:'#343B40',
      wear:0.55, flashRGB:[1.0,0.92,0.78], fxBoost:1.0, contact:0.25, floorGrain:0.030
    },
    water:{ reflHigh:0.72, reflMid:0.58, reflMul:1.65, wave:1.0, glint:0.06 },
    wx:{ 1:{ n:64, r:255, g:150, b:96 } },
    scorch:'#07080A'
  },
  /* ---------- 方向 B · 熔金黎明 GILDED FOUNDRY：晨光金雾 + 抛光黄铜 + 象牙高光 + 高饱和金橙能量 ---------- */
  gilded: {
    key:'gilded', id:'B', name:'熔金黎明',
    tok: {
      void:'#241912', voidRgb:'#241912', voidColor:0x241912,
      player:'#FFB93C', playerHi:'#FFF2C8', enemyAlert:'#FF3B4A', enemyCore:'#FFF2E2',
      energy:'#FFB326', energyCore:'#FFF6D8',
      brass:'#D2AE72', brassRim:'#F0D6A0', brassDark:'#765C34', brassPrimer:'#523E22',
      tailSmoke:'#B4B2AE', tailSmokeSand:'#8893A8',
      brickBase:'#6E4A32', brickFace:'#B07E52', brickHi:'#E6BC8A',
      steelBase:'#8A6A32', steelFace:'#C89A4A', steelHi:'#F6D994', steelDark:'#3A2A14',
      waterDeep:'#123640', waterShallow:'#1F5A64', waterGlint:'#FFE2A0',
      rust:'#9A5A2E', rustDark:'#5A3420', soot:'#1A140E', ivory:'#F3E7CF',
      primary:'#F4C558', primaryHi:'#FFE9A8', accent:'#FF8A3C', text:'#FFF3DC', muted:'#C9B08E',
      danger:'#FF5A66', good:'#CDEB9A', border:'#8A6A32',
      panel:'rgba(44,30,20,0.88)', panelSolid:'#2C1E14', panelRgb:'#2C1E14', panel2Rgb:'#3A2718',
      panelHiRgb:'#4A3320', overlayRgb:'#1A110C'
    },
    css:{ glow:'rgba(255,190,90,0.12)', frame:'#5A4220' },
    themeGrid:'rgba(255,225,170,0.14)', themeTintA:0.09,
    atmoTop:0.24, atmoBottom:0.04,
    light: {
      hemiSky:0xFFEBD0, hemiGround:0x5A3A24, hemiInt:0.72,
      keyColor:0xFFD9B2, keyDir:[-0.48,0.80,-0.36], keyInt:0.98,
      fillColor:0xFF9C4A, fillDir:[0.55,0.35,0.55], fillInt:0.26,
      rimColor:0xFFFFFF, rimDir:[0,0.3,-0.6], rimInt:0.0,
      bias:-0.0006, normalBias:1.4, shadow:[512,1024,2048],
      pointTints:[[255,154,74],[159,224,255],[255,242,216]], pointBase:1.40, pointDistMul:1.0,
      theme1:{ keyColor:0xFFAE6A, keyMul:1.18, hemiMul:1.0, pointMul:1.25 },
      reflAmbient:0xFFF0DC, reflAmbientInt:0.60, reflDirColor:0xFFD9B2, reflDirInt:0.55,
      atmoLight:[255,210,150], atmoLightAmt:0.09,
      envTop:0xE6C48E, envMid:0xC09050, envHorizon:0x4A321C, envBottom:0x1E140C, envGlow:0.55
    },
    post: {
      bloomHigh:{ th:0.86, st:0.72, knee:0.24, iters:2, scale:4 },
      bloomMid: { th:0.90, st:0.52, knee:0.24, iters:2, scale:6 },
      css:'contrast(1.05) saturate(1.12) brightness(1.03)', vignette:0.10, grain:0.0
    },
    mat: {
      floor:{ metal:0.15, rough:0.72, env:0.28 },
      brick:{ metal:0.0, rough:0.82, env:0.25, bump:0.05 },
      steel:{ metal:0.88, rough:0.24, env:0.85, bump:0.05 },
      hull:{ metal:0.58, rough:0.28, env:0.30 }, turret:{ metal:0.62, rough:0.26, env:0.30 },
      dark:{ metal:0.60, rough:0.45, env:0.30 }, track:{ metal:0.80, rough:0.45, env:0.30 },
      enemy:{ metal:0.62, rough:0.34, env:0.30 }, enemyTurret:{ metal:0.65, rough:0.32, env:0.30 },
      enemySat:1.08, enemyLight:1.08, playerMix:0.22,
      treadBase:'#D8C090', treadGroove:'#8A6A32',
      wear:0.22, flashRGB:[1.0,0.96,0.84], fxBoost:1.15, contact:0.16, floorGrain:0.020
    },
    water:{ reflHigh:0.80, reflMid:0.62, reflMul:1.65, wave:0.8, glint:0.10 },
    wx:{ 1:{ n:64, r:255, g:176, b:96 } },
    scorch:'#2A1D14'
  },
  /* ---------- 方向 C · 铸钢写实 FORGED REALISM：风化枪钢 + 真实锈蚀/划痕 + 低饱和长影 + 克制 Bloom ---------- */
  steel: {
    key:'steel', id:'C', name:'铸钢写实',
    tok: {
      void:'#0A0B0C', voidRgb:'#0A0B0C', voidColor:0x0A0B0C,
      player:'#E09A3A', playerHi:'#FFE2BC', enemyAlert:'#E04A52', enemyCore:'#FFE3C4',
      energy:'#E8993C', energyCore:'#FFE6C6',
      brass:'#C8A468', brassRim:'#E8CE96', brassDark:'#6E5630', brassPrimer:'#4E3B20',
      tailSmoke:'#B4B2AE', tailSmokeSand:'#8893A8',
      brickBase:'#57483D', brickFace:'#7A6658', brickHi:'#9F8C7C',
      steelBase:'#3E474D', steelFace:'#58656C', steelHi:'#8FA0A8', steelDark:'#1D2327',
      waterDeep:'#0A1A1F', waterShallow:'#17353B', waterGlint:'#A8CFC9',
      rust:'#6E3E28', rustDark:'#4A2C1E', soot:'#121314', ivory:'#E9E5DD',
      primary:'#C9964A', primaryHi:'#FFE2BC', accent:'#7EA6B0', text:'#E9E5DD', muted:'#8B949B',
      danger:'#E05A5E', good:'#A9C4B8', border:'#5A6468',
      panel:'rgba(20,23,26,0.90)', panelSolid:'#14171A', panelRgb:'#14171A', panel2Rgb:'#191D20',
      panelHiRgb:'#252B2F', overlayRgb:'#08090A'
    },
    css:{ glow:'rgba(200,212,220,0.07)', frame:'#1C2125' },
    themeGrid:'rgba(160,175,180,0.08)', themeTintA:0.06,
    atmoTop:0.36, atmoBottom:0.10,
    light: {
      hemiSky:0x9FB1BD, hemiGround:0x262019, hemiInt:0.45,
      keyColor:0xFFE8D2, keyDir:[-0.62,0.64,-0.45], keyInt:1.18,
      fillColor:0xDCE8FF, fillDir:[0.60,0.28,0.55], fillInt:0.20,
      rimColor:0xFFF2E4, rimDir:[0.30,0.45,-0.70], rimInt:0.30,
      bias:-0.0005, normalBias:1.6, shadow:[1024,2048,3072],
      pointTints:[[255,160,90],[143,200,216],[255,230,204]], pointBase:1.02, pointDistMul:0.8,
      theme1:{ keyColor:0xFFB070, keyMul:1.28, hemiMul:1.0, pointMul:1.1 },
      reflAmbient:0xE6EEF2, reflAmbientInt:0.50, reflDirColor:0xDCE8FF, reflDirInt:0.48,
      atmoLight:[200,212,220], atmoLightAmt:0.05,
      envTop:0x9FB1BD, envMid:0xD8C8B4, envHorizon:0x4A4A48, envBottom:0x16140F, envGlow:0.45
    },
    post: {
      bloomHigh:{ th:0.92, st:0.42, knee:0.12, iters:2, scale:4 },
      bloomMid: { th:0.94, st:0.32, knee:0.12, iters:1, scale:5 },
      css:'contrast(1.10) saturate(0.85) brightness(0.98)', vignette:0.28, grain:0.030
    },
    mat: {
      floor:{ metal:0.15, rough:0.86, env:0.22 },
      brick:{ metal:0.0, rough:0.94, env:0.18, bump:0.09 },
      steel:{ metal:1.0, rough:0.55, env:0.55, bump:0.12 },
      hull:{ metal:0.35, rough:0.58, env:0.26 }, turret:{ metal:0.40, rough:0.55, env:0.26 },
      dark:{ metal:0.70, rough:0.60, env:0.28 }, track:{ metal:0.90, rough:0.50, env:0.28 },
      enemy:{ metal:0.55, rough:0.50, env:0.26 }, enemyTurret:{ metal:0.58, rough:0.48, env:0.26 },
      enemySat:0.80, enemyLight:0.97, playerMix:0.45,
      treadBase:'#AAB0B4', treadGroove:'#2A2D2F',
      wear:0.95, flashRGB:[1.0,0.90,0.78], fxBoost:0.85, contact:0.32, floorGrain:0.035
    },
    water:{ reflHigh:0.92, reflMid:0.62, reflMul:1.65, wave:0.55, glint:0.05 },
    wx:{ 1:{ n:48, r:255, g:154, b:90 } },
    scorch:'#0B0C0D'
  }
};

/* ?art= 解析（仅 URL，不写存档） */
const ART_KEY = (function(){
  try{
    let k = String(new URLSearchParams(location.search).get('art') || '').toLowerCase().trim();
    k = ({ a:'forge', b:'gilded', c:'steel', '1':'forge', '2':'gilded', '3':'steel', rustforge:'forge', forged:'steel' })[k] || k;
    return ART_DEFS[k] ? k : 'forge';
  }catch(e){ return 'forge'; }
})();
const ART = ART_DEFS[ART_KEY];

/* ---------- v47.2 无障碍：色弱配色（红绿色弱 rg / 蓝黄色弱 by） ----------
   只覆盖「敌方/预警」专色 enemyAlert；玩家琥珀、地图、UI 不动（enemyCore/alertHot 保持原值）。
   色板依据（Machado 2009 严重度 1.0 模拟，线性 sRGB，Lab CIE76 ΔE，见 tests-access/cvd-sim.mjs）：
     rg 品红 #FF4DA6：与玩家琥珀 ΔE protan 84–98 / deutan 61–72（原警示红仅 47–57 / 28–30）；
     by 玫瑰红 #FF2E63：tritan 下与玩家琥珀 ΔE 47–58、暖橙主题强调色 23–32、水面 111–115、白芯 85–94。
   cb='off' 时所有派生函数返回原硬编码串，画面/数值逐字节不变。 */
const CB_PAL = {
  rg: { enemyAlert:'#FF4DA6' },
  by: { enemyAlert:'#FF2E63' }
};
const _cbBaseTok = {};
function cbIsOn(){ return OPT.cb === 'rg' || OPT.cb === 'by'; }
function applyCbMode(){
  const mode = cbIsOn() ? OPT.cb : 'off';
  const tok = ART.tok;
  if(_cbBaseTok.enemyAlert === undefined) _cbBaseTok.enemyAlert = tok.enemyAlert;
  const pal = mode === 'off' ? null : CB_PAL[mode];
  tok.enemyAlert = (pal && pal.enemyAlert) || _cbBaseTok.enemyAlert;
  // GL 侧缓存色（敌弹材质 / 火焰池）随 token 刷新；GL 未初始化或被禁用时安全跳过（初始化时直接读取新 token）
  try{ if(typeof glApplyAlertColors === 'function') glApplyAlertColors(); }catch(e){}
  return mode;
}
/* 预警 15% 填充：off 返回原串 'rgba(255,74,94,0.15)'，cb 开时按 enemyAlert 派生 */
function cbAlertFill(a){
  if(!cbIsOn()) return 'rgba(255,74,94,' + a + ')';
  const c = hexRgb(ART.tok.enemyAlert);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}
/* 预警加色辉光/外环 RGB 三元组：off 返回原字面量，cb 开时按 enemyAlert 向白混入（hot 更亮） */
function cbAlertGlowRGB(hot){
  if(!cbIsOn()) return hot ? '255,190,120' : '255,180,210';
  const c = hexRgb(ART.tok.enemyAlert), k = hot ? 0.62 : 0.50;
  return Math.round(c[0] + (255 - c[0]) * k) + ',' + Math.round(c[1] + (255 - c[1]) * k) + ',' + Math.round(c[2] + (255 - c[2]) * k);
}
/* 2D 敌弹（拖尾/弹体）：off 返回原字面量，cb 开时按 enemyAlert 派生（拖尾=原色，弹体=向白混 42%） */
function cbEnemyShot(part, a){
  if(!cbIsOn()) return part === 'trail' ? ('rgba(255,120,140,' + a + ')') : '#ffc0cc';
  const c = hexRgb(ART.tok.enemyAlert);
  if(part === 'trail') return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  return 'rgb(' + Math.round(c[0] + (255 - c[0]) * 0.42) + ',' + Math.round(c[1] + (255 - c[1]) * 0.42) + ',' + Math.round(c[2] + (255 - c[2]) * 0.42) + ')';
}
applyCbMode();

/* ?seed=N：mulberry32 固定「游戏随机流」grnd()（仅调试/截图样张用，保证同 URL 可复现）。
   注意：不覆盖 Math.random —— three.js 的 generateUUID 等内部也调用 Math.random，若与游戏共用一个流，
   任何新增 THREE 对象都会推移序列、改变地图/敌位（P0 修复时定位到的样张不确定根因）。 */
function grndMake(seed){                  // v46：抽取为可复用工厂（与 ?seed= 原实现逐位一致）
  let s = seed >>> 0;
  return function(){
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let URLSeed = null;                       // v47 事件线：?seed=N 的原始值（S.runSeed 取它；不参与每日）
let _grnd = Math.random;
(function(){
  try{
    const m = /[?&]seed=(-?\d+)/.exec(location.search);
    if(!m) return;
    URLSeed = +m[1];
    _grnd = grndMake(URLSeed);
  }catch(e){}
})();
const _grndDefault = _grnd;               // v46：普通模式随机流（URL ?seed= 或 Math.random）
let _grndSeeded = false;                  // v46：每日挑战是否临时接管了随机流
function grndSeed(seed){ _grnd = grndMake(seed); _grndSeeded = true; }
function grndRestore(){ if(_grndSeeded){ _grnd = _grndDefault; _grndSeeded = false; } }
function grnd(){ return _grnd(); }
/* v49.2：渲染侧私有随机流（视觉抖动 / 尘 / 碎屑 / 底板噪声），与玩法流 _grnd 隔离：不推进玩法随机流、不受 grndSeed/grndRestore 影响。
   启动阶段（模块加载 + 首轮 fit/rebuildFilters）保持旧行为（v492BootCompat=true 时仍消耗玩法流），以维持 v46.0.0 集成基线逐字节；
   主循环初始化结束（63-main-loop）置 v492BootCompat=false 后，所有视觉消费只走 _grndVis。 */
let _grndVis = grndMake(0x51ED5EED);
let v492BootCompat = true;
function grndVis(){ return v492BootCompat ? _grnd() : _grndVis(); }
const rndV  = (a,b) => a + grndVis()*(b-a);
const rndiV = (a,b) => Math.floor(a + grndVis()*(b-a));

/* WA3 主题波峰高光色（低饱和、强度 ≤0.08；由 TH(i) 提供给水面 shader） */
const WATER_HI = [
  { hi:'#C9A2B4', amt:0.05 },   // 0 荒野：暮玫瑰
  { hi:'#E8B27E', amt:0.07 },   // 1 熔炉：暖橙
  { hi:'#8FBF9F', amt:0.06 },   // 2 泥沼：青绿
  { hi:'#D09A6E', amt:0.06 },   // 3 废墟：锈橙
  { hi:'#D8C08A', amt:0.07 }    // 4 砂岩：暖金
];
/* 主题 × 画风 → 渲染用主题对象（带缓存，不改原 THEMES） */
const _thCache = {};
function TH(i){
  i = (((i|0) % THEMES.length) + THEMES.length) % THEMES.length;
  const key = ART_KEY + '|' + i;
  if(_thCache[key]) return _thCache[key];
  const base = THEMES[i];
  const c = (ART_THEME_COLORS[ART_KEY] && ART_THEME_COLORS[ART_KEY][i]) || { base:base.base, cell:base.cell, accent:'#FFB060', fog:'#0b0e11' };
  const t = { n: base.n, base: c.base, cell: c.cell, accent: c.accent, fog: c.fog, fogRgb: hexRgb(c.fog), grid: ART.themeGrid,
              waterDeep: ART.tok.waterDeep, waterShallow: ART.tok.waterShallow, waterGlint: ART.tok.waterGlint,
              waterHi: (WATER_HI[i] || WATER_HI[1]).hi, waterHiAmt: (WATER_HI[i] || WATER_HI[1]).amt };
  const a = hexRgb(c.accent);
  t.tint = [a[0], a[1], a[2], ART.themeTintA];
  t.light = ART.light.atmoLight;
  return (_thCache[key] = t);
}

/* UI 颜色总闸：Canvas2D 的 fillStyle/strokeStyle/shadowColor 按 token 表改写（只换色，不动布局/命中区） */
const _uiGate = { map:null, rules:null };
function buildUiGate(){
  const t = ART.tok, map = {};
  const put = (arr, v) => { for(const k of arr) map[k] = v; };
  put(['#ffb060','#ff9c4a'], t.primary);
  put(['#ffd79a','#ffe0a8','#ffd0a0','#ffe6b8','#ffd08a','#ffe9c4','#ffcf8a','#fff6d0'], t.primaryHi);
  put(['#8fd0ff','#8fe3ff','#bfeeff'], t.accent);
  put(['#9fe6c8','#7fe0a8'], t.good);
  put(['#0b0912','#0a0810','#08070c'], t.void);
  put(['#ded6f2','#c8c0e0','#e2dcf2','#e8e0ff'], t.text);
  put(['#ff7da8'], t.danger);
  const pr = [
    ['rgba(255,176,96,', t.primary], ['rgba(255,150,60,', t.primary], ['rgba(255,140,60,', t.primary],
    ['rgba(255,200,150,', t.primaryHi], ['rgba(255,209,160,', t.primaryHi], ['rgba(255,190,120,', t.primaryHi], ['rgba(255,200,130,', t.primaryHi],
    ['rgba(255,220,140,', t.primaryHi],
    ['rgba(255,190,210,', t.danger], ['rgba(255,110,140,', t.danger], ['rgba(255,125,168,', t.danger], ['rgba(255,100,150,', t.danger],
    ['rgba(255,120,90,', t.danger], ['rgba(255,95,110,', t.danger],
    ['rgba(143,208,255,', t.accent], ['rgba(170,220,255,', t.accent], ['rgba(125,215,255,', t.accent], ['rgba(80,170,255,', t.accent],
    ['rgba(118,138,168,', t.muted], ['rgba(190,182,215,', t.muted], ['rgba(170,162,200,', t.muted], ['rgba(150,142,180,', t.muted], ['rgba(140,132,170,', t.muted],
    ['rgba(225,218,248,', t.text], ['rgba(215,208,240,', t.text],
    ['rgba(200,190,230,', t.border], ['rgba(110,98,150,', t.border], ['rgba(105,94,145,', t.border], ['rgba(96,86,132,', t.border],
    ['rgba(170,145,210,', t.primary], ['rgba(150,135,190,', t.primary], ['rgba(190,160,240,', t.primary],
    ['rgba(22,18,32,', t.panelRgb], ['rgba(20,16,30,', t.panelRgb], ['rgba(24,20,34,', t.panelRgb], ['rgba(26,22,40,', t.panelRgb],
    ['rgba(28,24,42,', t.panel2Rgb],
    ['rgba(40,32,56,', t.panelHiRgb], ['rgba(60,48,84,', t.panelHiRgb], ['rgba(56,46,78,', t.panelHiRgb],
    ['rgba(120,105,160,', t.border], ['rgba(160,150,195,', t.border], ['rgba(100,110,150,', t.border],
    ['rgba(180,172,205,', t.text], ['rgba(180,190,215,', t.muted],
    ['rgba(245,241,232,', t.text], ['rgba(232,228,218,', t.text],
    ['rgba(180,150,220,', t.primary], ['rgba(200,192,230,', t.text],
    ['rgba(5,4,9,', t.voidRgb], ['rgba(4,3,8,', t.overlayRgb], ['rgba(8,7,12,', t.overlayRgb], ['rgba(6,5,10,', t.overlayRgb]
  ];
  _uiGate.map = map;
  _uiGate.rules = pr.map(([p, c]) => { const q = hexRgb(c); return [p, q[0]+','+q[1]+','+q[2]]; });
}
function uiColorGate(v){
  if(typeof v !== 'string') return v;
  const m = _uiGate.map; if(m){ const hit = m[v]; if(hit) return hit; }
  const rules = _uiGate.rules;
  if(rules){
    for(let i = 0; i < rules.length; i++){
      const r = rules[i];
      if(v.lastIndexOf(r[0], 0) === 0) return 'rgba(' + r[1] + ',' + v.slice(r[0].length);
    }
  }
  return v;
}
function installUiColorGate(){
  buildUiGate();
  try{
    const proto = CanvasRenderingContext2D.prototype;
    for(const prop of ['fillStyle','strokeStyle','shadowColor']){
      if(ctx['__artGate_' + prop]) continue;
      const d = Object.getOwnPropertyDescriptor(proto, prop); if(!d || !d.set) continue;
      Object.defineProperty(ctx, prop, {
        configurable:true,
        get(){ return d.get.call(ctx); },
        set(v){ d.set.call(ctx, uiColorGate(v)); }
      });
      ctx['__artGate_' + prop] = 1;
    }
  }catch(e){}
}
installUiColorGate();
try{
  cv.style.boxShadow = '0 0 70px ' + ART.css.glow + ', 0 0 0 1px ' + ART.css.frame;
}catch(e){}

const WAVE_TYPES = {
  normal:  { n:'常规', mult:1.00, mix:[0.42,0.22,0.18,0.18] },
  rush:    { n:'突袭', mult:1.05, mix:[0.28,0.60,0.02,0.10], side:true },
  drop:    { n:'空降', mult:1.05, mix:[0.28,0.60,0.02,0.10] },   // v48 空降潮（仅 drop_ops 词缀触发，不进标准循环）
  siege:   { n:'围城', mult:1.10, mix:[0.40,0.24,0.20,0.16], corners:true },
  snipe:   { n:'狙击', mult:0.82, mix:[0.30,0.16,0.52,0.02], far:true },
  armor:   { n:'重装', mult:0.88, mix:[0.36,0.08,0.16,0.40] },
  fortress:{ n:'要塞', mult:0.60, mix:[0.50,0.14,0.20,0.16], boss:true }
};
function waveTypeFor(w){
  if(w % 10 === 0) return 'fortress';
  return ['normal','rush','siege','snipe','armor'][(w-1) % 5];
}

function paint(gx,gy,v){
  if(gx<1||gy<1||gx>GW-2||gy>GH-2) return;
  if(grid[gy*GW+gx]!==0) return;
  setTile(gx,gy,v);
}
function blobM(cx, cy, w, h, kind){
  for(let y=cy;y<cy+h;y++) for(let x=cx;x<cx+w;x++){
    paint(x,y,kind); paint(GW-1-x,y,kind);
  }
}
function genWild(){
  for(let i=0;i<4;i++) blobM(rndi(3,GW/2-3), rndi(3,GH-4), rndi(2,3), rndi(2,3), BRICK);
  for(let i=0;i<3;i++) blobM(rndi(4,GW/2-3), rndi(4,GH-5), 2, 2, GRASS);
}
function genFactory(){
  for(let r=0;r<3;r++){
    const gy = 3 + r*Math.floor((GH-6)/3);
    const g1 = rndi(4, Math.floor(GW*0.4));
    const g2 = rndi(Math.floor(GW*0.6), GW-5);
    for(let x=2;x<GW-2;x++){
      if(Math.abs(x-g1) < 3 || Math.abs(x-g2) < 3) continue;
      paint(x, gy, STEEL);
    }
  }
  for(let i=0;i<5;i++) blobM(rndi(3,GW/2-3), rndi(3,GH-4), rndi(2,3), rndi(2,3), BRICK);
  for(let i=0;i<4;i++) blobM(rndi(4,GW/2-3), rndi(4,GH-5), 2, 2, WATER);
}
function genSwamp(){
  for(let i=0;i<3;i++){
    const cx=rndi(4,GW/2-4), cy=rndi(3,GH-5);
    blobM(cx,cy,rndi(4,7),rndi(3,5),WATER);
    blobM(cx+1,cy+1,3,2,WATER);
  }
  for(let i=0;i<6;i++) blobM(rndi(3,GW/2-3), rndi(3,GH-4), rndi(2,4), rndi(2,3), GRASS);
  for(let i=0;i<3;i++) blobM(rndi(3,GW/2-3), rndi(3,GH-4), 2, 2, BRICK);
}
function genRuins(){
  for(let y=3;y<GH-3;y++) for(let x=2;x<GW-2;x++){
    if(grnd() < 0.40) paint(x,y,BRICK);
  }
  for(let i=0;i<12;i++){
    const cx=rndi(3,GW-4), cy=rndi(3,GH-5), r=rndi(2,3);
    for(let y=cy-r;y<=cy+r;y++) for(let x=cx-r;x<=cx+r;x++) setTile(x,y,0);
  }
  for(let i=0;i<4;i++) blobM(rndi(4,GW/2-3), rndi(4,GH-5), 2, 2, GRASS);
}
function genFortress(){
  for(let gx=7; gx<GW-4; gx+=8){
    const door = rndi(3, GH-5);
    for(let y=2;y<GH-2;y++){
      if(Math.abs(y-door) < 3) continue;
      paint(gx,y,STEEL); paint(GW-1-gx,y,STEEL);
    }
  }
  for(let gy=6; gy<GH-4; gy+=8){
    const door = rndi(3, GW-5);
    for(let x=2;x<GW-2;x++){
      if(Math.abs(x-door) < 3) continue;
      paint(x,gy,STEEL);
    }
  }
  for(let i=0;i<5;i++) blobM(rndi(3,GW/2-3), rndi(3,GH-4), 2, 2, BRICK);
}

function genMap(){
  decals = [];
  newGrid();
  const th = (S.theme||0) % THEMES.length;
  if(th===0) genWild();
  else if(th===1) genFactory();
  else if(th===2) genSwamp();
  else if(th===3) genRuins();
  else genFortress();

  const half = GW>>1;
  for(let x=2;x<GW-2;x++){ if(tileIdx(x,GH-6)===BRICK) setTile(x,GH-6,0); }
  for(let y=2;y<GH-2;y++){ if(tileIdx(half-1,y)===BRICK) setTile(half-1,y,0); }
  for(let y=GH-4;y<GH-1;y++) for(let x=half-3;x<half+3;x++) setTile(x,y,0);
  for(const [cx,cy] of [[2,2],[GW-5,2],[2,GH-5],[GW-5,GH-5]])
    for(let y=cy;y<cy+2;y++) for(let x=cx;x<cx+2;x++) setTile(x,y,0);
}
