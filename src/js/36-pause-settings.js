/* ---------- 暂停 / 设置 ---------- */
function pauseBtnRect(){ return { x: W/2-22, y: 8, w: 44, h: 34 }; }
function uiBtnRects(){
  const h = 28, w = 32, vw = 52, gap = 6, right = W - 16, y = 86;
  const plus  = {x: right-w, y:y, w:w, h:h};
  const val   = {x: right-w-gap-vw, y:y, w:vw, h:h};
  const minus = {x: right-w-gap-vw-gap-w, y:y, w:w, h:h};
  return {minus:minus, val:val, plus:plus};
}

const ROWDEF = [
  { id:'vol',    label:'音效音量', kind:'slider', step:0.1 },
  { id:'music',  label:'音乐音量', kind:'slider', step:0.1 },
  { id:'shake',  label:'屏幕震动', kind:'slider', step:0.1 },
  { id:'crt',    label:'扫描线滤镜', kind:'toggle' },
  { id:'sticks', label:'显示摇杆', kind:'toggle' },
  { id:'assist', label:'瞄准辅助', kind:'toggle' },
  { id:'cb',     label:'色弱配色', kind:'cycle' },
  { id:'reduceFlash', label:'减少闪屏', kind:'toggle' },
  { id:'ui',     label:'界面大小', kind:'slider', step:0.1 },
  { id:'zoom',   label:'镜头缩放', kind:'slider', step:0.1 },
  { id:'warm',   label:'色调（冷↔暖）', kind:'slider', step:0.1 },
  { id:'themeAmt',label:'主题色强度', kind:'slider', step:0.1 },
  { id:'tilt',   label:'视角倾斜', kind:'slider', step:0.1 },
  { id:'yaw',    label:'视角旋转', kind:'slider', step:0.1 },
  { id:'perf',   label:'性能档位', kind:'cycle' },
  { id:'gl',     label:'3D 渲染（WebGL）', kind:'toggle' },
  { id:'diff',   label:'难度', kind:'cycle' },
  { id:'lang',   label:'语言', kind:'cycle' },
  { id:'keys',   label:'按键设置', kind:'action' }   // v47.2：键盘按键重绑定入口（排在 lang 之后）
];

function pauseLayout(){
  const compact = H < 560;                 // 小横屏/小窗：压缩头部间距，让 16 行设置完整落在面板内
  const pw = Math.min(600, W-70);
  const ph = Math.min(600, H - (compact ? 16 : 40));   // v47.2：面板上限 520→600，为新增的色弱配色/减少闪屏两行留出行高（18 行）
  const px = (W-pw)/2, py = (H-ph)/2;
  const inner = pw - 56;
  const bh = Math.min(48, Math.round(ph*(compact ? 0.075 : 0.095)));
  const bw = (inner - 32)/3;
  const by = py + (compact ? 36 : Math.round(ph*0.115));
  let acts;
  if(settingsFromMenu){
    if(OPT.tutorial && OPT.tutorial.done){
      const gap = 12, w1 = Math.min(230, (inner - gap) / 2);
      const ax = px + 28 + (inner - (2*w1 + gap)) / 2;
      acts = [
        { id:'back', label:'返回', main:false, x:ax, y:by, w:w1, h:bh },
        { id:'replay', label:'重看新手引导', main:true, x:ax+w1+gap, y:by, w:w1, h:bh }
      ];
    } else {
      const w1 = Math.min(240, inner);
      acts = [{ id:'back', label:'返回', main:true, x: px+28+(inner-w1)/2, y: by, w: w1, h: bh }];
    }
  } else {
    const defs = [
      {id:'resume', label:'继续游戏', main:true},
      {id:'retry',  label:'重开本波'},
      {id:'home',   label:'返回主界面'}
    ];
    acts = defs.map((a,i)=>({ id:a.id, label:a.label, main:!!a.main,
        x: px+28+i*(bw+16), y: by, w: bw, h: bh }));
  }
  const showJump = !S.isDaily && S.kind==='normal';   // v46.1：每日挑战暂停菜单不提供跳波（不绘制、不可点）；v48：仅标准局有跳波
  const jumpH = compact ? 24 : 30, jGap = 6, jAw = 34, jw = 84;
  const jumpY = by + bh + (compact ? 5 : 9);
  const jnw = Math.min(200, inner - 4*jAw - 5*jGap - jw);
  let jcx = px + 28;
  const jump = {};
  jump.d2 = {x:jcx, y:jumpY, w:jAw, h:jumpH}; jcx += jAw+jGap;
  jump.d1 = {x:jcx, y:jumpY, w:jAw, h:jumpH}; jcx += jAw+jGap;
  jump.num= {x:jcx, y:jumpY, w:jnw, h:jumpH}; jcx += jnw+jGap;
  jump.u1 = {x:jcx, y:jumpY, w:jAw, h:jumpH}; jcx += jAw+jGap;
  jump.u2 = {x:jcx, y:jumpY, w:jAw, h:jumpH};
  jump.go = {x: px+28+inner-jw, y:jumpY, w:jw, h:jumpH};

  const sy0 = (showJump ? (jumpY + jumpH) : (by + bh)) + (compact ? 6 : 10);   // 每日局隐藏跳转行后设置行上移
  const bottomPad = compact ? 10 : 20;
  // v47.2 合并：19 行设置（16 既有 + 色弱配色 + 减少闪屏 + 按键设置）→ 最小行高下调，保证所有行 y+rh 落在面板内
  const rh = Math.max(compact ? 13 : 18, (py + ph - bottomPad - sy0)/ROWDEF.length);
  const rows = ROWDEF.map((d,i)=>({ def:d, id:d.id, label:d.label, x:px+28, y: sy0+i*rh, w: inner, h: rh }));
  return {px,py,pw,ph,acts,rows,rh,jump:jump,compact,showJump:showJump,titleY:py + (compact ? 26 : Math.round(ph*0.10))};
}

