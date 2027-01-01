/* ---------- 输入 ---------- */
const keys = {};
const mouse = { x:W/2, y:H/2, down:false };
const mw = { x:W/2, y:H/2 };
let demo = false, demoDir = {x:0,y:0}, demoTarget = null, demoT = 0;
const lastPtr = { x:-1, y:-1 };
let lastTapL = 0;
const pointerTrail = [];   // 鼠标移动轨迹（屏幕坐标，短寿命）
const stick = { left:null, right:null };
const activeTouch = new Map();
let camGesture = null;
let camDampActive = false;
const camT = { yaw: 0, tilt: 33, zoom: 1.4 };
/* v49.1 自由视角：yaw 任意角归一 / 最短角差（与 62-v491-freelook.js 的 v491NormYaw/v491YawDelta 同式） */
function camNormYaw(d){ d = (+d || 0) % 360; if(d > 180) d -= 360; if(d <= -180) d += 360; return d; }
function camYawDelta(from, to){ return ((to - from + 540) % 360) - 180; }
/* v49.1.1：可玩俯仰夹在 [0, V491_TILT_MAX]（0–85°，不再 360° 环绕）；180° 仅展示模式内部经 camT 设置 */
function camNormTilt(d){ d = +d || 0; if(!(d > 0)) return 0; return d > V491_TILT_MAX ? V491_TILT_MAX : d; }
/* 当前俯仰值：展示模式/退出过渡（>85 只可能来自展示路径）允许 0–180；正常玩法夹在 0–85 */
function camTiltCur(){
  const t = (OPT.tilt === undefined) ? 33 : OPT.tilt;
  if(+t > V491_TILT_MAX) return Math.min(180, +t);
  if(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive()) return Math.max(0, Math.min(180, +t || 0));
  return camNormTilt(t);
}
/* 双指视角手势：两指都落在屏幕上方区域（y 62 ~ 0.62H，避开顶部按钮）时启动。
   转指 / 两指同向水平滑 → yaw；两指同向上下滑 → tilt；两指开合 → zoom。
   目标值在 updateCamDamping() 里做指数平滑，手势结束也继续收尾到目标并保存。 */
