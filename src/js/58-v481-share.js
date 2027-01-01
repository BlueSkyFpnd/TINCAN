/* ============================================================
   v48.1 体验收口（58-v481-share.js）：成绩分享卡 + 解锁进度 / 模式面板底部说明 + 首用引导
   - 成绩卡：v481RunSummary()（六种结算态）→ v481BuildShareCard() 1200×630 离屏 canvas → PNG
   - 结算屏右上角「成绩卡」chip：v481CardRect / v481DrawOverCardBtn / v481CardClick / v481SaveShareCard
   - 解锁进度与玩法一句话：v481ModeProgress()；绘制 v481DrawModesFooter(L)（由 56 的 v48DrawModal 调用 1 行）
   - 首用引导：v481GuideTick()（由 52 的 draw() 调用 1 行；一次性 toast，写 tincan.guide）
   - 对 55/56/31/33 的符号一律 typeof 防护（单独加载本模块也不抛错）
   - 不改 S.mode / 分数 / 存档；不写 OPT；无外部图片/网络；不写 flashA
   ============================================================ */
const V481_TXT = {
  /* 结算屏 chip 与 toast */
  cardBtn: '成绩卡',
  cardSaved: '成绩卡已保存',
  cardFail: '成绩卡生成失败，请截屏保存',
  /* 首用引导 */
  modesTip: '新内容：左下「模式」或按 M → 每日挑战 · 周常 · Boss Rush · 无尽',
  /* 模式面板底部：解锁进度 + 玩法一句话 */
  progHead: '解锁进度',
  progAll: '全部模式已解锁',
  progWeekly: '周常 0/1（完成一次每日）',
  progRush: 'Boss Rush 0/1（击败任意 BOSS）',
  progEndless: '无尽 最佳 第 {n}/20 波',
  helpLine: '每日=今日词缀+挑战码 · 周常=每周两词缀 · Boss Rush=5 连战评级 · 无尽=50 波后深潜',
  /* 成绩卡（中/英按 LANG 选择） */
  cardBrandSub: '铁罐',
  cardScoreLabel: '得分',
  cardFooter: '贴到 itch 评论区晒成绩 · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN',
  tagNormal: '普通',
  tagDaily: '每日挑战',
  tagReplay: '每日回放',
  tagWeekly: '周常挑战',
  tagRush: 'Boss Rush',
  tagEndless: '无尽模式',
  titleReplay: '每日回放',
  titleWeekly: '周常挑战',
  titleRushBroken: '连战中断',
  titleEndlessClear: '无尽通关',
  /* 摘要模板（先 tr 整串再替换占位符） */
  subNormal: '最高 {best} · 撑到第 {wave} 波',
  subDaily: '今日最佳 {best} · 词缀 {affix}',
  subReplay: '每日回放 · 本机该日最佳 {best}',
  subWeekly: '周常 {wk} · 词缀 {a} + {b}',
  subRush: '评级 {rank} · 用时 {t} · 到达 {st}/5',
  subEndless: '无尽 · 到达第 {wave} 波',
  subEndlessClear: '无尽 · 到达第 {wave} 波 · 通关',
  lnWave: '到达 第 {wave} 波',
  lnKills: '击杀 {kills}',
  lnDiffHeat: '难度 {diff} · H{heat}',
  lnDiff: '难度 {diff}',
  lnBest: '最高分 {best}',
  lnTodayBest: '今日最佳 {best}',
  lnWeekBest: '近 7 日最佳 {best}',
  lnAffix: '词缀 {affix}',
  lnCode: '挑战码 {code}',
  lnDate: '日期 {date}',
  lnReplayBest: '该日回放最佳 {best}',
  lnModsPair: '词缀 {a} + {b}',
  lnWeeklyBest: '本周最佳 {best}',
  lnWeek7Best: '近 7 周最佳 {best}',
  lnRank: '评级 {rank}',
  lnTime: '用时 {t}',
  lnStage: '到达 {st}/5',
  lnRushBest: '最佳 {bs}（{br}）',
  lnEndlessBest: '本档最佳 第 {bw} 波 / {bs} 分'
};
const EN_V481 = {
  '成绩卡': 'Score Card',
  '成绩卡已保存': 'Score card saved',
  '成绩卡生成失败，请截屏保存': 'Could not build the score card — take a screenshot instead',
  '新内容：左下「模式」或按 M → 每日挑战 · 周常 · Boss Rush · 无尽': 'New: bottom-left "Modes" or press M → Daily Challenge · Weekly · Boss Rush · Endless',
  '解锁进度': 'Unlock progress',
  '全部模式已解锁': 'All modes unlocked',
  '周常 0/1（完成一次每日）': 'Weekly 0/1 (finish a Daily)',
  'Boss Rush 0/1（击败任意 BOSS）': 'Boss Rush 0/1 (defeat any BOSS)',
  '无尽 最佳 第 {n}/20 波': 'Endless Best Wave {n}/20',
  '每日=今日词缀+挑战码 · 周常=每周两词缀 · Boss Rush=5 连战评级 · 无尽=50 波后深潜': "Daily = today's modifier + code · Weekly = two modifiers · Boss Rush = 5-bout rank · Endless = deep dive after Wave 50",
  '铁罐': 'TIN CAN',
  '得分': 'SCORE',
  '贴到 itch 评论区晒成绩 · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN': 'Share your score in the itch comments · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN',
  '普通': 'Normal',
  '每日挑战': 'Daily Challenge',
  '每日回放': 'Daily Replay',
  '周常挑战': 'Weekly Challenge',
  'Boss Rush': 'Boss Rush',
  '无尽模式': 'Endless',
  '连战中断': 'Gauntlet Broken',
  '无尽通关': 'Endless Clear',
  '最高 {best} · 撑到第 {wave} 波': 'Best {best} · Reached wave {wave}',
  '今日最佳 {best} · 词缀 {affix}': "Today's Best {best} · Modifier {affix}",
  '每日回放 · 本机该日最佳 {best}': 'Daily Replay · Local best that day {best}',
  '周常 {wk} · 词缀 {a} + {b}': 'Weekly {wk} · Modifiers {a} + {b}',
  '评级 {rank} · 用时 {t} · 到达 {st}/5': 'Rank {rank} · Time {t} · Reached {st}/5',
  '无尽 · 到达第 {wave} 波': 'Endless · Reached Wave {wave}',
  '无尽 · 到达第 {wave} 波 · 通关': 'Endless · Reached Wave {wave} · CLEARED',
  '到达 第 {wave} 波': 'Reached Wave {wave}',
  '击杀 {kills}': 'Kills {kills}',
  '难度 {diff} · H{heat}': 'Difficulty {diff} · H{heat}',
  '难度 {diff}': 'Difficulty {diff}',
  '最高分 {best}': 'Best score {best}',
  '今日最佳 {best}': "Today's Best {best}",
  '近 7 日最佳 {best}': '7-Day Best {best}',
  '词缀 {affix}': 'Modifier {affix}',
  '挑战码 {code}': 'Code {code}',
  '日期 {date}': 'Date {date}',
  '该日回放最佳 {best}': 'Replay best that day {best}',
  '词缀 {a} + {b}': 'Modifiers {a} + {b}',
  '本周最佳 {best}': 'Weekly best {best}',
  '近 7 周最佳 {best}': '7-week best {best}',
  '评级 {rank}': 'Rank {rank}',
  '用时 {t}': 'Time {t}',
  '到达 {st}/5': 'Reached {st}/5',
  '最佳 {bs}（{br}）': 'Best {bs} ({br})',
  '本档最佳 第 {bw} 波 / {bs} 分': 'Tier best Wave {bw} / {bs} pts'
};
if(typeof EN !== 'undefined') Object.assign(EN, EN_V481);

