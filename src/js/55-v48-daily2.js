/* ============================================================
   v48 · 每日挑战 2.0（55-v48-daily2.js）
   挑战码 TINCAN-YYYYMMDD-XXXX / 每日词缀（6 条 D 级）/ 连续天数 · 周目标 · 徽章扩展 /
   7 日曲线 + 成就面板第三 tab「每日」/ 挑战码 HTML 输入浮层 / 回放结算 / 分享文案
   唯一新存档键：tincan.daily2；战绩条目新增可选 replay:1（tincan.history）
   说明：对 modes 线符号（V48_MODS / v48Mod / v48ApplyStartMods）一律做存在性防护；
        文案常量用本模块私有名 V48D_TXT / EN_V48D，避免与 56 的 V48_TXT 撞名。
   ============================================================ */
const V48_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';   // Crockford Base32：无 I L O U
const V48_CODE_MAX_AGE_DAYS = 7;                                 // 回放窗口（与 tincan.daily.hist 对齐）
const V48_DAILY_MODS = ['elite_watch','altar_plus','heavy_shells','light_treads','iron_skin','no_dash'];
const V48_DAILY2_KEY = 'tincan.daily2';
const V48_DAILY2_MAP_MAX = 7;
/* 词缀名/规则兜底（V48_MODS 未并入时用；并入后优先取 V48_MODS[id].n / .d，经 tr() 翻译） */
const V48_AFFIX_FALLBACK = {
  elite_watch:'精英值守', altar_plus:'祭坛加码', heavy_shells:'重弹',
  light_treads:'轻履', iron_skin:'薄甲', no_dash:'重履'
};
const V48_AFFIX_DESC = {
  elite_watch:'每 6 个常规敌人必有 1 个带词缀（轮换）',
  altar_plus:'祭坛奖励的额外抽卡 1→2 次',
  heavy_shells:'弹速 ×0.78 · 射击间隔 ×0.83 · 伤害 +1',
  light_treads:'移速 ×1.15 · 冲刺冷却 ×0.60 · 无敌 −0.3s',
  iron_skin:'生命上限固定 2；开局复活 +1；每清一波 +150 分',
  no_dash:'禁用冲刺；移速 ×1.25；受伤无敌 +0.4s'
};
const V48D_TXT = {
  dailyTab: '每日',
  todayCode: '今日挑战码',
  copy: '复制',
  tabHint: '挑战码只编码日期：同码 = 同种子同规则',
  affixLabel: '词缀',
  runsN: '次数 {n}',
  streakN: '连续 {n} 天（最佳 {b}）',
  weekN: '本周 {a}/3 天',
  streakBroken: '已断 · 今日完成重新计 1',
  replayBest: '该日回放最佳：{date} · {score}（第 {wave} 波）',
  replayNone: '该日回放最佳：暂无回放记录',
  codeInputBtn: '输入挑战码…',
  codeTitle: '输入挑战码',
  codeSub: '每日码回放最近 7 天 · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX',
  codeHint: '每日码 TINCAN-YYYYMMDD-XXXX · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX',
  codeOkBtn: '确认',
  codeCancelBtn: '取消',
  codeEmpty: '请输入挑战码',
  codeErrFormat: '挑战码格式不正确',
  codeErrDate: '挑战码里的日期不存在',
  codeErrChecksum: '挑战码校验失败，请核对',
  codeErrFuture: '不能挑战未来的日期',
  codeErrExpired: '挑战码已过期（仅可回放最近 7 天）',
  shareToday: 'TINCAN 每日挑战 {date} · 第 {wave} 波 · 得分 {score} · 今日最佳 {best} · 词缀 {affix} · 挑战码 {code} · {url}',
  shareReplay: 'TINCAN 每日回放 {date} · 第 {wave} 波 · 得分 {score} · 本机该日最佳 {best} · 词缀 {affix} · 挑战码 {code} · {url}',
  overCode: '挑战码',
  overAffix: '词缀',
  ghostLast: '上次 {score}（{delta}）',
  ghostBestWave: '该日最佳到达 第 {wave} 波',
  overReplayTag: '每日回放 {date} · 本机该日最佳 {best}',
  overReplayBtn1: '重试本日回放',
  overReplayHint: '回放不写入每日记录与连续天数 · 仅记录回放最佳',
  streak3Toast: '连续 3 天 · 徽章 +{n}',
  streak7Toast: '连续 7 天 · 徽章 +{n}',
  streak14Toast: '连续 14 天 · 徽章 +{n}',
  weekGoalToast: '本周目标 3/3 天 · 徽章 +{n}',
  hudMod: '词缀 {m}'
};
/* 两线各自在模块顶层 var 声明（var 允许重复声明；56 再初始化为同值，加载期无副作用） */
var v48Modal = '';
var v48CodeInputOpen = false;
let v48CodeErr = '';
let v48CodePtrT = 0;

