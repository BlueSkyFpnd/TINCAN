#!/usr/bin/env node
/* p2-load-v43.mjs — P2 ④ 体积与加载：目录体积、index 体积、显存、冷启动（title 可交互）、首载预热长帧
 * 输出 reports/v43_p2_load.json */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep, GPU_PROBE_EXPR, classifyGpu } from './cdp-lite.mjs';

const ROOT = process.cwd();
const FILE = 'tmp/gate6_base/index.v43.html';
const OUT = path.join(ROOT, 'reports', 'v43_p2_load.json');
function dirSize(p) {
  let bytes = 0, files = 0;
  if (!fs.existsSync(p)) return { bytes: 0, files: 0, exists: false };
  const st = fs.statSync(p);
  if (st.isFile()) return { bytes: st.size, files: 1, exists: true };
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else { try { bytes += fs.statSync(f).size; files++; } catch (e) {} } } };
  walk(p); return { bytes, files, exists: true };
}
const mb = (b) => +(b / 1024 / 1024).toFixed(2);
const sizes = {};
for (const rel of ['index.v43.html', 'tmp/gate6_base/index.v43.html', 'index.v42.html', 'vendor', 'icons', 'docs', 'reports', 'shots', 'tools', 'manifest.json', 'sw.js']) sizes[rel] = dirSize(path.join(ROOT, rel));
// 全文件夹（不含 .git）
let totalBytes = 0, totalFiles = 0;
for (const e of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (e.name === '.git') continue;
  const r = dirSize(path.join(ROOT, e.name)); totalBytes += r.bytes; totalFiles += r.files;
}
sizes['__total_excl_git__'] = { bytes: totalBytes, files: totalFiles };

