/* ---------- 关卡间：整备 ---------- */
function betweenLayout(){
  const w = Math.min(680, W-56);
  const x = (W-w)/2;
  const bh = Math.min(56, Math.round(H*0.10));
  const bw = (w - 2*16)/3;
  const by = Math.round(H*0.775);
  // v47 波间事件：事件待处理（offer）时主按钮区替换为事件选项，只留「设置 / 主界面」，隐藏「继续下一波」与波次芯片
  const evt = (S.evt && typeof S.evt === 'object' && S.evt.state === 'offer' && S.evt.wave === S.wave) ? S.evt : null;
  let btns, chips;
  if(evt){
    btns = [
      {id:'opt',  label:'设置',   main:false, x: x,             y: by, w:bw, h:bh},
      {id:'home', label:'主界面', main:false, x: x+2*(bw+16),   y: by, w:bw, h:bh}
    ];
    chips = [];
  } else {
    btns = [
      {id:'next', label:'继续下一波', main:true},
      {id:'opt',  label:'设置'},
      {id:'home', label:'主界面'}
    ].map((b,i)=>({ id:b.id, label:b.label, main:!!b.main, x: x+i*(bw+16), y: by, w:bw, h:bh }));
    const cw = Math.max(48, Math.min(92, Math.floor((w-(WAVES_TO.length-1)*12)/WAVES_TO.length)));
    const total = WAVES_TO.length*cw + (WAVES_TO.length-1)*12;
    // v46.1：每日挑战不生成波次芯片（隐藏 + 不可点）；普通模式不变
    chips = (S.kind === 'normal' && !S.isDaily) ? WAVES_TO.map((n,i)=>({ n:n, x: (W-total)/2 + i*(cw+12), y: Math.round(H*0.635), w:cw, h:34 })) : [];   // v48：波次芯片仅标准局（每日/周常/无尽/连战无芯片；!S.isDaily 兜底 55 未合入时的每日局）
  }
  const evtBtns = evt ? evtLayoutBtns(evt) : [];
  return {w:w, x:x, btns:btns, chips:chips, evtBtns:evtBtns, evt:evt};
}

function drawBetween(){
  ctx.fillStyle='rgba(10,13,16,0.90)'; ctx.fillRect(0,0,W,H);
  const L = betweenLayout();

  txt('LOADOUT', W/2, Math.round(H*0.135), 26, 'rgba(255,200,150,0.9)', 'center');
  // v47 波间事件：副标题在事件待处理时追加事件名与「事件待处理」
  const evtTag = evtSubtitleTag(L.evt ? L.evt.type : null);
  cn((LANG === 'en' ? 'Wave ' + S.wave + ' Cleared  ·  ' + tr(TH(S.theme).n) + ' Terrain' + evtTag : '第 '+S.wave+' 波 完成  ·  '+TH(S.theme).n+'地形' + evtTag), W/2, Math.round(H*0.185), 15, 'rgba(180,172,210,0.75)', 'center');

  if(L.evt){
    // v47 波间事件：事件面板替换「属性总览 + 前往芯片」区（只画按钮，不建网格/贴图）
    evtDrawPanel(L);
  } else {
  // 属性总览
  const st = [
    ['生命', P.maxhp+' / '+P.maxhp],
    ['复活', '×'+S.lives],
    ['射速', P.rate.toFixed(2)+'s'],
    ['移速', Math.round(P.spd)],
    ['弹速', Math.round(P.bspd)],
    ['弹丸', '×'+P.shots],
    ['穿透', String(P.pierce)],
    ['反弹', String(P.bounces)]
  ];
  const colW = Math.min(230, (L.w-40)/2);
  const sx = W/2 - colW - 12, sy0 = Math.round(H*0.235);
  for(let i=0;i<st.length;i++){
    const cxi = i<4 ? sx : W/2+12;
    const cyi = sy0 + (i%4)*Math.round(H*0.072);
    cn(st[i][0], cxi, cyi, 15, 'rgba(150,142,180,0.85)');
    txt(st[i][1], cxi+colW-10, cyi, 18, '#ffd79a', 'right');
  }

  if(L.chips.length) cn('前往', W/2, Math.round(H*0.605), 15, 'rgba(255,200,150,0.7)', 'center');   // v46.1：每日局无芯片，标签一并隐藏
  for(const c of L.chips){
    const hv = inRect(mouse,c) && !touchMode;
    const cur = (c.n === S.wave);
    uiPanel(c.x, c.y, c.w, c.h, { fill: cur ? 'rgba(240,169,80,0.16)' : (hv ? 'rgba(42,52,60,0.95)' : 'rgba(20,24,28,0.92)'), main: cur, border: cur ? ART.tok.primary : (hv ? ART.tok.primaryHi : ART.tok.border), stripe: cur ? undefined : 0 });
    txt('W'+c.n, c.x+c.w/2, c.y+c.h/2+7, 19, cur ? ART.tok.primaryHi : (hv ? ART.tok.text : 'rgba(220,216,208,0.86)'), 'center');
  }
  }

  for(const b of L.btns){
    uiBtn(b, b.label, { main: b.main, fs: Math.min(22, Math.round(b.h*0.40)) });
  }
}

function clickBetween(p){
  const L = betweenLayout();
  if(L.evt){
    // v47 波间事件：先判定事件选项（禁用项灰显且点击无效）；事件未处理时 L.chips 为空 → 不能跳波
    for(const b of L.evtBtns){
      if(!inRect(p,b)) continue;
      if(b.disabled) return;
      SFX.pick();
      evtResolve(b.idx);
      return;
    }
  }
  for(const b of L.btns){
    if(!inRect(p,b)) continue;
    SFX.pick();
    if(b.id==='next'){ S.mode='play'; nextWave(); }
    else if(b.id==='opt'){ paused = true; mouse.down=false; }
    else { v46ExitDaily(); v48ExitAlt(); v46Panel=null; S.mode='title'; }
    return;
  }
  if(!S.isDaily) for(const c of L.chips){       // v46.1：每日挑战不可用芯片改波次（jumpTo 内亦有兜底）
    if(!inRect(p,c)) continue;
    SFX.pick();
    jumpTo(c.n);
    return;
  }
}

