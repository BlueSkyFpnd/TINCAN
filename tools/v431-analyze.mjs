#!/usr/bin/env node
/* TINCAN v43.1 早期曲线统计分析 / 验收矩阵工具（纯分析：不启动浏览器、不改游戏/仿真器文件）
 *
 * 职责：读取哨兵 tools/early-sim-v431.mjs 的报告（schema tincan-v431-early-sim-v1）或任意 JSON/JSONL
 *       run 列表，输出：
 *         - 单文件摘要：reports/v431/analysis/<stem>.summary.json + .md
 *         - 配对对比：  reports/v431/analysis/<cand>_vs_<base>.compare.json + .md
 *      所有阈值默认「未锁定」：n 工具不内置任何达标口径；只有显式传入 --thresholds=<已签字文件>
 *      且文件 signed=true、规则填了数字时才给出 pass/fail。
 *
 * 用法：
 *   node tools/v431-analyze.mjs --input=reports/v431/early_baseline_v43.json
 *   node tools/v431-analyze.mjs --input=A.json,B.jsonl [--out-dir=reports/v431/analysis] [--name=xxx]
 *   node tools/v431-analyze.mjs --baseline=reports/v431/early_baseline_v43.json \
 *        --candidate=reports/v431/early_candidate_v431.json [--thresholds=reports/v431/analysis/thresholds.signed.json]
 *   node tools/v431-analyze.mjs --self-test
 * 选项：--bootstrap=2000（重采样次数，0=关闭） --seed=431（bootstrap 随机种子） --quiet
 *
 * 兼容输入：
 *   1) tincan-v431-early-sim-v1（主口径，哨兵 early-sim-v431.mjs）：{candidate,config,strategies,strategyHashes,summary,runs[]}
 *   2) 哨兵/变体 run 数组：{runs:[...]} 或顶层数组 或 JSONL（每行一个 run 或 {runs:[...]}）
 *   3) 旧 balance-sim.mjs 形状（tag/clearedWaves/clears[{w,t,hp,hurts}]）：仅作解析冒烟，标记 legacy，
 *      不作 seed 结论（旧工具未重绑 _grnd，clears 只保留末 4 波）。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const TOOL_PATH = fileURLToPath(import.meta.url);
const TOOL_VERSION = 'v431-analyze/1.0.0';
const ROOT = process.cwd();
const DIFF_NAMES = ['简单', '普通', '困难'];
const WAVES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TYPES = ['grunt', 'fast', 'sniper', 'heavy', 'boss'];
const Z95 = 1.959963984540054;
const SHA256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const rn = (x, d = 6) => (x === null || x === undefined || !Number.isFinite(Number(x)) ? null : Number(Number(x).toFixed(d)));

/* -------------------------------------------------------------------------- */
/* 0. CLI                                                                     */
/* -------------------------------------------------------------------------- */
function parseArgs(argv) {
  const out = { _: [], input: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const eq = a.indexOf('=');
    let k, v;
    if (eq > 0) { k = a.slice(2, eq); v = a.slice(eq + 1); }
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) { k = a.slice(2); v = argv[++i]; }
    else { k = a.slice(2); v = 'true'; }
    if (k === 'input') out.input.push(v); else out[k] = v;
  }
  return out;
}
const HELP = `TINCAN v43.1 统计分析工具 ${TOOL_VERSION}
  --input=FILE[,FILE2|JSONL]   单文件摘要（可多个）
  --baseline=FILE --candidate=FILE[,FILE2]   配对对比（按 strategy+diff+seed 配对）
  --out-dir=DIR                输出目录（默认 reports/v431/analysis）
  --name=STEM                  单文件输出名前缀（默认取输入文件名去扩展名）
  --bootstrap=N                bootstrap 重采样次数（默认 2000；0 关闭）
  --seed=N                     bootstrap PRNG 种子（默认 431，报告内记录）
  --thresholds=FILE            可选：已签字的阈值文件（默认不加载，任何规则未签字=待签）
  --self-test                  运行内置自检（不读写游戏文件）
  --quiet                      少打印
`;

/* -------------------------------------------------------------------------- */
/* 1. Math / statistics helpers                                               */
/* -------------------------------------------------------------------------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t = t + Math.imul(t ^ (t >>> 7), t | 61) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function quantileSorted(sorted, p) {
  if (!sorted.length) return null;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}
const meanOf = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
const medianOf = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return quantileSorted(s, 0.5); };
function wilson(k, n) {
  if (!n) return { lo: null, hi: null };
  const z = Z95, p = k / n, z2 = z * z;
  const den = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / den;
  return { lo: Math.max(0, center - half), hi: Math.min(1, center + half) };
}
function rateObj(k, n) {
  if (!n) return { k: 0, n: 0, p: null, ci95: [null, null] };
  const w = wilson(k, n);
  return { k, n, p: rn(k / n), ci95: [rn(w.lo), rn(w.hi)] };
}
function unavailableRate() { return { available: false, k: null, n: 0, p: null, ci95: [null, null] }; }
function dist(values) {
  const a = values.filter((v) => v !== null && v !== undefined && Number.isFinite(v)).slice().sort((x, y) => x - y);
  if (!a.length) return { n: 0, min: null, p25: null, median: null, p75: null, p90: null, max: null, mean: null, sd: null };
  const mean = meanOf(a);
  const sd = a.length > 1 ? Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / (a.length - 1)) : 0;
  return {
    n: a.length, min: rn(a[0]), p25: rn(quantileSorted(a, 0.25)), median: rn(quantileSorted(a, 0.5)),
    p75: rn(quantileSorted(a, 0.75)), p90: rn(quantileSorted(a, 0.9)), max: rn(a[a.length - 1]), mean: rn(mean), sd: rn(sd),
  };
}
function percentileCI(values, alpha = 0.05) {
  const a = values.filter((v) => v !== null && v !== undefined && Number.isFinite(v)).slice().sort((x, y) => x - y);
  if (a.length < 2) return null;
  return [rn(quantileSorted(a, alpha / 2)), rn(quantileSorted(a, 1 - alpha / 2))];
}
function bootStatFromValues(values, stat, B, rng) {
  const pool = values.filter((v) => v !== null && v !== undefined && Number.isFinite(v));
  const n = pool.length;
  if (!n || !(B > 0)) return null;
  const out = [];
  for (let b = 0; b < B; b++) {
    const s = new Array(n);
    for (let i = 0; i < n; i++) s[i] = pool[(rng() * n) | 0];
    const v = stat(s);
    if (v !== null && Number.isFinite(v)) out.push(v);
  }
  return percentileCI(out);
}
/* 按“行”重采样：每行可贡献 0..k 个观测（池化时长一轮多波）；行=一个 seed 的 run */
function bootStatFromRows(rowArrays, stat, B, rng) {
  const rows = rowArrays.map((a) => (Array.isArray(a) ? a.filter((v) => v !== null && v !== undefined && Number.isFinite(v)) : []));
  const n = rows.length;
  const totalObs = rows.reduce((s, a) => s + a.length, 0);
  if (!n || !totalObs || !(B > 0)) return null;
  const out = [];
  for (let b = 0; b < B; b++) {
    const vals = [];
    for (let i = 0; i < n; i++) {
      const arr = rows[(rng() * n) | 0];
      for (let j = 0; j < arr.length; j++) vals.push(arr[j]);
    }
    if (!vals.length) continue;
    const v = stat(vals);
    if (v !== null && Number.isFinite(v)) out.push(v);
  }
  return percentileCI(out);
}
function contSummary(rowVals, { B = 0, rng = null } = {}) {
  const rows = rowVals.map((v) => (v === null || v === undefined || !Number.isFinite(v) ? [] : [v]));
  const flat = rows.flat();
  if (!flat.length) return { available: false, ...dist([]), ci95Mean: null, ci95Median: null };
  const d = dist(flat);
  let ci95Mean = null, ci95Median = null;
  if (B > 0 && rng) {
    ci95Mean = bootStatFromRows(rows, meanOf, B, rng);
    ci95Median = bootStatFromRows(rows, medianOf, B, rng);
  }
  return { available: true, ...d, ci95Mean, ci95Median };
}
function compressSeeds(list) {
  const a = [...new Set(list)].sort((x, y) => x - y);
  if (!a.length) return '';
  const parts = [];
  let s = a[0], prev = a[0];
  const flush = () => { parts.push(s === prev ? String(s) : `${s}-${prev}`); };
  for (let i = 1; i < a.length; i++) {
    if (a[i] === prev + 1) { prev = a[i]; continue; }
    flush(); s = prev = a[i];
  }
  flush();
  return parts.join(',');
}

/* -------------------------------------------------------------------------- */
/* 2. Input loading & normalization                                          */
/* -------------------------------------------------------------------------- */
function readMaybeJsonl(file) {
  const buf = fs.readFileSync(file);
  const text = buf.toString('utf8').replace(/^\uFEFF/, '');
  const ext = path.extname(file).toLowerCase();
  let obj = null, jsonl = false;
  if (ext !== '.jsonl' && ext !== '.ndjson') {
    try { obj = JSON.parse(text); } catch (_) { obj = null; }
  }
  if (obj === null) {
    jsonl = true;
    const recs = [];
    const lines = text.split(/\r?\n/);
    for (let ln = 0; ln < lines.length; ln++) {
      const s = lines[ln].trim(); if (!s) continue;
      let v;
      try { v = JSON.parse(s); } catch (e) { throw new Error(`${file}:${ln + 1} JSONL 解析失败: ${e.message}`); }
      if (Array.isArray(v)) recs.push(...v);
      else if (v && Array.isArray(v.runs)) recs.push(...v.runs);
      else recs.push(v);
    }
    obj = recs;
  }
  return { obj, jsonl, bytes: buf.length, sha256: SHA256(buf) };
}

