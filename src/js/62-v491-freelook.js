/* ============================================================
   v49.1.1 自由视角（62-v491-freelook.js）—— 键鼠自由相机（纯视觉选项，不碰玩法状态）
   - 双轴：yaw 任意角归一 (-180,180] 环绕；俯仰 tilt 「可玩 0–85°」（V491_TILT_MAX=85，不再 360° 环绕）；
     另有独立「看板底面展示」模式：按 X 进入，tilt 固定 180°（正底视），进入即冻结对局（不推进、不记成绩），退出恢复先前视角
   - 鼠标中键拖动（对局内）：水平 = 360° 旋转（1 UI px ≈ 0.38°），垂直 = 俯仰 0–85°（1 px ≈ 0.22°，两端夹住不环绕）
       · 松开后由 updateCamDamping 指数阻尼收尾（与触屏双指手势共用 camT/camDampActive 通道）并 saveOpt
       · 双击中键（两次按下间隔 < 360ms）= 视角复位（yaw 0° / tilt 33° / zoom 1.4×，阻尼过渡）；展示模式中双击 = 退出展示并复位
   - 滚轮（对局 / 选卡 / 整备）：缩放 ±0.1×/格，平滑阻尼；向上滚 = 放大
   - 键盘（对局内按住）：Q/E 旋转（110°/s）· R 俯仰减小（−42°/s，到 0° 停）· T 俯仰增大（+42°/s，到 85° 停）
       · 仅当该键没有被 OPT.keys 的 9 个动作占用时生效（玩家重绑定到 Q/E/R/T 时自动让位）
   - X 键：对局中进入/退出「看板底面展示」（不占用 OPT.keys；若被绑定则让位）；展示中 X / Esc / 双击中键退出
   - 设置滑条（36-pause-settings）：yaw 行 -180..180°、tilt 行 0..85°；拖动走 v491CamSetTarget → 阻尼平滑，收尾后统一 refreshView() 一次
   - HUD：拖动 / 按键 / 滚轮 / 复位后 1.2s 内底部居中显示「视角 X° · 倾斜 Y° · 缩放 Z×」+ 一行操作提示；
     展示模式显示「看板底面展示 · 已暂停 · 视角 X° · 缩放 Z×」+ 返回提示
   - 首用提示：首次进入实际对局（非 auto/demo/perf、非教程）toast 一次，写 tincan.guide.camTip=2（v49.1.1 更新文案后重新提示一次）
   - 钩子：window.__v491 = { normYaw, yawDelta, normTilt, clampTilt, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, showcaseEnter, showcaseExit, showcaseActive }
   - 不影响随机流 / 分数 / 成绩；不改既有键位（OPT.keys 9 动作）、设置 19 行、手柄行为
   ============================================================ */

let v491Drag = null;        // { x, y, id } 中键拖动状态（UI 坐标）
let v491HudT = 0;           // HUD 剩余显示秒
let v491DirtyView = false;  // 阻尼收尾后需要 refreshView()（滑条拖动 / 复位路径）
let v491LastMid = 0;        // 上次中键按下时间（双击检测）
let v491WheelAcc = 0;       // 滚轮累积量（触控板小步累积）
let v491WheelSign = 0;      // 上次滚轮方向（反向时清累积）
let v491TipDone = false;    // 本次加载是否已检查过首用提示
let v491Showcase = false;   // v49.1.1：看板底面展示模式（冻结对局，仅镜头）
let v491ShowPrev = null;    // 进入展示前的镜头状态 {yaw,tilt,zoom}

