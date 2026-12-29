#!/usr/bin/env node
/* shots-art-v43.mjs — P1a 三方向美术对比图 + v42 近似基线 + 低亮度模拟源图采集
 *
 * 用法：
 *   node tools/shots-art-v43.mjs --outdir=shots/v43_art_directions/final
 *   node tools/shots-art-v43.mjs --outdir=shots/_artdebug --only=rustforge_play
 *   node tools/shots-art-v43.mjs --outdir=shots/v43_art_directions/final --skip-v42
 *
 * 固定参数（v43）：auto=1&wave=7&ff=240&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=<rustforge|gilded|forged>
 *   - zoom=1.4 在 v43 里不是 URL 解析项，但 OPT.zoom 默认就是 1.4，探针记录实际值。
 *   - ?ff=240 由页面原生同步快进（4s），随后探针冻结 update 让场景固定。
 * 截图流程：加载 → 等就绪(250ms 首帧) → 可选 prep（选卡/预警）→ settleMs 实时帧 →
 *           update=function(){} → 等 350ms → 覆盖 requestAnimationFrame 停掉循环 → 等 300ms → Page.captureScreenshot
 *   （CDP 在持续 240Hz 渲染时截图可能久等/卡住，停 rAF 后合成器稳定，配合 cdp-lite 的无上限 WS 可稳定拿到 3–7MB PNG）
 * 每张记录：完整 URL、参数、GPU 串、视口、场景状态、控制台/异常错误、PNG 实测尺寸与字节数、
 *           玩家/敌人设备像素 bbox、HUD 面板与文字 ROI、在场预警几何（供 lowlight-v43.py 测对比度）。
 */
import fs from 'node:fs';
import os from 'node:os';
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
const OUTDIR = path.resolve(ROOT, A.outdir || 'shots/v43_art_directions/final');
const W = +(A.width || 2560), H = +(A.height || 1600), DPR = +(A.dpr || 1);
const V43 = A.file || 'index.v43.html';
const V42 = A.file42 || 'index.v42.html';
const HEADED = A.headed === true || A.headed === '1';
const ALLOW_SW = A['allow-software'] === true || A['allow-software'] === '1';
const SEED = 43;

const BASE_Q = { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: SEED };
const DIRS = [
  { key: 'rustforge', art: 'rustforge', id: 'A', label: 'A · 锈炉余烬 RUSTFORGE' },
  { key: 'gilded', art: 'gilded', id: 'B', label: 'B · 熔金黎明 GILDED FOUNDRY' },
  { key: 'forged', art: 'forged', id: 'C', label: 'C · 铸钢写实 FORGED REALISM' },
];

const CARDS_PREP = "enemies=[]; spawnQ=[]; S.mode='play'; checkWave(); return {ok:true, mode:S.mode, cards:(typeof cards!=='undefined' && cards)?cards.length:0};";
/* v42 没有 ?seed= 解析：用 document-start 注入同款 mulberry32(43)，让 v42 走与 v43 ?seed=43 相同的随机序列
 * （随机地图/敌人类型/位置/弹丸散布对齐，仅渲染层不同）。v43 本身用页面原生 ?seed=43，不注入。 */
