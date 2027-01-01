/* ============================================================
   v46 线路 A：每日挑战 / 成就 / 战绩
   新增文案全部集中在 V46_TXT 与 V46_ACH 的 name/desc 字段，便于后续英文化抽取。
   新增 localStorage 键：tincan.daily / tincan.ach / tincan.history
   ============================================================ */
const V46_TXT = {
  daily: '每日挑战',
  todayBest: '今日最佳',
  ach: '成就',
  hist: '战绩',
  close: '关闭',
  achTitle: '成就',
  histTitle: '战绩',
  histEmpty: '暂无战绩，先去打一局吧',
  locked: '未解锁',
  unlockedAt: '解锁于 ',
  modeNormal: '普通',
  modeDaily: '每日',
  colDate: '日期',
  colMode: '模式',
  colWave: '波次',
  colScore: '分数',
  colKills: '击杀',
  colDiff: '难度',
  waveN: '第 {n} 波',
  overDailyTag: '每日挑战',
  overDailyBest: '今日最佳 {n}',
  overDailyNew: '今日新纪录',
  overDailyBtn1: '重开今日挑战',
  overDailyBtn2: '返回标题',
  overDailyHint: '每日挑战每天 0 点刷新 · 固定普通难度',
  toastPrefix: '成就解锁 · ',
  /* v46.1 加固包新增文案（英文见内联 EN 词典同名键） */
  overDailyWeek: '近 7 日最佳 {n}',
  copyBtn: '复制成绩',
  copyOk: '已复制成绩文案',
  copyFail: '复制失败，请手动记录分数',
  copyShare: 'TINCAN 每日挑战 {date} · 第 {wave} 波 · 得分 {score} · 今日最佳 {best} · {url}'
};
const V46_ACH = [
  { id:'first_clear',      name:'首战告捷', desc:'首次清空一整波敌人' },
  { id:'no_revive_wave5',  name:'铁壁新兵', desc:'不使用复活，到达第 5 波' },
  { id:'wave_10',          name:'十波老兵', desc:'到达第 10 波' },
  { id:'boss_first',       name:'要塞克星', desc:'首次击败 BOSS' },
  { id:'kills_100',        name:'百人斩',   desc:'累计击杀 100 个敌人' },
  { id:'score_5000',       name:'火力全开', desc:'单局得分达到 5000' },
  { id:'cards_5',          name:'改装大师', desc:'单局收集 5 张升级卡' },
  { id:'daily_done',       name:'每日一练', desc:'完成一次每日挑战' },
  { id:'wave_20',          name:'二十连捷', desc:'到达第 20 波' },
  // v47 元进度线：成就 9→11（面板自动 n/11）
  { id:'asc_first',        name:'初燃',     desc:'以 Heat 1 或更高击败任意要塞 BOSS' },
  { id:'asc_melt',         name:'熔毁行者', desc:'以 Heat 10 击败第 20 波要塞 BOSS' }
];
const V46_DAILY_KEY = 'tincan.daily';
const V46_ACH_KEY = 'tincan.ach';
const V46_HIST_KEY = 'tincan.history';
const V46_HIST_MAX = 10;
const V46_DAILY_HIST_KEY = 'tincan.daily.hist';   // v46.1：每日挑战往期记录（最多 7 天）
const V46_DAILY_HIST_MAX = 7;
const V46_SITE_URL = 'https://blueskyfpnd.github.io/TINCAN/';
let v46Panel = null;             // 'ach' | 'hist' | null（标题界面上的浮层面板）
let v46PanelOverflow = false;    // 绘制自检：列表是否溢出面板（QA 用）
let v46DateOverride = '';        // 测试注入用 YYYYMMDD；空串 = 真实本地日期
let v46Toasts = [];              // 成就解锁轻提示 {text, t0, until}
let v46RunSeq = 0;               // 单局内部序号（避免「继续第 N 波」重复记战绩）
const v46Session = Date.now().toString(36) + '-' + Math.floor(Math.random() * 1679616).toString(36);   // 跨刷新唯一前缀（不用 grnd，不影响游戏随机流）

