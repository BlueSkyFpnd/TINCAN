#!/usr/bin/env node
/* perf-v43.mjs — TINCAN 硬件 GPU 实测链路（rAF 帧时间 + renderer.info）
 *
 * 做什么
 *   1) 启动带硬件 GPU 的 Chrome（默认 headless=new + --enable-gpu + --use-angle=d3d11），
 *      在 2560×1600 视口（CDP Emulation 固定，DPR=1）下打开页面；
 *   2) 用 WEBGL_debug_renderer_info 读出真实渲染器串并强校验（SwiftShader/软件光栅直接报错，
 *      除非显式 --allow-software；不会把软件数字当硬件基线）；
 *   3) 以 rAF 回调时间戳测帧间隔：平均 FPS、1% low FPS/帧时间、p50/p99/p99.9、长帧计数；
 *      同时测回调内主线程耗时 workMs；
 *   4) 每帧 renderer.info（autoReset=false 后整帧累计：阴影 + 反射 RT + bloom + 主 pass + 2D 叠加）
 *      记录 calls / triangles 的均值/中位/最大；
 *   5) 采样窗口 500ms 粒度记录 mode/wave/enemies/bullets 时间线，保证测的是什么场景可追溯。
 *
 * 两种采样模式
 *   --mode=fixed（默认，稳定基准）：URL ?auto=1&wave=W&qlt=Q&yaw=..&tilt=..&gl=G
 *        加载后由探针：hurtPlayer=no-op（idle 玩家不中途死亡）→ 同步快进 ff 帧 update(1/60)
 *        → update=no-op 冻结逻辑（保留 draw() 渲染全部内容）→ 预热 warm 秒 → 采样 sec 秒。
 *        场景内容在快进结束后固定，适合 v42↔v43 回归 A/B。
 *   --mode=live（真实对局）：URL ?demo=1&wave=W...，demo AI 实时游玩（自动选卡/续关），
 *        不冻结、不快进；采样 sec 秒（可 --no-demo 改为 auto=1 挂机）。
 *   --mode=native：直接把 --url=... 交给浏览器，仅装探针采样。
 *
 * 用法示例
 *   node tools/perf-v43.mjs --file=index.v42.html --wave=25 --ff=900 --qlt=2 --yaw=40 --sec=10
 *   node tools/perf-v43.mjs --file=index.v42.html --wave=25 --qlt=1 --out=reports/runs/w25_q1.json --raw
 *   node tools/perf-v43.mjs --file=index.v42.html --mode=live --wave=25 --qlt=2 --sec=90 --out=reports/live.json
 *   node tools/perf-v43.mjs --file=index.v42.html --matrix=baseline --sec=10 --out=reports/v43_baseline_runs.json
 *   常用参数：--gl=1|0 --tilt=33 --warm=3 --seed=1|0 --width=2560 --height=1600 --headed
 *             --allow-software --no-freeze --repeat=N --qlt-list=2,1,0 --scenes=wave07,wave25
 *
 * 固定场景矩阵（--matrix=baseline）
 *   wave07 ff=420 / wave10 ff=420 / wave12(泥沼) ff=600 / wave20 ff=480 / wave25 ff=900 / wave30 ff=600
 *   × qlt 2(高)/1(中)/0(低)；另有 garage（S.mode='garage'）与两条 ?gl=0 2D 对照。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, perfProbeSource, GPU_PROBE_EXPR, classifyGpu, sleep } from './cdp-lite.mjs';

const ROOT = process.cwd();

/* ---------------- CLI ---------------- */
function parseArgs(argv) {
  const o = { _: [] };
  for (const a of argv) {
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const s = a.slice(2);
    const i = s.indexOf('=');
    if (i >= 0) o[s.slice(0, i)] = s.slice(i + 1);
    else o[s] = true;
  }
  return o;
}
const A = parseArgs(process.argv.slice(2));
const num = (v, d) => (v === undefined || v === null || v === '' || isNaN(+v)) ? d : +v;
const bool = (v, d) => (v === undefined ? d : !!v);

