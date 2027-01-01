#!/usr/bin/env node
/* TINCAN v48.0.0 — 模式线功能验收（周常词缀 / Boss Rush / 无尽 / 模式面板 / 回归；12 组 122 条）
 * 仓库内入口：tools/qa/qa-modes.mjs（收编自 v48 工作区的 qa_v48_modes.mjs；断言原样，仅参数化路径与输出位置）
 * 用法：node tools/qa/qa-modes.mjs [candidateIndex.html] [--out=DIR] [--no-shots] [--baseline=FILE] [--root=DIR]
 *   默认候选：仓库根 index.html（由本文件位置推算）
 *   静态资源：从候选所在目录只读提供（默认即仓库根：vendor/ icons/ manifest.json …）；--root=DIR 可覆盖
 *   回归基线：默认 仓库根/index.v47.2.0.html（12.4–12.7 普通局签名对照；缺失则该组记 SKIP）；--baseline=FILE 可覆盖
 *   默认输出：<系统临时目录>/tincan-qa/modes/（qa-v48-modes-results.json + shots/*.png）；--out=DIR 可改；--no-shots 不写截图
 * 依赖：仅契约符号（window.__v48.*、v48Modal、v48* 全局函数、__v46/__v47 既有钩子）+ 真实鼠标/键盘事件。
 * 说明：本文件独立可跑，端口随机，不清别的 QA 产物。
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('用法: node tools/qa/qa-modes.mjs [candidateIndex.html] [--out=DIR] [--no-shots] [--baseline=FILE] [--root=DIR]');
  process.exit(0);
}
const valueOpts = ['out', 'baseline', 'root'];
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
  if (a === '--no-shots') continue;
  if (a.startsWith('--')) {
    const nm = a.slice(2).split('=')[0];
    if (!valueOpts.includes(nm)) { console.error('未知参数: ' + a); process.exit(2); }
    if (!a.includes('=')) i++;
    continue;
  }
  positional.push(a);
}
const OUT_DIR = path.resolve(getOpt('out') || path.join(os.tmpdir(), 'tincan-qa', 'modes'));
const CAND = path.resolve(positional[0] || path.join(REPO_ROOT, 'index.html'));
const SERVE_ROOT = path.resolve(getOpt('root') || path.dirname(CAND));
const BASE472 = path.resolve(getOpt('baseline') || path.join(REPO_ROOT, 'index.v47.2.0.html')); // v47.2 基线副本（回归签名对照）
const SHOTS = path.join(OUT_DIR, 'shots');
const OUT = path.join(OUT_DIR, 'qa-v48-modes-results.json');
fs.mkdirSync(SHOTS, { recursive: true });
if (!fs.existsSync(CAND)) { console.error('候选不存在: ' + CAND); process.exit(1); }
const candBytes = fs.readFileSync(CAND);
const candHtml = candBytes.toString('utf8');
const VER = (/const VER = '([^']+)'/.exec(candHtml) || [])[1] || '';
const SHA = crypto.createHash('sha256').update(candBytes).digest('hex').toUpperCase();
const { launchBrowser, sleep } = await import(pathToFileURL(path.join(REPO_ROOT, 'tools', 'cdp-lite.mjs')).href);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    let p = decodeURIComponent(u.pathname);
    if (p === '/') p = '/index.html';
    if (p === '/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); res.end("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));"); return; }
    let file = null;
    if (p === '/index.html') file = CAND;
    else if (p === '/baseline472.html' && fs.existsSync(BASE472)) file = BASE472;
    else {
      // 静态依赖（vendor/three.min.js、manifest.json、icons…）从候选所在目录（默认仓库根）只读提供，避免 404 打断页面脚本
      const p2 = path.normalize(path.join(SERVE_ROOT, p));
      if (p2.startsWith(SERVE_ROOT + path.sep) && fs.existsSync(p2) && fs.statSync(p2).isFile()) file = p2;
    }
    if (!file || !fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { try { res.writeHead(500); res.end('err'); } catch (_) {} }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const URL_TITLE = BASE + '/index.html?lang=zh&gl=0';
const URL_AUTO = BASE + '/index.html?lang=zh&gl=0&auto=1&seed=43&wave=1';
const URL_TITLE_H5 = BASE + '/index.html?lang=zh&gl=0&unlock=asc&heat=5';
const URL_TITLE_EN = BASE + '/index.html?lang=en&gl=0';
const URL_AUTO_EN = BASE + '/index.html?lang=en&gl=0&auto=1&seed=43&wave=1';
console.log('qa-v48-modes: candidate=' + CAND + ' VER=' + VER + ' sha=' + SHA.slice(0, 16) + ' server=' + BASE);
console.log('qa-v48-modes: root=' + SERVE_ROOT + ' baseline=' + BASE472 + ' out=' + OUT_DIR + (NO_SHOTS ? ' (no-shots)' : ''));

/* ---------------- 断言账本 ---------------- */
const R = [];
const fails = [];
let skipped = 0;
function check(name, ok, detail) {
  ok = !!ok;
  const d = detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail));
  R.push({ name, ok, detail: d.slice(0, 2200) });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (d ? ' | ' + d.slice(0, 420) : ''));
  if (!ok) fails.push(name);
}
function skip(name, why) { skipped++; R.push({ name, skip: true, detail: String(why || '') }); console.log('SKIP | ' + name + (why ? ' | ' + why : '')); }
function section(t) { console.log('\n===== ' + t + ' ====='); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-9 : eps);
const HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const hanOf = (arr) => arr.filter((t) => HAN.test(String(t)));
const uniq = (arr) => Array.from(new Set(arr));
const pad2 = (n) => String(n).padStart(2, '0');
const IDS = ['elite_watch', 'altar_plus', 'heavy_shells', 'light_treads', 'iron_skin', 'no_dash', 'bounty_rush', 'no_boss_tide', 'tight_draft', 'glass_cannon', 'drop_ops'];
const BANNED = [['iron_skin', 'glass_cannon'], ['no_dash', 'light_treads']];

/* ---------------- 浏览器 ---------------- */
let b = null;
let errors = [];
let allErrors = [];
const TITLE = "typeof S==='object' && S!==null && S.mode==='title' && typeof window.__v46==='object'";
const TITLE_EN = "typeof S==='object' && S!==null && S.mode==='title' && typeof LANG==='string' && LANG==='en' && typeof window.__v46==='object'";
const PLAY = "typeof S==='object' && S!==null && S.mode==='play'";
let exitCode = 1;