function v46Fmt(s, n){ return String(tr(s)).replace('{n}', String(n)); }
function v46Pad2(n){ return (n<10 ? '0' : '') + n; }
function v46DateStr(){
  if(v46DateOverride) return v46DateOverride;
  const d = new Date();
  return '' + d.getFullYear() + v46Pad2(d.getMonth()+1) + v46Pad2(d.getDate());
}
function v46DateSeed(){ const n = parseInt(v46DateStr(), 10); return (isFinite(n) ? n : 0) >>> 0; }
function v46TimeStr(ts){
  const d = new Date(ts);
  return v46Pad2(d.getMonth()+1) + '-' + v46Pad2(d.getDate()) + ' ' + v46Pad2(d.getHours()) + ':' + v46Pad2(d.getMinutes());
}

/* ---------- 每日挑战存档 tincan.daily：{date:'YYYYMMDD', best, runs, lastScore}
   v46.1：跨日时先把旧记录归档进 tincan.daily.hist（最多 7 条），再重置今日 ---------- */
function v46DailyHistLoad(){
  let a = null;
  try{ a = JSON.parse(load(V46_DAILY_HIST_KEY) || 'null'); }catch(e){ a = null; }
  if(!Array.isArray(a)) return [];                     // v46.0.0 旧档无此键 → 按空数组处理
  const out = [];
  for(const x of a){
    if(!x || typeof x !== 'object' || typeof x.date !== 'string' || !/^\d{8}$/.test(x.date)) continue;
    out.push({ date: x.date, best: parseInt(x.best, 10) || 0, runs: parseInt(x.runs, 10) || 0, lastScore: parseInt(x.lastScore, 10) || 0 });
  }
  return out.slice(-V46_DAILY_HIST_MAX);
}
function v46DailyHistSave(a){ store(V46_DAILY_HIST_KEY, JSON.stringify(a.slice(-V46_DAILY_HIST_MAX))); }
function v46DailyArchive(d){
  // 把旧的一天写入历史：runs>0 或 best>0 才记；同日去重（新值覆盖）；按日期升序、只留最近 7 条
  const runs = parseInt(d && d.runs, 10) || 0, best = parseInt(d && d.best, 10) || 0;
  let hist = v46DailyHistLoad().filter(function(x){ return x.date !== d.date; });
  if(runs > 0 || best > 0){
    hist.push({ date: d.date, best: best, runs: runs, lastScore: parseInt(d.lastScore, 10) || 0 });
    hist.sort(function(x, y){ return x.date < y.date ? -1 : (x.date > y.date ? 1 : 0); });
    hist = hist.slice(-V46_DAILY_HIST_MAX);
  }
  v46DailyHistSave(hist);
  return hist;
}
function v46DailyWeekBest(db){
  // 近 7 日最佳 = 今日最佳 ∪ 历史 7 天里的 best
  let b = (db && db.best) || 0;
  for(const h of v46DailyHistLoad()) if((h.best | 0) > b) b = h.best | 0;
  return b;
}
function v46DailyLoad(){
  const today = v46DateStr();
  let d = null;
  try{ d = JSON.parse(load(V46_DAILY_KEY) || 'null'); }catch(e){ d = null; }
  const ok = !!(d && typeof d === 'object' && d.date === today);
  if(ok){
    return { date: today, best: parseInt(d.best, 10) || 0, runs: parseInt(d.runs, 10) || 0, lastScore: parseInt(d.lastScore, 10) || 0 };
  }
  // 跨日：旧日期数据不沿用为今日最佳 —— 先归档旧的一天（有合法 date 且与今日不同），再重置今日空档
  if(d && typeof d === 'object' && typeof d.date === 'string' && d.date !== today) v46DailyArchive(d);
  const out = { date: today, best: 0, runs: 0, lastScore: 0 };
  store(V46_DAILY_KEY, JSON.stringify(out));
  return out;
}
function v46DailySave(d){
  store(V46_DAILY_KEY, JSON.stringify({ date:d.date, best:d.best|0, runs:d.runs|0, lastScore:d.lastScore|0 }));
}
function v46DailyCommit(score){
  const d = v46DailyLoad();
  d.runs += 1; d.lastScore = score; if(score > d.best) d.best = score;
  v46DailySave(d);
  return d;
}

