/* ---------- 升级卡选择 ---------- */
function drawCards(){
  const r0 = cardRect(0);
  const T = ART.tok;
  ctx.fillStyle='rgba(10,13,16,0.86)'; ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';
  ctx.fillStyle='rgba(240,169,80,0.05)';
  ctx.fillRect(0, r0.y-70, W, r0.h+150);
  ctx.globalCompositeOperation='source-over';

  const hk = clamp(cardAge/0.24, 0, 1);
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.65*hk;
  txt('UPGRADE', W/2, r0.y - 64 - (1-hk)*8, 22, T.primaryHi || '#FFDFA8', 'center');
  ctx.restore();
  const pickTag = bossPickTag();
  if(S.pins.length){
    const names = S.pins.map(id => { const u = UPGS.find(x=>x.id===id); return tr(u ? u.n : id); }).join(LANG === 'en' ? ', ' : '、');
    cnFit((LANG === 'en'
      ? 'Locked ' + S.pins.length + '/' + MAX_PINS + ': ' + names + pickTag + ' · Always in every draw'
      : '锁定 ' + S.pins.length + '/' + MAX_PINS + '：' + names + pickTag + ' · 每次抽卡必定出现'), W/2, r0.y-32, 15, T.primaryHi || '#FFDFA8', 'center', W-80);
  } else {
    const firstPick = S.wave === 1 && (S.runPicks||1) === 1 && (S.runPickShown||0) === 0;
    const firstCoach = firstPick && TUT.active && TUT.step === 1;
    const pickTip = firstCoach
      ? '新手教练：点一张卡装上 · 右上角方块=锁定 · 换一批免费'
      : firstPick
      ? '第一张升级卡：选一件装上车 · 右上角方块可锁定 · 免费换一批（不限次数）'
      : (LANG === 'en'
          ? 'Pick one to mount  ·  Lock via top-right square (max ' + MAX_PINS + ')'
          : '选一件装上车  ·  右上角方块可锁定（最多 '+MAX_PINS+' 个）');
    cnFit(tr(pickTip)+pickTag, W/2, r0.y-32, 15, 'rgba(240,236,226,0.84)', 'center', W-80);
  }
  if((S.evos||[]).length && typeof v49EvoHeader === 'function') v49EvoHeader(r0);   // v49 进化：有进化时画「已进化」列表行（无进化零调用）

  for(let i=0;i<cards.length;i++){
    const r=cardRect(i), c=cards[i];
    const anim = cardAnim(i), ease = anim.ease;
    const hover = !touchMode && inRect(mouse, {x:r.x, y:r.y+anim.shift, w:r.w, h:r.h});
    const offY = anim.shift + (hover ? -4 : 0);
    ctx.save();
    ctx.globalAlpha = 0.15 + 0.85*ease;
    ctx.translate(0, offY);
    // 卡面：切角暗钢面板（底 panelCard；hover 外框 2px primary + shadowBlur 14；顶部强调条）
    if(hover){
      ctx.save(); ctx.shadowColor = 'rgba(240,169,80,0.55)'; ctx.shadowBlur = 14;
      uiCutPath(r.x, r.y, r.w, r.h, 4); ctx.fillStyle = 'rgba(20,24,28,0.01)'; ctx.fill(); ctx.restore();
    }
    uiPanel(r.x, r.y, r.w, r.h, {
      fill: hover ? 'rgba(28,34,39,0.98)' : 'rgba(20,24,28,0.96)',
      main: hover, accent: T.primary || '#F0A950',
      border: hover ? (T.primary || '#F0A950') : (T.border || '#3A4A52')
    });
    if(hover){ uiCutPath(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 4); ctx.strokeStyle = T.primary || '#F0A950'; ctx.lineWidth = 2; ctx.stroke(); }
    const fsT = clamp(Math.round(r.w*0.13), 12, 26);
    const fsD = clamp(Math.round(r.w*0.085), 10, 18);
    // 低亮度收口：标题纯白加粗；描述行提到近正文亮度的暖白（0.94α）
    cnFit(c.n, r.x+r.w/2, r.y+r.h*0.42, fsT, '#FFFFFF', 'center', r.w-16, 'bold');
    cnFit(c.d, r.x+r.w/2, r.y+r.h*0.70, fsD, '#FFFFFF', 'center', r.w-14, '600');
    const lv = (taken[c.id]||0);
    if(c.max) txt('Lv '+lv+' / '+c.max, r.x+r.w/2, r.y+r.h-14, 15, hover ? (T.primaryHi || '#FFDFA8') : (T.primary || '#F0A950'), 'center');
    if(c.id && c.id[0] !== '_'){
      const lk = lockRect(i), on = S.pins.includes(c.id);
      // 锁定态：琥珀实心 6×6 小方块 + 1px 亮边（替换旧的锁形曲线）；未锁：空心 6×6 方框
      uiPanel(lk.x, lk.y, lk.w, lk.h, { fill: on ? (T.primary || '#F0A950') : 'rgba(14,18,22,0.72)', border: on ? (T.primaryHi || '#FFDFA8') : (T.border || '#3A4A52'), stripe: 0 });
      const cx = lk.x + lk.w/2, cy = lk.y + lk.h/2;
      if(on){
        ctx.fillStyle = '#1A1206'; ctx.fillRect(cx-3, cy-3, 6, 6);
        ctx.strokeStyle = T.primaryHi || '#FFDFA8'; ctx.lineWidth = 1; ctx.strokeRect(cx-3.5, cy-3.5, 7, 7);
      } else {
        ctx.strokeStyle = 'rgba(220,226,230,0.75)'; ctx.lineWidth = 1; ctx.strokeRect(cx-3.5, cy-3.5, 7, 7);
      }
    }
    ctx.restore();
  }
  // 重抽
  uiBtn(rerollRect(), '换一批', { fs: 19 });
  drawCardsCoach();
}

