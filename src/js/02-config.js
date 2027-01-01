/* ---------- 3D 视图参数 ----------
   正交俯视 + 倾角 TILT：世界 (x,y) 在屏幕上纵向压缩 cos，高度 z 沿屏幕纵向
   偏移 -z*sin。所有绘制仍然发生在「压扁后的 2D 空间」，高度等价于向上平移
   z*tan(TILT)。碰撞、弹道、AI 全部留在原平面，渲染层单独完成立体化。 */
let TILT = 28 * Math.PI / 180;          // 相机俯仰角（弧度）：0=正俯视，90=贴地平线，>90=看板底面（仅展示模式）
let TILT_DEG = 33;                      // 归一化到 [0,360) 的俯仰角（OPT.tilt / HUD / 设置滑条用）
let COS_T = 1, SIN_T = 0, TAN_T = 0, COS_TA = 1;
/* v49.1.1「视角止血」：可玩俯仰只允许 0–V491_TILT_MAX（85°），180° 仅由独立「看板底面展示」模式使用。
   cos<0 即从底面看（仅 180° 展示及阻尼过渡穿过 90° 时出现）；sin<0 时高度向屏幕下方生长。
   COS_TA = |COS_T| 专供椭圆半径 / drawImage 高度 / 布局等不可为负的参数；世界矩阵仍用带符号的 COS_T。
   贴近地平线（90°）时 cos 夹到 ±0.05，避免 tan 无穷、地面压成零厚度（±2.9° 内略有近似）。 */
const V491_TILT_MAX = 85;               // v49.1.1：可玩俯仰上限（0–85°）；避开 90° 地平线奇异（准星/布局）
function applyTilt(deg){
  let d = ((+deg || 0) % 360 + 360) % 360;
  if(d >= 360) d -= 360;
  TILT_DEG = d;
  TILT = d * Math.PI / 180;
  let c = Math.cos(TILT);
  if(Math.abs(c) < 0.05) c = (c < 0 ? -0.05 : 0.05);
  COS_T = c;
  SIN_T = Math.sin(TILT);
  TAN_T = SIN_T / c;
  COS_TA = Math.abs(COS_T);
}
applyTilt(33);
let YAW = 0, SIN_YAW = 0, COS_YAW = 1;
function applyYaw(deg){
  // v49.1 自由视角：任意角归一到 (-180,180]（360° 自由环绕；旧 ±60° 限制移除）
  let d = ((+deg + 180) % 360 + 360) % 360 - 180;
  if(d <= -180) d = 180;
  YAW = d * Math.PI / 180;
  SIN_YAW = Math.sin(YAW);
  COS_YAW = Math.cos(YAW);
}
applyYaw(0);
const WALL_H_BRICK = 22;                // 砖墙矮一些
const WALL_H_STEEL = 40;                // 钢墙更高
function wallH3(t){ return t===STEEL ? WALL_H_STEEL : WALL_H_BRICK; }
const hullH3  = 13;                     // 车体高度
const turretH3= 4.5;                      // 炮塔额外高度
const bulletZ3= 9;                      // 弹丸离地高度

/* ---------- 分辨率 / 铺满适配 ----------
   纵向：在 14~21 行之间挑一个能让画布几乎铺满的整数倍率；
   横向：按剩余宽度铺满格数。
   画布本身铺满整个视口，世界居中绘制，边缝用背景色吃掉，
   所以既没有黑框，也不会有任何缩放插值造成的模糊。      */
let K = 1, DPR = 1, OX = 0, OY = 0, OYW = 0, PORTRAIT = false;
let ZS = 1, camX = 0, camY = 0, vx0 = 0, vy0 = 0;

function computeView(dt){
  const z = clamp(OPT.zoom || 1, 1, 2.2);
  ZS = K * z;
  const vw = W / z, vh = H / z;
  if(vw >= W - 0.5 && vh >= H - 0.5){
    vx0 = 0; vy0 = 0; camX = W/2; camY = H/2; return;
  }
  const tx = clamp(P.x, vw/2, W - vw/2);
  const ty = clamp(P.y, vh/2, H - vh/2);
  const k = (dt && dt > 0) ? (1 - Math.exp(-dt*14)) : 1;
  camX = (camX ? lerp(camX, tx, k) : tx);
  camY = (camY ? lerp(camY, ty, k) : ty);
  vx0 = clamp(camX - vw/2, 0, W - vw);
  vy0 = clamp(camY - vh/2, 0, H - vh);
  if(lastPtr.x >= 0 && !touchMode){
    const w = toWorld(lastPtr.x, lastPtr.y);
    mw.x = w.x; mw.y = w.y;
  }
}

