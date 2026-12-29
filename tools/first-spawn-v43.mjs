#!/usr/bin/env node
/* first-spawn-v43.mjs — P1b-2 Gate2：预热后首次出怪是否出现 >16ms 卡帧
 *
 * 做法（无 ff、真实实时帧）：
 *   A) 首次加载：index.v43.html?auto=1&wave=7&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge
 *      从 document-start 用 rAF 包装器记录每帧 dt 与游戏状态（enemies/spawnQ/GL.tanks/缓存数量）；
 *      取「预热后」窗口 = 首帧后 0.35s 起 到 首次出怪（enemies 首次 >0）+1.0s，统计最大帧间隔与 >16.7ms 帧数。
 *   B) 预热后重开一局：页面早已加载/预热（4s），调用 startGame(7) 重开 → 同样记录"重开后 0.30s 起 → 首次出怪 +1.0s"窗口。
 *      （重开瞬间本身的地图/贴图重建帧单独列出、不计入出怪卡帧窗口）
 * 输出：reports/v43_p1b_gate2_firstspawn.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep } from './cdp-lite.mjs';

const ROOT = process.cwd();
const URL_PARAMS = 'auto=1&wave=7&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge';
const OUT = path.resolve(ROOT, process.env.FS_OUT || 'reports/v43_p1b_gate2_firstspawn.json');
const W = 2560, H = 1600;

const PROBE = `(() => {
  const F = window.__FS__ = { frames: [], marks: [] };
  const origRaf = window.requestAnimationFrame.bind(window);
  let last = 0;
  window.requestAnimationFrame = function(cb) {
    return origRaf(function(t) {
      const dt = last ? (t - last) : 0; last = t;
      let st = null;
      try {
        if (typeof S !== 'undefined' && S) {
          st = { mode: S.mode, t: +(+S.t).toFixed(2), enemies: enemies.length, spawnQ: spawnQ.length,
                 tanks: (typeof GL !== 'undefined' && GL && GL.tanks) ? GL.tanks.size : 0,
                 geoT: (typeof GL !== 'undefined' && GL && GL.tankGeo) ? Object.keys(GL.tankGeo).length : 0,
                 matC: (typeof GL !== 'undefined' && GL && GL.tankMatCache) ? Object.keys(GL.tankMatCache).length : 0,
                 tex: (typeof GL !== 'undefined' && GL && GL.renderer) ? GL.renderer.info.memory.textures : 0,
                 geo: (typeof GL !== 'undefined' && GL && GL.renderer) ? GL.renderer.info.memory.geometries : 0,
                 prog: (typeof GL !== 'undefined' && GL && GL.renderer && GL.renderer.info.programs) ? GL.renderer.info.programs.length : 0 };
        }
      } catch (e) {}
      F.frames.push({ t: +t.toFixed(2), dt: +dt.toFixed(3), st: st });
      try { cb(t); } catch (e) { F.err = String(e); }
    });
  };
  window.__FS_MARK__ = function(label) { F.marks.push({ label: label, t: performance.now(), idx: F.frames.length }); return F.frames.length; };
})();`;

function stats(frames) {
  const d = frames.map((f) => f.dt).filter((x) => x > 0);
  if (!d.length) return null;
  const sorted = d.slice().sort((a, b) => a - b);
  const sum = d.reduce((a, b) => a + b, 0);
  const worstN = Math.max(1, Math.ceil(d.length * 0.01));
  const worst = sorted.slice(d.length - worstN).reduce((a, b) => a + b, 0) / worstN;
  return { frames: d.length, avgMs: +(sum / d.length).toFixed(3), avgFps: +(1000 / (sum / d.length)).toFixed(2), p99Ms: +sorted[Math.floor((d.length - 1) * 0.99)].toFixed(3),
    maxMs: +sorted[d.length - 1].toFixed(3), onePctLowFps: +(1000 / worst).toFixed(1), over16_7: d.filter((x) => x > 16.7).length, over8_4: d.filter((x) => x > 8.4).length };
}

function phase(frames, fromIdx, label) {
  const seg = frames.slice(fromIdx);
  if (!seg.length) return null;
  // 首次出怪：enemies.length 首次 > 0
  let first = seg.findIndex((f) => f.st && f.st.enemies > 0);
  if (first < 0) first = seg.length - 1;
  const spawnT = seg[first].t;
  const win = seg.filter((f) => f.t >= seg[0].t + 300 && f.t <= spawnT + 1000);
  const before = seg.filter((f) => f.t >= spawnT - 300 && f.t <= spawnT);
  const after = seg.filter((f) => f.t > spawnT && f.t <= spawnT + 700);
  const top = win.slice().sort((a, b) => b.dt - a.dt).slice(0, 6).map((f) => ({ t: f.t, dt: f.dt, enemies: f.st && f.st.enemies, spawnQ: f.st && f.st.spawnQ }));
  const impact = seg.filter((f) => f.t >= spawnT - 150 && f.t <= spawnT + 400);
  return { label, window: { from: +(seg[0].t + 300).toFixed(1), to: +(spawnT + 1000).toFixed(1) }, firstSpawnFrame: first, spawnT: +spawnT.toFixed(2),
    spawnFrameDt: +seg[first].dt.toFixed(3), windowStats: stats(win), beforeSpawn300msMaxMs: before.length ? Math.max(...before.map((f) => f.dt)) : null,
    afterSpawn700msMaxMs: after.length ? Math.max(...after.map((f) => f.dt)) : null, spawnImpactWindowMaxMs: impact.length ? Math.max(...impact.map((f) => f.dt)) : null,
    spawnImpactOver16_7: impact.filter((f) => f.dt > 16.7).length, top6Slowest: top,
    slowFramesOver8_4: win.filter((f) => f.dt > 8.4).map((f) => ({ t: f.t, dt: f.dt, gameT: f.st && f.st.t, enemies: f.st && f.st.enemies, spawnQ: f.st && f.st.spawnQ, geo: f.st && f.st.geo, tex: f.st && f.st.tex, prog: f.st && f.st.prog })),
    firstFrames: seg.slice(0, 8).map((f) => ({ t: f.t, dt: f.dt, gameT: f.st && f.st.t })), stateAtEnd: seg[seg.length - 1] && seg[seg.length - 1].st,
    stateAtSpawn: seg[first].st, stateAtWindowEnd: win[win.length - 1] && win[win.length - 1].st };
}

async function main() {
  const browser = await launchBrowser({ width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
    await browser.send('Page.enable');
    await browser.send('Runtime.enable');
    const fileHref = pathToFileURL(path.resolve(ROOT, process.env.FS_PAGE || 'index.v43.html')).href;
    const url = fileHref + '?' + URL_PARAMS + '&_=' + Date.now();
    const t0 = Date.now();
    await browser.navigate(url, 60000);
    // 等就绪
    let ready = false;
    for (let i = 0; i < 120; i++) {
      ready = await browser.ev(`(() => { try { return typeof S !== 'undefined' && !!S && !!S.mode && !!window.__FS__; } catch(e){ return false; } })()`);
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw new Error('页面未就绪');
    await sleep(4200); // 覆盖首帧 + 预热 + 首次出怪（~0.9s）+ 1s
    // 预热后重开一局
    const markIdx0 = await browser.ev(`window.__FS_MARK__('restart')`);
    await browser.ev(`(() => { try { startGame(7); return { ok:true, mode:S.mode, wave:S.wave }; } catch(e){ return { ok:false, err:String(e) }; } })()`);
    await sleep(3200);
    const data = await browser.ev(`(() => { try { return { frames: window.__FS__.frames, marks: window.__FS__.marks, err: window.__FS__.err || null, gpu: (function(){ const c=document.createElement('canvas'); const gl=c.getContext('webgl2')||c.getContext('webgl'); if(!gl) return null; const e=gl.getExtension('WEBGL_debug_renderer_info'); return { renderer: e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null }; })() }; } catch(e){ return { error:String(e) }; } })()`);
    const frames = data.frames || [];
    const restartIdx = data.marks && data.marks[0] ? data.marks[0].idx : markIdx0;
    const restartT = data.marks && data.marks[0] ? data.marks[0].t : null;
    // 重启标记按帧 t 定位（rAF timestamp 与 performance.now 同源）
    let restartFrameIdx = frames.findIndex((f) => f.t >= restartT);
    if (restartFrameIdx < 0) restartFrameIdx = restartIdx;
    const A = phase(frames, 0, 'A_first_load');
    const B = phase(frames, restartFrameIdx, 'B_after_warm_restart');
    const restartDt = frames.filter((f) => f.t >= restartT - 20 && f.t <= restartT + 300).map((f) => ({ t: f.t, dt: f.dt }));
    const doc = {
      schema: 'tincan-firstspawn-v1', generatedAt: new Date().toISOString(), url, gpuUa: data.gpu, framesTotal: frames.length,
      method: 'rAF timestamp dt from document-start; window = [phaseStart+300ms, firstSpawn+1000ms]; firstSpawn = first frame with enemies.length>0; 240Hz vsync slot ~4.17ms',
      phases: { A, B }, restartFrames: restartDt, errors: data.err || null,
      verdict: {
        A_postwarmup_window_maxMs: A && A.windowStats ? A.windowStats.maxMs : null, A_over16_7: A && A.windowStats ? A.windowStats.over16_7 : null,
        A_spawnImpactWindowMaxMs: A ? A.spawnImpactWindowMaxMs : null, A_spawnImpactOver16_7: A ? A.spawnImpactOver16_7 : null,
        A_spawnFrameDt: A ? A.spawnFrameDt : null, A_afterSpawn700msMaxMs: A ? A.afterSpawn700msMaxMs : null,
        B_after_restart_maxMs: B && B.windowStats ? B.windowStats.maxMs : null, B_over16_7: B && B.windowStats ? B.windowStats.over16_7 : null,
        pass_afterWarm_restart_firstSpawn: !!(B && B.windowStats && B.windowStats.over16_7 === 0),
        pass_firstLoad_spawnImpact: !!(A && A.spawnImpactOver16_7 === 0),
        note: '首载会话预热阶段（出怪前）有 >16.7ms 的编译/上传长帧，单列于 A.slowFramesOver8_4；出怪冲击窗口 = [spawnT-150ms, spawnT+400ms]',
      },
    };
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(doc, null, 2), 'utf8');
    console.log('wrote ' + OUT + '  elapsed=' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
    for (const P of [A, B]) {
      if (!P) continue;
      console.log(P.label, 'spawnT', P.spawnT, 'spawnFrameDt', P.spawnFrameDt, 'window', JSON.stringify(P.windowStats), 'before300Max', P.beforeSpawn300msMaxMs, 'after700Max', P.afterSpawn700msMaxMs);
      console.log('  top6Slowest', JSON.stringify(P.top6Slowest));
      console.log('  stateAtSpawn', JSON.stringify(P.stateAtSpawn));
    }
    console.log('restartFrames', JSON.stringify(restartDt.slice(0, 8)));
    console.log('verdict', JSON.stringify(doc.verdict));
  } finally { await browser.close(); }
}
main().catch((e) => { console.error('ERROR: ' + (e && e.stack || e)); process.exit(1); });
