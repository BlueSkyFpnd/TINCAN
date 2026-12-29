#!/usr/bin/env node
/* ci-smoke.mjs — TINCAN CI 无头冒烟（零第三方依赖，Node 22+）
 *
 * 做什么
 *   1) 起一个只读本地静态 HTTP 服务（127.0.0.1 随机端口，根 = 仓库根，即 tools/..）；
 *   2) 用同目录 cdp-lite.mjs 的 launchBrowser() 拉起 headless Chrome（Windows 上自动找 Chrome/Edge）；
 *   3) 打开 /index.html?auto=1&gl=1&wave=1&seed=43，监听 Runtime.exceptionThrown / Runtime.consoleAPICalled(error)；
 *   4) 轮询全局 S.mode==='play'（100ms 一次，上限 READY_TIMEOUT_MS），随后静置 SETTLE_MS 再断言；
 *   5) 输出逐项 PASS / WARN / FAIL 与最终 `ci-smoke: PASS|FAIL`，exit code 0/1。
 *
 * 断言
 *   [硬] index.html 的 SHA-256（按 LF 归一化后计算，避免 Windows checkout autocrlf 把 LF 换成 CRLF 造成误报）
 *        与 EXPECTED_INDEX_SHA256 一致；index.html 大小与 EXPECTED_INDEX_BYTES 一致（若给出）；
 *   [硬] document.title 含 "TINCAN" 且含 EXPECTED_VERSION；
 *   [硬] 无 page exception、无 console error；
 *   [硬] typeof S !== 'undefined'、S.mode === 'play'、S.wave === 1；
 *   [软] WebGL：RENDER_GL === true → PASS；false/null → WARN（CI runner 可能无硬件 GPU，回退 2D 不算致命）；
 *        设 CI_STRICT_GL=1 时升为硬失败（本地/带 GPU 的 runner 用）。
 *   [软] 500ms 内 rAF 帧数 > 0；为 0 记 FAIL（渲染循环未跑）。
 *
 * ★ 每次发布需由发布负责人同步更新下面常量区的 EXPECTED_VERSION 与 EXPECTED_INDEX_SHA256 / EXPECTED_INDEX_BYTES
 *   （v46.1.0 基线：title 含 v46.1.0，index.html 846,193 字节，
 *    SHA-256 = F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE）。
 *   也可用环境变量临时覆盖：CI_SMOKE_EXPECT_VERSION / CI_SMOKE_EXPECT_SHA256 / CI_SMOKE_EXPECT_BYTES。
 *
 * 环境变量
 *   CI_SMOKE_SHOT=相对路径.png   额外截图（如 ci-smoke.png），供 actions/upload-artifact 上传
 *   CI_SMOKE_TIMEOUT_MS=20000    等待进入 play 的上限
 *   CI_STRICT_GL=1               RENDER_GL 不为 true 时判 FAIL
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { launchBrowser, sleep } from './cdp-lite.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

/* ======================= 发布版本锚点（v46 发布时更新这里） ======================= */
const EXPECTED_VERSION = process.env.CI_SMOKE_EXPECT_VERSION || 'v46.1.0';
const EXPECTED_INDEX_SHA256 = (process.env.CI_SMOKE_EXPECT_SHA256
  || 'F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE').toUpperCase();
const EXPECTED_INDEX_BYTES = Number(process.env.CI_SMOKE_EXPECT_BYTES || 846193);
/* ================================================================================ */

const PAGE_PATH = '/index.html?auto=1&gl=1&wave=1&seed=43';
const STRICT_GL = process.env.CI_STRICT_GL === '1';
const READY_TIMEOUT_MS = Math.max(1000, Number(process.env.CI_SMOKE_TIMEOUT_MS) || 20000);
const SETTLE_MS = 1500;
const SHOT = process.env.CI_SMOKE_SHOT || '';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.zip': 'application/zip',
};