function normalizeClear(c, legacy, unfinished = false) {
  if (!c || typeof c !== 'object') return null;
  const wave = Number.isFinite(Number(c.wave)) ? Number(c.wave) : (Number.isFinite(Number(c.w)) ? Number(c.w) : null);
  if (wave === null) return null;
  if (legacy) {
    const t = Number.isFinite(Number(c.t)) ? Number(c.t) : null;
    return {
      wave, status: unfinished ? 'unfinished' : 'cleared', durationSec: t,
      durationApprox: false, forcedWaveTimeoutClear: false, forcedWaveTimeoutRule: false,
      normalDuration: !unfinished && t !== null && t > 0,
      hurts: null, hpLost: null, damageRaw: null, revives: null, hurtBlocked: null,
      hpStart: null, hpEnd: Number.isFinite(Number(c.hp)) ? Number(c.hp) : null,
      expectedTotal: null, observedTotal: null, expectedByType: null, observedByType: null,
      observedByAffix: null, withAffix: null, splitChildrenTotal: null, bossSpawnWallSec: null,
      legacyCumulativeHurts: Number.isFinite(Number(c.hurts)) ? Number(c.hurts) : null,
      waveType: null, typeName: null,
    };
  }
  const status = typeof c.status === 'string' ? c.status : (unfinished ? 'unfinished' : 'cleared');
  const dur = Number.isFinite(Number(c.durationSec)) && c.durationSec !== null ? Number(c.durationSec) : null;
  const approx = !!c.durationApprox;
  const forced = !!c.forcedWaveTimeoutClear;
  const exp = c.expectedPlanned && typeof c.expectedPlanned === 'object' ? c.expectedPlanned : null;
  const obs = c.observedPlanned && typeof c.observedPlanned === 'object' ? c.observedPlanned : null;
  const normalDuration = status === 'cleared' && dur !== null && dur > 0 && !approx && !forced;
  const numOrNull = (v) => (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
  return {
    wave, status, durationSec: dur, durationApprox: approx, forcedWaveTimeoutClear: forced,
    forcedWaveTimeoutRule: !!c.forcedWaveTimeoutRule, normalDuration,
    hurts: numOrNull(c.hurts), hpLost: numOrNull(c.hpLost), damageRaw: numOrNull(c.damageRaw), revives: numOrNull(c.revives), hurtBlocked: numOrNull(c.hurtBlocked),
    hpStart: numOrNull(c.hpStart), hpEnd: numOrNull(c.hpEnd),
    expectedTotal: exp && Number.isFinite(Number(exp.total)) ? Number(exp.total) : null,
    observedTotal: obs && Number.isFinite(Number(obs.total)) ? Number(obs.total) : null,
    expectedByType: exp && exp.byType && typeof exp.byType === 'object' ? exp.byType : null,
    observedByType: obs && obs.byType && typeof obs.byType === 'object' ? obs.byType : null,
    observedByAffix: obs && obs.byAffix && typeof obs.byAffix === 'object' ? obs.byAffix : null,
    withAffix: obs && Number.isFinite(Number(obs.withAffix)) ? Number(obs.withAffix) : null,
    splitChildrenTotal: c.splitChildren && Number.isFinite(Number(c.splitChildren.total)) ? Number(c.splitChildren.total) : null,
    bossSpawnWallSec: numOrNull(c.bossSpawnWallSec), waveType: c.type || null, typeName: c.typeName || null,
  };
}

function normalizeRun(raw, ctx) {
  const legacy = ctx.legacy;
  const numOrNull = (v) => (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
  const strategy = String(raw.strategy ?? raw.policy ?? ctx.defaultStrategy ?? 'unspecified');
  const diff = Number(raw.diff);
  const seed = Number.isFinite(Number(raw.seed)) ? Number(raw.seed) : null;
  const clears = (Array.isArray(raw.clears) ? raw.clears : []).map((c) => normalizeClear(c, legacy, false)).filter(Boolean);
  const unfinishedWave = raw.unfinishedWave ? normalizeClear(raw.unfinishedWave, legacy, true) : null;

  let gameOver, status, timedOut = null, completed = null;
  if (legacy) {
    gameOver = !!raw.over;
    status = gameOver ? 'game_over' : 'unknown';
  } else {
    status = typeof raw.status === 'string' ? raw.status : (raw.over ? 'game_over' : (raw.completed ? 'cleared_to_stop' : (raw.timedOut ? 'timeout' : 'unknown')));
    gameOver = status === 'game_over';
    timedOut = typeof raw.timedOut === 'boolean' ? raw.timedOut : (status === 'timeout' ? true : null);
    completed = typeof raw.completed === 'boolean' ? raw.completed : (status === 'cleared_to_stop' ? true : null);
  }

  let gameOverWave = numOrNull(raw.gameOverWave);
  if (gameOverWave === null && gameOver) gameOverWave = numOrNull(raw.finalWave ?? raw.overWave ?? raw.wave);
  if (legacy) gameOverWave = gameOver ? numOrNull(raw.wave) : null;

  const maxWaveEntered = numOrNull(raw.maxWaveEntered);
  const enteredKnown = maxWaveEntered !== null;
  const legacyCleared = numOrNull(raw.cleared ?? raw.clearedWaves);

  let reachedW10 = null, w10Cleared = null, w10PickCount = null, bossWin = null;
  if (legacy) {
    const lc = legacyCleared ?? (clears.length ? Math.max(...clears.map((c) => c.wave)) : null);
    reachedW10 = lc !== null ? (lc >= 10 || (gameOver && gameOverWave !== null && gameOverWave >= 10)) : null;
    w10Cleared = lc !== null ? lc >= 10 : null;
    w10PickCount = null;
    bossWin = null;
  } else {
    if (typeof raw.reachedW10 === 'boolean') reachedW10 = raw.reachedW10;
    else if (raw.w10 && typeof raw.w10.reached === 'boolean') reachedW10 = raw.w10.reached;
    else {
      const ws = clears.map((c) => c.wave);
      if (unfinishedWave) ws.push(unfinishedWave.wave);
      if (gameOverWave !== null) ws.push(gameOverWave);
      reachedW10 = ws.length ? ws.some((w) => w >= 10) : null;
    }
    if (typeof raw.w10Cleared === 'boolean') w10Cleared = raw.w10Cleared;
    else if (raw.w10 && typeof raw.w10.cardsEntered === 'boolean') w10Cleared = raw.w10.cardsEntered;
    else if (clears.some((c) => c.wave === 10)) w10Cleared = clears.some((c) => c.wave === 10 && c.status === 'cleared');
    const picks = Array.isArray(raw.picks) ? raw.picks : null;
    w10PickCount = numOrNull(raw.w10PickCount);
    if (w10PickCount === null && picks) w10PickCount = picks.filter((p) => Number(p && p.wave) === 10).length;
    if (typeof raw.bossWin === 'boolean') bossWin = raw.bossWin;
    else if (w10Cleared !== null) bossWin = !!(w10Cleared && w10PickCount !== null && w10PickCount >= 3 && timedOut !== true);
  }

  const picksList = Array.isArray(raw.picks) ? raw.picks : null;
  const firstDownField = Object.prototype.hasOwnProperty.call(raw, 'firstDownWave');
  const boss = raw.boss && typeof raw.boss === 'object' ? {
    spawned: !!raw.boss.spawned, phase2Entered: !!raw.boss.phase2Entered, killed: !!raw.boss.killed,
    killByWaveTimeoutRule: !!raw.boss.killByWaveTimeoutRule, aliveAtFailure: raw.boss.aliveAtFailure === true,
  } : null;

  return {
    legacy, strategy, diff, seed,
    runKey: raw.runKey || `${strategy}:d${diff}:s${seed}`,
    status, gameOver, timedOut, completed,
    gameOverWave, firstDownWave: firstDownField ? numOrNull(raw.firstDownWave) : null, hasFirstDownField: firstDownField,
    simSec: numOrNull(raw.simSec ?? raw.sec),
    hurts: numOrNull(raw.hurts), hpLost: numOrNull(raw.hpLost), damageRaw: numOrNull(raw.damageRaw), hurtBlocked: numOrNull(raw.hurtBlocked),
    revives: numOrNull(raw.revives), downs: numOrNull(raw.downs),
    totalKills: numOrNull(raw.totalKills ?? raw.kills), totalScore: numOrNull(raw.totalScore ?? raw.score),
    reachedW10, w10Cleared, w10PickCount, bossWin,
    enteredKnown, maxWaveEntered,
    legacyCleared, legacyFinalWave: numOrNull(raw.wave), legacyMode: raw.mode || null,
    clears, unfinishedWave, picks: picksList, boss,
    fileSha256: raw.fileSha256 || null, strategyVersion: raw.strategyVersion || null,
  };
}

function normalizeReport(file) {
  const abs = path.resolve(ROOT, file);
  if (!fs.existsSync(abs)) throw new Error(`输入文件不存在: ${abs}`);
  const { obj, jsonl, bytes, sha256 } = readMaybeJsonl(abs);
  let top = {}, rawRuns;
  if (Array.isArray(obj)) rawRuns = obj;
  else if (obj && typeof obj === 'object') {
    top = obj;
    if (Array.isArray(obj.runs)) rawRuns = obj.runs;
    else if (Array.isArray(obj.records)) rawRuns = obj.records;
    else if (Array.isArray(obj.results)) rawRuns = obj.results;
    else throw new Error(`无法识别输入结构（缺 runs/records/results 数组）: ${file}; keys=${Object.keys(obj).slice(0, 12).join(',')}`);
  } else throw new Error(`无法解析输入: ${file}`);
  if (!rawRuns.length) throw new Error(`输入中没有任何 run: ${file}`);

  const sample = rawRuns.find((x) => x && typeof x === 'object') || {};
  const recognizable = rawRuns.filter((x) => x && typeof x === 'object' && x.seed !== undefined && x.diff !== undefined).length;
  const hasWaveClears = Array.isArray(sample.clears) && sample.clears[0] && typeof sample.clears[0] === 'object';
  const legacyClearShape = hasWaveClears && ('w' in sample.clears[0]) && !('wave' in sample.clears[0]);
  const legacyRunShape = !('strategy' in sample) && ('clearedWaves' in sample || 'tag' in sample || legacyClearShape);
  const looksLegacy = legacyRunShape && !(top.schema === 'tincan-v431-early-sim-v1');
  const schema = top.schema || (jsonl ? 'jsonl-runs' : (looksLegacy ? 'legacy-balance-sim' : 'array-of-runs'));
  if (!recognizable) throw new Error(`输入 runs 不含 seed/diff，疑似不是平衡仿真报告（拒绝把性能报告当仿真分析）: ${file}`);
  if (looksLegacy && typeof sample.strategy !== 'string' && top.schema && top.schema !== 'legacy-balance-sim') {
    /* schema 自报非 legacy 但形状像旧 run：以字段为准做提示 */
  }

  const defaultStrategy = looksLegacy ? 'legacy_demo' : 'unspecified';
  const errorRuns = [], validRuns = [], dupKeys = [];
  const seen = new Set();
  let rawErrorCount = 0;
  for (const raw of rawRuns) {
    if (raw && raw.error) { rawErrorCount++; errorRuns.push({ strategy: raw.strategy ?? null, diff: raw.diff ?? null, seed: raw.seed ?? null, error: String(raw.error) }); continue; }
    if (!raw || typeof raw !== 'object') { rawErrorCount++; errorRuns.push({ error: 'non-object run' }); continue; }
    const run = normalizeRun(raw, { legacy: looksLegacy, defaultStrategy });
    if (run.seed === null || !Number.isFinite(run.seed) || !Number.isFinite(run.diff) || run.diff < 0 || run.diff > 2) {
      rawErrorCount++; errorRuns.push({ strategy: run.strategy, diff: run.diff, seed: run.seed, error: '缺少合法 seed/diff' }); continue;
    }
    run.diff = run.diff | 0;
    const key = `${run.strategy}:d${run.diff}:s${run.seed}`;
    if (seen.has(key)) { dupKeys.push(key); continue; }
    seen.add(key); run.key = key; run.groupKey = `${run.strategy}|d${run.diff}`;
    validRuns.push(run);
  }

  const cfg = top.config && typeof top.config === 'object' ? top.config : null;
  const meta = {
    file: rel(abs), absolutePath: abs, bytes, sha256, schema, jsonl,
    tool: top.tool || null, toolVersion: top.toolVersion || null, toolSha256: top.toolSha256 || null,
    generatedAt: top.generatedAt || null, git: top.git || null, runsSha256: top.runsSha256 || null,
    candidate: top.candidate && typeof top.candidate === 'object' ? { file: top.candidate.file ?? null, bytes: top.candidate.bytes ?? null, sha256: top.candidate.sha256 ?? null } : null,
    config: cfg ? {
      seeds: cfg.seeds ?? null, diffs: cfg.diffs ?? null, strategies: cfg.strategies ?? null,
      maxSec: cfg.maxSec ?? null, stopWave: cfg.stopWave ?? null, dt: cfg.dt ?? null,
      loadout: cfg.loadout ?? null, loadoutLabel: cfg.loadoutLabel ?? null, rng: cfg.rng ?? null,
      tutorialDisabled: cfg.tutorialDisabled ?? null, persistence: cfg.persistence ?? null, coreIds: cfg.coreIds ?? null,
    } : null,
    strategies: top.strategies || null, strategyHashes: top.strategyHashes || null,
    legacy: looksLegacy,
    legacyNote: looksLegacy ? '旧 balance-sim.mjs 形状：未重绑 _grnd、clears 仅保留末 4 波、无策略/选卡/敌人构成字段；只作解析冒烟，不作 seed 结论。' : null,
  };
  return { meta, runs: validRuns, errorRuns, rawCount: rawRuns.length, rawErrorCount, dupKeys };
}

/* -------------------------------------------------------------------------- */
/* 3. Group / report summaries                                               */
/* -------------------------------------------------------------------------- */
function structureFacts(valid) {
  const anyObs = valid.some((x) => x.clears.some((c) => c.status === 'cleared' && c.observedByType));
  const w1Boss = { max: null, mean: null, samples: 0 }, w2Boss = { max: null, mean: null, samples: 0 };
  const typeAt = (w, type) => {
    const counts = [];
    for (const x of valid) for (const c of x.clears) if (c.wave === w && c.status === 'cleared' && c.observedByType && c.observedByType[type] !== undefined && c.observedByType[type] !== null) counts.push(Number(c.observedByType[type]));
    if (!counts.length) return { max: null, mean: null, samples: 0 };
    return { max: Math.max(...counts), mean: rn(meanOf(counts), 3), samples: counts.length };
  };
  const fastShareAt = (w) => {
    const shares = [];
    for (const x of valid) for (const c of x.clears) {
      if (c.wave !== w || c.status !== 'cleared' || !c.observedByType || c.observedTotal === null || !c.observedTotal) continue;
      shares.push(Number(c.observedByType.fast || 0) / c.observedTotal);
    }
    return shares.length ? { mean: rn(meanOf(shares), 4), samples: shares.length } : { mean: null, samples: 0 };
  };
  const affixRange = (a, b) => {
    const perRun = valid.map((x) => x.clears.filter((c) => c.status === 'cleared' && c.wave >= a && c.wave <= b && c.withAffix !== null));
    const clears = perRun.flat();
    return {
      samples: clears.length,
      clearsWithAnyAffix: clears.filter((c) => c.withAffix > 0).length,
      runsWithAnyAffix: perRun.filter((cs) => cs.some((c) => c.withAffix > 0)).length,
      withAffixTotal: clears.reduce((s, c) => s + c.withAffix, 0),
    };
  };
  const w1Sniper = typeAt(1, 'sniper'), w1Heavy = typeAt(1, 'heavy'), w2Sniper = typeAt(2, 'sniper'), w2Heavy = typeAt(2, 'heavy');
  const w1Fast = typeAt(1, 'fast'), w1Grunt = typeAt(1, 'grunt');
  w1Boss.max = typeAt(1, 'boss').max; w1Boss.samples = w1Sniper.samples; w2Boss.max = typeAt(2, 'boss').max; w2Boss.samples = w2Sniper.samples;
  const w3Sniper = typeAt(3, 'sniper'), w3Heavy = typeAt(3, 'heavy');
  const w4Sniper = typeAt(4, 'sniper'), w4Heavy = typeAt(4, 'heavy');
  const w1to10 = affixRange(1, 10), w1to9 = affixRange(1, 9), w10 = affixRange(10, 10), w11 = affixRange(11, 11);
  const checks = [];
  const add = (id, name, ok, evidence) => checks.push({ id, name, ok, status: ok === null ? 'insufficient_data' : (ok ? 'pass' : 'fail'), evidence });
  if (!anyObs) {
    for (const [id, name] of [['S1a', 'W1 仅 grunt'], ['S1b', 'W2 仅 grunt+fast'], ['S1', 'W1–W2 无狙击/重装'], ['S2', 'W3 狙击≤2 且无重装'], ['S3', 'W4 重装≤2'], ['S4', 'W1–10 无随机词缀'], ['S5', 'W11 起才出现词缀']]) add(id, name, null, '无 observedPlanned.byType 数据（legacy 或未采集）');
  } else {
    add('S1a', 'W1 仅 grunt', w1Sniper.samples > 0 && w1Fast.max === 0 && w1Sniper.max === 0 && w1Heavy.max === 0 && w1Boss.max === 0,
      `W1 各兵种最大值：grunt=${w1Grunt.max} fast=${w1Fast.max} sniper=${w1Sniper.max} heavy=${w1Heavy.max} boss=${w1Boss.max}（n=${w1Sniper.samples}）`);
    add('S1b', 'W2 仅 grunt+fast', w2Sniper.samples > 0 && w2Sniper.max === 0 && w2Heavy.max === 0 && w2Boss.max === 0,
      `W2 各兵种最大值：sniper=${w2Sniper.max} heavy=${w2Heavy.max} boss=${w2Boss.max}（n=${w2Sniper.samples}）`);
    add('S1', 'W1–W2 无狙击/重装', w1Sniper.max === 0 && w1Heavy.max === 0 && w2Sniper.max === 0 && w2Heavy.max === 0,
      `W1 sniper max=${w1Sniper.max} heavy max=${w1Heavy.max}；W2 sniper max=${w2Sniper.max} heavy max=${w2Heavy.max}`);
    add('S2', 'W3 狙击≤2 且无重装', w3Sniper.max !== null && w3Sniper.max <= 2 && w3Heavy.max === 0, `W3 sniper max=${w3Sniper.max}（n=${w3Sniper.samples}） heavy max=${w3Heavy.max}`);
    add('S3', 'W4 重装≤2', w4Heavy.max !== null && w4Heavy.max <= 2, `W4 heavy max=${w4Heavy.max}（n=${w4Heavy.samples}） sniper max=${w4Sniper.max}`);
    add('S4', 'W1–10 无随机词缀', w1to10.samples > 0 ? w1to10.clearsWithAnyAffix === 0 : null, `W1–10 已清样本 ${w1to10.samples}，其中带词缀 ${w1to10.clearsWithAnyAffix}（runs ${w1to10.runsWithAnyAffix}），词缀总数 ${w1to10.withAffixTotal}`);
    add('S5', 'W11 起才出现词缀', w11.samples > 0 ? (w10.withAffixTotal === 0) : null, w11.samples > 0 ? `W11 清波样本 ${w11.samples}；W10 词缀总数 ${w10.withAffixTotal}` : '无 W11 清波样本（stopWave≤10 或未到达）→ 待长局数据');
  }
  return {
    available: anyObs, w1Grunt, w1Fast, w1Sniper, w1Heavy, w1Boss, w2Sniper, w2Heavy, w2Boss, w2FastShare: fastShareAt(2), w3Sniper, w3Heavy, w4Sniper, w4Heavy,
    affix: { w1to10, w1to9, w10, w11 }, checks,
  };
}

function summarizeGroup(valid, { strategy, diff, B = 0, rng = null }) {
  const n = valid.length;
  const rateMaybe = (pred, available) => (available ? rateObj(valid.reduce((k, x) => k + (pred(x) ? 1 : 0), 0), n) : unavailableRate());
  const gameOvers = valid.filter((x) => x.gameOver);
  const earlyCnt = (a, b) => gameOvers.filter((x) => x.gameOverWave !== null && x.gameOverWave >= a && x.gameOverWave <= b).length;

  const reachedAvail = valid.some((x) => x.reachedW10 !== null);
  const w10ClearedAvail = valid.some((x) => x.w10Cleared !== null);
  const bossWinAvail = valid.some((x) => x.bossWin !== null);
  const firstDownAvail = valid.some((x) => x.hasFirstDownField);
  const timedOutAvail = valid.some((x) => x.timedOut !== null);
  const completedAvail = valid.some((x) => x.completed !== null);
  const enteredAvail = valid.some((x) => x.enteredKnown);
  const reached = valid.filter((x) => x.reachedW10 === true);
  const w10c = valid.filter((x) => x.w10Cleared === true);
  const wins = valid.filter((x) => x.bossWin === true);

  const outcomes = {
    gameOver: rateMaybe((x) => x.gameOver, true),
    earlyGameOver: {
      w1to3: rateMaybe((x) => x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 3, true),
      w1to5: rateMaybe((x) => x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 5, true),
      w1to10: rateMaybe((x) => x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 10, true),
      unknownWave: gameOvers.filter((x) => x.gameOverWave === null).length,
    },
    firstDown: {
      available: firstDownAvail,
      w1to3: firstDownAvail ? rateObj(valid.filter((x) => x.firstDownWave !== null && x.firstDownWave >= 1 && x.firstDownWave <= 3).length, n) : unavailableRate(),
      w1to5: firstDownAvail ? rateObj(valid.filter((x) => x.firstDownWave !== null && x.firstDownWave >= 1 && x.firstDownWave <= 5).length, n) : unavailableRate(),
      any: firstDownAvail ? rateObj(valid.filter((x) => x.firstDownWave !== null).length, n) : unavailableRate(),
    },
    timedOut: rateMaybe((x) => x.timedOut === true, timedOutAvail),
    completed: rateMaybe((x) => x.completed === true, completedAvail),
    reachedW10: rateMaybe((x) => x.reachedW10 === true, reachedAvail),
    w10Cleared: {
      all: rateMaybe((x) => x.w10Cleared === true, w10ClearedAvail),
      givenReached: reachedAvail && raised(w10ClearedAvail) ? rateObj(w10c.length, reached.length) : unavailableRate(),
    },
    bossWin: {
      all: rateMaybe((x) => x.bossWin === true, bossWinAvail),
      givenReached: reachedAvail && bossWinAvail ? rateObj(wins.filter((x) => x.reachedW10 === true).length, reached.length) : unavailableRate(),
      givenW10Cleared: w10ClearedAvail && bossWinAvail ? rateObj(wins.filter((x) => x.w10Cleared === true).length, w10c.length) : unavailableRate(),
    },
  };
  function raised(b) { return b === true; }

  const damage = {
    hurtsPerRun: contSummary(valid.map((x) => x.hurts), { B, rng }),
    hpLostPerRun: contSummary(valid.map((x) => x.hpLost), { B, rng }),
    damageRawPerRun: contSummary(valid.map((x) => x.damageRaw), { B, rng }),
    revivesPerRun: contSummary(valid.map((x) => x.revives), { B, rng }),
    hurtBlockedTotal: valid.reduce((s, x) => s + (x.hurtBlocked || 0), 0),
    hurtsTotal: valid.reduce((s, x) => s + (x.hurts || 0), 0),
    hpLostTotal: valid.reduce((s, x) => s + (x.hpLost || 0), 0),
    damageRawTotal: valid.reduce((s, x) => s + (x.damageRaw || 0), 0),
    revivesTotal: valid.reduce((s, x) => s + (x.revives || 0), 0),
    runsWithRevive: valid.filter((x) => (x.revives || 0) > 0).length,
    killsPerRun: contSummary(valid.map((x) => x.totalKills), { B: 0 }),
  };
  const simSec = contSummary(valid.map((x) => x.simSec), { B, rng });

  const waves = {};
  let flagForced = 0, flagApprox = 0, flagInvalid = 0, flagNormal = 0;
  for (const w of WAVES) {
    const clearsAll = valid.flatMap((x) => x.clears.filter((c) => c.wave === w));
    const cleared = clearsAll.filter((c) => c.status === 'cleared');
    const normal = cleared.filter((c) => c.normalDuration);
    const forced = cleared.filter((c) => c.forcedWaveTimeoutClear);
    const approxOnly = cleared.filter((c) => c.durationApprox && !c.forcedWaveTimeoutClear);
    const invalid = cleared.filter((c) => !c.forcedWaveTimeoutClear && !c.durationApprox && !(c.durationSec > 0));
    flagForced += forced.length; flagApprox += approxOnly.length; flagInvalid += invalid.length; flagNormal += normal.length;
    const rowDur = valid.map((x) => { const c = x.clears.find((c2) => c2.wave === w && c2.normalDuration); return c ? c.durationSec : null; });
    const dur = dist(normal.map((c) => c.durationSec));
    if (B > 0 && rng && dur.n) {
      dur.ci95Median = bootStatFromRows(rowDur.map((v) => (v === null ? [] : [v])), medianOf, B, rng);
      dur.ci95Mean = bootStatFromRows(rowDur.map((v) => (v === null ? [] : [v])), meanOf, B, rng);
    }
    const runsCleared = valid.filter((x) => x.clears.some((c) => c.wave === w && c.status === 'cleared')).length;
    const entered = enteredAvail ? valid.filter((x) => x.enteredKnown && x.maxWaveEntered >= w).length : null;
    const incomplete = valid.filter((x) => x.unfinishedWave && x.unfinishedWave.wave === w);

    const obsClears = cleared.filter((c) => c.observedTotal !== null && c.expectedTotal !== null);
    let enemy = { available: false, samples: 0 };
    if (obsClears.length) {
      const exp = obsClears.map((c) => c.expectedTotal), obs = obsClears.map((c) => c.observedTotal);
      const deltas = obs.map((v, i) => v - exp[i]);
      const mismatch = deltas.filter((d) => d !== 0).length;
      enemy = {
        available: true, samples: obsClears.length,
        expectedTotal: exp.reduce((s, v) => s + v, 0), observedTotal: obs.reduce((s, v) => s + v, 0),
        meanExpected: rn(meanOf(exp), 4), meanObserved: rn(meanOf(obs), 4), meanDelta: rn(meanOf(deltas), 4),
        totalDelta: deltas.reduce((s, v) => s + v, 0), mismatchSamples: mismatch, mismatchRate: rateObj(mismatch, obsClears.length),
      };
    }
    const typeStats = {}, expectedTypeTotals = {};
    for (const t of TYPES) {
      const counts = cleared.map((c) => (c.observedByType && c.observedByType[t] !== undefined && c.observedByType[t] !== null ? Number(c.observedByType[t]) : null)).filter((v) => v !== null);
      if (!counts.length) { typeStats[t] = { available: false }; }
      else {
        typeStats[t] = {
          available: true, total: counts.reduce((s, v) => s + v, 0), meanPerClear: rn(meanOf(counts), 4),
          appearance: rateObj(counts.filter((v) => v > 0).length, counts.length),
        };
      }
      const expCounts = cleared.map((c) => (c.expectedByType && c.expectedByType[t] !== undefined && c.expectedByType[t] !== null ? Number(c.expectedByType[t]) : null)).filter((v) => v !== null);
      if (expCounts.length) expectedTypeTotals[t] = expCounts.reduce((s, v) => s + v, 0);
    }
    let affixStats = { available: false };
    const withAffixArr = cleared.map((c) => c.withAffix).filter((v) => v !== null);
    if (withAffixArr.length) {
      const anyAff = withAffixArr.filter((v) => v > 0).length;
      const byAffix = {};
      for (const key of Object.keys(cleared.find((c) => c.observedByAffix)?.observedByAffix || {})) {
        const arr = cleared.map((c) => (c.observedByAffix && c.observedByAffix[key] !== undefined ? Number(c.observedByAffix[key]) : 0));
        byAffix[key] = { total: arr.reduce((s, v) => s + v, 0), appearance: rateObj(arr.filter((v) => v > 0).length, arr.length) };
      }
      affixStats = { available: true, samples: withAffixArr.length, withAffixTotal: withAffixArr.reduce((s, v) => s + v, 0), clearsWithAnyAffix: anyAff, anyAffixRate: rateObj(anyAff, withAffixArr.length), byAffix };
    }
    const splitArr = cleared.map((c) => c.splitChildrenTotal).filter((v) => v !== null);
    const perWaveHurts = cleared.map((c) => c.hurts).filter((v) => v !== null);
    const perWaveHpLost = cleared.map((c) => c.hpLost).filter((v) => v !== null);
    const perWaveDamageRaw = cleared.map((c) => c.damageRaw).filter((v) => v !== null);
    const bossSpawnSamples = cleared.filter((c) => c.bossSpawnWallSec !== null).length;
    waves['w' + w] = {
      clearedSamples: cleared.length, normalDurationSamples: normal.length,
      excluded: { watchdogForced: forced.length, approxOnly: approxOnly.length, invalidDuration: invalid.length, total: cleared.length - normal.length },
      watchdogDurationsSec: forced.concat(approxOnly).map((c) => c.durationSec).filter((v) => v !== null),
      durationSec: dur,
      enteredRuns: entered, clearedRuns: runsCleared, clearRateGivenEntered: entered ? rateObj(runsCleared, entered) : null,
      hurtsPerClear: perWaveHurts.length ? dist(perWaveHurts) : { available: false, n: 0 },
      hpLostPerClear: perWaveHpLost.length ? dist(perWaveHpLost) : { available: false, n: 0 },
      damageRawPerClear: perWaveDamageRaw.length ? dist(perWaveDamageRaw) : { available: false, n: 0 },
      incomplete: {
        gameOver: incomplete.filter((x) => x.unfinishedWave.status === 'game_over').length,
        timeout: incomplete.filter((x) => x.unfinishedWave.status === 'timeout').length,
        other: incomplete.filter((x) => x.unfinishedWave.status !== 'game_over' && x.unfinishedWave.status !== 'timeout').length,
        censoredDurationsSec: incomplete.map((x) => x.unfinishedWave.durationSec).filter((v) => v !== null),
      },
      enemy, types: typeStats, expectedTypeTotals, affixes: affixStats,
      splitChildrenMean: splitArr.length ? rn(meanOf(splitArr), 4) : null,
      bossSpawnSamples,
    };
  }

  const pooled = {};
  const pooledDef = (name, pred) => {
    const rowArrs = valid.map((x) => x.clears.filter((c) => c.normalDuration && pred(c.wave)).map((c) => c.durationSec));
    const d = dist(rowArrs.flat());
    if (B > 0 && rng && d.n) {
      d.ci95Median = bootStatFromRows(rowArrs, medianOf, B, rng);
      d.ci95Mean = bootStatFromRows(rowArrs, meanOf, B, rng);
    }
    pooled[name] = d;
  };
  pooledDef('w1to5', (w) => w >= 1 && w <= 5);
  pooledDef('w6to9', (w) => w >= 6 && w <= 9);
  pooledDef('w1to10', (w) => w >= 1 && w <= 10);

  const bossSpawned = valid.filter((x) => x.boss && x.boss.spawned);
  const picks = valid.flatMap((x) => x.picks || []);
  const bossExtras = {
    available: valid.some((x) => x.boss !== null),
    spawnedRuns: bossSpawned.length,
    phase2EnteredRuns: valid.filter((x) => x.boss && x.boss.phase2Entered).length,
    killedRuns: valid.filter((x) => x.boss && x.boss.killed).length,
    timeoutRuleKills: valid.filter((x) => x.boss && x.boss.killByWaveTimeoutRule).length,
    aliveAtGameOverRuns: valid.filter((x) => x.boss && x.boss.aliveAtFailure).length,
  };
  const cards = {
    available: picks.length > 0,
    totalPicks: picks.length,
    fillCardPicks: picks.filter((p) => p && p.isFillCard).length,
    firstPickIsFillCardRuns: valid.filter((x) => x.picks && x.picks[0] && x.picks[0].isFillCard).length,
  };

  return {
    strategy, diff, diffName: DIFF_NAMES[diff] || `d${diff}`, n,
    statusCounts: countBy(valid.map((x) => x.status)),
    outcomes, damage, simSec, waves, pooledDurations: pooled, bossExtras, cards,
    structure: structureFacts(valid),
    availability: {
      reachedW10: reachedAvail, w10Cleared: w10ClearedAvail, bossWin: bossWinAvail, firstDown: firstDownAvail,
      hpLost: valid.some((x) => x.hpLost !== null), damageRaw: valid.some((x) => x.damageRaw !== null),
      entered: enteredAvail, composition: valid.some((x) => x.clears.some((c) => c.observedTotal !== null)),
    },
    durationFlags: { normal: flagNormal, watchdogForced: flagForced, approxOnly: flagApprox, invalid: flagInvalid },
  };
}
function countBy(items) {
  const o = {};
  for (const x of items) o[x] = (o[x] || 0) + 1;
  return o;
}

function welchCI(a, b) {
  /* a,b: {mean, sd, n}; returns CI for a.mean - b.mean */
  if (!a || !b || !a.n || !b.n || a.mean === null || b.mean === null) return null;
  const se = Math.sqrt((a.sd || 0) ** 2 / a.n + (b.sd || 0) ** 2 / b.n);
  const d = a.mean - b.mean;
  return [rn(d - Z95 * se), rn(d + Z95 * se)];
}
function newcombeCI(k1, n1, k0, n0) {
  /* CI for p1 - p0 (Newcombe method 10, independent groups) */
  if (!n1 || !n0) return null;
  const p1 = k1 / n1, p0 = k0 / n0;
  const w1 = wilson(k1, n1), w0 = wilson(k0, n0);
  const d = p1 - p0;
  const lo = d - Math.sqrt((p1 - w1.lo) ** 2 + (w0.hi - p0) ** 2);
  const hi = d + Math.sqrt((w1.hi - p1) ** 2 + (p0 - w0.lo) ** 2);
  return [rn(Math.max(-1, lo)), rn(Math.min(1, hi))];
}

function buildMonotonicity(groups) {
  const strategies = [...new Set(Object.values(groups).map((g) => g.strategy))].sort();
  const out = { definition: '三档梯度描述性检查：伤害/死亡类期望 简单≤普通≤困难；到达/通关类期望 简单≥普通≥困难。不是签批门槛，也不替代 CI。', byStrategy: {} };
  for (const s of strategies) {
    const g = (d) => groups[`${s}|d${d}`];
    if (![0, 1, 2].every((d) => g(d))) { out.byStrategy[s] = { available: false, reason: '缺少某档难度组', metrics: [] }; continue; }
    const metrics = [];
    const add = (id, label, kind, polarity, pick) => {
      /* kind: 'rate' | 'mean' ; polarity: 'nondecreasing' | 'nonincreasing' */
      const gs = [0, 1, 2].map(g);
      const vals = gs.map(pick);
      if (vals.some((v) => v === null || v === undefined || !Number.isFinite(v))) { metrics.push({ id, label, kind, expected: polarity, status: 'insufficient_data', values: vals }); return; }
      const pairs = [[0, 1], [1, 2]].map(([a, b]) => {
        let delta, ci;
        if (kind === 'rate') { delta = vals[b] - vals[a]; const ka = Math.round(vals[a] * gs[a].n), kb = Math.round(vals[b] * gs[b].n); ci = newcombeCI(kb, gs[b].n, ka, gs[a].n); }
        else { delta = vals[b] - vals[a]; const dotGet = (o, p) => p.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), o); ci = welchCI(dotGet(gs[b], pick.meta), dotGet(gs[a], pick.meta)); }
        const eps = 1e-12;
        const okSign = polarity === 'nondecreasing' ? delta >= -eps : delta <= eps;
        let sig = 'uncertain';
        if (ci && ci[0] !== null) { if (polarity === 'nondecreasing') sig = ci[1] < 0 ? 'significant_reverse' : (ci[0] > 0 ? 'significant_expected' : 'uncertain'); else sig = ci[0] > 0 ? 'significant_reverse' : (ci[1] < 0 ? 'significant_expected' : 'uncertain'); }
        return { from: `d${a}`, to: `d${b}`, delta: rn(delta), ci95: ci, okSign, significance: sig };
      });
      const ok = pairs.every((p) => p.okSign);
      metrics.push({ id, label, kind, expected: polarity, values: vals.map((v) => rn(v)), pairs, status: ok ? 'monotone' : 'violation' });
    };
    add('damage.hurtsPerRun.mean', '每局受伤次数 均值', 'mean', 'nondecreasing', Object.assign((gr) => gr.damage.hurtsPerRun.mean, { meta: 'damage.hurtsPerRun' }));
    add('damage.hpLostPerRun.mean', '每局掉血 hpLost 均值', 'mean', 'nondecreasing', Object.assign((gr) => gr.damage.hpLostPerRun.mean, { meta: 'damage.hpLostPerRun' }));
    add('damage.damageRawPerRun.mean', '每局原始伤害 damageRaw 均值', 'mean', 'nondecreasing', Object.assign((gr) => gr.damage.damageRawPerRun.mean, { meta: 'damage.damageRawPerRun' }));
    add('outcome.earlyGameOver.w1to3.rateAll', 'W1–3 死亡率', 'rate', 'nondecreasing', (gr) => gr.outcomes.earlyGameOver.w1to3.p);
    add('outcome.earlyGameOver.w1to5.rateAll', 'W1–5 死亡率', 'rate', 'nondecreasing', (gr) => gr.outcomes.earlyGameOver.w1to5.p);
    add('outcome.gameOver.rateAll', '全因死亡率', 'rate', 'nondecreasing', (gr) => gr.outcomes.gameOver.p);
    add('damage.revivesPerRun.mean', '每局复活次数 均值', 'mean', 'nondecreasing', Object.assign((gr) => gr.damage.revivesPerRun.mean, { meta: 'damage.revivesPerRun' }));
    add('outcome.reachedW10.rateAll', 'W10 到达率', 'rate', 'nonincreasing', (gr) => gr.outcomes.reachedW10.p);
    add('outcome.w10Cleared.rateAll', 'W10 清波率', 'rate', 'nonincreasing', (gr) => gr.outcomes.w10Cleared.all.p);
    add('outcome.bossWin.rateAll', '首 BOSS 通关率（全样本）', 'rate', 'nonincreasing', (gr) => gr.outcomes.bossWin.all.p);
    add('outcome.bossWin.rateGivenReached', '首 BOSS 通关率（到达者）', 'rate', 'nonincreasing', (gr) => gr.outcomes.bossWin.givenReached.p);
    const usable = metrics.filter((m) => m.status !== 'insufficient_data');
    const bad = usable.filter((m) => m.status === 'violation');
    out.byStrategy[s] = {
      available: usable.length > 0, totalMetrics: usable.length, violations: bad.length,
      status: !usable.length ? 'insufficient_data' : (bad.length === 0 ? 'monotone' : 'violation'),
      violatingMetrics: bad.map((m) => m.id), metrics,
    };
  }
  return out;
}

