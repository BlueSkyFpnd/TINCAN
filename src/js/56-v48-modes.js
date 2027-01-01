/* ============================================================
   v48 模式线（56-v48-modes.js）：公共层 / V48_MODS 11 条 / 周常 / Boss Rush / 无尽 / 模式面板
   - 模式身份 S.kind ∈ normal|daily|weekly|endless|bossrush；S.mods = 词缀 id 数组
   - 普通局（kind='normal'、mods=[]）所有钩子短路，逐位不变
   - 私有 FNV / ISO 周（v48mFnv/v48mIsoWeek）不依赖 55-v48-daily2.js；v48Modal/v48CodeInputOpen 用 var 双声明
   - 记录键：tincan.weekly / tincan.rush / tincan.endless（旧键不动）；周常/连战不写 tincan.run/tincan.best/asc.best
   ============================================================ */
var v48Modal = '';            // '' | 'modes' | 'code'（与 55 模块 var 双声明，同值初始化）
var v48CodeInputOpen = false; // 挑战码 HTML input 浮层打开标志（55 读写；56 同值初始化）

const V48_MODS = {
  elite_watch:  { n:'精英值守', d:'每 6 个常规敌人必有 1 个带词缀（轮换）' },
  altar_plus:   { n:'祭坛加码', d:'祭坛额外抽卡 1→2 次' },
  heavy_shells: { n:'重弹', d:'弹速 ×0.78 · 射击间隔 ×0.83 · 伤害 +1' },
  light_treads: { n:'轻履', d:'移速 ×1.15 · 冲刺冷却 ×0.60 · 无敌 −0.3s' },
  iron_skin:    { n:'薄甲', d:'生命上限固定 2 · 开局复活 +1 · 每清一波 +150 分' },
  no_dash:      { n:'重履', d:'禁用冲刺 · 移速 ×1.25 · 无敌 +0.4s' },
  bounty_rush:  { n:'悬赏潮', d:'所有事件波必为精英悬赏（押金/奖励不变）' },
  no_boss_tide: { n:'无主之潮', d:'要塞波不出现 BOSS：常规构成 ×1.5、上限 +4，清波仍给 3 次选卡' },
  tight_draft:  { n:'紧缩草案', d:'清波选卡 5→3 张 · 每波「换一批」最多 2 次' },
  glass_cannon: { n:'玻璃大炮', d:'造成伤害 ×1.5 · 受到伤害 ×2' },
  drop_ops:     { n:'空降潮', d:'所有「突袭」波改为「空降」（场内空位落点，入场环 0.85s）' }
};

