#!/usr/bin/env node
/* TINCAN 测量工具共用：零依赖 CDP 小封装（Node 22+，使用内置 fetch / WebSocket）
 * 用途：启动带硬件 GPU 的 Chrome/Edge，附加到 page target，提供 send/ev/once/navigate 等。
 * 说明：默认 headless=new + --enable-gpu + --use-angle=d3d11；本机实测
 *       WEBGL_debug_renderer_info 报 "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU ... D3D11)"。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function findBrowser() {
  const cands = [
    process.env.CHROME,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const c of cands) if (fs.existsSync(c)) return c;
  throw new Error('未找到 Chrome/Edge；可用环境变量 CHROME 指定浏览器路径');
}

export function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });
}

/* 最小 RFC6455 客户端：Node 内置 WebSocket 在接收大消息（2560×1600 PNG 的 base64）时会断连，
 * 这里用裸 TCP 实现，不限制负载大小；只支持 ws:// 文本帧、ping/pong、close。 */
class MiniWS {
  constructor(url) {
    const m = /^ws:\/\/([^/:]+)(?::(\d+))?(\/.*)?$/.exec(url);
    if (!m) throw new Error('unsupported ws url: ' + url);
    this.host = m[1]; this.port = +(m[2] || 80); this.path = m[3] || '/';
    this.handlers = new Map();
    this.buf = Buffer.alloc(0);
    this.frags = []; this.fragOpcode = 0;
    this.closed = false; this.upgraded = false;
    this.sock = net.connect(this.port, this.host);
    this.sock.setNoDelay(true);
    this.sock.on('connect', () => {
      const key = crypto.randomBytes(16).toString('base64');
      this.sock.write([
        `GET ${this.path} HTTP/1.1`, `Host: ${this.host}:${this.port}`, 'Upgrade: websocket', 'Connection: Upgrade',
        `Sec-WebSocket-Key: ${key}`, 'Sec-WebSocket-Version: 13', '', '',
      ].join('\r\n'));
    });
    this.sock.on('data', (chunk) => this._onData(chunk));
    this.sock.on('error', (err) => this._dispatch('error', { message: String((err && err.message) || err), error: err }));
    this.sock.on('close', () => { if (!this.closed) { this.closed = true; this._dispatch('close', { code: 1006, reason: '', wasClean: false }); } });
  }
  addEventListener(type, fn, opts = {}) {
    if (!this.handlers.has(type)) this.handlers.set(type, []);
    this.handlers.get(type).push({ fn, once: !!opts.once });
  }
  _dispatch(type, ev) {
    const arr = this.handlers.get(type); if (!arr) return;
    for (const h of arr.slice()) {
      if (h.once) { const i = arr.indexOf(h); if (i >= 0) arr.splice(i, 1); }
      try { h.fn(ev); } catch {}
    }
  }
  _onData(chunk) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, chunk]) : chunk;
    if (!this.upgraded) {
      const idx = this.buf.indexOf('\r\n\r\n');
      if (idx < 0) return;
      const head = this.buf.subarray(0, idx).toString('latin1');
      this.buf = this.buf.subarray(idx + 4);
      if (!/^HTTP\/1\.1 101/.test(head)) {
        this._dispatch('error', { message: 'ws handshake failed: ' + head.split('\r\n')[0] });
        try { this.sock.destroy(); } catch {}
        return;
      }
      this.upgraded = true;
      this._dispatch('open', {});
    }
    this._parse();
  }
  _parse() {
    while (true) {
      const b = this.buf;
      if (b.length < 2) return;
      const b0 = b[0], b1 = b[1];
      const fin = (b0 & 0x80) !== 0, opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (b.length < off + 2) return; len = b.readUInt16BE(off); off += 2; }
      else if (len === 127) { if (b.length < off + 8) return; len = Number(b.readBigUInt64BE(off)); off += 8; }
      let mask = null;
      if (masked) { if (b.length < off + 4) return; mask = b.subarray(off, off + 4); off += 4; }
      if (b.length < off + len) return;
      let payload = b.subarray(off, off + len);
      if (masked && mask) { payload = Buffer.from(payload); for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3]; }
      this.buf = b.subarray(off + len);
      if (opcode === 0x9) { this._sendFrame(0xA, payload); continue; }
      if (opcode === 0xA) continue;
      if (opcode === 0x8) {
        const code = payload.length >= 2 ? payload.readUInt16BE(0) : 1005;
        const reason = payload.length > 2 ? payload.subarray(2).toString('utf8') : '';
        this._sendFrame(0x8, Buffer.alloc(0));
        this.closed = true;
        try { this.sock.end(); } catch {}
        this._dispatch('close', { code, reason, wasClean: true });
        return;
      }
      if (opcode === 0x1 || opcode === 0x2 || opcode === 0x0) {
        if (opcode !== 0x0) { this.fragOpcode = opcode; this.frags = []; }
        this.frags.push(payload);
        if (fin) {
          const full = this.frags.length === 1 ? this.frags[0] : Buffer.concat(this.frags);
          this.frags = [];
          this._dispatch('message', { data: this.fragOpcode === 0x1 ? full.toString('utf8') : full });
        }
      }
    }
  }
  _sendFrame(opcode, payload) {
    const len = payload.length;
    const hdr = [0x80 | opcode];
    if (len < 126) hdr.push(0x80 | len);
    else if (len < 65536) hdr.push(0x80 | 126, (len >> 8) & 0xff, len & 0xff);
    else { hdr.push(0x80 | 127); const b8 = Buffer.alloc(8); b8.writeBigUInt64BE(BigInt(len)); for (const x of b8) hdr.push(x); }
    const mask = crypto.randomBytes(4);
    for (const x of mask) hdr.push(x);
    const body = Buffer.allocUnsafe(len);
    for (let i = 0; i < len; i++) body[i] = payload[i] ^ mask[i & 3];
    try { this.sock.write(Buffer.concat([Buffer.from(hdr), body])); } catch {}
  }
  send(text) { if (this.closed) return; this._sendFrame(0x1, Buffer.from(String(text), 'utf8')); }
  close() {
    if (this.closed) return;
    this.closed = true;
    try { this._sendFrame(0x8, Buffer.alloc(0)); this.sock.end(); } catch {}
    const t = setTimeout(() => { try { this.sock.destroy(); } catch {} }, 300);
    if (t.unref) t.unref();
  }
}