const MULBERRY43 = `(() => { let s = 43 >>> 0; Math.random = function(){ s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;
/* 预警场景：不改绘制代码，只把在场敌人临时置为「出生预警环 / 狙击蓄力」状态，让游戏原有预警绘制出现在画面里 */
const ALERTS_PREP = `(() => { try {
  const live = enemies.filter(e => e.spawn <= 0).sort((a,b) => Math.hypot(a.x-P.x,a.y-P.y) - Math.hypot(b.x-P.x,b.y-P.y));
  if (live[0]) { live[0].type = 'sniper'; live[0].charge = 0.40; live[0].tang = Math.atan2(P.y - live[0].y, P.x - live[0].x); }
  if (live[1]) live[1].spawn = 0.50;
  if (live[2]) live[2].spawn = 0.30;
  if (live[3]) live[3].spawn = 0.62;
  return {ok:true, staged: live.slice(0,4).map(e => ({type:e.type, spawn:+(+e.spawn).toFixed(2), charge:+(+(e.charge||0)).toFixed(2)}))};
} catch(e) { return {ok:false, err:String(e)}; } })()`;

/* Gate2 BOSS 固定构图：清掉自然 BOSS/出怪队列，用 makeEnemy 摆一台带 shield 词缀、hp 55%、蓄力 0.9 的 BOSS（P.x-70, P.y-300），
 * 另配 sniper/fast/heavy/grunt 各一台；不改游戏代码，仅固定构图以核对 D7 高度/血条/护盾泡/核心球对齐 */
const BOSS_PREP = `(() => { try {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].type === 'boss') enemies.splice(i, 1);
  spawnQ.length = 0;
  const b = makeEnemy('boss', P.x - 70, P.y - 300, 'shield');
  b.spawn = 0; b.spd = 0; b.cd = 99; b.hp = Math.round(b.maxhp * 0.55 * 10) / 10; b.charge = 0.90; b.tang = Math.atan2(P.y - b.y, P.x - b.x);
  enemies.push(b);
  for (const [t, dx, dy] of [['sniper', 60, -36], ['fast', -56, 36], ['heavy', 48, 58], ['grunt', -46, -48]]) {
    const e = makeEnemy(t, b.x + dx, b.y + dy, 'none'); e.spawn = 0; e.spd = 0; e.cd = 99; e.hp = Math.round(e.maxhp * 0.6 * 10) / 10; enemies.push(e);
  }
  return { ok: true, bosses: enemies.filter(e => e.type === 'boss').length, enemies: enemies.length, bossHp: b.hp, bossMax: b.maxhp, shieldMax: b.shieldMax, charge: b.charge };
} catch (e) { return { ok: false, err: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; } })()`;

/* Gate2 敌型轮廓对照：清场后固定摆 grunt/fast/sniper/heavy 各一台在玩家上方一排（间距 110 世界 px，朝上），spd=0 保持不动 */
const ENEMY_TYPES_PREP = `(() => { try {
  enemies.length = 0; spawnQ.length = 0;
  const defs = [['grunt', -165, -205], ['fast', -55, -205], ['sniper', 55, -205], ['heavy', 165, -205]];
  for (const [t, dx, dy] of defs) {
    const e = makeEnemy(t, P.x + dx, P.y + dy, 'none');
    e.spawn = 0; e.spd = 0; e.cd = 99; e.charge = 0; e.ang = -Math.PI / 2; e.tang = -Math.PI / 2; enemies.push(e);
  }
  return { ok: true, n: enemies.length, types: enemies.map(e => e.type) };
} catch (e) { return { ok: false, err: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; } })()`;

/* Gate3 水面倒影验证：找一个「北侧为空地」的水瓦片（yaw=0 时屏幕上方 = -y），把玩家放到水面上、heavy 放到北侧空地，
 * 场景形成玩家/敌车在水面上的倒影；不改绘制代码，仅摆位（固定参数其余不变）。 */
/* 注意：写成语句序列（末尾 return），captureOne 的 try 包装才会把结果作为 prepResult 记录。 */
const WATER_PREP = `let best = null;
  for (let gy = 3; gy < GH - 3 && !best; gy++) for (let gx = 2; gx < GW - 2; gx++) {
    if (grid[gy*GW+gx] !== WATER) continue;
    const tN = grid[(gy-1)*GW+gx];
    if (tN === BRICK || tN === STEEL || tN === WATER) continue;
    best = { gx: gx, gy: gy }; break;
  }
  if (!best) return { ok: false, err: 'no water tile with empty north neighbor' };
  enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const cx = (best.gx + 0.5) * T, cy = (best.gy + 0.5) * T;
  P.x = cx; P.y = cy + 0.35 * T; P.vx = 0; P.vy = 0;
  const hx = cx, hy = (best.gy - 0.80) * T;
  const e = makeEnemy('heavy', hx, hy, 'none');
  e.spawn = 0; e.spd = 0; e.cd = 99; e.charge = 0; e.ang = Math.PI / 2; e.tang = Math.PI / 2; enemies.push(e);
  const g = makeEnemy('grunt', cx + 1.15 * T, hy - 0.05 * T, 'none');
  g.spawn = 0; g.spd = 0; g.cd = 99; g.charge = 0; g.ang = Math.PI / 2; g.tang = Math.PI / 2; enemies.push(g);
  return { ok: true, tile: best, T: T, heavy: [hx, hy], player: [P.x, P.y] };`;

/* P1b-4 FX3 爆炸分层摆位：清场（留 1 台远处静止 grunt 防 checkWave 切选卡），爆炸中心在玩家东北 (P.x+110, P.y-150) 空地；
 * 之后由 settleMs 控制爆炸年龄（glFxUpdate 用 S.t 推进），冻结时再由 glStats.fx 记录真实 fireAge/ringAge。 */
const BOOM_PREP = `enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d);
  const bx = P.x + 110, by = P.y - 150;
  explode(bx, by, 1.4, '#ffb060');
  return { ok: true, bx: bx, by: by, t0: S.t, enemies: enemies.length };`;
/* FX3 爆炸叠在玩家脚下（中心 = 玩家）：验证近玩家淡出 + 贴地深度遮挡下玩家仍清晰 */
const BOOM_PLAYER_PREP = `enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d);
  explode(P.x, P.y, 1.15, '#ffb060');
  return { ok: true, x: P.x, y: P.y, t0: S.t, enemies: enemies.length };`;
/* FX1 炮口焰逐帧（寿命 0.075s）：清场 → 炮管指向正上 (P.tang=-PI/2) → 调 muzzleSmoke（真实开火调用点）→ 把槽位 t0 拨到 S.t-age → 立刻冻结 update；
 * glFxUpdate 用 now=S.t，S.t 被冻结 → 火焰年龄与挂点稳定，可截到 3 个图集帧。 */
function muzzlePrep(age) {
  return `enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d);
  P.tang = -Math.PI / 2;
  muzzleSmoke(P.x, P.y, P.tang, 1);
  let _m = null; for (const m of (GL && GL.fx ? GL.fx.muzzles : [])) { if (_m === null || (m.t0 || 0) > (_m.t0 || 0)) _m = m; }
  if (_m) { _m.t0 = S.t - ${age}; _m.until = S.t - ${age} + 0.075; }
  update = function(){};
  let _pd = null; if (_m) { const _q = projectDevice(_m.x, _m.y, 14.2); if (_q) _pd = [+_q.x.toFixed(1), +_q.y.toFixed(1)]; }
  return { ok: !!_m, age: ${age}, ang: P.tang, mx: _m ? _m.x : null, my: _m ? _m.y : null, dev: _pd, tt: S.t, muzzleSlots: GL && GL.fx ? GL.fx.muzzles.length : -1 };`;
}
/* Gate5 多爆炸同屏（f1 过曝记录）：清场（留 1 台远处静止 grunt 防 checkWave），在玩家上方扇形同时触发 6 次 explode；settleMs 控制年龄。 */
const MULTIBOOM_PREP = `enemies.length = 0; spawnQ.length = 0; spawnLater.length = 0; bullets.length = 0;
  const _d = makeEnemy('grunt', P.x + 330, P.y - 260, 'none'); _d.spawn = 0; _d.spd = 0; _d.cd = 99; enemies.push(_d);
  const offs = [[-260, -210], [-130, -170], [0, -200], [130, -170], [260, -210], [210, -50]];
  for (const o of offs) explode(P.x + o[0], P.y + o[1], 1.15, '#ffb060');
  return { ok: true, n: offs.length, offsets: offs, t0: S.t };`;

function buildShots() {
  const list = [];
  for (const d of DIRS) {
    const q = { ...BASE_Q, art: d.art };
    list.push({ key: `${d.key}_play`, dir: d.art, label: d.label, file: `v43_${d.key}_wave07_ff240_q2_yaw0_seed43_play.png`, page: V43, query: q, prep: null, settleMs: 250, kind: 'play', note: '游戏画面（HUD 同帧）' });
    list.push({ key: `${d.key}_cards`, dir: d.art, label: d.label, file: `v43_${d.key}_wave07_ff240_q2_yaw0_seed43_cards.png`, page: V43, query: q, prep: CARDS_PREP, settleMs: 1300, kind: 'cards', note: '选卡界面（HUD 同帧：wave7 清场触发 checkWave；留 1.3s 让入场动画停稳）' });
  }
  // 方向 A 的预警可读性场景（供 low-light 测量预警圈/狙击线对比度）
  list.push({ key: 'rustforge_alerts', dir: 'rustforge', label: 'A · 锈炉余烬 RUSTFORGE', file: 'v43_rustforge_wave07_ff240_q2_yaw0_seed43_alerts.png', page: V43, query: { ...BASE_Q, art: 'rustforge' }, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: '预警验证场景：在场敌人临时置 spawn/charge 触发原有预警绘制（只用于可读性测量）' });
  // v42 近似基线（无 seed/art/zoom 解析；zoom 默认 1.4）
  if (!A['skip-v42']) {
    const q42 = { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0 };
    list.push({ key: 'v42_play', dir: 'v42', label: 'v42 基线（同参数近似机位 + 注入 mulberry32(43)）', file: 'v42_ref_wave07_ff240_q2_yaw0_play.png', page: V42, query: q42, prep: null, settleMs: 250, kind: 'play', seedInject: true, note: 'v42 无 seed/art 参数：探针在 document-start 注入同款 mulberry32(43)；因 v42/v43 初始化阶段 RNG 消耗点不同，地图/敌位与 v43 仍不同（近似机位：zoom 默认 1.4、tilt 33、yaw 0）；两次取景（未注入/注入）选此张（敌人可见、构图接近）' });
    list.push({ key: 'v42_cards', dir: 'v42', label: 'v42 基线（同参数近似机位 + 注入 mulberry32(43)）', file: 'v42_ref_wave07_ff240_q2_yaw0_cards.png', page: V42, query: q42, prep: CARDS_PREP, settleMs: 1300, kind: 'cards', seedInject: true, note: 'v42 选卡界面同参数近似（注入 mulberry32(43)）；抽卡内容与 v43 各方向不同，仅对比 UI 样式与场景底图' });
  }
  return list;
}

/* P1b-1 Gate 复测清单（rustforge 可读性加固后）：play/cards/alerts + 玩家模拟重复采样 4 次 + qlt0 + gl0 + 四主题 */
function buildGateShots() {
  const B = { ...BASE_Q, art: 'rustforge' };
  const list = [];
  const mk = (o) => ({ page: V43, dir: 'rustforge', label: 'A · 锈炉余烬 RUSTFORGE', ...o });
  list.push(mk({ key: 'gate_play', file: 'gate1_rustforge_wave07_ff240_q2_yaw0_seed43_play.png', query: B, prep: null, settleMs: 250, kind: 'play', note: 'Gate 主图 play（与 W7 同法：就绪+250ms → settle 250ms → 冻结 → 停 rAF → 截图）' }));
  list.push(mk({ key: 'gate_cards', file: 'gate1_rustforge_wave07_ff240_q2_yaw0_seed43_cards.png', query: B, prep: CARDS_PREP, settleMs: 1300, kind: 'cards', note: 'Gate 选卡（HUD 同帧；manifest 含卡片标题/描述 ROI）' }));
  list.push(mk({ key: 'gate_alerts', file: 'gate1_rustforge_wave07_ff240_q2_yaw0_seed43_alerts.png', query: B, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: 'Gate 预警场景（沿用 W7 ALERTS_PREP：最近敌人 sniper/charge=0.40 + 3 个 spawn）' }));
  for (const [ms, tag] of [[600, 'r2'], [1000, 'r3'], [1500, 'r4'], [2000, 'r5']]) {
    list.push(mk({ key: 'gate_play_' + tag, file: `gate1_rustforge_wave07_ff240_q2_yaw0_seed43_play_${tag}.png`, query: B, prep: null, settleMs: ms, kind: 'play', note: `Gate 玩家模拟后重复采样（独立加载，settle=${ms}ms 相位）` }));
  }
  const Q0 = { ...BASE_Q, art: 'rustforge', qlt: 0 };
  list.push(mk({ key: 'gate_q0_play', file: 'gate1_rustforge_wave07_ff240_q0_yaw0_seed43_play.png', query: Q0, prep: null, settleMs: 250, kind: 'play', note: 'qlt=0 低画质 play（无 Bloom/反射/512 阴影）' }));
  list.push(mk({ key: 'gate_q0_alerts', file: 'gate1_rustforge_wave07_ff240_q0_yaw0_seed43_alerts.png', query: Q0, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: 'qlt=0 低画质 alerts（同上 ALERTS_PREP）' }));
  const G0 = { ...BASE_Q, art: 'rustforge', gl: 0 };
  list.push(mk({ key: 'gate_gl0_play', file: 'gate1_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play.png', query: G0, prep: null, settleMs: 250, kind: 'play', note: 'gl=0 Canvas2D 回退 play（ROI 用 projectDevice/worldTf 投影）' }));
  list.push(mk({ key: 'gate_gl0_play_calm', file: 'gate1_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_calm.png', query: G0, prep: null, settleMs: 1, kind: 'play', note: 'gl=0 Canvas2D 回退 play 平静相位对照（settle≈0，用于区分受击闪烁对 2D 玩家对比度的影响）' }));
  list.push(mk({ key: 'gate_gl0_play_early', file: 'gate1_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_play_early.png', query: { ...G0, ff: 120 }, prep: null, settleMs: 1, kind: 'play', note: 'gl=0 Canvas2D 回退 play 更早相位（ff=120≈2s，避开受击闪白/闪烁，专用于 2D 可读性对照）' }));
  for (const [w, k, cn] of [[12, 'swamp', '泥沼'], [17, 'ruins', '废墟'], [25, 'sandstone', '砂岩'], [27, 'wilds', '荒野']]) {
    list.push(mk({ key: 'gate_theme_' + k, file: `gate1_rustforge_wave${String(w).padStart(2, '0')}_ff240_q2_yaw0_seed43_play_${k}.png`, query: { ...BASE_Q, art: 'rustforge', wave: w }, prep: null, settleMs: 250, kind: 'play', note: `主题 ${cn}（wave=${w}：S.theme=floor((wave-1)/5)%5；其余参数同固定值）` }));
  }
  return list;
}

/* P1b-2 Gate2 清单（模型/材质后）：主三张 + 平静×3/受击×4 + BOSS wave10 自然/固定构图 + wave25 多车 + qlt0×2 + gl0×3 + 四主题 + 敌型排排站 */
function buildGate2Shots() {
  const B = { ...BASE_Q, art: 'rustforge' };
  const list = [];
  const mk = (o) => ({ page: V43, dir: 'rustforge', label: 'A · 锈炉余烬 RUSTFORGE', ...o });
  const F = (tag) => `gate2_rustforge_wave07_ff240_q2_yaw0_seed43_${tag}.png`;
  list.push(mk({ key: 'g2_play', file: F('play'), query: B, prep: null, settleMs: 250, kind: 'play', note: 'Gate2 主图 play（固定参数，平静相位）' }));
  list.push(mk({ key: 'g2_cards', file: F('cards'), query: B, prep: CARDS_PREP, settleMs: 1300, kind: 'cards', note: 'Gate2 选卡（HUD 同帧；含卡面标题/描述 ROI）' }));
  list.push(mk({ key: 'g2_alerts', file: F('alerts'), query: B, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: 'Gate2 预警场景（沿用 W7 ALERTS_PREP）' }));
  list.push(mk({ key: 'g2_play_calm2', file: F('play_calm2'), query: B, prep: null, settleMs: 600, kind: 'play', note: '玩家模拟重复：平静相位 reload #2（settle 600ms）' }));
  list.push(mk({ key: 'g2_play_calm3', file: F('play_calm3'), query: B, prep: null, settleMs: 1000, kind: 'play', note: '玩家模拟重复：平静相位 reload #3（settle 1000ms）' }));
  for (const [ms, i] of [[1500, 1], [1900, 2], [2300, 3], [2700, 4], [2900, 5], [3100, 6], [3300, 7], [3500, 8], [3700, 9]]) {
    list.push(mk({ key: `g2_play_hit${i}`, file: F(`play_hit${i}`), query: B, prep: null, settleMs: ms, kind: 'play', note: `玩家模拟重复：受击相位尝试 #${i}（settle ${ms}ms；按 manifest 的 hp/inv 归类，hp<3 或 inv>0 记为受击相位）` }));
  }
  list.push(mk({ key: 'g2_boss_w10_natural', file: 'gate2_rustforge_wave10_ff240_q2_yaw0_seed43_play_natural.png', query: { ...B, wave: 10 }, prep: null, settleMs: 250, kind: 'play', note: 'wave10 自然 BOSS（ff=240，不摆位；核对自然刷新下 boss 在场）' }));
  list.push(mk({ key: 'g2_boss_w10', file: 'gate2_rustforge_wave10_ff240_q2_yaw0_seed43_play_boss.png', query: { ...B, wave: 10 }, prep: BOSS_PREP, settleMs: 250, kind: 'play', note: 'wave10 BOSS 固定构图（makeEnemy 摆位 + shield 词缀 + hp55% + charge0.9；D7 高度/血条/护盾泡/核心对齐核对）' }));
  list.push(mk({ key: 'g2_wave25', file: 'gate2_rustforge_wave25_ff420_q2_yaw0_seed43_play.png', query: { ...B, wave: 25, ff: 420 }, prep: null, settleMs: 250, kind: 'play', note: 'wave25 多车/多墙 + 材质缓存/能量缝（ff=420≈7s，砂岩主题）' }));
  const Q0 = { ...B, qlt: 0 };
  list.push(mk({ key: 'g2_q0_play', file: 'gate2_rustforge_wave07_ff240_q0_yaw0_seed43_play.png', query: Q0, prep: null, settleMs: 250, kind: 'play', note: 'qlt=0 低画质 smoke play（无贴图/无 env 路径；无报错 + 关键可读性记录）' }));
  list.push(mk({ key: 'g2_q0_alerts', file: 'gate2_rustforge_wave07_ff240_q0_yaw0_seed43_alerts.png', query: Q0, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: 'qlt=0 低画质 smoke alerts' }));
  const G0 = { ...B, gl: 0 };
  list.push(mk({ key: 'g2_gl0_calm', file: 'gate2_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_play_early.png', query: { ...G0, ff: 120 }, prep: null, settleMs: 1, kind: 'play', note: 'gl=0 Canvas2D 回退 平静相位（ff=120≈2s，inv<0）' }));
  list.push(mk({ key: 'g2_gl0_hit', file: 'gate2_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit1.png', query: G0, prep: null, settleMs: 250, kind: 'play', note: 'gl=0 受击相位尝试 #1（ff=240, settle 250ms）' }));
  list.push(mk({ key: 'g2_gl0_hit2', file: 'gate2_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit2.png', query: G0, prep: null, settleMs: 600, kind: 'play', note: 'gl=0 受击相位尝试 #2（ff=240, settle 600ms）' }));
  for (const [w, k, cn] of [[12, 'swamp', '泥沼'], [17, 'ruins', '废墟'], [25, 'sandstone', '砂岩'], [27, 'wilds', '荒野']]) {
    list.push(mk({ key: 'g2_theme_' + k, file: `gate2_rustforge_wave${String(w).padStart(2, '0')}_ff240_q2_yaw0_seed43_play_${k}.png`, query: { ...B, wave: w }, prep: null, settleMs: 250, kind: 'play', note: `主题 ${cn}（wave=${w}；其余参数同固定值；与 gate1 对比无进一步恶化）` }));
  }
  list.push(mk({ key: 'g2_enemy_types', file: 'gate2_rustforge_wave07_ff240_q2_yaw0_seed43_enemytypes.png', query: B, prep: ENEMY_TYPES_PREP, settleMs: 350, kind: 'play', note: '敌型轮廓对照：grunt / fast / sniper / heavy 各一台排排站（makeEnemy 固定摆位、spd=0、朝上）' }));
  return list;
}