function sliderCtl(r){
  const h = Math.min(32, r.h-8);
  const y = r.y + (r.h-h)/2;
  const plus  = { x: r.x+r.w-42, y:y, w:36, h:h };
  const minus = { x: r.x+r.w-186, y:y, w:36, h:h };
  const bar   = { x: r.x+r.w-142, y:y+h/2-6, w:92, h:12 };
  return {minus, plus, bar};
}

function optVal(id){
  if(id==='vol') return OPT.vol;
  if(id==='music') return (OPT.music === undefined ? 0.55 : OPT.music);
  if(id==='shake') return OPT.shake;
  if(id==='ui') return (OPT.ui-0.8)/0.6;
  if(id==='zoom') return (OPT.zoom-1.0)/1.0;
  if(id==='warm') return (OPT.warm===undefined?0.65:OPT.warm);
  if(id==='themeAmt') return (OPT.themeAmt===undefined?1:OPT.themeAmt)/1.5;
  if(id==='tilt') return camNormTilt(OPT.tilt===undefined?33:OPT.tilt)/V491_TILT_MAX;   // v49.1.1：可玩俯仰 0..85°（映射 0..1）
  if(id==='yaw') return clamp(((OPT.yaw===undefined?0:OPT.yaw) + 180)/360, 0, 1);   // v49.1：360° 全范围（-180..180）
  if(id==='perf') return (OPT.perf | 0);
  if(id==='crt') return OPT.crt;
  if(id==='sticks') return OPT.sticks;
  if(id==='assist') return OPT.assist;
  if(id==='cb') return OPT.cb;
  if(id==='reduceFlash') return !!OPT.reduceFlash;
  if(id==='lang') return LANG;
  return DIFF[OPT.diff].n;
}
function optSet(id, d){
  if(id==='vol'){ OPT.vol = clamp(Math.round((OPT.vol + d*0.1)*10)/10, 0, 1); if(master) master.gain.value = OPT.vol; }
  else if(id==='music'){ OPT.music = clamp(Math.round(((OPT.music === undefined ? 0.55 : OPT.music) + d*0.1)*10)/10, 0, 1); musicSetVolume(); }
  else if(id==='shake'){ OPT.shake = clamp(Math.round((OPT.shake + d*0.1)*10)/10, 0, 1); }
  else if(id==='ui'){ OPT.ui = clamp(Math.round((OPT.ui + d*0.1)*10)/10, 0.8, 1.4); }
  else if(id==='zoom'){ OPT.zoom = clamp(Math.round((OPT.zoom + d*0.1)*10)/10, 1.0, 2.0); computeView(); rebuildFilters(); }
  else if(id==='warm'){ OPT.warm = clamp(Math.round(((OPT.warm===undefined?0.65:OPT.warm) + d*0.1)*10)/10, 0, 1); }
  else if(id==='themeAmt'){ OPT.themeAmt = clamp(Math.round(((OPT.themeAmt===undefined?1:OPT.themeAmt) + d*0.1)*10)/10, 0, 1.5); }
  else if(id==='tilt'){ OPT.tilt = clamp(Math.round((OPT.tilt===undefined?33:OPT.tilt) + d*3), 0, V491_TILT_MAX); applyTilt(OPT.tilt); refreshView(); }   // v49.1.1：俯仰 0–85° 步进 ±3°，两端夹住不环绕
  else if(id==='yaw'){ OPT.yaw = clamp((OPT.yaw===undefined?0:OPT.yaw) + d*6, -180, 180); applyYaw(OPT.yaw); refreshView(); }   // v49.1：360° 范围
  else if(id==='crt'){ OPT.crt = !OPT.crt; rebuildFilters(); }
  else if(id==='sticks'){ OPT.sticks = !OPT.sticks; }
  else if(id==='assist'){ OPT.assist = !OPT.assist; }
  else if(id==='cb'){ OPT.cb = OPT.cb === 'rg' ? 'by' : OPT.cb === 'by' ? 'off' : 'rg'; if(typeof applyCbMode === 'function') applyCbMode(); }
  else if(id==='reduceFlash'){ OPT.reduceFlash = !OPT.reduceFlash; }
  else if(id==='perf'){ OPT.perf = ((OPT.perf | 0) + 1) % 3; }
  else if(id==='gl'){
    if(RENDER_GL) disableGL();
    else if(!enableGL()) RENDER_GL = false;
    OPT.gl = !!RENDER_GL;
  }
  else if(id==='diff'){ OPT.diff = (OPT.diff+1)%3; }
  else if(id==='lang'){ setLanguage(LANG === 'en' ? 'zh' : 'en'); }
  saveOpt();
}

