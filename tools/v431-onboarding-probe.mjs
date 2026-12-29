#!/usr/bin/env node
/*
 * TINCAN v43.1 新手引导 / 首次选卡教练 独立交互验收探针（针眼）
 * ------------------------------------------------------------------
 * 只读候选 HTML，通过真实 CDP 输入事件（键鼠 / 触控）驱动 Canvas 界面；
 * 仅在 reports/v431/onboarding/ 写 JSON / Markdown / PNG 证据。
 *
 * 用法：
 *   node tools/v431-onboarding-probe.mjs --file=index.v43.1.html \
 *     --label=baseline --out-dir=reports/v431/onboarding
 *   node tools/v431-onboarding-probe.mjs --file=index.v43.1.html \
 *     --expect-sha256=<明确快照哈希> --label=<快照名>
 *
 * 退出码：0 = P0 全过且哈希稳定；1 = 有 FAIL；2 = 运行中候选被改写或哈希与预期不符（结论无效）。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launchBrowser, sleep } from './cdp-lite.mjs';

const TOOL_VERSION = '1.0.0';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = {};
for (const a of process.argv.slice(2)) {
  if (!a.startsWith('--')) continue;
  const s = a.slice(2);
  const i = s.indexOf('=');
  if (i >= 0) argv[s.slice(0, i)] = s.slice(i + 1);
  else argv[s] = true;
}
const FILE_REL = argv.file || 'index.v43.1.html';
const FILE_ABS = path.resolve(ROOT, FILE_REL);
const OUT_DIR = path.resolve(ROOT, argv['out-dir'] || 'reports/v431/onboarding');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');
const LABEL = String(argv.label || 'baseline').replace(/[^0-9A-Za-z._-]+/g, '-').slice(0, 64) || 'baseline';
if (!fs.existsSync(FILE_ABS)) {
  console.error('候选文件不存在: ' + FILE_ABS);
  process.exit(2);
}
fs.mkdirSync(SHOT_DIR, { recursive: true });

const sha256File = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
// Pin the bytes this run actually loads. The snapshot is served over a tiny
// loopback HTTP root under /__frozen__/ so relative vendor/ assets still resolve
// when testing an isolated frozen copy (e.g. candidates/v431/B1.html).
const snapshotBytes = fs.readFileSync(FILE_ABS);
const shaBefore = crypto.createHash('sha256').update(snapshotBytes).digest('hex');
const SHORT_SHA = shaBefore.slice(0, 8);
const EXPECT_SHA = String(argv['expect-sha256'] || '').toLowerCase();
const startedAt = new Date().toISOString();
const runStartMs = Date.now();
const hashTimeline = [{ at: new Date().toISOString(), sha256: shaBefore }];
const sourceText = fs.readFileSync(FILE_ABS, 'utf8');
let gitHead = null;
try { gitHead = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch {}
const SNAP_ROUTE = '/__frozen__/' + encodeURI(path.basename(FILE_ABS));
let fileUrl = '';
let staticServer = null;
const MIME = { '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
async function startStaticServer() {
  staticServer = http.createServer((req, res) => {
    try {
      const u = new URL(req.url, 'http://127.0.0.1');
      let pathname = decodeURIComponent(u.pathname);
      if (pathname === SNAP_ROUTE) {
        res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store', 'Content-Length': snapshotBytes.length });
        return res.end(req.method === 'HEAD' ? undefined : snapshotBytes);
      }
      let rel = pathname.startsWith('/__frozen__/') ? pathname.slice('/__frozen__/'.length) : pathname.replace(/^\/+/, '');
      const target = path.resolve(ROOT, rel);
      if ((target !== ROOT && !target.startsWith(ROOT + path.sep)) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end('not found');
      }
      const body = fs.readFileSync(target);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Length': body.length });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(String(e));
    }
  });
  await new Promise((resolve, reject) => { staticServer.once('error', reject); staticServer.listen(0, '127.0.0.1', resolve); });
  const port = staticServer.address().port;
  fileUrl = `http://127.0.0.1:${port}${SNAP_ROUTE}`;
}
await startStaticServer();
const BASE_QUERY = 'gl=0&qlt=1';
const urlFor = (extra = '') => fileUrl + '?' + BASE_QUERY + (extra ? '&' + extra : '');
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

const checks = [];
const screenshots = [];
const rawScenarios = {};
let chromeVersion = null;
const note = (msg) => console.log(`[onboarding-probe ${SHORT_SHA}] ${msg}`);
function addCheck(o) {
  const status = o.status || (o.pass ? 'PASS' : 'FAIL');
  const rec = {
    id: o.id,
    group: o.group,
    title: o.title,
    status,
    candidateSha256: shaBefore,
    ...(o.details !== undefined ? { details: o.details } : {}),
    evidence: o.evidence || [],
    at: new Date().toISOString(),
  };
  checks.push(rec);
  const hint = rec.details && typeof rec.details === 'object' ? JSON.stringify(rec.details).slice(0, 260) : '';
  console.log(`  [${status}] ${o.id} — ${o.title}${status === 'FAIL' || status === 'WARN' ? ' | ' + hint : ''}`);
  return rec;
}

/* ----------------------------------------------------------------------------
 * document-start page instrumentation: capture actual canvas text / stroke paths /
 * screenshot verification. Never changes game state or draw calls.
 * ------------------------------------------------------------------------- */
const INJECT = `(() => {
  if (window.__ONB__) return;
  // Keep the acceptance run isolated from any previously installed service worker.
  try { if (window.ServiceWorkerContainer) ServiceWorkerContainer.prototype.register = function(){ return Promise.reject(new Error('service worker disabled by onboarding probe')); }; } catch (e) {}
  const ONB = window.__ONB__ = { texts: [], strokes: [], rectStrokes: [], seq: 0, capture: true };
  ONB.clear = function(){ ONB.texts.length = 0; ONB.strokes.length = 0; ONB.rectStrokes.length = 0; ONB.seq = 0; };
  try {
    const CP = CanvasRenderingContext2D.prototype;
    const origFillText = CP.fillText;
    CP.fillText = function(text, x, y, maxWidth) {
      try {
        if (ONB.capture) {
          const m = this.measureText(String(text));
          ONB.texts.push({ text: String(text), x, y, width: m.width, font: this.font, align: this.textAlign,
            baseline: this.textBaseline, alpha: this.globalAlpha, style: typeof this.fillStyle === 'string' ? this.fillStyle : String(this.fillStyle), seq: ONB.seq++ });
        }
      } catch (e) {}
      return arguments.length >= 4 ? origFillText.call(this, text, x, y, maxWidth) : origFillText.call(this, text, x, y);
    };
    const pathPts = new WeakMap();
    const origBegin = CP.beginPath;
    CP.beginPath = function() { pathPts.set(this, []); return origBegin.apply(this, arguments); };
    const origMove = CP.moveTo;
    CP.moveTo = function(x, y) { const p = pathPts.get(this); if (p) p.push([x, y]); return origMove.apply(this, arguments); };
    const origLine = CP.lineTo;
    CP.lineTo = function(x, y) { const p = pathPts.get(this); if (p) p.push([x, y]); return origLine.apply(this, arguments); };
    const origStroke = CP.stroke;
    CP.stroke = function() {
      try {
        if (ONB.capture) {
          const p = pathPts.get(this);
          if (p && p.length) {
            const tr = this.getTransform();
            ONB.strokes.push({ pts: p.map(q => [q[0], q[1]]), style: typeof this.strokeStyle === 'string' ? this.strokeStyle : String(this.strokeStyle),
              lineWidth: this.lineWidth, alpha: this.globalAlpha, ctm: [tr.a, tr.b, tr.c, tr.d, tr.e, tr.f], seq: ONB.seq++ });
          }
        }
      } catch (e) {}
      return origStroke.apply(this, arguments);
    };
    const origStrokeRect = CP.strokeRect;
    CP.strokeRect = function(x, y, w, h) {
      try {
        if (ONB.capture) {
          const tr = this.getTransform();
          ONB.rectStrokes.push({ x, y, w, h, style: typeof this.strokeStyle === 'string' ? this.strokeStyle : String(this.strokeStyle),
            lineWidth: this.lineWidth, alpha: this.globalAlpha, ctm: [tr.a, tr.b, tr.c, tr.d, tr.e, tr.f], seq: ONB.seq++ });
        }
      } catch (e) {}
      return origStrokeRect.apply(this, arguments);
    };
    window.__onbSetHidden = function(hidden) {
      if (!window.__onbHiddenPatched) {
        try {
          const proto = Document.prototype;
          const d = Object.getOwnPropertyDescriptor(proto, 'hidden');
          if (d && d.configurable) Object.defineProperty(proto, 'hidden', { configurable: true, enumerable: d.enumerable, get() { return !!window.__onbSimHidden; } });
          window.__onbHiddenPatched = true;
        } catch (e) { window.__onbHiddenPatchError = String(e); }
      }
      window.__onbSimHidden = !!hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      return { hidden: document.hidden, patched: !!window.__onbHiddenPatched, error: window.__onbHiddenPatchError || null };
    };
  } catch (e) { ONB.error = String(e); }
})();`;

/* ----------------------------------------------------------------------------
 * CDP helpers
 * ------------------------------------------------------------------------- */
async function openBrowser(profile) {
  const b = await launchBrowser({ headed: false, width: profile.width, height: profile.height, dsf: profile.dpr });
  if (!chromeVersion && b.version?.Browser) chromeVersion = String(b.version.Browser);
  const errs = b.__errs = [];
  b.on('Runtime.exceptionThrown', (p) => errs.push({ kind: 'js-exception', text: String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').slice(0, 500) }));
  b.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errs.push({ kind: 'console.error', text: (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 500) }); });
  await b.send('Emulation.setDeviceMetricsOverride', {
    width: profile.width, height: profile.height, deviceScaleFactor: profile.dpr, mobile: !!profile.mobile,
    screenWidth: profile.width, screenHeight: profile.height, positionX: 0, positionY: 0,
  });
  if (profile.touch) await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (profile.mobile) await b.send('Emulation.setUserAgentOverride', { userAgent: MOBILE_UA, platform: 'iPhone' });
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: INJECT });
  b.profile = profile;
  return b;
}

async function waitReady(b, timeoutMs = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const ok = await b.ev(`(() => { try { return document.readyState === 'complete' && typeof S === 'object' && !!S && typeof draw === 'function' && !!window.__ONB__; } catch (e) { return false; } })()`);
    if (ok) return;
    await sleep(80);
  }
  throw new Error('页面未就绪（S/draw/__ONB__ 缺失或加载超时）');
}

async function navigate(b, url, waitMs = 160) {
  const loaded = b.once('Page.loadEventFired', 30000);
  await b.send('Page.navigate', { url });
  await loaded;
  await waitReady(b);
  await sleep(waitMs);
}
async function reload(b, waitMs = 160) {
  await sleep(40);
  const loaded = b.once('Page.loadEventFired', 30000);
  await b.send('Page.reload', { ignoreCache: true });
  await loaded;
  await waitReady(b);
  await sleep(waitMs);
}

async function prepareStorageAndNavigate(b, url, entries = {}) {
  // The old document registers pagehide/beforeunload -> saveRun(). Neutralise both
  // and clear in the same synchronous turn so a reset really starts from a clean profile.
  const canStore = await b.ev(`(() => { try { localStorage.getItem('__onb_probe__'); return location.protocol === 'http:' || location.protocol === 'file:'; } catch (e) { return false; } })()`);
  if (!canStore) {
    // about:blank has an opaque origin: first enter the real page, then reset + reload it.
    await navigate(b, url);
  }
  await b.ev(`(() => {
    try { S.mode = 'title'; } catch (e) {}
    try { saveRun = function(){}; } catch (e) {}
    const entries = ${JSON.stringify(entries)};
    localStorage.clear();
    for (const k of Object.keys(entries)) localStorage.setItem(k, entries[k]);
    return Object.keys(entries);
  })()`);
  if (!canStore) await reload(b); else await navigate(b, url);
}
async function clearAndLoad(b, extraQuery = '') {
  await prepareStorageAndNavigate(b, urlFor(extraQuery), {});
}

const SNAP_EXPR = `(() => { try {
  const gl = (typeof GL !== 'undefined') ? GL : null;
  const r = cv.getBoundingClientRect();
  return {
    vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio, cvW: cv.width, cvH: cv.height,
    cvCss: { x: r.x, y: r.y, w: r.width, h: r.height },
    W, H, T, K, COS_T, tf: uiTf(), portrait: !!PORTRAIT, glMode: !!RENDER_GL,
    coarse: matchMedia('(pointer: coarse)').matches, touchPoints: navigator.maxTouchPoints || 0,
    touchMode: !!touchMode, recentInput: (typeof recentInput !== 'undefined' ? recentInput : null),
    paused: !!paused, settingsFromMenu: !!settingsFromMenu,
    replayFlag: (typeof REPLAY_TUT !== 'undefined' ? !!REPLAY_TUT : null),
    resumeTutorialOnReturn: (typeof resumeTutorialOnReturn !== 'undefined' ? !!resumeTutorialOnReturn : null),
    tutorialStep: (typeof tutorialStep !== 'undefined' ? tutorialStep : null),
    TUT: (typeof TUT !== 'undefined' ? { active: !!TUT.active, replay: !!TUT.replay, step: TUT.step } : null),
    S: { mode: S.mode, wave: S.wave, score: S.score, best: S.best, lives: S.lives, runPicks: S.runPicks, runPickShown: S.runPickShown,
      pins: (S.pins || []).slice(), sel: S.sel, startWave: S.startWave, theme: S.theme },
    P: { x: +P.x.toFixed(3), y: +P.y.toFixed(3), hp: P.hp, maxhp: P.maxhp, cd: P.cd, inv: P.inv, shots: P.shots, rate: P.rate },
    taken: Object.assign({}, taken), cards: (cards || []).map(c => c.id || ''),
    enemies: enemies.length, spawnQ: spawnQ.length, spawnLater: (typeof spawnLater !== 'undefined' ? spawnLater.length : null),
    bullets: bullets.length, friendlyBullets: bullets.filter(b => b.friendly).length,
    keys: Object.keys(keys || {}).filter(k => keys[k]), mouseDown: !!mouse.down,
    OPT: { tutorialDone: OPT.tutorialDone, tutorial: OPT.tutorial ? JSON.parse(JSON.stringify(OPT.tutorial)) : null,
      diff: OPT.diff, vol: OPT.vol, music: OPT.music, shake: OPT.shake, crt: OPT.crt, sticks: OPT.sticks, assist: OPT.assist,
      ui: OPT.ui, zoom: OPT.zoom, warm: OPT.warm, themeAmt: OPT.themeAmt, tilt: OPT.tilt, yaw: OPT.yaw, perf: OPT.perf,
      load: JSON.parse(JSON.stringify(OPT.load)), col: JSON.parse(JSON.stringify(OPT.col)) },
    storage: { opt: localStorage.getItem('tincan.opt'), run: localStorage.getItem('tincan.run'), best: localStorage.getItem('tincan.best'), pins: localStorage.getItem('tincan.pins') },
    optKeys: Object.keys(OPT), sKeys: Object.keys(S), hasGL: !!gl
  };
} catch (e) { return { error: String(e && e.stack || e) }; } })()`;
async function snap(b) {
  const s = await b.ev(SNAP_EXPR);
  if (!s || s.error) throw new Error('snapshot失败: ' + (s && s.error || JSON.stringify(s)));
  return s;
}

async function captureFrame(b, waitMs = 100) {
  await b.ev(`__ONB__.clear()`);
  const t0 = Date.now();
  let raw = { texts: [], strokes: [], rectStrokes: [], error: null };
  // At 844x390@2x one frame can take longer than a short fixed sleep. Wait until at
  // least one fresh draw has been recorded, then honour the requested settle time.
  while (Date.now() - t0 < 1500) {
    await sleep(30);
    raw = await b.ev(`({ texts: __ONB__.texts.slice(), strokes: __ONB__.strokes.slice(), rectStrokes: __ONB__.rectStrokes.slice(), error: __ONB__.error || null })`);
    if (raw.texts.length > 0) break;
  }
  const spent = Date.now() - t0;
  if (spent < waitMs) await sleep(waitMs - spent);
  if (raw.texts.length === 0) raw = await b.ev(`({ texts: __ONB__.texts.slice(), strokes: __ONB__.strokes.slice(), rectStrokes: __ONB__.rectStrokes.slice(), error: __ONB__.error || null })`);
  const lastByText = new Map();
  for (const t of raw.texts) lastByText.set(t.text, t);
  return { raw, texts: [...lastByText.values()], strings: [...lastByText.keys()] };
}

async function shot(b, name, meta = {}) {
  const r = await b.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const file = path.join(SHOT_DIR, `${LABEL}_${SHORT_SHA}_${name}.png`);
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  screenshots.push({ name, path: rel, bytes: fs.statSync(file).size, ...meta });
  return rel;
}

async function getRect(b, expr) {
  const r = await b.ev(`(() => { try { const r = (${expr}); return r && typeof r === 'object' ? { x: r.x, y: r.y, w: r.w, h: r.h } : { error: 'not-object' }; } catch (e) { return { error: String(e) }; } })()`);
  if (!r || r.error) throw new Error(`rect表达式失败 ${expr}: ${r && r.error}`);
  return r;
}
async function uiToClient(b, p) {
  const cp = await b.ev(`(() => { const r = cv.getBoundingClientRect(), tf = uiTf(); const dx = ${Number(p.x)} * tf[0] + tf[4], dy = ${Number(p.y)} * tf[3] + tf[5]; return { x: r.left + dx / cv.width * r.width, y: r.top + dy / cv.height * r.height }; })()`);
  return { x: +cp.x.toFixed(2), y: +cp.y.toFixed(2) };
}
async function clientOfRect(b, expr) {
  const r = await getRect(b, expr);
  return { rect: r, client: await uiToClient(b, { x: r.x + r.w / 2, y: r.y + r.h / 2 }) };
}
async function mouseClick(b, x, y, holdMs = 35) {
  await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
  await sleep(18);
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(holdMs);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(45);
}
async function mouseMoveTo(b, x, y) {
  await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
  await sleep(35);
}
async function touchTap(b, x, y, id = 1) {
  await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id, radiusX: 4, radiusY: 4, force: 1 }] });
  await sleep(32);
  await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(45);
}
async function keyDownUp(b, code, key, vk, holdMs = 120) {
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await sleep(holdMs);
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await sleep(45);
}
async function clickUI(b, expr, touch) {
  const c = await clientOfRect(b, expr);
  if (touch) await touchTap(b, c.client.x, c.client.y);
  else {
    // Hovering a UI rect is intentional: it exercises the same hover+hit-test path a player gets.
    await mouseMoveTo(b, c.client.x, c.client.y);
    await mouseClick(b, c.client.x, c.client.y);
  }
  return c;
}
async function tapPoint(b, ui, touch) {
  const c = await uiToClient(b, ui);
  if (touch) await touchTap(b, c.x, c.y); else await mouseClick(b, c.x, c.y);
  return c;
}

/* ----------------------------------------------------------------------------
 * Analysis helpers
 * ------------------------------------------------------------------------- */