/* v48 模式线文案（中文原文 → 英文整串查表；并入共享 EN） */
const V48M_TXT = {
  chip: '模式',
  title: '模式',
  dailySub: '今日最佳 {n} · 今日词缀 {m}',
  weeklyRow: '周常挑战 WEEK {wk}',
  weeklyRowSub: '词缀 {a} + {b} · 本周最佳 {n}',
  rushRow: 'Boss Rush',
  rushRowSub: '5 连战 · 最佳 评级 {r} {s}',
  endlessRow: '无尽模式',
  endlessRowSub: '最佳 第 {w} 波 / {s} 分（{diff}·H{heat}）',
  codeRow: '输入挑战码…',
  codeSub: '每日回放 · 自定义挑战 · 本周精选',
  codeUnavailable: '挑战码功能未加载',
  lockWeekly: '完成一次每日挑战后解锁周常挑战',
  lockRush: '击败任意 BOSS 后解锁 Boss Rush',
  lockEndless: '到达第 20 波后解锁无尽模式',
  modeWeekly: '周常',
  modeEndless: '无尽',
  modeRush: '连战',
  weeklyHud: '周常 {wk} · {a} + {b}',
  weeklyBadge: '周常首通 · 徽章 +{n}',
  rushBadge: '连战首通 · 徽章 +{n}',
  overWeeklyTitle: '周常挑战',
  overWeeklyTag: '周常 {wk} · 词缀 {a} + {b} · 本周最佳 {best} · 近 7 周最佳 {n}',
  overWeeklyBtn1: '重开本周挑战',
  overWeeklyHint: '每周一刷新 · 固定普通难度 · Heat 0',
  copyShareWeekly: 'TINCAN 周常 {wk} · 词缀 {a}+{b} · 第 {wave} 波 · 得分 {score} · 本周最佳 {best} · {url}',
  rushBroken: '连战中断',
  overRushTag: '评级 {r} · 用时 {t} · 得分 {score} · 最佳 {bs}（{br}） · 到达 {st}/5',
  rushAgain: '再来一次',
  rushHint: '5 关连战 · 计时评级 S/A/B/C',
  overEndlessTag: '无尽 · 到达第 {wave} 波 · 得分 {score} · 击杀 {kills} · 本档最佳 第 {bw} 波 / {bs} 分',
  overEndlessClearTag: '无尽 · 到达第 {wave} 波 · 通关 · 得分 {score} · 击杀 {kills} · 本档最佳 第 {bw} 波 / {bs} 分',
  endlessAgain: '重新开始',
  endlessHint: '200 波封顶 · 死亡后不可继续 · 50 波后开启深潜',
  rerollLimit: '每波最多换 2 次'
};
const EN_V48M = {
  '精英值守': 'Elite Watch',
  '每 6 个常规敌人必有 1 个带词缀（轮换）': 'Every 6th regular enemy carries an affix (rotating)',
  '祭坛加码': 'Altar Plus',
  '祭坛额外抽卡 1→2 次': 'Shrine bonus picks 1→2',
  '重弹': 'Heavy Shells',
  '弹速 ×0.78 · 射击间隔 ×0.83 · 伤害 +1': 'Bullet speed ×0.78 · Fire interval ×0.83 · Damage +1',
  '轻履': 'Light Treads',
  '移速 ×1.15 · 冲刺冷却 ×0.60 · 无敌 −0.3s': 'Move speed ×1.15 · Dash cooldown ×0.60 · I-frames −0.3s',
  '薄甲': 'Iron Skin',
  '生命上限固定 2 · 开局复活 +1 · 每清一波 +150 分': 'Max HP fixed at 2 · +1 spare tank · +150 pts per wave cleared',
  '重履': 'No Dash',
  '禁用冲刺 · 移速 ×1.25 · 无敌 +0.4s': 'Dash disabled · Move speed ×1.25 · I-frames +0.4s',
  '悬赏潮': 'Bounty Tide',
  '所有事件波必为精英悬赏（押金/奖励不变）': 'Every event wave is an Elite Bounty (same stake/reward)',
  '无主之潮': 'BOSS-less Tide',
  '要塞波不出现 BOSS：常规构成 ×1.5、上限 +4，清波仍给 3 次选卡': 'Fortress waves have no BOSS: regular count ×1.5, cap +4, still 3 picks on clear',
  '紧缩草案': 'Tight Draft',
  '清波选卡 5→3 张 · 每波「换一批」最多 2 次': 'Clear picks 5→3 cards · at most 2 rerolls per wave',
  '造成伤害 ×1.5 · 受到伤害 ×2': 'Damage dealt ×1.5 · Damage taken ×2',
  '空降潮': 'Drop Ops',
  '所有「突袭」波改为「空降」（场内空位落点，入场环 0.85s）': 'Rush waves become Drop waves (interior drop points, 0.85s entry ring)',
  '空降': 'Drop',
  '模式': 'Mode',
  '今日最佳 {n} · 今日词缀 {m}': "Best today {n} · Today's modifier {m}",
  '周常挑战 WEEK {wk}': 'Weekly Challenge WEEK {wk}',
  '词缀 {a} + {b} · 本周最佳 {n}': 'Modifiers {a} + {b} · Weekly best {n}',
  '5 连战 · 最佳 评级 {r} {s}': '5-bout gauntlet · Best rank {r} {s}',
  '无尽模式': 'Endless',
  '最佳 第 {w} 波 / {s} 分（{diff}·H{heat}）': 'Best Wave {w} / {s} pts ({diff}·H{heat})',
  '输入挑战码…': 'Enter challenge code…',
  '每日回放 · 自定义挑战 · 本周精选': 'Daily replays · Custom challenges · Weekly picks',
  '挑战码功能未加载': 'Challenge code is unavailable',
  '完成一次每日挑战后解锁周常挑战': 'Complete a Daily Challenge to unlock Weekly',
  '击败任意 BOSS 后解锁 Boss Rush': 'Defeat any BOSS to unlock Boss Rush',
  '到达第 20 波后解锁无尽模式': 'Reach Wave 20 to unlock Endless',
  '周常': 'Weekly',
  '无尽': 'Endless',
  '连战': 'Rush',
  '周常 {wk} · {a} + {b}': 'Weekly {wk} · {a} + {b}',
  '周常首通 · 徽章 +{n}': 'Weekly first clear · Badges +{n}',
  '连战首通 · 徽章 +{n}': 'Gauntlet first clear · Badges +{n}',
  '周常挑战': 'Weekly Challenge',
  '周常 {wk} · 词缀 {a} + {b} · 本周最佳 {best} · 近 7 周最佳 {n}': 'Weekly {wk} · Modifiers {a} + {b} · Weekly best {best} · 7-week best {n}',
  '重开本周挑战': 'Replay This Week',
  '每周一刷新 · 固定普通难度 · Heat 0': 'Resets Monday · Normal difficulty · Heat 0',
  'TINCAN 周常 {wk} · 词缀 {a}+{b} · 第 {wave} 波 · 得分 {score} · 本周最佳 {best} · {url}': 'TINCAN Weekly {wk} · Modifiers {a}+{b} · Wave {wave} · Score {score} · Weekly best {best} · {url}',
  '连战中断': 'Gauntlet Broken',
  '评级 {r} · 用时 {t} · 得分 {score} · 最佳 {bs}（{br}） · 到达 {st}/5': 'Rank {r} · Time {t} · Score {score} · Best {bs} ({br}) · Reached {st}/5',
  '再来一次': 'Retry',
  '5 关连战 · 计时评级 S/A/B/C': '5-bout gauntlet · Timed ranks S/A/B/C',
  '无尽 · 到达第 {wave} 波 · 得分 {score} · 击杀 {kills} · 本档最佳 第 {bw} 波 / {bs} 分': 'Endless · Reached Wave {wave} · Score {score} · Kills {kills} · Tier best Wave {bw} / {bs} pts',
  '无尽 · 到达第 {wave} 波 · 通关 · 得分 {score} · 击杀 {kills} · 本档最佳 第 {bw} 波 / {bs} 分': 'Endless · Reached Wave {wave} · CLEARED · Score {score} · Kills {kills} · Tier best Wave {bw} / {bs} pts',
  '重新开始': 'Restart',
  '200 波封顶 · 死亡后不可继续 · 50 波后开启深潜': 'Capped at Wave 200 · No continue after death · Deep dive after Wave 50',
  '每波最多换 2 次': 'At most 2 rerolls per wave'
};
Object.assign(EN, EN_V48M);

/* ---------- 公共：词缀判定 / 起始词缀 / 临时模板替换 / 复制 ---------- */
function v48Mod(id){ return !!(typeof S !== 'undefined' && S && S.mods && S.mods.indexOf(id) >= 0); }
function v48mFmt(s, o){
  let out = tr(s);
  if(o) for(const k in o) out = out.split('{' + k + '}').join(String(o[k]));
  return out;
}
function v48mAffixName(id){ const m = V48_MODS[id]; return m ? tr(m.n) : String(id || ''); }
function v48ApplyStartMods(){
  if(typeof S === 'undefined' || !S || !S.mods || !S.mods.length) return;   // 空词缀：零副作用
  if(v48Mod('heavy_shells')){ P.bspd *= 0.78; P.rate *= 0.83; P.dmg += 1; }
  if(v48Mod('light_treads')){ P.spd *= 1.15; P.dashCdMul *= 0.60; P.shield = Math.max(0, P.shield - 0.3); }
  if(v48Mod('iron_skin')){ P.maxhp = Math.min(P.maxhp, 2); P.hp = P.maxhp; S.lives += 1; }
  if(v48Mod('no_dash')){ P.spd *= 1.25; P.shield += 0.4; }
  if(v48Mod('glass_cannon')){ P.dmg = Math.round(P.dmg * 1.5 * 10) / 10; }
  clampStats();
}
/* elite_watch：每 6 个常规敌人必有 1 个带词缀（swift→shield→burst→split 轮换；照抄 v47AnnotateSpawnQ 的 forcedEvery 段，不耗 grnd） */
const V48_AFFIX_CYCLE = ['swift', 'shield', 'burst', 'split'];
function v48AnnotateSpawnQ(list, baseN){
  if(!v48Mod('elite_watch')) return;
  for(let i = 0; i < baseN; i++){
    const q = list[i];
    if(!q || q.type === 'boss' || q.affix) continue;     // 不覆盖别人已写的 affix
    if(i >= 6 && i % 6 === 0) q.affix = V48_AFFIX_CYCLE[((i / 6) - 1) % 4];
  }
}
function v48mCopyResult(text){
  const done = function(ok){ v46Toast(ok ? tr(V46_TXT.copyOk) : tr(V46_TXT.copyFail)); };
  try{
    if(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'){
      navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ done(v46LegacyCopy(text)); });
      return;
    }
  }catch(e){}
  done(v46LegacyCopy(text));
}