const results = [];
function record(level, name, detail) {
  results.push({ level, name, detail });
  let extra = '';
  if (detail !== undefined) extra = ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail));
  console.log(`[ci-smoke] ${level.padEnd(4)} ${name}${extra}`);
}

function startStaticServer(rootDir) {
  const served = [];
  const server = http.createServer((req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end('method not allowed'); return; }
      const u = new URL(req.url, 'http://127.0.0.1');
      let rel = decodeURIComponent(u.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.resolve(rootDir, '.' + rel);
      const relCheck = path.relative(rootDir, file);
      if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) { res.writeHead(403); res.end('forbidden'); return; }
      fs.stat(file, (err, st) => {
        if (err || !st.isFile()) { served.push({ path: rel, status: 404 }); res.writeHead(404); res.end('not found'); return; }
        served.push({ path: rel, status: 200, bytes: st.size });
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Content-Length': st.size,
          'Cache-Control': 'no-store',
        });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(file).pipe(res);
      });
    } catch (e) {
      try { res.writeHead(500); res.end('server error'); } catch {}
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port, served }));
  });
}

function lfNormalized(buf) {
  // 仓库内 index.html 为 LF；Windows checkout（core.autocrlf=true）可能落成 CRLF，按 LF 归一化后再算大小与哈希
  const text = buf.toString('utf8');
  const lf = text.includes('\r\n') ? text.replace(/\r\n/g, '\n') : text;
  return Buffer.from(lf, 'utf8');
}

