// qlt=0 冷载 → 运行中切到 qlt=2：验证 q0 不触 decode/不生成烟图集；切档时同步解码一次并正确挂接 pAlp/trail/casings；逐次计时。
import fs from 'node:fs';
import crypto from 'node:crypto';
import { openGame, step, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const args = {}; for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) args[s.slice(0, i)] = s.slice(i + 1); else args[s] = true; }
const file = args.file || 'tmp/v4401_v2e_run/fx_fx2_v2e.html';
const n = parseInt(args.n || '12', 10);
const tag = args.tag || 'v2e_toggle';
const Q0 = { auto: 1, wave: 7, ff: 0, qlt: 0, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const expected = fs.readFileSync('reports/v4401/fx/atlas/atlas_v2d_canvas_getimagedata.rgba');
const expSha = crypto.createHash('sha256').update(expected).digest('hex');
const rows = [];
for (let i = 0; i < n; i++) {
  const g = await openGame({ file, query: Q0 });
  try {
    const q0 = await g.browser.ev(`(() => { const F=GL&&GL.fx; if(!F) return {error:'no FX'}; return { perf:OPT.perf, q0Init:F._q0Init, hasAtlas:!!F.smokeAtlas, mode:F.smokeAtlasMode||null, ms:F.smokeAtlasMs??null, trailExists:!!F.trail, casingsExists:!!F.casings, textures:GL.renderer.info.memory.textures, fallbacks:window.__fxSmokeFallbackCount||0, glErr:GL.renderer.getContext().getError() }; })()`);
    await g.browser.ev(`(() => { OPT.perf = 2; return true; })()`);
    await step(g, 3);
    let rawB64 = null; let toggle = await g.browser.ev(`(() => { const F=GL.fx; let b64=null; if(${i === 0}){ const cv=F.smokeAtlas&&F.smokeAtlas.image; if(cv){ const d=cv.getContext('2d').getImageData(0,0,512,512).data; let bin=''; const CH=0x8000; for(let j=0;j<d.length;j+=CH) bin+=String.fromCharCode.apply(null,d.subarray(j,j+CH)); b64=btoa(bin); } } return { perf:OPT.perf, hasAtlas:!!F.smokeAtlas, ms:F.smokeAtlasMs??null, mode:F.smokeAtlasMode||null, codec:F.smokeAtlasCodec||null, b64mode:F.smokeAtlasB64Mode||null, decodeMs:F.smokeAtlasDecodeMs??null, expandMs:F.smokeAtlasExpandMs??null, putMs:F.smokeAtlasPutMs??null, texMs:F.smokeAtlasTexMs??null, pAlpAtlasIsSmoke:!!(F.pMatAlp&&F.pMatAlp.uniforms.tAtlas.value===F.smokeAtlas), trailExists:!!F.trail, trailAtlasIsSmoke:!!(F.trail&&F.trail.mat.uniforms.tAtlas.value===F.smokeAtlas), casingsExists:!!F.casings, textures:GL.renderer.info.memory.textures, fallbacks:window.__fxSmokeFallbackCount||0, glErr:GL.renderer.getContext().getError(), b64 }; })()`);
    rawB64 = toggle.b64; delete toggle.b64;
    let toggleHash = null;
    if (rawB64) { const got = Buffer.from(rawB64, 'base64'); toggleHash = { sha256: crypto.createHash('sha256').update(got).digest('hex'), equal: got.length === expected.length && crypto.createHash('sha256').update(got).digest('hex') === expSha }; }
    rows.push({ i, q0, toggle, toggleHash, jsErrors: g.errors.length, warns: g.warns.length });
  } catch (e) { rows.push({ i, error: String(e && e.stack || e), errors: g.errors.length }); }
  await g.close();
}
function stat(arr) { const a = arr.filter((x) => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y); if (!a.length) return null; const q = (p) => a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))]; return { n: a.length, min: +a[0].toFixed(2), p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +a[a.length - 1].toFixed(2), mean: +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(2) }; }
const out = { schema: 'tincan-v4401-fx-v2e-toggle-timing-v1', generatedAt: new Date().toISOString(), file, n, query: Q0, rows, stats: { toggleTotalMs: stat(rows.map((r) => r.toggle && r.toggle.ms)), decodeMs: stat(rows.map((r) => r.toggle && r.toggle.decodeMs)), expandMs: stat(rows.map((r) => r.toggle && r.toggle.expandMs)), putMs: stat(rows.map((r) => r.toggle && r.toggle.putMs)), texMs: stat(rows.map((r) => r.toggle && r.toggle.texMs)) } };
fs.writeFileSync(`${ROOT}/reports/v4401/qa/${tag}.json`, JSON.stringify(out, null, 1));
console.log('wrote', `${tag}.json`, JSON.stringify(out.stats));
console.log(rows.map((r) => `${r.i}: q0(atlas=${r.q0 && r.q0.hasAtlas},tex=${r.q0 && r.q0.textures})→q2(ms=${r.toggle && r.toggle.ms},atlas=${r.toggle && r.toggle.hasAtlas},trailSmoke=${r.toggle && r.toggle.trailAtlasIsSmoke},cas=${r.toggle && r.toggle.casingsExists})${r.error ? ' ERR ' + r.error : ''}`).join('\n'));
if (rows[0] && rows[0].toggleHash) console.log('toggle atlas hash', JSON.stringify(rows[0].toggleHash));

