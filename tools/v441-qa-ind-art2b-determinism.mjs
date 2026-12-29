// P1-01（fx_fx2 快照）确定性与回退对照：不改写 FX4a/FX4b 冻结证据（新文件名 P1_*）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';

const BASE = { ff: 0, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const OUT = { schema: 'tincan-v44-p1-determinism-v1', generatedAt: new Date().toISOString(), baseline: 'index.v43.html', candidate: 'tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html', viewport: { w: 2560, h: 1600, dpr: 1 }, fps: 60 };
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex').toUpperCase();
const SNAP = `(() => { try { return JSON.stringify({ S, P, enemies, bullets, spawnQ, cards, parts, pops, ghosts }); } catch (e) { return 'ERR:' + String(e); } })()`;

{
  const q = { ...BASE, demo: 1, wave: 7, qlt: 2, gl: 1 };
  const res = { query: q, perFile: {} };
  for (const [tag, file] of [['v43', 'index.v43.html'], ['candidate', 'tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html']]) {
    const g = await openGame({ file, query: q });
    try {
      const cps = [];
      for (let c = 1; c <= 15; c++) {
        await step(g, 60);
        const str = await g.browser.ev(SNAP);
        if (typeof str !== 'string' || str.startsWith('ERR:')) throw new Error('snapshot failed: ' + str);
        const info = await g.browser.ev(`(() => { try { const F = GL && GL.fx, C = F && F.casings, T = F && F.trail; let pa = 0, pn = 0; if(F && F.parts){ for(const p of F.parts){ if(p.add) pa++; else pn++; } } return { t: +S.t.toFixed(3), mode: S.mode, wave: S.wave, score: S.score, kills: S.kills, enemies: enemies.length, bullets: bullets.length, parts: parts.length, partsCasing: parts.filter(p => p.t === 'casing').length, glowParticles: typeof lights !== 'undefined' ? lights.length : -1, fxPartsAdd: pa, fxPartsAlpha: pn, casings: C ? { spawned: C.spawned, active: C.active, peak: C.peak, drop: C.drop } : { exists: false }, trail: T ? { emitted: T.emitted, active: T.active, peak: T.peak, overwritten: T.overwritten } : { exists: false } }; } catch (e) { return { error: String(e) }; } })()`);
        cps.push({ n: c * 60, timeSec: c, len: str.length, sha256: sha256(str), info });
      }
      res.perFile[tag] = { file, checkpoints: cps, errors: g.errors.slice(), warns: g.warns.slice(0, 8) };
    } catch (e) { res.perFile[tag] = { file, error: String(e && e.stack || e), errors: g.errors.slice() }; }
    await g.close();
  }
  const a = res.perFile.v43.checkpoints || [], b = res.perFile.candidate.checkpoints || [];
  const cmp = [];
  for (let i = 0; i < Math.min(a.length, b.length); i++) cmp.push({ n: a[i].n, shaV43: a[i].sha256, shaCand: b[i].sha256, equal: a[i].sha256 === b[i].sha256 && a[i].len === b[i].len, infoCand: b[i].info });
  res.compare = cmp;
  res.summary = { checkpoints: cmp.length, identical: cmp.filter(x => x.equal).length, allIdentical: cmp.length === 15 && cmp.every(x => x.equal), candidateAtEnd: b[b.length - 1] && b[b.length - 1].info, v43Errors: (res.perFile.v43.errors || []).length, candErrors: (res.perFile.candidate.errors || []).length };
  OUT.fingerprint = res;
  console.log('[fingerprint]', JSON.stringify(res.summary));
}

{
  const q = { ...BASE, auto: 1, wave: 7, qlt: 0, gl: 1 };
  const R = { query: q };
  for (const [who, file, outP] of [['v43', 'index.v43.html', 'reports/v441/qa/ind_art2b_shots_damage_art2b_parity_q0_v43.png'], ['candidate', 'tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html', 'reports/v441/qa/ind_art2b_shots_damage_art2b_parity_q0_cand.png']]) {
    const g = await openGame({ file, query: q });
    try {
      await step(g, 2);
      await g.browser.ev(`mouse.down = true; 0`);
      await step(g, 100);
      const st = await g.browser.ev(`(() => { const F = GL && GL.fx; return { t: +S.t.toFixed(3), mode: S.mode, perf: OPT.perf, renderGL: RENDER_GL, fxEnabled: !!(F && F.enabled), casingsPool: !!(F && F.casings), trailPool: !!(F && F.trail), partsCasing: parts.filter(p => p.t === 'casing').length, partsLen: parts.length, score: S.score, hp: P.hp }; })()`);
      R[who] = { file, state: st, shot: await shot(g, outP), errors: g.errors.slice() };
    } catch (e) { R[who] = { file, error: String(e && e.stack || e), errors: g.errors.slice() }; }
    await g.close();
  }
  OUT.qlt0 = R; console.log('[qlt0]', JSON.stringify({ v43: R.v43.state, cand: R.candidate.state, errs: [R.v43.errors.length, R.candidate.errors.length] }));
}

{
  const q = { ...BASE, demo: 1, wave: 7, qlt: 2, gl: 0 };
  const R = { query: q };
  for (const [who, file, outP] of [['v43', 'index.v43.html', 'reports/v441/qa/ind_art2b_shots_damage_art2b_parity_gl0_v43.png'], ['candidate', 'tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html', 'reports/v441/qa/ind_art2b_shots_damage_art2b_parity_gl0_cand.png']]) {
    const g = await openGame({ file, query: q });
    try {
      await step(g, 300);
      const st = await g.browser.ev(`(() => { try { return { t: +S.t.toFixed(3), mode: S.mode, wave: S.wave, score: S.score, hp: P.hp, renderGL: RENDER_GL, perf: OPT.perf, fxEnabled: !!(GL && GL.fx && GL.fx.enabled), partsCasing: parts.filter(p => p.t === 'casing').length, partsLen: parts.length, enemies: enemies.length, bullets: bullets.length, hash: (() => { const str = ${SNAP}; let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); })() }; } catch (e) { return { error: String(e) }; } })()`);
      R[who] = { file, state: st, shot: await shot(g, outP), errors: g.errors.slice() };
    } catch (e) { R[who] = { file, error: String(e && e.stack || e), errors: g.errors.slice() }; }
    await g.close();
  }
  OUT.gl0 = R; console.log('[gl0]', JSON.stringify({ v43: R.v43.state, cand: R.candidate.state, errs: [R.v43.errors.length, R.candidate.errors.length] }));
}

fs.writeFileSync(path.resolve(ROOT, 'reports/v441/qa/ind_art2b_damage_art2b_determinism.json'), JSON.stringify(OUT, null, 1), 'utf8');
console.log('wrote reports/v441/qa/ind_art2b_P1_determinism.json');