async function main() {
  console.log(`[ci-smoke] root=${ROOT}`);
  console.log(`[ci-smoke] node=${process.version} platform=${process.platform}`);

  /* ---- 0. 静态指纹（版本锚点） ---- */
  const indexPath = path.join(ROOT, 'index.html');
  if (!fs.existsSync(indexPath)) { record('FAIL', 'index.html exists', indexPath + ' 不存在'); return finish(false); }
  const raw = fs.readFileSync(indexPath);
  const norm = lfNormalized(raw);
  const sha = crypto.createHash('sha256').update(norm).digest('hex').toUpperCase();
  const bytes = norm.length;
  record('INFO', 'index.html bytes', bytes);
  if (raw.length !== bytes) record('INFO', 'index.html CRLF->LF normalized (raw bytes)', raw.length);
  record('INFO', 'index.html sha256(LF-normalized)', sha);
  if (EXPECTED_INDEX_SHA256) {
    if (sha === EXPECTED_INDEX_SHA256) record('PASS', 'index.html sha256 matches release anchor', EXPECTED_VERSION);
    else record('FAIL', 'index.html sha256 matches release anchor', `expected ${EXPECTED_INDEX_SHA256}, got ${sha}（v46 发布时请更新 ci-smoke.mjs 顶部常量）`);
  }
  if (EXPECTED_INDEX_BYTES) {
    if (bytes === EXPECTED_INDEX_BYTES) record('PASS', 'index.html size matches release anchor', bytes);
    else record('FAIL', 'index.html size matches release anchor', `expected ${EXPECTED_INDEX_BYTES}, got ${bytes}`);
  }

  /* ---- 1. 本地静态服务 ---- */
  const { server, port, served } = await startStaticServer(ROOT);
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[ci-smoke] static server ${baseUrl} -> ${ROOT}`);
  let browser = null;
  try {
    /* ---- 2. 浏览器 ---- */
    browser = await launchBrowser({ headed: false, width: 1280, height: 800, dsf: 1 });
    console.log(`[ci-smoke] browser ${browser.version && browser.version.Browser} @ ${browser.exe}`);

    const exceptions = [];
    const consoleErrors = [];
    const consoleWarnings = [];
    browser.on('Runtime.exceptionThrown', (p) => {
      const d = p.exceptionDetails || {};
      exceptions.push(`${d.text || 'exception'} ${(d.exception && (d.exception.description || d.exception.value)) || ''}`.trim().slice(0, 600));
    });
    browser.on('Runtime.consoleAPICalled', (p) => {
      const txt = (p.args || []).map((a) => (a.value !== undefined ? String(a.value) : (a.description || a.type || ''))).join(' ').slice(0, 600);
      if (p.type === 'error') consoleErrors.push(txt || '(empty console.error)');
      else if (p.type === 'warning' || p.type === 'assert') consoleWarnings.push(txt);
    });

    /* ---- 3. 打开页面 ---- */
    const url = `${baseUrl}${PAGE_PATH}`;
    const t0 = Date.now();
    await browser.navigate(url, 45000);
    console.log(`[ci-smoke] navigated ${url} (load ${Date.now() - t0}ms)`);

    /* ---- 4. 等待 S.mode === 'play' ---- */
    const stateExpr = `(() => { try {
      if (typeof S === 'undefined' || !S) return { hasS: false, mode: null, wave: null };
      return { hasS: true, mode: S.mode, wave: S.wave, ver: (typeof VER !== 'undefined' ? VER : null),
               renderGL: (typeof RENDER_GL !== 'undefined' ? RENDER_GL : null), title: document.title };
    } catch (e) { return { hasS: false, err: String(e) }; } })()`;
    let st = null;
    let ready = false;
    const tWait = Date.now();
    while (Date.now() - tWait < READY_TIMEOUT_MS) {
      st = await browser.ev(stateExpr);
      if (st && st.hasS && st.mode === 'play') { ready = true; break; }
      await sleep(100);
    }
    console.log(`[ci-smoke] wait S.mode==='play': ${ready ? 'ready' : 'timeout'} after ${Date.now() - tWait}ms state=${JSON.stringify(st)}`);
    if (!ready) record('FAIL', 'S.mode reaches play', `timeout ${READY_TIMEOUT_MS}ms, last=${JSON.stringify(st)}`);
    else record('PASS', 'S.mode reaches play', `${Date.now() - tWait}ms`);

    /* 静置，让一帧以上的渲染与潜在的启动期异步错误落地 */
    await sleep(SETTLE_MS);

    /* ---- 5. 断言 ---- */
    const finalState = await browser.ev(`(() => { try {
      const out = { title: document.title, hasS: typeof S !== 'undefined' && !!S, mode: null, wave: null, ver: (typeof VER !== 'undefined' ? VER : null),
        renderGL: (typeof RENDER_GL !== 'undefined' ? RENDER_GL : null), hasGL: (typeof GL !== 'undefined' && !!GL),
        canvasCount: document.querySelectorAll('canvas').length, hidden: document.hidden };
      if (out.hasS) { out.mode = S.mode; out.wave = S.wave; out.lives = S.lives; out.kills = S.kills; }
      return out;
    } catch (e) { return { error: String(e) }; } })()`);
    console.log(`[ci-smoke] final state ${JSON.stringify(finalState)}`);

    const title = String(finalState && finalState.title || '');
    if (title.includes('TINCAN')) record('PASS', 'title contains TINCAN', title);
    else record('FAIL', 'title contains TINCAN', title);
    if (EXPECTED_VERSION) {
      if (title.includes(EXPECTED_VERSION)) record('PASS', `title contains ${EXPECTED_VERSION}`, title);
      else record('FAIL', `title contains ${EXPECTED_VERSION}`, title);
    }

    if (exceptions.length === 0) record('PASS', 'no page exceptions', 'Runtime.exceptionThrown x0');
    else record('FAIL', 'no page exceptions', exceptions.slice(0, 5));
    if (consoleErrors.length === 0) record('PASS', 'no console errors', 'Runtime.consoleAPICalled(error) x0');
    else record('FAIL', 'no console errors', consoleErrors.slice(0, 5));
    if (consoleWarnings.length) record('INFO', 'console warnings', consoleWarnings.slice(0, 5));

    if (finalState && finalState.hasS) {
      record('PASS', "typeof S !== 'undefined'", `VER=${finalState.ver}`);
      if (finalState.mode === 'play') record('PASS', "S.mode === 'play'", finalState.mode);
      else record('FAIL', "S.mode === 'play'", finalState.mode);
      if (finalState.wave === 1) record('PASS', 'S.wave === 1', finalState.wave);
      else record('FAIL', 'S.wave === 1', finalState.wave);
    } else {
      record('FAIL', "typeof S !== 'undefined'", 'S missing');
      record('FAIL', "S.mode === 'play'", 'S missing');
      record('FAIL', 'S.wave === 1', 'S missing');
    }

    if (finalState && finalState.renderGL === true) {
      record('PASS', 'WebGL renderer active (RENDER_GL===true)', `GL=${finalState.hasGL}`);
    } else if (STRICT_GL) {
      record('FAIL', 'WebGL renderer active (CI_STRICT_GL=1)', `RENDER_GL=${finalState && finalState.renderGL}, GL=${finalState && finalState.hasGL}`);
    } else {
      record('WARN', 'WebGL renderer not active -> Canvas2D fallback (non-fatal)', `RENDER_GL=${finalState && finalState.renderGL}, GL=${finalState && finalState.hasGL}`);
    }

    /* rAF 活性：500ms 内应至少有帧回调 */
    const raf = await browser.ev(`new Promise((resolve) => {
      let n = 0; const t0 = performance.now();
      function tick() { n++; if (performance.now() - t0 < 500) requestAnimationFrame(tick); else resolve({ frames: n, ms: +(performance.now() - t0).toFixed(1) }); }
      requestAnimationFrame(tick);
      setTimeout(() => resolve({ frames: n, ms: +(performance.now() - t0).toFixed(1), timedOut: true }), 2000);
    })`);
    console.log(`[ci-smoke] rAF probe ${JSON.stringify(raf)}`);
    if (raf && raf.frames > 0) record('PASS', 'rAF render loop alive', `${raf.frames} frames / ${raf.ms}ms`);
    else record('FAIL', 'rAF render loop alive', JSON.stringify(raf));

    /* ---- 6. 可选截图（CI artifact） ---- */
    if (SHOT) {
      try {
        const shot = await browser.send('Page.captureScreenshot', { format: 'png' });
        const outFile = path.resolve(process.cwd(), SHOT);
        fs.mkdirSync(path.dirname(outFile), { recursive: true });
        fs.writeFileSync(outFile, Buffer.from(shot.data, 'base64'));
        console.log(`[ci-smoke] screenshot -> ${outFile} (${fs.statSync(outFile).size} bytes)`);
      } catch (e) {
        record('WARN', 'screenshot', String(e && e.message || e));
      }
    }

    const htmlHits = served.filter((s) => s.path === '/index.html');
    console.log(`[ci-smoke] served ${served.length} request(s): ${served.slice(0, 12).map((s) => s.path + ':' + s.status).join(', ')}${served.length > 12 ? ' ...' : ''}`);
    if (htmlHits.some((s) => s.status === 200)) record('PASS', 'index.html served over local http', '200');
    else record('FAIL', 'index.html served over local http', JSON.stringify(served.slice(0, 5)));
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    await new Promise((r) => server.close(r));
  }

  const failed = results.some((r) => r.level === 'FAIL');
  return finish(!failed);
}

function finish(ok) {
  const passed = results.filter((r) => r.level === 'PASS').length;
  const warned = results.filter((r) => r.level === 'WARN').length;
  const failed = results.filter((r) => r.level === 'FAIL').length;
  console.log(`[ci-smoke] summary: PASS=${passed} WARN=${warned} FAIL=${failed} -> ${ok ? 'PASS' : 'FAIL'}`);
  console.log(`ci-smoke: ${ok ? 'PASS' : 'FAIL'}`);
  process.exitCode = ok ? 0 : 1;
  return ok;
}

main().catch((e) => {
  record('FAIL', 'uncaught', String(e && e.stack || e).slice(0, 1200));
  finish(false);
});
