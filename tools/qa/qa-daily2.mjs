#!/usr/bin/env node
/* TINCAN v48.0.0 · 每日 2.0（daily）功能验收 harness（12 组 112 条，设计稿 V48_DAILY_2_0.md §11）
 * 仓库内入口：tools/qa/qa-daily2.mjs（收编自 v48 工作区的 qa_v48_daily2.mjs；断言原样，仅参数化路径与输出位置）
 * 用法: node tools/qa/qa-daily2.mjs [candidateIndex.html] [--out=DIR] [--no-shots]
 *   默认候选: 仓库根 index.html（由本文件位置推算）；静态资源从候选所在目录提供
 *   默认输出: <系统临时目录>/tincan-qa/daily2/（结果 JSON + shots/ 截图）；--out=DIR 可改；--no-shots 不写截图
 * 输出: 每条 `PASS/FAIL | G<组>.<序> <说明> | <detail>`，最后一行 `SUMMARY: pass=N fail=M`
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const { launchBrowser, sleep } = await import(pathToFileURL(path.join(REPO_ROOT, 'tools', 'cdp-lite.mjs')).href);

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('用法: node tools/qa/qa-daily2.mjs [candidateIndex.html] [--out=DIR] [--no-shots]');
  process.exit(0);
}
function getOpt(name) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--' + name) {
      const v = argv[i + 1];
      if (!v || v.startsWith('--')) { console.error('参数 --' + name + ' 需要一个值'); process.exit(2); }
      return v;
    }
    if (argv[i].startsWith('--' + name + '=')) return argv[i].slice(name.length + 3);
  }
  return null;
}
const NO_SHOTS = argv.includes('--no-shots');
const positional = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--out') { i++; continue; }
  if (a.startsWith('--out=') || a === '--no-shots') continue;
  if (a.startsWith('--')) { console.error('未知参数: ' + a); process.exit(2); }
  positional.push(a);
}
const OUT_DIR = path.resolve(getOpt('out') || path.join(os.tmpdir(), 'tincan-qa', 'daily2'));
const DEFAULT_CAND = path.join(REPO_ROOT, 'index.html');
const CAND = path.resolve(positional[0] || DEFAULT_CAND);
if (!fs.existsSync(CAND) || !fs.statSync(CAND).isFile()) {
  console.error('候选文件不存在: ' + CAND);
  console.error('用法: node tools/qa/qa-daily2.mjs [candidateIndex.html] [--out=DIR] [--no-shots]（默认 ' + DEFAULT_CAND + '）');
  process.exit(1);
}
const CAND_DIR = path.dirname(CAND);
const SHOTS = path.join(OUT_DIR, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const RESULTS_JSON = path.join(OUT_DIR, 'qa-v48-daily2-results.json');

/* ---------- 设计稿算法（独立实现，用于对照候选的挑战码） ---------- */
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const MODS6 = ['elite_watch', 'altar_plus', 'heavy_shells', 'light_treads', 'iron_skin', 'no_dash'];
const CYCLE = ['swift', 'shield', 'burst', 'split'];
function fnv1a(s) { let h = 0x811C9DC5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
function expectedChk(date8) { const h = fnv1a('TINCAN-DAILY2|' + date8); let o = ''; for (let i = 0; i < 4; i++) o += ALPHA[(h >>> (i * 5)) & 31]; return o; }
function expectedCode(date8) { return 'TINCAN-' + date8 + '-' + expectedChk(date8); }

/* ---------- 静态服务（候选所在目录；'/' 与 '/index.html' → 候选文件） ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    let p = decodeURIComponent(u.pathname);
    if (p === '/sw.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
      res.end("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));");
      return;
    }
    let file;
    if (p === '/' || p === '/index.html') file = CAND;
    else {
      const cand = path.normalize(path.join(CAND_DIR, p));
      file = (cand.startsWith(path.normalize(CAND_DIR)) && fs.existsSync(cand) && fs.statSync(cand).isFile()) ? cand : null;
    }
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { try { res.writeHead(500); res.end('err'); } catch (_) {} }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const URL_INDEX = BASE + '/index.html';
const URL_ZH = URL_INDEX + '?lang=zh';
const URL_EN = URL_INDEX + '?lang=en';
console.log('QA candidate: ' + CAND.replace(/\\/g, '/'));
console.log('QA server: ' + BASE);
console.log('QA output: ' + OUT_DIR.replace(/\\/g, '/') + (NO_SHOTS ? ' (no-shots)' : ''));

/* ---------- 结果记录 ---------- */
const R = [];
const SK = [];
const DATA = {};
function safeStr(v) { try { const s = typeof v === 'string' ? v : JSON.stringify(v); return s === undefined ? String(v) : (s.length > 700 ? s.slice(0, 700) + '…' : s); } catch (e) { return String(v); } }
function oneLine(s) { return String(s === undefined ? '' : s).replace(/\s*\n\s*/g, ' ⏎ ').slice(0, 900); }
function check(id, desc, ok, detail) {
  ok = !!ok;
  const d = oneLine(detail === undefined ? '' : detail);
  R.push({ id, desc, ok, detail: d });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + id + ' ' + desc + (d !== '' ? ' | ' + d : ''));
  return ok;
}
function skip(id, desc, why) { SK.push({ id, desc, why: String(why) }); console.log('SKIP | ' + id + ' ' + desc + ' | ' + why); }
async function q(id, desc, expr, judge) {
  let v;
  try { v = await ev(expr); }
  catch (e) { return check(id, desc, false, 'EVAL_ERR: ' + String((e && e.message) || e).slice(0, 400)); }
  let ok = false, detail;
  try { const r = judge(v); ok = !!r[0]; detail = r[1]; }
  catch (e) { return check(id, desc, false, 'JUDGE_ERR: ' + String((e && e.message) || e) + ' raw=' + safeStr(v)); }
  return check(id, desc, ok, detail !== undefined ? detail : safeStr(v));
}
const CJK = /[\u4e00-\u9fff]/;
const hasAny = (arr, sub) => arr.some((t) => String(t).indexOf(sub) >= 0);
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-6) * Math.max(1, Math.abs(b));

/* ---------- 浏览器 ---------- */
const b = await launchBrowser({ width: 1280, height: 720 });
let errors = [];
const allErrors = [];
b.on('Runtime.exceptionThrown', (p) => { errors.push('EXC ' + ((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text || '')); if (errors.length > 60) errors.shift(); });
b.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') { errors.push('CONSOLE ' + p.args.map((a) => (a.value !== undefined ? a.value : (a.description || ''))).join(' ')); if (errors.length > 60) errors.shift(); } });
b.on('Log.entryAdded', (p) => { if (p.entry && p.entry.level === 'error') { errors.push('LOG ' + p.entry.text + ' ' + (p.entry.url || '')); if (errors.length > 60) errors.shift(); } });
await b.send('Log.enable');

/* 注入：fillText 文本采集 + __qa 页内助手（跨导航存活） */
const INIT_SCRIPT = [
  "(() => {",
  "  window.__textRec = { list: [], on: false };",
  "  const origFT = CanvasRenderingContext2D.prototype.fillText;",
  "  CanvasRenderingContext2D.prototype.fillText = function(text, x, y, mw){",
  "    try{ if(window.__textRec && window.__textRec.on && this.canvas && this.canvas.id === 'cv' && typeof text === 'string') window.__textRec.list.push(text); }catch(e){}",
  "    return origFT.apply(this, arguments);",
  "  };",
  "  function visInput(){",
  "    const a = []; const inp = document.querySelectorAll('input');",
  "    for(const i of inp){ const r = i.getBoundingClientRect(); const cs = getComputedStyle(i); if(r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0') a.push(i); }",
  "    return a;",
  "  }",
  "  window.__qa = {",
  "    d2: function(){",
  "      try{ var D = window.__v48 && window.__v48.daily2; if(D && typeof D.load === 'function'){ var o = D.load(); if(o && typeof o === 'object') return JSON.parse(JSON.stringify(o)); } }catch(e){}",
  "      try{ if(window.__v48 && typeof window.__v48.daily2 === 'function'){ var o1 = window.__v48.daily2(); if(o1 && typeof o1 === 'object') return JSON.parse(JSON.stringify(o1)); } }catch(e){}",
  "      try{ var o2 = JSON.parse(localStorage.getItem('tincan.daily2') || 'null'); if(o2 && typeof o2 === 'object') return o2; }catch(e){}",
  "      return {};",
  "    },",
  "    meta: function(){ try{ if(window.__v47 && typeof __v47.meta === 'function') return __v47.meta(); }catch(e){} try{ return JSON.parse(localStorage.getItem('tincan.meta') || 'null'); }catch(e){ return null; } },",
  "    dailyRaw: function(){ return localStorage.getItem('tincan.daily'); },",
  "    histRaw: function(){ return localStorage.getItem('tincan.daily.hist'); },",
  "    hist: function(){ try{ return (window.__v46 && __v46.hist) ? __v46.hist() : null; }catch(e){ return null; } },",
  "    ach: function(){ try{ return JSON.parse(JSON.stringify(__v46.ach())); }catch(e){ return null; } },",
  "    runRaw: function(){ return localStorage.getItem('tincan.run'); },",
  "    bestRaw: function(){ return localStorage.getItem('tincan.best'); },",
  "    input: function(){ const a = []; for(const i of visInput()){ const r = i.getBoundingClientRect(); a.push({ type: i.type || 'text', value: String(i.value || ''), maxlength: i.getAttribute('maxlength') || '', x: r.left, y: r.top, w: r.width, h: r.height }); } return a; },",
  "    inputsAll: function(){ return document.querySelectorAll('input').length; },",
  "    findInput: function(){ const a = visInput(); return a.length ? a[0] : null; },",
  "    focusInput: function(){ const i = this.findInput(); if(!i) return false; try{ i.focus(); if(i.select) i.select(); }catch(e){ return false; } return document.activeElement === i; },",
  "    setInput: function(v){ const i = this.findInput(); if(!i) return false; i.value = String(v); try{ i.dispatchEvent(new Event('input', { bubbles: true })); }catch(e){} return true; },",
  "    inputValue: function(){ const i = this.findInput(); return i ? String(i.value) : ''; },",
  "    domText: function(){ try{ return String(document.body.innerText || ''); }catch(e){ return ''; } },",
  "    buttons: function(){ const out = []; const bs = document.querySelectorAll('button'); for(let k = 0; k < bs.length; k++){ const bt = bs[k]; const r = bt.getBoundingClientRect(); out.push({ text: String(bt.textContent || '').trim(), x: r.left, y: r.top, w: r.width, h: r.height, vis: r.width > 0 && r.height > 0 }); } return out; },",
  "    sig: function(){",
  "      if(typeof S === 'undefined' || !S) return 'NO_S';",
  "      const num = function(x, n){ x = +x; return isFinite(x) ? Number(x.toFixed(n)) : 0; };",
  "      return JSON.stringify({",
  "        mode: S.mode, isDaily: !!S.isDaily, dailyDate: S.dailyDate || '', dailySeed: S.dailySeed || 0,",
  "        dailyReplay: !!S.dailyReplay, kind: (typeof S.kind === 'undefined' ? '<undef>' : S.kind), mods: Array.isArray(S.mods) ? S.mods.slice() : '<nomods>',",
  "        wave: S.wave, score: S.score, heat: S.heat | 0, diff: OPT.diff | 0, lives: S.lives | 0, waveType: S.waveType || '', theme: S.theme, runSeed: S.runSeed >>> 0,",
  "        px: num(P.x, 4), py: num(P.y, 4), hp: num(P.hp, 4), maxhp: num(P.maxhp, 4), spd: num(P.spd, 4), rate: num(P.rate, 5), bspd: num(P.bspd, 3), dmg: num(P.dmg, 4), shield: num(P.shield, 4), dashCdMul: num(P.dashCdMul, 4), shots: P.shots, pierce: P.pierce,",
  "        spawnQ: spawnQ.map(function(q){ return [q.type, q.affix || '', num(q.t, 5), (q.side === null || q.side === undefined) ? '' : q.side, q.far ? 1 : 0].join(':'); }).join('|'),",
  "        enemiesN: enemies.length, bulletsN: bullets.length",
  "      });",
  "    }",
  "  };",
  "})();"
].join('\n');
const initId = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT_SCRIPT });

