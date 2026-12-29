#!/usr/bin/env node
/* final-probe-v43.mjs — Gate6 终验探针：H 状态（qlt 2/1/0）+ 帧首 reset 累计 calls/tris 矩阵（qlt 2/1/0 × wave7/wave25，各 8s）
 * 输出 reports/v43_final_probe.json */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep, GPU_PROBE_EXPR, classifyGpu } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const FILE = A.file || 'tmp/gate6_base/index.v43.html';
const OUT = path.resolve(ROOT, A.out || 'reports/v43_final_probe.json');
const W = 2560, H = 1600;
const BASE = { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
function urlFor(q) {
  const fileHref = pathToFileURL(path.resolve(ROOT, FILE)).href;
  return fileHref + '?' + Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}

const STATE_EXPR = `(() => { try {
  const R = GL.renderer, gl = R.getContext(), h = GL.hdr || null, q = OPT.perf | 0;
  return { perf: q, renderGL: RENDER_GL, isWebGL2: !!R.capabilities.isWebGL2, extFloat: R.extensions.has('EXT_color_buffer_float'), extHalf: R.extensions.has('EXT_color_buffer_half_float'),
    hdrPresent: !!h, hdrEnabled: h ? !!h.enabled : false, forcedOff: h ? !!h.forcedOff : false, useH: (q >= 1 && !!h && !!h.enabled && !h.forcedOff), hdrW: h ? (h.w || 0) : 0, hdrH: h ? (h.h || 0) : 0,
    fxEnabled: !!(GL.fx && GL.fx.enabled), canvasFilter: (GL.canvas && GL.canvas.style) ? (GL.canvas.style.filter || 'none') : null, waterRT: GL.waterRT ? [GL.waterRT.width, GL.waterRT.height] : null,
    memory: { geometries: R.info.memory.geometries, textures: R.info.memory.textures }, programs: R.info.programs ? R.info.programs.length : null, hdrLevelsAllocated: h ? h.lvRT.length : 0 };
} catch (e) { return { error: String(e) }; } })()`;

async function stateProbe(tag, q) {
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.navigate(urlFor(q), 60000);
    let st = null;
    for (let i = 0; i < 100; i++) { st = await browser.ev(`(() => { try { if (typeof GL === 'undefined' || !GL || !GL.renderer || !GL.fx) return null; return (${STATE_EXPR}); } catch (e) { return null; } })()`); if (st && !st.error && st.hdrEnabled) break; await sleep(150); }
    await sleep(600);
    st = await browser.ev(`(() => { try { return (${STATE_EXPR}); } catch (e) { return { error: String(e) }; } })()`);
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    console.log(`state ${tag.padEnd(5)} perf=${st.perf} useH=${st.useH} hdr=${st.hdrW}x${st.hdrH} fx=${st.fxEnabled} filter=${st.canvasFilter}`);
    return { query: q, url: urlFor(q), gpu: { renderer: gpu && gpu.renderer, hardware: classifyGpu(gpu).hardware }, state: st };
  } finally { await browser.close(); }
}

const FI_SOURCE = `(() => {
  const P = window.__FI__ = { frames: [], sampling: false, total: 0, hookOK: false, last: null };
  const origRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function(cb) {
    return origRaf(function(t) {
      let active = false;
      try { if (typeof GL !== 'undefined' && GL && GL.renderer) { const ri = GL.renderer.info; ri.autoReset = false; ri.reset(); P.hookOK = true; active = true; } } catch (e) {}
      try { cb(t); } catch (e) {}
      try { if (active) { const ri = GL.renderer.info; const rec = { calls: ri.render.calls, triangles: ri.render.triangles }; if (P.sampling) P.frames.push(rec); P.last = rec; } } catch (e) {}
      P.total++;
    });
  };
  window.__FI__.begin = () => { P.frames = []; P.sampling = true; };
  window.__FI__.end = () => { P.sampling = false; return P.frames.length; };
  window.__FI__.collect = () => ({ frames: P.frames, total: P.total, hookOK: P.hookOK });
})();`;

async function frameInfo(tag, q, secs = 8, warm = 2) {
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: FI_SOURCE });
    await browser.navigate(urlFor(q), 60000);
    for (let i = 0; i < 100; i++) { const ok = await browser.ev(`(() => { try { return typeof S !== 'undefined' && !!S && S.mode === 'play' && typeof __FI__ !== 'undefined' && __FI__.hookOK && __FI__.total > 5; } catch (e) { return false; } })()`); if (ok) break; await sleep(150); }
    await sleep(warm * 1000);
    const scene = await browser.ev(`(() => { try { return { mode:S.mode, wave:S.wave, themeName: TH(S.theme).n, perf:OPT.perf, renderGL:RENDER_GL, enemies:enemies.length, simT:+S.t.toFixed(2) }; } catch(e) { return { error:String(e) }; } })()`);
    await browser.ev('__FI__.begin()');
    await sleep(secs * 1000);
    const n = await browser.ev('__FI__.end()');
    const fi = await browser.ev('__FI__.collect()');
    const fr = fi.frames || []; const cs = fr.map((f) => f.calls).sort((a, b) => a - b), ts = fr.map((f) => f.triangles).sort((a, b) => a - b);
    const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; const qt = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null;
    const res = { query: q, scene, frames: n, callsMean: mean(cs), callsMedian: qt(cs, 0.5), callsMin: cs[0] ?? null, callsMax: cs[cs.length - 1] ?? null, trisMean: mean(ts), trisMedian: qt(ts, 0.5), trisMin: ts[0] ?? null, trisMax: ts[ts.length - 1] ?? null, hookOK: fi.hookOK };
    console.log(`frameinfo ${tag.padEnd(6)} frames=${n} calls=${res.callsMean && res.callsMean.toFixed(1)} (${res.callsMedian}/${res.callsMin}/${res.callsMax}) tris=${res.trisMean && res.trisMean.toFixed(0)} (${res.trisMedian}/${res.trisMin}/${res.trisMax})`);
    return res;
  } finally { await browser.close(); }
}

const out = { schema: 'tincan-final-probe-v1', generatedAt: new Date().toISOString(), file: FILE, viewport: { width: W, height: H, dpr: 1 }, base: BASE, pipeline: {}, frameinfo: {} };
for (const [tag, q] of [['qlt2', { ...BASE }], ['qlt1', { ...BASE, qlt: 1 }], ['qlt0', { ...BASE, qlt: 0 }]]) out.pipeline[tag] = await stateProbe(tag, q);
const CASES = [['q2_w07', { ...BASE }], ['q2_w25', { ...BASE, wave: 25, ff: 420 }], ['q1_w07', { ...BASE, qlt: 1 }], ['q1_w25', { ...BASE, qlt: 1, wave: 25, ff: 420 }], ['q0_w07', { ...BASE, qlt: 0 }], ['q0_w25', { ...BASE, qlt: 0, wave: 25, ff: 420 }]];
for (const [tag, q] of CASES) out.frameinfo[tag] = await frameInfo(tag, q);
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log('wrote', OUT);