function summarizeReport(norm, opts = {}) {
  const B = opts.B ?? 0, seed = opts.seed ?? 431;
  const rng = mulberry32((seed ^ hashSeed('summary')) >>> 0);
  const byGroup = new Map();
  for (const run of norm.runs) {
    if (!byGroup.has(run.groupKey)) byGroup.set(run.groupKey, []);
    byGroup.get(run.groupKey).push(run);
  }
  const groups = {}, seedsByGroup = {};
  const strategyOrder = [];
  for (const run of norm.runs) if (!strategyOrder.includes(run.strategy)) strategyOrder.push(run.strategy);
  const sortedKeys = [...byGroup.keys()].sort((a, b) => {
    const [sa, da] = a.split('|'), [sb, db] = b.split('|');
    return (strategyOrder.indexOf(sa) - strategyOrder.indexOf(sb)) || (da < db ? -1 : da > db ? 1 : 0);
  });
  for (const gk of sortedKeys) {
    const rows = byGroup.get(gk);
    const [strategy, dstr] = gk.split('|');
    const diff = Number(dstr.slice(1));
    groups[gk] = summarizeGroup(rows, { strategy, diff, B, rng });
    const seeds = rows.map((x) => x.seed).sort((a, b) => a - b);
    seedsByGroup[gk] = { count: seeds.length, min: seeds[0] ?? null, max: seeds[seeds.length - 1] ?? null, seeds, ranges: compressSeeds(seeds) };
  }

  const warnings = [];
  if (norm.meta.legacy) warnings.push(norm.meta.legacyNote);
  if (norm.dupKeys.length) warnings.push(`重复 runKey ${norm.dupKeys.length} 条（保留首条）: ${norm.dupKeys.slice(0, 5).join(', ')}`);
  if (norm.errorRuns.length) warnings.push(`错误/无效 run ${norm.errorRuns.length} 条（已排除，见 errorSamples）`);
  const sumFlags = { normal: 0, forced: 0, approxOnly: 0, invalid: 0 };
  let mismatchRuns = 0, w10PickAnomalyRuns = 0, watchdogRuns = 0, approxRuns = 0, gameOverUnknownWave = 0, timeouts = 0, completedRuns = 0, legacyTruncatedRuns = 0, invalidRuns = 0, naturallyEndedRuns = 0;
  for (const g of Object.values(groups)) {
    sumFlags.normal += g.durationFlags.normal; sumFlags.forced += g.durationFlags.watchdogForced; sumFlags.approxOnly += g.durationFlags.approxOnly; sumFlags.invalid += g.durationFlags.invalid;
  }
  for (const run of norm.runs) {
    if (run.clears.some((c) => c.forcedWaveTimeoutClear || c.durationApprox)) watchdogRuns++;
    if (run.clears.some((c) => c.observedTotal !== null && c.expectedTotal !== null && c.observedTotal !== c.expectedTotal)) mismatchRuns++;
    if (run.w10Cleared === true && run.w10PickCount !== null && run.w10PickCount !== 3) w10PickAnomalyRuns++;
    if (run.gameOver && run.gameOverWave === null) gameOverUnknownWave++;
    if (run.timedOut === true) timeouts++;
    if (run.completed === true) completedRuns++;
    if (run.legacy && run.legacyCleared !== null && run.legacyCleared > 4) legacyTruncatedRuns++;
    if (!run.legacy) {
      const badStatus = !['game_over', 'cleared_to_stop', 'timeout'].includes(run.status);
      const badSim = run.simSec === null || !(run.simSec >= 0);
      const badNum = ['hurts', 'hpLost', 'damageRaw', 'revives'].some((k) => run[k] === null);
      if (badStatus || badSim || badNum) invalidRuns++;
      if (run.status === 'game_over' || run.status === 'cleared_to_stop') naturallyEndedRuns++;
    }
  }
  if (sumFlags.forced + sumFlags.approxOnly > 0) warnings.push(`看门狗/近似时长清波样本 ${sumFlags.forced + sumFlags.approxOnly} 个（forced=${sumFlags.forced}, approxOnly=${sumFlags.approxOnly}）：已从正常时长分位数剔除，仍计入清波计数`);
  if (mismatchRuns > 0) warnings.push(`计划生成数≠实际观测数的 run ${mismatchRuns} 个（合法差异可能是 split 子体/波次切换边界，逐 wave 明细见 composition）`);
  if (w10PickAnomalyRuns > 0) warnings.push(`W10 已清波但三连选卡次数≠3 的 run ${w10PickAnomalyRuns} 个`);
  if (gameOverUnknownWave > 0) warnings.push(`gameOver 但无 gameOverWave 的 run ${gameOverUnknownWave} 个（W1–3/W1–5 死亡统计不会计入这些）`);
  if (norm.meta.config && norm.meta.config.stopWave !== null && norm.meta.config.stopWave !== undefined && Number(norm.meta.config.stopWave) !== 10) warnings.push(`stopWave=${norm.meta.config.stopWave}（非 10）：bossWin 判定语义需与仿真器确认`);
  if (norm.meta.config && norm.meta.config.maxSec !== null && norm.meta.config.maxSec !== undefined) warnings.push(`maxSec=${norm.meta.config.maxSec}：超时 run ${timeouts} 个按右删失处理（未清波不计入时长，完成到 stopWave 的 ${completedRuns} 个）；时长分位仅代表“已清波样本”`);
  if (!norm.meta.legacy && !norm.meta.strategyHashes) warnings.push('报告缺 strategyHashes：跨文件对比无法证明策略实现同一，差值解释需谨慎');
  if (norm.meta.legacy) warnings.push(`legacy 报告 clears 仅末 4 波（>4 波被截断的 run ${legacyTruncatedRuns} 个），W1–5 分位/兵种构成不可用；bossWin/选卡不可用`);

  const result = {
    tool: { name: 'tools/v431-analyze.mjs', version: TOOL_VERSION, mode: 'summary' },
    generatedAt: new Date().toISOString(),
    options: { bootstrap: B, bootstrapSeed: seed, ciLevel: 0.95, thresholdsApplied: false },
    source: norm.meta,
    quality: {
      totalRecords: norm.rawCount, validRuns: norm.runs.length, errorRuns: norm.errorRuns.length, duplicatesDropped: norm.dupKeys.length,
      errorSamples: norm.errorRuns.slice(0, 10),
      groups: Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, { n: g.n, seeds: seedsByGroup[k].ranges, statusCounts: g.statusCounts }])),
      durationFlags: { normalDurationClears: sumFlags.normal, forcedWaveTimeoutClears: sumFlags.forced, durationApproxOnlyClears: sumFlags.approxOnly, invalidDurationClears: sumFlags.invalid, runsAffectedByWatchdogOrApprox: watchdogRuns },
      invariants: { runsWithSpawnCountMismatch: mismatchRuns, w10PickAnomalyRuns, gameOverWithoutWave: gameOverUnknownWave, timeoutRuns: timeouts, completedToStopRuns: completedRuns, legacyTruncatedRuns, invalidRuns, naturallyEndedRuns },
      warnings,
    },
    seedsByGroup,
    groups,
    monotonicity: buildMonotonicity(groups),
    definitions: DEFINITIONS,
  };
  return result;
}