/* ---------- 挑战码：哈希 / 校验 / 生成 ---------- */
function v48CodeHash(date8){
  let h = 0x811C9DC5;
  const s = 'TINCAN-DAILY2|' + String(date8 == null ? '' : date8);
  for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function v48CodeChk(date8){
  const h = v48CodeHash(date8);
  let o = '';
  for(let i=0;i<4;i++) o += V48_CODE_ALPHABET[(h >>> (i * 5)) & 31];
  return o;
}
function v48CodeMake(date8){ return 'TINCAN-' + String(date8) + '-' + v48CodeChk(date8); }
function v48DailyAffix(date8){
  return V48_DAILY_MODS[v48CodeHash(String(date8) + '|affix') % V48_DAILY_MODS.length];
}
function v48ParseYmd(s){
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(String(s == null ? '' : s));
  if(!m) return null;
  return { y: +m[1], m: +m[2], d: +m[3] };
}
/* 两个 YYYYMMDD 之间相差的天数（b − a）；正午 12:00 本地构造避开夏令时边界；非法输入 → NaN */
function v48DayDiff(a, b){
  const pa = v48ParseYmd(a), pb = v48ParseYmd(b);
  if(!pa || !pb) return NaN;
  const da = new Date(pa.y, pa.m - 1, pa.d, 12, 0, 0).getTime();
  const db = new Date(pb.y, pb.m - 1, pb.d, 12, 0, 0).getTime();
  return Math.round((db - da) / 864e5);
}
/* ISO 周 'YYYY-Www'（周四规则；2026-12-28 → 2026-W53，2027-01-04 → 2027-W01） */
function v48IsoWeek(date8){
  const p = v48ParseYmd(date8);
  if(!p) return '';
  const d = new Date(Date.UTC(p.y, p.m - 1, p.d));
  if(isNaN(d.getTime())) return '';
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const y = d.getUTCFullYear();
  const y0 = Date.UTC(y, 0, 1);
  const week = Math.ceil((((d.getTime() - y0) / 864e5) + 1) / 7);
  return y + '-W' + (week < 10 ? '0' : '') + week;
}
/* 归一化：去空白与 '-'、转大写、去前缀 TINCAN（在 O/I/L 映射之前，避免 TINCAN 的 I 被改成 1）、O→0、I/L→1 */
function v48NormCode(str){
  let s = String(str == null ? '' : str).replace(/\s+/g, '').replace(/-/g, '').toUpperCase();
  if(s.indexOf('TINCAN') === 0) s = s.slice(6);
  s = s.replace(/O/g, '0').replace(/[IL]/g, '1');
  return s;
}
/* 解析与 6 关防呆 → { ok, date, code, reason, replay }（另带 detail：'bad_date' 供 UI 区分日期不存在文案） */
function v48CodeParse(str){
  const fail = function(reason, detail){ return { ok:false, date:'', code:'', reason:reason, replay:false, detail:detail || '' }; };
  const s = v48NormCode(str);
  if(!/^\d{8}[0-9A-Z]{4}$/.test(s)) return fail('format', '');
  const body = s.slice(0, 8), tail = s.slice(8, 12);
  for(let i=0;i<4;i++){ if(V48_CODE_ALPHABET.indexOf(tail.charAt(i)) < 0) return fail('format', ''); }
  const y = +s.slice(0, 4), m = +s.slice(4, 6), d = +s.slice(6, 8);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  if(y < 2025 || y > 2099 || dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return fail('format', 'bad_date');
  if(tail !== v48CodeChk(body)) return fail('checksum', '');
  const today = v46DateStr();
  if(body > today) return fail('future', '');
  if(v48DayDiff(body, today) > V48_CODE_MAX_AGE_DAYS) return fail('expired', '');
  return { ok:true, date:body, code:v48CodeMake(body), reason:'', replay:(body !== today), detail:'' };
}
function v48CodeErrText(res){
  if(!res) return tr(V48D_TXT.codeEmpty);
  if(res.reason === 'checksum') return tr(V48D_TXT.codeErrChecksum);
  if(res.reason === 'future') return tr(V48D_TXT.codeErrFuture);
  if(res.reason === 'expired') return tr(V48D_TXT.codeErrExpired);
  if(res.detail === 'bad_date') return tr(V48D_TXT.codeErrDate);
  return tr(V48D_TXT.codeErrFormat);
}
/* 词缀名 / 规则（V48_MODS 并入后优先用其 n / d；tr 整串查表） */
function v48AffixName(id){
  if(typeof V48_MODS !== 'undefined' && V48_MODS && V48_MODS[id] && V48_MODS[id].n) return tr(V48_MODS[id].n);
  return tr(V48_AFFIX_FALLBACK[id] || String(id == null ? '' : id));
}
function v48AffixDesc(id){
  if(typeof V48_MODS !== 'undefined' && V48_MODS && V48_MODS[id] && V48_MODS[id].d) return tr(V48_MODS[id].d);
  return tr(V48_AFFIX_DESC[id] || '');
}
/* HUD 左面板第 3 行词缀短名（仅 S.isDaily 且 S.mods[0] 存在时返回文本；26-hud 调用） */
function v48HudAffixLine(){
  if(!(typeof S !== 'undefined' && S && S.isDaily && S.mods && S.mods[0])) return '';
  return tr(V48D_TXT.hudMod).replace('{m}', v48AffixName(S.mods[0]));
}

/* ---------- tincan.daily2 存档（唯一新键；防御式读写） ---------- */
function v48Daily2Defaults(){
  return { v:1, streak:{ cur:0, best:0, last:'' }, week:{ k:'', days:0, runs:0, best:0 },
           prev:{}, bestWave:{}, replay:{}, seen:{ guide:0 } };
}
function v48n(x){ const n = parseInt(x, 10); return (isFinite(n) && n > 0) ? Math.floor(n) : 0; }
function v48Daily2Keys(o, max){
  const ks = [];
  if(o && typeof o === 'object' && !Array.isArray(o)){
    for(const k in o){ if(Object.prototype.hasOwnProperty.call(o, k) && /^\d{8}$/.test(k)) ks.push(k); }
  }
  ks.sort();
  return ks.slice(-max);
}
function v48Daily2Trim(db){
  const fixMap = function(src, mk, max){
    const out = {};
    for(const k of v48Daily2Keys(src, max)) out[k] = mk(src[k]);
    return out;
  };
  db.prev = fixMap(db.prev, function(x){ x = (x && typeof x === 'object') ? x : {}; return { wave: v48n(x.wave), score: v48n(x.score) }; }, V48_DAILY2_MAP_MAX);
  db.bestWave = fixMap(db.bestWave, function(x){ return v48n(x); }, V48_DAILY2_MAP_MAX);
  db.replay = fixMap(db.replay, function(x){ x = (x && typeof x === 'object') ? x : {}; return { best: v48n(x.best), runs: v48n(x.runs), lastScore: v48n(x.lastScore), lastWave: v48n(x.lastWave) }; }, V48_DAILY2_MAP_MAX);
  return db;
}
function v48Daily2Load(){
  const o = v48Daily2Defaults();
  let d = null;
  try{ d = JSON.parse(load(V48_DAILY2_KEY) || 'null'); }catch(e){ d = null; }
  if(!d || typeof d !== 'object' || Array.isArray(d)) return o;
  o.v = 1;
  const st = (d.streak && typeof d.streak === 'object' && !Array.isArray(d.streak)) ? d.streak : {};
  o.streak.cur = v48n(st.cur); o.streak.best = v48n(st.best);
  o.streak.last = (typeof st.last === 'string' && /^\d{8}$/.test(st.last)) ? st.last : '';
  if(o.streak.best < o.streak.cur) o.streak.best = o.streak.cur;
  const w = (d.week && typeof d.week === 'object' && !Array.isArray(d.week)) ? d.week : {};
  o.week.k = (typeof w.k === 'string' && /^\d{4}-W\d{2}$/.test(w.k)) ? w.k : '';
  o.week.days = v48n(w.days); o.week.runs = v48n(w.runs); o.week.best = v48n(w.best);
  const sn = (d.seen && typeof d.seen === 'object' && !Array.isArray(d.seen)) ? d.seen : {};
  o.seen = { guide: v48n(sn.guide) };
  o.prev = d.prev; o.bestWave = d.bestWave; o.replay = d.replay;
  return v48Daily2Trim(o);
}
function v48Daily2Save(o){
  try{ store(V48_DAILY2_KEY, JSON.stringify(v48Daily2Trim(o || v48Daily2Defaults()))); }catch(e){}
  return o;
}
function v48DayStr(date8){ return /^\d{8}$/.test(String(date8 || '')) ? String(date8) : v46DateStr(); }
function v48GhostMake(oldPrev, db, date, score, wave){
  return {
    hasPrev: !!oldPrev,
    prevScore: oldPrev ? (oldPrev.score | 0) : 0,
    prevWave: oldPrev ? (oldPrev.wave | 0) : 0,
    delta: oldPrev ? ((score | 0) - (oldPrev.score | 0)) : 0,
    bestWave: (db.bestWave && db.bestWave[date]) ? (db.bestWave[date] | 0) : 0,
    score: score | 0, wave: wave | 0
  };
}
function v48DeltaText(n){ n = n | 0; return (n >= 0 ? '+' : '') + n; }
/* 今日每日结算（v46OnRunOver 今日分支、v47MetaOnDaily 之后调用）：streak / week / prev / bestWave / 徽章 */
function v48Daily2OnCommit(date, score, wave){
  date = v48DayStr(date);
  score = Math.max(0, parseInt(score, 10) || 0); wave = Math.max(0, parseInt(wave, 10) || 0);
  const db = v48Daily2Load();
  const st = db.streak;
  const newDay = (st.last !== date);
  const oldPrev = db.prev[date] ? { wave: db.prev[date].wave | 0, score: db.prev[date].score | 0 } : null;
  if(newDay){
    st.cur = (st.last && /^\d{8}$/.test(st.last) && v48DayDiff(st.last, date) === 1) ? ((st.cur | 0) + 1) : 1;
    if(st.cur > st.best) st.best = st.cur;
    st.last = date;
  }
  const wk = v48IsoWeek(date);
  if(db.week.k !== wk) db.week = { k:wk, days:0, runs:0, best:0 };
  db.week.runs += 1;
  if(score > db.week.best) db.week.best = score;
  if(newDay) db.week.days += 1;
  db.prev[date] = { wave: wave, score: score };
  if(wave > (db.bestWave[date] | 0)) db.bestWave[date] = wave;
  v48Daily2Save(db);
  if(typeof v47MetaGrant === 'function'){
    if(st.cur >= 3) v47MetaGrant('streak:3', 10, V48D_TXT.streak3Toast);
    if(st.cur >= 7) v47MetaGrant('streak:7', 25, V48D_TXT.streak7Toast);
    if(st.cur >= 14) v47MetaGrant('streak:14', 50, V48D_TXT.streak14Toast);
    if(db.week.days >= 3) v47MetaGrant('weekgoal:' + wk, 15, V48D_TXT.weekGoalToast);
  }
  S._v48Ghost = v48GhostMake(oldPrev, db, date, score, wave);
  return db;
}
/* 回放局结算（v46OnRunOver 回放分支调用）：只写 replay / prev / bestWave；不碰 streak / week / 徽章 / 每日档 */
function v48Daily2OnReplay(date, score, wave){
  date = v48DayStr(date);
  score = Math.max(0, parseInt(score, 10) || 0); wave = Math.max(0, parseInt(wave, 10) || 0);
  const db = v48Daily2Load();
  const oldPrev = db.prev[date] ? { wave: db.prev[date].wave | 0, score: db.prev[date].score | 0 } : null;
  const r = db.replay[date] || { best:0, runs:0, lastScore:0, lastWave:0 };
  const rr = { best: r.best | 0, runs: r.runs | 0, lastScore: r.lastScore | 0, lastWave: r.lastWave | 0 };
  rr.runs += 1; rr.lastScore = score; rr.lastWave = wave;
  if(score > rr.best) rr.best = score;
  db.replay[date] = rr;
  db.prev[date] = { wave: wave, score: score };
  if(wave > (db.bestWave[date] | 0)) db.bestWave[date] = wave;
  v48Daily2Save(db);
  S._v48Ghost = v48GhostMake(oldPrev, db, date, score, wave);
  return db;
}
function v48ReplayBest(date){
  const db = v48Daily2Load();
  let b = (db.replay[date] && db.replay[date].best) ? (db.replay[date].best | 0) : 0;
  try{
    for(const h of v46DailyHistLoad()) if(h.date === date && (h.best | 0) > b) b = h.best | 0;
  }catch(e){}
  return b;
}
/* 7 日曲线：长度恒 7（最后 7 个本地日历日；hist 缺的补 0；今日取 v46DailyLoad()） */
function v48DailyCurve(){
  const today = v46DateStr();
  const p = v48ParseYmd(today);
  const map = {};
  try{ for(const h of v46DailyHistLoad()) map[h.date] = { best: h.best | 0, runs: h.runs | 0 }; }catch(e){}
  try{ const cur = v46DailyLoad(); map[cur.date] = { best: cur.best | 0, runs: cur.runs | 0 }; }catch(e){}
  const out = [];
  if(!p){
    for(let i=6;i>=0;i--) out.push({ date:'', best:0, runs:0, today:(i === 0) });
    return out;
  }
  for(let i=6;i>=0;i--){
    const d = new Date(p.y, p.m - 1, p.d - i, 12, 0, 0);
    const ds = '' + d.getFullYear() + v46Pad2(d.getMonth() + 1) + v46Pad2(d.getDate());
    const rec = map[ds] || { best:0, runs:0 };
    out.push({ date: ds, best: rec.best | 0, runs: rec.runs | 0, today: (ds === today) });
  }
  return out;
}

/* ---------- 分享文案（新模板；v46ShareText 保持旧模板不动） ---------- */
function v48ShareText(){
  const date = (S && S.dailyDate) ? S.dailyDate : v46DateStr();
  const code = v48CodeMake(date);
  const affix = v48AffixName(v48DailyAffix(date));
  const wave = (S && S.wave) | 0, score = (S && S.score) | 0;
  let best = 0, tpl = '';
  if(S && S.dailyReplay){
    const db2 = v48Daily2Load();
    best = (db2.replay[date] && db2.replay[date].best) ? (db2.replay[date].best | 0) : v48ReplayBest(date);
    tpl = tr(V48D_TXT.shareReplay);
  } else {
    best = v46DailyLoad().best | 0;
    tpl = tr(V48D_TXT.shareToday);
  }
  return tpl.replace('{date}', String(date)).replace('{wave}', String(wave)).replace('{score}', String(score))
            .replace('{best}', String(best | 0)).replace('{affix}', String(affix)).replace('{code}', code)
            .replace('{url}', V46_SITE_URL);
}
/* 复制挑战码（今日）：clipboard → v46LegacyCopy 兜底；toast 复用 V46_TXT.copyOk/copyFail */
function v48CopyCode(){
  const text = v48CodeMake(v46DateStr());
  const done = function(ok){ v46Toast(ok ? tr(V46_TXT.copyOk) : tr(V46_TXT.copyFail)); };
  try{
    if(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'){
      navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ done(v46LegacyCopy(text)); });
      return;
    }
  }catch(e){}
  done(v46LegacyCopy(text));
}