const uniq = (arr) => [...new Set(arr)];
const hasAny = (strings, arr) => arr.some((s) => strings.includes(s));
const someIncludes = (strings, needle) => strings.some((s) => s.includes(needle));
const BANNED = ['五选一', '半血'];
function compareOptExceptReplay(a, b, ignoreSeen = true) {
  const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(b));
  if (A.tutorial) delete A.tutorial.replayCount;
  if (B.tutorial) delete B.tutorial.replayCount;
  if (ignoreSeen && A.tutorial) delete A.tutorial.seen;
  if (ignoreSeen && B.tutorial) delete B.tutorial.seen;
  return JSON.stringify(A) === JSON.stringify(B) ? null : { before: A, after: B };
}
function parseSavedOpt(s) { try { return JSON.parse(s.storage.opt); } catch { return null; } }
function parseSavedRun(s) { try { return JSON.parse(s.storage.run); } catch { return null; } }
function layoutMetrics(s, texts, panel, buttons, opts = {}) {
  const W = s.W, H = s.H, tf = s.tf;
  const cssScaleX = tf[0] * s.cvCss.w / s.cvW, cssScaleY = tf[3] * s.cvCss.h / s.cvH;
  const inside = (r) => r.x >= -0.51 && r.y >= -0.51 && r.x + r.w <= W + 0.51 && r.y + r.h <= H + 0.51;
  const byText = new Map(texts.map((t) => [t.text, t]));
  const bOut = {};
  const issues = [];
  for (const [k, r] of Object.entries(buttons)) {
    const insideUI = inside(r);
    const cssW = +(r.w * cssScaleX).toFixed(2), cssH = +(r.h * cssScaleY).toFixed(2);
    let label = null, labelFits = null, labelBox = null;
    if (opts.labels && opts.labels[k]) {
      label = opts.labels[k];
      const t = byText.get(label);
      if (!t) { labelFits = false; issues.push(`button:${k}:missing-label:${label}`); }
      else {
        const px = parseFloat((/([0-9.]+)px/.exec(t.font) || [0, '0'])[1]);
        let x0 = t.x, x1 = t.x + t.width;
        if (t.align === 'center') { x0 = t.x - t.width / 2; x1 = t.x + t.width / 2; }
        else if (t.align === 'right' || t.align === 'end') { x0 = t.x - t.width; x1 = t.x; }
        const y0 = t.y - px * 0.86, y1 = t.y + px * 0.25;
        labelBox = { x0: +x0.toFixed(2), x1: +x1.toFixed(2), y0: +y0.toFixed(2), y1: +y1.toFixed(2), fontPx: px, width: +t.width.toFixed(2) };
        labelFits = x0 >= r.x - 1.5 && x1 <= r.x + r.w + 1.5 && y0 >= r.y - 1.5 && y1 <= r.y + r.h + 1.5;
        if (!labelFits) issues.push(`button:${k}:label-overflow:${label}`);
      }
    }
    if (!insideUI) issues.push(`button:${k}:outside-ui`);
    bOut[k] = { rect: r, css: { w: cssW, h: cssH }, insideUI, label, labelFits, labelBox };
  }
  let pOut = null;
  if (panel) {
    const insidePanel = inside(panel);
    const lines = [];
    for (const expected of (opts.lines || [])) {
      const t = byText.get(expected);
      if (!t) { issues.push('panel:missing-line:' + expected.slice(0, 28)); lines.push({ expected, missing: true }); continue; }
      const px = parseFloat((/([0-9.]+)px/.exec(t.font) || [0, '0'])[1]);
      let x0 = t.x, x1 = t.x + t.width;
      if (t.align === 'center') { x0 = t.x - t.width / 2; x1 = t.x + t.width / 2; }
      else if (t.align === 'right' || t.align === 'end') { x0 = t.x - t.width; x1 = t.x; }
      const y0 = t.y - px * 0.86, y1 = t.y + px * 0.25;
      const fitsPanel = x0 >= panel.x - 1 && x1 <= panel.x + panel.w + 1 && y0 >= panel.y - 1 && y1 <= panel.y + panel.h + 1;
      if (!fitsPanel) issues.push('panel:line-outside:' + expected.slice(0, 24));
      lines.push({ expected, x0: +x0.toFixed(2), x1: +x1.toFixed(2), y0: +y0.toFixed(2), y1: +y1.toFixed(2), width: +t.width.toFixed(2), fontPx: px, fitsPanel });
    }
    // Coach text must not collide with its own buttons.
    if (!opts.noButtonOverlap) {
      const btnTop = Math.min(...Object.values(buttons).map((r) => r.y));
      for (const ln of lines) if (!ln.missing && ln.y1 > btnTop + 0.5) issues.push('panel:line-overlaps-buttons:' + ln.expected.slice(0, 16));
    }
    if (!insidePanel) issues.push('panel:outside-ui');
    pOut = { rect: panel, insideUI: insidePanel, lines };
  }
  const targetSizes = Object.fromEntries(Object.entries(bOut).map(([k, v]) => [k, { w: v.css.w, h: v.css.h }]));
  const minCssDim = Math.min(...Object.values(targetSizes).flatMap((v) => [v.w, v.h]));
  return { W, H, cvW: s.cvW, cvH: s.cvH, tf: tf.map((x) => +x.toFixed(4)), cssScale: [+cssScaleX.toFixed(4), +cssScaleY.toFixed(4)], panel: pOut, buttons: bOut, targetSizes, minCssDim: +minCssDim.toFixed(2), p1Targets44: Object.values(targetSizes).every((v) => v.w >= 44 && v.h >= 44), issues };
}
function textsContainAll(strings, expected) {
  const missing = expected.filter((s) => !strings.includes(s));
  return { ok: missing.length === 0, missing };
}
function bannedHits(strings) {
  const hits = [];
  for (const w of BANNED) for (const s of strings) if (s.includes(w)) hits.push({ word: w, text: s });
  return hits;
}

/* ----------------------------------------------------------------------------
 * Scenarios
 * ------------------------------------------------------------------------- */
async function scenario(name, group, fn) {
  note(`scenario: ${name}`);
  hashTimeline.push({ at: new Date().toISOString(), sha256: sha256File(FILE_ABS) });
  let b = null;
  try {
    const profile = fn.profile;
    b = await openBrowser(profile);
    const result = await fn(b);
    rawScenarios[name] = result || { ok: true };
  } catch (e) {
    rawScenarios[name] = { error: String(e && e.stack || e) };
    addCheck({ id: `scenario-error:${name}`, group, title: `场景 ${name} 未完整执行`, status: 'FAIL', details: { error: String(e && e.stack || e).slice(0, 1200), errors: b?.__errs?.slice(0, 8) || [] } });
  } finally {
    if (b) { try { await b.close(); } catch {} }
  }
  hashTimeline.push({ at: new Date().toISOString(), sha256: sha256File(FILE_ABS) });
}

const DESKTOP = { name: 'desktop-1280x720@1x', width: 1280, height: 720, dpr: 1, mobile: false, touch: false };
const MOBILE1 = { name: 'mobile-844x390@1x-touch', width: 844, height: 390, dpr: 1, mobile: true, touch: true };
const MOBILE2 = { name: 'mobile-844x390@2x-touch', width: 844, height: 390, dpr: 2, mobile: true, touch: true };