const DEFINITIONS = {
  validRun: '无 error 的 run；game_over 记失败（三命/复活耗尽），首次 hp→0 但触发 revive 记 firstDown 而非 gameOver。',
  earlyGameOver: 'gameOver=true 且 gameOverWave 落在区间（W1–3 / W1–5 / W1–10）的运行数 / 该组有效运行数。',
  reachedW10: '进入第 10 波 play 的运行占比（哨兵 reachedW10 字段，或由 clears/unfinished/gameOverWave 推导）。',
  bossWin: '首 BOSS 通关 = W10 清波后三次选卡全部完成且到达 between（哨兵 bossWin 字段）。同时给全样本率与到达 W10 条件率。',
  durationSec: '清波时长 = 每波 play→cards 的 S.waveT（秒）。仅 status=cleared 且非 durationApprox、非 forcedWaveTimeoutClear、>0 的样本计入正常时长；看门狗/近似样本剔除分位数但保留清波计数。',
  censoring: '未清波（game_over/timeout）只存在于 unfinishedWave，不进入 clears，不计入时长分布；每组给出的清波样本数 n 即已清波样本量。',
  hpLost: 'hpLost=未被无敌帧挡掉的实际扣除生命点（封顶于受击前 hp）；damageRaw=未封顶原始伤害；hurts=未被挡掉的受击次数。',
  quantiles: '分位数线性插值 (n-1)*p：p25/median/p75/p90。',
  ci: '比例（死亡率/到达率/通关率/出现率）用 Wilson 95% 区间；连续量（时长/受伤/掉血）均值与中位用按 run(seed) 重采样的 bootstrap 百分位 95% 区间（默认 B=2000，PRNG 种子记录在 options.bootstrapSeed）。',
  appearanceRate: '兵种/词缀“出现率”= 该波已清波样本中该兵种观测数量>0 的样本占比；meanPerClear 为该波已清样本的平均数量。',
  enemyDeviation: '敌方数量偏差：expectedPlanned.total（计划生成数）与 observedPlanned.total（实际生成观测数）逐清波样本比较；mismatchRate 为不相等样本占比。',
  monotonicity: '三档单调性为描述性梯度检查（简单→普通→困难）：伤害/死亡类期望不降，到达/通关类期望不升；相邻档差给独立组 95% CI（比例用 Newcombe，均值用 Welch）。不是签批门槛。',
  thresholds: '本工具不内置任何达标阈值；--thresholds 仅接受显式签字文件（signed=true 且规则含数字）才评估 pass/fail。结构红线 S1–S5 来自已批准计划的硬约束，仅作候选事实核对。',
  legacy: '旧 balance-sim 形状未重绑 _grnd、clears 仅末 4 波：仅解析冒烟；W1–5 分位、bossWin、选卡、兵种构成不可用。',
};

/* -------------------------------------------------------------------------- */
/* 4. Markdown: summary                                                       */
/* -------------------------------------------------------------------------- */
const fmt = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(Number(x)) ? '—' : Number(x).toFixed(d));
const pc = (x, d = 1) => (x === null || x === undefined || !Number.isFinite(Number(x)) ? '—' : (100 * Number(x)).toFixed(d) + '%');
const sgn = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(Number(x)) ? '—' : (Number(x) >= 0 ? '+' : '') + Number(x).toFixed(d));
const sgnpc = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(Number(x)) ? '—' : (Number(x) >= 0 ? '+' : '') + (100 * Number(x)).toFixed(d) + 'pp');
function rateCell(r, { showN = true, unit = 'pct' } = {}) {
  if (!r || r.available === false || r.p === null || r.p === undefined) return '—';
  const ci = r.ci95 && r.ci95[0] !== null ? ` [${unit === 'pct' ? pc(r.ci95[0]) : fmt(r.ci95[0], 3)}–${unit === 'pct' ? pc(r.ci95[1]) : fmt(r.ci95[1], 3)}]` : '';
  return `${unit === 'pct' ? pc(r.p) : fmt(r.p, 3)}${ci}${showN && r.n !== undefined ? ` (${r.k}/${r.n})` : ''}`;
}
function ciCell(ci, d = 2, pctMode = false) {
  if (!ci || ci[0] === null || ci[0] === undefined) return '—';
  return pctMode ? `[${pc(ci[0])}, ${pc(ci[1])}]` : `[${fmt(ci[0], d)}, ${fmt(ci[1], d)}]`;
}

function mdSummary(analysis) {
  const A = analysis, S = A.source, L = [];
  const G = A.groups;
  L.push(`# TINCAN v43.1 早期曲线统计分析 — ${S.file.split('/').pop()}`, '');
  L.push(`> 生成时间：${A.generatedAt}；工具 \`tools/v431-analyze.mjs\`（${A.tool.version}，纯分析，不启动游戏、不改任何文件）。`);
  L.push(`> **阈值状态：未锁定。** 本报告只陈述基线事实与不确定度，不给出达标/不达标判定；旧 BACKLOG 的绝对秒数/死亡率不是本工具的自动硬门槛。`, '');
  if (S.legacy) L.push(`> ⚠ **LEGACY 形状**：${S.legacyNote}`, '');

  L.push('## 1. 数据源与口径', '');
  L.push('| 项 | 值 |', '|---|---|');
  L.push(`| 分析文件 | \`${S.file}\`（${S.bytes.toLocaleString()} B） |`);
  L.push(`| 分析文件 SHA-256 | \`${S.sha256}\` |`);
  L.push(`| schema | \`${S.schema}\`${S.jsonl ? '（JSONL）' : ''} |`);
  L.push(`| 仿真工具 | \`${S.tool || '—'}\` ${S.toolVersion || ''}${S.toolSha256 ? `（tool SHA-256 \`${S.toolSha256}\`）` : ''} |`);
  L.push(`| 报告生成时间 | ${S.generatedAt || '—'}${S.git && S.git.head ? `；git HEAD \`${S.git.head}\`` : ''} |`);
  if (S.candidate) L.push(`| 被仿真候选文件 | \`${S.candidate.file || '—'}\`（${S.candidate.bytes ?? '—'} B）；SHA-256 \`${S.candidate.sha256 || '—'}\` |`);
  if (S.config) {
    const c = S.config;
    L.push(`| maxSec / stopWave / dt | ${c.maxSec ?? '—'} s / ${c.stopWave ?? '—'} / ${c.dt ?? '—'} |`);
    L.push(`| 策略 | ${Array.isArray(c.strategies) ? c.strategies.join(', ') : (c.strategies ?? '—')} |`);
    L.push(`| 难度 | ${Array.isArray(c.diffs) ? c.diffs.map((d) => (typeof d === 'object' ? `${d.id}=${d.name}` : d)).join(', ') : (c.diffs ?? '—')} |`);
    L.push(`| 装备 | ${c.loadoutLabel || '—'}${c.loadout ? `（\`${JSON.stringify(c.loadout)}\`）` : ''} |`);
    if (c.rng) L.push(`| RNG 口径 | ${c.rng} |`);
    if (c.tutorialDisabled) L.push(`| 引导禁用口径 | ${c.tutorialDisabled} |`);
  }
  L.push('');
  if (S.strategies) {
    L.push('**策略定义**', '');
    for (const [k, v] of Object.entries(S.strategies)) L.push(`- **${k}**（version \`${v.version || '—'}\`${S.strategyHashes && S.strategyHashes[k] ? `，hash \`${String(S.strategyHashes[k]).slice(0, 16)}…\`` : ''}）：${v.summary || ''}`);
    L.push('');
  }
  L.push('**种子列表（按策略×难度组）**', '');
  L.push('| 组 | n | seed 数 | 范围（压缩表示） | min..max |', '|---|---:|---:|---|---|');
  for (const [k, s] of Object.entries(A.seedsByGroup)) L.push(`| ${k} | ${G[k].n} | ${s.count} | \`${s.ranges}\` | ${s.min}..${s.max} |`);
  L.push('', '完整种子列表见 JSON `seedsByGroup[*].seeds`。', '');

  L.push('## 2. 数据质量检查', '');
  const Q = A.quality;
  L.push(`- 原始记录 ${Q.totalRecords} 条；有效 run ${Q.validRuns} 条；错误/无效 ${Q.errorRuns} 条；重复 key 丢弃 ${Q.duplicatesDropped} 条。`);
  L.push(`- 正常时长清波样本 ${Q.durationFlags.normalDurationClears} 个；看门狗强制清场 ${Q.durationFlags.forcedWaveTimeoutClears} 个；仅 durationApprox ${Q.durationFlags.durationApproxOnlyClears} 个；无效时长 ${Q.durationFlags.invalidDurationClears} 个；受看门狗/近似影响的 run ${Q.durationFlags.runsAffectedByWatchdogOrApprox} 个（**均不计入正常时长分位数**）。`);
  L.push(`- 不变量：计划/观测数量不一致 run ${Q.invariants.runsWithSpawnCountMismatch}；W10 已清但三连≠3 run ${Q.invariants.w10PickAnomalyRuns}；gameOver 无波次 ${Q.invariants.gameOverWithoutWave}；timeout run ${Q.invariants.timeoutRuns}；完成到 stopWave 的 run ${Q.invariants.completedToStopRuns}。`);
  if (Q.warnings.length) { L.push('- 警告/口径提示：'); for (const w of Q.warnings) L.push(`  - ${w}`); } else L.push('- 无警告。');
  L.push('');

  L.push('## 3. 核心结局指标（按策略 × 难度；比例后为 Wilson 95% CI）', '');
  L.push('| 组 | n | 全因死亡率 | W1–3 死亡率 | W1–5 死亡率 | W10 到达率 | W10 清波率 | 首 BOSS 通关率（全样本） | 首 BOSS 通关率（到达 W10 者） | 超时率 |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [k, g] of Object.entries(G)) {
    const o = g.outcomes;
    L.push(`| ${k} | ${g.n} | ${rateCell(o.gameOver)} | ${rateCell(o.earlyGameOver.w1to3)} | ${rateCell(o.earlyGameOver.w1to5)} | ${rateCell(o.reachedW10)} | ${rateCell(o.w10Cleared.all)} | ${rateCell(o.bossWin.all)} | ${rateCell(o.bossWin.givenReached)} | ${rateCell(o.timedOut)} |`);
  }
  L.push('', '注：`gameOver` 为三命（含复活/升级增加的生命）耗尽；`firstDown`（首次 hp→0，可能触发复活）不是失败，见下表。BOSS 通关要求 W10 清波 → 三连选卡完成 → between。', '');

  L.push('## 4. 受伤 / 掉血 / 复活 / 时长（每局，连续量后为按 run 重采样的 bootstrap 95% CI）', '');
  L.push('| 组 | 受伤次数 mean [CI] | 受伤中位 [CI] | 掉血 hpLost mean [CI] | 原始伤害 damageRaw mean | 复活 mean | 首 down ≤W5 占比 | simSec 中位 [CI] |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const [k, g] of Object.entries(G)) {
    const d = g.damage;
    const cell = (c) => (c && c.available ? `${fmt(c.mean)} ${ciCell(c.ci95Mean)}` : '—');
    const med = (c) => (c && c.available ? `${fmt(c.median)} ${ciCell(c.ci95Median)}` : '—');
    const fd = g.outcomes.firstDown.available ? pc(g.outcomes.firstDown.w1to5.p) : '—';
    L.push(`| ${k} | ${cell(d.hurtsPerRun)} | ${med(d.hurtsPerRun)} | ${cell(d.hpLostPerRun)} | ${d.damageRawPerRun.available ? fmt(d.damageRawPerRun.mean) : '—'} | ${d.revivesPerRun.available ? fmt(d.revivesPerRun.mean) : '—'} | ${fd} | ${g.simSec.available ? `${fmt(g.simSec.median)} ${ciCell(g.simSec.ci95Median)}` : '—'} |`);
  }
  L.push('');

  L.push('## 5. 每波清波时长（秒；仅正常清波样本：status=cleared 且非看门狗/近似；看门狗样本剔除并单列）', '');
  for (const [k, g] of Object.entries(G)) {
    L.push(`### ${k}（n=${g.n}）`, '');
    L.push('| 波 | 进入 runs | 正常时长样本 | 看门狗/近似/无效(剔除) | P25 | 中位 [bootstrap 95% CI] | P75 | 均值 | 中位/均值的 95%CI（均值） | 未清：游戏结束 / 超时 | 清波率（已进入者） |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
    for (const w of WAVES) {
      const x = g.waves['w' + w];
      const ex = x.excluded;
      L.push(`| W${w} | ${x.enteredRuns ?? '—'} | ${x.normalDurationSamples} | ${ex.total}（${ex.watchdogForced}/${ex.approxOnly}/${ex.invalidDuration}） | ${fmt(x.durationSec.p25)} | ${fmt(x.durationSec.median)} ${ciCell(x.durationSec.ci95Median)} | ${fmt(x.durationSec.p75)} | ${fmt(x.durationSec.mean)} | ${ciCell(x.durationSec.ci95Mean)} | ${x.incomplete.gameOver} / ${x.incomplete.timeout} | ${x.clearRateGivenEntered ? rateCell(x.clearRateGivenEntered) : '—'} |`);
    }
    for (const [name, label] of [['w1to5', '合并 W1–5'], ['w6to9', '合并 W6–9'], ['w1to10', '合并 W1–10']]) {
      const x = g.pooledDurations[name];
      L.push(`| ${label} | — | ${x.n} | — | ${fmt(x.p25)} | ${fmt(x.median)} ${ciCell(x.ci95Median)} | ${fmt(x.p75)} | ${fmt(x.mean)} | ${ciCell(x.ci95Mean)} | — | — |`);
    }
    L.push('');
  }
  L.push('> 读法：时长样本仅含已清波者（右删失：未清波/超时不计入时长分位，单列在“未清”与清波率）；看门狗 `waveT>80` 强制清场或 `durationApprox=true` 样本已剔除出正常时长。`合并` 为池化全部正常清波样本（非各波中位的平均）。', '');

  L.push('## 6. 敌人数量偏差、兵种与词缀出现（已清波样本；观测值 observedPlanned）', '');
  for (const [k, g] of Object.entries(G)) {
    if (!g.availability.composition) { L.push(`### ${k}（n=${g.n}）`, '', '无 observedPlanned 构成数据（legacy 或未采集）。', ''); continue; }
    L.push(`### ${k}（n=${g.n}）`, '');
    L.push('| 波 | 清波样本 | 期望/观测均数 | 偏差均值(观测−期望) | 数量不一致样本 | 兵种均值 g/f/s/h/boss | sniper 出现率 | heavy 出现率 | 带词缀率 | split 子体均值 |', '|---|---:|---|---:|---:|---|---:|---:|---:|---:|');
    for (const w of WAVES) {
      const x = g.waves['w' + w];
      const e = x.enemy;
      const t = x.types;
      const typeMean = ['grunt', 'fast', 'sniper', 'heavy', 'boss'].map((t2) => (t[t2] && t[t2].available ? fmt(t[t2].meanPerClear, 2) : '—')).join('/');
      L.push(`| W${w} | ${e.available ? e.samples : 0} | ${e.available ? `${fmt(e.meanExpected, 2)} / ${fmt(e.meanObserved, 2)}` : '—'} | ${e.available ? sgn(e.meanDelta) : '—'} | ${e.available ? `${e.mismatchSamples}（${pc(e.mismatchRate.p)}）` : '—'} | ${e.available ? typeMean : '—'} | ${t.sniper && t.sniper.available ? rateCell(t.sniper.appearance, { showN: false }) : '—'} | ${t.heavy && t.heavy.available ? rateCell(t.heavy.appearance, { showN: false }) : '—'} | ${x.affixes.available ? rateCell(x.affixes.anyAffixRate, { showN: false }) : '—'} | ${x.splitChildrenMean ?? '—'} |`);
    }
    L.push('');
  }
  L.push('> `出现率` = 该波已清样本中该兵种数量 >0 的样本占比；`带词缀率` = observedPlanned.withAffix>0 的样本占比（基线若已有词缀会非零，属事实记录）。期望/观测总数不一致可能是 split 子体或切换边界，仅作数据质量信号。', '');

  L.push('## 7. 三档难度单调性检查（描述性；不是签批门槛）', '');
  L.push(A.monotonicity.definition, '');
  for (const [s, m] of Object.entries(A.monotonicity.byStrategy)) {
    if (!m.available) { L.push(`### ${s}`, '', `数据不足：${m.reason || '—'}`, ''); continue; }
    L.push(`### ${s} — ${m.status === 'monotone' ? '全部指标方向单调' : `存在不单调指标 ${m.violations}/${m.totalMetrics}`}`, '');
    L.push('| 指标 | 期望方向 | 简单 | 普通 | 困难 | 普通−简单 [95% CI] | 困难−普通 [95% CI] | 结论 |', '|---|---|---:|---:|---:|---|---|---|');
    const kindFmt = (v, kind) => (kind === 'rate' ? pc(v) : fmt(v, 2));
    for (const x of m.metrics) {
      if (x.status === 'insufficient_data') { L.push(`| ${x.label} | ${x.expected === 'nondecreasing' ? '↑' : '↓'} | ${x.values.map((v) => (v === null ? '—' : kindFmt(v, x.kind))).join(' | ')} | — | — | 数据不足 |`); continue; }
      const p = x.pairs;
      const dcell = (pp) => (x.kind === 'rate' ? `${sgnpc(pp.delta)} ${ciCell(pp.ci95, 2, true)}` : `${sgn(pp.delta)} ${ciCell(pp.ci95)}`);
      L.push(`| ${x.label} | ${x.expected === 'nondecreasing' ? '↑不降' : '↓不升'} | ${kindFmt(x.values[0], x.kind)} | ${kindFmt(x.values[1], x.kind)} | ${kindFmt(x.values[2], x.kind)} | ${dcell(p[0])} | ${dcell(p[1])} | ${x.status === 'monotone' ? '单调' : '**不单调**'} |`);
    }
    L.push('');
  }
  L.push('> 注意：时长与敌方数量不参与单调性判定（更难可能因失败/清波样本选择偏差而更短）。方向单调不等于统计显著；CI 跨 0 时只说明方向一致但不确定。', '');

  L.push('## 8. 结构红线事实（来自已批准计划的硬约束核对；基线只作对照）', '');
  L.push('| 组 | W1 sniper/heavy max | W2 sniper/heavy max | W2 fast 占比均值 | W3 sniper max（n）/ heavy max | W4 heavy max（n）/ sniper max | W1–10 带词缀清波样本 | S1a W1 仅 grunt | S1b W2 仅 g+f | S1 W1–2 无狙重 | S2 W3 狙≤2 无重 | S3 W4 重≤2 | S4 W1–10 无词缀 | S5 W11 起 |', '|---|---:|---:|---:|---|---|---:|---|---|---|---|---|---|---|');
  for (const [k, g] of Object.entries(G)) {
    const st = g.structure;
    const ck = Object.fromEntries(st.checks.map((c) => [c.id, c]));
    const badge = (c) => (c.ok === null ? '待数据' : (c.ok ? '✅' : '❌'));
    L.push(`| ${k} | ${st.w1Sniper.max ?? '—'}/${st.w1Heavy.max ?? '—'} | ${st.w2Sniper.max ?? '—'}/${st.w2Heavy.max ?? '—'} | ${st.w2FastShare.mean === null ? '—' : pc(st.w2FastShare.mean)} | ${st.w3Sniper.max ?? '—'}（${st.w3Sniper.samples}）/ ${st.w3Heavy.max ?? '—'} | ${st.w4Heavy.max ?? '—'}（${st.w4Heavy.samples}）/ ${st.w4Sniper.max ?? '—'} | ${st.affix.w1to10.clearsWithAnyAffix}/${st.affix.w1to10.samples} | ${badge(ck.S1a)} | ${badge(ck.S1b)} | ${badge(ck.S1)} | ${badge(ck.S2)} | ${badge(ck.S3)} | ${badge(ck.S4)} | ${badge(ck.S5)} |`);
  }
  L.push('', '> ❌ 对 v43 基线属预期事实（旧规则尚未编排）；仅候选（v43.1）需要满足 S1a/S1b/S2–S5。S5 需要 W11 样本，stopWave=10 时显示“待数据”。', '');

  L.push('## 9. 定义与限制', '');
  for (const [k, v] of Object.entries(DEFINITIONS)) L.push(`- **${k}**：${v}`);
  L.push('- 自动策略（demo AI / 合成新手代理）结果不是真人胜率；它们只用于同口径相对比较。');
  L.push('- 未锁定阈值：候选是否通过由 lead 看基线与配对差值后签字；签字文件格式见 `thresholds.template.json`。');
  L.push('');
  return L.join('\n');
}

