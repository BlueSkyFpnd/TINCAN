#!/usr/bin/env node
/* p2-mobile-v43.mjs — P2 ③ 手机兼容抽查：844×390 @2x 触屏视口，qlt=0 / qlt=1 各 demo 自动打 3 波 + 手动触控拖拽验证。
 * 记录：崩溃/JS 报错、波次推进、默认档位、是否自动降档、触控是否可操作、运行帧率粗测。输出 reports/v43_p2_mobile.json */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const FILE = A.file || 'tmp/gate6_base/index.v43.html';
const OUT = path.resolve(ROOT, A.out || 'reports/v43_p2_mobile.json');
const GD = path.join(ROOT, 'shots/v431_qa/b1_F264_mobile'); fs.mkdirSync(GD, { recursive: true });
const fileHref = pathToFileURL(path.resolve(ROOT, FILE)).href;
const VW = 844, VH = 390, DPR = 2;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

async function setMobile(b) {
  await b.send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: DPR, mobile: true, screenWidth: VW, screenHeight: VH, positionX: 0, positionY: 0 });
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await b.send('Emulation.setUserAgentOverride', { userAgent: UA, platform: 'iPhone' });
}
async function touch(b, type, x, y, id = 1) {
  await b.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id, radiusX: 8, radiusY: 8, force: 1 }], modifiers: 0 });
}

const out = { schema: 'tincan-p2-mobile-v1', generatedAt: new Date().toISOString(), file: FILE, viewport: { width: VW, height: VH, dpr: DPR, mobile: true, touch: true, ua: 'iPhone Safari 17 (emulated)' }, tiers: {}, touchTest: null, defaultTier: null };

