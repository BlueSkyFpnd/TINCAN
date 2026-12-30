/* ---------- 新手引导 ---------- */
const TUT_STEPS = [
  { t:'移动 · 瞄准 · 开火', en:'MOVE · AIM · FIRE', rows:[
    ['键盘 / 鼠标', 'WASD 移动  ·  鼠标瞄准  ·  按住左键开火'],
    ['触屏', '左半屏拖动移动  ·  右半屏按住拖动瞄准并开火'],
    ['提示', '炮塔会跟随准星；保持移动，别被围住']
  ]},
  { t:'冲刺与视角', en:'DASH · CAMERA', rows:[
    ['冲刺', 'SHIFT / 鼠标右键 / 左半屏双击 —— 短暂无敌，可穿过弹幕'],
    ['视角', 'V 键切换 俯视↔等距；触屏上方双指：转=旋转，上下拖=倾斜，开合=缩放'],
    ['暂停', 'P / ESC / 顶部暂停键 打开暂停与设置；C 切换扫描线']
  ]},
  { t:'升级与目标', en:'UPGRADE · SURVIVE', rows:[
    ['选卡', '每清完一波抽一次，五张里选一张；BOSS 波后连抽 3 次；右上角方块可锁定'],
    ['BOSS', bossRuleLine()],
    ['目标', '活下去，守住熔炉！']
  ]}
];
function tutorialLayout(){
  const pw = Math.min(660, W - 64);
  const ph = Math.min(430, H - 64);
  const px = Math.round((W - pw)/2), py = Math.round((H - ph)/2);
  const bw = 168, bh = 48;
  return {
    px, py, pw, ph,
    next: { x:px+pw-bw-26, y:py+ph-bh-24, w:bw, h:bh },
    skip: { x:px+26, y:py+ph-bh-24, w:116, h:bh }
  };
}
function beginTutorial(step){
  tutorialStep = (typeof step === 'number' && step >= 0) ? step : 0;
  mouse.down = false;
  saveRun();
}
function finishTutorial(){
  tutorialStep = -1;
  OPT.tutorialDone = true;
  saveOpt();
  mouse.down = false;
  saveRun();
}
function tutorialNext(){
  if(tutorialStep < 0) return;
  SFX.ui();
  tutorialStep++;
  if(tutorialStep >= TUT_STEPS.length) finishTutorial(); else saveRun();
}
function tutorialClick(p){
  const L = tutorialLayout();
  if(inRect(p, L.skip)){ SFX.ui(); finishTutorial(); return; }
  if(inRect(p, L.next)){ tutorialNext(); return; }
}
function drawTutorial(){
  if(tutorialStep < 0) return;
  const st = TUT_STEPS[Math.min(tutorialStep, TUT_STEPS.length-1)];
  const L = tutorialLayout();
  ctx.save();
  ctx.fillStyle = 'rgba(5,4,10,0.80)'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = 'rgba(22,18,34,0.985)'; ctx.fillRect(L.px, L.py, L.pw, L.ph);
  ctx.strokeStyle = 'rgba(255,176,96,0.65)'; ctx.lineWidth = 2;
  ctx.strokeRect(L.px+1, L.py+1, L.pw-2, L.ph-2);
  ctx.fillStyle = '#ffb060'; ctx.fillRect(L.px+2, L.py+2, L.pw-4, 3);
  txt('TUTORIAL', L.px+30, L.py+40, 20, 'rgba(255,200,150,0.9)');
  txt((tutorialStep+1)+' / '+TUT_STEPS.length, L.px+L.pw-30, L.py+40, 15, 'rgba(160,150,195,0.8)', 'right');
  cnFit(st.t, L.px+L.pw/2, L.py+98, 28, '#ffe0a8', 'center', L.pw-80, 'bold');
  txt(st.en, L.px+L.pw/2, L.py+121, 12, 'rgba(160,150,195,0.7)', 'center');
  ctx.fillStyle = 'rgba(255,176,96,0.25)'; ctx.fillRect(L.px+50, L.py+138, L.pw-100, 1);
  const sy = L.py + 180;
  for(let i=0;i<st.rows.length;i++){
    const rr2 = st.rows[i], yy = sy + i*60;
    ctx.fillStyle = 'rgba(255,176,96,0.14)'; ctx.fillRect(L.px+40, yy-20, 112, 32);
    ctx.strokeStyle = 'rgba(255,176,96,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(L.px+40.5, yy-19.5, 111, 31);
    cnFit(rr2[0], L.px+96, yy+3, 14, '#ffd79a', 'center', 98);
    cnFit(rr2[1], L.px+172, yy+4, 16, 'rgba(222,214,240,0.92)', 'left', L.pw-212);
  }
  txt(LANG === 'en' ? 'ENTER/SPACE: next   ·   ESC: skip' : 'ENTER / SPACE 下一步   ·   ESC / 左下「跳过」可跳过，仅首次自动弹出', L.px+L.pw/2, L.py+L.ph-72, 12, 'rgba(160,150,180,0.55)', 'center');
  const btns = [[L.skip,'跳过',false],[L.next, tutorialStep === TUT_STEPS.length-1 ? '开始战斗' : '下一步  ▸', true]];
  for(const [b, label, main] of btns){
    const hv = inRect(mouse, b) && !touchMode;
    ctx.fillStyle = main ? (hv?'rgba(255,176,96,0.38)':'rgba(255,176,96,0.18)')
                         : (hv?'rgba(56,46,78,0.95)':'rgba(28,24,42,0.95)');
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = main ? (hv?'#ffd0a0':'#ffb060') : (hv?'rgba(170,145,210,0.9)':'rgba(105,94,145,0.6)');
    ctx.lineWidth = main ? 3 : 2;
    ctx.strokeRect(b.x+1, b.y+1, b.w-2, b.h-2);
    cnFit(label, b.x+b.w/2, b.y+b.h/2+6, main?19:17, main?'#ffe0a8':'#c8c0e0', 'center', b.w-14, 'bold');
  }
  ctx.restore();
}