function worldTf(){
  const zm = clamp(OPT.zoom || 1, 1, 2.2);
  const vw = W / zm, vh = H / zm;
  const ccx = vx0 + vw/2, ccy = vy0 + vh/2;
  const a = ZS * COS_YAW;
  const c = -ZS * SIN_YAW;
  const b = ZS * COS_T * SIN_YAW;
  const d = ZS * COS_T * COS_YAW;
  return [a, b, c, d,
    cv.width/2 + sx*K - (a*ccx + c*ccy),
    cv.height/2 + sy*K - (b*ccx + d*ccy)];
}
/* 高度 z 在 pre-transform 世界坐标里的偏移向量（相机 yaw 后仍保持屏幕竖直） */
function hx(z){ return -lift(z)*SIN_YAW; }
function hy(z){ return -lift(z)*COS_YAW; }
/* 当前可见区域在世界平面上的 AABB（含相机旋转） */
function viewBounds(){
  const zm = clamp(OPT.zoom || 1, 1, 2.2);
  const vw = W / zm, vh = H / zm;
  const ccx = vx0 + vw/2, ccy = vy0 + vh/2;
  const ex = Math.abs(COS_YAW)*vw/2 + Math.abs(SIN_YAW)*vh/2;
  const ey = Math.abs(SIN_YAW)*vw/2 + Math.abs(COS_YAW)*vh/2;
  return { x0:ccx-ex, y0:ccy-ey, x1:ccx+ex, y1:ccy+ey, w:ex*2, h:ey*2 };
}
/* 相机 yaw 后的精确可见性测试：把瓦片中心转到 (横向, 纵深) 相机坐标里判断 */
function tileVisible(gx, gy, margin){
  const zm = clamp(OPT.zoom || 1, 1, 2.2);
  const vw = W / zm, vh = H / zm;
  const ccx = vx0 + vw/2, ccy = vy0 + vh/2;
  const dx = (gx + 0.5)*T - ccx, dy = (gy + 0.5)*T - ccy;
  const m = margin == null ? 45 : margin;
  const u = dx*COS_YAW - dy*SIN_YAW;
  const d = dx*SIN_YAW + dy*COS_YAW;
  return Math.abs(u) <= vw/2 + m && Math.abs(d) <= vh/2 + m;
}
function projectDevice(x,y,z){
  if(RENDER_GL && GL) return glProjectDevice(x,y,z);
  const m = worldTf();
  const wx = x + hx(z||0), wy = y + hy(z||0);
  return { x: m[0]*wx + m[2]*wy + m[4], y: m[1]*wx + m[3]*wy + m[5] };
}
function worldToUI(x,y,z){
  const d = projectDevice(x,y,z);
  const tf = uiTf();
  return { x:(d.x - tf[4])/tf[0], y:(d.y - tf[5])/tf[3] };
}
const q = (v) => Math.round(v * K) / K;

/* 在 K = 1..6 里穷举，挑一个「铺满 + 视野合理」的组合。
   纵向被 cos(TILT) 压扁，所以行数要按 1/cos 放大才能真正铺满屏幕。 */
function chooseLayout(devW, devH){
  let best = null;
  for(let k=1;k<=6;k++){
    const gw = Math.floor(devW/(T*k));
    const gh = Math.floor(devH/(T*k*COS_TA));   // v49.1.1：布局取 |cos|（tilt>90 的展示/过渡不再退化）
    if(gw < 16 || gw > 56) continue;
    if(gh < 12 || gh > 56) continue;
    const fill = Math.min(gw*T*k/devW, gh*T*k*COS_TA/devH);
    // 偏好大视野：接近 26 行最好，同时轻微惩罚更大的整数倍率
    // （K 越大世界越小，3D 视角下会显得局促）
    const score = fill - Math.abs(gh-26)*0.008 - (k-1)*0.03;
    if(!best || score > best.score) best = {k:k, gw:gw, gh:gh, fill:fill, score:score};
  }
  if(!best){
    const k = Math.max(1, Math.min(6, Math.min(Math.floor(devW/(T*32)), Math.floor(devH/(T*20*COS_TA)))));
    best = {k:k, gw:32, gh:20, fill:0, score:0};
  }
  return best;
}

