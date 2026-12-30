/* ---------- HUD ---------- */
function drawRotateHint(){
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='#0b0912'; ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform.apply(ctx, uiTf());
  const cx = W/2, cy = H/2;
  ctx.save();
  ctx.translate(cx, cy - H*0.10);
  ctx.rotate(-Math.PI/2 + Math.sin(S.t*1.4)*0.25);
  ctx.strokeStyle='#ffb060'; ctx.lineWidth=3;
  ctx.strokeRect(-26, -46, 52, 92);
  ctx.fillStyle='rgba(255,176,96,0.18)'; ctx.fillRect(-26,-46,52,92);
  ctx.fillStyle='#ffb060'; ctx.fillRect(-8, 36, 16, 3);
  ctx.restore();
  cnFit('请把手机横过来', cx, cy + H*0.06, 26, '#ffe0a8', 'center', W-80, 'bold');
  cnFit('横屏才能看到完整战场', cx, cy + H*0.115, 16, 'rgba(190,182,215,0.7)', 'center', W-100);
}

function drawHUD(){
  const uiS = OPT.ui || 1;
  // §2.9：HUD 面板底 α ≥ 0.72（P1b-5：切角暗钢面板 uiPanel，主面板顶部 4px primary 强调条）
  uiPanel(8, 6, Math.round(160*uiS), Math.round(50*uiS), { main:true, fill:'rgba(5,7,10,0.93)' });
  uiPanel(W-8-Math.round(112*uiS), 6, Math.round(112*uiS), Math.round(50*uiS), { fill:'rgba(5,7,10,0.93)' });
  const pipW = Math.round(14*uiS), pipH = Math.round(12*uiS), pipGap = Math.round(22*uiS);
  // 血 pips：5 层结构保持（边 #7A4A12 / 体 player / 暗芯 #1A1408 / 亮芯 #FFD79A / 空槽 α0.18）；掉血时 0.12s 缩放闪一次
  if(hudPip.hp !== P.hp){ if(P.hp < hudPip.hp) hudPip.t = S.t; hudPip.hp = P.hp; }
  const pipK = clamp(1 - (S.t - hudPip.t) / 0.12, 0, 1);
  for(let i=0;i<P.maxhp;i++){
    const x = 16 + i*pipGap, y = H-58;
    ctx.save();
    if(i < P.hp && pipK > 0){ const s = 1 + 0.35 * pipK; ctx.translate(x + pipW/2, y + pipH/2); ctx.scale(s, s); ctx.translate(-(x + pipW/2), -(y + pipH/2)); }
    ctx.globalAlpha = i < P.hp ? 1 : 0.18;
    ctx.fillStyle='#7a4a12'; ctx.fillRect(x, y, pipW, pipH);
    ctx.fillStyle='#f2a33c'; ctx.fillRect(x+1, y+1, pipW-2, pipH-2);
    ctx.fillStyle='#1a1408'; ctx.fillRect(x+2, y+2, pipW-4, pipH-4);
    ctx.fillStyle='#ffd79a'; ctx.fillRect(x+4, y+4, Math.max(2,pipW-8), Math.max(2,pipH-8));
    ctx.restore();
  }
  // 备用坦克
  const bx = 16 + P.maxhp*pipGap + 10;
  txt('×'+S.lives, bx, H-50, 18, S.lives>0?'#9fe6c8':'#6a6478');

  // 冲刺冷却条（血条正上方，满格=可用）
  {
    const dw = Math.max(64, P.maxhp*pipGap - 6), dy = H-72;
    const ready = P.dashCd <= 0;
    const rd = ready ? 1 : clamp(1 - P.dashCd/(DASH_CD * (P.dashCdMul || 1)), 0, 1);   // v47.1 分母同用掠影冷却倍率
    ctx.fillStyle='rgba(10,13,16,0.72)'; ctx.fillRect(16, dy-1, dw+2, 6);
    ctx.fillStyle = ready ? (ART.tok.accent || '#74CFC6') : 'rgba(111,201,192,0.38)';
    ctx.fillRect(16, dy, dw*rd, 4);
    cnFit(ready?'冲刺 就绪':'冲刺', 16+dw+8, dy+5, 11,
      ready ? (ART.tok.accent || '#74CFC6') : 'rgba(167,178,184,0.60)', 'left', 90);
  }

  txt('WAVE', 16, 29, 19, '#ffffff');
  txt(String(S.wave), 76, 28, 22, '#ffd79a');
  cn(tr(TH(S.theme).n) + '  ' + (((S.wave-1)%5)+1) + '/5', 16, 47, 13, '#F0ECE2');
  if(typeof v48HudAffixLine === 'function'){ const _al = v48HudAffixLine(); if(_al) cn(_al, 16, 62, 12, 'rgba(255,214,158,0.88)'); }
  txt('SCORE', W-16, 29, 19, '#ffffff', 'right');
  txt((S.kind==='endless' && (S.score|0) >= 100000) ? v48FmtScore(S.score) : String(S.score), W-16, 52, 26, '#ffffff', 'right');   // v48 无尽：≥100000 用 v48FmtScore
  v47DrawHeatBadge();                // v47：Heat 徽标（仅 S.heat>0 时在左面板右上角画 H{n}）
  if(S.kind==='bossrush'){           // v48 连战计时：mm:ss + {stage+1}/5（暂停键右侧，避开 y=64 BOSS 血条与左右面板）
    const bt = Math.max(0, Math.round(S.brT||0));
    const tx = Math.round(W/2) + 30;
    txt(v46Pad2(Math.floor(bt/60)) + ':' + v46Pad2(bt % 60), tx, 28, 21, '#ffd79a', 'left');
    cnFit((S.brStage+1) + '/5', tx, 46, 13, '#F0ECE2', 'left', 80);
  }
  if(S.kind==='weekly'){              // v48 周常：左面板下 y=67 词缀行（有 BOSS 时按血条左界截断，避免压条）
    const m0 = (S.mods && S.mods[0] && V48_MODS[S.mods[0]]) ? tr(V48_MODS[S.mods[0]].n) : '';
    const m1 = (S.mods && S.mods[1] && V48_MODS[S.mods[1]]) ? tr(V48_MODS[S.mods[1]].n) : '';
    const wt = v48mFmt(V48M_TXT.weeklyHud, { wk: v48mIsoWeek(v46DateStr()), a: m0, b: m1 });
    const bz = enemies.find(e => e.type==='boss' && e.spawn <= 0);
    if(bz){ const bw0 = Math.min(W*0.6, 520), bx0 = (W-bw0)/2; cnClip(wt, 16, 67, 11, 'rgba(240,236,226,0.88)', 'left', Math.max(72, bx0 - 30)); }
    else cnFit(wt, 16, 67, 11, 'rgba(240,236,226,0.88)', 'left', W - 32);
  }

  const boss = enemies.find(e=>e.type==='boss' && e.spawn<=0);
  if(boss){
    const bw = Math.min(W*0.6, 520), bx = (W-bw)/2, by = 64;
    // v44 P1-04a 纯视觉：原血条位置/宽度/填充口径不动，外加冷钢端头/菱形徽记与阶段刻度；二阶段 0.2s 提亮
    const ph2 = !!boss.phase2;
    const pulse = ph2 ? clamp(1 - (boss.phase2T || 0) / 0.20, 0, 1) : 0;
    const ratio = clamp(boss.hp/boss.maxhp, 0, 1);
    const th = bossPhase2Threshold();
    ctx.save();
    // 冷钢上下导轨（只装饰，不改变原填充原点）
    ctx.fillStyle = 'rgba(10,14,18,0.82)'; ctx.fillRect(bx-14, by-4, bw+28, 20);
    ctx.fillStyle = ART.tok.border || '#3A4A52'; ctx.fillRect(bx-14, by-4, bw+28, 1); ctx.fillRect(bx-14, by+15, bw+28, 1);
    // 原黑底 + 原位置/宽度血量填充
    ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(bx-2, by-2, bw+4, 16);
    ctx.fillStyle=ph2 ? 'rgba(255,86,154,0.94)' : 'rgba(255,110,140,0.90)';
    ctx.fillRect(bx, by, bw*ratio, 12);
    // 上缘细高光/下缘暗线（贴在原填充内，不扩宽）
    ctx.fillStyle='rgba(255,224,236,0.24)'; ctx.fillRect(bx, by, bw*ratio, 2);
    ctx.fillStyle='rgba(42,12,28,0.30)'; ctx.fillRect(bx, by+10, bw*ratio, 2);
    // 阶段刻度：残血阈值主线（从右向左掉血，越过该线即进入二阶段）+ 1/4、3/4 细刻线
    const tickX = Math.round(bx + bw * th);
    for(const f of [0.25, 0.75]){
      const mx = Math.round(bx + bw * f);
      ctx.fillStyle='rgba(9,13,17,0.55)'; ctx.fillRect(mx-1, by, 2, 12);
      ctx.fillStyle='rgba(185,208,222,0.20)'; ctx.fillRect(mx+1, by, 1, 12);
    }
    ctx.fillStyle='rgba(8,11,15,0.92)'; ctx.fillRect(tickX-2, by-1, 4, 14);
    ctx.fillStyle=ph2 ? 'rgba(255,150,195,0.95)' : 'rgba(160,188,205,0.95)'; ctx.fillRect(tickX-1, by-1, 2, 14);
    // 阈值菱形刻标（位于血条内，不碰上方标题）
    ctx.beginPath(); ctx.moveTo(tickX, by+1); ctx.lineTo(tickX+4.5, by+6); ctx.lineTo(tickX, by+11); ctx.lineTo(tickX-4.5, by+6); ctx.closePath();
    ctx.fillStyle='rgba(8,11,15,0.95)'; ctx.fill();
    ctx.strokeStyle=ph2 ? 'rgba(255,170,208,0.95)' : 'rgba(190,213,226,0.92)'; ctx.lineWidth=1; ctx.stroke();
    // 左右冷钢端头 + 菱形徽记（不占原条宽/不改命中）
    const capCol = 'rgba(24,33,41,0.96)', capHi = ph2 ? 'rgba(255,150,195,0.95)' : 'rgba(140,169,188,0.90)';
    ctx.fillStyle=capCol; ctx.strokeStyle=ART.tok.border || '#3A4A52'; ctx.lineWidth=1;
    for(const sgn of [-1, 1]){
      const cx = sgn < 0 ? bx - 9 : bx + bw + 9;
      ctx.beginPath();
      ctx.moveTo(cx - 8, by - 3); ctx.lineTo(cx + 8, by - 3); ctx.lineTo(cx + 8, by + 11); ctx.lineTo(cx + 3, by + 15); ctx.lineTo(cx - 8, by + 15); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = capHi;
      ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx+4.5, by+6); ctx.lineTo(cx, by+12); ctx.lineTo(cx-4.5, by+6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(10,14,18,0.92)';
      ctx.beginPath(); ctx.moveTo(cx, by+3); ctx.lineTo(cx+2.2, by+6); ctx.lineTo(cx, by+9); ctx.lineTo(cx-2.2, by+6); ctx.closePath(); ctx.fill();
      ctx.fillStyle=capHi;
    }
    for(const sgn of [-1, 1]){ /* 端头连接短梁（落在条外，不动条内布局） */
      ctx.fillStyle='rgba(34,46,56,0.95)';
      ctx.fillRect(sgn < 0 ? bx-5 : bx+bw, by+4, 5, 4);
    }
    // 二阶段切换 0.2s 短提亮：只在条内/端头上叠一层，无全屏闪白
    if(pulse > 0.001){
      ctx.fillStyle='rgba(255,230,242,' + (0.45 * pulse).toFixed(3) + ')';
      ctx.fillRect(bx, by, bw*ratio, 12);
      ctx.strokeStyle='rgba(255,205,228,' + (0.85 * pulse).toFixed(3) + ')'; ctx.lineWidth=1.5;
      ctx.strokeRect(bx-13.5, by-3.5, bw+27, 19);
    }
    ctx.restore();
    // v47：变体 BOSS 名占血条上方小字位（同基线「要塞核心」位置/字号，不被暂停键遮挡）；废墟附重甲提示/剥落提示；无变体时保持基线文案
    if(v47BossIsVar(boss)){
      const BV = v47BossById(boss.variant);
      let nm = tr(BV.n);
      if(BV.id === 'ruins') nm += ' · ' + tr(boss.phase2 ? '重甲剥落' : '正面重甲：绕到侧后方打核心');
      else if(BV.hint) nm += ' · ' + tr(BV.hint);   // v47.1：荒野/砂岩/泥沼 —— 血条上方小字带机制提示（中英齐全）
      cnFit(nm, W/2, by-8, 12, ph2 ? 'rgba(255,196,222,0.96)' : 'rgba(255,190,210,0.85)', 'center', Math.max(280, bw), 'bold');
    } else {
      cn('要塞核心', W/2, by-8, 12, ph2 ? 'rgba(255,196,222,0.96)' : 'rgba(255,190,210,0.85)', 'center', 'bold');
    }
    // 阶段小标：左一阶段 / 右二阶段（10px 冷青/玫红，不占条内空间）
    cn('I', bx-9, by+29, 10, ph2 ? 'rgba(150,172,186,0.65)' : 'rgba(180,205,220,0.92)', 'center', 'bold');
    cn('II', bx+bw+9, by+29, 10, ph2 ? 'rgba(255,158,200,0.96)' : 'rgba(150,172,186,0.55)', 'center', 'bold');
  }
  if(S.combo>1){
    ctx.globalAlpha = clamp(S.comboT/2,0,1);
    txt('x'+S.combo, W/2, 76, 26, '#ffcf6a', 'center');
    ctx.globalAlpha = 1;
  }
  // 界面缩放
  {
    const ub = uiBtnRects();
    const hvM = inRect(mouse,ub.minus) && !touchMode;
    const hvP = inRect(mouse,ub.plus) && !touchMode;
    for(const [r,lab,hv] of [[ub.minus,'−',hvM],[ub.plus,'+',hvP]]){
      uiPanel(r.x, r.y, r.w, r.h, { fill: hv ? 'rgba(42,52,60,0.96)' : 'rgba(14,18,22,0.86)', border: hv ? (ART.tok.primaryHi || '#FFDFA8') : (ART.tok.border || '#3A4A52'), stripe: 0 });
      txt(lab, r.x+r.w/2, r.y+r.h/2+7, 18, ART.tok.text || '#F0ECE2', 'center');
    }
    uiPanel(ub.val.x, ub.val.y, ub.val.w, ub.val.h, { fill: 'rgba(14,18,22,0.86)', stripe: 0 });
    txt('x'+OPT.zoom.toFixed(1), ub.val.x+ub.val.w/2, ub.val.y+ub.val.h/2+6, 14, ART.tok.primaryHi || '#FFDFA8', 'center');
    txt('ZOOM', ub.minus.x-10, ub.minus.y+ub.minus.h/2+6, 11, ART.tok.muted || '#A7B2B8', 'right');
  }
  // 暂停键
  const pb = pauseBtnRect();
  { const hvPb = inRect(mouse, pb) && !touchMode;
    uiPanel(pb.x, pb.y, pb.w, pb.h, { fill: hvPb ? 'rgba(42,52,60,0.96)' : 'rgba(14,18,22,0.86)', border: hvPb ? (ART.tok.primaryHi || '#FFDFA8') : (ART.tok.border || '#3A4A52'), stripe: 0 });
    ctx.fillStyle = ART.tok.text || '#F0ECE2';
    ctx.fillRect(pb.x+15, pb.y+9 + ((hvPb && mouse.down) ? 1 : 0), 5, 16);
    ctx.fillRect(pb.x+25, pb.y+9 + ((hvPb && mouse.down) ? 1 : 0), 5, 16);
  }
  if(S.bannerT>0){
    const a = clamp(S.bannerT/0.5, 0, 1);
    const kin = clamp(bannerAge/0.28, 0, 1);
    const ease = 1 - Math.pow(1 - kin, 3);
    const bossB = S.banner.indexOf('BOSS') >= 0;
    const accent = bossB ? '#ff7da8' : '#ff9c4a';
    const bw = W*0.56*ease + 120*(1-ease);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(6,5,10,0.46)';
    ctx.fillRect(W/2 - bw/2, H/2 - 112, bw, 108);
    const lg = ctx.createLinearGradient(W/2 - bw/2, 0, W/2 + bw/2, 0);
    lg.addColorStop(0, 'rgba(255,176,96,0)');
    lg.addColorStop(0.5, bossB ? 'rgba(255,125,168,0.85)' : 'rgba(255,176,96,0.85)');
    lg.addColorStop(1, 'rgba(255,176,96,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(W/2 - bw/2, H/2 - 114, bw, 2);
    ctx.fillRect(W/2 - bw/2, H/2 - 6, bw, 2);
    ctx.globalAlpha = a * clamp(bannerAge/0.08, 0, 1);
    const sc = 0.80 + 0.20*ease;
    ctx.translate(W/2, H/2 - 60);
    ctx.scale(sc, sc);
    ctx.shadowColor = bossB ? 'rgba(255,100,150,0.8)' : 'rgba(255,150,60,0.8)';
    ctx.shadowBlur = 16*ease;
    txt(S.banner, 0, 0, 52, '#ffffff', 'center');
    ctx.shadowBlur = 0;
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = a * 0.55 * clamp(bannerAge/0.16, 0, 1);
    let bannerSub = 'TINCAN';
    if(S.banner.indexOf('WAVE 1  ') === 0) bannerSub = 'TINCAN  ·  清完本波，选择第一张升级卡';
    else if(S.banner.indexOf('WAVE ') === 0 && S.wave % BOSS_EVERY === 0){
      // v47：BOSS 波横幅副标题按主题变体取名（未启用变体保留基线文案）
      const BV = v47BossVariantForTheme(S.theme);
      bannerSub = BV ? ('TINCAN  ·  ' + tr(BV.n + ' 即将来袭，留意红白预警') + (BV.id === 'ruins' ? (' · ' + tr('正面重甲：绕到侧后方打核心')) : ''))
                     : 'TINCAN  ·  BOSS 即将来袭，留意红色蓄力预警';
    }
    if(bannerSub === 'TINCAN') txt('TINCAN', W/2 + (1-ease)*36, H/2 - 16, 18, accent, 'center');
    else cnFit(bannerSub, W/2 + (1-ease)*36, H/2 - 16, 18, accent, 'center', Math.max(280, W*0.62), 'bold');
    ctx.restore();
  }
  // U3：受击屏幕边缘 danger 细线（0.15s 衰减；只贴屏幕四边 3px，不盖预警、不用预警色）
  if(P.flash > 0 && S.mode === 'play' && tutorialStep < 0){
    const a = clamp((P.flash - 0.10) / 0.15, 0, 1) * 0.55;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = ART.tok.danger || '#FF5A5F';
    ctx.fillRect(0, 0, W, 3); ctx.fillRect(0, H-3, W, 3); ctx.fillRect(0, 0, 3, H); ctx.fillRect(W-3, 0, 3, H);
    ctx.restore();
  }
}

function drawSticks(){
  if(!touchMode || !OPT.sticks || paused) return;
  const draw=(st,col)=>{
    if(!st) return;
    ctx.globalAlpha=0.20; ctx.strokeStyle=col; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(st.ox,st.oy,60,0,TAU); ctx.stroke();
    ctx.globalAlpha=0.55;
    const kx = st.ox + st.dx*Math.min(st.knob,60), ky = st.oy + st.dy*Math.min(st.knob,60);
    ctx.beginPath(); ctx.arc(kx,ky,22,0,TAU); ctx.stroke();
    ctx.globalAlpha=1;
  };
  draw(stick.left,'#8fd0ff'); draw(stick.right,'#ffb06a');
}

function drawReticle(){
  if(touchMode) return;
  const x=mouse.x, y=mouse.y;

  // 鼠标移动轨迹：0.35 秒内淡出，方便看清指针最近走过的路线
  if(pointerTrail.length){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for(const tp of pointerTrail){
      const age = S.t - tp.t;
      if(age < 0 || age > 0.35) continue;
      const a = 1 - age/0.35;
      ctx.globalAlpha = a * 0.38;
      ctx.fillStyle = '#ffd9a0';
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 1.2 + 1.8*a, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 瞄准线：从坦克到鼠标，方向就是炮塔实际会转去的方向
  if(S.mode==='play'){
    const aim = worldToUI(P.x, P.y, hullH3 + 6);
    const pux = aim.x, puy = aim.y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,190,120,0.26)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(pux, puy);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }

  // 准星本体：加亮、加外圈与中心点，深色地面上也看得清
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.strokeStyle='rgba(255,200,130,0.95)'; ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(x-18,y); ctx.lineTo(x-7,y);
  ctx.moveTo(x+7,y);  ctx.lineTo(x+18,y);
  ctx.moveTo(x,y-18); ctx.lineTo(x,y-7);
  ctx.moveTo(x,y+7);  ctx.lineTo(x,y+18);
  ctx.stroke();
  const pulse = 0.5 + 0.5*Math.sin(S.t*4);
  ctx.globalAlpha = 0.45 + 0.25*pulse;
  ctx.beginPath(); ctx.arc(x,y,7,0,TAU); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffe6b8';
  ctx.beginPath(); ctx.arc(x,y,1.6,0,TAU); ctx.fill();
  ctx.restore();
}