const BASE = {
  file: A.file || 'index.v43.html',
  mode: String(A.mode || (A.url ? 'native' : 'fixed')),
  wave: num(A.wave, 25),
  ff: num(A.ff, 600),
  qlt: num(A.qlt, 2),
  yaw: A.yaw !== undefined ? num(A.yaw, 40) : 40,
  tilt: A.tilt !== undefined ? num(A.tilt, 33) : null,
  gl: A.gl !== undefined ? num(A.gl, 1) : 1,
  art: A.art !== undefined ? String(A.art) : null,
  zoom: A.zoom !== undefined ? num(A.zoom, null) : null,
  sec: num(A.sec, 10),
  warm: num(A.warm, 3),
  seed: bool(A['no-seed'], false) ? 0 : num(A.seed, 1),
  width: num(A.width, 2560),
  height: num(A.height, 1600),
  dpr: num(A.dpr, 1),
  extraArgs: A['extra-args'] ? String(A['extra-args']).split(/\s+/).filter(Boolean) : [],
  headed: !!(A.headed === true || A.headed === '1'),
  allowSoftware: !!(A['allow-software'] === true || A['allow-software'] === '1'),
  freeze: !(A['no-freeze'] === true || A['no-freeze'] === '1'),
  demo: !(A['no-demo'] === true || A['no-demo'] === '1'),
  raw: !!(A.raw === true || A.raw === '1'),
  scene: A.scene || null,
  label: A.label || null,
  url: A.url || null,
};

/* 固定场景清单：v42 基线 与 后续 v43 对比共用（见 reports/v43_baseline.md） */
export const MATRIX_SCENES = [
  { key: 'wave07', name: '常规 wave7（熔炉）', wave: 7, ff: 420 },
  { key: 'wave10', name: 'BOSS wave10（熔炉）', wave: 10, ff: 420 },
  { key: 'wave12', name: '泥沼主题 wave12', wave: 12, ff: 600 },
  { key: 'wave20', name: 'BOSS wave20（废墟）', wave: 20, ff: 480 },
  { key: 'wave25', name: '常规 wave25（砂岩）', wave: 25, ff: 900 },
  { key: 'wave30', name: 'BOSS wave30（荒野）', wave: 30, ff: 600 },
  { key: 'garage', name: '车库 garage', wave: 7, ff: 0, scene: 'garage' },
];
export const MATRIX_EXTRAS = [
  { key: 'wave07_2d', name: '2D 回退 wave7', wave: 7, ff: 420, qlt: 2, gl: 0 },
  { key: 'wave25_2d', name: '2D 回退 wave25', wave: 25, ff: 900, qlt: 2, gl: 0 },
];
/* GPU 压力对照：不是目标分辨率，只是把 DPR 提到 2（画布 5120×3200）暴露各档位 GPU 开销差 */
export const MATRIX_STRESS = [
  { key: 'wave25_2x', name: '压力对照 wave25 DPR2（5120×3200）', wave: 25, ff: 900, qlt: 2 },
  { key: 'wave25_2x', name: '压力对照 wave25 DPR2（5120×3200）', wave: 25, ff: 900, qlt: 1 },
  { key: 'wave25_2x', name: '压力对照 wave25 DPR2（5120×3200）', wave: 25, ff: 900, qlt: 0 },
];

/* ---------------- 统计 ---------------- */
function quantile(sorted, q) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return +(sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)).toFixed(4);
}
const r2 = (x) => (x == null || !isFinite(x)) ? null : +x.toFixed(2);
const r3 = (x) => (x == null || !isFinite(x)) ? null : +x.toFixed(3);

