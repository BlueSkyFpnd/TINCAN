#!/usr/bin/env node
/* boss-capture.mjs — 巨像 juxiang · v44 BOSS/地标开发探针（只读引用 tools/cdp-lite.mjs）
 * 2560×1600, DPR=1, 真实硬件 GPU（可用 --allow-software=1 仅作无 GPU 环境调试，不当作验收）。
 * 固定参数：2560×1600 qlt=2 gl=1 zoom=1.4 tilt=33 yaw=0 seed=43 art=rustforge。
 * document-start 接管 rAF 为手动泵：页面 ?ff=N 同步快进；就绪后冻结 update，泵固定帧只渲染。
 * 纯视觉阶段测试可用 stage=phase2 在页面内把 boss.hp 调到既有阈值下，由原 update 自然触发 phase2，
 * 再设 phase2T 拍序列——只作用于探针临时页面，不写候选文件、不用于玩法指纹证据。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { launchBrowser, GPU_PROBE_EXPR, classifyGpu, sleep } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) {
  if (!a.startsWith('--')) continue;
  const s = a.slice(2); const i = s.indexOf('=');
  if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true;
}
const FILE = A.file || 'index.v44-boss.html';
const TAG = A.tag || path.basename(FILE).replace(/[^a-z0-9]+/gi, '_');
const OUT = path.resolve(ROOT, A.out || ('reports/v44/boss/shots/' + TAG));
const VW = +(A.width || 2560), VH = +(A.height || 1600);
const ALLOW_SW = A['allow-software'] === '1' || A['allow-software'] === true;
const DUMP_GRID = A.grid === '1' || A.grid === true;

const BASE = { auto: 1, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const SHOTS = {
  boss_ff180:       { wave: 10, ff: 180 },
  boss_ff240:       { wave: 10, ff: 240 },
  boss_ff300:       { wave: 10, ff: 300 },
  boss_ff360:       { wave: 10, ff: 360 },
  boss_ff420:       { wave: 10, ff: 420 },
  boss_ff480:       { wave: 10, ff: 480 },
  boss_ff540:       { wave: 10, ff: 540 },
  boss_zoom10:      { wave: 10, ff: 240, zoom: 1.0 },
  boss_q1:          { wave: 10, ff: 240, qlt: 1 },
  boss_q0:          { wave: 10, ff: 240, qlt: 0 },
  boss_gl0:         { wave: 10, ff: 240, gl: 0 },
  boss_prep:        { wave: 10, ff: 240, stage: 'boss_prep' },
  boss_prep_zoom10: { wave: 10, ff: 240, zoom: 1.0, stage: 'boss_prep' },
  boss_prep_q1:     { wave: 10, ff: 240, qlt: 1, stage: 'boss_prep' },
  boss_prep_q0:     { wave: 10, ff: 240, qlt: 0, stage: 'boss_prep' },
  boss_prep_gl0:    { wave: 10, ff: 240, gl: 0, stage: 'boss_prep' },
  boss_prep_ph2_t000:{ wave: 10, ff: 240, stage: 'boss_phase2', p2t: 0.000 },
  boss_prep_ph2_t100:{ wave: 10, ff: 240, stage: 'boss_phase2', p2t: 0.100 },
  boss_prep_ph2_t200:{ wave: 10, ff: 240, stage: 'boss_phase2', p2t: 0.205 },
  boss_prep_ph2_t500:{ wave: 10, ff: 240, stage: 'boss_phase2', p2t: 0.500 },
  boss_prep_ph2_zoom10:{ wave: 10, ff: 240, zoom: 1.0, stage: 'boss_phase2', p2t: 0.500 },
  boss_prep_ph2_q1: { wave: 10, ff: 240, qlt: 1, stage: 'boss_phase2', p2t: 0.500 },
  boss_prep_ph2_q0: { wave: 10, ff: 240, qlt: 0, stage: 'boss_phase2', p2t: 0.500 },
  boss_prep_ph2_gl0:{ wave: 10, ff: 240, gl: 0, stage: 'boss_phase2', p2t: 0.500 },
  boss_clutter:     { wave: 10, ff: 240, stage: 'boss_clutter' },
  boss_clear:       { wave: 10, ff: 240, stage: 'boss_clear' },
  boss_clear_zoom10:{ wave: 10, ff: 240, zoom: 1.0, stage: 'boss_clear' },
  boss_clear_q1:    { wave: 10, ff: 240, qlt: 1, stage: 'boss_clear' },
  boss_clear_q0:    { wave: 10, ff: 240, qlt: 0, stage: 'boss_clear' },
  boss_clear_shield:{ wave: 10, ff: 240, stage: 'boss_clear', shield: 1 },
  boss_clear_ph2_t000:{ wave: 10, ff: 240, stage: 'boss_clear_ph2', p2t: 0.000 },
  boss_clear_ph2_t100:{ wave: 10, ff: 240, stage: 'boss_clear_ph2', p2t: 0.100 },
  boss_clear_ph2_t200:{ wave: 10, ff: 240, stage: 'boss_clear_ph2', p2t: 0.205 },
  boss_clear_ph2_t500:{ wave: 10, ff: 240, stage: 'boss_clear_ph2', p2t: 0.500 },
  boss_clear_ph2_zoom10:{ wave: 10, ff: 240, zoom: 1.0, stage: 'boss_clear_ph2', p2t: 0.500 },
  boss_clear_ph2_q1:{ wave: 10, ff: 240, qlt: 1, stage: 'boss_clear_ph2', p2t: 0.500 },
  boss_clear_ph2_q0:{ wave: 10, ff: 240, qlt: 0, stage: 'boss_clear_ph2', p2t: 0.500 },
  forge_w7:         { wave: 7,  ff: 240 },
  swamp_w12:        { wave: 12, ff: 240 },
  swamp_w12_q0:     { wave: 12, ff: 240, qlt: 0 },
  swamp_w12_b:      { wave: 12, ff: 190 },
  ruins_w17:        { wave: 17, ff: 240 },
  ruins_w17_q0:     { wave: 17, ff: 240, qlt: 0 },
  ruins_boss_w20:   { wave: 20, ff: 420 },
  ruins_boss_w20_b: { wave: 20, ff: 240 },
  sand_w25:         { wave: 25, ff: 240 },
  sand_w25_q0:      { wave: 25, ff: 240, qlt: 0 },
  sand_w25_b:       { wave: 25, ff: 190 },
  wilds_w27:        { wave: 27, ff: 120 },
  wilds_w27_q0:     { wave: 27, ff: 120, qlt: 0 },
  wilds_w27_b:      { wave: 27, ff: 190 },
  wilds_boss_w30:   { wave: 30, ff: 420 },
  wilds_boss_w30_b: { wave: 30, ff: 240 },
  swamp_boss_w40:   { wave: 40, ff: 420 },
  sand_boss_w50:    { wave: 50, ff: 420 },
  forge_boss_w10_zoom10:{ wave: 10, ff: 240, zoom: 1.0 },
  forge_boss_w10_q1:{ wave: 10, ff: 240, qlt: 1 },
  forge_boss_w10_q0:{ wave: 10, ff: 240, qlt: 0 },
  forge_boss_w10_gl0:{ wave: 10, ff: 240, gl: 0 },
  forge_boss_w10_ph2_q1:{ wave: 10, ff: 240, qlt: 1, stage: 'boss_phase2', p2t: 0.500 },
  forge_boss_w10_ph2_q0:{ wave: 10, ff: 240, qlt: 0, stage: 'boss_phase2', p2t: 0.500 },
  forge_boss_w10_ph2_gl0:{ wave: 10, ff: 240, gl: 0, stage: 'boss_phase2', p2t: 0.500 },
  /* v44.0.x cumulative-budget: BOSS-on per-theme representatives (same stage injections as forge fixed6; natural boss-wave themes). */
  ruins_prep:           { wave: 20, ff: 240, stage: 'boss_prep' },
  ruins_phase2_t200:    { wave: 20, ff: 240, stage: 'boss_phase2', p2t: 0.205 },
  ruins_clutter:        { wave: 20, ff: 240, stage: 'boss_clutter' },
  wilds_prep:           { wave: 30, ff: 240, stage: 'boss_prep' },
  wilds_phase2_t200:    { wave: 30, ff: 240, stage: 'boss_phase2', p2t: 0.205 },
  wilds_clutter:        { wave: 30, ff: 240, stage: 'boss_clutter' },
  swamp_prep:           { wave: 40, ff: 240, stage: 'boss_prep' },
  swamp_phase2_t200:    { wave: 40, ff: 240, stage: 'boss_phase2', p2t: 0.205 },
  swamp_clutter:        { wave: 40, ff: 240, stage: 'boss_clutter' },
  sandstone_prep:       { wave: 50, ff: 240, stage: 'boss_prep' },
  sandstone_phase2_t200:{ wave: 50, ff: 240, stage: 'boss_phase2', p2t: 0.205 },
  sandstone_clutter:    { wave: 50, ff: 240, stage: 'boss_clutter' },
};
if (A.list) { console.log(Object.keys(SHOTS).join('\n')); process.exit(0); }
let names = String(A.shots || 'boss_ff240').split(',').map(s => s.trim()).filter(Boolean);
if (names.includes('all')) names = Object.keys(SHOTS);
for (const n of names) if (!SHOTS[n]) { console.error('unknown shot: ' + n); process.exit(2); }