function remapGrid(oldGrid, oldGW, oldGH){
  const cw = Math.min(oldGW, GW), ch = Math.min(oldGH, GH);
  const ox = Math.floor((oldGW-cw)/2), oy = Math.floor((oldGH-ch)/2);
  const nx0 = Math.floor((GW-cw)/2), ny0 = Math.floor((GH-ch)/2);
  for(let y=0;y<ch;y++) for(let x=0;x<cw;x++){
    const sx = ox+x, sy = oy+y;
    // 旧图外框只是当时的边界，不能随扩展复制进新图内部形成闭合钢墙
    if(sx===0 || sy===0 || sx===oldGW-1 || sy===oldGH-1) continue;
    const v = oldGrid[sy*oldGW + sx];
    const tx = nx0+x, ty = ny0+y;
    if(tx>=1 && ty>=1 && tx<GW-1 && ty<GH-1) grid[ty*GW+tx] = v;
  }
  for(let x=0;x<GW;x++){ grid[x]=STEEL; grid[(GH-1)*GW+x]=STEEL; }
  for(let y=0;y<GH;y++){ grid[y*GW]=STEEL; grid[y*GW+GW-1]=STEEL; }
  mapVer++;   /* v46.1 perf P2：重映射后通知 glUpdateWalls 重建 */
  return { sx:(nx0-ox)*T, sy:(ny0-oy)*T };
}
function clearSafeZone(r){
  const cx=(P.x/T)|0, cy=(P.y/T)|0;
  for(let y=cy-r;y<=cy+r;y++) for(let x=cx-r;x<=cx+r;x++){
    if(x>0&&y>0&&x<GW-2&&y<GH-2) setTile(x,y,0);
  }
}
function onWorldResized(oldGrid, oldGW, oldGH){
  const active = (S.mode !== 'title' && S.mode !== 'garage');
  if(!active) return;
  if(oldGrid && oldGW && oldGH && oldGrid.length === oldGW*oldGH){
    // 运行中改变窗口/旋转屏幕：保留已有地图与进度，居中裁切或扩展，不重新生成关卡
    const sh = remapGrid(oldGrid, oldGW, oldGH);
    P.x = clamp(P.x + sh.sx, T+18, W-T-18);
    P.y = clamp(P.y + sh.sy, T+18, H-T-18);
    for(const e of enemies){
      e.x = clamp(e.x + sh.sx, T+18, W-T-18);
      e.y = clamp(e.y + sh.sy, T+18, H-T-18);
      e.vx = 0; e.vy = 0; e.stuck = 0; e.thinkT = 0;
    }
    for(const d of decals){ d.x += sh.sx; d.y += sh.sy; }
    bullets.length = 0; parts.length = 0; ghosts.length = 0; lights.length = 0; pops.length = 0; spawnLater.length = 0;
    clearSafeZone(1);
    flowDirty = true; flowT = 0;
  } else {
    genMap();
    P.x = clamp(P.x, T+18, W-T-18);
    P.y = clamp(P.y, T+18, H-T-18);
    for(const e of enemies){
      e.x = clamp(e.x, T+18, W-T-18);
      e.y = clamp(e.y, T+18, H-T-18);
    }
    bullets.length = 0;
    clearSafeZone(2);
    flowDirty = true; flowT = 0;
  }
}

function goFullscreen(){
  try{
    const el = document.documentElement;
    if(!document.fullscreenElement && el.requestFullscreen){
      const r = el.requestFullscreen({ navigationUI: 'hide' });
      if(r && r.catch) r.catch(()=>{});
    }
    if(screen.orientation && screen.orientation.lock){
      try{ screen.orientation.lock('landscape').catch(()=>{}); }catch(e){}
    }
  }catch(e){}
}