/* ---------- 结算页附加文案（35 的每日今日分支调用；回放见 v48DrawOverReplay） ---------- */
function v48OverTagExtra(){
  const date = (S && S.dailyDate) ? S.dailyDate : v46DateStr();
  let s = ' · ' + tr(V48D_TXT.overAffix) + ' ' + v48AffixName(v48DailyAffix(date)) + ' · ' + tr(V48D_TXT.overCode) + ' ' + v48CodeMake(date);
  const g = S && S._v48Ghost;
  if(g && g.hasPrev) s += ' · ' + tr(V48D_TXT.ghostLast).replace('{score}', String(g.prevScore)).replace('{delta}', v48DeltaText(g.delta));
  return s;
}
function v48OverNewExtra(){
  const g = S && S._v48Ghost;
  if(!g || !g.bestWave) return '';
  return ' · ' + tr(V48D_TXT.ghostBestWave).replace('{wave}', String(g.bestWave | 0));
}

/* ---------- 回放结算绘制（复用 v46OverDailyLayout 几何） ---------- */
function v48DrawOverReplay(){
  const T = ART.tok;
  const L = v46OverDailyLayout();
  const date = (S && S.dailyDate) ? S.dailyDate : v46DateStr();
  const g = S && S._v48Ghost;
  const best = v48ReplayBest(date);
  txt('GAME OVER', W/2, L.titleY, 62, T.danger || '#FF5A5F', 'center');
  txt(String(S.score | 0), W/2, L.scoreY, 40, T.primaryHi || '#FFDFA8', 'center');
  ctx.save(); ctx.strokeStyle = 'rgba(58,74,82,0.9)'; ctx.lineWidth = 1; ctx.setLineDash([8,6]);
  ctx.beginPath(); ctx.moveTo(W/2 - 140, L.divY); ctx.lineTo(W/2 + 140, L.divY); ctx.stroke();
  ctx.setLineDash([]); ctx.restore();
  let tag = tr(V48D_TXT.overReplayTag).replace('{date}', String(date)).replace('{best}', String(best | 0));
  if(g && g.bestWave) tag += ' · ' + tr(V48D_TXT.ghostBestWave).replace('{wave}', String(g.bestWave | 0));
  if(g && g.hasPrev) tag += ' · ' + tr(V48D_TXT.ghostLast).replace('{score}', String(g.prevScore)).replace('{delta}', v48DeltaText(g.delta));
  cnFit(tag, W/2, L.tagY, 18, T.accent || '#74CFC6', 'center', W - 60, 'bold');
  uiBtn(L.reset, V48D_TXT.overReplayBtn1, { main:true, fs: Math.min(24, Math.round(L.reset.h * 0.42)) });
  uiBtn(L.copy, V46_TXT.copyBtn, { main:false, fs: Math.min(22, Math.round(L.copy.h * 0.42)) });
  uiBtn(L.home, V46_TXT.overDailyBtn2, { main:false, fs: Math.min(22, Math.round(L.home.h * 0.42)) });
  cnFit(V48D_TXT.overReplayHint, W/2, L.hintY, 15, 'rgba(167,178,184,0.72)', 'center', W - 40);
}