/* P1b-3 Gate3 清单（P0 修复 + Step4 环境）：主三张 + 平静×3/受击尝试×6 + wave25 + 水面倒影×3 + qlt0×2 + gl0×4 + 五主题 + 备用平静帧 */
function buildGate3Shots() {
  const B = { ...BASE_Q, art: 'rustforge' };
  const list = [];
  const mk = (o) => ({ page: V43, dir: 'rustforge', label: 'A · 锈炉余烬 RUSTFORGE', ...o });
  const F = (tag) => `gate3_rustforge_wave07_ff240_q2_yaw0_seed43_${tag}.png`;
  list.push(mk({ key: 'g3_play', file: F('play'), query: B, prep: null, settleMs: 250, kind: 'play', note: 'Gate3 主图 play（固定参数，平静相位 #1）' }));
  list.push(mk({ key: 'g3_play_calm2', file: F('play_calm2'), query: B, prep: null, settleMs: 600, kind: 'play', note: '玩家模拟重复：平静相位 reload #2（settle 600ms）' }));
  list.push(mk({ key: 'g3_play_calm3', file: F('play_calm3'), query: B, prep: null, settleMs: 1000, kind: 'play', note: '玩家模拟重复：平静相位 reload #3（settle 1000ms）' }));
  list.push(mk({ key: 'g3_cards', file: F('cards'), query: B, prep: CARDS_PREP, settleMs: 1300, kind: 'cards', note: 'Gate3 选卡（HUD 同帧；含卡面标题/描述 ROI）' }));
  list.push(mk({ key: 'g3_alerts', file: F('alerts'), query: B, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: 'Gate3 预警场景（沿用 W7 ALERTS_PREP）' }));
  for (const [ms, i] of [[2700, 1], [3100, 2], [3300, 3], [3500, 4], [3700, 5], [4100, 6]]) {
    list.push(mk({ key: `g3_play_hit${i}`, file: F(`play_hit${i}`), query: B, prep: null, settleMs: ms, kind: 'play', note: `玩家模拟重复：受击相位尝试 #${i}（settle ${ms}ms；按 manifest hp/inv 归类，hp<3 或 inv>0 记为受击）` }));
  }
  list.push(mk({ key: 'g3_wave25', file: 'gate3_rustforge_wave25_ff420_q2_yaw0_seed43_play.png', query: { ...B, wave: 25, ff: 420 }, prep: null, settleMs: 250, kind: 'play', note: 'wave25 多车（ff=420≈7s，砂岩主题；P0-1 能量缝计数 + 100% 裁切取样 + P0 关闭核对）' }));
  list.push(mk({ key: 'g3_water', file: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_water_prep.png', query: B, prep: WATER_PREP, settleMs: 400, kind: 'play', note: 'P0-1.3 水面倒影验证帧 #1：玩家置于水瓦片、heavy/grunt 置于北侧空地（固定参数仅摆位）' }));
  list.push(mk({ key: 'g3_water_f2', file: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_water_prep_f2.png', query: B, prep: WATER_PREP, settleMs: 550, kind: 'play', note: '水面倒影验证帧 #2（同摆位，settle 550ms）' }));
  list.push(mk({ key: 'g3_water_f3', file: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_water_prep_f3.png', query: B, prep: WATER_PREP, settleMs: 700, kind: 'play', note: '水面倒影验证帧 #3（同摆位，settle 700ms）' }));
  const Q0 = { ...B, qlt: 0 };
  list.push(mk({ key: 'g3_q0_play', file: 'gate3_rustforge_wave07_ff240_q0_yaw0_seed43_play.png', query: Q0, prep: null, settleMs: 250, kind: 'play', note: 'qlt=0 低画质 smoke play' }));
  list.push(mk({ key: 'g3_q0_alerts', file: 'gate3_rustforge_wave07_ff240_q0_yaw0_seed43_alerts.png', query: Q0, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: 'qlt=0 低画质 smoke alerts' }));
  const G0 = { ...B, gl: 0 };
  list.push(mk({ key: 'g3_gl0_calm', file: 'gate3_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_play_early.png', query: { ...G0, ff: 120 }, prep: null, settleMs: 1, kind: 'play', note: 'gl=0 Canvas2D 回退 平静相位（ff=120≈2s，inv<0）' }));
  list.push(mk({ key: 'g3_gl0_hit1', file: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit1.png', query: G0, prep: null, settleMs: 250, kind: 'play', note: 'gl=0 受击相位尝试 #1（ff=240, settle 250ms）' }));
  list.push(mk({ key: 'g3_gl0_hit2', file: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit2.png', query: G0, prep: null, settleMs: 600, kind: 'play', note: 'gl=0 受击相位尝试 #2（ff=240, settle 600ms）' }));
  list.push(mk({ key: 'g3_gl0_hit3', file: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit3.png', query: G0, prep: null, settleMs: 2700, kind: 'play', note: 'gl=0 受击相位尝试 #3（ff=240, settle 2700ms）' }));
  list.push(mk({ key: 'g3_gl0_alerts', file: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_alerts.png', query: G0, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: 'gl=0 Canvas2D 回退 预警场景（2D 预警环/狙击线暗描边+亮芯验证；沿用 ALERTS_PREP）' }));
  for (const [w, k, cn] of [[12, 'swamp', '泥沼'], [17, 'ruins', '废墟'], [25, 'sandstone', '砂岩'], [27, 'wilds', '荒野']]) {
    list.push(mk({ key: 'g3_theme_' + k, file: `gate3_rustforge_wave${String(w).padStart(2, '0')}_ff240_q2_yaw0_seed43_play_${k}.png`, query: { ...B, wave: w }, prep: null, settleMs: 250, kind: 'play', note: `主题 ${cn}（wave=${w}；其余同固定参数；按 manifest hp/inv 判定平静/受击相位）` }));
  }
  list.push(mk({ key: 'g3_theme_swamp_calm', file: 'gate3_rustforge_wave12_ff240_q2_yaw0_seed43_play_swamp_calm.png', query: { ...B, wave: 12 }, prep: null, settleMs: 1300, kind: 'play', note: '泥沼平静相位备用帧（settle 1300ms，避开受击/爆炸瞬态）' }));
  list.push(mk({ key: 'g3_theme_wilds_calm', file: 'gate3_rustforge_wave27_ff240_q2_yaw0_seed43_play_wilds_calm.png', query: { ...B, wave: 27 }, prep: null, settleMs: 1300, kind: 'play', note: '荒野平静相位备用帧（settle 1300ms，避开帧内爆炸火光）' }));
  /* 补采轮（同 URL、同 ff=240；fastReady：ready 后不额外等 250ms，按 settleMs 立即冻结，用来在首次受击前取平静相位） */
  for (const [ms, i] of [[15, 1], [40, 2], [70, 3]]) {
    list.push(mk({ key: `g3_play_early${i}`, file: F(`play_early${i}`), query: B, prep: null, settleMs: ms, kind: 'play', fastReady: true, note: `玩家模拟：平静相位 reload #${i}（同 URL，ready 后 ${ms}ms 即冻结，取首次受击前相位）` }));
  }
  list.push(mk({ key: 'g3_alerts_early', file: F('alerts_early'), query: B, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: '预警场景平静帧（同 ALERTS_PREP，ready 后 15ms 冻结，避开受击闪白对对比度 ROI 的干扰）' }));
  list.push(mk({ key: 'g3_q0_play_early', file: 'gate3_rustforge_wave07_ff240_q0_yaw0_seed43_play_early.png', query: Q0, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'qlt=0 低画质 play 平静相位（ready 后 15ms 冻结）' }));
  for (const [w, k, cn] of [[12, 'swamp', '泥沼'], [17, 'ruins', '废墟'], [25, 'sandstone', '砂岩'], [27, 'wilds', '荒野']]) {
    list.push(mk({ key: 'g3_theme_' + k + '_early', file: `gate3_rustforge_wave${String(w).padStart(2, '0')}_ff240_q2_yaw0_seed43_play_${k}_early.png`, query: { ...B, wave: w }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: `主题 ${cn} 平静相位（wave=${w}；ready 后 15ms 冻结，避开受击/爆炸瞬态）` }));
  }
  /* 聚焦补采 #2（仅平静相位样本）：ff=240 时首次受击落在 simT≈4.3–4.8s，为拿到 3 次平静重载，
   * 后两次只用 ff=190（快进 3.17s）把相位提前到受击前；渲染参数不变。泥沼/2D 预警同理取平静帧。 */
  list.push(mk({ key: 'g3_play_calmR2', file: F('play_calm_ff190_r2'), query: { ...B, ff: 190 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '玩家模拟：平静相位 reload #2（ff=190，settle 250ms，simT≈3.8，避开首次受击）' }));
  list.push(mk({ key: 'g3_play_calmR3', file: F('play_calm_ff190_r3'), query: { ...B, ff: 190 }, prep: null, settleMs: 500, kind: 'play', fastReady: true, note: '玩家模拟：平静相位 reload #3（ff=190，settle 500ms，simT≈4.0，避开首次受击）' }));
  list.push(mk({ key: 'g3_theme_swamp_calm2', file: 'gate3_rustforge_wave12_ff190_q2_yaw0_seed43_play_swamp_calm2.png', query: { ...B, wave: 12, ff: 190 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '泥沼平静相位帧（ff=190，settle 250ms，避开首次受击）' }));
  list.push(mk({ key: 'g3_gl0_alerts_calm', file: 'gate3_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_alerts_calm.png', query: { ...G0, ff: 120 }, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: 'gl=0 2D 回退 预警场景平静相位（ff=120，settle 15ms）' }));
  list.push(mk({ key: 'g3_theme_swamp_calm3', file: 'gate3_rustforge_wave12_ff120_q2_yaw0_seed43_play_swamp_calm3.png', query: { ...B, wave: 12, ff: 120 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '泥沼平静相位帧（wave12 ff=120，settle 250ms，simT≈2.6，避开首次受击）' }));
  return list;
}

/* P1b-4 Gate4 清单：管线 H / 可读性（平静×5 尝试、受击×6）/ FX 实拍（炮口焰×3、爆炸分层×6、爆炸叠脚×3）/ H-vs-L / qlt1 / qlt0 / gl0 / 四主题 */
function buildGate4Shots() {
  const B = { ...BASE_Q, art: 'rustforge' };
  const list = [];
  const mk = (o) => ({ page: V43, dir: 'rustforge', label: 'A · 锈炉余烬 RUSTFORGE', ...o });
  const F = (tag) => `gate4_rustforge_wave07_ff240_q2_yaw0_seed43_${tag}.png`;
  // 平静相位尝试（ff240 ready 即冻结 + ff190 提前）
  list.push(mk({ key: 'g4_play_calm1', file: F('play_calm1'), query: B, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '平静相位 #1（ff240，ready 后 15ms 冻结）' }));
  list.push(mk({ key: 'g4_play_calm2', file: F('play_calm2_ff190_120'), query: { ...B, ff: 190 }, prep: null, settleMs: 120, kind: 'play', fastReady: true, note: '平静相位 #2（ff190，settle 120ms）' }));
  list.push(mk({ key: 'g4_play_calm3', file: F('play_calm3_ff190_250'), query: { ...B, ff: 190 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '平静相位 #3（ff190，settle 250ms）' }));
  list.push(mk({ key: 'g4_play_calm4', file: F('play_calm4_ff190_500'), query: { ...B, ff: 190 }, prep: null, settleMs: 500, kind: 'play', fastReady: true, note: '平静相位 #4（ff190，settle 500ms；备用）' }));
  list.push(mk({ key: 'g4_play_calm5', file: F('play_calm5'), query: B, prep: null, settleMs: 45, kind: 'play', fastReady: true, note: '平静相位 #5（ff240，ready 后 45ms；备用）' }));
  // 受击相位（ff240，settle 250 起）
  for (const [ms, i] of [[250, 1], [600, 2], [1000, 3], [2700, 4], [3100, 5], [3700, 6]]) {
    list.push(mk({ key: `g4_play_hit${i}`, file: F(`play_hit${i}`), query: B, prep: null, settleMs: ms, kind: 'play', note: `受击相位尝试 #${i}（ff240，settle ${ms}ms；按 hp/inv 归类）` }));
  }
  list.push(mk({ key: 'g4_cards', file: F('cards'), query: B, prep: CARDS_PREP, settleMs: 1300, kind: 'cards', note: 'Gate4 选卡（HDR 管线，卡面标题/描述 ROI）' }));
  list.push(mk({ key: 'g4_alerts', file: F('alerts'), query: B, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: 'Gate4 预警平静帧（ALERTS_PREP，ready 后 15ms 冻结）' }));
  // 管线 H vs L（hdr=0 强制旧 L）与中/低画质
  list.push(mk({ key: 'g4_L_play', file: F('play_L_hdr0'), query: { ...B, hdr: 0 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'L 管线同机位对照（?hdr=0，平静相位，其余同固定参数）' }));
  list.push(mk({ key: 'g4_L_play_hit', file: F('play_L_hdr0_hit250'), query: { ...B, hdr: 0 }, prep: null, settleMs: 250, kind: 'play', note: 'L 管线受击帧对照（?hdr=0，settle 250ms）' }));
  list.push(mk({ key: 'g4_q1_play', file: F('play_qlt1'), query: { ...B, qlt: 1 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'qlt=1 中档（H 管线 2 级 Bloom、无 FXAA）平静帧' }));
  list.push(mk({ key: 'g4_q0_play', file: 'gate4_rustforge_wave07_ff240_q0_yaw0_seed43_play.png', query: { ...B, qlt: 0 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'qlt=0 低画质（LDR，无 H/FX，地面烘焙图×1.5 + 车体自发光）平静帧' }));
  list.push(mk({ key: 'g4_q0_alerts', file: 'gate4_rustforge_wave07_ff240_q0_yaw0_seed43_alerts.png', query: { ...B, qlt: 0 }, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: 'qlt=0 alerts（平静）' }));
  // FX1 炮口焰逐帧（3 帧：图集帧 0/1/3 年龄）+ 同 prep 对照帧 f0（年龄 0.080 已过期 → 火焰不可见）
  list.push(mk({ key: 'g4_muzzle_f0', file: F('fx_muzzle_f0_control'), query: B, prep: muzzlePrep(0.080), settleMs: 1, kind: 'play', fastReady: true, note: 'FX1 对照帧（同 muzzlePrep/同场景，年龄 0.080s 已过期，火焰不可见 → 用于与 f1–f3 差分确认炮口焰像素）' }));
  for (const [age, i] of [[0.010, 1], [0.036, 2], [0.062, 3]]) {
    list.push(mk({ key: `g4_muzzle_f${i}`, file: F(`fx_muzzle_f${i}`), query: B, prep: muzzlePrep(age), settleMs: 1, kind: 'play', fastReady: true, note: `FX1 3D 炮口焰第 ${i} 帧（真实 muzzleSmoke 调用点，P.tang=-PI/2，年龄 ${(age * 1000).toFixed(0)}ms，冻结 S.t）` }));
  }
  // FX3 爆炸分层逐帧（6 张）
  const bms = [[40, 1], [100, 2], [180, 3], [320, 4], [560, 5], [950, 6]];
  for (const [ms, i] of bms) {
    list.push(mk({ key: `g4_boom_f${i}`, file: F(`fx_boom_f${i}`), query: B, prep: BOOM_PREP, settleMs: ms, kind: 'play', note: `FX3 爆炸分层逐帧 #${i}（explode 在 P.x+110,P.y-150 scale1.4；settle ${ms}ms 后冻结；glStats.fx 记录真实 fireAge/ringAge）` }));
  }
  // FX3 爆炸叠在玩家脚下（3 帧）
  for (const [ms, i] of [[25, 1], [80, 2], [170, 3]]) {
    list.push(mk({ key: `g4_boom_onplayer${i}`, file: F(`fx_boom_onplayer${i}`), query: B, prep: BOOM_PLAYER_PREP, settleMs: ms, kind: 'play', note: `FX3 爆炸中心=玩家 #${i}（scale1.15，settle ${ms}ms 后冻结；测玩家原图/模拟与 groundY）` }));
  }
  // gl=0 2D 回退
  const G0 = { ...B, gl: 0 };
  list.push(mk({ key: 'g4_gl0_calm', file: 'gate4_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_play.png', query: { ...G0, ff: 120 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'gl=0 平静（ff120，ready 后 15ms）' }));
  list.push(mk({ key: 'g4_gl0_hit1', file: 'gate4_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit1.png', query: G0, prep: null, settleMs: 250, kind: 'play', note: 'gl=0 受击相位 #1（settle 250ms）' }));
  list.push(mk({ key: 'g4_gl0_hit2', file: 'gate4_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit2.png', query: G0, prep: null, settleMs: 600, kind: 'play', note: 'gl=0 受击相位 #2（settle 600ms）' }));
  list.push(mk({ key: 'g4_gl0_hit3', file: 'gate4_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit3.png', query: G0, prep: null, settleMs: 2700, kind: 'play', note: 'gl=0 受击相位 #3（settle 2700ms；inv 可能已结束）' }));
  list.push(mk({ key: 'g4_gl0_alerts', file: 'gate4_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_alerts.png', query: { ...G0, ff: 120 }, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: 'gl=0 预警平静帧（ALERTS_PREP，ff120）' }));
  // 其余四主题（平静相位）
  list.push(mk({ key: 'g4_theme_swamp', file: 'gate4_rustforge_wave12_ff120_q2_yaw0_seed43_play_swamp.png', query: { ...B, wave: 12, ff: 120 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '泥沼（wave12，ff120，settle 250ms，平静相位）' }));
  list.push(mk({ key: 'g4_theme_ruins', file: 'gate4_rustforge_wave17_ff240_q2_yaw0_seed43_play_ruins.png', query: { ...B, wave: 17 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '废墟（wave17，ff240，ready+15ms 平静）' }));
  list.push(mk({ key: 'g4_theme_sandstone', file: 'gate4_rustforge_wave25_ff240_q2_yaw0_seed43_play_sandstone.png', query: { ...B, wave: 25 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '砂岩（wave25，ff240，ready+15ms 平静）' }));
  list.push(mk({ key: 'g4_theme_wilds', file: 'gate4_rustforge_wave27_ff240_q2_yaw0_seed43_play_wilds.png', query: { ...B, wave: 27 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '荒野（wave27，ff240，ready+15ms 平静）' }));
  /* 唯一补采轮（主题平静相位复核）：荒野主帧在 t=4.33 已受击+爆炸 → ff120 平静；泥沼/砂岩补更早相位帧复核 H 管线下 L* 是否确实超限 */
  list.push(mk({ key: 'g4_theme_wilds_calm', file: 'gate4_rustforge_wave27_ff120_q2_yaw0_seed43_play_wilds_calm.png', query: { ...B, wave: 27, ff: 120 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '荒野平静相位（wave27，ff120，settle 250ms，t≈2.6）' }));
  list.push(mk({ key: 'g4_theme_wilds_calm_b', file: 'gate4_rustforge_wave27_ff120_q2_yaw0_seed43_play_wilds_calm_b.png', query: { ...B, wave: 27, ff: 120 }, prep: null, settleMs: 100, kind: 'play', fastReady: true, note: '荒野平静相位备用（wave27，ff120，settle 100ms，t≈2.4）' }));
  list.push(mk({ key: 'g4_theme_swamp_calm_b', file: 'gate4_rustforge_wave12_ff120_q2_yaw0_seed43_play_swamp_calm_b.png', query: { ...B, wave: 12, ff: 120 }, prep: null, settleMs: 100, kind: 'play', fastReady: true, note: '泥沼更早相位复核（wave12，ff120，settle 100ms，t≈2.4）' }));
  list.push(mk({ key: 'g4_theme_sandstone_early2', file: 'gate4_rustforge_wave25_ff120_q2_yaw0_seed43_play_sandstone_b.png', query: { ...B, wave: 25, ff: 120 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '砂岩平静相位复核（wave25，ff120，settle 250ms，t≈2.6）' }));
  return list;
}

/* Gate5 终验清单（d2020d8）：平静×5 尝试 / 受击×4 / alerts / FX1 炮口焰×3+对照 / 五主题各 2 帧 / q0 / gl0×3 / 多爆×2 */
function buildGate5Shots() {
  const B = { ...BASE_Q, art: 'rustforge' };
  const list = [];
  const mk = (o) => ({ page: V43, dir: 'rustforge', label: 'A · 锈炉余烬 RUSTFORGE', ...o });
  const F = (tag) => `gate5_rustforge_wave07_ff240_q2_yaw0_seed43_${tag}.png`;
  // 平静相位（ff240 ready 即冻结 / ff190 提前；多尝试确保 ≥3 帧平静）
  list.push(mk({ key: 'g5_play_calm1', file: F('play_calm1'), query: B, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '平静尝试 #1（ff240，ready 后 15ms 冻结）' }));
  list.push(mk({ key: 'g5_play_calm2', file: F('play_calm2_ff190_120'), query: { ...B, ff: 190 }, prep: null, settleMs: 120, kind: 'play', fastReady: true, note: '平静尝试 #2（ff190，settle 120ms）' }));
  list.push(mk({ key: 'g5_play_calm3', file: F('play_calm3_ff190_250'), query: { ...B, ff: 190 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '平静尝试 #3（ff190，settle 250ms）' }));
  list.push(mk({ key: 'g5_play_calm4', file: F('play_calm4_ff190_60'), query: { ...B, ff: 190 }, prep: null, settleMs: 60, kind: 'play', fastReady: true, note: '平静尝试 #4（ff190，settle 60ms；备用）' }));
  list.push(mk({ key: 'g5_play_calm5', file: F('play_calm5'), query: B, prep: null, settleMs: 30, kind: 'play', fastReady: true, note: '平静尝试 #5（ff240，ready 后 30ms；备用）' }));
  // 受击相位
  for (const [ms, i] of [[250, 1], [600, 2], [1000, 3], [3100, 4]]) {
    list.push(mk({ key: `g5_play_hit${i}`, file: F(`play_hit${i}`), query: B, prep: null, settleMs: ms, kind: 'play', note: `受击相位尝试 #${i}（ff240，settle ${ms}ms；按 hp/inv 归类）` }));
  }
  list.push(mk({ key: 'g5_alerts', file: F('alerts'), query: B, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: 'Gate5 预警平静帧（ALERTS_PREP，ready 后 15ms 冻结）' }));
  // FX1 炮口焰：3 帧 + 对照帧（age 0.080 已过期）
  list.push(mk({ key: 'g5_muzzle_f0', file: F('fx_muzzle_f0_control'), query: B, prep: muzzlePrep(0.080), settleMs: 1, kind: 'play', fastReady: true, note: 'FX1 对照帧（同 muzzlePrep/同场景，age 0.080 已过期、3D 焰面片不可见）' }));
  for (const [age, i] of [[0.010, 1], [0.036, 2], [0.062, 3]]) {
    list.push(mk({ key: `g5_muzzle_f${i}`, file: F(`fx_muzzle_f${i}`), query: B, prep: muzzlePrep(age), settleMs: 1, kind: 'play', fastReady: true, note: `FX1 炮口焰第 ${i} 帧（真实 muzzleSmoke 调用点，P.tang=-PI/2 朝上，age ${(age * 1000).toFixed(0)}ms，冻结 S.t）` }));
  }
  // 五主题 H 平静相位各 2 帧（熔炉用 calm1/calm2/calm3）— 主题/相位依据 manifest hp/inv 归类
  list.push(mk({ key: 'g5_theme_swamp_a', file: 'gate5_rustforge_wave12_ff120_q2_yaw0_seed43_play_swamp_a.png', query: { ...B, wave: 12, ff: 120 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '泥沼 帧 a（wave12，ff120，settle 250ms）' }));
  list.push(mk({ key: 'g5_theme_swamp_b', file: 'gate5_rustforge_wave12_ff120_q2_yaw0_seed43_play_swamp_b.png', query: { ...B, wave: 12, ff: 120 }, prep: null, settleMs: 100, kind: 'play', fastReady: true, note: '泥沼 帧 b（wave12，ff120，settle 100ms）' }));
  list.push(mk({ key: 'g5_theme_ruins_a', file: 'gate5_rustforge_wave17_ff240_q2_yaw0_seed43_play_ruins_a.png', query: { ...B, wave: 17 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '废墟 帧 a（wave17，ff240，ready+15ms）' }));
  list.push(mk({ key: 'g5_theme_ruins_b', file: 'gate5_rustforge_wave17_ff240_q2_yaw0_seed43_play_ruins_b.png', query: { ...B, wave: 17 }, prep: null, settleMs: 45, kind: 'play', fastReady: true, note: '废墟 帧 b（wave17，ff240，ready+45ms）' }));
  list.push(mk({ key: 'g5_theme_sandstone_a', file: 'gate5_rustforge_wave25_ff240_q2_yaw0_seed43_play_sandstone_a.png', query: { ...B, wave: 25 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '砂岩 帧 a（wave25，ff240，ready+15ms）' }));
  list.push(mk({ key: 'g5_theme_sandstone_b', file: 'gate5_rustforge_wave25_ff120_q2_yaw0_seed43_play_sandstone_b.png', query: { ...B, wave: 25, ff: 120 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '砂岩 帧 b（wave25，ff120，settle 250ms）' }));
  list.push(mk({ key: 'g5_theme_wilds_a', file: 'gate5_rustforge_wave27_ff120_q2_yaw0_seed43_play_wilds_a.png', query: { ...B, wave: 27, ff: 120 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '荒野 帧 a（wave27，ff120，settle 250ms）' }));
  list.push(mk({ key: 'g5_theme_wilds_b', file: 'gate5_rustforge_wave27_ff120_q2_yaw0_seed43_play_wilds_b.png', query: { ...B, wave: 27, ff: 120 }, prep: null, settleMs: 100, kind: 'play', fastReady: true, note: '荒野 帧 b（wave27，ff120，settle 100ms）' }));
  // qlt=0 低画质（平静）
  list.push(mk({ key: 'g5_q0_play', file: 'gate5_rustforge_wave07_ff240_q0_yaw0_seed43_play.png', query: { ...B, qlt: 0 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'qlt=0 低画质 play（ff240，ready+15ms 平静）' }));
  // gl=0 2D 回退冒烟
  const G0 = { ...B, gl: 0 };
  list.push(mk({ key: 'g5_gl0_calm', file: 'gate5_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_play.png', query: { ...G0, ff: 120 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'gl=0 平静（ff120，ready+15ms）' }));
  list.push(mk({ key: 'g5_gl0_hit1', file: 'gate5_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit1.png', query: G0, prep: null, settleMs: 250, kind: 'play', note: 'gl=0 受击 #1（settle 250ms）' }));
  list.push(mk({ key: 'g5_gl0_hit2', file: 'gate5_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit2.png', query: G0, prep: null, settleMs: 600, kind: 'play', note: 'gl=0 受击 #2（settle 600ms）' }));
  // 多爆炸同屏（过曝记录）
  list.push(mk({ key: 'g5_multiboom_f1', file: F('fx_multiboom_f1'), query: B, prep: MULTIBOOM_PREP, settleMs: 60, kind: 'play', note: '多爆炸同屏 6 连爆 #1（settle 60ms 冻结；测过曝占比/mean L*）' }));
  list.push(mk({ key: 'g5_multiboom_f2', file: F('fx_multiboom_f2'), query: B, prep: MULTIBOOM_PREP, settleMs: 150, kind: 'play', note: '多爆炸同屏 6 连爆 #2（settle 150ms 冻结；测过曝占比/mean L*）' }));
  return list;
}

/* Gate6 终版清单（6b02abb）：熔炉 H 15 项（平静×5 尝试 / 受击×3 / alerts / 炮口焰 on-off 一对）+ 五主题玩家/敌车/预警（每主题 2 张 play + 1 张 alerts）+ q0 + gl0×3 */
function buildGate6Shots() {
  const B = { ...BASE_Q, art: 'rustforge' };
  const list = [];
  const mk = (o) => ({ page: V43, dir: 'rustforge', label: 'A · 锈炉余烬 RUSTFORGE', ...o });
  const F = (tag) => `gate6_rustforge_wave07_ff240_q2_yaw0_seed43_${tag}.png`;
  list.push(mk({ key: 'g6_play_calm1', file: F('play_calm1'), query: B, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '平静尝试 #1（ff240，ready 后 15ms 冻结）' }));
  list.push(mk({ key: 'g6_play_calm2', file: F('play_calm2_ff190_120'), query: { ...B, ff: 190 }, prep: null, settleMs: 120, kind: 'play', fastReady: true, note: '平静尝试 #2（ff190，settle 120ms）' }));
  list.push(mk({ key: 'g6_play_calm3', file: F('play_calm3_ff190_250'), query: { ...B, ff: 190 }, prep: null, settleMs: 250, kind: 'play', fastReady: true, note: '平静尝试 #3（ff190，settle 250ms）' }));
  list.push(mk({ key: 'g6_play_calm4', file: F('play_calm4_ff190_60'), query: { ...B, ff: 190 }, prep: null, settleMs: 60, kind: 'play', fastReady: true, note: '平静尝试 #4（ff190，settle 60ms；备用）' }));
  list.push(mk({ key: 'g6_play_calm5', file: F('play_calm5'), query: B, prep: null, settleMs: 30, kind: 'play', fastReady: true, note: '平静尝试 #5（ff240，ready 后 30ms；备用）' }));
  for (const [ms, i] of [[250, 1], [600, 2], [3100, 3]]) list.push(mk({ key: `g6_play_hit${i}`, file: F(`play_hit${i}`), query: B, prep: null, settleMs: ms, kind: 'play', note: `受击相位尝试 #${i}（ff240，settle ${ms}ms）` }));
  list.push(mk({ key: 'g6_alerts', file: F('alerts'), query: B, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: '熔炉预警平静帧（ALERTS_PREP，ready 后 15ms）' }));
  list.push(mk({ key: 'g6_muzzle_f0', file: F('fx_muzzle_f0_control'), query: B, prep: muzzlePrep(0.080), settleMs: 1, kind: 'play', fastReady: true, note: 'FX1 对照帧（同 muzzlePrep，age 0.080 已过期、3D 焰面片不可见）' }));
  list.push(mk({ key: 'g6_muzzle_f2', file: F('fx_muzzle_f2'), query: B, prep: muzzlePrep(0.036), settleMs: 1, kind: 'play', fastReady: true, note: 'FX1 炮口焰 active 帧（真实 muzzleSmoke 调用点，P.tang=-PI/2，age 36ms，冻结 S.t）' }));
  // 五主题（熔炉用 calm1-3 & g6_alerts）：非熔炉每主题 2 张 play（平静 L*/玩家/敌车）+ 1 张 alerts（预警环/狙击线）
  const TH6 = [
    ['swamp', 12, { ff: 120 }, 250, { ff: 120 }, 100, { ff: 120 }],
    ['ruins', 17, {}, 15, {}, 45, {}],
    ['sandstone', 25, {}, 15, { ff: 120 }, 250, {}],
    ['wilds', 27, { ff: 120 }, 250, { ff: 120 }, 100, { ff: 120 }],
  ];
  for (const [k, w, qa, sa, qb, sb, qal] of TH6) {
    list.push(mk({ key: `g6_theme_${k}_a`, file: `gate6_rustforge_wave${String(w).padStart(2, '0')}_play_${k}_a.png`, query: { ...B, wave: w, ...qa }, prep: null, settleMs: sa, kind: 'play', fastReady: true, note: `主题 ${k} 帧 a（wave${w}，quiet play）` }));
    list.push(mk({ key: `g6_theme_${k}_b`, file: `gate6_rustforge_wave${String(w).padStart(2, '0')}_play_${k}_b.png`, query: { ...B, wave: w, ...qb }, prep: null, settleMs: sb, kind: 'play', fastReady: true, note: `主题 ${k} 帧 b（wave${w}，quiet play）` }));
    list.push(mk({ key: `g6_theme_${k}_alerts`, file: `gate6_rustforge_wave${String(w).padStart(2, '0')}_alerts_${k}.png`, query: { ...B, wave: w, ...qal }, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: `主题 ${k} 预警帧（wave${w}，ALERTS_PREP，ready 后 15ms）` }));
  }
  list.push(mk({ key: 'g6_q0_play', file: 'gate6_rustforge_wave07_ff240_q0_yaw0_seed43_play.png', query: { ...B, qlt: 0 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'qlt=0 低画质 play（ff240，ready+15ms 平静）' }));
  const G0 = { ...B, gl: 0 };
  list.push(mk({ key: 'g6_gl0_calm', file: 'gate6_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_play.png', query: { ...G0, ff: 120 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'gl=0 平静（ff120，ready+15ms）' }));
  list.push(mk({ key: 'g6_gl0_hit1', file: 'gate6_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit1.png', query: G0, prep: null, settleMs: 250, kind: 'play', note: 'gl=0 受击 #1（settle 250ms）' }));
  list.push(mk({ key: 'g6_gl0_hit2', file: 'gate6_rustforge_wave07_ff240_q2_yaw0_seed43_gl0_play_hit2.png', query: G0, prep: null, settleMs: 600, kind: 'play', note: 'gl=0 受击 #2（settle 600ms）' }));
  /* 唯一聚焦补采轮：荒野 2 个平静帧无敌车在屏内 / 砂岩+荒野预警环在屏外 → 换相位补拍 */
  list.push(mk({ key: 'g6_theme_wilds_c', file: 'gate6_rustforge_wave27_ff240_play_wilds_c.png', query: { ...B, wave: 27 }, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: '荒野 补采帧 c（wave27，ff240，ready+15ms；取屏内可见敌车）' }));
  list.push(mk({ key: 'g6_theme_wilds_c2', file: 'gate6_rustforge_wave27_ff190_play_wilds_c2.png', query: { ...B, wave: 27, ff: 190 }, prep: null, settleMs: 150, kind: 'play', fastReady: true, note: '荒野 补采帧 c2（wave27，ff190，settle 150ms）' }));
  list.push(mk({ key: 'g6_theme_wilds_alerts_b', file: 'gate6_rustforge_wave27_alerts_wilds_b.png', query: { ...B, wave: 27 }, prep: ALERTS_PREP, settleMs: 15, kind: 'alerts', fastReady: true, note: '荒野 预警补采（wave27，ff240，ALERTS_PREP，ready+15ms）' }));
  list.push(mk({ key: 'g6_theme_sandstone_alerts_b', file: 'gate6_rustforge_wave25_alerts_sandstone_b.png', query: { ...B, wave: 25 }, prep: ALERTS_PREP, settleMs: 250, kind: 'alerts', note: '砂岩 预警补采（wave25，ff240，ALERTS_PREP，settle 250ms）' }));
  /* 唯一聚焦补采轮（W34 ROI 核查）：复用 calm1/calm2 完全相同的参数，只是 ROI+冻结已改为原子执行 */
  list.push(mk({ key: 'g6x_play_calmA', file: 'gate6_atomic_calmA_ff240.png', query: B, prep: null, settleMs: 15, kind: 'play', fastReady: true, note: 'ROI 原子冻结复核帧 A（参数同 g6_play_calm1：ff240，ready+15ms）' }));
  list.push(mk({ key: 'g6x_play_calmB', file: 'gate6_atomic_calmB_ff190_120.png', query: { ...B, ff: 190 }, prep: null, settleMs: 120, kind: 'play', fastReady: true, note: 'ROI 原子冻结复核帧 B（参数同 g6_play_calm2：ff190，settle 120ms）' }));
  return list;
}

function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

const ROI_EXPR = `(() => {
  try {
    const tf = uiTf();
    const toDev = (x, y, w, h) => ({ x: +(tf[4] + x*tf[0]).toFixed(1), y: +(tf[5] + y*tf[3]).toFixed(1), w: +(w*tf[0]).toFixed(1), h: +(h*tf[3]).toFixed(1) });
    const projBox = (x, y, hx, hy, z0, z1) => {
      let x0=1e9, y0=1e9, x1=-1e9, y1=-1e9;
      for (const dx of [-hx, hx]) for (const dy of [-hy, hy]) for (const dz of [z0, z1]) {
        const q = projectDevice(x+dx, y+dy, dz);
        x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
      }
      return { x0:+x0.toFixed(1), y0:+y0.toFixed(1), x1:+x1.toFixed(1), y1:+y1.toFixed(1) };
    };
    const alerts = [];
    for (const e of enemies) {
      if (e.spawn > 0) {
        const k = 1 - e.spawn / 0.85, rr = 32 * (1 - k) + 12, c = projectDevice(e.x, e.y, 0);
        alerts.push({ kind: 'spawn', type: e.type, cx:+c.x.toFixed(1), cy:+c.y.toFixed(1), rx:+(rr*ZS).toFixed(1), ry:+(rr*ZS*COS_T).toFixed(1) });
      }
      if (e.spawn <= 0 && e.charge > 0 && e.type === 'sniper') {
        const p0 = { x: e.x + Math.cos(e.tang)*18, y: e.y + Math.sin(e.tang)*18 };
        const a = projectDevice(p0.x, p0.y, bulletZ3 + 1), b = projectDevice(p0.x + Math.cos(e.tang)*420, p0.y + Math.sin(e.tang)*420, bulletZ3 + 1);
        alerts.push({ kind: 'sniper', cx:+a.x.toFixed(1), cy:+a.y.toFixed(1), ex:+b.x.toFixed(1), ey:+b.y.toFixed(1) });
      }
      if (e.spawn <= 0 && e.charge > 0 && e.type === 'boss') {
        const rr = 22 + 5 * (e.phase || 0), c = projectDevice(e.x, e.y, 2);
        alerts.push({ kind: 'boss', cx:+c.x.toFixed(1), cy:+c.y.toFixed(1), rx:+(rr*ZS).toFixed(1), ry:+(rr*ZS*COS_T).toFixed(1) });
      }
    }
    const enemiesOut = enemies.filter(e => e.spawn <= 0).map(e => ({ type: e.type, x:+e.x.toFixed(1), y:+e.y.toFixed(1), hp: e.hp, size: e.size || 1, col: e.col,
      bbox: projBox(e.x, e.y, 17*(e.size||1), 17*(e.size||1), 0, 26*(e.size||1)) }));
    const bosses = enemies.filter(e => e.type === 'boss').map(e => {
      const sz = e.size || 1, th = glTankHeights(sz, true), top = glTankTopZ(sz, true);
      let coreW = null, turretW = null, parts = null;
      try { const v = (typeof GL !== 'undefined' && GL && GL.tanks) ? GL.tanks.get(e) : null; if (v) { const wp = new THREE.Vector3(); if (v.core) { v.core.getWorldPosition(wp); coreW = { x:+wp.x.toFixed(2), y:+wp.y.toFixed(2), z:+wp.z.toFixed(2) }; } if (v.turret) { v.turret.getWorldPosition(wp); turretW = { x:+wp.x.toFixed(2), y:+wp.y.toFixed(2), z:+wp.z.toFixed(2) }; } parts = { hasCore: !!v.core, hasRing: !!v.ring, geoParts: v.geoCount || null }; } } catch (err) {}
      return { x:+e.x.toFixed(1), y:+e.y.toFixed(1), size: sz, spawn: +(+(e.spawn||0)).toFixed(2), hp: e.hp, maxhp: e.maxhp, phase: e.phase || 0, phase2: !!e.phase2,
        shieldMax: e.shieldMax || 0, shieldA: e.shieldA || 0, charge: +(+(e.charge||0)).toFixed(2), affix: e.affix,
        hs: th.hs, ts: th.ts, hullH: hullH3 * th.hs, turretH: turretH3 * th.ts, topZ: top, coreZ: top + 3.4 * sz, barZ: top + 12,
        oldTopZ: 17.5, oldBarZ: 29.5, coreW, turretW, parts,
        topPoint: projectDevice(e.x, e.y, top), oldTopPoint: projectDevice(e.x, e.y, 17.5),
        projectCore: projectDevice(e.x, e.y, top + 3.4 * sz), barPoint: projectDevice(e.x, e.y, top + 12), bubblePoint: projectDevice(e.x, e.y, top + 3) };
    });
    const glStats = (typeof GL !== 'undefined' && GL) ? {
      tanks: GL.tanks ? GL.tanks.size : null, matCache: Object.keys(GL.tankMatCache || {}).length, geoTemplates: Object.keys(GL.tankGeo || {}).length,
      energyWalls: GL.wallsSteelGlow ? GL.wallsSteelGlow.count : null, steelWalls: GL.wallsSteel ? GL.wallsSteel.count : null, brickWalls: GL.wallsBrick ? GL.wallsBrick.count : null,
      waterCount: GL.water ? GL.water.count : null, rustCount: GL.wallRust ? GL.wallRust.count : null,
      seamMat: (GL.wallSteelGlowMat && GL.wallSteelGlowMat.emissive) ? { emissiveHex: '#' + GL.wallSteelGlowMat.emissive.getHexString(), emissiveIntensity: GL.wallSteelGlowMat.emissiveIntensity, hasEmissiveMap: !!GL.wallSteelGlowMat.emissiveMap } : null,
      hdr: GL.hdr ? { present: true, enabled: !!GL.hdr.enabled, forcedOff: !!GL.hdr.forcedOff, w: GL.hdr.w || 0, h: GL.hdr.h || 0, useH: ((OPT.perf | 0) >= 1 && !!GL.hdr.enabled && !GL.hdr.forcedOff), reqPerf: (OPT.perf | 0) } : { present: false, useH: false, reqPerf: (OPT.perf | 0) },
      fx: GL.fx ? { enabled: !!GL.fx.enabled, parts: GL.fx.parts.length, partsAdd: GL.fx.parts.filter((p) => p.add).length, partsAlpha: GL.fx.parts.filter((p) => !p.add).length,
        muzzlesPool: GL.fx.muzzles.length, muzzlesActive: GL.fx.muzzles.filter((m) => m.until > S.t && (m.t0 || -9) >= 0 && (S.t - m.t0) < 0.075).length,
        ringsActive: GL.fx.rings.filter((r) => r.t0 >= 0 && (S.t - r.t0) >= 0 && (S.t - r.t0) <= 0.25).length, firesActive: GL.fx.fires.filter((f) => f.t0 >= 0 && (S.t - f.t0) >= 0 && (S.t - f.t0) <= 0.22).length,
        fireAge: (() => { const f = GL.fx.fires.find((f) => f.t0 >= 0 && (S.t - f.t0) >= 0 && (S.t - f.t0) <= 0.22); return f ? +(S.t - f.t0).toFixed(3) : null; })(),
        ringAge: (() => { const r = GL.fx.rings.find((r) => r.t0 >= 0 && (S.t - r.t0) >= 0 && (S.t - r.t0) <= 0.25); return r ? +(S.t - r.t0).toFixed(3) : null; })(),
        muzzleAge: (() => { const m = GL.fx.muzzles.filter((m) => (m.t0 || -9) >= 0 && (S.t - m.t0) >= 0 && (S.t - m.t0) < 0.075); return m.length ? +(S.t - m[0].t0).toFixed(3) : null; })(),
        muzzleCell: (() => { const m = GL.fx.muzzles.find((m) => m.mesh && m.mesh.visible); if (!m) return null; const c = m.mat.uniforms.uCell.value; return [+c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3), +c.w.toFixed(3)]; })(),
        muzzleScale: (() => { const m = GL.fx.muzzles.find((m) => m.mesh && m.mesh.visible); return m ? [+m.mesh.scale.x.toFixed(1), +m.mesh.scale.z.toFixed(1)] : null; })(),
        muzzleVis: GL.fx.muzzles.filter((m) => m.mesh && m.mesh.visible).length,
        muzzleOpacity: (() => { const m = GL.fx.muzzles.find((m) => m.mesh && m.mesh.visible); return m ? +m.mat.uniforms.opacity.value.toFixed(3) : null; })(),
        muzzleMeshY: (() => { const m = GL.fx.muzzles.find((m) => m.mesh && m.mesh.visible); return m ? +m.mesh.position.y.toFixed(2) : null; })(),
        ringsVis: GL.fx.rings.filter((r) => r.mesh && r.mesh.visible).length, firesVis: GL.fx.fires.filter((f) => f.mesh && f.mesh.visible).length,
        partsAddCount: GL.fx.pAdd ? GL.fx.pAdd.count : null, partsAlpCount: GL.fx.pAlp ? GL.fx.pAlp.count : null } : null,
      canvasFilter: (GL.canvas && GL.canvas.style) ? (GL.canvas.style.filter || 'none') : null,
      memory: { geometries: GL.renderer.info.memory.geometries, textures: GL.renderer.info.memory.textures }, programs: GL.renderer.info.programs ? GL.renderer.info.programs.length : null
    } : null;
    const pj = projectDevice(P.x, P.y, 0);
    return {
      ui: { tf, ZS, COS_T, cvW: cv.width, cvH: cv.height, W, H, K, GW, GH },
      hud: {
        wavePanel: toDev(8, 6, 160, 50), scorePanel: toDev(W-8-112, 6, 112, 50),
        waveText: toDev(14, 12, 52, 20), waveNum: toDev(72, 6, 40, 26), themeLine: toDev(14, 32, 140, 18),
        scoreLabel: toDev(W-8-70, 12, 60, 20), scoreNum: toDev(W-8-70, 30, 60, 26)
      },
      player: { center: pj ? { x:+pj.x.toFixed(1), y:+pj.y.toFixed(1) } : null, bbox: projBox(P.x, P.y, 20, 20, 0, 26), hp: P.hp, inv: +(+(P.inv||0)).toFixed(2), dashT: +(+(P.dashT||0)).toFixed(2) },
      enemies: enemiesOut,
      bosses, glStats,
      alerts,
      bullets: bullets.map(b => { const q = projectDevice(b.x, b.y, bulletZ3); return { friendly: !!b.friendly, x:+q.x.toFixed(1), y:+q.y.toFixed(1) }; }),
      cards: (S.mode === 'cards' && typeof cards !== 'undefined' && cards && cards.length) ? cards.map((c, i) => {
        const r = cardRect(i); const fsT = Math.max(12, Math.min(26, Math.round(r.w * 0.13))); const fsD = Math.max(9, Math.min(18, Math.round(r.w * 0.085)));
        return { i: i, name: c.n, rect: toDev(r.x, r.y, r.w, r.h),
          title: toDev(r.x + r.w * 0.5 - 95, r.y + r.h * 0.42 - fsT * 1.35, 190, fsT * 1.75),
          desc: toDev(r.x + r.w * 0.5 - r.w * 0.46, r.y + r.h * 0.70 - fsD * 1.40, r.w * 0.92, fsD * 1.75) };
      }) : null
    };
  } catch (e) { return { error: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; }
})()`;

async function captureOne(shot) {
  const t0 = Date.now();
  const browser = await launchBrowser({ headed: HEADED, width: W, height: H, dsf: 1 });
  const errs = [];
  const offs = [];
  try {
    await browser.setViewport(W, H, DPR);
    if (shot.seedInject) await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: MULBERRY43 });
    try { await browser.send('Log.enable'); } catch {}
    offs.push(browser.on('Runtime.exceptionThrown', (p) => errs.push({ kind: 'js-exception', text: String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').slice(0, 300) })));
    offs.push(browser.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errs.push({ kind: 'console.error', text: (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300) }); }));
    offs.push(browser.on('Log.entryAdded', (p) => { if (p.entry && p.entry.level === 'error') errs.push({ kind: 'browser-log', text: String(p.entry.text || '').slice(0, 240) }); }));

    const fileHref = pathToFileURL(path.resolve(ROOT, shot.page)).href;
    const qs = Object.entries(shot.query).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    const url = fileHref + '?' + qs;
    await browser.navigate(url + '&_=' + Date.now(), 60000);

    let ready = false;
    for (let i = 0; i < 120; i++) {
      ready = await browser.ev(`(() => { try { return typeof S !== 'undefined' && !!S && !!S.mode; } catch (e) { return false; } })()`);
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw new Error('页面未就绪: ' + url);
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    const cls = classifyGpu(gpu);
    if (!cls.hardware && !ALLOW_SW) throw new Error(`非硬件 GPU: ${gpu && gpu.renderer}`);
    if (!shot.fastReady) await sleep(250);

    let prepResult = null;
    if (shot.prep) {
      prepResult = await browser.ev(`(() => { try { ${shot.prep} } catch (e) { return { ok: false, err: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; } })()`);
      if (prepResult && prepResult.ok === false) throw new Error('prep 失败: ' + JSON.stringify(prepResult));
    }
    await sleep(shot.settleMs || 250);

    // 记录冻结前的场景状态
    const scene = await browser.ev(`(() => { try { return {
      artKey: (typeof ART_KEY !== 'undefined') ? ART_KEY : null, artId: (typeof ART !== 'undefined' && ART) ? ART.id : null, artName: (typeof ART !== 'undefined' && ART) ? ART.name : null,
      mode: S.mode, wave: S.wave, theme: S.theme, themeName: (typeof TH === 'function') ? TH(S.theme).n : null, waveType: S.waveType,
      enemies: enemies.length, spawnQ: spawnQ.length, bullets: bullets.length, parts: parts.length, kills: S.kills, score: S.score, simT: +(+(S.t)).toFixed(2),
      perfOpt: OPT.perf, zoom: OPT.zoom, tilt: OPT.tilt, yaw: OPT.yaw, renderGL: RENDER_GL, tutorialStep: (typeof tutorialStep !== 'undefined') ? tutorialStep : null,
      seedInUrl: 43, ver: (typeof VER !== 'undefined') ? VER : null
    }; } catch (e) { return { error: String(e) }; } })()`);
    // P1b 终验修正（Gate6 敌车 ROI 核查）：ROI 采样与冻结必须在同一 JS 轮次内完成；否则快速移动的敌车会在「ROI 采样→冻结」的往返间隙跑出 bbox → 假低对比。
    const rois = await browser.ev(`(() => { try { const __roi = ${ROI_EXPR}; try { update = function(){}; } catch(e) {} return __roi; } catch (e) { return { error: String(e) + ' | ' + String((e && e.stack) || '').split('\\n').slice(0, 3).join(' | ') }; } })()`);
    const viewport = await browser.ev(`(() => ({ innerWidth, innerHeight, dpr: devicePixelRatio, screenW: screen.width, screenH: screen.height, cvW: cv.width, cvH: cv.height,
      glW: (typeof GL !== 'undefined' && GL && GL.canvas) ? GL.canvas.width : null, glH: (typeof GL !== 'undefined' && GL && GL.canvas) ? GL.canvas.height : null, renderGL: RENDER_GL }))()`);

    // 冻结逻辑 → 等几帧稳定 → 停 rAF → 等合成器稳态
    await browser.ev(`(() => { try { update = function(){}; } catch(e) {} return true; })()`);
    await sleep(350);
    await browser.ev(`(() => { try { window.requestAnimationFrame = function(){ return 0; }; } catch(e) {} return true; })()`);
    await sleep(320);

    const shotRes = await Promise.race([
      browser.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('captureScreenshot timeout 25s')), 25000)),
    ]);
    const buf = Buffer.from(shotRes.data, 'base64');
    const dim = pngSize(buf);
    fs.mkdirSync(OUTDIR, { recursive: true });
    fs.writeFileSync(path.join(OUTDIR, shot.file), buf);

    // 截图后再读一次最终状态（应仍是冻结画面）
    const sceneAfter = await browser.ev(`(() => { try { return { mode:S.mode, wave:S.wave, simT:+(+(S.t)).toFixed(2), enemies:enemies.length }; } catch(e) { return { error:String(e) }; } })()`);

    const jsErrors = errs.filter((e) => e.kind === 'js-exception' || e.kind === 'console.error');
    const browserLogs = errs.filter((e) => e.kind === 'browser-log');
    // file:// 下 <link rel="manifest"> 的 CORS 拒绝是浏览器既有行为（v42/v43 相同），不算脚本报错
    const expectedLogs = browserLogs.filter((e) => /Access to manifest at|Failed to load resource: net::ERR_FAILED/.test(e.text));
    const unexpectedLogs = browserLogs.filter((e) => !expectedLogs.includes(e));
    const rec = {
      key: shot.key, file: shot.file, kind: shot.kind, dir: shot.dir, label: shot.label, note: shot.note,
      page: shot.page, url, urlParams: shot.query,
      prep: shot.prep || null, prepResult, settleMs: shot.settleMs || 250, seedInject: shot.seedInject ? 43 : null,
      gpu: { renderer: gpu.renderer, vendor: gpu.vendor, version: gpu.version, hardware: cls.hardware },
      viewport, scene, sceneAfter, rois,
      png: { width: dim && dim.w, height: dim && dim.h, bytes: buf.length },
      errors: jsErrors.slice(0, 20), errorCount: jsErrors.length,
      browserLogErrors: unexpectedLogs.slice(0, 20), expectedFileLogs: expectedLogs.slice(0, 4),
      elapsedSec: +((Date.now() - t0) / 1000).toFixed(1),
    };
    console.log(`${shot.key.padEnd(18)} ${shot.file.padEnd(58)} ${dim ? dim.w + 'x' + dim.h : '?'} ${(buf.length / 1024).toFixed(0)}KB art=${scene.artKey || '-'} mode=${scene.mode} t=${scene.simT} jsErr=${jsErrors.length} jsWarn/expectedLog=${expectedLogs.length} otherLog=${unexpectedLogs.length} (${rec.elapsedSec}s)`);
    if (jsErrors.length) console.log('   JS errors: ' + jsErrors.slice(0, 4).map((e) => e.kind + ':' + e.text).join(' || '));
    if (unexpectedLogs.length) console.log('   browser log: ' + unexpectedLogs.slice(0, 4).map((e) => e.text).join(' || '));
    return rec;
  } finally {
    for (const off of offs) { try { off(); } catch {} }
    await browser.close();
  }
}

async function main() {
  const only = A.only ? String(A.only).split(',').map((s) => s.trim()).filter(Boolean) : null;
  const shots = (A.set === 'gate6' ? buildGate6Shots() : A.set === 'gate5' ? buildGate5Shots() : A.set === 'gate4' ? buildGate4Shots() : A.set === 'gate3' ? buildGate3Shots() : A.set === 'gate2' ? buildGate2Shots() : A.set === 'gate1' ? buildGateShots() : buildShots()).filter((s) => !only || only.includes(s.key));
  if (!shots.length) throw new Error('没有匹配的 shot: ' + A.only);
  fs.mkdirSync(OUTDIR, { recursive: true });
  const records = [], failures = [];
  for (const s of shots) {
    try { records.push(await captureOne(s)); }
    catch (e) { console.error(`${s.key} FAILED: ${e && e.message || e}`); failures.push({ key: s.key, error: String(e && e.message || e) }); }
  }
  const manifestPath = path.join(OUTDIR, 'manifest.json');
  let manifest;
  if (exists(manifestPath) && only) {
    // --only 调试模式：合并到已有 manifest
    try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch { manifest = null; }
  }
  if (!manifest || !only) {
    manifest = {
      schema: 'tincan-art-shots-v1', generatedAt: new Date().toISOString(),
      page43: V43, page42: V42, outdir: path.relative(ROOT, OUTDIR).replace(/\\/g, '/'),
      fixedParams: BASE_Q, viewport: { width: W, height: H, dpr: DPR }, seed: SEED,
      captureMethod: 'hardware GPU headless=new; load→ready+250ms→prep→settleMs→update=frozen→350ms→rAF stopped→320ms→Page.captureScreenshot(png)',
      host: { platform: process.platform, release: os.release(), cpu: (os.cpus()[0] || {}).model, node: process.version },
      shots: records, failures,
    };
  } else {
    manifest.shots = manifest.shots.filter((r) => !records.some((n) => n.key === r.key)).concat(records);
    manifest.failures = failures;
    manifest.updatedAt = new Date().toISOString();
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`done: ${records.length}/${shots.length} shots -> ${OUTDIR}` + (failures.length ? ` (${failures.length} failed)` : ''));
  if (failures.length) process.exitCode = 1;
}
function exists(p) { try { return fs.existsSync(p); } catch { return false; } }

main().catch((e) => { console.error('ERROR: ' + (e && e.stack || e)); process.exit(1); });