/* ---------- 小工具（全部防护式） ---------- */
function v481Tr(s){ return (typeof tr === 'function') ? tr(s) : s; }
function v481Fmt(s, o){
  let out = v481Tr(s);
  if(o) for(const k in o) out = out.split('{' + k + '}').join(String(o[k]));
  return out;
}
function v481Pad2(n){ n = Math.floor(+n || 0); return (n < 10 ? '0' : '') + n; }
function v481DateDisp(d8){
  const s = String(d8 || '');
  return /^\d{8}$/.test(s) ? (s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8)) : s;
}
function v481ScoreStr(n){
  n = Math.max(0, Math.floor(+n || 0));
  return (typeof v48FmtScore === 'function') ? v48FmtScore(n) : String(n);
}
function v481DiffName(d){
  try{
    if(typeof DIFF !== 'undefined' && DIFF && DIFF[d] && DIFF[d].n) return v481Tr(DIFF[d].n);
  }catch(e){}
  return '—';
}
function v481AffixLabel(id){
  try{
    if(typeof v48mAffixName === 'function') return v48mAffixName(id);
    if(typeof v48AffixName === 'function') return v48AffixName(id);
  }catch(e){}
  return String(id == null ? '—' : id);
}
function v481HeatNow(s){
  const h = Math.floor(+((s && s.heat) | 0) || 0);
  return Math.max(0, Math.min(10, h));
}