/* ---------- v47.2：按键设置子面板（键盘按键重绑定） ---------- */
let keysPanel = false, keysCapture = null;
function keysPanelLayout(){
  const L = pauseLayout();
  const compact = L.compact;
  const px = L.px, py = L.py, pw = L.pw, ph = L.ph;
  const inner = pw - 56, x0 = px + 28;
  const btnH = compact ? 26 : Math.min(40, Math.round(ph*0.085));
  const btnY = py + ph - (compact ? 10 : 20) - btnH;
  const top = py + (compact ? 48 : Math.round(ph*0.165));
  const bot = btnY - (compact ? 8 : 12);
  const rowH = Math.max(14, Math.min(44, (bot - top)/KEY_ROWS.length));
  const rows = KEY_ROWS.map((d,i)=>({ id:d.id, label:d.label, x:x0, y:top + i*rowH, w:inner, h:rowH }));
  const bw = Math.min(180, (inner - 16)/2);
  const bx = x0 + (inner - (2*bw + 16))/2;
  return { px:px, py:py, pw:pw, ph:ph, compact:compact, titleY:L.titleY, rows:rows, rowH:rowH,
           btnDefaults:{ x:bx, y:btnY, w:bw, h:btnH }, btnBack:{ x:bx+bw+16, y:btnY, w:bw, h:btnH } };
}
function keyBindSet(action, code){
  if(!KEY_DEFS[action] || typeof code !== 'string' || !code || code === 'Escape') return false;
  const cur = normKeys(OPT.keys);
  const old = cur[action];
  if(code !== old){
    // 冲突：该 code 已绑定到另一动作 → 两个动作交换绑定
    for(const k in KEY_DEFS){
      if(k !== action && cur[k] === code){ cur[k] = old; break; }
    }
    cur[action] = code;
  }
  OPT.keys = cur;
  keysCapture = null;
  saveOpt();
  SFX.ui();
  return true;
}
function clickKeysPanel(p){
  const K = keysPanelLayout();
  if(inRect(p, K.btnDefaults)){ OPT.keys = keyDefaults(); keysCapture = null; saveOpt(); SFX.ui(); return; }
  if(inRect(p, K.btnBack)){ keysPanel = false; keysCapture = null; SFX.ui(); return; }
  for(const r of K.rows){
    if(inRect(p, r)){ keysCapture = r.id; SFX.ui(); return; }
  }
}
function drawKeysPanel(){
  const K = keysPanelLayout();
  uiPanel(K.px, K.py, K.pw, K.ph, { fill:'rgba(14,18,22,1)', main:true, accent: ART.tok.primary, border: ART.tok.border });
  txt('按键设置', K.px+28, K.titleY, K.compact ? 18 : 22, ART.tok.primaryHi || '#FFDFA8');
  cnFit('点击动作行，再按下新按键', K.px+K.pw-28, K.titleY, K.compact ? 10 : 13, ART.tok.muted || '#A7B2B8', 'right', K.pw-220);
  for(const r of K.rows){
    const hv = inRect(mouse, r) && !touchMode;
    ctx.fillStyle = hv ? 'rgba(42,52,60,0.62)' : 'rgba(16,20,24,0.45)';
    ctx.fillRect(r.x, r.y+2, r.w, r.h-4);
    if(hv){ ctx.fillStyle = ART.tok.primary || '#F0A950'; ctx.fillRect(r.x, r.y+4, 2, r.h-8); }
    const fs = Math.min(18, Math.max(10, Math.round(r.h*0.42)));
    cnFit(r.label, r.x+18, r.y+r.h/2+fs*0.36, fs, ART.tok.text || '#F0ECE2', 'left', r.w*0.5);
    const cap = (keysCapture === r.id);
    const curKey = (OPT.keys && OPT.keys[r.id]) || KEY_DEFS[r.id];
    const rightTxt = cap ? '按下新按键…（Esc 取消）' : keyLabel(curKey);
    const col = (cap || hv) ? (ART.tok.primaryHi || '#FFDFA8') : '#ffd79a';
    cnFit(rightTxt, r.x+r.w-18, r.y+r.h/2+fs*0.36, fs, col, 'right', r.w*0.5, 'bold');
  }
  uiBtn(K.btnDefaults, '恢复默认', { fs: Math.min(18, Math.round(K.btnDefaults.h*0.42)) });
  uiBtn(K.btnBack, '返回', { main:true, fs: Math.min(18, Math.round(K.btnBack.h*0.42)) });
}