const ev = (expr) => b.ev(expr);
async function waitFor(expr, timeout = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { try { if (await b.ev(expr)) return true; } catch (e) {} await sleep(80); }
  return false;
}
async function uiClientPoint(rectExpr) {
  return await ev("(()=>{ const r=(" + rectExpr + "); if(!r) return null; const tf=uiTf(); const d=(DPR||1); return { x:(tf[4]+(r.x+r.w/2)*tf[0])/d, y:(tf[5]+(r.y+r.h/2)*tf[3])/d, ux:r.x+r.w/2, uy:r.y+r.h/2, w:r.w, h:r.h, W:W, H:H }; })()");
}
async function clickAt(x, y) {
  await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', clickCount: 0 });
  await sleep(40);
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(60);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(160);
}
async function clickExpr(rectExpr) {
  const pt = await uiClientPoint(rectExpr);
  if (!pt) throw new Error('rect not found: ' + rectExpr);
  await clickAt(pt.x, pt.y);
  return pt;
}
async function pressKey(code, key, vk) {
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await sleep(45);
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await sleep(90);
}
async function shot(name) {
  if (NO_SHOTS) return;
  try { const r = await b.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch (e) {}
}
async function captureTexts(ms = 320) {
  await ev("(()=>{ __textRec.list=[]; __textRec.on=true; return 1; })()");
  await sleep(ms);
  return await ev("(()=>{ __textRec.on=false; return __textRec.list.slice(); })()");
}
async function fresh(url, waitExpr) {
  try { await ev('localStorage.clear()'); } catch (e) {}
  for (const x of errors) allErrors.push(x);
  errors = [];
  await b.navigate(url);
  const ok = await waitFor(waitExpr || "typeof window.__v46 === 'object' && typeof S === 'object' && S.mode === 'title'", 12000);
  await sleep(430);
  return ok;
}
function grantedKeys(meta) { return Object.keys((meta && meta.granted) || {}).sort(); }
function grantedDiff(a, b) { const ka = grantedKeys(a); return grantedKeys(b).filter((k) => ka.indexOf(k) < 0); }
function badges(meta) { return meta && typeof meta.badges === 'number' ? meta.badges : NaN; }

async function modalState() {
  return await ev("({ modal: (typeof v48Modal !== 'undefined') ? v48Modal : '<undef>', open: (typeof v48CodeInputOpen !== 'undefined') ? !!v48CodeInputOpen : null, mode: S.mode, panel: (typeof v46Panel !== 'undefined') ? v46Panel : null, paused: !!paused })");
}
async function openModes() {
  await pressKey('KeyM', 'm', 77);
  await sleep(240);
  let st = await modalState();
  if (st.modal === 'modes') return 'M';
  try {
    const pt = await ev("(()=>{ const r=(typeof v48ModeChipRect==='function')?v48ModeChipRect():{x:8,y:H-32,w:96,h:24}; const tf=uiTf(); const d=(DPR||1); return { x:(tf[4]+(r.x+r.w/2)*tf[0])/d, y:(tf[5]+(r.y+r.h/2)*tf[3])/d }; })()");
    await clickAt(pt.x, pt.y);
    await sleep(280);
  } catch (e) {}
  st = await modalState();
  return st.modal === 'modes' ? 'chip' : null;
}
/* 打开挑战码输入浮层：优先真实路径（M/chip → 模式面板第 5 行点击），失败回退 v48OpenCodeInput() */
async function openCodeInput() {
  let route = null;
  let st = await modalState();
  if (st.modal !== 'modes') { const r = await openModes(); if (r) route = 'modes:' + r; }
  st = await modalState();
  if (st.modal === 'modes') {
    for (const dy of [0, -10, 10]) {
      try {
        const pt = await ev("(()=>{ const L=v46PanelLayout(); const rr={ x:L.px+12, y:L.py+70+4*52+22+(" + dy + "), w:L.pw-24, h:1 }; const tf=uiTf(); const d=(DPR||1); return { x:(tf[4]+(rr.x+rr.w/2)*tf[0])/d, y:(tf[5]+rr.y*tf[3])/d }; })()");
        await clickAt(pt.x, pt.y);
        await sleep(300);
      } catch (e) {}
      st = await modalState();
      if (st.open === true || st.modal === 'code') { route = (route || 'modes') + '+row5'; break; }
      if (st.modal !== 'modes') break;
    }
  }
  st = await modalState();
  if (st.open !== true && st.modal !== 'code') {
    try { await ev("(()=>{ if(typeof v48OpenCodeInput==='function'){ v48OpenCodeInput(); return 1; } return 0; })()"); } catch (e) {}
    await sleep(280);
    st = await modalState();
    if (st.open === true || st.modal === 'code') route = (route ? route + '+' : '') + 'v48OpenCodeInput()';
  }
  return { route, st };
}
async function submitCodeValue(code) {
  await ev("(()=>{ const ok=__qa.focusInput(); __qa.setInput(" + JSON.stringify(code) + "); return ok; })()");
  await sleep(70);
  await pressKey('Enter', 'Enter', 13);
  await sleep(220);
}
async function clickConfirmButton() {
  try {
    const btn = await ev("(()=>{ const re=/^(确认|确认提交|提交|Confirm|OK|Submit)$/i; const els=document.querySelectorAll('button, [role=\"button\"], a, div, span'); let best=null; for(const el of els){ const tx=String(el.textContent||'').trim(); if(!tx || tx.length>12 || !re.test(tx)) continue; const r=el.getBoundingClientRect(); if(!(r.width>0 && r.height>0 && r.width<400 && r.height<120)) continue; const area=r.width*r.height; if(!best || area<best.area){ best={ area, x:r.left, y:r.top, w:r.width, h:r.height }; } } return best; })()");
    if (btn) { await clickAt(btn.x + btn.w / 2, btn.y + btn.h / 2); await sleep(220); return true; }
  } catch (e) {}
  return false;
}

let exitCode = 0;
try {
  /* =====================================================================
   * 组 0：钩子存在性
   * ===================================================================== */
  console.log('\n===== G0 钩子 =====');
  await fresh(URL_ZH);
  {
    let hi = { has: false, have: {}, keys: [] };
    try { hi = await ev("(()=>{ const v=window.__v48||{}; const need=['codeMake','codeParse','dailyAffix','dailyCurve','dayDiff','isoWeek','shareText','setDate']; const have={}; for(const k of need) have[k]=typeof v[k]; return { has: !!window.__v48, have, keys: Object.keys(v).sort() }; })()"); } catch (e) { hi.err = String(e.message || e); }
    DATA.hooks = hi;
    check('G0.1', '__v48 存在且导出 daily 契约符号（codeMake/codeParse/dailyAffix/dailyCurve/dayDiff/isoWeek/shareText/setDate）',
      !!hi.has && ['codeMake', 'codeParse', 'dailyAffix', 'dailyCurve', 'dayDiff', 'isoWeek', 'shareText', 'setDate'].every((k) => hi.have[k] === 'function'), JSON.stringify(hi));
  }

  /* =====================================================================
   * 组 1：挑战码格式（today = 20261230）
   * ===================================================================== */
  console.log('\n===== G1 挑战码格式 =====');
  await q('G1.1', "codeMake('20261230') 长 20（TINCAN-YYYYMMDD-XXXX = 6+1+8+1+4；设计稿/任务书“21 字符”系算术笔误）/ TINCAN- 前缀 / YYYYMMDD 段 / 4 位校验 ∈ Crockford 字母表（无 I/L/O/U）",
    "(()=>{ __v48.setDate('20261230'); const c=__v48.codeMake('20261230'); return { c, len:c.length, date:__v46.date() }; })()",
    (v) => { const chk = v.c.slice(16); const okc = v.c.length === 20 && v.c.startsWith('TINCAN-') && v.c.slice(7, 15) === '20261230' && v.c[15] === '-' && /^[0-9A-HJKMNP-TV-Z]{4}$/.test(chk) && !/[ILOU]/.test(chk); return [okc && v.date === '20261230', JSON.stringify(v)]; });
  await q('G1.2', '校验段与设计稿 §2.1 算法逐字符一致（FNV-1a 32bit over "TINCAN-DAILY2|"+date8 → 低 20bit → 每 5bit 一字符）',
    "(()=>{ return __v48.codeMake('20261230'); })()",
    (v) => [v === expectedCode('20261230'), 'got=' + v + ' want=' + expectedCode('20261230')]);
  await q('G1.3', "codeParse(code) → {ok:true, date:'20261230', replay:false, code===codeMake}",
    "(()=>{ const c=__v48.codeMake('20261230'); return { p: __v48.codeParse(c), c:c }; })()",
    (v) => [!!(v.p && v.p.ok === true && v.p.date === '20261230' && v.p.replay === false && v.p.code === v.c), JSON.stringify(v.p)]);
  await q('G1.4', 'codeMake 纯函数：同日期两次相等；不同日期（20261229）校验段不同且符合算法',
    "(()=>{ const a=__v48.codeMake('20261230'), b=__v48.codeMake('20261230'), c=__v48.codeMake('20261229'); return {a,b,c}; })()",
    (v) => [v.a === v.b && v.a === expectedCode('20261230') && v.c === expectedCode('20261229') && v.c !== v.a, JSON.stringify(v)]);

  /* =====================================================================
   * 组 2：解析防呆 / 归一化
   * ===================================================================== */
  console.log('\n===== G2 解析防呆 =====');
  let C = '';
  try { C = await ev("(()=>{ __v48.setDate('20261230'); return __v48.codeMake('20261230'); })()"); } catch (e) {}
  DATA.code20261230 = C;
  if (typeof C !== 'string' || C.length !== 21) C = expectedCode('20261230');
  {
    const inputs = {
      lower: C.toLowerCase(),
      nodash: C.replace(/-/g, ''),
      spaces: '  ' + C.slice(0, 6) + ' - ' + C.slice(7, 15) + ' - ' + C.slice(16) + '  \n',
      o0: C.replace(/0/g, 'O'),
      i1: C.replace(/1/g, 'I'),
      l1: C.replace(/1/g, 'L'),
      combo: (' ' + C.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l').replace(/-/g, ' ') + ' '),
      bare: C.slice(7)
    };
    const okParse = (v) => [!!(v && v.ok === true && v.date === '20261230' && v.replay === false), JSON.stringify({ ok: v && v.ok, date: v && v.date, reason: v && v.reason, replay: v && v.replay })];
    const Q = (id, desc, input) => q(id, desc, "(()=>{ return __v48.codeParse(" + JSON.stringify(input) + "); })()", okParse);
    await Q('G2.1', '归一化：小写（tincan-…）仍通过', inputs.lower);
    await Q('G2.2', '归一化：去连字符（TINCAN20261230XXXX）仍通过', inputs.nodash);
    await Q('G2.3', '归一化：前后空格 / 分隔符两侧空格 / 换行 仍通过', inputs.spaces);
    await Q('G2.4', '归一化：O→0（日期与校验段的 0 写成 O）仍通过', inputs.o0);
    await Q('G2.5', '归一化：I→1（1 写成 I）仍通过', inputs.i1);
    await Q('G2.6', '归一化：L→1（1 写成 L）仍通过', inputs.l1);
    await Q('G2.7', '归一化组合（小写 + 空格 + o/l 替换）仍通过', inputs.combo);
    await Q('G2.8', '裸码（无 TINCAN- 前缀，仅 date+校验）仍通过', inputs.bare);

    const badChk = C.slice(0, 19) + ALPHA[(ALPHA.indexOf(C[19]) + 1) % 32];
    await q('G2.9', '改 1 个校验字符（末位换成字母表下一个）→ ok:false, reason:checksum',
      "(()=>{ return __v48.codeParse(" + JSON.stringify(badChk) + "); })()",
      (v) => [!!(v && v.ok === false && v.reason === 'checksum'), JSON.stringify({ ok: v && v.ok, reason: v && v.reason, date: v && v.date, input: badChk })]);
    await q('G2.10', "校验段含 U（字母表外、且不被 O/I/L 归一化映射）→ ok:false, reason:format（注：I/L→1、O→0 属第 1 步归一化，落在校验段时表现为 checksum 不匹配）",
      "(()=>{ return { a: __v48.codeParse('TINCAN-20261230-7Q4U'), b: __v48.codeParse('TINCAN-20261230!!') }; })()",
      (v) => [!!(v.a && v.a.ok === false && v.a.reason === 'format' && v.b && v.b.ok === false && v.b.reason === 'format'), JSON.stringify({ a: v.a && v.a.reason, b: v.b && v.b.reason })]);
    await q('G2.11', '乱串（HELLO WORLD / TINCAN-2026-7Q4M）→ ok:false, reason:format',
      "(()=>{ return { a: __v48.codeParse('HELLO WORLD'), b: __v48.codeParse('TINCAN-2026-7Q4M') }; })()",
      (v) => [!!(v.a && v.a.ok === false && v.a.reason === 'format' && v.b && v.b.ok === false && v.b.reason === 'format'), JSON.stringify({ a: v.a && v.a.reason, b: v.b && v.b.reason })]);
    await q('G2.12', "不存在的日期 20260230（codeMake('20260230')）→ ok:false, reason:format",
      "(()=>{ const c=__v48.codeMake('20260230'); return { c, p: __v48.codeParse(c) }; })()",
      (v) => [!!(v.p && v.p.ok === false && v.p.reason === 'format'), JSON.stringify({ code: v.c, ok: v.p && v.p.ok, reason: v.p && v.p.reason })]);
    await q('G2.13', "非法日历 20261301 与越界年份 20241230 → ok:false, reason:format",
      "(()=>{ return { a: __v48.codeParse(__v48.codeMake('20261301')), b: __v48.codeParse(__v48.codeMake('20241230')) }; })()",
      (v) => [!!(v.a && v.a.ok === false && v.a.reason === 'format' && v.b && v.b.ok === false && v.b.reason === 'format'), JSON.stringify({ a: v.a && v.a.reason, b: v.b && v.b.reason })]);
  }

  /* =====================================================================
   * 组 3：窗口（today = 20261230）
   * ===================================================================== */
  console.log('\n===== G3 窗口 =====');
  await q('G3.1', "明天（codeMake('20261231')）→ ok:false, reason:'future'",
    "(()=>{ __v48.setDate('20261230'); return __v48.codeParse(__v48.codeMake('20261231')); })()",
    (v) => [!!(v && v.ok === false && v.reason === 'future'), JSON.stringify({ ok: v && v.ok, reason: v && v.reason, date: v && v.date })]);
  await q('G3.2', "today−7（20261223）→ ok:true, date:'20261223', replay:true",
    "(()=>{ __v48.setDate('20261230'); return __v48.codeParse(__v48.codeMake('20261223')); })()",
    (v) => [!!(v && v.ok === true && v.date === '20261223' && v.replay === true), JSON.stringify({ ok: v && v.ok, date: v && v.date, replay: v && v.replay, reason: v && v.reason })]);
  await q('G3.3', "today−8（20261222）→ ok:false, reason:'expired'",
    "(()=>{ __v48.setDate('20261230'); return __v48.codeParse(__v48.codeMake('20261222')); })()",
    (v) => [!!(v && v.ok === false && v.reason === 'expired'), JSON.stringify({ ok: v && v.ok, reason: v && v.reason, date: v && v.date })]);
  await q('G3.4', 'dayDiff：20261222→20261230=8、20261223→20261230=7、同日=0、跨月 20261231→20270101=1、反向 −1',
    "(()=>{ const f=__v48.dayDiff; return { a:f('20261222','20261230'), b:f('20261223','20261230'), c:f('20261230','20261230'), d:f('20261231','20270101'), e:f('20261231','20261230') }; })()",
    (v) => [v.a === 8 && v.b === 7 && v.c === 0 && v.d === 1 && v.e === -1, JSON.stringify(v)]);

  /* =====================================================================
   * 组 9（纯函数部分）：词缀恒等 / 分布 / 公式
   * ===================================================================== */
  console.log('\n===== G9 词缀（纯函数） =====');
  await q('G9.1', '同一日期 200 次 dailyAffix 恒等，且 ∈ V48_DAILY_MODS 6 条',
    "(()=>{ const a=[]; for(let i=0;i<200;i++) a.push(__v48.dailyAffix('20261230')); return { same:a.every(function(x){ return x===a[0]; }), v:a[0] }; })()",
    (v) => [v.same && MODS6.indexOf(v.v) >= 0, JSON.stringify(v)]);
  await q('G9.2', '1000 个日期（20260101 起 1000 天）覆盖 6 条且每条 ≥5%（≥50 次）',
    "(()=>{ const ids=" + JSON.stringify(MODS6) + "; const cnt={}; for(const id of ids) cnt[id]=0; const d=new Date(Date.UTC(2026,0,1)); let bad=0; for(let i=0;i<1000;i++){ const ds=''+d.getUTCFullYear()+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0'); const a=__v48.dailyAffix(ds); if(!(a in cnt)) bad++; else cnt[a]++; d.setUTCDate(d.getUTCDate()+1); } return { cnt:cnt, bad:bad }; })()",
    (v) => { const ok = v.bad === 0 && MODS6.every((id) => v.cnt[id] >= 50); return [ok, JSON.stringify(v.cnt) + ' bad=' + v.bad]; });
  await q('G9.3', 'dailyAffix 与文档公式一致（V48_DAILY_MODS[hash(date8+"|affix") % 6]；raw FNV 或 TINCAN-DAILY2| 前缀变体二者之一，1000 天全部命中）',
    "(()=>{ const A='0123456789ABCDEFGHJKMNPQRSTVWXYZ'; function f(s){ let h=0x811C9DC5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; } return h>>>0; } const ids=" + JSON.stringify(MODS6) + "; let rawMis=0, preMis=0, n=0; const d=new Date(Date.UTC(2026,0,1)); for(let i=0;i<1000;i++){ const ds=''+d.getUTCFullYear()+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0'); const a=__v48.dailyAffix(ds); if(a!==ids[f(ds+'|affix')%6]) rawMis++; if(a!==ids[f('TINCAN-DAILY2|'+ds+'|affix')%6]) preMis++; n++; d.setUTCDate(d.getUTCDate()+1); } return { rawMis:rawMis, preMis:preMis, n:n }; })()",
    (v) => [v.rawMis === 0 || v.preMis === 0, JSON.stringify(v) + (v.rawMis === 0 ? ' → 采用 raw 变体' : (v.preMis === 0 ? ' → 采用 TINCAN-DAILY2| 前缀变体' : ' → 两种文档变体都不匹配'))]);

  /* =====================================================================
   * 组 4：同码同局（今日每日 startGame(1,true) 两次）
   * ===================================================================== */
  console.log('\n===== G4 同码同局 =====');
  try {
    const r4 = await ev("(()=>{ __v48.setDate('20261230'); const d=__v46.date(); startGame(1,true); const sig1=__qa.sig(); const s1={ isDaily:S.isDaily===true, dailyDate:S.dailyDate, dailySeed:S.dailySeed, kind:S.kind, mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), heat:S.heat, diff:OPT.diff|0, mode:S.mode, wave:S.wave, runRaw:localStorage.getItem('tincan.run'), affix:__v48.dailyAffix('20261230') }; startGame(1,true); const sig2=__qa.sig(); const s2={ isDaily:S.isDaily===true, dailyDate:S.dailyDate, dailySeed:S.dailySeed, kind:S.kind, mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), heat:S.heat, diff:OPT.diff|0, mode:S.mode, wave:S.wave }; return { d:d, s1:s1, s2:s2, sig1:sig1, sig2:sig2 }; })()");
    DATA.g4 = { s1: r4.s1, s2: r4.s2, sigLen: r4.sig1.length };
    check('G4.1', '__v48.setDate 转发 __v46.setDate（注入 20261230 后 __v46.date()==="20261230"）', r4.d === '20261230', 'date=' + r4.d);
    check('G4.2', '今日每日 startGame(1,true)：S.isDaily=true / S.dailyDate=20261230 / S.dailySeed=20261230 / S.kind="daily" / OPT.diff=1 / S.heat=0 / mode=play / wave=1',
      r4.s1.isDaily && r4.s1.dailyDate === '20261230' && r4.s1.dailySeed === 20261230 && r4.s1.kind === 'daily' && r4.s1.heat === 0 && r4.s1.diff === 1 && r4.s1.mode === 'play' && r4.s1.wave === 1, JSON.stringify(r4.s1));
    check('G4.3', "S.mods 长度 1 且 [0] === __v48.dailyAffix('20261230')（∈ 6 条词缀池）",
      Array.isArray(r4.s1.mods) && r4.s1.mods.length === 1 && r4.s1.mods[0] === r4.s1.affix && MODS6.indexOf(r4.s1.affix) >= 0, JSON.stringify({ mods: r4.s1.mods, affix: r4.s1.affix }));
    check('G4.4', '同日期两次 startGame(1,true) 状态签名逐字节一致（mode/wave/P/spawnQ/词缀/种子）', r4.sig1 === r4.sig2, 'sigLen=' + String(r4.sig1).length + (r4.sig1 === r4.sig2 ? '' : ' a=' + String(r4.sig1).slice(0, 200) + ' b=' + String(r4.sig2).slice(0, 200)));
    check('G4.5', '第二次开局后各字段仍一致（isDaily/dailyDate/dailySeed/kind/mods/heat/diff）',
      r4.s2.isDaily && r4.s2.dailyDate === '20261230' && r4.s2.dailySeed === 20261230 && r4.s2.kind === 'daily' && JSON.stringify(r4.s2.mods) === JSON.stringify(r4.s1.mods) && r4.s2.heat === 0 && r4.s2.diff === 1, JSON.stringify(r4.s2));
    check('G4.6', '今日每日不写 tincan.run（localStorage["tincan.run"] === null）', r4.s1.runRaw === null, 'runRaw=' + String(r4.s1.runRaw));
  } catch (e) { check('G4.99', 'G4 组完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* =====================================================================
   * 组 5：回放开局（startGame(1,true,{date:'20261229'})）
   * ===================================================================== */
  console.log('\n===== G5 回放开局 =====');
  try {
    const r5 = await ev("(()=>{ __v48.setDate('20261230'); startGame(1,true,{date:'20261229'}); const sig1=__qa.sig(); const s1={ isDaily:S.isDaily===true, dailyReplay:S.dailyReplay===true, dailyDate:S.dailyDate, dailySeed:S.dailySeed, kind:S.kind, mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), heat:S.heat, diff:OPT.diff|0, mode:S.mode, wave:S.wave, runRaw:localStorage.getItem('tincan.run'), affix:__v48.dailyAffix('20261229') }; startGame(1,true,{date:'20261229'}); const sig2=__qa.sig(); const s2={ isDaily:S.isDaily===true, dailyReplay:S.dailyReplay===true, dailyDate:S.dailyDate, mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), kind:S.kind }; startGame(1,true,{date:'20261230'}); const todayOpt={ dailyReplay:!!S.dailyReplay, dailyDate:S.dailyDate, kind:S.kind, isDaily:!!S.isDaily, mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), affix:__v48.dailyAffix('20261230') }; return { s1:s1, s2:s2, sig1:sig1, sig2:sig2, todayOpt:todayOpt }; })()");
    DATA.g5 = { s1: r5.s1, sigLen: r5.sig1.length };
    check('G5.1', "回放 startGame(1,true,{date:'20261229'})：S.isDaily=true / S.dailyReplay=true / S.dailyDate='20261229' / S.dailySeed=20261229 / S.kind='daily' / heat=0 / diff=1 / wave=1",
      r5.s1.isDaily && r5.s1.dailyReplay && r5.s1.dailyDate === '20261229' && r5.s1.dailySeed === 20261229 && r5.s1.kind === 'daily' && r5.s1.heat === 0 && r5.s1.diff === 1 && r5.s1.mode === 'play' && r5.s1.wave === 1, JSON.stringify(r5.s1));
    check('G5.2', "S.mods=[__v48.dailyAffix('20261229')]（长度 1、词缀池内）",
      Array.isArray(r5.s1.mods) && r5.s1.mods.length === 1 && r5.s1.mods[0] === r5.s1.affix && MODS6.indexOf(r5.s1.affix) >= 0, JSON.stringify({ mods: r5.s1.mods, affix: r5.s1.affix }));
    check('G5.3', '同日期两次回放开局状态签名逐字节一致', r5.sig1 === r5.sig2, 'sigLen=' + String(r5.sig1).length + (r5.sig1 === r5.sig2 ? '' : ' a=' + String(r5.sig1).slice(0, 200) + ' b=' + String(r5.sig2).slice(0, 200)));
    check('G5.4', '回放局不写 tincan.run（localStorage["tincan.run"] === null）', r5.s1.runRaw === null, 'runRaw=' + String(r5.s1.runRaw));
    check('G5.5', "startGame(1,true,{date:今日}) → S.dailyReplay=false、S.dailyDate='20261230'、S.kind='daily'、词缀=今日词缀（码=今日走今日局）",
      r5.todayOpt.dailyReplay === false && r5.todayOpt.dailyDate === '20261230' && r5.todayOpt.kind === 'daily' && r5.todayOpt.isDaily && r5.todayOpt.mods.length === 1 && r5.todayOpt.mods[0] === r5.todayOpt.affix, JSON.stringify(r5.todayOpt));
  } catch (e) { check('G5.99', 'G5 组完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* =====================================================================
   * 组 6：回放结算（只写 daily2.replay + hist 条目 replay:1）
   * ===================================================================== */
  console.log('\n===== G6 回放结算 =====');
  await fresh(URL_ZH);
  try {
    const r6 = await ev("(()=>{ __v48.setDate('20261230'); __v46.daily(); const snap={ dailyRaw:__qa.dailyRaw(), histRaw:__qa.histRaw(), d2:__qa.d2(), meta:__qa.meta(), ach:__qa.ach(), histN:(__qa.hist()||[]).length, runRaw:__qa.runRaw(), bestRaw:__qa.bestRaw() }; startGame(1,true,{date:'20261229'}); const st={ dailyDate:S.dailyDate, replay:!!S.dailyReplay }; S.score=500; S.wave=3; S.kills=2; gameOver(); const a1={ dailyRaw:__qa.dailyRaw(), histRaw:__qa.histRaw(), d2:__qa.d2(), meta:__qa.meta(), ach:__qa.ach(), hist:__qa.hist(), mode:S.mode, runRaw:__qa.runRaw(), bestRaw:__qa.bestRaw() }; startGame(1,true,{date:'20261229'}); S.score=700; S.wave=2; S.kills=1; gameOver(); const a2={ dailyRaw:__qa.dailyRaw(), histRaw:__qa.histRaw(), d2:__qa.d2(), meta:__qa.meta(), hist:__qa.hist(), mode:S.mode, bestRaw:__qa.bestRaw() }; return { snap:snap, st:st, a1:a1, a2:a2 }; })()");
    DATA.g6a = { snapDaily: r6.snap.dailyRaw, a1d2: r6.a1.d2, a1histLast: (r6.a1.hist || []).slice(-1)[0] };
    const rp1 = (r6.a1.d2 && r6.a1.d2.replay && r6.a1.d2.replay['20261229']) || null;
    const rp2 = (r6.a2.d2 && r6.a2.d2.replay && r6.a2.d2.replay['20261229']) || null;
    check('G6.1', "回放局开始标记正确（S.dailyDate=20261229, S.dailyReplay=true）→ 结算后 S.mode='over'", r6.st.replay && r6.st.dailyDate === '20261229' && r6.a1.mode === 'over', JSON.stringify(r6.st) + ' mode=' + r6.a1.mode);
    check('G6.2', "daily2.replay['20261229'] = {runs:1, best:500, lastScore:500, lastWave:3}",
      !!rp1 && rp1.runs === 1 && rp1.best === 500 && rp1.lastScore === 500 && rp1.lastWave === 3, JSON.stringify(rp1));
    check('G6.3', '回放结算后 tincan.daily 原始串不变', r6.a1.dailyRaw === r6.snap.dailyRaw, 'before=' + String(r6.snap.dailyRaw) + ' after=' + String(r6.a1.dailyRaw));
    check('G6.4', '回放结算后 tincan.daily.hist 原始串不变', r6.a1.histRaw === r6.snap.histRaw, 'before=' + String(r6.snap.histRaw) + ' after=' + String(r6.a1.histRaw));
    check('G6.5', '回放结算后 daily2.streak 与 daily2.week 均不变',
      JSON.stringify(r6.a1.d2.streak) === JSON.stringify(r6.snap.d2.streak) && JSON.stringify(r6.a1.d2.week) === JSON.stringify(r6.snap.d2.week), JSON.stringify({ streakBefore: r6.snap.d2.streak, streakAfter: r6.a1.d2.streak, weekBefore: r6.snap.d2.week, weekAfter: r6.a1.d2.week }));
    check('G6.6', '回放不解锁 daily_done（ach.unlocked.daily_done 不存在）', !!(r6.a1.ach && r6.a1.ach.unlocked) && r6.a1.ach.unlocked.daily_done === undefined, JSON.stringify(r6.a1.ach && Object.keys(r6.a1.ach.unlocked || {})));
    check('G6.7', "回放不写 META：META.granted['daily:20261229'] 不存在且 badges/granted 不变",
      JSON.stringify(r6.a1.meta) === JSON.stringify(r6.snap.meta) && !(r6.a1.meta && r6.a1.meta.granted && ('daily:20261229' in r6.a1.meta.granted)), 'before=' + JSON.stringify(r6.snap.meta) + ' after=' + JSON.stringify(r6.a1.meta));
    const h1 = (r6.a1.hist || []).slice(-1)[0] || {};
    check("G6.8", "tincan.history 末尾条目：mode==='daily' 且 replay===1、score=500、wave=3；条数 +1",
      h1.mode === 'daily' && h1.replay === 1 && h1.score === 500 && h1.wave === 3 && (r6.a1.hist || []).length === r6.snap.histN + 1, JSON.stringify({ last: h1, nBefore: r6.snap.histN, nAfter: (r6.a1.hist || []).length }));
    check("G6.9", "同日第二次回放：daily2.replay['20261229'] runs 1→2、best→700、lastScore→700、lastWave→2；daily/hist/streak/META 仍不变",
      !!rp2 && rp2.runs === 2 && rp2.best === 700 && rp2.lastScore === 700 && rp2.lastWave === 2 && r6.a2.dailyRaw === r6.snap.dailyRaw && r6.a2.histRaw === r6.snap.histRaw && JSON.stringify(r6.a2.d2.streak) === JSON.stringify(r6.snap.d2.streak) && JSON.stringify(r6.a2.meta) === JSON.stringify(r6.snap.meta), JSON.stringify(rp2));
    const h2 = (r6.a2.hist || []).slice(-1)[0] || {};
    check('G6.10', "第二次回放 history 末尾条目 replay===1、mode==='daily'、score=700；tincan.run / tincan.best 未被回放写入",
      h2.mode === 'daily' && h2.replay === 1 && h2.score === 700 && r6.a1.runRaw === null && r6.a2.bestRaw === null, JSON.stringify({ last: h2, runRaw: r6.a1.runRaw, bestRaw: r6.a2.bestRaw }));
  } catch (e) { check('G6.99', 'G6 组完成（A 回放优先）', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  try {
    const r6b = await ev("(()=>{ __v48.setDate('20261230'); startGame(1,true); S.score=1000; S.wave=4; S.kills=5; gameOver(); const snapB={ dailyRaw:__qa.dailyRaw(), histRaw:__qa.histRaw(), d2:__qa.d2(), meta:__qa.meta(), ach:__qa.ach(), bestRaw:__qa.bestRaw(), daily:__v46.daily(), hist:__qa.hist() }; startGame(1,true,{date:'20261228'}); S.score=400; S.wave=2; S.kills=1; gameOver(); const afterB={ dailyRaw:__qa.dailyRaw(), histRaw:__qa.histRaw(), d2:__qa.d2(), meta:__qa.meta(), ach:__qa.ach(), bestRaw:__qa.bestRaw(), hist:__qa.hist(), daily:__v46.daily(), mode:S.mode }; return { snapB:snapB, afterB:afterB }; })()");
    DATA.g6b = { snapBdaily: r6b.snapB.daily, afterBd2: r6b.afterB.d2.replay, afterBdaily: r6b.afterB.daily };
    const sb = r6b.snapB, ab = r6b.afterB;
    check('G6.11', "前置：今日每日正常结算写入 tincan.daily {date:'20261230', best:1000, runs:1, lastScore:1000}、daily_done 解锁、granted['daily:20261230'] 存在",
      sb.daily && sb.daily.date === '20261230' && sb.daily.best === 1000 && sb.daily.runs === 1 && sb.daily.lastScore === 1000 && sb.ach.unlocked.daily_done !== undefined && !!sb.meta.granted['daily:20261230'], JSON.stringify({ daily: sb.daily, granted: grantedKeys(sb.meta), badges: badges(sb.meta) }));
    check('G6.12', '有今日成绩后回放（20261228，400 分）：tincan.daily / tincan.daily.hist 原始串不变、__v46.daily() 仍 best=1000 runs=1',
      ab.dailyRaw === sb.dailyRaw && ab.histRaw === sb.histRaw && ab.daily.date === '20261230' && ab.daily.best === 1000 && ab.daily.runs === 1, JSON.stringify({ dailyBefore: sb.daily, dailyAfter: ab.daily }));
    check('G6.13', '回放期间 daily2.streak / daily2.week / META（badges/granted/earned/owned）/ ach / tincan.best 全部不变',
      JSON.stringify(ab.d2.streak) === JSON.stringify(sb.d2.streak) && JSON.stringify(ab.d2.week) === JSON.stringify(sb.d2.week) && JSON.stringify(ab.meta) === JSON.stringify(sb.meta) && JSON.stringify(ab.ach) === JSON.stringify(sb.ach) && ab.bestRaw === sb.bestRaw,
      JSON.stringify({ streakBefore: sb.d2.streak, streakAfter: ab.d2.streak, metaSame: JSON.stringify(ab.meta) === JSON.stringify(sb.meta), achSame: JSON.stringify(ab.ach) === JSON.stringify(sb.ach) }));
    const rp = ab.d2.replay && ab.d2.replay['20261228'];
    check("G6.14", "daily2.replay['20261228'] = {runs:1, best:400, lastScore:400, lastWave:2}；旧 replay['20261229'].runs 保持 2",
      !!rp && rp.runs === 1 && rp.best === 400 && rp.lastScore === 400 && rp.lastWave === 2 && ab.d2.replay['20261229'] && ab.d2.replay['20261229'].runs === 2, JSON.stringify({ r28: rp, r29: ab.d2.replay && ab.d2.replay['20261229'] }));
    const hl = (ab.hist || []).slice(-1)[0] || {};
    check("G6.15", "回放后 tincan.history 末尾条目 mode==='daily' && replay===1 && score=400；今日正常条目 replay 不为 1",
      hl.mode === 'daily' && hl.replay === 1 && hl.score === 400 && (() => { const t = (ab.hist || []).filter((x) => x && x.score === 1000).slice(-1)[0]; return !!t && t.mode === 'daily' && t.replay !== 1; })(), JSON.stringify({ last: hl, n: (ab.hist || []).length }));
  } catch (e) { check('G6.98', 'G6 组完成（B 有档回放）', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* =====================================================================
   * 组 7：连续天数
   * ===================================================================== */
  console.log('\n===== G7 连续 =====');
  await fresh(URL_ZH);
  try {
    const r7 = await ev("(()=>{ const out=[]; const m0=__qa.meta(); const steps=['20261228','20261229','20261230','20261231']; for(let i=0;i<steps.length;i++){ __v48.setDate(steps[i]); startGame(1,true); S.score=(i+1)*100; gameOver(); out.push({ tag:steps[i], d2:__qa.d2(), meta:__qa.meta(), daily:__v46.daily(), ach:Object.keys(__v46.ach().unlocked) }); } startGame(1,true); S.score=555; gameOver(); out.push({ tag:'20261231#2', d2:__qa.d2(), meta:__qa.meta(), daily:__v46.daily() }); __v48.setDate('20270102'); startGame(1,true); S.score=900; gameOver(); out.push({ tag:'20270102', d2:__qa.d2(), meta:__qa.meta(), daily:__v46.daily() }); return { m0:m0, out:out }; })()");
    DATA.g7 = r7.out.map((s) => ({ tag: s.tag, streak: s.d2.streak, week: s.d2.week, badges: badges(s.meta), granted: grantedKeys(s.meta) }));
    const m0 = r7.m0; const S = r7.out;
    const st = (i) => (S[i].d2 && S[i].d2.streak) || {};
    check('G7.1', '基线：无 daily2 时默认（badges=0、granted 空；streak 由 0 起）', badges(m0) === 0 && grantedKeys(m0).length === 0, JSON.stringify({ badges: badges(m0), granted: grantedKeys(m0), d0: r7.out[0].d2 && r7.out[0].d2.streak }));
    check('G7.2', '20261228 首次今日每日结算：streak.cur=1、best=1、last=20261228；daily_done 解锁；daily:20261228 发放；徽章 +10（daily +5 + ach:daily_done +5）',
      st(0).cur === 1 && st(0).best === 1 && st(0).last === '20261228' && S[0].ach.indexOf('daily_done') >= 0 && !!S[0].meta.granted['daily:20261228'] && badges(S[0].meta) - badges(m0) === 10, JSON.stringify({ streak: st(0), granted: grantedKeys(S[0].meta), badges: badges(S[0].meta) }));
    check('G7.3', '20261229 结算：streak.cur=2、best=2、last=20261229；徽章只 +5（仅 daily:20261229）',
      st(1).cur === 2 && st(1).best === 2 && st(1).last === '20261229' && badges(S[1].meta) - badges(S[0].meta) === 5 && JSON.stringify(grantedDiff(S[0].meta, S[1].meta)) === JSON.stringify(['daily:20261229']), JSON.stringify({ streak: st(1), diff: grantedDiff(S[0].meta, S[1].meta), badges: badges(S[1].meta) }));
    check('G7.4', '20261230 结算：streak.cur=3、best=3、last=20261230；META.granted["streak:3"] 出现，新增授予 = {daily:20261230, streak:3, weekgoal:2026-W53}，徽章 +30',
      st(2).cur === 3 && st(2).best === 3 && st(2).last === '20261230' && !!S[2].meta.granted['streak:3'] && JSON.stringify(grantedDiff(S[1].meta, S[2].meta)) === JSON.stringify(['daily:20261230', 'streak:3', 'weekgoal:2026-W53']) && badges(S[2].meta) - badges(S[1].meta) === 30, JSON.stringify({ streak: st(2), diff: grantedDiff(S[1].meta, S[2].meta), badgeDelta: badges(S[2].meta) - badges(S[1].meta) }));
    check('G7.5', 'streak:3 徽章 +10 归因：第 3 天徽章增量 30 − daily 5 − weekgoal 15 = 10；streak:7 / streak:14 未发',
      (badges(S[2].meta) - badges(S[1].meta) - 5 - 15) === 10 && !('streak:7' in S[2].meta.granted) && !('streak:14' in S[2].meta.granted), JSON.stringify({ attr: badges(S[2].meta) - badges(S[1].meta) - 20, granted: grantedKeys(S[2].meta) }));
    check('G7.6', '20261231 结算：streak.cur=4、best=4、last=20261231；徽章只 +5，新增授予仅 daily:20261231，streak:7 未发',
      st(3).cur === 4 && st(3).best === 4 && st(3).last === '20261231' && badges(S[3].meta) - badges(S[2].meta) === 5 && JSON.stringify(grantedDiff(S[2].meta, S[3].meta)) === JSON.stringify(['daily:20261231']) && !('streak:7' in S[3].meta.granted), JSON.stringify({ streak: st(3), diff: grantedDiff(S[2].meta, S[3].meta), badgeDelta: badges(S[3].meta) - badges(S[2].meta) }));
    check('G7.7', '同日（20261231）再次结算：streak.cur 仍 4、best 4；徽章与 granted 均不变；daily.runs 1→2；streak:3 不重复发',
      st(4).cur === 4 && st(4).best === 4 && badges(S[4].meta) === badges(S[3].meta) && JSON.stringify(grantedKeys(S[4].meta)) === JSON.stringify(grantedKeys(S[3].meta)) && S[4].daily.runs === 2, JSON.stringify({ streak: st(4), badges: badges(S[4].meta), runs: S[4].daily.runs }));
    check('G7.8', '跳到 20270102（隔一天）结算：streak.cur 归 1、best 保持 4、last=20270102；徽章只 +5（仅 daily:20270102）',
      st(5).cur === 1 && st(5).best === 4 && st(5).last === '20270102' && badges(S[5].meta) - badges(S[4].meta) === 5 && JSON.stringify(grantedDiff(S[4].meta, S[5].meta)) === JSON.stringify(['daily:20270102']), JSON.stringify({ streak: st(5), diff: grantedDiff(S[4].meta, S[5].meta), badgeDelta: badges(S[5].meta) - badges(S[4].meta) }));
    check('G7.9', 'streak:3 全程只发一次（最终 granted 里 streak 键只有 streak:3 一个）',
      grantedKeys(S[5].meta).filter((k) => k.indexOf('streak:') === 0).join(',') === 'streak:3', JSON.stringify(grantedKeys(S[5].meta).filter((k) => k.indexOf('streak:') === 0)));
  } catch (e) { check('G7.99', 'G7 组完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* =====================================================================
   * 组 8：周目标（ISO 周）
   * ===================================================================== */
  console.log('\n===== G8 周目标 =====');
  await fresh(URL_ZH);
  try {
    const r8 = await ev("(()=>{ const out=[]; const m0=__qa.meta(); const steps=['20261228','20261229','20261230','20261231','20270104']; for(let i=0;i<steps.length;i++){ __v48.setDate(steps[i]); startGame(1,true); S.score=(i+1)*100; gameOver(); out.push({ tag:steps[i], d2:__qa.d2(), meta:__qa.meta(), weekly:__v48.isoWeek(steps[i]) }); } const iso=['20261228','20261230','20270103','20270104','20270101'].map(function(d){ return __v48.isoWeek(d); }); return { m0:m0, out:out, iso:iso }; })()");
    DATA.g8 = r8.out.map((s) => ({ tag: s.tag, week: s.d2.week, weekly: s.weekly, badges: badges(s.meta), granted: grantedKeys(s.meta) }));
    const S = r8.out;
    const wk = (i) => (S[i].d2 && S[i].d2.week) || {};
    check('G8.1', "isoWeek：20261228/20261230/20270103 → '2026-W53'；20270104 → '2027-W01'",
      r8.iso[0] === '2026-W53' && r8.iso[1] === '2026-W53' && r8.iso[2] === '2026-W53' && r8.iso[3] === '2027-W01', JSON.stringify(r8.iso));
    check("G8.2", "20261228 结算：week.k='2026-W53'、days=1、runs=1、best=100",
      wk(0).k === '2026-W53' && wk(0).days === 1 && wk(0).runs === 1 && wk(0).best === 100, JSON.stringify(wk(0)));
    check("G8.3", "20261229 结算：week.k 仍 '2026-W53'、days=2、runs=2、best=200；weekgoal 尚未发放",
      wk(1).k === '2026-W53' && wk(1).days === 2 && wk(1).runs === 2 && wk(1).best === 200 && !('weekgoal:2026-W53' in S[1].meta.granted), JSON.stringify(wk(1)));
    check("G8.4", "20261230 结算（本周第 3 天）：days=3、runs=3；META.granted['weekgoal:2026-W53'] 发放；新增授予 = {daily:20261230, streak:3, weekgoal:2026-W53}；徽章增量 30",
      wk(2).k === '2026-W53' && wk(2).days === 3 && wk(2).runs === 3 && wk(2).best === 300 && !!S[2].meta.granted['weekgoal:2026-W53'] && JSON.stringify(grantedDiff(S[1].meta, S[2].meta)) === JSON.stringify(['daily:20261230', 'streak:3', 'weekgoal:2026-W53']) && badges(S[2].meta) - badges(S[1].meta) === 30, JSON.stringify({ week: wk(2), diff: grantedDiff(S[1].meta, S[2].meta), badgeDelta: badges(S[2].meta) - badges(S[1].meta) }));
    check('G8.5', 'weekgoal 徽章 +15 归因：第 3 天增量 30 − daily 5 − streak:3 10 = 15，且只在第 3 天发一次',
      (badges(S[2].meta) - badges(S[1].meta) - 5 - 10) === 15, 'attr=' + (badges(S[2].meta) - badges(S[1].meta) - 15));
    check("G8.6", "20261231 结算（同周第 4 天）：days=4、runs=4；weekgoal:2026-W53 不重复发（新增授予仅 daily:20261231，徽章 +5）",
      wk(3).k === '2026-W53' && wk(3).days === 4 && wk(3).runs === 4 && JSON.stringify(grantedDiff(S[2].meta, S[3].meta)) === JSON.stringify(['daily:20261231']) && badges(S[3].meta) - badges(S[2].meta) === 5, JSON.stringify({ week: wk(3), diff: grantedDiff(S[2].meta, S[3].meta), badgeDelta: badges(S[3].meta) - badges(S[2].meta) }));
    check("G8.7", "跨周 20270104（2027-W01 周一）：week.k 变为 '2027-W01'、days 从 1 重新计、runs=1、best=500",
      wk(4).k === '2027-W01' && wk(4).days === 1 && wk(4).runs === 1 && wk(4).best === 500, JSON.stringify(wk(4)));
    check("G8.8", "跨周后：未发 weekgoal:2027-W01（仅 1 天）；新增授予仅 daily:20270104；旧周 weekgoal:2026-W53 仍在 granted",
      !('weekgoal:2027-W01' in S[4].meta.granted) && JSON.stringify(grantedDiff(S[3].meta, S[4].meta)) === JSON.stringify(['daily:20270104']) && !!S[4].meta.granted['weekgoal:2026-W53'], JSON.stringify({ diff: grantedDiff(S[3].meta, S[4].meta), granted: grantedKeys(S[4].meta) }));
  } catch (e) { check('G8.99', 'G8 组完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* =====================================================================
   * 组 10：7 日曲线
   * ===================================================================== */
  console.log('\n===== G10 7 日曲线 =====');
  await fresh(URL_ZH);
  try {
    const r10 = await ev("(()=>{ __v48.setDate('20261228'); startGame(1,true); S.score=300; gameOver(); __v48.setDate('20261229'); startGame(1,true); S.score=700; gameOver(); __v48.setDate('20261230'); startGame(1,true); S.score=1200; gameOver(); return { curve:__v48.dailyCurve(), daily:__v46.daily(), hist:__v46.dailyHist(), date:__v46.date() }; })()");
    DATA.g10 = { curve: r10.curve, daily: r10.daily, hist: r10.hist };
    const cv = Array.isArray(r10.curve) ? r10.curve : [];
    const wantDates = ['20261224', '20261225', '20261226', '20261227', '20261228', '20261229', '20261230'];
    check('G10.1', 'dailyCurve() 返回数组、长度恒 7、每项含 {date,best,runs,today}', cv.length === 7 && cv.every((x) => x && typeof x.date === 'string' && /^\d{8}$/.test(x.date) && typeof x.best === 'number' && typeof x.runs === 'number'), JSON.stringify(cv.map((x) => x && x.date)));
    check('G10.2', '日期为最后 7 个本地日历日（20261224..20261230 连续升序），末位 date=今日', cv.length === 7 && cv.map((x) => x.date).join(',') === wantDates.join(',') && cv[6].date === r10.date, JSON.stringify(cv.map((x) => x.date)) + ' today=' + r10.date);
    check('G10.3', '末位 today===true，其余 6 项 today 为 false', cv.length === 7 && cv[6].today === true && cv.slice(0, 6).every((x) => !x.today), JSON.stringify(cv.map((x) => !!x.today)));
    check('G10.4', '缺日（20261224..20261227）best=0、runs=0', cv.length === 7 && cv.slice(0, 4).every((x) => x.best === 0 && x.runs === 0), JSON.stringify(cv.slice(0, 4)));
    check('G10.5', 'hist 已有日（20261228 best=300/runs=1、20261229 best=700/runs=1）曲线与 hist 一致', cv.length === 7 && cv[4].best === 300 && cv[4].runs === 1 && cv[5].best === 700 && cv[5].runs === 1 && r10.hist.length === 2 && r10.hist[0].date === '20261228' && r10.hist[1].date === '20261229', JSON.stringify({ d28: cv[4], d29: cv[5], hist: r10.hist }));
    check('G10.6', '今日项 best/runs 与 tincan.daily（1200/1）一致', cv.length === 7 && cv[6].best === 1200 && cv[6].runs === 1 && r10.daily.best === 1200 && r10.daily.runs === 1, JSON.stringify({ today: cv[6], daily: r10.daily }));
    check('G10.7', '曲线逐项与 hist/今日档交叉一致（非今日项：hist 有则同 best/runs，无则 0）',
      cv.length === 7 && cv.every((x, i) => { if (i === 6) return x.best === r10.daily.best && x.runs === r10.daily.runs; const h = r10.hist.find((e) => e.date === x.date); return h ? (x.best === h.best && x.runs === h.runs) : (x.best === 0 && x.runs === 0); }), JSON.stringify(cv));
  } catch (e) { check('G10.99', 'G10 组完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* =====================================================================
   * 组 9（副作用 + 词缀冒烟）
   * ===================================================================== */
  console.log('\n===== G9 词缀副作用/冒烟 =====');
  await fresh(URL_ZH);
  try {
    const base = await ev("(()=>{ __v48.setDate('20261230'); reset(); baseStats(); const p0={ maxhp:P.maxhp, hp:P.hp, spd:P.spd, rate:P.rate, bspd:P.bspd, dmg:P.dmg, shield:P.shield, dashCdMul:P.dashCdMul, lives:S.lives }; startGame(1); const p1={ maxhp:P.maxhp, hp:P.hp, spd:P.spd, rate:P.rate, bspd:P.bspd, dmg:P.dmg, shield:P.shield, dashCdMul:P.dashCdMul, lives:S.lives, kind:S.kind, mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), mode:S.mode, wave:S.wave, heat:S.heat|0 }; const modsOf={}; for(const id of " + JSON.stringify(MODS6) + ") modsOf[id]=(typeof __v48.modOf==='function')?!!__v48.modOf(id):null; return { p0:p0, p1:p1, modsOf:modsOf }; })()");
    DATA.g9base = base;
    check("G9.4", '普通开局（S.mods=[]）：S.kind==="normal"、S.mods 长度 0、S.heat=0、mode=play',
      base.p1.kind === 'normal' && Array.isArray(base.p1.mods) && base.p1.mods.length === 0 && base.p1.heat === 0 && base.p1.mode === 'play', JSON.stringify({ kind: base.p1.kind, mods: base.p1.mods, heat: base.p1.heat }));
    check("G9.5", "S.mods=[] 时 __v48.modOf('elite_watch'|'altar_plus'|'heavy_shells'|'light_treads'|'iron_skin'|'no_dash') 全 false",
      MODS6.every((id) => base.modsOf[id] === false), JSON.stringify(base.modsOf));
    {
      const p0 = base.p0, p1 = base.p1;
      const expRate = Math.max(0.06, p0.rate * 0.85);
      const ok = near(p1.rate, expRate, 1e-6) && p1.maxhp === p0.maxhp + 1 && p1.hp === p1.maxhp && near(p1.spd, p0.spd, 1e-6) && near(p1.bspd, p0.bspd, 1e-6) && near(p1.dmg, p0.dmg, 1e-6) && near(p1.shield, p0.shield, 1e-6) && near(p1.dashCdMul, p0.dashCdMul, 1e-6) && p1.lives === p0.lives;
      check('G9.6', '普通开局 P 关键属性 = 默认值（baseStats + 前期保底：rate×0.85、maxhp+1、其余 spd/bspd/dmg/shield/dashCdMul/lives 与 baseStats 相同）——零副作用',
        ok, JSON.stringify({ p0, p1, expRate }));
    }
    /* 找每个词缀的日期 */
    const amap = await ev("(()=>{ const ids=" + JSON.stringify(MODS6) + "; const map={}; const d=new Date(Date.UTC(2026,0,1)); for(let i=0;i<800 && Object.keys(map).length<6;i++){ const ds=''+d.getUTCFullYear()+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0'); const a=__v48.dailyAffix(ds); if(ids.indexOf(a)>=0 && !map[a]) map[a]=ds; d.setUTCDate(d.getUTCDate()+1); } return map; })()");
    DATA.g9dates = amap;
    const sm = await ev("(()=>{ const amap=" + JSON.stringify(amap) + "; const out={}; const ids=" + JSON.stringify(MODS6) + "; for(const id of ids){ const ds=amap[id]; if(!ds){ out[id]={ noDate:true }; continue; } __v48.setDate(ds); startGame(1,true); const o={ date:ds, mods:(S.mods||[]).slice(), kind:S.kind, isDaily:!!S.isDaily, dailyReplay:!!S.dailyReplay, lives:S.lives, maxhp:P.maxhp, hp:P.hp, spd:P.spd, rate:P.rate, bspd:P.bspd, dmg:P.dmg, shield:P.shield, dashCdMul:P.dashCdMul, dashT:P.dashT, dashCd:P.dashCd }; try{ tryDash(); o.dashAfter={ dashT:P.dashT, dashCd:P.dashCd }; }catch(e){ o.dashAfter={ err:String(e) }; } if(id==='altar_plus'){ try{ S.score=300; const E={}; const rr=evtResolveShrine('gold',E); o.shrine={ r:rr, runPicks:S.runPicks, mode:S.mode }; }catch(e){ o.shrine={ err:String(e) }; } } if(id==='elite_watch'){ try{ S.wave=11; nextWave(); o.spawnQ=spawnQ.map(function(q){ return { t:q.type, a:q.affix||'' }; }); }catch(e){ o.spawnQErr=String(e); } } out[id]=o; } return out; })()");
    DATA.g9smoke = sm;
    const p1 = base.p1;
    /* heavy_shells */
    {
      const o = sm.heavy_shells || {};
      const ok = !o.noDate && o.mods && o.mods[0] === 'heavy_shells' && near(o.rate, p1.rate * 0.83, 1e-5) && near(o.bspd, p1.bspd * 0.78, 1e-5) && near(o.dmg, p1.dmg + 1, 1e-6) && near(o.spd, p1.spd, 1e-6) && o.maxhp === p1.maxhp && near(o.shield, p1.shield, 1e-6) && near(o.dashCdMul, p1.dashCdMul, 1e-6) && o.lives === p1.lives;
      check("G9.7", '词缀 heavy_shells 冒烟：射击间隔×0.83、弹速×0.78、伤害+1，其余（spd/maxhp/shield/dashCdMul/lives）不变', ok, JSON.stringify({ date: o.date, rate: o.rate, wantRate: p1.rate * 0.83, bspd: o.bspd, wantBspd: p1.bspd * 0.78, dmg: o.dmg, wantDmg: p1.dmg + 1, spd: o.spd, wantSpd: p1.spd }));
    }
    /* light_treads */
    {
      const o = sm.light_treads || {};
      const ok = !o.noDate && o.mods && o.mods[0] === 'light_treads' && near(o.spd, p1.spd * 1.15, 1e-5) && near(o.dashCdMul, p1.dashCdMul * 0.60, 1e-5) && near(o.shield, Math.max(0, p1.shield - 0.3), 1e-6) && near(o.rate, p1.rate, 1e-6) && near(o.bspd, p1.bspd, 1e-6) && near(o.dmg, p1.dmg, 1e-6) && o.maxhp === p1.maxhp && o.lives === p1.lives;
      check('G9.8', '词缀 light_treads 冒烟：移速×1.15、冲刺冷却×0.60、受伤无敌−0.3s（下限 0），其余不变', ok, JSON.stringify({ date: o.date, spd: o.spd, wantSpd: p1.spd * 1.15, dashCdMul: o.dashCdMul, wantDashCdMul: p1.dashCdMul * 0.60, shield: o.shield, wantShield: Math.max(0, p1.shield - 0.3) }));
    }
    /* iron_skin */
    {
      const o = sm.iron_skin || {};
      const ok = !o.noDate && o.mods && o.mods[0] === 'iron_skin' && o.maxhp === Math.min(p1.maxhp, 2) && o.maxhp <= 2 && o.hp === o.maxhp && o.lives === p1.lives + 1 && near(o.spd, p1.spd, 1e-6) && near(o.rate, p1.rate, 1e-6) && near(o.dmg, p1.dmg, 1e-6) && near(o.bspd, p1.bspd, 1e-6) && near(o.shield, p1.shield, 1e-6) && near(o.dashCdMul, p1.dashCdMul, 1e-6);
      check('G9.9', '词缀 iron_skin 冒烟：maxhp=min(基础,2) 且 ≤2、hp=maxhp、S.lives+1，其余不变', ok, JSON.stringify({ date: o.date, maxhp: o.maxhp, hp: o.hp, lives: o.lives, wantLives: p1.lives + 1, baseMaxhp: p1.maxhp }));
    }
    /* no_dash */
    {
      const o = sm.no_dash || {};
      const da = o.dashAfter || {};
      const ok = !o.noDate && o.mods && o.mods[0] === 'no_dash' && near(o.spd, p1.spd * 1.25, 1e-5) && near(o.shield, p1.shield + 0.4, 1e-5) && da.dashT === 0 && da.dashCd === 0 && near(o.rate, p1.rate, 1e-6) && near(o.dmg, p1.dmg, 1e-6) && o.maxhp === p1.maxhp;
      check('G9.10', '词缀 no_dash 冒烟：移速×1.25、无敌+0.4s、tryDash() 不产生冲刺（dashT/dashCd 仍 0）', ok, JSON.stringify({ date: o.date, spd: o.spd, wantSpd: p1.spd * 1.25, shield: o.shield, wantShield: p1.shield + 0.4, dashAfter: da, dashCdMul: o.dashCdMul }));
    }
    /* altar_plus + baseline */
    let nbase = null;
    try { nbase = await ev("(()=>{ __v48.setDate('20261230'); startGame(1); let shrine=null; try{ S.score=300; const E={}; const rr=evtResolveShrine('gold',E); shrine={ r:rr, runPicks:S.runPicks, mode:S.mode }; }catch(e){ shrine={ err:String(e) }; } startGame(1); let spawn=null; try{ S.wave=11; nextWave(); spawn=spawnQ.map(function(q){ return { t:q.type, a:q.affix||'' }; }); }catch(e){ spawn={ err:String(e) }; } return { shrine:shrine, spawn:spawn }; })()"); } catch (e) { nbase = { err: String(e.message || e) }; }
    DATA.g9normal = nbase;
    {
      const o = (sm.altar_plus || {}).shrine || {};
      const bn = (nbase && nbase.shrine) || {};
      const ok = !!o && o.r === true && o.runPicks === 2 && bn.r === true && bn.runPicks === 1;
      check('G9.11', '词缀 altar_plus 冒烟：祭坛结算 evtResolveShrine 后 S.runPicks=2（普通局基线=1）', ok, JSON.stringify({ altar: o, normal: bn }));
    }
    {
      const o = sm.elite_watch || {};
      const sq = Array.isArray(o.spawnQ) ? o.spawnQ : null;
      const nspawn = (nbase && Array.isArray(nbase.spawn)) ? nbase.spawn : null;
      if (!sq) { check('G9.12', '词缀 elite_watch 冒烟：每 6 个常规敌人 1 个带词缀（swift/shield/burst/split 轮换）', false, JSON.stringify({ err: o.spawnQErr || 'no spawnQ', o: safeStr(o).slice(0, 200) })); }
      else {
        const n = sq.length;
        const ann = sq.map((x, i) => ({ i, a: x.a })).filter((x) => x.a !== '');
        const expIdx = []; for (let i = 6; i < n; i += 6) expIdx.push(i);
        const idxOk = JSON.stringify(ann.map((x) => x.i)) === JSON.stringify(expIdx);
        const cycOk = ann.every((x, k) => x.a === CYCLE[k % 4]);
        const bossFree = sq.every((x) => x.t !== 'boss');
        const baseClean = !!nspawn && nspawn.every((x) => x.a === '');
        check('G9.12', '词缀 elite_watch 冒烟：wave 12 spawnQ 中下标 6,12,… 带词缀（swift→shield→burst→split 轮换）、其余无词缀；普通局同波无词缀',
          bossFree && n >= 7 && ann.length >= 1 && idxOk && cycOk && baseClean, JSON.stringify({ date: o.date, n, ann: ann.slice(0, 6), expIdx: expIdx.slice(0, 6), cycOk, baseClean, normalAnnotated: nspawn ? nspawn.filter((x) => x.a !== '').length : null }));
      }
    }
  } catch (e) { check('G9.99', 'G9 副作用/冒烟组完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* =====================================================================
   * 组 11：面板 / 输入
   * ===================================================================== */
  console.log('\n===== G11 面板/输入 =====');
  await fresh(URL_ZH);
  try {
    try { await ev("__v48.setDate('20261230')"); } catch (e) {}
    await clickExpr("__v46.rect('ach')");
    await sleep(380);
    const pstate = await ev("({ panel:__v46.panel(), tab:(typeof v47PanelTab!=='undefined')?v47PanelTab:'<undef>', overflow:__v46.overflow() })");
    let tabsInfo = { tabs: [], L: null };
    try { tabsInfo = await ev("(()=>{ const L=v46PanelLayout(); const tabs=v47PanelTabRects(L).map(function(t){ return { key:t.key, label:String(t.label), x:t.x, y:t.y, w:t.w, h:t.h }; }); return { tabs:tabs, L:{ px:L.px, py:L.py, pw:L.pw, ph:L.ph } }; })()"); } catch (e) { tabsInfo.err = String(e.message || e); }
    DATA.g11tabs = tabsInfo;
    check('G11.1', "成就面板打开：v46Panel='ach'；v47PanelTabRects 返回 3 个 tab，key 顺序 ach/armory/daily",
      pstate.panel === 'ach' && tabsInfo.tabs.length === 3 && tabsInfo.tabs.map((t) => t.key).join(',') === 'ach,armory,daily', JSON.stringify({ panel: pstate.panel, tabs: tabsInfo.tabs.map((t) => t.key), err: tabsInfo.err }));
    {
      const ts = tabsInfo.tabs, L = tabsInfo.L;
      let overlap = false, inside = true, pos = true;
      if (L) for (let i = 0; i < ts.length; i++) {
        const a = ts[i];
        if (!(a.w > 0 && a.h > 0)) pos = false;
        if (a.x < L.px - 0.01 || a.y < L.py - 0.01 || a.x + a.w > L.px + L.pw + 0.01 || a.y + a.h > L.py + L.ph + 0.01) inside = false;
        for (let j = i + 1; j < ts.length; j++) { const c = ts[j]; if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) overlap = true; }
      }
      check('G11.2', '3 个 tab 按钮 rect 互不重叠、宽高>0、全部位于面板矩形内', ts.length === 3 && !overlap && inside && pos, JSON.stringify({ overlap, inside, pos, tabs: ts }));
    }
    await clickExpr("(()=>{ const ts=v47PanelTabRects(v46PanelLayout()); for(const t of ts){ if(t.key==='daily') return t; } return null; })()");
    await sleep(420);
    {
      const st = await ev("({ panel:__v46.panel(), tab:(typeof v47PanelTab!=='undefined')?v47PanelTab:'<undef>', overflow:__v46.overflow(), W:W, H:H })");
      check("G11.3", "真实点击 daily tab 后 v47PanelTab==='daily'、面板仍为 ach、1280×720 overflow()===false", st.tab === 'daily' && st.panel === 'ach' && st.overflow === false, JSON.stringify(st));
      await shot('zh-daily-tab-1280x720.png');
    }
    for (const [w, h] of [[640, 360], [844, 390], [2560, 1600]]) {
      await b.setViewport(w, h, 1);
      await sleep(850);
      const st = await ev("({ panel:__v46.panel(), tab:(typeof v47PanelTab!=='undefined')?v47PanelTab:'<undef>', overflow:__v46.overflow(), W:W, H:H })");
      check('G11.' + (w === 640 ? '4' : w === 844 ? '5' : '6'), `daily tab 在 ${w}×${h} 视口 overflow()===false（面板保持 ach/daily）`, st.overflow === false && st.panel === 'ach' && st.tab === 'daily', JSON.stringify(st));
      if (w === 844) await shot('zh-daily-tab-844x390.png');
    }
    await b.setViewport(1280, 720, 1);
    await sleep(600);
  } catch (e) { check('G11.90', 'G11 面板部分完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  try {
    /* 关闭面板 → 标题 */
    await pressKey('Escape', 'Escape', 27);
    await sleep(260);
    let st = await modalState();
    if (st.panel) { try { await ev("__v46.closePanel()"); } catch (e) {} await sleep(200); st = await modalState(); }
    check('G11.7', 'Esc 关闭成就面板后 v46Panel===null、S.mode===title', st.panel === null && st.mode === 'title', JSON.stringify(st));

    /* M / chip 打开模式面板 → Esc 关闭 */
    const mr = await openModes();
    st = await modalState();
    check('G11.8', '标题按 M（或点击左下模式 chip）→ v48Modal==="modes"', mr !== null && st.modal === 'modes' && st.mode === 'title', JSON.stringify({ route: mr, st }));
    await pressKey('Escape', 'Escape', 27);
    await sleep(280);
    st = await modalState();
    check('G11.9', '模式面板 Esc 关闭 → v48Modal===""', st.modal === '' && st.mode === 'title', JSON.stringify(st));

    /* 打开挑战码浮层（真实路径优先，回退 v48OpenCodeInput） */
    const oc = await openCodeInput();
    st = oc.st;
    DATA.g11open = { route: oc.route, st };
    check('G11.10', '打开挑战码输入浮层：v48CodeInputOpen===true 且 v48Modal==="code"（入口：模式面板第 5 行优先，回退 __v48 钩子）', oc.route !== null && st.open === true && st.modal === 'code' && st.mode === 'title', JSON.stringify({ route: oc.route, st }));
    const inp = await ev("({ inputs:__qa.input(), all:__qa.inputsAll(), focused:__qa.focusInput(), modal:(typeof v48Modal!=='undefined')?v48Modal:'<undef>', open:(typeof v48CodeInputOpen!=='undefined')?!!v48CodeInputOpen:null })");
    check('G11.11', '浮层打开时 document 中存在可见的 <input>（宽高>0、display/visibility 可见）', inp.inputs.length >= 1, JSON.stringify(inp));
    await shot('zh-code-overlay.png');

    /* Space / Enter 不启动游戏 */
    await pressKey('Space', ' ', 32);
    await sleep(160);
    const afterSpace = await modalState();
    await pressKey('Enter', 'Enter', 13);
    await sleep(240);
    const afterEnter = await modalState();
    check('G11.12', '浮层打开（输入框聚焦）时按 Space / Enter 不启动游戏：S.mode 仍为 title、v48CodeInputOpen 仍 true、paused 未变',
      afterSpace.mode === 'title' && afterSpace.open === true && afterEnter.mode === 'title' && afterEnter.open === true && afterEnter.paused === false, JSON.stringify({ afterSpace, afterEnter }));

    /* Esc 关闭 */
    await pressKey('Escape', 'Escape', 27);
    await sleep(320);
    const closed = await ev("({ open:(typeof v48CodeInputOpen!=='undefined')?!!v48CodeInputOpen:null, modal:(typeof v48Modal!=='undefined')?v48Modal:'<undef>', inputs:__qa.input().length, all:__qa.inputsAll(), mode:S.mode, panel:(typeof v46Panel!=='undefined')?v46Panel:null })");
    check('G11.13', 'Esc 关闭浮层：v48CodeInputOpen===false、v48Modal===""、无残留可见 input、S.mode 仍 title、面板未打开',
      closed.open === false && closed.modal === '' && closed.inputs === 0 && closed.mode === 'title' && closed.panel === null, JSON.stringify(closed));

    /* 合法码提交 → 回放开局（20261229） */
    const oc2 = await openCodeInput();
    const codeReplay = await ev("__v48.codeMake('20261229')");
    const codeToday = await ev("__v48.codeMake('20261230')");
    const affReplay = await ev("__v48.dailyAffix('20261229')");
    const affToday = await ev("__v48.dailyAffix('20261230')");
    DATA.g11codes = { codeReplay, codeToday, route2: oc2.route };
    if (oc2.st.open === true) {
      await ev("(()=>{ __qa.focusInput(); __qa.setInput(''); return 1; })()");
      try { await b.send('Input.insertText', { text: codeReplay }); } catch (e) {}
      await sleep(120);
      let iv = await ev("__qa.inputValue()");
      if (iv !== codeReplay) { await ev("(()=>{ __qa.setInput(" + JSON.stringify(codeReplay) + "); return 1; })()"); await sleep(60); }
      await pressKey('Enter', 'Enter', 13);
      await sleep(520);
      let rp = await ev("({ mode:S.mode, isDaily:!!S.isDaily, replay:!!S.dailyReplay, date:S.dailyDate||'', mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), kind:S.kind, open:(typeof v48CodeInputOpen!=='undefined')?!!v48CodeInputOpen:null, modal:(typeof v48Modal!=='undefined')?v48Modal:'<undef>', wave:S.wave, heat:S.heat|0, diff:OPT.diff|0 })");
      if (rp.mode !== 'play') { const clicked = await clickConfirmButton(); await sleep(360); rp = await ev("({ mode:S.mode, isDaily:!!S.isDaily, replay:!!S.dailyReplay, date:S.dailyDate||'', mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), kind:S.kind, open:(typeof v48CodeInputOpen!=='undefined')?!!v48CodeInputOpen:null, modal:(typeof v48Modal!=='undefined')?v48Modal:'<undef>', wave:S.wave, heat:S.heat|0, diff:OPT.diff|0 })"); rp.clicked = clicked; }
      DATA.g11submit = rp;
      check('G11.14', "浮层输入合法回放码（20261229）回车提交 → 进入该日回放开局：mode=play、isDaily、dailyReplay、dailyDate='20261229'、mods=[affix]、kind='daily'、wave=1、heat=0、diff=1；浮层已关闭（v48CodeInputOpen=false、v48Modal=''）",
        rp.mode === 'play' && rp.isDaily && rp.replay && rp.date === '20261229' && Array.isArray(rp.mods) && rp.mods.length === 1 && rp.mods[0] === affReplay && rp.kind === 'daily' && rp.wave === 1 && rp.heat === 0 && rp.diff === 1 && rp.open === false && rp.modal === '', JSON.stringify(rp));
    } else { check('G11.14', '浮层输入合法回放码 → 回放开局', false, 'code overlay not open: ' + JSON.stringify(oc2)); }

    /* 回放结算返回标题 → 提交今日码 → 今日开局（非回放） */
    if (await ev("S.mode==='play' && !!S.isDaily && !!S.dailyReplay")) {
      await ev("(()=>{ S.score=10; S.wave=1; gameOver(); return 1; })()");
      await sleep(360);
      await shot('zh-replay-over.png');
      await clickExpr("v46OverDailyLayout().home");
      const backOk = await waitFor("S.mode==='title'", 3000);
      await sleep(300);
      const backSt = await modalState();
      if (backOk) {
        const oc3 = await openCodeInput();
        if (oc3.st.open === true) {
          await ev("(()=>{ __qa.focusInput(); __qa.setInput(" + JSON.stringify(codeToday) + "); return 1; })()");
          await sleep(70);
          await pressKey('Enter', 'Enter', 13);
          await sleep(520);
          let tp = await ev("({ mode:S.mode, isDaily:!!S.isDaily, replay:!!S.dailyReplay, date:S.dailyDate||'', mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), kind:S.kind, open:(typeof v48CodeInputOpen!=='undefined')?!!v48CodeInputOpen:null, modal:(typeof v48Modal!=='undefined')?v48Modal:'<undef>' })");
          if (tp.mode !== 'play') { await clickConfirmButton(); await sleep(360); tp = await ev("({ mode:S.mode, isDaily:!!S.isDaily, replay:!!S.dailyReplay, date:S.dailyDate||'', mods:Array.isArray(S.mods)?S.mods.slice():String(S.mods), kind:S.kind, open:(typeof v48CodeInputOpen!=='undefined')?!!v48CodeInputOpen:null, modal:(typeof v48Modal!=='undefined')?v48Modal:'<undef>' })"); }
          check('G11.15', "回放结算点「返回标题」→ title；再提交今日码（20261230）→ 今日每日开局（dailyReplay=false、dailyDate=20261230、mods=[今日词缀]）",
            backSt.mode === 'title' && tp.mode === 'play' && tp.isDaily && tp.replay === false && tp.date === '20261230' && tp.kind === 'daily' && tp.mods.length === 1 && tp.mods[0] === affToday && tp.open === false && tp.modal === '', JSON.stringify({ back: backSt, today: tp }));
        } else { check('G11.15', '提交今日码 → 今日每日开局', false, 'code overlay not open on second open: ' + JSON.stringify(oc3)); }
      } else { check('G11.15', '回放结算「返回标题」可点击 → title', false, 'still mode=' + (await ev('S.mode'))); }
    }
  } catch (e) { check('G11.91', 'G11 输入浮层部分完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 400)); }

  /* =====================================================================
   * 组 12：EN（?lang=en）
   * ===================================================================== */
  console.log('\n===== G12 EN =====');
  await fresh(URL_EN);
  try {
    const info = await ev("({ lang:(typeof LANG==='string')?LANG:'', mode:S.mode })");
    check('G12.0', '?lang=en 加载：LANG=en、mode=title', info.lang === 'en' && info.mode === 'title', JSON.stringify(info));
    await clickExpr("__v46.rect('ach')");
    await sleep(400);
    await clickExpr("(()=>{ const ts=v47PanelTabRects(v46PanelLayout()); for(const t of ts){ if(t.key==='daily') return t; } return null; })()");
    await sleep(450);
    let texts = await captureTexts(480);
    let cjk = texts.filter((t) => CJK.test(String(t)));
    const tabSt = await ev("({ panel:__v46.panel(), tab:(typeof v47PanelTab!=='undefined')?v47PanelTab:'<undef>', overflow:__v46.overflow() })");
    DATA.g12tab = { n: texts.length, cjk, sample: texts.slice(-40) };
    check('G12.1', 'EN 每日 tab：fillText 文案无汉字（/[\u4e00-\u9fff]/ 零命中）、有内容且含 Daily/DAILY', cjk.length === 0 && texts.length > 0 && (hasAny(texts, 'Daily') || hasAny(texts, 'DAILY')), 'n=' + texts.length + ' cjk=' + JSON.stringify(cjk.slice(0, 6)) + ' sample=' + JSON.stringify(texts.slice(-14)));
    check('G12.2', 'EN 每日 tab：v47PanelTab=daily、面板 ach、overflow()===false', tabSt.panel === 'ach' && tabSt.tab === 'daily' && tabSt.overflow === false, JSON.stringify(tabSt));
    await shot('en-daily-tab.png');

    /* EN 回放结算 */
    await pressKey('Escape', 'Escape', 27);
    await sleep(260);
    await ev("(()=>{ __v48.setDate('20261230'); startGame(1,true,{date:'20261229'}); S.score=4321; S.wave=2; gameOver(); return 1; })()");
    await sleep(420);
    texts = await captureTexts(480);
    cjk = texts.filter((t) => CJK.test(String(t)));
    const dom1 = await ev("__qa.domText()");
    const hEN = await ev("(()=>{ const h=__qa.hist(); return h && h.length ? h[h.length-1] : null; })()");
    DATA.g12over = { n: texts.length, cjk, sample: texts.slice(-30) };
    const hasOverEn = hasAny(texts, 'GAME OVER') || hasAny(texts, '4321') || texts.some((t) => /replay/i.test(String(t)));
    check('G12.3', 'EN 回放结算：fillText + DOM 文本无汉字、绘制含英文结算文本（GAME OVER/分数/Replay 之一）；history 末条 replay===1/mode=daily',
      cjk.length === 0 && !CJK.test(dom1) && texts.length > 0 && hasOverEn && !!hEN && hEN.replay === 1 && hEN.mode === 'daily', 'n=' + texts.length + ' cjk=' + JSON.stringify(cjk.slice(0, 6)) + ' sample=' + JSON.stringify(texts.slice(-12)) + ' hist=' + JSON.stringify(hEN));
    await shot('en-replay-over.png');

    /* 返回标题 → 打开挑战码浮层（EN） */
    await clickExpr("v46OverDailyLayout().home");
    const backOk = await waitFor("S.mode==='title'", 3000);
    await sleep(320);
    const ocEN = await openCodeInput();
    if (backOk && ocEN.st.open === true) {
      await sleep(120);
      let ovTexts = await captureTexts(480);
      let ovCjk = ovTexts.filter((t) => CJK.test(String(t)));
      const domOv = await ev("__qa.domText()");
      DATA.g12overlay = { n: ovTexts.length, cjk: ovCjk, route: ocEN.route };
      check('G12.5', 'EN 挑战码浮层（打开态）：fillText + DOM 文本无汉字', ovCjk.length === 0 && !CJK.test(domOv), 'route=' + ocEN.route + ' n=' + ovTexts.length + ' cjk=' + JSON.stringify(ovCjk.slice(0, 6)) + ' sample=' + JSON.stringify(ovTexts.slice(-16)));
      await shot('en-code-overlay.png');

      /* 5 种错误文案 */
      const todayCode = await ev("__v48.codeMake('20261230')");
      const badChk = todayCode.slice(0, 19) + ALPHA[(ALPHA.indexOf(todayCode[19]) + 1) % 32];
      const cases = [
        { key: 'format', code: 'HELLO', re: /invalid/i, label: '格式不正确 → Invalid challenge code' },
        { key: 'date', code: expectedCode('20260230'), re: /no such date|invalid/i, label: '日期不存在 → No such date' },
        { key: 'checksum', code: badChk, re: /checksum/i, label: '校验失败 → Checksum mismatch' },
        { key: 'future', code: expectedCode('20261231'), re: /future/i, label: '未来日期 → Future date' },
        { key: 'expired', code: expectedCode('20261222'), re: /expired/i, label: '过期 → Expired (last 7 days only)' }
      ];
      let n = 0; const errTrace = [];
      for (const cs of cases) {
        n++;
        await submitCodeValue(cs.code);
        let tx = await captureTexts(360);
        let dom = await ev("__qa.domText()");
        let combined = tx.join(' | ') + ' || ' + dom;
        let stE = await modalState();
        if (!/✕/.test(combined)) {
          const ck = await clickConfirmButton();
          if (ck) { await sleep(160); tx = await captureTexts(360); dom = await ev("__qa.domText()"); combined = tx.join(' | ') + ' || ' + dom; stE = await modalState(); }
        }
        const cj = tx.filter((t) => CJK.test(String(t)));
        const domCjk = CJK.test(dom);
        const hasErrMark = /✕/.test(combined);
        const hasMsg = cs.re.test(combined);
        errTrace.push({ key: cs.key, code: cs.code, hasErrMark, hasMsg, cjk: cj.length, domCjk, mode: stE.mode, open: stE.open, hits: tx.filter((t) => /✕|invalid|checksum|future|expired|such date/i.test(String(t))).slice(0, 4) });
        check('G12.' + (5 + n), 'EN 挑战码错误文案[' + cs.key + ']：无汉字（fillText+DOM）、带「✕」错误标记、含 ' + cs.label + ' 类英文；仍 title 且浮层未关',
          cj.length === 0 && !domCjk && hasErrMark && hasMsg && stE.mode === 'title' && stE.open === true, JSON.stringify(errTrace[errTrace.length - 1]));
      }
      DATA.g12errors = errTrace;
      /* Esc 由 input 的 keydown 处理：若上面的兜底点击把焦点移到了按钮，先聚焦回输入框再按 Esc */
      try { await ev("(()=>{ return __qa.focusInput(); })()"); } catch (e) {}
      await sleep(80);
      await pressKey('Escape', 'Escape', 27);
      await sleep(280);
      const endSt = await modalState();
      check('G12.11', 'EN 浮层 Esc 关闭：v48CodeInputOpen=false、v48Modal=""、S.mode 仍 title', endSt.open === false && endSt.modal === '' && endSt.mode === 'title', JSON.stringify(endSt));
    } else { check('G12.5', 'EN 挑战码浮层可打开', false, JSON.stringify({ backOk, ocEN })); }
  } catch (e) { check('G12.98', 'G12 EN 组完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 400)); }

  /* 中文环境下错误文案仍为中文（正常） */
  try {
    await fresh(URL_ZH);
    const ocZ = await openCodeInput();
    if (ocZ.st.open === true) {
      await submitCodeValue('HELLO');
      const tx = await captureTexts(380);
      const dom = await ev("__qa.domText()");
      const combined = tx.join(' | ') + ' || ' + dom;
      const stZ = await modalState();
      DATA.g12zh = { hits: tx.filter((t) => /✕|格式|挑战码|错误/.test(String(t))).slice(0, 6), domSnippet: dom.slice(0, 200) };
      check('G12.12', '中文环境（?lang=zh）挑战码错误文案为中文且带「✕」；S.mode 仍 title、浮层未关', CJK.test(combined) && /✕/.test(combined) && stZ.mode === 'title' && stZ.open === true, JSON.stringify({ hits: DATA.g12zh.hits, mode: stZ.mode, open: stZ.open }));
      await shot('zh-code-overlay-error.png');
      try { await ev("(()=>{ return __qa.focusInput(); })()"); } catch (e) {}
      await sleep(80);
      await pressKey('Escape', 'Escape', 27);
      await sleep(250);
    } else { check('G12.12', '中文环境挑战码错误文案', false, 'overlay not open: ' + JSON.stringify(ocZ)); }
  } catch (e) { check('G12.97', '中文错误文案检查完成', false, 'SCRIPT_ERR ' + String(e.message || e).slice(0, 300)); }

  /* 全程 page exception / console.error */
  for (const x of errors) allErrors.push(x);
  check('G0.2', '全流程零 uncaught page exception / console.error', allErrors.length === 0, JSON.stringify(allErrors.slice(0, 6)));
} catch (e) {
  exitCode = 1;
  check('G99.1', 'harness 未抛出未捕获异常', false, String(e && (e.stack || e.message) || e).slice(0, 500));
}

const passed = R.filter((x) => x.ok).length;
const failed = R.length - passed;
const fails = R.filter((x) => !x.ok).map((x) => x.id);
console.log('SUMMARY: pass=' + passed + ' fail=' + failed);
try { fs.writeFileSync(RESULTS_JSON, JSON.stringify({ at: new Date().toISOString(), candidate: CAND.replace(/\\/g, '/'), passed, failed, skipped: SK, fails, results: R, data: DATA }, null, 2)); } catch (e) {}
try { await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: initId.identifier }); } catch (e) {}
try { await b.close(); } catch (e) {}
try { server.close(); } catch (e) {}
await sleep(250);
process.exit(failed > 0 ? 1 : (exitCode || 0));
