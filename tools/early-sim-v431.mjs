#!/usr/bin/env node
/* TINCAN v43.1 P0-02 — independent early-curve simulation (read-only against candidate file).
 *
 * Why this exists instead of reusing tools/balance-sim.mjs:
 *   v43's grnd() captured _grnd = Math.random at page load. The legacy tool only replaces
 *   Math.random per run, so its seed labels are not reproducible on v43+. This tool rebinds
 *   both Math.random AND _grnd for every run and never uses ?seed= on the page URL.
 *
 * Usage (from repo root):
 *   node tools/early-sim-v431.mjs --file=index.v43.html \
 *     --out=reports/v431/early_baseline_v43.json
 *   optional: --seeds=1-200 --diffs=0,1,2 --strategies=demo,novice
 *             --max-sec=300 --stop-wave=10 --jobs=6 [--core-ids=id1,id2]
 *
 * Scope: simulation only (no draw; rAF disabled, ?gl=0 used solely to skip GL init).
 * Writes only the requested reports/v431 JSON/Markdown. Never edits the candidate HTML.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser, sleep } from './cdp-lite.mjs';

const TOOL_PATH = fileURLToPath(import.meta.url);
const ROOT = process.cwd();
const TOOL_VERSION = 'early-sim-v431/1.0.0';
const DT = 1 / 60;

const STRATEGY_META = {
  demo: {
    version: 'builtin-demoUpdate-v43-wrapper-ui-v1',
    summary: '原版 demoUpdate 原样用于 play（遇弹横移、190/110 距离带、垂直绕行、按弹速提前量）；自动选卡固定 card0、不锁不换；不额外加 dash、不读到未来波次。',
  },
  novice: {
    version: 'novice-basic-v1',
    summary: '合成新手代理（非真人胜率）：只有当前活敌(spawn<=0)最近目标；>190 直线接近、<110 直线后退、110..190 停步；直瞄敌车当前位置、无提前量；不读子弹/预警/下一波/种子；不冲刺不横移；自动选当前第一张卡、不锁不换。',
  },
};
const STRATEGY_IDS = Object.keys(STRATEGY_META);
const SHA256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const STRATEGY_HASHES = Object.fromEntries(STRATEGY_IDS.map((k) => [k, SHA256(STRATEGY_META[k].version + '\n' + STRATEGY_META[k].summary)]));

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const eq = a.indexOf('=');
    if (eq > 0) out[a.slice(2, eq)] = a.slice(eq + 1);
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out[a.slice(2)] = argv[++i];
    else out[a.slice(2)] = 'true';
  }
  return out;
}
function parseList(text, min, max) {
  const vals = [];
  for (const tok of String(text).split(',').map((s) => s.trim()).filter(Boolean)) {
    const m = /^(-?\d+)-(-?\d+)$/.exec(tok);
    if (m) {
      const a = +m[1], b = +m[2];
      const step = a <= b ? 1 : -1;
      for (let n = a; step > 0 ? n <= b : n >= b; n += step) if (n >= min && n <= max) vals.push(n);
    } else {
      const n = Number(tok);
      if (Number.isInteger(n) && n >= min && n <= max) vals.push(n);
    }
  }
  return [...new Set(vals)];
}
const round = (x, d = 6) => (Number.isFinite(x) ? Number(x.toFixed(d)) : null);

/* ------------------------------------------------------------------------- */
/* Browser-side engine. Serialized with Function#toString and evaluated in Chrome. */
/* ------------------------------------------------------------------------- */
function installSim431(meta) {
  if (window.__SIM431__) return window.__SIM431__.info;

  const original = { demoUpdate, clickCard, makeEnemy, killEnemy, nextWave, hurtPlayer, revive, gameOver, tryDash, grnd };
  const claimedPlanned = new WeakSet();
  const S431 = { policy: 'demo', cur: null, orig: original, info: null };
  const r6 = (x, d = 6) => (Number.isFinite(x) ? Number(x.toFixed(d)) : null);
  const DT = 1 / 60;
  const LOAD_KEYS = ['hull', 'turret', 'ammo', 'armor', 'track', 'gadget', 'engine', 'decal'];
  const zeroLoad = () => ({ hull: 0, turret: 0, ammo: 0, armor: 0, track: 0, gadget: 0, engine: 0, decal: 0 });

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function zeroTypes() { return { grunt: 0, fast: 0, sniper: 0, heavy: 0, boss: 0 }; }
  function newBoss() {
    return {
      spawned: false, spawnWave: null, spawnWallSec: null, spawnWaveT: null,
      baseHp: null, maxHp: null, phase2Threshold: null, minHp: null,
      phase2Entered: false, phase2EnterSec: null, phase2EnterWaveT: null, phase2EnterHp: null,
      killed: false, killWallSec: null, killWaveT: null, killHp: null, killByWaveTimeoutRule: false, phase2AtKill: null,
      aliveAtFailure: null, hpAtFailure: null, phase2AtFailure: null, aliveAtTimeout: null, hpAtEnd: null,
    };
  }
  function newW10() {
    return {
      reached: false, startWallSec: null, startWaveT: null,
      bossSpawnWallSec: null, bossKillWallSec: null, cardsEntered: false, clearWallSec: null,
      wave10ClearSec: null, bossFightSec: null, pickCount: 0, picksCompleted: false, bossWin: false,
      forcedWaveTimeoutClear: false, bossAliveAtFailure: null,
    };
  }
  function newWave(w) {
    const byType = zeroTypes();
    const expected = { total: 0, byType };
    for (const q of spawnQ) {
      expected.total++;
      if (q.type in byType) byType[q.type]++;
      else byType[q.type] = (byType[q.type] || 0) + 1;
    }
    return {
      wave: w,
      type: S.waveType,
      typeName: (typeof WAVE_TYPES !== 'undefined' && WAVE_TYPES[S.waveType]) ? WAVE_TYPES[S.waveType].n : null,
      theme: (THEMES[S.theme] && THEMES[S.theme].n) || null,
      themeIndex: S.theme,
      status: 'active',
      startWallSec: r6(S.t), startWaveT: r6(S.waveT),
      endWallSec: null, endWaveT: null, durationSec: null, durationApprox: false,
      hpStart: P.hp, hpEnd: null, maxhp: P.maxhp, maxhpStart: P.maxhp, maxhpEnd: null,
      livesStart: S.lives, livesEnd: null,
      hpLost: 0, damageRaw: 0, hurts: 0, hurtAttempts: 0, hurtBlocked: 0, revives: 0, downs: 0,
      killsStart: S.kills, kills: null, killsCum: null, scoreStart: S.score, score: null, scoreCum: null,
      expectedPlanned: expected,
      observedPlanned: {
        total: 0, byType: zeroTypes(),
        byAffix: { none: 0, shield: 0, swift: 0, split: 0, burst: 0 },
        withAffix: 0, byTypeAffix: {},
      },
      splitChildren: { total: 0, byType: zeroTypes() },
      lastPlannedSpawnWallSec: null, spawnCompleteWallSec: null,
      forcedWaveTimeoutRule: false, bossSpawnWallSec: null,
    };
  }

  function beginWave(w) {
    const cur = S431.cur;
    if (!cur || cur.finished) return;
    const wave = newWave(w);
    cur.current = wave;
    cur.waveTmp = { lastPositiveWaveT: 0, forcedDuration: null };
    cur.wavesEntered.push(w);
    if (w > cur.maxWaveEntered) cur.maxWaveEntered = w;
    if (w === 10) {
      cur.w10.reached = true;
      cur.w10.startWallSec = wave.startWallSec;
      cur.w10.startWaveT = wave.startWaveT;
    }
  }

  function addTypeCount(obj, type) {
    if (type in obj) obj[type]++;
    else obj[type] = (obj[type] || 0) + 1;
  }

  function wrappedMakeEnemy(type, x, y, affix) {
    const argc = arguments.length;
    let q = null;
    if (argc < 4) {
      q = spawnQ.find((item) => item && item.type === type && item.t <= 1e-7 && !claimedPlanned.has(item)) || null;
      if (q) claimedPlanned.add(q);
    }
    const e = original.makeEnemy.apply(this, arguments);
    const cur = S431.cur;
    if (cur && cur.current && !cur.finished) {
      const w = cur.current;
      const isSplit = argc >= 4 && affix !== undefined;
      const af = e.affix || '';
      if (isSplit) {
        w.splitChildren.total++;
        addTypeCount(w.splitChildren.byType, e.type);
      } else {
        const op = w.observedPlanned;
        op.total++;
        addTypeCount(op.byType, e.type);
        const key = af || 'none';
        op.byAffix[key] = (op.byAffix[key] || 0) + 1;
        if (af) op.withAffix++;
        if (!op.byTypeAffix[e.type]) op.byTypeAffix[e.type] = {};
        op.byTypeAffix[e.type][key] = (op.byTypeAffix[e.type][key] || 0) + 1;
        w.lastPlannedSpawnWallSec = r6(S.t);
      }
      if (e.type === 'boss') {
        const b = cur.boss;
        if (!b.spawned) {
          b.spawned = true;
          b.spawnWave = S.wave;
          b.spawnWallSec = r6(S.t);
          b.spawnWaveT = r6(S.waveT);
          b.baseHp = e.hp;
          b.maxHp = e.maxhp;
          try { b.phase2Threshold = bossPhase2Threshold(); } catch (_) {}
        }
        w.bossSpawnWallSec = r6(S.t);
        if (S.wave === 10) cur.w10.bossSpawnWallSec = r6(S.t);
      }
    }
    return e;
  }

  function wrappedKillEnemy(e) {
    const cur = S431.cur;
    if (cur && cur.current && !cur.finished && S.waveT > 80) {
      cur.current.forcedWaveTimeoutRule = true;
    }
    if (cur && e && e.type === 'boss' && enemies.includes(e)) {
      const b = cur.boss;
      if (!b.killed) {
        b.killed = true;
        b.killWallSec = r6(S.t);
        b.killWaveT = r6(S.waveT);
        b.killHp = r6(e.hp, 3);
        b.killByWaveTimeoutRule = S.waveT > 80;
        b.phase2AtKill = !!e.phase2;
        if (S.wave === 10) cur.w10.bossKillWallSec = r6(S.t);
      }
    }
    return original.killEnemy.apply(this, arguments);
  }

  function wrappedNextWave() {
    const r = original.nextWave.apply(this, arguments);
    try { beginWave(S.wave); } catch (_) {}
    return r;
  }

  function wrappedHurtPlayer(dmg) {
    const cur = S431.cur;
    if (!cur || !cur.current || cur.finished) return original.hurtPlayer.apply(this, arguments);
    const w = cur.current;
    const beforeHp = P.hp;
    const blocked = P.inv > 0;
    const raw = Math.max(1, dmg || 1);
    cur.hurtAttempts++; w.hurtAttempts++;
    if (blocked) { cur.hurtBlocked++; w.hurtBlocked++; }
    const ret = original.hurtPlayer.apply(this, arguments);
    if (!blocked) {
      const depleted = Math.max(0, Math.min(beforeHp, raw));
      cur.hurts++; w.hurts++;
      cur.hpLost += depleted; w.hpLost += depleted;
      cur.damageRaw += raw; w.damageRaw += raw;
    }
    return ret;
  }

  function noteFirstDown(cur) {
    cur.downs++;
    if (cur.current) cur.current.downs++;
    if (cur.firstDownWave === null) {
      cur.firstDownWave = S.wave;
      cur.firstDownSec = r6(S.t);
    }
  }
  function wrappedRevive() {
    const cur = S431.cur;
    if (cur && !cur.finished) {
      cur.revives++;
      if (cur.current) cur.current.revives++;
      noteFirstDown(cur);
    }
    return original.revive.apply(this, arguments);
  }
  function wrappedGameOver() {
    const cur = S431.cur;
    if (cur && !cur.finished) {
      noteFirstDown(cur);
      cur.gameOverCalls++;
      cur.gameOverWave = S.wave;
      cur.gameOverSec = r6(S.t);
    }
    return original.gameOver.apply(this, arguments);
  }
  function wrappedTryDash() {
    const cur = S431.cur;
    if (cur && !cur.finished) cur.dashCalls++;
    return original.tryDash.apply(this, arguments);
  }
  function wrappedGrnd() {
    const cur = S431.cur;
    if (cur && !cur.finished) cur.grndCalls++;
    return original.grnd.apply(this, arguments);
  }

  function wrappedClickCard(p) {
    const cur = S431.cur;
    const beforeOffered = (S.mode === 'cards' && Array.isArray(cards)) ? cards.map((c) => c.id || '') : [];
    const beforeShown = S.runPickShown || 0;
    const beforeRunPicks = S.runPicks || 1;
    const wave = S.wave;
    const ret = original.clickCard.apply(this, arguments);
    if (cur && !cur.finished && beforeOffered.length) {
      const afterShown = S.runPickShown || 0;
      if (afterShown > beforeShown) {
        const chosenId = beforeOffered[0] || '';
        const offerIndex = cur.picks.filter((x) => x.wave === wave).length + 1;
        const rec = {
          wave, offerIndex, runPicks: beforeRunPicks, runPickShown: afterShown, runPickShownBefore: beforeShown,
          offeredIds: beforeOffered, chosenId, chosenIndex: 0,
          chosenIsCore: Array.isArray(meta.coreIds) ? meta.coreIds.includes(chosenId) : null,
          isFillCard: chosenId[0] === '_',
          offeredFillIds: beforeOffered.filter((id) => id[0] === '_'),
          rerollCount: 0, chosenTakenCountAfter: taken[chosenId] || 0, atWallSec: r6(S.t),
        };
        cur.picks.push(rec);
        if (wave === 10) cur.w10.pickCount = cur.picks.filter((x) => x.wave === 10).length;
      }
    }
    return ret;
  }

  /* Synthetic restricted novice: only live enemies + own position, no bullets, no future plans. */
  function noviceAutoUpdate(dt) {
    demoT += dt;
    if (S.mode === 'cards') {
      if (demoT > 0.7) {
        demoT = 0;
        const r = cardRect(0);
        clickCard({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
      }
      return;
    }
    if (S.mode === 'between') {
      if (demoT > 0.8) {
        demoT = 0;
        const b = betweenLayout().btns[0];
        clickBetween({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
      }
      return;
    }
    if (S.mode !== 'play') return;
    let near = null, nd = Infinity;
    for (const e of enemies) {
      if (e.spawn > 0) continue;
      const d = Math.hypot(e.x - P.x, e.y - P.y);
      if (d < nd) { nd = d; near = e; }
    }
    if (near) {
      const ax = near.x - P.x, ay = near.y - P.y, d = Math.hypot(ax, ay) || 1, ux = ax / d, uy = ay / d;
      if (d > 190) { demoDir.x = ux; demoDir.y = uy; }
      else if (d < 110) { demoDir.x = -ux; demoDir.y = -uy; }
      else { demoDir.x = 0; demoDir.y = 0; }
      demoTarget = { x: near.x, y: near.y };
    } else {
      demoDir.x = 0; demoDir.y = 0; demoTarget = null;
    }
  }
  function wrappedDemoUpdate(dt) {
    if (S431.policy === 'demo') return original.demoUpdate.call(this, dt);
    return noviceAutoUpdate(dt);
  }

  function pollBoss() {
    const cur = S431.cur;
    if (!cur || cur.finished || !cur.boss.spawned) return;
    let b = null;
    try { b = enemies.find((e) => e.type === 'boss'); } catch (_) { return; }
    if (!b) return;
    const boss = cur.boss;
    if (b.hp > 0) {
      if (boss.minHp === null || b.hp < boss.minHp) boss.minHp = r6(b.hp, 3);
      if (b.phase2 && !boss.phase2Entered) {
        boss.phase2Entered = true;
        boss.phase2EnterSec = r6(S.t);
        boss.phase2EnterWaveT = r6(S.waveT);
        boss.phase2EnterHp = r6(b.hp, 3);
      }
    }
  }

  function finishWave(preWaveT) {
    const cur = S431.cur;
    const w = cur && cur.current;
    if (!w || w.status !== 'active') return;
    let dur = S.waveT;
    if (!(dur > 0) && cur.waveTmp.forcedDuration !== null) {
      dur = cur.waveTmp.forcedDuration;
      w.durationApprox = true;
    }
    w.status = 'cleared';
    w.endWallSec = r6(S.t);
    w.endWaveT = r6(dur);
    w.durationSec = r6(dur);
    w.hpEnd = P.hp; w.maxhpEnd = P.maxhp; w.maxhp = P.maxhp;
    w.livesEnd = S.lives;
    w.kills = S.kills; w.killsCum = S.kills;
    w.score = S.score; w.scoreCum = S.score;
    w.forcedWaveTimeoutClear = !!w.forcedWaveTimeoutRule && !(S.waveT > 0);
    if (w.wave === 10) {
      cur.w10.cardsEntered = true;
      cur.w10.clearWallSec = w.endWallSec;
      cur.w10.wave10ClearSec = w.durationSec;
      cur.w10.forcedWaveTimeoutClear = w.forcedWaveTimeoutClear;
      if (cur.boss.spawnWallSec !== null) cur.w10.bossFightSec = r6(w.endWallSec - cur.boss.spawnWallSec);
    }
    if (w.wave > cur.maxWaveCleared) cur.maxWaveCleared = w.wave;
    cur.clears.push(w);
    cur.current = null;
  }

  function beginRun(cfg) {
    const cur = {
      seed: cfg.seed, diff: cfg.diff | 0, diffName: (DIFF[cfg.diff | 0] || {}).n || null, strategy: cfg.strategy,
      loadout: zeroLoad(), starterBuff: null, initialStats: null,
      status: 'running', over: false, gameOver: false, timedOut: false, completed: false, finished: false,
      frames: 0, simSec: 0, grndCalls: 0, dashCalls: 0,
      wavesEntered: [], clears: [], picks: [], maxWaveEntered: 0, maxWaveCleared: 0,
      current: null, unfinishedWave: null, waveTmp: null,
      hurts: 0, hpLost: 0, damageRaw: 0, hurtAttempts: 0, hurtBlocked: 0, revives: 0, downs: 0, gameOverCalls: 0,
      firstDownWave: null, firstDownSec: null, gameOverWave: null, gameOverSec: null,
      overWave: null, overSec: null,
      reachedW10: false, w10Cleared: false, w10CardsEntered: false, w10PickCount: 0, bossWin: false,
      firstPickIsFillCard: null, fillCardPicks: 0,
      boss: newBoss(), w10: newW10(),
    };
    S431.cur = cur;
    S431.policy = cfg.strategy;
    OPT.diff = cfg.diff | 0;
    OPT.load = zeroLoad();
    OPT.assist = false;
    OPT.tutorialDone = true;
    if (OPT.tutorial && typeof OPT.tutorial === 'object') OPT.tutorial.done = true;
    S.pins = [];
    paused = false; demo = true; demoT = 0; demoDir.x = 0; demoDir.y = 0; demoTarget = null; mouse.down = false;
    try { for (const k of Object.keys(keys)) delete keys[k]; } catch (_) {}
    if (typeof stick !== 'undefined') { stick.left = null; stick.right = null; }
    Math.random = mulberry32(cfg.seed >>> 0);
    _grnd = Math.random; // the critical binding: grnd() closes over this module-level binding
    return cur;
  }

  function run(cfg) {
    let cur = null;
    try {
      if (!DIFF[cfg.diff | 0]) throw new Error('bad diff ' + cfg.diff);
      if (cfg.strategy !== 'demo' && cfg.strategy !== 'novice') throw new Error('bad strategy ' + cfg.strategy);
      cur = beginRun(cfg);
      startGame(1);
      cur.starterBuff = {
        applied: !!(S.startWave <= 3 && (taken.rate || 0) > 0 && (taken.hp || 0) > 0),
        takenRate: taken.rate || 0, takenHp: taken.hp || 0, maxhpAfter: P.maxhp,
      };
      cur.initialStats = { hp: P.hp, maxhp: P.maxhp, rate: r6(P.rate, 8), shots: P.shots, dmg: P.dmg, spd: r6(P.spd, 4), bspd: P.bspd };
      const maxFrames = Math.round(cfg.maxSec / DT);
      let prevMode = S.mode;
      while (cur.frames < maxFrames) {
        const preWaveT = S.waveT;
        update(DT);
        cur.frames++;
        if (cur.current) {
          if (S.waveT > 0) cur.waveTmp.lastPositiveWaveT = S.waveT;
          if (cur.current.forcedWaveTimeoutRule && S.mode === 'cards' && !(S.waveT > 0) && cur.waveTmp.forcedDuration === null) {
            cur.waveTmp.forcedDuration = Math.max(cur.waveTmp.lastPositiveWaveT || 0, preWaveT) + DT;
          }
        }
        pollBoss();
        if (prevMode === 'play' && S.mode === 'cards') finishWave(preWaveT);
        if (cur.current && cur.current.spawnCompleteWallSec === null && cur.current.expectedPlanned.total > 0 && cur.current.observedPlanned.total > 0 && spawnQ.length === 0) {
          cur.current.spawnCompleteWallSec = r6(S.t);
        }
        prevMode = S.mode;
        if (S.mode === 'over') break;
        if (S.wave >= cfg.stopWave && S.mode === 'between') break;
      }
      const reachedStopBetween = S.wave >= cfg.stopWave && S.mode === 'between';
      cur.finished = true;
      cur.over = S.mode === 'over';
      cur.gameOver = cur.over;
      cur.completed = reachedStopBetween;
      cur.timedOut = !cur.over && !reachedStopBetween;
      cur.status = cur.over ? 'game_over' : (reachedStopBetween ? 'cleared_to_stop' : 'timeout');
      cur.simSec = r6(S.t);
      cur.overWave = cur.over ? cur.gameOverWave : null;
      cur.overSec = cur.over ? cur.gameOverSec : null;
      cur.finalMode = S.mode;
      cur.finalWave = S.wave;
      cur.finalHp = P.hp;
      cur.finalLives = S.lives;
      cur.totalKills = S.kills;
      cur.totalScore = S.score;
      if (cur.current) {
        const w = cur.current;
        w.status = cur.over ? 'game_over' : (cur.timedOut ? 'timeout' : 'unfinished');
        w.endWallSec = r6(S.t);
        w.endWaveT = r6(S.waveT);
        w.durationSec = r6(S.waveT);
        w.hpEnd = P.hp; w.maxhpEnd = P.maxhp; w.maxhp = P.maxhp; w.livesEnd = S.lives;
        w.kills = S.kills; w.killsCum = S.kills; w.score = S.score; w.scoreCum = S.score;
        cur.unfinishedWave = w;
        cur.current = null;
      }
      delete cur.waveTmp;
      cur.reachedW10 = !!cur.w10.reached;
      cur.w10CardsEntered = !!cur.w10.cardsEntered;
      cur.w10Cleared = cur.w10CardsEntered;
      cur.w10PickCount = cur.picks.filter((p) => p.wave === 10).length;
      cur.bossWin = !!(cur.w10CardsEntered && cur.w10PickCount === 3 && cur.status === 'cleared_to_stop');
      cur.w10.pickCount = cur.w10PickCount;
      cur.w10.picksCompleted = cur.w10PickCount === 3;
      cur.w10.bossWin = cur.bossWin;
      cur.firstPickIsFillCard = cur.picks.length ? cur.picks[0].isFillCard : null;
      cur.fillCardPicks = cur.picks.filter((p) => p.isFillCard).length;
      let liveBoss = null;
      try { liveBoss = enemies.find((e) => e.type === 'boss' && e.hp > 0) || null; } catch (_) {}
      if (cur.boss.spawned) {
        cur.boss.aliveAtFailure = cur.over ? !!liveBoss : null;
        cur.boss.aliveAtTimeout = cur.timedOut ? !!liveBoss : null;
        cur.boss.hpAtFailure = cur.over && liveBoss ? r6(liveBoss.hp, 3) : null;
        cur.boss.phase2AtFailure = cur.over && liveBoss ? !!liveBoss.phase2 : null;
        cur.boss.hpAtEnd = liveBoss ? r6(liveBoss.hp, 3) : 0;
      }
      cur.w10.bossAliveAtFailure = cur.over && cur.boss.spawned ? !!liveBoss : null;
      return cur;
    } catch (e) {
      return { error: String(e), stack: String(e && e.stack || '').split('\n').slice(0, 8).join('\n'), seed: cfg.seed, diff: cfg.diff, strategy: cfg.strategy };
    } finally {
      paused = true;
      if (S431.cur) S431.cur.finished = true;
    }
  }

  makeEnemy = wrappedMakeEnemy;
  killEnemy = wrappedKillEnemy;
  nextWave = wrappedNextWave;
  hurtPlayer = wrappedHurtPlayer;
  revive = wrappedRevive;
  gameOver = wrappedGameOver;
  tryDash = wrappedTryDash;
  grnd = wrappedGrnd;
  clickCard = wrappedClickCard;
  demoUpdate = wrappedDemoUpdate;

  S431.info = { ok: true, toolVersion: meta.toolVersion, strategies: Object.keys(meta.strategyVersions || {}), hooks: Object.keys(original), rng: 'per-run Math.random=mulberry32(seed); _grnd=Math.random; no seed query' };
  S431.run = run;
  window.__SIM431__ = S431;
  return S431.info;
}

/* ------------------------------------------------------------------------- */
/* Node side: worker pool, raw report, summary.                              */
/* ------------------------------------------------------------------------- */
function jsonClone(x) { return JSON.parse(JSON.stringify(x)); }

async function runShard(shard, shardId, runtime) {
  const { absFile, maxSec, stopWave, coreIds, quiet } = runtime;
  const { strategy, diff, seeds } = shard;
  let b = null;
  const runs = [];
  const t0 = performance.now();
  try {
    b = await launchBrowser({
      headed: false, width: 1280, height: 720, dsf: 1,
      extraArgs: ['--disable-gpu'],
      startupTimeoutMs: 30000,
    });
    // Pure logic simulation: never let the page's ambient animation loop run between runs.
    await b.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => { const z = () => 0; window.requestAnimationFrame = z; window.cancelAnimationFrame = () => {}; })();`,
    });
    await b.setViewport(1280, 720, 1);
    const url = pathToFileURL(absFile).href + '?gl=0&_sim=v431'; // deliberately NO seed= / auto / demo query
    await b.navigate(url, 60000);
    const installExpr = `(${installSim431.toString()})(${JSON.stringify(jsonClone(runtime.installMeta))})`;
    const installed = await b.ev(installExpr);
    if (!installed || !installed.ok) throw new Error('engine install failed: ' + JSON.stringify(installed));
    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      const started = performance.now();
      const r = await b.ev(`window.__SIM431__.run(${JSON.stringify({ seed, diff, strategy, maxSec, stopWave })})`);
      const hostMs = Math.round(performance.now() - started);
      if (!r || r.error) {
        runs.push(r && r.error ? r : { error: 'empty result', seed, diff, strategy });
        if (!quiet) console.error(`[w${shardId} ${strategy} d${diff}] ERROR seed=${seed}: ${r && r.error}`);
        break;
      }
      runs.push(r);
      if (!quiet && (i === 0 || (i + 1) % 10 === 0 || i + 1 === seeds.length)) {
        console.error(`[w${shardId} ${strategy} d${diff}] ${i + 1}/${seeds.length} seed=${seed} status=${r.status} simSec=${r.simSec} cleared=${r.maxWaveCleared} hostMs=${hostMs}`);
      }
    }
    return { strategy, diff, seeds, runs, hostMs: Math.round(performance.now() - t0), ok: runs.every((r) => !r.error) };
  } catch (e) {
    return { strategy, diff, seeds, runs, hostMs: Math.round(performance.now() - t0), ok: false, error: String(e && e.stack || e) };
  } finally {
    if (b) { try { await b.close(); } catch (_) {} }
  }
}

function quantile(sorted, p) {
  if (!sorted.length) return null;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  return round(sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo), 3);
}
function stats(values) {
  const a = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).slice().sort((x, y) => x - y);
  if (!a.length) return { n: 0, min: null, p25: null, median: null, p75: null, p90: null, max: null, mean: null };
  return {
    n: a.length, min: a[0], p25: quantile(a, 0.25), median: quantile(a, 0.5), p75: quantile(a, 0.75), p90: quantile(a, 0.9), max: a[a.length - 1],
    mean: round(a.reduce((s, v) => s + v, 0) / a.length, 3),
  };
}
function rate(c, n) { return n ? round(c / n, 4) : null; }
function countBy(items) {
  const o = {};
  for (const x of items) o[x] = (o[x] || 0) + 1;
  return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))));
}

function summarizeGroup(runs) {
  const valid = runs.filter((r) => !r.error);
  const n = valid.length;
  const byStatus = countBy(valid.map((r) => r.status));
  const over = valid.filter((r) => r.status === 'game_over');
  const reached = valid.filter((r) => r.reachedW10);
  const clearedW10 = valid.filter((r) => r.w10Cleared);
  const wins = valid.filter((r) => r.bossWin);
  const timedOut = valid.filter((r) => r.timedOut);
  const completed = valid.filter((r) => r.completed);
  const durByWave = {};
  const compByWave = {};
  const clearCountsByWave = {};
  const enteredCountsByWave = {};
  for (let w = 1; w <= 10; w++) {
    enteredCountsByWave['w' + w] = valid.filter((r) => r.maxWaveEntered >= w).length;
    const cleared = valid.flatMap((r) => r.clears.filter((c) => c.wave === w));
    clearCountsByWave['w' + w] = cleared.length;
    durByWave['w' + w] = stats(cleared.map((c) => c.durationSec));
    const comp = {
      runsWithWaveCleared: cleared.length,
      expectedPlannedTotal: cleared.reduce((s, c) => s + c.expectedPlanned.total, 0),
      observedPlannedTotal: cleared.reduce((s, c) => s + c.observedPlanned.total, 0),
      byType: {}, withAffix: cleared.reduce((s, c) => s + c.observedPlanned.withAffix, 0),
      byAffix: {}, splitChildren: cleared.reduce((s, c) => s + c.splitChildren.total, 0),
      splitChildrenByType: {}, forcedWaveTimeoutClear: cleared.filter((c) => c.forcedWaveTimeoutClear).length,
    };
    for (const k of ['grunt', 'fast', 'sniper', 'heavy', 'boss']) comp.byType[k] = cleared.reduce((s, c) => s + (c.observedPlanned.byType[k] || 0), 0);
    for (const k of ['none', 'shield', 'swift', 'split', 'burst']) comp.byAffix[k] = cleared.reduce((s, c) => s + (c.observedPlanned.byAffix[k] || 0), 0);
    for (const k of ['grunt', 'fast', 'sniper', 'heavy', 'boss']) comp.splitChildrenByType[k] = cleared.reduce((s, c) => s + (c.splitChildren.byType[k] || 0), 0);
    compByWave['w' + w] = comp;
  }
  const allClears = valid.flatMap((r) => r.clears);
  const w1to5 = allClears.filter((c) => c.wave >= 1 && c.wave <= 5).map((c) => c.durationSec);
  const w6to9 = allClears.filter((c) => c.wave >= 6 && c.wave <= 9).map((c) => c.durationSec);
  const picks = valid.flatMap((r) => r.picks);
  const firstPicks = valid.map((r) => r.picks[0]).filter(Boolean);
  const pickByWave = {};
  for (let w = 1; w <= 10; w++) {
    const p = picks.filter((x) => x.wave === w);
    pickByWave['w' + w] = { picks: p.length, byChosenId: countBy(p.map((x) => x.chosenId)), fillCardPicks: p.filter((x) => x.isFillCard).length };
  }
  const spawnedBossRuns = valid.filter((r) => r.boss.spawned);
  const phase2Runs = spawnedBossRuns.filter((r) => r.boss.phase2Entered);
  return {
    n, errors: runs.length - n, statusCounts: byStatus,
    gameOver: { count: over.length, rateAll: rate(over.length, n) },
    timedOut: { count: timedOut.length, rateAll: rate(timedOut.length, n) },
    completedToStop: { count: completed.length, rateAll: rate(completed.length, n) },
    earlyGameOver: {
      w1to3: { count: over.filter((r) => r.gameOverWave >= 1 && r.gameOverWave <= 3).length, rateAll: rate(over.filter((r) => r.gameOverWave >= 1 && r.gameOverWave <= 3).length, n) },
      w1to5: { count: over.filter((r) => r.gameOverWave >= 1 && r.gameOverWave <= 5).length, rateAll: rate(over.filter((r) => r.gameOverWave >= 1 && r.gameOverWave <= 5).length, n) },
      w1to10: { count: over.filter((r) => r.gameOverWave >= 1 && r.gameOverWave <= 10).length, rateAll: rate(over.filter((r) => r.gameOverWave >= 1 && r.gameOverWave <= 10).length, n) },
    },
    firstDownIn: {
      w1to3: valid.filter((r) => r.firstDownWave !== null && r.firstDownWave <= 3).length,
      w1to5: valid.filter((r) => r.firstDownWave !== null && r.firstDownWave <= 5).length,
      any: valid.filter((r) => r.firstDownWave !== null).length,
      byWave: countBy(valid.filter((r) => r.firstDownWave !== null).map((r) => r.firstDownWave)),
    },
    gameOverByWave: countBy(over.map((r) => r.gameOverWave)),
    waveReach: enteredCountsByWave,
    waveReachRates: Object.fromEntries(Object.entries(enteredCountsByWave).map(([k, v]) => [k, rate(v, n)])),
    waveClearCounts: clearCountsByWave,
    waveClearRatesEntered: Object.fromEntries(Object.keys(enteredCountsByWave).map((k) => [k, rate(clearCountsByWave[k], enteredCountsByWave[k])])),
    reachedW10: { count: reached.length, rateAll: rate(reached.length, n) },
    w10Cleared: { count: clearedW10.length, rateAll: rate(clearedW10.length, n), rateGivenReached: rate(clearedW10.length, reached.length) },
    bossWin: { count: wins.length, rateAll: rate(wins.length, n), rateGivenReached: rate(wins.length, reached.length), rateGivenW10Cleared: rate(wins.length, clearedW10.length) },
    durationsByWaveSec: durByWave,
    pooledClearDurationSec: { w1to5: stats(w1to5), w6to9: stats(w6to9), w1to10: stats(allClears.map((c) => c.durationSec)) },
    w10TimingSec: {
      reached_startWallSec: stats(reached.map((r) => r.w10.startWallSec)),
      cleared_wave10ClearSec_waveT: stats(clearedW10.map((r) => r.w10.wave10ClearSec)),
      cleared_bossFightSec_fromBossSpawn: stats(clearedW10.map((r) => r.w10.bossFightSec)),
      won_overall_simSec: stats(wins.map((r) => r.simSec)),
    },
    simSec: stats(valid.map((r) => r.simSec)),
    hurts: { perRun: stats(valid.map((r) => r.hurts)), total: valid.reduce((s, r) => s + r.hurts, 0), blockedAttempts: valid.reduce((s, r) => s + r.hurtBlocked, 0), hpDepleted: valid.reduce((s, r) => s + r.hpLost, 0) },
    revives: { perRun: stats(valid.map((r) => r.revives)), total: valid.reduce((s, r) => s + r.revives, 0), runsWithAny: valid.filter((r) => r.revives > 0).length },
    cards: {
      totalPicks: picks.length, picksByCard: countBy(picks.map((p) => p.chosenId)),
      firstPickByCard: countBy(firstPicks.map((p) => p.chosenId)), fillCardPicks: picks.filter((p) => p.isFillCard).length,
      firstPickIsFillCardRuns: valid.filter((r) => r.firstPickIsFillCard).length, byWave: pickByWave,
    },
    boss: {
      spawnedRuns: spawnedBossRuns.length, phase2EnteredRuns: phase2Runs.length, phase2RateAmongSpawned: rate(phase2Runs.length, spawnedBossRuns.length),
      killedRuns: valid.filter((r) => r.boss.killed).length, timeoutRuleKills: valid.filter((r) => r.boss.killByWaveTimeoutRule).length,
      aliveAtGameOverRuns: valid.filter((r) => r.boss.aliveAtFailure === true).length,
      baseHp: stats(spawnedBossRuns.map((r) => r.boss.baseHp)),
      phase2EnterSec: stats(phase2Runs.map((r) => r.boss.phase2EnterSec)),
    },
    compositionByClearedWave: compByWave,
    healthInvariants: {
      runsWithDashCalls: valid.filter((r) => r.dashCalls > 0).length,
      runsWithoutGrndCalls: valid.filter((r) => !(r.grndCalls > 0)).length,
      runsWithStarterBuff: valid.filter((r) => r.starterBuff && r.starterBuff.applied).length,
      runsWithSpawnCountMismatch: valid.filter((r) => r.clears.some((c) => c.expectedPlanned.total !== c.observedPlanned.total)).length,
      runsWithUnexpectedW10PickCount: clearedW10.filter((r) => r.w10PickCount !== 3).length,
      runsWithApproxDuration: valid.filter((r) => r.clears.some((c) => c.durationApprox)).length,
    },
  };
}

function buildSummary(runs, strategies, diffs) {
  const out = { definitions: {
    gameOverRate: 'status=game_over 的运行数 / 该组有效运行数；三命(或升级后生命数)耗尽才计失败，首次 down 但仍有复活不计 gameOver。',
    reachedW10: '进入第10波 play（nextWave 已执行）的运行占比。',
    bossWin: 'W10 BOSS 自然清波→三次选卡全部完成→S.mode=between；同时给全样本/到达W10样本条件率。',
    durationSec: '每自然波 play→cards 的 S.waveT（受击停帧影响的游戏波计时）；start/endWallSec 为游戏内累计 S.t（模拟秒，不是 CPU 墙钟），包含选卡等待。',
    bossFightSec: 'W10 从 BOSS 实际实例化(S.t)到清波(S.t)；wave10ClearSec 为整波 waveT。',
    quantiles: '线性插值分位数 (n-1)*p；hpLost 为未被无敌挡掉的 hurtPlayer 实际扣除生命点数（封顶于当次受击前 hp），damageRaw 为未封顶的伤害值。',
    novice: '合成规则代理，不是真人胜率；详见策略口径。',
  }, byStrategyDiff: {}, overallByStrategy: {}, overall: null };
  for (const s of strategies) {
    out.byStrategyDiff[s] = {};
    const allS = runs.filter((r) => r.strategy === s);
    out.overallByStrategy[s] = summarizeGroup(allS);
    for (const d of diffs) out.byStrategyDiff[s]['d' + d] = summarizeGroup(allS.filter((r) => r.diff === d));
  }
  out.overall = summarizeGroup(runs);
  return out;
}

function pct(x) { return x === null || x === undefined ? '—' : (100 * x).toFixed(1) + '%'; }
function fmt(x, d = 1) { return x === null || x === undefined ? '—' : Number(x).toFixed(d); }

function buildMarkdown(report) {
  const r = report, S = r.summary, L = [];
  L.push('# TINCAN v43 早期曲线真实基线（P0-02）', '');
  L.push(`> 生成：${r.generatedAt}；工具 ${r.tool}（${r.toolVersion}）；git HEAD \`${r.git.head}\`。候选只读，报告为模拟数据，不是人类胜率。`, '');
  L.push('## 1. 候选与复现', '');
  L.push(`- 候选：\`${r.candidate.file}\`，${r.candidate.bytes.toLocaleString()} B，SHA-256 \`${r.candidate.sha256}\``);
  L.push(`- 工具 SHA-256：\`${r.toolSha256}\`；schema \`${r.schema}\`；原始 runs 规范化 SHA-256：\`${r.runsSha256}\``);
  L.push(`- 参数：seeds ${r.config.seeds.first}..${r.config.seeds.last}（${r.config.seeds.count} 个）× 三难度 × 两策略；maxSec=${r.config.maxSec}；stopWave=${r.config.stopWave}；dt=1/60；原始逐 run ${r.runs.length} 条。`);
  L.push(`- 固定口径：标准初始装备全 0；每 run \`Math.random=mulberry32(seed)\` 后同步 \`_grnd=Math.random\`（页面 URL 不带 seed）；demo=true、OPT.tutorialDone=true；两策略均自动选第一张卡、不锁不换、无冲刺。`);
  L.push('- 复现：`node tools/early-sim-v431.mjs --file=index.v43.html --out=reports/v431/early_baseline_v43.json --seeds=1-200 --diffs=0,1,2 --strategies=demo,novice --max-sec=' + r.config.maxSec + ' --stop-wave=' + r.config.stopWave + ' --jobs=' + r.config.jobsUsed + '`', '');
  L.push('## 2. 策略口径', '');
  for (const [k, v] of Object.entries(r.strategies)) L.push(`- **${k}**（版本 \`${v.version}\`，定义哈希 \`${r.strategyHashes[k].slice(0, 16)}…\`）：${v.summary}`);
  L.push('', '## 3. 各难度摘要', '');
  L.push('| 策略/难度 | n | gameOver | 其中 W1–3 / W1–5 | timeout | 到达 W10 | BOSS 通关（全样本 / 到达者） | 中位 simSec | 中位受伤次数 | 中位复活 |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of r.config.strategies) for (const d of r.config.diffs) {
    const g = S.byStrategyDiff[s]['d' + d.id];
    L.push(`| ${s} / ${d.name} | ${g.n} | ${pct(g.gameOver.rateAll)} (${g.gameOver.count}) | ${pct(g.earlyGameOver.w1to3.rateAll)} / ${pct(g.earlyGameOver.w1to5.rateAll)} | ${g.timedOut.count} | ${pct(g.reachedW10.rateAll)} (${g.reachedW10.count}) | ${pct(g.bossWin.rateAll)} / ${pct(g.bossWin.rateGivenReached)} (${g.bossWin.count}) | ${fmt(g.simSec.median)} | ${fmt(g.hurts.perRun.median)} | ${fmt(g.revives.perRun.median)} |`);
  }
  L.push('', '注：gameOver 为三命（含升级/复活）+1 后全部耗尽；首次 hp→0 但触发 revive 的 firstDown 单独在原始 JSON 中保留。BOSS 通关要求 W10 清波后三次选卡走完到 between。', '');
  L.push('## 4. 清波时长（durationSec，waveT；中位 / P25–P75 秒）', '');
  L.push('| 策略/难度 | W1 | W2 | W3 | W4 | W5 | W6 | W7 | W8 | W9 | W10 |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of r.config.strategies) for (const d of r.config.diffs) {
    const g = S.byStrategyDiff[s]['d' + d.id];
    const cells = [];
    for (let w = 1; w <= 10; w++) { const x = g.durationsByWaveSec['w' + w]; cells.push(x.n ? `${fmt(x.median)} (${x.n})` : '—'); }
    L.push(`| ${s} / ${d.name} | ${cells.join(' | ')} |`);
  }
  L.push('', '每格为清掉该波样本的中位时长（括号为该组清波样本数 n）；未清波/超时不计入时长，失败已计入上表。W1–5 与 W6–9 的合并分布、P25/P75/P90 见 JSON `summary`。', '');
  L.push('## 5. W10 / BOSS', '');
  L.push('| 策略/难度 | 到达 W10 | BOSS 生成 | 清 W10（进入选卡） | 三连选完/通关 | 进二阶段 | BOSS 击杀时 waveT>80 规则清波 | gameOver 时 BOSS 仍存活 | W10 清波 waveT 中位 | BOSS 生成→清波 中位 |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of r.config.strategies) for (const d of r.config.diffs) {
    const g = S.byStrategyDiff[s]['d' + d.id];
    L.push(`| ${s} / ${d.name} | ${g.reachedW10.count} | ${g.boss.spawnedRuns} | ${g.w10Cleared.count} | ${g.bossWin.count} | ${g.boss.phase2EnteredRuns} | ${g.boss.timeoutRuleKills} | ${g.boss.aliveAtGameOverRuns} | ${fmt(g.w10TimingSec.cleared_wave10ClearSec_waveT.median)} | ${fmt(g.w10TimingSec.cleared_bossFightSec_fromBossSpawn.median)} |`);
  }
  L.push('', '## 6. 选卡（两策略均固定选当前第 1 张；不锁、不换批、不评分）', '');
  for (const s of r.config.strategies) {
    const g = S.overallByStrategy[s];
    L.push(`- **${s}**：总选卡 ${g.cards.totalPicks}；fill 卡（_score/_heal）被选 ${g.cards.fillCardPicks}；首抽为 fill 的运行 ${g.cards.firstPickIsFillCardRuns}。`);
    L.push(`  - 全部选中分布：${Object.entries(g.cards.picksByCard).map(([k, v]) => `${k}=${v}`).join('、') || '—'}`);
    L.push(`  - 各波首抽分布（仅列有数据）：${[1,2,3,4,5,6,7,8,9,10].map((w) => `W${w}:${Object.entries(g.cards.byWave['w' + w].byChosenId).map(([k, v]) => `${k}=${v}`).join(',') || '—'}`).join('；')}`);
  }
  L.push('', '## 7. 实际生成构成与完整性计数', '');
  L.push('| 策略/难度 | 清波样本 | 计划生成总数(观测) | affix 数 | split 子体 | 超时规则清波次数 | 冲刺调用>0 的运行 | grnd 调用为0的运行 | 计划/观测数量不一致的运行 | W10 三连≠3 的已清波运行 |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of r.config.strategies) for (const d of r.config.diffs) {
    const g = S.byStrategyDiff[s]['d' + d.id];
    const comps = Object.values(g.compositionByClearedWave);
    const pc = comps.reduce((s2, c) => s2 + c.runsWithWaveCleared, 0);
    const exp = comps.reduce((s2, c) => s2 + c.observedPlannedTotal, 0);
    const aff = comps.reduce((s2, c) => s2 + c.withAffix, 0);
    const split = comps.reduce((s2, c) => s2 + c.splitChildren, 0);
    const forced = comps.reduce((s2, c) => s2 + c.forcedWaveTimeoutClear, 0);
    const hi = g.healthInvariants;
    L.push(`| ${s} / ${d.name} | ${pc} | ${exp} | ${aff} | ${split} | ${forced} | ${hi.runsWithDashCalls} | ${hi.runsWithoutGrndCalls} | ${hi.runsWithSpawnCountMismatch} | ${hi.runsWithUnexpectedW10PickCount} |`);
  }
  const normalDemo = S.byStrategyDiff.demo && S.byStrategyDiff.demo.d1;
  if (normalDemo) {
    L.push('', '普通难度 demo 策略：清掉各波的观测生成构成（grunt/fast/sniper/heavy/boss；affix 分列）', '');
    L.push('| 波 | 清波样本 | g/f/s/h/boss | none | shield | swift | split | burst | split 子体 | forcedTimeout |');
    L.push('|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|');
    for (let w = 1; w <= 10; w++) {
      const c = normalDemo.compositionByClearedWave['w' + w]; const a = c.byAffix;
      L.push(`| W${w} | ${c.runsWithWaveCleared} | ${c.byType.grunt}/${c.byType.fast}/${c.byType.sniper}/${c.byType.heavy}/${c.byType.boss} | ${a.none || 0} | ${a.shield || 0} | ${a.swift || 0} | ${a.split || 0} | ${a.burst || 0} | ${c.splitChildren} | ${c.forcedWaveTimeoutClear} |`);
    }
  }
  L.push('', '## 8. 读法与限制', '');
  L.push('- `wallSec` 是游戏内模拟时钟 S.t；CPU 墙钟只用于运行耗时，不写入逐 run 的确定性字段。');
  L.push('- `durationSec` 取清波时 S.waveT；若触发 `waveT>80` 强制清波会重置计时，该少数样本记为 `durationApprox=true`/`forcedWaveTimeoutClear=true`，不可当正常节奏样本。');
  L.push('- `hpLost` 是实际扣除的生命点，`damageRaw` 是未封顶伤害值；`hurtBlocked` 是无敌帧挡下的 hurtPlayer 调用；回血/复活不冲抵 `hpLost`。');
  L.push('- v43 的所有 hurtPlayer 调用点在调用前已用 `P.inv<=0` 门控，因此 `hurtBlocked`（进入函数后被无敌返回的次数）在这份基线为 0 属预期；分析受伤请用实际事件 `hurts`。');
  L.push('- 合成代理只适合同口径对照，不是人类玩家胜率；v43 基线是下一轮候选比较和 lead 锁 P0-06 阈值的参照，不是通过/不通过判决。');
  const errs = r.runs.filter((x) => x.error).length;
  L.push(`- 本次原始运行错误数：${errs}。`);
  L.push('');
  return L.join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const fileArg = args.file || 'index.v43.html';
  const absFile = path.resolve(ROOT, fileArg);
  if (!fs.existsSync(absFile) || !fs.statSync(absFile).isFile()) throw new Error(`candidate not found: ${absFile}`);
  const relFile = path.relative(ROOT, absFile).replace(/\\/g, '/');
  const seeds = parseList(args.seeds || '1-200', 1, 1000000);
  const diffs = parseList(args.diffs || '0,1,2', 0, 2);
  const strategies = String(args.strategies || 'demo,novice').split(',').map((s) => s.trim()).filter((s) => STRATEGY_META[s]);
  if (!seeds.length || !diffs.length || !strategies.length) throw new Error('empty seeds/diffs/strategies');
  const maxSec = Number(args['max-sec'] || 300);
  const stopWave = Number(args['stop-wave'] || 10);
  const jobs = Math.max(1, Math.min(32, Number(args.jobs || 6)));
  const quiet = args.quiet === 'true';
  const coreIds = args['core-ids'] ? String(args['core-ids']).split(',').map((s) => s.trim()).filter(Boolean) : null;
  const outArg = args.out || 'reports/v431/early_baseline_v43.json';
  const outPath = path.resolve(ROOT, outArg);
  const mdArg = args['md-out'] ? path.resolve(ROOT, args['md-out']) : outPath.replace(/\.json$/i, '.md');
  const mdPath = /\.json$/i.test(outPath) ? mdArg : null;
  if (!(maxSec > 0) || !(stopWave >= 1) || !Number.isFinite(maxSec)) throw new Error('bad max-sec/stop-wave');

  const fileBuf = fs.readFileSync(absFile);
  const sha256 = SHA256(fileBuf);
  const toolSha256 = SHA256(fs.readFileSync(TOOL_PATH));
  const gitHead = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  const gitBranch = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  const generatedAt = new Date().toISOString();
  const installMeta = { toolVersion: TOOL_VERSION, strategyVersions: Object.fromEntries(strategies.map((s) => [s, STRATEGY_META[s].version])), coreIds };
  const runtime = { absFile, maxSec, stopWave, coreIds, quiet, installMeta };
  const shards = [];
  for (const strategy of strategies) for (const diff of diffs) shards.push({ strategy, diff, seeds: seeds.slice() });
  const started = performance.now();
  console.error(`[early-sim-v431] ${relFile} sha256=${sha256.slice(0, 16)}… runs=${shards.length ? shards.reduce((s, x) => s + x.seeds.length, 0) : 0} shards=${shards.length} jobs=${Math.min(jobs, shards.length)} maxSec=${maxSec}`);
  const shardResults = new Array(shards.length);
  let nextShard = 0;
  async function lane(laneId) {
    while (true) {
      const idx = nextShard++;
      if (idx >= shards.length) return;
      shardResults[idx] = await runShard(shards[idx], laneId, runtime);
    }
  }
  await Promise.all(Array.from({ length: Math.min(jobs, shards.length) }, (_, i) => lane(i)));
  const runs = shardResults.flatMap((s) => s.runs);
  for (const r of runs) {
    if (!r || r.error) continue;
    r.fileSha256 = sha256;
    r.runKey = `${r.strategy}:d${r.diff}:s${r.seed}`;
    r.strategyVersion = STRATEGY_META[r.strategy].version;
  }
  const shardErrors = shardResults.filter((s) => !s.ok);
  const hostMs = Math.round(performance.now() - started);
  const summary = buildSummary(runs, strategies, diffs);
  let mdOutRel = null;
  if (mdPath) { mdOutRel = path.relative(ROOT, mdPath).replace(/\\/g, '/'); }
  const report = {
    schema: 'tincan-v431-early-sim-v1',
    generatedAt,
    tool: 'tools/early-sim-v431.mjs', toolVersion: TOOL_VERSION, toolSha256,
    git: { head: (gitHead.status === 0 ? gitHead.stdout.trim() : null), branch: (gitBranch.status === 0 ? gitBranch.stdout.trim() : null) },
    candidate: { file: relFile, absolutePath: absFile, bytes: fileBuf.length, sha256 },
    config: {
      seeds: { first: Math.min(...seeds), last: Math.max(...seeds), count: seeds.length },
      diffs: diffs.map((d) => ({ id: d, name: ['简单', '普通', '困难'][d] })),
      strategies, maxSec, stopWave, dt: DT, jobsRequested: jobs, jobsUsed: Math.min(jobs, shards.length),
      viewport: '1280x720 DPR1', pageQuery: 'gl=0&_sim=v431 (no seed/auto/demo/perf)', renderLoop: 'requestAnimationFrame disabled before page scripts',
      loadout: { hull: 0, turret: 0, ammo: 0, armor: 0, track: 0, gadget: 0, engine: 0, decal: 0 }, loadoutLabel: '标准初始装备（全0）',
      rng: 'per run: Math.random=mulberry32(seed); _grnd=Math.random; grnd() wrapper delegates to original grnd()/rebound _grnd',
      tutorialDisabled: 'demo=true; OPT.tutorialDone=true; OPT.tutorial.done=true if present', persistence: 'saveRun/clearRunSave no-op; fresh temp Chrome profile per shard',
      coreIds: coreIds || null,
      notes: ['只读候选：把仿真引擎注入已加载页面，不回写候选文件。', 'rAF 在文档脚本前禁用；每 shard 独立 Chrome 临时 profile，运行完清理。', '停止：gameOver 立即停；否则完成 stopWave 的三连选卡到 between 停；maxSec 到点记 timeout。', 'v43 没有 core 卡清单，chosenIsCore=null。'],
    },
    strategies: Object.fromEntries(strategies.map((s) => [s, STRATEGY_META[s]])),
    strategyHashes: Object.fromEntries(strategies.map((s) => [s, STRATEGY_HASHES[s]])),
    timing: { hostWallMs: hostMs, shards: shardResults.map((s) => ({ strategy: s.strategy, diff: s.diff, seeds: s.seeds.length, ok: s.ok, hostMs: s.hostMs, error: s.error || null })) },
    summary,
    mdPath: mdOutRel,
    runs,
  };
  report.runsSha256 = SHA256(JSON.stringify(runs));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  if (mdPath) {
    fs.mkdirSync(path.dirname(mdPath), { recursive: true });
    fs.writeFileSync(mdPath, buildMarkdown(report), 'utf8');
  }
  console.error(`[early-sim-v431] wrote ${path.relative(ROOT, outPath)} (${runs.length} runs, ${Math.round((fs.statSync(outPath).size / 1048576) * 100) / 100} MiB) hostWallMs=${hostMs} errors=${runs.filter((r) => r.error).length}`);
  if (shardErrors.length) {
    console.error('SHARD ERRORS:\n' + shardErrors.map((s) => `${s.strategy} d${s.diff}: ${s.error}`).join('\n'));
    process.exit(1);
  }
  if (runs.some((r) => r.error)) process.exit(1);
}

main().catch((e) => { console.error('[early-sim-v431] FATAL', e && e.stack || e); process.exit(1); });