/* ---------- 每日 tab（成就面板第三页） ---------- */
function v48DailyTabLayout(L){
  const x0 = L.px + 20, lw = L.pw - 40, y0 = L.py + 74;
  const lh = L.ph - 74 - 14;
  const compact = lh < 300;
  const affH = compact ? 36 : 44;
  const aff = { x:x0, y:y0, w:lw, h:affH };
  let y = y0 + affH + (compact ? 6 : 12);
  const dataH = compact ? 16 : 20;
  const data = { x:x0, y:y, w:lw, h:dataH };
  y += dataH;
  const data2H = 15;
  const data2 = { x:x0, y:y, w:lw, h:data2H };
  y += data2H + (compact ? 4 : 8);
  const curveH = compact ? 56 : 80;
  const curve = { x:x0, y:y, w:lw, h:curveH };
  y += curveH + (compact ? 6 : 10);
  const btnW = Math.min(200, Math.max(128, Math.round(lw * 0.30))), btnH = compact ? 26 : 30;
  const btn = { x: x0 + lw - btnW, y:y, w:btnW, h:btnH };
  const replay = { x:x0, y:y, w: Math.max(40, lw - btnW - 12), h:btnH };
  y += btnH;
  const copy = { x: L.px + L.pw - 104 - 52, y: L.py + 22, w: 52, h: 22 };   // 避开面板右上角关闭按钮（px+pw-92..）
  const hintY = L.py + L.ph - 14;
  const codeMaxW = Math.max(80, copy.x - 8 - (L.px + 96));
  return { x0:x0, lw:lw, y0:y0, lh:lh, compact:compact, aff:aff, data:data, data2:data2, curve:curve, btn:btn, replay:replay,
           copy:copy, hintY:hintY, codeMaxW:codeMaxW, bottomLimit: L.py + L.ph - 2, fitBottom: L.py + L.ph - 14 };
}
function v48TabFit(L, r){
  if(r.x < L.px + 4 || r.x + r.w > L.px + L.pw - 4 || r.y < L.py + 4 || r.y + r.h > L.py + L.ph - 2){ v46PanelOverflow = true; return false; }
  return true;
}
function v48DrawCurve(g){
  const T = ART.tok;
  const c = g.curve;
  const pts = v48DailyCurve();
  let max = 0;
  for(const p of pts) if((p.best | 0) > max) max = p.best | 0;
  const labelH = 14, valH = 11;
  const barTop = c.y + valH, barBottom = c.y + c.h - labelH;
  const areaH = Math.max(8, barBottom - barTop);
  ctx.fillStyle = 'rgba(120,130,140,0.35)'; ctx.fillRect(c.x, barBottom, c.w, 1);
  const colW = c.w / 7;
  const barW = Math.min(34, Math.max(8, Math.round(colW * 0.52)));
  for(let i=0;i<7;i++){
    const p = pts[i] || { date:'', best:0, today:false };
    const cx = c.x + colW * (i + 0.5);
    const v = p.best | 0;
    const h = (max > 0 && v > 0) ? Math.max(2, Math.round(areaH * (v / max))) : 0;
    const by = barBottom - h;
    if(h > 0){
      ctx.fillStyle = p.today ? (T.accent || '#74CFC6') : 'rgba(116,207,198,0.42)';
      ctx.fillRect(cx - barW / 2, by, barW, h);
    }
    if(v > 0) cnFit(String(v), cx, by - 2, 10, p.today ? (T.primaryHi || '#FFDFA8') : 'rgba(200,206,214,0.8)', 'center', colW - 2, p.today ? 'bold' : '');
    const ds = String(p.date || '');
    const lab = (ds.length === 8) ? (ds.slice(4, 6) + '-' + ds.slice(6, 8)) : '';
    cnFit(lab, cx, barBottom + 12, 10, p.today ? (T.accent || '#74CFC6') : 'rgba(160,168,178,0.8)', 'center', colW - 2, p.today ? 'bold' : '');
  }
}
function v48DrawDailyTab(L){
  const T = ART.tok;
  const G = v48DailyTabLayout(L);
  const today = v46DateStr();
  const affId = v48DailyAffix(today);
  const d1 = v46DailyLoad();
  const d2 = v48Daily2Load();
  // 标题行：左 DAILY，右 今日挑战码 + 复制
  txt('DAILY', L.px + 24, L.py + 33, 18, T.primaryHi || '#FFDFA8');
  cnFit(tr(V48D_TXT.todayCode) + ' ' + v48CodeMake(today), G.copy.x - 8, L.py + 32, 12, T.muted || '#A7B2B8', 'right', G.codeMaxW);
  uiBtn(G.copy, V48D_TXT.copy, { fs: 12 });
  v48TabFit(L, G.copy);
  // 词缀卡
  v48TabFit(L, G.aff);
  uiPanel(G.aff.x, G.aff.y, G.aff.w, G.aff.h, { fill: 'rgba(20,24,28,0.92)', border: T.border || '#3A4A52', accent: T.primary || '#F0A950', main: false, stripe: 2 });
  ctx.fillStyle = T.primary || '#F0A950'; ctx.fillRect(G.aff.x + 1, G.aff.y + 1, 3, G.aff.h - 2);
  const aFs = G.compact ? 12 : 14, aFs2 = G.compact ? 10 : 12;
  const aDesc = v48AffixDesc(affId);
  cnFit(tr(V48D_TXT.affixLabel) + ' · ' + v48AffixName(affId), G.aff.x + 14, G.aff.y + Math.round(G.aff.h * 0.42), aFs, T.primaryHi || '#FFDFA8', 'left', G.aff.w - 26, 'bold');
  if(aDesc) cnFit(aDesc, G.aff.x + 14, G.aff.y + Math.round(G.aff.h * 0.80), aFs2, 'rgba(200,206,214,0.82)', 'left', G.aff.w - 26);
  // 数据行
  const wk = v48IsoWeek(today);
  const wDays = (d2.week.k === wk) ? (d2.week.days | 0) : 0;
  const st = d2.streak;
  const segs = [
    tr(V46_TXT.todayBest) + ' ' + (d1.best | 0),
    tr(V48D_TXT.runsN).replace('{n}', String(d1.runs | 0)),
    tr(V48D_TXT.streakN).replace('{n}', String(st.cur | 0)).replace('{b}', String(st.best | 0)),
    tr(V48D_TXT.weekN).replace('{a}', String(wDays | 0))
  ];
  v48TabFit(L, G.data);
  cnFit(segs.join(' · '), G.data.x, G.data.y + G.data.h - 4, G.compact ? 12 : 14, 'rgba(228,224,216,0.92)', 'left', G.data.w);
  // 断签提示行（第二行槽位恒定保留，避免布局跳动）
  const dif = st.last ? v48DayDiff(st.last, today) : NaN;
  if(st.last && isFinite(dif) && dif >= 2){
    v48TabFit(L, G.data2);
    cnFit(tr(V48D_TXT.streakBroken), G.data2.x, G.data2.y + G.data2.h - 3, 11, T.danger || '#FF5A5F', 'left', G.data2.w, 'bold');
  }
  // 7 日曲线
  v48TabFit(L, G.curve);
  v48DrawCurve(G);
  // 回放行 + 输入挑战码按钮
  let rDate = '';
  for(const k in d2.replay){ if(/^\d{8}$/.test(k) && (!rDate || k > rDate)) rDate = k; }
  let rTxt = '';
  if(rDate){
    const rr = d2.replay[rDate];
    const rWave = (d2.bestWave && d2.bestWave[rDate]) ? (d2.bestWave[rDate] | 0) : (rr.lastWave | 0);
    rTxt = tr(V48D_TXT.replayBest).replace('{date}', rDate).replace('{score}', String(rr.best | 0)).replace('{wave}', String(rWave));
  } else rTxt = tr(V48D_TXT.replayNone);
  v48TabFit(L, G.replay);
  cnFit(rTxt, G.replay.x, G.replay.y + Math.round(G.replay.h * 0.5) + 4, G.compact ? 11 : 13, rDate ? 'rgba(228,224,216,0.9)' : 'rgba(160,168,178,0.8)', 'left', G.replay.w);
  v48TabFit(L, G.btn);
  uiBtn(G.btn, V48D_TXT.codeInputBtn, { main: true, fs: Math.min(16, Math.round(G.btn.h * 0.44)) });
  // 底部小字
  if(G.hintY > G.btn.y + G.btn.h && G.hintY <= L.py + L.ph - 2)
    cnFit(V48D_TXT.tabHint, L.px + L.pw / 2, G.hintY, 11, 'rgba(150,158,168,0.78)', 'center', L.pw - 40);
  else v46PanelOverflow = true;
}
function v48ClickDailyTab(p){
  const L = v46PanelLayout();
  const G = v48DailyTabLayout(L);
  if(inRect(p, G.copy)){ SFX.ui(); v48CopyCode(); return true; }
  if(inRect(p, G.btn)){ SFX.ui(); v46Panel = null; v48OpenCodeInput(); return true; }
  return false;
}