/* ---------- 当前结算态摘要（normal / daily / replay / weekly / bossrush / endless） ---------- */
function v481RunSummary(){
  const s = (typeof S !== 'undefined' && S) ? S : {};
  const kind = String(s.kind || 'normal');
  const isDaily = !!s.isDaily;
  let mode = 'normal';
  if(isDaily) mode = s.dailyReplay ? 'replay' : 'daily';
  else if(kind === 'weekly') mode = 'weekly';
  else if(kind === 'bossrush') mode = 'bossrush';
  else if(kind === 'endless') mode = 'endless';
  else if(kind === 'custom') mode = 'custom';   // v49：自定义挑战

  let dateStr = '';
  try{ dateStr = (typeof v46DateStr === 'function') ? String(v46DateStr()) : ''; }catch(e){ dateStr = ''; }
  if(!/^\d{8}$/.test(dateStr)){
    const d = new Date();
    dateStr = '' + d.getFullYear() + v481Pad2(d.getMonth() + 1) + v481Pad2(d.getDate());
  }
  const dateDisp = v481DateDisp(dateStr);
  const scoreVal = Math.max(0, s.score | 0);
  const wave = Math.max(0, s.wave | 0);
  const kills = Math.max(0, s.kills | 0);
  const diffIdx = (typeof OPT !== 'undefined' && OPT) ? ((OPT.diff | 0) || 0) : 1;
  const diffName = v481DiffName(diffIdx);
  const heat = v481HeatNow(s);

  let modeTag = '', title = 'GAME OVER', subtitle = '';
  const lines = [];

  if(mode === 'daily' || mode === 'replay'){
    const date = (typeof s.dailyDate === 'string' && /^\d{8}$/.test(s.dailyDate)) ? s.dailyDate : dateStr;
    let affix = ''; try{ if(typeof v48DailyAffix === 'function') affix = v481AffixLabel(v48DailyAffix(date)); }catch(e){ affix = ''; }
    let code = ''; try{ if(typeof v48CodeMake === 'function') code = String(v48CodeMake(date)); }catch(e){ code = ''; }
    if(mode === 'daily'){
      let db = { best: 0 };
      try{ if(typeof v46DailyLoad === 'function') db = v46DailyLoad() || db; }catch(e){ db = { best: 0 }; }
      let weekBest = 0;
      try{ if(typeof v46DailyWeekBest === 'function') weekBest = v46DailyWeekBest(db) | 0; }catch(e){ weekBest = 0; }
      modeTag = V481_TXT.tagDaily; title = 'GAME OVER';
      subtitle = v481Fmt(V481_TXT.subDaily, { best: db.best | 0, affix: affix || '—' });
      lines.push(v481Fmt(V481_TXT.lnWave, { wave: wave }));
      lines.push(v481Fmt(V481_TXT.lnTodayBest, { best: db.best | 0 }));
      lines.push(v481Fmt(V481_TXT.lnWeekBest, { best: weekBest }));
      lines.push(v481Fmt(V481_TXT.lnAffix, { affix: affix || '—' }));
      lines.push(v481Fmt(V481_TXT.lnCode, { code: code || '—' }));
    } else {
      let best = 0;
      try{ if(typeof v48ReplayBest === 'function') best = v48ReplayBest(date) | 0; }catch(e){ best = 0; }
      modeTag = V481_TXT.tagReplay; title = V481_TXT.titleReplay;
      subtitle = v481Fmt(V481_TXT.subReplay, { best: best });
      lines.push(v481Fmt(V481_TXT.lnWave, { wave: wave }));
      lines.push(v481Fmt(V481_TXT.lnReplayBest, { best: best }));
      lines.push(v481Fmt(V481_TXT.lnAffix, { affix: affix || '—' }));
      lines.push(v481Fmt(V481_TXT.lnCode, { code: code || '—' }));
      lines.push(v481Fmt(V481_TXT.lnDate, { date: v481DateDisp(date) }));
    }
  } else if(mode === 'weekly'){
    let wk = '';
    try{
      if(typeof v48mIsoWeek === 'function') wk = String(v48mIsoWeek(dateStr));
      else if(typeof v48IsoWeek === 'function') wk = String(v48IsoWeek(dateStr));
    }catch(e){ wk = ''; }
    let mods = (typeof s.mods !== 'undefined' && s.mods && s.mods.length >= 2) ? [s.mods[0], s.mods[1]] : [];
    if(mods.length < 2){ try{ if(typeof v48WeekMods === 'function') mods = v48WeekMods(wk) || []; }catch(e){ mods = []; } }
    const a = v481AffixLabel(mods[0] || '—'), b = v481AffixLabel(mods[1] || '—');
    let best = 0;
    try{
      if(typeof v48mWeeklyLoad === 'function'){
        const w = v48mWeeklyLoad().weeks || {};
        if(w[wk]) best = w[wk].best | 0;
      }
    }catch(e){ best = 0; }
    let recent = 0;
    try{ if(typeof v48mWeeklyRecentBest === 'function') recent = v48mWeeklyRecentBest() | 0; }catch(e){ recent = 0; }
    modeTag = V481_TXT.tagWeekly; title = V481_TXT.titleWeekly;
    subtitle = v481Fmt(V481_TXT.subWeekly, { wk: wk || '—', a: a, b: b });
    lines.push(v481Fmt(V481_TXT.lnWave, { wave: wave }));
    lines.push(v481Fmt(V481_TXT.lnModsPair, { a: a, b: b }));
    lines.push(v481Fmt(V481_TXT.lnWeeklyBest, { best: best }));
    lines.push(v481Fmt(V481_TXT.lnWeek7Best, { best: recent }));
  } else if(mode === 'bossrush'){
    const cleared = !!s.rushClear;
    const bt = Math.max(0, Math.round(+s.brT || 0));
    const tstr = v481Pad2(Math.floor(bt / 60)) + ':' + v481Pad2(bt % 60);
    let rank = cleared ? String(s.rushRank || '') : '—';
    if(cleared && !rank){ try{ rank = (typeof v48RushRank === 'function') ? v48RushRank(bt) : '—'; }catch(e){ rank = '—'; } }
    if(!rank) rank = '—';
    const stage = Math.min(5, Math.max(1, (s.brStage | 0) + 1));
    let best = null;
    try{
      if(typeof v48mRushLoad === 'function') best = ((v48mRushLoad().best) || {})[String(diffIdx)] || null;
    }catch(e){ best = null; }
    modeTag = V481_TXT.tagRush;
    title = cleared ? 'ALL CLEAR' : V481_TXT.titleRushBroken;
    subtitle = v481Fmt(V481_TXT.subRush, { rank: rank, t: tstr, st: stage });
    lines.push(v481Fmt(V481_TXT.lnRank, { rank: rank }));
    lines.push(v481Fmt(V481_TXT.lnTime, { t: tstr }));
    lines.push(v481Fmt(V481_TXT.lnStage, { st: stage }));
    lines.push(v481Fmt(V481_TXT.lnRushBest, { bs: best ? (best.score | 0) : 0, br: best ? String(best.rank || '—') : '—' }));
    lines.push(v481Fmt(V481_TXT.lnDiff, { diff: diffName }));
  } else if(mode === 'endless'){
    const cleared = !!s.endlessClear;
    let best = null;
    try{ if(typeof v48mEndlessBest === 'function') best = v48mEndlessBest(); }catch(e){ best = null; }
    const bw = best ? (best.wave | 0) : 0, bs = best ? (best.score | 0) : 0;
    modeTag = V481_TXT.tagEndless;
    title = cleared ? 'ENDLESS CLEAR' : 'GAME OVER';
    subtitle = v481Fmt(cleared ? V481_TXT.subEndlessClear : V481_TXT.subEndless, { wave: wave });
    lines.push(v481Fmt(V481_TXT.lnWave, { wave: wave }));
    lines.push(v481Fmt(V481_TXT.lnKills, { kills: kills }));
    lines.push(v481Fmt(V481_TXT.lnEndlessBest, { bw: bw, bs: bs }));
    lines.push(v481Fmt(V481_TXT.lnDiffHeat, { diff: diffName, heat: heat }));
  } else if(mode === 'custom'){                 // v49：自定义挑战成绩卡摘要
    const code = String(s.customCode || '');
    const cdRaw = (typeof s.customDiff === 'number') ? s.customDiff : diffIdx;
    const cd = Math.max(0, Math.min(2, cdRaw | 0));
    const diffN = v481DiffName(cd);
    let mods = '';
    try{ if(typeof v49cModsLabel === 'function') mods = v49cModsLabel(s.mods || []); }catch(e){ mods = ''; }
    let best = 0;
    try{ const b = (typeof v49cBest === 'function') ? v49cBest(code) : null; best = b ? (b.score | 0) : 0; }catch(e){ best = 0; }
    modeTag = V49C_TXT.modeTag; title = 'GAME OVER';
    subtitle = v481Fmt(V49C_TXT.subCard, { diff: diffN, mods: mods || '—' });
    lines.push(v481Fmt(V49C_TXT.lnCode, { code: code || '—' }));
    lines.push(v481Fmt(V481_TXT.lnWave, { wave: wave }));
    lines.push(v481Fmt(V49C_TXT.lnCustomBest, { best: best }));
    lines.push(v481Fmt(V481_TXT.lnKills, { kills: kills }));
    lines.push(v481Fmt(V49C_TXT.lnDiffMods, { diff: diffN, mods: mods || '—' }));
  } else {
    mode = 'normal';
    let best = 0;
    if(heat > 0){
      try{ best = (typeof ASC !== 'undefined' && ASC && ASC.best) ? (ASC.best[heat] | 0) : 0; }catch(e){ best = 0; }
    } else best = Math.max(0, s.best | 0);
    modeTag = V481_TXT.tagNormal; title = 'GAME OVER';
    subtitle = v481Fmt(V481_TXT.subNormal, { best: best, wave: wave });
    lines.push(v481Fmt(V481_TXT.lnWave, { wave: wave }));
    lines.push(v481Fmt(V481_TXT.lnKills, { kills: kills }));
    lines.push(v481Fmt(V481_TXT.lnDiffHeat, { diff: diffName, heat: heat }));
    lines.push(v481Fmt(V481_TXT.lnBest, { best: best }));
  }

  return {
    mode: mode,
    modeTag: v481Tr(modeTag),
    title: v481Tr(title),
    subtitle: subtitle,
    scoreText: v481ScoreStr(scoreVal),
    lines: lines,
    fileTag: mode,
    dateStr: dateStr,
    dateDisp: dateDisp,
    scoreVal: scoreVal
  };
}