/* ---------- 私有 FNV / ISO 周 / 周常种子与词缀 ---------- */
function v48mFnv(s){
  let h = 0x811C9DC5;
  for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function v48mIsoWeek(date8){
  const y = +String(date8).slice(0, 4), m = +String(date8).slice(4, 6), d = +String(date8).slice(6, 8);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - day);                 // 本周周四
  const y0 = dt.getUTCFullYear();
  const start = new Date(Date.UTC(y0, 0, 1));
  const wk = Math.ceil((((dt - start) / 86400000) + 1) / 7);
  return y0 + '-W' + (wk < 10 ? '0' : '') + wk;
}
function v48mWeekMonday(wk){
  const m = /^(\d{4})-W(\d{2})$/.exec(String(wk));
  if(!m) return null;
  const jan4 = new Date(Date.UTC(+m[1], 0, 4));
  const day = jan4.getUTCDay() || 7;
  return new Date(jan4.getTime() - (day - 1) * 86400000 + (+m[2] - 1) * 7 * 86400000);   // 该 ISO 周的周一
}
function v48mNextWeek(wk){
  const mon = v48mWeekMonday(wk);
  if(!mon) return '';
  const nx = new Date(mon.getTime() + 7 * 86400000);
  const p = function(n){ return (n < 10 ? '0' : '') + n; };
  return v48mIsoWeek('' + nx.getUTCFullYear() + p(nx.getUTCMonth() + 1) + p(nx.getUTCDate()));
}
function v48WeekSeed(wk){
  return v48mFnv('TINCAN-WEEKLY|' + wk) || 1;
}
function v48mBannedPair(a, b){
  return (a === 'iron_skin' && b === 'glass_cannon') || (a === 'glass_cannon' && b === 'iron_skin') ||
         (a === 'no_dash' && b === 'light_treads') || (a === 'light_treads' && b === 'no_dash');
}
/* 选词：FNV('TINCAN-DAILY2|WEEK|'+wk) → i / j；命中禁配或与上一周组合相同 → j 顺移（至多 11 次必终止） */
function v48mWeekPick(wk, prev){
  const ids = Object.keys(V48_MODS);                        // 固定顺序 11 条
  const h = v48mFnv('TINCAN-DAILY2|WEEK|' + wk);
  const i = h % ids.length;
  let j = (h >>> 7) % (ids.length - 1); if(j >= i) j++;
  for(let k = 0; k < ids.length; k++){
    const a = ids[i], b = ids[j];
    const sameAsPrev = !!prev && ((a === prev[0] || a === prev[1]) && (b === prev[0] || b === prev[1]));
    if(!v48mBannedPair(a, b) && !sameAsPrev) break;
    j = (j + 1) % ids.length; if(j === i) j = (j + 1) % ids.length;
  }
  return [ids[i], ids[j]];
}
/* 纯函数：自固定锚点周（2026-W01）逐周累积前一组合，保证「相邻周不同组合」；
   锚点之前/超长跨度回退为单周选取（只保证互异/无禁配）。 */
const V48_WEEK_ANCHOR = '2026-W01';
function v48WeekMods(wk){
  wk = String(wk);
  if(!/^\d{4}-W\d{2}$/.test(wk) || wk < V48_WEEK_ANCHOR) return v48mWeekPick(wk, null);
  let cur = V48_WEEK_ANCHOR, prev = null, out = null;
  for(let k = 0; k < 2000; k++){
    out = v48mWeekPick(cur, prev);
    if(cur === wk) return out;
    prev = out;
    cur = v48mNextWeek(cur);
    if(!cur || cur > wk) break;
  }
  return v48mWeekPick(wk, null);
}

