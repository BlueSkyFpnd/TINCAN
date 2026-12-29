#!/usr/bin/env node
/* p2-probe-v43.mjs — P2 ② 档位/回退探针：
 *   A) 三档切换（页面自身 optSet('perf',1) 循环 0/1/2 → 对应 qlt）、localStorage 'tincan.opt' 持久化 + 重载保持
 *   B) 设置内 ?gl 开关切换（optSet('gl',1) → 2D 回退 → 再切回 GL）
 *   C) WebGL 不可用注入（document-start 让 canvas.getContext('webgl*') 返回 null）后 ?gl=1 的自动回退 2D 证据（截图 + 报错计数 + S.t 前进）
 * 输出 reports/v43_p2_options.json */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep, GPU_PROBE_EXPR, classifyGpu } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const FILE = A.file || 'tmp/gate6_base/index.v43.html';
const OUT = path.resolve(ROOT, A.out || 'reports/v43_p2_options.json');
const GD = path.join(ROOT, 'shots/v43_p1b/gate6'); fs.mkdirSync(GD, { recursive: true });
const W = 2560, H = 1600;
const fileHref = pathToFileURL(path.resolve(ROOT, FILE)).href;
const url = (q = '') => fileHref + (q ? '?' + q : '');

const ST = `(() => { try {
  let saved = null; try { saved = JSON.parse(localStorage.getItem('tincan.opt') || 'null'); } catch(e) {}
  const h = (typeof GL !== 'undefined' && GL) ? GL.hdr : null;
  return { perf: OPT.perf | 0, savedPerf: saved ? saved.perf : null, savedGl: saved ? saved.gl : null, savedRawPerf: saved ? saved.perf : undefined,
    renderGL: (typeof RENDER_GL !== 'undefined') ? RENDER_GL : null, glPresent: (typeof GL !== 'undefined' && !!GL), hdr: h ? { enabled: !!h.enabled, forcedOff: !!h.forcedOff, w: h.w || 0, h: h.h || 0 } : null,
    useH: ((OPT.perf | 0) >= 1 && !!h && !!h.enabled && !h.forcedOff), canvasFilter: (GL && GL.canvas && GL.canvas.style) ? (GL.canvas.style.filter || 'none') : null, mode: (typeof S !== 'undefined' && S) ? S.mode : null, t: (typeof S !== 'undefined' && S) ? +S.t.toFixed(2) : null };
} catch (e) { return { error: String(e) }; } })()`;

async function waitReady(b, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const ok = await b.ev(`(() => { try { return typeof S !== 'undefined' && !!S && !!S.mode && typeof GL !== 'undefined' && typeof OPT !== 'undefined'; } catch (e) { return false; } })()`); if (ok) return true; await sleep(100); }
  return false;
}

const out = { schema: 'tincan-p2-options-v1', generatedAt: new Date().toISOString(), file: FILE, tierSwitch: {}, glToggle: {}, webglUnavailable: {} };

// ---- A) 三档切换 + 持久化 ----
{
  const b = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await b.setViewport(W, H, 1); await b.navigate(url(), 60000); await waitReady(b); await sleep(700);
    const seq = [];
    seq.push({ step: 'initial(no query, fresh profile)', ...(await b.ev(ST)) });
    for (let i = 1; i <= 3; i++) { await b.ev("(() => { optSet('perf', 1); return true; })()"); await sleep(350); seq.push({ step: `optSet('perf',1) #${i}`, ...(await b.ev(ST)) }); }
    // 依次设到 0 → 重载；再设到 1 → 重载
    for (let i = 0; i < 3; i++) { const cur = await b.ev('OPT.perf | 0'); if (cur === 0) break; await b.ev("(() => { optSet('perf', 1); return true; })()"); await sleep(250); }
    const before0 = await b.ev(ST); await b.navigate(url(), 60000); await waitReady(b); await sleep(600); const after0 = await b.ev(ST);
    if ((await b.ev('OPT.perf | 0')) !== 1) { for (let i = 0; i < 3; i++) { if ((await b.ev('OPT.perf | 0')) === 1) break; await b.ev("(() => { optSet('perf', 1); return true; })()"); await sleep(250); } }
    const before1 = await b.ev(ST); await b.navigate(url(), 60000); await waitReady(b); await sleep(600); const after1 = await b.ev(ST);
    out.tierSwitch = { sequence: seq, persistLow: { beforeReload: before0, afterReload: after0, persisted: before0.perf === 0 && after0.perf === 0 }, persistMid: { beforeReload: before1, afterReload: after1, persisted: before1.perf === 1 && after1.perf === 1 } };
    console.log('tier switch seq:', seq.map((s) => `${s.step}=>perf ${s.perf}, saved ${s.savedPerf}, useH ${s.useH}`).join(' | '));
    console.log('persist low:', before0.perf, '->', after0.perf, '| persist mid:', before1.perf, '->', after1.perf);
    // ---- B) 设置内 gl 开关 ----
    const g0 = await b.ev(ST);
    await b.ev("(() => { optSet('gl', 1); return true; })()"); await sleep(600); const g1 = await b.ev(ST);
    await b.ev("(() => { optSet('gl', 1); return true; })()"); await sleep(800); const g2 = await b.ev(ST);
    out.glToggle = { before: g0, afterOff: g1, afterOn: g2 };
    console.log('gl toggle: RENDER_GL', g0.renderGL, '->', g1.renderGL, '->', g2.renderGL);
  } finally { await b.close(); }
}

// ---- C) WebGL 不可用注入 → 自动回退 2D ----
{
  const KILL = `(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...a) { if (/webgl/i.test(String(type))) return null; return orig.call(this, type, ...a); }; window.__WEBGL_KILLED__ = true; })();`;
  const b = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  const errs = [];
  try {
    await b.setViewport(W, H, 1);
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: KILL });
    await b.send('Runtime.enable'); await b.send('Log.enable');
    b.on('Runtime.exceptionThrown', (p) => errs.push({ kind: 'js-exception', text: String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').slice(0, 240) }));
    b.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errs.push({ kind: 'console.error', text: (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 240) }); });
    await b.navigate(url('auto=1&wave=7&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0'), 60000);
    await waitReady(b);
    await sleep(1200);
    const s1 = await b.ev(`(() => { try { return { renderGL: RENDER_GL, glPresent: !!(typeof GL !== 'undefined' && GL), mode: S.mode, wave: S.wave, t: +S.t.toFixed(2), enemies: enemies.length, cvW: cv.width, cvH: cv.height, killed: !!window.__WEBGL_KILLED__, webglProbe: (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch(e) { return 'err'; } })() }; } catch (e) { return { error: String(e) }; } })()`);
    await sleep(1500);
    const s2 = await b.ev(`(() => { try { return { t: +S.t.toFixed(2), mode: S.mode, enemies: enemies.length }; } catch (e) { return { error: String(e) }; } })()`);
    const shot = await b.send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync(path.join(GD, 'fallback_webgl_unavailable.png'), Buffer.from(shot.data, 'base64'));
    out.webglUnavailable = { s1, s2, timeAdvanced: s2.t > s1.t, jsErrors: errs.filter((e) => e.kind === 'js-exception' || e.kind === 'console.error'), allErrCount: errs.length, screenshot: 'shots/v43_p1b/gate6/fallback_webgl_unavailable.png' };
    console.log('webgl-unavailable:', JSON.stringify(s1), 'later', JSON.stringify(s2), 'errs', errs.length);
  } finally { await b.close(); }
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log('wrote', OUT);