/* ---------- 挑战码输入浮层（HTML input 绝对定位在 #stage 内 + 确认/取消；canvas 画面板与内联错误）
   v49：面板加高（186 → 340），保留 input / ok / cancel / errY 的原公式语义；
        下部新增「本周精选 {wk}」3 行（DOM 按钮 v49Feat0/1/2）+「随机挑战」（DOM v49CodeRandom） ---------- */
function v48CodeModalLayout(){
  const w = Math.min(480, W - 32), h = 340, x = (W - w) / 2, y = Math.max(12, Math.round((H - h) / 2));
  const input = { x: x + 20, y: y + 56, w: w - 40, h: 34 };
  const bw = Math.min(120, Math.round((w - 60) / 2)), bh = 32, by = y + 114;
  const ok = { x: x + w / 2 - bw - 8, y: by, w: bw, h: bh };
  const cancel = { x: x + w / 2 + 8, y: by, w: bw, h: bh };
  const fx = x + 20, fw = w - 40, fh = 30, fgap = 5, fy0 = y + 180;
  const feat = [];
  for(let i = 0; i < 3; i++) feat.push({ x: fx, y: fy0 + i * (fh + fgap), w: fw, h: fh });
  const random = { x: fx, y: fy0 + 3 * (fh + fgap) + 6, w: fw, h: fh };
  return { x:x, y:y, w:w, h:h, input:input, ok:ok, cancel:cancel, errY: y + 105, hintY: y + h - 10,
           picksTitleY: y + 168, feat: feat, random: random, featTextX: fx + 268 };
}
function v48CodeTok(){
  const T = ART.tok || {};
  return { panel: T.panelSolid || '#101418', primary: T.primary || '#F0A950', primaryHi: T.primaryHi || '#FFDFA8', text: T.text || '#F0ECE2',
           border: T.border || '#3A4A52', danger: T.danger || '#FF5A5F', accent: T.accent || '#74CFC6' };
}
function v48UiToStage(ux, uy){
  const r = cv.getBoundingClientRect();
  const tf = uiTf();
  const dw = cv.width || 1, dh = cv.height || 1;
  return { x: r.left + ((tf[4] + ux * tf[0]) / dw) * r.width, y: r.top + ((tf[5] + uy * tf[3]) / dh) * r.height };
}
function v48PositionCodeOverlay(){
  if(typeof document === 'undefined') return false;
  const wrap = document.getElementById('v48CodeWrap');
  if(!wrap) return false;
  const G = v48CodeModalLayout();
  const a = v48UiToStage(G.input.x, G.input.y), b = v48UiToStage(G.input.x + G.input.w, G.input.y + G.input.h);
  const inp = document.getElementById('v48CodeInputEl');
  if(inp){
    inp.style.left = a.x + 'px'; inp.style.top = a.y + 'px';
    inp.style.width = Math.max(40, b.x - a.x) + 'px'; inp.style.height = Math.max(20, b.y - a.y) + 'px';
  }
  const place = function(id, r){
    const el = document.getElementById(id); if(!el) return;
    const p0 = v48UiToStage(r.x, r.y), p1 = v48UiToStage(r.x + r.w, r.y + r.h);
    el.style.left = p0.x + 'px'; el.style.top = p0.y + 'px';
    el.style.width = Math.max(24, p1.x - p0.x) + 'px'; el.style.height = Math.max(18, p1.y - p0.y) + 'px';
  };
  place('v48CodeOk', G.ok); place('v48CodeCancel', G.cancel);
  for(let i = 0; i < 3; i++) place('v49Feat' + i, G.feat[i]);   // v49：本周精选 3 行
  place('v49CodeRandom', G.random);                              // v49：随机挑战
  return true;
}
/* 浮层打开时：点浮层外的任何地方 → 关闭并吞掉这次点击（不触发 canvas 上的标题/面板按钮） */
function v48CodeDocDown(ev){
  if(!v48CodeInputOpen) return;
  const w = document.getElementById('v48CodeWrap');
  if(w && ev && ev.target && w.contains(ev.target)) return;
  if(ev && ev.stopPropagation) ev.stopPropagation();
  if(ev && ev.preventDefault) ev.preventDefault();
  v48CloseCodeInput();
}
function v48OpenCodeInput(){
  if(typeof document === 'undefined') return false;
  const T = v48CodeTok();
  v48CodeInputOpen = true; v48Modal = 'code'; v48CodeErr = ''; v48CodePtrT = 0;
  let wrap = document.getElementById('v48CodeWrap');
  if(wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
  const stage = document.getElementById('stage') || document.body;
  wrap = document.createElement('div'); wrap.id = 'v48CodeWrap';
  wrap.style.cssText = 'position:absolute;inset:0;z-index:60;pointer-events:none;font-family:' + CJKFONT + ';';
  wrap.addEventListener('pointerdown', function(){ v48CodePtrT = Date.now(); }, true);
  const inp = document.createElement('input');
  inp.id = 'v48CodeInputEl'; inp.type = 'text'; inp.maxLength = 32; inp.autocomplete = 'off';
  inp.setAttribute('autocapitalize', 'characters'); inp.spellcheck = false;
  inp.setAttribute('aria-label', tr(V48D_TXT.codeTitle));
  inp.style.cssText = 'position:absolute;pointer-events:auto;box-sizing:border-box;background:transparent;border:0;outline:0;color:' + T.primaryHi +
    ';font:bold 16px/1 "Courier New",ui-monospace,monospace;letter-spacing:1.5px;text-transform:uppercase;text-align:center;padding:0 8px;caret-color:' + T.primary + ';';
  inp.addEventListener('keydown', function(ev){
    if(ev.key === 'Enter' || ev.code === 'Enter' || ev.code === 'NumpadEnter'){ ev.preventDefault(); ev.stopPropagation(); v48SubmitCodeInput(); }
    else if(ev.key === 'Escape' || ev.code === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); v48CloseCodeInput(); }
  });
  inp.addEventListener('input', function(){ if(v48CodeErr) v48CodeErr = ''; });
  inp.addEventListener('blur', function(ev){
    const rt = ev && ev.relatedTarget;
    if(rt && wrap && wrap.contains(rt)) return;                       // 焦点移到浮层内的按钮：不关
    setTimeout(function(){
      if(!v48CodeInputOpen) return;
      if(Date.now() - v48CodePtrT < 400) return;                       // 刚点了浮层内（触屏无 relatedTarget）：交给按钮 click
      const w2 = document.getElementById('v48CodeWrap');
      const ae = document.activeElement;
      if(w2 && ae && w2.contains(ae)) return;
      v48CloseCodeInput();
    }, 40);
  });
  const mkBtn = function(id, label, primary){
    const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = tr(label);
    b.style.cssText = 'position:absolute;pointer-events:auto;cursor:pointer;box-sizing:border-box;padding:0;font:bold 14px ' + CJKFONT +
      ';border:1px solid ' + (primary ? T.primary : T.border) + ';background:' + (primary ? 'rgba(240,169,80,0.22)' : 'rgba(20,26,31,0.94)') +
      ';color:' + (primary ? T.primaryHi : T.text) + ';';
    return b;
  };
  const ok = mkBtn('v48CodeOk', V48D_TXT.codeOkBtn, true);
  ok.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); v48SubmitCodeInput(); });
  const ca = mkBtn('v48CodeCancel', V48D_TXT.codeCancelBtn, false);
  ca.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); v48CloseCodeInput(); });
  wrap.appendChild(inp); wrap.appendChild(ok); wrap.appendChild(ca);
  // v49：本周精选 3 行 + 随机挑战（透明底 DOM 按钮覆盖在 canvas 行底板上；右侧词缀名由 canvas 绘制）
  if(typeof v49cFeatured === 'function' && typeof v49cStartFeatured === 'function'){
    const mkRow = function(id, label, solid){
      const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = String(label);
      b.style.cssText = 'position:absolute;pointer-events:auto;cursor:pointer;box-sizing:border-box;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' +
        'text-align:left;font:bold 13px ' + CJKFONT + ';border:1px solid ' + (solid ? T.primary : 'transparent') + ';' +
        'background:' + (solid ? 'rgba(240,169,80,0.16)' : 'transparent') + ';color:' + (solid ? T.primaryHi : T.text) + ';';
      return b;
    };
    for(let i = 0; i < 3; i++){
      const lbl = (typeof v49cFeatLabel === 'function') ? v49cFeatLabel(i) : ('#' + (i + 1));
      const fb = mkRow('v49Feat' + i, lbl, false);
      (function(k, el, t){ el.title = t; el.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); v49cStartFeatured(k); }); })(i, fb, lbl);
      wrap.appendChild(fb);
    }
    if(typeof v49cStartRandom === 'function'){
      const rl = (typeof v49cRandomLabel === 'function') ? v49cRandomLabel() : tr(V48D_TXT.codeOkBtn);
      const rb = mkRow('v49CodeRandom', rl, true);
      rb.style.textAlign = 'center';
      rb.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); v49cStartRandom(); });
      wrap.appendChild(rb);
    }
  }
  stage.appendChild(wrap);
  v48PositionCodeOverlay();
  try{ document.addEventListener('pointerdown', v48CodeDocDown, true); }catch(e){}
  try{ inp.focus(); }catch(e){}
  return true;
}
function v48CloseCodeInput(){
  v48CodeInputOpen = false;
  if(v48Modal === 'code') v48Modal = '';
  try{ if(typeof document !== 'undefined') document.removeEventListener('pointerdown', v48CodeDocDown, true); }catch(e){}
  const wrap = (typeof document !== 'undefined') ? document.getElementById('v48CodeWrap') : null;
  if(wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
  return true;
}
function v48SubmitCodeInput(){
  const inp = (typeof document !== 'undefined') ? document.getElementById('v48CodeInputEl') : null;
  const raw = inp ? String(inp.value || '') : '';
  if(!raw.trim()){ v48CodeErr = tr(V48D_TXT.codeEmpty); return false; }
  // v49：归一化后首字符 C → 自定义挑战码路由（每日码以日期数字开头，不受影响）
  const nrm = v48NormCode(raw);
  if(nrm.charAt(0) === 'C' && typeof v49cParse === 'function'){
    const rc = v49cParse(raw);
    if(!rc.ok){ v48CodeErr = v49cErrText(rc); return false; }
    v48CodeErr = '';
    v48CloseCodeInput();
    v46Panel = null;
    if(typeof v49cStart === 'function') v49cStart(rc.spec);
    return true;
  }
  const r = v48CodeParse(raw);
  if(!r.ok){ v48CodeErr = v48CodeErrText(r); return false; }
  v48CodeErr = '';
  v48CloseCodeInput();
  v46Panel = null;
  startGame(1, true, { date: r.date });
  return true;
}
/* v48Modal==='code' 时的面板绘制（由 56 的 v48DrawModal 调用） */
function v48DrawCodeModal(){
  const T = ART.tok;
  const G = v48CodeModalLayout();
  const K = v48CodeTok();
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,11,0.84)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  uiPanel(G.x, G.y, G.w, G.h, { fill: 'rgba(12,16,20,0.985)', main: true, accent: K.accent, border: K.border });
  cnFit(V48D_TXT.codeTitle, G.x + 20, G.y + 28, 17, K.primaryHi, 'left', G.w - 40, 'bold');
  cnFit(V48D_TXT.codeSub, G.x + 20, G.y + 46, 11, T.muted || '#A7B2B8', 'left', G.w - 40);
  uiPanel(G.input.x, G.input.y, G.input.w, G.input.h, { fill: 'rgba(6,8,11,0.92)', border: v48CodeErr ? K.danger : K.primary, main: false, stripe: 0 });
  if(v48CodeErr){
    cnFit('✕ ' + v48CodeErr, G.x + 20, G.errY, 13, K.danger, 'left', G.w - 40, 'bold');
  }
  cnFit(V48D_TXT.codeHint, G.x + G.w / 2, G.hintY, 11, 'rgba(150,158,168,0.8)', 'center', G.w - 40);
  // v49：自定义挑战区 —— 分隔线 + 区标题「本周精选 {wk}」+ 每行底板与右侧词缀名（DOM 按钮文本在左侧）
  if(typeof v49cFeatured === 'function'){
    ctx.save(); ctx.strokeStyle = 'rgba(58,74,82,0.75)'; ctx.lineWidth = 1; ctx.setLineDash([6,5]);
    ctx.beginPath(); ctx.moveTo(G.x + 20, G.picksTitleY - 13); ctx.lineTo(G.x + G.w - 20, G.picksTitleY - 13); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
    const wk = (typeof v49cWeek === 'function') ? v49cWeek() : '';
    cnFit(v49cFmt(V49C_TXT.picksTitle, { wk: wk || '—' }), G.x + 20, G.picksTitleY, 13, K.primary, 'left', G.w - 40, 'bold');
    let list = [];
    try{ list = v49cFeatured(); }catch(e){ list = []; }
    for(let i = 0; i < G.feat.length; i++){
      const r = G.feat[i], f = list[i] || null;
      uiPanel(r.x, r.y, r.w, r.h, { fill: 'rgba(18,24,30,0.55)', border: K.border, stripe: 0, main: false });
      if(f){
        const names = (typeof v49cModsLabel === 'function') ? v49cModsLabel(f.mods) : '';
        cnFit(names || '—', r.x + r.w - 10, r.y + Math.round(r.h * 0.5) + 4, 12, K.accent, 'right', Math.max(60, r.w - 268), 'bold');
      }
    }
  }
}