function clickPause(p){
  if(keysPanel){ clickKeysPanel(p); return; }   // v47.2：子面板打开时点击只走子面板（不关闭设置）
  keysCapture = null;
  const L = pauseLayout();
  for(const a of L.acts){
    if(!inRect(p,a)) continue;
    if(a.id==='resume'){ paused=false; }
    else if(a.id==='back'){ paused=false; settingsFromMenu=false; }
    else if(a.id==='replay'){ SFX.ui(); startTutorialReplay(); return; }
    else if(a.id==='retry'){ paused=false; retryWave(false); }
    else { paused=false; settingsFromMenu=false; v46ExitDaily(); v48ExitAlt(); v46Panel=null; S.mode='title'; }
    SFX.ui(); return;
  }
  if(L.showJump){                             // v46.1：每日挑战无跳波入口（jumpTo 内亦有 isDaily 兜底）
    const J = L.jump;
    const map = [[J.d2,-10],[J.d1,-1],[J.u1,1],[J.u2,10]];
    for(const [r,d] of map){
      if(inRect(p,r)){ S.jumpSel = clamp((S.jumpSel||S.wave) + d, 1, 99); SFX.ui(); return; }
    }
    if(inRect(p, J.go) || inRect(p, J.num)){
      const n = clamp(S.jumpSel||S.wave, 1, 99);
      paused = false; settingsFromMenu = false;
      jumpTo(n);
      S.banner = (LANG === 'en') ? ('Jumped · Wave ' + n) : ('已跳转 · 第 ' + n + ' 波');
      S.bannerT = 1.6;
      SFX.pick();
      return;
    }
  }
  for(const r of L.rows){
    if(!inRect(p,r)) continue;
    const d = r.def;
    if(d.kind==='slider'){
      const v = sliderCtl(r);
      if(inRect(p,v.minus)) optSet(d.id, -1);
      else if(inRect(p,v.plus)) optSet(d.id, 1);
      else {
        const t = clamp((p.x - v.bar.x)/v.bar.w, 0, 1);
        if(d.id==='vol'){ OPT.vol = Math.round(t*10)/10; if(master) master.gain.value=OPT.vol; saveOpt(); }
        else if(d.id==='music'){ OPT.music = Math.round(t*10)/10; musicSetVolume(); saveOpt(); }
        else if(d.id==='ui'){ OPT.ui = Math.round((0.8 + t*0.6)*10)/10; saveOpt(); }
        else if(d.id==='zoom'){ OPT.zoom = Math.round((1.0 + t*1.0)*10)/10; computeView(); rebuildFilters(); saveOpt(); }
        else if(d.id==='warm'){ OPT.warm = Math.round(t*10)/10; saveOpt(); }
        else if(d.id==='themeAmt'){ OPT.themeAmt = Math.round(t*15)/10; saveOpt(); }
        else if(d.id==='tilt'){ if(typeof v491CamSetTarget === 'function') v491CamSetTarget('tilt', t*V491_TILT_MAX); else { OPT.tilt = Math.round(t*V491_TILT_MAX); applyTilt(OPT.tilt); refreshView(); saveOpt(); } }   // v49.1.1：俯仰 0–85° 映射 + 拖动走阻尼平滑，收尾 refreshView+saveOpt
        else if(d.id==='yaw'){ if(typeof v491CamSetTarget === 'function') v491CamSetTarget('yaw', t*360 - 180); else { OPT.yaw = Math.round(t*360 - 180); applyYaw(OPT.yaw); refreshView(); saveOpt(); } }   // v49.1：360° 范围 + 阻尼
        else { OPT.shake = Math.round(t*10)/10; saveOpt(); }
      }
    } else if(d.kind==='action'){
      if(d.id==='keys'){ keysPanel = true; keysCapture = null; SFX.ui(); return; }   // v47.2：打开按键设置（不关闭设置、不改 paused）
    } else {
      optSet(d.id, 1);
    }
    SFX.ui(); return;
  }
}

