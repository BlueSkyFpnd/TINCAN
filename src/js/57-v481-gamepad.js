/* v48.1 手柄菜单焦点（57-v481-gamepad.js）— v481/pad 线
   - v481PadTick()：由 08-input.js pollGamepad() 在 keysPanel 分支之后调用；返回 true = 本帧已消费（旧 E.start/E.back/E.a/标题 D-pad 不再执行）。
     对局内（v481PadCtx()===''）返回 false，v47.2 的移动/瞄准/开火/冲刺/Start 暂停/Back 视角全部沿旧逻辑。
   - v481PadCtx()：当前焦点上下文 ''/title/modes/panel/cards/between/over/pause/garage。
   - v481FocusList(ctx)：每屏可聚焦项 [{id, rect, act, lr?, primary?, back?}]；act 调既有点击处理器（over 走 clickOver）。
   - 导航：D-pad 边沿 + 左摇杆（PAD.mx/my ≥0.55；首次延迟 250ms、每 130ms 连发；按 60fps 帧步进 16.67ms 计时）；每次 tick 至多移动一步。
   - v481DrawPadFocus()：焦点环（圆角描边 + 外发光 + 左上小三角）+ 底部小提示（中英）；不写 flashA，不做全屏闪。 */
const EN_V481P = {
  'A 选择 · B 返回 · 方向键移动': 'A Select · B Back · D-pad Move'
};
const V481P = { ctx:'', id:'', forced:false, stk:{ on:false, dx:0, dy:0, t:0, t0:0, last:0 } };
let v481PadFocusOn = false;

function v481PadMid(r){ return { x: r.x + r.w/2, y: r.y + r.h/2 }; }
function v481PadCopy(r){ return { x:r.x, y:r.y, w:r.w, h:r.h }; }

/* 当前焦点上下文（v48CodeInputOpen 时为 ''，但 v481PadTick 会吞掉输入） */
function v481PadCtx(){
  try{
    if(typeof v48CodeInputOpen !== 'undefined' && v48CodeInputOpen) return '';
    if(tutorialStep >= 0) return '';
    if(typeof TUT !== 'undefined' && TUT.active) return '';
    if(paused) return 'pause';
    if(typeof v48Modal !== 'undefined' && v48Modal === 'modes') return 'modes';
    if(v46Panel) return 'panel';
    if(S.mode === 'title') return 'title';
    if(S.mode === 'garage') return 'garage';
    if(S.mode === 'cards') return 'cards';
    if(S.mode === 'between') return 'between';
    if(S.mode === 'over') return 'over';
    return '';
  }catch(e){ return ''; }
}

