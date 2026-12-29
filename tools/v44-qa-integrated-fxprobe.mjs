// P1-01 爆炸材质自测采集（手动 rAF 60fps，确定性逐帧）：单爆 6 帧+恢复、贴脚 3 帧、6 连爆 f1/f2。
// 用法: node reports/v44/fx/tools/fx-p1-probe.mjs --tag=baseline --file=index.v43.html   （或 --tag=fx2_v1 --file=index.v44-fx.html）
import fs from 'node:fs';
import path from 'node:path';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';

const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const TAG = A.tag || 'cand';
const FILE = A.file || 'index.v44-fx.html';
const SHOT_BASE = `reports/v44/fx/shots/p1_${TAG}`;
fs.mkdirSync(path.resolve(ROOT, SHOT_BASE), { recursive: true });
const Q = { auto: 1, wave: +(process.env.QA_WAVE||7), ff: 0, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const OUT = { schema: 'tincan-v44-p1-probe-v1', tag: TAG, file: FILE, generatedAt: new Date().toISOString(), query: Q, viewport: { w: 2560, h: 1600, dpr: 1 }, fps: 60, sessions: {} };

const ST = `(() => { try {
  const F = GL.fx; let fMin = 9, fMax = -1, nFire = 0, nRing = 0, rMin = 9;
  for(const f of F.fires){ const a = S.t - f.t0; if(f.t0 >= 0 && a >= 0 && a < 0.22){ nFire++; if(a < fMin) fMin = a; if(a > fMax) fMax = a; } }
  for(const r of F.rings){ const a = S.t - r.t0; if(r.t0 >= 0 && a >= 0 && a < (F.ringLife || 0.25)){ nRing++; if(a < rMin) rMin = a; } }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for(const dx of [-20, 20]) for(const dy of [-20, 20]) for(const dz of [0, 26]){ const q = glProjectDevice(P.x + dx, P.y + dy, dz); if(q.x < x0) x0 = q.x; if(q.x > x1) x1 = q.x; if(q.y < y0) y0 = q.y; if(q.y > y1) y1 = q.y; }
  let pa = 0, pn = 0, smoke2 = 0, dust2 = 0, addParts = 0; for(const p of F.parts){ if(p.add) pa++; else { pn++; if(p.smoke2) smoke2++; if(p.dust2) dust2++; } }
  const ri = GL.renderer.info;
  return { t: +S.t.toFixed(4), mode: S.mode, hp: P.hp, inv: +(+P.inv || 0).toFixed(2), px: +P.x.toFixed(1), py: +P.y.toFixed(1), ZS: ZS, COS_T: COS_T,
    playerBBox: { x0: +x0.toFixed(1), y0: +y0.toFixed(1), x1: +x1.toFixed(1), y1: +y1.toFixed(1) },
    fx: { nFire, nRing, fireAgeMin: nFire ? +fMin.toFixed(3) : null, fireAgeMax: nFire ? +fMax.toFixed(3) : null, ringAgeMin: nRing ? +rMin.toFixed(3) : null, partsAdd: pa, partsAlpha: pn, smoke2, dust2, pAddCount: F.pAdd.count, pAlpCount: F.pAlp.count, p1: !!F.p1, ringLife: F.ringLife || 0.25, smokeAtlasMs: F.smokeAtlasMs || null, uFadeAdd: F.pMatAdd ? [F.pMatAdd.uniforms.uFade.value.x, F.pMatAdd.uniforms.uFade.value.y] : null, uCutMinAdd: F.pMatAdd ? F.pMatAdd.uniforms.uCutMin.value : null, uFadeAlp: F.pMatAlp ? [F.pMatAlp.uniforms.uFade.value.x, F.pMatAlp.uniforms.uFade.value.y] : null, ringCutMin: F.rings && F.rings[0] ? F.rings[0].mat.uniforms.uCutMin.value : null, fireCutMin: F.fires && F.fires[0] ? F.fires[0].mat.uniforms.uCutMin.value : null, lightCount: (typeof lights !== 'undefined' ? lights.length : -1) },
    gl: { calls: ri.render.calls, tris: ri.render.triangles, programs: ri.programs ? ri.programs.length : null, textures: ri.memory.textures, geometries: ri.memory.geometries, autoReset: ri.autoReset }, glError: GL.renderer.getContext().getError() };
} catch (e) { return { error: String(e) }; } })()`;

const CALM = `(() => { enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0; const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d); return { ok: true, n: enemies.length, t: +S.t.toFixed(3) }; })()`;
const BOOM_PREP = `enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d);
  const bx = P.x + 110, by = P.y - 150;
  explode(bx, by, 1.4, '#ffb060');
  return { ok: true, bx: bx, by: by, t0: S.t, enemies: enemies.length };`;
const BOOM_PLAYER_PREP = `enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d);
  explode(P.x, P.y, 1.15, '#ffb060');
  return { ok: true, x: P.x, y: P.y, t0: S.t, enemies: enemies.length };`;
const MULTIBOOM_PREP = `enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d);
  const offs = [[-260, -210], [-130, -170], [0, -200], [130, -170], [260, -210], [210, -50]];
  for (const o of offs) explode(P.x + o[0], P.y + o[1], 1.15, '#ffb060');
  return { ok: true, n: offs.length, offsets: offs, t0: S.t };`;

async function session(name, prepExpr, captures, extraCalm) {
  const g = await openGame({ file: FILE, query: Q, width: 2560, height: 1600, dsf: 1 });
  const R = { url: g.url, captures: {}, errors: [], warns: [] };
  try {
    await step(g, 2);
    if (extraCalm) {
      // 单爆前平静基线：同场景清场无爆炸，先截 calm_before（之后 reload 由 fresh session 做爆炸？这里同 session 后续再 prep 会叠加，故仅记录图像）
      await g.browser.ev('(() => { ' + CALM + ' })()');
      await step(g, 30);
      R.calmBefore = { state: await g.browser.ev(ST), shot: await shot(g, `${SHOT_BASE}/${name}_calm_before.png`) };
    }
    R.prep = await g.browser.ev('(() => { ' + prepExpr + ' })()');
    let done = 0; const list = captures.slice().sort((a, b) => a.f - b.f);
    for (const c of list) {
      const n = c.f - done; if (n > 0) { await step(g, n); done = c.f; }
      const st = await g.browser.ev(ST);
      const s = await shot(g, `${SHOT_BASE}/${name}_${c.key}.png`);
      R.captures[c.key] = { frames: c.f, msApprox: Math.round(c.f * 1000 / 60), file: s.file, bytes: s.bytes, state: st };
    }
    R.errors = g.errors.slice(); R.warns = g.warns.slice(0, 8);
  } catch (e) { R.error = String(e && e.stack || e); R.errors = g.errors.slice(); }
  await g.close();
  OUT.sessions[name] = R;
  console.log('[' + TAG + '/' + name + ']', R.error || 'ok', 'errors', R.errors.length, Object.entries(R.captures).map(([k, v]) => k + ':f=' + v.state.fx.fireAgeMax + ',ring=' + v.state.fx.ringAgeMin + ',pA=' + v.state.fx.pAlpCount + ',pAdd=' + v.state.fx.pAddCount + ',calls=' + v.state.gl.calls).join(' | '));
}

const only = A.only || 'all';
if (only === 'all' || only === 'boom') { await session('calm', CALM, [{ f: 90, key: 'c0_1500ms' }], false); await session('boom', BOOM_PREP, [{ f: 2, key: 'f1' }, { f: 6, key: 'f2' }, { f: 11, key: 'f3' }, { f: 19, key: 'f4' }, { f: 34, key: 'f5' }, { f: 57, key: 'f6' }, { f: 90, key: 'f7_1500ms' }], false); }
if (only === 'all' || only === 'onplayer') await session('onplayer', BOOM_PLAYER_PREP, [{ f: 2, key: 'f1' }, { f: 5, key: 'f2' }, { f: 10, key: 'f3' }, { f: 18, key: 'f4' }, { f: 30, key: 'f5' }], false);
if (only === 'all' || only === 'multiboom') await session('multiboom', MULTIBOOM_PREP, [{ f: 4, key: 'f1' }, { f: 9, key: 'f2' }], false);

fs.writeFileSync(path.resolve(ROOT, `reports/v44/fx/raw/P1_probe_${TAG}.json`), JSON.stringify(OUT, null, 1), 'utf8');
console.log('wrote', `reports/v44/fx/raw/P1_probe_${TAG}.json`);