function drawPause(){
  ctx.fillStyle='rgba(10,13,16,0.82)'; ctx.fillRect(0,0,W,H);   // U3：暂停遮罩 overlayRgb α0.82
  const L = pauseLayout();

  // U2：暂停/设置面板走 uiPanel（切角 + 主面板顶部 4px primary 强调条 + 1px 暗线/边框）
  uiPanel(L.px, L.py, L.pw, L.ph, { fill: 'rgba(14,18,22,0.97)', main:true, accent: ART.tok.primary, border: ART.tok.border });

  txt(settingsFromMenu?'SETTINGS':'PAUSED', L.px+28, L.titleY, settingsFromMenu?20:24, ART.tok.primaryHi || '#FFDFA8');
  cn(LANG === 'en' ? '' : (settingsFromMenu?'设置':'暂停'), L.px+L.pw-28, L.titleY, 16, ART.tok.muted || '#A7B2B8', 'right');   // EN：左上已有 SETTINGS/PAUSED，不再重复

  for(const a of L.acts){
    uiBtn(a, a.label, { main: a.main, fs: Math.min(22, Math.round(a.h*0.40)) });
  }

  if(L.showJump){                             // v46.1：每日挑战暂停菜单隐藏跳波控件；普通模式不变
    const J = L.jump;
    const arrows = [[J.d2,'«'],[J.d1,'‹'],[J.u1,'›'],[J.u2,'»']];
    for(const [r,lab] of arrows){
      const hv = inRect(mouse,r) && !touchMode;
      uiPanel(r.x, r.y, r.w, r.h, { fill: hv ? 'rgba(42,52,60,0.96)' : 'rgba(20,24,28,0.80)', border: hv ? ART.tok.primaryHi : ART.tok.border, stripe: 0 });
      txt(lab, r.x+r.w/2, r.y+r.h/2+7, 17, hv ? ART.tok.primaryHi : ART.tok.text, 'center');
    }
    uiPanel(J.num.x, J.num.y, J.num.w, J.num.h, { fill: 'rgba(240,169,80,0.10)', stripe: 0, border: ART.tok.primary });
    txt(LANG === 'en' ? ('Jump to Wave ' + (S.jumpSel||S.wave) + ' ▸') : ('跳到第 '+(S.jumpSel||S.wave)+' 波 ▸'), J.num.x+J.num.w/2, J.num.y+J.num.h/2+6, 15, ART.tok.primaryHi || '#FFDFA8','center');
    uiBtn(J.go, '跳转', { main: true, fs: 15 });
  }

  for(const r of L.rows){
    const hv = inRect(mouse,r) && !touchMode;
    ctx.fillStyle = hv ? 'rgba(42,52,60,0.55)' : 'rgba(16,20,24,0.40)';
    ctx.fillRect(r.x, r.y+2, r.w, r.h-4);
    if(hv){ ctx.fillStyle = ART.tok.primary || '#F0A950'; ctx.fillRect(r.x, r.y+4, 2, r.h-8); }
    const fs = Math.min(19, Math.max(L.compact ? 11 : 10, Math.round(r.h*0.42)), Math.max(8, Math.floor(r.h-4)));   // v47.2：紧凑行高时封顶字号，避免行间文字相碰
    cnFit(r.label, r.x+18, r.y+r.h/2+fs*0.36, fs, ART.tok.text || '#F0ECE2', 'left', r.w-250);

    if(r.def.kind==='slider'){
      const v = sliderCtl(r);
      const val = optVal(r.id);
      ctx.fillStyle='rgba(10,13,16,0.72)'; ctx.fillRect(v.bar.x-1, v.bar.y-1, v.bar.w+2, v.bar.h+2);
      ctx.fillStyle='rgba(255,255,255,0.10)'; ctx.fillRect(v.bar.x, v.bar.y, v.bar.w, v.bar.h);
      ctx.fillStyle = ART.tok.primary || '#F0A950';
      ctx.fillRect(v.bar.x, v.bar.y, Math.round(v.bar.w*val), v.bar.h);
      for(const [rc,lab] of [[v.minus,'−'],[v.plus,'+']]){
        const hvc = inRect(mouse, rc) && !touchMode;
        uiPanel(rc.x, rc.y, rc.w, rc.h, { fill: hvc ? 'rgba(42,52,60,0.96)' : 'rgba(20,24,28,0.80)', border: hvc ? ART.tok.primaryHi : ART.tok.border, stripe: 0 });
        cnFit(lab, rc.x+rc.w/2, rc.y+rc.h/2+7, 20, ART.tok.text || '#F0ECE2', 'center', rc.w-6);
      }
      txt(r.id==='ui' ? ('x'+OPT.ui.toFixed(1)) : r.id==='zoom' ? ('x'+OPT.zoom.toFixed(1))
        : (r.id==='yaw') ? (Math.round((OPT.yaw===undefined?0:OPT.yaw))+'°')
        : (r.id==='tilt') ? (Math.round(clamp(OPT.tilt===undefined?33:OPT.tilt, 0, V491_TILT_MAX))+'°')
        : r.id==='themeAmt' ? (Math.round(((OPT.themeAmt===undefined?1:OPT.themeAmt))*100)+'%') : (Math.round(val*100)+'%'), v.minus.x-14, r.y+r.h/2+6, 15, 'rgba(160,150,195,0.8)', 'right');
    } else if(r.def.kind==='cycle'){
      cn(r.id==='perf' ? PERF_NAMES[OPT.perf | 0] : r.id==='lang' ? (LANG === 'en' ? 'English' : '中文') : r.id==='cb' ? tr(OPT.cb === 'rg' ? '红绿色弱' : OPT.cb === 'by' ? '蓝黄色弱' : '关') : DIFF[OPT.diff].n, r.x+r.w-18, r.y+r.h/2+fs*0.36, fs, '#ffd79a', 'right', 'bold');
    } else if(r.def.kind==='action'){
      cnFit('修改 ›', r.x+r.w-18, r.y+r.h/2+fs*0.36, fs, hv ? (ART.tok.primaryHi || '#FFDFA8') : '#ffd79a', 'right', r.w-120, 'bold');
    } else {
      const on = (r.id==='crt') ? OPT.crt : (r.id==='sticks') ? OPT.sticks : (r.id==='gl') ? RENDER_GL : (r.id==='reduceFlash') ? !!OPT.reduceFlash : OPT.assist;
      const pw2 = 62, ph2 = Math.max(6, Math.min(28, r.h-10));
      const bx = r.x+r.w-pw2-18, by2 = r.y+(r.h-ph2)/2;
      uiPanel(bx, by2, pw2, ph2, { fill: on ? (ART.tok.primary || '#F0A950') : 'rgba(16,20,24,0.85)', border: on ? (ART.tok.primaryHi || '#FFDFA8') : (ART.tok.border || '#3A4A52'), stripe: 0 });
      ctx.fillStyle = on ? '#1a1206' : 'rgba(220,226,230,0.78)';
      ctx.fillRect(on? bx+pw2-ph2+3 : bx+3, by2+3, ph2-6, ph2-6);
      cn(on?'开':'关', bx-10, r.y+r.h/2+fs*0.36, fs, on ? (ART.tok.primaryHi || '#FFDFA8') : (ART.tok.text || '#F0ECE2'), 'right');
    }
  }
  if(keysPanel) drawKeysPanel();   // v47.2：按键设置子面板（盖在设置面板之上）
}