export { parseArgs, quantileSorted, wilson, rateObj, dist, normalizeReport, normalizeRun, normalizeClear, summarizeReport, summarizeGroup, buildMonotonicity, mdSummary, compareReports, evaluateThresholds, mdCompare, buildMetricDefs };

/* -------------------------------------------------------------------------- */
/* 5. Paired comparison, transitions, thresholds                              */
/* -------------------------------------------------------------------------- */
const EFFECT_LABEL = { better: '改善', worse: '退化', uncertain: '不确定(CI跨0)', up: '上升', down: '下降', unavailable: '不可用' };
function effectOf(diff, ci, polarity) {
  if (diff === null || diff === undefined || !Number.isFinite(diff)) return 'unavailable';
  const up = !!(ci && ci[0] !== null && ci[0] > 0), down = !!(ci && ci[1] !== null && ci[1] < 0);
  if (polarity === 'neutral') return up ? 'up' : (down ? 'down' : 'uncertain');
  if (!up && !down) return 'uncertain';
  const worse = polarity === 'lower_better' ? up : down;
  return worse ? 'worse' : 'better';
}

function buildMetricDefs() {
  const one = (fn) => (x) => { const v = fn(x); return (v === null || v === undefined || !Number.isFinite(v)) ? [] : [v]; };
  const wc = (x, w) => x.clears.find((c) => c.wave === w && c.status === 'cleared');
  const defs = [];
  const push = (id, label, agg, polarity, getArr) => defs.push({ id, label, agg, polarity, getArr });
  push('outcome.gameOver.rateAll', '全因死亡率 gameOver', 'rate', 'lower_better', one((x) => (x.gameOver ? 1 : 0)));
  push('outcome.earlyGameOver.w1to3.rateAll', 'W1–3 死亡率', 'rate', 'lower_better', one((x) => (x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 3 ? 1 : 0)));
  push('outcome.earlyGameOver.w1to5.rateAll', 'W1–5 死亡率', 'rate', 'lower_better', one((x) => (x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 5 ? 1 : 0)));
  push('outcome.earlyGameOver.w1to10.rateAll', 'W1–10 死亡率', 'rate', 'lower_better', one((x) => (x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 10 ? 1 : 0)));
  push('outcome.reachedW10.rateAll', 'W10 到达率', 'rate', 'higher_better', one((x) => (x.reachedW10 === null ? null : (x.reachedW10 ? 1 : 0))));
  push('outcome.w10Cleared.rateAll', 'W10 清波率（全样本）', 'rate', 'higher_better', one((x) => (x.w10Cleared === null ? null : (x.w10Cleared ? 1 : 0))));
  push('outcome.w10Cleared.rateGivenReached', 'W10 清波率（到达者）', 'rate', 'higher_better', one((x) => (x.reachedW10 === true && x.w10Cleared !== null ? (x.w10Cleared ? 1 : 0) : null)));
  push('outcome.bossWin.rateAll', '首 BOSS 通关率（全样本）', 'rate', 'higher_better', one((x) => (x.bossWin === null ? null : (x.bossWin ? 1 : 0))));
  push('outcome.bossWin.rateGivenReached', '首 BOSS 通关率（到达 W10 者）', 'rate', 'higher_better', one((x) => (x.reachedW10 === true && x.bossWin !== null ? (x.bossWin ? 1 : 0) : null)));
  push('outcome.bossWin.rateGivenW10Cleared', '首 BOSS 通关率（W10 已清者）', 'rate', 'higher_better', one((x) => (x.w10Cleared === true && x.bossWin !== null ? (x.bossWin ? 1 : 0) : null)));
  push('outcome.timedOut.rateAll', '超时率', 'rate', 'neutral', one((x) => (x.timedOut === null ? null : (x.timedOut ? 1 : 0))));
  push('outcome.firstDown.w1to3.rateAll', '首次 down ≤W3 占比（firstDown，非 gameOver）', 'rate', 'lower_better', one((x) => (x.hasFirstDownField ? (x.firstDownWave !== null && x.firstDownWave >= 1 && x.firstDownWave <= 3 ? 1 : 0) : null)));
  push('outcome.firstDown.w1to5.rateAll', '首次 down ≤W5 占比', 'rate', 'lower_better', one((x) => (x.hasFirstDownField ? (x.firstDownWave !== null && x.firstDownWave >= 1 && x.firstDownWave <= 5 ? 1 : 0) : null)));
  push('damage.hurtsPerRun.mean', '每局受伤次数 mean', 'mean', 'lower_better', one((x) => x.hurts));
  push('damage.hurtsPerRun.median', '每局受伤次数 median', 'median', 'lower_better', one((x) => x.hurts));
  push('damage.hpLostPerRun.mean', '每局掉血 hpLost mean', 'mean', 'lower_better', one((x) => x.hpLost));
  push('damage.damageRawPerRun.mean', '每局原始伤害 damageRaw mean', 'mean', 'lower_better', one((x) => x.damageRaw));
  push('damage.revivesPerRun.mean', '每局复活次数 mean', 'mean', 'lower_better', one((x) => x.revives));
  push('simSec.mean', '单局模拟时长 simSec mean', 'mean', 'neutral', one((x) => x.simSec));
  for (const [name, a, b] of [['w1to5', 1, 5], ['w6to9', 6, 9], ['w1to10', 1, 10]]) {
    const get = (x) => x.clears.filter((c) => c.normalDuration && c.wave >= a && c.wave <= b).map((c) => c.durationSec);
    push(`pooledDurations.${name}.median`, `${name === 'w6to9' ? 'W6–9' : name === 'w1to5' ? 'W1–5' : 'W1–10'} 池化清波时长 median`, 'median', 'neutral', get);
    push(`pooledDurations.${name}.mean`, `${name === 'w6to9' ? 'W6–9' : name === 'w1to5' ? 'W1–5' : 'W1–10'} 池化清波时长 mean`, 'mean', 'neutral', get);
  }
  for (const w of WAVES) {
    push(`wave.${w}.duration.median`, `W${w} 清波时长 median`, 'median', 'neutral', one((x) => { const c = x.clears.find((c2) => c2.wave === w && c2.normalDuration); return c ? c.durationSec : null; }));
    push(`wave.${w}.duration.mean`, `W${w} 清波时长 mean`, 'mean', 'neutral', one((x) => { const c = x.clears.find((c2) => c2.wave === w && c2.normalDuration); return c ? c.durationSec : null; }));
    push(`wave.${w}.clearRateGivenEntered`, `W${w} 清波率（已进入者）`, 'rate', 'neutral', one((x) => (x.enteredKnown ? (x.clears.some((c) => c.wave === w && c.status === 'cleared') ? 1 : 0) : null)));
    push(`wave.${w}.enteredRate`, `W${w} 进入率`, 'rate', 'neutral', one((x) => (x.enteredKnown ? (x.maxWaveEntered >= w ? 1 : 0) : null)));
    push(`wave.${w}.enemy.meanObservedPerClear`, `W${w} 观测生成数均值/清波样本`, 'mean', 'neutral', one((x) => { const c = wc(x, w); return c && c.observedTotal !== null ? c.observedTotal : null; }));
    push(`wave.${w}.enemy.meanExpectedPerClear`, `W${w} 期望生成数均值/清波样本`, 'mean', 'neutral', one((x) => { const c = wc(x, w); return c && c.expectedTotal !== null ? c.expectedTotal : null; }));
    push(`wave.${w}.enemy.meanDeltaPerClear`, `W${w} 敌数偏差(观测−期望)均值/清波样本`, 'mean', 'neutral', one((x) => { const c = wc(x, w); return c && c.observedTotal !== null && c.expectedTotal !== null ? c.observedTotal - c.expectedTotal : null; }));
    push(`wave.${w}.enemy.mismatchRate`, `W${w} 期望≠观测样本占比`, 'rate', 'neutral', one((x) => { const c = wc(x, w); return c && c.observedTotal !== null && c.expectedTotal !== null ? (c.observedTotal !== c.expectedTotal ? 1 : 0) : null; }));
    for (const t of TYPES) {
      push(`wave.${w}.appearance.${t}.rate`, `W${w} ${t} 出现率`, 'rate', 'neutral', one((x) => { const c = wc(x, w); if (!c || !c.observedByType || c.observedByType[t] === undefined || c.observedByType[t] === null) return null; return Number(c.observedByType[t]) > 0 ? 1 : 0; }));
    }
    push(`wave.${w}.appearance.anyAffix.rate`, `W${w} 带词缀样本占比`, 'rate', 'neutral', one((x) => { const c = wc(x, w); return c && c.withAffix !== null ? (c.withAffix > 0 ? 1 : 0) : null; }));
  }
  return defs;
}
const METRIC_DEFS = buildMetricDefs();
const METRIC_BY_ID = Object.fromEntries(METRIC_DEFS.map((m) => [m.id, m]));

function flattenArrs(arrs) { const out = []; for (const a of arrs) for (let i = 0; i < a.length; i++) out.push(a[i]); return out; }
function armFromArrays(arrs, agg) {
  const flat = flattenArrs(arrs); const n = flat.length; if (!n) return null;
  if (agg === 'rate') { const k = flat.reduce((s, v) => s + (v > 0 ? 1 : 0), 0); const w = wilson(k, n); return { value: k / n, n, k, ci95: [rn(w.lo), rn(w.hi)] }; }
  if (agg === 'mean') return { value: meanOf(flat), n };
  return { value: medianOf(flat), n };
}
function pairedDiffCI(baseArrs, candArrs, agg, B, rng) {
  const n = baseArrs.length; if (!(B > 0)) return null;
  const stat = agg === 'median' ? medianOf : meanOf;
  const out = [];
  for (let b = 0; b < B; b++) {
    const bv = [], cv = [];
    for (let i = 0; i < n; i++) {
      const idx = (rng() * n) | 0, ba = baseArrs[idx], ca = candArrs[idx];
      for (let j = 0; j < ba.length; j++) bv.push(ba[j]);
      for (let j = 0; j < ca.length; j++) cv.push(ca[j]);
    }
    if (!bv.length || !cv.length) continue;
    const d = stat(cv) - stat(bv);
    if (Number.isFinite(d)) out.push(d);
  }
  return percentileCI(out);
}
function binomTwoSidedP(k, n) {
  if (!n) return null;
  const pmf = new Array(n + 1); pmf[0] = Math.pow(0.5, n);
  for (let i = 1; i <= n; i++) pmf[i] = pmf[i - 1] * (n - i + 1) / i;
  const pk = pmf[k]; let p = 0;
  for (let i = 0; i <= n; i++) if (pmf[i] <= pk * (1 + 1e-9)) p += pmf[i];
  return Math.min(1, p);
}
function transitionsFor(paired, getBin) {
  const t = { n: 0, both0: 0, base1Cand0: 0, base0Cand1: 0, both1: 0, unknown: 0 };
  for (const p of paired) {
    const b = getBin(p.b), c = getBin(p.c);
    if (b === null || b === undefined || c === null || c === undefined) { t.unknown++; continue; }
    t.n++;
    if (b && c) t.both1++; else if (b && !c) t.base1Cand0++; else if (!b && c) t.base0Cand1++; else t.both0++;
  }
  const discordant = t.base1Cand0 + t.base0Cand1;
  t.mcnemarExactP = discordant ? rn(binomTwoSidedP(Math.min(t.base1Cand0, t.base0Cand1), discordant), 6) : null;
  return t;
}

function compareReports(baseNorm, candNorm, baseA, candA, opts = {}) {
  const B = opts.B ?? 0, seed = opts.seed ?? 431, thresholds = opts.thresholds || null;
  const rng = mulberry32((seed ^ hashSeed('compare')) >>> 0);
  const warnings = [];
  const checks = [];
  const addCheck = (id, label, bv, cv, ok, hard = true, note = null) => checks.push({ id, label, baseline: bv, candidate: cv, ok, hard, note });
  const bc = baseNorm.meta.config || {}, cc = candNorm.meta.config || {};
  addCheck('usable', '两侧均非 legacy 形状（可作 seed 结论）', baseNorm.meta.legacy ? 'legacy' : 'ok', candNorm.meta.legacy ? 'legacy' : 'ok', !baseNorm.meta.legacy && !candNorm.meta.legacy);
  addCheck('maxSec', 'maxSec 相同', bc.maxSec ?? null, cc.maxSec ?? null, bc.maxSec !== undefined && cc.maxSec !== undefined && Number(bc.maxSec) === Number(cc.maxSec));
  addCheck('stopWave', 'stopWave 相同', bc.stopWave ?? null, cc.stopWave ?? null, bc.stopWave !== undefined && cc.stopWave !== undefined && Number(bc.stopWave) === Number(cc.stopWave));
  if (bc.dt !== undefined || cc.dt !== undefined) addCheck('dt', 'dt 相同', bc.dt ?? null, cc.dt ?? null, bc.dt === undefined || cc.dt === undefined || Number(bc.dt) === Number(cc.dt), false, '缺一侧 dt 时仅提示');
  addCheck('loadout', 'loadout 相同', JSON.stringify(bc.loadout ?? null), JSON.stringify(cc.loadout ?? null), JSON.stringify(bc.loadout ?? null) === JSON.stringify(cc.loadout ?? null));
  const bHashes = baseNorm.meta.strategyHashes || null, cHashes = candNorm.meta.strategyHashes || null;
  let hashesOk = null, hashNote = '至少一侧缺 strategyHashes，无法核对';
  if (bHashes && cHashes) {
    const commonS = Object.keys(bHashes).filter((s) => s in cHashes);
    hashesOk = commonS.length > 0 && commonS.every((s) => bHashes[s] === cHashes[s]);
    hashNote = `共同策略 ${commonS.join(', ') || '—'}：${hashesOk ? '定义哈希一致' : '定义哈希不同（策略实现可能变化）'}`;
  }
  addCheck('strategyHashes', '策略定义哈希一致（共同策略）', bHashes, cHashes, hashesOk, false, hashNote);
  if (hashesOk === false) warnings.push('策略定义哈希不一致：候选与基线的策略实现不同，差值不能只归因于数值/编排改动');
  const sameHtml = !!(baseNorm.meta.candidate && candNorm.meta.candidate && baseNorm.meta.candidate.sha256 && baseNorm.meta.candidate.sha256 === candNorm.meta.candidate.sha256);
  checks.push({ id: 'sourceHtml', label: '被仿真候选 HTML SHA-256 是否相同', baseline: baseNorm.meta.candidate?.sha256 || null, candidate: candNorm.meta.candidate?.sha256 || null, ok: null, hard: false, note: sameHtml ? '两报告仿真的是同一份 HTML（理论上同 seed 逐 run 结果应完全一致；有差值说明仿真不确定或口径不同）' : '两报告来自不同 HTML 快照' });
  const comparable = checks.filter((c) => c.hard).every((c) => c.ok !== false);

  const keys = [...new Set([...Object.keys(baseA.groups), ...Object.keys(candA.groups)])].sort((a, b) => {
    const [sa, da] = a.split('|'), [sb, db] = b.split('|');
    const order = ['demo', 'novice'];
    const ia = order.indexOf(sa), ib = order.indexOf(sb);
    return ((ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)) || (da < db ? -1 : da > db ? 1 : 0);
  });
  const groups = {};
  const binDefs = {
    gameOver: (x) => (x.gameOver ? 1 : 0),
    earlyDeathW1to3: (x) => (x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 3 ? 1 : 0),
    earlyDeathW1to5: (x) => (x.gameOver && x.gameOverWave !== null && x.gameOverWave >= 1 && x.gameOverWave <= 5 ? 1 : 0),
    reachedW10: (x) => (x.reachedW10 === null ? null : (x.reachedW10 ? 1 : 0)),
    w10Cleared: (x) => (x.w10Cleared === null ? null : (x.w10Cleared ? 1 : 0)),
    bossWin: (x) => (x.bossWin === null ? null : (x.bossWin ? 1 : 0)),
  };
  for (const gk of keys) {
    const [strategy, dstr] = gk.split('|'); const diff = Number(dstr.slice(1));
    const bRows = baseNorm.runs.filter((x) => x.groupKey === gk), cRows = candNorm.runs.filter((x) => x.groupKey === gk);
    const bMap = new Map(bRows.map((x) => [x.seed, x])), cMap = new Map(cRows.map((x) => [x.seed, x]));
    const bSeeds = [...bMap.keys()].sort((a, b) => a - b), cSeeds = [...cMap.keys()].sort((a, b) => a - b);
    const common = bSeeds.filter((s) => cMap.has(s)), onlyB = bSeeds.filter((s) => !cMap.has(s)), onlyC = cSeeds.filter((s) => !bMap.has(s));
    const paired = common.map((s) => ({ seed: s, b: bMap.get(s), c: cMap.get(s) }));
    const g = {
      key: gk, strategy, diff, diffName: DIFF_NAMES[diff] || `d${diff}`,
      status: !bRows.length ? 'missing_in_baseline' : !cRows.length ? 'missing_in_candidate' : (paired.length ? 'paired' : 'no_common_seeds'),
      sample: { baseline: bSeeds.length, candidate: cSeeds.length, common: common.length, onlyBaseline: onlyB.length, onlyCandidate: onlyC.length, commonSeeds: compressSeeds(common), onlyBaselineSeeds: compressSeeds(onlyB), onlyCandidateSeeds: compressSeeds(onlyC) },
      metrics: {}, transitions: {},
    };
    if (paired.length) {
      for (const m of METRIC_DEFS) {
        const bArrs = paired.map((p) => m.getArr(p.b)), cArrs = paired.map((p) => m.getArr(p.c));
        const ba = armFromArrays(bArrs, m.agg), ca = armFromArrays(cArrs, m.agg);
        if (!ba || !ca) { g.metrics[m.id] = { label: m.label, agg: m.agg, polarity: m.polarity, available: false }; continue; }
        const diffV = ca.value - ba.value;
        const ci = B > 0 ? pairedDiffCI(bArrs, cArrs, m.agg, B, rng) : null;
        g.metrics[m.id] = {
          label: m.label, agg: m.agg, polarity: m.polarity, available: true,
          baseline: rn(ba.value), candidate: rn(ca.value), diff: rn(diffV),
          nBaseline: ba.n, nCandidate: ca.n, ci95: ci,
          baselineCi95: ba.ci95 || null, candidateCi95: ca.ci95 || null,
          effect: effectOf(diffV, ci, m.polarity),
        };
      }
      for (const [k, fn] of Object.entries(binDefs)) g.transitions[k] = transitionsFor(paired, fn);
      const structureChecks = candA.groups[gk]?.structure?.checks || [];
      g.candidateStructure = candA.groups[gk]?.structure || null;
      g.structureVerdicts = Object.fromEntries(structureChecks.map((c) => [c.id, c.ok === null ? 'insufficient_data' : (c.ok ? 'pass' : 'fail')]));
    }
    groups[gk] = g;
  }
  const cmp = {
    tool: { name: 'tools/v431-analyze.mjs', version: TOOL_VERSION, mode: 'compare' },
    generatedAt: new Date().toISOString(),
    options: { bootstrap: B, bootstrapSeed: seed, ciLevel: 0.95, deltaDefinition: 'candidate − baseline（配对共同 seed）', thresholdsFile: thresholds ? thresholds.file : null, thresholdsSigned: thresholds ? thresholds.signed === true : false },
    sources: {
      baseline: { ...baseA.source, groupCount: Object.keys(baseA.groups).length, validRuns: baseA.quality.validRuns },
      candidate: { ...candA.source, groupCount: Object.keys(candA.groups).length, validRuns: candA.quality.validRuns },
    },
    checks, comparable, warnings,
    groups,
    candidateMonotonicity: candA.monotonicity,
    thresholds: evaluateThresholds({ groups }, candA, thresholds),
    limitations: [
      '差值为候选−基线（比例类为绝对比例差，展示时 ×100 记作 pp）；95%CI 为按 seed 配对的 bootstrap 百分位区间（同一 seed 两侧同进同出，控制种子难度差异）。',
      '基线/候选只有同 strategy+diff+seed 才配对；仅一侧存在的 seed 被排除并在 sample 中列出。',
      '未做多重比较校正，指标众多，单点 CI 不含 0 只能作探索性信号；判读以预先签字的关键指标为准。',
      '时长分位仅基于正常清波样本（剔除看门狗/近似）；候选若减少早期死亡→更多 run 进入后段，时长与受伤的配对差值会受生存者构成变化影响，需与到达率/死亡率同时看。',
      '自动策略不是真人胜率；旧 BACKLOG 的 18–30s 等绝对数为真人参考，非自动硬门槛。',
    ],
  };
  return cmp;
}

