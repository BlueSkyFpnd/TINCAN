/* ---------- QA / 调试钩子（只读查询 + 注入；与 v46 的 window.__v46 并存；增量挂载） ---------- */
function v47Probe(){
  const P0 = (typeof P !== 'undefined' && P) || {};
  const en = [];
  if(typeof enemies !== 'undefined' && enemies){
    for(let i=0;i<enemies.length && i<3;i++){ const e = enemies[i]; en.push([e.type, e.affix||'', +(+e.hp).toFixed(3), +(+e.spd).toFixed(3), +(+e.rateMul).toFixed(5)]); }
  }
  const sq = [];
  if(typeof spawnQ !== 'undefined' && spawnQ){
    for(let i=0;i<spawnQ.length && i<8;i++){ const q = spawnQ[i]; sq.push([q.type, q.affix||'', +(+q.t).toFixed(3)]); }
  }
  return {
    wave: (S.wave|0), score: (S.score|0), kills: (S.kills|0), heat: heatOn(), lives: (S.lives|0),
    P: { hp:P0.hp, maxhp:P0.maxhp, spd:+(+P0.spd||0).toFixed(4), rate:+(+P0.rate||0).toFixed(4), bspd:+(+P0.bspd||0).toFixed(4), dmg:P0.dmg, shots:P0.shots, pierce:P0.pierce },
    enemies: en, spawnQ: sq, spawnN: (spawnQ ? spawnQ.length : 0)
  };
}
window.__v47 = window.__v47 || {};
Object.assign(window.__v47, {
  heat: function(){ return heatOn(); },
  asc: function(){ return JSON.parse(JSON.stringify(ASC)); },
  mods: function(h){ return Object.assign({}, heatMods(h)); },
  diff: function(){ return Object.assign({}, diffNow()); },
  setHeat: function(n){ if(!ASC.unlocked) n = 0; ASC.sel = clamp(n|0, 0, V47_HEATMAX); v47AscSave(); return ASC.sel; },
  unlockAsc: function(){ return v47AscUnlock(); },
  bossKill: function(wave){ if(wave === undefined) v47OnBossKilled({ type:'boss' }); else v47OnBossKilled({ type:'boss' }, wave|0); },
  probe: function(){ return v47Probe(); },
  spawnQ: function(){ return spawnQ.map(function(q){ return { type:q.type, affix:q.affix||'', t:q.t }; }); },
  rect: function(k){ const r = v47HeatChipLayout(); return { x:r.x, y:r.y, w:r.w, h:r.h, compact:!!r.compact }; },
  meta: function(){ return JSON.parse(JSON.stringify(META)); },
  buy: function(id){ return v47MetaBuy(id); },
  owned: function(){ return Object.keys(META.owned); },
  partOwned: function(key, i){ return v47PartOwned(key, i); },
  pickCount: function(){ return v47CardCount(); },
  /* 以下为测试/截图便利接口（不属于设计契约，可安全忽略） */
  tab: function(t){ if(t === 'ach' || t === 'armory' || t === 'daily') v47PanelTab = t; return v47PanelTab; },
  tabRect: function(k){ const rs = v47PanelTabRects(v46PanelLayout()); for(const r of rs) if(r.key === k) return { x:r.x, y:r.y, w:r.w, h:r.h }; return null; },
  armoryRect: function(id){ const A = v47ArmoryLayout(); for(const c of A.cells) if(c.it.id === id) return { x:c.x, y:c.y, w:c.w, h:c.h }; return null; },
  itemState: function(id){ const it = v47FindItem(id); return it ? v47ItemState(it) : null; },
  armoryCells: function(){ return v47ArmoryLayout().cells.map(function(c){ return { id:c.it.id, x:c.x, y:c.y, w:c.w, h:c.h }; }); },
  setBadges: function(n){ META.badges = Math.max(0, Math.floor(+n) || 0); v47MetaSave(); return META.badges; },
  grant: function(key, n){ return v47MetaGrant(key, (n|0) || 0, null); },
  daily: function(d){ return v47MetaOnDaily(d); },
  runOver: function(){ v47MetaOnRunOver(); },
  achUnlock: function(id){ return v46AchUnlock(id); },
  panelTab: function(){ return v47PanelTab; },
  texts: function(){ return { txt: V47_TXT, en: EN_V47 }; }
});