/* ---------- 记录键读写（防御式解析；写失败静默） ---------- */
const V48_WEEKLY_KEY = 'tincan.weekly', V48_RUSH_KEY = 'tincan.rush', V48_ENDLESS_KEY = 'tincan.endless';
function v48mPos(v){ const n = parseInt(v, 10); return (isFinite(n) && n > 0) ? n : 0; }
function v48mWeeklyLoad(){
  const o = { v:1, weeks:{} };
  try{
    const d = JSON.parse(load(V48_WEEKLY_KEY) || 'null');
    if(d && typeof d === 'object' && !Array.isArray(d) && d.weeks && typeof d.weeks === 'object' && !Array.isArray(d.weeks)){
      for(const k in d.weeks){
        if(!/^\d{4}-W\d{2}$/.test(k)) continue;
        const w = d.weeks[k]; if(!w || typeof w !== 'object') continue;
        o.weeks[k] = { best: v48mPos(w.best), runs: v48mPos(w.runs), lastScore: v48mPos(w.lastScore), lastWave: v48mPos(w.lastWave),
          cleared: w.cleared ? 1 : 0, mods: (Array.isArray(w.mods) && w.mods.length >= 2) ? [String(w.mods[0]), String(w.mods[1])] : [], ts: v48mPos(w.ts) };
      }
    }
  }catch(e){}
  return o;
}
function v48mWeeklySave(o){
  try{
    const keys = Object.keys(o.weeks).sort();
    while(keys.length > 8) delete o.weeks[keys.shift()];     // 仅留最近 8 周
    store(V48_WEEKLY_KEY, JSON.stringify({ v:1, weeks:o.weeks }));
  }catch(e){}
}
function v48mWeeklyRecord(){
  const wk = v48mIsoWeek(v46DateStr());
  const d = v48mWeeklyLoad();
  const cur = d.weeks[wk] || { best:0, runs:0, lastScore:0, lastWave:0, cleared:0, mods:[], ts:0 };
  cur.runs = (cur.runs | 0) + 1;
  cur.lastScore = S.score | 0;
  cur.lastWave = S.wave | 0;
  if((S.score | 0) > (cur.best | 0)) cur.best = S.score | 0;
  if(S._v48Cleared) cur.cleared = 1;
  cur.mods = (S.mods || []).slice(0, 2);
  cur.ts = Date.now();
  d.weeks[wk] = cur;
  v48mWeeklySave(d);
  return cur;
}
function v48mWeeklyRecentBest(){
  const d = v48mWeeklyLoad();
  const keys = Object.keys(d.weeks).sort().slice(-7);
  let b = 0;
  for(const k of keys) if((d.weeks[k].best | 0) > b) b = d.weeks[k].best | 0;
  return b;
}
function v48WeeklyShareText(){
  const wk = v48mIsoWeek(v46DateStr());
  const rec = v48mWeeklyLoad().weeks[wk] || { best: 0 };
  const mods = (S.mods && S.mods.length === 2) ? S.mods : v48WeekMods(wk);
  return v48mFmt(V48M_TXT.copyShareWeekly, { wk: wk, a: v48mAffixName(mods[0]), b: v48mAffixName(mods[1]),
    wave: S.wave | 0, score: S.score | 0, best: rec.best | 0, url: V46_SITE_URL });
}
function v48mRushLoad(){
  const o = { v:1, best:{} };
  try{
    const d = JSON.parse(load(V48_RUSH_KEY) || 'null');
    if(d && typeof d === 'object' && !Array.isArray(d) && d.best && typeof d.best === 'object' && !Array.isArray(d.best)){
      for(const k of ['0', '1', '2']){
        const b = d.best[k]; if(!b || typeof b !== 'object') continue;
        const rk = (b.rank === 'S' || b.rank === 'A' || b.rank === 'B' || b.rank === 'C') ? b.rank : '—';
        o.best[k] = { score: v48mPos(b.score), time: v48mPos(b.time), rank: rk, stage: clamp(parseInt(b.stage, 10) || 0, 0, 4), cleared: b.cleared ? 1 : 0, ts: v48mPos(b.ts) };
      }
    }
  }catch(e){}
  return o;
}
function v48mRushStore(cleared, rank, timeSec){
  const d = v48mRushLoad();
  const k = String(OPT.diff | 0);
  const cur = d.best[k] || null;
  const rec = { score: Math.max(0, S.score | 0), time: Math.max(0, timeSec | 0), rank: rank || '—', stage: clamp(S.brStage | 0, 0, 4), cleared: cleared ? 1 : 0, ts: Date.now() };
  const better = !cur || (rec.cleared > (cur.cleared | 0)) || (rec.cleared === (cur.cleared | 0) && rec.score > (cur.score | 0));
  if(better){ d.best[k] = rec; try{ store(V48_RUSH_KEY, JSON.stringify({ v:1, best:d.best })); }catch(e){} return rec; }
  return cur;
}
function v48mEndlessLoad(){
  const o = { v:1, best:{} };
  try{
    const d = JSON.parse(load(V48_ENDLESS_KEY) || 'null');
    if(d && typeof d === 'object' && !Array.isArray(d) && d.best && typeof d.best === 'object' && !Array.isArray(d.best)){
      for(const k in d.best){
        if(!/^[0-2]-(10|[0-9])$/.test(k)) continue;
        const b = d.best[k]; if(!b || typeof b !== 'object') continue;
        o.best[k] = { wave: Math.min(200, v48mPos(b.wave)), score: Math.min(999999999, v48mPos(b.score)), kills: v48mPos(b.kills), ts: v48mPos(b.ts) };
      }
    }
  }catch(e){}
  return o;
}
function v48mEndlessKey(){ return (OPT.diff | 0) + '-' + clamp(heatOn(), 0, V47_HEATMAX); }
function v48mEndlessBest(){ return v48mEndlessLoad().best[v48mEndlessKey()] || null; }
function v48mEndlessRecord(){
  const d = v48mEndlessLoad();
  const k = v48mEndlessKey();
  const cur = d.best[k] || null;
  const rec = { wave: clamp(S.wave | 0, 0, 200), score: Math.min(999999999, Math.max(0, S.score | 0)), kills: Math.max(0, S.kills | 0), ts: Date.now() };
  if(!cur || rec.wave > (cur.wave | 0) || (rec.wave === (cur.wave | 0) && rec.score > (cur.score | 0))){
    d.best[k] = rec;
    try{ store(V48_ENDLESS_KEY, JSON.stringify({ v:1, best:d.best })); }catch(e){}
    return rec;
  }
  return cur;
}

/* ---------- 无尽深潜曲线（纯函数；无参版本仅 kind==='endless' 生效，否则恒等元） ---------- */
const V48_ENDLESS_WAVE_MAX = 200;
function v48EndlessL(w){
  if(w === undefined || w === null) w = (typeof S !== 'undefined' && S) ? (S.wave | 0) : 0;
  w = w | 0;
  if(w < 1) return 0;
  return clamp(Math.floor((w - 1) / 10) - 4, 0, 15);
}
function v48mEndlessActiveW(){ return (typeof S !== 'undefined' && S && S.kind === 'endless') ? (S.wave | 0) : 0; }
function v48EndlessHpMul(w){ const x = (w === undefined || w === null) ? v48mEndlessActiveW() : (w | 0); return Math.pow(1.06, v48EndlessL(x)); }
function v48EndlessCntAdd(w){ const x = (w === undefined || w === null) ? v48mEndlessActiveW() : (w | 0); return Math.ceil(v48EndlessL(x) / 4); }
function v48EndlessSpdMul(w){ const x = (w === undefined || w === null) ? v48mEndlessActiveW() : (w | 0); return Math.pow(1.01, v48EndlessL(x)); }
function v48EndlessRateMul(w){ const x = (w === undefined || w === null) ? v48mEndlessActiveW() : (w | 0); return 1 - 0.01 * v48EndlessL(x); }
function v48FmtScore(n){
  n = Math.max(0, Math.floor(+n || 0));
  if(n >= 1000000) return (Math.floor(n / 10000) / 100).toFixed(2) + 'M';
  if(n >= 100000) return (Math.floor(n / 100) / 10).toFixed(1) + 'K';
  return String(n);
}
function v48RushRank(t){
  t = Math.max(0, Math.round(+t || 0));
  if(t <= 180) return 'S';
  if(t <= 300) return 'A';
  if(t <= 450) return 'B';
  return 'C';
}

/* ---------- 守卫 ---------- */
function v48NoRunSave(){
  return !!(typeof S !== 'undefined' && S && (S.kind === 'weekly' || S.kind === 'bossrush' || S.kind === 'custom'));   // v49：custom 不写 tincan.run
}
const BR_WAVES = [10, 20, 30, 40, 50];