function camTouchZone(pt){ return pt.y > 62 && pt.y < H*0.62; }
function camZoneAnyTouch(id, pt){
  if(!camTouchZone(pt)) return null;
  for(const [tid, tpt] of activeTouch){
    if(tid !== id && camTouchZone(tpt)) return { id:tid, pt:tpt };
  }
  return null;
}
function startCamGesture(idA, ptA, idB, ptB){
  if(stick.left && (stick.left.id === idA || stick.left.id === idB)) stick.left = null;
  if(stick.right && (stick.right.id === idA || stick.right.id === idB)) stick.right = null;
  mouse.down = false;
  const yaw0 = OPT.yaw || 0;
  const tilt0 = camTiltCur();
  const zoom0 = (OPT.zoom === undefined) ? 1.4 : OPT.zoom;
  camGesture = {
    idA:idA, idB:idB, xA:ptA.x, yA:ptA.y, xB:ptB.x, yB:ptB.y,
    ang0: Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x),
    midX0: (ptA.x + ptB.x) / 2, midY0: (ptA.y + ptB.y) / 2,
    dist0: Math.max(12, Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y)),
    yaw0: yaw0, tilt0: tilt0, zoom0: zoom0
  };
  camT.yaw = yaw0; camT.tilt = tilt0; camT.zoom = zoom0;
  camDampActive = true;
  SFX.ui();
}
function updateCamGesture(id, u){
  const g = camGesture;
  if(!g) return;
  if(id === g.idA){ g.xA = u.x; g.yA = u.y; }
  else if(id === g.idB){ g.xB = u.x; g.yB = u.y; }
  else return;
  let da = Math.atan2(g.yB - g.yA, g.xB - g.xA) - g.ang0;
  while(da > Math.PI) da -= TAU;
  while(da < -Math.PI) da += TAU;
  const midX = (g.xA + g.xB) / 2, midY = (g.yA + g.yB) / 2;
  const dist = Math.max(8, Math.hypot(g.xB - g.xA, g.yB - g.yA));
  // 旋转：转指 1° → yaw 1°；两指同向水平滑 100 UI px → yaw 16°
  camT.yaw = g.yaw0 + da * 180 / Math.PI + (midX - g.midX0) * 0.16;   // v49.1：不再限制 ±60，360° 自由（阻尼里归一）
  // 倾斜：两指同向上下滑；向下拉 → TILT 增大（更斜、更立体），向上推 → 更接近正俯视
  if(!(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive())) camT.tilt = camNormTilt(g.tilt0 + (midY - g.midY0) * 0.12);   // v49.1.1：0–85° 夹住；展示模式忽略触屏俯仰
  // 缩放：两指开合，按当前指距 / 初始指距换算
  camT.zoom = clamp(g.zoom0 * (dist / g.dist0), 1.0, 2.0);
  camDampActive = true;
}
function updateCamDamping(dt){
  if(!camDampActive) return;
  const yawNow = OPT.yaw || 0;
  const tiltNow = camTiltCur();
  const zoomNow = (OPT.zoom === undefined) ? 1.4 : OPT.zoom;
  const ky = 1 - Math.exp(-dt * 18);
  const kt = 1 - Math.exp(-dt * 14);
  const kz = 1 - Math.exp(-dt * 16);
  let ny = camNormYaw(yawNow + camYawDelta(yawNow, camT.yaw) * ky);   // 按最短角差插值（跨 ±180 不绕远路）
  let nt = tiltNow + (camT.tilt - tiltNow) * kt;   // v49.1.1：0–85（可玩）/ 0–180（展示过渡）线性夹区间，不再跨 0/360 环绕
  let nz = zoomNow + (camT.zoom - zoomNow) * kz;
  // 近目标吸附（否则两位/三位小数取整会在距目标 0.01/0.001 处停住，settle 永不触发）
  if(Math.abs(camYawDelta(ny, camT.yaw)) < 0.03) ny = camNormYaw(camT.yaw);
  if(Math.abs(nt - camT.tilt) < 0.03) nt = camT.tilt;
  if(Math.abs(camT.zoom - nz) < 0.003) nz = camT.zoom;
  /* 阻尼期间直接用原值应用（不做小数取整，避免高帧率下步长被取整抹平后停在离目标处）；收尾时统一吸附到目标并 saveOpt */
  if(Math.abs(camYawDelta(yawNow, ny)) > 0.0005){ OPT.yaw = ny; applyYaw(OPT.yaw); }
  if(Math.abs(nt - tiltNow) > 0.0005){ OPT.tilt = nt; applyTilt(OPT.tilt); }
  if(Math.abs(nz - zoomNow) > 0.0001){ OPT.zoom = clamp(nz, 1.0, 2.0); computeView(0); }
  // 手势结束后继续阻尼到目标，再统一吸附、重建墙面贴图并保存
  if(!camGesture){
    const cy = OPT.yaw || 0;
    const ct = camTiltCur();
    const cz = (OPT.zoom === undefined) ? 1.4 : OPT.zoom;
    if(Math.abs(camYawDelta(cy, camT.yaw)) < 0.03 && Math.abs(camT.tilt - ct) < 0.03 && Math.abs(cz - camT.zoom) < 0.003){
      const tiltChanged = Math.abs(camT.tilt - ct) > 0.00005;
      const zoomChanged = Math.abs(cz - camT.zoom) > 0.00005;
      OPT.yaw = camNormYaw(camT.yaw); applyYaw(OPT.yaw);
      OPT.tilt = camT.tilt;
      if(tiltChanged){ applyTilt(OPT.tilt); buildWallFaceSprites(); }
      OPT.zoom = camT.zoom;
      if(zoomChanged) computeView(0);
      camDampActive = false;
      saveOpt();
    }
  }
}
function drawCamGesture(){
  if(!camGesture || !touchMode) return;
  const g = camGesture;
  const mx = (g.xA + g.xB) / 2, my = (g.yA + g.yB) / 2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(143,208,255,0.78)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(g.xA, g.yA, 21, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(g.xB, g.yB, 21, 0, TAU); ctx.stroke();
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(g.xA, g.yA); ctx.lineTo(g.xB, g.yB); ctx.stroke();
  ctx.setLineDash([]);
  // 中点旋转箭头弧
  ctx.strokeStyle = 'rgba(255,205,130,0.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(mx, my, 30, -Math.PI * 0.80, -Math.PI * 0.20); ctx.stroke();
  const ae = -Math.PI * 0.20, axx = mx + 30 * Math.cos(ae), ayy = my + 30 * Math.sin(ae);
  ctx.beginPath();
  ctx.moveTo(axx, ayy); ctx.lineTo(axx - 8, ayy - 6);
  ctx.moveTo(axx, ayy); ctx.lineTo(axx + 2, ayy - 10);
  ctx.stroke();
  ctx.restore();
  const tiltNow = (OPT.tilt === undefined) ? 33 : OPT.tilt;
  const zoomNow = (OPT.zoom === undefined) ? 1.4 : OPT.zoom;
  // 文字底板：避免与指环/旋转弧重叠时看不清
  ctx.save();
  ctx.fillStyle = 'rgba(6,5,10,0.60)';
  ctx.fillRect(mx - 208, my - 88, 416, 30);
  ctx.restore();
  cnFit(tr('旋转 ') + Math.round(OPT.yaw || 0) + tr('°  ·  倾斜 ') + Math.round(tiltNow) + tr('°  ·  缩放 ') + zoomNow.toFixed(2) + '×',
    mx, my - 67, 16, 'rgba(255,228,185,0.95)', 'center', 390);
}
let touchMode = false;
let tutorialStep = -1;
let recentInput = '';
let resumeTutorialOnReturn = false;
let REPLAY_TUT = false;
const TUT = { active:false, replay:false, step:0 };
let hintNow = null, hintQ = [];

/* UI 等比缩放：世界高度 H 会被倾斜放大，界面按 W×H 设计，需要整体缩放到画布里 */
function uiTf(){
  const dw = cv.width, dh = cv.height;
  const s = Math.min(1, dw/(W*K), dh/(H*K));
  return [K*s, 0, 0, K*s, Math.floor((dw - W*K*s)/2), Math.floor((dh - H*K*s)/2)];
}

function ptToPx(cx,cy){
  const r = cv.getBoundingClientRect();
  return { x:(cx-r.left)/r.width*cv.width, y:(cy-r.top)/r.height*cv.height };
}
function toUI(cx,cy){
  const d = ptToPx(cx,cy);
  const tf = uiTf();
  return { x:(d.x - tf[4])/tf[0], y:(d.y - tf[5])/tf[3] };
}
function toWorld(cx,cy){
  if(RENDER_GL && GL) return glToWorld(cx,cy);
  const d = ptToPx(cx,cy);
  const m = worldTf();
  const det = m[0]*m[3] - m[1]*m[2];
  const dx = d.x - m[4], dy = d.y - m[5];
  return {
    x: (m[3]*dx - m[2]*dy)/det,
    y: (-m[1]*dx + m[0]*dy)/det
  };
}
function inRect(p,r,pad){ const e=pad||0; return p.x>=r.x-e && p.x<=r.x+r.w+e && p.y>=r.y-e && p.y<=r.y+r.h+e; }
function updStick(st, p){
  let dx=p.x-st.ox, dy=p.y-st.oy;
  const m=Math.hypot(dx,dy) || 1;
  const R=60;
  if(m>R){ st.dx=dx/m; st.dy=dy/m; st.knob=R; }
  else { st.dx=dx/R; st.dy=dy/R; st.knob=m; }
}

/* ---------- v47.2：手柄（Gamepad API，standard mapping） ----------
   PAD 只读外部手柄状态：无手柄时全部清零，不碰 keys/mouse/stick/RNG/recentInput/touchMode。
   mx/my = 屏幕系移动向量（与 WASD 同义，随后走同一套 yaw 旋转）；amag>0 时 ang = 世界系瞄准角。 */
const PAD = { connected:false, id:'', mx:0, my:0, ax:0, ay:0, amag:0, aim:false, ang:0, fire:false, edges:{},
  camMod:false, camX:0, camY:0, camZoom:0 };   // v49.2：手柄相机（LB 按住 + 右摇杆 环绕/俯仰；LB + D-pad 上下 缩放；LB + B 复位）
let PAD_SIM = null;                    // QA 注入覆盖（__v46.simPad）；null = 读真实手柄
let padPrev = { a:false, b:false, start:false, back:false, up:false, down:false, left:false, right:false };
function padBtn(gp, i){
  const b = (gp && gp.buttons) ? gp.buttons[i] : null;
  if(b === undefined || b === null) return { pressed:false, value:0 };
  if(typeof b === 'number') return { pressed:b > 0.5, value:b };
  const v = (typeof b.value === 'number') ? b.value : (b.pressed ? 1 : 0);
  return { pressed:!!b.pressed || v > 0.5, value:v };
}
function padReset(){
  PAD.connected = false; PAD.id = ''; PAD.mx = 0; PAD.my = 0; PAD.ax = 0; PAD.ay = 0; PAD.amag = 0;
  PAD.aim = false; PAD.ang = 0; PAD.fire = false; PAD.camMod = false; PAD.camX = 0; PAD.camY = 0; PAD.camZoom = 0;
  PAD.edges = { a:false, b:false, start:false, back:false, up:false, down:false, left:false, right:false };
  padPrev = { a:false, b:false, start:false, back:false, up:false, down:false, left:false, right:false };
}
function pollGamepad(){
  let src = null;
  try{
    if(PAD_SIM) src = PAD_SIM;
    else if(typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function'){
      const gps = navigator.getGamepads();
      if(gps){ for(let i=0;i<gps.length;i++){ const g = gps[i]; if(g && g.connected){ src = g; break; } } }
    }
  }catch(e){ src = null; }
  if(!src){ padReset(); return; }
  const ax = Array.isArray(src.axes) ? src.axes : [];
  const lx = +ax[0] || 0, ly = +ax[1] || 0, rx = +ax[2] || 0, ry = +ax[3] || 0;
  const bA = padBtn(src, 0), bB = padBtn(src, 1), bLB = padBtn(src, 4), bRB = padBtn(src, 5), bRT = padBtn(src, 7),
        bBack = padBtn(src, 8), bStart = padBtn(src, 9),
        bUp = padBtn(src, 12), bDown = padBtn(src, 13), bLeft = padBtn(src, 14), bRight = padBtn(src, 15);
  const camMod = (bLB.pressed || bLB.value > 0.5);   // v49.2：LB 按住 = 相机修饰键（右摇杆改控制镜头、D-pad 改缩放；不再移动/瞄准）
  // 左摇杆：死区 0.20、重标定到 0..1；与 D-pad 求和后 clamp 到长度 1
  let mx = lx, my = ly;
  const lm = Math.hypot(mx, my);
  if(lm < 0.20){ mx = 0; my = 0; }
  else { const k = Math.min(1, (lm - 0.20) / 0.80) / lm; mx *= k; my *= k; }
  if(!camMod){
    if(bLeft.pressed)  mx -= 1;
    if(bRight.pressed) mx += 1;
    if(bUp.pressed)    my -= 1;
    if(bDown.pressed)  my += 1;
  }
  const mm = Math.hypot(mx, my);
  if(mm > 1){ mx /= mm; my /= mm; }
  // 右摇杆：mag>0.30 有效；方向按与移动相同的 yaw 变换转到世界系
  const am = Math.hypot(rx, ry);
  let aax = 0, aay = 0, amag = 0;
  if(!camMod && am > 0.30){ amag = Math.min(1, (am - 0.30) / 0.70); aax = rx / am; aay = ry / am; }
  let camX = 0, camY = 0;
  if(camMod && am > 0.22){ const ck = Math.min(1, (am - 0.22) / 0.70); camX = rx / am * ck; camY = ry / am * ck; }
  const camZoom = camMod ? ((bUp.pressed ? 1 : 0) - (bDown.pressed ? 1 : 0)) : 0;   // LB + D-pad 上/下 = 放大/缩小
  PAD.connected = true; PAD.id = String(src.id || 'gamepad');
  PAD.mx = mx; PAD.my = my;
  PAD.camMod = camMod; PAD.camX = camX; PAD.camY = camY; PAD.camZoom = camZoom;
  PAD.ax = aax; PAD.ay = aay; PAD.amag = amag; PAD.aim = amag > 0;
  PAD.ang = PAD.aim ? Math.atan2(-aax * SIN_YAW + aay * COS_YAW, aax * COS_YAW + aay * SIN_YAW) : 0;
  PAD.fire = (bRT.value > 0.5 || bRT.pressed || bRB.value > 0.5 || bRB.pressed);
  // 边沿检测：只在 false→true 时触发一次
  const cur = { a:bA.pressed, b:bB.pressed, start:bStart.pressed, back:bBack.pressed,
                up:bUp.pressed, down:bDown.pressed, left:bLeft.pressed, right:bRight.pressed };
  const E = {};
  for(const k in cur) E[k] = !!cur[k] && !padPrev[k];
  padPrev = cur;
  PAD.edges = E;
  /* v49.2：看板底面展示模式——手柄只作镜头（LB + 右摇杆在 v491CamTick 里生效）与退出（Start/Back/B），不触发暂停/开火/冲刺 */
  if(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive()){
    if(E.start || E.back || E.b){ if(typeof v491ShowcaseExit === 'function') v491ShowcaseExit(); }
    return;
  }
  // ---- 按键设置子面板打开时：Start/Back 关闭子面板，其余手柄动作不触发 ----
  if(keysPanel){
    if(E.start || E.back){ keysPanel = false; keysCapture = null; SFX.ui(); }
    return;
  }
  if(typeof v481PadTick === 'function' && v481PadTick()) return;   // v48.1：菜单焦点导航接管（play 内返回 false → 走下面旧逻辑）
  if(tutorialStep < 0 && !v46Panel){
    if(E.start){                        // 与 keydown 的 KeyP/Escape 分支同语义
      if(!paused) S.jumpSel = S.wave;
      if(paused && settingsFromMenu){ paused = false; settingsFromMenu = false; }
      else if(S.mode==='play'||S.mode==='cards'||S.mode==='between'){ paused = !paused; if(paused) mouse.down = false; }
    }
    if(E.back){                         // 与 KeyV 相同
      OPT.yaw = Math.abs(OPT.yaw||0) > 1 ? 0 : 40; applyYaw(OPT.yaw); saveOpt(); SFX.ui();
    }
    if(camMod && E.b && S.mode === 'play' && !paused){ if(typeof v491CamReset === 'function') v491CamReset(); SFX.ui(); }   // v49.2：LB + B = 相机复位
    if(E.a){
      if(S.mode==='title' && !paused){ initAudio(); startGame(WAVES_TO[S.sel]); }
      else if(S.mode==='play' && !demo && !camMod){ tryDash(); }   // v49.2：LB 按住时 A 不冲刺（避免用相机时误冲）
    }
    if(S.mode==='title' && !paused){    // 标题：D-pad 左右改起点（边沿）
      if(E.left)  S.sel = (S.sel + WAVES_TO.length - 1) % WAVES_TO.length;
      if(E.right) S.sel = (S.sel + 1) % WAVES_TO.length;
    }
  }
}

addEventListener('keydown', e=>{
  if(v48CodeInputOpen) return;                       // v48：挑战码输入浮层打开时键盘交给 HTML input（Space/Enter 不得触发开局/选卡）
  if(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive()){   // v49.1.1：看板底面展示——屏蔽全部玩法输入，仅镜头键与退出键
    if(e.code === 'Escape' || e.code === 'KeyX'){
      if(!e.repeat){ e.preventDefault(); if(typeof v491ShowcaseExit === 'function') v491ShowcaseExit(); }
      return;
    }
    if(e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'KeyR' || e.code === 'KeyT'){ keys[e.code] = true; e.preventDefault(); return; }
    if(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    return;
  }
  /* v47.2：按键设置子面板打开时吞掉输入；捕获中把新键绑定给当前动作 */
  if(keysPanel){
    e.preventDefault();
    if(keysCapture){
      if(e.code==='Escape'){ if(!e.repeat){ keysCapture = null; SFX.ui(); } }
      else if(!e.repeat){ keyBindSet(keysCapture, e.code); }
      return;
    }
    if((e.code==='Escape' || e.code==='KeyP') && !e.repeat){ keysPanel = false; keysCapture = null; SFX.ui(); }
    return;
  }
  if(!e.repeat) recentInput = 'kb';
  if(tutorialStep >= 0){
    if(e.code==='Space' || e.code==='Enter' || e.code==='ArrowRight'){ e.preventDefault(); initAudio(); tutorialNext(); return; }
    if(e.code==='Escape'){ e.preventDefault(); finishTutorial(); return; }
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code)) e.preventDefault();
    return;
  }
  if(v46Panel){                      // v46：成就/战绩面板打开时吞掉输入，仅 Esc/P 关闭
    if(e.code==='Escape' || e.code==='KeyP'){ v46Panel = null; e.preventDefault(); }
    return;
  }
  if(v48Modal){                      // v48：模式面板/挑战码浮层打开时吞掉输入（Esc 关闭；M 仅 modes 切换）
    if(e.code==='Escape' || e.code==='KeyP'){ v48Modal = ''; e.preventDefault(); }
    else if(e.code==='KeyM' && !e.repeat){ if(v48Modal === 'modes') v48Modal = ''; else if(v48Modal === '') v48Modal = 'modes'; e.preventDefault(); }
    return;
  }
  if(e.code==='KeyM' && !e.repeat && S.mode==='title' && !paused){ v48Modal = 'modes'; e.preventDefault(); return; }   // v48：固定快捷键 M 打开模式面板（不进 OPT.keys）
  if(e.code==='KeyX' && !e.repeat && typeof v491ShowcaseEnter === 'function' && !v491KeyBusy('KeyX') && v491ShowcaseEnter()){ e.preventDefault(); return; }   // v49.1.1：X = 进入 180° 看板底面展示（暂停/不记成绩）；被绑定则让位
  keys[e.code]=true;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].indexOf(e.code)>=0) e.preventDefault();
  if((e.code===keyFor('dash')||e.code==='ShiftRight') && !e.repeat){ tryDash(); }
  if(e.code===keyFor('scan')){ OPT.crt=!OPT.crt; saveOpt(); rebuildFilters(); }
  if(e.code===keyFor('view') && !e.repeat){ OPT.yaw = Math.abs(OPT.yaw||0) > 1 ? 0 : 40; applyYaw(OPT.yaw); saveOpt(); SFX.ui(); }
  if(e.code===keyFor('full')){ goFullscreen(); }
  if(e.code==='KeyP'||e.code==='Escape'){
    if(!paused) S.jumpSel = S.wave;
    if(paused && settingsFromMenu){ paused=false; settingsFromMenu=false; }
    else if(S.mode==='play'||S.mode==='cards'||S.mode==='between'){ paused=!paused; if(paused) mouse.down=false; }
    if(!paused){ keysPanel=false; keysCapture=null; }
  }
  if(S.mode==='title'){
    if(e.code==='ArrowLeft'||e.code===keyFor('left')) S.sel = (S.sel+WAVES_TO.length-1)%WAVES_TO.length;
    if(e.code==='ArrowRight'||e.code===keyFor('right')) S.sel = (S.sel+1)%WAVES_TO.length;
  }
  if(e.code==='Space'||e.code==='Enter'){
    initAudio();
    if(S.mode==='title'){ startGame(WAVES_TO[S.sel]); }
  }
});
addEventListener('keyup', e=>{ keys[e.code]=false; });
addEventListener('blur', ()=>{
  // 失焦时可能收不到 keyup/pointerup：清空输入态，避免回窗后坦克持续移动或开火
  for(const k in keys) keys[k]=false;
  mouse.down=false;
  stick.left=null; stick.right=null;
  activeTouch.clear();
  if(camGesture){ camGesture=null; camDampActive=true; }
  padReset();                       // v47.2：手柄边沿/向量一并清零
  if(typeof v491CamUp === 'function') v491CamUp();   // v49.1：失焦时结束中键拖动
});
addEventListener('contextmenu', e=>e.preventDefault());

