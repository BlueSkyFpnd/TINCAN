#!/usr/bin/env node
/* gate3-probe-v43.mjs — P1b-3 Gate 静态探针（不截图，独立于截图批次）
 *   1) 确定性：同一 URL 两次独立加载（document-start 屏蔽 rAF 循环，只保留加载期同步 ff 状态），
 *      比较 grid 哈希 / 水瓦片哈希与数量 / 玩家初始坐标 / 在场敌人 / 出怪队列（wave7 + wave25）。
 *   2) 能量缝：固定参数 wave7 / wave25 正常加载（rAF 运行 ≥1s），读取
 *      GL.wallSteelGlowMat.emissive / emissiveIntensity、glow 与 steel 实例计数及占比，
 *      并把前 10 个 glow 实例的顶面中心投影到设备像素（供 Python 做截图 100% 像素采样）。
 * 用法：node tools/gate3-probe-v43.mjs [--file=tmp/gate3_base/index.v43.html] [--out=reports/v43_p1b_gate3_probe.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep, GPU_PROBE_EXPR, classifyGpu } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const FILE = A.file || 'tmp/gate3_base/index.v43.html';
const OUT = path.resolve(ROOT, A.out || 'reports/v43_p1b_gate3_probe.json');
const W = 2560, H = 1600;
const BASE = { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };

const NO_RAF = `(() => { window.__rafQ = []; window.requestAnimationFrame = function(cb){ window.__rafQ.push(cb); return window.__rafQ.length; }; })();`;

function urlFor(q) {
  const fileHref = pathToFileURL(path.resolve(ROOT, FILE)).href;
  const qs = Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return fileHref + '?' + qs;
}

const SIG_EXPR = `(() => { try {
  const h = (s) => { let x = 2166136261 >>> 0; for (let i=0;i<s.length;i++){ x ^= s.charCodeAt(i) & 255; x = Math.imul(x, 16777619) >>> 0; } return x.toString(16).padStart(8,'0'); };
  const gridStr = Array.from(grid).join('');
  const water = []; for (let gy=1; gy<GH-1; gy++) for (let gx=1; gx<GW-1; gx++) if (grid[gy*GW+gx]===WATER) water.push(gx+','+gy);
  const en = enemies.map(e => [e.type, +e.x.toFixed(3), +e.y.toFixed(3), +(+(e.hp||0)).toFixed(2)]);
  const sq = spawnQ.map(s => [s.type, +(+(s.t||0)).toFixed(3), s.side, !!s.far]);
  return { ok:true, mode:S.mode, wave:S.wave, theme:S.theme, simT:+S.t.toFixed(4), GW:GW, GH:GH, gridHash:h(gridStr), waterN:water.length, waterHash:h(water.join(';')), waterFirst:water.slice(0,8),
    player:[+P.x.toFixed(3), +P.y.toFixed(3)], enemyN:en.length, enemies:en, spawnQN:sq.length, spawnQ:sq };
} catch(e) { return { ok:false, err:String(e) + ' | ' + String((e&&e.stack)||'').split('\\n').slice(0,3).join(' | ') }; } })()`;

async function loadSig(q) {
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: NO_RAF });
    await browser.navigate(urlFor(q), 60000);
    let sig = null;
    for (let i = 0; i < 80; i++) { sig = await browser.ev(SIG_EXPR); if (sig && sig.ok && sig.mode) break; await sleep(100); }
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    const r = { url: urlFor(q), gpu: { renderer: gpu && gpu.renderer, hardware: classifyGpu(gpu).hardware }, sig };
    console.log(`  loadSig wave=${q.wave} mode=${sig && sig.mode} simT=${sig && sig.simT} grid=${sig && sig.gridHash} enemies=${sig && sig.enemyN}`);
    return r;
  } finally { await browser.close(); }
}

const SEAM_EXPR = `(() => { try {
  if (typeof GL === 'undefined' || !GL || !GL.wallsSteelGlow) return { ok:false, err:'GL not ready' };
  const m = GL.wallSteelGlowMat;
  const glow = GL.wallsSteelGlow.count, steel = GL.wallsSteel.count, brick = GL.wallsBrick.count;
  const total = glow + steel;
  const pts = []; const mat4 = new THREE.Matrix4(); const v3 = new THREE.Vector3();
  const n = Math.min(glow, 4096);
  for (let i = 0; i < n && pts.length < 10; i++) {
    GL.wallsSteelGlow.getMatrixAt(i, mat4); v3.setFromMatrixPosition(mat4);
    const gameX = v3.x + W/2, gameY = v3.z + H/2, zTop = v3.y * 2;
    const q = projectDevice(gameX, gameY, zTop);
    if (q) pts.push({ i: i, x: +q.x.toFixed(1), y: +q.y.toFixed(1), gx: Math.floor(gameX/T), gy: Math.floor(gameY/T), screenIn: q.x > 60 && q.x < cv.width - 60 && q.y > 60 && q.y < cv.height - 60 });
  }
  return { ok:true, mode:S.mode, wave:S.wave, simT:+S.t.toFixed(2), theme:S.theme, themeName: TH(S.theme).n,
    emissiveHex: '#' + m.emissive.getHexString(), emissiveIntensity: m.emissiveIntensity, emissiveMap: !!m.emissiveMap,
    glowCount: glow, steelCount: steel, brickCount: brick, totalSteelClass: total, glowRatio: total ? +(glow/total).toFixed(4) : null,
    glowPct: total ? +(100*glow/total).toFixed(2) : null,
    waterCount: GL.water ? GL.water.count : null, rustCount: GL.wallRust ? GL.wallRust.count : null,
    programs: GL.renderer.info.programs ? GL.renderer.info.programs.length : null,
    memory: { geometries: GL.renderer.info.memory.geometries, textures: GL.renderer.info.memory.textures }, seamPoints: pts };
} catch(e) { return { ok:false, err:String(e) + ' | ' + String((e&&e.stack)||'').split('\\n').slice(0,3).join(' | ') }; } })()`;

async function seamProbe(q) {
  const browser = await launchBrowser({ headed: false, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, 1);
    await browser.navigate(urlFor(q), 60000);
    let res = null;
    for (let i = 0; i < 120; i++) {
      res = await browser.ev(SEAM_EXPR);
      if (res && res.ok && res.glowCount > 0) break;
      await sleep(150);
    }
    await sleep(600);
    res = await browser.ev(SEAM_EXPR);
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    console.log(`  seamProbe wave=${q.wave} ok=${res && res.ok} emissive=${res && res.emissiveHex} glow=${res && res.glowCount} steel=${res && res.steelCount} pct=${res && res.glowPct}`);
    return { url: urlFor(q), gpu: { renderer: gpu && gpu.renderer, hardware: classifyGpu(gpu).hardware }, seam: res };
  } finally { await browser.close(); }
}

const out = { schema: 'tincan-p1b3-gate-probe-v1', generatedAt: new Date().toISOString(), file: FILE, viewport: { width: W, height: H, dpr: 1 }, base: BASE, determinism: {}, seam: {} };
const CASES = [['wave07', 7, 240], ['wave25', 25, 420]];
for (const [tag, w, ff] of CASES) {
  const q = { ...BASE, wave: w, ff };
  console.log('determinism', tag);
  const r1 = await loadSig(q); const r2 = await loadSig(q);
  const s1 = r1.sig || {}, s2 = r2.sig || {};
  const KEYS = ['gridHash', 'waterHash', 'waterN', 'player', 'enemies', 'spawnQ', 'wave', 'theme', 'simT'];
  const diffs = KEYS.filter((k) => JSON.stringify(s1[k]) !== JSON.stringify(s2[k]));
  out.determinism[tag] = { equal: diffs.length === 0, diffKeys: diffs, keys: KEYS, load1: r1, load2: r2 };
  console.log('determinism', tag, 'equal=' + (diffs.length === 0), 'diffKeys=[' + diffs.join(',') + ']');
}
for (const [tag, w, ff] of CASES) {
  out.seam[tag] = await seamProbe({ ...BASE, wave: w, ff });
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log('wrote', OUT);