function summarize(frames) {
  const dts = frames.map((f) => f.dt).filter((x) => x > 0).sort((a, b) => a - b);
  const n = dts.length;
  const out = { frames: n, durationSec: null };
  if (!n) return out;
  const sum = dts.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const pct = (q) => quantile(dts, q);
  const worstN = Math.max(1, Math.ceil(n * 0.01));
  const worstMean = dts.slice(n - worstN).reduce((a, b) => a + b, 0) / worstN;
  Object.assign(out, {
    durationSec: r3(sum / 1000),
    frames: n,
    avgFrameMs: r3(mean),
    avgFps: r2(1000 / mean),
    onePctLowFrames: worstN,
    onePctLowFrameMs: r3(worstMean),
    onePctLowFps: r2(1000 / worstMean),
    p50Ms: pct(0.5), p90Ms: pct(0.9), p95Ms: pct(0.95), p99Ms: pct(0.99), p999Ms: pct(0.999),
    minMs: r3(dts[0]), maxMs: r3(dts[n - 1]),
    within_4_5ms_pct: r2(100 * dts.filter((x) => x <= 4.5).length / n),
    within_8_4ms_pct: r2(100 * dts.filter((x) => x <= 8.4).length / n),
    within_16_7ms_pct: r2(100 * dts.filter((x) => x <= 16.7).length / n),
    over16_7ms: dts.filter((x) => x > 16.7).length,
    over33_4ms: dts.filter((x) => x > 33.4).length,
  });
  // 主线程回调耗时（update+draw 同步执行部分，不是 GPU 时间）
  const work = frames.map((f) => f.work).filter((x) => x != null).sort((a, b) => a - b);
  if (work.length) {
    const wm = work.reduce((a, b) => a + b, 0) / work.length;
    out.workMs = { mean: r3(wm), p50: pct(0.5) === null ? null : quantile(work, 0.5), p99: quantile(work, 0.99), max: r3(work[work.length - 1]) };
  }
  // 每帧 renderer.info（整帧累计）
  const calls = frames.map((f) => f.calls).filter((x) => x != null).sort((a, b) => a - b);
  const tris = frames.map((f) => f.triangles).filter((x) => x != null).sort((a, b) => a - b);
  const pts = frames.map((f) => f.points).filter((x) => x != null);
  const lines = frames.map((f) => f.lines).filter((x) => x != null);
  if (calls.length) {
    const cm = calls.reduce((a, b) => a + b, 0) / calls.length;
    const tm = tris.reduce((a, b) => a + b, 0) / tris.length;
    out.draw = {
      infoFrames: calls.length,
      callsMean: r2(cm), callsMedian: quantile(calls, 0.5), callsMax: calls[calls.length - 1], callsMin: calls[0],
      trianglesMean: Math.round(tm), trianglesMedian: Math.round(quantile(tris, 0.5)), trianglesMax: tris[tris.length - 1], trianglesMin: tris[0],
      pointsMean: pts.length ? r2(pts.reduce((a, b) => a + b, 0) / pts.length) : null,
      linesMean: lines.length ? r2(lines.reduce((a, b) => a + b, 0) / lines.length) : null,
    };
  } else out.draw = null;
  return out;
}

function timelineSummary(tl, totalMs) {
  if (!tl || !tl.length) return null;
  const modes = {};
  for (const x of tl) modes[x.mode] = (modes[x.mode] || 0) + 1;
  const modePct = {};
  for (const k in modes) modePct[k] = r2(100 * modes[k] / tl.length);
  const waves = [];
  let lastW = null;
  for (const x of tl) if (x.wave !== lastW) { waves.push(x.wave); lastW = x.wave; }
  const maxEnemies = Math.max(...tl.map((x) => x.enemies || 0));
  const maxBullets = Math.max(...tl.map((x) => x.bullets || 0));
  const avgEnemies = r2(tl.reduce((a, x) => a + (x.enemies || 0), 0) / tl.length);
  return { samples: tl.length, modePct, wavesSeen: waves, maxEnemies, avgEnemies, maxBullets };
}