/* ---------- 成就存档 tincan.ach：{unlocked:{id:ts}, kills:累计击杀} ---------- */
function v46AchLoad(){
  let d = null;
  try{ d = JSON.parse(load(V46_ACH_KEY) || 'null'); }catch(e){ d = null; }
  if(!d || typeof d !== 'object' || Array.isArray(d)) d = {};
  if(!d.unlocked || typeof d.unlocked !== 'object' || Array.isArray(d.unlocked)) d.unlocked = {};
  if(typeof d.kills !== 'number' || !isFinite(d.kills) || d.kills < 0) d.kills = 0;
  return { unlocked: d.unlocked, kills: d.kills };
}
function v46AchSave(d){ store(V46_ACH_KEY, JSON.stringify(d)); }
function v46Toast(text){
  const now = Date.now();
  v46Toasts.push({ text: text, t0: now, until: now + 2800 });
  if(v46Toasts.length > 4) v46Toasts.splice(0, v46Toasts.length - 4);
}
function v46AchUnlock(id){
  let def = null;
  for(const a of V46_ACH) if(a.id === id){ def = a; break; }
  if(!def) return false;
  const d = v46AchLoad();
  if(d.unlocked[id]) return false;                      // 重复达成：不再解锁、不再提示
  d.unlocked[id] = Date.now();
  v46AchSave(d);
  v46Toast(tr(V46_TXT.toastPrefix) + tr(def.name));
  v47MetaOnAch(id);                  // v47：成就 → 钢铁徽章（幂等台账；迁移不弹）
  return true;
}
function v46KillsAdd(n){
  const d = v46AchLoad();
  d.kills += (n|0);
  v46AchSave(d);
  if(d.kills >= 100) v46AchUnlock('kills_100');
}
function v46CheckAch(){
  if(!S || S.mode === 'title' || S.mode === 'garage') return;
  if(!S._usedRevive && S.wave >= 5) v46AchUnlock('no_revive_wave5');
  if(S.wave >= 10) v46AchUnlock('wave_10');
  if(S.wave >= 20) v46AchUnlock('wave_20');
  if(S.score >= 5000) v46AchUnlock('score_5000');
  if((S.runCards || 0) >= 5) v46AchUnlock('cards_5');
}