/* v48.1：结算屏点击分派（pointerdown 与手柄焦点 A 共用；S.mode!=='over' 安全返回） */
function clickOver(p){
  if(S.mode!=='over') return;
  if(typeof v481CardClick==='function' && v481CardClick(p)) return;   // v48.1：结算屏右上角「成绩卡」chip（ux 线）
  if(S.isDaily){
    const OL = v46OverDailyLayout();     // v46.1：每日结算三按钮（重开今日挑战 / 复制成绩 / 返回标题）
    if(S.dailyReplay){                   // v48：回放局结算（重试本日回放 / 复制成绩 / 返回标题）
      if(inRect(p, OL.reset)){ SFX.pick(); startGame(1, true, { date:S.dailyDate }); return; }
      if(inRect(p, OL.copy)){ SFX.ui(); v46CopyResult(); return; }
      if(inRect(p, OL.home)){ SFX.ui(); v46ExitDaily(); S.mode='title'; return; }
      return;
    }
    if(inRect(p, OL.reset)){ SFX.pick(); startGame(1, true); return; }
    if(inRect(p, OL.copy)){ SFX.ui(); v46CopyResult(); return; }               // 仅复制文案：不改 mode / 波次 / 分数
    if(inRect(p, OL.home)){ SFX.ui(); v46ExitDaily(); S.mode='title'; return; }
    return;
  }
  if(S.kind==='weekly' || S.kind==='bossrush' || S.kind==='endless' || S.kind==='custom'){ v48OverClick(p); return; }   // v48：周常/连战/无尽结算点击分派；v49：自定义挑战
  if(inRect(p, overBtn(0))){ retryWave(true); return; }
  if(inRect(p, overBtn(1))){ S.mode='title'; return; }
}