const V491_TXT = {
  hud: '视角 {y}° · 倾斜 {t}° · 缩放 {z}×',
  hudHint: '中键拖动 旋转/俯仰(0–85°) · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · X 看板底面 · 双击中键 复位',
  hudShow: '看板底面展示 · 已暂停 · 视角 {y}° · 缩放 {z}×',
  hudShowHint: '按 X / Esc / 双击中键 返回对局 · Q/E 旋转 · 滚轮 缩放',
  tip: '新：中键拖动可 360° 旋转；倾斜 0–85° 俯视可玩（R/T 俯仰）· 按 X 进入看板底面展示（暂停对局、不记成绩）· 滚轮缩放 · Q/E 旋转 · 双击中键复位',
  evoNoop: ''
};
const EN_V491 = {
  '视角 {y}° · 倾斜 {t}° · 缩放 {z}×': 'Orbit {y}° · Tilt {t}° · Zoom {z}×',
  '中键拖动 旋转/俯仰(0–85°) · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · X 看板底面 · 双击中键 复位': 'Middle-drag orbit/tilt (0–85°) · Wheel zoom · Q/E rotate · R/T tilt · X underside · Double-click middle reset',
  '看板底面展示 · 已暂停 · 视角 {y}° · 缩放 {z}×': 'Underside showcase · Paused · Orbit {y}° · Zoom {z}×',
  '按 X / Esc / 双击中键 返回对局 · Q/E 旋转 · 滚轮 缩放': 'X / Esc / double-click middle to resume · Q/E rotate · Wheel zoom',
  '新：中键拖动可 360° 旋转；倾斜 0–85° 俯视可玩（R/T 俯仰）· 按 X 进入看板底面展示（暂停对局、不记成绩）· 滚轮缩放 · Q/E 旋转 · 双击中键复位': 'New: middle-drag for 360° orbit; playable tilt 0–85° (R/T tilt) · press X for the underside showcase (run paused, not scored) · wheel zoom · Q/E rotate · double-click middle reset',
  '视角': 'Orbit',
  '倾斜': 'Tilt',
  '缩放': 'Zoom'
};
Object.assign(EN, EN_V491);

/* 任意角归一到 (-180,180]（-180 → 180） */
function v491NormYaw(d){
  d = (+d || 0) % 360;
  if(d > 180) d -= 360;
  if(d <= -180) d += 360;
  return d;
}
/* 最短角差：target - from ∈ (-180,180] */
function v491YawDelta(from, to){
  return ((to - from + 540) % 360) - 180;
}
function v491YawNow(){ return v491NormYaw(OPT.yaw || 0); }
/* v49.1.1：可玩俯仰夹在 [0, V491_TILT_MAX]（85°）；不环绕、不接受 >85 与负角（180 仅展示模式内部使用） */
function v491ClampTilt(d){ d = +d || 0; if(!(d > 0)) return 0; return d > V491_TILT_MAX ? V491_TILT_MAX : d; }
function v491NormTilt(d){ return v491ClampTilt(d); }
function v491ShowcaseActive(){ return v491Showcase; }
function v491ShowcaseSavedTilt(){ return v491ShowPrev ? v491ShowPrev.tilt : 33; }
function v491TiltNow(){
  const t = (OPT.tilt === undefined) ? 33 : OPT.tilt;
  if(v491Showcase) return Math.max(0, Math.min(180, +t || 0));
  /* 退出展示的阻尼过渡中 OPT.tilt 仍可能 >85（来自展示路径）；继续按原值回落到可玩带，不做跳跃夹断 */
  return (+t > V491_TILT_MAX) ? Math.min(180, +t) : v491ClampTilt(t);
}
function v491ZoomNow(){ return (OPT.zoom === undefined) ? 1.4 : OPT.zoom; }
function v491Fmt(key, o){
  let out = tr(V491_TXT[key]);
  if(o) for(const k in o) out = out.split('{' + k + '}').join(String(o[k]));
  return out;
}
/* 把 camT 目标同步为当前 OPT（进入新的交互前调用，避免沿用过期目标） */
function v491CamSync(){
  camT.yaw = v491YawNow();
  camT.tilt = v491TiltNow();
  camT.zoom = v491ZoomNow();
}
/* 键位占用：该键是否被玩家绑定给了某个动作（是 → 固定相机键让位，避免一键两用） */
function v491KeyBusy(code){
  const k = (typeof OPT !== 'undefined' && OPT && OPT.keys) ? OPT.keys : null;
  if(!k) return false;
  for(const a in k){ if(k[a] === code) return true; }
  return false;
}
/* 目标设定（滑条拖动 / 复位 / 测试）：进入阻尼通道；收尾后刷新视图并保存 */
function v491CamSetTarget(axis, val){
  if(!camDampActive) v491CamSync();
  camDampActive = true;
  if(axis === 'yaw') camT.yaw = v491NormYaw(val);
  else if(axis === 'tilt'){ if(!v491Showcase) camT.tilt = v491ClampTilt(val); }
  else if(axis === 'zoom') camT.zoom = clamp(+val || 1, 1.0, 2.0);
  v491DirtyView = true;
  v491HudT = 1.2;
  return camT[axis];
}
function v491CamReset(){
  if(v491Showcase) v491ShowcaseExit();
  if(!camDampActive) v491CamSync();
  camT.yaw = 0; camT.tilt = 33; camT.zoom = 1.4;
  camDampActive = true; v491DirtyView = true; v491HudT = 1.4;
  return true;
}