/* ---------- 战绩存档 tincan.history：[{ts,date,run,mode,wave,score,kills,diff}] 最多 10 条 ---------- */
function v46HistLoad(){
  let a = null;
  try{ a = JSON.parse(load(V46_HIST_KEY) || 'null'); }catch(e){ a = null; }
  if(!Array.isArray(a)) return [];
  return a.filter(x => x && typeof x === 'object').slice(-V46_HIST_MAX);
}
function v46HistSave(a){ store(V46_HIST_KEY, JSON.stringify(a.slice(-V46_HIST_MAX))); }
function v46HistPut(wasDaily){
  const a = v46HistLoad();
  const now = Date.now();
  const mkey = wasDaily ? 'daily' : (S.kind==='weekly' ? 'weekly' : (S.kind==='endless' ? 'endless' : (S.kind==='bossrush' ? 'rush' : 'normal')));   // v48：战绩 mode 值新增 weekly/endless/rush
  const entry = { ts: now, date: v46TimeStr(now), run: S._runId || 0, mode: mkey,
                  wave: S.wave|0, score: S.score|0, kills: S.kills|0, diff: OPT.diff|0, heat: wasDaily ? 0 : (S.heat|0) };
  if(wasDaily && S.dailyReplay) entry.replay = 1;   // v48：回放局战绩条目带 replay:1（mode 仍 daily，列表仍显示「每日」）
  let idx = -1;
  for(let i=a.length-1;i>=0;i--){ if(entry.run && a[i].run === entry.run){ idx = i; break; } }
  if(idx >= 0){ entry.ts = a[idx].ts; entry.date = a[idx].date || v46TimeStr(entry.ts); a[idx] = entry; }  // 同一局续玩后再次结束：原地更新，不重复追加
  else a.push(entry);
  v46HistSave(a);
}
function v46OnRunOver(wasDaily){
  if(S.kind==='weekly' || S.kind==='endless' || S.kind==='bossrush' || S.kind==='custom'){ v48OnRunOverAlt(); return; }   // v48：周常/无尽/连战结算分支（记录写入/战绩/mode='over'）；v49：自定义挑战
  const first = !S._runRecorded;
  S._runRecorded = true;
  v46HistPut(wasDaily);
  if(wasDaily && S.dailyReplay){                       // v48：每日回放局 —— 只写 daily2.replay/prev/bestWave + 战绩（replay:1）；不碰每日档/连续/周目标/每日徽章/daily_done
    if(first && typeof v48Daily2OnReplay === 'function') v48Daily2OnReplay(S.dailyDate || v46DateStr(), S.score|0, S.wave|0);
    S._newBest = false;
    v46CheckAch();
    v47MetaOnRunOver();
    return;
  }
  if(wasDaily){
    const prev = v46DailyLoad();
    let d = prev;
    if(first){
      d = v46DailyCommit(S.score);                     // 每日挑战结算：runs+1、lastScore、best 取最大
    } else {
      d.lastScore = S.score; if(S.score > d.best) d.best = S.score; v46DailySave(d);
    }
    S._newBest = S.score > prev.best;                  // 今日新纪录（区别于普通模式总最佳）
    v46AchUnlock('daily_done');
    if(first){
      v47MetaOnDaily(d.date);                          // v47：每日首局结算 +5 徽章（按日期幂等；0 分也算）
      if(typeof v48Daily2OnCommit === 'function') v48Daily2OnCommit(d.date, S.score|0, S.wave|0);   // v48：连续天数 / 周目标 / 里程碑徽章
    }
  }
  v46CheckAch();
  if(S.kind==='normal' || S.kind==='daily' || S.kind==='endless') v47MetaOnRunOver();   // v47：到达第 30 / 50 波里程碑徽章（v48：周常/连战不发）
}
/* 离开每日挑战：恢复玩家原难度与普通模式随机流 */
function v46ExitDaily(){
  if(!S.isDaily) return;
  S.isDaily = false;
  S.dailyReplay = false; S.mods = [];                  // v48：离开每日局清回放标记与每日词缀
  if(typeof S._dailyPrevDiff === 'number'){ OPT.diff = S._dailyPrevDiff; S._dailyPrevDiff = null; }
  grndRestore();
}

