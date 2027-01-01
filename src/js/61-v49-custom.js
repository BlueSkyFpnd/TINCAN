/* ============================================================
   v49 A 线：自定义挑战码 UGC（61-v49-custom.js）
   - 码制 TINCAN-C-<seed7>-<meta3>-<chk4>（Crockford Base32，复用 V48_CODE_ALPHABET / v48NormCode）
     seed7：uint32 little-endian 5bit 组（7 字符 35bit，末字符仅低 2 bit 有效）
     meta3：meta = diff(2bit) | mask(11bit) << 2；mask 位序固定为 V49C_MOD_IDS（= Object.keys(V48_MODS)）
     chk4 ：FNV-1a32('TINCAN-CUSTOM|' + seed7 + meta3) 低 20bit（每 5bit 一字符）
   - 本周精选 v49cFeatured(wk)：纯函数、确定性、每周轮换（3 条：diff 0/1/2，词缀 1/2/3）
   - 本码最佳：唯一新存档键 tincan.custom（{v:1,best:{[code]:{score,wave,ts}},recent:[…≤8]}，best ≤32 条）
   - custom 局不写 tincan.run / tincan.history / tincan.best / 徽章；只在结算时记本码最佳
   - 文案：V49C_TXT（中文原文）+ 模块末尾 Object.assign(EN, …)（EN 值不含汉字）
   ============================================================ */
const V49C_KEY = 'tincan.custom';
const V49C_MAX_CODES = 32;
const V49C_RECENT_MAX = 8;
const V49C_PREFIX = 'TINCAN-C-';
const V49C_HASH_PREFIX = 'TINCAN-CUSTOM|';
const V49C_SEED_FALLBACK = 0x9E3779B9;
const V49C_MOD_IDS = ['elite_watch','altar_plus','heavy_shells','light_treads','iron_skin','no_dash','bounty_rush','no_boss_tide','tight_draft','glass_cannon','drop_ops'];

const V49C_TXT = {
  title: '自定义挑战',
  picksTitle: '本周精选 {wk}',
  feat: '精选 {i}',
  featWord: '精选',
  randomBtn: '随机挑战',
  diffWord: '难度',
  modWord: '词缀',
  codeWord: '挑战码',
  overTag: '自定义 · {code} · {diff} · 词缀 {mods} · 本码最佳 {best}',
  overBtn1: '再战本码',
  overHint: '同一挑战码同一局 · 把码发给朋友比分数',
  share: 'TINCAN 自定义挑战 {code} · 难度 {diff} · 词缀 {mods} · 第 {wave} 波 · 得分 {score} · 本码最佳 {best} · {url}',
  modeTag: '自定义挑战',
  subCard: '{diff} · {mods}',
  lnCode: '挑战码 {code}',
  lnCustomBest: '本码最佳 {best}',
  lnDiffMods: '{diff} · 词缀 {mods}',
  errFormat: '自定义挑战码格式无效（TINCAN-C-XXXXXXX-XXX-XXXX）',
  errChecksum: '校验失败，请检查是否抄全',
  errSeed: '种子无效',
  errDiff: '难度无效',
  errMods: '词缀需为 1–3 个'
};