/* ---------- 结算：无尽封顶 / Boss Rush 通关 / 各模式记录 ---------- */
function v48EndlessFinish(){
  if(typeof S === 'undefined' || !S || S.kind !== 'endless' || S.endlessClear) return;
  S.endlessClear = 1;
  S.score = Math.min(S.score | 0, 999999999);
  const first = !S._runRecorded; S._runRecorded = true;
  v48mEndlessRecord();
  if(first) v46HistPut(false);
  S.mode = 'over';
  try{ clearRunSave(); }catch(e){}
  try{ SFX.clear(); }catch(e){}
}
function v48RushFinish(){
  if(typeof S === 'undefined' || !S || S.kind !== 'bossrush') return;
  if(S._rushDone) return;                               // 幂等：同一局只结算一次（防重复加分/重复发徽章）
  S._rushDone = 1;
  const t = Math.max(0, Math.round(S.brT || 0));
  S.score = Math.min(999999999, (S.score | 0) + 1000 + Math.max(0, 1200 - 4 * t));
  S.rushRank = v48RushRank(t);
  S.rushClear = 1;
  S.brReward = 0;
  v48mRushStore(1, S.rushRank, t);
  v47MetaGrant('rush:clear', 20, V48M_TXT.rushBadge);   // 首通 +20（幂等 key）
  if(!S._runRecorded){ S._runRecorded = true; v46HistPut(false); }
  S.mode = 'over';
  try{ SFX.clear(); }catch(e){}
}
function v48OnRunOverAlt(){
  if(S.kind === 'custom'){                                  // v49：自定义挑战 —— 只记本码最佳（tincan.custom），不写战绩/总最佳/元进度
    S._runRecorded = true;
    if(typeof v49cRecordRun === 'function') v49cRecordRun();
    S.mode = 'over';
    return;
  }
  const first = !S._runRecorded;
  S._runRecorded = true;
  if(S.kind === 'weekly'){
    if(first) v48mWeeklyRecord();
  } else if(S.kind === 'bossrush'){
    S.rushRank = S.rushRank || '—';
    v48mRushStore(0, '—', Math.round(S.brT || 0));
  } else if(S.kind === 'endless'){
    v48mEndlessRecord();
    if(S.kind === 'endless') v47MetaOnRunOver();          // 无尽：wave:30/50 照发（v47MetaOnBoss 内 gate 掉 weekly/bossrush）
  }
  v46HistPut(false);
  S.mode = 'over';
}

/* ---------- 开局 / 退出 ---------- */
function v48ExitAlt(){
  if(typeof S === 'undefined' || !S) return;
  if(S.kind === 'weekly' || S.kind === 'custom') grndRestore();   // v49：custom 也还原 grnd 随机流
  if(typeof S._altPrevDiff === 'number'){ OPT.diff = S._altPrevDiff; S._altPrevDiff = null; }
  S.kind = 'normal';                                       // 回到标题/其它模式：模式身份复位（下次开局由 reset 再清零）
}
function v48StartAlt(kind, opts){
  paused = false; settingsFromMenu = false;
  try{ if(typeof goFullscreen === 'function') goFullscreen(); }catch(e){}
  if(S.isDaily) v46ExitDaily();
  v48ExitAlt();
  S._altPrevDiff = OPT.diff | 0;
  if(kind === 'weekly'){ OPT.diff = 1; S.heat = 0; }
  else if(kind === 'custom'){ OPT.diff = clamp((opts && opts.diff) | 0, 0, 2); S.heat = 0; }   // v49：自定义挑战用码内难度、Heat 0
  else if(kind === 'bossrush'){ S.heat = 0; }
  else { S.heat = ASC.unlocked ? clamp(ASC.sel | 0, 0, V47_HEATMAX) : 0; }
  S.kind = kind;                           // 预置：reset 内的 clearRunSave 守卫读取 kind（周常/连战保留普通续玩档）
  reset();                                 // 清 tincan.run 与全部 S 状态（结尾把 v48 字段归零、kind='normal'）
  S.kind = kind;
  const wk = v48mIsoWeek(v46DateStr());
  S.runSeed = (kind === 'weekly') ? v48WeekSeed(wk)
            : (kind === 'custom') ? ((opts && opts.seed) >>> 0)
            : (URLSeed != null ? (URLSeed >>> 0) : (((Date.now() ^ Math.floor(Math.random() * 0xFFFFFFFF)) >>> 0) || 1));
  if(kind === 'weekly'){ S.mods = (opts && opts.mods) ? opts.mods.slice(0, 2) : v48WeekMods(wk); }
  if(kind === 'weekly' || kind === 'custom') grndSeed(S.runSeed);   // v49：custom 用码内种子接管随机流
  if(kind === 'custom'){ S.mods = (opts && opts.mods) ? opts.mods.slice(0, 3) : []; S.customCode = (opts && opts.code) ? String(opts.code) : ''; S.customDiff = OPT.diff | 0; }
  S._runId = v46Session + '-' + (++v46RunSeq); S._runRecorded = false; S._usedRevive = false; S.runCards = 0;
  S.startWave = 1;
  if(kind === 'bossrush'){
    S.wave = BR_WAVES[0] - 1; S.lives = 1; S.brStage = 0; S.brT = 0; S.brDown = 0; S.brReward = 0;
  } else S.wave = 0;
  v48ApplyStartMods();
  nextWave();                              // 设 S.theme/waveType/genMap/spawnQ/S.mode='play'（saveRun 已被守卫）
  if(kind === 'bossrush'){
    // 开局草稿：3 张里选 1 张（S.brReward=1 → clickCard 选完最后一张后回 play，不调 nextWave）
    S.brReward = 1; S.mode = 'cards'; S.runPicks = 1; S.runPickShown = 0; S.bonusPicks = 0; cards = pickCards();
  }
}
function v48StartWeekly(){ v48StartAlt('weekly'); }
function v48StartEndless(){ v48StartAlt('endless'); }
function v48StartBossRush(){ v48StartAlt('bossrush'); }

/* ---------- drop_ops：空降波型 / 场内落点 ---------- */
function v48WaveTypeFor(w){
  const wt = waveTypeFor(w);
  if(wt === 'rush' && v48Mod('drop_ops')) return 'drop';
  return wt;
}
function v48DropSpot(){
  for(let k = 0; k < 48; k++){
    const gx = rndi(3, GW - 3), gy = rndi(3, GH - 4);
    const t = tileIdx(gx, gy);
    if(t === BRICK || t === STEEL || t === WATER) continue;
    const px = gx * T + T / 2, py = gy * T + T / 2;
    if(Math.hypot(px - P.x, py - P.y) < 170) continue;     // 不贴脸空降
    return { x:px, y:py };
  }
  return freeSpot(170, false);
}