/* 每屏可聚焦项。列表第 1 项 = 默认焦点（primary）。 */
function v481FocusList(ctx){
  const out = [];
  if(ctx === 'title'){
    const S3 = stepperLayout();
    const wr = { x:S3.down2.x, y:S3.down2.y, w:(S3.up2.x + S3.up2.w) - S3.down2.x, h:S3.down2.h };
    out.push({ id:'wave', primary:true, rect:wr,
      lr:function(dir){ S.sel = (S.sel + dir + WAVES_TO.length) % WAVES_TO.length; },   // 与 v47.2 标题 D-pad 完全一致
      act:function(){ initAudio(); startGame(WAVES_TO[S.sel]); } });                     // 与 v47.2 标题 A 完全一致（不进 stepper 点击）
    const mc = v48ModeChipRect();
    out.push({ id:'modeChip', rect:v481PadCopy(mc), act:function(){ clickTitle(v481PadMid(mc)); } });
    const hr = v47HeatChipLayout();
    out.push({ id:'heat', rect:v481PadCopy(hr),
      lr:function(dir){ v47ClickHeatChip({ x: dir < 0 ? hr.x + 8 : hr.x + hr.w - 8, y: hr.y + hr.h/2 }); },   // 解锁 ±1/边界保存/未解锁 toast 全走原处理器
      act:function(){ clickTitle(v481PadMid(hr)); } });
    const CB = camBtns();
    for(let i=0;i<CB.length;i++){
      (function(c, i){ out.push({ id:'cam' + i, rect:v481PadCopy(c), act:function(){ clickTitle(v481PadMid(c)); } }); })(CB[i], i);
    }
    const vr = viewToggleRect();
    out.push({ id:'view', rect:v481PadCopy(vr), act:function(){ clickTitle(v481PadMid(vr)); } });
    const B = titleBtns();
    const keys = ['resume','start','daily','garage','opt','ach','hist'];
    for(const k of keys){
      const b = B[k]; if(!b) continue;
      (function(b){ out.push({ id:k, rect:{ x:b.x, y:b.y, w:b.w, h:b.h }, act:function(){ clickTitle(v481PadMid(b)); } }); })(b);
    }
    return out;
  }
  if(ctx === 'modes'){
    const G = v48mModesLayout();
    for(const r of G.rows){
      (function(r){ out.push({ id:'mode:' + r.id, rect:v481PadCopy(r), act:function(){ v48ClickModal(v481PadMid(r)); } }); })(r);
    }
    const cl = G.L.close;
    out.push({ id:'close', rect:v481PadCopy(cl), act:function(){ v48ClickModal(v481PadMid(cl)); } });
    return out;
  }
  if(ctx === 'panel'){
    const L = v46PanelLayout();
    const cl = L.close;
    const closeItem = { id:'close', rect:v481PadCopy(cl), act:function(){ clickV46Panel(v481PadMid(cl)); } };
    if(v46Panel === 'hist'){ out.push(closeItem); return out; }
    if(v46Panel === 'ach'){
      const tabs = v47PanelTabRects(L);
      const cur = v47PanelTab;
      const order = tabs.slice().sort(function(a, b){ return (a.key === cur ? 0 : 1) - (b.key === cur ? 0 : 1); });
      for(const t of order){
        (function(t){ out.push({ id:'tab:' + t.key, rect:{ x:t.x, y:t.y, w:t.w, h:t.h }, act:function(){ clickV46Panel(v481PadMid(t)); } }); })(t);
      }
      if(cur === 'daily'){
        const G = v48DailyTabLayout(L);
        (function(r){ out.push({ id:'dailyCopy', rect:v481PadCopy(r), act:function(){ clickV46Panel(v481PadMid(r)); } }); })(G.copy);
        (function(r){ out.push({ id:'dailyCode', rect:v481PadCopy(r), act:function(){ clickV46Panel(v481PadMid(r)); } }); })(G.btn);
      } else if(cur === 'armory'){
        const A = v47ArmoryLayout();
        for(const c of A.cells){
          (function(r, id){ out.push({ id:'arm:' + id, rect:v481PadCopy(r), act:function(){ clickV46Panel(v481PadMid(r)); } }); })({ x:c.x, y:c.y, w:c.w, h:c.h }, c.it.id);
        }
      }
    }
    out.push(closeItem);
    return out;
  }
  if(ctx === 'cards'){
    const n = (typeof cards !== 'undefined' && cards) ? cards.length : 0;
    for(let i=0;i<n;i++){
      (function(i){ const r = cardRect(i); out.push({ id:'card' + i, rect:v481PadCopy(r), act:function(){ clickCard(v481PadMid(r)); } }); })(i);
    }
    for(let i=0;i<n;i++){
      (function(i){ const r = lockRect(i);
        out.push({ id:'lock' + i, rect:v481PadCopy(r), act:function(){
          const a = cardAnim(i);                       // 入场动画位移与点击热区同源（cardClickDy）
          clickCard({ x: r.x + r.w/2, y: r.y + r.h/2 + a.shift });
        } });
      })(i);
    }
    const rr = rerollRect();
    out.push({ id:'reroll', rect:v481PadCopy(rr), act:function(){ clickCard(v481PadMid(rr)); } });
    return out;
  }
  if(ctx === 'between'){
    const L = betweenLayout();
    let di = -1;
    const push = function(id, r, primary){
      if(primary && di < 0) di = out.length;
      out.push({ id:id, rect:v481PadCopy(r), act:function(){ clickBetween(v481PadMid(r)); } });
    };
    for(const b of L.btns) push('b:' + b.id, b, !!b.main);
    for(const b of L.evtBtns) push('e:' + b.id, b, !b.disabled && !!L.evt);
    if(di < 0){
      for(let i=0;i<out.length;i++){ if(out[i].id === 'b:next'){ di = i; break; } }
    }
    for(const c of L.chips) push('w' + c.n, c, false);
    if(di > 0){ const it = out.splice(di, 1)[0]; it.primary = true; out.unshift(it); }
    else if(di === 0 && out[0]) out[0].primary = true;
    return out;
  }
  if(ctx === 'over'){
    const mk = function(id, r){
      out.push({ id:id, rect:v481PadCopy(r), act:function(){ clickOver(v481PadMid(r)); } });
    };
    const mkCard = function(){   // v48.1：结算屏右上角「成绩卡」chip（ux 线 58-v481-share）也纳入焦点；追加在末尾，默认焦点仍是 reset
      if(typeof v481CardRect === 'function' && typeof v481CardClick === 'function'){
        const cr = v481CardRect();
        out.push({ id:'card', rect:v481PadCopy(cr), act:function(){ v481CardClick(v481PadMid(cr)); } });
      }
    };
    if(S.isDaily){
      const OL = v46OverDailyLayout();
      mk('reset', OL.reset); mk('copy', OL.copy); mk('home', OL.home);
      mkCard();
      return out;
    }
    if(S.kind === 'weekly' || S.kind === 'bossrush' || S.kind === 'endless' || S.kind === 'custom'){
      const OL = v48mOverLayout();
      mk('reset', OL.reset); mk('copy', OL.copy);
      if(S.kind === 'weekly' || S.kind === 'custom') mk('home', OL.home);           // 连战/无尽未绘制 home；v49：custom 三按钮与 weekly 同几何
      mkCard();
      return out;
    }
    mk('reset', overBtn(0)); mk('home', overBtn(1));
    mkCard();
    return out;
  }
  if(ctx === 'pause'){
    const L = pauseLayout();
    const mkAct = function(id, r, back){
      const it = { id:id, rect:v481PadCopy(r), act:function(){ clickPause(v481PadMid(r)); } };
      if(back) it.back = true;
      out.push(it);
    };
    for(const a of L.acts) mkAct('act:' + a.id, a, a.id === 'back' || a.id === 'resume');   // B = 返回/继续
    if(L.showJump){
      const J = L.jump;
      mkAct('j:d2', J.d2); mkAct('j:d1', J.d1);
      out.push({ id:'j:num', rect:v481PadCopy(J.num),
        lr:function(dir){ S.jumpSel = clamp((S.jumpSel || S.wave) + dir, 1, 99); SFX.ui(); },
        act:function(){ clickPause(v481PadMid(J.num)); } });
      mkAct('j:u1', J.u1); mkAct('j:u2', J.u2); mkAct('j:go', J.go);
    }
    for(const r of L.rows){
      const kind = r.def.kind;
      const it = { id:'row:' + r.id, rect:v481PadCopy(r) };
      if(kind === 'slider'){                                   // 滑条：左右 ±1 步；A = +1 步（不点进度条，避免跳到条上取值）
        it.lr = function(dir){ optSet(r.id, dir); SFX.ui(); };
        it.act = function(){ optSet(r.id, 1); SFX.ui(); };
      } else if(kind === 'toggle' || kind === 'cycle'){       // 开关/循环：任意方向都调一次 optSet(id,1)
        it.lr = function(dir){ optSet(r.id, 1); SFX.ui(); };
        it.act = function(){ optSet(r.id, 1); SFX.ui(); };
      } else {                                                // action（keys）：A 打开按键设置子面板
        it.act = function(){ clickPause(v481PadMid(r)); };
      }
      out.push(it);
    }
    return out;
  }
  if(ctx === 'garage'){
    const L = garageLayout();
    (function(r){ out.push({ id:'go', primary:true, rect:v481PadCopy(r), act:function(){ clickGarage(v481PadMid(r)); } }); })(L.go);
    for(const t of L.tabs){
      (function(r, k){ out.push({ id:'gtab:' + k, rect:v481PadCopy(r), act:function(){ clickGarage(v481PadMid(r)); } }); })(t, t.k);
    }
    for(const c of L.cells){
      (function(r, i){ out.push({ id:'gcell:' + i, rect:v481PadCopy(r), act:function(){ clickGarage(v481PadMid(r)); } }); })(c, c.i);
    }
    if(L.showCol){
      for(const sw of L.swatches){
        (function(r, i){ out.push({ id:'gsw:' + i, rect:v481PadCopy(r), act:function(){ clickGarage(v481PadMid(r)); } }); })(sw, sw.i);
      }
    }
    (function(r){ out.push({ id:'back', rect:v481PadCopy(r), back:true, act:function(){ clickGarage(v481PadMid(r)); } }); })(L.back);
    return out;
  }
  return out;
}