/* ---------- 成绩卡绘制（1200×630 离屏 canvas，无外部资源） ---------- */
function v481BuildShareCard(summary){
  const sm = (summary && typeof summary === 'object') ? summary : v481RunSummary();
  const cw = 1200, ch = 630;
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  if(!g) throw new Error('v481: 2d context unavailable');
  const F = function(size, bold){
    return (bold ? 'bold ' : '') + Math.round(size) + "px 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', Arial, sans-serif";
  };
  const rrect = function(x, y, w, h, r){
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y); g.quadraticCurveTo(x + w, y, x + w, y + rr);
    g.lineTo(x + w, y + h - rr); g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    g.lineTo(x + rr, y + h); g.quadraticCurveTo(x, y + h, x, y + h - rr);
    g.lineTo(x, y + rr); g.quadraticCurveTo(x, y, x + rr, y);
    g.closePath();
  };
  const goldGrad = function(y0, y1){
    const gg = g.createLinearGradient(0, y0, 0, y1);
    gg.addColorStop(0, '#FFF3D6'); gg.addColorStop(0.42, '#FFD48A'); gg.addColorStop(0.78, '#F0A950'); gg.addColorStop(1, '#D9862A');
    return gg;
  };
  /* 写入并自动缩字号/截断，返回最终字号；绝不越过 maxW */
  const putFit = function(s, x, y, maxW, size, col, align, bold, min){
    s = String(s == null ? '' : s);
    let z = Math.round(size);
    const lo = Math.max(10, Math.round(min || 14));
    g.font = F(z, bold);
    while(z > lo && g.measureText(s).width > maxW){ z -= 1; g.font = F(z, bold); }
    if(g.measureText(s).width > maxW){
      let a = 0, b = s.length;
      while(a < b){
        const mid = Math.ceil((a + b) / 2);
        if(g.measureText(s.slice(0, mid) + '…').width <= maxW) a = mid; else b = mid - 1;
      }
      s = s.slice(0, a) + '…';
    }
    g.textAlign = align || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = col;
    g.fillText(s, x, y);
    return z;
  };

  /* --- 底 --- */
  g.fillStyle = '#0a0c10'; g.fillRect(0, 0, cw, ch);
  let bg = g.createLinearGradient(0, 0, 0, ch);
  bg.addColorStop(0, '#121924'); bg.addColorStop(0.55, '#0b0f14'); bg.addColorStop(1, '#07090c');
  g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  g.save();
  g.globalAlpha = 0.055; g.strokeStyle = '#F0A950'; g.lineWidth = 13;
  for(let x = -ch; x < cw + ch; x += 62){ g.beginPath(); g.moveTo(x, ch); g.lineTo(x + ch, 0); g.stroke(); }
  g.restore();
  const rg = g.createRadialGradient(170, 80, 8, 170, 80, 500);
  rg.addColorStop(0, 'rgba(240,169,80,0.17)'); rg.addColorStop(1, 'rgba(240,169,80,0)');
  g.fillStyle = rg; g.fillRect(0, 0, cw, ch);
  const rg2 = g.createRadialGradient(1060, 560, 8, 1060, 560, 460);
  rg2.addColorStop(0, 'rgba(116,207,198,0.09)'); rg2.addColorStop(1, 'rgba(116,207,198,0)');
  g.fillStyle = rg2; g.fillRect(0, 0, cw, ch);
  /* 边框 */
  rrect(20, 20, cw - 40, ch - 40, 16); g.strokeStyle = 'rgba(240,169,80,0.58)'; g.lineWidth = 2; g.stroke();
  rrect(31, 31, cw - 62, ch - 62, 11); g.strokeStyle = 'rgba(240,169,80,0.20)'; g.lineWidth = 1; g.stroke();
  /* 四角金色直角标 */
  g.strokeStyle = 'rgba(255,223,168,0.75)'; g.lineWidth = 3;
  const corner = function(cx, cy, sx, sy){
    g.beginPath();
    g.moveTo(cx + sx * 26, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * 26);
    g.stroke();
  };
  corner(46, 46, 1, 1); corner(cw - 46, 46, -1, 1); corner(46, ch - 46, 1, -1); corner(cw - 46, ch - 46, -1, -1);

  /* --- 铁罐插画（右上下） --- */
  const canCx = 1044, canTop = 46, canW = 118, canH = 148;
  const rx = canW / 2, ry = canW * 0.135;
  const bodyTop = canTop + ry, bodyBot = canTop + canH - ry;
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.beginPath(); g.ellipse(canCx, canTop + canH + 8, rx * 1.08, ry * 0.62, 0, 0, Math.PI * 2); g.fill();
  const cg = g.createLinearGradient(canCx - rx, 0, canCx + rx, 0);
  cg.addColorStop(0, '#3f464d'); cg.addColorStop(0.16, '#c7d0d8'); cg.addColorStop(0.40, '#8b949c');
  cg.addColorStop(0.60, '#eef3f7'); cg.addColorStop(0.80, '#7e878f'); cg.addColorStop(1, '#363d44');
  g.fillStyle = cg;
  g.beginPath();
  g.moveTo(canCx - rx, bodyTop);
  g.lineTo(canCx - rx, bodyBot);
  g.ellipse(canCx, bodyBot, rx, ry, 0, Math.PI, 0, true);
  g.lineTo(canCx + rx, bodyTop);
  g.ellipse(canCx, bodyTop, rx, ry, 0, 0, Math.PI, true);
  g.closePath(); g.fill();
  /* 顶盖 */
  g.fillStyle = '#dbe2e8'; g.beginPath(); g.ellipse(canCx, bodyTop, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(38,44,50,0.75)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#a9b2ba'; g.beginPath(); g.ellipse(canCx, bodyTop + 2, rx * 0.78, ry * 0.7, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(38,44,50,0.55)'; g.lineWidth = 1.5; g.stroke();
  g.strokeStyle = '#f0a950'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(canCx + rx * 0.14, bodyTop + 1, rx * 0.25, ry * 0.42, -0.2, 0, Math.PI * 2); g.stroke();
  /* 金色标签带 */
  const bandY = bodyTop + (bodyBot - bodyTop) * 0.30, bandH = (bodyBot - bodyTop) * 0.42;
  g.save();
  g.beginPath(); g.rect(canCx - rx, bandY, canW, bandH); g.clip();
  const lg = g.createLinearGradient(canCx - rx, 0, canCx + rx, 0);
  lg.addColorStop(0, '#5d3f14'); lg.addColorStop(0.22, '#dd9a3e'); lg.addColorStop(0.48, '#ffe4ad');
  lg.addColorStop(0.74, '#e39534'); lg.addColorStop(1, '#5d3f14');
  g.fillStyle = lg; g.fillRect(canCx - rx, bandY, canW, bandH);
  g.fillStyle = 'rgba(20,15,9,0.6)'; g.fillRect(canCx - rx, bandY, canW, 2); g.fillRect(canCx - rx, bandY + bandH - 2, canW, 2);
  g.fillStyle = '#1b130a'; g.font = F(Math.round(canH * 0.15), true); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('TINCAN', canCx, bandY + bandH / 2 + 1);
  g.restore();
  /* 高光与铆钉 */
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(canCx - rx * 0.62, bodyTop + ry * 0.5, rx * 0.12, bodyBot - bodyTop - ry);
  g.fillStyle = 'rgba(30,36,42,0.5)';
  for(const k of [-0.55, 0, 0.55]){ g.beginPath(); g.arc(canCx + k * rx, bodyBot - 4, 2, 0, Math.PI * 2); g.fill(); }
  /* 底缘 */
  g.strokeStyle = 'rgba(30,36,42,0.6)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(canCx, bodyBot, rx, ry, 0, Math.PI, 0, true); g.stroke();
  g.restore();

  /* --- 品牌标题 --- */
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let tz = 92; g.font = F(tz, true);
  while(tz > 54 && g.measureText('TINCAN').width > 430){ tz -= 2; g.font = F(tz, true); }
  g.fillStyle = goldGrad(56, 146); g.fillText('TINCAN', 64, 148);
  const tw = g.measureText('TINCAN').width;
  putFit(v481Tr(V481_TXT.cardBrandSub), 64 + tw + 26, 144, 260, 46, '#FFDFA8', 'left', true, 22);

  /* --- 模式标签 + 日期 --- */
  const pillTxt = String(sm.modeTag || '');
  g.font = F(27, true);
  let pw = Math.ceil(g.measureText(pillTxt).width) + 54;
  pw = Math.max(120, Math.min(560, pw));
  const px = 64, py = 168, ph = 46;
  rrect(px, py, pw, ph, ph / 2);
  g.fillStyle = 'rgba(240,169,80,0.16)'; g.fill();
  g.strokeStyle = 'rgba(240,169,80,0.72)'; g.lineWidth = 1.5; g.stroke();
  putFit(pillTxt, px + 27, py + 32, pw - 54, 27, '#FFDFA8', 'left', true, 15);
  putFit(v481DateDisp(sm.dateStr), px + pw + 20, py + 32, 240, 24, 'rgba(167,178,184,0.92)', 'left', false, 13);

  /* --- 分割线 --- */
  g.strokeStyle = 'rgba(240,169,80,0.36)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(64, 240); g.lineTo(1136, 240); g.stroke();
  g.save(); g.translate(600, 240); g.rotate(Math.PI / 4); g.fillStyle = '#F0A950'; g.fillRect(-4, -4, 8, 8); g.restore();

  /* --- 副标题 --- */
  putFit(String(sm.subtitle || ''), 64, 288, 1072, 28, 'rgba(228,224,216,0.95)', 'left', true, 15);

  /* --- 得分标签 + 大号分数 --- */
  g.fillStyle = '#F0A950'; g.fillRect(64, 318, 4, 22);
  putFit(v481Tr(V481_TXT.cardScoreLabel), 80, 337, 360, 21, 'rgba(167,178,184,0.92)', 'left', false, 12);
  const scoreStr = String(sm.scoreText == null ? '0' : sm.scoreText);
  let sz = 150;
  g.font = F(sz, true);
  while(sz > 52 && g.measureText(scoreStr).width > 520){ sz -= 4; g.font = F(sz, true); }
  g.save();
  g.shadowColor = 'rgba(240,169,80,0.42)'; g.shadowBlur = 24;
  g.fillStyle = goldGrad(350, 492); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(scoreStr, 60, 490);
  g.restore();

  /* --- 右侧明细行 --- */
  g.fillStyle = 'rgba(255,255,255,0.075)'; g.fillRect(602, 306, 1, 190);
  const lines = Array.isArray(sm.lines) ? sm.lines.slice(0, 5) : [];
  const n = lines.length;
  const firstY = (n <= 1) ? 412 : 332;
  const lh = (n <= 1) ? 0 : Math.min(42, (500 - firstY) / (n - 1));
  for(let i = 0; i < n; i++){
    const y = Math.round(firstY + i * lh);
    g.fillStyle = 'rgba(240,169,80,0.92)'; g.fillRect(628, y - 11, 6, 6);
    putFit(String(lines[i] == null ? '' : lines[i]), 650, y, 1136 - 650, 27, 'rgba(226,230,236,0.95)', 'left', false, 15);
  }

  /* --- 页脚 --- */
  g.strokeStyle = 'rgba(240,169,80,0.24)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(64, 524); g.lineTo(1136, 524); g.stroke();
  putFit(v481Tr(V481_TXT.cardFooter), 64, 574, 1072, 23, 'rgba(214,210,205,0.84)', 'left', false, 12);

  return c;
}