/* ---------- 英文词典（EN 整串查表；EN 值不得含汉字） ---------- */
const EN_V48D = {
  '每日': 'Daily',
  '今日挑战码': "Today's Code",
  '复制': 'Copy',
  '挑战码只编码日期：同码 = 同种子同规则': 'The code encodes only the date: same code = same seed, same rules',
  '词缀': 'Modifier',
  '次数 {n}': 'Runs {n}',
  '连续 {n} 天（最佳 {b}）': 'Streak {n} d (best {b})',
  '本周 {a}/3 天': 'Week {a}/3 days',
  '已断 · 今日完成重新计 1': 'Broken · finish today to restart at 1',
  '该日回放最佳：{date} · {score}（第 {wave} 波）': 'Replay best: {date} · {score} (Wave {wave})',
  '该日回放最佳：暂无回放记录': 'Replay best: no replays yet',
  '输入挑战码…': 'Enter Code…',
  '输入挑战码': 'Enter Challenge Code',
  '每日码回放最近 7 天 · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX': 'Daily replays of the last 7 days · Custom codes TINCAN-C-XXXXXXX-XXX-XXXX',
  'Enter 确认 · Esc 取消': 'Enter to confirm · Esc to cancel',
  '每日码 TINCAN-YYYYMMDD-XXXX · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX': 'Daily TINCAN-YYYYMMDD-XXXX · Custom TINCAN-C-XXXXXXX-XXX-XXXX',
  '确认': 'Confirm',
  '取消': 'Cancel',
  '请输入挑战码': 'Enter a code',
  '挑战码格式不正确': 'Invalid challenge code',
  '挑战码里的日期不存在': 'No such date',
  '挑战码校验失败，请核对': 'Checksum mismatch',
  '不能挑战未来的日期': 'Future date',
  '挑战码已过期（仅可回放最近 7 天）': 'Expired (last 7 days only)',
  'TINCAN 每日挑战 {date} · 第 {wave} 波 · 得分 {score} · 今日最佳 {best} · 词缀 {affix} · 挑战码 {code} · {url}': 'TINCAN Daily {date} · Wave {wave} · Score {score} · Best today {best} · Modifier {affix} · Code {code} · {url}',
  'TINCAN 每日回放 {date} · 第 {wave} 波 · 得分 {score} · 本机该日最佳 {best} · 词缀 {affix} · 挑战码 {code} · {url}': 'TINCAN Daily Replay {date} · Wave {wave} · Score {score} · Local best {best} · Modifier {affix} · Code {code} · {url}',
  '挑战码': 'Code',
  '上次 {score}（{delta}）': 'Last {score} ({delta})',
  '该日最佳到达 第 {wave} 波': 'Best this day: Wave {wave}',
  '每日回放 {date} · 本机该日最佳 {best}': 'Daily Replay {date} · Local best {best}',
  '重试本日回放': 'Retry Replay',
  '回放不写入每日记录与连续天数 · 仅记录回放最佳': 'Replays never touch daily records or streaks — only replay best is saved',
  '连续 3 天 · 徽章 +{n}': 'Streak 3 days · Badges +{n}',
  '连续 7 天 · 徽章 +{n}': 'Streak 7 days · Badges +{n}',
  '连续 14 天 · 徽章 +{n}': 'Streak 14 days · Badges +{n}',
  '本周目标 3/3 天 · 徽章 +{n}': 'Weekly goal 3/3 days · Badges +{n}',
  '词缀 {m}': 'Mod {m}',
  '精英值守': 'Elite Watch',
  '祭坛加码': 'Altar Plus',
  '重弹': 'Heavy Shells',
  '轻履': 'Light Treads',
  '薄甲': 'Iron Skin',
  '重履': 'No Dash',
  '每 6 个常规敌人必有 1 个带词缀（轮换）': 'Every 6th regular enemy carries an affix (rotating)',
  '祭坛奖励的额外抽卡 1→2 次': 'Shrine reward extra card picks: 1 → 2',
  '弹速 ×0.78 · 射击间隔 ×0.83 · 伤害 +1': 'Bullet speed ×0.78 · Fire interval ×0.83 · Damage +1',
  '移速 ×1.15 · 冲刺冷却 ×0.60 · 无敌 −0.3s': 'Move speed ×1.15 · Dash cooldown ×0.60 · Invulnerability −0.3s',
  '生命上限固定 2；开局复活 +1；每清一波 +150 分': 'Max HP fixed at 2 · +1 revive at start · +150 score per wave cleared',
  '禁用冲刺；移速 ×1.25；受伤无敌 +0.4s': 'No dash · Move speed ×1.25 · Invulnerability +0.4s'
};
Object.assign(EN, EN_V48D);