const HOLD_SRC = `(() => {
  window.__BQ = []; window.__BERR = []; window.__BCON = [];
  const realRAF = window.requestAnimationFrame.bind(window);
  window.__BREALRAF = realRAF;
  window.requestAnimationFrame = function(cb){ window.__BQ.push(cb); return window.__BQ.length; };
  window.cancelAnimationFrame = function(id){ if(id >= 1) window.__BQ[id - 1] = null; };
  window.__BPUMP = function(n, dt){
    let t = performance.now();
    for(let i = 0; i < n; i++){
      t += dt; const q = window.__BQ; window.__BQ = [];
      for(const cb of q){ if(!cb) continue; try{ cb(t); }catch(e){ window.__BERR.push(String((e && e.stack) || e)); } }
    }
    return window.__BQ.length;
  };
  window.addEventListener('error', function(e){ window.__BERR.push('error:' + String(e.message || e.error)); });
  window.addEventListener('unhandledrejection', function(e){ window.__BERR.push('rejection:' + String(e.reason)); });
  const ow = console.warn, oe = console.error;
  console.warn = function(){ window.__BCON.push('warn:' + Array.prototype.join.call(arguments, ' ')); return ow.apply(console, arguments); };
  console.error = function(){ window.__BCON.push('error:' + Array.prototype.join.call(arguments, ' ')); return oe.apply(console, arguments); };
})();`;