/* ---------- v46.1：每日结算布局（重开今日挑战 / 复制成绩 / 返回标题 三按钮，不挤压提示行） ---------- */
function v46OverDailyLayout(){
  const w = Math.min(340, W - 120);
  const h = clamp(Math.round(H * 0.088), 30, 56);
  const gap = Math.round(H * 0.014);
  const y0 = Math.round(H * 0.578);
  const x = (W - w) / 2;
  const mk = function(i, key){ return { key:key, x:x, y: y0 + i * (h + gap), w:w, h:h }; };
  return { reset: mk(0, 'reset'), copy: mk(1, 'copy'), home: mk(2, 'home'),
           titleY: Math.round(H * 0.33), scoreY: Math.round(H * 0.452), divY: Math.round(H * 0.472),
           tagY: Math.round(H * 0.512), newY: Math.round(H * 0.545),
           hintY: Math.min(H - 8, y0 + 3 * h + 2 * gap + Math.round(H * 0.05)) };
}
/* v46.1：复制成绩文案（中/英走 tr 词典；占位符 {date}{wave}{score}{best}{url}） */
function v46ShareText(){
  const db = v46DailyLoad();
  return tr(V46_TXT.copyShare)
    .replace('{date}', String(S.dailyDate || v46DateStr()))
    .replace('{wave}', String(S.wave | 0))
    .replace('{score}', String(S.score | 0))
    .replace('{best}', String(db.best | 0))
    .replace('{url}', V46_SITE_URL);
}
/* v46.1：旧式复制兜底 —— 隐藏 textarea + execCommand('copy')（clipboard API 不可用/被拒时） */
function v46LegacyCopy(text){
  let ta = null;
  try{
    ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    try{ ta.setSelectionRange(0, ta.value.length); }catch(e){}
    const ok = document.execCommand('copy');
    return !!ok;
  }catch(e){ return false; }
  finally{ if(ta && ta.parentNode) ta.parentNode.removeChild(ta); }
}
/* v46.1：复制成绩 —— navigator.clipboard.writeText 优先，失败走 execCommand 兜底，最终失败弹提示 */
function v46CopyResult(){
  const text = (typeof v48ShareText === 'function') ? v48ShareText() : v46ShareText();   // v48：每日新模板（含词缀/挑战码）；v46ShareText 保留旧模板
  const done = function(ok){ v46Toast(ok ? tr(V46_TXT.copyOk) : tr(V46_TXT.copyFail)); };
  try{
    if(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'){
      navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ done(v46LegacyCopy(text)); });
      return;
    }
  }catch(e){}
  done(v46LegacyCopy(text));
}

/* ---------- 标题：每日挑战按钮（主按钮 + 今日最佳小字） ---------- */
function drawTitleDailyBtn(r){
  const hover = !touchMode && inRect(mouse, r), down = hover && mouse.down;
  const db = v46DailyLoad();
  ctx.save();
  ctx.translate(0, down ? 1 : 0);
  uiPanel(r.x, r.y, r.w, r.h, { fill: hover ? 'rgba(240,169,80,0.28)' : 'rgba(240,169,80,0.15)', main: true, accent: ART.tok.primary });
  uiPrimaryLines(r.x, r.y, r.w, r.h, hover);
  const fs = Math.min(22, Math.round(r.h * 0.46));
  cnFit(V46_TXT.daily, r.x + r.w/2, r.y + Math.round(r.h * 0.48), fs, ART.tok.primaryHi || '#FFDFA8', 'center', r.w - 16, 'bold');
  const fs2 = clamp(Math.round(r.h * 0.26), 9, 12);
  cnFit(tr(V46_TXT.todayBest) + ' ' + db.best, r.x + r.w/2, r.y + r.h - Math.round(fs2 * 0.5), fs2, 'rgba(255,222,172,0.84)', 'center', r.w - 14, 'bold');
  ctx.restore();
}

/* ---------- 成就解锁轻提示：左上 HUD 下方逐条堆叠，不挡中央预警/横幅，不打断操作 ---------- */
function drawV46Toasts(){
  const now = Date.now();
  for(let i=v46Toasts.length-1;i>=0;i--){ if(now >= v46Toasts[i].until) v46Toasts.splice(i,1); }
  if(!v46Toasts.length) return;
  const T = ART.tok;
  ctx.save();
  let y = (hintNow ? 110 : 62);   // 提示条显示时下移 toast，避免重叠
  for(const t of v46Toasts){
    const age = now - t.t0, left = t.until - now;
    const a = clamp(Math.min(age/160, left/320), 0, 1);
    if(a > 0.01){
      ctx.globalAlpha = a;
      const fs = 14;
      ctx.font = 'bold ' + Math.round(fs * (OPT.ui || 1)) + 'px ' + CJKFONT;
      const tw = ctx.measureText(t.text).width;
      const w = Math.min(W - 20, Math.ceil(tw) + 38), h = 26;
      uiPanel(10, y, w, h, { fill: 'rgba(10,16,20,0.94)', main: true, accent: T.accent || '#74CFC6', border: T.accent || '#74CFC6' });
      cnFit(t.text, 23, y + 18, fs, T.primaryHi || '#FFDFA8', 'left', w - 26, 'bold');
      y += h + 6;
    }
  }
  ctx.restore();
}