function v481ShareCardDataURL(){
  const c = v481BuildShareCard(v481RunSummary());
  return c.toDataURL('image/png');
}

/* 保存成绩卡 PNG：不改 S.mode / 分数 / 存档；任何失败降级为 toast */
function v481SaveShareCard(){
  let ok = false;
  let sm = null;
  try{ sm = v481RunSummary(); }catch(e){ sm = null; }
  try{
    const c = v481BuildShareCard(sm);
    const url = c.toDataURL('image/png');
    if(typeof url !== 'string' || url.indexOf('data:image/png') !== 0) throw new Error('v481: bad png data');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tincan-' + String((sm && sm.fileTag) || 'run') + '-' + String((sm && sm.dateStr) || '') + '-' + String((sm && sm.scoreVal) | 0) + '.png';
    a.style.display = 'none';
    let clicked = false;
    try{
      document.body.appendChild(a);
      a.click();
      clicked = true;
    }catch(e){ clicked = false; }
    try{ if(a.parentNode) a.parentNode.removeChild(a); }catch(e){}
    ok = clicked;
  }catch(e){ ok = false; }
  try{ if(typeof v46Toast === 'function') v46Toast(v481Tr(ok ? V481_TXT.cardSaved : V481_TXT.cardFail)); }catch(e){}
  return ok;
}