cv.addEventListener('pointerdown', e=>{
  e.preventDefault(); cv.setPointerCapture(e.pointerId);
  if(PORTRAIT) return;
  initAudio();
  recentInput = e.pointerType==='touch' ? 'touch' : 'kb';
  touchMode = touchMode || e.pointerType==='touch';
  const p = toUI(e.clientX, e.clientY);

  if(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive()){   // v49.1.1：展示模式只允许中键拖动（旋转/双击复位），其余点击一律忽略
    if(e.button === 1){ if(typeof v491CamDown === 'function' && v491CamDown(p, e)) return; return; }
    return;
  }
  if(tutorialStep >= 0){ tutorialClick(p); return; }
  if(e.button===2){ tryDash(); return; }
  if(e.button===1){                                       // v49.1：中键 = 拖动自由视角（对局内）；其它界面忽略，不触发 UI
    if(typeof v491CamDown === 'function' && v491CamDown(p, e)) return;
    return;
  }
  if(paused){ clickPause(p); return; }
  if(TUT.active && tutPlayClick(p)) return;

  if(S.mode==='title'){ clickTitle(p); return; }
  if(S.mode==='garage'){ clickGarage(p); return; }
  if(S.mode==='between'){ clickBetween(p); return; }
  if(S.mode==='over'){ clickOver(p); return; }
  if(S.mode==='cards'){ clickCard(p); return; }
  if(inRect(p, pauseBtnRect())){ paused=true; S.jumpSel=S.wave; mouse.down=false; SFX.pick(); return; }
  {
    const ub = uiBtnRects();
    if(inRect(p, ub.minus)){ OPT.zoom = clamp(Math.round((OPT.zoom-0.1)*10)/10, 1.0, 2.0); saveOpt(); computeView(); rebuildFilters(); SFX.ui(); return; }
    if(inRect(p, ub.plus)){  OPT.zoom = clamp(Math.round((OPT.zoom+0.1)*10)/10, 1.0, 2.0); saveOpt(); computeView(); rebuildFilters(); SFX.ui(); return; }
  }

  if(e.pointerType==='touch'){
    activeTouch.set(e.pointerId, p);
    if(camGesture) return;                       // 手势进行中忽略第三指
    if(camTouchZone(p)){
      const other = camZoneAnyTouch(e.pointerId, p);
      if(other){ startCamGesture(other.id, other.pt, e.pointerId, p); return; }
    }
    if(p.x < W*0.5){
      const nowT = (performance && performance.now) ? performance.now() : Date.now();
      if(nowT - lastTapL < 320) tryDash();      // 左半屏双击 = 冲刺
      lastTapL = nowT;
      if(!stick.left) stick.left = {id:e.pointerId, ox:p.x, oy:p.y, dx:0, dy:0, knob:0};
    } else {
      if(!stick.right) stick.right = {id:e.pointerId, ox:p.x, oy:p.y, dx:0, dy:0, knob:0};
    }
  } else {
    mouse.down = true; mouse.x=p.x; mouse.y=p.y;
  }
});
cv.addEventListener('pointermove', e=>{
  const u = toUI(e.clientX, e.clientY);
  lastPtr.x = e.clientX; lastPtr.y = e.clientY;
  if(e.pointerType==='touch'){
    activeTouch.set(e.pointerId, u);
    if(camGesture && (e.pointerId === camGesture.idA || e.pointerId === camGesture.idB)){
      updateCamGesture(e.pointerId, u);
      return;
    }
    if(stick.left && stick.left.id===e.pointerId) updStick(stick.left, u);
    else if(stick.right && stick.right.id===e.pointerId) updStick(stick.right, u);
  } else {
    if(typeof v491CamMove === 'function') v491CamMove(u);   // v49.1：中键拖动 → camT 目标（阻尼平滑）
    const w = toWorld(e.clientX, e.clientY);
    mouse.x=u.x; mouse.y=u.y; mw.x=w.x; mw.y=w.y;
    pointerTrail.push({ x:u.x, y:u.y, t:S.t });
    if(pointerTrail.length > 24) pointerTrail.shift();
  }
});
function endPointer(e){
  if(typeof v491CamUp === 'function') v491CamUp();   // v49.1：松开中键 / 触控结束（无拖动时安全 no-op）
  activeTouch.delete(e.pointerId);
  if(camGesture && (e.pointerId === camGesture.idA || e.pointerId === camGesture.idB)){
    camGesture = null;
    camDampActive = true;       // 保留剩余阻尼，下一帧继续收尾并在吸附时 saveOpt()
    SFX.ui();
  }
  if(stick.left && stick.left.id===e.pointerId) stick.left=null;
  if(stick.right && stick.right.id===e.pointerId) stick.right=null;
  if(e.pointerType!=='touch') mouse.down=false;
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('wheel', e=>{ if(typeof v491Wheel === 'function' && v491Wheel(e)) e.preventDefault(); }, { passive:false });   // v49.1：滚轮缩放（对局内平滑 ±0.1×/格）
cv.addEventListener('pointerleave', e=>{ if(e.pointerType!=='touch') mouse.down=false; });