/* ---------- 成就 / 战绩面板（标题界面浮层，可关闭） ---------- */
function v46PanelLayout(){
  const pw = Math.max(300, Math.min(820, W - 24));
  const ph = Math.max(240, Math.min(H - 20, 560));
  const px = Math.round((W - pw) / 2), py = Math.round((H - ph) / 2);
  return { px:px, py:py, pw:pw, ph:ph, close:{ x:px + pw - 92, y:py + 12, w: 76, h: 28 } };
}
function clickV46Panel(p){
  const L = v46PanelLayout();
  if(inRect(p, L.close) || !inRect(p, { x:L.px, y:L.py, w:L.pw, h:L.ph })){ v46Panel = null; SFX.ui(); return; }
  if(v46Panel === 'ach'){
    for(const t of v47PanelTabRects(L)){
      if(inRect(p, t)){ if(v47PanelTab !== t.key){ v47PanelTab = t.key; v47ArmoryMsg = ''; } SFX.ui(); return; }
    }
    if(v47PanelTab === 'daily' && v48ClickDailyTab(p)) return;   // v48：每日 tab（复制挑战码 / 输入挑战码…）
    if(v47PanelTab === 'armory' && v47ClickArmory(p)) return;
  }
}
function drawV46Panel(){
  const T = ART.tok;
  const L = v46PanelLayout();
  const kind = v46Panel;
  v46PanelOverflow = false;
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,11,0.80)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  uiPanel(L.px, L.py, L.pw, L.ph, { fill: 'rgba(12,16,20,0.985)', main: true, accent: T.accent || '#74CFC6', border: T.border || '#3A4A52' });
  if(kind === 'ach'){
    // v47：成就面板顶部加两个 tab 芯片（成就 / 军械库）；列表从 py+74 起（原 py+48 下移 26）
    const arm = (v47PanelTab === 'armory');
    const dly = (v47PanelTab === 'daily');               // v48：第三 tab「每日」
    let data = null, total = 0, got = 0;
    if(dly){
      // 每日 tab：标题行（DAILY + 今日挑战码/复制）由 v48DrawDailyTab(L) 绘制
    } else if(arm){
      txt('ARMORY', L.px + 24, L.py + 33, 18, T.primaryHi || '#FFDFA8');
      cnFit('◆ ' + (META.badges|0), L.px + L.pw - 104, L.py + 32, 14, T.primaryHi || '#FFDFA8', 'right', 200);
    } else {
      data = v46AchLoad();
      total = V46_ACH.length;
      for(const a of V46_ACH) if(data.unlocked[a.id]) got++;
      txt('ACHIEVEMENTS', L.px + 24, L.py + 33, 18, T.primaryHi || '#FFDFA8');
      cnFit(tr(V46_TXT.achTitle) + ' ' + got + '/' + total, L.px + L.pw - 104, L.py + 32, 14, T.muted || '#A7B2B8', 'right', 200);
    }
    v47DrawPanelTabs(L, dly ? 'daily' : (arm ? 'armory' : 'ach'));
    const x0 = L.px + 20, y0 = L.py + 74, lw = L.pw - 40, lh = L.ph - 74 - 14;
    if(dly){
      v48DrawDailyTab(L);
    } else if(arm){
      v47DrawArmory(L);
      v47DrawArmoryMsg(L);
    } else {
    const cols = (W >= 700 && lw >= 560) ? 2 : 1;
    const rows = Math.ceil(total / cols);
    const rowH = lh / rows;
    const colW = (lw - (cols - 1) * 12) / cols;
    for(let i=0;i<total;i++){
      const a = V46_ACH[i], ts = data.unlocked[a.id] || 0, on = !!ts;
      const col = Math.floor(i / rows), row = i % rows;
      const x = x0 + col * (colW + 12), y = y0 + row * rowH;
      if(x + colW > L.px + L.pw - 6 || y + rowH > L.py + L.ph - 2) v46PanelOverflow = true;
      ctx.fillStyle = on ? 'rgba(255,214,158,0.075)' : 'rgba(14,18,24,0.55)';
      ctx.fillRect(x, y + 2, colW, rowH - 4);
      ctx.fillStyle = on ? (T.accent || '#74CFC6') : 'rgba(88,98,108,0.55)';
      ctx.fillRect(x, y + 2, 3, rowH - 4);
      cn(on ? '✓' : '○', x + 22, y + rowH * 0.5 + 5, 15, on ? (T.accent || '#74CFC6') : 'rgba(126,136,148,0.75)', 'center', 'bold');
      const nameFs = clamp(Math.round(rowH * 0.28), 12, 17);
      cnFit(a.name, x + 38, y + rowH * 0.42, nameFs, on ? (T.primaryHi || '#FFDFA8') : 'rgba(176,182,190,0.86)', 'left', colW - 150, 'bold');
      cnFit(on ? (tr(V46_TXT.unlockedAt) + v46TimeStr(ts)) : V46_TXT.locked, x + colW - 10, y + rowH * 0.42, 10, on ? 'rgba(255,218,164,0.78)' : 'rgba(132,140,152,0.62)', 'right', 108);
      cnFit(a.desc, x + 38, y + rowH * 0.78, clamp(Math.round(rowH * 0.24), 10, 13), on ? 'rgba(228,224,216,0.9)' : 'rgba(152,158,168,0.66)', 'left', colW - 50);
    }
    }
  } else if(kind === 'hist'){
    const rows = v46HistLoad().slice().reverse();
    txt('BATTLE LOG', L.px + 24, L.py + 33, 18, T.primaryHi || '#FFDFA8');
    cnFit(tr(V46_TXT.histTitle) + ' ' + rows.length + '/' + V46_HIST_MAX, L.px + L.pw - 104, L.py + 32, 14, T.muted || '#A7B2B8', 'right', 200);
    const x0 = L.px + 22, lw = L.pw - 44;
    const listTop = L.py + 52, listH = L.ph - 52 - 14;
    if(!rows.length){
      cnFit(V46_TXT.histEmpty, L.px + L.pw / 2, L.py + L.ph * 0.52, 18, 'rgba(190,184,210,0.75)', 'center', L.pw - 60);
    } else {
      const defs = [   // v47：diff 列加宽到 .24，内联显示「基础档 · H{heat}」（不加列；旧条目 heat 缺省=0 不显示 H）
        { k:'date',  f:0.22, label:V46_TXT.colDate },
        { k:'mode',  f:0.11, label:V46_TXT.colMode },
        { k:'wave',  f:0.14, label:V46_TXT.colWave },
        { k:'score', f:0.17, label:V46_TXT.colScore },
        { k:'kills', f:0.12, label:V46_TXT.colKills },
        { k:'diff',  f:0.24, label:V46_TXT.colDiff }
      ];
      let cx = x0;
      const xs = [];
      for(const d of defs){ xs.push({ x:cx, w:lw * d.f, label:d.label, k:d.k }); cx += lw * d.f; }
      const rowH = Math.min(46, (listH - 22) / rows.length);
      for(const c of xs) cnFit(c.label, c.x + 6, listTop + 12, 12, 'rgba(160,152,190,0.85)', 'left', c.w - 12);
      ctx.fillStyle = 'rgba(120,130,140,0.28)'; ctx.fillRect(x0, listTop + 18, lw, 1);
      let y = listTop + 20;
      for(let r=0;r<rows.length;r++){
        const e = rows[r];
        if(y + rowH > L.py + L.ph - 3) v46PanelOverflow = true;
        if(r % 2 === 0){ ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(x0, y, lw, rowH - 2); }
        if(r === 0){ ctx.fillStyle = T.accent || '#74CFC6'; ctx.fillRect(x0, y + 2, 3, rowH - 6); }
        const fs = clamp(Math.round(rowH * 0.36), 11, 15);
        const by = y + rowH * 0.5 + fs * 0.35;
        const isDaily = (e.mode === 'daily' || e.mode === 'weekly' || e.mode === 'endless' || e.mode === 'rush');   // v48：alt 模式行同样高亮
        const eMode = e.mode || 'normal';
        const diffDef = DIFF[e.diff | 0] || DIFF[1];
        const vals = {
          date: String(e.date || v46TimeStr(e.ts || Date.now())),
          mode: eMode === 'daily' ? V46_TXT.modeDaily : (eMode === 'weekly' ? V48M_TXT.modeWeekly : (eMode === 'endless' ? V48M_TXT.modeEndless : (eMode === 'rush' ? V48M_TXT.modeRush : V46_TXT.modeNormal))),
          wave: v46Fmt(V46_TXT.waveN, e.wave | 0),
          score: String(e.score | 0),
          kills: String(e.kills | 0),
          diff: (e.heat > 0) ? (tr(diffDef.n) + ' · H' + (e.heat|0)) : diffDef.n
        };
        for(const c of xs){
          const col = c.k === 'mode' ? (isDaily ? (T.accent || '#74CFC6') : 'rgba(214,210,205,0.9)')
                    : (c.k === 'score' ? (T.primaryHi || '#FFDFA8') : 'rgba(214,210,206,0.9)');
          cnFit(vals[c.k], c.x + 6, by, fs, col, 'left', c.w - 12, c.k === 'score' ? 'bold' : '');
        }
        y += rowH;
      }
    }
  }
  uiBtn(L.close, V46_TXT.close, { fs: 14 });
}