/* 同方向最近项：优先「同一行/同一列」的候选（按欧氏距离），否则退化为 沿方向距离 + 2.4×横向偏移 */
function v481PadPick(list, idx, dx, dy){
  const cur = list[idx].rect;
  const c = v481PadMid(cur);
  let bi = -1, bs = 1e9, pi = -1, ps = 1e9;
  for(let i=0;i<list.length;i++){
    if(i === idx) continue;
    const r = list[i].rect;
    if(!r) continue;
    const o = v481PadMid(r);
    const ddx = o.x - c.x, ddy = o.y - c.y;
    const along = ddx*dx + ddy*dy;
    if(along <= 1) continue;
    const perp = Math.abs(ddx*dy - ddy*dx);
    const dist = Math.sqrt(ddx*ddx + ddy*ddy);
    const sc = along + perp * 2.4;
    if(sc < bs){ bs = sc; bi = i; }
    if(dx){
      const tol = Math.min(cur.h * 0.25, 24) + 2;                 // 同一行：候选中心 y 落在当前 rect ± 容差
      const nested = (r.x >= cur.x && r.x + r.w <= cur.x + cur.w && r.y >= cur.y && r.y + r.h <= cur.y + cur.h);   // 嵌在卡内的小锁定角标不抢占左右
      if(!nested && o.y >= cur.y - tol && o.y <= cur.y + cur.h + tol && dist < ps){ ps = dist; pi = i; }
    } else {
      const tol = cur.w * 0.9 + 4;                                // 同一列：候选中心 x 落在当前 rect 水平范围 ± 容差
      if(o.x >= cur.x - tol && o.x <= cur.x + cur.w + tol && dist < ps){ ps = dist; pi = i; }
    }
  }
  return pi >= 0 ? pi : bi;
}