/* ---------- v43.1 新手引导底座（TUT-01/02/04/09 + TUT-03 非阻塞切片） ---------- */
function tutInputKind(){
  const pref = OPT.tutorial && OPT.tutorial.input;
  if(pref === 'kb' || pref === 'touch') return pref;
  if(recentInput) return recentInput;
  if(touchMode) return 'touch';
  try{
    if(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) return 'touch';
  }catch(e){}
  return 'kb';
}
function tutToggleInput(){
  if(!OPT.tutorial) OPT.tutorial = tutNormalize(null, OPT.tutorialDone);
  OPT.tutorial.input = (tutInputKind() === 'touch') ? 'kb' : 'touch';
  saveOpt();
}
function tutSetStep(n){
  n = Math.max(0, Math.min(TUT_STEP_DONE, n | 0));
  TUT.step = n;
  if(!TUT.replay){
    if(!OPT.tutorial) OPT.tutorial = tutNormalize(null, OPT.tutorialDone);
    OPT.tutorial.step = n;
    saveOpt();
    if(TUT.active) saveRun();
  }
}
function beginTutorialV2(replay){
  if(replay){
    TUT.active = true; TUT.replay = true; TUT.step = 0;
  } else {
    if(OPT.tutorialDone) return;
    if(!OPT.tutorial) OPT.tutorial = tutNormalize(null, OPT.tutorialDone);
    TUT.active = true; TUT.replay = false;
    TUT.step = Math.max(0, Math.min(2, OPT.tutorial.step | 0));
  }
  mouse.down = false; stick.left = null; stick.right = null; activeTouch.clear();
  hintNow = null; hintQ.length = 0;
  saveRun();
}
function tutComplete(skipped){
  if(!TUT.active) return;
  const wasReplay = TUT.replay;
  TUT.active = false; TUT.replay = false; mouse.down = false;
  if(wasReplay){
    REPLAY_TUT = false; paused = false; settingsFromMenu = false;
    S.mode = 'title'; S.bannerT = 0; TUT.step = 0;
    return;
  }
  TUT.step = TUT_STEP_DONE;
  OPT.tutorial.step = TUT_STEP_DONE;
  OPT.tutorial.done = true;
  OPT.tutorial.skipped = !!skipped;
  OPT.tutorialDone = true;
  saveOpt();
  saveRun();
}
function startTutorialReplay(){
  if(!OPT.tutorial || !OPT.tutorial.done) return;
  const keepRaw = load(RUN_KEY), keepSaved = savedRun;
  REPLAY_TUT = true;
  reset();                         // reset 会清 tincan.run；重看是沙盒，立即还原真实挂起存档
  if(keepRaw){ try{ localStorage.setItem(RUN_KEY, keepRaw); }catch(e){} }
  savedRun = keepSaved;
  paused = false; settingsFromMenu = false; S._newBest = false;
  S.startWave = 1; S.wave = 0;
  P.rate *= 0.85; P.maxhp += 1; P.hp = P.maxhp;
  taken['rate'] = 1; taken['hp'] = 1;
  clampStats();
  nextWave();
  OPT.tutorial.replayCount = (OPT.tutorial.replayCount || 0) + 1;
  saveOpt();
  beginTutorialV2(true);
}
function tutOnCardsEntered(){
  if(!TUT.active) return;
  if(TUT.step === 0) tutSetStep(1);
}
function tutOnFirstPickDone(wave){
  if(!TUT.active || wave !== 1) return;
  if(TUT.step <= 1) tutSetStep(2);
}

