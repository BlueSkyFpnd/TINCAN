// 首次炮口绘制耗时/新 ShaderMaterial 首用编译开销：每次全新浏览器+页面，预热130帧后受控发射1枚玩家炮口，记录页面内 frame 耗时与 GL programs 变化。
import fs from 'node:fs';
import { openGame, step, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const args = {}; for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) args[s.slice(0, i)] = s.slice(i + 1); else args[s] = true; }
const file = args.file || 'tmp/v441_muzzle_run/fx_muzzle_v1.html';
const n = parseInt(args.n || '8', 10);
const tag = args.tag || 'v1';
const Q = { auto: 1, wave: 7, ff: 0, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const CLEAR = `(() => { try{ enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false; const _d=makeEnemy('grunt', P.x+330, P.y-260, 'none'); _d.spawn=0; _d.spd=0; _d.cd=99; _d.rateMul=0; enemies.push(_d); }catch(e){} return true; })()`;
const rows = [];
for (let i = 0; i < n; i++) {
  const g = await openGame({ file, query: Q });
  try {
    await step(g, 130); await g.browser.ev(CLEAR);
    const idleMs = await g.browser.ev(`(() => { const t0=performance.now(); window.__raf.step(1000/60); return +(performance.now()-t0).toFixed(2); })()`);
    const pre = await g.browser.ev(`(() => ({ programs: GL.renderer.info.programs.length, textures: GL.renderer.info.memory.textures }))()`);
    await g.browser.ev(`(() => { glFxOnMuzzle(P.x, P.y, P.tang, 1); return true; })()`);
    const times = [];
    for (let f = 1; f <= 4; f++) { const ms = await g.browser.ev(`(() => { const t0=performance.now(); window.__raf.step(1000/60); return +(performance.now()-t0).toFixed(2); })()`); times.push(ms); }
    const post = await g.browser.ev(`(() => ({ programs: GL.renderer.info.programs.length, textures: GL.renderer.info.memory.textures, glErr: GL.renderer.getContext().getError(), active: GL.fx.muzzles.filter(m=>m.until>S.t).length }))()`);
    rows.push({ i, idleMs, firstMuzzleMs: times[0], nextMs: times.slice(1), pre, post, jsErrors: g.errors.length, warns: g.warns.slice(0, 3) });
  } catch (e) { rows.push({ i, error: String(e && e.stack || e), jsErrors: g.errors.length }); }
  await g.close();
}
function stat(arr) { const a = arr.filter((x) => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y); if (!a.length) return null; const q = (p) => a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))]; return { n: a.length, min: +a[0].toFixed(2), p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +a[a.length - 1].toFixed(2), mean: +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(2) }; }
const out = { schema: 'tincan-v441-fx-muzzle-firstuse-v1', generatedAt: new Date().toISOString(), file, n, rows, stats: { idleMs: stat(rows.map((r) => r.idleMs)), firstMuzzleMs: stat(rows.map((r) => r.firstMuzzleMs)), nextMs: stat(rows.flatMap((r) => r.nextMs || [])) } };
fs.writeFileSync(`${ROOT}/reports/v441/qa/muzzle_sentinel_firstuse_${tag}.json`, JSON.stringify(out, null, 1));
console.log('wrote', `muzzle_firstuse_${tag}.json`, JSON.stringify(out.stats));
console.log(rows.map((r) => `${r.i}: idle=${r.idleMs} first=${r.firstMuzzleMs} next=${JSON.stringify(r.nextMs)} progs ${r.pre && r.pre.programs}→${r.post && r.post.programs}${r.error ? ' ERR' : ''}`).join('\n'));