/* ---- thresholds ---- */
function loadThresholds(file) {
  const abs = path.resolve(ROOT, file);
  if (!fs.existsSync(abs)) throw new Error(`阈值文件不存在: ${abs}`);
  const buf = fs.readFileSync(abs);
  let j; try { j = JSON.parse(buf.toString('utf8')); } catch (e) { throw new Error(`阈值文件 JSON 解析失败: ${e.message}`); }
  return { file: rel(abs), sha256: SHA256(buf), signed: j.signed === true, status: j.status || null, rules: Array.isArray(j.rules) ? j.rules : [] };
}
function globToRegex(pattern) {
  const esc = String(pattern).split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp('^' + esc.join('.*') + '$');
}
function matchGroupPattern(pattern, gk, g) {
  if (!pattern || pattern === '*') return true;
  return String(pattern).split(',').map((s) => s.trim()).some((p) => p === '*' || p === gk || p === g.strategy || p === ('d' + g.diff) || p === g.diffName || p === (g.strategy + '|d' + g.diff));
}
function metricValueFromSummary(g, id) {
  if (!g) return null;
  switch (id) {
    case 'outcome.gameOver.rateAll': return g.outcomes.gameOver.p;
    case 'outcome.earlyGameOver.w1to3.rateAll': return g.outcomes.earlyGameOver.w1to3.p;
    case 'outcome.earlyGameOver.w1to5.rateAll': return g.outcomes.earlyGameOver.w1to5.p;
    case 'outcome.reachedW10.rateAll': return g.outcomes.reachedW10.p;
    case 'outcome.w10Cleared.rateAll': return g.outcomes.w10Cleared.all.p;
    case 'outcome.w10Cleared.rateGivenReached': return g.outcomes.w10Cleared.givenReached.p;
    case 'outcome.bossWin.rateAll': return g.outcomes.bossWin.all.p;
    case 'outcome.bossWin.rateGivenReached': return g.outcomes.bossWin.givenReached.p;
    case 'outcome.firstDown.w1to3.rateAll': return g.outcomes.firstDown.w1to3.p;
    case 'outcome.firstDown.w1to5.rateAll': return g.outcomes.firstDown.w1to5.p;
    case 'damage.hurtsPerRun.mean': return g.damage.hurtsPerRun.mean;
    case 'damage.hpLostPerRun.mean': return g.damage.hpLostPerRun.mean;
    case 'damage.damageRawPerRun.mean': return g.damage.damageRawPerRun.mean;
    case 'damage.revivesPerRun.mean': return g.damage.revivesPerRun.mean;
    default: return null;
  }
}

function evaluateThresholds(cmp, candA, thresholds) {
  if (!thresholds) return { provided: false, signed: false, file: null, sha256: null, status: 'not_provided', note: '未加载阈值文件：候选判定一律待签（不内置任何达标阈值）。', gate: null, evaluations: [] };
  const evals = [];
  const eps = 1e-12;
  const SAN_LOW = { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 8, 7: 8, 8: 8, 9: 8, 10: 12 };
  const SAN_HIGH = { 1: 18, 2: 18, 3: 18, 4: 18, 5: 18, 6: 26, 7: 26, 8: 26, 9: 26, 10: 32 };
  for (const rule of thresholds.rules) {
    const type = rule.type || 'numeric';
    if (type === 'structural') {
      const ids = String(rule.check || rule.id).split(/[+,]/).map((s) => s.trim()).filter(Boolean);
      for (const [gk, g] of Object.entries(cmp.groups)) {
        if (!matchGroupPattern(rule.group, gk, g)) continue;
        const checks = candA.groups[gk]?.structure?.checks || [];
        for (const cid of ids) {
          const c = checks.find((x) => x.id === cid);
          const verdict = c ? (c.ok === null ? (cid === 'S5' ? 'not_in_sample' : 'insufficient_data') : (c.ok ? 'pass' : 'fail')) : 'unavailable';
          evals.push({ ruleId: rule.id, dimension: rule.dimension || '结构红线', group: gk, metric: `structure.${cid}`, label: c ? `${cid} ${c.name}` : cid, verdict, detail: c ? (verdict === 'not_in_sample' ? `${c.evidence}（不阻塞本次 stopWave≤10 自动门，需长局补证）` : c.evidence) : '缺结构数据', source: 'plan-structural', threshold: null });
        }
      }
      continue;
    }
    if (type === 'integrity') {
      const Q = candA.quality, inv = Q.invariants, df = Q.durationFlags;
      const subs = [];
      const chk = (name, value, ok, expect) => subs.push({ name, value, expect, ok });
      chk('errorRuns', Q.errorRuns, Q.errorRuns === 0, '=0');
      chk('invalidRuns(NaN/非法状态/缺字段)', inv.invalidRuns, inv.invalidRuns === 0, '=0');
      chk('timeoutRuns', inv.timeoutRuns, inv.timeoutRuns === 0, '=0');
      chk('forcedWaveTimeoutClears', df.forcedWaveTimeoutClears, df.forcedWaveTimeoutClears === 0, '=0');
      chk('durationApproxOnlyClears', df.durationApproxOnlyClears, df.durationApproxOnlyClears === 0, '=0');
      chk('invalidDurationClears', df.invalidDurationClears, df.invalidDurationClears === 0, '=0');
      chk('runsWithSpawnCountMismatch', inv.runsWithSpawnCountMismatch, inv.runsWithSpawnCountMismatch === 0, '=0');
      chk('w10PickAnomalyRuns', inv.w10PickAnomalyRuns, inv.w10PickAnomalyRuns === 0, '=0');
      chk('naturallyEndedRuns', inv.naturallyEndedRuns, inv.naturallyEndedRuns === Q.validRuns, `=validRuns(${Q.validRuns})`);
      const fails = subs.filter((s) => !s.ok);
      evals.push({
        ruleId: rule.id, dimension: rule.dimension || 'A 运行完整性', group: 'all', metric: 'integrity', label: rule.label || '运行完整性（error/timeout/NaN/数量不一致/看门狗）',
        verdict: fails.length ? 'fail' : 'pass', detail: (fails.length ? '未过：' + fails.map((f) => `${f.name}=${f.value}（期望 ${f.expect}）`).join('；') : subs.map((s) => `${s.name}=${s.value}`).join('；')) + (rule.note ? `；${rule.note}` : ''),
        subs, verdicts: undefined, source: 'thresholds', threshold: null, note: rule.note || null,
      });
      continue;
    }
    if (type === 'monotonicity') {
      const strategies = Object.keys(candA.monotonicity.byStrategy);
      for (const s of strategies) {
        const gs = [0, 1, 2].map((d) => candA.groups[`${s}|d${d}`]);
        const vals = gs.map((g) => metricValueFromSummary(g, rule.metric));
        if (vals.some((v) => v === null || v === undefined || !Number.isFinite(v))) {
          evals.push({ ruleId: rule.id, dimension: rule.dimension || 'D 三档单调性', group: s, metric: rule.metric, label: rule.label || rule.metric, verdict: 'insufficient_data', detail: '缺难度组或缺数据', source: 'thresholds', threshold: null });
          continue;
        }
        const dir = rule.direction || 'nondecreasing';
        const minSpan = rule.minSpan ?? 0, minLastStep = rule.minLastStep ?? 0;
        const [v0, v1, v2] = vals;
        const orderOk = dir === 'nondecreasing' ? (v1 >= v0 - eps && v2 >= v1 - eps) : (v0 >= v1 - eps && v1 >= v2 - eps);
        const span = dir === 'nondecreasing' ? v2 - v0 : v0 - v2;
        const lastStep = dir === 'nondecreasing' ? v2 - v1 : v1 - v2;
        const flatPrefix = Math.abs(v1 - v0) <= eps;
        const spanOk = flatPrefix && rule.flatPrefixException ? (lastStep > eps) : (span >= minSpan - eps);
        const stepOk = lastStep >= minLastStep - eps;
        const ok = orderOk && spanOk && stepOk;
        const gapName = dir === 'nondecreasing' ? '困难−简单' : '简单−困难';
        const stepName = dir === 'nondecreasing' ? '困难−普通' : '普通−困难';
        evals.push({
          ruleId: rule.id, dimension: rule.dimension || 'D 三档单调性', group: s, metric: rule.metric + '.difficultyMonotonicity', label: rule.label || `${rule.metric}（三档单调）`,
          verdict: ok ? 'pass' : 'fail',
          detail: `简单=${pc(v0)} 普通=${pc(v1)} 困难=${pc(v2)}；${gapName}=${sgnpc(span)}（要求 ≥ ${pc(minSpan)}${flatPrefix && rule.flatPrefixException ? '；前两档持平→改为要求困难>普通且步长 ≥ ' + pc(minLastStep) : ''}）；${stepName}=${sgnpc(lastStep)}（要求 ≥ ${pc(minLastStep)}）；顺序${orderOk ? '✓' : '✗'} 跨度${spanOk ? '✓' : '✗'} 步长${stepOk ? '✓' : '✗'}`,
          values: vals.map((v) => rn(v)), span: rn(span), lastStep: rn(lastStep), source: 'thresholds',
          threshold: { direction: dir, minSpan, minLastStep, flatPrefixException: !!rule.flatPrefixException }, note: rule.note || null,
        });
      }
      continue;
    }
    if (type === 'pacing') {
      const maxRatio = rule.maxRatio ?? 1.40, minRatio = rule.minRatio ?? 0.70, sumMaxRatio = rule.sumMaxRatio ?? 1.35, sumMinRatio = rule.sumMinRatio ?? 0.75;
      const sanityDiff = rule.sanityDifficulty ?? 1;
      for (const g of Object.values(cmp.groups)) {
        if (g.status !== 'paired') { evals.push({ ruleId: rule.id, dimension: rule.dimension || 'F 节奏护栏', group: g.key, metric: 'pacing', label: '每波中位时长相对带 + sanity', verdict: 'insufficient_data', detail: g.status, source: 'thresholds', threshold: null }); continue; }
        const blockers = [], warns = [], perWave = [];
        let sumB = 0, sumC = 0, sumOk = true;
        for (const w of WAVES) {
          const m = g.metrics[`wave.${w}.duration.median`];
          if (!m || !m.available) { blockers.push(`W${w} 无正常清波中位样本（不可比）`); perWave.push({ wave: w, flag: 'blocker', note: 'no normal-duration samples' }); sumOk = false; continue; }
          const b = m.baseline, c = m.candidate, ratio = c / b; sumB += b; sumC += c;
          let flag = 'pass';
          if (ratio > maxRatio + eps) { flag = 'blocker'; blockers.push(`W${w} 中位 ${fmt(c, 2)}s > ${maxRatio}×基线 ${fmt(b, 2)}s（比 ${fmt(ratio, 3)}）`); }
          if (ratio < minRatio - eps) { if (flag !== 'blocker') flag = 'warn'; warns.push(`W${w} 中位 ${fmt(c, 2)}s < ${minRatio}×基线 ${fmt(b, 2)}s（比 ${fmt(ratio, 3)}）`); }
          if (g.diff === sanityDiff) {
            if (c > SAN_HIGH[w] + eps) { flag = 'blocker'; blockers.push(`W${w} 普通难度中位 ${fmt(c, 2)}s > sanity 上限 ${SAN_HIGH[w]}s`); }
            if (c < SAN_LOW[w] - eps) { if (flag !== 'blocker') flag = 'warn'; warns.push(`W${w} 普通难度中位 ${fmt(c, 2)}s < sanity 下限 ${SAN_LOW[w]}s`); }
          }
          perWave.push({ wave: w, baselineMedian: rn(b), candidateMedian: rn(c), ratio: rn(ratio, 4), flag });
        }
        let sumRatio = null;
        if (sumOk && sumB > 0) {
          sumRatio = sumC / sumB;
          if (sumRatio > sumMaxRatio + eps) blockers.push(`W1–10 中位总和 ${fmt(sumC, 1)}s > ${sumMaxRatio}×基线总和 ${fmt(sumB, 1)}s（比 ${fmt(sumRatio, 3)}）`);
          if (sumRatio < sumMinRatio - eps) warns.push(`W1–10 中位总和 ${fmt(sumC, 1)}s < ${sumMinRatio}×基线总和 ${fmt(sumB, 1)}s（比 ${fmt(sumRatio, 3)}）`);
        } else if (!sumOk) { sumRatio = null; }
        const verdict = blockers.length ? 'blocker' : (warns.length ? 'warn' : 'pass');
        evals.push({
          ruleId: rule.id, dimension: rule.dimension || 'F 节奏护栏', group: g.key, metric: 'pacing', label: '每波中位时长相对带(×1.40/×0.70) + 普通难度绝对 sanity + 总和带(×1.35/×0.75)',
          verdict, detail: blockers.concat(warns).join('；') || '全部在带内', blockers, warns,
          sumBaseline: rn(sumB), sumCandidate: rn(sumC), sumRatio: rn(sumRatio, 4), perWave, source: 'thresholds',
          threshold: { maxRatio, minRatio, sumMaxRatio, sumMinRatio, sanityLow: SAN_LOW, sanityHigh: SAN_HIGH, sanityDifficulty: sanityDiff }, note: rule.note || null,
        });
      }
      continue;
    }
    /* numeric */
    const numKeys = ['maxDelta', 'minDelta', 'maxRelDelta', 'minRelDelta', 'minCandidate', 'maxCandidate', 'ciLowerMin', 'ciUpperMax'];
    const nums = numKeys.filter((k) => typeof rule[k] === 'number' && Number.isFinite(rule[k]));
    const re = globToRegex(rule.metric || '*');
    let matched = 0;
    for (const [gk, g] of Object.entries(cmp.groups)) {
      if (!matchGroupPattern(rule.group, gk, g)) continue;
      for (const [mid, m] of Object.entries(g.metrics || {})) {
        if (!re.test(mid) || !m || m.available === false) continue;
        matched++;
        let verdict, detail = '';
        if (!nums.length) { verdict = 'pending_value'; detail = '规则未填数字阈值（草案占位）'; }
        else if (thresholds.signed !== true) { verdict = 'pending_signature'; detail = '阈值文件未签字（signed!=true）：不判 pass/fail'; }
        else {
          const needCI = typeof rule.ciLowerMin === 'number' || typeof rule.ciUpperMax === 'number';
          const hasCI = Array.isArray(m.ci95) && m.ci95[0] !== null && m.ci95[0] !== undefined;
          if (needCI && !hasCI) { verdict = 'insufficient_ci'; detail = '规则需要配对 95%CI（bootstrap），当前不可用（--bootstrap=0 或样本不足）'; }
          else {
            const fails = []; const diffV = m.diff, baseAbs = Math.abs(m.baseline);
            if (typeof rule.maxDelta === 'number' && !(diffV <= rule.maxDelta + eps)) fails.push(`Δ ${fmt(diffV, 4)} > maxDelta ${rule.maxDelta}`);
            if (typeof rule.minDelta === 'number' && !(diffV >= rule.minDelta - eps)) fails.push(`Δ ${fmt(diffV, 4)} < minDelta ${rule.minDelta}`);
            if (typeof rule.maxRelDelta === 'number' && baseAbs > eps && !(diffV / baseAbs <= rule.maxRelDelta + eps)) fails.push(`相对Δ ${fmt(diffV / baseAbs, 4)} > maxRelDelta ${rule.maxRelDelta}`);
            if (typeof rule.minRelDelta === 'number' && baseAbs > eps && !(diffV / baseAbs >= rule.minRelDelta - eps)) fails.push(`相对Δ ${fmt(diffV / baseAbs, 4)} < minRelDelta ${rule.minRelDelta}`);
            if (typeof rule.minCandidate === 'number' && !(m.candidate >= rule.minCandidate - eps)) fails.push(`候选值 ${fmt(m.candidate, 4)} < 绝对下限 ${rule.minCandidate}`);
            if (typeof rule.maxCandidate === 'number' && !(m.candidate <= rule.maxCandidate + eps)) fails.push(`候选值 ${fmt(m.candidate, 4)} > 绝对上限 ${rule.maxCandidate}`);
            if (typeof rule.ciLowerMin === 'number' && !(m.ci95[0] >= rule.ciLowerMin - eps)) fails.push(`95%CI 下界 ${fmt(m.ci95[0], 4)} < ${rule.ciLowerMin}`);
            if (typeof rule.ciUpperMax === 'number' && !(m.ci95[1] <= rule.ciUpperMax + eps)) fails.push(`95%CI 上界 ${fmt(m.ci95[1], 4)} > ${rule.ciUpperMax}`);
            verdict = fails.length ? 'fail' : 'pass'; detail = fails.join('；');
          }
        }
        const th = {};
        for (const k of numKeys) if (typeof rule[k] === 'number') th[k] = rule[k];
        evals.push({ ruleId: rule.id, dimension: rule.dimension || null, group: gk, metric: mid, label: m.label, unit: m.agg === 'rate' ? 'proportion' : m.agg, baseline: m.baseline, candidate: m.candidate, diff: m.diff, ci95: m.ci95, effect: m.effect, threshold: Object.keys(th).length ? th : null, verdict, detail, source: 'thresholds', note: rule.note || null });
      }
    }
    if (!matched) evals.push({ ruleId: rule.id, dimension: rule.dimension || null, group: rule.group || '*', metric: rule.metric, verdict: 'no_matching_metric', detail: '未匹配到可用指标（metric id 写错或该组无数据）' });
  }
  const byV = (vs) => evals.filter((e) => vs.includes(e.verdict));
  const blockers = byV(['fail', 'blocker']).length, warns = byV(['warn']).length, pending = byV(['pending_signature', 'pending_value']).length;
  const notEvaluated = byV(['insufficient_data', 'insufficient_ci', 'unavailable', 'no_matching_metric']).length;
  const notInSample = byV(['not_in_sample']).length;
  let gateStatus;
  if (thresholds.signed !== true) gateStatus = pending > 0 ? 'pending_signature' : 'not_signed';
  else if (blockers > 0) gateStatus = 'fail';
  else if (pending > 0) gateStatus = 'pending';
  else if (notEvaluated > 0) gateStatus = 'pass_with_unverified';
  else if (warns > 0) gateStatus = 'pass_with_warn';
  else gateStatus = 'pass';
  return {
    provided: true, signed: thresholds.signed === true, file: thresholds.file, sha256: thresholds.sha256, status: thresholds.signed === true ? 'signed' : 'unsigned',
    note: thresholds.signed === true ? '已加载签字阈值文件：仅含数字的规则评估 pass/fail；结构红线/单调性/完整性/节奏护栏按候选实测判定。' : '阈值文件未签字：数字规则不判 pass/fail（待 lead 签字）。',
    gate: { status: gateStatus, blockers, warns, pending, notEvaluated, notInSample, total: evals.length },
    evaluations: evals,
  };
}