/* 左摇杆（PAD.mx/my ≥0.55）：新方向立即一步 → 250ms 后每 130ms 连发。按 60fps 帧步进计时（16.67ms/tick）。 */
function v481PadStickStep(){
  const st = V481P.stk;
  st.t += 1000/60;
  let dx = 0, dy = 0;
  const mx = +PAD.mx || 0, my = +PAD.my || 0;
  if(Math.abs(mx) >= 0.55) dx = mx > 0 ? 1 : -1;
  if(Math.abs(my) >= 0.55) dy = my > 0 ? 1 : -1;
  if(dx && dy){ if(Math.abs(mx) >= Math.abs(my)) dy = 0; else dx = 0; }
  if(!dx && !dy){ st.on = false; st.dx = 0; st.dy = 0; return null; }
  if(!st.on || st.dx !== dx || st.dy !== dy){ st.on = true; st.dx = dx; st.dy = dy; st.t0 = st.t; st.last = st.t; return [dx, dy]; }
  if(st.t - st.t0 >= 250 - 0.01 && st.t - st.last >= 130 - 0.01){ st.last = st.t; return [dx, dy]; }
  return null;
}

/* 清焦点状态（__v46.padReset / 测试用；不碰手柄本体） */
function v481PadStateReset(){
  V481P.ctx = ''; V481P.id = ''; V481P.forced = false;
  V481P.stk.on = false; V481P.stk.dx = 0; V481P.stk.dy = 0; V481P.stk.t = 0; V481P.stk.t0 = 0; V481P.stk.last = 0;
  v481PadFocusOn = false;
}