/* ---------- 标题「模式」chip + 模式面板（v48Modal） ---------- */
function v48ModeChipRect(){
  const r = { x:8, y:H - 32, w:96, h:24 };
  let B = null;
  try{ B = titleBtns(); }catch(e){ B = null; }
  if(B){
    for(let pass = 0; pass < 3; pass++){
      let hit = null;
      for(const k in B){
        const b = B[k]; if(!b) continue;
        if(r.x < b.x + b.w && r.x + r.w > b.x && r.y < b.y + b.h && r.y + r.h > b.y){ hit = b; break; }
      }
      if(!hit) break;
      const nw = Math.floor(hit.x - 4 - r.x);
      if(nw >= 48) r.w = nw;                               // 窄屏：按第二行按钮左边界收窄，保证不相交
      else { r.y = Math.max(4, hit.y - 4 - r.h); break; }
    }
  }
  return r;
}
function v48DrawModeChip(){
  const r = v48ModeChipRect();
  const T = ART.tok;
  const hv = !touchMode && inRect(mouse, r);
  uiPanel(r.x, r.y, r.w, r.h, { fill: hv ? 'rgba(42,52,60,0.95)' : 'rgba(20,24,28,0.88)', border: hv ? (T.primaryHi || '#FFDFA8') : (T.border || '#3A4A52'), stripe: 0 });
  cnFit(tr(V48M_TXT.chip), r.x + r.w / 2, r.y + r.h / 2 + 5, 13, hv ? (T.primaryHi || '#FFDFA8') : 'rgba(214,210,205,0.86)', 'center', r.w - 8, 'bold');
}
function v48mModesLayout(){
  const L = v46PanelLayout();
  const ids = ['daily', 'weekly', 'rush', 'endless', 'code'];
  const rh = 44, gap = 8, y0 = L.py + 70, x = L.px + 20, w = L.pw - 40;
  const rows = [];
  for(let i = 0; i < ids.length; i++) rows.push({ id: ids[i], x: x, y: y0 + i * (rh + gap), w: w, h: rh });
  return { L: L, rows: rows };
}
function v48mAchUnlocked(id){
  try{ const a = v46AchLoad(); return !!(a && a.unlocked && a.unlocked[id]); }catch(e){ return false; }
}
function v48mRowInfo(id){
  if(id === 'daily'){
    let best = 0;
    try{ best = v46DailyLoad().best | 0; }catch(e){ best = 0; }
    const aff = (typeof v48DailyAffix === 'function') ? v48DailyAffix(v46DateStr()) : '';
    const m = aff ? v48mAffixName(aff) : '—';
    return { title: V46_TXT.daily, sub: v48mFmt(V48M_TXT.dailySub, { n: best, m: m }), locked: false, lock: '' };
  }
  if(id === 'weekly'){
    const wk = v48mIsoWeek(v46DateStr());
    const rec = v48mWeeklyLoad().weeks[wk] || { best: 0 };
    const mods = v48WeekMods(wk);
    return { title: v48mFmt(V48M_TXT.weeklyRow, { wk: wk }),
      sub: v48mFmt(V48M_TXT.weeklyRowSub, { a: v48mAffixName(mods[0]), b: v48mAffixName(mods[1]), n: rec.best | 0 }),
      locked: !v48mAchUnlocked('daily_done'), lock: V48M_TXT.lockWeekly };
  }
  if(id === 'rush'){
    const b = v48mRushLoad().best[String(OPT.diff | 0)] || null;
    return { title: V48M_TXT.rushRow, sub: v48mFmt(V48M_TXT.rushRowSub, { r: b ? b.rank : '—', s: b ? (b.score | 0) : 0 }),
      locked: !v48mAchUnlocked('boss_first'), lock: V48M_TXT.lockRush };
  }
  if(id === 'endless'){
    const d = OPT.diff | 0;
    const h = ASC.unlocked ? clamp(ASC.sel | 0, 0, V47_HEATMAX) : 0;
    const b = v48mEndlessLoad().best[d + '-' + h] || null;
    return { title: V48M_TXT.endlessRow,
      sub: v48mFmt(V48M_TXT.endlessRowSub, { w: b ? (b.wave | 0) : 0, s: b ? (b.score | 0) : 0, diff: tr((DIFF[d] || DIFF[1]).n), heat: h }),
      locked: !v48mAchUnlocked('wave_20'), lock: V48M_TXT.lockEndless };
  }
  return { title: V48M_TXT.codeRow, sub: V48M_TXT.codeSub, locked: false, lock: '' };
}
function v48DrawModal(){
  if(!v48Modal) return;
  if(v48Modal === 'code'){ if(typeof v48DrawCodeModal === 'function') v48DrawCodeModal(); return; }
  if(v48Modal !== 'modes') return;
  const T = ART.tok;
  const G = v48mModesLayout(), L = G.L;
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,11,0.80)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  uiPanel(L.px, L.py, L.pw, L.ph, { fill: 'rgba(12,16,20,0.985)', main: true, accent: T.accent || '#74CFC6', border: T.border || '#3A4A52' });
  txt('MODES', L.px + 24, L.py + 33, 18, T.primaryHi || '#FFDFA8');
  cnFit(tr(V48M_TXT.title), L.px + L.pw - 104, L.py + 32, 14, T.muted || '#A7B2B8', 'right', 200);
  for(const r of G.rows){
    const info = v48mRowInfo(r.id);
    const hv = !touchMode && inRect(mouse, r);
    const locked = info.locked;
    uiPanel(r.x, r.y, r.w, r.h, {
      fill: locked ? 'rgba(16,19,23,0.72)' : (hv ? 'rgba(42,52,60,0.96)' : 'rgba(20,24,28,0.92)'),
      main: !locked && hv, accent: T.primary,
      border: locked ? 'rgba(86,94,102,0.7)' : (hv ? (T.primaryHi || '#FFDFA8') : (T.border || '#3A4A52')),
      stripe: locked ? 0 : undefined
    });
    ctx.save();
    if(locked) ctx.globalAlpha = 0.62;
    cnFit(tr(info.title), r.x + 16, r.y + Math.round(r.h * 0.44), 16, locked ? 'rgba(206,204,200,0.85)' : (T.primaryHi || '#FFDFA8'), 'left', r.w - (locked ? 110 : 32), 'bold');
    cnFit(info.sub, r.x + 16, r.y + Math.round(r.h * 0.80), 12, locked ? 'rgba(186,184,180,0.85)' : 'rgba(240,236,226,0.86)', 'left', r.w - 32);
    ctx.restore();
    if(locked) cnFit('✕ ' + tr(V46_TXT.locked), r.x + r.w - 14, r.y + Math.round(r.h * 0.44), 12, 'rgba(150,158,168,0.88)', 'right', 100);
  }
  if(typeof v481DrawModesFooter === 'function') v481DrawModesFooter(L);   // v48.1：面板底部解锁进度 + 玩法一句话
  uiBtn(L.close, V46_TXT.close, { fs: 14 });
}
function v48ClickModal(p){
  if(v48Modal === 'code') return;
  if(v48Modal !== 'modes') return;
  const G = v48mModesLayout(), L = G.L;
  if(inRect(p, L.close) || !inRect(p, { x: L.px, y: L.py, w: L.pw, h: L.ph })){ v48Modal = ''; SFX.ui(); return; }
  for(const r of G.rows){
    if(!inRect(p, r)) continue;
    const info = v48mRowInfo(r.id);
    if(info.locked){ v46Toast(tr(info.lock)); SFX.ui(); return; }   // 锁定：toast 条件原文，不启动
    SFX.pick();
    if(r.id === 'daily'){ v48Modal = ''; startGame(1, true); }
    else if(r.id === 'weekly'){ v48Modal = ''; v48StartWeekly(); }
    else if(r.id === 'rush'){ v48Modal = ''; v48StartBossRush(); }
    else if(r.id === 'endless'){ v48Modal = ''; v48StartEndless(); }
    else if(r.id === 'code'){
      if(typeof v48OpenCodeInput === 'function') v48OpenCodeInput();   // 55 提供（HTML input 浮层）
      else v46Toast(tr(V48M_TXT.codeUnavailable));
    }
    return;
  }
}