/* 游戏内顶部非阻塞教练条：只占自己的按钮矩形，不暂停、不截键盘/触屏战斗输入 */
function tutCoachRect(){
  const compact = H < 520;
  const w = Math.min(compact ? W - 24 : 720, W - 24);
  const h = compact ? 130 : 142;
  return { x:Math.round((W - w) / 2), y:compact ? 48 : 64, w:w, h:h, compact:compact };
}
function tutPlayButtons(){
  const R = tutCoachRect(), compact = R.compact;
  const bh = compact ? 30 : 34, gap = 8;
  const iw = compact ? 136 : 154, sw = 92, ow = 86;
  const y = R.y + R.h - bh - 10;
  const ok = { x:R.x + R.w - 12 - ow, y:y, w:ow, h:bh };
  const skip = { x:ok.x - gap - sw, y:y, w:sw, h:bh };
  const input = { x:skip.x - gap - iw, y:y, w:iw, h:bh };
  return { ok:ok, skip:skip, input:input };
}
function tutCoachInfo(){
  const touch = tutInputKind() === 'touch';
  if(TUT.step === 0){
    return {
      title:'第 1 波 · 移动、瞄准、开火',
      lines: touch ? [
        '左半屏拖动移动 · 右半屏按住拖动瞄准并开火',
        '炮塔跟随准星；保持移动，清完本波选第一张升级卡'
      ] : [
        'WASD 移动 · 鼠标瞄准 · 按住左键开火',
        '炮塔跟随准星；保持移动，清完本波选第一张升级卡'
      ],
      ok:'知道了'
    };
  }
  if(TUT.step === 2){
    return {
      title:'冲刺与视角',
      lines: touch ? [
        '左半屏双击冲刺（短暂无敌） · 上方双指旋转/倾斜/缩放',
        '顶部暂停键打开暂停与设置',
        bossRuleLine()
      ] : [
        'SHIFT / 鼠标右键冲刺（短暂无敌） · V 切换视角 · P/ESC 暂停与设置',
        'C 可切换扫描线；以上操作随时可用',
        bossRuleLine()
      ],
      ok:'明白了'
    };
  }
  return null;
}
function drawTutCoach(){
  if(!TUT.active || paused || S.mode !== 'play') return;
  if(TUT.step === 1) return;       // 等待/正在首次选卡：由 drawCards 内联教练负责
  const info = tutCoachInfo(); if(!info) return;
  const R = tutCoachRect(), B = tutPlayButtons(), compact = R.compact;
  uiPanel(R.x, R.y, R.w, R.h, { fill:'rgba(12,16,20,0.94)', main:true, accent:ART.tok.accent || '#74CFC6', border:ART.tok.border });
  cnFit(info.title, R.x + 16, R.y + (compact ? 22 : 26), compact ? 15 : 18, ART.tok.primaryHi || '#FFDFA8', 'left', R.w - 32, 'bold');
  let yy = R.y + (compact ? 40 : 46);
  for(let i=0;i<info.lines.length;i++){
    cnFit(info.lines[i], R.x + 16, yy, compact ? 12 : 14, 'rgba(240,236,226,0.92)', 'left', R.w - 32);
    yy += compact ? 17 : 20;
  }
  uiBtn(B.ok, info.ok, { main:true, fs:compact ? 13 : 15 });
  uiBtn(B.skip, '跳过引导', { fs:compact ? 12 : 14 });
  uiBtn(B.input, LANG === 'en' ? (tutInputKind() === 'touch' ? 'Keyboard Guide' : 'Touch Guide') : ('切换为' + (tutInputKind() === 'touch' ? '键鼠' : '触屏') + '说明'), { fs:compact ? 11 : 13 });
}
function tutPlayClick(p){
  if(!TUT.active || S.mode !== 'play' || TUT.step === 1) return false;
  const B = tutPlayButtons();
  if(inRect(p, B.input)){ SFX.ui(); tutToggleInput(); return true; }
  if(inRect(p, B.skip)){ SFX.ui(); tutComplete(true); return true; }
  if(inRect(p, B.ok)){
    SFX.ui();
    if(TUT.step === 0) tutSetStep(1);
    else if(TUT.step >= 2) tutComplete(false);
    return true;
  }
  return false;
}