/* ---------- v49.1.1：180° 看板底面展示模式（显式进入、冻结对局、退出恢复） ---------- */
function v491ShowcaseEnter(){
  if(v491Showcase) return false;
  if(typeof S === 'undefined' || !S || S.mode !== 'play' || paused) return false;
  if(tutorialStep >= 0 || (typeof TUT !== 'undefined' && TUT && TUT.active)) return false;
  if(typeof v48CodeInputOpen !== 'undefined' && v48CodeInputOpen) return false;
  if(typeof demo !== 'undefined' && demo) return false;
  if(!camDampActive) v491CamSync();
  v491ShowPrev = { yaw: v491YawNow(), tilt: v491ClampTilt((OPT.tilt === undefined) ? 33 : OPT.tilt), zoom: v491ZoomNow() };
  v491Showcase = true;
  v491Drag = null;
  for(const k in keys) keys[k] = false;
  if(typeof mouse !== 'undefined' && mouse) mouse.down = false;
  if(typeof stick !== 'undefined' && stick){ stick.left = null; stick.right = null; }
  if(typeof activeTouch !== 'undefined' && activeTouch) activeTouch.clear();
  if(typeof camGesture !== 'undefined') camGesture = null;
  camT.yaw = v491ShowPrev.yaw; camT.tilt = 180; camT.zoom = v491ShowPrev.zoom;
  camDampActive = true; v491DirtyView = true; v491HudT = 2.2;
  try{ if(typeof SFX !== 'undefined' && SFX && SFX.ui) SFX.ui(); }catch(e){}
  return true;
}
function v491ShowcaseExit(){
  if(!v491Showcase) return false;
  const prev = v491ShowPrev || { yaw: v491YawNow(), tilt: 33, zoom: v491ZoomNow() };
  v491Showcase = false;
  v491ShowPrev = null;
  v491Drag = null;
  for(const k in keys) keys[k] = false;
  camT.yaw = v491NormYaw(prev.yaw); camT.tilt = v491ClampTilt(prev.tilt); camT.zoom = clamp(+prev.zoom || 1.4, 1.0, 2.0);
  camDampActive = true; v491DirtyView = true; v491HudT = 1.8;
  try{ cv.style.cursor = ''; }catch(e){}
  try{ if(typeof SFX !== 'undefined' && SFX && SFX.ui) SFX.ui(); }catch(e){}
  return true;
}

/* ---------- 鼠标中键拖动（08-input pointerdown / pointermove / endPointer 调用） ---------- */
function v491CamDown(p, e){
  if(typeof S === 'undefined' || !S || S.mode !== 'play' || paused) return false;
  if(tutorialStep >= 0 || (typeof TUT !== 'undefined' && TUT && TUT.active)) return false;
  const now = Date.now();
  if(now - v491LastMid < 360){            // 双击中键：复位（展示模式中 = 退出展示并复位）
    v491LastMid = 0; v491Drag = null;
    try{ cv.style.cursor = ''; }catch(err){}
    v491CamReset();
    try{ SFX.ui(); }catch(err){}
    return true;
  }
  v491LastMid = now;
  if(!camDampActive) v491CamSync();
  camDampActive = true;
  v491Drag = { x: (+p.x || 0), y: (+p.y || 0), id: (e && e.pointerId) || 0 };
  v491HudT = 1.2;
  try{ cv.style.cursor = 'grabbing'; }catch(err){}
  return true;
}
function v491CamMove(u){
  if(!v491Drag) return false;
  const dx = (+u.x || 0) - v491Drag.x, dy = (+u.y || 0) - v491Drag.y;
  if(!dx && !dy) return true;
  v491Drag.x = +u.x || 0; v491Drag.y = +u.y || 0;
  camT.yaw = v491NormYaw(camT.yaw + dx * 0.38);
  if(!v491Showcase){
    camT.tilt = v491ClampTilt(camT.tilt + dy * 0.22);   // v49.1.1：0–85° 夹住（向上拖到 0 停，不再绕到 270–360°）
    if(dy) v491DirtyView = true;          // 倾斜变了：阻尼收尾后统一 refreshView() 一次（墙贴图/离屏缓冲不陈旧）
  }
  camDampActive = true;
  v491HudT = 1.2;
  return true;
}
function v491CamUp(){
  if(!v491Drag) return false;
  v491Drag = null;
  camDampActive = true;
  try{ cv.style.cursor = ''; }catch(err){}
  return true;
}

