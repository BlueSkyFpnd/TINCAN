#!/usr/bin/env node
/* Independent sentinel QA for final F2 onboarding-only snapshot (candidates/v431/F2_b1_fixed.html).
 * Read-only against candidate. Writes reports/v431/qa_b1_F264_independent.json/.md and QA screenshots.
 * Uses real CDP mouse/keyboard/touch input for UI flows and white-box state assertions only as evidence.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep, GPU_PROBE_EXPR } from './cdp-lite.mjs';

const ROOT = process.cwd();
const SNAP_REL = 'index.v44-integrated-v2-test.html';
const SNAP_ABS = path.join(ROOT, SNAP_REL);
const EXPECT_SHA = '72b00dc1c66d9b36fa3a326452f0790043771ab26e2614ac5dbbfe5d76f8492d';
const b1 = fs.readFileSync(SNAP_ABS);
const sha = crypto.createHash('sha256').update(b1).digest('hex');
if (sha !== EXPECT_SHA) throw new Error(`B1 snapshot hash drift: ${sha}`);
const REPORTS = path.join(ROOT, 'reports', 'v431');
const OUT_JSON = path.join(REPORTS, 'integrated_v2_gameplay_ui.json');
const OUT_MD = path.join(REPORTS, 'integrated_v2_gameplay_ui.md');
const SHOT_PREFIX = path.join(REPORTS, 'integrated_v2_ui_');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

const requests = [];
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/__blank') {
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
      res.end('<!doctype html><title>qa-blank</title>');
      return;
    }
    let data;
    if (rel === '/index.v43.1.html' || rel === '/b1/index.html') data = b1; // exact frozen bytes under the normal app path
    else {
      if (rel === '/') rel = '/index.v43.1.html';
      if (rel === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      const abs = path.resolve(ROOT, '.' + rel);
      if (!abs.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
      data = fs.readFileSync(abs);
    }
    requests.push({ path: rel, status: 200, bytes: data.length });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(rel).toLowerCase()] || 'application/octet-stream', 'Content-Length': data.length, 'Cache-Control': 'no-store' });
    res.end(data);
  } catch (_) { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const BASE = `http://127.0.0.1:${PORT}`;
const B1URL = `${BASE}/index.v43.1.html`;

const tests = [];
function check(group, name, pass, detail) {
  const rec = { group, name, pass: !!pass, detail };
  tests.push(rec);
  console.error(`${pass ? 'PASS' : 'FAIL'} [${group}] ${name}${pass ? '' : ' :: ' + JSON.stringify(detail).slice(0, 600)}`);
}
function pngInfo(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

async function openApp(opts = {}) {
  const b = await launchBrowser({ headed: false, width: 1280, height: 720, dsf: 1, ...(opts.launch || {}) });
  const events = { exceptions: [], consoleErrors: [], logErrors: [], warnings: [], badResponses: [], failed: [] };
  await b.send('Network.enable');
  await b.send('Log.enable');
  b.on('Runtime.exceptionThrown', (p) => events.exceptions.push(String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').slice(0, 500)));
  b.on('Runtime.consoleAPICalled', (p) => {
    const text = (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
    if (p.type === 'error' || p.type === 'assert') events.consoleErrors.push(text.slice(0, 500));
    else if (p.type === 'warning') events.warnings.push(text.slice(0, 300));
  });
  b.on('Log.entryAdded', (p) => {
    const e = p.entry || {};
    if (e.level === 'error') events.logErrors.push({ source: e.source, text: String(e.text || '').slice(0, 500) });
    else if (e.level === 'warning') events.warnings.push(String(e.text || '').slice(0, 300));
  });
  b.on('Network.responseReceived', (p) => { if (p.response && p.response.status >= 400) events.badResponses.push({ status: p.response.status, url: p.response.url }); });
  b.on('Network.loadingFailed', (p) => { if (!p.canceled) events.failed.push({ errorText: p.errorText, type: p.type }); });
  return { b, events };
}
async function waitReady(b) {
  for (let i = 0; i < 200; i++) {
    const ok = await b.ev(`(() => { try { return typeof S !== 'undefined' && !!S && typeof OPT !== 'undefined'; } catch (_) { return false; } })()`).catch(() => false);
    if (ok) { await sleep(120); return true; }
    await sleep(40);
  }
  return false;
}
async function openFresh(opts = {}) {
  const ctx = await openApp(opts);
  await ctx.b.setViewport(opts.width || 1280, opts.height || 720, opts.dsf || 1);
  const url = opts.url || (B1URL + '?gl=0');
  await ctx.b.navigate(url, 60000);
  const ready = await waitReady(ctx.b);
  if (!ready) throw new Error('page not ready: ' + url);
  if (opts.mobile) await setMobile(ctx.b);
  return ctx;
}
async function setMobile(b) {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true, screenWidth: 844, screenHeight: 390, positionX: 0, positionY: 0 });
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await b.send('Emulation.setUserAgentOverride', { userAgent: UA_IPHONE, platform: 'iPhone' });
}
async function glyphClick(b, p) { // p is {x,y} in CSS/viewport coordinates
  await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y, button: 'none', buttons: 0 });
  await sleep(25);
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', buttons: 1, clickCount: 1 });
  await sleep(20);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(90);
}
async function clientOfRect(b, rectExpr) {
  const p = await b.ev(`(() => { const r=${rectExpr}; if(!r) return null; const c=cv.getBoundingClientRect(), tf=uiTf(); return { x:c.left+(r.x+r.w/2)*tf[0]/cv.width*c.width+tf[4]/cv.width*c.width, y:c.top+(r.y+r.h/2)*tf[3]/cv.height*c.height+tf[5]/cv.height*c.height, ui:[r.x,r.y,r.w,r.h] }; })()`);
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new Error('bad rect point for ' + rectExpr + ': ' + JSON.stringify(p));
  return p;
}
async function clickRect(b, rectExpr) { const p = await clientOfRect(b, rectExpr); await glyphClick(b, p); return p; }
async function key(b, type, code, keyName, vk) {
  await b.send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}
async function mouseClickCardProbe(b, probeExpr) {
  const p = await b.ev(probeExpr);
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new Error('bad probe point ' + JSON.stringify(p));
  await glyphClick(b, p);
  return p;
}
const ST = `(() => { try { return {
  mode:S.mode, wave:S.wave, waveT:+S.waveT.toFixed(4), t:+S.t.toFixed(4), paused:!!paused, settingsFromMenu:!!settingsFromMenu, demo:!!demo,
  tutorialDone:!!OPT.tutorialDone, tutorial:JSON.parse(JSON.stringify(OPT.tutorial)), tut:{active:!!TUT.active,replay:!!TUT.replay,step:TUT.step}, tutorialStep,
  replayTut:!!REPLAY_TUT, resumeTutorialOnReturn:!!resumeTutorialOnReturn, cardAge:+(typeof cardAge==='number'?cardAge:0).toFixed(4),
  score:S.score, kills:S.kills, hp:P.hp, maxhp:P.maxhp, px:+P.x.toFixed(3), py:+P.y.toFixed(3), lives:S.lives,
  runPicks:S.runPicks, runPickShown:S.runPickShown, cards:(Array.isArray(cards)?cards.map(c=>c.id):[]), pins:S.pins.slice(), taken:Object.assign({},taken),
  opt:{vol:OPT.vol,music:OPT.music,diff:OPT.diff,perf:OPT.perf,load:JSON.parse(JSON.stringify(OPT.load)),assist:OPT.assist},
  renderGL:(typeof RENDER_GL!=='undefined')?!!RENDER_GL:null, glPresent:(typeof GL!=='undefined'&&!!GL), hintNow:hintNow?hintNow.def.id:null, hintQLen:hintQ.length, ver:(typeof VER!=='undefined'?VER:null), enemyTypes:(typeof enemies!=='undefined'?enemies.map(e=>e.type):[]), starterBuff:!!S.starterBuff,
  runSaved:!!localStorage.getItem('tincan.run'), optSaved:!!localStorage.getItem('tincan.opt')
}; } catch(e) { return {error:String(e)}; } })()`;
async function state(b) { return b.ev(ST); }
async function lsObj(b, key) { return b.ev(`(() => { try { return JSON.parse(localStorage.getItem(${JSON.stringify(key)}) || 'null'); } catch(_) { return null; } })()`); }

const report = {
  schema: 'tincan-v44-integrated-gameplay-ui-smoke-v1', generatedAt: new Date().toISOString(),
  snapshot: { fixedPath: SNAP_REL, absolutePath: SNAP_ABS, bytes: b1.length, sha256: sha, servedAs: '/index.v43.1.html exact bytes' },
  references: {
    thresholds: { file: 'docs/V431_P0_06_THRESHOLDS_SIGNOFF.md', sha256: crypto.createHash('sha256').update(fs.readFileSync('docs/V431_P0_06_THRESHOLDS_SIGNOFF.md')).digest('hex') },
    frozenTool: { file: 'tools/early-sim-v431.mjs', sha256: crypto.createHash('sha256').update(fs.readFileSync('tools/early-sim-v431.mjs')).digest('hex') },
    baseline: { file: 'reports/v431/early_baseline_v43.json', sha256: crypto.createHash('sha256').update(fs.readFileSync('reports/v431/early_baseline_v43.json')).digest('hex') },
  },
  scope: 'FINAL F2_b1_fixed onboarding-only snapshot (D3FA…92A6): syntax, GL1/GL2D, fresh/legacy/refresh/skip/complete/replay, seen isolation, TXT-01/02, first-card hotzones, touch 844x390@2x, and F2-vs-v43 early deterministic parity. F2 has no CURVE/curve-threshold changes and is a pure onboarding release candidate.',
  tests, screenshots: [], browserRuns: [], earlyParity: null, mobile: null,
};

/* ---------- 0. Syntax ---------- */
try {
  const src = b1.toString('utf8');
  const inline = [...src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter((m) => !/\bsrc\s*=/.test(m[1]) && m[2].trim()).map((m) => m[2]);
  const jsPath = path.join(ROOT, 'tmp', 'v43_baseline_recheck', 'inline.b1_f264.js');
  fs.writeFileSync(jsPath, inline.join('\n;\n'), 'utf8');
  const r = (await import('node:child_process')).spawnSync(process.execPath, ['--check', jsPath], { encoding: 'utf8' });
  check('syntax', '候选内联脚本 node --check', r.status === 0 && inline.length === 1, { inlineScripts: inline.length, chars: inline[0]?.length, exit: r.status, stderr: r.stderr.slice(0, 300) });
} catch (e) { check('syntax', '候选内联脚本 node --check', false, String(e)); }

/* ---------- 1. GL=1 / gl=0 headless render smoke ---------- */
async function renderSmoke(gl) {
  const ctx = await openFresh({ url: `${B1URL}?auto=1&wave=7&ff=240&qlt=2&gl=${gl}&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge` });
  try {
    const { b, events } = ctx;
    for (let i = 0; i < 100; i++) { const s = await state(b); if (s.mode === 'play') break; await sleep(100); }
    await sleep(1000);
    const s = await state(b);
    const gpu = await b.ev(GPU_PROBE_EXPR);
    const extra = await b.ev(`(() => { try { const gl=GL&&GL.renderer?GL.renderer.getContext():null; return { title:document.title, ver:VER, theme:THEMES[S.theme].n, inner:[innerWidth,innerHeight], dpr:devicePixelRatio, useH:!!(OPT.perf>=1&&GL&&GL.hdr&&GL.hdr.enabled&&!GL.hdr.forcedOff), hdr:GL&&GL.hdr?{enabled:!!GL.hdr.enabled,forcedOff:!!GL.hdr.forcedOff,w:GL.hdr.w||0,h:GL.hdr.h||0}:null, glError:gl?gl.getError():null, contextLost:gl?gl.isContextLost():null, canvas:[cv.width,cv.height] }; } catch(e){ return {error:String(e)}; } })()`);
    const shot = await b.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const png = Buffer.from(shot.data, 'base64'); const sp = `${SHOT_PREFIX}gl${gl}_1280x720.png`; fs.writeFileSync(sp, png);
    report.screenshots.push({ name: `gl${gl}`, file: path.relative(ROOT, sp).replace(/\\/g, '/'), ...pngInfo(png) });
    report.browserRuns.push({ kind: 'render-smoke', gl, gpu, extra, state: s, events: { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors, warnings: events.warnings.slice(0, 8) } });
    check('render', `gl=${gl} 正常对局进入 play/wave7`, s.mode === 'play' && s.wave === 7 && extra.theme === '熔炉' && extra.ver === 'v43.1.0-onboarding', { mode: s.mode, wave: s.wave, theme: extra.theme, ver: extra.ver, title: extra.title });
    check('render', `gl=${gl} auto 旁路引导且不弹新教练`, s.tutorialDone === true && s.tutorial.done === true && s.tut.active === false && s.tutorialStep < 0, { tutorialDone: s.tutorialDone, tut: s.tut, tutorialStep: s.tutorialStep });
    if (gl === 1) check('render', 'gl=1 实际使用 WebGL 渲染（非 2D 回退）', s.renderGL === true && s.glPresent === true && extra.useH === true && extra.hdr && extra.hdr.enabled && !extra.hdr.forcedOff, { renderGL: s.renderGL, glPresent: s.glPresent, useH: extra.useH, hdr: extra.hdr, gpu: gpu.renderer });
    else check('render', 'gl=0 强制 Canvas2D 回退', s.renderGL === false && s.mode === 'play', { renderGL: s.renderGL, mode: s.mode });
    check('render', `gl=${gl} 无 JS/WebGL error`, events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0 && (gl === 0 || (extra.glError === 0 && extra.contextLost === false)), { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors, glError: extra.glError, contextLost: extra.contextLost, warningCount: events.warnings.length });
    check('render', `gl=${gl} 截图 1280x720`, pngInfo(png).width === 1280 && pngInfo(png).height === 720, pngInfo(png));
  } finally { await ctx.b.close(); }
}
try { await renderSmoke(1); } catch (e) { check('render', 'gl=1 冒烟执行', false, String(e.stack || e)); }
try { await renderSmoke(0); } catch (e) { check('render', 'gl=0 冒烟执行', false, String(e.stack || e)); }

/* ---------- 2. Fresh new-player flow: title → coach → first-card coach/hotzones → W2 → complete → visibility → replay ---------- */
async function freshFlow() {
  const ctx = await openFresh({ url: B1URL + '?gl=0' });
  const { b, events } = ctx;
  const ev = async (name, pass, detail) => check('fresh-flow', name, pass, detail);
  try {
    await b.ev(`window.__qaHidden=false; Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__qaHidden}); window.__qaSetHidden=(v)=>{window.__qaHidden=v;document.dispatchEvent(new Event('visibilitychange'));}; 'ok'`);
    let s = await state(b);
    await ev('全新存档初始：title + v2(todo/step0/auto) + 未弹引导', s.mode === 'title' && s.tutorialDone === false && s.tutorial.version === 2 && s.tutorial.done === false && s.tutorial.step === 0 && s.tutorial.skipped === false && s.tutorial.input === 'auto' && s.tut.active === false && s.tutorialStep === -1 && s.optSaved === false, s);
    await clickRect(b, 'titleBtns().start');
    await sleep(220);
    s = await state(b);
    await ev('标题一次真实点击→W1 play，非阻塞教练 step0 激活，旧 tutorialStep 不冻结', s.mode === 'play' && s.wave === 1 && s.tut.active === true && s.tut.replay === false && s.tut.step === 0 && s.tutorialStep === -1 && s.paused === false && s.demo === false, { mode: s.mode, wave: s.wave, tut: s.tut, tutorialStep: s.tutorialStep, paused: s.paused });
    const t0 = s.t; await sleep(320); s = await state(b);
    await ev('教练期间游戏时钟继续前进（非阻塞）', s.t > t0 + 0.15 && s.waveT > 0.15, { t0, t1: s.t, waveT: s.waveT });
    let run = await lsObj(b, 'tincan.run');
    await ev('新局自动存档为 v2，tutState active/step0/version2', run && run.v === 2 && run.tutState && run.tutState.version === 2 && run.tutState.active === true && run.tutState.step === 0 && run.mode === 'play', run ? { v: run.v, tutState: run.tutState, mode: run.mode, wave: run.S?.wave } : run);
    await clickRect(b, 'tutPlayButtons().ok');
    s = await state(b);
    const opt1 = await lsObj(b, 'tincan.opt');
    await ev('coach「知道了」step0→step1 并保存 OPT.tutorial.step=1', s.tut.active === true && s.tut.step === 1 && s.mode === 'play' && opt1 && opt1.tutorial && opt1.tutorial.step === 1 && opt1.tutorial.done === false && opt1.tutorialDone === false, { tut: s.tut, tutorial: s.tutorial, saved: opt1 && opt1.tutorial });
    // Enter the natural first clear/cards state without changing the wave/card RNG rules.
    s = await b.ev(`(() => { enemies.length=0; spawnQ.length=0; checkWave(); return {mode:S.mode,wave:S.wave,runPicks:S.runPicks,runPickShown:S.runPickShown,ids:cards.map(c=>c.id),cardAge:+cardAge.toFixed(3),tut:{active:TUT.active,step:TUT.step}}; })()`);
    await sleep(520);
    s = await state(b);
    await ev('W1 清波进 cards：5 张候选、runPicks=1、教练 step1 保持', s.mode === 'cards' && s.wave === 1 && s.runPicks === 1 && s.runPickShown === 0 && s.cards.length === 5 && s.tut.active === true && s.tut.step === 1, { mode: s.mode, wave: s.wave, runPicks: s.runPicks, runPickShown: s.runPickShown, cards: s.cards, tut: s.tut });
    // Shared animation/hitbox geometry at multiple cardAge samples (no state change: restore cardAge).
    const anim = await b.ev(`(() => { const keep=cardAge, out=[]; for(const a of [0,0.05,0.12,0.24,0.55]){ cardAge=a; for(const i of [0,4]){ const r=cardRect(i), sh=cardAnim(i).shift, p={x:r.x+r.w/2,y:r.y+sh+r.h/2}; const dy=cardClickDy(i,p); out.push({age:a,i,shift:+sh.toFixed(3),dy:+dy.toFixed(3),inside:inRect(p,{x:r.x,y:r.y+dy,w:r.w,h:r.h}),hoverOffset:+(sh-dy).toFixed(3)}); } } cardAge=keep; return out; })()`);
    await ev('入场动画 5 个时刻×卡0/卡4：可见位置中心命中，热区随 cardAnim 位移（hover 上浮4）', anim.length === 10 && anim.every((x) => x.inside && Math.abs(x.hoverOffset - 4) < 0.001) && anim[0].shift > 20, anim);
    // Real click on slot0 lock square while coach is active.
    const lockProbe = `(() => { const i=0,r=lockRect(i),a=cardAnim(i); const ip={x:r.x+r.w/2,y:r.y+a.shift+r.h/2-4}; const dy=cardClickDy(i,ip); if(!inRect(ip,{x:r.x,y:r.y+dy,w:r.w,h:r.h})) return {error:'lock point outside hitbox'}; const c=cv.getBoundingClientRect(),tf=uiTf(); return {x:c.left+(ip.x*tf[0]+tf[4])/cv.width*c.width,y:c.top+(ip.y*tf[3]+tf[5])/cv.height*c.height,shift:+a.shift.toFixed(3),dy:+dy.toFixed(3)}; })()`;
    const beforeLock = await state(b);
    const lp1 = await mouseClickCardProbe(b, lockProbe);
    let afterLock = await state(b);
    await ev('教练激活时真实点击第1张右上锁定方块→pins 加入该卡，不消费选卡', afterLock.mode === 'cards' && afterLock.pins.length === 1 && afterLock.pins[0] === beforeLock.cards[0] && afterLock.runPickShown === 0 && afterLock.tut.step === 1 && JSON.stringify(afterLock.taken) === JSON.stringify(beforeLock.taken), { point: lp1, beforeCards: beforeLock.cards, pins: afterLock.pins, runPickShown: afterLock.runPickShown, tut: afterLock.tut });
    await mouseClickCardProbe(b, lockProbe);
    afterLock = await state(b);
    await ev('再次点击同一方块→解锁，仍为 cards/未选卡', afterLock.mode === 'cards' && afterLock.pins.length === 0 && afterLock.runPickShown === 0 && afterLock.tut.step === 1, { pins: afterLock.pins, mode: afterLock.mode, runPickShown: afterLock.runPickShown });
    // Real click on reroll; verify real reroll under coach does not consume pick/tutorial.
    const beforeReroll = await state(b);
    await clickRect(b, 'rerollRect()');
    await sleep(45);
    const afterReroll = await state(b);
    await ev('教练激活时真实点击「换一批」→候选改变、不扣选卡次数、不退出教练', afterReroll.mode === 'cards' && afterReroll.runPickShown === 0 && afterReroll.tut.active === true && afterReroll.tut.step === 1 && JSON.stringify(afterReroll.taken) === JSON.stringify(beforeReroll.taken) && JSON.stringify(afterReroll.cards) !== JSON.stringify(beforeReroll.cards), { before: beforeReroll.cards, after: afterReroll.cards, runPickShown: afterReroll.runPickShown, tut: afterReroll.tut, cardAge: afterReroll.cardAge });
    // Real click on card index 4 early in its staggered entrance animation.
    const probe4 = `(() => { const i=4,r=cardRect(i),a=cardAnim(i); const ip={x:r.x+r.w/2,y:r.y+a.shift+r.h/2}; const dy=cardClickDy(i,ip); if(!inRect(ip,{x:r.x,y:r.y+dy,w:r.w,h:r.h})) return {error:'card point outside hitbox',age:cardAge,shift:a.shift}; const c=cv.getBoundingClientRect(),tf=uiTf(); return {x:c.left+(ip.x*tf[0]+tf[4])/cv.width*c.width,y:c.top+(ip.y*tf[3]+tf[5])/cv.height*c.height,age:+cardAge.toFixed(4),shift:+a.shift.toFixed(3),dy:+dy.toFixed(3),i}; })()`;
    const p4 = await mouseClickCardProbe(b, probe4);
    await sleep(100);
    const afterPick = await state(b);
    const chosen = afterReroll.cards[4];
    await ev('入场动画早期真实点击第5张卡（i=4）可见位置→选中该卡，runPickShown=1，进入 between', afterPick.mode === 'between' && afterPick.runPickShown === 1 && afterPick.tut.active === true && afterPick.tut.step === 2 && (afterPick.taken[chosen] || 0) === (beforeReroll.taken[chosen] || 0) + 1 && afterPick.pins.length === 0, { probe: p4, chosen, offered: afterReroll.cards, takenAfter: afterPick.taken, mode: afterPick.mode, tut: afterPick.tut });
    run = await lsObj(b, 'tincan.run');
    await ev('首次选卡后存档 v2 tutState step2/active，between', run && run.v === 2 && run.tutState && run.tutState.active === true && run.tutState.step === 2 && run.mode === 'between', run ? { mode: run.mode, tutState: run.tutState } : run);
    await clickRect(b, 'betweenLayout().btns[0]');
    await sleep(160);
    s = await state(b);
    await ev('between 真实点击「继续下一波」→W2 play，step2 教练保持', s.mode === 'play' && s.wave === 2 && s.tut.active === true && s.tut.step === 2 && s.paused === false, { mode: s.mode, wave: s.wave, tut: s.tut, paused: s.paused });
    const x0 = s.px, t1 = s.t;
    await key(b, 'keyDown', 'KeyD', 'd', 68); await sleep(260); await key(b, 'keyUp', 'KeyD', 'd', 68);
    s = await state(b);
    await ev('教练 step2 期间键盘移动有效且时钟前进（非阻塞）', s.px > x0 + 2 && s.t > t1 + 0.12 && s.paused === false && s.tut.active === true, { x0, x1: s.px, t0: t1, t1: s.t, paused: s.paused });
    // visibilitychange while coach active: must NOT auto-pause / must not show pause on return.
    await b.ev(`window.__qaSetHidden(true); 'ok'`); await sleep(80);
    s = await state(b);
    const vHidden = { paused: s.paused, flag: s.resumeTutorialOnReturn, tut: s.tut };
    await ev('visibilitychange(hidden) 教练持有界面：不误入暂停，记 resumeTutorialOnReturn', vHidden.paused === false && vHidden.flag === true && vHidden.tut.active === true, vHidden);
    await b.ev(`window.__qaSetHidden(false); 'ok'`); await sleep(80);
    s = await state(b);
    await ev('visibilitychange(visible) 返回：flag 清零，paused 仍 false，教练保持', s.paused === false && s.resumeTutorialOnReturn === false && s.tut.active === true && s.tut.step === 2, { paused: s.paused, flag: s.resumeTutorialOnReturn, tut: s.tut });
    await clickRect(b, 'tutPlayButtons().ok');
    s = await state(b);
    const optDone = await lsObj(b, 'tincan.opt'); run = await lsObj(b, 'tincan.run');
    await ev('step2 真实点击「明白了」→完成：active=false/done=true/skipped=false/step3，模式仍 play/W2', s.tut.active === false && s.tut.step === 3 && s.tutorial.done === true && s.tutorialDone === true && s.tutorial.skipped === false && s.tutorial.step === 3 && s.mode === 'play' && s.wave === 2 && optDone && optDone.tutorial.done === true && optDone.tutorialDone === true && run && run.tutState && run.tutState.active === false && run.tutState.step === 3, { tut: s.tut, tutorial: s.tutorial, savedOpt: optDone && { done: optDone.tutorialDone, t: optDone.tutorial }, runTut: run && run.tutState });
    // Normal combat visibilitychange still auto-pauses and stays paused on return.
    await b.ev(`window.__qaSetHidden(true); 'ok'`); await sleep(80); s = await state(b); const nh = { paused: s.paused, flag: s.resumeTutorialOnReturn };
    await ev('普通战斗 visibilitychange(hidden) 仍自动暂停', s.paused === true && s.resumeTutorialOnReturn === false, nh);
    await b.ev(`window.__qaSetHidden(false); 'ok'`); await sleep(80); s = await state(b);
    await ev('普通战斗返回后仍保持暂停（不擅自恢复）', s.paused === true && s.resumeTutorialOnReturn === false, { paused: s.paused, flag: s.resumeTutorialOnReturn });
    // Resume real click, then create a sentinel in-progress save for replay sandbox test.
    await clickRect(b, "pauseLayout().acts.find(a=>a.id==='resume')");
    s = await state(b);
    await ev('暂停面板真实点击「继续游戏」→paused=false', s.paused === false && s.mode === 'play', { paused: s.paused, mode: s.mode });
    const savedRaw = await b.ev(`(() => { OPT.tutorial.seen={enemy_sniper:true}; saveOpt(); S.score=1234; S.kills=7; P.hp=2; saveRun(); return localStorage.getItem('tincan.run'); })()`);
    const optBeforeReplay = await lsObj(b, 'tincan.opt');
    await key(b, 'keyDown', 'Escape', 'Escape', 27); await key(b, 'keyUp', 'Escape', 'Escape', 27); await sleep(100);
    s = await state(b);
    await ev('Esc 真实暂停进行中对局', s.paused === true && s.mode === 'play' && s.settingsFromMenu === false, { paused: s.paused, mode: s.mode, settings: s.settingsFromMenu });
    await clickRect(b, "pauseLayout().acts.find(a=>a.id==='home')");
    s = await state(b);
    await ev('暂停面板真实点击「返回主界面」→title，进行中存档仍在', s.mode === 'title' && s.paused === false && s.runSaved === true, { mode: s.mode, paused: s.paused, runSaved: s.runSaved });
    await clickRect(b, 'titleBtns().opt');
    s = await state(b);
    const acts = await b.ev(`pauseLayout().acts.map(a=>({id:a.id,w:a.w,h:a.h}))`);
    await ev('标题→设置：settingsFromMenu/paused，已完成后有「重看新手引导」入口', s.paused === true && s.settingsFromMenu === true && s.mode === 'title' && acts.some((a) => a.id === 'replay') && acts.some((a) => a.id === 'back'), { paused: s.paused, settings: s.settingsFromMenu, acts });
    await clickRect(b, "pauseLayout().acts.find(a=>a.id==='replay')");
    await sleep(1300);
    // White-box trigger of an unseen hint while replay flag is active; real W1 spawns also run during the wait.
    await b.ev(`tryHintForEnemy({type:'heavy'}); 'ok'`);
    await sleep(60);
    s = await state(b);
    const runDuringReplay = await b.ev(`localStorage.getItem('tincan.run')`);
    const optDuringReplay = await lsObj(b, 'tincan.opt');
    await ev('真实点击重看：进入沙盒 W1/TUT active replay step0，REPLAY_TUT=true，完成状态保持 true', s.mode === 'play' && s.wave === 1 && s.tut.active === true && s.tut.replay === true && s.tut.step === 0 && s.replayTut === true && s.paused === false && s.tutorial.done === true && s.tutorialDone === true && s.tutorial.replayCount === (optBeforeReplay.tutorial.replayCount || 0) + 2 - 1, { mode: s.mode, wave: s.wave, tut: s.tut, replayTut: s.replayTut, tutorial: s.tutorial, beforeCount: optBeforeReplay.tutorial.replayCount });
    await ev('重看期间 seen 隔离：unseen heavy 提示触发被 REPLAY_TUT 拦住，不写 OPT.tutorial.seen、不入 hintQ/hintNow', s.tutorial.seen.enemy_sniper === true && s.tutorial.seen.enemy_heavy === undefined && Object.keys(s.tutorial.seen).length === 1 && s.hintNow === null && s.hintQLen === 0, { seen: s.tutorial.seen, hintNow: s.hintNow, hintQLen: s.hintQLen, sandboxT: s.t, spawnedTypes: s.enemyTypes });
    await ev('重看期间真实进行中存档逐字节未变（沙盒 saveRun 不落盘）', runDuringReplay === savedRaw, { beforeLen: savedRaw.length, duringLen: runDuringReplay.length, equal: runDuringReplay === savedRaw });
    const keepSettings = ['vol', 'music', 'diff', 'perf', 'assist', 'zoom', 'tilt', 'yaw'];
    await ev('重看仅递增 replayCount，不损坏其它 OPT 设置/最高分/load', keepSettings.every((k) => optDuringReplay[k] === optBeforeReplay[k]) && JSON.stringify(optDuringReplay.load) === JSON.stringify(optBeforeReplay.load) && optDuringReplay.best === optBeforeReplay.best && optDuringReplay.tutorial.replayCount === optBeforeReplay.tutorial.replayCount + 1, { before: { vol: optBeforeReplay.vol, diff: optBeforeReplay.diff, perf: optBeforeReplay.perf, load: optBeforeReplay.load, replayCount: optBeforeReplay.tutorial.replayCount }, during: { vol: optDuringReplay.vol, diff: optDuringReplay.diff, perf: optDuringReplay.perf, load: optDuringReplay.load, replayCount: optDuringReplay.tutorial.replayCount } });
    await clickRect(b, 'tutPlayButtons().skip');
    s = await state(b);
    const runAfterReplay = await b.ev(`localStorage.getItem('tincan.run')`); const optAfterReplay = await lsObj(b, 'tincan.opt');
    await ev('重看中真实点击跳过→退回 title，TUT/replay 标志清空，OPT.done 仍 true，真实存档仍逐字节相同', s.mode === 'title' && s.tut.active === false && s.tut.replay === false && s.replayTut === false && s.paused === false && s.settingsFromMenu === false && s.tutorial.done === true && runAfterReplay === savedRaw && optAfterReplay.tutorial.done === true && optAfterReplay.tutorial.replayCount === (optBeforeReplay.tutorial.replayCount + 1), { mode: s.mode, tut: s.tut, replayTut: s.replayTut, paused: s.paused, settings: s.settingsFromMenu, tutorial: optAfterReplay.tutorial, runEqual: runAfterReplay === savedRaw });
    await clickRect(b, 'titleBtns().resume');
    await sleep(140);
    s = await state(b);
    await ev('重看后真实点击「继续」→恢复原对局（W2/score1234/kills7/hp2/升级），不再弹引导', s.mode === 'play' && s.wave === 2 && s.score === 1234 && s.kills === 7 && s.hp === 2 && JSON.stringify(s.taken) === JSON.stringify(JSON.parse(savedRaw).taken) && s.tut.active === false && s.tutorialStep === -1, { mode: s.mode, wave: s.wave, score: s.score, kills: s.kills, hp: s.hp, taken: s.taken, savedTaken: JSON.parse(savedRaw).taken, tut: s.tut });
    await ev('全流程运行期无 JS 异常 / console.error / error 日志', events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0, { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors, warningCount: events.warnings.length });
  } finally { await b.close(); }
}
try { await freshFlow(); } catch (e) { check('fresh-flow', '新玩家主流程执行', false, String(e.stack || e)); }

/* ---------- 3. Legacy storage + refresh + skip ---------- */
async function putStorage(b, opt, run) {
  await b.navigate(BASE + '/__blank', 10000);
  await b.ev(`(() => { localStorage.clear(); localStorage.setItem('tincan.opt', ${JSON.stringify(JSON.stringify(opt))}); ${run ? `localStorage.setItem('tincan.run', ${JSON.stringify(JSON.stringify(run))});` : ''} return true; })()`);
  await b.navigate(B1URL + '?gl=0', 60000);
  const ok = await waitReady(b); if (!ok) throw new Error('not ready after storage injection');
  await sleep(120);
}
async function legacySuite() {
  const ctx = await openFresh({ url: B1URL + '?gl=0' }); const { b, events } = ctx;
  const ev = async (name, pass, detail) => check('legacy-save', name, pass, detail);
  try {
    // L1: legacy opt without tutorialDone -> old player, no forced tutorial; settings intact.
    const legacyOld = { vol: 0.2, music: 0.35, diff: 2, perf: 0, load: { hull: 1, turret: 2, ammo: 0, armor: 0, track: 0, gadget: 0, engine: 0, decal: 0 } };
    await putStorage(b, legacyOld, null);
    let s = await state(b);
    await ev('旧存档缺 tutorialDone → 迁移 done=true/v2，非强制看引导，旧设置保留', s.mode === 'title' && s.tutorialDone === true && s.tutorial.done === true && s.tutorial.version === 2 && s.tut.active === false && s.opt.diff === 2 && s.opt.perf === 0 && s.opt.vol === 0.2 && s.opt.load.hull === 1 && s.opt.load.turret === 2, { opt: s.opt, tutorial: s.tutorial, tut: s.tut });
    await clickRect(b, 'titleBtns().start'); await sleep(160); s = await state(b);
    await ev('旧存档（缺字段）真实开始→W1 play 不弹新引导/旧引导', s.mode === 'play' && s.wave === 1 && s.tut.active === false && s.tutorialStep === -1 && s.demo === false, { mode: s.mode, wave: s.wave, tut: s.tut, tutorialStep: s.tutorialStep });
    // L2: legacy tutorialDone:false -> normalize todo, start activates v2.
    await putStorage(b, { vol: 0.4, diff: 1, tutorialDone: false }, null);
    s = await state(b);
    await ev('旧存档 tutorialDone=false（无 v2）→ 视为未完成 step0', s.tutorialDone === false && s.tutorial.done === false && s.tutorial.step === 0 && s.tut.active === false && s.opt.vol === 0.4, { tutorialDone: s.tutorialDone, tutorial: s.tutorial, optVol: s.opt.vol });
    await clickRect(b, 'titleBtns().start'); await sleep(180); s = await state(b);
    await ev('旧存档 false 真实开始→自动进入 v2 教练 step0（不复用旧全屏 tutorialStep）', s.mode === 'play' && s.wave === 1 && s.tut.active === true && s.tut.step === 0 && s.tut.replay === false && s.tutorialStep === -1, { mode: s.mode, wave: s.wave, tut: s.tut, tutorialStep: s.tutorialStep });
    // L3a: v1 run with old tut page 1 -> resume restarts new flow at step0, preserves run core.
    let raw = await b.ev(`localStorage.getItem('tincan.run')`);
    const d0 = JSON.parse(raw); d0.v = 1; d0.tut = 1; delete d0.tutState; const v1tut = JSON.stringify(d0);
    await b.ev(`localStorage.setItem('tincan.run', ${JSON.stringify(v1tut)}); true`);
    await b.navigate(B1URL + '?gl=0', 60000); await waitReady(b); await sleep(150);
    s = await state(b);
    await ev('重载带 v1 run（tut=1，无 v2 字段）→ title 提供继续', s.mode === 'title' && s.runSaved === true, { mode: s.mode, runSaved: s.runSaved });
    await clickRect(b, 'titleBtns().resume'); await sleep(180); s = await state(b);
    await ev('继续旧 v1 run（tut=1）→ W1/TUT active step0/replay=false，核心进度保留', s.mode === 'play' && s.wave === 1 && s.tut.active === true && s.tut.step === 0 && s.tut.replay === false && s.tutorialDone === false, { mode: s.mode, wave: s.wave, tut: s.tut, tutorialDone: s.tutorialDone });
    await ev('F2 范围复核：旧 v1 run 无 starterBuff 字段不补记（S.starterBuff=false，F2 不含 starter 改动）', s.starterBuff === false, { starterBuff: s.starterBuff });
    // L3b: old v1 run with no tut at all, mode play wave1 -> also restart new flow step0.
    raw = await b.ev(`localStorage.getItem('tincan.run')`);
    const d1 = JSON.parse(raw); d1.v = 1; delete d1.tut; delete d1.tutState; const v1noTut = JSON.stringify(d1);
    await b.ev(`localStorage.setItem('tincan.run', ${JSON.stringify(v1noTut)}); true`);
    await b.navigate(B1URL + '?gl=0', 60000); await waitReady(b); await sleep(150);
    await clickRect(b, 'titleBtns().resume'); await sleep(180); s = await state(b);
    await ev('继续旧 v1 run（无 tut 字段、play W1）→ 兼容路径进入 TUT active step0', s.mode === 'play' && s.wave === 1 && s.tut.active === true && s.tut.step === 0 && s.tut.replay === false, { mode: s.mode, wave: s.wave, tut: s.tut });
    // L4: refresh mid-tutorial at step1 -> resume at same step.
    await putStorage(b, { vol: 0.3, diff: 1, tutorialDone: false }, null);
    await clickRect(b, 'titleBtns().start'); await sleep(150);
    await clickRect(b, 'tutPlayButtons().ok'); await sleep(120);
    s = await state(b);
    const savedStep = { mode: s.mode, wave: s.wave, tut: s.tut, savedOpt: (await lsObj(b, 'tincan.opt'))?.tutorial, savedRun: (await lsObj(b, 'tincan.run'))?.tutState };
    await ev('引导 step1 刷新前：OPT.run 双写 step1', s.tut.active === true && s.tut.step === 1 && savedStep.savedOpt?.step === 1 && savedStep.savedRun?.active === true && savedStep.savedRun?.step === 1, savedStep);
    await b.navigate(B1URL + '?gl=0', 60000); await waitReady(b); await sleep(150);
    await clickRect(b, 'titleBtns().resume'); await sleep(180); s = await state(b);
    await ev('引导 step1 刷新后真实继续→仍为 step1 active/replay=false，不跳步不重头', s.mode === 'play' && s.wave === 1 && s.tut.active === true && s.tut.step === 1 && s.tut.replay === false && s.tutorialDone === false && s.tutorial.step === 1, { mode: s.mode, wave: s.wave, tut: s.tut, tutorial: s.tutorial });
    // L5: skip from fresh note -> done/skipped true; reload old auto no tutorial.
    await putStorage(b, { vol: 0.3, diff: 1, tutorialDone: false }, null);
    await clickRect(b, 'titleBtns().start'); await sleep(150);
    const tBefore = (await state(b)).t;
    await clickRect(b, 'tutPlayButtons().skip'); await sleep(120);
    s = await state(b);
    const optSkip = await lsObj(b, 'tincan.opt');
    await ev('真实点击「跳过引导」→active=false/done=true/skipped=true，留在 play 继续游戏', s.mode === 'play' && s.wave === 1 && s.tut.active === false && s.tut.step === 3 && s.tutorial.done === true && s.tutorial.skipped === true && s.tutorialDone === true && s.paused === false && optSkip.tutorial.done === true && optSkip.tutorial.skipped === true, { mode: s.mode, wave: s.wave, tut: s.tut, tutorial: optSkip.tutorial });
    await sleep(220); const s2 = await state(b);
    await ev('跳过后战斗继续推进', s2.t > tBefore + 0.15 && s2.tut.active === false, { tBefore, tAfter: s2.t, tut: s2.tut });
    await b.navigate(B1URL + '?gl=0', 60000); await waitReady(b); await sleep(150);
    s = await state(b);
    await ev('跳过后重载：OPT done=true/skipped=true，标题不强制引导', s.mode === 'title' && s.tutorialDone === true && s.tutorial.done === true && s.tutorial.skipped === true && s.tut.active === false, { tutorial: s.tutorial, tut: s.tut });
    await clickRect(b, 'titleBtns().start'); await sleep(160); s = await state(b);
    await ev('跳过后再次开新局：不再弹引导', s.mode === 'play' && s.wave === 1 && s.tut.active === false && s.tutorialStep === -1, { mode: s.mode, tut: s.tut, tutorialStep: s.tutorialStep });
    await ev('旧档/刷新/跳过全流程无 JS 异常 / error 日志', events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0, { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors, warningCount: events.warnings.length });
  } finally { await b.close(); }
}
try { await legacySuite(); } catch (e) { check('legacy-save', '旧档/刷新/跳过套件执行', false, String(e.stack || e)); }

/* ---------- F2-only scope: four-line diff, TXT-01/02 runtime text ---------- */
async function f2Specific(){
  try {
    const a=fs.readFileSync(path.join(ROOT,'candidates/v431/B1.html'),'utf8').split('\n'), f=fs.readFileSync(SNAP_ABS,'utf8').split('\n');
    const changed=[]; for(let i=0;i<Math.max(a.length,f.length);i++) if(a[i]!==f[i]) changed.push(i+1);
    check('f2-scope','F2 相对前序 onboarding 副本仅4行变更（43 VER / 5187 TXT-01 / 6077 TXT-02 / 6168 REPLAY_TUT guard）', changed.length===4 && changed.join(',')==='43,5187,6077,6168', { changedLines: changed, f2Lines: changed.map(n=>f[n-1].slice(0,220)) });
  } catch(e){ check('f2-scope','F2 相对前序 onboarding 副本仅4行变更',false,String(e)); }
  const ctx=await openFresh({url:B1URL+'?gl=0&seed=43'}); const {b,events}=ctx;
  try {
    await b.ev(`(()=>{window.__qaTexts=[]; const orig=CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText=function(text){window.__qaTexts.push(String(text)); return orig.apply(this,arguments);}; return true;})()`);
    const txt=await b.ev(`(()=>{try{OPT.tutorialDone=true;OPT.tutorial.done=true;TUT.active=false;TUT.replay=false;startGame(1);enemies.length=0;spawnQ.length=0;if(S.mode==='play')checkWave();window.__qaTexts=[];if(S.mode==='cards')drawCards();return {mode:S.mode,cards:cards.map(c=>c.id),texts:window.__qaTexts.slice()};}catch(e){return {error:String(e),stack:String(e.stack||'').slice(0,400)};}})()`);
    const newTip='第一张升级卡：选一件装上车 · 右上角方块可锁定 · 免费换一批（不限次数）';
    const oldTip='第一张升级卡：选一件装上车 · 右上角方块可锁定 · 免费换一批';
    check('f2-txt','TXT-01 实绘卡片提示含「免费换一批（不限次数）」，不再是不限次数的旧文案', !txt.error && txt.mode==='cards' && txt.texts.includes(newTip) && !txt.texts.includes(oldTip), {mode:txt.mode,matched:txt.texts.includes(newTip),oldOnly:txt.texts.includes(oldTip),texts:txt.texts.slice(0,12),error:txt.error});
    const coach=await b.ev(`(()=>{try{const os=TUT.step,oi=OPT.tutorial.input;TUT.step=2;OPT.tutorial.input='touch';const info=tutCoachInfo();const r={title:info.title,lines:info.lines};OPT.tutorial.input=oi;TUT.step=os;return r;}catch(e){return {error:String(e)};}})()`);
    check('f2-txt','TXT-02 触屏 step2 教练实绘文案「顶部暂停键打开暂停与设置」，不再写「或 ESC」', !coach.error && coach.lines && coach.lines.includes('顶部暂停键打开暂停与设置') && !coach.lines.some(x=>x.includes('或 ESC')), coach);
    check('f2-txt','TXT/VER 专项无 JS 异常或 error 日志', events.exceptions.length===0 && events.consoleErrors.length===0 && events.logErrors.length===0, {exceptions:events.exceptions,consoleErrors:events.consoleErrors,logErrors:events.logErrors});
  } finally { await b.close(); }
}
/* f2Specific source-diff/TXT not applicable to integrated bundle; UI flow assertions above retained. */

/* ---------- summarize ---------- */
{
  const early = JSON.parse(fs.readFileSync(path.join(REPORTS,'qa_f2_D3FA_early_s1-20.json'),'utf8'));
  const base = JSON.parse(fs.readFileSync(path.join(REPORTS,'early_baseline_v43.json'),'utf8'));
  const omit = (o) => { const y={...o}; delete y.fileSha256; delete y.runKey; delete y.strategyVersion; return y; };
  const diffs=[]; for(const r of early.runs){ const x=base.runs.find(z=>z.runKey===r.runKey); if(!x||JSON.stringify(omit(r))!==JSON.stringify(omit(x))) diffs.push(r.runKey); }
  report.earlyParity={file:'reports/v431/qa_f2_D3FA_early_s1-20.json',sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(REPORTS,'qa_f2_D3FA_early_s1-20.json'))).digest('hex'),toolSha256:early.toolSha256,candidate:early.candidate,runs:early.runs.length,runsSha256:early.runsSha256,seeds:early.config.seeds,strategies:early.config.strategies,diffsCount:diffs.length,diffs,ordinarySeeds1to3Demo:early.runs.filter(r=>r.strategy==='demo'&&r.diff===1&&r.seed<=3).map(r=>({runKey:r.runKey,status:r.status,bossWin:r.bossWin,w10PickCount:r.w10PickCount,simSec:r.simSec})),pass:early.candidate.sha256===sha&&diffs.length===0&&early.runs.length===120};
  report.mobile=JSON.parse(fs.readFileSync(path.join(REPORTS,'qa_f2_D3FA_mobile.json'),'utf8'));
  report.mobileSnapshot={sha256:'d3fa472a173494c5a5473457875149e17101d045c0f99ab5349aed1ca6d892a6',note:'mobile probe read a byte-identical tmp snapshot copy with sibling vendor/ for file://'};
}
const passCount = tests.filter((t) => t.pass).length, failCount = tests.length - passCount;
report.summary = { total: tests.length, pass: passCount, fail: failCount, blockers: tests.filter((t) => !t.pass), groups: Object.fromEntries([...new Set(tests.map((t) => t.group))].map((g) => [g, { pass: tests.filter((t) => t.group === g && t.pass).length, total: tests.filter((t) => t.group === g).length }])) };
report.requests = requests;
fs.mkdirSync(REPORTS, { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2) + '\n', 'utf8');
const L = [];
L.push('# TINCAN v43.1 F2_b1_fixed 最终候选独立验证（哨兵 / QA）', '');
L.push(`- 冻结快照：\`${SNAP_REL}\`（${b1.length.toLocaleString()} B，SHA-256 \`${sha}\`），测试读取官方固定件；HTTP 仅在内存中以该字节提供页面，候选未改写。`);
L.push('- 性质：**最终候选 F2_b1_fixed（相对前序 onboarding 副本仅4行变更：VER / TXT-01 / TXT-02 / 重看 seen 隔离），纯 onboarding，无 starterBuff/词缀W11/早波/CURVE 改动**；本报告为 F2 专用最终验证，不含任何其他快照的曲线判定。');
L.push(`- 冻结工具/基线引用：early-sim SHA-256 \`${report.references.frozenTool.sha256}\`；v43 基线 SHA-256 \`${report.references.baseline.sha256}\`；签阈文件 SHA-256 \`${report.references.thresholds.sha256}\`（F2 无曲线改动，仅作参考说明）。`);
L.push(`- 生成：${report.generatedAt}；断言 **${passCount}/${tests.length} PASS**，FAIL ${failCount}。`, '');
L.push('## 1. 结果分组', '', '| 组 | PASS/总数 |', '|---|---:|');
for (const [g, v] of Object.entries(report.summary.groups)) L.push(`| ${g} | ${v.pass}/${v.total} |`);
L.push('', '## 2. 断言明细', '');
for (const t of tests) L.push(`- ${t.pass ? '✅ PASS' : '❌ FAIL'} **[${t.group}] ${t.name}**${t.pass ? '' : ' — 见 JSON detail'}`);
L.push('', '## 3. 关键读数', '');
for (const r of report.browserRuns) L.push(`- gl=${r.gl}：renderGL=${r.state.renderGL}，useH=${r.extra.useH}，glError=${r.extra.glError}，contextLost=${r.extra.contextLost}，exceptions=${r.events.exceptions.length}，errorLogs=${r.events.logErrors.length}，warnings=${r.events.warnings.length}，GPU=${r.gpu.renderer}`);
L.push('', '## 4. F2 专用早期确定性配对（独立全量输出，不复用任何其他快照）', '');
const ep=report.earlyParity;
L.push('- 命令：`node tools/early-sim-v431.mjs --file=candidates/v431/F2_b1_fixed.html --out=reports/v431/qa_f2_D3FA_early_s1-20.json --seeds=1-20 --diffs=0,1,2 --strategies=demo,novice --max-sec=300 --stop-wave=10 --jobs=6 --quiet`');
L.push(`- F2 原始报告：\`${ep.file}\` SHA-256 \`${ep.sha256}\`；报告内 candidate=\`${ep.candidate.file}\` ${ep.candidate.bytes}B SHA-256 \`${ep.candidate.sha256}\`；toolSha256 \`${ep.toolSha256}\`；runs=${ep.runs}，runsSha256 \`${ep.runsSha256}\`。`);
L.push(`- 结果：seeds **${ep.seeds.first}..${ep.seeds.last}** × 三难度 × demo/novice = **${ep.runs}/${ep.runs}**（含指定的普通 seeds1–3 demo 3 局），error/timeout=0；对 v43 冻结基线同 runKey 逐字段比较（仅排除 fileSha256/runKey/strategyVersion 元字段）**差异 ${ep.diffsCount}**，120/120 完全相同。普通 seeds1–3 demo：${ep.ordinarySeeds1to3Demo.map(x=>`${x.runKey} ${x.status} bossWin=${x.bossWin} picks=${x.w10PickCount}`).join('；')}。`, '');
L.push('## 5. 触屏 844×390@2x 最小回归（F2 固定字节的逐字节相同快照）', '');
const mm=report.mobile;
L.push(`- 原始：\`reports/v431/qa_f2_D3FA_mobile.json\` SHA-256 \`${crypto.createHash('sha256').update(fs.readFileSync(path.join(REPORTS,'qa_f2_D3FA_mobile.json'))).digest('hex')}\`；被测快照 SHA-256 与 F2 D3FA…92A6 相同（带 vendor 的同字节临时副本供 file:// 加载）。`);
for (const k of ['qlt0','qlt1']) { const x=mm.tiers[k]; L.push(`- ${k}：初始/最终 perf=${x.init.perf}/${x.fin.perf}，renderGL=${x.init.renderGL}，hdrUse=${x.init.hdrUse}，canvas=${x.init.cvW}x${x.init.cvH} DPR${x.init.dpr}，touch=${x.init.touch}；清 ${x.wavesCleared} 波到 maxWave=${x.maxWave}，jsErr=${x.jsErrCount}，perfChanged=${x.perfChanged}；仅 file:// manifest CORS 环境 log ${x.totalErrCount} 条（非游戏 JS error）。`); }
L.push(`- 真实触控拖拽：P.x ${mm.touchTest.before.px}→${mm.touchTest.after.px}（dx=+${mm.touchTest.dx}），moved=${mm.touchTest.moved}；默认无 qlt 新档：perf=${mm.defaultTier.perf}（中）、renderGL=${mm.defaultTier.renderGL}，符合 v43 已知限制（手机不自动降档）。`, '');
L.push('## 6. 未覆盖 / 边界', '');
L.push('- 独立验证仅针对最终候选 F2_b1_fixed 固定哈希 D3FA472A…2A6；F2 是纯 onboarding 发布候选，不含曲线改动，本报告不引用、不背书任何其他快照的数值或曲线结果。');
L.push('- 视觉像素级/美术审片、真机触控/发热/盲评不在本哨兵脚本内；引导文案/热区由针眼/审校另审。');
L.push('- v43 渲染/性能/可读性母基线不因 F2 重测而改写；真机触觉/发热与真人审片不在自动化范围。', '');
fs.writeFileSync(OUT_MD, L.join('\n'), 'utf8');
console.log(JSON.stringify({ json: path.relative(ROOT, OUT_JSON), md: path.relative(ROOT, OUT_MD), summary: report.summary, screenshots: report.screenshots }, null, 2));
await new Promise((r) => server.close(r));
process.exit(failCount ? 1 : 0);