const DRAFT_RULES = [
  { id: 'D01', dimension: '早期死亡', metric: 'outcome.earlyGameOver.w1to3.rateAll', direction: '不高于基线 + 容差（越小越好）', draft: '待 lead 签：maxDelta = [__] pp（基线可能为 0%，需考虑一分也贵）' },
  { id: 'D02', dimension: '早期死亡', metric: 'outcome.earlyGameOver.w1to5.rateAll', direction: '不高于基线 + 容差（越小越好）', draft: '待 lead 签：maxDelta = [__] pp' },
  { id: 'D03', dimension: '整体生存', metric: 'outcome.gameOver.rateAll', direction: '不高于基线 + 容差（越小越好）', draft: '待 lead 签：maxDelta = [__] pp' },
  { id: 'D04', dimension: '推进', metric: 'outcome.reachedW10.rateAll', direction: '不低于基线 − 容差（越大越好）', draft: '待 lead 签：minDelta = −[__] pp' },
  { id: 'D05', dimension: '首 BOSS', metric: 'outcome.bossWin.rateAll', direction: '不低于基线 − 容差（越大越好）', draft: '待 lead 签：minDelta = −[__] pp（主口径，含到达选择偏差）' },
  { id: 'D06', dimension: '首 BOSS', metric: 'outcome.bossWin.rateGivenReached', direction: '不低于基线 − 容差（越大越好）', draft: '待 lead 签：minDelta = −[__] pp（条件率，需与到达率同看）' },
  { id: 'D07', dimension: '受伤', metric: 'damage.hurtsPerRun.mean', direction: '不高于基线 + 容差（越小越好）', draft: '待 lead 签：maxDelta = +[__] 次/局（建议同时看相对值）' },
  { id: 'D08', dimension: '掉血', metric: 'damage.hpLostPerRun.mean', direction: '不高于基线 + 容差（越小越好）', draft: '待 lead 签：maxDelta = +[__] 点/局' },
  { id: 'D09', dimension: '复活', metric: 'damage.revivesPerRun.mean', direction: '不高于基线 + 容差（越小越好）', draft: '待 lead 签：maxDelta = +[__] 次/局' },
  { id: 'D10', dimension: '节奏（观测项，非硬门槛）', metric: 'pooledDurations.w1to5.median', direction: '仅观测；不设 18–30s 自动硬门槛', draft: '不设阈值，仅报告' },
  { id: 'D11', dimension: '结构红线（计划已批准）', structural: true, check: 'S1,S2,S3,S4,S5', direction: 'S1–S4 必过；S5 需 W11 样本', draft: '硬约束，无需数值签字（来自计划）' },
];
function draftMatrix(cmp) {
  return DRAFT_RULES.map((d) => {
    if (d.structural) {
      return { ...d, evaluations: Object.fromEntries(Object.entries(cmp.groups).map(([gk, g]) => [gk, g.structureVerdicts || {}])) };
    }
    const re = globToRegex(d.metric);
    const ex = {};
    for (const [gk, g] of Object.entries(cmp.groups)) {
      for (const [mid, m] of Object.entries(g.metrics)) if (re.test(mid) && m.available && !(mid in ex)) ex[mid] = { group: gk, baseline: m.baseline, candidate: m.candidate, diff: m.diff, ci95: m.ci95, effect: m.effect };
    }
    return { ...d, examples: ex };
  });
}

/* -------------------------------------------------------------------------- */
/* 6. Markdown: compare                                                       */
/* -------------------------------------------------------------------------- */
function metricDeltaCell(m, { pctMode = true } = {}) {
  if (!m || m.available === false) return '—';
  const isRate = m.agg === 'rate';
  const b = isRate ? pc(m.baseline) : fmt(m.baseline, 2);
  const c = isRate ? pc(m.candidate) : fmt(m.candidate, 2);
  const d = isRate ? sgnpc(m.diff) : sgn(m.diff);
  const ci = isRate ? ciCell(m.ci95, 2, true) : ciCell(m.ci95, 2);
  return `${b} → ${c}（Δ ${d} ${ci}）${EFFECT_LABEL[m.effect] || m.effect}`;
}
function mdCompare(cmp) {
  const L = [];
  const S = cmp.sources, BG = S.baseline, CG = S.candidate;
  const baseName = BG.file.split('/').pop(), candName = CG.file.split('/').pop();
  L.push(`# TINCAN v43.1 配对对比分析 — ${candName} vs ${baseName}`, '');
  L.push(`> 生成时间：${cmp.generatedAt}；工具 \`tools/v431-analyze.mjs\`（${cmp.tool.version}，纯分析）。`);
  L.push(`> **阈值状态：${cmp.thresholds.provided ? (cmp.thresholds.signed ? '已加载签字阈值文件' : '阈值文件未签字 → 全部待签') : '未加载阈值文件（未锁定）'}。** 差值 = 候选 − 基线；比例差以百分点(pp)展示；95%CI 为按 seed 配对 bootstrap 百分位区间（B=${cmp.options.bootstrap}，seed=${cmp.options.bootstrapSeed}）。`, '');
  if (cmp.thresholds && cmp.thresholds.gate) {
    const gt = cmp.thresholds.gate;
    L.push(`> **自动验收门状态（签字文件口径）：\`${gt.status}\`** — blocker ${gt.blockers}｜WARN ${gt.warns}｜待签 ${gt.pending}｜未评估 ${gt.notEvaluated}｜样本外(not_in_sample) ${gt.notInSample}｜共 ${gt.total} 项。`, '');
  }

  L.push('## 1. 两个数据源与 SHA-256', '');
  L.push('| 角色 | 分析文件 | 分析文件 SHA-256 | 大小 | schema | 仿真工具/版本 | 生成时间 | 被仿真候选文件 | 候选 HTML SHA-256 |', '|---|---|---|---:|---|---|---|---|---|');
  const row = (role, s) => L.push(`| ${role} | \`${s.file}\` | \`${s.sha256}\` | ${s.bytes.toLocaleString()} B | \`${s.schema}\` | \`${s.tool || '—'}\` ${s.toolVersion || ''} | ${s.generatedAt || '—'} | \`${s.candidate?.file || '—'}\` | \`${s.candidate?.sha256 || '—'}\` |`);
  row('基线 baseline', BG); row('候选 candidate', CG);
  L.push('', `- 基线有效 run ${BG.validRuns}；候选有效 run ${CG.validRuns}。配置口径：基线 maxSec=${BG.config?.maxSec ?? '—'} / stopWave=${BG.config?.stopWave ?? '—'}；候选 maxSec=${CG.config?.maxSec ?? '—'} / stopWave=${CG.config?.stopWave ?? '—'}。`, '');

  L.push('## 2. 口径一致性检查与种子配对', '');
  L.push('| 检查 | 基线 | 候选 | 结果 | 说明 |', '|---|---|---|---|---|');
  for (const c of cmp.checks) L.push(`| ${c.label} | ${typeof c.baseline === 'object' && c.baseline !== null ? '`' + JSON.stringify(c.baseline).slice(0, 30) + '…`' : (c.baseline ?? '—')} | ${typeof c.candidate === 'object' && c.candidate !== null ? '`' + JSON.stringify(c.candidate).slice(0, 30) + '…`' : (c.candidate ?? '—')} | ${c.ok === null ? '提示' : (c.ok ? '✅ 一致' : '⚠ 不一致')}${c.hard ? '' : '（软）'} | ${c.note || ''} |`);
  L.push('', `**总体可比性：${cmp.comparable ? '✅ 硬口径一致，可做同口径配对对比' : '⚠ 存在硬口径不一致，差值属混合效应，不能直接归因于候选改动'}。**`, '');
  if (cmp.warnings.length) { L.push('警告：'); for (const w of cmp.warnings) L.push(`- ${w}`); L.push(''); }
  L.push('| 组 | 基线 n | 候选 n | 配对共同 seed | 仅基线 | 仅候选 | 共同 seed 范围 |', '|---|---:|---:|---:|---:|---:|---|');
  for (const g of Object.values(cmp.groups)) L.push(`| ${g.key} | ${g.sample.baseline} | ${g.sample.candidate} | ${g.sample.common} | ${g.sample.onlyBaseline} | ${g.sample.onlyCandidate} | \`${g.sample.commonSeeds || '—'}\` |`);
  L.push('');

  L.push('## 3. 总体结局与受伤差值（配对共同种子；每格：基线 → 候选（Δ [95%CI] 效应））', '');
  const keyRows = [
    ['outcome.gameOver.rateAll', '全因死亡率'], ['outcome.earlyGameOver.w1to3.rateAll', 'W1–3 死亡率'], ['outcome.earlyGameOver.w1to5.rateAll', 'W1–5 死亡率'],
    ['outcome.reachedW10.rateAll', 'W10 到达率'], ['outcome.w10Cleared.rateAll', 'W10 清波率（全样本）'], ['outcome.bossWin.rateAll', '首 BOSS 通关率（全样本）'], ['outcome.bossWin.rateGivenReached', '首 BOSS 通关率（到达者）'],
    ['outcome.timedOut.rateAll', '超时率'], ['outcome.firstDown.w1to5.rateAll', '首次 down ≤W5'], ['damage.hurtsPerRun.mean', '每局受伤次数 mean'], ['damage.hpLostPerRun.mean', '每局掉血 mean'], ['damage.damageRawPerRun.mean', '每局原始伤害 mean'], ['damage.revivesPerRun.mean', '每局复活次数 mean'], ['simSec.mean', '单局 simSec mean'],
  ];
  for (const g of Object.values(cmp.groups)) {
    if (g.status !== 'paired') { L.push(`### ${g.key} — ${g.status}（基线 n=${g.sample.baseline}，候选 n=${g.sample.candidate}，无共同 seed）`, ''); continue; }
    L.push(`### ${g.key}（配对 seed 数 ${g.sample.common}）`, '');
    L.push('| 指标 | 基线 | 候选 | Δ [95% CI] | 方向/效应 |', '|---|---:|---:|---|---|');
    for (const [mid, label] of keyRows) {
      const m = g.metrics[mid];
      if (!m || m.available === false) { L.push(`| ${label} | — | — | — | 数据不可用 |`); continue; }
      const isRate = m.agg === 'rate';
      L.push(`| ${label} | ${isRate ? `${pc(m.baseline)}（n=${m.nBaseline}）` : fmt(m.baseline, 3)} | ${isRate ? `${pc(m.candidate)}（n=${m.nCandidate}）` : fmt(m.candidate, 3)} | ${isRate ? sgnpc(m.diff) : sgn(m.diff, 3)} ${isRate ? ciCell(m.ci95, 2, true) : ciCell(m.ci95, 3)} | ${EFFECT_LABEL[m.effect] || m.effect} |`);
    }
    L.push('');
  }
  L.push('> 效应（改善/退化）按指标极性判定：死亡/受伤/掉血/复活越低越好；到达率/通关率越高越好；时长/超时为中性仅标上升/下降。效应仅在 95%CI 不跨 0 时标注方向，否则为“不确定(CI跨0)”。', '');

  L.push('## 4. 每波清波时长 / 清波率 / 敌数 / 兵种出现差值（正常清波样本）', '');
  L.push('每格格式：`基线→候选（Δ [95%CI]）`；时长单位秒，比例为 pp。看门狗/近似样本同单文件口径剔除。', '');
  for (const g of Object.values(cmp.groups)) {
    if (g.status !== 'paired') continue;
    L.push(`### ${g.key}`, '');
    L.push('| 波 | 中位时长 | 均值时长 | 清波率(已进入) | 观测敌数均值/清波 | Δ敌数(观测−期望) | sniper出现率 | heavy出现率 | 带词缀率 |', '|---|---|---|---|---|---|---|---|---|');
    const cell = (id) => { const m = g.metrics[id]; if (!m || m.available === false) return '—'; const isRate = m.agg === 'rate'; return `${isRate ? pc(m.baseline) : fmt(m.baseline, 2)}→${isRate ? pc(m.candidate) : fmt(m.candidate, 2)}（${isRate ? sgnpc(m.diff) : sgn(m.diff, 2)} ${isRate ? ciCell(m.ci95, 2, true) : ciCell(m.ci95, 2)}）`; };
    for (const w of WAVES) {
      L.push(`| W${w} | ${cell(`wave.${w}.duration.median`)} | ${cell(`wave.${w}.duration.mean`)} | ${cell(`wave.${w}.clearRateGivenEntered`)} | ${cell(`wave.${w}.enemy.meanObservedPerClear`)} | ${cell(`wave.${w}.enemy.meanDeltaPerClear`)} | ${cell(`wave.${w}.appearance.sniper.rate`)} | ${cell(`wave.${w}.appearance.heavy.rate`)} | ${cell(`wave.${w}.appearance.anyAffix.rate`)} |`);
    }
    L.push(`| 合并 W1–5 | ${cell('pooledDurations.w1to5.median')} | ${cell('pooledDurations.w1to5.mean')} | — | — | — | — | — | — |`);
    L.push(`| 合并 W6–9 | ${cell('pooledDurations.w6to9.median')} | ${cell('pooledDurations.w6to9.mean')} | — | — | — | — | — | — |`);
    L.push('');
  }

  L.push('## 5. 配对转移（二项结局；共同 seed 的 0/1 转移计数）', '');
  L.push('| 组 | 结局 | 都未发生 | 仅基线发生 | 仅候选发生 | 都发生 | 不一致对 McNemar 精确 p（双侧） |', '|---|---|---:|---:|---:|---:|---:|');
  const tLabel = { earlyDeathW1to3: 'W1–3 死亡', earlyDeathW1to5: 'W1–5 死亡', gameOver: '全因死亡 gameOver', reachedW10: '到达 W10', w10Cleared: 'W10 清波', bossWin: '首 BOSS 通关' };
  for (const g of Object.values(cmp.groups)) {
    if (g.status !== 'paired') continue;
    for (const [k, label] of Object.entries(tLabel)) { const t = g.transitions[k]; if (!t) continue; L.push(`| ${g.key} | ${label} | ${t.both0} | ${t.base1Cand0} | ${t.base0Cand1} | ${t.both1} | ${t.mcnemarExactP ?? '—'} |`); }
  }
  L.push('', '> “仅基线发生→候选未发生”对负面结局（死亡）是改善、对正面结局（到达/通关）是退化。McNemar 精确 p 未做多重校正，仅作配对证据参考。', '');

  L.push('## 6. 候选三档难度单调性（描述性）', '');
  for (const [s, m] of Object.entries(cmp.candidateMonotonicity.byStrategy)) {
    if (!m.available) { L.push(`- **${s}**：数据不足（${m.reason || '—'}）`); continue; }
    L.push(`- **${s}**：${m.status === 'monotone' ? '全部指标方向单调' : `不单调指标 ${m.violations}/${m.totalMetrics}（${m.violatingMetrics.join(', ')}）`}；明细见 compare JSON \`candidateMonotonicity.byStrategy.${s}\` 或候选单文件摘要。`);
  }
  L.push('');

  L.push('## 7. 候选结构红线核对（S1a/S1b/S2–S5；来自 lead 签字文件 E 与批准计划）', '');
  L.push('| 组 | S1a W1 仅 grunt | S1b W2 仅 grunt+fast | S2 W3 狙≤2 无重 | S3 W4 重≤2 | S4 W1–10 无词缀 | S5 W11 起 | W1–10 带词缀样本 |', '|---|---|---|---|---|---|---|---|');
  const badge = (c) => (c === 'pass' ? '✅ 过' : c === 'fail' ? '❌ 未过' : c === 'insufficient_data' ? '待数据' : '—');
  for (const g of Object.values(cmp.groups)) {
    const v = g.structureVerdicts || {};
    const st = g.candidateStructure;
    L.push(`| ${g.key} | ${badge(v.S1a)} | ${badge(v.S1b)} | ${badge(v.S2)} | ${badge(v.S3)} | ${badge(v.S4)} | ${badge(v.S5)} | ${st ? `${st.affix.w1to10.clearsWithAnyAffix}/${st.affix.w1to10.samples}` : '—'} |`);
  }
  L.push('');

  L.push('## 8. 验收矩阵（按 lead 签字阈值评估）', '');
  const T = cmp.thresholds;
  if (T.provided) {
    L.push(`阈值文件：\`${T.file}\`（SHA-256 \`${T.sha256}\`，signed=${T.signed}）。${T.note}`, '');
    L.push('| 规则 | 维度 | 组 | 指标 | 基线 → 候选（Δ [95%CI]） | 阈值 | 判定 | 详情 |', '|---|---|---|---|---|---|---|---|');
    for (const e of T.evaluations) {
      const tv = e.threshold ? Object.entries(e.threshold).filter(([, v]) => v !== null).map(([k, v]) => `${k}=${k.includes('Rel') ? pc(v) : v}`).join(', ') : '—';
      let meas = '—';
      if (e.source === 'thresholds' && e.baseline !== undefined && e.baseline !== null) { const isRate = e.unit === 'proportion'; meas = `${isRate ? pc(e.baseline) : fmt(e.baseline, 2)} → ${isRate ? pc(e.candidate) : fmt(e.candidate, 2)}（${isRate ? sgnpc(e.diff) : sgn(e.diff, 2)} ${isRate ? ciCell(e.ci95, 2, true) : ciCell(e.ci95, 2)}）`; }
      const vLabel = { pass: '✅ pass', fail: '❌ fail', pending_signature: '待签（文件未签字）', pending_value: '待签（阈值空缺）', insufficient_data: '数据不足', unavailable: '不可用', no_matching_metric: '未匹配指标' }[e.verdict] || e.verdict;
      L.push(`| ${e.ruleId} | ${e.dimension || '—'} | ${e.group} | ${e.label || e.metric} | ${meas} | ${tv} | ${vLabel} | ${e.detail || ''} |`);
    }
    L.push('');
  } else {
    L.push('未加载阈值文件：**全部判定=待签**。下表为候选对比模板（实测值取自候选对比；阈值留空待 lead 签字后填入 `thresholds.signed.json` 并用 `--thresholds` 重跑）。', '');
    L.push('| 编号 | 维度 | 指标 | 方向 | 实测（示例组：基线 → 候选 Δ [95%CI]） | 阈值草案（待签） | 判定 |', '|---|---|---|---|---|---|---|');
    const exGroup = cmp.groups['demo|d1'] ? 'demo|d1' : Object.keys(cmp.groups)[0];
    const eg = cmp.groups[exGroup];
    for (const d of DRAFT_RULES) {
      if (d.structural) continue;
      const re = globToRegex(d.metric); const mid = Object.keys(eg.metrics).find((id) => re.test(id) && eg.metrics[id].available);
      const m = mid ? eg.metrics[mid] : null;
      L.push(`| ${d.id} | ${d.dimension} | ${d.metric} | ${d.direction} | ${m ? `${exGroup}：` + metricDeltaCell(m) : '—'} | ${d.draft} | 待签 |`);
    }
    L.push('');
    L.push('结构红线（计划已批准的硬约束，非数值阈值）逐组核对见第 7 节；候选全组 S1–S4 通过、S5 有 W11 数据后通过方可签字放行。', '');
  }

  L.push('## 9. 读法与限制', '');
  for (const x of cmp.limitations) L.push(`- ${x}`);
  L.push('- 差值 CI 跨 0 = 当前样本不足以区分候选与基线；CI 不含 0 也不等于“有实际意义”，需结合签字阈值与效应量。');
  L.push('- 自动策略不是真人胜率；旧 BACKLOG 的 18–30s / 25–40s / 60–90s 与绝对死亡率仅作真人体验参考，本矩阵不自动套用。');
  L.push('');
  return L.join('\n');
}