function pngSize(buf) { if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null; return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

const STATE_EXPR = `(() => { try {
  if(typeof GL === 'undefined' || !GL || !GL.renderer) return { ok:true, renderGL:false, W, H, GW, GH, K, zoom:OPT.zoom, ZS, theme:S.theme, wave:S.wave, mode:S.mode, t:+S.t.toFixed(4), player:{ x:+P.x.toFixed(2), y:+P.y.toFixed(2), hp:P.hp, maxhp:P.maxhp }, boss:(()=>{const b=enemies.find(e=>e.type==='boss'&&e.spawn<=0);return b?{x:+b.x.toFixed(2),y:+b.y.toFixed(2),hp:+b.hp.toFixed(2),maxhp:+b.maxhp.toFixed(2),phase2:!!b.phase2,phase2T:+(b.phase2T||0).toFixed(4)}:null;})(), errs:window.__BERR.slice(0,12), console:window.__BCON.slice(0,12) };
  const b = enemies.find(e => e.type === 'boss' && e.spawn <= 0) || null;
  const R = GL.renderer, ri = R.info;
  const tanks = [];
  for(const [k, v] of GL.tanks){
    const isBoss = k && k.type === 'boss';
    if(isBoss || k === P){
      const p = v.group.position;
      const box = new THREE.Box3().setFromObject(v.group);
      let coreInfo = null;
      if(v.core){ const cw = new THREE.Vector3(); v.core.getWorldPosition(cw); coreInfo = { world:[+cw.x.toFixed(3),+cw.y.toFixed(3),+cw.z.toFixed(3)], radius:(v.core.geometry && v.core.geometry.parameters) ? v.core.geometry.parameters.radius : null, ringRadius:(v.ring && v.ring.geometry && v.ring.geometry.parameters) ? v.ring.geometry.parameters.radius : null }; }
      tanks.push({ key: isBoss ? 'boss' : 'player', x:+p.x.toFixed(3), z:+p.z.toFixed(3), visible:v.group.visible,
        worldTop:[+box.max.x.toFixed(2),+box.max.y.toFixed(2),+box.max.z.toFixed(2)], core:coreInfo,
        worldBox:{ min:[+box.min.x.toFixed(2),+box.min.y.toFixed(2),+box.min.z.toFixed(2)], max:[+box.max.x.toFixed(2),+box.max.y.toFixed(2),+box.max.z.toFixed(2)] } });
    }
  }
  return { ok:true, W, H, GW, GH, K, zoom:OPT.zoom, ZS, view:{vx0:+vx0.toFixed(2),vy0:+vy0.toFixed(2)}, theme:S.theme, wave:S.wave, mode:S.mode, t:+S.t.toFixed(4),
    player:{ x:+P.x.toFixed(2), y:+P.y.toFixed(2), ang:+P.ang.toFixed(4), tang:+P.tang.toFixed(4), hp:P.hp, maxhp:P.maxhp },
    boss: b ? { x:+b.x.toFixed(2), y:+b.y.toFixed(2), ang:+b.ang.toFixed(4), tang:+b.tang.toFixed(4), hp:+b.hp.toFixed(2), maxhp:+b.maxhp.toFixed(2), phase2:!!b.phase2, phase2T:+(b.phase2T||0).toFixed(4), phase:P.phase|0, shieldMax:b.shieldMax||0, size:b.size, spawn:b.spawn, charge:+(b.charge||0).toFixed(3) } : null,
    enemies: enemies.map(e => ({ type:e.type, x:+e.x.toFixed(1), y:+e.y.toFixed(1), ang:+e.ang.toFixed(2), hp:+e.hp.toFixed(1), spawn:+e.spawn.toFixed(2), phase2:!!e.phase2 })), bullets: bullets.length,
    tanks,
    render:{ calls:ri.render.calls, triangles:ri.render.triangles, lines:ri.render.lines, points:ri.render.points, autoReset:ri.autoReset, memory:ri.memory, programs:ri.programs ? ri.programs.length : null },
    glErr: (()=>{ try{ return R.getContext().getError(); }catch(e){ return 'err:'+e; } })(),
    gpu: { renderer: (()=>{ try{ const gl=R.getContext(); const e=gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }catch(e){ return String(e); } })() },
    bossArt: (typeof GL.bossArtInfo === 'function') ? GL.bossArtInfo() : null,
    landmarks: (GL.landmarkInfo && typeof GL.landmarkInfo === 'function') ? GL.landmarkInfo() : null,
    features: (()=>{ try {
      const D = GL.deco || null, W = GL.wallsSteel || null, F = GL.fx || null;
      return { deco: D ? { tier:D.tier ?? null, n:D.n ?? null, extraCalls:D.extraCalls ?? null, glowCount:D.glowCount ?? null, shadowCount:D.shadowCount ?? null } : null,
        wallsSteel: W ? { count:(typeof W.count === 'number' ? W.count : null) } : null,
        fx: F ? { smokeAtlas:!!F.smokeAtlas, trailExists:!!F.trail, casingsExists:!!F.casings, trailActive:F.trail ? (F.trail.active ?? null) : null, casingsActive:F.casings ? (F.casings.active ?? null) : null } : null };
    } catch(e) { return { err:String(e) }; } })(),
    errs: window.__BERR.slice(0, 12), console: window.__BCON.slice(0, 12) };
} catch(e) { return { ok:false, err:String(e) + ' | ' + String(e.stack || '').split('\\n').slice(0,4).join(' | ') }; } })()`;

const FP_EXPR = `(() => {
  try {
    const R = (v) => (typeof v === 'number' && isFinite(v)) ? +v.toFixed(4) : v;
    const eo = enemies.map(e => Object.assign({}, e));
    const state = { S: Object.assign({}, S), P: Object.assign({}, P), enemies: eo, bullets: bullets.map(b => Object.assign({}, b)), spawnQ: spawnQ.map(q => Object.assign({}, q)), spawnLater: spawnLater.map(q => Object.assign({}, q)), decals: decals.map(d => ({x:R(d.x),y:R(d.y),r:R(d.r)})), taken: Object.assign({}, taken), partsN: parts.length, cards: (cards||[]).map(c => c && c.id), flowDirty: !!flowDirty };
    return JSON.stringify(state, (k, v) => typeof v === 'number' ? R(v) : v);
  } catch(e) { return 'ERR:' + String(e); }
})()`;

/* 与 tools/shots-art-v43.mjs 的 BOSS_PREP 同式：清自然 BOSS/出怪队列 → makeEnemy 摆 BOSS(P.x-70,P.y-300,shield,hp55%,charge0.9)
 * + sniper/fast/heavy/grunt 各一台；仅探针内存摆位，用于与 v43 gate2 play_boss 同构图对照。 */
const BOSS_PREP_JS = `(() => { try {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].type === 'boss') enemies.splice(i, 1);
  spawnQ.length = 0;
  const b = makeEnemy('boss', P.x - 70, P.y - 300, 'shield');
  b.spawn = 0; b.spd = 0; b.cd = 99; b.hp = Math.round(b.maxhp * 0.55 * 10) / 10; b.charge = 0.90; b.tang = Math.atan2(P.y - b.y, P.x - b.x);
  enemies.push(b);
  for (const [t, dx, dy] of [['sniper', 60, -36], ['fast', -56, 36], ['heavy', 48, 58], ['grunt', -46, -48]]) {
    const e = makeEnemy(t, b.x + dx, b.y + dy, 'none'); e.spawn = 0; e.spd = 0; e.cd = 99; e.hp = Math.round(e.maxhp * 0.6 * 10) / 10; enemies.push(e);
  }
  return { ok: true, bosses: enemies.filter(e => e.type === 'boss').length, enemies: enemies.length, bossHp: b.hp, bossMax: b.maxhp, shieldMax: b.shieldMax, charge: b.charge, ang:+b.ang.toFixed(3), tang:+b.tang.toFixed(3) };
} catch (e) { return { ok: false, err: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; } })()`;

const CLUTTER_PREP_JS = `(() => { try {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].type === 'boss') enemies.splice(i, 1);
  spawnQ.length = 0;
  const b = makeEnemy('boss', P.x - 55, P.y - 270, 'shield');
  b.spawn = 0; b.spd = 0; b.cd = 99; b.hp = Math.round(b.maxhp * 0.43 * 10) / 10; b.charge = 0.55; b.phase2 = true; b.phase2T = 0.50; b.tang = Math.atan2(P.y - b.y, P.x - b.x); b.bossAtk = 1;
  enemies.push(b);
  const defs = [['heavy',-165,-45],['heavy',155,-70],['sniper',-110,60],['sniper',120,70],['fast',-190,130],['fast',80,160],['grunt',-40,185],['grunt',195,195],['grunt',-160,-140],['grunt',175,-165]];
  for (const [t, dx, dy] of defs) {
    const e = makeEnemy(t, b.x + dx, b.y + dy, 'none'); e.spawn = 0; e.spd = 0; e.cd = 99; e.hp = Math.round(e.maxhp * 0.62 * 10) / 10; e.charge = t === 'sniper' ? 0.55 : 0; e.tang = Math.atan2(P.y - e.y, P.x - e.x); enemies.push(e);
  }
  return { ok: true, bosses: enemies.filter(e => e.type === 'boss').length, enemies: enemies.length, normals: enemies.length - 1, bossPhase2: b.phase2, bossPhase2T: b.phase2T };
} catch (e) { return { ok: false, err: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; } })()`;

const clearPrepJs = (shield) => `(() => { try {
  enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0; parts.length = 0; lights.length = 0; decals.length = 0; pops.length = 0;
  const b = makeEnemy('boss', P.x, P.y - 448, ${JSON.stringify(shield ? 'shield' : 'none')});
  b.spawn = 0; b.spd = 0; b.cd = 99; b.hp = Math.round(b.maxhp * 0.72 * 10) / 10; b.charge = 0; b.ang = 0; b.tang = 0;
  enemies.push(b);
  if(typeof GL !== 'undefined' && GL && GL.fx){ for(const r of GL.fx.rings) r.t0 = -1; for(const f of GL.fx.fires) f.t0 = -1; GL.fx.parts.length = 0; }
  return { ok: true, bosses: 1, enemies: 1, bossX:b.x, bossY:b.y, bossAng:b.ang, bossTang:b.tang, hp:+b.hp.toFixed(2), maxhp:+b.maxhp.toFixed(2), shield:b.shieldMax||0 };
} catch (e) { return { ok: false, err: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; } })()`;

async function captureOne(name) {
  const shot = SHOTS[name];
  const t0 = Date.now();
  const browser = await launchBrowser({ headed: false, width: VW, height: VH, dsf: 1 });
  const pageErrors = [], consoleMsgs = [];
  try {
    await browser.setViewport(VW, VH, 1);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: HOLD_SRC });
    browser.on('Runtime.exceptionThrown', (p) => pageErrors.push(String(p.exceptionDetails && (p.exceptionDetails.exception && p.exceptionDetails.exception.description || p.exceptionDetails.text))));
    browser.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning') consoleMsgs.push(p.type + ':' + (p.args || []).map(a => String(a.value !== undefined ? a.value : a.description || '')).join(' ')); });
    browser.on('Log.entryAdded', (p) => { if (p.entry && (p.entry.level === 'error')) pageErrors.push('log:' + p.entry.text); });
    await browser.send('Log.enable');
    const params = { ...BASE, ...shot };
    const qs = Object.entries(params).filter(([k]) => !['stage','p2t'].includes(k)).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    const url = pathToFileURL(path.resolve(ROOT, FILE)).href + '?' + qs;
    await browser.navigate(url);
    let ready = false;
    for (let i = 0; i < 180; i++) {
      ready = await browser.ev(`(() => { try { return typeof S !== 'undefined' && !!S && !!S.mode && typeof GL !== 'undefined'; } catch (e) { return false; } })()`);
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw new Error('页面未就绪: ' + url);
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    const cls = classifyGpu(gpu);
    if (!cls.hardware && !ALLOW_SW) throw new Error(`非硬件 GPU: ${gpu && gpu.renderer}（--allow-software=1 可放行）`);
    const prep = await browser.ev(`(() => { try {
      window.__ORIG_UPDATE = update;
      let gridDump = null;
      if (${DUMP_GRID ? 'true' : 'false'}) { const rows = []; for (let y = 0; y < GH; y++) { let s = ''; for (let x = 0; x < GW; x++) s += '.#S~g'[grid[y*GW+x]] || '?'; rows.push(s); } gridDump = rows; }
      update = function(){};
      const q0 = window.__BPUMP(4, 1000/60);
      return { ok:true, queue:q0, grid:gridDump, errs:window.__BERR.slice(0,10), console:window.__BCON.slice(0,10) };
    } catch(e){ return { ok:false, err:String(e) + ' | ' + String(e.stack || '').split('\\n').slice(0,4).join(' | ') }; } })()`);
    if (!prep || !prep.ok) throw new Error('渲染泵失败: ' + JSON.stringify(prep));
    if (shot.zoom !== undefined) {
      const zr = await browser.ev(`(() => { try { OPT.zoom = ${Number(shot.zoom)}; ZS = K * OPT.zoom; computeView(0); if(typeof GL !== 'undefined' && GL && GL.camera) glUpdateCamera(); return { ok:true, zoom:OPT.zoom, ZS, vx0:+vx0.toFixed(2), vy0:+vy0.toFixed(2) }; } catch(e){ return { ok:false, err:String(e) }; } })()`);
      if (!zr || !zr.ok) throw new Error('zoom 布景失败: ' + JSON.stringify(zr));
      prep.zoomApply = zr;
    }
    let stageLog = null;
    const stageBase = String(shot.stage || '');
    if (stageBase === 'boss_prep' || stageBase === 'boss_phase2') {
      stageLog = await browser.ev(BOSS_PREP_JS);
      if (!stageLog || !stageLog.ok) throw new Error('BOSS 固定构图失败: ' + JSON.stringify(stageLog));
      if (stageBase === 'boss_prep') { await browser.ev('window.__BPUMP(3, 1000/60)'); stageLog.mode = 'boss_prep'; }
    } else if (stageBase === 'boss_clutter') {
      stageLog = await browser.ev(CLUTTER_PREP_JS);
      if (!stageLog || !stageLog.ok) throw new Error('混战布景失败: ' + JSON.stringify(stageLog));
      await browser.ev('window.__BPUMP(3, 1000/60)'); stageLog.mode = 'boss_clutter';
    } else if (stageBase === 'boss_clear' || stageBase === 'boss_clear_ph2') {
      stageLog = await browser.ev(clearPrepJs(!!shot.shield));
      if (!stageLog || !stageLog.ok) throw new Error('开阔地布景失败: ' + JSON.stringify(stageLog));
      if (stageBase === 'boss_clear') { await browser.ev('window.__BPUMP(3, 1000/60)'); stageLog.mode = 'boss_clear'; }
    } else {
      await browser.ev('window.__BPUMP(3, 1000/60)');
    }
    if (stageBase === 'boss_phase2' || stageBase === 'boss_clear_ph2') {
      stageLog = await browser.ev(`(() => { try {
        let b = enemies.find(e => e.type === 'boss' && e.spawn <= 0);
        if(!b) return { ok:false, err:'no live boss at freeze' };
        const hpBefore = b.hp, p2Before = !!b.phase2;
        b.hp = b.maxhp * bossPhase2Threshold() * 0.995;
        window.__ORIG_UPDATE(1/60); // 原玩法自然触发 phase2（只在探针内存中）
        if(!b.phase2) return { ok:false, err:'phase2 did not trigger naturally' };
        b.phase2T = ${Number(shot.p2t || 0)};
        // 清理原过渡的横幅/闪屏/旧粒子，仅保留二阶段结构状态供静态对照（探针临时内存）
        S.bannerT = 0; S.banner = ''; flashA = 0; hitstop = 0; shakeMag = 0;
        parts.length = 0; lights.length = 0;
        if(typeof GL !== 'undefined' && GL && GL.fx){ try { for(const r of GL.fx.rings) r.t0 = -1; for(const f of GL.fx.fires) f.t0 = -1; for(const m of GL.fx.muzzles){ m.until = -1; if(m.mesh) m.mesh.visible = false; } GL.fx.parts.length = 0; } catch(e){} }
        update = function(){};
        window.__BPUMP(3, 1000/60);
        return { ok:true, mode:${JSON.stringify(stageBase)}, hpBefore:+hpBefore.toFixed(2), p2Before, hpAfter:+b.hp.toFixed(2), phase2:b.phase2, phase2T:b.phase2T, threshold:bossPhase2Threshold(), errs:window.__BERR.slice(0,10), console:window.__BCON.slice(0,10) };
      } catch(e){ return { ok:false, err:String(e) + ' | ' + String(e.stack || '').split('\\n').slice(0,4).join(' | ') }; } })()`);
      if (!stageLog || !stageLog.ok) throw new Error('阶段布景失败: ' + JSON.stringify(stageLog));
    }
    await sleep(400);
    const info = await browser.ev(STATE_EXPR);
    const fpRaw = await browser.ev(FP_EXPR);
    const fpSha = fpRaw && !fpRaw.startsWith('ERR:') ? crypto.createHash('sha256').update(fpRaw).digest('hex') : null;
    const shotRes = await browser.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const buf = Buffer.from(shotRes.data, 'base64');
    const dim = pngSize(buf);
    fs.mkdirSync(OUT, { recursive: true });
    const fn = `${TAG}_${name}.png`;
    fs.writeFileSync(path.join(OUT, fn), buf);
    const rec = {
      name, file: fn, url, params, viewport: { W: VW, H: VH },
      gpu: { renderer: gpu && gpu.renderer, vendor: gpu && gpu.vendor, hardware: !!(cls && cls.hardware) },
      png: { w: dim && dim.w, h: dim && dim.h, bytes: buf.length, sha256: sha256(buf) },
      prep: { queue: prep.queue, grid: prep.grid, errs: prep.errs, console: prep.console }, stageLog, info, fpSha, fpRaw: fpRaw ? fpRaw.slice(0, 240) + (fpRaw.length > 240 ? '…' : '') : fpRaw,
      pageErrors, consoleMsgs, elapsedSec: +((Date.now() - t0) / 1000).toFixed(1),
    };
    fs.writeFileSync(path.join(OUT, fn.replace(/\.png$/, '.json')), JSON.stringify(rec, null, 2));
    const b = info && info.boss; const ren = info && info.render;
    console.log(`${name.padEnd(20)} ${dim && dim.w}x${dim && dim.h} ${(buf.length / 1024).toFixed(0)}KB wave=${info && info.wave} theme=${info && info.theme} boss=${b ? (b.x + ',' + b.y + ' ph2=' + b.phase2 + ' p2T=' + b.phase2T) : 'none'} calls=${ren && ren.calls} tris=${ren && ren.triangles} errs=${(info && info.errs || []).length + pageErrors.length} fp=${fpSha && fpSha.slice(0, 12)} (${rec.elapsedSec}s)`);
    if ((info && info.errs || []).length || pageErrors.length) console.log('   ERRS:', JSON.stringify({ pump: info && info.errs, page: pageErrors.slice(0, 5), console: (info && info.console || []).slice(0, 5) }));
    return rec;
  } finally { await browser.close(); }
}

const results = [];
for (const n of names) {
  try { results.push(await captureOne(n)); }
  catch (e) { console.error(`[FAIL] ${n}: ${e.message}`); results.push({ name: n, error: e.message }); }
}
fs.mkdirSync(OUT, { recursive: true });
const fileSha = sha256(fs.readFileSync(path.resolve(ROOT, FILE)));
const toolSha = sha256(fs.readFileSync(new URL(import.meta.url)));
fs.writeFileSync(path.join(OUT, '_run.json'), JSON.stringify({ file: FILE, fileSha256: fileSha, fileBytes: fs.statSync(path.resolve(ROOT, FILE)).size, tag: TAG, at: new Date().toISOString(), node: process.version, toolSha256: toolSha, results }, null, 2));
const failed = results.filter(r => r.error);
console.log(`done: ${results.length - failed.length}/${results.length} ok${failed.length ? ' FAILED: ' + failed.map(f => f.name).join(',') : ''}`);
console.log(`candidate ${FILE} sha256=${fileSha} bytes=${fs.statSync(path.resolve(ROOT, FILE)).size}`);
process.exit(failed.length ? 1 : 0);