try {
  b = await launchBrowser({ width: 1280, height: 720 });
  b.on('Runtime.exceptionThrown', (p) => { errors.push('EXC ' + ((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text || '')); });
  b.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errors.push('CONSOLE ' + p.args.map((a) => (a.value !== undefined ? a.value : (a.description || ''))).join(' ')); });
  b.on('Log.entryAdded', (p) => { if (p.entry && p.entry.level === 'error') errors.push('LOG ' + p.entry.text + ' ' + (p.entry.url || '')); });
  await b.send('Log.enable');
  // 主画布 fillText 采集器 + __qa 小工具（document start 注入；每个页面自动生效）
  await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
  window.__rec = { list: [], on: false };
  const _ft = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function(text, x, y, mw){
    try{ if(window.__rec && window.__rec.on && typeof text === 'string' && this.canvas && this.canvas.id === 'cv') window.__rec.list.push(text); }catch(e){}
    return _ft.apply(this, arguments);
  };
  window.__rafN = 0;
  try { const _raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = function(cb){ return _raf(function(ts){ window.__rafN++; return cb(ts); }); }; } catch(e) {}
  window.__qa = {
    modal: function(){ try{ return (typeof v48Modal !== 'undefined') ? v48Modal : null; }catch(e){ return null; } },
    ls: function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  };
})();`
  });

  const ev = (expr) => b.ev(expr);
  async function waitFor(expr, timeout = 12000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { try { if (await b.ev(expr)) return true; } catch (e) {} await sleep(70); } return false; }
  function grabErrors(tag) { if (errors.length) { allErrors.push(tag + ': ' + errors.slice(0, 4).join(' | ')); errors = []; } }
  async function go(url, waitExpr, timeout = 14000) {
    errors = [];
    await b.navigate(url);
    const ok = await waitFor(waitExpr || "typeof S === 'object' && S !== null", timeout);
    grabErrors('go');
    return ok;
  }
  async function fresh(url, waitExpr, timeout = 14000) {
    try { await ev('localStorage.clear()'); } catch (e) {}
    errors = [];
    await b.navigate(url);
    const ok = await waitFor(waitExpr, timeout);
    await sleep(180);
    grabErrors('fresh');
    return ok;
  }
  async function uiClientPoint(rectExpr) {
    return await ev(`(()=>{ const r=(${rectExpr}); if(!r) return null; const tf=uiTf(); const d=(typeof DPR==='number'&&DPR>0)?DPR:1; return { x:(tf[4]+(r.x+r.w/2)*tf[0])/d, y:(tf[5]+(r.y+r.h/2)*tf[3])/d, ux:r.x+r.w/2, uy:r.y+r.h/2, W:W, H:H }; })()`);
  }
  async function clickAt(x, y) {
    await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', clickCount: 0 });
    await sleep(35);
    await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sleep(55);
    await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(140);
  }
  async function clickExpr(rectExpr) {
    const pt = await uiClientPoint(rectExpr);
    if (!pt) throw new Error('rect 未找到: ' + rectExpr);
    await clickAt(pt.x, pt.y);
    return pt;
  }
  async function pressKey(code, key, vk) {
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(45);
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(110);
  }
  async function captureTexts(ms = 320) {
    await ev("(()=>{ __rec.list.length=0; __rec.on=true; return 1; })()");
    await sleep(ms);
    return await ev("(()=>{ __rec.on=false; return __rec.list.slice(); })()");
  }
  async function shot(name) {
    if (NO_SHOTS) { console.log('  shot(skip) -> ' + name); return; }
    const r = await b.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64'));
    console.log('  shot -> shots/' + name);
  }
  function mustV48(r, where) { if (!r || r.err) throw new Error((r && r.err) || ('no result @' + where)); return r; }

  /* 模式面板 5 行 rect：优先用实现暴露的钩子（若存在），否则按 V48_MODES §1.3 的几何从 v46PanelLayout() 推算：
     行高 44、间距 8、从 py+70 起；x 取 px+20 / 宽 pw-40（中心点与设计一致）。 */
  const ROWS_EXPR = "(()=>{ try{ if(typeof v48ModalRowRects==='function') return v48ModalRowRects(); }catch(e){} try{ if(typeof v48ModalRows==='function') return v48ModalRows(); }catch(e){} try{ if(window.__v48 && typeof __v48.rows==='function') return __v48.rows(); }catch(e){} try{ if(window.__v48 && typeof __v48.modalRows==='function') return __v48.modalRows(); }catch(e){} const L=v46PanelLayout(); const a=[]; for(let i=0;i<5;i++) a.push({x:L.px+20, y:L.py+70+i*52, w:L.pw-40, h:44}); return a; })()";

  /* =====================================================================================
   * 0. 组装预检
   * ===================================================================================== */
  section('G0 组装预检');
  try {
    await fresh(URL_TITLE, TITLE);
    const r = await ev(`(()=>{ const v=window.__v48; if(!v) return {has:false}; const need=['isoWeek','weekMods','weekSeed','startWeekly','startBossRush','startEndless','endlessMods','devJump','modOf'];
      const miss=need.filter(k=>typeof v[k]!=='function'); if(!v.mods||typeof v.mods!=='object') miss.push('mods'); if(typeof v.weekly!=='function') miss.push('weekly'); if(typeof v.rush!=='function') miss.push('rush'); if(typeof v.endless!=='function') miss.push('endless');
      const ids=v.mods?Object.keys(v.mods):[]; return {has:true, miss, ids, keys:['weekly','rush','endless'].map(k=>({k, t:typeof v[k]}))}; })()`);
    if (!r.has) {
      check('0.1 window.__v48 存在且含契约导出（mods/modOf/weekSeed/weekMods/isoWeek/startWeekly/startBossRush/startEndless/endlessMods/devJump/weekly/rush/endless）', false, '__v48 未定义（候选未合并 v48 模块 55/56）');
      check('0.2 V48_MODS 11 条固定顺序 + 每条有 n/d', false, '无 __v48.mods');
      check('0.3 __v46 / __v47 既有钩子存在', typeof r === 'object' && false, 'n/a');
    } else {
      check('0.1 window.__v48 存在且含契约导出（mods/modOf/weekSeed/weekMods/isoWeek/startWeekly/startBossRush/startEndless/endlessMods/devJump/weekly/rush/endless）', r.miss.length === 0, { miss: r.miss, types: r.keys });
      const ordered = JSON.stringify(r.ids) === JSON.stringify(IDS);
      const names = await ev("(()=>{ const v=window.__v48; const out=[]; for(const id of Object.keys(v.mods||{})) out.push({id, n:String(v.mods[id].n||''), d:String(v.mods[id].d||'')}); return out; })()");
      const badMeta = names.filter((x) => !x.n || !x.d);
      check('0.2 V48_MODS 11 条固定顺序 + 每条有 n/d', ordered && r.ids.length === 11 && badMeta.length === 0, { ids: r.ids, bad: badMeta.map((x) => x.id) });
      const hooks = await ev("({v46: typeof window.__v46==='object', v47: typeof window.__v47==='object'})");
      check('0.3 __v46 / __v47 既有钩子存在', hooks.v46 && hooks.v47, hooks);
    }
  } catch (e) { check('0 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 1. ISO 周
   * ===================================================================================== */
  section('G1 ISO 周');
  try {
    await fresh(URL_TITLE, TITLE);
    const r = await ev(`(()=>{ const v=window.__v48; if(!v||typeof v.isoWeek!=='function') return {err:'__v48.isoWeek 缺失'};
      return { a:v.isoWeek('20261228'), b:v.isoWeek('20270103'), c:v.isoWeek('20270104'), d:v.isoWeek('20260101') }; })()`);
    if (!r || r.err) { check('1.1 isoWeek 20261228→2026-W53、20270103→2026-W53', false, r && r.err); check('1.2 isoWeek 20270104→2027-W01、20260101→2026-W01', false, r && r.err); }
    else {
      check('1.1 isoWeek 20261228→2026-W53、20270103→2026-W53', r.a === '2026-W53' && r.b === '2026-W53', r);
      check('1.2 isoWeek 20270104→2027-W01、20260101→2026-W01', r.c === '2027-W01' && r.d === '2026-W01', r);
    }
  } catch (e) { check('1 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 2. 选词 / 种子（2026-W01…2026-W53 + 2027-W01…2027-W52 = 105 个 ISO 周；2026 有 53 周）
   * ===================================================================================== */
  section('G2 选词/种子');
  let weekList = [];
  for (let w = 1; w <= 53; w++) weekList.push('2026-W' + pad2(w));
  for (let w = 1; w <= 52; w++) weekList.push('2027-W' + pad2(w));
  try {
    await fresh(URL_TITLE, TITLE);
    const r = await ev(`(()=>{ const v=window.__v48; if(!v||typeof v.weekMods!=='function'||typeof v.weekSeed!=='function') return {err:'weekMods/weekSeed 缺失'};
      const ids=Object.keys(v.mods||{}); const weeks=[]; for(let w=1;w<=53;w++) weeks.push('2026-W'+(w<10?'0':'')+w); for(let w=1;w<=52;w++) weeks.push('2027-W'+(w<10?'0':'')+w);
      const banned=[['iron_skin','glass_cannon'],['no_dash','light_treads']];
      const cnt={}; for(const id of ids) cnt[id]=0;
      const bad=[]; let prevKey=null, adjSame=0, lenBad=0, dupBad=0, banBad=0, detBad=0, seedBad=0, seedZero=0, other=0;
      for(const wk of weeks){
        const a=v.weekMods(wk), b=v.weekMods(wk);
        if(!Array.isArray(a)||a.length!==2){ lenBad++; }
        else {
          if(a[0]===a[1]) dupBad++;
          if(banned.some(p=>a.indexOf(p[0])>=0&&a.indexOf(p[1])>=0)) banBad++;
          for(const x of a){ if(Object.prototype.hasOwnProperty.call(cnt,x)) cnt[x]++; else other++; }
          const key=a.slice().sort().join('+');
          if(prevKey!==null && key===prevKey) adjSame++;
          prevKey=key;
        }
        if(JSON.stringify(a)!==JSON.stringify(b)) detBad++;
        const s1=v.weekSeed(wk), s2=v.weekSeed(wk);
        if(s1!==s2) seedBad++;
        if(!s1) seedZero++;
      }
      return {n:weeks.length, first:weeks[0], last:weeks[weeks.length-1], lenBad, dupBad, banBad, adjSame, detBad, seedBad, seedZero, other, cnt, min:Math.min.apply(null, Object.values(cnt)), max:Math.max.apply(null, Object.values(cnt))};
    })()`);
    if (!r || r.err) { check('2.1–2.7 选词/种子属性', false, r && r.err); }
    else {
      check('2.1 周列表覆盖 2026-W01…2027-W52（含 2026-W53，共 105 周）', r.n === 105 && weekList.length === 105 && r.first === '2026-W01' && r.last === '2027-W52', { n: r.n, first: r.first, last: r.last });
      check('2.2 weekMods 每周长度 2、两条互异、均属 V48_MODS', r.lenBad === 0 && r.dupBad === 0 && r.other === 0, { lenBad: r.lenBad, dupBad: r.dupBad, other: r.other });
      check('2.3 无禁配（iron_skin+glass_cannon、no_dash+light_treads）', r.banBad === 0, { banBad: r.banBad });
      check('2.4 11 条各出现 ≥8 次', r.min >= 8 && Object.keys(r.cnt).length === 11, { min: r.min, max: r.max, cnt: r.cnt });
      check('2.5 相邻周不出现完全相同的组合（含 2026-W53→2027-W01 边界）', r.adjSame === 0, { adjSame: r.adjSame });
      check('2.6 同周两次 weekMods 恒等', r.detBad === 0, { detBad: r.detBad });
      check('2.7 weekSeed 恒等且非 0（全 105 周）', r.seedBad === 0 && r.seedZero === 0, { seedBad: r.seedBad, seedZero: r.seedZero });
    }
  } catch (e) { check('2 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 3. 周常开局
   * ===================================================================================== */
  section('G3 周常开局');
  try {
    await fresh(URL_TITLE_H5, TITLE);
    const r = await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      try{ localStorage.removeItem('tincan.run'); }catch(e){} try{ savedRun=null; }catch(e){}
      __v47.achUnlock('daily_done'); __v46.setDate('20261230'); OPT.diff = 2;
      const wk = v.isoWeek('20261230'); const expMods = v.weekMods(wk).slice(); const expSeed = v.weekSeed(wk);
      const wrec = (typeof v.weekly==='function') ? v.weekly() : null;
      v.startWeekly();
      const runAfterStart = localStorage.getItem('tincan.run');
      let errs = '';
      try{ saveRun(); }catch(e){ errs += 'saveRun:' + e; }
      const runAfterSave = localStorage.getItem('tincan.run');
      try{ clearRunSave(); }catch(e){ errs += 'clearRunSave:' + e; }
      const runAfterClear = localStorage.getItem('tincan.run');
      return { wk, expMods, expSeed, kind:S.kind, isDaily:!!S.isDaily, mode:S.mode, wave:S.wave, startWave:S.startWave,
        diff:OPT.diff|0, heat:S.heat|0, heatOn:(typeof heatOn==='function'?heatOn():null), mods:(S.mods||[]).slice(), runSeed:S.runSeed,
        runAfterStart, runAfterSave, runAfterClear, errs, chips:betweenLayout().chips.length, showJump:pauseLayout().showJump,
        wrec: wrec ? {v:wrec.v, weeksType: typeof wrec.weeks} : null };
    })()`);
    if (!r || r.err) { check('3.1–3.8 周常开局', false, r && r.err); }
    else {
      check('3.1 startWeekly → S.kind=weekly、S.mode=play、第 1 波、S.isDaily=false', r.kind === 'weekly' && r.mode === 'play' && r.wave === 1 && r.isDaily === false, { kind: r.kind, mode: r.mode, wave: r.wave, isDaily: r.isDaily });
      check('3.2 固定普通难度 + Heat 0：事前 OPT.diff=2 & ?heat=5 → OPT.diff===1、S.heat===0、heatOn()===0', r.diff === 1 && r.heat === 0 && r.heatOn === 0, { diff: r.diff, S_heat: r.heat, heatOn: r.heatOn });
      check('3.3 S.mods === weekMods(2026-W53)（2 条）', JSON.stringify(r.mods) === JSON.stringify(r.expMods) && r.mods.length === 2 && r.wk === '2026-W53', { wk: r.wk, mods: r.mods, exp: r.expMods });
      check('3.4 S.runSeed === weekSeed(2026-W53) 且非 0', r.runSeed === r.expSeed && !!r.expSeed, { runSeed: r.runSeed, expSeed: r.expSeed });
      check('3.5 tincan.run 不写：start 后 / saveRun() / clearRunSave() 后 localStorage[tincan.run] 均为 null 且无异常', r.runAfterStart === null && r.runAfterSave === null && r.runAfterClear === null && r.errs === '', { a: r.runAfterStart, b: r.runAfterSave, c: r.runAfterClear, errs: r.errs });
      check('3.6 暂停菜单 showJump===false（无跳波）', r.showJump === false, { showJump: r.showJump });
      check('3.7 整备面板 chips===[]（无波次芯片）', r.chips === 0, { chips: r.chips });
      check('3.8 __v48.weekly() 记录对象可用（{v, weeks:{}}）', !!r.wrec && r.wrec.weeksType === 'object', r.wrec);
    }
  } catch (e) { check('3 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 4. 词缀效果逐条（普通局注入 S.mods=['<id>'] 驱动；v48Mod 实时读 S.mods）
   * ===================================================================================== */
  section('G4 词缀效果逐条');

  /* 4.1 tight_draft */
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      S.mods=['tight_draft'];
      const modOk = v.modOf('tight_draft')===true && v.modOf('glass_cannon')===false;
      const pc = __v47.pickCount(); const handN = pickCards().length;
      S.bonusPicks=0; enemies.length=0; spawnQ.length=0; S.mode='play'; S.runPicks=0; S.runPickShown=0; checkWave();
      return {modOk, pc, handN, mode:S.mode, cardsN:(cards||[]).length, runPicks:S.runPicks, reroll:S.v48Reroll?JSON.parse(JSON.stringify(S.v48Reroll)):null, wave:S.wave};
    })()`), 'tight setup');
    check('4.1a tight_draft：modOf 生效，v47CardCount()===3、pickCards()===3、清波选卡 3 张', r.modOk && r.pc === 3 && r.handN === 3 && r.mode === 'cards' && r.cardsN === 3, r);
    const snaps = [];
    for (let k = 0; k < 3; k++) { await clickExpr('rerollRect()'); snaps.push(await ev("({n:(S.v48Reroll?S.v48Reroll.n:null), w:(S.v48Reroll?S.v48Reroll.w:null), cards:(cards||[]).map(c=>c.id||''), mode:S.mode})")); }
    const nSeq = snaps.map((s) => s.n);
    check('4.1b tight_draft：真实点击「换一批」3 次 → 计数 [1,2,2]（2 次后第 3 次被拒，候选卡不变）', JSON.stringify(nSeq) === JSON.stringify([1, 2, 2]) && JSON.stringify(snaps[2].cards) === JSON.stringify(snaps[1].cards) && snaps[2].cards.length === 3, { nSeq, c1: snaps[1].cards, c2: snaps[2].cards });
    const rr = await ev("(()=>{ nextWave(); const x=S.v48Reroll; return {wave:S.wave, mode:S.mode, rr: x?JSON.parse(JSON.stringify(x)):null}; })()");
    check('4.1c tight_draft：nextWave 重置 S.v48Reroll（null 或 n===0 且 w===S.wave）', rr.rr === null || (rr.rr.n === 0 && rr.rr.w === rr.wave), rr);
  } catch (e) { check('4.1 组异常', false, String((e && e.message) || e)); }

  /* 4.2 glass_cannon */
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      if(typeof v48ApplyStartMods!=='function') return {err:'v48ApplyStartMods 未定义'};
      const baseDmg=P.dmg;
      S.mods=[]; P.inv=0; P.maxhp=20; P.hp=20; hitstop=0; hurtPlayer(2); const ctlHp=P.hp;
      S.mods=['glass_cannon']; v48ApplyStartMods(); const dmg=P.dmg;
      P.inv=0; P.maxhp=20; P.hp=20; hitstop=0; hurtPlayer(2); const gcHp=P.hp;
      return {baseDmg, dmg, ctlHp, gcHp, modOk:v.modOf('glass_cannon')===true};
    })()`), 'glass');
    check('4.2a glass_cannon：v48ApplyStartMods → P.dmg ×1.5（四舍五入到 0.1）且 modOf 为 true', r.modOk && r.dmg === Math.round(r.baseDmg * 1.5 * 10) / 10 && r.dmg === r.baseDmg * 1.5, { baseDmg: r.baseDmg, dmg: r.dmg });
    check('4.2b glass_cannon：hurtPlayer(2) 受伤 ×2（对照掉 2、词缀掉 4）', r.ctlHp === 18 && r.gcHp === 16, { ctlHp: r.ctlHp, gcHp: r.gcHp });
  } catch (e) { check('4.2 组异常', false, String((e && e.message) || e)); }

  /* 4.3 no_boss_tide */
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      S.mods=[]; S.evt=null; S.bounty=null; S.wave=9; nextWave();
      const ctl={wave:S.wave, len:spawnQ.length, boss:spawnQ.filter(q=>q.type==='boss').length, wt:S.waveType};
      S.mods=['no_boss_tide']; S.wave=9; nextWave();
      const mod={wave:S.wave, len:spawnQ.length, boss:spawnQ.filter(q=>q.type==='boss').length, wt:S.waveType, hasBoss:spawnQ.some(q=>q.type==='boss')};
      const picks=picksForWave(10);
      S.bonusPicks=0; enemies.length=0; spawnQ.length=0; S.mode='play'; S.runPicks=0; S.runPickShown=0; checkWave();
      const after={mode:S.mode, runPicks:S.runPicks, cardsN:(cards||[]).length};
      S.mods=['no_boss_tide']; S.wave=59; nextWave();
      const w60={len:spawnQ.length, boss:spawnQ.filter(q=>q.type==='boss').length};
      return {ctl, mod, picks, after, w60};
    })()`), 'no_boss_tide');
    const expMod = Math.round((r.ctl.len - 1) * 1.5);
    check('4.3a no_boss_tide：wave10 无 type:boss（对照有 1 个），常规数量 = 原常规 ×1.5', r.ctl.boss === 1 && r.mod.boss === 0 && r.mod.hasBoss === false && r.mod.len === expMod, { ctl: r.ctl, mod: r.mod, expMod });
    check('4.3b no_boss_tide：picksForWave(10)===3，清波后 runPicks===3 仍给 3 次选卡', r.picks === 3 && r.after.runPicks === 3 && r.after.mode === 'cards', { picks: r.picks, after: r.after });
    check('4.3c no_boss_tide：数量上限 +4（wave60：maxN 26→30，spawnQ 被钳到 30）且仍无 boss', r.w60.len === 30 && r.w60.boss === 0, r.w60);
  } catch (e) { check('4.3 组异常', false, String((e && e.message) || e)); }

  /* 4.4 bounty_rush */
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      S.mods=['bounty_rush']; const seed=S.runSeed>>>0;
      const types={w7:evtOfferType(seed,7), w12:evtOfferType(seed,12), w17:evtOfferType(seed,17)};
      const evts={};
      for(const w of [7,12,17]){ S.wave=w; S.evt=null; evtOnEnterBetween(); evts['w'+w]=S.evt?S.evt.type:null; }
      return {seed, types, evts, evtW:[evtWave(7), evtWave(12), evtWave(17)]};
    })()`), 'bounty');
    check('4.4 bounty_rush：evtOfferType(w7/12/17)===\'elite\' 且 evtOnEnterBetween 在 7/12/17 均给出 elite 事件', r.types.w7 === 'elite' && r.types.w12 === 'elite' && r.types.w17 === 'elite' && r.evts.w7 === 'elite' && r.evts.w12 === 'elite' && r.evts.w17 === 'elite' && r.evtW.every(Boolean), r);
  } catch (e) { check('4.4 组异常', false, String((e && e.message) || e)); }

  /* 4.5 drop_ops */
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      S.mods=['drop_ops']; S.wave=6; nextWave();   // wave 7 = rush → drop
      const wt=S.waveType, hasType=!!(typeof WAVE_TYPES!=='undefined' && WAVE_TYPES.drop);
      const nb=spawnQ.filter(q=>q.type!=='boss');
      const qDrop=nb.filter(q=>!!q.drop).length;
      const orig=window.makeEnemy; const born=[];
      window.makeEnemy=function(type,x,y,affix){ born.push({type:type, x:+x.toFixed(2), y:+y.toFixed(2)}); return orig(type,x,y,affix); };
      P.maxhp=999; P.hp=999; P.inv=1e9;
      let frames=0;
      try{ for(let i=0;i<720 && spawnQ.length>0; i++){ update(1/60); frames++; } } finally { window.makeEnemy=orig; }
      const bad=born.filter(b=>!(b.x>0 && b.x<W && b.y>0 && b.y<H));
      const solid=born.filter(b=>{ const t=tileIdx((b.x/T)|0,(b.y/T)|0); return t===BRICK||t===STEEL||t===WATER; });
      return {wave:S.wave, wt, hasType, n:nb.length, qDrop, allDrop:nb.length>0 && nb.every(q=>!!q.drop), born, bad, solid, frames, left:spawnQ.length, W, H};
    })()`), 'drop_ops');
    check('4.5a drop_ops：rush 波（wave7）waveType===\'drop\'、WAVE_TYPES.drop 存在、常规 spawnQ 全部带 drop 落点标记', r.wt === 'drop' && r.hasType && r.allDrop && r.n > 0, { wt: r.wt, hasType: r.hasType, n: r.n, qDrop: r.qDrop, allDrop: r.allDrop });
    check('4.5b drop_ops：全部敌人在场内空位生成（0<x<W、0<y<H、非 BRICK/STEEL/WATER 格）且 spawnQ 清空', r.born.length === r.n && r.bad.length === 0 && r.solid.length === 0 && r.left === 0, { n: r.n, born: r.born.length, bad: r.bad, solid: r.solid, left: r.left, frames: r.frames, W: r.W, H: r.H });
  } catch (e) { check('4.5 组异常', false, String((e && e.message) || e)); }

  /* 4.6 elite_watch */
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      S.mods=['elite_watch']; S.wave=20; nextWave();   // wave 21 normal
      const aff=spawnQ.map(q=>q.affix||'');
      let fn=null;
      if(typeof v48AnnotateSpawnQ==='function'){ const q=[]; for(let i=0;i<30;i++) q.push({type:'grunt'}); v48AnnotateSpawnQ(q,30); fn=q.map(x=>x.affix||''); }
      return {wave:S.wave, wt:S.waveType, n:spawnQ.length, a6:aff[6]||'', a12:aff[12]||'', a18:aff[18]||'', a24:aff[24]||'', affCount:aff.filter(Boolean).length, fn};
    })()`), 'elite');
    check('4.6a elite_watch：wave21 spawnQ 第 6/12/18 个常规敌人带词缀', r.wave === 21 && !!r.a6 && !!r.a12 && !!r.a18, { wave: r.wave, wt: r.wt, n: r.n, a6: r.a6, a12: r.a12, a18: r.a18, a24: r.a24, affCount: r.affCount });
    const fn = r.fn || [];
    check('4.6b elite_watch：v48AnnotateSpawnQ 轮换 swift→shield→burst→split（[6]=swift [12]=shield [18]=burst [24]=split，其余空）', fn.length === 30 && fn[6] === 'swift' && fn[12] === 'shield' && fn[18] === 'burst' && fn[24] === 'split' && fn[0] === '' && fn[7] === '' && fn[13] === '', { f6: fn[6], f12: fn[12], f18: fn[18], f24: fn[24], n: fn.length });
  } catch (e) { check('4.6 组异常', false, String((e && e.message) || e)); }

  /* 4.7 altar_plus */
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      S.mods=[]; S.wave=8; S.score=1000; S.evt={type:'shrine', wave:8, state:'offer'}; S.mode='between'; S.pickMode=null;
      const ctlOk=evtResolve('gold'); const ctl={ok:ctlOk, runPicks:S.runPicks, mode:S.mode};
      S.mods=['altar_plus']; S.wave=8; S.score=1000; S.evt={type:'shrine', wave:8, state:'offer'}; S.mode='between'; S.pickMode=null;
      const modOk=evtResolve('gold'); const mod={ok:modOk, runPicks:S.runPicks, mode:S.mode, cardsN:(cards||[]).length};
      return {ctl, mod};
    })()`), 'altar');
    check('4.7 altar_plus：祭坛结算 runPicks 1→2（对照 =1、词缀 =2，进入 cards）', r.ctl.ok === true && r.mod.ok === true && r.ctl.runPicks === 1 && r.mod.runPicks === 2 && r.mod.mode === 'cards', r);
  } catch (e) { check('4.7 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 5. 周常结算 / 首通徽章
   * ===================================================================================== */
  section('G5 周常结算');
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      __v47.achUnlock('daily_done'); __v46.setDate('20261230');
      const wk=v.isoWeek('20261230'); v.startWeekly();
      const bestBefore=localStorage.getItem('tincan.best'), ascBefore=localStorage.getItem('tincan.asc'), sBestBefore=S.best, histBefore=__v46.hist().length;
      S.score=777; S.kills=5; S.wave=1; gameOver();
      const rec=JSON.parse(localStorage.getItem('tincan.weekly')||'null'); const hist=__v46.hist();
      return {wk, mode:S.mode, kind:S.kind, rec, week: (rec&&rec.weeks)?rec.weeks[wk]:null, histBefore, histLen:hist.length, histLast:hist[hist.length-1]||null,
        bestBefore, bestAfter:localStorage.getItem('tincan.best'), ascBefore, ascAfter:localStorage.getItem('tincan.asc'), sBestBefore, sBestAfter:S.best, expMods:v.weekMods(wk), expSeed:v.weekSeed(wk)};
    })()`), 'weekly settle');
    const w = r.week || {};
    check('5.1 周常结算：S.mode=over，tincan.weekly.weeks[2026-W53] = {best,runs,lastScore,lastWave,cleared,mods,ts}', r.mode === 'over' && r.wk === '2026-W53' && !!r.week && w.best === 777 && w.runs === 1 && w.lastScore === 777 && w.lastWave === 1 && w.cleared === 0 && JSON.stringify(w.mods) === JSON.stringify(r.expMods) && typeof w.ts === 'number' && w.ts > 0 && r.rec.v === 1, { rec: r.rec, expMods: r.expMods });
    check('5.2 周常 hist 末尾 mode===\'weekly\'（+1 条）', r.histLen === r.histBefore + 1 && !!r.histLast && r.histLast.mode === 'weekly', { histLen: r.histLen, histBefore: r.histBefore, last: r.histLast });
    check('5.3 周常结算不写 tincan.best / tincan.asc.best / S.best', r.bestBefore === r.bestAfter && r.ascBefore === r.ascAfter && r.sBestBefore === r.sBestAfter, { bestBefore: r.bestBefore, bestAfter: r.bestAfter, ascSame: r.ascBefore === r.ascAfter, sBestBefore: r.sBestBefore, sBestAfter: r.sBestAfter });
  } catch (e) { check('5.1–5.3 组异常', false, String((e && e.message) || e)); }

  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      function pad(n){ return (n<10?'0':'')+n; }
      function monOf(y,w){ const jan4=new Date(Date.UTC(y,0,4)); const dow=jan4.getUTCDay()||7; const m1=new Date(jan4.getTime()-(dow-1)*86400000); const mon=new Date(m1.getTime()+(w-1)*7*86400000); return ''+mon.getUTCFullYear()+pad(mon.getUTCMonth()+1)+pad(mon.getUTCDate()); }
      let wk=null, date8=null;
      for(const y of [2026,2027]){ const nw=(y===2026?53:52); for(let w=1; w<=nw; w++){ const s=y+'-W'+pad(w); const mm=v.weekMods(s); if(mm.indexOf('no_boss_tide')<0){ const d8=monOf(y,w); if(v.isoWeek(d8)===s){ wk=s; date8=d8; break; } } } if(wk) break; }
      if(!wk) return {err:'未找到不含 no_boss_tide 的周'};
      __v46.setDate(date8); __v47.achUnlock('boss_first'); __v47.achUnlock('wave_10'); __v47.achUnlock('no_revive_wave5');
      v.startWeekly();
      let j=jumpTo(10); if(S.wave!==10){ S.wave=9; nextWave(); }
      const metaBefore=__v47.meta();
      enemies.length=0; spawnQ.length=0; P.maxhp=999; P.hp=999; P.inv=1e9;
      const b1=makeEnemy('boss', P.x+60, P.y-60, ''); enemies.push(b1); killEnemy(b1);
      const metaAfter1=__v47.meta();
      const b2=makeEnemy('boss', P.x+60, P.y-60, ''); enemies.push(b2); killEnemy(b2);
      const metaAfter2=__v47.meta();
      gameOver();
      const rec=JSON.parse(localStorage.getItem('tincan.weekly')||'null'); const week=(rec&&rec.weeks)?rec.weeks[wk]:null;
      return {wk, date8, jump:j, wave:S.wave, kind:S.kind, mode:S.mode,
        g1:!!metaAfter1.granted['weekly:'+wk], bBefore:metaBefore.badges, bAfter1:metaAfter1.badges, bAfter2:metaAfter2.badges,
        ts1:metaAfter1.granted['weekly:'+wk]||0, ts2:metaAfter2.granted['weekly:'+wk]||0, grant:metaAfter1.granted['weekly:'+wk]||0,
        week, cleared:week?week.cleared:null, mods: v.weekMods(wk), bestStored:localStorage.getItem('tincan.best'), sBest:S.best, metaAfter2: metaAfter2.granted['weekly:'+wk]||0};
    })()`), 'weekly badge');
    check('5.4 周常击杀第 10 波 BOSS → META.granted[\'weekly:<wk>\'] 存在且徽章 +10', r.g1 === true && r.grant > 0 && r.bAfter1 - r.bBefore === 10, { wk: r.wk, date8: r.date8, g1: r.g1, delta: r.bAfter1 - r.bBefore, jump: r.jump, wave: r.wave });
    check('5.5 周常首通徽章幂等：第二次击杀不再 +10（徽章与 granted 时间戳均不变）', r.ts2 === r.ts1 && r.bAfter2 === r.bAfter1 && r.metaAfter2 === r.grant, { ts1: r.ts1, ts2: r.ts2, b1: r.bAfter1, b2: r.bAfter2 });
    check('5.6 周常击杀第 10 波 BOSS 后结算：weeks[wk].cleared===1；tincan.best 仍不写', r.cleared === 1 && r.bestStored === null && r.sBest === 0, { cleared: r.cleared, week: r.week, bestStored: r.bestStored, sBest: r.sBest });
  } catch (e) { check('5.4–5.6 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 6. Boss Rush
   * ===================================================================================== */
  section('G6 Boss Rush');
  let rushMeta0 = null, rushBestBefore = null, rushAscBefore = null;
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      for(const a of V46_ACH) __v47.achUnlock(a.id);
      const meta0=__v47.meta();
      const bestBefore=localStorage.getItem('tincan.best'), ascBefore=localStorage.getItem('tincan.asc');
      try{ localStorage.removeItem('tincan.run'); }catch(e){} try{ savedRun=null; }catch(e){}
      v.startBossRush();
      let saveErr=''; try{ saveRun(); }catch(e){ saveErr=String(e); }
      const runAfterSave=localStorage.getItem('tincan.run');
      try{ clearRunSave(); }catch(e){ saveErr+=String(e); }
      return {meta0, bestBefore, ascBefore, kind:S.kind, wave:S.wave, brStage:S.brStage, brT:S.brT, brReward:S.brReward, brDown:S.brDown, lives:S.lives,
        mode:S.mode, heat:S.heat|0, diff:OPT.diff|0, cardsN:(cards||[]).length, cardIds:(cards||[]).map(c=>c.id||''), pickCount:__v47.pickCount(),
        runSaved:localStorage.getItem('tincan.run'), runAfterSave, saveErr, bestAfter:localStorage.getItem('tincan.best'), ascAfter:localStorage.getItem('tincan.asc'),
        spawnBoss:spawnQ.filter(q=>q.type==='boss').length, shop: typeof V47_SHOP!=='undefined' ? V47_SHOP.length : -1};
    })()`), 'rush start');
    rushMeta0 = r.meta0; rushBestBefore = r.bestBefore; rushAscBefore = r.ascBefore;
    check('6.1 startBossRush → S.kind=bossrush、S.wave=10、brStage=0、lives=1、S.heat=0、OPT.diff 不变、spawnQ 含 BOSS', r.kind === 'bossrush' && r.wave === 10 && r.brStage === 0 && r.lives === 1 && r.heat === 0 && r.diff === 1 && r.brT === 0 && r.spawnBoss === 1, { kind: r.kind, wave: r.wave, brStage: r.brStage, lives: r.lives, heat: r.heat, diff: r.diff, brT: r.brT, spawnBoss: r.spawnBoss });
    check('6.2 开局草稿：S.mode=cards、cards.length===3、v47CardCount()===3、brReward===1', r.mode === 'cards' && r.cardsN === 3 && r.pickCount === 3 && r.brReward === 1, { mode: r.mode, cardsN: r.cardsN, pickCount: r.pickCount, brReward: r.brReward, cardIds: r.cardIds });
    check('6.3 tincan.run 不写（start 后 / saveRun() / clearRunSave() 后均 null 且无异常）、tincan.best / tincan.asc 不变', r.runSaved === null && r.runAfterSave === null && r.saveErr === '' && r.bestBefore === r.bestAfter && r.ascBefore === r.ascAfter, { runSaved: r.runSaved, runAfterSave: r.runAfterSave, saveErr: r.saveErr, bestSame: r.bestBefore === r.bestAfter, ascSame: r.ascBefore === r.ascAfter });

    // 真实点击第 1 张卡 → mode=play
    const pt = await clickExpr('cardRect(0)');
    const afterPick = await ev("({mode:S.mode, brReward:S.brReward, cardsN:(cards||[]).length, brT:S.brT})");
    check('6.4 真实点击开局草稿第 1 张卡 → S.mode=play、brReward 清 0（不调 nextWave，仍在 wave 10）', afterPick.mode === 'play' && afterPick.brReward === 0, { pt: { ux: pt.ux, uy: pt.uy }, afterPick });

    const r1 = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      let frames=0; for(let i=0;i<480 && !enemies.some(e=>e.type==='boss'); i++){ update(1/60); frames++; }
      const b=enemies.find(e=>e.type==='boss');
      if(!b) return {err:'BOSS 未在 8s 内生成 (wave '+S.wave+')', mode:S.mode};
      const info={variant:b.variant, frameVariant:b.variant, frames:frames, brT:+S.brT.toFixed(3), brTgt0:S.brT>0};
      P.maxhp=999; P.hp=999; P.inv=1e9;
      killEnemy(b); const brDownAfterKill=S.brDown;
      for(const e of enemies.slice()) killEnemy(e);
      spawnQ.length=0; S.mode='play'; checkWave();
      return {info, brDownAfterKill, mode:S.mode, brReward:S.brReward, cardsN:(cards||[]).length, runPicks:S.runPicks, brDown:S.brDown};
    })()`), 'stage1 clear');
    check('6.5 第 1 关：BOSS 变体 forge（e.variant），brT 随 update 累加 >0', r1.info.variant === 'forge' && r1.info.brTgt0 === true && r1.info.frames < 480, r1.info);
    check('6.6 真实杀 BOSS + 清随从 → brDown=1、checkWave → S.brReward=2、S.mode=cards、3 张卡', r1.brDownAfterKill === 1 && r1.mode === 'cards' && r1.brReward === 2 && r1.cardsN === 3, { brDownAfterKill: r1.brDownAfterKill, mode: r1.mode, brReward: r1.brReward, cardsN: r1.cardsN, runPicks: r1.runPicks });

    const r2 = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      let k=0; while(S.mode==='cards' && k<8){ const r=cardRect(0); clickCard({x:r.x+r.w/2, y:r.y+r.h/2}); k++; }
      return {k, mode:S.mode, wave:S.wave, brStage:S.brStage, lives:S.lives, hp:P.hp, maxhp:P.maxhp, hpEqMax:P.hp===P.maxhp, brReward:S.brReward, brDown:S.brDown, score:S.score, brT:S.brT};
    })()`), 'stage1 advance');
    // 注：过波奖励草稿可能翻出「备用坦克（S.lives++）」卡，故 lives 允许 2 或 3（1 + 关卡奖励 1 + 可能的 life 卡 1；卡池随机）
    check('6.7 选卡后进第 2 关：S.wave===20、brStage===1、P.hp===P.maxhp、lives 1→2（若翻到「备用坦克」卡可到 3）、mode=play、brReward/brDown 清零', r2.mode === 'play' && r2.wave === 20 && r2.brStage === 1 && r2.hpEqMax === true && (r2.lives === 2 || r2.lives === 3) && r2.brReward === 0 && r2.brDown === 0 && r2.k >= 1, r2);

    const r3 = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      function drain(max){ let k=0; while(S.mode==='cards' && k<max){ const r=cardRect(0); clickCard({x:r.x+r.w/2, y:r.y+r.h/2}); k++; } return k; }
      function killStage(){
        let frames=0; for(let i=0;i<480 && !enemies.some(e=>e.type==='boss'); i++){ update(1/60); frames++; }
        const b=enemies.find(e=>e.type==='boss');
        if(!b) return {err:'no boss at wave '+S.wave+' stage '+S.brStage};
        const rec={wave:S.wave, stage:S.brStage, variant:b.variant, frames:frames, brT:+S.brT.toFixed(3)};
        killEnemy(b); for(const e of enemies.slice()) killEnemy(e);
        spawnQ.length=0; S.mode='play'; checkWave();
        rec.afterClear={mode:S.mode, brReward:S.brReward, cardsN:(cards||[]).length, brDown:S.brDown};
        return rec;
      }
      const out={stages:[]};
      // 当前：wave20 / brStage1 / mode play
      let a=killStage(); if(a.err) return a; P.maxhp=999; P.hp=999; const ka=drain(8);
      a.afterDrain={k:ka, mode:S.mode, wave:S.wave, brStage:S.brStage, lives:S.lives, hpEqMax:P.hp===P.maxhp, brReward:S.brReward, brDown:S.brDown};
      out.stages.push(a);
      let c=killStage(); if(c.err) return c; const kc=drain(8);
      c.afterDrain={k:kc, mode:S.mode, wave:S.wave, brStage:S.brStage, lives:S.lives, hpEqMax:P.hp===P.maxhp, brReward:S.brReward, brDown:S.brDown};
      out.stages.push(c);
      let d=killStage(); if(d.err) return d; const kd=drain(8);
      d.afterDrain={k:kd, mode:S.mode, wave:S.wave, brStage:S.brStage, lives:S.lives, hpEqMax:P.hp===P.maxhp, brReward:S.brReward, brDown:S.brDown};
      out.stages.push(d);
      let f=killStage(); if(f.err) return f;
      out.finalBefore={variant:f.variant, wave:f.wave, stage:f.stage, afterClear:f.afterClear, mode:S.mode, brReward:S.brReward, cardsN:(cards||[]).length, score:S.score, brT:S.brT, brStage:S.brStage, lives:S.lives};
      const scoreBefore=S.score, brTBefore=S.brT;
      const kf=drain(8);
      out.finalAfter={k:kf, mode:S.mode, score:S.score, brT:S.brT, brStage:S.brStage, wave:S.wave};
      out.bonus={expected:1000+Math.max(0,1200-4*Math.round(brTBefore)), actual:S.score-scoreBefore, brTBefore:+brTBefore.toFixed(4)};
      out.rush=JSON.parse(localStorage.getItem('tincan.rush')||'null');
      out.histLast=(__v46.hist()).slice(-1)[0]||null;
      out.meta=__v47.meta();
      out.runSaved=localStorage.getItem('tincan.run'); out.best=localStorage.getItem('tincan.best'); out.asc=localStorage.getItem('tincan.asc');
      return out;
    })()`), 'stage loop');

    const st = r3.stages || [];
    const expVar = ['ruins', 'wilds', 'mire', 'sand'];
    const expWave = [20, 30, 40, 50];
    const expStage = [1, 2, 3, 4];
    const okVar = st.length === 3 && st.every((s, i) => s.variant === expVar[i] && s.wave === expWave[i] && s.stage === expStage[i]);
    check('6.8 第 2–4 关 BOSS 变体 ruins→wilds→mire、波次 20/30/40、每关清场后 brReward=2 且 cards=3', okVar && st.every((s) => s.afterClear.mode === 'cards' && s.afterClear.brReward === 2 && s.afterClear.cardsN === 3), st.map((s) => ({ w: s.wave, v: s.variant, ac: s.afterClear })));
    const okAdv = st.length === 3 && st[0].afterDrain.mode === 'play' && st[0].afterDrain.wave === 30 && st[0].afterDrain.brStage === 2 && st[0].afterDrain.lives === 3 &&
      st[1].afterDrain.mode === 'play' && st[1].afterDrain.wave === 40 && st[1].afterDrain.brStage === 3 && st[1].afterDrain.lives === 3 &&
      st[2].afterDrain.mode === 'play' && st[2].afterDrain.wave === 50 && st[2].afterDrain.brStage === 4 && st[2].afterDrain.lives === 3 &&
      st.every((s) => s.afterDrain.hpEqMax === true && s.afterDrain.brReward === 0 && s.afterDrain.brDown === 0);
    check('6.9 选卡推进：wave 30/40/50、brStage 2/3/4、lives min(3,lives+1) 封顶 3、每关回满血 P.hp===P.maxhp', okAdv, st.map((s) => s.afterDrain));
    check('6.10 第 5 关（wave 50）BOSS 变体 sand；清场 → brReward=2、cards=3 → 选完 → S.mode=over（ALL CLEAR 路径）', st.length === 3 && r3.finalBefore.variant === 'sand' && r3.finalBefore.wave === 50 && r3.finalBefore.stage === 4 && r3.finalBefore.afterClear && r3.finalBefore.afterClear.mode === 'cards' && r3.finalBefore.brReward === 2 && r3.finalBefore.cardsN === 3 && r3.finalAfter.mode === 'over', { final: { v: r3.finalBefore.variant, wave: r3.finalBefore.wave, ac: r3.finalBefore.afterClear }, before: r3.finalBefore, after: r3.finalAfter });
    check('6.11 通关加分：S.score += 1000 + max(0, 1200-4*round(brT))（实际===期望）', !!r3.bonus && r3.bonus.actual === r3.bonus.expected && r3.bonus.actual >= 1000, r3.bonus);
    const rb = r3.rush && r3.rush.best ? r3.rush.best['1'] : null;
    check('6.12 tincan.rush.best[\'1\'] 写入 {score,time,rank,stage,cleared:1,ts}，score 与 S.score 一致、rank=S（用时 <180s）', !!rb && rb.score === r3.finalAfter.score && rb.cleared === 1 && rb.rank === 'S' && typeof rb.time === 'number' && rb.time > 0 && typeof rb.ts === 'number' && rb.ts > 0 && typeof rb.stage === 'number', rb);
    const grant = r3.meta && r3.meta.granted ? r3.meta.granted['rush:clear'] : 0;
    const badgeDelta = r3.meta && rushMeta0 ? r3.meta.badges - rushMeta0.badges : -999;
    check('6.13 rush:clear 徽章 +20 且仅一次（全成就预解锁后通关，徽章净增 20）', !!grant && badgeDelta === 20, { grant: !!grant, badgeDelta, badges: r3.meta && r3.meta.badges });
    check('6.14 Boss Rush 不写 tincan.best / tincan.asc.best / tincan.run', r3.best === rushBestBefore && r3.asc === rushAscBefore && r3.runSaved === null, { bestSame: r3.best === rushBestBefore, ascSame: r3.asc === rushAscBefore, runSaved: r3.runSaved });
    check('6.15 通关 hist 末尾条目 mode===\'rush\'', !!r3.histLast && r3.histLast.mode === 'rush', r3.histLast);

    // 重开不叠加
    const r4 = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      const m1=__v47.meta();
      v.startBossRush();
      const r=cardRect(0); clickCard({x:r.x+r.w/2, y:r.y+r.h/2});
      S.brStage=4; S.brT=10; S.brReward=2; S.score=0; v48RushFinish();
      const m2=__v47.meta();
      return {mode:S.mode, kind:S.kind, badgesDelta:m2.badges-m1.badges, tsSame:m1.granted['rush:clear']===m2.granted['rush:clear'], g2:!!m2.granted['rush:clear'], runSaved:localStorage.getItem('tincan.run')};
    })()`), 'rush reopen');
    check('6.16 重开再通关不叠加：rush:clear 时间戳不变、徽章 +0、tincan.run 仍 null', r4.mode === 'over' && r4.badgesDelta === 0 && r4.tsSame === true && r4.g2 === true && r4.runSaved === null, r4);
  } catch (e) { check('6.1–6.16 组异常', false, String((e && e.message) || e)); }

  /* 6.17 评级阈值：S.brT 注入 179/181/299/301/449/451 → S/A/A/B/B/C（每次清 localStorage 重载，记录 rank 取本次） */
  try {
    const cases = [[179, 'S', 1484], [181, 'A', 1476], [299, 'A', 1004], [301, 'B', 1000], [449, 'B', 1000], [451, 'C', 1000]];
    for (const [T, expRank, expScore] of cases) {
      await fresh(URL_AUTO, PLAY);
      const r = await ev("(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'}; __v47.achUnlock('boss_first'); v.startBossRush(); const r=cardRect(0); clickCard({x:r.x+r.w/2, y:r.y+r.h/2}); S.brStage=4; S.brT=" + T + "; S.score=0; v48RushFinish(); const rec=JSON.parse(localStorage.getItem('tincan.rush')||'null'); const rb=rec&&rec.best?rec.best['1']:null; return {mode:S.mode, score:S.score, rank:rb?rb.rank:null, recScore:rb?rb.score:null, cleared:rb?rb.cleared:null, recStage:rb?rb.stage:null}; })()");
      check('6.17 brT=' + T + ' → 评级 ' + expRank + '、得分 ' + expScore + '、记录 rank/score 一致', !!r && r.mode === 'over' && r.score === expScore && r.rank === expRank && r.recScore === expScore && r.cleared === 1, r);
    }
    // 边界：180/300/450 含等号
    await fresh(URL_AUTO, PLAY);
    const rk = await ev("(()=>{ if(typeof v48RushRank!=='function') return {err:'v48RushRank 未定义'}; return {r180:v48RushRank(180), r300:v48RushRank(300), r450:v48RushRank(450), r0:v48RushRank(0), r999:v48RushRank(999)}; })()");
    check('6.18 v48RushRank 边界（≤180 S / ≤300 A / ≤450 B / 其余 C）', !!rk && rk.r180 === 'S' && rk.r300 === 'A' && rk.r450 === 'B' && rk.r0 === 'S' && rk.r999 === 'C', rk);
  } catch (e) { check('6.17–6.18 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 7. Boss Rush 失败
   * ===================================================================================== */
  section('G7 Boss Rush 失败');
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      __v47.achUnlock('boss_first'); v.startBossRush();
      const r=cardRect(0); clickCard({x:r.x+r.w/2, y:r.y+r.h/2});
      const picked={mode:S.mode, wave:S.wave};
      S.score=123; S.lives=0; P.inv=0; P.maxhp=10; P.hp=1; hitstop=0; hurtPlayer(9999);
      const rec=JSON.parse(localStorage.getItem('tincan.rush')||'null'); const rb=rec&&rec.best?rec.best['1']:null;
      return {picked, mode:S.mode, kind:S.kind, wave:S.wave, score:S.score, lives:S.lives, brStage:S.brStage, brReward:S.brReward, brDown:S.brDown, best:rb};
    })()`), 'rush fail');
    check('7.1 lives=0 后再死亡 → S.mode=over，score 无 +1000 通关奖励（保持 123）', r.picked.mode === 'play' && r.mode === 'over' && r.score === 123 && r.kind === 'bossrush', r);
    check('7.2 失败记录：tincan.rush.best[\'1\'] cleared=0、score=123、rank=\'—\'', !!r.best && r.best.cleared === 0 && r.best.score === 123 && r.best.rank === '—', r.best);
    const tx = await captureTexts(420);
    const tu = uniq(tx);
    check('7.3 失败结算画面文本含评级 \'—\' 与「评级」（无 ALL CLEAR）', tu.some((t) => String(t).indexOf('—') >= 0) && tu.some((t) => /评级/.test(String(t))) && !tu.some((t) => /ALL CLEAR/.test(String(t))), tu.slice(0, 18));
    await shot('rush-fail-zh.png');
  } catch (e) { check('7 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 8. 无尽曲线 + makeEnemy 深潜
   * ===================================================================================== */
  section('G8 无尽曲线');
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      const ws=[50,51,60,61,120,191,200];
      const em=ws.map(w=>{ const m=v.endlessMods(w); return {w:w, L:m.L, hp:m.hp, cntAdd:m.cntAdd, spd:m.spd, rateMul:m.rateMul}; });
      const em1=v.endlessMods(1);
      v.startEndless(); v.devJump(61); const w61=S.wave;
      const _round=Math.round; let hpD=0,hpN=0,spdD=0,spdN=0,rateD=0,rateN=0,bossD=0,bossN=0;
      try{
        Math.round=function(x){ return x; };
        const eD=makeEnemy('grunt', 120, 120, ''); hpD=eD.hp; spdD=eD.spd; rateD=eD.rateMul;
        const bD=makeEnemy('boss', 120, 120, ''); bossD=bD.hp;
        S.kind='normal';
        const eN=makeEnemy('grunt', 120, 120, ''); hpN=eN.hp; spdN=eN.spd; rateN=eN.rateMul;
        const bN=makeEnemy('boss', 120, 120, ''); bossN=bN.hp;
        S.kind='endless';
      } finally { Math.round=_round; S.kind='endless'; }
      return {em, em1:{L:em1.L,hp:em1.hp,cntAdd:em1.cntAdd,spd:em1.spd,rateMul:em1.rateMul}, w61:w61, hpRatio:hpD/hpN, spdRatio:spdD/spdN, rateRatio:rateD/rateN, bossRatio:bossD/bossN, hpD:hpD, hpN:hpN};
    })()`), 'endless curve');
    const expL = (w) => Math.max(0, Math.min(15, Math.floor((w - 1) / 10) - 4));
    const ws = [50, 51, 60, 61, 120, 191, 200];
    const eL = ws.map(expL);
    const gotL = r.em.map((x) => x.L);
    check('8.1 L(w) 公式 clamp(floor((w-1)/10)-4,0,15)：w=50/51/60/61/120/191/200 → ' + eL.join('/'), JSON.stringify(gotL) === JSON.stringify(eL), { gotL, eL });
    check('8.2 hp=1.06^L（误差 1e-9）', r.em.every((x) => near(x.hp, Math.pow(1.06, x.L), 1e-9)), r.em.map((x) => ({ w: x.w, L: x.L, hp: x.hp, exp: Math.pow(1.06, x.L) })));
    check('8.3 cntAdd=ceil(L/4)', r.em.every((x) => x.cntAdd === Math.ceil(x.L / 4)), r.em.map((x) => ({ w: x.w, L: x.L, c: x.cntAdd, e: Math.ceil(x.L / 4) })));
    check('8.4 spd=1.01^L（误差 1e-9）', r.em.every((x) => near(x.spd, Math.pow(1.01, x.L), 1e-9)), r.em.map((x) => ({ w: x.w, L: x.L, spd: x.spd, e: Math.pow(1.01, x.L) })));
    check('8.5 rateMul=1-0.01L（误差 1e-9）', r.em.every((x) => near(x.rateMul, 1 - 0.01 * x.L, 1e-9)), r.em.map((x) => ({ w: x.w, L: x.L, r: x.rateMul, e: 1 - 0.01 * x.L })));
    check('8.6 endlessMods(1) 恒等：L=0 hp=1 cntAdd=0 spd=1 rateMul=1', r.em1.L === 0 && r.em1.hp === 1 && r.em1.cntAdd === 0 && r.em1.spd === 1 && r.em1.rateMul === 1, r.em1);
    check('8.7 makeEnemy 深潜：无尽 w=61 敌人 hp = 无深潜 ×1.06^2（比值 1.1236，误差 1e-9）；BOSS 同倍率；spd×1.0201、rateMul×0.98', r.w61 === 61 && near(r.hpRatio, 1.1236, 1e-9) && near(r.bossRatio, 1.1236, 1e-9) && near(r.spdRatio, 1.0201, 1e-9) && near(r.rateRatio, 0.98, 1e-9), { w61: r.w61, hpRatio: r.hpRatio, bossRatio: r.bossRatio, spdRatio: r.spdRatio, rateRatio: r.rateRatio, hpD: r.hpD, hpN: r.hpN });
  } catch (e) { check('8 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 9. 无尽交互
   * ===================================================================================== */
  section('G9 无尽交互');
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      __v47.achUnlock('wave_20'); const u=__v47.unlockAsc(); const sel=__v47.setHeat(5);
      const ascBefore=localStorage.getItem('tincan.asc'); const bestBefore=localStorage.getItem('tincan.best');
      v.startEndless();
      const kind=S.kind, heat=S.heat|0, heatOnV=heatOn(), mode=S.mode, mods=(S.mods||[]).slice(), seed=S.runSeed;
      const run=JSON.parse(localStorage.getItem('tincan.run')||'null');
      const w0=S.wave; const jr=jumpTo(30); const w1=S.wave;
      const showJump=pauseLayout().showJump; const ev=[evtWave(7), evtWave(12), evtWave(17)];
      v.devJump(7); const w7=S.wave;
      return {u:u, sel:sel, kind, heat, heatOnV, mode, mods, seed, w0, w1, jr, showJump, ev, w7,
        run: run ? {v:run.v, mode:run.mode, kind:run.S?run.S.kind:null, mods:run.S?run.S.mods:null, heat:run.S?run.S.heat:null} : null, ascBefore, bestBefore};
    })()`), 'endless start');
    check('9.1 startEndless（?heat/setHeat 5）→ S.kind=endless、S.heat===5、heatOn()===5、S.mods=[]、S.mode=play', r.kind === 'endless' && r.heat === 5 && r.heatOnV === 5 && r.mods.length === 0 && r.mode === 'play' && r.sel === 5, { kind: r.kind, heat: r.heat, heatOn: r.heatOnV, mods: r.mods, mode: r.mode, sel: r.sel, u: r.u });
    check('9.2 事件波 7/12/17 存在（evtWave 全 true）且 devJump(7) → S.wave=7', r.ev.every(Boolean) && r.w7 === 7, { ev: r.ev, w7: r.w7 });
    check('9.3 无尽 jumpTo 被拒：jumpTo(30)===false 且 S.wave 不变', r.jr === false && r.w1 === r.w0, { jr: r.jr, w0: r.w0, w1: r.w1 });
    check('9.4 无尽暂停菜单 showJump===false', r.showJump === false, { showJump: r.showJump });
    check('9.5 saveRun 写入 tincan.run：S.kind===\'endless\'、S.mods=[]、runSeed 同源', !!r.run && r.run.v === 2 && r.run.kind === 'endless' && Array.isArray(r.run.mods) && r.run.mods.length === 0, r.run);
    // 刷新页面 → 点击「继续」restoreRun
    await go(URL_TITLE, TITLE);
    const hasR = await ev("!!__v46.rect('resume')");
    if (hasR) await clickExpr("__v46.rect('resume')"); else await ev("restoreRun()");
    await sleep(300);
    const rr = await ev("({mode:S.mode, kind:S.kind, mods:(S.mods||[]).slice(), heat:S.heat|0, wave:S.wave, hasResume:!!__v46.rect('resume')})");
    check('9.6 刷新页面后 restoreRun（点击「继续」）→ S.kind===\'endless\' 且 S.mods=[] 且 heat 保留 5', (rr.mode === 'play' || rr.mode === 'cards' || rr.mode === 'between') && rr.kind === 'endless' && rr.mods.length === 0 && rr.heat === 5, { hasResumeBtn: rr.hasResume, restored: rr });
    const g = mustV48(await ev(`(()=>{ const ascB=__v47.asc(), lb=localStorage.getItem('tincan.asc'), bb=localStorage.getItem('tincan.best'), sb=S.best;
      S.score=4242; S.kills=11; S.lives=0; P.inv=0; P.maxhp=10; P.hp=1; hitstop=0; hurtPlayer(9999);
      const ascA=__v47.asc(), la=localStorage.getItem('tincan.asc'), rec=JSON.parse(localStorage.getItem('tincan.endless')||'null'); const hist=__v46.hist();
      return {ascBestB:ascB.best, ascBestA:ascA.best, ascSame:lb===la, bestSame:bb===localStorage.getItem('tincan.best'), sBestSame:sb===S.best, mode:S.mode, kind:S.kind, rec, histLast:hist[hist.length-1]||null, wave:S.wave};
    })()`), 'endless over');
    const eb = g.rec && g.rec.best ? g.rec.best['1-5'] : null;
    check('9.7 无尽死亡结算：不写 tincan.asc.best / tincan.best；tincan.endless.best[\'1-5\']={wave:7,score:4242}；hist 末尾 mode=endless', JSON.stringify(g.ascBestB) === JSON.stringify(g.ascBestA) && g.ascSame && g.bestSame && g.sBestSame && g.mode === 'over' && !!eb && eb.wave === 7 && eb.score === 4242 && !!g.histLast && g.histLast.mode === 'endless', { ascBestB: g.ascBestB, ascBestA: g.ascBestA, bestSame: g.bestSame, eb, histLast: g.histLast, wave: g.wave });
  } catch (e) { check('9 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 10. 无尽封顶
   * ===================================================================================== */
  section('G10 无尽封顶');
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      __v47.achUnlock('wave_20'); v.startEndless(); v.devJump(200); const w200=S.wave;
      enemies.length=0; spawnQ.length=0; S.mode='play'; checkWave();
      const rec=JSON.parse(localStorage.getItem('tincan.endless')||'null');
      return {w200, mode:S.mode, kind:S.kind, wave:S.wave, endlessClear:S.endlessClear, score:S.score, rec, heat:S.heat|0, diff:OPT.diff|0, runSaved:!!localStorage.getItem('tincan.run')};
    })()`), 'endless cap');
    await sleep(450);
    const after = await ev("({mode:S.mode, wave:S.wave, endlessClear:S.endlessClear})");
    const eb = r.rec && r.rec.best ? r.rec.best['1-0'] : null;
    check('10.1 devJump(200) → S.wave===200；清波 → S.mode=over、S.endlessClear===1', r.w200 === 200 && r.mode === 'over' && r.endlessClear === 1, { w200: r.w200, mode: r.mode, endlessClear: r.endlessClear, score: r.score });
    check('10.2 封顶记录 tincan.endless.best[\'1-0\'] 写入（wave===200、ts 有效）', !!eb && eb.wave === 200 && typeof eb.ts === 'number' && eb.ts > 0, eb);
    check('10.3 封顶后不再 nextWave：等待 450ms 后仍 over、wave 仍 200、endlessClear 仍 1', after.mode === 'over' && after.wave === 200 && after.endlessClear === 1, after);
    const tx = uniq(await captureTexts(350));
    check('10.4 封顶结算画面提到 200 波 / 通关', tx.some((t) => String(t).indexOf('200') >= 0), tx.slice(0, 16));
    await shot('endless-cap-zh.png');
  } catch (e) { check('10 组异常', false, String((e && e.message) || e)); }

  /* =====================================================================================
   * 11. 模式面板（三视口）
   * ===================================================================================== */
  section('G11 模式面板');
  const VPS = [[640, 360], [844, 390], [2560, 1600]];
  for (const [vw, vh] of VPS) {
    const tag = vw + 'x' + vh;
    try {
      await b.setViewport(vw, vh);
      await fresh(URL_TITLE, TITLE);
      const sz = await ev("({W:W, H:H, iw:window.innerWidth, ih:window.innerHeight, modal:__qa.modal()})");
      // M 键打开
      await pressKey('KeyM', 'm', 77);
      await sleep(150);
      const modalM = await ev("__qa.modal()");
      const lay = await ev(`(()=>{ const L=v46PanelLayout(); const rows=${ROWS_EXPR}; const W0=W, H0=H;
        const inside=rows.every(r=>r.x>=0 && r.y>=0 && r.x+r.w<=W0+1e-6 && r.y+r.h<=H0+1e-6);
        let overlap=false; for(let i=0;i<rows.length;i++) for(let j=i+1;j<rows.length;j++){ const a=rows[i], c=rows[j]; if(a.x<c.x+c.w-0.01 && c.x<a.x+a.w-0.01 && a.y<c.y+c.h-0.01 && c.y<a.y+a.h-0.01) overlap=true; }
        const inPanel=rows.every(r=>r.x>=L.px-0.01 && r.y>=L.py-0.01 && r.x+r.w<=L.px+L.pw+0.01 && r.y+r.h<=L.py+L.ph+0.01);
        return {W:W0,H:H0,px:L.px,py:L.py,pw:L.pw,ph:L.ph,rows,inside,overlap,inPanel,overflow: (typeof v46PanelOverflow!=='undefined')?!!v46PanelOverflow:null};
      })()`);
      const tx = uniq(await captureTexts(340));
      const hasAll = ['每日挑战', '周常', 'Boss Rush', '无尽', '挑战码'].every((k) => tx.some((t) => String(t).indexOf(k) >= 0));
      check('11.' + tag + '.1 视口 ' + tag + '（W=' + sz.W + ',H=' + sz.H + '）：按 M 打开 v48Modal===\'modes\'', modalM === 'modes' && sz.modal === '' , { modalM, before: sz.modal, W: sz.W, H: sz.H });
      check('11.' + tag + '.2 模式面板 5 行 rect 互不重叠、均在面板与窗口内、无溢出', lay.rows.length === 5 && lay.inside && !lay.overlap && lay.inPanel && lay.overflow !== true, { n: lay.rows.length, inside: lay.inside, overlap: lay.overlap, inPanel: lay.inPanel, rows: lay.rows, panel: { px: lay.px, py: lay.py, pw: lay.pw, ph: lay.ph } });
      check('11.' + tag + '.3 面板文本含 5 行标题（每日挑战/周常/Boss Rush/无尽/挑战码）', hasAll && tx.length > 0, tx.slice(0, 26));
      // Esc 关闭
      await pressKey('Escape', 'Escape', 27);
      await sleep(150);
      const modalEsc = await ev("__qa.modal()");
      check('11.' + tag + '.4 Esc 关闭模式面板 → v48Modal===\'\'', modalEsc === '', { modalEsc });
      // 点击左下「模式」chip 打开
      await clickExpr("(function(){ return (typeof v48ModeChipRect==='function') ? v48ModeChipRect() : {x:8, y:H-32, w:96, h:24}; })()");
      await sleep(150);
      const modalChip = await ev("__qa.modal()");
      check('11.' + tag + '.5 点击标题「模式」chip（左下）→ v48Modal===\'modes\'', modalChip === 'modes', { modalChip });
      // 锁定行点击：未解锁时点周常行 → 不启动 + toast 条件原文
      const t0 = await ev("__v46.toasts().length");
      await clickExpr(`(${ROWS_EXPR})[1]`);
      await sleep(150);
      const lk = await ev("({mode:S.mode, modal:__qa.modal(), toasts:__v46.toasts(), kind:(typeof S.kind!=='undefined'?S.kind:null)})");
      const newToast = lk.toasts.length > t0 ? lk.toasts[lk.toasts.length - 1] : '';
      check('11.' + tag + '.6 未解锁点击周常行：S.mode 仍 title、不启动，toast 出现且为条件原文（含「每日」）', lk.mode === 'title' && lk.toasts.length === t0 + 1 && /每日/.test(newToast) && (lk.kind === null || lk.kind === 'normal'), { mode: lk.mode, t0, toasts: lk.toasts, newToast });
      await shot('modes-' + tag + '.png');
      if (vw === 640) {
        // 另外两个锁定行（仅第一视口做）
        await clickExpr(`(${ROWS_EXPR})[2]`); await sleep(150);
        const lk2 = await ev("({mode:S.mode, toasts:__v46.toasts()})");
        const t2 = lk2.toasts[lk2.toasts.length - 1] || '';
        check('11.' + tag + '.7 未解锁点击 Boss Rush 行：不启动，toast 为条件原文（含 BOSS/要塞/克星）', lk2.mode === 'title' && /BOSS|要塞|克星/i.test(t2), { mode: lk2.mode, t2 });
        if (lk2.mode !== 'title') { await go(URL_TITLE, TITLE); await pressKey('KeyM', 'm', 77); await sleep(150); }
        await clickExpr(`(${ROWS_EXPR})[3]`); await sleep(150);
        const lk3 = await ev("({mode:S.mode, toasts:__v46.toasts()})");
        const t3 = lk3.toasts[lk3.toasts.length - 1] || '';
        check('11.' + tag + '.8 未解锁点击无尽行：不启动，toast 为条件原文（含 20/二十/波）', lk3.mode === 'title' && /20|二十|波/.test(t3), { mode: lk3.mode, t3 });
      }
    } catch (e) { check('11.' + tag + ' 组异常', false, String((e && e.message) || e)); }
  }
  // 解锁后点击对应行进入 weekly / bossrush / endless（默认视口）
  try {
    await b.setViewport(1280, 720);
    await fresh(URL_TITLE, TITLE);
    await ev("(()=>{ __v47.achUnlock('daily_done'); __v47.achUnlock('boss_first'); __v47.achUnlock('wave_20'); return 1; })()");
    await pressKey('KeyM', 'm', 77); await sleep(150);
    await ev("(()=>{ __v46.setDate('20261230'); return 1; })()");
    await clickExpr(`(${ROWS_EXPR})[1]`); await sleep(300);
    const w1 = await ev("({kind:S.kind, mode:S.mode, modal:__qa.modal(), wave:S.wave})");
    check('11.U1 注入 daily_done 后点击周常行 → 进入 weekly（S.kind=weekly、S.mode=play）', w1.kind === 'weekly' && w1.mode === 'play', w1);

    await go(URL_TITLE, TITLE);
    await pressKey('KeyM', 'm', 77); await sleep(150);
    await clickExpr(`(${ROWS_EXPR})[2]`); await sleep(300);
    const w2 = await ev("({kind:S.kind, mode:S.mode, wave:S.wave, modal:__qa.modal()})");
    check('11.U2 注入 boss_first 后点击 Boss Rush 行 → 进入 bossrush（S.kind=bossrush、wave=10、开局草稿 cards）', w2.kind === 'bossrush' && w2.wave === 10 && (w2.mode === 'cards' || w2.mode === 'play'), w2);

    await go(URL_TITLE, TITLE);
    await pressKey('KeyM', 'm', 77); await sleep(150);
    await clickExpr(`(${ROWS_EXPR})[3]`); await sleep(300);
    const w3 = await ev("({kind:S.kind, mode:S.mode, wave:S.wave, modal:__qa.modal()})");
    check('11.U3 注入 wave_20 后点击无尽行 → 进入 endless（S.kind=endless、S.mode=play）', w3.kind === 'endless' && w3.mode === 'play', w3);

    await go(URL_TITLE, TITLE);
    await pressKey('KeyM', 'm', 77); await sleep(150);
    const before5 = await ev("__qa.modal()");
    await clickExpr(`(${ROWS_EXPR})[4]`); await sleep(250);
    const w4 = await ev("({modal:__qa.modal(), codeOpen:(typeof v48CodeInputOpen!=='undefined')?!!v48CodeInputOpen:null, inputs:(function(){ try{ return document.querySelectorAll('input').length; }catch(e){ return -1; } })()})");
    check('11.U4 第 5 行「输入挑战码…」→ v48Modal===\'code\'（打开挑战码浮层）', before5 === 'modes' && w4.modal === 'code', { before5, after: w4 });
    await shot('modes-code-zh.png');
  } catch (e) { check('11.U 组异常', false, String((e && e.message) || e)); }
  try { await b.setViewport(1280, 720); } catch (e) {}

  /* =====================================================================================
   * 12. 回归 + EN
   * ===================================================================================== */
  section('G12 回归 / EN');
  try {
    await fresh(URL_AUTO, PLAY);
    const r = mustV48(await ev(`(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'};
      const ids=Object.keys(v.mods||{}); const modOf={}; for(const id of ids) modOf[id]=v.modOf(id);
      const run=JSON.parse(localStorage.getItem('tincan.run')||'null');
      return {kind:S.kind, mods:(S.mods||[]).slice(), modOf, runExists:!!run, runKind:run&&run.S?run.S.kind:null, runMods:run&&run.S?run.S.mods:null,
        st:__v46.state(), heatOn:(typeof heatOn==='function'?heatOn():null), isDaily:!!S.isDaily};
    })()`), 'normal reg');
    check('12.1 普通开局：S.kind===\'normal\'、S.mods=[]、11 条 v48Mod 全 false、isDaily=false、heatOn=0', r.kind === 'normal' && r.mods.length === 0 && Object.keys(r.modOf).length === 11 && Object.values(r.modOf).every((v) => v === false) && r.isDaily === false && r.heatOn === 0, { kind: r.kind, mods: r.mods, modOf: r.modOf, isDaily: r.isDaily, heatOn: r.heatOn });
    check('12.2 普通局 tincan.run 正常写：存在、S.kind===\'normal\'、S.mods=[]、S.mode=play', r.runExists && r.runKind === 'normal' && Array.isArray(r.runMods) && r.runMods.length === 0 && r.st.mode === 'play', { runExists: r.runExists, runKind: r.runKind, runMods: r.runMods, mode: r.st.mode });
    const g = mustV48(await ev("(()=>{ const b0=localStorage.getItem('tincan.best'); S.score=4321; S.kills=7; gameOver(); const h=__v46.hist(); return {b0:b0, b1:localStorage.getItem('tincan.best'), sBest:S.best, mode:S.mode, histLast:h[h.length-1]||null}; })()"), 'normal best');
    check('12.3 普通 Heat0 结算：best 条件正常（tincan.best 写 4321、S.best=4321、hist 末尾 mode=\'normal\'）', g.b1 === '4321' && g.sBest === 4321 && g.mode === 'over' && !!g.histLast && g.histLast.mode === 'normal', g);
  } catch (e) { check('12.1–12.3 组异常', false, String((e && e.message) || e)); }

  /* 12.4–12.7 普通 Heat0 状态签名 === v47.2 基线（同 integration 1.3–1.5 做法） */
  try {
    if (!fs.existsSync(BASE472)) { skip('12.4–12.7 v47.2 基线签名对照', '基线副本不存在: ' + BASE472); }
    else {
      const rafStub = `(() => {
        window.__rafQ = []; window.__fakeT = 1000;
        window.requestAnimationFrame = function(cb){ window.__rafQ.push(cb); return window.__rafQ.length; };
        window.__rafFlush = function(n){ for(let i=0;i<n;i++){ window.__fakeT += 16.6666667; const q = window.__rafQ; window.__rafQ = []; for(let k=0;k<q.length;k++){ q[k](window.__fakeT); } } return window.__fakeT; };
      })();`;
      const ins = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: rafStub });
      const SIGF = `(()=>{ const h=(a)=>{let x=2166136261;for(let i=0;i<a.length;i++){x^=a[i];x=Math.imul(x,16777619);}return x>>>0;};
        return JSON.stringify({ mode:S.mode, wave:S.wave, score:S.score, kills:S.kills, lives:S.lives, grid:h(grid), px:+P.x.toFixed(4), py:+P.y.toFixed(4), hp:+P.hp.toFixed(4),
          enemies: enemies.map(e=>e.type+':'+e.x.toFixed(3)+':'+e.y.toFixed(3)+':'+e.hp.toFixed(3)+':'+e.ang.toFixed(4)).join('|'),
          spawnQ: spawnQ.map(q=>q.type+':'+q.t.toFixed(5)).join('|'), bullets: bullets.length }); })()`;
      const runOne = async (url) => {
        errors = [];
        await b.navigate(url);
        const ok = await waitFor("typeof S === 'object' && S && S.mode === 'play'", 12000);
        const s1 = await ev(SIGF); await ev('__rafFlush(120)'); const s2 = await ev(SIGF); await ev('__rafFlush(420)'); const s3 = await ev(SIGF);
        grabErrors('sig');
        return { ok, s1, s2, s3, errs: errors.slice() };
      };
      const B = await runOne(BASE + '/baseline472.html?auto=1&gl=1&wave=1&seed=43&lang=zh&ff=0');
      const N = await runOne(BASE + '/index.html?auto=1&gl=1&wave=1&seed=43&lang=zh&ff=0');
      await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: ins.identifier });
      check('12.4 基线 v47.2 ff=180：play、零错误', B.ok && JSON.parse(B.s1).mode === 'play' && B.errs.length === 0, B.errs.join(' | ').slice(0, 300));
      check('12.5 候选普通 Heat0 ff=180 状态签名 逐字节 === v47.2 基线（RNG/数值/敌人/子弹数）', N.ok && JSON.parse(N.s1).mode === 'play' && B.s1 === N.s1, B.s1 === N.s1 ? 'identical len=' + N.s1.length : ('B=' + B.s1.slice(0, 160) + ' N=' + N.s1.slice(0, 160)));
      check('12.6 +120 帧（AI/弹道）签名 === v47.2 基线', B.s2 === N.s2, B.s2 === N.s2 ? 'len=' + N.s2.length : ('B=' + B.s2.slice(0, 160) + ' N=' + N.s2.slice(0, 160)));
      check('12.7 再 +420 帧（累计 540 帧）状态签名 === v47.2 基线', B.s3 === N.s3, B.s3 === N.s3 ? 'len=' + N.s3.length : ('B=' + B.s3.slice(0, 160) + ' N=' + N.s3.slice(0, 160)));
    }
  } catch (e) { check('12.4–12.7 组异常', false, String((e && e.message) || e)); }

  /* 12.8– EN：词缀名/描述、模式面板、锁定 toast、三模式结算无汉字 */
  try {
    await fresh(URL_TITLE_EN, TITLE_EN);
    const en = await ev("(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'}; const names=[], descs=[]; for(const id of Object.keys(v.mods||{})){ const m=v.mods[id]; names.push({id:id, t:String(tr(m.n))}); descs.push({id:id, t:String(tr(m.d))}); } return {lang:LANG, lang2:(typeof LANG==='string'?LANG:''), names, descs}; })()");
    if (!en || en.err) { check('12.8 EN：11 条词缀名/描述均有英文（无汉字、非空、非 id 原样）', false, en && en.err); }
    else {
      const badN = en.names.filter((x) => !x.t || HAN.test(x.t) || !/[A-Za-z]/.test(x.t) || x.t === x.id);
      const badD = en.descs.filter((x) => !x.t || HAN.test(x.t) || !/[A-Za-z]/.test(x.t) || x.t === x.id);
      check('12.8 EN：11 条词缀名/描述均有英文（无汉字、非空、非 id 原样）', en.lang === 'en' && en.names.length === 11 && badN.length === 0 && badD.length === 0, { lang: en.lang, badN, badD, sample: en.names.slice(0, 3) });
    }
    await pressKey('KeyM', 'm', 77); await sleep(150);
    const modalEn = await ev("__qa.modal()");
    const txEn = uniq(await captureTexts(360));
    check('12.9 EN 模式面板（M 打开）：fillText 无汉字残留且文本非空', modalEn === 'modes' && txEn.length > 0 && hanOf(txEn).length === 0, { modal: modalEn, n: txEn.length, han: hanOf(txEn).slice(0, 8), sample: txEn.slice(0, 14) });
    await shot('en-modes.png');
    // 锁定行 EN toast（无汉字）
    const t0 = await ev("__v46.toasts().length");
    await clickExpr(`(${ROWS_EXPR})[1]`); await sleep(150);
    const lk = await ev("({mode:S.mode, toasts:__v46.toasts()})");
    const nt = lk.toasts.length > t0 ? lk.toasts[lk.toasts.length - 1] : '';
    check('12.10 EN 锁定行 toast：不启动且 toast 文本无汉字', lk.mode === 'title' && lk.toasts.length === t0 + 1 && nt.length > 0 && !HAN.test(nt), { mode: lk.mode, toast: nt });

    // 周常结算 EN
    await fresh(URL_AUTO_EN, PLAY);
    const enW = await ev("(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'}; __v47.achUnlock('daily_done'); __v46.setDate('20261230'); v.startWeekly(); S.score=500; gameOver(); return {kind:S.kind, mode:S.mode}; })()");
    await sleep(200);
    const tw = uniq(await captureTexts(360));
    check('12.11 EN 周常结算画面：S.kind=weekly 且结算 over；fillText 无汉字残留且文本非空', !!enW && enW.kind === 'weekly' && enW.mode === 'over' && tw.length > 0 && hanOf(tw).length === 0, { enW, n: tw.length, han: hanOf(tw).slice(0, 8), sample: tw.slice(0, 14) });
    await shot('en-weekly-over.png');

    // Boss Rush 失败结算 EN
    await fresh(URL_AUTO_EN, PLAY);
    const enR = await ev("(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'}; __v47.achUnlock('boss_first'); v.startBossRush(); const r=cardRect(0); clickCard({x:r.x+r.w/2, y:r.y+r.h/2}); S.score=123; S.lives=0; P.inv=0; P.maxhp=10; P.hp=1; hitstop=0; hurtPlayer(9999); return {kind:S.kind, mode:S.mode}; })()");
    await sleep(200);
    const tr2 = uniq(await captureTexts(360));
    check('12.12 EN Boss Rush 结算画面：S.kind=bossrush 且结算 over；fillText 无汉字残留且文本非空', !!enR && enR.kind === 'bossrush' && enR.mode === 'over' && tr2.length > 0 && hanOf(tr2).length === 0, { enR, n: tr2.length, han: hanOf(tr2).slice(0, 8), sample: tr2.slice(0, 14) });
    await shot('en-rush-over.png');

    // 无尽结算 EN
    await fresh(URL_AUTO_EN, PLAY);
    const enE = await ev("(()=>{ const v=window.__v48; if(!v) return {err:'no __v48'}; __v47.achUnlock('wave_20'); v.startEndless(); S.score=321; S.wave=5; S.lives=0; P.inv=0; P.maxhp=10; P.hp=1; hitstop=0; hurtPlayer(9999); return {kind:S.kind, mode:S.mode}; })()");
    await sleep(200);
    const te = uniq(await captureTexts(360));
    check('12.13 EN 无尽结算画面：S.kind=endless 且结算 over；fillText 无汉字残留且文本非空', !!enE && enE.kind === 'endless' && enE.mode === 'over' && te.length > 0 && hanOf(te).length === 0, { enE, n: te.length, han: hanOf(te).slice(0, 8), sample: te.slice(0, 14) });
    await shot('en-endless-over.png');
  } catch (e) { check('12.8–12.13 组异常', false, String((e && e.message) || e)); }

  // 全程未捕获异常（记录在案；我们的注入操作本身不应引发页面异常）
  try {
    grabErrors('tail');
    check('12.14 全程无未捕获 JS 异常 / console.error', allErrors.length === 0, allErrors.slice(0, 6).join(' || ').slice(0, 1800));
  } catch (e) { check('12.14 组异常', false, String((e && e.message) || e)); }

  exitCode = fails.length ? 1 : 0;
} catch (e) {
  console.error('FATAL: ' + ((e && e.stack) || e));
  check('FATAL 启动/执行失败', false, String((e && e.message) || e));
  exitCode = 1;
} finally {
  try { if (b) await b.close(); } catch (e) {}
  try { server.close(); } catch (e) {}
}

const pass = R.filter((x) => x.ok === true).length;
const fail = R.filter((x) => x.ok === false).length;
const summary = { candidate: CAND, ver: VER, sha: SHA, at: new Date().toISOString(), total: R.length, pass, fail, skip: skipped, fails, results: R };
try { fs.writeFileSync(OUT, JSON.stringify(summary, null, 1)); } catch (e) { console.error('写结果失败: ' + e); }
console.log('RESULT_JSON: ' + OUT);
if (skipped) console.log('SKIP: ' + skipped);
console.log('SUMMARY: pass=' + pass + ' fail=' + fail);
process.exit(exitCode);
