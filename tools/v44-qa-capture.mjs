#!/usr/bin/env node
/* v44-qa-capture.mjs — 哨兵独立 QA 采集（只读候选；口径对齐 reports/v44/surface/tools/surface-capture.mjs 与 V44_ACCEPTANCE_CHECKLIST §1.1）。
 * 新文件，只写 shots/v44_qa/；不改候选或面工文件。用法同原工具 --file/--tag/--out/--shots。 */
/* surface-capture.mjs — v44 地表线自测截图采集（CDP，硬件 GPU，2560×1600 原生 1:1）
 * 只读地引用冻结的 tools/cdp-lite.mjs；不改任何游戏/他人文件。
 *
 * 用法：
 *   node reports/v44/surface/tools/surface-capture.mjs --file=index.v43.html --tag=v43 --out=reports/v44/surface/shots/v43 --shots=furnace_main,wilds_main
 *   --shots=all 采全套；--list 列清单
 *
 * 确定性：document-start 接管 requestAnimationFrame 为手动泵；页面自身 ?ff=N 先同步快进 N 帧，
 * 就绪后把 update 置空，再泵固定 3 帧（只渲染不推进玩法），因此同参数下 v43/候选的玩法状态逐帧一致。
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, GPU_PROBE_EXPR, classifyGpu, sleep } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) {
  if (!a.startsWith('--')) continue;
  const s = a.slice(2); const i = s.indexOf('=');
  if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true;
}
const FILE = A.file || 'index.v43.html';
const TAG = A.tag || ('v44qa_' + path.basename(FILE).replace(/[^a-z0-9]+/gi, '_'));
const OUT = path.resolve(ROOT, A.out || ('shots/v44_qa/' + TAG));
const W = +(A.width || 2560), H = +(A.height || 1600);
const ALLOW_SW = A['allow-software'] === '1' || A['allow-software'] === true;

/* 固定口径：参考 v43 终验 README / V44_ART_DIRECTION：2560×1600 qlt2 H 管线 zoom1.4 tilt33 yaw0 seed43 art=rustforge */
const BASE = { auto: 1, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const SHOTS = {
  furnace_main:      { wave: 7,  ff: 240 },                 // 熔炉 主图 calm
  furnace_ff190:     { wave: 7,  ff: 190 },
  wilds_main:        { wave: 27, ff: 120 },                 // 荒野 最差地面样张 a
  wilds_calm:        { wave: 27, ff: 190 },                 // 荒野 calm c2
  swamp_main:        { wave: 12, ff: 120 },                 // 泥沼 水最多
  ruins_main:        { wave: 17, ff: 240 },                 // 废墟 砖墙密度高
  ruins_ff120:       { wave: 17, ff: 120 },
  sandstone_main:    { wave: 25, ff: 240 },                 // 砂岩
  sandstone_ff120:   { wave: 25, ff: 120 },
  boss_furnace:      { wave: 10, ff: 240 },                 // BOSS 熔炉（水面黄白反光斑）
  boss_furnace_ff420:{ wave: 10, ff: 420 },
  boss_swamp:        { wave: 12, ff: 240 },                 // 泥沼 BOSS? (wave12 theme2)
  zoom22_furnace:    { wave: 7,  ff: 240, zoom: 2.2 },      // 100% 材质近看
  zoom22_wilds:      { wave: 27, ff: 190, zoom: 2.2 },
  zoom22_ruins:      { wave: 17, ff: 240, zoom: 2.2 },
  zoom22_swamp:      { wave: 12, ff: 120, zoom: 2.2 },
  zoom22_sandstone:  { wave: 25, ff: 240, zoom: 2.2 },
  q0_furnace:        { wave: 7,  ff: 240, qlt: 0 },         // 低画质
  q0_wilds:          { wave: 27, ff: 190, qlt: 0 },
  q0_swamp:          { wave: 12, ff: 120, qlt: 0 },
  q0_ruins:          { wave: 17, ff: 240, qlt: 0 },
  q0_sandstone:      { wave: 25, ff: 240, qlt: 0 },
  q1_furnace:        { wave: 7,  ff: 240, qlt: 1 },         // 中画质
  q1_wilds:          { wave: 27, ff: 190, qlt: 1 },
  gl0_furnace:       { wave: 7,  ff: 240, gl: 0 },          // 2D 回退（不受地表线影响，应为对照恒定）
  gl0_wilds:         { wave: 27, ff: 190, gl: 0 },
  yaw40_furnace:     { wave: 7,  ff: 240, yaw: 40 },        // 旋转视角材质检视
  yaw40_ruins:       { wave: 17, ff: 240, yaw: 40 },
  boss_wilds:        { wave: 27, ff: 420 },
};
if (A.list) { console.log(Object.keys(SHOTS).join('\n')); process.exit(0); }
let names = String(A.shots || 'all').split(',').map(s => s.trim()).filter(Boolean);
if (names.includes('all')) names = Object.keys(SHOTS);
for (const n of names) if (!SHOTS[n]) { console.error('unknown shot: ' + n); process.exit(2); }

const HOLD_SRC = `(() => {
  window.__SURF_Q = [];
  window.__SURF_ERRS = [];
  const realRAF = window.requestAnimationFrame.bind(window);
  window.__SURF_REALRAF = realRAF;
  window.requestAnimationFrame = function(cb){ window.__SURF_Q.push(cb); return window.__SURF_Q.length; };
  window.cancelAnimationFrame = function(id){ if(id >= 1) window.__SURF_Q[id - 1] = null; };
  window.__SURF_PUMP = function(n, dt){
    let t = performance.now();
    for(let i = 0; i < n; i++){
      t += dt;
      const q = window.__SURF_Q; window.__SURF_Q = [];
      for(const cb of q){ if(!cb) continue; try{ cb(t); }catch(e){ window.__SURF_ERRS.push(String((e && e.stack) || e)); } }
    }
    return window.__SURF_Q.length;
  };
  window.addEventListener('error', function(e){ window.__SURF_ERRS.push('error:' + String(e.message || e.error)); });
  window.addEventListener('unhandledrejection', function(e){ window.__SURF_ERRS.push('rejection:' + String(e.reason)); });
  const origWarn = console.warn, origErr = console.error;
  window.__SURF_CONSOLE = [];
  console.warn = function(){ window.__SURF_CONSOLE.push('warn:' + Array.prototype.join.call(arguments, ' ')); return origWarn.apply(console, arguments); };
  console.error = function(){ window.__SURF_CONSOLE.push('error:' + Array.prototype.join.call(arguments, ' ')); return origErr.apply(console, arguments); };
})();`;

function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

async function captureOne(name) {
  const shot = SHOTS[name];
  const t0 = Date.now();
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  const pageErrors = [], consoleMsgs = [];
  try {
    await browser.setViewport(W, H, 1);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: HOLD_SRC });
    browser.on('Runtime.exceptionThrown', (p) => pageErrors.push(String(p.exceptionDetails && (p.exceptionDetails.exception && p.exceptionDetails.exception.description || p.exceptionDetails.text))));
    browser.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning') consoleMsgs.push(p.type + ':' + (p.args || []).map(a => String(a.value !== undefined ? a.value : a.description || '')).join(' ')); });
    browser.on('Log.entryAdded', (p) => { if (p.entry && (p.entry.level === 'error')) pageErrors.push('log:' + p.entry.text); });
    await browser.send('Log.enable');
    const params = { ...BASE, ...shot };
    const qs = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    const url = pathToFileURL(path.resolve(ROOT, FILE)).href + '?' + qs;
    await browser.navigate(url);
    let ready = false;
    for (let i = 0; i < 150; i++) {
      ready = await browser.ev(`(() => { try { return typeof S !== 'undefined' && !!S && !!S.mode && typeof GL !== 'undefined'; } catch (e) { return false; } })()`);
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw new Error('页面未就绪: ' + url);
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    const cls = classifyGpu(gpu);
    if (!cls.hardware && !ALLOW_SW) throw new Error(`非硬件 GPU: ${gpu && gpu.renderer}（--allow-software=1 可放行）`);
    // 冻结玩法推进，泵 3 帧（首帧完成 GL 惰性初始化/绘制，其余稳定）
    const prep = await browser.ev(`(() => { try {
      const fp = (() => { try {
        const st = { mode:S.mode, wave:S.wave, theme:S.theme, t:S.t, hp:P.hp, x:P.x, y:P.y, kills:S.kills, score:S.score, inv:P.inv, dashT:P.dashT,
          enemies: enemies.map(e => [e.type, e.x, e.y, e.hp, e.vx, e.vy, e.ang, e.stun, e.charge]),
          spawnQ: spawnQ.map(q => (q && typeof q === 'object') ? JSON.stringify(q) : String(q)),
          bullets: bullets.map(b => [b.x, b.y, b.vx, b.vy, b.life, b.l]), parts: parts.length, decals: decals.length,
          powerups: (typeof powerups !== 'undefined' && powerups) ? powerups.map(q => [q.type, q.x, q.y]) : null, grid: Array.from(grid).join('') };
        const s = JSON.stringify(st); let h = 2166136261 >>> 0;
        for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
        return { hash: h.toString(16).padStart(8, '0'), len: s.length, enemies: enemies.length, bullets: bullets.length, parts: parts.length };
      } catch(e) { return { err: String(e) }; } })();
      const before = { mode:S.mode, wave:S.wave, theme:S.theme, t:+S.t, hp:P.hp, kills:S.kills, score:S.score, inv:+(P.inv || 0).toFixed(3), px:+P.x.toFixed(2), py:+P.y.toFixed(2), pscr:(typeof glProjectDevice === 'function' && GL) ? glProjectDevice(P.x, P.y, 0) : null, enemies: enemies.map(e => ({ type:e.type, hp:e.hp, x:+e.x.toFixed(1), y:+e.y.toFixed(1) })), fp };
      update = function(){};
      const q0 = window.__SURF_PUMP(4, 1000/60);
      const after = { mode:S.mode, wave:S.wave, theme:S.theme, t:+S.t, hp:P.hp, kills:S.kills, score:S.score, inv:+(P.inv || 0).toFixed(3), px:+P.x.toFixed(2), py:+P.y.toFixed(2), pscr:(typeof glProjectDevice === 'function' && GL) ? glProjectDevice(P.x, P.y, 0) : null };
      return { ok:true, before, after, queue:q0, errs:window.__SURF_ERRS.slice(0,10), console:window.__SURF_CONSOLE.slice(0,10) };
    } catch(e){ return { ok:false, err:String(e) + ' | ' + String(e.stack || '').split('\\n').slice(0,4).join(' | ') }; } })()`);
    if (!prep || !prep.ok) throw new Error('渲染泵失败: ' + JSON.stringify(prep));
    await sleep(450);
    const info = await browser.ev(`(() => { try {
      const r = GL.renderer; const ri = r.info;
      let snap = null;
      try { if (ri.autoReset === false) { ri.reset(); window.__SURF_PUMP(1, 1000/60); snap = { calls: ri.render.calls, triangles: ri.render.triangles, lines: ri.render.lines, points: ri.render.points, autoReset:false, mode:'reset+pump1' }; } } catch(e){ snap = { err:String(e) }; }
      if (!snap) snap = { calls: ri.render.calls, triangles: ri.render.triangles, lines: ri.render.lines, points: ri.render.points, autoReset: ri.autoReset !== false, mode:'post' };
      const texInfo = (t) => t && t.image ? { w: t.image.width, h: t.image.height } : null;
      return { ok:true, snap, memory: { geometries: ri.memory.geometries, textures: ri.memory.textures }, programs: ri.programs ? ri.programs.length : null,
        floorTex: texInfo(GL.floorTex), detailTex: texInfo(GL.floorDetailTex), wallTexB: texInfo(GL.wallTexB && GL.wallTexB.map), wallTexS: texInfo(GL.wallTexS && GL.wallTexS.map),
        GW, GH, W, H, K, theme:S.theme, themeName:(typeof THEMES !== 'undefined' && THEMES[S.theme]) ? THEMES[S.theme].n : null,
        floorSig: GL.floorSig, waterCount: GL.water ? GL.water.count : null, brickCount: GL.wallsBrick ? GL.wallsBrick.count : null, steelCount: GL.wallsSteel ? GL.wallsSteel.count : null,
        renderer: { width: r.domElement.width, height: r.domElement.height }, canvasCss: { w: GL.canvas.style.width, h: GL.canvas.style.height },
        errs: window.__SURF_ERRS.slice(0,10), console: window.__SURF_CONSOLE.slice(0,10) };
    } catch(e){ return { ok:false, err:String(e) + ' | ' + String(e.stack || '').split('\\n').slice(0,4).join(' | ') }; } })()`);
    const shotRes = await browser.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const buf = Buffer.from(shotRes.data, 'base64');
    const dim = pngSize(buf);
    fs.mkdirSync(OUT, { recursive: true });
    const fn = `${TAG}_${name}.png`;
    fs.writeFileSync(path.join(OUT, fn), buf);
    const rec = {
      name, file: fn, url, params, ff: shot.ff, viewport: { W, H },
      gpu: { renderer: gpu && gpu.renderer, vendor: gpu && gpu.vendor, hardware: !!(cls && cls.hardware) },
      png: { w: dim && dim.w, h: dim && dim.h, bytes: buf.length },
      prep, info, pageErrors, consoleMsgs, elapsedSec: +((Date.now() - t0) / 1000).toFixed(1),
    };
    fs.writeFileSync(path.join(OUT, fn.replace(/\.png$/, '.json')), JSON.stringify(rec, null, 2));
    const st = prep.after;
    console.log(`${name.padEnd(20)} ${String(dim && dim.w) + 'x' + (dim && dim.h)} ${(buf.length / 1024).toFixed(0)}KB theme=${info.themeName || st.theme} t=${(+st.t).toFixed(2)} mode=${st.mode} calls=${info.snap && info.snap.calls} tris=${info.snap && info.snap.triangles} errs=${(info.errs || []).length + pageErrors.length} (${rec.elapsedSec}s)`);
    if ((info.errs || []).length || pageErrors.length) console.log('   ERRS:', JSON.stringify({ pump: info.errs, page: pageErrors.slice(0, 5), console: (info.console || []).slice(0, 5) }));
    return rec;
  } finally {
    await browser.close();
  }
}

const results = [];
for (const n of names) {
  try { results.push(await captureOne(n)); }
  catch (e) { console.error(`[FAIL] ${n}: ${e.message}`); results.push({ name: n, error: e.message }); }
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, '_run.json'), JSON.stringify({ file: FILE, tag: TAG, at: new Date().toISOString(), node: process.version, results }, null, 2));
const failed = results.filter(r => r.error);
console.log(`done: ${results.length - failed.length}/${results.length} ok${failed.length ? ' FAILED: ' + failed.map(f => f.name).join(',') : ''}`);
process.exit(failed.length ? 1 : 0);