/* ---------- 小工具 ---------- */
function v49cTr(s){ return (typeof tr === 'function') ? tr(s) : s; }
function v49cFmt(tpl, o){
  let out = v49cTr(tpl);
  if(o) for(const k in o) out = out.split('{' + k + '}').join(String(o[k]));
  return out;
}
function v49cFnv(s){
  let h = 0x811C9DC5;
  for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function v49cAlphabet(){ return (typeof V48_CODE_ALPHABET === 'string' && V48_CODE_ALPHABET.length === 32) ? V48_CODE_ALPHABET : '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; }
function v49cPos(v){ const n = parseInt(v, 10); return (isFinite(n) && n > 0) ? Math.floor(n) : 0; }
function v49cDiffIdx(v){
  let d = parseInt(v, 10);
  if(!isFinite(d)) d = 1;
  return Math.max(0, Math.min(2, d));
}
function v49cDiffName(d){ return v49cTr((DIFF[v49cDiffIdx(d)] || DIFF[1]).n); }

/* ---------- 词缀名串（规范序 → '名 + 名'；空 → '—' 由调用方决定） ---------- */
function v49cModName(id){
  if(typeof v48mAffixName === 'function') return v48mAffixName(id);
  if(typeof v48AffixName === 'function') return v48AffixName(id);
  return String(id == null ? '' : id);
}
function v49cModsLabel(mods){
  const a = (mods && mods.length) ? mods : [];
  const out = [];
  for(const id of a) out.push(v49cModName(id));
  return out.join(' + ');
}

/* ---------- 码制 ---------- */
function v49cNormSpec(spec){
  const s = (spec && typeof spec === 'object') ? spec : {};
  let seed = 0;
  try{ seed = (Number(s.seed) >>> 0); }catch(e){ seed = 0; }
  const mods = [];
  if(Array.isArray(s.mods)){
    for(const m of s.mods){
      if(typeof m === 'string' && V49C_MOD_IDS.indexOf(m) >= 0 && mods.indexOf(m) < 0) mods.push(m);
    }
  }
  mods.sort(function(a, b){ return V49C_MOD_IDS.indexOf(a) - V49C_MOD_IDS.indexOf(b); });
  if(mods.length > 3) mods.length = 3;
  const diff = v49cDiffIdx(s.diff);
  return { seed: seed >>> 0, mods: mods, diff: diff };
}
function v49cMaskOf(mods){
  let mask = 0;
  for(const m of mods){ const b = V49C_MOD_IDS.indexOf(m); if(b >= 0) mask |= (1 << b); }
  return mask & 0x7FF;
}
function v49cMake(spec){
  const n = v49cNormSpec(spec);
  const A = v49cAlphabet();
  let seed7 = '';
  for(let i = 0; i < 6; i++) seed7 += A[(n.seed >>> (5 * i)) & 31];
  seed7 += A[(n.seed >>> 30) & 3];
  const mask = v49cMaskOf(n.mods);
  const meta = ((n.diff & 3) | (mask << 2)) & 0x7FFF;
  const meta3 = A[meta & 31] + A[(meta >> 5) & 31] + A[(meta >> 10) & 31];
  const payload = seed7 + meta3;
  const h = v49cFnv(V49C_HASH_PREFIX + payload);
  let chk = '';
  for(let i = 0; i < 4; i++) chk += A[(h >>> (5 * i)) & 31];
  return V49C_PREFIX + seed7 + '-' + meta3 + '-' + chk;
}
function v49cParse(str){
  const fail = function(reason){ return { ok:false, spec:null, code:'', reason:reason }; };
  const A = v49cAlphabet();
  let s = '';
  try{
    s = (typeof v48NormCode === 'function') ? String(v48NormCode(str) || '') : String(str == null ? '' : str).replace(/\s+/g, '').replace(/-/g, '').toUpperCase();
  }catch(e){ s = ''; }
  if(s.length !== 15 || s.charAt(0) !== 'C') return fail('format');
  const ix = [];
  for(let i = 1; i < 15; i++){
    const v = A.indexOf(s.charAt(i));
    if(v < 0) return fail('format');
    ix.push(v);
  }
  if(ix[6] >= 4) return fail('format');                 // seed7 末字符只有低 2 bit 有效
  const payload = s.slice(1, 11);                       // seed7 + meta3
  const h = v49cFnv(V49C_HASH_PREFIX + payload);
  let chk = '';
  for(let i = 0; i < 4; i++) chk += A[(h >>> (5 * i)) & 31];
  if(chk !== s.slice(11, 15)) return fail('checksum');
  const meta = ix[7] | (ix[8] << 5) | (ix[9] << 10);
  if(((meta >> 13) & 3) !== 0) return fail('format');   // meta 只用低 13 bit
  const diff = meta & 3;
  if(diff === 3) return fail('diff');
  const seed = ((ix[0] | (ix[1] << 5) | (ix[2] << 10) | (ix[3] << 15) | (ix[4] << 20) | (ix[5] << 25)) | ((ix[6] & 3) << 30)) >>> 0;
  if(seed === 0) return fail('seed');
  const mask = (meta >> 2) & 0x7FF;
  const mods = [];
  let cnt = 0;
  for(let b = 0; b < 11; b++){ if(mask & (1 << b)){ cnt++; mods.push(V49C_MOD_IDS[b]); } }
  if(cnt < 1 || cnt > 3) return fail('mods');
  const spec = { seed: seed, mods: mods, diff: diff };
  return { ok:true, spec:spec, code: v49cMake(spec), reason:'' };
}
function v49cErrText(res){
  let reason = '';
  if(res && typeof res === 'object') reason = String(res.reason || '');
  else if(typeof res === 'string') reason = res;
  if(reason === 'checksum') return v49cTr(V49C_TXT.errChecksum);
  if(reason === 'seed') return v49cTr(V49C_TXT.errSeed);
  if(reason === 'diff') return v49cTr(V49C_TXT.errDiff);
  if(reason === 'mods') return v49cTr(V49C_TXT.errMods);
  if(reason === 'empty'){
    const e = (typeof V48D_TXT !== 'undefined' && V48D_TXT && V48D_TXT.codeEmpty) ? V48D_TXT.codeEmpty : V49C_TXT.errFormat;
    return v49cTr(e);
  }
  return v49cTr(V49C_TXT.errFormat);
}

/* ---------- 本周精选（纯函数、确定性；仅依赖 wk 字符串） ---------- */
function v49cWeek(){
  let d = '';
  try{ d = (typeof v46DateStr === 'function') ? String(v46DateStr()) : ''; }catch(e){ d = ''; }
  if(!/^\d{8}$/.test(d)) return '';
  if(typeof v48mIsoWeek === 'function') return String(v48mIsoWeek(d));
  if(typeof v48IsoWeek === 'function') return String(v48IsoWeek(d));
  return '';
}
function v49cFeatured(wk){
  if(wk === undefined || wk === null || wk === '') wk = v49cWeek();
  wk = String(wk);
  const out = [];
  for(let i = 0; i < 3; i++){
    let seed = v49cFnv('TINCAN-CUSTOM-FEATURED|' + wk + '|' + i) >>> 0;
    if(seed === 0) seed = V49C_SEED_FALLBACK;
    const n = i + 1;
    const used = [];
    for(let k = 0; k < n; k++){
      let idx = v49cFnv('TINCAN-CUSTOM-FEATURED|' + wk + '|' + i + '|m' + k) % V49C_MOD_IDS.length;
      let guard = 0;
      while(used.indexOf(V49C_MOD_IDS[idx]) >= 0 && guard < 22){ idx = (idx + 1) % V49C_MOD_IDS.length; guard++; }
      used.push(V49C_MOD_IDS[idx]);
    }
    const spec = v49cNormSpec({ seed: seed, mods: used, diff: i });
    const code = v49cMake(spec);
    out.push({ idx: i, seed: spec.seed, mods: spec.mods.slice(), diff: spec.diff, code: code });
  }
  return out;
}
function v49cRandomSpec(){
  const seed = (Math.floor(Math.random() * 0xFFFFFFFE) + 1) >>> 0;
  const n = 1 + Math.floor(Math.random() * 3);
  const pool = V49C_MOD_IDS.slice();
  const mods = [];
  for(let k = 0; k < n && pool.length; k++){
    const j = Math.floor(Math.random() * pool.length);
    mods.push(pool.splice(j, 1)[0]);
  }
  const cur = (typeof OPT !== 'undefined' && OPT) ? (OPT.diff | 0) : 1;
  return v49cNormSpec({ seed: seed, mods: mods, diff: cur });
}

/* ---------- tincan.custom 存档（唯一新键；防御式读写） ---------- */
function v49cDefaults(){ return { v:1, best:{}, recent:[] }; }
function v49cIsCanonCode(code){
  const s = String(code == null ? '' : code);
  if(!/^TINCAN-C-[0-9A-Z]{7}-[0-9A-Z]{3}-[0-9A-Z]{4}$/.test(s)) return false;
  const A = v49cAlphabet();
  const body = s.slice(9).replace(/-/g, '');
  for(let i = 0; i < body.length; i++) if(A.indexOf(body.charAt(i)) < 0) return false;
  return true;
}
function v49cTrimBest(best){
  const keys = Object.keys(best).sort(function(a, b){ return ((best[a] && best[a].ts) | 0) - ((best[b] && best[b].ts) | 0); });
  while(keys.length > V49C_MAX_CODES) delete best[keys.shift()];
  return best;
}
function v49cSanitize(d){
  const o = v49cDefaults();
  if(d && typeof d === 'object' && !Array.isArray(d)){
    if(d.best && typeof d.best === 'object' && !Array.isArray(d.best)){
      for(const k in d.best){
        if(!Object.prototype.hasOwnProperty.call(d.best, k)) continue;
        if(!v49cIsCanonCode(k)) continue;
        const b = d.best[k];
        if(!b || typeof b !== 'object') continue;
        o.best[k] = { score: v49cPos(b.score), wave: v49cPos(b.wave), ts: v49cPos(b.ts) };
      }
    }
    v49cTrimBest(o.best);
    if(Array.isArray(d.recent)){
      for(const c of d.recent){
        if(typeof c !== 'string') continue;
        if(!o.best[c]) continue;
        if(o.recent.indexOf(c) >= 0) continue;
        if(o.recent.length >= V49C_RECENT_MAX) break;
        o.recent.push(c);
      }
    }
  }
  return o;
}
function v49cLoad(){
  let d = null;
  try{ d = JSON.parse(load(V49C_KEY) || 'null'); }catch(e){ d = null; }
  return v49cSanitize(d);
}
function v49cSave(o){
  const clean = v49cSanitize(o);
  try{ store(V49C_KEY, JSON.stringify(clean)); }catch(e){}
  return clean;
}
function v49cBest(code){
  if(!code) return null;
  let key = String(code);
  if(!v49cIsCanonCode(key)){
    try{ const r = v49cParse(key); if(r && r.ok) key = r.code; }catch(e){}
  }
  const db = v49cLoad();
  const b = db.best[key];
  return b ? { score: b.score | 0, wave: b.wave | 0 } : null;
}
/* 只在 custom 结算调用：score 优先、同分 wave 大者优；刷新 recent（去重、最近在前 ≤8）；best ≤32（ts 最旧淘汰） */
function v49cRecordRun(){
  if(typeof S === 'undefined' || !S) return null;
  const code = String(S.customCode || '');
  if(!code || !v49cIsCanonCode(code)) return null;
  const score = Math.max(0, Math.floor(+S.score || 0));
  const wave = Math.max(0, Math.floor(+S.wave || 0));
  const runKey = String(S._runId || '') + '|' + code;
  if(S._v49cRecKey === runKey && S._v49cRecScore === score && S._v49cRecWave === wave) return null;   // 同一局同一结果重复调用：幂等
  S._v49cRecKey = runKey; S._v49cRecScore = score; S._v49cRecWave = wave;
  const db = v49cLoad();
  const cur = db.best[code];
  let changed = false;
  if(!cur || score > cur.score || (score === cur.score && wave > cur.wave)){
    db.best[code] = { score: score, wave: wave, ts: Date.now() };
    changed = true;
  }
  const rc = [code];
  for(const c of db.recent) if(c !== code && rc.indexOf(c) < 0 && db.best[c]) rc.push(c);
  while(rc.length > V49C_RECENT_MAX) rc.pop();
  db.recent = rc;
  v49cTrimBest(db.best);
  if(db.recent.indexOf(code) < 0) db.recent.unshift(code);
  const saved = v49cSave(db);
  const b = saved.best[code] || null;
  return b ? { score: b.score | 0, wave: b.wave | 0, changed: changed } : null;
}

/* ---------- 分享文案 ---------- */
function v49cShareText(){
  const s = (typeof S !== 'undefined' && S) ? S : {};
  const code = String(s.customCode || '');
  const cd = (typeof s.customDiff === 'number') ? s.customDiff : ((typeof OPT !== 'undefined' && OPT) ? (OPT.diff | 0) : 1);
  const mods = v49cModsLabel(s.mods || []);
  const b = code ? v49cBest(code) : null;
  return v49cFmt(V49C_TXT.share, {
    code: code || '—',
    diff: v49cDiffName(cd),
    mods: mods || '—',
    wave: (s.wave | 0),
    score: (s.score | 0),
    best: b ? (b.score | 0) : 0,
    url: (typeof V46_SITE_URL === 'string') ? V46_SITE_URL : ''
  });
}

/* ---------- 开局 / 重开 ---------- */
function v49cCloseOverlays(){
  try{
    if(typeof v48CodeInputOpen !== 'undefined' && v48CodeInputOpen && typeof v48CloseCodeInput === 'function') v48CloseCodeInput();
  }catch(e){}
  try{ if(typeof v46Panel !== 'undefined' && v46Panel) v46Panel = null; }catch(e){}
}
function v49cStart(spec){
  const ns = v49cNormSpec(spec);
  const code = v49cMake(ns);
  const rc = v49cParse(code);
  if(!rc.ok) return false;                       // seed=0 / 无词缀等非法 spec：不开局
  if(typeof v48StartAlt !== 'function') return false;
  v49cCloseOverlays();
  v48StartAlt('custom', { seed: rc.spec.seed, mods: rc.spec.mods.slice(), diff: rc.spec.diff, code: code });
  return true;
}
function v49cStartFeatured(i){
  i = parseInt(i, 10); if(!isFinite(i)) i = 0; i = Math.max(0, Math.min(2, i));
  const list = v49cFeatured();
  const f = list[i];
  if(!f) return false;
  return v49cStart(f);
}
function v49cStartRandom(){
  return v49cStart(v49cRandomSpec());
}
function v49cRestart(){
  const s = (typeof S !== 'undefined' && S) ? S : null;
  if(!s) return false;
  const code = String(s.customCode || '');
  if(!code) return false;
  const rc = v49cParse(code);
  if(!rc.ok) return false;
  if(typeof v48ExitAlt === 'function') v48ExitAlt();
  return v49cStart(rc.spec);
}

/* ---------- 浮层 DOM 标签（55 调用；EN 走英文分支，确保无汉字） ---------- */
function v49cModWord(n){
  if(typeof LANG === 'string' && LANG === 'en') return (n === 1) ? 'Modifier' : 'Modifiers';
  return v49cTr(V49C_TXT.modWord);
}
function v49cFeatLabel(i){
  i = parseInt(i, 10); if(!isFinite(i)) i = 0; i = Math.max(0, Math.min(2, i));
  let f = null;
  try{ f = v49cFeatured()[i]; }catch(e){ f = null; }
  const n = (f && f.mods && f.mods.length) ? f.mods.length : (i + 1);
  const diffName = v49cDiffName(f ? f.diff : i);
  if(typeof LANG === 'string' && LANG === 'en') return 'Pick ' + (i + 1) + ' · ' + diffName + ' · ' + n + ' ' + v49cModWord(n);
  return v49cTr(V49C_TXT.featWord) + ' ' + (i + 1) + ' · ' + diffName + ' · ' + n + ' ' + v49cModWord(n);
}
function v49cRandomLabel(){
  return v49cTr(V49C_TXT.randomBtn);
}

/* ---------- 英文词典（EN 整串查表；EN 值不得含汉字） ---------- */
const EN_V49C = {
  '自定义挑战': 'Custom Challenge',
  '本周精选 {wk}': "This week's picks {wk}",
  '精选 {i}': 'Pick {i}',
  '精选': 'Pick',
  '随机挑战': 'Random Challenge',
  '难度': 'Difficulty',
  '词缀': 'Modifier',
  '挑战码': 'Code',
  '自定义 · {code} · {diff} · 词缀 {mods} · 本码最佳 {best}': 'Custom · {code} · {diff} · Modifiers {mods} · Best on this code {best}',
  '再战本码': 'Retry This Code',
  '同一挑战码同一局 · 把码发给朋友比分数': 'Same code, same run · send it to a friend and compare scores',
  'TINCAN 自定义挑战 {code} · 难度 {diff} · 词缀 {mods} · 第 {wave} 波 · 得分 {score} · 本码最佳 {best} · {url}': 'TINCAN Custom Challenge {code} · {diff} · Modifiers {mods} · Wave {wave} · Score {score} · Best on this code {best} · {url}',
  '{diff} · {mods}': '{diff} · {mods}',
  '挑战码 {code}': 'Code {code}',
  '本码最佳 {best}': 'Best on this code {best}',
  '{diff} · 词缀 {mods}': '{diff} · Modifiers {mods}',
  '自定义挑战码格式无效（TINCAN-C-XXXXXXX-XXX-XXXX）': 'Invalid custom challenge code (TINCAN-C-XXXXXXX-XXX-XXXX)',
  '校验失败，请检查是否抄全': 'Checksum mismatch — check you copied the whole code',
  '种子无效': 'Invalid seed',
  '难度无效': 'Invalid difficulty',
  '词缀需为 1–3 个': 'Needs 1–3 modifiers',
  '每日码 TINCAN-YYYYMMDD-XXXX · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX': 'Daily TINCAN-YYYYMMDD-XXXX · Custom TINCAN-C-XXXXXXX-XXX-XXXX'
};
Object.assign(EN, EN_V49C);

/* ---------- QA 钩子（契约 §2.5 固定导出名） ---------- */
window.__v49Custom = Object.assign(window.__v49Custom || {}, {
  modIds: V49C_MOD_IDS.slice(),
  make: v49cMake,
  parse: v49cParse,
  normSpec: v49cNormSpec,
  errText: v49cErrText,
  fmt: v49cFmt,
  week: v49cWeek,
  featured: v49cFeatured,
  randomSpec: v49cRandomSpec,
  load: v49cLoad,
  save: v49cSave,
  best: v49cBest,
  record: v49cRecordRun,
  shareText: v49cShareText,
  start: v49cStart,
  startFeatured: v49cStartFeatured,
  startRandom: v49cStartRandom,
  restart: v49cRestart,
  featLabel: v49cFeatLabel,
  modsLabel: v49cModsLabel,
  texts: V49C_TXT,
  key: V49C_KEY,
  state: function(){ return { kind:S.kind, code:S.customCode || '', diff:OPT.diff|0, customDiff:S.customDiff|0, seed:S.runSeed>>>0, mods:(S.mods || []).slice(), wave:S.wave|0, score:S.score|0, mode:S.mode }; }
});