/* 窗口尺寸变化时重排 HTML 浮层 */
try{
  if(typeof addEventListener === 'function'){
    addEventListener('resize', function(){ if(v48CodeInputOpen) v48PositionCodeOverlay(); });
  }
}catch(e){}

/* QA 钩子（固定导出名见 CONTRACT §1；额外键为测试便利） */
window.__v48 = Object.assign(window.__v48 || {}, {
  codeHash: v48CodeHash,
  codeChk: v48CodeChk,
  codeMake: v48CodeMake,
  codeParse: v48CodeParse,
  dayDiff: v48DayDiff,
  dailyAffix: v48DailyAffix,
  affixName: v48AffixName,
  affixDesc: v48AffixDesc,
  daily2: {
    load: v48Daily2Load, save: v48Daily2Save, commit: v48Daily2OnCommit, replay: v48Daily2OnReplay,
    defaults: v48Daily2Defaults, key: V48_DAILY2_KEY
  },
  dailyCurve: v48DailyCurve,
  shareText: v48ShareText,
  isoWeek: v48IsoWeek,
  setDate: function(s){ return window.__v46.setDate(s); },
  replayBest: v48ReplayBest,
  openCode: v48OpenCodeInput,
  closeCode: v48CloseCodeInput,
  submitCode: v48SubmitCodeInput,
  modal: function(){ return v48Modal; },
  inputOpen: function(){ return v48CodeInputOpen; },
  codeErr: function(){ return v48CodeErr; },
  codeModalLayout: v48CodeModalLayout,
  dailyTabLayout: function(){ return v48DailyTabLayout(v46PanelLayout()); },
  texts: V48D_TXT,
  alphabet: V48_CODE_ALPHABET,
  modsPool: V48_DAILY_MODS,
  maxAgeDays: V48_CODE_MAX_AGE_DAYS
});
/* 独立分支（56 尚未并入）自测便利：仅在 v48DrawModal 不存在时挂一个最小绘制兜底；合并后被 56 的声明覆盖/跳过 */
if(typeof v48DrawModal !== 'function'){
  window.v48DrawModal = function(){ if(v48Modal === 'code') v48DrawCodeModal(); };
}