/* ---------------- 单次运行 ---------------- */
async function runOnce(cfg) {
  const tStart = Date.now();
  const browser = await launchBrowser({ headed: cfg.headed, width: cfg.width, height: cfg.height, dsf: 1, extraArgs: cfg.extraArgs || [] });
  const notes = [];
  try {
    await browser.setViewport(cfg.width, cfg.height, cfg.dpr || 1);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: perfProbeSource(cfg.seed || 0) });

    const fileHref = pathToFileURL(path.resolve(ROOT, cfg.file)).href;
    let url;
    let urlParams = {};
    if (cfg.mode === 'native' && cfg.url) {
      url = cfg.url.startsWith('http') || cfg.url.startsWith('file:') ? cfg.url : fileHref + (cfg.url.startsWith('?') ? '' : '?') + cfg.url;
    } else if (cfg.mode === 'live') {
      urlParams = { ...(cfg.demo ? { demo: 1 } : { auto: 1 }), wave: cfg.wave, qlt: cfg.qlt, gl: cfg.gl };
      if (cfg.yaw !== null) urlParams.yaw = cfg.yaw;
      if (cfg.tilt !== null) urlParams.tilt = cfg.tilt;
      if (cfg.zoom !== null) urlParams.zoom = cfg.zoom;
      if (cfg.art !== null) urlParams.art = cfg.art;
      const qs = Object.entries(urlParams).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      url = fileHref + '?' + qs;
    } else {
      urlParams = { auto: 1, wave: cfg.wave, qlt: cfg.qlt, gl: cfg.gl };
      if (cfg.yaw !== null) urlParams.yaw = cfg.yaw;
      if (cfg.tilt !== null) urlParams.tilt = cfg.tilt;
      if (cfg.zoom !== null) urlParams.zoom = cfg.zoom;
      if (cfg.art !== null) urlParams.art = cfg.art;
      const qs = Object.entries(urlParams).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      url = fileHref + '?' + qs;
    }
    url += (url.includes('?') ? '&' : '?') + '_=' + Date.now();

    const tNav = Date.now();
    await browser.navigate(url);

    // 等页面就绪（S 存在且已进入某个 mode；__PERF__ 已注入）
    let ready = false;
    for (let i = 0; i < 120; i++) {
      ready = await browser.ev(`(() => { try { return typeof __PERF__ !== 'undefined' && typeof S !== 'undefined' && !!S && !!S.mode; } catch (e) { return false; } })()`);
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw new Error('页面未就绪：找不到 __PERF__/S（' + url + '）');
    const loadMs = Date.now() - tNav;
    await sleep(300); // 让首帧完成、info 钩子装上

    const gpu = await browser.ev(GPU_PROBE_EXPR);
    const cls = classifyGpu(gpu);
    if (!cls.hardware && !cfg.allowSoftware) {
      throw new Error(`未拿到硬件 GPU：renderer="${gpu && gpu.renderer}"（判定为软件渲染）。已中止，不把 SwiftShader 数字当硬件基线；如确需软件对照请显式加 --allow-software。`);
    }

    const glState = await browser.ev(`(() => { try { return { renderGL: RENDER_GL, hasGL: !!GL }; } catch (e) { return { error: String(e) }; } })()`);
    if (cfg.gl === 1 && cfg.mode !== 'native' && !(glState && glState.renderGL)) {
      throw new Error('要求 gl=1 但页面未启用 WebGL（RENDER_GL=false）：' + JSON.stringify(glState));
    }
    if (cfg.gl === 0 && glState && glState.renderGL) notes.push('gl=0 但 RENDER_GL=true（异常）');

    // 场景准备
    let setup = null;
    if (cfg.mode === 'fixed') {
      const isGarage = cfg.scene === 'garage';
      const errTxt = "String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ')";
      const expr = isGarage
        ? `(() => { const R = { ok: true }; try { S.mode = 'garage'; paused = false; gSlot = 0; update = function(){}; R.mode = S.mode; R.frozen = true; } catch (e) { R.ok = false; R.err = ${errTxt}; } return R; })()`
        : `(() => { const R = { ok: true }; try { hurtPlayer = function(){}; let done = 0; for (let i = 0; i < ${cfg.ff | 0}; i++) { update(1/60); done = i + 1; if (S.mode !== 'play') break; } R.ffDone = done; R.mode = S.mode; R.wave = S.wave; R.theme = S.theme; if (${cfg.freeze ? 1 : 0}) { update = function(){}; R.frozen = true; } else { R.frozen = false; } } catch (e) { R.ok = false; R.err = ${errTxt}; } return R; })()`;
      setup = await browser.ev(expr);
      if (!setup || !setup.ok) throw new Error('场景准备失败: ' + JSON.stringify(setup));
    }

    // 预热 + 采样
    await sleep(Math.max(0, cfg.warm * 1000));
    await browser.ev('__PERF__.begin()');
    await sleep(Math.max(1, cfg.sec * 1000));
    await browser.ev('__PERF__.end()');
    const collected = await browser.ev('__PERF__.collect()');

    const scene = await browser.ev(`(() => { try { return {
      mode: S.mode, wave: S.wave, theme: S.theme,
      themeName: (typeof THEMES !== 'undefined' && THEMES[S.theme]) ? THEMES[S.theme].n : null,
      waveType: S.waveType, enemies: enemies.length, spawnQ: spawnQ.length, bullets: bullets.length, parts: parts.length,
      kills: S.kills, score: S.score, simT: +(+S.t).toFixed(2),
      perfOpt: OPT.perf, yaw: OPT.yaw, tilt: OPT.tilt, zoom: OPT.zoom
    }; } catch (e) { return { error: String(e) }; } })()`);

    const viewport = await browser.ev(`(() => ({ innerWidth, innerHeight, dpr: devicePixelRatio, screenW: screen.width, screenH: screen.height,
      cvW: cv.width, cvH: cv.height, glW: (typeof GL !== 'undefined' && GL && GL.canvas) ? GL.canvas.width : null, glH: (typeof GL !== 'undefined' && GL && GL.canvas) ? GL.canvas.height : null,
      GW, GH, K, W, H, renderGL: RENDER_GL, perfOpt: OPT.perf, yaw: OPT.yaw, tilt: OPT.tilt, zoom: OPT.zoom }))()`);

    const gameCtx = await browser.ev(`(() => { try { if (typeof GL === 'undefined' || !GL || !GL.renderer) return null; const r = GL.renderer; const gl = r.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); const v2 = new THREE.Vector2(); r.getSize(v2);
      return { renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null, vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : null, version: gl.getParameter(gl.VERSION),
        isWebGL2: r.capabilities.isWebGL2, pixelRatio: r.getPixelRatio(), size: [v2.x, v2.y], shadowMap: r.shadowMap.enabled, shadowType: r.shadowMap.type,
        memory: { geometries: r.info.memory.geometries, textures: r.info.memory.textures }, programs: r.info.programs ? r.info.programs.length : null, autoReset: r.info.autoReset,
        waterRT: GL.waterRT ? [GL.waterRT.width, GL.waterRT.height] : null, bloom: !!GL.bloom, shadowSize: GL.shadowSize || null,
        waterCount: GL.water ? GL.water.count : null, tanks: GL.tanks ? GL.tanks.size : null,
        wallsInstanced: (GL.wallsBrick ? GL.wallsBrick.count : 0) + (GL.wallsSteel ? GL.wallsSteel.count : 0) }; } catch (e) { return { error: String(e) }; } })()`);

    const userAgent = await browser.ev('navigator.userAgent');
    const hw = await browser.ev('({ cores: navigator.hardwareConcurrency, memGB: navigator.deviceMemory || null })');

    const frames = collected.frames || [];
    const metrics = summarize(frames);
    metrics.timeline = timelineSummary(collected.timeline, cfg.sec * 1000);
    if (collected.errors && collected.errors.length) notes.push('页面探针记录错误: ' + collected.errors.slice(0, 5).join(' || '));
    if (collected.framesTotal) metrics.framesTotalSinceLoad = collected.framesTotal;

    const run = {
      schema: 'tincan-perf-run-v1',
      label: cfg.label || null,
      startedAt: new Date(tStart).toISOString(),
      elapsedSec: r2((Date.now() - tStart) / 1000),
      loadMs,
      url,
      params: { ...cfg, raw: undefined },
      browser: {
        exe: browser.exe, version: browser.version.Browser, protocol: browser.version['Protocol-Version'], userAgent,
        headed: cfg.headed, viewportEmulated: [cfg.width, cfg.height, cfg.dpr || 1],
        flags: browser.args,
      },
      gpu: { ...gpu, ...cls, gameContext: gameCtx },
      viewport,
      setup,
      scene,
      metrics,
      notes,
      timeline: collected.timeline || [],
    };
    if (cfg.raw) run.frames = frames;
    return run;
  } finally {
    await browser.close();
  }
}

