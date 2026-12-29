#!/usr/bin/env node
/* v44 integrated_v1 static integrity audit (read-only; writes reports only). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const RAW = A.cand || 'candidates/v44/integrated_v2.html';
const OUT = A.out || 'reports/v44/integration_v2/static_v2.json';
const BASE = 'index.v43.html';
const lanes = {
  core: { work: 'index.v44-core.html', candidate: 'candidates/v44/core_r3a_v2b.html' },
  surface: { work: 'index.v44-surface.html', candidate: 'candidates/v44/surface_03c_water_v2.html' },
  fx: { work: 'index.v44-fx.html', candidate: 'candidates/v44/fx_fx2_v2d.html' },
  boss: { work: 'index.v44-boss.html', candidate: 'candidates/v44/boss_landmarks_v1.html' },
  onboarding: { work: 'candidates/v431/F2_b1_fixed.html', candidate: 'candidates/v431/F2_b1_fixed.html' },
};
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.resolve(ROOT, p))).digest('hex').toUpperCase();
const bytes = (p) => fs.statSync(path.resolve(ROOT, p)).size;
const read = (p) => fs.readFileSync(path.resolve(ROOT, p), 'utf8');
const lines = (p) => read(p).split(/\r?\n/);
const rawText = read(RAW);
const rawLines = lines(RAW);
const baseLines = lines(BASE);
const out = { schema: 'tincan-v44-integration-static-v1', generatedAt: new Date().toISOString(), inputs: {}, baseline: {}, raw: {}, lanes: {}, functions: {}, tokens: {}, checks: {} };
out.baseline = { file: BASE, bytes: bytes(BASE), sha256: sha(BASE), lines: baseLines.length };
for (const [name, l] of Object.entries(lanes)) {
  const w = fs.readFileSync(path.resolve(ROOT, l.work));
  const c = fs.readFileSync(path.resolve(ROOT, l.candidate));
  out.inputs[name] = { work: l.work, workBytes: w.length, workSha256: sha(l.work), canonical: l.candidate, candidateBytes: c.length, candidateSha256: sha(l.candidate), workEqualsCanonical: w.equals(c) };
}
out.raw = { file: RAW, bytes: bytes(RAW), sha256: sha(RAW), lines: rawLines.length, conflictMarkers: rawLines.filter(x => /^(<<<<<<<|=======|>>>>>>>|\|\|\|\|\|\|\|)/.test(x)).length };

function parseDiff(base, other) {
  const r = spawnSync('git', ['diff', '--no-index', '--unified=0', '--', base, other], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const text = r.stdout || '';
  const added = [], removed = [], hunks = [];
  for (const ln of text.split(/\r?\n/)) {
    if (ln.startsWith('@@')) { hunks.push(ln); continue; }
    if (ln.startsWith('+++') || ln.startsWith('---')) continue;
    if (ln.startsWith('+')) added.push(ln.slice(1));
    else if (ln.startsWith('-')) removed.push(ln.slice(1));
  }
  return { added, removed, hunks };
}
let sumDelta = 0;
for (const [name, l] of Object.entries(lanes)) {
  const d = parseDiff(BASE, l.work);
  const nonEmpty = d.added.filter(x => x.trim().length > 0);
  const rawLineSet = new Map();
  for (const x of rawLines) rawLineSet.set(x, (rawLineSet.get(x) || 0) + 1);
  const missingAdd = nonEmpty.filter(x => !rawLineSet.has(x));
  // Count-based lower bound: every added non-empty line must occur in merged at least its lane multiplicity.
  const need = new Map();
  for (const x of nonEmpty) need.set(x, (need.get(x) || 0) + 1);
  const multShort = [];
  for (const [x, n] of need) if ((rawLineSet.get(x) || 0) < n) multShort.push({ line: x.slice(0, 180), need: n, have: rawLineSet.get(x) || 0 });
  const delta = d.added.length - d.removed.length;
  sumDelta += delta;
  out.lanes[name] = { work: l.work, addedLines: d.added.length, removedLines: d.removed.length, lineDelta: delta, hunks: d.hunks.length, additionsMissingFromIntegrated: missingAdd.length, additionsMultiplicityShort: multShort.slice(0, 10), additionsAllPresent: missingAdd.length === 0 && multShort.length === 0, firstHunks: d.hunks.slice(0, 6) };
}
out.raw.lineDeltaFromBaseline = rawLines.length - baseLines.length;
out.raw.expectedLineDeltaSum = sumDelta;
out.raw.lineCountUnionExact = out.raw.lineDeltaFromBaseline === sumDelta;

const fns = ['drawPlayer3', 'drawParticles', 'drawGLOverlay2D', 'glBuildDeco', 'glUpdateWalls', 'glRenderWorld', 'buildSeamAtlas', 'buildArtFloorCanvas', 'buildFloorDetailCanvas', 'drawHUD', 'glFxInit', 'glFxUpdate', 'glFxOnExplode', 'glUpdateLandmarks', 'glLandmarkSpecs', 'glLandmarkAnchors', 'glBuildTank', 'glPoseTank', 'drawWallVariant', 'buildFxAtlas', 'buildFlameAtlas', 'buildFireAtlas', 'initGLRender', 'drawPlayer', 'drawEnemy', 'drawGlow'];
for (const f of fns) {
  const re = new RegExp(`function\\s+${f}\\s*\\(`, 'g');
  const count = (s) => (s.match(re) || []).length;
  out.functions[f] = { v43: count(read(BASE)), integrated: count(rawText) };
}
const tokens = ['window.__R3A_DBG', 'fadeSmN', 'fadeSmMin', 'fadeSm', 'surfFloorOtherStains', 'buildSeamAtlas', 'wallsSteel', 'aShore', 'bossArmor', 'bossShrouds', 'bossTrim', 'bossFx', 'glLandmarkSpecs', 'glUpdateLandmarks', 'GL.landmark', 'smokeAtlas', 'FX.trail', 'FX.casings', 'glBuildDeco', 'seamAtlas', 'surfFloorWildsStains', 'surfFloorFurnaceStains', 'tutPlayButtons', 'REPLAY_TUT', 'tutorialDone'];
const cntSub = (s, t) => s.split(t).length - 1;
for (const t of tokens) out.tokens[t] = { v43: cntSub(read(BASE), t), core: cntSub(read(lanes.core.work), t), surface: cntSub(read(lanes.surface.work), t), fx: cntSub(read(lanes.fx.work), t), boss: cntSub(read(lanes.boss.work), t), onboarding: cntSub(read(lanes.onboarding.work), t), integrated: cntSub(rawText, t) };

out.checks.conflictMarkersZero = out.raw.conflictMarkers === 0;
out.checks.workCopiesEqualCanonical = Object.values(out.inputs).every(x => x.workEqualsCanonical);
out.checks.laneAdditionsPreserved = Object.values(out.lanes).every(x => x.additionsAllPresent);
out.checks.lineCountExactUnion = out.raw.lineCountUnionExact;
out.checks.coreFunctionsSingleDefinition = ['drawPlayer3', 'drawParticles', 'glBuildDeco'].every(f => out.functions[f].integrated === 1);
out.checks.surfaceFunctionsSingleDefinition = ['drawWallVariant', 'buildSeamAtlas', 'buildArtFloorCanvas', 'buildFloorDetailCanvas', 'glUpdateWalls'].every(f => out.functions[f].integrated === 1);
out.checks.fxFunctionsSingleDefinition = ['buildFxAtlas', 'buildFlameAtlas', 'buildFireAtlas', 'glFxInit', 'glFxUpdate', 'glFxOnExplode'].every(f => out.functions[f].integrated === 1);
out.checks.bossFunctionsSingleDefinition = ['glRenderWorld', 'glUpdateLandmarks', 'glLandmarkSpecs', 'glLandmarkAnchors'].every(f => out.functions[f].integrated === 1);
out.checks.drawGLOverlaySingleDefinition = out.functions.drawGLOverlay2D.integrated === 1;
out.checks.keyTokensPresent = ['window.__R3A_DBG', 'fadeSmN', 'surfFloorOtherStains', 'buildSeamAtlas', 'wallsSteel', 'aShore', 'bossArmor', 'bossShrouds', 'bossTrim', 'bossFx', 'glLandmarkSpecs', 'smokeAtlas'].every(t => out.tokens[t].integrated > 0);
out.checks.onboardingTokensPresent = ['tutPlayButtons', 'REPLAY_TUT', 'tutorialDone'].every(t => out.tokens[t].onboarding > 0 && out.tokens[t].integrated === out.tokens[t].onboarding);

fs.mkdirSync(path.dirname(path.resolve(ROOT, OUT)), { recursive: true });
fs.writeFileSync(path.resolve(ROOT, OUT), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ raw: out.raw, checks: out.checks, functions: out.functions }, null, 1));
process.exit(Object.values(out.checks).every(Boolean) ? 0 : 1);