/* ---------- 结算页（weekly / bossrush / endless）与点击 ---------- */
function v48mOverLayout(){
  const L = v46OverDailyLayout();
  return { reset: L.reset, copy: L.copy, home: L.home, titleY: L.titleY, scoreY: L.scoreY, tagY: L.tagY, hintY: L.hintY };
}
function v48DrawOverAlt(){
  const T = ART.tok;
  const OL = v48mOverLayout();
  const hintCol = 'rgba(167,178,184,0.72)';
  if(S.kind === 'custom'){                                  // v49：自定义挑战结算屏（几何同 weekly）
    const code = String(S.customCode || '');
    const cd = (typeof S.customDiff === 'number') ? S.customDiff : (OPT.diff | 0);
    const mods = (typeof v49cModsLabel === 'function') ? v49cModsLabel(S.mods || []) : '';
    let best = 0;
    try{ const b = (typeof v49cBest === 'function') ? v49cBest(code) : null; best = b ? (b.score | 0) : 0; }catch(e){ best = 0; }
    txt('GAME OVER', W / 2, OL.titleY, 50, T.danger || '#FF5A5F', 'center');
    txt(String(S.score | 0), W / 2, OL.scoreY, 40, T.primaryHi || '#FFDFA8', 'center');
    cnFit(v49cFmt(V49C_TXT.overTag, { code: code || '—', diff: tr((DIFF[clamp(cd | 0, 0, 2)] || DIFF[1]).n), mods: mods || '—', best: best }), W / 2, OL.tagY, 17, T.accent || '#74CFC6', 'center', W - 60, 'bold');
    uiBtn(OL.reset, V49C_TXT.overBtn1, { main: true, fs: Math.min(24, Math.round(OL.reset.h * 0.42)) });
    uiBtn(OL.copy, V46_TXT.copyBtn, { main: false, fs: Math.min(22, Math.round(OL.copy.h * 0.42)) });
    uiBtn(OL.home, V46_TXT.overDailyBtn2, { main: false, fs: Math.min(22, Math.round(OL.home.h * 0.42)) });
    cnFit(V49C_TXT.overHint, W / 2, OL.hintY, 14, hintCol, 'center', W - 40);
    return;
  }
  if(S.kind === 'weekly'){
    const wk = v48mIsoWeek(v46DateStr());
    const rec = v48mWeeklyLoad().weeks[wk] || { best: 0 };
    const mods = (S.mods && S.mods.length === 2) ? S.mods : v48WeekMods(wk);
    txt('GAME OVER', W / 2, OL.titleY, 50, T.danger || '#FF5A5F', 'center');
    txt(String(S.score | 0), W / 2, OL.scoreY, 40, T.primaryHi || '#FFDFA8', 'center');
    cnFit(v48mFmt(V48M_TXT.overWeeklyTag, { wk: wk, a: v48mAffixName(mods[0]), b: v48mAffixName(mods[1]), best: rec.best | 0, n: v48mWeeklyRecentBest() }), W / 2, OL.tagY, 17, T.accent || '#74CFC6', 'center', W - 60, 'bold');
    uiBtn(OL.reset, V48M_TXT.overWeeklyBtn1, { main: true, fs: Math.min(24, Math.round(OL.reset.h * 0.42)) });
    uiBtn(OL.copy, V46_TXT.copyBtn, { main: false, fs: Math.min(22, Math.round(OL.copy.h * 0.42)) });
    uiBtn(OL.home, V46_TXT.overDailyBtn2, { main: false, fs: Math.min(22, Math.round(OL.home.h * 0.42)) });
    cnFit(V48M_TXT.overWeeklyHint, W / 2, OL.hintY, 14, hintCol, 'center', W - 40);
    return;
  }
  if(S.kind === 'bossrush'){
    const cleared = !!S.rushClear;
    const bt = Math.max(0, Math.round(S.brT || 0));
    const tstr = v46Pad2(Math.floor(bt / 60)) + ':' + v46Pad2(bt % 60);
    const best = v48mRushLoad().best[String(OPT.diff | 0)] || null;
    const rank = cleared ? (S.rushRank || v48RushRank(bt)) : '—';
    txt(cleared ? 'ALL CLEAR' : tr(V48M_TXT.rushBroken), W / 2, OL.titleY, cleared ? 54 : 44, cleared ? (T.primaryHi || '#FFDFA8') : (T.danger || '#FF5A5F'), 'center');
    txt(String(S.score | 0), W / 2, OL.scoreY, 40, T.primaryHi || '#FFDFA8', 'center');
    cnFit(v48mFmt(V48M_TXT.overRushTag, { r: rank, t: tstr, score: S.score | 0, bs: best ? (best.score | 0) : 0, br: best ? best.rank : '—', st: (S.brStage | 0) + 1 }), W / 2, OL.tagY, 17, T.accent || '#74CFC6', 'center', W - 60, 'bold');
    uiBtn(OL.reset, V48M_TXT.rushAgain, { main: true, fs: Math.min(24, Math.round(OL.reset.h * 0.42)) });
    uiBtn(OL.copy, V46_TXT.overDailyBtn2, { main: false, fs: Math.min(22, Math.round(OL.copy.h * 0.42)) });
    cnFit(V48M_TXT.rushHint, W / 2, OL.hintY, 14, hintCol, 'center', W - 40);
    return;
  }
  if(S.kind === 'endless'){
    const b = v48mEndlessBest();
    const sc = S.score | 0;
    const scStr = (sc >= 100000) ? v48FmtScore(sc) : String(sc);
    const bw = b ? (b.wave | 0) : 0, bs = b ? (b.score | 0) : 0;
    const tagTpl = S.endlessClear ? V48M_TXT.overEndlessClearTag : V48M_TXT.overEndlessTag;
    txt(S.endlessClear ? 'ENDLESS CLEAR' : 'GAME OVER', W / 2, OL.titleY, S.endlessClear ? 46 : 50, S.endlessClear ? (T.primaryHi || '#FFDFA8') : (T.danger || '#FF5A5F'), 'center');
    txt(scStr, W / 2, OL.scoreY, 40, T.primaryHi || '#FFDFA8', 'center');
    cnFit(v48mFmt(tagTpl, { wave: S.wave | 0, score: scStr, kills: S.kills | 0, bw: bw, bs: bs }), W / 2, OL.tagY, 17, T.accent || '#74CFC6', 'center', W - 60, 'bold');
    uiBtn(OL.reset, V48M_TXT.endlessAgain, { main: true, fs: Math.min(24, Math.round(OL.reset.h * 0.42)) });
    uiBtn(OL.copy, V46_TXT.overDailyBtn2, { main: false, fs: Math.min(22, Math.round(OL.copy.h * 0.42)) });
    cnFit(V48M_TXT.endlessHint, W / 2, OL.hintY, 14, hintCol, 'center', W - 40);
    return;
  }
}
function v48OverClick(p){
  const OL = v48mOverLayout();
  if(S.kind === 'custom'){                                  // v49：再战本码 / 复制成绩 / 返回标题
    if(inRect(p, OL.reset)){ SFX.pick(); if(typeof v49cRestart === 'function'){ v49cRestart(); } else { v48ExitAlt(); } return; }
    if(inRect(p, OL.copy)){ SFX.ui(); v48mCopyResult((typeof v49cShareText === 'function') ? v49cShareText() : ''); return; }
    if(inRect(p, OL.home)){ SFX.ui(); v48ExitAlt(); S.mode = 'title'; return; }
    return;
  }
  if(S.kind === 'weekly'){
    if(inRect(p, OL.reset)){ SFX.pick(); v48ExitAlt(); v48StartWeekly(); return; }
    if(inRect(p, OL.copy)){ SFX.ui(); v48mCopyResult(v48WeeklyShareText()); return; }
    if(inRect(p, OL.home)){ SFX.ui(); v48ExitAlt(); S.mode = 'title'; return; }
    return;
  }
  if(S.kind === 'bossrush'){
    if(inRect(p, OL.reset)){ SFX.pick(); v48ExitAlt(); v48StartBossRush(); return; }
    if(inRect(p, OL.copy)){ SFX.ui(); v48ExitAlt(); S.mode = 'title'; return; }
    return;
  }
  if(S.kind === 'endless'){
    if(inRect(p, OL.reset)){ SFX.pick(); v48ExitAlt(); v48StartEndless(); return; }
    if(inRect(p, OL.copy)){ SFX.ui(); v48ExitAlt(); S.mode = 'title'; return; }
    return;
  }
}