/**
 * 启动浏览器并连上初始 page target。
 * @param {object} opts { headed, width, height, dsf, extraArgs, browserPath, keepProfile }
 */
export async function launchBrowser(opts = {}) {
  const {
    headed = false,
    width = 2560,
    height = 1600,
    dsf = 1,
    extraArgs = [],
    browserPath,
    keepProfile = false,
    profileDir: givenProfile,
    startupTimeoutMs = 25000,
  } = opts;
  const exe = browserPath || findBrowser();
  const port = await getFreePort();
  const profileDir = givenProfile || fs.mkdtempSync(path.join(os.tmpdir(), 'tincan-cdp-'));
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
    '--disable-default-apps', '--disable-component-update',
    '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-webgl',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion',
    `--window-size=${width},${height}`,
    ...(dsf ? [`--force-device-scale-factor=${dsf}`] : []),
    ...(headed ? ['--window-position=0,0'] : ['--headless=new', '--hide-scrollbars', '--mute-audio']),
    ...extraArgs,
    'about:blank',
  ];
  const child = spawn(exe, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: !headed });
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += String(d); if (stderr.length > 12000) stderr = stderr.slice(-12000); });

  const base = `http://127.0.0.1:${port}`;
  let version = null;
  const t0 = Date.now();
  let exited = false;
  child.on('exit', () => { exited = true; });
  while (Date.now() - t0 < startupTimeoutMs) {
    try {
      const r = await fetch(`${base}/json/version`);
      if (r.ok) { version = await r.json(); break; }
    } catch {}
    if (exited) throw new Error(`浏览器提前退出 code=${child.exitCode}\n${stderr.slice(-800)}`);
    await sleep(150);
  }
  if (!version) {
    try { child.kill(); } catch {}
    throw new Error(`浏览器启动超时（${startupTimeoutMs}ms）\n${stderr.slice(-800)}`);
  }

  // 找 page target（headless=new 启动即带 about:blank 页）
  let target = null;
  for (let i = 0; i < 40 && !target; i++) {
    try {
      const list = await (await fetch(`${base}/json/list`)).json();
      target = list.find((t) => t.type === 'page' && t.url === 'about:blank') || list.find((t) => t.type === 'page');
    } catch {}
    if (!target) await sleep(150);
  }
  if (!target) {
    try {
      const r = await fetch(`${base}/json/new?about:blank`, { method: 'PUT' });
      if (r.ok) target = await r.json();
    } catch {}
  }
  if (!target) { try { child.kill(); } catch {}; throw new Error('找不到 page target'); }

  const ws = new MiniWS(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', (e) => rej(new Error('WebSocket 连接失败: ' + (e?.message || ''))), { once: true });
  });

  let nextId = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (e) => {
    let msg;
    try { msg = JSON.parse(typeof e.data === 'string' ? e.data : Buffer.from(e.data).toString('utf8')); } catch { return; }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} ${msg.error.data || ''}`.trim()));
      else resolve(msg.result);
      return;
    }
    if (msg.method) {
      const arr = listeners.get(msg.method);
      if (arr) for (const fn of arr.slice()) { try { fn(msg.params); } catch {} }
    }
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
    return () => { const a = listeners.get(method); const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  };
  const once = (method, timeoutMs = 20000) => new Promise((resolve, reject) => {
    let tm = null;
    const off = on(method, (p) => { clearTimeout(tm); off(); resolve(p); });
    tm = setTimeout(() => { off(); reject(new Error(`等待事件超时: ${method}`)); }, timeoutMs);
  });

  // 读取 Runtime.evaluate 的值（按值返回，自动 await Promise）
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.exceptionDetails) {
      const ex = r.exceptionDetails;
      throw new Error('页面异常: ' + (ex.exception?.description || ex.text || 'unknown'));
    }
    return r.result ? r.result.value : undefined;
  };

  const setViewport = async (w, h, scale = 1) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width: w, height: h, deviceScaleFactor: scale, mobile: false,
      screenWidth: w, screenHeight: h, positionX: 0, positionY: 0,
    });
  };

  const navigate = async (url, timeoutMs = 45000) => {
    const loaded = once('Page.loadEventFired', timeoutMs);
    await send('Page.navigate', { url });
    await loaded;
  };

  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    try { await Promise.race([send('Browser.close'), sleep(1200)]); } catch {}
    try { ws.close(); } catch {}
    await sleep(150);
    if (child.exitCode === null) { try { child.kill(); } catch {} }
    if (!keepProfile) {
      for (let i = 0; i < 6; i++) {
        try { fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); break; }
        catch { await sleep(250); }
      }
    }
  };

  await send('Page.enable');
  await send('Runtime.enable');
  return { child, ws, send, ev, on, once, navigate, setViewport, close, port, version, exe, args, profileDir };
}

/** 从探针注入脚本（document start 执行） */
export function perfProbeSource(seed) {
  const seedCode = Number.isFinite(seed) ? `
  // 固定种子：mulberry32，保证每轮地图/敌人类型/位置一致（跨 v42/v43 对比用）
  let __s = ${Number(seed) >>> 0};
  Math.random = function(){
    __s |= 0; __s = (__s + 0x6D2B79F5) | 0;
    let t = Math.imul(__s ^ (__s >>> 15), __s | 1);
    t = t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
` : '';
  return `(() => {
${seedCode}
  const P = window.__PERF__ = {
    frames: [], sampling: false, infoHooked: false, infoValid: false,
    timeline: [], lastTl: 0, errors: [], framesTotal: 0, t0: 0,
  };
  const origRaf = window.requestAnimationFrame.bind(window);
  const origCaf = window.cancelAnimationFrame ? window.cancelAnimationFrame.bind(window) : null;
  let lastT = 0;
  window.requestAnimationFrame = function(cb) {
    return origRaf(function(t) {
      const now = performance.now();
      let info = null;
      try {
        if (typeof GL !== 'undefined' && GL && GL.renderer) {
          const ri = GL.renderer.info;
          if (!P.infoHooked) { ri.autoReset = false; P.infoHooked = true; P.infoValid = false; }
          if (P.infoValid) info = { calls: ri.render.calls, triangles: ri.render.triangles, points: ri.render.points, lines: ri.render.lines };
          ri.reset();
        }
      } catch (e) { if (P.errors.length < 20) P.errors.push('info:' + e); }
      const dt = lastT ? (t - lastT) : 0;
      lastT = t;
      let entry = null;
      if (P.sampling && dt > 0) {
        entry = { dt: dt, work: 0, calls: info ? info.calls : null, triangles: info ? info.triangles : null, points: info ? info.points : null, lines: info ? info.lines : null };
        P.frames.push(entry);
        if (now - P.lastTl >= 500) {
          P.lastTl = now;
          try {
            if (typeof S !== 'undefined' && S) P.timeline.push({ at: +(now - P.t0).toFixed(0), mode: S.mode, wave: S.wave, theme: S.theme, enemies: enemies.length, spawnQ: spawnQ.length, bullets: bullets.length, parts: parts.length });
          } catch (e) { /* 页面未就绪 */ }
        }
      }
      const w0 = performance.now();
      try { cb(t); } catch (e) { if (P.errors.length < 20) P.errors.push('cb:' + String(e)); }
      const w1 = performance.now();
      if (entry) entry.work = +(w1 - w0).toFixed(3);
      P.infoValid = true;
      P.framesTotal++;
    });
  };
  window.__PERF__.begin = function() {
    P.frames = []; P.timeline = []; P.sampling = true; P.lastTl = 0; P.t0 = performance.now(); P.errors = [];
  };
  window.__PERF__.end = function() { P.sampling = false; return P.frames.length; };
  window.__PERF__.collect = function() { return { frames: P.frames, timeline: P.timeline, errors: P.errors, framesTotal: P.framesTotal, infoHooked: P.infoHooked }; };
})();`;
}

/** 页内 GPU 探测表达式（独立临时 canvas，不干扰游戏上下文） */
export const GPU_PROBE_EXPR = `(() => {
  const c = document.createElement('canvas');
  let gl = null;
  try { gl = c.getContext('webgl2', { powerPreference: 'high-performance' }) || c.getContext('webgl'); } catch (e) {}
  if (!gl) return { error: 'no-webgl' };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const out = {
    vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : null,
    renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
    version: gl.getParameter(gl.VERSION),
    glsl: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
  };
  const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  return out;
})()`;

export function classifyGpu(gpu) {
  const r = String(gpu && gpu.renderer || '');
  const v = String(gpu && gpu.vendor || '');
  const software = /swiftshader|software|llvmpipe|basic render|microsoft basic/i.test(r) || /swiftshader|llvmpipe/i.test(v);
  const hardware = !!r && !software;
  return { hardware, software };
}