async function startFreshDesktopByClick(b, group = 'lifecycle') {
  await clearAndLoad(b);
  const title = await snap(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(120);
  const s = await snap(b);
  return { title, s };
}
async function clearFirstWaveToCards(b) {
  return b.ev(`(() => { try { spawnQ.length = 0; enemies.length = 0; spawnLater.length = 0; checkWave(); return { mode: S.mode, cards: cards.map(c => c.id), runPicks: S.runPicks, runPickShown: S.runPickShown, tut: { active: TUT.active, step: TUT.step }, tutorialStep }; } catch (e) { return { error: String(e && e.stack || e) }; } })()`);
}
async function currentCardCenterExpr(i, hover = false) {
  // Hovered card lifts by 4px, clickCard/cardClickDy use the same animated geometry.
  return `(() => { const r = cardRect(${i}), a = cardAnim(${i}); return { x: r.x, y: r.y + a.shift${hover ? ' - 4' : ''}, w: r.w, h: r.h }; })()`;
}

/* ---------- 1. Fresh lifecycle + input copy + completion ---------- */
async function scenarioLifecycleDesktop(b) {
  const g = 'lifecycle';
  // Fresh title: replay is not offered before tutorialDone.
  await clearAndLoad(b);
  let s0 = await snap(b);
  addCheck({
    id: 'TUT01-fresh-title-schema', group: g, title: '全新档标题态：v2 tutorial 初始状态 + 未完成不出现重看入口',
    pass: !!s0.OPT.tutorial && s0.OPT.tutorial.version === 2 && s0.OPT.tutorial.done === false && s0.OPT.tutorial.skipped === false &&
      s0.OPT.tutorial.step === 0 && s0.OPT.tutorial.input === 'auto' && s0.OPT.tutorial.replayCount === 0 && s0.OPT.tutorialDone === false &&
      s0.S.mode === 'title' && s0.storage.run === null && s0.storage.opt === null,
    details: { tutorial: s0.OPT.tutorial, tutorialDone: s0.OPT.tutorialDone, mode: s0.S.mode, storage: s0.storage },
  });
  await clickUI(b, 'titleBtns().opt', false);
  await sleep(100);
  const freshActs = await b.ev(`(() => { try { return { paused, settingsFromMenu, acts: pauseLayout().acts.map(a => a.id) }; } catch (e) { return { error: String(e) }; } })()`);
  addCheck({
    id: 'TUT01-replay-entry-gated', group: g, title: '未完成存档的设置页不显示/不允许重看入口',
    pass: Array.isArray(freshActs.acts) && !freshActs.acts.includes('replay') && freshActs.paused === true,
    details: freshActs,
  });
  if (freshActs.paused) await clickUI(b, `pauseLayout().acts.find(a => a.id === 'back')`, false);
  await sleep(80);

  // Actual click "开始战斗".
  await clickUI(b, 'titleBtns().start', false);
  await sleep(120);
  const s = await snap(b);
  const frame0 = await captureFrame(b, 90);
  const tA = (await snap(b)).S && await b.ev('S.t');
  await sleep(420);
  const liveA = await snap(b);
  const tDelta = +(liveA.S ? await b.ev('S.t') - tA : 0).toFixed(3);
  addCheck({
    id: 'TUT03-fresh-start-nonblocking', group: g, title: '新装开始 W1：TUT step0 激活、S.mode=play、不冻结（S.t 继续走）',
    pass: !!s.TUT && s.TUT.active === true && s.TUT.step === 0 && s.TUT.replay === false && s.tutorialStep === -1 && s.paused === false && s.S.mode === 'play' && s.S.wave === 1 && tDelta > 0.08,
    details: { TUT: s.TUT, tutorialStep: s.tutorialStep, paused: s.paused, mode: s.S.mode, wave: s.S.wave, tDelta, tutorial: s.OPT.tutorial, storedRun: parseSavedRun(s)?.tutState },
    evidence: [await shot(b, 'desktop_step0_capture', { viewport: b.profile.name, tutorialStep: 0 }), frame0.strings],
  });
  const saved0 = parseSavedRun(s);
  addCheck({
    id: 'TUT01-run-save-v2-step0', group: g, title: '新装 W1 存盘：tincan.run v2 + tutState active step0 + OPT.step0/done=false',
    pass: saved0 && saved0.v === 2 && saved0.tutState && saved0.tutState.version === 2 && saved0.tutState.active === true && saved0.tutState.step === 0 && s.OPT.tutorialDone === false && s.OPT.tutorial.step === 0 && saved0.tut === 0,
    details: { runV: saved0?.v, tutState: saved0?.tutState, runTut: saved0?.tut, optStep: s.OPT.tutorial?.step, alias: s.OPT.tutorialDone },
  });

  // Non-blocking input: hold W and fire with mouse outside the coach.
  const beforeMove = await snap(b);
  await keyDownUp(b, 'KeyW', 'w', 87, 260);
  const afterMove = await snap(b);
  const moved = Math.hypot(afterMove.P.x - beforeMove.P.x, afterMove.P.y - beforeMove.P.y);
  const aim = await uiToClient(b, { x: s.W * 0.5, y: s.H * 0.70 });
  await mouseMoveTo(b, aim.x, aim.y);
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: aim.x, y: aim.y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(230);
  const firing = await snap(b);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: aim.x, y: aim.y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(50);
  addCheck({
    id: 'TUT03-step0-input-not-blocked', group: g, title: '引导 step0 期间 WASD 可移动、鼠标按住可开火（无输入抢占）',
    pass: moved > 2 && (firing.mouseDown === true || firing.friendlyBullets > 0) && firing.TUT.active === true && firing.TUT.step === 0 && firing.paused === false,
    details: { moved: +moved.toFixed(2), posBefore: { x: beforeMove.P.x, y: beforeMove.P.y }, posAfter: { x: afterMove.P.x, y: afterMove.P.y }, mouseDownDuringHold: firing.mouseDown, friendlyBulletsDuringHold: firing.friendlyBullets, keysAfter: afterMove.keys },
  });

  // TUT-02: keyboard/mouse copy on fresh desktop.
  const kbExpected = ['WASD 移动 · 鼠标瞄准 · 按住左键开火', '切换为触屏说明'];
  const kbBadTouch = ['左半屏拖动移动 · 右半屏按住拖动瞄准并开火'];
  const kbTxt = frame0.strings;
  addCheck({
    id: 'TUT02-desktop-kb-default', group: 'copy', title: '键鼠首进 step0：只突出键鼠主文案 + 提供切换触屏按钮',
    pass: textsContainAll(kbTxt, kbExpected).ok && !hasAny(kbTxt, kbBadTouch) && bannedHits(kbTxt).length === 0,
    details: { missing: textsContainAll(kbTxt, kbExpected).missing, hasTouchMain: hasAny(kbTxt, kbBadTouch), banned: bannedHits(kbTxt), recentInput: frame0 ? (await snap(b)).recentInput : null },
    evidence: [frame0.strings.filter((x) => /WASD|触屏|切换|左半屏|右键|鼠标/.test(x))],
  });

  // Recent pointerType=input source: real touch then real key then mouse. Must switch without persisting auto.
  const free = await uiToClient(b, { x: s.W * 0.24, y: s.H * 0.70 });
  await touchTap(b, free.x, free.y, 9);
  await sleep(70);
  const sTouchRecent = await snap(b);
  const frameTouchRecent = await captureFrame(b, 80);
  await keyDownUp(b, 'KeyW', 'w', 87, 60);
  await sleep(70);
  const sKbRecent = await snap(b);
  const frameKbRecent = await captureFrame(b, 80);
  const touchLine = '左半屏拖动移动 · 右半屏按住拖动瞄准并开火';
  const kbLine = 'WASD 移动 · 鼠标瞄准 · 按住左键开火';
  addCheck({
    id: 'TUT02-recent-input-switches-copy', group: 'copy', title: '最近输入源优先于默认：真实 touch → 触屏文案；随后键盘 → 键鼠文案；不写死 auto 探测',
    pass: sTouchRecent.recentInput === 'touch' && frameTouchRecent.strings.includes(touchLine) && !frameTouchRecent.strings.includes(kbLine) &&
      sKbRecent.recentInput === 'kb' && frameKbRecent.strings.includes(kbLine) && !frameKbRecent.strings.includes(touchLine) &&
      sKbRecent.OPT.tutorial.input === 'auto' && frameTouchRecent.strings.includes('切换为键鼠说明'),
    details: { afterTouch: { recentInput: sTouchRecent.recentInput, inputPref: sTouchRecent.OPT.tutorial.input, hasTouch: frameTouchRecent.strings.includes(touchLine), hasKb: frameTouchRecent.strings.includes(kbLine) }, afterKey: { recentInput: sKbRecent.recentInput, inputPref: sKbRecent.OPT.tutorial.input, hasKb: frameKbRecent.strings.includes(kbLine), hasTouch: frameKbRecent.strings.includes(touchLine) } },
  });

  // Manual switch persists across reload, and overrides recent input.
  await clickUI(b, 'tutPlayButtons().input', false);
  await sleep(90);
  const manualTouch = await snap(b);
  const fManualTouch = await captureFrame(b, 80);
  await keyDownUp(b, 'KeyW', 'w', 87, 50);
  await sleep(70);
  const fManualTouchAfterKey = await captureFrame(b, 80);
  await reload(b);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(120);
  const sAfterReloadTouch = await snap(b);
  const fAfterReloadTouch = await captureFrame(b, 90);
  const manualStep0 = { input: manualTouch.OPT.tutorial.input, storedInput: parseSavedOpt(manualTouch)?.tutorial?.input, hasTouch: fManualTouch.strings.includes(touchLine), hasKb: fManualTouch.strings.includes(kbLine), afterKeyHasTouch: fManualTouchAfterKey.strings.includes(touchLine), afterKeyRecent: (await snap(b)).recentInput };
  await clickUI(b, 'tutPlayButtons().input', false);
  await sleep(90);
  const manualKb = await snap(b);
  const fManualKb = await captureFrame(b, 80);
  await reload(b);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(120);
  const sAfterReloadKb = await snap(b);
  const fAfterReloadKb = await captureFrame(b, 90);
  addCheck({
    id: 'TUT02-manual-switch-persists', group: 'copy', title: '教练内手动切换设备文案：立即生效、覆盖最近输入、刷新继续后仍保留（触屏↔键鼠）',
    pass: manualStep0.input === 'touch' && manualStep0.storedInput === 'touch' && manualStep0.hasTouch && !manualStep0.hasKb && manualStep0.afterKeyHasTouch === true &&
      sAfterReloadTouch.TUT.active === true && sAfterReloadTouch.TUT.step === 0 && fAfterReloadTouch.strings.includes(touchLine) && !fAfterReloadTouch.strings.includes(kbLine) &&
      manualKb.OPT.tutorial.input === 'kb' && fManualKb.strings.includes(kbLine) && !fManualKb.strings.includes(touchLine) &&
      sAfterReloadKb.TUT.active === true && fAfterReloadKb.strings.includes(kbLine) && !fAfterReloadKb.strings.includes(touchLine) && parseSavedOpt(sAfterReloadKb)?.tutorial?.input === 'kb',
    details: { toTouch: manualStep0, afterReloadTouch: { active: sAfterReloadTouch.TUT.active, step: sAfterReloadTouch.TUT.step, inputPref: sAfterReloadTouch.OPT.tutorial.input, storedInput: parseSavedOpt(sAfterReloadTouch)?.tutorial?.input, hasTouch: fAfterReloadTouch.strings.includes(touchLine) }, toKb: { input: manualKb.OPT.tutorial.input, storedInput: parseSavedOpt(manualKb)?.tutorial?.input, hasKb: fManualKb.strings.includes(kbLine), hasTouch: fManualKb.strings.includes(touchLine) }, afterReloadKb: { active: sAfterReloadKb.TUT.active, inputPref: sAfterReloadKb.OPT.tutorial.input, storedInput: parseSavedOpt(sAfterReloadKb)?.tutorial?.input, hasKb: fAfterReloadKb.strings.includes(kbLine) } },
    evidence: [await shot(b, 'desktop_step0_after_reload', { viewport: b.profile.name, input: 'kb' })],
  });

  // Advance step0 → step1, clear W1, enter cards with actual click afterwards.
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(90);
  const sStep1 = await snap(b);
  const cleared = await clearFirstWaveToCards(b);
  await sleep(150);
  const sCards = await snap(b);
  addCheck({
    id: 'TUT03-step0-know-clears-to-cards-step1', group: g, title: '点「知道了」→ step1；清完 W1 → cards，教练等待首次选卡（不另开模态）',
    pass: sStep1.TUT.active === true && sStep1.TUT.step === 1 && sStep1.tutorialStep === -1 && sCards.S.mode === 'cards' && sCards.TUT.active === true && sCards.TUT.step === 1 && sCards.paused === false && !cleared.error && sCards.OPT.tutorial.step === 1 && sCards.OPT.tutorialDone === false,
    details: { afterKnow: { tut: sStep1.TUT, optStep: sStep1.OPT.tutorial.step }, cleared, afterCards: { mode: sCards.S.mode, tut: sCards.TUT, paused: sCards.paused, runPicks: sCards.S.runPicks, runPickShown: sCards.S.runPickShown, cards: sCards.cards } },
  });

  // Let the coach settle, then complete via card → between → continue → W2 → done.
  await sleep(520);
  await clickUI(b, await currentCardCenterExpr(0, false), false);
  await sleep(120);
  const sBetween = await snap(b);
  addCheck({
    id: 'TUT03-first-pick-to-between-step2', group: 'cards', title: '首次普通选卡实际点击：taken+1、runPickShown 1/1、mode=between、TUT step→2',
    pass: sBetween.S.mode === 'between' && sBetween.TUT.active === true && sBetween.TUT.step === 2 && sBetween.S.runPickShown === 1 && !!sBetween.taken[sCards.cards[0]] && (sBetween.taken[sCards.cards[0]] || 0) === ((sCards.taken[sCards.cards[0]] || 0) + 1) && sBetween.OPT.tutorial.step === 2 && sBetween.paused === false,
    details: { picked: sCards.cards[0], beforeTaken: sCards.taken[cSurvive(sCards.cards[0])] ?? null, afterTaken: sBetween.taken, mode: sBetween.S.mode, tut: sBetween.TUT, shown: sBetween.S.runPickShown, optStep: sBetween.OPT.tutorial.step },
  });
  await clickUI(b, 'betweenLayout().btns[0]', false);
  await sleep(140);
  const sW2 = await snap(b);
  const fStep2Kb = await captureFrame(b, 100);
  const step2KbExpected = ['冲刺与视角', 'SHIFT / 鼠标右键冲刺（短暂无敌） · V 切换视角 · P/ESC 暂停与设置', 'C 可切换扫描线；以上操作随时可用'];
  const hasRule = fStep2Kb.strings.some((x) => x.includes('残血触发「核心过载」') && x.includes('简单 40% / 普通 50% / 困难 60%') && x.includes('本局 普通 50%'));
  const sT2a = await b.ev('S.t'); await sleep(320); const sT2b = await b.ev('S.t');
  addCheck({
    id: 'TUT03-step2-live-and-kb-copy', group: 'copy', title: 'W2 step2 冲刺/视角提示：战斗继续走 + 键鼠主文案 + 三档 BOSS 阈值如实显示 + 无旧词',
    pass: sW2.S.mode === 'play' && sW2.S.wave === 2 && sW2.TUT.active === true && sW2.TUT.step === 2 && sW2.paused === false && (sT2b - sT2a) > 0.06 && textsContainAll(fStep2Kb.strings, step2KbExpected).ok && hasRule && bannedHits(fStep2Kb.strings).length === 0 && !someIncludes(fStep2Kb.strings, '左半屏双击冲刺') && !someIncludes(fStep2Kb.strings, '上方双指'),
    details: { mode: sW2.S.mode, wave: sW2.S.wave, tut: sW2.TUT, tDelta: +(sT2b - sT2a).toFixed(3), missing: textsContainAll(fStep2Kb.strings, step2KbExpected).missing, hasRule, banned: bannedHits(fStep2Kb.strings) },
    evidence: [fStep2Kb.strings.filter((x) => /冲刺|视角|核心过载|扫描线/.test(x))],
  });
  const okLabel2 = await b.ev(`tutCoachInfo().ok`);
  await clickUI(b, `tutPlayButtons().ok`, false);
  await sleep(110);
  const sDone = await snap(b);
  const savedDoneOpt = parseSavedOpt(sDone), savedDoneRun = parseSavedRun(sDone);
  addCheck({
    id: 'TUT01-complete-persists', group: g, title: '点「明白了」完成：TUT 关闭、done=true/skipped=false/step3、OPT 别名与 v2 run 存档同步',
    pass: sDone.TUT.active === false && sDone.TUT.step === 3 && sDone.TUT.replay === false && sDone.OPT.tutorialDone === true && sDone.OPT.tutorial.done === true && sDone.OPT.tutorial.skipped === false && sDone.OPT.tutorial.step === 3 && sDone.OPT.tutorialDone === sDone.OPT.tutorial.done && savedDoneOpt?.tutorialDone === true && savedDoneOpt?.tutorial?.done === true && savedDoneOpt?.tutorial?.skipped === false && savedDoneOpt?.tutorial?.step === 3 && savedDoneRun?.v === 2 && savedDoneRun?.tutState?.active === false && savedDoneRun?.tutState?.step === 3 && sDone.S.mode === 'play' && sDone.paused === false,
    details: { okLabel: okLabel2, tut: sDone.TUT, tutorial: sDone.OPT.tutorial, alias: sDone.OPT.tutorialDone, storedOpt: { done: savedDoneOpt?.tutorial?.done, skipped: savedDoneOpt?.tutorial?.skipped, step: savedDoneOpt?.tutorial?.step, alias: savedDoneOpt?.tutorialDone }, storedRun: savedDoneRun?.tutState },
  });
  // Reload then start a new W1 run: no tutorial re-prompt.
  await reload(b);
  const titleAfterDone = await snap(b);
  const resumeLabel = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(140);
  const sNewRun = await snap(b);
  addCheck({
    id: 'TUT01-done-no-reprompt', group: g, title: '完成后刷新并重新开始：不再自动弹引导，沿用完成标记',
    pass: titleAfterDone.S.mode === 'title' && /继续 · 第 2 波/.test(resumeLabel || '') && sNewRun.S.mode === 'play' && sNewRun.S.wave === 1 && sNewRun.TUT.active === false && sNewRun.OPT.tutorial.done === true && sNewRun.OPT.tutorial.skipped === false && sNewRun.OPT.tutorialDone === true,
    details: { resumeLabel, newRun: { mode: sNewRun.S.mode, wave: sNewRun.S.wave, tut: sNewRun.TUT, done: sNewRun.OPT.tutorial.done, skipped: sNewRun.OPT.tutorial.skipped } },
  });
  return { passed: true };
}
// Tiny helper used only when recording a before-value that can legitimately be 0.
function cSurvive(id) { return id; }
scenarioLifecycleDesktop.profile = DESKTOP;

/* ---------- 2. Legacy profiles (missing field / tutorialDone=false) ---------- */
async function scenarioLegacy(b) {
  const g = 'lifecycle';
  const legacyMissing = { vol: 0.3, music: 0.4, perf: 1, diff: 2, crt: false, assist: true, zoom: 1.6, warm: 0.5, themeAmt: 1.1, tilt: 33, yaw: 0, ui: 1.1, shake: 0.6, sticks: true,
    load: { hull: 2, turret: 1, ammo: 3, armor: 1, track: 2, gadget: 1, engine: 1, decal: 2 }, col: { hull: 3, turret: 1, track: 2, gadget: 0 } };
  await prepareStorageAndNavigate(b, urlFor(), { 'tincan.opt': JSON.stringify(legacyMissing) });
  const t0 = await snap(b);
  const normA = t0.OPT.tutorial;
  await clickUI(b, 'titleBtns().start', false);
  await sleep(150);
  const sA = await snap(b);
  const relA = await reload(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(120);
  const sA2 = await snap(b);
  // TXT-01: an old player who never sees the coach still gets the complete fallback line
  // (including "不限次数") on their first normal cards screen.
  const legacyCards = await clearFirstWaveToCards(b);
  await sleep(540);
  const fLegacyCards = await captureFrame(b, 100);
  const legacyFallbackTip = '第一张升级卡：选一件装上车 · 右上角方块可锁定 · 免费换一批（不限次数）';
  const legacyFallbackOk = legacyCards?.mode === 'cards' && fLegacyCards.strings.includes(legacyFallbackTip) && !someIncludes(fLegacyCards.strings, '新手教练：') && bannedHits(fLegacyCards.strings).length === 0;
  addCheck({
    id: 'TUT01-legacy-missing-field', group: g, title: '旧档缺 tutorialDone：迁为老玩家不弹引导且保留设置/配装；老玩家首卡回退提示含「免费换一批（不限次数）」（TXT-01）',
    pass: normA && normA.version === 2 && normA.done === true && normA.step === 3 && t0.OPT.tutorialDone === true && sA.S.mode === 'play' && sA.TUT.active === false && sA.tutorialStep === -1 && sA.paused === false && sA.OPT.diff === 2 && sA.OPT.crt === false && sA.OPT.assist === true && sA.OPT.zoom === 1.6 && JSON.stringify(sA.OPT.load) === JSON.stringify(legacyMissing.load) && JSON.stringify(sA.OPT.col) === JSON.stringify(legacyMissing.col) && sA2.TUT.active === false && sA2.S.mode === 'play' && legacyFallbackOk,
    details: { normalized: normA, tutorialDone: t0.OPT.tutorialDone, afterStart: { mode: sA.S.mode, tut: sA.TUT, paused: sA.paused, legacyTutorialStep: sA.tutorialStep, diff: sA.OPT.diff, crt: sA.OPT.crt, assist: sA.OPT.assist, zoom: sA.OPT.zoom, load: sA.OPT.load, col: sA.OPT.col }, afterSecondReloadStart: { mode: sA2.S.mode, tut: sA2.TUT, done: sA2.OPT.tutorial.done }, storedRawStillLegacy: t0.storage.opt ? !JSON.parse(t0.storage.opt).tutorial : null, fallback: { ok: legacyFallbackOk, expectedTip: legacyFallbackTip, mode: legacyCards?.mode, drawn: fLegacyCards.strings.filter((x) => /第一张升级卡|新手教练|不限次数/.test(x)), banned: bannedHits(fLegacyCards.strings) } },
  });

  // Legacy raw has tutorialDone:false, no v2 tutorial field.
  const legacyFalse = Object.assign({}, legacyMissing, { tutorialDone: false, vol: 0.2, diff: 0 });
  await prepareStorageAndNavigate(b, urlFor(), { 'tincan.opt': JSON.stringify(legacyFalse) });
  const t1 = await snap(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(150);
  const sB = await snap(b);
  addCheck({
    id: 'TUT01-legacy-false', group: g, title: '旧档 tutorialDone=false 无 v2 字段：迁为 v2 未完成 step0，从 W1 起播新教练且保留旧设置',
    pass: t1.OPT.tutorial && t1.OPT.tutorial.version === 2 && t1.OPT.tutorial.done === false && t1.OPT.tutorial.step === 0 && t1.OPT.tutorial.skipped === false && t1.OPT.tutorialDone === false && sB.S.mode === 'play' && sB.S.wave === 1 && sB.TUT.active === true && sB.TUT.step === 0 && sB.tutorialStep === -1 && sB.paused === false && sB.OPT.diff === 0 && sB.OPT.vol === 0.2 && sB.OPT.assist === true,
    details: { normalized: t1.OPT.tutorial, alias: t1.OPT.tutorialDone, afterStart: { mode: sB.S.mode, wave: sB.S.wave, tut: sB.TUT, paused: sB.paused, legacyTutorialStep: sB.tutorialStep, diff: sB.OPT.diff, vol: sB.OPT.vol, assist: sB.OPT.assist, storedStep: sB.OPT.tutorial.step } },
  });
  return { passed: true };
}
scenarioLegacy.profile = DESKTOP;

/* ---------- 3. Refresh/resume at step0 / step1(cards) / step2(between) + skip ---------- */
async function scenarioRefreshResume(b) {
  const g = 'lifecycle';
  // Step0 already saved, reload and resume.
  await clearAndLoad(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(150);
  const s0 = await snap(b);
  // Compatibility fixture: take the real v2 step0 save and re-label it as a legacy v1 run with old page number tut=2.
  // Spec §3.2: old page numbers are not v2 stage numbers; resume must restart the new flow at step0 and not mark done.
  const legacyRun = JSON.parse(s0.storage.run);
  legacyRun.v = 1; legacyRun.tut = 2; delete legacyRun.tutState;
  await prepareStorageAndNavigate(b, urlFor(), { 'tincan.opt': s0.storage.opt, 'tincan.run': JSON.stringify(legacyRun) });
  const titleV1 = await snap(b);
  const resumeLabelV1 = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(150);
  const rv1 = await snap(b);
  const storedV1 = parseSavedRun(rv1);
  addCheck({
    id: 'TUT01-v1run-tut2-to-v2-step0', group: g, title: '旧 v1 进行中存档 tut=2 恢复：不把旧页号当 v2 阶段，迁为新流程 step0、TUT active、done=false，并回写 v2 tutState',
    pass: titleV1.S.mode === 'title' && /继续 · 第 1 波/.test(resumeLabelV1 || '') && rv1.S.mode === 'play' && rv1.S.wave === 1 && rv1.TUT.active === true && rv1.TUT.replay === false && rv1.TUT.step === 0 && rv1.paused === false && rv1.OPT.tutorialDone === false && rv1.OPT.tutorial.done === false && rv1.OPT.tutorial.step === 0 && storedV1?.v === 2 && storedV1?.tutState?.active === true && storedV1?.tutState?.step === 0 && storedV1?.tut === 0,
    details: { fixture: { v: 1, tut: 2, mode: legacyRun.mode, wave: legacyRun.S?.wave, removedTutState: true }, resumeLabel: resumeLabelV1, afterResume: { mode: rv1.S.mode, wave: rv1.S.wave, tut: rv1.TUT, paused: rv1.paused, done: rv1.OPT.tutorialDone, optTutorial: rv1.OPT.tutorial }, rewrittenRun: storedV1 ? { v: storedV1.v, tut: storedV1.tut, tutState: storedV1.tutState } : null },
  });
  // Normal v2 step0 saved by the resumed v1 migration, now refresh/resume again.
  await reload(b);
  const title0 = await snap(b);
  const resumeLabel0 = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(140);
  const r0 = await snap(b);
  const t0a = await b.ev('S.t'); await sleep(280); const t0b = await b.ev('S.t');
  addCheck({
    id: 'TUT04-refresh-step0-resume', group: g, title: '引导 step0 中刷新→标题出现「继续·第1波」→继续后仍 step0、play、未完成且不冻结',
    pass: s0.TUT.step === 0 && title0.S.mode === 'title' && /继续 · 第 1 波/.test(resumeLabel0 || '') && r0.S.mode === 'play' && r0.S.wave === 1 && r0.TUT.active === true && r0.TUT.step === 0 && r0.TUT.replay === false && r0.paused === false && r0.OPT.tutorialDone === false && r0.OPT.tutorial.step === 0 && (t0b - t0a) > 0.05 && parseSavedRun(r0)?.tutState?.active === true && parseSavedRun(r0)?.tutState?.step === 0,
    details: { beforeReload: { mode: s0.S.mode, tut: s0.TUT }, title: { resumeLabel: resumeLabel0, mode: title0.S.mode }, afterResume: { mode: r0.S.mode, wave: r0.S.wave, tut: r0.TUT, paused: r0.paused, done: r0.OPT.tutorialDone, optStep: r0.OPT.tutorial.step, tDelta: +(t0b - t0a).toFixed(3), stored: parseSavedRun(r0)?.tutState } },
  });

  // Advance to step1 cards, reload and resume.
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(70);
  const cleared = await clearFirstWaveToCards(b);
  await sleep(150);
  const s1 = await snap(b);
  await reload(b);
  const title1 = await snap(b);
  const resumeLabel1 = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(150);
  const r1 = await snap(b);
  const fR1 = await captureFrame(b, 100);
  const coachLine0 = fR1.strings.some((x) => x.includes('新手教练：点一张卡装上'));
  addCheck({
    id: 'TUT04-refresh-step1-cards-resume', group: g, title: '首次选卡(step1)刷新→继续：回 cards、牌面不丢、TUT step1、done=false，教练仍在',
    pass: !cleared.error && s1.S.mode === 'cards' && s1.TUT.step === 1 && /继续 · 第 1 波/.test(resumeLabel1 || '') && r1.S.mode === 'cards' && r1.TUT.active === true && r1.TUT.step === 1 && r1.paused === false && r1.OPT.tutorialDone === false && r1.OPT.tutorial.step === 1 && JSON.stringify(r1.cards) === JSON.stringify(s1.cards) && r1.S.runPicks === s1.S.runPicks && r1.S.runPickShown === 0 && coachLine0 && parseSavedRun(r1)?.tutState?.step === 1 && parseSavedRun(r1)?.tutState?.active === true,
    details: { beforeReload: { mode: s1.S.mode, wave: s1.S.wave, cards: s1.cards, runPicks: s1.S.runPicks, runPickShown: s1.S.runPickShown, tut: s1.TUT }, title: { resumeLabel: resumeLabel1 }, afterResume: { mode: r1.S.mode, wave: r1.S.wave, cards: r1.cards, runPicks: r1.S.runPicks, runPickShown: r1.S.runPickShown, tut: r1.TUT, paused: r1.paused, done: r1.OPT.tutorialDone, optStep: r1.OPT.tutorial.step, coachLine0, stored: parseSavedRun(r1)?.tutState } },
    evidence: [await shot(b, 'desktop_refresh_step1_cards', { viewport: b.profile.name })],
  });

  // Pick first card → between step2. Reload and resume.
  await sleep(420);
  await clickUI(b, await currentCardCenterExpr(0, false), false);
  await sleep(130);
  const s2 = await snap(b);
  await reload(b);
  const title2 = await snap(b);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(150);
  const r2 = await snap(b);
  addCheck({
    id: 'TUT04-refresh-step2-between-resume', group: g, title: '选完首卡(step2/between)刷新→继续：回 between、TUT step2、done=false、已选升级保留',
    pass: s2.S.mode === 'between' && s2.TUT.step === 2 && title2.S.mode === 'title' && r2.S.mode === 'between' && r2.TUT.active === true && r2.TUT.step === 2 && r2.paused === false && r2.OPT.tutorialDone === false && r2.OPT.tutorial.step === 2 && JSON.stringify(r2.taken) === JSON.stringify(s2.taken) && r2.S.runPickShown === 1 && parseSavedRun(r2)?.tutState?.step === 2 && parseSavedRun(r2)?.tutState?.active === true,
    details: { beforeReload: { mode: s2.S.mode, tut: s2.TUT, taken: s2.taken, shown: s2.S.runPickShown }, afterResume: { mode: r2.S.mode, tut: r2.TUT, paused: r2.paused, taken: r2.taken, shown: r2.S.runPickShown, done: r2.OPT.tutorialDone, optStep: r2.OPT.tutorial.step, stored: parseSavedRun(r2)?.tutState } },
  });
  // Continue into W2, step2 remains and can complete normally.
  await clickUI(b, 'betweenLayout().btns[0]', false);
  await sleep(150);
  const w2 = await snap(b);
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(100);
  const fin = await snap(b);
  addCheck({
    id: 'TUT04-refresh-then-complete', group: g, title: '刷新恢复后继续下一波并完成：W2 play step2 → 点「明白了」→ done 持久化',
    pass: w2.S.mode === 'play' && w2.S.wave === 2 && w2.TUT.active === true && w2.TUT.step === 2 && fin.TUT.active === false && fin.TUT.step === 3 && fin.OPT.tutorialDone === true && fin.OPT.tutorial.done === true && fin.OPT.tutorial.skipped === false && fin.paused === false && parseSavedRun(fin)?.tutState?.active === false,
    details: { w2: { mode: w2.S.mode, wave: w2.S.wave, tut: w2.TUT }, final: { tut: fin.TUT, done: fin.OPT.tutorial.done, skipped: fin.OPT.tutorial.skipped, alias: fin.OPT.tutorialDone, paused: fin.paused, storedRun: parseSavedRun(fin)?.tutState } },
  });
  return { passed: true };
}
scenarioRefreshResume.profile = DESKTOP;

/* ---------- 4. Skip paths ---------- */
async function scenarioSkip(b) {
  const g = 'lifecycle';
  await clearAndLoad(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(130);
  const before = await snap(b);
  const f0 = await captureFrame(b, 90);
  await clickUI(b, 'tutPlayButtons().skip', false);
  await sleep(110);
  const skipped = await snap(b);
  const savedOpt = parseSavedOpt(skipped), savedRun = parseSavedRun(skipped);
  const fAfter = await captureFrame(b, 90);
  addCheck({
    id: 'TUT01-skip-step0', group: g, title: 'step0 点「跳过引导」：done=true/skipped=true/step3，留在 W1 继续战斗，教练立即消失并存盘',
    pass: before.TUT.active === true && skipped.TUT.active === false && skipped.TUT.replay === false && skipped.TUT.step === 3 && skipped.OPT.tutorial.done === true && skipped.OPT.tutorial.skipped === true && skipped.OPT.tutorial.step === 3 && skipped.OPT.tutorialDone === true && skipped.S.mode === 'play' && skipped.paused === false && savedOpt?.tutorial?.done === true && savedOpt?.tutorial?.skipped === true && savedRun?.v === 2 && savedRun?.tutState?.active === false && savedRun?.tutState?.step === 3 && !fAfter.strings.some((x) => x.includes('跳过引导') || x.includes('第 1 波 · 移动、瞄准、开火')),
    details: { before: before.TUT, after: skipped.TUT, tutorial: skipped.OPT.tutorial, alias: skipped.OPT.tutorialDone, mode: skipped.S.mode, paused: skipped.paused, storedOpt: savedOpt?.tutorial, storedRun: savedRun?.tutState, oldCoachStillDrawn: fAfter.strings.filter((x) => x.includes('跳过引导') || x.includes('第 1 波 · 移动')) },
  });
  await reload(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(120);
  const again = await snap(b);
  addCheck({
    id: 'TUT01-skip-no-reprompt', group: g, title: '跳过档刷新后重新开局：不重复弹引导，保留 skipped=true',
    pass: again.S.mode === 'play' && again.TUT.active === false && again.OPT.tutorial.done === true && again.OPT.tutorial.skipped === true && again.OPT.tutorialDone === true,
    details: { mode: again.S.mode, tut: again.TUT, tutorial: again.OPT.tutorial },
  });

  // Skip from first-card coach: explicit skip ends onboarding only, does not pick the card.
  await clearAndLoad(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(100);
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(70);
  await clearFirstWaveToCards(b);
  await sleep(520);
  const c0 = await snap(b);
  const fCards = await captureFrame(b, 90);
  await clickUI(b, 'tutCardsSkipRect()', false);
  await sleep(110);
  const c1 = await snap(b);
  const fC1 = await captureFrame(b, 90);
  await clickUI(b, await currentCardCenterExpr(0, false), false);
  await sleep(100);
  const c2 = await snap(b);
  addCheck({
    id: 'TUT03-skip-from-cards', group: 'cards', title: '首次选卡教练右上角「跳过引导」：仅结束教程，不代替选卡；牌面/进度不变，随后仍可点卡进入 between',
    pass: c0.S.mode === 'cards' && c0.TUT.active === true && c0.TUT.step === 1 && fCards.strings.includes('跳过引导') && c1.S.mode === 'cards' && c1.TUT.active === false && c1.OPT.tutorial.done === true && c1.OPT.tutorial.skipped === true && c1.S.runPickShown === 0 && c1.S.runPicks === 1 && JSON.stringify(c1.cards) === JSON.stringify(c0.cards) && JSON.stringify(c1.taken) === JSON.stringify(c0.taken) && c1.paused === false && !fC1.strings.some((x) => x.includes('新手教练：') || x.includes('① 卡牌：') || x === '跳过引导') && c2.S.mode === 'between' && c2.S.runPickShown === 1,
    details: { before: { mode: c0.S.mode, tut: c0.TUT, cards: c0.cards, shown: c0.S.runPickShown, taken: c0.taken }, afterSkip: { mode: c1.S.mode, tut: c1.TUT, tutorial: c1.OPT.tutorial, cards: c1.cards, shown: c1.S.runPickShown, taken: c1.taken, paused: c1.paused, coachAfter: fC1.strings.filter((x) => x.includes('教练') || x.includes('① 卡牌：') || x === '跳过引导') }, afterCardClick: { mode: c2.S.mode, shown: c2.S.runPickShown } },
  });
  return { passed: true };
}
scenarioSkip.profile = DESKTOP;

/* ---------- 5. Settings replay sandbox ---------- */
async function scenarioReplay(b) {
  const g = 'replay';
  const customOpt = { vol: 0.3, music: 0.4, shake: 0.6, crt: false, sticks: true, assist: true, diff: 2,
    load: { hull: 2, turret: 1, ammo: 3, armor: 1, track: 2, gadget: 1, engine: 1, decal: 2 },
    col: { hull: 3, turret: 1, track: 2, gadget: 0 }, ui: 1.1, zoom: 1.6, warm: 0.55, themeAmt: 0.9, tilt: 30, yaw: 0, perf: 2,
    tutorialDone: true, tutorial: { version: 2, done: true, skipped: false, step: 3, seen: { enemy_sniper: true }, input: 'auto', replayCount: 2 } };
  await prepareStorageAndNavigate(b, urlFor(), { 'tincan.opt': JSON.stringify(customOpt), 'tincan.best': '321', 'tincan.pins': JSON.stringify(['shot', 'shield']) });
  await clickUI(b, 'titleBtns().start', false);
  await sleep(140);
  const seeded = await b.ev(`(() => { try { jumpTo(3); S.score = 77; S.kills = 5; saveRun(); return { ok: true, mode: S.mode, wave: S.wave, score: S.score, tut: TUT.active }; } catch (e) { return { error: String(e) }; } })()`);
  await reload(b);
  const titleBefore = await snap(b);
  const rawRunBefore = titleBefore.storage.run;
  const resumeBefore = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  const savedOptBefore = parseSavedOpt(titleBefore);
  // Open title → Settings and inspect replay button.
  await clickUI(b, 'titleBtns().opt', false);
  await sleep(110);
  const settings = await b.ev(`(() => { try { return { paused, settingsFromMenu, acts: pauseLayout().acts.map(a => ({ id: a.id, label: a.label })) }; } catch (e) { return { error: String(e) }; } })()`);
  const fSettings = await captureFrame(b, 90);
  addCheck({
    id: 'TUT01-replay-entry', group: g, title: '已完成存档：标题→设置出现「重看新手引导」入口，点入进入沙盒重看 step0/play',
    pass: seeded.ok && /继续 · 第 3 波/.test(resumeBefore || '') && settings.paused === true && settings.settingsFromMenu === true && settings.acts?.some((a) => a.id === 'replay') && fSettings.strings.includes('重看新手引导'),
    details: { seeded, resumeBefore, settings, hasReplayText: fSettings.strings.includes('重看新手引导'), rawRunBeforeLen: rawRunBefore?.length },
    evidence: [await shot(b, 'desktop_settings_replay_entry', { viewport: b.profile.name }), fSettings.strings.filter((x) => /设置|重看|返回|音效/.test(x)).slice(0, 12)],
  });
  const seedStep = await snap(b);
  await clickUI(b, `pauseLayout().acts.find(a => a.id === 'replay')`, false);
  await sleep(140);
  const replay0 = await snap(b);
  const rawImmediate = replay0.storage.run;
  const optBeforeReplay = seedStep.OPT;
  const rawChecks = { immediateSame: rawImmediate === rawRunBefore };
  // Wait past saveT=2.0s so the periodic saveRun attempt gets a chance to corrupt the real slot.
  await sleep(2250);
  let replayIdle = await snap(b);
  const seenBeforeReplay = optBeforeReplay.tutorial?.seen || {};
  let seenTrigger = 'natural W1 spawn(s) during 2250ms replay idle wait';
  let heavySpawnProbe = null;
  if (JSON.stringify(replayIdle.OPT.tutorial?.seen || {}) === JSON.stringify(seenBeforeReplay)) {
    // Deterministic fallback if this W1 roll produced no heavy (B2 early table is grunt-only):
    // enqueue a real heavy in spawnQ and let update() run its normal
    // spawnQ -> makeEnemy -> tryHintForEnemy pipeline. Never call the hint hook directly.
    await b.ev(`(() => { try { spawnQ.push({ type: 'heavy', t: 0.01, side: 0, far: false }); return { queued: spawnQ.length, mode: S.mode }; } catch (e) { return { error: String(e) }; } })()`);
    const tp = Date.now();
    let heavy = null;
    while (Date.now() - tp < 1600) {
      await sleep(50);
      heavy = await b.ev(`(() => { try { return { spawned: enemies.some(e => e.type === 'heavy'), queuedHeavy: spawnQ.some(q => q.type === 'heavy'), enemies: enemies.length, spawnQ: spawnQ.length, mode: S.mode, replay: TUT.replay }; } catch (e) { return { error: String(e) }; } })()`);
      if (heavy && (heavy.spawned || !heavy.queuedHeavy)) break;
    }
    heavySpawnProbe = heavy;
    seenTrigger = 'normal update() spawnQ→makeEnemy→tryHintForEnemy pipeline for a queued heavy after 2250ms natural W1 wait produced no heavy';
    await sleep(70);
    replayIdle = await snap(b);
  }
  rawChecks.afterPeriodicSave = replayIdle.storage.run === rawRunBefore;
  rawChecks.stillPlaying = replayIdle.TUT.active === true && replayIdle.TUT.step === 0 && replayIdle.TUT.replay === true && replayIdle.S.mode === 'play' && replayIdle.S.wave === 1 && replayIdle.paused === false && replayIdle.settingsFromMenu === false;
  const optDiff = compareOptExceptReplay(optBeforeReplay, replayIdle.OPT);
  const seenAfterReplay = replayIdle.OPT.tutorial?.seen || {};
  const seenChanged = JSON.stringify(seenBeforeReplay) !== JSON.stringify(seenAfterReplay);
  addCheck({
    id: 'TUT01-replay-sandbox-invariants', group: g, title: '重看进入：TUT replay/step0 沙盒开局；真实 tincan.run 字节不变（含周期存盘尝试），best/pins/设置/loadout/完成标记不变，replayCount+1，原 seen 不清空',
    pass: seedStep.S.mode === 'title' && seedStep.paused === true && replay0.TUT.active === true && replay0.TUT.replay === true && replay0.TUT.step === 0 && replay0.replayFlag === true && replay0.S.mode === 'play' && replay0.S.wave === 1 && replay0.paused === false && replay0.settingsFromMenu === false && rawChecks.immediateSame && rawChecks.afterPeriodicSave && rawChecks.stillPlaying && optDiff === null && replayIdle.OPT.tutorial.replayCount === (optBeforeReplay.tutorial.replayCount + 1) && replayIdle.OPT.tutorial.done === true && replayIdle.OPT.tutorial.step === 3 && replayIdle.OPT.tutorial.seen.enemy_sniper === true && replayIdle.storage.best === '321' && replayIdle.storage.pins === JSON.stringify(['shot', 'shield']) && replayIdle.S.best === 321 && JSON.stringify(replayIdle.S.pins) === JSON.stringify(['shot', 'shield']),
    details: { rawChecks, rawBeforeLen: rawRunBefore?.length, rawAfterLen: replayIdle.storage.run?.length, tut: replay0.TUT, replayFlag: replay0.replayFlag, replayS: { mode: replayIdle.S.mode, wave: replayIdle.S.wave, startWave: replayIdle.S.startWave }, optDiffIgnoringReplayCountAndSeen: optDiff, replayCount: { before: optBeforeReplay.tutorial.replayCount, after: replayIdle.OPT.tutorial.replayCount }, doneDuringReplayOpt: replayIdle.OPT.tutorial, best: replayIdle.S.best, pins: replayIdle.S.pins, storageBest: replayIdle.storage.best, storagePins: replayIdle.storage.pins, load: replayIdle.OPT.load, settings: { diff: replayIdle.OPT.diff, crt: replayIdle.OPT.crt, assist: replayIdle.OPT.assist, zoom: replayIdle.OPT.zoom } },
    evidence: [await shot(b, 'desktop_replay_step0', { viewport: b.profile.name })],
  });
  const replayHintNow = await b.ev(`(typeof hintNow !== 'undefined' && hintNow) ? ((hintNow.def && hintNow.def.id) || 'present') : null`);
  const replayHintQueueLen = await b.ev(`(typeof hintQ !== 'undefined') ? hintQ.length : null`);
  const replaySeenUnchanged = !seenChanged && JSON.stringify(seenAfterReplay) === JSON.stringify(seenBeforeReplay);

  // Complete replay sandbox: step0→cards→between→W2→ok; should return title without altering real run.
  const rawTrace = [{ at: 'enter', same: rawChecks.immediateSame }];
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(80);
  await clearFirstWaveToCards(b);
  await sleep(120);
  const rCards = await snap(b);
  rawTrace.push({ at: 'cards-step1', same: rCards.storage.run === rawRunBefore, tut: rCards.TUT, replayFlag: rCards.replayFlag });
  await sleep(480);
  await clickUI(b, await currentCardCenterExpr(0, false), false);
  await sleep(100);
  const rBetween = await snap(b);
  rawTrace.push({ at: 'between-step2', same: rBetween.storage.run === rawRunBefore, tut: rBetween.TUT });
  await clickUI(b, 'betweenLayout().btns[0]', false);
  await sleep(120);
  const rPlay = await snap(b);
  rawTrace.push({ at: 'w2-step2', same: rPlay.storage.run === rawRunBefore, tut: rPlay.TUT });
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(130);
  const rTitle = await snap(b);
  rawTrace.push({ at: 'complete-return-title', same: rTitle.storage.run === rawRunBefore, tut: rTitle.TUT, mode: rTitle.S.mode });
  const resumeAfterReplay = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  addCheck({
    id: 'TUT01-replay-complete-preserves-run', group: g, title: '完整重看→完成：各阶段/完成均不改真实 run；返回标题保留原「继续·第3波」，OPT done 仍 true/step3、skipped 未改',
    pass: rCards.TUT.active === true && rCards.TUT.replay === true && rCards.TUT.step === 1 && rBetween.TUT.active === true && rBetween.TUT.replay === true && rBetween.TUT.step === 2 && rPlay.TUT.active === true && rPlay.TUT.replay === true && rPlay.TUT.step === 2 && rPlay.S.mode === 'play' && rPlay.S.wave === 2 && rawTrace.every((x) => x.same) && rTitle.TUT.active === false && rTitle.TUT.replay === false && rTitle.replayFlag === false && rTitle.S.mode === 'title' && rTitle.paused === false && /继续 · 第 3 波/.test(resumeAfterReplay || '') && rTitle.storage.run === rawRunBefore && rTitle.OPT.tutorial.done === true && rTitle.OPT.tutorial.step === 3 && rTitle.OPT.tutorial.skipped === false && rTitle.storage.best === '321' && rTitle.storage.pins === JSON.stringify(['shot', 'shield']),
    details: { rawTrace: rawTrace.map((x) => ({ at: x.at, same: x.same, tut: x.tut })), final: { mode: rTitle.S.mode, tut: rTitle.TUT, paused: rTitle.paused, replayFlag: rTitle.replayFlag, resumeLabel: resumeAfterReplay, tutorial: rTitle.OPT.tutorial, rawRunSame: rTitle.storage.run === rawRunBefore }, load: rTitle.OPT.load, settings: { diff: rTitle.OPT.diff, crt: rTitle.OPT.crt, assist: rTitle.OPT.assist, zoom: rTitle.OPT.zoom } },
  });
  // Resume the original pending run and verify its content survived the replay sandbox.
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(150);
  const resumed = await snap(b);
  addCheck({
    id: 'TUT01-replay-original-run-resumes', group: g, title: '重看结束点「继续」：恢复原进行中对局（第3波/score 77/原升级、无引导）',
    pass: resumed.S.mode === 'play' && resumed.S.wave === 3 && resumed.S.score === 77 && resumed.TUT.active === false && resumed.paused === false && resumed.S.lives === 3 && resumed.OPT.diff === 2 && resumed.OPT.load.hull === 2 && resumed.OPT.load.ammo === 3 && resumed.OPT.zoom === 1.6 && resumed.S.best === 321,
    details: { mode: resumed.S.mode, wave: resumed.S.wave, score: resumed.S.score, lives: resumed.S.lives, tut: resumed.TUT, paused: resumed.paused, diff: resumed.OPT.diff, load: resumed.OPT.load, zoom: resumed.OPT.zoom, best: resumed.S.best },
  });

  // Second replay closed by skip: also returns to title and leaves real run intact.
  await reload(b);
  const title2 = await snap(b);
  const raw2 = title2.storage.run;
  await clickUI(b, 'titleBtns().opt', false);
  await sleep(100);
  await clickUI(b, `pauseLayout().acts.find(a => a.id === 'replay')`, false);
  await sleep(120);
  const r2a = await snap(b);
  await clickUI(b, 'tutPlayButtons().skip', false);
  await sleep(110);
  const r2b = await snap(b);
  const resume2 = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  addCheck({
    id: 'TUT01-replay-skip-preserves-run', group: g, title: '再次重看→点「跳过引导」：回标题、真实 run 字节不变、原继续入口仍在、done/step 不回退',
    pass: r2a.TUT.active === true && r2a.TUT.replay === true && r2b.TUT.active === false && r2b.TUT.replay === false && r2b.S.mode === 'title' && r2b.paused === false && r2b.storage.run === raw2 && /继续 · 第 3 波/.test(resume2 || '') && r2b.OPT.tutorial.done === true && r2b.OPT.tutorial.step === 3 && r2b.OPT.tutorial.skipped === false && r2a.OPT.tutorial.replayCount === ((title2.OPT.tutorial.replayCount || 0) + 1) && r2b.OPT.tutorial.replayCount === r2a.OPT.tutorial.replayCount,
    details: { beforeSkip: { tut: r2a.TUT, replayCount: r2a.OPT.tutorial.replayCount }, afterSkip: { mode: r2b.S.mode, tut: r2b.TUT, paused: r2b.paused, resumeLabel: resume2, rawRunSame: r2b.storage.run === raw2, tutorial: r2b.OPT.tutorial }, replayCountAtTitleBefore: title2.OPT.tutorial.replayCount },
  });

  // Refresh while replay is active: sandbox must exit to title, while the original real run remains byte-identical and resumable.
  await clickUI(b, 'titleBtns().opt', false);
  await sleep(100);
  await clickUI(b, `pauseLayout().acts.find(a => a.id === 'replay')`, false);
  await sleep(130);
  const r3a = await snap(b);
  await reload(b);
  const r3b = await snap(b);
  const resume3 = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(150);
  const r3c = await snap(b);
  addCheck({
    id: 'TUT01-replay-refresh-exits-sandbox', group: g, title: '重看进行中刷新：退出重看回标题（不恢复重看），原真实 tincan.run 字节不变、仍可继续原第3波对局',
    pass: r3a.TUT.active === true && r3a.TUT.replay === true && r3a.replayFlag === true && r3a.S.mode === 'play' && r3a.S.wave === 1 && r3a.OPT.tutorial.replayCount === ((r2b.OPT.tutorial.replayCount || 0) + 1) && r3b.S.mode === 'title' && r3b.TUT.active === false && r3b.TUT.replay === false && r3b.replayFlag === false && r3b.paused === false && r3b.storage.run === raw2 && r3b.storage.run === r2b.storage.run && /继续 · 第 3 波/.test(resume3 || '') && r3b.OPT.tutorial.done === true && r3b.OPT.tutorial.step === 3 && r3b.OPT.tutorial.skipped === false && r3c.S.mode === 'play' && r3c.S.wave === 3 && r3c.S.score === 77 && r3c.TUT.active === false && r3c.paused === false,
    details: { beforeReload: { mode: r3a.S.mode, wave: r3a.S.wave, tut: r3a.TUT, replayFlag: r3a.replayFlag, replayCount: r3a.OPT.tutorial.replayCount }, afterReloadTitle: { mode: r3b.S.mode, tut: r3b.TUT, replayFlag: r3b.replayFlag, paused: r3b.paused, rawRunSameAsOriginal: r3b.storage.run === raw2, resumeLabel: resume3, tutorial: r3b.OPT.tutorial }, afterResume: { mode: r3c.S.mode, wave: r3c.S.wave, score: r3c.S.score, tut: r3c.TUT, paused: r3c.paused } },
    evidence: [await shot(b, 'desktop_replay_refresh_title', { viewport: b.profile.name })],
  });

  // Positive control for the guard: OUTSIDE replay, a real heavy spawned through
  // update()'s normal spawnQ pipeline must still record seen + enqueue the hint.
  // This stays inside the same check (keeps the suite at 75 items).
  const nonReplayBefore = await snap(b);
  const nonReplayQueued = await b.ev(`(() => { try { spawnQ.push({ type: 'heavy', t: 0.01, side: 0, far: false }); return { queued: spawnQ.length, mode: S.mode, wave: S.wave, replay: REPLAY_TUT }; } catch (e) { return { error: String(e) }; } })()`);
  const tnr = Date.now();
  let nonReplaySpawn = null;
  while (Date.now() - tnr < 1800) {
    await sleep(50);
    nonReplaySpawn = await b.ev(`(() => { try { return { spawned: enemies.some(e => e.type === 'heavy'), queuedHeavy: spawnQ.some(q => q.type === 'heavy'), mode: S.mode, replay: REPLAY_TUT }; } catch (e) { return { error: String(e) }; } })()`);
    if (nonReplaySpawn && (nonReplaySpawn.spawned || !nonReplaySpawn.queuedHeavy)) break;
  }
  await sleep(110);
  const nonReplayAfter = await snap(b);
  const nonReplayHint = await b.ev(`(() => { try { return { now: (typeof hintNow !== 'undefined' && hintNow && hintNow.def) ? hintNow.def.id : null, queued: (typeof hintQ !== 'undefined') ? hintQ.map(d => d.id) : [] }; } catch (e) { return { error: String(e) }; } })()`);
  const nonReplaySeen = nonReplayAfter.OPT.tutorial?.seen || {};
  const nonReplayHintActive = nonReplayHint.now === 'enemy_heavy' || (Array.isArray(nonReplayHint.queued) && nonReplayHint.queued.includes('enemy_heavy'));
  const nonReplayPositive = nonReplaySpawn?.spawned === true && nonReplayAfter.TUT.replay === false && nonReplaySeen.enemy_heavy === true && parseSavedOpt(nonReplayAfter)?.tutorial?.seen?.enemy_heavy === true && nonReplayHintActive;
  addCheck({
    id: 'TUT01-replay-seen-isolation', group: g, title: '重看只更新 replayCount：沙盒生成重装不写正式 OPT.tutorial.seen；非重看自然刷出重装仍正常记录并排队提示',
    pass: replaySeenUnchanged && nonReplayPositive,
    details: {
      replay: { seenBefore: seenBeforeReplay, seenAfter: seenAfterReplay, addedKeys: Object.keys(seenAfterReplay).filter((k) => !(k in seenBeforeReplay)), changed: seenChanged, trigger: seenTrigger, heavySpawnProbe, hintNow: replayHintNow, hintQueueLen: replayHintQueueLen, savedOptSeen: parseSavedOpt(replayIdle)?.tutorial?.seen || null },
      nonReplayPositiveControl: { beforeSeen: nonReplayBefore.OPT.tutorial?.seen || {}, queued: nonReplayQueued, spawn: nonReplaySpawn, afterSeen: nonReplaySeen, savedOptSeen: parseSavedOpt(nonReplayAfter)?.tutorial?.seen || null, hint: nonReplayHint, hintActive: nonReplayHintActive, replay: nonReplayAfter.TUT.replay, positivePass: nonReplayPositive },
      note: '重看/非重看两个 heavy 都走正常 update() 刷怪管线（spawnQ→makeEnemy→tryHintForEnemy），未直接调用 hint hook。',
    },
    evidence: [await shot(b, 'desktop_replay_after_idle', { viewport: b.profile.name }), await shot(b, 'desktop_nonreplay_heavy_hint', { viewport: b.profile.name })],
  });
  return { passed: true };
}
scenarioReplay.profile = DESKTOP;

/* ---------- 6. TUT-04 visibilitychange / pause protection ---------- */
async function simVisibility(b, hidden) {
  const r = await b.ev(`window.__onbSetHidden(${hidden ? 'true' : 'false'})`);
  await sleep(90);
  return r;
}
async function scenarioVisibility(b) {
  const g = 'visibility';
  // Fresh step0 active.
  await clearAndLoad(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(140);
  const s0 = await snap(b);
  const hide0 = await simVisibility(b, true);
  const h0 = await snap(b);
  const show0 = await simVisibility(b, false);
  const v0 = await snap(b);
  const fV0 = await captureFrame(b, 90);
  const pauseTextV0 = fV0.strings.filter((x) => x === 'PAUSED' || x === '暂停' || x === 'SETTINGS');
  addCheck({
    id: 'TUT04-visibility-step0-play', group: g, title: 'TUT-04 v2 step0/play：hidden 不置 paused；返回后仍 step0/play、无 PAUSED/暂停遮罩',
    pass: hide0.patched && hide0.hidden === true && s0.TUT.active === true && s0.TUT.step === 0 && h0.paused === false && h0.resumeTutorialOnReturn === true && h0.TUT.active === true && h0.TUT.step === 0 && v0.resumeTutorialOnReturn === false && v0.paused === false && v0.TUT.active === true && v0.TUT.step === 0 && v0.S.mode === 'play' && !fV0.strings.includes('PAUSED') && !fV0.strings.includes('SETTINGS') && pauseTextV0.length === 0 && fV0.strings.some((x) => x.includes('第 1 波 · 移动、瞄准、开火')),
    details: { hide: hide0, hiddenState: { paused: h0.paused, resumeFlag: h0.resumeTutorialOnReturn, tut: h0.TUT, mode: h0.S.mode }, visibleState: { paused: v0.paused, resumeFlag: v0.resumeTutorialOnReturn, tut: v0.TUT, mode: v0.S.mode }, pauseTextOnVisibleFrame: pauseTextV0 },
    evidence: [await shot(b, 'desktop_visibility_step0_returned', { viewport: b.profile.name }), fV0.strings.filter((x) => /第 1 波|WASD|PAUSED|暂停|设置/.test(x))],
  });

  // step1/cards active.
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(75);
  await clearFirstWaveToCards(b);
  await sleep(500);
  const s1 = await snap(b);
  await simVisibility(b, true);
  const h1 = await snap(b);
  await simVisibility(b, false);
  const v1 = await snap(b);
  const fV1 = await captureFrame(b, 90);
  addCheck({
    id: 'TUT04-visibility-step1-cards', group: g, title: 'TUT-04 v2 step1/cards：hidden 不置 paused；返回仍 cards/step1，选卡教练未被暂停面板遮住',
    pass: s1.TUT.active === true && s1.TUT.step === 1 && s1.S.mode === 'cards' && h1.paused === false && h1.resumeTutorialOnReturn === true && h1.TUT.step === 1 && h1.S.mode === 'cards' && v1.paused === false && v1.resumeTutorialOnReturn === false && v1.TUT.active === true && v1.TUT.step === 1 && v1.S.mode === 'cards' && !fV1.strings.includes('PAUSED') && !fV1.strings.includes('SETTINGS') && fV1.strings.some((x) => x.includes('新手教练：')) && fV1.strings.some((x) => x.includes('③ 换一批：免费重抽')),
    details: { hidden: { paused: h1.paused, resumeFlag: h1.resumeTutorialOnReturn, tut: h1.TUT, mode: h1.S.mode, cards: h1.cards }, visible: { paused: v1.paused, resumeFlag: v1.resumeTutorialOnReturn, tut: v1.TUT, mode: v1.S.mode, cards: v1.cards }, pauseText: fV1.strings.filter((x) => x === 'PAUSED' || x === '暂停' || x === 'SETTINGS') },
    evidence: [await shot(b, 'desktop_visibility_step1_returned', { viewport: b.profile.name })],
  });

  // step2/between.
  await clickUI(b, await currentCardCenterExpr(0, false), false);
  await sleep(110);
  const s2 = await snap(b);
  await simVisibility(b, true);
  const h2 = await snap(b);
  await simVisibility(b, false);
  const v2 = await snap(b);
  const fV2 = await captureFrame(b, 90);
  addCheck({
    id: 'TUT04-visibility-step2-between', group: g, title: 'TUT-04 v2 step2/between：hidden 不置 paused；返回仍 between/step2，无暂停盖层',
    pass: s2.TUT.step === 2 && s2.S.mode === 'between' && h2.paused === false && h2.resumeTutorialOnReturn === true && h2.TUT.step === 2 && h2.S.mode === 'between' && v2.paused === false && v2.resumeTutorialOnReturn === false && v2.TUT.active === true && v2.TUT.step === 2 && v2.S.mode === 'between' && !fV2.strings.includes('PAUSED') && !fV2.strings.includes('SETTINGS'),
    details: { hidden: { paused: h2.paused, resumeFlag: h2.resumeTutorialOnReturn, tut: h2.TUT, mode: h2.S.mode }, visible: { paused: v2.paused, resumeFlag: v2.resumeTutorialOnReturn, tut: v2.TUT, mode: v2.S.mode }, pauseText: fV2.strings.filter((x) => x === 'PAUSED' || x === '暂停' || x === 'SETTINGS') },
  });

  // step2/play W2.
  await clickUI(b, 'betweenLayout().btns[0]', false);
  await sleep(130);
  const s3 = await snap(b);
  await simVisibility(b, true);
  const h3 = await snap(b);
  await simVisibility(b, false);
  const v3 = await snap(b);
  const fV3 = await captureFrame(b, 90);
  addCheck({
    id: 'TUT04-visibility-step2-play', group: g, title: 'TUT-04 v2 step2/play(W2)：hidden 不置 paused；返回仍 play/step2，教练条仍可见且不是暂停面板',
    pass: s3.TUT.step === 2 && s3.S.mode === 'play' && s3.S.wave === 2 && h3.paused === false && h3.resumeTutorialOnReturn === true && h3.TUT.step === 2 && h3.S.mode === 'play' && v3.paused === false && v3.resumeTutorialOnReturn === false && v3.TUT.active === true && v3.TUT.step === 2 && v3.S.mode === 'play' && v3.S.wave === 2 && !fV3.strings.includes('PAUSED') && !fV3.strings.includes('SETTINGS') && fV3.strings.some((x) => x === '冲刺与视角') && fV3.strings.some((x) => x.includes('核心过载')),
    details: { hidden: { paused: h3.paused, resumeFlag: h3.resumeTutorialOnReturn, tut: h3.TUT, mode: h3.S.mode, wave: h3.S.wave }, visible: { paused: v3.paused, resumeFlag: v3.resumeTutorialOnReturn, tut: v3.TUT, mode: v3.S.mode, wave: v3.S.wave }, pauseText: fV3.strings.filter((x) => x === 'PAUSED' || x === '暂停' || x === 'SETTINGS') },
    evidence: [await shot(b, 'desktop_visibility_step2_play_returned', { viewport: b.profile.name })],
  });

  // Regression: ordinary play (no tutorial, done legacy) still auto-pauses on hidden.
  const oldOpt = { vol: 0.3, perf: 1, tutorialDone: true };
  await prepareStorageAndNavigate(b, urlFor(), { 'tincan.opt': JSON.stringify(oldOpt) });
  await clickUI(b, 'titleBtns().start', false);
  await sleep(140);
  const n0 = await snap(b);
  await simVisibility(b, true);
  const nH = await snap(b);
  await simVisibility(b, false);
  const nV = await snap(b);
  const fNV = await captureFrame(b, 90);
  addCheck({
    id: 'TUT04-visibility-normal-battle-still-pauses', group: g, title: '回归：无引导的普通战斗 hidden 仍自动 paused=true，返回后暂停面板仍在（未被教程逻辑误伤）',
    pass: n0.TUT.active === false && n0.S.mode === 'play' && n0.paused === false && nH.paused === true && nH.resumeTutorialOnReturn === false && nV.paused === true && nV.resumeTutorialOnReturn === false && fNV.strings.includes('PAUSED') && fNV.strings.includes('暂停'),
    details: { start: { tutActive: n0.TUT.active, mode: n0.S.mode, paused: n0.paused }, hidden: { paused: nH.paused, resumeFlag: nH.resumeTutorialOnReturn }, visible: { paused: nV.paused, resumeFlag: nV.resumeTutorialOnReturn }, pauseText: fNV.strings.filter((x) => x === 'PAUSED' || x === '暂停') },
  });

  // Compatibility: old full-screen tutorialStep >= 0 also protected from hidden auto-pause.
  await clearAndLoad(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(120);
  await b.ev(`(() => { try { TUT.active = false; tutorialStep = 0; paused = false; mouse.down = false; return true; } catch (e) { return String(e); } })()`);
  await simVisibility(b, true);
  const lH = await snap(b);
  await simVisibility(b, false);
  const lV = await snap(b);
  const fLV = await captureFrame(b, 90);
  addCheck({
    id: 'TUT04-visibility-legacy-tutorialStep', group: g, title: '兼容：旧全屏 tutorialStep=0 时 hidden 同样不置 paused，返回仍无暂停面板（旧教程层在最后绘制）',
    pass: lH.paused === false && lH.tutorialStep === 0 && lH.resumeTutorialOnReturn === true && lV.paused === false && lV.tutorialStep === 0 && lV.resumeTutorialOnReturn === false && !fLV.strings.includes('PAUSED') && fLV.strings.some((x) => x === 'TUTORIAL' || x.includes('移动 · 瞄准 · 开火')),
    details: { hidden: { paused: lH.paused, tutorialStep: lH.tutorialStep, resumeFlag: lH.resumeTutorialOnReturn }, visible: { paused: lV.paused, tutorialStep: lV.tutorialStep, resumeFlag: lV.resumeTutorialOnReturn }, pauseText: fLV.strings.filter((x) => x === 'PAUSED' || x === '暂停'), legacyCopy: fLV.strings.filter((x) => /五选一|半血|移动 · 瞄准|TUTORIAL/.test(x)) },
  });
  return { passed: true };
}
scenarioVisibility.profile = DESKTOP;

/* ---------- helpers for TUT-07 first-card coach ---------- */
function matchHighlightStrokes(strokes, expected, tol = 0.8) {
  const matches = [];
  for (const st of strokes) {
    if (!st.pts || st.pts.length < 2) continue;
    const xs = st.pts.map((p) => p[0]), ys = st.pts.map((p) => p[1]);
    const bb = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    const same = Math.abs(bb.x0 - expected.x0) <= tol && Math.abs(bb.y0 - expected.y0) <= tol && Math.abs(bb.x1 - expected.x1) <= tol && Math.abs(bb.y1 - expected.y1) <= tol;
    if (same) matches.push({ bounds: bb, style: st.style, lineWidth: st.lineWidth, alpha: +st.alpha.toFixed(4), ctm: st.ctm, seq: st.seq });
  }
  return matches;
}
async function probeCardDraw(b) {
  // Synchronous, read-only draw call at a chosen animation age; does not mutate cards/progress.
  return b.ev(`(() => { try {
    const age = 0.085;
    cardAge = age;
    __ONB__.clear();
    ctx.setTransform.apply(ctx, uiTf());
    drawCards();
    const r0 = cardRect(0), a0 = cardAnim(0), lk = lockRect(0), rr = rerollRect();
    const s = { W, H, tf: uiTf(), touchMode, age, showK: clamp(cardAge / 0.42, 0, 1), cardAge,
      expected: {
        card: { x0: r0.x - 2, y0: r0.y + a0.shift - 2, x1: r0.x + r0.w + 2, y1: r0.y + a0.shift + r0.h + 2 },
        lock: { x0: lk.x - 3, y0: lk.y + a0.shift - 3, x1: lk.x + lk.w + 3, y1: lk.y + a0.shift + lk.h + 3 },
        reroll: { x0: rr.x - 2, y0: rr.y - 2, x1: rr.x + rr.w + 2, y1: rr.y + rr.h + 2 },
      },
      rects: { baseCard0: r0, card0: { x: r0.x, y: r0.y + a0.shift, w: r0.w, h: r0.h }, lock0: { x: lk.x, y: lk.y + a0.shift, w: lk.w, h: lk.h }, lockFinal0: lk, reroll: rr, skip: tutCardsSkipRect() },
      strokes: __ONB__.strokes.slice(), texts: __ONB__.texts.slice()
    };
    return s;
  } catch (e) { return { error: String(e && e.stack || e) }; } })()`);
}

async function scenarioFirstCardsDesktop(b) {
  const g = 'cards';
  await clearAndLoad(b);
  await clickUI(b, 'titleBtns().start', false);
  await sleep(110);
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(70);
  const cleared = await clearFirstWaveToCards(b);
  await sleep(520);
  const s0 = await snap(b);
  await mouseMoveTo(b, 5, 700); // keep hover away from card/coach
  const frame = await captureFrame(b, 100);
  const info = await b.ev(`(() => { try { return { coachLines: tutCardsLines(), info: tutCardsInfo ? tutCardsInfo() : null }; } catch (e) { return { error: String(e) }; } })()`).catch((e) => ({ error: String(e) }));
  const coachCopy = {
    top: '新手教练：点一张卡装上 · 右上角方块=锁定 · 换一批免费',
    line1: '① 卡牌：点卡面装上，效果本局立即生效',
    line2: '② 锁定：点右上角方块，最多 5 张；锁定后每次抽卡必出',
    line3: '③ 换一批：免费重抽 5 张，不限次数，不占本次选卡',
    rerollLabel: '换一批',
    skipLabel: '跳过引导',
  };
  const expectedStrings = Object.values(coachCopy);
  const miss = textsContainAll(frame.strings, expectedStrings);
  addCheck({
    id: 'GL0-fallback-canvas2d', group: 'gl', title: 'gl=0 Canvas2D 回退：引导/首次选卡界面正常绘制，真实鼠标仍可点入教练与卡牌',
    pass: s0.glMode === false && s0.S.mode === 'cards' && s0.TUT.active === true && s0.TUT.step === 1 && miss.ok,
    details: { glMode: s0.glMode, hasGL: s0.hasGL, mode: s0.S.mode, tut: s0.TUT, coachDrawn: miss.ok, missing: miss.missing },
    evidence: [await shot(b, 'desktop_gl0_cards_coach', { viewport: b.profile.name })],
  });
  addCheck({
    id: 'TUT07-first-card-coach-copy', group: g, title: '首次普通选卡教练：非阻塞覆盖在 cards 上，顶部/三行说明齐全（免费重抽5张、不限次数、不占本次选卡）且无旧词',
    pass: !cleared.error && s0.S.mode === 'cards' && s0.TUT.active === true && s0.TUT.step === 1 && s0.paused === false && miss.ok && bannedHits(frame.strings).length === 0 && frame.strings.includes('UPGRADE') && frame.strings.includes('换一批'),
    details: { mode: s0.S.mode, tut: s0.TUT, paused: s0.paused, missing: miss.missing, banned: bannedHits(frame.strings), drawnCoachStrings: frame.strings.filter((x) => /教练|①|②|③|免费|不限次数|锁定/.test(x)), coachLinesFromPage: info.coachLines || null },
    evidence: [await shot(b, 'desktop_cards_coach_settled', { viewport: b.profile.name }), expectedStrings],
  });

  // Synchronous draw probe at early animation age: actual highlight strokes vs visible card/lock/reroll rects.
  const drawEarly = await probeCardDraw(b);
  let highlight = null;
  if (!drawEarly.error) {
    const mCard = matchHighlightStrokes(drawEarly.strokes, drawEarly.expected.card);
    const mLock = matchHighlightStrokes(drawEarly.strokes, drawEarly.expected.lock);
    const mReroll = matchHighlightStrokes(drawEarly.strokes, drawEarly.expected.reroll);
    const pick = (arr) => arr.filter((x) => x.lineWidth >= 1.9 && x.alpha > 0.01).sort((a, b) => b.alpha - a.alpha)[0] || arr[0] || null;
    highlight = { age: drawEarly.age, showK: drawEarly.showK, expected: drawEarly.expected, rects: drawEarly.rects, card: pick(mCard), lock: pick(mLock), reroll: pick(mReroll), counts: { card: mCard.length, lock: mLock.length, reroll: mReroll.length } };
    addCheck({
      id: 'TUT07-highlights-geometry', group: g, title: '首次选卡高亮：实际 Canvas 描边同时命中首卡/锁定方块/换一批，几何=可见牌面几何（随入场位移），alpha 随入场淡入',
      pass: !!highlight.card && !!highlight.lock && !!highlight.reroll && highlight.card.alpha > 0.01 && highlight.lock.alpha > 0.01 && highlight.reroll.alpha > 0.01 && highlight.card.lineWidth >= 1.9 && highlight.lock.lineWidth >= 1.9 && highlight.reroll.lineWidth >= 1.9 && drawEarly.rects.card0.y > drawEarly.rects.baseCard0.y + 2,
      details: highlight,
      evidence: [await shot(b, 'desktop_cards_early_animation_probe', { viewport: b.profile.name, note: 'after synchronous drawCards at cardAge=0.085' })],
    });
  } else {
    addCheck({ id: 'TUT07-highlights-geometry', group: g, title: '首次选卡高亮：实际 Canvas 描边同时命中首卡/锁定方块/换一批', pass: false, details: { error: drawEarly.error } });
  }

  // --- Actual early-animation click tests (mouse) ---
  const r0 = await getRect(b, 'cardRect(0)');
  await b.ev('cardAge = 0.035');
  await tapPoint(b, { x: r0.x + r0.w / 2, y: r0.y + 2 }, false);
  const staleState = await snap(b);
  const staleAge = await b.ev('cardAge');
  addCheck({
    id: 'TUT07-animation-stale-point-rejected', group: g, title: '入场动画早期（cardAge<0.42）：鼠标点未到位的静态顶部区域不误选卡，taken/进度/TUT 均不变',
    pass: staleAge < 0.42 && staleState.S.mode === 'cards' && staleState.S.runPickShown === 0 && staleState.TUT.active === true && staleState.TUT.step === 1 && JSON.stringify(staleState.cards) === JSON.stringify(s0.cards) && JSON.stringify(staleState.taken) === JSON.stringify(s0.taken),
    details: { cardAgeAtCheck: +staleAge.toFixed(3), clickUI: { x: r0.x + r0.w / 2, y: r0.y + 2 }, visibleCardTopAtAge: +(r0.y + 28 * (1 - (1 - Math.pow(1 - Math.min(1, (0.035) / 0.24), 3)))).toFixed(2), state: { mode: staleState.S.mode, shown: staleState.S.runPickShown, tut: staleState.TUT, cards: staleState.cards, taken: staleState.taken } },
  });

  // Lock during early animation: actual mouse click on current visible lock center toggles pin only.
  const firstReal = s0.cards.findIndex((id) => id && id[0] !== '_');
  const lockIndex = firstReal >= 0 ? firstReal : 0;
  const cardId = s0.cards[lockIndex];
  await b.ev('cardAge = 0.08');
  const lockRectDynamic = await getRect(b, `(() => { const l = lockRect(${lockIndex}), a = cardAnim(${lockIndex}); return { x: l.x, y: l.y + a.shift, w: l.w, h: l.h }; })()`);
  const lockPt = await uiToClient(b, { x: lockRectDynamic.x + lockRectDynamic.w / 2, y: lockRectDynamic.y + lockRectDynamic.h / 2 });
  await mouseClick(b, lockPt.x, lockPt.y);
  const lockAge = await b.ev('cardAge');
  const pinned = await snap(b);
  await b.ev('cardAge = 0.08');
  const lockRectDynamic2 = await getRect(b, `(() => { const l = lockRect(${lockIndex}), a = cardAnim(${lockIndex}); return { x: l.x, y: l.y + a.shift, w: l.w, h: l.h }; })()`);
  const lockPt2 = await uiToClient(b, { x: lockRectDynamic2.x + lockRectDynamic2.w / 2, y: lockRectDynamic2.y + lockRectDynamic2.h / 2 });
  await mouseClick(b, lockPt2.x, lockPt2.y);
  const unpinned = await snap(b);
  addCheck({
    id: 'TUT07-lock-hotspot-animation', group: g, title: '入场动画中实际点首张高亮卡的锁定方块：第一次 pin、第二次 unpin；不选卡、不改 taken/runPickShown/教练步骤',
    pass: cardId && cardId[0] !== '_' && pinned.S.mode === 'cards' && pinned.S.pins.includes(cardId) && pinned.S.runPickShown === 0 && pinned.TUT.active === true && pinned.TUT.step === 1 && JSON.stringify(pinned.taken) === JSON.stringify(s0.taken) && pinned.cards.length === s0.cards.length && !unpinned.S.pins.includes(cardId) && unpinned.S.mode === 'cards' && unpinned.S.runPickShown === 0 && JSON.stringify(unpinned.taken) === JSON.stringify(s0.taken) && pinned.paused === false && pinned.S.score === s0.S.score,
    details: { lockIndex, cardId, cardAgeAtCheck: +lockAge.toFixed(3), lockRectDynamic, visibleHighlightLock: highlight?.rects?.lock0 || null, afterFirst: { pins: pinned.S.pins, shown: pinned.S.runPickShown, tut: pinned.TUT, taken: pinned.taken, mode: pinned.S.mode }, afterSecond: { pins: unpinned.S.pins, shown: unpinned.S.runPickShown, taken: unpinned.taken, mode: unpinned.S.mode } },
  });

  // Reroll 4 times (including early animation) actual clicks: cards change, zero costs/new currency fields, coach stays.
  const rerollRuns = [];
  let rerollChangedCount = 0;
  for (let i = 0; i < 4; i++) {
    await b.ev(`cardAge = ${i === 0 ? '0.10' : '0.40'}`);
    const before = await snap(b);
    await mouseMoveTo(b, 8, 690);
    const rrClient = await clientOfRect(b, 'rerollRect()');
    await mouseClick(b, rrClient.client.x, rrClient.client.y);
    await sleep(70);
    const after = await snap(b);
    const changed = JSON.stringify(after.cards) !== JSON.stringify(before.cards);
    if (changed) rerollChangedCount++;
    const beforeSavedOpt = parseSavedOpt(before), afterSavedOpt = parseSavedOpt(after);
    rerollRuns.push({ attempt: i + 1, changed, cardsBefore: before.cards, cardsAfter: after.cards, shownBefore: before.S.runPickShown, shownAfter: after.S.runPickShown, scoreBefore: before.S.score, scoreAfter: after.S.score, takenSame: JSON.stringify(before.taken) === JSON.stringify(after.taken), optSame: JSON.stringify(beforeSavedOpt) === JSON.stringify(afterSavedOpt), optKeysSame: JSON.stringify(before.optKeys) === JSON.stringify(after.optKeys), sKeysSame: JSON.stringify(before.sKeys) === JSON.stringify(after.sKeys), mode: after.S.mode, tut: after.TUT, runPicks: after.S.runPicks });
  }
  const afterReroll = await snap(b);
  const fAfterReroll = await captureFrame(b, 90);
  addCheck({
    id: 'TUT07-reroll-free-unlimited', group: g, title: '换一批实际点击（含入场早期，连点4次）：免费不限次——牌面刷新且 runPickShown 仍0、taken/分数/OPT键值不变、教练保留',
    pass: rerollChangedCount >= 1 && rerollRuns.every((r) => r.shownAfter === 0 && r.shownBefore === 0 && r.scoreAfter === r.scoreBefore && r.takenSame && r.optSame && r.optKeysSame && r.sKeysSame && r.mode === 'cards' && r.tut.active === true && r.tut.step === 1 && r.runPicks === 1) && afterReroll.S.mode === 'cards' && afterReroll.TUT.active === true && afterReroll.TUT.step === 1 && afterReroll.paused === false && textsContainAll(fAfterReroll.strings, expectedStrings).ok && !afterReroll.optKeys.some((k) => /coin|gold|currency|rerollCost|rerollCount|money|credit/i.test(k)) && !afterReroll.sKeys.some((k) => /coin|gold|currency|rerollCost|rerollCount|money|credit/i.test(k)),
    details: { rerollChangedCount, attempts: rerollRuns, finalShown: afterReroll.S.runPickShown, finalTaken: afterReroll.taken, finalScore: afterReroll.S.score, coachStillDrawn: textsContainAll(fAfterReroll.strings, expectedStrings).ok, newCurrencyLikeKeys: { OPT: afterReroll.optKeys.filter((k) => /coin|gold|currency|rerollCost|money|credit/i.test(k)), S: afterReroll.sKeys.filter((k) => /coin|gold|currency|rerollCost|money|credit/i.test(k)) } },
  });

  // Early animation valid center click picks the visible card, which must be the one actually under the pointer.
  const earlyBefore = await snap(b);
  await mouseMoveTo(b, 8, 690);
  await b.ev('cardAge = 0.06');
  const pickIdx = 0;
  const dyBefore = await b.ev(`cardAnim(${pickIdx}).shift`);
  const earlyRectDyn = await getRect(b, `(() => { const r = cardRect(${pickIdx}), a = cardAnim(${pickIdx}); return { x: r.x, y: r.y + a.shift, w: r.w, h: r.h }; })()`);
  const earlyCenter = await uiToClient(b, { x: earlyRectDyn.x + earlyRectDyn.w / 2, y: earlyRectDyn.y + earlyRectDyn.h / 2 });
  // move+click: a mouseMoved inside hover region lifts drawn/hit card by 4px, still contains the center point.
  await mouseMoveTo(b, earlyCenter.x, earlyCenter.y);
  await b.ev('cardAge = 0.06');
  const earlyDrawnAge = await b.ev('cardAge');
  const dyAfterHover = await b.ev(`cardClickDy(${pickIdx}, {x:${earlyRectDyn.x + earlyRectDyn.w / 2}, y:${earlyRectDyn.y + earlyRectDyn.h / 2}}) - 0`);
  const earlyRectHover = await getRect(b, `(() => { const r = cardRect(${pickIdx}), a = cardAnim(${pickIdx}); return { x: r.x, y: r.y + a.shift - 4, w: r.w, h: r.h }; })()`);
  await mouseClick(b, earlyCenter.x, earlyCenter.y);
  const earlyAfter = await snap(b);
  const pickedId = earlyBefore.cards[pickIdx];
  addCheck({
    id: 'TUT07-animation-valid-card-click', group: g, title: '入场动画早期实际点击可见首卡中心：命中当前位移后的真正牌面（含 hover 上移），只加所选卡、进度1、进入 between/step2',
    pass: earlyDrawnAge < 0.42 && dyBefore > 2 && earlyAfter.S.mode === 'between' && earlyAfter.S.runPickShown === 1 && (earlyAfter.taken[pickedId] || 0) === ((earlyBefore.taken[pickedId] || 0) + 1) && earlyAfter.TUT.active === true && earlyAfter.TUT.step === 2 && earlyAfter.S.score === earlyBefore.S.score,
    details: { pickedId, cardAgeAtClick: +earlyDrawnAge.toFixed(3), shiftBeforeHover: +dyBefore.toFixed(2), hoveredClickDy: +dyAfterHover.toFixed(2), rawEarlyRect: earlyRectDyn, hoveredVisibleRect: earlyRectHover, clickUI: { x: earlyRectDyn.x + earlyRectDyn.w / 2, y: earlyRectDyn.y + earlyRectDyn.h / 2 }, beforeTaken: earlyBefore.taken[pickedId] || 0, afterTaken: earlyAfter.taken, shown: earlyAfter.S.runPickShown, mode: earlyAfter.S.mode, tut: earlyAfter.TUT },
    evidence: [await shot(b, 'desktop_after_first_card_pick', { viewport: b.profile.name })],
  });
  return { passed: true };
}
scenarioFirstCardsDesktop.profile = DESKTOP;

/* ---------- 7. BOSS W10 three-pick progress + cards refresh continuity ---------- */
async function scenarioBossTriple(b) {
  const g = 'cards';
  const legacyDone = { vol: 0.3, perf: 1, music: 0.4, diff: 1, tutorialDone: true, tutorial: { version: 2, done: true, skipped: false, step: 3, seen: {}, input: 'auto', replayCount: 0 } };
  await prepareStorageAndNavigate(b, urlFor(), { 'tincan.opt': JSON.stringify(legacyDone) });
  await clickUI(b, 'titleBtns().start', false);
  await sleep(120);
  const w10 = await b.ev(`(() => { try { jumpTo(10); spawnQ.length = 0; enemies.length = 0; spawnLater.length = 0; checkWave(); return { ok: true, mode: S.mode, wave: S.wave, runPicks: S.runPicks, runPickShown: S.runPickShown, cards: cards.map(c => c.id), tut: { active: TUT.active, step: TUT.step }, picksFn: picksForWave(10) }; } catch (e) { return { error: String(e && e.stack || e) }; } })()`);
  await sleep(520);
  const s1 = await snap(b);
  const f1 = await captureFrame(b, 100);
  const shot1 = await shot(b, 'desktop_boss_1of3', { viewport: b.profile.name });
  const tag1 = f1.strings.filter((x) => x.includes('BOSS 奖励'));
  addCheck({
    id: 'TUT07-boss-progress-1of3', group: g, title: 'W10 清场进入选卡：全体玩家（含老档）顶部显示「BOSS 奖励 1/3」，runPicks=3/runPickShown=0（非新手不弹新手教练）',
    pass: w10.ok && s1.S.mode === 'cards' && s1.S.wave === 10 && s1.S.runPicks === 3 && w10.picksFn === 3 && s1.S.runPickShown === 0 && s1.TUT.active === false && s1.paused === false && tag1.some((x) => x.includes('BOSS 奖励 1/3')) && !someIncludes(f1.strings, '新手教练：') && bannedHits(f1.strings).length === 0,
    details: { setup: w10, state: { mode: s1.S.mode, wave: s1.S.wave, runPicks: s1.S.runPicks, runPickShown: s1.S.runPickShown, tut: s1.TUT, cards: s1.cards }, pickTags: tag1 },
    evidence: [shot1],
  });
  // Pick #1 actual click.
  await mouseMoveTo(b, 8, 690);
  const pickCenter = async () => { const r = await getRect(b, `(() => { const r = cardRect(0), a = cardAnim(0); return { x: r.x, y: r.y + a.shift - 4, w: r.w, h: r.h }; })()`); return uiToClient(b, { x: r.x + r.w / 2, y: r.y + r.h / 2 }); };
  let c = await pickCenter(); await mouseClick(b, c.x, c.y); await sleep(130);
  const p1 = await snap(b);
  const chosen1 = s1.cards[0];
  await sleep(480);
  const f2 = await captureFrame(b, 100);
  const tag2 = f2.strings.filter((x) => x.includes('BOSS 奖励'));
  const shot2 = await shot(b, 'desktop_boss_2of3', { viewport: b.profile.name });
  addCheck({
    id: 'TUT07-boss-progress-2of3', group: g, title: '实际点选第1张后：runPickShown=1、仍在 cards 并刷新牌面，顶部变「BOSS 奖励 2/3」，taken 仅所选+1',
    pass: p1.S.mode === 'cards' && p1.S.runPicks === 3 && p1.S.runPickShown === 1 && p1.cards.length === 5 && (p1.taken[chosen1] || 0) === ((s1.taken[chosen1] || 0) + 1) && p1.TUT.active === false && tag2.some((x) => x.includes('BOSS 奖励 2/3')) && !tag2.some((x) => x.includes('1/3')) && !tag2.some((x) => x.includes('3/3')),
    details: { chosen: chosen1, state: { mode: p1.S.mode, runPicks: p1.S.runPicks, runPickShown: p1.S.runPickShown, cards: p1.cards, taken: p1.taken }, pickTags: tag2 },
    evidence: [shot2],
  });
  // Refresh while cards at 2/3: must resume same pick stage & cards.
  const rawBeforeRefresh = p1.storage.run;
  await reload(b);
  const title = await snap(b);
  const resumeLabel = await b.ev(`titleBtns().resume && titleBtns().resume.label`);
  await clickUI(b, 'titleBtns().resume', false);
  await sleep(160);
  const rr = await snap(b);
  const fr = await captureFrame(b, 100);
  const tagR = fr.strings.filter((x) => x.includes('BOSS 奖励'));
  addCheck({
    id: 'TUT07-boss-cards-refresh-continuity', group: g, title: 'BOSS 三连选第2/3阶段刷新→继续：仍 cards/W10/runPicks=3/runPickShown=1，已抽牌面不重抽不丢，仍显示 2/3',
    pass: title.S.mode === 'title' && /继续 · 第 10 波/.test(resumeLabel || '') && rr.S.mode === 'cards' && rr.S.wave === 10 && rr.S.runPicks === 3 && rr.S.runPickShown === 1 && JSON.stringify(rr.cards) === JSON.stringify(p1.cards) && JSON.stringify(rr.taken) === JSON.stringify(p1.taken) && rr.TUT.active === false && rr.paused === false && tagR.some((x) => x.includes('BOSS 奖励 2/3')) && parseSavedRun(p1)?.cards?.join(',') === p1.cards.join(','),
    details: { resumeLabel, beforeRefresh: { cards: p1.cards, shown: 1 }, afterResume: { mode: rr.S.mode, wave: rr.S.wave, runPicks: rr.S.runPicks, runPickShown: rr.S.runPickShown, cards: rr.cards, taken: rr.taken, tut: rr.TUT }, pickTags: tagR },
  });
  // Pick #2 actual click → 3/3.
  await sleep(450);
  await mouseMoveTo(b, 8, 690);
  c = await pickCenter(); await mouseClick(b, c.x, c.y); await sleep(130);
  const p2 = await snap(b);
  const chosen2 = rr.cards[0];
  await sleep(480);
  const f3 = await captureFrame(b, 100);
  const tag3 = f3.strings.filter((x) => x.includes('BOSS 奖励'));
  const shot3 = await shot(b, 'desktop_boss_3of3', { viewport: b.profile.name });
  addCheck({
    id: 'TUT07-boss-progress-3of3', group: g, title: '实际点选第2张后：runPickShown=2、cards 刷新，顶部变「BOSS 奖励 3/3」',
    pass: p2.S.mode === 'cards' && p2.S.runPicks === 3 && p2.S.runPickShown === 2 && p2.cards.length === 5 && (p2.taken[chosen2] || 0) === ((rr.taken[chosen2] || 0) + 1) && tag3.some((x) => x.includes('BOSS 奖励 3/3')) && !tag3.some((x) => x.includes('2/3')),
    details: { chosen: chosen2, state: { mode: p2.S.mode, runPicks: p2.S.runPicks, runPickShown: p2.S.runPickShown, cards: p2.cards, taken: p2.taken }, pickTags: tag3 },
    evidence: [shot3],
  });
  // Pick #3 actual click → between with shown=3.
  await sleep(450);
  await mouseMoveTo(b, 8, 690);
  c = await pickCenter(); await mouseClick(b, c.x, c.y); await sleep(150);
  const p3 = await snap(b);
  const chosen3 = p2.cards[0];
  const fEnd = await captureFrame(b, 100);
  addCheck({
    id: 'TUT07-boss-triple-complete', group: g, title: '实际点选第3张后：三连选结束→between，runPickShown=3/3，三张各记入 taken，cards 清空且无残留进度提示',
    pass: p3.S.mode === 'between' && p3.S.wave === 10 && p3.S.runPicks === 3 && p3.S.runPickShown === 3 && p3.cards.length === 0 && (p3.taken[chosen3] || 0) === ((p2.taken[chosen3] || 0) + 1) && !someIncludes(fEnd.strings, 'BOSS 奖励') && !someIncludes(fEnd.strings, 'UPGRADE') && p3.TUT.active === false,
    details: { chosen: [chosen1, chosen2, chosen3], finalTaken: p3.taken, mode: p3.S.mode, runPicks: p3.S.runPicks, runPickShown: p3.S.runPickShown, remainingCards: p3.cards, lingeringTags: fEnd.strings.filter((x) => x.includes('BOSS 奖励') || x.includes('UPGRADE')) },
  });
  return { passed: true };
}
scenarioBossTriple.profile = DESKTOP;

/* ---------- 7b. GL=1 (WebGL) overlay parity ---------- */
async function scenarioGL1(b) {
  const g = 'gl';
  const gl1Url = fileUrl + '?gl=1&qlt=1';
  await prepareStorageAndNavigate(b, gl1Url, {});
  await clickUI(b, 'titleBtns().start', false);
  await sleep(260);
  const s0 = await snap(b);
  const f0 = await captureFrame(b, 160);
  const shot0 = await shot(b, 'gl1_step0_coach', { viewport: b.profile.name, gl: 1 });
  const kbLine = 'WASD 移动 · 鼠标瞄准 · 按住左键开火';
  addCheck({
    id: 'GL1-step0-overlay-copy', group: g, title: 'GL=1 3D 路径：新装 W1 step0 的 Canvas2D 教练层照常显示键鼠文案/按钮，WebGL 实际启用',
    pass: s0.glMode === true && s0.hasGL === true && s0.S.mode === 'play' && s0.TUT.active === true && s0.TUT.step === 0 && f0.strings.includes(kbLine) && f0.strings.includes('知道了') && f0.strings.includes('跳过引导') && bannedHits(f0.strings).length === 0,
    details: { glMode: s0.glMode, hasGL: s0.hasGL, mode: s0.S.mode, tut: s0.TUT, hasKbLine: f0.strings.includes(kbLine), banned: bannedHits(f0.strings) },
    evidence: [shot0],
  });
  // Same tutorial protection with GL active.
  await simVisibility(b, true);
  const h = await snap(b);
  await simVisibility(b, false);
  const v = await snap(b);
  const fv = await captureFrame(b, 120);
  addCheck({
    id: 'GL1-visibility-no-pause', group: g, title: 'GL=1 路径：step0 中 hidden→visible 不置 paused、无暂停面板覆盖，教练仍显示',
    pass: s0.glMode === true && h.paused === false && h.resumeTutorialOnReturn === true && v.paused === false && v.resumeTutorialOnReturn === false && v.TUT.active === true && v.TUT.step === 0 && v.S.mode === 'play' && !fv.strings.includes('PAUSED') && fv.strings.includes(kbLine),
    details: { hidden: { paused: h.paused, resumeFlag: h.resumeTutorialOnReturn }, visible: { paused: v.paused, resumeFlag: v.resumeTutorialOnReturn, tut: v.TUT, mode: v.S.mode }, pauseText: fv.strings.filter((x) => x === 'PAUSED' || x === '暂停') },
  });
  // Actual click OK → clear W1 → cards coach under GL.
  await clickUI(b, 'tutPlayButtons().ok', false);
  await sleep(100);
  const cl = await clearFirstWaveToCards(b);
  await sleep(560);
  const sc = await snap(b);
  const fc = await captureFrame(b, 140);
  const shotC = await shot(b, 'gl1_cards_coach', { viewport: b.profile.name, gl: 1 });
  const cardCoachExpected = ['新手教练：点一张卡装上 · 右上角方块=锁定 · 换一批免费', '① 卡牌：点卡面装上，效果本局立即生效', '② 锁定：点右上角方块，最多 5 张；锁定后每次抽卡必出', '③ 换一批：免费重抽 5 张，不限次数，不占本次选卡'];
  const cm = textsContainAll(fc.strings, cardCoachExpected);
  await mouseMoveTo(b, 8, 690);
  await clickUI(b, await currentCardCenterExpr(0, false), false);
  await sleep(140);
  const picked = await snap(b);
  addCheck({
    id: 'GL1-cards-coach-click', group: g, title: 'GL=1 路径：首次选卡教练全文显示、实际点卡生效，runPickShown 1/1、TUT step2、between，未因 3D 叠层丢交互',
    pass: sc.glMode === true && !cl.error && sc.S.mode === 'cards' && sc.TUT.active === true && sc.TUT.step === 1 && sc.paused === false && cm.ok && bannedHits(fc.strings).length === 0 && picked.glMode === true && picked.S.mode === 'between' && picked.S.runPickShown === 1 && picked.TUT.step === 2,
    details: { glMode: sc.glMode, cardsMode: sc.S.mode, tut: sc.TUT, missingCoach: cm.missing, banned: bannedHits(fc.strings), picked: { glMode: picked.glMode, mode: picked.S.mode, shown: picked.S.runPickShown, tut: picked.TUT, taken: picked.taken } },
    evidence: [shotC],
  });
  return { passed: true };
}
scenarioGL1.profile = DESKTOP;

/* ---------- 8. Copy / numeric consistency static + function checks ---------- */
async function scenarioCopyAudit(b) {
  const g = 'copy';
  // Static candidate text audit for old player-visible words.
  const legacyLines = [];
  const lines = sourceText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('五选一') || lines[i].includes('半血')) legacyLines.push({ line: i + 1, text: lines[i].trim().slice(0, 240) });
  }
  addCheck({
    id: 'TUT09-static-legacy-words', group: g, title: '静态文案审校：候选源码不含旧词「五选一」「半血」',
    pass: legacyLines.length === 0,
    details: { occurrences: legacyLines.length, legacyLines },
  });

  await clearAndLoad(b);
  const res = await b.ev(`(() => { try {
    const out = { hasBossRule: typeof bossRuleLine === 'function', hasPicks: typeof picksForWave === 'function', hasThreshold: typeof bossPhase2Threshold === 'function' };
    if (!out.hasBossRule || !out.hasPicks || !out.hasThreshold) return out;
    const old = OPT.diff; out.diffs = {};
    for (let d = 0; d < 3; d++) { OPT.diff = d; out.diffs[d] = { name: DIFF[d].n, phase2: DIFF[d].phase2, threshold: bossPhase2Threshold(), line: bossRuleLine() }; }
    OPT.diff = old;
    out.picks = {}; for (const w of [1,2,9,10,11,20,30,40,99,100]) out.picks[w] = picksForWave(w);
    out.thresholdFnSrc = String(bossPhase2Threshold).slice(0, 300);
    return out;
  } catch (e) { return { error: String(e && e.stack || e) }; } })()`);
  const d = res.diffs || {};
  const expected = [{ name: '简单', p: 0.40, pct: '简单 40%' }, { name: '普通', p: 0.50, pct: '普通 50%' }, { name: '困难', p: 0.60, pct: '困难 60%' }];
  const diffsOk = expected.every((e, i) => d[i] && d[i].phase2 === e.p && d[i].threshold === e.p && d[i].line.includes('本局 ' + e.name + ' ' + Math.round(e.p * 100) + '%') && d[i].line.includes('简单 40% / 普通 50% / 困难 60%') && d[i].line.includes('残血') && !d[i].line.includes('半血') && !d[i].line.includes('五选一'));
  const picksOk = res.picks && [1,2,9,11].every((w) => res.picks[w] === 1) && [10,20,30,40,100].every((w) => res.picks[w] === 3);
  addCheck({
    id: 'TUT09-boss-rule-single-source', group: g, title: '三档 BOSS 二阶段阈值同源：DIFF.phase2=bossPhase2Threshold=40/50/60%，bossRuleLine 标明本局档位且用「残血」；picksForWave 10倍数=3其余=1',
    pass: res.hasBossRule && res.hasPicks && res.hasThreshold && diffsOk && picksOk,
    details: { diffs: d, picks: res.picks, diffsOk, picksOk, error: res.error },
  });
  return { passed: true };
}
scenarioCopyAudit.profile = DESKTOP;

/* ---------- 9. Mobile 844x390 touch scenarios (1x and 2x) ---------- */
async function scenarioMobile(profile, b) {
  const dprTag = profile.dpr === 1 ? 'dpr1' : 'dpr2';
  const g = 'mobile';
  await clearAndLoad(b);
  const title = await snap(b);
  // Start with real touch.
  await clickUI(b, 'titleBtns().start', true);
  await sleep(140);
  const s0 = await snap(b);
  const f0 = await captureFrame(b, 100);
  const layout0 = await (async () => {
    const data = await b.ev(`(() => { try { const info = tutCoachInfo(); if (!info) return { error: 'no coach info' }; return { panel: tutCoachRect(), buttons: tutPlayButtons(), info, touchKind: tutInputKind(), rects: { title: titleBtns() } }; } catch (e) { return { error: String(e) }; } })()`);
    if (data.error) return { error: data.error };
    const lm = layoutMetrics(s0, f0.texts, data.panel, data.buttons, { labels: { ok: data.info.ok, skip: '跳过引导', input: `切换为${data.touchKind === 'touch' ? '键鼠' : '触屏'}说明` }, lines: [data.info.title, ...data.info.lines] });
    return { ...lm, panelData: data.panel, info: data.info, inputKind: data.touchKind };
  })();
  const touchLine0 = '左半屏拖动移动 · 右半屏按住拖动瞄准并开火';
  const kbMain0 = 'WASD 移动 · 鼠标瞄准 · 按住左键开火';
  const step0copyOk = f0.strings.includes(touchLine0) && !f0.strings.includes(kbMain0) && f0.strings.includes('切换为键鼠说明') && !someIncludes(f0.strings, 'WASD 移动') && !someIncludes(f0.strings, '鼠标瞄准') && bannedHits(f0.strings).length === 0;
  addCheck({
    id: `TUT02-${dprTag}-touch-step0-copy`, group: g, title: `844×390@${profile.dpr}x 触控首进 step0：仅触屏主文案，不出现键鼠主行，无旧词`,
    pass: s0.vw === 844 && s0.vh === 390 && s0.dpr === profile.dpr && s0.S.mode === 'play' && s0.TUT.active === true && s0.TUT.step === 0 && touchLine0 && f0.strings.includes(touchLine0) && !f0.strings.includes(kbMain0) && !someIncludes(f0.strings, 'WASD 移动') && !someIncludes(f0.strings, '鼠标瞄准') && !someIncludes(f0.strings, '按住左键开火') && f0.strings.includes('切换为键鼠说明') && bannedHits(f0.strings).length === 0,
    details: { viewport: { vw: s0.vw, vh: s0.vh, dpr: s0.dpr, cvW: s0.cvW, cvH: s0.cvH, W: s0.W, H: s0.H, tf: s0.tf, coarse: s0.coarse, touchPoints: s0.touchPoints, touchMode: s0.touchMode, recentInput: s0.recentInput, inputKind: layout0.inputKind }, expectedTouch: touchLine0, drawn: f0.strings.filter((x) => /左半屏|右半屏|WASD|鼠标|切换|知道了|跳过引导/.test(x)), banned: bannedHits(f0.strings) },
    evidence: [await shot(b, `${dprTag}_step0_touch`, { viewport: profile.name, rect: layout0.panelData })],
  });
  const step0LayoutOk = layout0 && !layout0.error && layout0.issues.length === 0 && layout0.panel?.insideUI && Object.values(layout0.buttons).every((x) => x.insideUI && x.labelFits === true);
  addCheck({
    id: `TUT12-${dprTag}-step0-layout-clickable`, group: g, title: `844×390@${profile.dpr}x 引导 step0：教练面板/三按钮在画布内、标签不溢出、面板文字不压按钮；触控真实可点`,
    pass: !!layout0 && !layout0.error && step0LayoutOk,
    details: layout0 && !layout0.error ? { W: layout0.W, H: layout0.H, cv: [layout0.cvW, layout0.cvH], cssScale: layout0.cssScale, panel: layout0.panel, buttons: layout0.buttons, targetSizes: layout0.targetSizes, minCssDim: layout0.minCssDim, p1Targets44: layout0.p1Targets44, issues: layout0.issues } : layout0,
  });

  // Touch button clickability on step0: input toggle (twice), skip is tested after reload later; here OK advances.
  await clickUI(b, 'tutPlayButtons().input', true);
  await sleep(100);
  const toggledKb = await snap(b);
  const fKb = await captureFrame(b, 90);
  await clickUI(b, 'tutPlayButtons().input', true);
  await sleep(100);
  const toggledTouch = await snap(b);
  const fTouch = await captureFrame(b, 90);
  addCheck({
    id: `TUT02-${dprTag}-touch-manual-toggle-tap`, group: g, title: `844×390@${profile.dpr}x 触控实际点「切换说明」：触屏→键鼠文案→触屏文案，OPT.input 持久化切换`,
    pass: toggledKb.OPT.tutorial.input === 'kb' && fKb.strings.includes(kbMain0) && !fKb.strings.includes(touchLine0) && fKb.strings.includes('切换为触屏说明') && toggledTouch.OPT.tutorial.input === 'touch' && fTouch.strings.includes(touchLine0) && !fTouch.strings.includes(kbMain0) && toggledTouch.TUT.active === true && toggledTouch.TUT.step === 0 && parseSavedOpt(toggledTouch)?.tutorial?.input === 'touch',
    details: { kb: { inputPref: toggledKb.OPT.tutorial.input, hasKb: fKb.strings.includes(kbMain0), hasTouch: fKb.strings.includes(touchLine0) }, touch: { inputPref: toggledTouch.OPT.tutorial.input, storedPref: parseSavedOpt(toggledTouch)?.tutorial?.input, hasTouch: fTouch.strings.includes(touchLine0), hasKb: fTouch.strings.includes(kbMain0) } },
  });
  // Tap OK → step1, clear W1 → cards.
  await clickUI(b, 'tutPlayButtons().ok', true);
  await sleep(100);
  const step1 = await snap(b);
  await clearFirstWaveToCards(b);
  await sleep(540);
  const cardsState = await snap(b);
  const fCards = await captureFrame(b, 100);
  const cardsCopy = {
    top: '新手教练：点一张卡装上 · 右上角方块=锁定 · 换一批免费',
    l1: '① 卡牌：点卡面装上，效果本局立即生效',
    l2: '② 锁定：点右上角方块，最多 5 张；锁定后每次抽卡必出',
    l3: '③ 换一批：免费重抽 5 张，不限次数，不占本次选卡',
  };
  const cardsLayout = await (async () => {
    const data = await b.ev(`(() => { try { const cs = cardSize(); const rs = []; for (let i=0;i<cards.length;i++) { const r=cardRect(i), a=cardAnim(i); rs.push({x:r.x,y:r.y+a.shift,w:r.w,h:r.h}); } const reroll=rerollRect(); return { cs, cards:rs, locks:cards.map((c,i)=>{const l=lockRect(i),a=cardAnim(i);return {x:l.x,y:l.y+a.shift,w:l.w,h:l.h};}), reroll, skip:tutCardsSkipRect(), lines:tutCardsLines(), textYs:(()=>{const rr=rerollRect(),compact=H<520,fs=compact?11:14,lh=compact?15:20,y0=rr.y+rr.h+(compact?6:12)+fs;return tutCardsLines().map((_,i)=>y0+i*lh);})(), H, W }; } catch(e){ return {error:String(e)}; } })()`);
    if (data.error) return data;
    const tf = cardsState.tf, cssScaleX = tf[0] * cardsState.cvCss.w / cardsState.cvW, cssScaleY = tf[3] * cardsState.cvCss.h / cardsState.cvH;
    const inside = (r) => r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= cardsState.W + 0.5 && r.y + r.h <= cardsState.H + 0.5;
    const issues = [];
    for (let i = 0; i < data.cards.length; i++) {
      if (!inside(data.cards[i])) issues.push(`card${i}:outside-ui`);
      if (!inside(data.locks[i])) issues.push(`lock${i}:outside-ui`);
      if (!cardsState.cards[i] || cardsState.cards[i][0] === '_') continue;
      const lr = data.locks[i]; if (lr.w < 1 || lr.h < 1) issues.push(`lock${i}:zero`);
    }
    if (!inside(data.reroll)) issues.push('reroll:outside-ui');
    if (!inside(data.skip)) issues.push('skip:outside-ui');
    const byText = new Map(fCards.texts.map((t) => [t.text, t]));
    const lines = [];
    for (const expected of data.lines) {
      const t = byText.get(expected);
      if (!t) { issues.push('line:missing:' + expected.slice(0, 20)); lines.push({ expected, missing: true }); continue; }
      const x0 = t.x - t.width / 2, x1 = t.x + t.width / 2, px = parseFloat((/([0-9.]+)px/.exec(t.font) || [0, '0'])[1]);
      const y0 = t.y - px * 0.86, y1 = t.y + px * 0.25;
      if (x0 < -0.5 || x1 > cardsState.W + 0.5 || y0 < -0.5 || y1 > cardsState.H + 0.5) issues.push('line:outside-screen:' + expected.slice(0, 18));
      if (y0 < data.reroll.y + data.reroll.h - 0.5) issues.push('line:overlaps-reroll:' + expected.slice(0, 18));
      lines.push({ expected, x0: +x0.toFixed(2), x1: +x1.toFixed(2), y0: +y0.toFixed(2), y1: +y1.toFixed(2), width: +t.width.toFixed(2), fontPx: px, color: t.style });
    }
    const skipT = byText.get('跳过引导');
    const skipLabelFits = skipT ? (skipT.x - skipT.width / 2 >= data.skip.x - 1.5 && skipT.x + skipT.width / 2 <= data.skip.x + data.skip.w + 1.5) : false;
    if (!skipLabelFits) issues.push('skip:label-missing-or-overflow');
    const rerollT = byText.get('换一批');
    const rerollLabelFits = rerollT ? (rerollT.x - rerollT.width / 2 >= data.reroll.x - 1.5 && rerollT.x + rerollT.width / 2 <= data.reroll.x + data.reroll.w + 1.5) : false;
    if (!rerollLabelFits) issues.push('reroll:label-missing-or-overflow');
    const firstReal = cardsState.cards.findIndex((id) => id && id[0] !== '_');
    const li = firstReal >= 0 ? firstReal : 0;
    const lockCss = { w: +(data.locks[li].w * cssScaleX).toFixed(2), h: +(data.locks[li].h * cssScaleY).toFixed(2) };
    const rerollCss = { w: +(data.reroll.w * cssScaleX).toFixed(2), h: +(data.reroll.h * cssScaleY).toFixed(2) };
    const skipCss = { w: +(data.skip.w * cssScaleX).toFixed(2), h: +(data.skip.h * cssScaleY).toFixed(2) };
    return { ...data, linesParsed: lines, rerollLabelFits, skipLabelFits, lockCss, rerollCss, skipCss, issues, cssScale: [+cssScaleX.toFixed(4), +cssScaleY.toFixed(4)], targetSizes: { lock: lockCss, reroll: rerollCss, skip: skipCss, card: { w: +(data.cards[0].w * cssScaleX).toFixed(2), h: +(data.cards[0].h * cssScaleY).toFixed(2) } }, p1Targets44: Object.values({ lock: lockCss, reroll: rerollCss, skip: skipCss }).every((v) => v.w >= 44 && v.h >= 44) };
  })();
  const cardsMissing = textsContainAll(fCards.strings, Object.values(cardsCopy));
  addCheck({
    id: `TUT07-${dprTag}-cards-coach-layout-copy`, group: g, title: `844×390@${profile.dpr}x 首次选卡教练：顶部/三行/换一批/跳过均在屏内且不重叠牌面/重抽按钮，无旧词`,
    pass: step1.TUT.step === 1 && cardsState.S.mode === 'cards' && cardsState.TUT.active === true && cardsState.TUT.step === 1 && cardsState.paused === false && cardsMissing.ok && bannedHits(fCards.strings).length === 0 && cardsLayout && !cardsLayout.error && cardsLayout.issues.length === 0,
    details: cardsLayout && !cardsLayout.error ? { state: { mode: cardsState.S.mode, W: cardsState.W, H: cardsState.H, tf: cardsState.tf, cards: cardsState.cards }, missing: cardsMissing.missing, banned: bannedHits(fCards.strings), cards: cardsLayout.cards, locks: cardsLayout.locks, reroll: cardsLayout.reroll, skip: cardsLayout.skip, lines: cardsLayout.linesParsed, rerollLabelFits: cardsLayout.rerollLabelFits, skipLabelFits: cardsLayout.skipLabelFits, targetSizes: cardsLayout.targetSizes, p1Targets44: cardsLayout.p1Targets44, issues: cardsLayout.issues } : cardsLayout,
    evidence: [await shot(b, `${dprTag}_cards_coach`, { viewport: profile.name })],
  });

  // Actual touch taps on lock, reroll, then early animation stale & visible center pick.
  const realIdx = cardsState.cards.findIndex((id) => id && id[0] !== '_');
  const idx = realIdx >= 0 ? realIdx : 0, id = cardsState.cards[idx];
  const lockExpr = `(() => { const l=lockRect(${idx}), a=cardAnim(${idx}); return { x:l.x, y:l.y+a.shift, w:l.w, h:l.h }; })()`;
  await clickUI(b, lockExpr, true); await sleep(85);
  const locked = await snap(b);
  await clickUI(b, lockExpr, true); await sleep(85);
  const unlocked = await snap(b);
  addCheck({
    id: `TUT07-${dprTag}-touch-lock-tap`, group: g, title: `844×390@${profile.dpr}x 触控实际点锁定方块：pin↔unpin，可点且不选卡/不改进度/教练保留`,
    pass: id && locked.S.pins.includes(id) && locked.S.runPickShown === 0 && locked.S.mode === 'cards' && locked.TUT.step === 1 && JSON.stringify(locked.taken) === JSON.stringify(cardsState.taken) && !unlocked.S.pins.includes(id) && unlocked.S.runPickShown === 0 && unlocked.S.mode === 'cards' && JSON.stringify(unlocked.taken) === JSON.stringify(cardsState.taken) && JSON.stringify(locked.cards) === JSON.stringify(cardsState.cards),
    details: { idx, id, afterLock: { pins: locked.S.pins, shown: locked.S.runPickShown, mode: locked.S.mode, taken: locked.taken, cardsSame: JSON.stringify(locked.cards) === JSON.stringify(cardsState.cards) }, afterUnlock: { pins: unlocked.S.pins, shown: unlocked.S.runPickShown, mode: unlocked.S.mode, taken: unlocked.taken } },
  });
  // Reroll 2 taps: free, coach remains.
  const rrSteps = [];
  for (let i = 0; i < 2; i++) {
    const before = await snap(b);
    await clickUI(b, 'rerollRect()', true); await sleep(85);
    const after = await snap(b);
    rrSteps.push({ changed: JSON.stringify(before.cards) !== JSON.stringify(after.cards), shown: after.S.runPickShown, score: after.S.score, scoreBefore: before.S.score, takenSame: JSON.stringify(before.taken) === JSON.stringify(after.taken), mode: after.S.mode, tut: after.TUT, optSame: JSON.stringify(parseSavedOpt(before)) === JSON.stringify(parseSavedOpt(after)) });
  }
  const fAfterRR = await captureFrame(b, 90);
  addCheck({
    id: `TUT07-${dprTag}-touch-reroll-tap`, group: g, title: `844×390@${profile.dpr}x 触控实际点「换一批」：牌面刷新、仍 cards/step1、进度0/分数与taken/OPT不变、教练仍在（免费）`,
    pass: rrSteps.some((x) => x.changed) && rrSteps.every((x) => x.shown === 0 && x.score === x.scoreBefore && x.takenSame && x.mode === 'cards' && x.tut.active === true && x.tut.step === 1 && x.optSame) && textsContainAll(fAfterRR.strings, Object.values(cardsCopy)).ok,
    details: { steps: rrSteps, coachStillDrawn: textsContainAll(fAfterRR.strings, Object.values(cardsCopy)).ok },
  });
  // Early animation: stale static top tap rejected.
  const beforePick = await snap(b);
  const r0 = await getRect(b, 'cardRect(0)');
  await b.ev('cardAge = 0.035');
  await tapPoint(b, { x: r0.x + r0.w / 2, y: r0.y + 2 }, true);
  const stale = await snap(b);
  const staleAge = await b.ev('cardAge');
  // Early valid visible center tap.
  await b.ev('cardAge = 0.06');
  const dyn = await getRect(b, `(() => { const r=cardRect(0), a=cardAnim(0); return { x:r.x, y:r.y+a.shift, w:r.w, h:r.h }; })()`);
  const dy0 = await b.ev('cardAnim(0).shift');
  await tapPoint(b, { x: dyn.x + dyn.w / 2, y: dyn.y + dyn.h / 2 }, true);
  const picked = await snap(b);
  const pickedAge = await b.ev('cardAge');
  const pickedId = beforePick.cards[0];
  addCheck({
    id: `TUT07-${dprTag}-touch-animation-hotspots`, group: g, title: `844×390@${profile.dpr}x 触控入场动画热区：早期点未到位顶部不误选；点可见首卡中心正确选中，进入 between/step2`,
    pass: staleAge < 0.42 && stale.S.mode === 'cards' && stale.S.runPickShown === 0 && JSON.stringify(stale.cards) === JSON.stringify(beforePick.cards) && JSON.stringify(stale.taken) === JSON.stringify(beforePick.taken) && pickedAge < 0.42 && picked.S.mode === 'between' && picked.S.runPickShown === 1 && (picked.taken[pickedId] || 0) === ((beforePick.taken[pickedId] || 0) + 1) && picked.TUT.active === true && picked.TUT.step === 2,
    details: { stale: { cardAge: +staleAge.toFixed(3), mode: stale.S.mode, shown: stale.S.runPickShown }, valid: { cardAge: +pickedAge.toFixed(3), shift: +dy0.toFixed(2), pickedId, mode: picked.S.mode, shown: picked.S.runPickShown, tut: picked.TUT, takenDelta: (picked.taken[pickedId] || 0) - (beforePick.taken[pickedId] || 0) } },
  });

  // Continue to W2 via actual touch on between next; capture step2 touch copy + layout; tap OK to complete.
  await clickUI(b, 'betweenLayout().btns[0]', true);
  await sleep(150);
  const s2 = await snap(b);
  const f2 = await captureFrame(b, 100);
  const info2 = await b.ev(`(() => { try { const info=tutCoachInfo(); return info ? { panel:tutCoachRect(), buttons:tutPlayButtons(), info, kind:tutInputKind() } : {error:'no-info'}; } catch(e){return {error:String(e)};} })()`);
  let layout2 = { error: 'no-info' };
  if (!info2.error) {
    layout2 = layoutMetrics(s2, f2.texts, info2.panel, info2.buttons, { labels: { ok: info2.info.ok, skip: '跳过引导', input: `切换为${info2.kind === 'touch' ? '键鼠' : '触屏'}说明` }, lines: [info2.info.title, ...info2.info.lines] });
    layout2.info = info2.info; layout2.inputKind = info2.kind;
  }
  // B2d TXT-02：触屏主文案不再混入键盘键名 ESC；只用顶部暂停键说明。
  const touchStep2Expected = ['冲刺与视角', '左半屏双击冲刺（短暂无敌） · 上方双指旋转/倾斜/缩放', '顶部暂停键打开暂停与设置'];
  const f2miss = textsContainAll(f2.strings, touchStep2Expected);
  const step2TouchCopyOk = f2miss.ok && f2.strings.some((x) => x.includes('残血触发「核心过载」') && x.includes('简单 40% / 普通 50% / 困难 60%')) && !someIncludes(f2.strings, 'WASD') && !someIncludes(f2.strings, 'SHIFT / 鼠标右键') && !someIncludes(f2.strings, '鼠标瞄准') && !someIncludes(f2.strings, 'ESC') && bannedHits(f2.strings).length === 0;
  const step2LayoutOk = layout2 && !layout2.error && layout2.issues.length === 0 && layout2.panel?.insideUI && Object.values(layout2.buttons).every((x) => x.insideUI && x.labelFits === true);
  addCheck({
    id: `TUT02-${dprTag}-touch-step2-copy-layout`, group: g, title: `844×390@${profile.dpr}x W2 step2 触控提示：仅触屏主文案（双击冲刺/双指视角/顶部暂停）+ 三档阈值；面板与按钮无溢出且不压字`,
    pass: s2.S.mode === 'play' && s2.S.wave === 2 && s2.TUT.active === true && s2.TUT.step === 2 && step2TouchCopyOk && step2LayoutOk,
    details: { state: { mode: s2.S.mode, wave: s2.S.wave, tut: s2.TUT, W: s2.W, H: s2.H, tf: s2.tf }, missing: f2miss.missing, drawn: f2.strings.filter((x) => /冲刺|视角|核心过载|暂停|WASD|SHIFT|鼠标/.test(x)), banned: bannedHits(f2.strings), layout: layout2 && !layout2.error ? { W: layout2.W, H: layout2.H, cssScale: layout2.cssScale, panel: layout2.panel, buttons: layout2.buttons, targetSizes: layout2.targetSizes, minCssDim: layout2.minCssDim, p1Targets44: layout2.p1Targets44, issues: layout2.issues } : layout2 },
    evidence: [await shot(b, `${dprTag}_step2_touch`, { viewport: profile.name })],
  });
  await clickUI(b, 'tutPlayButtons().ok', true);
  await sleep(110);
  const done = await snap(b);
  addCheck({
    id: `TUT03-${dprTag}-touch-complete`, group: g, title: `844×390@${profile.dpr}x 触控点「明白了」完成：TUT 关闭、done/step3/skipped=false 存盘、战斗继续`,
    pass: done.TUT.active === false && done.TUT.step === 3 && done.OPT.tutorial.done === true && done.OPT.tutorial.step === 3 && done.OPT.tutorial.skipped === false && done.OPT.tutorialDone === true && parseSavedOpt(done)?.tutorial?.done === true && parseSavedRun(done)?.tutState?.active === false && done.S.mode === 'play' && done.paused === false && done.S.wave === 2,
    details: { tut: done.TUT, tutorial: done.OPT.tutorial, alias: done.OPT.tutorialDone, mode: done.S.mode, wave: done.S.wave, storedRun: parseSavedRun(done)?.tutState },
  });

  // Fresh again, use real touch on skip; also exposes sizes of title/coach targets.
  await clearAndLoad(b);
  await clickUI(b, 'titleBtns().start', true);
  await sleep(140);
  const beforeSkip = await snap(b);
  const skipTap = await clickUI(b, 'tutPlayButtons().skip', true);
  await sleep(110);
  const skipped = await snap(b);
  addCheck({
    id: `TUT01-${dprTag}-touch-skip`, group: g, title: `844×390@${profile.dpr}x 触控实际点「跳过引导」：仍可点，done=true/skipped=true、留在 W1、教练消失`,
    pass: beforeSkip.TUT.active === true && skipped.TUT.active === false && skipped.OPT.tutorial.done === true && skipped.OPT.tutorial.skipped === true && skipped.S.mode === 'play' && skipped.paused === false && parseSavedOpt(skipped)?.tutorial?.skipped === true,
    details: { tapClient: skipTap.client, before: beforeSkip.TUT, after: { tut: skipped.TUT, tutorial: skipped.OPT.tutorial, mode: skipped.S.mode, paused: skipped.paused } },
  });

  // P1 TUT-12 advisory (not a P0 blocker; spec §3.3/§3.7 allows deferring >=44 to P1).
  const sizes = [];
  if (layout0 && !layout0.error) for (const [k, v] of Object.entries(layout0.targetSizes)) sizes.push({ state: 'step0', target: k, ...v });
  if (layout2 && !layout2.error) for (const [k, v] of Object.entries(layout2.targetSizes)) sizes.push({ state: 'step2', target: k, ...v });
  if (cardsLayout && !cardsLayout.error) for (const [k, v] of Object.entries(cardsLayout.targetSizes)) sizes.push({ state: 'cards', target: k, ...v });
  const small44 = sizes.filter((x) => x.w < 44 || x.h < 44);
  addCheck({
    id: `TUT12-${dprTag}-advisory-touch44`, group: 'mobile-p1-advisory', title: `[P1/TUT-12 提示，非 P0 阻塞] 844×390@${profile.dpr}x 触控目标 ≥44 CSS px 实测`,
    status: small44.length ? 'WARN' : 'PASS',
    details: { p1Rule: '≥44 CSS px（P1/TUT-12；P0 规格允诺先保证可点/不溢出，44 可后补）', allMeet44: small44.length === 0, below44: small44, allMeasured: sizes, cssScale: layout0?.cssScale || null, note: profile.dpr === 2 ? '逻辑坐标按 DPR2 放大后整体缩小，CSS 高度约为 1x 的一半' : '逻辑 30px 高触控条缩放到 390 高视口后不足 44 CSS px' },
  });
  return { passed: true };
}

/* ---------------------------------------------------------------------------
 * Run orchestration
 * ------------------------------------------------------------------------- */
const only = argv.only ? new Set(String(argv.only).split(',')) : null;
const want = (name) => !only || only.has(name);
const runList = [
  ['lifecycle-desktop', 'lifecycle', () => scenario('lifecycle-desktop', 'lifecycle', scenarioLifecycleDesktop)],
  ['legacy', 'lifecycle', () => scenario('legacy-profiles', 'lifecycle', scenarioLegacy)],
  ['refresh', 'lifecycle', () => scenario('refresh-resume', 'lifecycle', scenarioRefreshResume)],
  ['skip', 'lifecycle', () => scenario('skip-paths', 'lifecycle', scenarioSkip)],
  ['replay', 'replay', () => scenario('replay-sandbox', 'replay', scenarioReplay)],
  ['visibility', 'visibility', () => scenario('visibilitychange', 'visibility', scenarioVisibility)],
  ['firstcards', 'cards', () => scenario('first-cards-desktop', 'cards', scenarioFirstCardsDesktop)],
  ['boss', 'cards', () => scenario('boss-triple', 'cards', scenarioBossTriple)],
  ['copy', 'copy', () => scenario('copy-audit', 'copy', scenarioCopyAudit)],
  ['mobile1', 'mobile', () => scenario('mobile-844x390@1x', 'mobile', (b) => scenarioMobile(MOBILE1, b))],
  ['mobile2', 'mobile', () => scenario('mobile-844x390@2x', 'mobile', (b) => scenarioMobile(MOBILE2, b))],
];
// scenario() reads fn.profile; attach for the two mobile closures.
const runListWithProfiles = [
  ['lifecycle', scenarioLifecycleDesktop], ['legacy', scenarioLegacy], ['refresh', scenarioRefreshResume], ['skip', scenarioSkip],
  ['replay', scenarioReplay], ['visibility', scenarioVisibility], ['firstcards', scenarioFirstCardsDesktop], ['boss', scenarioBossTriple], ['gl1', scenarioGL1],
  ['copy', scenarioCopyAudit], ['mobile1', async (b) => scenarioMobile(MOBILE1, b)], ['mobile2', async (b) => scenarioMobile(MOBILE2, b)],
];
for (const [key, fn] of runListWithProfiles) {
  if (only && !only.has(key)) continue;
  const inner = key === 'mobile1' ? async (b) => scenarioMobile(MOBILE1, b) : key === 'mobile2' ? async (b) => scenarioMobile(MOBILE2, b) : fn;
  const wrapper = async (b) => inner(b);
  wrapper.profile = key === 'mobile1' ? MOBILE1 : key === 'mobile2' ? MOBILE2 : fn.profile;
  await scenario(key, fn.profile?.name || key, wrapper);
}
try { await new Promise((resolve) => staticServer.close(resolve)); } catch {}

/* ---------- finalize report ---------- */
const shaAfter = sha256File(FILE_ABS);
hashTimeline.push({ at: new Date().toISOString(), sha256: shaAfter });
const uniqueHashes = [...new Set(hashTimeline.map((x) => x.sha256))];
const stableDuringRun = uniqueHashes.length === 1;
const expectMismatch = EXPECT_SHA ? shaBefore !== EXPECT_SHA || shaAfter !== EXPECT_SHA : false;
const count = (st) => checks.filter((c) => c.status === st).length;
const failCount = count('FAIL'), warnCount = count('WARN'), passCount = count('PASS');
const p0Checks = checks.filter((c) => c.group !== 'mobile-p1-advisory');
const p0Fail = p0Checks.filter((c) => c.status === 'FAIL');
let overall = 'PASS';
if (!stableDuringRun) overall = 'INVALID_MUTABLE';
else if (expectMismatch) overall = 'INVALID_SNAPSHOT_MISMATCH';
else if (failCount > 0) overall = 'FAIL';
const finishedAt = new Date().toISOString();
const report = {
  schema: 'tincan-v431-onboarding-probe-v1',
  tool: { name: 'tools/v431-onboarding-probe.mjs', version: TOOL_VERSION },
  label: LABEL,
  generatedAt: finishedAt,
  durationMs: Date.now() - runStartMs,
  candidate: { file: FILE_REL.replace(/\\/g, '/'), absolutePath: FILE_ABS, size: fs.statSync(FILE_ABS).size, mtime: fs.statSync(FILE_ABS).mtime.toISOString(), sha256Before: shaBefore, sha256After: shaAfter, sha256: shaBefore, shortSha: SHORT_SHA, expectedSha256: EXPECT_SHA || null, expectMismatch, stableDuringRun, uniqueHashes, gitHead },
  testUrl: urlFor(),
  environment: { platform: process.platform, node: process.version, chrome: chromeVersion, profiles: { DESKTOP, MOBILE1, MOBILE2 }, note: '主场景 gl=0&qlt=1 走 Canvas2D UI；另有 GL=1 场景；候选字节由探针本地回环 HTTP 固定提供（/__frozen__/B1.html），相对 vendor 资源仍从工作区只读解析；禁用 Service Worker；touch 为 Chrome 移动仿真（非真机）。' },
  summary: { overall, total: checks.length, pass: passCount, fail: failCount, warn: warnCount, p0BlockingFailures: p0Fail.map((c) => c.id), p1AdvisoryWarnings: checks.filter((c) => c.group === 'mobile-p1-advisory' && c.status === 'WARN').map((c) => c.id), failIds: checks.filter((c) => c.status === 'FAIL').map((c) => c.id), warnIds: checks.filter((c) => c.status === 'WARN').map((c) => c.id) },
  checks,
  screenshots,
  rawScenarios,
  hashTimeline,
};
const REPORT_BASE = String(argv['report-base'] || `onboarding-${LABEL}`).replace(/[^0-9A-Za-z._-]+/g, '-').slice(0, 96) || `onboarding-${LABEL}`;
const jsonPath = path.join(OUT_DIR, `${REPORT_BASE}.json`);
const mdPath = path.join(OUT_DIR, `${REPORT_BASE}.md`);
fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');

/* Markdown summary */
const md = [];
md.push(`# TINCAN v43.1 引导 / 选卡教练交互验收 — ${LABEL}`);
md.push('');
md.push(`- 结论：**${overall}**（PASS ${passCount} / FAIL ${failCount} / WARN ${warnCount}，共 ${checks.length} 项）`);
md.push(`- 候选：[${FILE_REL.replace(/\\/g, '/')}](<${path.resolve(ROOT, FILE_REL).replace(/\\/g, '/')}>)`);
md.push(`- SHA-256：\`${shaBefore}\``);
if (EXPECT_SHA) md.push(`- 期望快照：\`${EXPECT_SHA}\`（${expectMismatch ? '不匹配！' : '匹配'}）`);
md.push(`- 运行期间稳定：**${stableDuringRun ? '是' : '否（候选被改写，结论无效，需对冻结快照重跑）'}**${stableDuringRun ? '' : '；观测哈希：' + uniqueHashes.join(' / ')}`);
md.push(`- 测试 URL：\`${report.testUrl}\`（探针本地回环固定提供送审字节，相对 vendor 只读解析；主候选 B2 后续改动不影响本报告）`);
md.push(`- 环境：${chromeVersion || 'Chrome/Edge'} headless（${process.platform}），Node ${process.version}；时间：${startedAt} → ${finishedAt}（${(report.durationMs / 1000).toFixed(1)}s）；git HEAD \`${gitHead || '?'}\``);
md.push('- 范围：全新 / 旧档缺字段 / 旧档 false / 各阶段刷新 / 跳过 / 完成 / 设置重看；visibilitychange；键鼠/触屏文案；首次选卡教练、高亮、锁、免费换一批、入场热区；W10 三连选 1/3..3/3；844×390@1x/2x 触控布局与点击。');
md.push('- 方法：Chrome headless + CDP 真实鼠标/触控/键盘输入；注入只读 Canvas 记录器取得实际 `fillText`/描边路径；只在清场/跳波/存档夹具等布景处调用游戏自身函数，所有按钮、锁定、重抽、点卡、继续、跳过、完成、重看均为真实输入事件。');
md.push('- 口径：主场景 `gl=0&qlt=1` 走 Canvas2D，另有 `gl=1` WebGL 路径；触控为 Chrome 移动仿真（非真机）；`WARN` 不计入 P0 阻塞（仅 P1/TUT-12 ≥44px 提示）。');
md.push('');
md.push('## 阻断 / 应修项（FAIL）');
if (!p0Fail.length && !checks.some((c) => c.status === 'FAIL')) md.push('无。');
else {
  md.push('| ID | 标题 | 证据摘要 |'); md.push('|---|---|---|');
  for (const c of checks.filter((x) => x.status === 'FAIL')) md.push(`| \`${c.id}\` | ${c.title} | ${String(JSON.stringify(c.details)).replace(/\|/g, '\\|').slice(0, 650)} |`);
  if (checks.some((c) => c.id === 'TUT01-replay-seen-isolation' && c.status === 'FAIL')) {
    md.push('');
    md.push('- **应修（P0-03 / TUT-01 规格 §3.1）**：`REPLAY_TUT` 沙盒内 `tryHintForEnemy()` 仍写入正式 `OPT.tutorial.seen` 并 `saveOpt()`；重看后正式档案的 `seen` 比进入前多出 `enemy_heavy`。真实 `tincan.run` 字符串、best/pins/设置/loadout/完成标记不变，原对局可恢复。');
    md.push('- **复现**：预置已完成 OPT（`tutorial.seen={enemy_sniper:true}`、`done:true`、`step:3`、`replayCount:2`）+ 待继续 run（第 3 波、score 77）；标题→设置→重看新手引导；在重看 W1 等 2.25s 的真实刷怪或调用生产入口 `tryHintForEnemy({type:"heavy"})`；读 `OPT.tutorial.seen`/`localStorage.tincan.opt` 即见 `enemy_heavy:true`。');
    md.push('- **修复建议**：`REPLAY_TUT` 为真时 `tryHintForEnemy` 不写正式 `OPT.tutorial.seen`、不 `saveOpt`（或改写到沙盒副本）；重看结束/跳过/刷新均不得把沙盒 `seen` 合并回正式档。B2d 复测口径：重看前后正式 `seen/run/best/pins/设置/loadout` 不变，仅 `replayCount+1`，且重看完成/跳过/刷新后原对局仍可继续。');
  }
}
md.push('');
md.push('## P1 提示项（WARN，不阻断 P0）');
const warns = checks.filter((c) => c.status === 'WARN');
if (!warns.length) md.push('无。');
else for (const c of warns) md.push(`- \`${c.id}\` ${c.title} — ${JSON.stringify(c.details).slice(0, 800)}`);
md.push('');
md.push('## 全部检查');
md.push('| 状态 | ID | 标题 | 证据 |'); md.push('|---|---|---|---|');
for (const c of checks) {
  let ev = '';
  if (c.evidence && c.evidence.length) ev = c.evidence.map((e) => typeof e === 'string' ? e : JSON.stringify(e)).join('；').replace(/\|/g, '\\|').slice(0, 240);
  md.push(`| ${c.status} | \`${c.id}\` | ${c.title.replace(/\|/g, '\\|')} | ${ev} |`);
}
md.push('');
md.push('## 截图 / 证据路径');
for (const s of screenshots) md.push(`- [${s.name}](<${path.resolve(ROOT, s.path).replace(/\\/g, '/')}>) — ${s.path}（${s.bytes} bytes${s.viewport ? '，' + s.viewport : ''}）`);
md.push(`- 完整 JSON：[${path.basename(jsonPath)}](<${jsonPath.replace(/\\/g, '/')}>)`);
md.push('');
fs.writeFileSync(mdPath, md.join('\n'), 'utf8');
// Convenience copies for latest run; keep labeled originals.
fs.writeFileSync(path.join(OUT_DIR, 'latest.json'), JSON.stringify(report, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'latest.md'), md.join('\n'), 'utf8');

console.log('');
console.log(`SUMMARY ${overall} | PASS=${passCount} FAIL=${failCount} WARN=${warnCount} | SHA before=${shaBefore} after=${shaAfter} stable=${stableDuringRun}`);
console.log(`wrote ${path.relative(ROOT, jsonPath)}`);
console.log(`wrote ${path.relative(ROOT, mdPath)}`);
if (!stableDuringRun) process.exitCode = 2;
else if (expectMismatch) process.exitCode = 2;
else if (failCount > 0) process.exitCode = 1;
else process.exitCode = 0;
