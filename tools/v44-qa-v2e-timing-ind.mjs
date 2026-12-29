// fx-warmup 冷载计时：每次全新浏览器+全新页面，读取 glFxInit 内烟图集构建/解码阻塞；v2d 只 smokeAtlasMs，v2e 另有分段诊断字段。
// 用法：node reports/v4401/fx/tools/fx-v2e-timing.mjs --file=candidates/v4401/fx_fx2_v2e.html --n=12 --qlt=2 --tag=v2e_q2
import fs from 'node:fs';
import path from 'node:path';
import { openGame, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const args = {}; for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) args[s.slice(0, i)] = s.slice(i + 1); else args[s] = true; }
const file = args.file || 'candidates/v4401/fx_fx2_v2e.html';
const n = parseInt(args.n || '12', 10);
const qlt = parseInt(args.qlt || '2', 10);
const tag = args.tag || 'v2e_q2';
const Q = { auto: 1, wave: 7, ff: 0, qlt, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const rows = [];
for (let i = 0; i < n; i++) {
  const g = await openGame({ file, query: Q });
  try {
    const r = await g.browser.ev(`(() => { const F = GL && GL.fx; if(!F) return { error: 'no FX' }; return { ms: F.smokeAtlasMs ?? null, mode: F.smokeAtlasMode || (F.smokeAtlas ? 'procedural-v2d' : (F._q0Init ? 'q0-lazy' : 'unknown')), codec: F.smokeAtlasCodec || null, b64mode: F.smokeAtlasB64Mode || null, fallbacks: F.smokeAtlasFallbacks ?? 0, atobMs: F.smokeAtlasAtobMs ?? null, decodeMs: F.smokeAtlasDecodeMs ?? null, expandMs: F.smokeAtlasExpandMs ?? null, putMs: F.smokeAtlasPutMs ?? null, texMs: F.smokeAtlasTexMs ?? null, size: F.smokeAtlas && F.smokeAtlas.image ? [F.smokeAtlas.image.width, F.smokeAtlas.image.height] : null, hasAtlas: !!F.smokeAtlas, textures: GL.renderer.info.memory.textures, res: performance.getEntriesByType('resource').length, glErr: GL.renderer.getContext().getError(), errors: 0 }; })()`);
    rows.push({ i, ...r, errors: g.errors.length, warns: g.warns.length });
  } catch (e) { rows.push({ i, error: String(e && e.stack || e), errors: g.errors.length }); }
  await g.close();
}
function stat(arr) { const a = arr.filter((x) => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y); if (!a.length) return null; const q = (p) => a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))]; return { n: a.length, min: +a[0].toFixed(2), p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +a[a.length - 1].toFixed(2), mean: +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(2) }; }
const out = { schema: 'tincan-v4401-fx-v2e-timing-v1', generatedAt: new Date().toISOString(), file, n, qlt, query: Q, rows, stats: { totalMs: stat(rows.map((r) => r.ms)), atobMs: stat(rows.map((r) => r.atobMs)), decodeMs: stat(rows.map((r) => r.decodeMs)), expandMs: stat(rows.map((r) => r.expandMs)), putMs: stat(rows.map((r) => r.putMs)), texMs: stat(rows.map((r) => r.texMs)) } };
const outFile = path.join(ROOT, `reports/v4401/qa/v2e_sentinel_timing_${tag}.json`);
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log('wrote', path.relative(ROOT, outFile));
console.log(JSON.stringify(out.stats));
console.log(rows.map((r) => `${r.i}:${r.ms}${r.mode ? '(' + r.mode + ')' : ''}${r.error ? ' ERR' : ''}`).join(' '));