/* 每帧：ctx 变化/当前 id 不在列表 → 重置到默认项；处理导航/A/B/Back/Start。返回 true = 已消费。 */
function v481PadTick(){
  if(typeof v48CodeInputOpen !== 'undefined' && v48CodeInputOpen){
    V481P.ctx = ''; V481P.id = ''; V481P.forced = false; v481PadFocusOn = false; V481P.stk.on = false;
    return true;                                                // 吞掉手柄输入，避免 A 开局
  }
  const cxt = v481PadCtx();
  if(!cxt){
    V481P.ctx = ''; V481P.id = ''; V481P.forced = false; v481PadFocusOn = false; V481P.stk.on = false; V481P.stk.dx = 0; V481P.stk.dy = 0;
    return false;                                               // 对局内/教程：沿用 v47.2 旧逻辑
  }
  if(!PAD.connected) return false;
  if(V481P.ctx !== cxt){ V481P.ctx = cxt; V481P.id = ''; V481P.stk.on = false; V481P.stk.dx = 0; V481P.stk.dy = 0; }
  const list = v481FocusList(cxt);
  if(!list.length){ v481PadFocusOn = false; V481P.id = ''; return false; }
  let idx = -1;
  for(let i=0;i<list.length;i++){ if(list[i].id === V481P.id){ idx = i; break; } }
  if(idx < 0){ idx = 0; V481P.id = list[0].id; }
  V481P.forced = false;
  v481PadFocusOn = true;
  const E = PAD.edges || {};

  // 1) 导航：D-pad 边沿优先；否则左摇杆状态机。每次 tick 至多移动一步。
  let mv = null;
  if(E.right) mv = [1, 0]; else if(E.left) mv = [-1, 0];
  else if(E.down) mv = [0, 1]; else if(E.up) mv = [0, -1];
  const sd = v481PadStickStep();
  if(!mv && sd) mv = sd;
  if(mv){
    const cur = list[idx];
    if(mv[0] && typeof cur.lr === 'function'){ cur.lr(mv[0]); }
    else {
      const ni = v481PadPick(list, idx, mv[0], mv[1]);
      if(ni >= 0){ idx = ni; V481P.id = list[ni].id; SFX.ui(); }
    }
  }

  // 2) A：激活当前项
  if(E.a){
    const it = list[idx];
    if(it && typeof it.act === 'function') it.act();
  }

  // 3) B：返回/关闭
  if(E.b){
    if(cxt === 'modes' && typeof v48Modal !== 'undefined'){ v48Modal = ''; SFX.ui(); }
    else if(cxt === 'panel'){ v46Panel = null; SFX.ui(); }
    else if(cxt === 'pause'){
      for(let i=0;i<list.length;i++){ if(list[i].back){ list[i].act(); break; } }
    } else if(cxt === 'garage'){
      for(let i=0;i<list.length;i++){ if(list[i].back){ list[i].act(); break; } }
    } else if(cxt === 'title'){
      if(V481P.id !== list[0].id){ V481P.id = list[0].id; SFX.ui(); }
    }
  }

  // 4) Back 键：modes/panel 同 B 关闭；其余复刻旧逻辑（切视角）
  if(E.back){
    if(cxt === 'modes' && typeof v48Modal !== 'undefined'){ v48Modal = ''; SFX.ui(); }
    else if(cxt === 'panel'){ v46Panel = null; SFX.ui(); }
    else { OPT.yaw = Math.abs(OPT.yaw || 0) > 1 ? 0 : 40; applyYaw(OPT.yaw); saveOpt(); SFX.ui(); }
  }

  // 5) Start：沿用旧语义（对局/选卡/整备 → 暂停切换；settingsFromMenu → 退出设置）
  if(E.start){
    if(paused && settingsFromMenu){ paused = false; settingsFromMenu = false; }
    else if(S.mode === 'play' || S.mode === 'cards' || S.mode === 'between'){
      if(!paused) S.jumpSel = S.wave;
      paused = !paused; if(paused) mouse.down = false;
    }
  }
  return true;
}