for (const tier of [0, 1]) {
  const b = await launchBrowser({ headed: false, width: VW, height: VH, dsf: DPR });
  const errs = [];
  try {
    await setMobile(b);
    await b.send('Runtime.enable'); await b.send('Log.enable');
    b.on('Runtime.exceptionThrown', (p) => errs.push({ kind: 'js-exception', text: String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').slice(0, 240) }));
    b.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errs.push({ kind: 'console.error', text: (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 240) }); });
    b.on('Log.entryAdded', (p) => { if (p.entry && p.entry.level === 'error') errs.push({ kind: 'browser-log', text: String(p.entry.text || '').slice(0, 240) }); });
    const url = fileHref + `?demo=1&wave=1&qlt=${tier}&gl=1&zoom=1.4&tilt=33&yaw=0`;
    await b.navigate(url, 60000);
    let ready = false;
    for (let i = 0; i < 120; i++) { ready = await b.ev(`(() => { try { return typeof S !== 'undefined' && !!S && !!S.mode; } catch (e) { return false; } })()`); if (ready) break; await sleep(100); }
    await sleep(500);
    const init = await b.ev(`(() => { try {
      const gl = GL && GL.renderer ? GL.renderer.getContext() : null;
      return { innerW: innerWidth, innerH: innerHeight, dpr: devicePixelRatio, screenW: screen.width, screenH: screen.height, cvW: cv.width, cvH: cv.height, touch: ('ontouchstart' in window), maxTouchPoints: navigator.maxTouchPoints || 0, uaMobile: /Mobile/.test(navigator.userAgent),
        perf: OPT.perf | 0, renderGL: RENDER_GL, hdrUse: !!(GL && GL.hdr && (OPT.perf | 0) >= 1 && GL.hdr.enabled && !GL.hdr.forcedOff), fx: !!(GL && GL.fx && GL.fx.enabled), mode: S.mode, wave: S.wave, tutorial: !OPT.tutorialDone, canvasStyle: cv.style.cssText.slice(0, 120) };
    } catch (e) { return { error: String(e) }; } })()`);
    const samples = []; let maxWave = 1, seenModes = new Set([init.mode]), modeChanges = 0, lastMode = init.mode; const t0 = Date.now(); let shotSaved = false;
    while (Date.now() - t0 < 120000) {
      const s = await b.ev(`(() => { try { return { t: +S.t.toFixed(2), mode: S.mode, wave: S.wave, kills: S.kills || 0, score: S.score || 0, enemies: enemies.length, bullets: bullets.length, perf: OPT.perf | 0, renderGL: RENDER_GL }; } catch (e) { return { error: String(e) }; } })()`);
      if (s && !s.error) {
        if (s.mode !== lastMode) { modeChanges++; lastMode = s.mode; seenModes.add(s.mode); }
        if (s.wave > maxWave) maxWave = s.wave;
        if (samples.length % 3 === 0) samples.push({ at: Date.now() - t0, ...s });
        if (!shotSaved && s.mode === 'play' && samples.length >= 6) { shotSaved = true; try { const sh = await b.send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync(path.join(GD, `mobile_qlt${tier}_play.png`), Buffer.from(sh.data, 'base64')); } catch (e) {} }
        if (maxWave >= 4) break;
      }
      await sleep(1000);
    }
    const fin = await b.ev(`(() => { try { return { t: +S.t.toFixed(2), mode: S.mode, wave: S.wave, kills: S.kills || 0, score: S.score || 0, perf: OPT.perf | 0, renderGL: RENDER_GL, mem: (GL && GL.renderer) ? GL.renderer.info.memory : null }; } catch (e) { return { error: String(e) }; } })()`);
    // rough fps from S.t progression over a 3s window during play if still playing
    let fpsRough = null; try { const a = await b.ev('({t:S.t, now: performance.now()})'); await sleep(2000); const c = await b.ev('({t:S.t, now: performance.now()})'); if (c.now > a.now && c.t > a.t) fpsRough = +(((c.now - a.now) / 1000) / (c.t - a.t)).toFixed(1); } catch (e) {}
    const errCount = errs.filter((e) => e.kind === 'js-exception' || e.kind === 'console.error').length;
    out.tiers[`qlt${tier}`] = { url, init, maxWave, wavesCleared: Math.max(0, maxWave - 1), reachedWave4Plus: maxWave >= 4, seenModes: [...seenModes], modeChanges, samples, fin, fpsRough, errors: errs.slice(0, 12), jsErrCount: errCount, totalErrCount: errs.length, durationMs: Date.now() - t0, perfChanged: init.perf !== fin.perf };
    console.log(`mobile qlt${tier}: init perf=${init.perf} mode=${init.mode} cv=${init.cvW}x${init.cvH} dpr=${init.dpr} touch=${init.touch} | maxWave=${maxWave} modes=${[...seenModes].join(',')} perfEnd=${fin.perf} perfChanged=${init.perf !== fin.perf} jsErr=${errCount} dur=${((Date.now() - t0) / 1000).toFixed(1)}s fps~${fpsRough}`);
  } finally { await b.close(); }
}

// ---- 触控可操作性（手动 qlt=0，auto 模式）----
{
  const b = await launchBrowser({ headed: false, width: VW, height: VH, dsf: DPR });
  try {
    await setMobile(b);
    await b.navigate(fileHref + '?auto=1&wave=7&qlt=0&gl=1&zoom=1.4&tilt=33&yaw=0', 60000);
    for (let i = 0; i < 100; i++) { const ok = await b.ev(`(() => { try { return typeof S !== 'undefined' && !!S && S.mode === 'play'; } catch (e) { return false; } })()`); if (ok) break; await sleep(100); }
    await sleep(800);
    const before = await b.ev(`(() => { try { return { px: +P.x.toFixed(1), py: +P.y.toFixed(1), ang: +(P.tang||0).toFixed(2), bullets: bullets.length, score: S.score || 0, keys: Object.keys(keys||{}).filter(k=>keys[k]).length, sticks: !!OPT.sticks, px0: +P.x.toFixed(1) }; } catch (e) { return { error: String(e) }; } })()`);
    // 左半屏拖拽（虚拟摇杆）
    await touch(b, 'touchStart', 150, 300, 1); await sleep(80);
    for (let k = 1; k <= 6; k++) { await touch(b, 'touchMove', 150 + k * 14, 300, 1); await sleep(50); }
    await sleep(600);
    const during = await b.ev(`(() => { try { return { px: +P.x.toFixed(1), py: +P.y.toFixed(1), ang: +(P.tang||0).toFixed(2), bullets: bullets.length, score: S.score || 0 }; } catch (e) { return { error: String(e) }; } })()`);
    await touch(b, 'touchEnd', 234, 300, 1); await sleep(200);
    // 右侧点按（开火/按钮区）— 只记录是否有点击响应（子弹数/分数）
    await touch(b, 'touchStart', 700, 320, 2); await sleep(60); await touch(b, 'touchEnd', 700, 320, 2); await sleep(400);
    const after = await b.ev(`(() => { try { return { px: +P.x.toFixed(1), py: +P.y.toFixed(1), bullets: bullets.length, score: S.score || 0, mode: S.mode }; } catch (e) { return { error: String(e) }; } })()`);
    out.touchTest = { before, during, after, dx: +(during.px - before.px).toFixed(1), dy: +(during.py - before.py).toFixed(1), moved: Math.hypot(during.px - before.px, during.py - before.py) > 8 };
    console.log('touch test: before', JSON.stringify(before), 'during', JSON.stringify(during), 'dx', out.touchTest.dx, 'dy', out.touchTest.dy, 'moved', out.touchTest.moved);
  } finally { await b.close(); }
}

// ---- 默认档位（无 qlt 参数、全新 profile）----
{
  const b = await launchBrowser({ headed: false, width: VW, height: VH, dsf: DPR });
  try {
    await setMobile(b);
    await b.navigate(fileHref + '?auto=1&wave=7', 60000);
    for (let i = 0; i < 100; i++) { const ok = await b.ev(`(() => { try { return typeof S !== 'undefined' && !!S && S.mode === 'play'; } catch (e) { return false; } })()`); if (ok) break; await sleep(100); }
    await sleep(600);
    out.defaultTier = await b.ev(`(() => { try { return { perf: OPT.perf | 0, renderGL: RENDER_GL, hdrUse: !!(GL && GL.hdr && (OPT.perf | 0) >= 1 && GL.hdr.enabled && !GL.hdr.forcedOff), saved: localStorage.getItem('tincan.opt') }; } catch (e) { return { error: String(e) }; } })()`);
    console.log('default tier (no qlt, fresh profile):', JSON.stringify(out.defaultTier));
  } finally { await b.close(); }
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log('wrote', OUT);