/* 首次选卡教练：复用现有卡面/锁定/换一批，不新增面板层或消费 */
function tutCardsSkipRect(){ return { x:W - 124, y:10, w:112, h:28 }; }
function tutCardsLines(){
  if (LANG === 'en') return [
    '① Cards: click a card to mount it; effects apply for this run',
    '② Lock: click the top-right square, up to ' + MAX_PINS + ' cards; locked cards always appear in every draw',
    "③ Reroll: redraw " + CARD_N + " cards for free, unlimited, and it doesn't use this pick"
  ];
  return [
    '① 卡牌：点卡面装上，效果本局立即生效',
    '② 锁定：点右上角方块，最多 ' + MAX_PINS + ' 张；锁定后每次抽卡必出',
    '③ 换一批：免费重抽 ' + CARD_N + ' 张，不限次数，不占本次选卡'
  ];
}
function tutCardsClick(p){
  if(!TUT.active || TUT.step !== 1 || S.mode !== 'cards') return false;
  if(inRect(p, tutCardsSkipRect())){ SFX.ui(); tutComplete(true); return true; }
  return false;
}
function drawCardsCoach(){
  if(!TUT.active || TUT.step !== 1 || S.mode !== 'cards' || !cards || !cards.length) return;
  const compact = H < 520;
  const r0 = cardRect(0), a0 = cardAnim(0), rr = rerollRect();
  const showK = clamp(cardAge / 0.42, 0, 1);
  const pulse = 0.56 + 0.24 * Math.sin(S.t * 4.2);
  ctx.save();
  ctx.globalAlpha = showK * pulse;
  ctx.strokeStyle = ART.tok.primaryHi || '#FFDFA8'; ctx.lineWidth = 2;
  uiCutPath(r0.x - 2, r0.y + a0.shift - 2, r0.w + 4, r0.h + 4, 5); ctx.stroke();
  uiCutPath(rr.x - 2, rr.y - 2, rr.w + 4, rr.h + 4, 5); ctx.stroke();
  const lk = lockRect(0);
  ctx.lineWidth = 2;
  uiCutPath(lk.x - 3, lk.y + a0.shift - 3, lk.w + 6, lk.h + 6, 3); ctx.stroke();
  ctx.restore();
  // 三步说明放在换一批下方；小屏压缩行距，不挡牌面点击
  const lines = tutCardsLines();
  const fs = compact ? 11 : 14, lh = compact ? 15 : 20;
  const y0 = rr.y + rr.h + (compact ? 6 : 12) + fs;
  for(let i=0;i<lines.length;i++){
    ctx.globalAlpha = 0.25 + 0.75 * showK;
    cnFit(lines[i], W / 2, y0 + i * lh, fs, i === 2 ? (ART.tok.accent || '#74CFC6') : 'rgba(240,236,226,0.94)', 'center', W - 36, i === 0 ? 'bold' : '');
  }
  ctx.globalAlpha = 1;
  if(showK > 0.45) uiBtn(tutCardsSkipRect(), '跳过引导', { fs:13 });
}

/* ---------- HINT_DEFS 最小一次性提示底座（P0 仅 sniper / heavy） ---------- */
const HINT_DEFS = [
  { id:'enemy_sniper', type:'sniper', title:'狙击预警',
    text:'狙击车开火前会显示蓄力瞄准线；看到后横移或冲刺躲避。' },
  { id:'enemy_heavy', type:'heavy', title:'重装装甲',
    text:'重装车正面减伤 65%；绕到侧面或后方攻击更有效。' }
];
function tryHintForEnemy(e){
  if(demo || REPLAY_TUT || !e) return;   // 重看是沙盒：不写正式 OPT.tutorial.seen / 不弹一次性提示
  const def = HINT_DEFS.find(d => d.type === e.type);
  if(!def) return;
  if(!OPT.tutorial) OPT.tutorial = tutNormalize(null, OPT.tutorialDone);
  if(!OPT.tutorial.seen || typeof OPT.tutorial.seen !== 'object') OPT.tutorial.seen = {};
  if(OPT.tutorial.seen[def.id]) return;
  OPT.tutorial.seen[def.id] = true;       // 触发即记：刷新/重看/再生成不重弹
  saveOpt();
  hintQ.push(def);
}
function hintTick(dt){
  if(!hintNow && hintQ.length) hintNow = { def:hintQ.shift(), t:0, dur:3.5 };
  if(hintNow){
    hintNow.t += dt;
    if(hintNow.t >= hintNow.dur) hintNow = null;
  }
}
function drawHintNow(){
  if(!hintNow || paused || S.mode !== 'play') return;
  const def = hintNow.def, compact = H < 520;
  const w = Math.min(W - 32, 760), h = compact ? 32 : 36;
  let y = 68;
  if(TUT.active && TUT.step !== 1){ const R = tutCoachRect(); y = R.y + R.h + 7; }
  const x = Math.round((W - w) / 2);
  const a = Math.min(1, hintNow.t / 0.18, Math.max(0, (hintNow.dur - hintNow.t) / 0.35));
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  uiPanel(x, y, w, h, { fill:'rgba(20,16,14,0.94)', border:'rgba(255,176,96,0.72)', accent:'#FFB060', stripe:2 });
  cnFit(tr(def.title) + ' · ' + tr(def.text), W / 2, y + h / 2 + (compact ? 4 : 5), compact ? 12 : 14, '#FFE8C8', 'center', w - 28, 'bold');
  ctx.restore();
}