/* ---------------- 矩阵模式 ---------------- */
async function runMatrix() {
  const t0 = Date.now();
  const scnFilter = A.scenes ? String(A.scenes).split(',').map((s) => s.trim()).filter(Boolean) : null;
  const qltList = A['qlt-list'] ? String(A['qlt-list']).split(',').map(Number) : [2, 1, 0];
  const repeat = Math.max(1, num(A.repeat, 1));
  const scenes = MATRIX_SCENES.filter((s) => !scnFilter || scnFilter.includes(s.key));
  const extras = MATRIX_EXTRAS.filter((s) => !scnFilter || scnFilter.includes(s.key));
  const stress = A['no-stress'] ? [] : MATRIX_STRESS;
  const runs = [];
  const failures = [];
  let seq = 0;

  async function exec(one) {
    seq++;
    const tag = `${one.key}_q${one.qlt}${repeat > 1 ? '_r' + one.rep : ''}`;
    const cfg = { ...BASE, ...one.cfg, qlt: one.qlt, scene: one.scene || null, label: tag };
    const t = Date.now();
    process.stdout.write(`[${seq}/${scenes.length * qltList.length * repeat + extras.length * repeat + stress.length * repeat}] ${tag} ... `);
    try {
      const run = await runOnce(cfg);
      run.key = one.key; run.name = one.name; run.qltLevel = one.qlt; run.qlt = cfg.qlt; run.dpr = cfg.dpr; run.gl = cfg.gl;
      run.wave = cfg.wave; run.ff = cfg.ff; run.rep = one.rep || 1; run.tier = one.tier || null;
      runs.push(run);
      const m = run.metrics;
      console.log(`ok ${m.avgFps ?? '-'}fps avg=${m.avgFrameMs ?? '-'}ms 1%low=${m.onePctLowFps ?? '-'}fps p99=${m.p99Ms ?? '-'}ms calls=${m.draw ? m.draw.callsMean : 'n/a'} tris=${m.draw ? m.draw.trianglesMean : 'n/a'} (${((Date.now() - t) / 1000).toFixed(1)}s)`);
      return run;
    } catch (e) {
      console.log('FAILED: ' + String(e && e.message || e));
      failures.push({ tag, key: one.key, qlt: one.qlt, error: String(e && e.message || e) });
      return null;
    }
  }

  const tiers = { 2: 'high', 1: 'mid', 0: 'low' };
  for (const s of scenes) {
    for (const q of qltList) {
      for (let rep = 1; rep <= repeat; rep++) {
        await exec({ key: s.key, name: s.name, qlt: q, tier: tiers[q] || String(q), rep, scene: s.scene || null, cfg: { wave: s.wave, ff: s.ff, gl: 1 } });
      }
    }
  }
  for (const s of extras) {
    for (let rep = 1; rep <= repeat; rep++) {
      await exec({ key: s.key, name: s.name, qlt: s.qlt, tier: '2d', rep, cfg: { wave: s.wave, ff: s.ff, gl: s.gl } });
    }
  }
  for (const s of stress) {
    for (let rep = 1; rep <= repeat; rep++) {
      await exec({ key: s.key, name: s.name, qlt: s.qlt, tier: 'stress', rep, cfg: { wave: s.wave, ff: s.ff, gl: 1, dpr: 2 } });
    }
  }

  const cpu = os.cpus()[0] || {};
  const doc = {
    schema: 'tincan-perf-baseline-v1',
    generatedAt: new Date().toISOString(),
    elapsedSec: r2((Date.now() - t0) / 1000),
    tool: 'tools/perf-v43.mjs',
    host: { platform: process.platform, release: os.release(), cpu: cpu.model, cores: os.cpus().length, memGB: r2(os.totalmem() / 1073741824), node: process.version },
    protocol: {
      matrix: String(A.matrix || 'baseline'),
      sampling: 'rAF timestamp intervals; fixed mode = auto=1 + probe fast-forward ff frames (hurtPlayer no-op) + update frozen',
      warmSec: BASE.warm, sampleSec: BASE.sec, seed: BASE.seed, yaw: BASE.yaw, tilt: BASE.tilt, width: BASE.width, height: BASE.height, repeat,
      notes: 'frames 超过 4.17ms 的间隔说明错过 240Hz vsync；1% low = 最差 1% 帧间隔均值的倒数；avgFps = 1000/平均帧间隔',
    },
    failures,
    runs,
  };
  return doc;
}