const load = await (async () => {
  const fileHref = pathToFileURL(path.join(ROOT, FILE)).href;
  const b = await launchBrowser({ headed: false, width: 2560, height: 1600, dsf: 1 });
  const errs = [];
  try {
    await b.setViewport(2560, 1600, 1);
    const HOOK = `(() => {
      const L = window.__LOAD__ = { raf: [], errs: [] };
      const o = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = function(cb) { return o(function(t) { const n = performance.now(); L.raf.push(+n.toFixed(2)); try { cb(t); } catch (e) { L.errs.push(String(e)); } }); };
    })();`;
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
    await b.send('Runtime.enable');
    b.on('Runtime.exceptionThrown', (p) => errs.push(String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').slice(0, 240)));
    const wall0 = Date.now();
    await b.navigate(fileHref + '?_=' + Date.now(), 60000);
    const wallLoad = Date.now() - wall0;
    let ready = null;
    for (let i = 0; i < 300; i++) {
      ready = await b.ev(`(() => { try { if (typeof S === 'undefined' || !S || !S.mode) return null; const L = window.__LOAD__ || { raf: [] }; return { t: +performance.now().toFixed(1), mode: S.mode, raf: L.raf.length, firstRaf: L.raf[0] ?? null }; } catch (e) { return null; } })()`);
      if (ready) break;
      await sleep(20);
    }
    // 等首帧 rAF + 30 帧
    for (let i = 0; i < 200; i++) { const n = await b.ev(`(() => { try { return (window.__LOAD__ && __LOAD__.raf.length) || 0; } catch (e) { return 0; } })()`); if (n >= 30) break; await sleep(30); }
    const t30 = await b.ev(`(() => { try { return { t: +performance.now().toFixed(1), n: __LOAD__.raf.length, first: __LOAD__.raf[0], r30: __LOAD__.raf[29] }; } catch (e) { return null; } })()`);
    // 收集前 8s 帧间隔
    await sleep(7000);
    const data = await b.ev(`(() => { try {
      const r = __LOAD__.raf; const dts = []; for (let i = 1; i < r.length; i++) dts.push({ t: +r[i].toFixed(1), dt: +(r[i] - r[i - 1]).toFixed(1) });
      const first2 = dts.filter((x) => x.t <= 2000); const later = dts.filter((x) => x.t > 2000 && x.t <= 8000);
      const stat = (a) => { const d = a.map((x) => x.dt); return { frames: d.length, over16_7: d.filter((v) => v > 16.7).length, over33: d.filter((v) => v > 33).length, over50: d.filter((v) => v > 50).length, over100: d.filter((v) => v > 100).length, max: d.length ? Math.max(...d) : null, p99: d.length ? +d.slice().sort((x, y) => x - y)[Math.floor(d.length * 0.99)].toFixed(1) : null }; };
      const nav = performance.getEntriesByType('navigation')[0] || {};
      let mem = null; try { mem = performance.memory ? { usedJSHeapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), totalJSHeapMB: +(performance.memory.totalJSHeapSize / 1048576).toFixed(1) } : null; } catch (e) {}
      let gl = null; try { if (typeof GL !== 'undefined' && GL && GL.renderer) { const ri = GL.renderer.info; gl = { memory: { geometries: ri.memory.geometries, textures: ri.memory.textures }, programs: ri.programs ? ri.programs.length : null, hdr: GL.hdr ? { enabled: !!GL.hdr.enabled, w: GL.hdr.w, h: GL.hdr.h, lvRT: GL.hdr.lvRT.map((r) => [r.width, r.height]), ldrRT: [GL.hdr.ldrRT.width, GL.hdr.ldrRT.height], sceneRT: [GL.hdr.sceneRT.width, GL.hdr.sceneRT.height] } : null, waterRT: GL.waterRT ? [GL.waterRT.width, GL.waterRT.height] : null, autoReset: ri.autoReset }; } } catch (e) { gl = { error: String(e) }; }
      return { totalFrames: r.length, firstRaf: r[0], first2s: stat(first2), later2to8s: stat(later), slowFirst2s: first2.filter((x) => x.dt > 33).slice(0, 12), nav: { domInteractive: nav.domInteractive, domContentLoadedEventEnd: nav.domContentLoadedEventEnd, loadEventEnd: nav.loadEventEnd, responseEnd: nav.responseEnd, transferSize: nav.transferSize }, mem, gl, lastT: r[r.length - 1], errs: __LOAD__.errs.slice(0, 5) };
    } catch (e) { return { error: String(e) }; } })()`);
    const gpu = await b.ev(GPU_PROBE_EXPR);
    return { wallLoadMs: wallLoad, ready, t30, data, gpu: gpu && gpu.renderer, hardware: classifyGpu(gpu).hardware, jsErrors: errs };
  } finally { await b.close(); }
})();

const out = { schema: 'tincan-p2-load-v1', generatedAt: new Date().toISOString(), file: FILE, sizes: Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, { bytes: v.bytes, MB: mb(v.bytes), files: v.files, exists: v.exists }])), budgets: { index_le_1_5MB: sizes['index.v43.html'].bytes <= 1.5 * 1024 * 1024, offline_pack_le_12MB: null, offline_pack_note: '离线包待打包时核；当前可直接核的体积为 index + vendor + icons + manifest/sw' }, load };
out.budgets.runtime_assets_MB = mb(sizes['index.v43.html'].bytes + sizes['vendor'].bytes + sizes['icons'].bytes + sizes['manifest.json'].bytes + sizes['sw.js'].bytes);
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log('sizes:', JSON.stringify(Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, mb(v.bytes) + 'MB/' + v.files]))));
console.log('load:', JSON.stringify({ wallLoadMs: load.wallLoadMs, ready: load.ready, t30: load.t30, first2s: load.data && load.data.first2s, later: load.data && load.data.later2to8s, nav: load.data && load.data.nav, mem: load.data && load.data.mem, glmem: load.data && load.data.gl && load.data.gl.memory, jsErrors: load.jsErrors }));
console.log('wrote', OUT);