/* 焦点环（圆角描边 + 外发光 + 左上小三角）+ 底部小提示。仅在 PAD.connected（或 padFocusSet 强制）且焦点开启时绘制。 */
function v481PadRound(x, y, w, h, r){
  r = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function v481DrawPadFocus(){
  if(!v481PadFocusOn) return;
  if(!(PAD.connected || V481P.forced)) return;
  const pctx = v481PadCtx();
  if(!pctx) return;
  const list = v481FocusList(pctx);
  if(!list.length) return;
  let idx = 0;
  for(let i=0;i<list.length;i++){ if(list[i].id === V481P.id){ idx = i; break; } }
  const r = list[idx].rect;
  if(!r) return;
  const T = ART.tok || {};
  const col = T.primaryHi || '#FFDFA8';
  ctx.save();
  const pd = 3;
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(240,169,80,0.85)'; ctx.shadowBlur = 14;
  ctx.strokeStyle = col; ctx.lineWidth = 2.4;
  v481PadRound(r.x - pd, r.y - pd, r.w + pd*2, r.h + pd*2, 9);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 0.8;
  v481PadRound(r.x - pd, r.y - pd, r.w + pd*2, r.h + pd*2, 9);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(r.x - pd, r.y - pd); ctx.lineTo(r.x - pd + 11, r.y - pd); ctx.lineTo(r.x - pd, r.y - pd + 11);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // 底部小提示
  const hint = 'A 选择 · B 返回 · 方向键移动';
  const hs = tr(hint);
  const fs = 12;
  ctx.save();
  ctx.font = 'bold ' + fs + 'px ' + CJKFONT;
  let tw = 0;
  try{ tw = ctx.measureText(hs).width; }catch(e){ tw = hs.length * 8; }
  const w = Math.min(W - 12, Math.ceil(tw) + 26), h = 22;
  const hx = Math.round((W - w) / 2), hy = Math.round(H - h - 6);
  ctx.fillStyle = 'rgba(8,11,15,0.72)';
  v481PadRound(hx, hy, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(240,169,80,0.50)'; ctx.lineWidth = 1;
  v481PadRound(hx, hy, w, h, 8); ctx.stroke();
  ctx.restore();
  cnFit(hint, W/2, hy + 15, fs, 'rgba(255,228,185,0.95)', 'center', w - 12, 'bold');
}

/* 测试/调试钩子 */
function v481PadNav(){
  let cxt = '';
  try{ cxt = v481PadCtx(); }catch(e){ cxt = ''; }
  let id = '', ids = [], rect = null;
  if(cxt){
    let list = [];
    try{ list = v481FocusList(cxt); }catch(e){ list = []; }
    ids = list.map(function(x){ return x.id; });
    if(V481P.ctx === cxt && ids.indexOf(V481P.id) >= 0) id = V481P.id;
    else id = ids[0] || '';
    for(let i=0;i<list.length;i++){ if(list[i].id === id){ rect = v481PadCopy(list[i].rect); break; } }
  }
  const on = !!(cxt && v481PadFocusOn && (PAD.connected || V481P.forced));
  return { ctx:cxt, id:id, ids:ids, on:on, rect:rect };
}
function v481PadFocusSet(id){
  let cxt = '';
  try{ cxt = v481PadCtx(); }catch(e){ cxt = ''; }
  if(!cxt) return false;
  const list = v481FocusList(cxt);
  for(let i=0;i<list.length;i++){
    if(list[i].id === id){
      V481P.ctx = cxt; V481P.id = id; V481P.forced = true; v481PadFocusOn = true;
      return true;
    }
  }
  return false;
}
function v481PadFocusState(){
  return { ctx:V481P.ctx, id:V481P.id, forced:!!V481P.forced, on:!!v481PadFocusOn,
           stk:{ on:!!V481P.stk.on, dx:V481P.stk.dx, dy:V481P.stk.dy, t:V481P.stk.t } };
}

window.__v46 = window.__v46 || {};
Object.assign(window.__v46, {
  padNav: v481PadNav,
  padFocusSet: v481PadFocusSet,
  padReset: v481PadStateReset,
  padFocusState: v481PadFocusState,
  clickOver: (typeof clickOver === 'function') ? clickOver : null
});
Object.assign(EN, EN_V481P);