/* ---------------- main ---------------- */
async function main() {
  if (A.matrix) {
    const doc = await runMatrix();
    if (A.out) {
      const p = path.resolve(ROOT, A.out);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, JSON.stringify(doc, null, 2), 'utf8');
      console.log('wrote ' + p + '  runs=' + doc.runs.length + ' failures=' + doc.failures.length);
    }
    if (doc.failures.length) process.exitCode = 1;
    return;
  }
  const run = await runOnce(BASE);
  if (A.out) {
    const p = path.resolve(ROOT, A.out);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(run, null, 2), 'utf8');
    console.log('wrote ' + p);
  }
  const m = run.metrics;
  console.log('GPU: ' + (run.gpu.renderer || '(none)'));
  console.log('viewport: ' + run.viewport.innerWidth + 'x' + run.viewport.innerHeight + ' dpr=' + run.viewport.dpr + ' cv=' + run.viewport.cvW + 'x' + run.viewport.cvH + ' gl=' + run.viewport.glW + 'x' + run.viewport.glH + ' renderGL=' + run.viewport.renderGL);
  console.log('scene: ' + JSON.stringify(run.scene));
  console.log('metrics: frames=' + m.frames + ' avg=' + m.avgFrameMs + 'ms(' + m.avgFps + 'fps) p50=' + m.p50Ms + ' p99=' + m.p99Ms + ' 1%low=' + m.onePctLowFrameMs + 'ms(' + m.onePctLowFps + 'fps) max=' + m.maxMs + ' over16.7=' + m.over16_7ms + ' over33.4=' + m.over33_4ms);
  console.log('work: ' + JSON.stringify(m.workMs));
  console.log('draw: ' + JSON.stringify(m.draw));
  console.log('timeline: ' + JSON.stringify(m.timeline));
}

main().catch((e) => {
  console.error('ERROR: ' + (e && e.stack || e));
  process.exit(1);
});
