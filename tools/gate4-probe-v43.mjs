#!/usr/bin/env node
/* gate4-probe-v43.mjs — P1b-4 Gate 探针（管线 H / FX / 帧首 reset 计数 / 炮口焰图集采样区）
 *   A) pipeline：依次加载 qlt=2、qlt=2&hdr=0、qlt=1、qlt=0、gl=0，读取 GL.hdr / useH / GL.fx / canvasFilter / WebGL2 扩展等状态。
 *   B) frameinfo：在 document-start 包装 rAF：每帧开始 renderer.info.reset()+autoReset=false，cb 之后读 render.calls/triangles（整帧累计）；
 *      wave7（ff240）与 wave25（ff420）各预热 2s 后采样 8s，得 calls/tris 均值/中位/最小/最大。
 *   C) flameAtlas：读取 GL.fx.tFlame.image 的 alpha 分布，对比「整帧 64×64」与着色器实际采样区（uCell v=0.25 → flipY 后图像底部 1/4 条带）。
 * 输出 reports/v43_p1b_gate4_probe.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep, GPU_PROBE_EXPR, classifyGpu } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const FILE = A.file || 'tmp/gate4_base/index.v43.html';
const OUT = path.resolve(ROOT, A.out || 'reports/v43_p1b_gate4_probe.json');
const W = 2560, H = 1600;
const BASE = { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
function urlFor(q) {
  const fileHref = pathToFileURL(path.resolve(ROOT, FILE)).href;
  const qs = Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return fileHref + '?' + qs;
}

const STATE_EXPR = `(() => { try {
  const R = GL.renderer, gl = R.getContext(), h = GL.hdr || null, q = OPT.perf | 0;
  return { perf: q, renderGL: RENDER_GL, isWebGL2: !!R.capabilities.isWebGL2,
    extFloat: R.extensions.has('EXT_color_buffer_float'), extHalf: R.extensions.has('EXT_color_buffer_half_float'),
    hdrPresent: !!h, hdrEnabled: h ? !!h.enabled : false, forcedOff: h ? !!h.forcedOff : false,
    useH: (q >= 1 && !!h && !!h.enabled && !h.forcedOff), hdrW: h ? (h.w || 0) : 0, hdrH: h ? (h.h || 0) : 0,
    fxEnabled: !!(GL.fx && GL.fx.enabled), fxParts: GL.fx ? GL.fx.parts.length : null,
    canvasFilter: (GL.canvas && GL.canvas.style) ? (GL.canvas.style.filter || 'none') : null,
    waterRT: GL.waterRT ? [GL.waterRT.width, GL.waterRT.height] : null,
    memory: { geometries: R.info.memory.geometries, textures: R.info.memory.textures }, programs: R.info.programs ? R.info.programs.length : null,
    bloomLevelsByCode: q >= 2 ? 3 : (q === 1 ? 2 : 0), hdrLevelsAllocated: h ? h.lvRT.length : 0,
    fxaaByCode: q >= 2, enemyGlow: null };
} catch (e) { return { error: String(e) }; } })()`;

async function stateProbe(tag, q) {
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.navigate(urlFor(q), 60000);
    let st = null;
    for (let i = 0; i < 100; i++) {
      st = await browser.ev(`(() => { try { if (typeof GL === 'undefined' || !GL || !GL.renderer || !GL.fx) return null; return (${STATE_EXPR}); } catch (e) { return null; } })()`);
      if (st && st.ok !== false && !st.error && st.hdrEnabled) break;
      await sleep(150);
    }
    await sleep(800);
    st = await browser.ev(`(() => { try { if (typeof GL === 'undefined' || !GL || !GL.renderer) return null; return (${STATE_EXPR}); } catch (e) { return null; } })()`);
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    console.log(`state ${tag.padEnd(10)} perf=${st && st.perf} useH=${st && st.useH} hdrEnabled=${st && st.hdrEnabled} forcedOff=${st && st.forcedOff} hdr=${st && st.hdrW}x${st && st.hdrH} fx=${st && st.fxEnabled} filter=${st && st.canvasFilter}`);
    return { query: q, url: urlFor(q), gpu: { renderer: gpu && gpu.renderer, hardware: classifyGpu(gpu).hardware }, state: st };
  } finally { await browser.close(); }
}

const FI_SOURCE = `(() => {
  const P = window.__FI__ = { frames: [], sampling: false, total: 0, hookOK: false, errors: [], last: null };
  const origRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function(cb) {
    return origRaf(function(t) {
      let active = false;
      try { if (typeof GL !== 'undefined' && GL && GL.renderer) { const ri = GL.renderer.info; ri.autoReset = false; ri.reset(); P.hookOK = true; active = true; } } catch (e) {}
      let err = null;
      try { cb(t); } catch (e) { err = String(e); }
      try { if (active) { const ri = GL.renderer.info; const rec = { calls: ri.render.calls, triangles: ri.render.triangles }; if (P.sampling) P.frames.push(rec); P.last = rec; if (err && P.errors.length < 10) P.errors.push(err); } } catch (e) {}
      P.total++;
    });
  };
  window.__FI__.begin = () => { P.frames = []; P.sampling = true; };
  window.__FI__.end = () => { P.sampling = false; return P.frames.length; };
  window.__FI__.collect = () => ({ frames: P.frames, total: P.total, hookOK: P.hookOK, errors: P.errors, last: P.last });
})();`;

async function frameInfo(tag, q, secs = 8, warm = 2) {
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: FI_SOURCE });
    await browser.navigate(urlFor(q), 60000);
    for (let i = 0; i < 100; i++) { const ok = await browser.ev(`(() => { try { return typeof S !== 'undefined' && !!S && S.mode === 'play' && typeof __FI__ !== 'undefined' && __FI__.hookOK && __FI__.total > 5; } catch (e) { return false; } })()`); if (ok) break; await sleep(150); }
    await sleep(warm * 1000);
    const scene = await browser.ev(`(() => { try { return { mode:S.mode, wave:S.wave, themeName: TH(S.theme).n, perf:OPT.perf, enemies:enemies.length, simT:+S.t.toFixed(2) }; } catch(e) { return { error:String(e) }; } })()`);
    await browser.ev('__FI__.begin()');
    await sleep(secs * 1000);
    const n = await browser.ev('__FI__.end()');
    const fi = await browser.ev('__FI__.collect()');
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    const fr = fi.frames || [];
    const cs = fr.map((f) => f.calls).sort((a, b) => a - b), ts = fr.map((f) => f.triangles).sort((a, b) => a - b);
    const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    const qtl = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null;
    const res = { query: q, scene, frames: n, callsMean: mean(cs), callsMedian: qtl(cs, 0.5), callsMin: cs[0] ?? null, callsMax: cs[cs.length - 1] ?? null, trisMean: mean(ts), trisMedian: qtl(ts, 0.5), trisMin: ts[0] ?? null, trisMax: ts[ts.length - 1] ?? null, hookOK: fi.hookOK, errors: fi.errors, gpu: gpu && gpu.renderer };
    console.log(`frameinfo ${tag.padEnd(8)} frames=${n} calls mean/med/min/max=${res.callsMean && res.callsMean.toFixed(1)}/${res.callsMedian}/${res.callsMin}/${res.callsMax} tris=${res.trisMean && res.trisMean.toFixed(0)}/${res.trisMedian}/${res.trisMin}/${res.trisMax} scene=${JSON.stringify(scene)}`);
    return res;
  } finally { await browser.close(); }
}

const ATLAS_EXPR = `(() => { try {
  const im = GL.fx.tFlame.image; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, im.width, im.height).data; const out = { w: im.width, h: im.height, frames: [] };
  for (let f = 0; f < 4; f++) {
    let whole = 0, wholePx = 0, slice = 0, slicePx = 0, sliceMax = 0;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const a = d[(y * im.width + f * 64 + x) * 4 + 3]; whole += a; wholePx++; if (y >= 48) { slice += a; slicePx++; if (a > sliceMax) sliceMax = a; } }
    out.frames.push({ f, wholeAvgA: +(whole / wholePx / 255).toFixed(4), sampledStripAvgA: +(slice / slicePx / 255).toFixed(4), sampledStripMaxA: sliceMax });
  }
  out.codeSample = { muzzleUCell: [0.25, 0.25], fireUCell: [0.25, 0.25], note: 'muzzle 块 mat.uniforms.uCell.value.set(f*0.25, 0, 0.25, 0.25) → 对 256x64（4列x1行）图集只采到 v 0..0.25（flipY 后为图像底部 1/4 条带 rows 48..63）；采样区 alpha 全 0' };
  try { const big = document.createElement('canvas'); big.width = 512; big.height = 128; const bg = big.getContext('2d'); bg.fillStyle = '#202830'; bg.fillRect(0, 0, 512, 128); bg.imageSmoothingEnabled = false; bg.drawImage(im, 0, 0, 512, 128); bg.strokeStyle = '#ff4060'; bg.lineWidth = 2; bg.strokeRect(0, 96, 512, 32); out.png = big.toDataURL('image/png'); } catch (e) {}
  return out;
} catch (e) { return { error: String(e) }; } })()`;

const out = { schema: 'tincan-p1b4-gate-probe-v1', generatedAt: new Date().toISOString(), file: FILE, viewport: { width: W, height: H, dpr: 1 }, base: BASE, pipeline: {}, frameinfo: {}, flameAtlas: null };
for (const [tag, q] of [['qlt2', { ...BASE }], ['qlt2_hdr0', { ...BASE, hdr: 0 }], ['qlt1', { ...BASE, qlt: 1 }], ['qlt0', { ...BASE, qlt: 0 }], ['gl0', { ...BASE, qlt: 2, gl: 0 }]]) {
  out.pipeline[tag] = await stateProbe(tag, q);
}
out.frameinfo.wave07 = await frameInfo('wave07', { ...BASE });
out.frameinfo.wave25 = await frameInfo('wave25', { ...BASE, wave: 25, ff: 420 });
{
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.navigate(urlFor({ ...BASE }), 60000);
    for (let i = 0; i < 80; i++) { const ok = await browser.ev(`(() => { try { return typeof GL !== 'undefined' && !!GL && !!GL.fx && GL.fx.enabled; } catch (e) { return false; } })()`); if (ok) break; await sleep(150); }
    out.flameAtlas = await browser.ev(ATLAS_EXPR);
    if (out.flameAtlas && out.flameAtlas.png) {
      const GD = path.join(ROOT, 'shots/v43_p1b/gate4'); fs.mkdirSync(GD, { recursive: true });
      fs.writeFileSync(path.join(GD, 'flame_atlas_dump.png'), Buffer.from(out.flameAtlas.png.split(',')[1], 'base64'));
      delete out.flameAtlas.png;
    }
    console.log('flameAtlas', JSON.stringify(out.flameAtlas.frames || out.flameAtlas));
  } finally { await browser.close(); }
}
// D) 炮口焰同页开关差分（with/without 两张 PNG + 图集 dump；由 python 分析脚本计算像素差）
{
  const GD = path.join(ROOT, 'shots/v43_p1b/gate4'); fs.mkdirSync(GD, { recursive: true });
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.navigate(urlFor({ ...BASE }), 60000);
    for (let i = 0; i < 80; i++) { const ok = await browser.ev(`(() => { try { return typeof S !== 'undefined' && !!S && S.mode === 'play' && typeof GL !== 'undefined' && !!GL && !!GL.fx && GL.fx.enabled; } catch (e) { return false; } })()`); if (ok) break; await sleep(150); }
    await sleep(300);
    const prep = `(() => { try {
      enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0;
      const _d = makeEnemy('grunt', P.x+330, P.y-260, 'none'); _d.spawn=0; _d.spd=0; _d.cd=99; enemies.push(_d);
      P.tang = -Math.PI/2; muzzleSmoke(P.x,P.y,P.tang,1);
      let _m=null; for(const m of GL.fx.muzzles){ if(_m===null||(m.t0||0)>(_m.t0||0)) _m=m; }
      if(_m){ _m.t0 = S.t - 0.036; _m.until = S.t - 0.036 + 0.075; _m.x = P.x; _m.y = P.y - 26; }
      update = function(){};
      return {ok:!!_m};
    } catch(e){ return {err:String(e)}; } })()`;
    const pr = await browser.ev(prep);
    await sleep(500);
    const withState = await browser.ev(`(() => { try { const m=GL.fx.muzzles.find(m=>m.mesh && m.mesh.visible); if(!m) return null; const p=m.mesh.position; const qd=projectDevice(p.x+W/2, p.z+H/2, p.y); return {x:m.x,y:m.y,op:m.mesh.material.uniforms.opacity.value,dev:[+qd.x.toFixed(1),+qd.y.toFixed(1)],t:S.t}; } catch(e){ return {error:String(e)}; } })()`);
    let s1 = await browser.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(path.join(GD, 'probe_muzzle_toggle_with.png'), Buffer.from(s1.data, 'base64'));
    await browser.ev("(() => { for (const m of GL.fx.muzzles) { m.until = -1; m.t0 = -9; } return true; })()");
    await sleep(500);
    const withoutState = await browser.ev(`(() => { try { return { visible: GL.fx.muzzles.filter(m=>m.mesh && m.mesh.visible).length, t:S.t }; } catch(e){ return {error:String(e)}; } })()`);
    let s2 = await browser.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(path.join(GD, 'probe_muzzle_toggle_without.png'), Buffer.from(s2.data, 'base64'));
    out.muzzleToggle = { prep: pr, withState, withoutState, withFile: 'shots/v43_p1b/gate4/probe_muzzle_toggle_with.png', withoutFile: 'shots/v43_p1b/gate4/probe_muzzle_toggle_without.png', note: '同页、同 smoke 粒子/同场景：唯一变量为 muzzle 槽位 until/t0 → glFxUpdate 的 mesh.visible。两 PNG 由 python 逐像素差分。' };
    console.log('muzzleToggle prep', JSON.stringify(pr), 'with', JSON.stringify(withState), 'without', JSON.stringify(withoutState));
  } finally { await browser.close(); }
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log('wrote', OUT);