/* ---------- 结算屏右上角「成绩卡」chip ---------- */
function v481CardRect(){ return { x: W - 120, y: 12, w: 108, h: 28 }; }
function v481DrawOverCardBtn(){
  const r = v481CardRect();
  const T = (typeof ART !== 'undefined' && ART && ART.tok) ? ART.tok : {};
  const hv = (typeof touchMode !== 'undefined' && !touchMode) && inRect(mouse, r);
  if(typeof uiPanel === 'function' && typeof cnFit === 'function'){
    uiPanel(r.x, r.y, r.w, r.h, {
      fill: hv ? 'rgba(42,52,60,0.96)' : 'rgba(20,24,28,0.90)',
      main: hv, accent: T.primary || '#F0A950',
      border: hv ? (T.primaryHi || '#FFDFA8') : (T.border || '#3A4A52'),
      stripe: 0
    });
    cnFit(V481_TXT.cardBtn, r.x + r.w / 2, r.y + r.h / 2 + 5, 13, hv ? (T.primaryHi || '#FFDFA8') : 'rgba(214,210,205,0.90)', 'center', r.w - 12, 'bold');
    return;
  }
  ctx.save();
  ctx.fillStyle = hv ? 'rgba(42,52,60,0.96)' : 'rgba(20,24,28,0.90)'; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = hv ? '#FFDFA8' : '#3A4A52'; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  ctx.fillStyle = hv ? '#FFDFA8' : '#D6D2CD';
  ctx.font = 'bold 13px ' + ((typeof CJKFONT !== 'undefined') ? CJKFONT : 'sans-serif');
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(v481Tr(V481_TXT.cardBtn), r.x + r.w / 2, r.y + r.h / 2 + 5);
  ctx.restore();
}
function v481CardClick(p){
  if(typeof S === 'undefined' || !S || S.mode !== 'over') return false;
  if(!p || !inRect(p, v481CardRect())) return false;
  try{ if(typeof SFX !== 'undefined' && SFX && typeof SFX.ui === 'function') SFX.ui(); }catch(e){}
  v481SaveShareCard();
  return true;
}