/* ---------- 滚轮缩放（08-input wheel 监听调用；返回 true = 已消费，阻止页面滚动） ---------- */
function v491Wheel(e){
  if(!e) return false;
  if(typeof S === 'undefined' || !S || !(S.mode === 'play' || S.mode === 'cards' || S.mode === 'between') || paused) return false;
  if(tutorialStep >= 0 || (typeof TUT !== 'undefined' && TUT && TUT.active)) return false;
  if(typeof v48CodeInputOpen !== 'undefined' && v48CodeInputOpen) return false;
  let dy = +e.deltaY || 0;
  if(e.deltaMode === 1) dy *= 32;          // 行模式 → 近似像素
  else if(e.deltaMode === 2) dy *= 240;    // 页模式
  if(!dy) return true;
  if(dy * v491WheelSign < 0){ v491WheelAcc = 0; }   // 反向滚动先清残留累积，避免一次多跳
  v491WheelSign = dy > 0 ? 1 : -1;
  v491WheelAcc += dy;
  let steps = 0;
  while(v491WheelAcc <= -90){ steps++; v491WheelAcc += 90; }   // 向上滚 = 放大
  while(v491WheelAcc >= 90){ steps--; v491WheelAcc -= 90; }
  v491HudT = 1.2;
  if(!steps) return true;
  if(!camDampActive) v491CamSync();
  camT.zoom = clamp(Math.round((camT.zoom + steps * 0.1) * 10) / 10, 1.0, 2.0);
  v491DirtyView = true;                  // 缩放变了：收尾后统一 refreshView() 一次
  camDampActive = true;
  return true;
}

/* ---------- 首用提示（tincan.guide.camTip；保留 modesTip 等已有字段） ---------- */
function v491Guide(){
  if(v491TipDone) return;
  if(typeof S === 'undefined' || !S || S.mode !== 'play' || paused) return;
  if(tutorialStep >= 0 || (typeof TUT !== 'undefined' && TUT && TUT.active)) return;
  if(typeof demo !== 'undefined' && demo){ v491TipDone = true; return; }
  const q = (typeof location !== 'undefined' && location.search) ? String(location.search) : '';
  if(/(?:^|[?&])(auto|demo|perf)=/.test(q)){ v491TipDone = true; return; }   // 自动开局 / 性能脚本不打扰
  if(typeof S.t !== 'number' || !(S.t > 0.9)) return;
  v491TipDone = true;
  let g = null;
  try{ g = JSON.parse(load('tincan.guide') || 'null'); }catch(e){ g = null; }
  if(g && typeof g === 'object' && g.camTip >= 2) return;   // v49.1.1：文案更新（0–85° 可玩 + X 看板底面展示）后重新提示一次
  if(typeof v46Toast === 'function') v46Toast(v491Fmt('tip'));
  try{
    const o = (g && typeof g === 'object') ? g : {};
    o.v = 1; o.camTip = 2;
    store('tincan.guide', JSON.stringify(o));
  }catch(e){}
}

/* ---------- 每帧 tick（63-main-loop 在 updateCamDamping 之前调用） ---------- */
function v491CamTick(dt){
  try{ v491Guide(); }catch(e){}
  dt = +dt || 0;
  /* v49.2：展示模式冻结 update()（其中含 pollGamepad）→ 这里补一次轮询，让手柄可退出展示（Start/Back/B）与 LB+右摇杆转 yaw */
  if(v491Showcase){ try{ if(typeof pollGamepad === 'function') pollGamepad(); }catch(e){} }
  if(typeof S !== 'undefined' && S && S.mode === 'play' && !paused && tutorialStep < 0 && !(typeof TUT !== 'undefined' && TUT && TUT.active) && !v491Drag && typeof keys === 'object'){
    let spin = 0, td = 0, pspin = 0, ptd = 0, pzoom = 0;
    if(keys['KeyQ'] && !v491KeyBusy('KeyQ')) spin -= 1;
    if(keys['KeyE'] && !v491KeyBusy('KeyE')) spin += 1;
    if(!v491Showcase){
      if(keys['KeyR'] && !v491KeyBusy('KeyR')) td -= 1;      // R：更俯视（tilt 减小，到 0° 停）
      if(keys['KeyT'] && !v491KeyBusy('KeyT')) td += 1;      // T：更斜更立体（tilt 增大，到 85° 停）
    }
    /* v49.2：手柄相机（LB 按住 = camMod；右摇杆 → 环绕/俯仰，D-pad 上下 → 缩放；LB+B 复位见 08 pollGamepad） */
    if(typeof PAD !== 'undefined' && PAD && PAD.connected && PAD.camMod){
      pspin = +PAD.camX || 0;
      ptd = v491Showcase ? 0 : (+PAD.camY || 0);
      pzoom = +PAD.camZoom || 0;
    }
    if(spin || td || pspin || ptd || pzoom){
      if(!camDampActive) v491CamSync();
      camDampActive = true;
      if(spin && dt > 0) camT.yaw = v491NormYaw(camT.yaw + spin * 110 * dt);
      if(pspin && dt > 0) camT.yaw = v491NormYaw(camT.yaw + pspin * 110 * dt);
      if(td && dt > 0) camT.tilt = v491ClampTilt(camT.tilt + td * 42 * dt);
      if(ptd && dt > 0) camT.tilt = v491ClampTilt(camT.tilt + ptd * 55 * dt);
      if(pzoom && dt > 0) camT.zoom = clamp(camT.zoom + pzoom * 0.55 * dt, 1.0, 2.0);   // v49.2：连续累积（不逐帧取整，否则高帧率下小步长被抹平）
      if(td || ptd || pzoom) v491DirtyView = true;       // 倾斜/缩放变了：收尾后统一 refreshView() 一次
      v491HudT = Math.max(v491HudT, 0.6);
    }
  }
  if(v491HudT > 0) v491HudT = Math.max(0, v491HudT - dt);
  if(v491DirtyView && !camDampActive){
    v491DirtyView = false;
    try{ if(typeof refreshView === 'function') refreshView(); }catch(e){}
  }
  return false;
}