function fit(){
  DPR = Math.min(window.devicePixelRatio || 1, 4);
  const vw = document.documentElement.clientWidth  || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const devW = Math.max(2, Math.round(vw*DPR));
  const devH = Math.max(2, Math.round(vh*DPR));

  PORTRAIT = devH > devW * 1.05;
  const sc = chooseLayout(devW, devH);
  K  = Math.max(1, Math.min(8, sc.k));
  const gw = sc.gw, gh = sc.gh;

  if(gw !== GW || gh !== GH){
    const oldGrid = grid, oldGW = GW, oldGH = GH;
    GW = gw; GH = gh;
    W = GW*T; H = GH*T;
    grid  = new Uint8Array(GW*GH);
    mapVer++;   /* v46.1 perf P2：世界尺寸变化后通知 glUpdateWalls 重建 */
    shade = new Float32Array(GW*4*GH*4);
    for(let i=0;i<shade.length;i++) shade[i] = grndVis();   // v49.2：底板明度噪声走视觉私有流
    onWorldResized(oldGrid, oldGW, oldGH);
  }

  OX = Math.floor((devW - W*K)/2);
  OY  = Math.floor((devH - H*K)/2);          // UI / 菜单用完整 H
  OYW = Math.floor((devH - H*K*COS_TA)/2);    // 世界被纵向压扁，单独居中（v49.1.1：取 |cos|，底面展示也居中）

  cv.width  = devW;
  cv.height = devH;
  cv.style.width  = vw + 'px';
  cv.style.height = vh + 'px';
  cv.style.left = '0px';
  cv.style.top  = '0px';
  ctx.imageSmoothingEnabled = false;
  if (typeof glFit === 'function') glFit();
  if (typeof computeView === 'function') computeView();
  if (typeof rebuildFilters === 'function') rebuildFilters();
}
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 150));
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);

