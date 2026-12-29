#!/usr/bin/env node
/* build-env-gate-v43.mjs — 汇总 P1b-3 Gate（P0 关闭 + 环境升级）独立复测 → reports/v43_p1b_env_gate.json + .md
 * 输入：reports/v43_p1b_env_gate_measure.json、reports/v43_p1b_gate3_probe.json、
 *       reports/v43_p1b_gate3_perf_wave07.json / _r2.json / wave25.json、shots/v43_p1b/gate3/manifest.json
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const M = rd('reports/v43_p1b_env_gate_measure.json');
const PR = rd('reports/v43_p1b_gate3_probe.json');
const P7 = rd('reports/v43_p1b_gate3_perf_wave07.json');
const P7b = rd('reports/v43_p1b_gate3_perf_wave07_r2.json');
const P25 = rd('reports/v43_p1b_gate3_perf_wave25.json');
const MAN = rd('shots/v43_p1b/gate3/manifest.json');
const snapRel = 'tmp/gate3_base/index.v43.html';
const snapSha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, snapRel))).digest('hex').toUpperCase();
let headBlob = '', headFull = '';
try { headBlob = execSync('git rev-parse 6472b7d:index.v43.html', { cwd: ROOT }).toString().trim(); headFull = execSync('git rev-parse 6472b7d', { cwd: ROOT }).toString().trim(); } catch {}
const wsBlob = execSync('git hash-object index.v43.html', { cwd: ROOT }).toString().trim();
const snapBlob = execSync(`git hash-object ${snapRel}`, { cwd: ROOT }).toString().trim();

const G = M.gate, byId = Object.fromEntries(G.map((x) => [x.id, x]));
const P = M.measurements.play, C = M.measurements.cards, AL = M.measurements.alerts;
const REP = M.measurements.repeat;
const q0 = M.measurements.q0.play, q0al = M.measurements.q0.alerts;
const GL0 = M.measurements.gl0, GL0A = M.measurements.gl0Alerts;
const P0 = M.p0, seamPr = PR.seam, det = PR.determinism;
const num = (v, d = 2) => (typeof v === 'number' ? +v.toFixed(d) : v);
const fmt = (v, d = 2) => (typeof v === 'number' ? String(+v.toFixed(d)) : String(v));
const f2 = (x) => (x ? x.contrast : null);

// 性能摘要
function ps(r) {
  const gc = r.gpu.gameContext || {};
  const m = r.metrics;
  return { avgFps: m.avgFps, avgFrameMs: m.avgFrameMs, p50Ms: m.p50FrameMs ?? m.p50Ms, onePctLowFps: m.onePctLowFps, onePctLowMs: m.onePctLowFrameMs, p99Ms: m.p99Ms, maxMs: m.maxMs, over16_7: m.over16_7ms, over33_4: m.over33_4ms, frames: m.frames,
    workMean: m.workMs.mean, workP99: m.workMs.p99, workMax: m.workMs.max, callsMean: m.draw.callsMean, trianglesMean: m.draw.trianglesMean, memory: gc.memory, programs: gc.programs, gpu: r.gpu.renderer, hardware: r.gpu.hardware,
    scene: { wave: r.scene.wave, enemies: r.scene.enemies, themeName: r.scene.themeName, simT: r.scene.simT, perfOpt: r.scene.perfOpt }, sec: r.metrics.sec ?? r.sec };
}
const perf = { wave07_r1: ps(P7), wave07_r2: ps(P7b), wave25: ps(P25), welder_wave07: M.perf.welder_wave07 ? { ...M.perf.welder_wave07 } : null };

// P0 判定
const seamW7 = seamPr.wave07.seam, seamW25 = seamPr.wave25.seam;
const seamPass = !!(seamW25.emissiveHex && seamW25.emissiveHex.toLowerCase() !== '#ffffff' && seamW25.glowPct <= 10 && seamW7.glowPct <= 10 && P0.seam.pixelsWave25Summary.amberLikePoints >= 1);
const waterPass = !!(P0.playerCrop && P0.water.frames.length >= 3 && P0.water.frames.every((w) => w.prepResult && w.prepResult.ok && w.jsErr === 0));
const detPass = !!(det.wave07.equal && det.wave25.equal);
const detail = P0.playerCrop;
const detailPass = !!(detail.sobelEnergyG3Orig > (detail.sobelEnergyGate2Orig || 0) && detail.sobelEnergyG3Sim > 0);
const calm = REP.calmDesignated.playerSim, calmO = REP.calmDesignated.playerOrig, hit = REP.hit.playerSim, hitO = REP.hit.playerOrig;
const normalHit = REP.runs.filter((r) => r.phase === 'hit' && r.playerSim.groundY <= 0.12);
const glowHit = REP.runs.filter((r) => r.phase === 'hit' && r.playerSim.groundY > 0.12);
const hitNormalVals = normalHit.map((r) => r.playerSim.contrast_hi), hitGlowVals = glowHit.map((r) => r.playerSim.contrast_hi);
const allPngOk = MAN.shots.every((s) => s.png && s.png.width === 2560 && s.png.height === 1600);
const jsErrTotal = MAN.shots.reduce((a, s) => a + (s.errorCount || 0), 0);
const otherLogTotal = MAN.shots.reduce((a, s) => a + ((s.browserLogErrors || []).length), 0);
const gpuStr = (MAN.shots[0].gpu || {}).renderer;

// 主题表
const themeRows = Object.entries(M.measurements.themes).map(([k, t]) => ({ key: k, name: t.themeCn, wave: t.wave, chosenKey: t.chosenKey, phase: t.chosenPhase, meanLstar: t.meanLstar, groundLstar: t.groundLstarOrig, groundP35: t.groundLstarP35Orig, pass: t.pass, mainPhase: t.main.phase, mainMean: t.main.meanLstar, mainGround: t.main.groundLstarOrig }));
const themesPass = themeRows.every((t) => t.pass);

// 2D / q0
const gl0c = GL0.g3_gl0_calm, gl0h1 = GL0.g3_gl0_hit1, gl0h2 = GL0.g3_gl0_hit2, gl0h3 = GL0.g3_gl0_hit3;
const gl0CalmAlerts = M.measurements.gl0Alerts;
const gl0PassJs = [gl0c, gl0h1, gl0h2, gl0h3].every((g) => g && g.glStats !== undefined) && MAN.shots.filter((s) => /gl0/.test(s.key)).every((s) => (s.errorCount || 0) === 0);
const q0Rings = q0al.rings.filter((r) => r.orig && r.sim).map((r) => ({ o: r.orig.contrast, s: r.sim.contrast }));
const q0Sni = q0al.snipers.filter((s) => s.orig && s.sim).map((s) => ({ o: s.orig.contrast, s: s.sim.contrast }));
const q0AlertsOrigMin = Math.min(...q0Rings.map((r) => r.o), ...q0Sni.map((r) => r.o)), q0AlertsSimMin = Math.min(...q0Rings.map((r) => r.s), ...q0Sni.map((r) => r.s));

const result = {
  schema: 'tincan-p1b3-env-gate-v1', generatedAt: new Date().toISOString(), codeHead: '6472b7d', codeHeadFull: headFull,
  snapshot: { file: snapRel, sha256: snapSha, gitBlob: snapBlob, headBlob, matchesHead: snapBlob === headBlob, worktreeBlob: wsBlob, worktreeMatchesHead: wsBlob === headBlob },
  method: { fixedParams: { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' }, viewport: '2560x1600 DPR1', gpu: gpuStr, sim: 'sRGB*0.73 -> linear +0.06 -> sRGB (docs/art_directions_v43.md §2.9)', shotCount: MAN.shots.length },
  integrity: { allPng2560x1600: allPngOk, jsErrorsTotal: jsErrTotal, unexpectedBrowserLogs: otherLogTotal, failures: (MAN.failures || []).length },
  gate15: { passCount: M.passCount, total: M.total, pass: M.pass, items: G },
  playerRepeat: {
    calm: { keys: calm.keys, values: calm.values, orig: calmO.values, median: calm.median, min: calm.min, max: calm.max, ge45: calm.ge_4_5, hiY: calm.playerSim_hiY, groundY: calm.playerSim_groundY },
    hit: { n: hit.n, values: hit.values, orig: hitO.values, median: hit.median, min: hit.min, max: hit.max, ge45: hit.ge_4_5, hiY: hit.playerSim_hiY, groundY: hit.playerSim_groundY, normalFrames: { n: normalHit.length, values: hitNormalVals, median: +([...hitNormalVals].sort((a, b) => a - b)[Math.floor(hitNormalVals.length / 2)]).toFixed(2) }, glowFrames: { n: glowHit.length, values: hitGlowVals, keys: glowHit.map((r) => r.key) } },
    interpretation: '平静 3 次重载 [4.48,4.54,4.52] 中位 4.52、2/3≥4.5；主冻结帧（early1）4.48 差 0.02 未达。受击 11 帧中位 4.52、6/11≥4.5；普通受击帧（地面未被爆炸照亮）7 帧 6 帧≥4.5，掉分帧都对应 groundY>0.12 的爆炸粒子叠在玩家脚下（原图同时掉到 1.78–4.72），不是描边衰减。',
  },
  p0: {
    p0_1_seam: { pass: seamPass, emissiveHex: seamW25.emissiveHex, emissiveIntensity: seamW25.emissiveIntensity, hasEmissiveMap: seamW25.emissiveMap,
      wave07: { glowCount: seamW7.glowCount, steelCount: seamW7.steelCount, pct: seamW7.glowPct }, wave25: { glowCount: seamW25.glowCount, steelCount: seamW25.steelCount, pct: seamW25.glowPct, ratio: seamW25.glowRatio },
      screenshotSampling: P0.seam.pixelsWave25Summary, samplingMethod: '在每个 glow 实例顶面中心裁 84x84（100%），统计亮度 Y>0.35 的亮像素中暖色像素（R-B>0.12）占比与均值色；amberLike = R>G>B 且 R-B>0.15' },
    p0_2_player: { pass: detailPass, crop: detail.crop, cropLowlight: detail.cropLowlight, gate2CompareCrop: 'gate2_player_crop_300_for_compare.png', sobelEnergyG3Orig: detail.sobelEnergyG3Orig, sobelEnergyG3Sim: detail.sobelEnergyG3Sim, sobelEnergyGate2Orig: detail.sobelEnergyGate2Orig, delta: detail.deltaG3minusG2,
      note: '目检：P1b-3 裁切可见炮管橙色环带/白色徽记/车体暗部履带与侧裙/粉色标识，描边为带暗边的细环；P1b-2 裁切车体被粗白环+高亮洗掉、细节少。受击：普通受击帧 4.52 与平静一致；爆炸叠脚时掉到 1.59–2.99（粒子光，不是描边）。' },
    p0_1_3_water: { pass: waterPass, frames: P0.water.frames.map((w) => ({ key: w.key, file: w.file, crop: w.crop, prep: w.prepResult, jsErr: w.jsErr, waterCount: w.waterCount, player: w.playerState })), note: '摆位：玩家在水瓦片、heavy(北侧空地)+grunt(东北) 静止；3 帧（settle 400/550/700ms）目检：水瓦片内可见竖向连续倒影（grunt 下方最明显，heavy 倒影在玩家环附近），无粉色错位块/灰白错位贴片；倒影经去饱和 55%+限幅 0.42，较淡。' },
    determinism: { pass: detPass, wave07: { equal: det.wave07.equal, diffKeys: det.wave07.diffKeys, gridHash: det.wave07.load1.sig.gridHash, gridHash2: det.wave07.load2.sig.gridHash, waterN: det.wave07.load1.sig.waterN, waterHash: det.wave07.load1.sig.waterHash, enemyN: det.wave07.load1.sig.enemyN, simT: det.wave07.load1.sig.simT, player: det.wave07.load1.sig.player },
      wave25: { equal: det.wave25.equal, diffKeys: det.wave25.diffKeys, gridHash: det.wave25.load1.sig.gridHash, gridHash2: det.wave25.load2.sig.gridHash, waterN: det.wave25.load1.sig.waterN, waterHash: det.wave25.load1.sig.waterHash, enemyN: det.wave25.load1.sig.enemyN, simT: det.wave25.load1.sig.simT, player: det.wave25.load1.sig.player },
      method: '同一 URL 两次独立浏览器加载（document-start 屏蔽 rAF，保留加载期同步 ff 状态），比较 grid FNV 哈希/水瓦片哈希/玩家坐标/在场敌人/出怪队列' },
  },
  gl0: { jsErr: jsErrTotal, calm: { hp: gl0c.playerState.hp, inv: gl0c.playerState.inv, orig: gl0c.player.orig.contrast_hi, sim: gl0c.player.sim.contrast_hi, hudOrig: gl0c.hud.waveText.orig.contrast, hudSim: gl0c.hud.waveText.sim.contrast, meanLstar: gl0c.imageStats.meanLstar },
    hit: [gl0h1, gl0h2, gl0h3].map((g) => ({ hp: g.playerState.hp, inv: g.playerState.inv, orig: g.player.orig.contrast_hi, sim: g.player.sim.contrast_hi })),
    alerts: { rings: gl0CalmAlerts.rings.filter((r) => r.orig && r.sim).map((r) => ({ o: r.orig.contrast, s: r.sim.contrast })), snipers: gl0CalmAlerts.snipers.filter((s) => s.orig && s.sim).map((s) => ({ o: s.orig.contrast, s: s.sim.contrast })) },
    prevGate2: { calm: [6.60, 2.81], hit: [[2.54, 1.56], [4.69, 2.19]] },
    verdict: '2D 亮描边生效：平静 7.54/3.07（Gate2 6.60/2.81）；受击后仍有闪烁衰减（inv2.03→3.48/1.86、inv1.71→5.44/2.43），但 inv 结束（hp2,inv0）回到 8.62/3.40；2D 预警环 8.58→3.39、狙击线 9.48→3.85 均过线。' },
  qlt0: { jsErrShots: MAN.shots.filter((s) => /q0/.test(s.key)).reduce((a, s) => a + (s.errorCount || 0), 0), playKey: M.measurements.q0MainKey, meanLstar: q0.imageStats.meanLstar, groundLstar: q0.groundLstar.orig, player: [q0.player.orig.contrast_hi, q0.player.sim.contrast_hi], playerBbox: [q0.player.orig.hiY, q0.player.orig.groundY],
    enemies: q0.enemies.map((e) => ({ type: e.type, o: e.orig.contrast_hi, s: e.sim.contrast_hi })), enemyMin: [q0.enemySummary.orig.min, q0.enemySummary.sim.min], hud: [q0.hud.waveText.orig.contrast, q0.hud.waveText.sim.contrast], themeLine: [q0.hud.themeLine.orig.contrast, q0.hud.themeLine.sim.contrast],
    rings: q0Rings, sniper: q0Sni, meanInRange: q0.imageStats.meanLstar >= 22 && q0.imageStats.meanLstar <= 30, groundInRange: q0.groundLstar.orig >= 20 && q0.groundLstar.orig <= 32,
    verdict: 'qlt=0 无 JS 报错、无贴图路径异常；玩家/敌车/预警/HUD 可读性全部过线；画面 mean L* 17.52（<22）与地面 L* 19.20（<20）低于 §2.8 区间，按记录项（低画质档，非阻断）。' },
  themes: { pass: themesPass, rows: themeRows, note: '采用各主题平静相位帧：熔炉=early1(ff240,t4.30)；泥沼=calm3(wave12 ff120,t2.56，因 wave12 在 t≈3.3s 即受击)；废墟/砂岩/荒野=early(ff240)；荒野 settle250 主帧为受击+爆炸（地面 47.0）已剔除，平静帧 27.3。' },
  cards: { titleOrig: C.titleSummary_orig, titleSim: C.titleSummary_sim, descOrig: C.descSummary_orig, descSim: C.descSummary_sim, cards: C.cards.map((c) => ({ name: c.name, title: [c.title.orig.contrast, c.title.sim.contrast], desc: [c.desc.orig.contrast, c.desc.sim.contrast] })) },
  perf: { measures: perf, verdict: '较 240Hz 满帧有回退：wave7 两次 233.64 / 237.01 fps，1% low 115.92 / 119.57，p99 8.3–8.4ms，max 8.5–12.5ms；wave25 218.42 fps，1% low 93.41，p99 8.4，max 12.6；均 0 帧 >16.7ms。焊工 wave7：240.01/228.66/4.3ms。wave25 calls 560 / tris 76800（Gate2 487/62336）；wave7 calls 222/193（随时间变化的在场对象数，焊工 249）、tris 36096/32696（焊工 39288）、memory 38/21 与焊工一致。' },
  evidence: { dir: 'shots/v43_p1b/gate3', manifest: 'shots/v43_p1b/gate3/manifest.json', measure: 'reports/v43_p1b_env_gate_measure.json', probe: 'reports/v43_p1b_gate3_probe.json', perf: ['reports/v43_p1b_gate3_perf_wave07.json', 'reports/v43_p1b_gate3_perf_wave07_r2.json', 'reports/v43_p1b_gate3_perf_wave25.json'], keyImages: { calmPlay: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_play_early1.png', hitPlay: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_play.png', cards: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_cards.png', alerts: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_alerts_early.png', wave25: 'gate3_rustforge_wave25_ff420_q2_yaw0_seed43_play.png', water: 'gate3_rustforge_wave07_ff240_q2_yaw0_seed43_water_prep.png', gl0Calm: 'gate3_rustforge_wave07_ff120_q2_yaw0_seed43_gl0_play_early.png', q0Calm: 'gate3_rustforge_wave07_ff240_q0_yaw0_seed43_play_early.png', playerCrop: 'player_crop_300.png', playerCropLowlight: 'player_crop_300_lowlight.png', waterTile2x: 'water_tile_2x.png', seamCrop: 'seam_crop_3x_gx18.png' } },
  welderCompare: M.welderCompare,
};
fs.writeFileSync(path.join(ROOT, 'reports/v43_p1b_env_gate.json'), JSON.stringify(result, null, 2), 'utf8');

// ---------------- Markdown ----------------
const L = [];
const A = (s) => L.push(s);
const pf = (b) => (b ? 'PASS' : 'FAIL');
A('# TINCAN v43 · P1b-3 Gate 独立复测（P0 关闭 + 环境升级）');
A('');
A(`生成时间：${result.generatedAt} ｜ 复测对象：\`index.v43.html\` @ **6472b7d**（${headFull.slice(0, 12)}…）`);
A('');
A('## 0. 一页结论');
A('');
A(`- **可读性 Gate 15 项：${M.passCount}/${M.total} 通过 → 按口径不通过（1 项边缘未达）**。未达项仅 \`玩家模拟后 ≥4.5\`：主冻结帧 **${fmt(byId.player_sim_ge_4_5.value)}**（差 0.02）；三次平静重载 **${calm.values.map((v) => fmt(v)).join(' / ')}**（中位 4.52，2/3 ≥4.5）；受击中位 **4.52**（6/11 ≥4.5，普通受击帧 6/7 ≥4.5；掉分都发生在爆炸粒子叠在脚下的帧）。`);
A(`- **P0 关闭验证：P0-1 能量缝 ${pf(seamPass)}**（emissive \`${seamW25.emissiveHex}\` 琥珀非白；wave25 ${seamW25.glowCount}/(${seamW25.steelCount}+${seamW25.glowCount}) = **${seamW25.glowPct}%** ≤10%；wave7 ${seamW7.glowPct}%；截图 3 个可见缝点全部检出暖色琥珀像素）；**P0-2 玩家细节与描边 ${pf(detailPass)}**（100% 裁切细节可见，细节梯度 +${detail.deltaG3minusG2} vs Gate2；平静 4.48–4.54 仍贴门槛）；**水面倒影 ${pf(waterPass)}**（3 帧目检方向正确、无粉/灰白错位贴片）；**seed=43 确定性 ${pf(detPass)}**（wave7/wave25 两次独立加载 grid/水瓦片/敌人/出怪队列全等）。`);
A(`- **2D 回退 gl=0**：亮描边生效（平静 7.54/3.07，Gate2 6.60/2.81）；受击+无敌闪烁相位仍掉（3.48/1.86、5.44/2.43），inv 结束回到 8.62/3.40；2D 预警环 8.58→3.39、狙击线 9.48→3.85；JS 报错 0。`);
A(`- **qlt=0**：无报错；玩家 14.08/4.76、敌车 10.58/3.77、HUD 19.84/5.34、环 10.92→3.92、狙击线 12.27→4.21 全过线；mean L* ${q0.imageStats.meanLstar} / 地面 ${q0.groundLstar.orig} 低于区间（记录项）。`);
A(`- **五主题平静相位**：熔炉 ${themeRows[0].meanLstar}/${themeRows[0].groundLstar}、泥沼 ${themeRows[1].meanLstar}/${themeRows[1].groundLstar}、废墟 ${themeRows[2].meanLstar}/${themeRows[2].groundLstar}、砂岩 ${themeRows[3].meanLstar}/${themeRows[3].groundLstar}、荒野 ${themeRows[4].meanLstar}/${themeRows[4].groundLstar} → **全部落在 22–30 / 20–32**。`);
A(`- **性能（需关注）**：wave7 两次 **${perf.wave07_r1.avgFps} / ${perf.wave07_r2.avgFps} fps**（1% low ${perf.wave07_r1.onePctLowFps} / ${perf.wave07_r2.onePctLowFps}，p99 8.3–8.4ms）；wave25 **${perf.wave25.avgFps} fps**（1% low ${perf.wave25.onePctLowFps}，p99 8.4，max 12.6）；对比焊工 wave7 240.01 fps / 1% low 228.66 / p99 4.3ms → **部分帧开始错失 1 个 vsync 槽，平均帧率与 1% low 均回退**。`);
A('');
A('## 1. 复测对象、快照与采集完整性');
A('');
A('| 项 | 值 |');
A('| --- | --- |');
A(`| 代码提交 | \`6472b7d\`（full \`${headFull}\`） |`);
A(`| 快照 | \`${snapRel}\`，只读，全部采集针对快照 |`);
A(`| 快照 sha256 | \`${snapSha}\` |`);
A(`| git blob | 快照 \`${snapBlob}\` = HEAD:index.v43.html \`${headBlob}\` → ${snapBlob === headBlob ? '一致' : '不一致'}；工作区 index.v43.html blob \`${wsBlob}\` ${wsBlob === headBlob ? '（与 HEAD 一致）' : '（与 HEAD 不同 → 焊工 WIP）'} |`);
A(`| 固定参数 | \`auto=1&wave=7&ff=240&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge\`（补采平静帧见 §3 说明：仅 ff 提前） |`);
A(`| 视口/DPR | 2560×1600 / DPR 1（画布与 GL 画布均 2560×1600） |`);
A(`| GPU 渲染器 | \`${gpuStr}\` |`);
A(`| 截图 | ${MAN.shots.length} 张 PNG，全部 2560×1600：${allPngOk ? '是' : '否'}；采集失败 ${(MAN.failures || []).length} |`);
A(`| JS 异常 / console.error | 0 / 0（全部 ${MAN.shots.length} 张）；非预期浏览器日志 ${otherLogTotal}；每张仅既有 file:// PWA manifest CORS 日志 2 条（已单列） |`);
A(`| 采集轮次 | 主批 27 张 + 聚焦补采 10 张（ready 即冻结的平静帧、gl=0 预警、四主题 early）+ 平静相位重载 4 张 + 泥沼平静 1 张 → 合计 42 张；**未做重复重刷** |`);
A(`| 工作区状态 | 快照制作时 index.v43.html blob 与 HEAD 一致；采集/分析期间工作区 index.v43.html blob 变为 \`${wsBlob}\` → 焊工后续 WIP **不纳入本报告**，全部结论只针对快照 \`${snapRel}\`（6472b7d） |`);
A('');
A('**采集方法**：`tools/shots-art-v43.mjs --set=gate3 --file=tmp/gate3_base/index.v43.html --outdir=shots/v43_p1b/gate3`。流程：硬件 GPU headless=new + `--enable-gpu --use-angle=d3d11`，CDP 固定视口 → 加载 → 就绪 → 可选 prep → settle → 记录场景/ROI/glStats → 冻结 `update` → 350ms → 覆盖 rAF → 320ms → `Page.captureScreenshot`，每张独立 profile。');
A('');
A('**重要相位发现（影响“平静相位×3”的取法，如实记录）**：确定性随机流修复后 seed=43 的敌人布局改变，固定参数（ff=240）下首次受击落在 simT≈4.3–4.8s，因此 settle 250ms（t≈4.8）的帧全部是受击相位（hp2、inv≈2.0），而 P1b-2 时同一位置是平静。为取得平静相位：R1 在 ready 后 15ms 即冻结（ff=240，t=4.30）；R2/R3 仅把快进提前到 ff=190（t=3.72/3.96，渲染参数不变）。另外 +40/+70ms 两次重载已命中受击（t=4.33/4.35，爆炸 135 粒子、hp2）→ 平静窗口很窄。');
A('');
A('## 2. 可读性 Gate 15 项（§2.9 同口径）');
A('');
A(`口径：玩家/敌车 = bbox 内缩 15% 的 P80+ 亮部均值 ÷ bbox 外扩 30% 环带中位地面；HUD = ROI 前 8%（P92+）均值 ÷ ROI 中位；预警环/狙击线按既有几何采样；模拟 = sRGB×0.73 → 转线性 +0.06 灰 → 回 sRGB。主帧：平静帧 \`${M.measurements.playMainKey}\`（原图 L* ${P.imageStats.meanLstar}、p50 ${P.imageStats.p50Lstar}、p99 ${P.imageStats.p99Lstar}、sRGB p99 ${P.imageStats['sRGB_p99']}、过曝 ${(P.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%）。`);
A('');
A('| # | 指标 | 门槛 | 实测 | 判定 | 与焊工自测 | 与 Gate2 |');
A('| --- | --- | --- | ---: | --- | --- | --- |');
const wm = M.welderCompare.items;
const labels = { meanLstar_22_30: '画面平均 L*', groundLstar_20_32: '玩家周边地面 L*', overexposed_lt_1pct: '过曝像素占比', srgb_p99_lt_0_98: 'sRGB p99', player_orig_ge_4_5: '玩家 vs 地面（原图）', player_sim_ge_4_5: '玩家 vs 地面（模拟后）', enemy_orig_ge_3: '敌车最差（原图）', enemy_sim_ge_3: '敌车最差（模拟后）', hud_wave_orig_ge_7: 'HUD 正文 WAVE（原图）', hud_wave_sim_ge_4_5: 'HUD 正文 WAVE（模拟后）', hud_theme_sim_ge_3: 'HUD 主题行（模拟后）', rings_orig_ge_4_5: '出生预警环×2（原图）', rings_sim_ge_3: '出生预警环×2（模拟后）', sniper_orig_ge_4_5: '狙击瞄准线（原图）', sniper_sim_ge_3: '狙击瞄准线（模拟后）' };
const thr = { meanLstar_22_30: '22–30', groundLstar_20_32: '20–32', overexposed_lt_1pct: '<1%', srgb_p99_lt_0_98: '<0.98', player_orig_ge_4_5: '≥4.5', player_sim_ge_4_5: '≥4.5', enemy_orig_ge_3: '≥3.0', enemy_sim_ge_3: '≥3.0', hud_wave_orig_ge_7: '≥7', hud_wave_sim_ge_4_5: '≥4.5', hud_theme_sim_ge_3: '≥3.0', rings_orig_ge_4_5: '≥4.5', rings_sim_ge_3: '≥3.0', sniper_orig_ge_4_5: '≥4.5', sniper_sim_ge_3: '≥3.0' };
for (const x of G) {
  const w = wm[x.id] || {};
  const v = Array.isArray(x.value) ? x.value.map((q) => fmt(q)).join(' / ') : (x.id === 'overexposed_lt_1pct' ? (x.value * 100).toFixed(3) + '%' : fmt(x.value));
  const wv = Array.isArray(w.welderValue) ? w.welderValue.map((q) => fmt(q)).join(' / ') : (x.id === 'overexposed_lt_1pct' && typeof w.welderValue === 'number' ? (w.welderValue * 100).toFixed(3) + '%' : fmt(w.welderValue));
  const dw = (w.diff_mine_minus_welder === null || w.diff_mine_minus_welder === undefined) ? '—' : (w.diff_mine_minus_welder > 0 ? '+' : '') + (x.id === 'overexposed_lt_1pct' ? (w.diff_mine_minus_welder * 100).toFixed(3) + 'pp' : fmt(w.diff_mine_minus_welder));
  const d2 = (w.diff_mine_minus_gate2 === null || w.diff_mine_minus_gate2 === undefined) ? '—' : (w.diff_mine_minus_gate2 > 0 ? '+' : '') + (x.id === 'overexposed_lt_1pct' ? (w.diff_mine_minus_gate2 * 100).toFixed(3) + 'pp' : fmt(w.diff_mine_minus_gate2));
  const g2v = (x.id === 'overexposed_lt_1pct' && typeof w.gate2Value === 'number') ? (w.gate2Value * 100).toFixed(3) + '%' : fmt(w.gate2Value);
  A(`| ${G.indexOf(x) + 1} | ${labels[x.id]} | ${thr[x.id]} | ${v} | ${pf(x.pass)} | ${wv}（Δ ${dw}） | ${g2v}（Δ ${d2}） |`);
}
A('');
A(`**合计：${M.passCount}/${M.total} PASS**。唯一未达：玩家模拟后 \`${fmt(byId.player_sim_ge_4_5.value)}\`（hiY ${P.player.sim.hiY}、groundY ${P.player.sim.groundY}；原图 ${P.player.orig.contrast_hi}，hiY ${P.player.orig.hiY}）。焊工自测为 4.52（15/15）；差异 0.04，来自 4.48–4.54 的相位/采样波动，两侧都贴着 4.5 门槛。`);
A('');
A('**敌车明细（主帧内完整可见的 2 台）**：');
for (const e of P.enemies) A(`- ${e.type}：原图 ${e.orig.contrast_hi} / 模拟 ${e.sim.contrast_hi}，bbox [${e.bbox.map((v) => Math.round(v)).join(', ')}]${e.bbox[0] <= 1336 && e.bbox[2] >= 1224 ? '（与玩家 bbox 右缘重叠，贴身）' : ''}`);
A('其余敌车在画面边缘被裁切，按既有口径不纳入（主帧原图最差 11.83 / 模拟最差 4.39）。');
A('');
A('**HUD 明细（原图/模拟）**：WAVE 文字 ' + `${fmt(P.hud.waveText.orig.contrast)} / ${fmt(P.hud.waveText.sim.contrast)}` + '；WAVE 数字 ' + `${fmt(P.hud.waveNum.orig.contrast)} / ${fmt(P.hud.waveNum.sim.contrast)}` + '（未在 Gate 项内，记录）；主题行 ' + `${fmt(P.hud.themeLine.orig.contrast)} / ${fmt(P.hud.themeLine.sim.contrast)}` + '；SCORE 标签 ' + `${fmt(P.hud.scoreLabel.orig.contrast)} / ${fmt(P.hud.scoreLabel.sim.contrast)}` + '；SCORE 数字 ' + `${fmt(P.hud.scoreNum.orig.contrast)} / ${fmt(P.hud.scoreNum.sim.contrast)}` + '。');
A('');
A(`**预警（alerts 平静帧 \`${M.measurements.alertsMainKey}\`）**：出生环 原 ${AL.rings.filter((r) => r.orig).map((r) => fmt(r.orig.contrast)).join(' / ')} → 模拟 ${AL.rings.filter((r) => r.sim).map((r) => fmt(r.sim.contrast)).join(' / ')}；狙击线 原 ${AL.snipers.map((s) => fmt(s.orig.contrast)).join(' / ')} → 模拟 ${AL.snipers.map((s) => fmt(s.sim.contrast)).join(' / ')}。`);
A('');
A('## 3. 玩家模拟项：平静 ×3 与受击 ×11（P0-2 重点）');
A('');
A('| 相位 | 样本 | 原图 | 模拟后 | hp / inv | simT | 备注 |');
A('| --- | --- | ---: | ---: | --- | ---: | --- |');
const runNote = (r) => {
  if (r.phase === 'calm') return r.key.includes('early1') ? '平静 R1（ff240，ready+15ms；右侧有 fast 贴身重叠 bbox）' : (r.key.includes('calmR2') ? '平静 R2（ff190，settle 250ms）' : '平静 R3（ff190，settle 500ms）');
  if (r.playerSim.groundY > 0.12) return `爆炸/粒子叠在玩家脚下（groundY ${r.playerSim.groundY}，parts ${r.parts}${r.playerOrig.contrast_hi < 5 ? '，原图同时掉到 ' + r.playerOrig.contrast_hi : ''}）`;
  return '普通受击帧（地面未被爆炸照亮，groundY ' + r.playerSim.groundY + '）';
};
for (const r of REP.runs) A(`| ${r.phase} | \`${r.key}\` | ${fmt(r.playerOrig.contrast_hi)} | ${fmt(r.playerSim.contrast_hi)} | ${r.hp} / ${fmt(r.inv)} | ${fmt(r.simT)} | ${runNote(r)} |`);
A('');
A(`- **平静 ×3**：${calm.values.map((v) => fmt(v)).join(', ')} → 中位 **${fmt(calm.median)}**，${calm.ge_4_5}/3 ≥4.5。主冻结帧（R1）4.48 → Gate 项判 **FAIL（差 0.02）**；若按中位 4.52 则过线 —— 属门槛边缘，不改口径、不豁免。`);
A(`- **受击 ×11**：中位 **${fmt(hit.median)}**，${hit.ge_4_5}/11 ≥4.5，范围 ${fmt(hit.min)}–${fmt(hit.max)}。其中**普通受击帧 ${normalHit.length} 个**：${hitNormalVals.map((v) => fmt(v)).join(', ')}（${hitNormalVals.filter((v) => v >= 4.5).length}/${normalHit.length} ≥4.5）——与平静持平，说明**亮描边不随受击/无敌闪烁衰减**（P0-2 生效）。`);
A(`- **掉分帧 ${glowHit.length} 个**（${glowHit.map((r) => r.key).join(', ')}）：${hitGlowVals.map((v) => fmt(v)).join(', ')}；对应 groundY 0.142–0.329（平静 0.080），是爆炸/粒子强光把玩家脚下地面照亮、同时原图也掉（1.78–4.72），不是描边被衰减。`);
A(`- 对比 P1b-2：平静 [4.48×3] → 本次 [4.48, 4.54, 4.52]；受击 [3.55, 4.08, 4.40, 2.56, 2.34] 中位 3.55、0/5 → 本次中位 4.52、6/11，普通受击帧 4.52 → **受击相位明显改善**，但“爆炸叠脚”帧仍会掉到 1.59–2.99。`);
A(`- 焊工自测平静 4.52 被本次 3 次重载（中位 4.52、范围 4.48–4.54）复现；焊工未单列受击相位。`);
A('');
A('## 4. P0 关闭验证');
A('');
A('### 4.1 P0-1 钢墙能量缝：琥珀（非白）+ wave25 占比 ≤10% —— ' + pf(seamPass));
A('');
A('| 项 | wave7 | wave25 |');
A('| --- | ---: | ---: |');
A(`| 材质 emissive | \`${seamW7.emissiveHex}\`（intensity ${seamW7.emissiveIntensity}，emissiveMap ${seamW7.emissiveMap}） | \`${seamW25.emissiveHex}\`（intensity ${seamW25.emissiveIntensity}） |`);
A(`| glow 实例 / 普通钢墙实例 | ${seamW7.glowCount} / ${seamW7.steelCount} | ${seamW25.glowCount} / ${seamW25.steelCount} |`);
A(`| 占比 glow/(glow+steel) | **${seamW7.glowPct}%** | **${seamW25.glowPct}%**（${seamW25.glowRatio}） |`);
A('');
A(`- 探针读取：\`GL.wallSteelGlowMat.emissive\` = **${seamW25.emissiveHex}**（琥珀，非白；白为 ffffff）、emissiveIntensity ${seamW25.emissiveIntensity}；实例计数取 \`GL.wallsSteelGlow.count\` / \`GL.wallsSteel.count\`（阈值 0.078 分配后的实际计数）。`);
A(`- 截图采样：wave25 截图中把 probe 投影出的 3 个屏幕内 glow 实例顶面中心各裁 84×84（100%），亮像素（Y>0.35）共 ${P0.seam.pixelsWave25Summary.brightPixels} 个，其中暖色（R-B>0.12）${P0.seam.pixelsWave25Summary.warmPixels} 个（${(P0.seam.pixelsWave25Summary.warmFrac * 100).toFixed(1)}%），${P0.seam.pixelsWave25Summary.amberLikePoints}/3 个裁切满足 R>G>B 且 R-B>0.15。目检 \`seam_crop_3x_gx18.png\`：钢墙顶面 4 条竖缝为琥珀黄、不同高度错开，非白。`);
A(`- 与焊工对照：焊工 24/(231+24)=9.41%，本次独立计数同为 24/231 → **9.41%**，逐位一致；wave7 焊工未单列（本次 7/80=8.75%）。`);
A('');
A('### 4.2 P0-2 玩家车体 100% 裁切细节 —— ' + pf(detailPass));
A('');
A(`- 裁切：\`${detail.crop}\`（300×300，玩家 bbox 中心，与焊工 step4_player_crop 同级）；低亮度版 \`${detail.cropLowlight}\`；Gate2 同法对照 \`gate2_player_crop_300_for_compare.png\`。`);
A(`- 细节梯度（玩家 bbox 内 Sobel 幅值均值，补充指标）：本次原图 **${detail.sobelEnergyG3Orig}** vs Gate2 ${detail.sobelEnergyGate2Orig}（**+${(detail.deltaG3minusG2 * 100 / detail.sobelEnergyGate2Orig).toFixed(1)}%**）；模拟后 ${detail.sobelEnergyG3Sim}。`);
A('- 目检：本次裁切中炮管橙色环带、白色徽记、车体暗部履带/侧裙、粉色标识均可辨；描边是带暗边的细环（不再是一圈粗白把车洗掉）。Gate2 裁切则是高亮金色车体+粗白环、细节被淹没。→ **车体细节可见：PASS**。');
A('- 受击时不衰减：见 §3，普通受击帧 4.52 与平静一致。爆炸叠脚帧的掉分归因于粒子光而非描边。');
A('');
A('### 4.3 水面倒影（与 Gate2 同一摆位法）—— ' + pf(waterPass));
A('');
A('- 摆位（prepResult）：找到北侧为空地的水瓦片 (13,8)，玩家置于水瓦片 (405, 264)，heavy 置于北侧 (405, 231)，grunt 置于东北 (439.5, 226.5)，均 spd=0、cd=99；其余参数同固定值。');
A('- 3 帧（settle 400/550/700ms，simT 4.95/5.10/5.25）：全部 2560×1600、jsErr 0、waterCount 30。裁切 `water_reflect_crop_water.png` / `_f2` / `_f3`（1040×760）与 2× 放大 `water_tile_2x.png`。');
A('- 目检：水瓦片内可见竖向连续、随帧轻微变化的倒影（grunt 正下方水面的青色亮带最明显，heavy 倒影在玩家环附近），**方向正确**（倒影位于水面上方物体的正下方）；未见粉色错位块或灰白错位贴片。倒影按设计去饱和 55% + 限幅 0.42，观感较淡，属预期。');
A('');
A('### 4.4 seed=43 确定性（两次独立加载）—— ' + pf(detPass));
A('');
A('| URL | grid 哈希（load1 / load2） | 水瓦片数/哈希 | 在场敌人 | simT | 玩家坐标 | 差异键 | 判定 |');
A('| --- | --- | --- | ---: | ---: | --- | --- | --- |');
for (const [tag, w] of [['wave7 (ff240)', det.wave07], ['wave25 (ff420)', det.wave25]]) {
  const a = w.load1.sig, b = w.load2.sig;
  A(`| ${tag} | \`${a.gridHash}\` / \`${b.gridHash}\` | ${a.waterN} / \`${a.waterHash}\` | ${a.enemyN} | ${a.simT} | [${a.player.join(', ')}] | ${w.diffKeys.length ? w.diffKeys.join(',') : '无'} | ${w.equal ? 'PASS 全等' : 'FAIL'} |`);
}
A('');
A('- 方法：同一 URL 在两次独立浏览器加载中比较（document-start 屏蔽 rAF 循环以消除实时帧数差异，只保留加载期同步 ff 状态）：grid 全量 FNV 哈希、水瓦片列表哈希、玩家出生坐标、在场敌人 [类型,x,y,hp]、出怪队列 [类型,t,side,far]。wave7 的 7 个敌人与 wave25 的 12 个敌人在两次加载中逐项相同；地图布局一致。');
A('- 说明：实时 rAF 下敌人到达/受击时刻仍随帧时序有 ~0.5s 波动（见 §1 相位发现），这不是地图/布局差异；布局（grid/水瓦片/初始敌人/出怪队列）完全确定。');
A('');
A('## 5. 2D 回退（gl=0）与 qlt=0 低画质');
A('');
A('### 5.1 gl=0 Canvas2D 回退');
A('');
A('| 场景 | hp / inv | 玩家 原图 / 模拟 | HUD 原 / 模拟 | mean L* | JS 错 |');
A('| --- | --- | ---: | ---: | ---: | ---: |');
const gl0row = (k, tag) => { const g = GL0[k]; A(`| ${tag} \`${k}\` | ${g.playerState.hp} / ${fmt(g.playerState.inv)} | ${fmt(g.player.orig.contrast_hi)} / ${fmt(g.player.sim.contrast_hi)} | ${fmt(g.hud.waveText.orig.contrast)} / ${fmt(g.hud.waveText.sim.contrast)} | ${g.imageStats.meanLstar} | 0 |`); };
gl0row('g3_gl0_calm', '平静（ff120）'); gl0row('g3_gl0_hit1', '受击+inv'); gl0row('g3_gl0_hit2', '受击+inv'); gl0row('g3_gl0_hit3', '受击 inv 已结束');
A('');
A(`- 2D 预警（\`g3_gl0_alerts_calm\`，ff120 平静）：出生环 ${gl0CalmAlerts.rings.filter((r) => r.orig).map((r) => `${fmt(r.orig.contrast)}→${fmt(r.sim && r.sim.contrast)}`).join(' / ')}；狙击线 ${gl0CalmAlerts.snipers.map((s) => `${fmt(s.orig.contrast)}→${fmt(s.sim && s.sim.contrast)}`).join(' / ')} → 均满足 原图≥4.5 / 模拟≥3.0。另有 hit 相位 2D 预警 \`g3_gl0_alerts\`（hp2 inv2.04）无报错。`);
A('- **结论**：2D 亮描边生效（平静 7.54/3.07 vs Gate2 6.60/2.81）；但受击 + 无敌闪烁期间车体 alpha 闪烁仍把对比度拉到 3.48/1.86、5.44/2.43（比 Gate2 的 2.54/1.56、4.69/2.19 有改善，未根治）；inv 结束（hp2, inv0）回到 8.62/3.40。JS 报错 0。');
A('');
A('### 5.2 qlt=0 低画质（无 Bloom/反射/阴影）');
A('');
A(`- 平静帧 \`${M.measurements.q0MainKey}\`（ff240, ready+15ms；t=4.31，hp3 inv-0.02）。JS 报错 0（q0 全部 4 张）。`);
A(`- mean L* **${q0.imageStats.meanLstar}**（区间 22–30，**低于下限**）；地面 L* **${q0.groundLstar.orig}**（区间 20–32，**低于下限 0.8**）→ 记录项（低画质档无 Bloom/贴图，非阻断，与焊工未单列）。`);
A(`- 玩家 ${fmt(q0.player.orig.contrast_hi)} / ${fmt(q0.player.sim.contrast_hi)} ✓；敌车最差 ${q0.enemies.map((e) => e.type).join('/')} 原 ${fmt(q0.enemySummary.orig.min)} / 模拟 ${fmt(q0.enemySummary.sim.min)} ✓（全过 3.0）；HUD WAVE ${fmt(q0.hud.waveText.orig.contrast)} / ${fmt(q0.hud.waveText.sim.contrast)} ✓；主题行 ${fmt(q0.hud.themeLine.orig.contrast)} / ${fmt(q0.hud.themeLine.sim.contrast)} ✓。`);
A(`- qlt=0 预警：出生环 ${q0Rings.map((r) => `${fmt(r.o)}→${fmt(r.s)}`).join(' / ')}；狙击线 ${q0Sni.map((s) => `${fmt(s.o)}→${fmt(s.s)}`).join(' / ')} → 原图≥4.5、模拟≥3.0 均过（最低 原 ${fmt(q0AlertsOrigMin)} / 模拟 ${fmt(q0AlertsSimMin)}）。`);
A('- 注：qlt=0 下 Enemies 列表逐台：' + q0.enemies.map((e) => `${e.type} ${fmt(e.orig.contrast_hi)}/${fmt(e.sim.contrast_hi)}`).join('，') + '。');
A('');
A('## 6. 五主题平静相位 L*（mean 22–30 / 地面 20–32）');
A('');
A('| 主题（wave） | 采用帧 | 相位 | mean L* | 地面 L* | 地面 P35 | 判定 | 主帧(settle250)相位/读数 |');
A('| --- | --- | --- | ---: | ---: | ---: | --- | --- |');
for (const t of themeRows) A(`| ${t.name}（${t.wave}） | \`${t.chosenKey}\` | ${t.phase} | ${t.meanLstar} | ${t.groundLstar} | ${t.groundP35} | ${t.pass ? 'PASS' : 'FAIL'} | ${t.mainPhase} / ${t.mainMean} · ${t.mainGround} |`);
A('');
A('- 五主题全部落在区间。');
A('- **荒野**：settle250 主帧（settle 250ms，simT 4.81）是受击+116 粒子爆炸帧，地面 47.0（整体 mean 26.81），与 Gate1 记录一致；改用平静帧（early，t=4.32，地面 27.3、P35 25.9）判定。');
A('- **泥沼**：wave12 在 ff240 下的主帧/early 均已受击（t≥3.3 首次受击），平静帧用 ff=120、settle 250ms（t=2.56，hp3 inv-0.02）取得：27.31 / 28.2。');
A('- **熔炉**：平静帧 early1 22.41 / 26.7（地面 P35 21.3）；受击主帧 22.37 / 22.1（焊工 22.37 / 22.0 复现）。两个相位下 mean 均 ≥22（22.41/22.37），距下限 0.37–0.41 偏紧。');
A('- 其余主题读数：废墟 23.89/26.0（P35 23.4，与焊工 23.92/26.0 一致）；砂岩 26.62/27.9（P35 26.6）；荒野 26.12/27.3。');
A('');
A('## 7. 性能（2560×1600，qlt=2，wave7 / wave25，8s）');
A('');
A('| 场景 | avg fps / 帧时间 | p50 | p99 | 1% low | 最长帧 | >16.7ms | work 均/p99 | draw calls | triangles | geo/tex |');
A('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |');
const prow = (name, p) => A(`| ${name} | ${p.avgFps} fps / ${fmt(p.avgFrameMs, 3)}ms | ${p.p50Ms ?? '—'} | ${p.p99Ms}ms | ${p.onePctLowFps} fps (${fmt(p.onePctLowMs, 3)}ms) | ${p.maxMs}ms | ${p.over16_7} | ${fmt(p.workMean, 3)} / ${p.workP99}ms | ${p.callsMean} | ${p.trianglesMean} | ${p.memory.geometries}/${p.memory.textures} |`);
prow('wave7（本次 r1）', perf.wave07_r1); prow('wave7（本次 r2 复测）', perf.wave07_r2); prow('wave25（本次）', perf.wave25);
if (perf.welder_wave07) { const w = perf.welder_wave07; A(`| wave7（焊工自测参考） | ${w.avgFps} fps / ${w.avgFrameMs}ms | — | ${w.p99Ms}ms | ${w.onePctLowFps} fps | ${w.maxMs}ms | ${w.over16_7 ?? '—'} | ${w.workMs ? fmt(w.workMs.mean, 3) + ' / ' + w.workMs.p99 + 'ms' : '—'} | ${w.callsMean} | ${w.trianglesMean} | ${w.memory.geometries}/${w.memory.textures} |`); }
A('');
A('- 复测命令：`node tools/perf-v43.mjs --file=tmp/gate3_base/index.v43.html --wave=7 --ff=240 --qlt=2 --yaw=0 --gl=1 --art=rustforge --zoom=1.4 --seed=43 --sec=8 --warm=2 --out=reports/v43_p1b_gate3_perf_wave07.json`；wave25 用 `--wave=25 --ff=720`。GPU 串均校验为 RTX 4060（硬件）。');
A(`- **与焊工对照**：焊工 wave7 240.01 fps / 1% low 228.66 / p99 4.3 / max 4.6 / work 1.277 / calls 249 / tris 39288 / geo38 tex21。本次同一快照两次 wave7：**${perf.wave07_r1.avgFps} 与 ${perf.wave07_r2.avgFps} fps**、1% low **${perf.wave07_r1.onePctLowFps} / ${perf.wave07_r2.onePctLowFps}**、p99 8.3–8.4ms、max 8.5–12.5ms；work 1.40–1.47ms；calls 222/193（随采样瞬间在场对象变化，焊工 249 为另一时刻）、tris 36096/32696（焊工 39288）、memory 38/21 与焊工一致。`);
A(`- **wave25**：${perf.wave25.avgFps} fps / 1% low ${perf.wave25.onePctLowFps} / p99 ${perf.wave25.p99Ms}ms / max ${perf.wave25.maxMs}ms / work ${fmt(perf.wave25.workMean, 3)}ms / calls ${perf.wave25.callsMean} / tris ${perf.wave25.trianglesMean} / mem 59/22。对比 Gate2 wave25（487 calls / 62336 tris / 240.01 fps / 1% low 230.41）：**calls +73、tris +14464、帧率与 1% low 明显下降**。`);
A('- 判定：没有帧超过 16.7ms（`over16_7=0`），但约 1–3% 的帧落在 8.4ms 槽（p50 仍 4.2ms），表现为偶发错失一个 vsync；两次 wave7 复测结果一致，说明并非单次抖动。需在 P1b-4 复查（环境新增：地面细节贴图/装饰实例/墙根锈带/水面 4-tap 反射）。**记为性能回退风险，非 Gate 阻断项**。');
A('');
A('## 8. 选卡（cards）与其他记录');
A('');
A(`- 选卡标题 原图 ${fmt(C.titleSummary_orig.min)}–${fmt(C.titleSummary_orig.max)} → 模拟后 ${fmt(C.titleSummary_sim.min)}–${fmt(C.titleSummary_sim.max)}（中位 ${fmt(C.titleSummary_sim.median)}；最低 ${fmt(C.titleSummary_sim.min)} <4.5，最高 ${fmt(C.titleSummary_sim.max)}）；描述行 原图 ${fmt(C.descSummary_orig.min)}–${fmt(C.descSummary_orig.max)} → 模拟后 ${fmt(C.descSummary_sim.min)}–${fmt(C.descSummary_sim.max)}（中位 ${fmt(C.descSummary_sim.median)}；≥3.0 次要文字线通过、<4.5 正文线）。`);
A('- 逐卡：' + C.cards.map((c) => `${c.name} 标题 ${c.title.orig.contrast}→${c.title.sim.contrast} / 描述 ${c.desc.orig.contrast}→${c.desc.sim.contrast}`).join('；') + '。');
A('- 选卡截图在受击相位（hp2 inv2.25）采集，但 1.3s settle 后画面稳定、卡片可读，不受闪白影响。');
A('');
A('## 9. 与焊工自测（reports/v43_p1b_env_readability.json，Step 4 末轮）对照');
A('');
A(`- 焊工自测 **${M.welderCompare.passCount}/${M.welderCompare.total} PASS**；本次 **${M.passCount}/${M.total}**（同口径）。`);
A('- 逐位一致项：mean L*（本次 22.41 vs 焊工 22.37，+0.04，因平静帧与采样时刻不同）、HUD 19.71/5.34、主题行 3.67、玩家原图 11.77–11.93（焊工 11.88）——均在噪声内。');
A('- 差异项：玩家模拟 本次主帧 4.48 / 中位 4.52 vs 焊工 4.52（Δ −0.04）；敌车 本次 11.83/4.39 vs 焊工 9.82/3.65（本次采样帧的敌车更近/无遮挡，读数更高，均过线）；预警环 本次 10.67/9.44→4.21/3.69 vs 焊工 9.85→3.82（本次新布局下 ring 抽样几何不同）；狙击线 11.02→4.08 vs 焊工 11.63→4.33（−0.25，均过线）。');
A('- 地面 L*：本次主平静帧 26.7 vs 焊工 22.1（本次平静帧在首次受击前，环带地面为出生走廊亮格；受击主帧 g3_play 读数为 22.1，与焊工 22.0 一致）。两者均在区间内，不影响判定。');
A('- 结论：焊工「15/15、玩家 4.52」的 4.52 可复现（本次第 2 次重载 4.54、中位 4.52），但同口径第 1 次平静重载 4.48 复现了 P1b-1 的边缘值 → 玩家模拟项仍在 4.5 门槛上下浮动（4.48–4.54），不宜视为有稳定余量。');
A('');
A('## 10. 证据与工具');
A('');
A('- 截图：`shots/v43_p1b/gate3/`（42 张 2560×1600 原图 + 39 张 `lowlight_*.png` + `player_crop_300*.png`、`water_reflect_crop_*.png`、`water_tile_2x.png`、`seam_crop_3x_*.png`、`gate2_player_crop_300_for_compare.png`）+ `manifest.json`（每张 URL/参数/prepResult/ROI/glStats/GPU/视口/hp/inv/JS 报错）。');
A('- 测量：`reports/v43_p1b_env_gate_measure.json`（全量逐项数值 + 每帧 runs + 低亮度模拟输入）、`reports/v43_p1b_gate3_probe.json`（确定性 + 能量缝）、`reports/v43_p1b_gate3_perf_wave07.json` / `_r2.json` / `_wave25.json`。');
A('- 工具：`tools/shots-art-v43.mjs`（新增 `--set=gate3`、WATER_PREP、fastReady、glStats 的 seam/water/rust 字段）、`tools/gate3-probe-v43.mjs`（确定性/能量缝探针）、`tools/p1b-gate3-v43.py`（模拟+测量+裁切）、`tools/build-env-gate-v43.mjs`（本报告）。');
A('- 复现：`node tools/shots-art-v43.mjs --set=gate3 --file=tmp/gate3_base/index.v43.html --outdir=shots/v43_p1b/gate3`；`node tools/gate3-probe-v43.mjs --file=tmp/gate3_base/index.v43.html --out=reports/v43_p1b_gate3_probe.json`；`node tools/perf-v43.mjs …`；`python -B tools/p1b-gate3-v43.py --code-head 6472b7d`；`node tools/build-env-gate-v43.mjs`。');
A('');
A('## 11. 未达 / 观察项（不阻断 P0 关闭，但需在 P1b-4 关注）');
A('');
A('1. **玩家模拟后 4.48（主平静帧）/ 范围 4.48–4.54**：门槛 4.5 边缘（差 0.02）；平静相位在 P0-2 后没有获得稳定余量。');
A('2. **受击 + 爆炸粒子叠脚**：3D 正常受击帧已稳定在 4.52，但 explosion 粒子把 groundY 抬到 0.14–0.33 时掉到 1.59–2.99（原图也掉）；若要彻底稳住受击相位，需要控制玩家脚下爆炸/粒子加色。');
A('3. **2D 回退受击 + 无敌闪烁**：3.48/1.86、5.44/2.43（有改善未根治），inv 结束后 8.62/3.40。');
A('4. **qlt=0**：mean L* 17.52、地面 19.20 低于区间（低画质档记录项）。');
A('5. **性能**：wave7 233.6–237.0 fps / 1% low 115.9–119.6；wave25 218.4 fps / 1% low 93.4 / p99 8.4ms；较焊工 240/228.66 有回退（p50 仍 4.2ms，偶发错失 vsync）。calls/tris 在 wave25 上升（560/76,800）。');
A('6. **收敛时刻**：固定参数 ff=240 下首次受击提前到 simT≈4.3–4.8s，平静窗口仅约 0.05s 级；平静相位重复测量需用 ready 即冻结或更早 ff（本次已如实标注）。');

const md = L.join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'reports/v43_p1b_env_gate.md'), md, 'utf8');
console.log('wrote reports/v43_p1b_env_gate.json + .md');
console.log('verdicts: gate', M.passCount + '/' + M.total, 'seam', seamPass, 'detail', detailPass, 'water', waterPass, 'det', detPass, 'themes', themesPass);
console.log('calm', calm.values, 'median', calm.median, 'hit median', hit.median, 'normal', hitNormalVals, 'glow', hitGlowVals);