/* v47.2：手柄注入 + 手柄/键位只读查询（增量挂载到 __v46，不改旧字段名/义） */
Object.assign(window.__v46, {
  simPad: function(o){
    if(o === null || o === undefined){ PAD_SIM = null; return null; }
    if(typeof o !== 'object') return null;
    PAD_SIM = {
      id: String(o.id || 'sim'),
      connected: true,
      axes: Array.isArray(o.axes) ? o.axes.slice(0, 4) : [0, 0, 0, 0],
      buttons: Array.isArray(o.buttons) ? o.buttons.slice(0, 17).map(function(b){
        if(typeof b === 'number') return { pressed: b > 0.5, value: b };
        if(b && typeof b === 'object') return { pressed: !!b.pressed, value: (typeof b.value === 'number') ? b.value : (b.pressed ? 1 : 0) };
        return { pressed:false, value:0 };
      }) : []
    };
    return true;
  },
  padInfo: function(){
    return { connected: PAD.connected, id: PAD.id, mx: PAD.mx, my: PAD.my, ax: PAD.ax, ay: PAD.ay, amag: PAD.amag,
             aim: !!PAD.aim, ang: PAD.ang, fire: !!PAD.fire, edges: Object.assign({}, PAD.edges || {}),
             camMod: !!PAD.camMod, camX: PAD.camX || 0, camY: PAD.camY || 0, camZoom: PAD.camZoom || 0 };
  },
  keysInfo: function(){
    const labels = {};
    for(const k in KEY_DEFS) labels[k] = keyLabel((OPT.keys && OPT.keys[k]) || KEY_DEFS[k]);
    return { keys: Object.assign({}, OPT.keys || {}), labels: labels, open: !!keysPanel, capture: keysCapture };
  },
  keysRects: function(){
    const K = keysPanelLayout();
    return { panel:{ x:K.px, y:K.py, w:K.pw, h:K.ph },
             rows:K.rows.map(function(r){ return { id:r.id, label:r.label, x:r.x, y:r.y, w:r.w, h:r.h }; }),
             defaults:{ x:K.btnDefaults.x, y:K.btnDefaults.y, w:K.btnDefaults.w, h:K.btnDefaults.h },
             back:{ x:K.btnBack.x, y:K.btnBack.y, w:K.btnBack.w, h:K.btnBack.h } };
  }
});

/* 标题界面：俯视 / 等距 一键切换（和 V 键等价，触屏也能点） */
function viewToggleRect(){
  const CB = camBtns();
  const x = CB[3].x + CB[3].w + 14;
  const w = Math.max(56, Math.min(104, W - 16 - x));
  return { x, y: CB[0].y, w, h: CB[0].h };
}