/* ---------- HUD（52-main-draw 调；底部居中两行，无全屏闪白） ---------- */
function v491DrawCamHud(){
  if(v491HudT <= 0) return;
  if(typeof S === 'undefined' || !S || S.mode !== 'play' || paused) return;
  if(tutorialStep >= 0) return;
  const T = ART.tok || {};
  const a = clamp(v491HudT / 0.35, 0, 1);
  const w = Math.min(W - 24, 470), h = 46, x = Math.round((W - w) / 2), y = H - h - 10;
  ctx.save();
  ctx.globalAlpha = a;
  uiPanel(x, y, w, h, { fill: 'rgba(10,13,16,0.82)', border: T.border || '#3A4A52', accent: T.primary || '#F0A950', stripe: 0 });
  const l1 = v491Showcase
    ? v491Fmt('hudShow', { y: Math.round(v491YawNow()), z: v491ZoomNow().toFixed(2) })
    : v491Fmt('hud', { y: Math.round(v491YawNow()), t: Math.round(v491TiltNow()), z: v491ZoomNow().toFixed(2) });
  cnFit(l1, W / 2, y + 19, 13, T.primaryHi || '#FFDFA8', 'center', w - 20, 'bold');
  cnFit(v491Fmt(v491Showcase ? 'hudShowHint' : 'hudHint'), W / 2, y + 37, 11, 'rgba(200,196,188,0.82)', 'center', w - 18);
  ctx.restore();
}

/* ---------- 状态（测试 / 调试） ---------- */
function v491CamState(){
  return {
    yaw: +v491YawNow().toFixed(2), tilt: +(+v491TiltNow()).toFixed(2), zoom: +(+v491ZoomNow()).toFixed(3),
    tYaw: +v491NormYaw(camT.yaw).toFixed(2), tTilt: +(+camT.tilt).toFixed(2), tZoom: +(+camT.zoom).toFixed(3),
    damp: !!camDampActive, dragging: !!v491Drag, hudT: +(+v491HudT).toFixed(2), dirty: !!v491DirtyView,
    yawRad: +(+YAW).toFixed(6), showcase: !!v491Showcase, showcasePrev: v491ShowPrev ? { yaw:+v491ShowPrev.yaw.toFixed(2), tilt:+v491ShowPrev.tilt.toFixed(2), zoom:+v491ShowPrev.zoom.toFixed(3) } : null
  };
}
window.__v491 = Object.assign(window.__v491 || {}, {
  normYaw: v491NormYaw,
  yawDelta: v491YawDelta,
  normTilt: v491NormTilt,
  clampTilt: v491ClampTilt,
  camState: v491CamState,
  setTarget: v491CamSetTarget,
  reset: v491CamReset,
  camDown: v491CamDown,
  camMove: v491CamMove,
  camUp: v491CamUp,
  wheel: v491Wheel,
  keyBusy: v491KeyBusy,
  hud: v491DrawCamHud,
  showcaseEnter: v491ShowcaseEnter,
  showcaseExit: v491ShowcaseExit,
  showcaseActive: v491ShowcaseActive,
  tiltMax: V491_TILT_MAX
});