/* ---------- 解锁进度 ---------- */
function v481ModeProgress(){
  const ach = function(id){
    try{
      if(typeof v46AchLoad === 'function'){
        const a = v46AchLoad();
        return !!(a && a.unlocked && a.unlocked[id]);
      }
    }catch(e){}
    return false;
  };
  const weeklyDone = ach('daily_done') ? 1 : 0;
  const rushDone = ach('boss_first') ? 1 : 0;
  const endlessDone = ach('wave_20') ? 1 : 0;
  let best = 0;
  try{
    if(typeof v46HistLoad === 'function'){
      for(const e of v46HistLoad()){ const w = e ? (e.wave | 0) : 0; if(w > best) best = w; }
    }
  }catch(e){}
  try{
    if(typeof S !== 'undefined' && S && S.mode !== 'title' && S.mode !== 'garage'){
      const w = S.wave | 0;
      if(w > best) best = w;
    }
  }catch(e){}
  try{
    if(typeof v48mEndlessLoad === 'function'){
      const d = v48mEndlessLoad();
      const b = (d && d.best) ? d.best : {};
      for(const k in b){ const w = b[k] ? (b[k].wave | 0) : 0; if(w > best) best = w; }
    }
  }catch(e){}
  if(endlessDone && best < 20) best = 20;   // 到达第 20 波已解锁：历史被挤出前 10 条也以 20 计
  return {
    weekly: { done: weeklyDone, need: 'daily_done' },
    rush: { done: rushDone, need: 'boss_first' },
    endless: { done: endlessDone, needWave: 20, bestWave: best }
  };
}
/* 模式面板底部两块文字：解锁进度（只列未解锁项）+ 玩法一句话 */
function v481ModesFooterLines(){
  const p = v481ModeProgress();
  const items = [];
  if(!p.weekly.done) items.push(v481Tr(V481_TXT.progWeekly));
  if(!p.rush.done) items.push(v481Tr(V481_TXT.progRush));
  if(!p.endless.done){
    let bw = p.endless.bestWave | 0;
    if(bw < 0) bw = 0;
    if(bw > p.endless.needWave) bw = p.endless.needWave;
    items.push(v481Fmt(V481_TXT.progEndless, { n: bw }));
  }
  const prog = items.length ? (v481Tr(V481_TXT.progHead) + ' · ' + items.join(' · ')) : v481Tr(V481_TXT.progAll);
  const help = v481Tr(V481_TXT.helpLine);
  return { prog: prog, help: help, allUnlocked: !items.length, items: items };
}
/* 由 56 的 v48DrawModal 在 5 行 rows 下方调用（L = v46PanelLayout() 同构） */
function v481DrawModesFooter(L){
  try{
    if(!L || typeof ctx === 'undefined') return;
    const col = 'rgba(150,158,168,0.85)';
    const x = L.px + 24;
    const maxW = Math.max(120, L.pw - 48);
    const top = L.py + 350, bottom = L.py + L.ph - 12;
    const avail = bottom - top;
    if(avail < 24){
      if(typeof v46PanelOverflow !== 'undefined') v46PanelOverflow = true;
      return;
    }
    const t = v481ModesFooterLines();
    const gap = 22;
    const y2 = Math.min(bottom, Math.round(top + avail / 2 + gap / 2 + 2));
    const y1 = y2 - gap;
    const draw = function(s, y, size){
      if(typeof cnFit === 'function'){
        cnFit(s, x, y, size, col, 'left', maxW);
        try{
          ctx.save(); ctx.font = '9px ' + ((typeof CJKFONT !== 'undefined') ? CJKFONT : 'sans-serif');
          if(ctx.measureText(s).width > maxW + 0.5 && typeof v46PanelOverflow !== 'undefined') v46PanelOverflow = true;
          ctx.restore();
        }catch(e){}
      } else {
        ctx.save(); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = size + 'px ' + ((typeof CJKFONT !== 'undefined') ? CJKFONT : 'sans-serif');
        ctx.fillText(s, x, y);
        ctx.restore();
      }
    };
    ctx.save();
    ctx.fillStyle = 'rgba(240,169,80,0.55)'; ctx.fillRect(x - 11, y1 - 10, 2, 22);
    ctx.restore();
    draw(t.prog, y1, 12);
    draw(t.help, y2, 11);
  }catch(e){}
}