function drawTitle(){
  ctx.fillStyle = ART.tok.void || '#0B0E11'; ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<7;i++){
    const y = (S.t*28 + i*92) % (H+120) - 60;
    ctx.fillStyle='rgba(255,140,60,'+(0.02+0.015*Math.sin(S.t+i))+')';
    ctx.fillRect(0,y,W,20);
  }
  ctx.globalCompositeOperation='source-over';

  const ts = clamp(Math.round(W*0.108), 52, 150);
  const yT = Math.round(H*0.305);
  // U3：青色重影 rgba(116,207,198,0.20) → 主字 primary（底）→ primaryHi 亮面；无金色扫光/金粉
  txt('TINCAN', W/2+4, yT+4, ts, 'rgba(116,207,198,0.20)', 'center');
  txt('TINCAN', W/2, yT, ts, ART.tok.primary || '#F0A950', 'center');
  ctx.save(); ctx.globalAlpha = 0.80; txt('TINCAN', W/2 - 1.5, yT - 2, ts, ART.tok.primaryHi || '#FFDFA8', 'center'); ctx.restore();
  cn('铁  罐', W/2, Math.round(H*0.392), Math.round(ts*0.29), 'rgba(240,236,226,0.80)', 'center');

  cnFit('WASD 移动  ·  鼠标瞄准  ·  左键开火  ·  SHIFT/右键冲刺  ·  V 视角  ·  P 暂停', W/2, Math.round(H*0.462), 17, 'rgba(190,182,215,0.72)', 'center', W-60);
  cnFit('手机：左半屏移动  ·  右半屏瞄准开火  ·  左半屏双击冲刺  ·  上方双指旋转/倾斜/缩放', W/2, Math.round(H*0.505), 14, 'rgba(170,162,200,0.55)', 'center', W-60);

  cn('选择起点', W/2, Math.round(H*0.558), 15, 'rgba(255,200,150,0.7)', 'center');
  {
    const S3 = stepperLayout();
    const btns = [[S3.down2,'«',-10],[S3.down1,'‹',-1],[S3.up1,'›',1],[S3.up2,'»',10]];
    for(const [r,lab] of btns){
      const hv = inRect(mouse,r) && !touchMode;
      uiPanel(r.x, r.y, r.w, r.h, { fill: hv ? 'rgba(42,52,60,0.96)' : 'rgba(20,24,28,0.90)', border: hv ? ART.tok.primaryHi : ART.tok.border, stripe: 0 });
      txt(lab, r.x+r.w/2, r.y+r.h/2+8, 20, hv ? ART.tok.primaryHi : ART.tok.text, 'center');
    }
    uiPanel(S3.num.x, S3.num.y, S3.num.w, S3.num.h, { fill: 'rgba(240,169,80,0.14)', main: true, border: ART.tok.primary, accent: ART.tok.primary });
    txt(LANG === 'en' ? ('Wave ' + S.sel) : ('第 ' + S.sel + ' 波'), S3.num.x+S3.num.w/2, S3.num.y+S3.num.h/2+8, 18, ART.tok.primaryHi || '#FFDFA8', 'center', 'bold');
  }
  v47DrawHeatChip();       // v47：标题 HEAT 选择器（与「选择起点」同一行靠右；窄屏回退右上角）

  // 镜头档位
  const CB = camBtns();
  if(CB[0].x > 56){
    cnFit('镜头', CB[0].x-14, CB[0].y+CB[0].h/2+5, 13, 'rgba(255,200,150,0.7)', 'right', 40);
  }
  for(const c of CB){
    const on = Math.abs((OPT.zoom||1) - c.v) < 0.06;
    const hv = inRect(mouse,c) && !touchMode;
    uiPanel(c.x, c.y, c.w, c.h, { fill: on ? 'rgba(111,201,192,0.18)' : (hv ? 'rgba(42,52,60,0.92)' : 'rgba(20,24,28,0.88)'), main: on, accent: ART.tok.accent, border: on ? ART.tok.accent : (hv ? ART.tok.primaryHi : ART.tok.border), stripe: on ? undefined : 0 });
    txt(c.v.toFixed(1)+'×', c.x+c.w/2, c.y+c.h/2+6, 15, on ? ART.tok.accent : (hv ? ART.tok.text : 'rgba(214,210,205,0.82)'), 'center');
  }
  // 俯视 / 等距 视角切换按钮
  {
    const vb2 = viewToggleRect();
    const on = Math.abs(OPT.yaw||0) > 1;
    const hv = inRect(mouse, vb2) && !touchMode;
    uiPanel(vb2.x, vb2.y, vb2.w, vb2.h, { fill: on ? 'rgba(240,169,80,0.20)' : (hv ? 'rgba(42,52,60,0.92)' : 'rgba(20,24,28,0.88)'), main: on, accent: ART.tok.primary, border: on ? ART.tok.primary : (hv ? ART.tok.primaryHi : ART.tok.border), stripe: on ? undefined : 0 });
    cnFit(on ? '等距' : '俯视', vb2.x+vb2.w/2, vb2.y+vb2.h/2+6, 15, on ? ART.tok.primaryHi : (hv ? ART.tok.text : 'rgba(214,210,205,0.82)'), 'center', vb2.w-10);
  }

  const B = titleBtns();
  for(const b of [B.resume, B.start, B.garage, B.opt, B.ach, B.hist].filter(Boolean)){
    uiBtn(b, b.label, { main: b.main, fs: Math.min(24, Math.round(b.h*0.42)) });
  }
  if(B.daily) drawTitleDailyBtn(B.daily);      // v46：每日挑战（主按钮 + 今日最佳小字）
  { // v47：标题右下 BEST 行按当前 Heat 选择分档显示（sel>0 → 该档最高分）；小横屏避免压到第二行标题按钮
    const hs = (!ASC.unlocked) ? 0 : clamp(ASC.sel|0, 0, V47_HEATMAX);
    const bestLine = hs > 0 ? ('BEST H' + hs + ' ' + ((ASC.best[hs]|0) || 0)) : ('BEST ' + S.best);
    txt(bestLine, W-16, (H < 520 ? H - 5 : H - 14), (H < 520 ? 13 : 16), 'rgba(140,132,170,0.5)','right');
  }
  txt(VER, 14, 20, 11, 'rgba(140,132,170,0.35)');
  v48DrawModeChip();       // v48：标题左下「模式」chip（模式面板入口；M 键同效）
}