/* ---------- 工具 ---------- */
const rnd  = (a,b) => a + grnd()*(b-a);
const rndi = (a,b) => Math.floor(a + grnd()*(b-a));
const clamp= (v,a,b) => v<a?a:(v>b?b:v);
const lerp = (a,b,t) => a + (b-a)*t;
const TAU  = Math.PI*2;
function angLerp(a,b,t){
  const d = ((b - a + Math.PI*3) % TAU) - Math.PI;
  return a + d*t;
}
function store(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function load(k){ try{ return localStorage.getItem(k)||''; }catch(e){ return ''; } }

/* ---------- 设置 ---------- */
const TUT_VERSION = 2, TUT_STEP_DONE = 3;
function tutNew(done, skipped){
  return { version:TUT_VERSION, done:!!done, skipped:!!skipped, step:done ? TUT_STEP_DONE : 0,
           seen:{}, input:'auto', replayCount:0 };
}
function tutNormalize(raw, legacyDone){
  const t = tutNew(!!legacyDone, false);
  if(!raw || typeof raw !== 'object') return t;
  // 未知的更高版本不强迫老玩家重看；已知的旧布尔字段仍由 legacyDone 承接。
  if(typeof raw.version !== 'number' || raw.version > TUT_VERSION){
    t.done = true; t.step = TUT_STEP_DONE; return t;
  }
  if(raw.version !== TUT_VERSION) return t;
  t.done = !!raw.done;
  t.skipped = !!raw.skipped;
  let st = (typeof raw.step === 'number' && isFinite(raw.step)) ? Math.round(raw.step) : 0;
  if(st >= TUT_STEP_DONE){ t.done = true; st = TUT_STEP_DONE; }
  t.step = t.done ? TUT_STEP_DONE : Math.max(0, Math.min(2, st));
  t.seen = (raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen)) ? Object.assign({}, raw.seen) : {};
  t.input = (raw.input === 'kb' || raw.input === 'touch') ? raw.input : 'auto';
  t.replayCount = (typeof raw.replayCount === 'number' && isFinite(raw.replayCount)) ? Math.max(0, Math.floor(raw.replayCount)) : 0;
  return t;
}
/* ---------- v47.2：键盘按键重绑定（OPT.keys 默认值 + 读档校验 + 键码显示标签） ---------- */
const KEY_DEFS = { up:'KeyW', down:'KeyS', left:'KeyA', right:'KeyD', fire:'Space', dash:'ShiftLeft', view:'KeyV', scan:'KeyC', full:'KeyF' };
const KEY_ROWS = [
  { id:'up',    label:'上移' },
  { id:'down',  label:'下移' },
  { id:'left',  label:'左移' },
  { id:'right', label:'右移' },
  { id:'fire',  label:'开火' },
  { id:'dash',  label:'冲刺' },
  { id:'view',  label:'切换视角' },
  { id:'scan',  label:'扫描线' },
  { id:'full',  label:'全屏' }
];
function keyDefaults(){ return Object.assign({}, KEY_DEFS); }
function normKeys(raw){
  // 只接受非空字符串；缺失键补默认；未知动作丢弃；非对象（旧档/坏档）→ 全默认
  const out = keyDefaults();
  if(raw && typeof raw === 'object' && !Array.isArray(raw)){
    for(const k in KEY_DEFS){
      const v = raw[k];
      if(typeof v === 'string' && v.length > 0 && v.length <= 40) out[k] = v;
    }
  }
  return out;
}
function keyFor(action){
  const k = (typeof OPT !== 'undefined' && OPT && OPT.keys) ? OPT.keys[action] : '';
  return (typeof k === 'string' && k) ? k : KEY_DEFS[action];
}
function keyLabel(code){
  if(typeof code !== 'string' || !code) return '';
  if(/^Key(.+)$/.test(code)) return code.slice(3);
  if(/^Digit(.+)$/.test(code)) return code.slice(5);
  if(/^F([1-9]|1[0-2])$/.test(code)) return code;
  const M = { Space:'Space', ShiftLeft:'Shift', ShiftRight:'Shift', ControlLeft:'Ctrl', ControlRight:'Ctrl',
    AltLeft:'Alt', AltRight:'Alt', Tab:'Tab', Enter:'Enter', NumpadEnter:'Enter', Backspace:'Backspace',
    ArrowUp:'↑', ArrowDown:'↓', ArrowLeft:'←', ArrowRight:'→', Escape:'Esc' };
  return Object.prototype.hasOwnProperty.call(M, code) ? M[code] : code;
}
const OPT = (function(){
  const o = { vol:0.32, music:0.55, shake:0.5, crt:true, sticks:true, assist:false, diff:1,
              load:{hull:0, turret:0, ammo:0, armor:0, track:0, gadget:0, engine:0, decal:0},
              col:{hull:0, turret:2, track:0, gadget:2}, ui:1.0, zoom:1.4, warm:0.65, themeAmt:1.0, tilt:33, yaw:0,
              tutorialDone:false, tutorial:null, perf:1, keys:keyDefaults(), cb:'off', reduceFlash:false };
  try{
    const raw = load('tincan.opt');
    if(raw){
      const p = JSON.parse(raw);
      for(const k in o){ if(k in p) o[k]=p[k]; }
      if(typeof p.gl === 'boolean') o.gl = p.gl;   // 3D 渲染开关由设置面板写入，默认对象里没有该键
      if(!('tutorialDone' in p)) o.tutorialDone = true;   // 有旧存档但缺字段：视为老玩家，不强制看引导
      if(typeof o.shake !== 'number') o.shake = o.shake ? 0.5 : 0;   // 旧存档迁移
      if(typeof o.music !== 'number') o.music = 0.55;
      o.music = Math.max(0, Math.min(1, o.music));
      if(!o.load || typeof o.load !== 'object') o.load = {hull:0,turret:0,ammo:0,armor:0,track:0,gadget:0,engine:0,decal:0};
      if(!o.col || typeof o.col !== 'object') o.col = {hull:0,turret:2,track:0,gadget:2};
      for(const k of ['hull','turret','ammo','armor','track','gadget','engine','decal']) if(typeof o.load[k] !== 'number') o.load[k]=0;
      for(const k of ['hull','turret','track','gadget']) if(typeof o.col[k] !== 'number') o.col[k]=0;
      if(typeof o.ui !== 'number') o.ui = 1.0;
      if(typeof o.zoom !== 'number') o.zoom = 1.4;
      if(typeof o.warm !== 'number') o.warm = 0.65;
      if(typeof o.themeAmt !== 'number') o.themeAmt = 1.0;
      if(typeof o.tilt !== 'number') o.tilt = 33;
      if(!isFinite(o.tilt)) o.tilt = 33;
      o.tilt = Math.max(0, Math.min(V491_TILT_MAX, o.tilt));   // v49.1.1：旧 v49.1.0 存档 >85° 夹到 85°（可玩带 0–85）
      if(typeof o.yaw !== 'number') o.yaw = 0;
      // 旧存档已有玩家视为看过新手引导；新安装（无 raw）保持 false
      if(typeof o.tutorialDone !== 'boolean') o.tutorialDone = true;
      o.tutorial = tutNormalize(p.tutorial, o.tutorialDone);
      o.tutorialDone = o.tutorial.done;
      if(typeof o.perf !== 'number') o.perf = 1;
      o.perf = Math.max(0, Math.min(2, Math.round(o.perf)));
      o.keys = normKeys(o.keys);   // v47.2：键位读档校验（旧档无 keys → 全默认）
    }
  }catch(e){}
  // v47.2 无障碍：色弱配色只接受 off/rg/by，其余回落 off；减少闪屏强制布尔（旧档缺省=关）
  if(o.cb !== 'rg' && o.cb !== 'by') o.cb = 'off';
  o.reduceFlash = !!o.reduceFlash;
  if(!o.tutorial || typeof o.tutorial !== 'object') o.tutorial = tutNormalize(null, o.tutorialDone);
  o.tutorialDone = !!o.tutorial.done;
  if(!o.keys || typeof o.keys !== 'object') o.keys = keyDefaults();
  return o;
})();
function saveOpt(){
  OPT.tutorialDone = !!OPT.tutorialDone;
  if(!OPT.tutorial || typeof OPT.tutorial !== 'object') OPT.tutorial = tutNormalize(null, OPT.tutorialDone);
  OPT.tutorial.done = OPT.tutorialDone;
  if(OPT.tutorial.done) OPT.tutorial.step = TUT_STEP_DONE;
  try{
    let o = OPT;
    /* v49.1.1：展示模式中 OPT.tilt 为 180（仅内存/渲染用），落盘写回进入展示前的可玩俯仰，避免存档被写成 180 */
    try{
      if(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive()){
        const pt = (typeof v491ShowcaseSavedTilt === 'function') ? v491ShowcaseSavedTilt() : 33;
        o = Object.assign({}, OPT, { tilt: Math.max(0, Math.min(V491_TILT_MAX, +pt || 33)) });
      }
    }catch(e2){}   // 加载期旧档清洗（33-v47 模块 IIFE）早于 62 模块执行：v491Showcase 尚在 TDZ → 按非展示模式落盘
    store('tincan.opt', JSON.stringify(o));
  }catch(e){}
}
/* 倾斜角会影响布局（世界纵向压缩量），读档后立刻生效 */
applyTilt(OPT.tilt);
applyYaw(OPT.yaw);
const PERF_NAMES = ['低', '中', '高'];
const DIFF = [
  {n:'简单', cnt:0.78, spd:0.90, rate:1.35, hp:0.90, bullet:0.90, affixStart:9, affixMul:0.60, sniperCharge:0.75, bossCharge:0.85, burstR:0.82, phase2:0.40, dmgW2:36, dmgW3:70, dmgW4:999},
  {n:'普通', cnt:1.00, spd:1.00, rate:1.00, hp:1.00, bullet:1.00, affixStart:7, affixMul:1.00, sniperCharge:0.55, bossCharge:0.75, burstR:1.00, phase2:0.50, dmgW2:24, dmgW3:48, dmgW4:999},
  {n:'困难', cnt:1.18, spd:1.08, rate:0.86, hp:0.98, bullet:1.05, affixStart:6, affixMul:1.15, sniperCharge:0.48, bossCharge:0.68, burstR:1.08, phase2:0.60, dmgW2:22, dmgW3:40, dmgW4:60}
];
const BOSS_EVERY = 10;
function picksForWave(w){ return (w % BOSS_EVERY === 0) ? heatMods().bossPicks : 1; }
function bossPickTag(){
  const rp = (typeof S !== 'undefined' && S.runPicks) || 1;
  if(rp <= 1) return '';
  const no = Math.min(rp, ((typeof S !== 'undefined' && S.runPickShown) || 0) + 1);
  if (LANG === 'en') return '  ·  BOSS REWARD ' + no + '/' + rp;
  return '  ·  BOSS 奖励 ' + no + '/' + rp;
}
function bossRuleLine(){
  const d = OPT.diff | 0, cur = DIFF[d] || DIFF[1];
  const pct = x => Math.round(x * 100) + '%';
  if (LANG === 'en') return 'Fortress BOSS every ' + BOSS_EVERY + ' waves. Core Overload: Easy ' + pct(DIFF[0].phase2) +
    ' / Normal ' + pct(DIFF[1].phase2) + ' / Hard ' + pct(DIFF[2].phase2) + ' (this run: ' + tr(cur.n) + ' ' + pct(cur.phase2) + ').' +
    ' Five themed fortresses rotate every 50 waves; warnings work the same way.';
  return '每 ' + BOSS_EVERY + ' 波是要塞 BOSS；残血触发「核心过载」：简单 ' + pct(DIFF[0].phase2) +
         ' / 普通 ' + pct(DIFF[1].phase2) + ' / 困难 ' + pct(DIFF[2].phase2) + '（本局 ' + cur.n + ' ' + pct(cur.phase2) + '）；' +
         tr('每 50 波五只主题要塞各登场一次，预警语义相同');
}