/* -------------------------------------------------------------------------- */
/* 7. Self-test & main                                                        */
/* -------------------------------------------------------------------------- */
function assert(cond, msg) { if (!cond) throw new Error('SELF-TEST FAIL: ' + msg); }
function approx(a, b, eps = 1e-4) { return Math.abs(a - b) <= eps; }
function selfTest() {
  assert(quantileSorted([1, 2, 3, 4], 0.5) === 2.5, 'quantile median');
  assert(quantileSorted([1, 2, 3, 4], 0.25) === 1.75, 'quantile p25');
  const w = wilson(5, 10);
  assert(approx(w.lo, 0.236593, 1e-4) && approx(w.hi, 0.763407, 1e-4), `wilson(5,10)=[${w.lo},${w.hi}]`);
  const w0 = wilson(0, 200);
  assert(w0.lo >= 0 && w0.lo < 1e-6 && w0.hi > 0.01 && w0.hi < 0.025, `wilson(0,200)=[${w0.lo},${w0.hi}]`);
  /* legacy 形状适配 */
  const leg = normalizeRun({ tag: 'progress', diff: 1, seed: 7, over: false, sec: 60, kills: 10, hurts: 3, revives: 0, cleared: 6, clearedWaves: 6, wave: 7, hp: 2, maxhp: 4, mode: 'play', clears: [{ w: 4, t: 5.8, hp: 3, hurts: 2 }, { w: 5, t: 9.2, hp: 2, hurts: 3 }, { w: 6, t: 15.2, hp: 2, hurts: 4 }] }, { legacy: true, defaultStrategy: 'legacy_demo' });
  assert(leg.clears.length === 3 && leg.clears[0].wave === 4 && leg.clears[0].durationSec === 5.8 && leg.clears[0].normalDuration === true, 'legacy clear normalize');
  assert(leg.hurts === 3 && leg.clears[0].hurts === null && leg.clears[0].legacyCumulativeHurts === 2, 'legacy cumulative hurts not treated as per-wave');
  assert(leg.bossWin === null && leg.w10Cleared === false && leg.reachedW10 === false && leg.enteredKnown === false, 'legacy availability');
  /* 哨兵形状 + 看门狗识别 */
  const mk = (seed, diff, strat, hurts, over, overWave, w2forced) => ({
    runKey: `${strat}:d${diff}:s${seed}`, strategy: strat, diff, seed, status: over ? 'game_over' : 'cleared_to_stop', over, completed: !over, timedOut: false, simSec: over ? 40 : 90,
    hurts, hpLost: hurts, damageRaw: hurts, revives: 0, hurtBlocked: 0, firstDownWave: over ? overWave : null, gameOverWave: over ? overWave : null,
    reachedW10: !over, w10Cleared: !over, w10PickCount: over ? 1 : 3, bossWin: !over, maxWaveEntered: over ? overWave : 10,
    clears: [
      { wave: 1, status: 'cleared', durationSec: 4 + seed * 0.01, durationApprox: false, forcedWaveTimeoutClear: false, hurts: 0, hpLost: 0, damageRaw: 0, expectedPlanned: { total: 3, byType: { grunt: 2, fast: 1, sniper: 0, heavy: 0, boss: 0 } }, observedPlanned: { total: 3, byType: { grunt: 2, fast: 1, sniper: 0, heavy: 0, boss: 0 }, byAffix: { none: 3 }, withAffix: 0 }, splitChildren: { total: 0 } },
      { wave: 2, status: 'cleared', durationSec: w2forced ? 80 : 6, durationApprox: !!w2forced, forcedWaveTimeoutClear: !!w2forced, hurts: 1, hpLost: 1, damageRaw: 1, expectedPlanned: { total: 4, byType: { grunt: 1, fast: 3, sniper: 0, heavy: 0, boss: 0 } }, observedPlanned: { total: 4, byType: { grunt: 1, fast: 3, sniper: 0, heavy: 0, boss: 0 }, byAffix: { none: 4 }, withAffix: 0 }, splitChildren: { total: 0 } },
    ],
    unfinishedWave: over ? { wave: overWave, status: 'game_over', durationSec: 3.3, hurts: 2, hpLost: 2 } : null, picks: [{ wave: 1, isFillCard: false }, { wave: 2, isFillCard: false }, { wave: 3, isFillCard: false }], boss: { spawned: !over, phase2Entered: false, killed: !over, killByWaveTimeoutRule: false, aliveAtFailure: false },
  });
  const rows = [mk(1, 1, 'demo', 5, false, null, false), mk(2, 1, 'demo', 7, false, null, true), mk(3, 1, 'demo', 3, true, 2, false), mk(4, 1, 'demo', 4, true, 3, false)];
  const g = summarizeGroup(rows.map((x) => normalizeRun(x, { legacy: false })), { strategy: 'demo', diff: 1, B: 50, rng: mulberry32(1) });
  assert(g.n === 4, 'group n');
  assert(g.outcomes.gameOver.k === 2 && g.outcomes.gameOver.p === 0.5, 'gameOver rate');
  assert(g.outcomes.earlyGameOver.w1to3.k === 2 && g.outcomes.earlyGameOver.w1to5.k === 2, 'early gameOver');
  assert(g.waves.w1.normalDurationSamples === 4 && g.waves.w1.durationSec.median === 4.025, `W1 normal median=${g.waves.w1.durationSec.median}`);
  assert(g.waves.w2.normalDurationSamples === 3 && g.waves.w2.excluded.watchdogForced === 1 && approx(g.waves.w2.durationSec.median, 6, 1e-9), `W2 watchdog exclusion normal=${g.waves.w2.normalDurationSamples} median=${g.waves.w2.durationSec.median}`);
  assert(g.pooledDurations.w1to5.n === 7, `pooled normal n=${g.pooledDurations.w1to5.n}`);
  assert(g.waves.w2.enemy.meanExpected === 4 && g.waves.w2.types.sniper.appearance.k === 0 && g.waves.w1.types.fast.appearance.k === 4, 'composition');
  assert(g.waves.w2.incomplete.gameOver === 1, 'incomplete/unfinished wave counted as censored');
  assert(g.structure.checks.find((c) => c.id === 'S1').ok === true, 'S1 pass on synthetic');
  /* 文件级：JSONL + 配对对比 + 阈值待签 */
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v431-analyze-selftest-'));
  try {
    const baseRuns = [], candRuns = [];
    for (let d = 0; d < 3; d++) for (let s = 1; s <= 12; s++) {
      const hurtB = 10 - d + (s % 3), hurtC = Math.max(0, hurtB - 2);
      baseRuns.push(mk(s, d, 'demo', hurtB, s % 6 === 0, 2, false));
      const c = mk(s, d, 'demo', hurtC, s % 12 === 0, 2, false); c.bossWin = c.reachedW10 = c.w10Cleared = s % 12 !== 0; if (s % 12 === 0) { c.status = 'cleared_to_stop'; c.over = false; c.gameOverWave = null; c.reachedW10 = false; c.w10Cleared = false; c.bossWin = false; c.maxWaveEntered = 9; c.unfinishedWave = null; }
      candRuns.push(c);
    }
    const bj = { schema: 'tincan-v431-early-sim-v1', tool: 'synthetic', config: { maxSec: 300, stopWave: 10, dt: 1 / 60, loadout: {}, strategies: ['demo'] }, strategyHashes: { demo: 'h1' }, candidate: { file: 'synthetic.html', sha256: 'aaa' }, runs: baseRuns };
    const cj = { schema: 'tincan-v431-early-sim-v1', tool: 'synthetic', config: { maxSec: 300, stopWave: 10, dt: 1 / 60, loadout: {}, strategies: ['demo'] }, strategyHashes: { demo: 'h1' }, candidate: { file: 'candidate.html', sha256: 'bbb' }, runs: candRuns };
    const bf = path.join(tmp, 'b.json'), cf = path.join(tmp, 'c.json');
    fs.writeFileSync(bf, JSON.stringify(bj)); fs.writeFileSync(cf, JSON.stringify(cj));
    const jf = path.join(tmp, 'c.jsonl'); fs.writeFileSync(jf, candRuns.map((r) => JSON.stringify(r)).join('\n'));
    const jn = normalizeReport(jf);
    assert(jn.runs.length === 36 && jn.meta.schema === 'jsonl-runs' && jn.meta.jsonl === true, 'jsonl detected');
    const bn = normalizeReport(bf), cn = normalizeReport(cf);
    assert(bn.runs.length === 36 && cn.runs.length === 36, 'loaded 36/36');
    const bA = summarizeReport(bn, { B: 30, seed: 7 }), cA = summarizeReport(cn, { B: 30, seed: 7 });
    assert(bA.groups['demo|d1'].damage.hurtsPerRun.mean === 10, 'base hurts mean');
    const cmp = compareReports(bn, cn, bA, cA, { B: 40, seed: 7, thresholds: null });
    const m = cmp.groups['demo|d1'].metrics['damage.hurtsPerRun.mean'];
    assert(cmp.comparable === true, 'comparable');
    /* 合成数据：候选 hurts 恰为每 seed 少 2 次、其余不变 → 配对差 -2、bootstrap CI [-2,-2]、效应 better（更少受伤） */
    assert(m.diff === -2 && m.effect === 'better' && Array.isArray(m.ci95) && m.ci95[0] === -2 && m.ci95[1] === -2, `paired hurts diff=${m.diff} effect=${m.effect} ci=${JSON.stringify(m.ci95)}`);
    assert(cmp.checks.find((c) => c.id === 'strategyHashes').ok === true, 'strategy hash check');
    assert(cmp.thresholds.provided === false && cmp.thresholds.evaluations.length === 0, 'no thresholds -> no verdicts');
    assert(cmp.groups['demo|d1'].sample.common === 12, 'paired common seeds');
    const md = mdCompare(cmp); assert(md.includes('待签') && md.includes('demo|d1'), 'compare md renders');
    const smd = mdSummary(bA); assert(smd.includes('三档难度单调性') && smd.includes('数据质量检查'), 'summary md renders');
    /* 可信阈值文件：未签字 → 只待签；签字 → 评估 */
    const unsigned = { file: 'unsigned.json', sha256: 'x', signed: false, rules: [{ id: 'T1', dimension: '受伤', metric: 'damage.hurtsPerRun.mean', maxDelta: 0.5 }] };
    const ce1 = evaluateThresholds(cmp, cA, unsigned);
    assert(ce1.evaluations.every((e) => e.verdict === 'pending_signature'), 'unsigned thresholds -> pending_signature');
    const signed = { ...unsigned, signed: true, rules: [{ id: 'T1', dimension: '受伤', metric: 'damage.hurtsPerRun.mean', maxDelta: 0.5 }, { id: 'T2', dimension: '受伤', metric: 'damage.hurtsPerRun.mean', maxDelta: -3, group: 'demo|d1' }, { id: 'S', type: 'structural', check: 'S1' }] };
    const ce2 = evaluateThresholds(cmp, cA, signed);
    assert(ce2.evaluations.filter((e) => e.ruleId === 'T1').every((e) => e.verdict === 'pass'), 'signed pass');
    assert(ce2.evaluations.some((e) => e.ruleId === 'T2' && e.verdict === 'fail'), 'signed fail on maxDelta -3');
    assert(ce2.evaluations.some((e) => e.ruleId === 'S' && e.verdict === 'pass'), 'structural rule eval');
    const cmps = compareReports(bn, cn, bA, cA, { B: 20, seed: 7, thresholds: signed });
    assert(mdCompare(cmps).includes('✅ pass'), 'signed md renders verdicts');
    /* 重复 key / error run */
    const dup = normalizeReport((() => { const f = path.join(tmp, 'dup.json'); fs.writeFileSync(f, JSON.stringify({ runs: [...baseRuns, baseRuns[0], { error: 'boom', seed: 1, diff: 0, strategy: 'demo' }] })); return f; })());
    assert(dup.runs.length === 36 && dup.dupKeys.length === 1 && dup.errorRuns.length === 1, 'dup/error handling');
    /* 拒绝性能报告形状 */
    let rejected = false; try { normalizeReport((() => { const f = path.join(tmp, 'perf.json'); fs.writeFileSync(f, JSON.stringify({ runs: [{ key: 'wave07', avgFps: 240 }] })); return f; })()); } catch (e) { rejected = true; }
    assert(rejected, 'reject non-sim runs');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log('SELF-TEST OK: quantile / wilson / legacy adapter / sentinel adapter / watchdog exclusion / paired bootstrap / thresholds pending-vs-signed / markdown');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) { console.log(HELP); return; }
  if (args['self-test']) { selfTest(); return; }
  const outDir = path.resolve(ROOT, args['out-dir'] || 'reports/v431/analysis');
  const B = args.bootstrap !== undefined ? Number(args.bootstrap) : 2000;
  const seed = args.seed !== undefined ? Number(args.seed) : 431;
  if (!Number.isFinite(B) || B < 0) throw new Error(`bad --bootstrap: ${args.bootstrap}`);
  if (!Number.isFinite(seed)) throw new Error(`bad --seed: ${args.seed}`);
  const thresholds = args.thresholds ? loadThresholds(args.thresholds) : null;
  let did = 0;
  const inputs = [...args.input.flatMap((s) => String(s).split(',')).filter(Boolean), ...args._];
  for (const file of inputs) {
    const t0 = Date.now();
    const norm = normalizeReport(file);
    const a = summarizeReport(norm, { B, seed });
    const stem = inputs.length === 1 && args.name ? String(args.name) : path.basename(file).replace(/\.[^.]+$/, '');
    fs.mkdirSync(outDir, { recursive: true });
    const outJson = path.join(outDir, `${stem}.summary.json`);
    const outMd = path.join(outDir, `${stem}.summary.md`);
    fs.writeFileSync(outJson, JSON.stringify(a, null, 2) + '\n', 'utf8');
    fs.writeFileSync(outMd, mdSummary(a), 'utf8');
    did++;
    if (!args.quiet) console.log(`[summary] ${file} -> ${rel(outJson)}, ${rel(outMd)} | groups=${Object.keys(a.groups).length} validRuns=${a.quality.validRuns} errors=${a.quality.errorRuns} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    if (a.source.legacy && !args.quiet) console.log('  ⚠ legacy 形状：仅解析冒烟，不作 seed 结论');
  }
  if (args.baseline || args.candidate) {
    if (!args.baseline || !args.candidate) throw new Error('对比模式需要同时给 --baseline=FILE 与 --candidate=FILE');
    const baseNorm = normalizeReport(args.baseline);
    const baseA = summarizeReport(baseNorm, { B, seed });
    for (const candFile of String(args.candidate).split(',').map((s) => s.trim()).filter(Boolean)) {
      const t0 = Date.now();
      const candNorm = normalizeReport(candFile);
      const candA = summarizeReport(candNorm, { B, seed });
      const cmp = compareReports(baseNorm, candNorm, baseA, candA, { B, seed, thresholds });
      if (!thresholds) cmp.matrix = { status: 'draft_pending_lead_sign', note: '未加载阈值文件：判定一律待签；thresholds.template.json 为签字模板。', rules: draftMatrix(cmp) };
      else cmp.matrix = { status: cmp.thresholds.signed ? 'signed_evaluated' : 'unsigned_pending', evaluations: cmp.thresholds.evaluations };
      const baseStem = path.basename(args.baseline).replace(/\.[^.]+$/, '');
      const candStem = path.basename(candFile).replace(/\.[^.]+$/, '');
      fs.mkdirSync(outDir, { recursive: true });
      const outJson = path.join(outDir, `${candStem}_vs_${baseStem}.compare.json`);
      const outMd = path.join(outDir, `${candStem}_vs_${baseStem}.compare.md`);
      fs.writeFileSync(outJson, JSON.stringify(cmp, null, 2) + '\n', 'utf8');
      fs.writeFileSync(outMd, mdCompare(cmp), 'utf8');
      did++;
      if (!args.quiet) console.log(`[compare] ${candFile} vs ${args.baseline} -> ${rel(outJson)}, ${rel(outMd)} | comparable=${cmp.comparable} pairedGroups=${Object.values(cmp.groups).filter((g) => g.status === 'paired').length} thresholds=${cmp.thresholds.status} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  }
  if (!did) { console.log(HELP); process.exitCode = 2; }
}
const IS_MAIN = process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === path.resolve(TOOL_PATH).toLowerCase();
if (IS_MAIN) main().catch((e) => { console.error('[v431-analyze] FATAL', e && e.stack || e); process.exit(1); });