function clickTitle(p){
  if(v48Modal){ v48ClickModal(p); return; }   // v48：模式面板/挑战码浮层打开时优先处理
  if(v46Panel){ clickV46Panel(p); return; }    // v46：成就/战绩面板打开时优先处理关闭
  if(inRect(p, v48ModeChipRect())){ v48Modal='modes'; SFX.ui(); return; }   // v48：标题左下「模式」chip
  {
    const S3 = stepperLayout();
    const map = [[S3.down2,-10],[S3.down1,-1],[S3.up1,1],[S3.up2,10]];
    for(const [r,d] of map){
      if(inRect(p,r)){ S.sel = clamp(S.sel + d, 1, 99); SFX.ui(); return; }
    }
  }
  if(v47ClickHeatChip(p)) return;   // v47：标题 HEAT 选择器（锁定 → 解锁条件 toast；点箭头调 ASC.sel）
  for(const c of camBtns()){
    if(!inRect(p,c)) continue;
    OPT.zoom = c.v; saveOpt(); computeView(); rebuildFilters(); SFX.ui(); return;
  }
  {
    const vb2 = viewToggleRect();
    if(inRect(p, vb2)){
      OPT.yaw = Math.abs(OPT.yaw||0) > 1 ? 0 : 40;
      applyYaw(OPT.yaw); saveOpt(); SFX.ui(); return;
    }
  }
  const B = titleBtns();
  if(B.resume && inRect(p, B.resume)){
    SFX.pick();
    if(restoreRun()){ saveRun(); }
    return;
  }
  if(inRect(p, B.start)){ SFX.pick(); startGame(S.sel); return; }
  if(inRect(p, B.garage)){ SFX.ui(); gSlot=0; S.mode='garage'; return; }
  if(inRect(p, B.opt)){ SFX.ui(); settingsFromMenu = true; paused = true; return; }
  if(B.daily && inRect(p, B.daily)){ SFX.pick(); startGame(1, true); return; }   // v46：每日挑战（固定第 1 波/普通难度/日期种子）
  if(B.ach && inRect(p, B.ach)){ SFX.ui(); v46Panel = 'ach'; v47PanelTab = 'ach'; return; }   // v46：成就面板（v47：带 成就/军械库 tab）
  if(B.hist && inRect(p, B.hist)){ SFX.ui(); v46Panel = 'hist'; return; }        // v46：战绩面板
}

/* v47.2 无障碍：色弱配色 / 减少闪屏 只读查询（测试/调试用；不写任何状态） */
window.__v46.cbInfo = function(){
  const glOn = !!(typeof RENDER_GL !== 'undefined' && RENDER_GL && typeof GL !== 'undefined' && GL);
  let glBeCol = null, glFxEnemy = null;
  try{ if(glOn && GL.be && GL.be.material && GL.be.material.color){ const c = GL.be.material.color; glBeCol = [c.r, c.g, c.b]; } }catch(e){}
  try{ if(glOn && GL.fx && GL.fx.cEnemy) glFxEnemy = Array.prototype.slice.call(GL.fx.cEnemy); }catch(e){}
  return { cb: OPT.cb, reduceFlash: !!OPT.reduceFlash, art: ART_KEY,
    enemyAlert: ART.tok.enemyAlert, enemyCore: ART.tok.enemyCore, alertHot: ART.tok.alertHot || '#FFFFFF',
    pal: { rg: CB_PAL.rg.enemyAlert, by: CB_PAL.by.enemyAlert },
    gl: glOn, glBeCol: glBeCol, glFxEnemy: glFxEnemy };
};
