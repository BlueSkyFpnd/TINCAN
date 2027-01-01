/* ---------- 结束 ---------- */
function overBtn(i){
  const w = Math.min(340, W-120), h = Math.round(H*0.107);
  return { x:(W-w)/2, y: Math.round(H*(0.611 + i*0.141)), w:w, h:h };
}
function drawOver(){
  const T = ART.tok;
  ctx.fillStyle='rgba(10,13,16,0.86)'; ctx.fillRect(0,0,W,H);
  if(S.kind==='weekly' || S.kind==='bossrush' || S.kind==='endless' || S.kind==='custom'){ v48DrawOverAlt(); return; }   // v48：周常/连战/无尽结算；v49：自定义挑战
  if(S.isDaily){
    if(S.dailyReplay && typeof v48DrawOverReplay === 'function'){ v48DrawOverReplay(); return; }   // v48：回放结算（复用 v46OverDailyLayout 几何）
    // v46.1：每日结算 —— 三按钮（重开今日挑战 / 复制成绩 / 返回标题）+ 今日最佳 + 近 7 日最佳
    const L = v46OverDailyLayout();
    const db = v46DailyLoad();
    txt('GAME OVER', W/2, L.titleY, 62, T.danger || '#FF5A5F', 'center');
    txt(String(S.score), W/2, L.scoreY, 40, T.primaryHi || '#FFDFA8', 'center');
    ctx.save(); ctx.strokeStyle='rgba(58,74,82,0.9)'; ctx.lineWidth=1; ctx.setLineDash([8,6]);
    ctx.beginPath(); ctx.moveTo(W/2-140, L.divY); ctx.lineTo(W/2+140, L.divY); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
    cnFit(tr(V46_TXT.overDailyTag) + '  ·  ' + v46Fmt(V46_TXT.overDailyBest, db.best) + '  ·  ' + v46Fmt(V46_TXT.overDailyWeek, v46DailyWeekBest(db)) + (typeof v48OverTagExtra === 'function' ? v48OverTagExtra() : ''), W/2, L.tagY, 18, T.accent || '#74CFC6', 'center', W-60, 'bold');
    if(S._newBest){
      cnFit(tr(V46_TXT.overDailyNew) + (typeof v48OverNewExtra === 'function' ? v48OverNewExtra() : ''), W/2, L.newY, 15, T.accent || '#74CFC6', 'center', W-80, 'bold');
      ctx.fillStyle = T.accent || '#74CFC6'; ctx.fillRect(W/2 - 26, L.newY + 4, 52, 1);
    }
    uiBtn(L.reset, V46_TXT.overDailyBtn1, { main: true,  fs: Math.min(24, Math.round(L.reset.h * 0.42)) });
    uiBtn(L.copy,  V46_TXT.copyBtn,       { main: false, fs: Math.min(22, Math.round(L.copy.h * 0.42)) });
    uiBtn(L.home,  V46_TXT.overDailyBtn2, { main: false, fs: Math.min(22, Math.round(L.home.h * 0.42)) });
    cnFit(V46_TXT.overDailyHint, W/2, L.hintY, 15, 'rgba(167,178,184,0.72)', 'center', W - 40);
    return;
  }
  // —— 以下为普通模式结算，保持原样 ——
  txt('GAME OVER', W/2, Math.round(H*0.37), 62, T.danger || '#FF5A5F', 'center');
  txt(String(S.score), W/2, Math.round(H*0.492), 40, T.primaryHi || '#FFDFA8', 'center');
  // U3：虚线分割线（rgba(58,74,82,0.9)）
  ctx.save(); ctx.strokeStyle='rgba(58,74,82,0.9)'; ctx.lineWidth=1; ctx.setLineDash([8,6]);
  ctx.beginPath(); ctx.moveTo(W/2-140, Math.round(H*0.512)); ctx.lineTo(W/2+140, Math.round(H*0.512)); ctx.stroke();
  ctx.setLineDash([]); ctx.restore();
  { // v47：Heat 局结算显示该档最高分（不读/不写 tincan.best）；Heat 0 与每日完全不变
    const hb = (S.heat|0);
    const bestLine = hb > 0
      ? (LANG === 'en' ? ('Best H' + hb + ' ' + ((ASC.best[hb]|0)) + '   ·   Reached wave ' + S.wave) : ('最高 H' + hb + ' ' + ((ASC.best[hb]|0)) + '   ·   撑到第 ' + S.wave + ' 波'))
      : (LANG === 'en' ? ('Best ' + S.best + '   ·   Reached wave ' + S.wave) : ('最高 '+S.best+'   ·   撑到第 '+S.wave+' 波'));
    cnFit(bestLine, W/2, Math.round(H*0.548), 18, T.text || '#F0ECE2', 'center', W-60);
  }
  if(S._newBest){
    // 新纪录：accent 文字 + 1px 下划线（不做循环扫光）
    const ny = Math.round(H*0.578);
    cnFit('新纪录', W/2, ny, 15, T.accent || '#74CFC6', 'center', W-80, 'bold');
    ctx.fillStyle = T.accent || '#74CFC6'; ctx.fillRect(W/2 - 26, ny + 4, 52, 1);
  }
  const labels = [LANG === 'en' ? ('Resume  Wave ' + S.wave) : ('继续  第 '+S.wave+' 波'), '返回选关'];
  for(let i=0;i<2;i++){
    uiBtn(overBtn(i), labels[i], { main: i===0, fs: 24 });
  }
  cn('继续会保留已获得的升级', W/2, Math.round(H*0.90), 16, 'rgba(167,178,184,0.72)', 'center');
}