/* v46 测试/调试钩子（QA 自动化用；setDate 为日期注入，其余为只读查询） */
window.__v46 = {
  ver: VER,
  date: function(){ return v46DateStr(); },
  setDate: function(s){ v46DateOverride = (typeof s === 'string' && /^\d{8}$/.test(s)) ? s : ''; return v46DateStr(); },
  seed: function(){ return v46DateSeed(); },
  daily: function(){ return v46DailyLoad(); },
  dailyHist: function(){ return v46DailyHistLoad(); },
  dailyWeekBest: function(){ return v46DailyWeekBest(v46DailyLoad()); },
  shareText: function(){ return v46ShareText(); },
  ach: function(){ return v46AchLoad(); },
  hist: function(){ return v46HistLoad(); },
  state: function(){ return { mode:S.mode, wave:S.wave, score:S.score, kills:S.kills, best:S.best, isDaily:!!S.isDaily,
    dailySeed:S.dailySeed||0, dailyDate:S.dailyDate||'', diff:OPT.diff|0, panel:v46Panel, runRecorded:!!S._runRecorded,
    runCards:S.runCards||0, tutorialStep:tutorialStep, tutActive: !!TUT.active, heat:S.heat|0 }; },   // v47：state() 增 heat（本局 Heat 快照）
  panel: function(){ return v46Panel; },
  closePanel: function(){ v46Panel = null; },
  rect: function(k){ const B = titleBtns(); const r = B[k]; return r ? { x:r.x, y:r.y, w:r.w, h:r.h } : null; },
  panelRect: function(){ const L = v46PanelLayout(); return { px:L.px, py:L.py, pw:L.pw, ph:L.ph, close:L.close }; },
  overflow: function(){ return v46PanelOverflow; },
  toasts: function(){ return v46Toasts.map(function(t){ return t.text; }); }
};