/* ---------- 测试/调试钩子（增量挂载；daily 线的 __v48 字段由 55 自己挂） ---------- */
window.__v48 = Object.assign(window.__v48 || {}, {
  mods: V48_MODS,
  modOf: v48Mod,
  weekSeed: v48WeekSeed,
  weekMods: v48WeekMods,
  weekly: v48mWeeklyLoad,
  rush: v48mRushLoad,
  endless: v48mEndlessLoad,
  startWeekly: v48StartWeekly,
  startBossRush: v48StartBossRush,
  startEndless: v48StartEndless,
  endlessMods: function(w){ return { L: v48EndlessL(w), hp: v48EndlessHpMul(w), cntAdd: v48EndlessCntAdd(w), spd: v48EndlessSpdMul(w), rateMul: v48EndlessRateMul(w) }; },
  devJump: function(w){ if(typeof S === 'undefined' || S.kind !== 'endless') return false; S.wave = Math.max(0, (w | 0) - 1); nextWave(); return true; },
  /* 以下为测试/截图便利接口（不属于设计契约） */
  isoWeek: v48mIsoWeek,
  chipRect: v48ModeChipRect,
  rows: function(){ return v48mModesLayout().rows; },
  rowInfo: function(id){ return v48mRowInfo(id); },
  overLayout: v48mOverLayout,
  rushRank: v48RushRank,
  fmtScore: v48FmtScore,
  weeklyShare: v48WeeklyShareText,
  exitAlt: v48ExitAlt,
  overClick: v48OverClick,
  clickModal: v48ClickModal,
  applyMods: v48ApplyStartMods,
  annotateSpawnQ: v48AnnotateSpawnQ,
  waveTypeFor: v48WaveTypeFor,
  dropSpot: v48DropSpot,
  rushFinish: v48RushFinish,
  endlessFinish: v48EndlessFinish,
  state: function(){ return { kind:S.kind, mods:(S.mods || []).slice(), modal:v48Modal, brStage:S.brStage | 0, brT:+(+S.brT || 0).toFixed(3), brReward:S.brReward | 0, brDown:S.brDown | 0, brClear:S.rushClear ? 1 : 0, rushRank:S.rushRank || '', reroll:S.v48Reroll ? { w:S.v48Reroll.w, n:S.v48Reroll.n } : null, endlessClear:S.endlessClear | 0 }; }
});