/* ---------- 首用引导（标题界面一次性提示） ---------- */
function v481GuideTick(){
  try{
    if(typeof S === 'undefined' || !S || S.mode !== 'title') return;
    if(typeof v46Panel !== 'undefined' && v46Panel) return;
    if(typeof v48Modal !== 'undefined' && v48Modal) return;
    if(typeof paused !== 'undefined' && paused) return;
    if(typeof tutorialStep !== 'undefined' && tutorialStep >= 0) return;
    if(typeof S.t !== 'number' || !(S.t > 0.6)) return;
    if(typeof load !== 'function' || typeof store !== 'function' || typeof v46Toast !== 'function') return;
    let g = null;
    try{ g = JSON.parse(load('tincan.guide') || 'null'); }catch(e){ g = null; }
    if(g && typeof g === 'object' && g.modesTip) return;
    v46Toast(v481Tr(V481_TXT.modesTip));
    try{ const o = (g && typeof g === 'object') ? g : {}; o.v = 1; o.modesTip = 1; store('tincan.guide', JSON.stringify(o)); }catch(e){}   // v49.1：保留 camTip 等已有字段
  }catch(e){}
}

/* ---------- 测试钩子 ---------- */
window.__v481 = Object.assign(window.__v481 || {}, {
  summary: v481RunSummary,
  cardDataURL: v481ShareCardDataURL,
  cardRect: v481CardRect,
  saveCard: v481SaveShareCard,
  modeProgress: v481ModeProgress,
  guide: function(){ try{ return load('tincan.guide'); }catch(e){ return ''; } }
});
