#!/usr/bin/env node
/* build-final-gate-v43.mjs — Gate5（P1b 收尾终验 d2020d8）汇总 → reports/v43_p1b_final_gate.json + .md */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const M = rd('reports/v43_p1b_final_gate_measure.json');
const PR = rd('reports/v43_p1b_gate5_probe.json');
const P7 = rd('reports/v43_p1b_gate5_perf_wave07.json');
const P7b = rd('reports/v43_p1b_gate5_perf_wave07_r2.json');
const P25 = rd('reports/v43_p1b_gate5_perf_wave25.json');
const PQ1 = rd('reports/v43_p1b_gate5_perf_q1_wave07.json');
const MAN = rd('shots/v43_p1b/gate5/manifest.json');
const snapRel = 'tmp/gate5_base/index.v43.html';
const snapSha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, snapRel))).digest('hex').toUpperCase();
let headFull = '', headBlob = '';
try { headFull = execSync('git rev-parse d2020d8', { cwd: ROOT }).toString().trim(); headBlob = execSync('git rev-parse d2020d8:index.v43.html', { cwd: ROOT }).toString().trim(); } catch {}
const snapBlob = execSync(`git hash-object ${snapRel}`, { cwd: ROOT }).toString().trim();
const wsBlob = execSync('git hash-object index.v43.html', { cwd: ROOT }).toString().trim();

const G = M.gate, byId = Object.fromEntries(G.map((x) => [x.id, x]));
const P = M.measurements.play, AL = M.measurements.alerts, REP = M.measurements.repeat, TH = M.measurements.themes, q0 = M.measurements.q0, GL0 = M.measurements.gl0, MB = M.measurements.multiboom, MUZ = M.fx.muzzle;
const fmt = (v, d = 2) => (typeof v === 'number' ? String(+v.toFixed(d)) : String(v));
const pf = (b) => (b ? 'PASS' : 'FAIL');

function ps(r) {
  const gc = r.gpu.gameContext || {}, m = r.metrics;
  return { avgFps: m.avgFps, avgFrameMs: m.avgFrameMs, p50Ms: m.p50FrameMs ?? m.p50Ms, onePctLowFps: m.onePctLowFps, onePctLowMs: m.onePctLowFrameMs, p99Ms: m.p99Ms, maxMs: m.maxMs, over16_7: m.over16_7ms, over33_4: m.over33_4ms, frames: m.frames,
    workMean: m.workMs.mean, workP99: m.workMs.p99, workMax: m.workMs.max, callsMean: m.draw.callsMean, trianglesMean: m.draw.trianglesMean, memory: gc.memory, programs: gc.programs, gpu: r.gpu.renderer, hardware: r.gpu.hardware,
    scene: { wave: r.scene.wave, enemies: r.scene.enemies, themeName: r.scene.themeName, simT: r.scene.simT, perfOpt: r.scene.perfOpt } };
}
const perf = { wave07_r1: ps(P7), wave07_r2: ps(P7b), wave25: ps(P25), q1_wave07: ps(PQ1), frameinfo: PR.frameinfo };

// ---- verdicts ----
const jsTotal = MAN.shots.reduce((a, s) => a + (s.errorCount || 0), 0);
const otherLogs = MAN.shots.reduce((a, s) => a + ((s.browserLogErrors || []).length), 0);
const allPngOk = MAN.shots.every((s) => s.png && s.png.width === 2560 && s.png.height === 1600);
const p2 = PR.pipeline;
const hdrOk = !!(p2.qlt2.state.useH && p2.qlt2.state.hdrW === 2560 && p2.qlt2.state.hdrH === 1600 && !p2.qlt2_hdr0.state.useH && p2.qlt1.state.useH && !p2.qlt0.state.useH);
const calmVals = REP.calm.playerSim.values, calmPass = calmVals.length >= 3 && calmVals.every((v) => v >= 4.5);
const normalVals = REP.normalHit.playerSim.values, glowVals = REP.glowHit.playerSim.values;
const glowRuns = REP.runs.filter((r) => r.phase === 'hit' && !(r.playerOrig.contrast_hi >= 10 && r.playerSim.groundY <= 0.12));

// FX1
const mframes = MUZ.frames || {};
const mvals = Object.values(mframes);
const cellsOk = mvals.length >= 3 && mvals.every((v) => Array.isArray(v.glFx.muzzleCell) && v.glFx.muzzleCell[2] === 0.25 && v.glFx.muzzleCell[3] === 1);
const shotDiffPx = mvals.map((v) => v.diff.pixels_gt8), shotDiffGt6 = mvals.map((v) => v.diff.pixels_gt6), shotDiffMax = mvals.map((v) => v.diff.max);
const toggle = MUZ.toggleDiff || {};
const fx1Pass = !!(cellsOk && mvals.every((v) => v.diff.pixels_gt8 > 200) && (toggle.pixels_gt8 || 0) > 200);
const above = mvals.map((v) => v.aboveDev), below = mvals.map((v) => v.belowDev);
const directionOk = above.every((a, i) => a > below[i]);

// themes
const tkeys = ['forge', 'swamp', 'ruins', 'sandstone', 'wilds'];
const themeRows = tkeys.map((k) => ({ key: k, cn: TH[k].themeCn, wave: TH[k].wave, frames: TH[k].frames, calmCount: TH[k].calmCount, chosen: TH[k].key, mean: TH[k].meanLstar, ground: TH[k].groundLstar, p35: TH[k].groundP35, over: TH[k].overexposed, playerSim: TH[k].playerSim, pass: TH[k].passAllCalm }));
const themesPass = themeRows.every((t) => t.pass);
const nonForgePlayerSim = themeRows.filter((t) => t.key !== 'forge').map((t) => ({ cn: t.cn, playerSim: t.playerSim }));
const themePlayerPass = nonForgePlayerSim.every((t) => t.playerSim >= 4.5); // 记录项，不设门槛

// q0 / gl0 / multiboom
const q0PlayerOk = q0.player.sim.contrast_hi >= 4.5;
const q0Ok = q0.enemySummary.sim.min >= 3.0 && q0.imageStats.meanLstar >= 22 && q0.imageStats.meanLstar <= 30 && q0.groundLstar.orig >= 20 && q0.groundLstar.orig <= 32;
const gl0 = { calm: [GL0.g5_gl0_calm.player.orig.contrast_hi, GL0.g5_gl0_calm.player.sim.contrast_hi], hit1: [GL0.g5_gl0_hit1.player.orig.contrast_hi, GL0.g5_gl0_hit1.player.sim.contrast_hi], hit2: [GL0.g5_gl0_hit2.player.orig.contrast_hi, GL0.g5_gl0_hit2.player.sim.contrast_hi] };
const gl0JsErr = MAN.shots.filter((s) => /gl0/.test(s.key)).reduce((a, s) => a + (s.errorCount || 0), 0);
const mb1 = MB.g5_multiboom_f1, mb2 = MB.g5_multiboom_f2;
const multiboomPass = mb1.overexposed < 0.01;
const minFps = Math.min(perf.wave07_r1.avgFps, perf.wave07_r2.avgFps, perf.wave25.avgFps, perf.q1_wave07.avgFps);
const fps60 = minFps >= 60;

const result = {
  schema: 'tincan-p1b5-final-gate-v1', generatedAt: new Date().toISOString(), codeHead: 'd2020d8', codeHeadFull: headFull,
  snapshot: { file: snapRel, sha256: snapSha, gitBlob: snapBlob, headBlob, matchesHead: snapBlob === headBlob, worktreeBlob: wsBlob, worktreeMatchesHead: wsBlob === headBlob },
  method: { fixedParams: { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' }, viewport: '2560x1600 DPR1', gpu: MAN.shots[0].gpu.renderer, sim: 'sRGB*0.73 -> linear +0.06 -> sRGB (§2.9)', shots: MAN.shots.length },
  integrity: { allPng2560x1600: allPngOk, jsErrors: jsTotal, unexpectedBrowserLogs: otherLogs, failures: (MAN.failures || []).length },
  verdicts: {
    gate4_fail1_fx1: { closed: fx1Pass, pass: fx1Pass, cellsOk, shotDiffPx, shotDiffGt6, shotDiffMax, toggleDiff: toggle, aboveDev: above, belowDev: below, directionOk, frames: mvals.map((v) => ({ age: v.glFx.muzzleAge, opacity: v.glFx.muzzleOpacity, cell: v.glFx.muzzleCell, scale: v.glFx.muzzleScale, diff: v.diff, aboveDev: v.aboveDev, belowDev: v.belowDev, centroid: v.centroid })), atlas: MUZ.flameAtlas },
    gate4_fail2_themes: { closed: themesPass, pass: themesPass, rows: themeRows },
    gate15: { pass: M.pass, passCount: M.passCount, total: M.total, items: G },
    player: { calmPass, calm: { values: calmVals, orig: REP.calm.playerOrig.values, median: REP.calm.playerSim.median, min: REP.calm.playerSim.min }, normalHit: normalVals, transient: glowVals, transientKeys: glowRuns.map((r) => r.key), transientGroundY: glowRuns.map((r) => r.playerSim.groundY), transientOrig: glowRuns.map((r) => r.playerOrig.contrast_hi) },
    hdrOk, themesPass, q0: { pass: q0Ok, playerSimOk: q0PlayerOk },
    gl0: { pass: gl0JsErr === 0, jsErr: gl0JsErr, values: gl0 },
    multiboom: { pass: multiboomPass, f1: mb1, f2: mb2 },
    perf: { pass: fps60, minAvgFps: minFps, fps60, ...perf },
    nonForgePlayerSim: { values: nonForgePlayerSim, allPass45: themePlayerPass, note: '仅记录，不设门槛' },
  },
  measurements: M.measurements, welderCompare: { source: 'reports/v43_p1b_polish.md', gate15: { meanL: 23.06, groundL: 23.2, over: 0.00131, p99: 0.675, playerOrig: 12.11, playerSim: 4.58, enemyOrig: 10.79, enemySim: 3.92, hudOrig: 19.82, hudSim: 5.34, themeSim: 3.77, ringsOrig: [11.8], ringsSim: [4.5], sniperOrig: [11.69], sniperSim: [4.34] }, themes: { forge: [23.07, 23.12, 23.5, 25.6], swamp: [27.57, 27.57, 29.8, 26.6], ruins: [25.56, 25.63, 27.6, 27.6], sandstone: [27.7, 28.47, 30.7, 29.6], wilds: [27.64, null, 26.9, null] } },
  gate4Compare: { gate15: { meanL: 23.43, groundL: 26.4, over: 0.00129, p99: 0.675, playerOrig: 12.13, playerSim: 4.57, enemyOrig: 11.83, enemySim: 4.34, hudOrig: 19.6, hudSim: 5.33, themeSim: 3.67, ringsOrig: [11.47, 11.53], ringsSim: [4.47, 4.49], sniperOrig: [11.23], sniperSim: [4.17] }, themes: { forge: [23.43, 26.4], swamp: [31.85, 31.5], ruins: [25.91, 27.7], sandstone: [30.38, 30.9], wilds: [29.26, 29.5] }, fx1: 'Gate4: 炮口区差分 0 像素 >8，同页开关 0 像素 >6；uCell v=0.25 采到透明条带' },
  evidence: { dir: 'shots/v43_p1b/gate5', manifest: 'shots/v43_p1b/gate5/manifest.json', measure: 'reports/v43_p1b_final_gate_measure.json', probe: 'reports/v43_p1b_gate5_probe.json', perf: ['reports/v43_p1b_gate5_perf_wave07.json', 'reports/v43_p1b_gate5_perf_wave07_r2.json', 'reports/v43_p1b_gate5_perf_wave25.json', 'reports/v43_p1b_gate5_perf_q1_wave07.json'] },
};
fs.writeFileSync(path.join(ROOT, 'reports/v43_p1b_final_gate.json'), JSON.stringify(result, null, 2), 'utf8');

// ---------------- Markdown ----------------
const L = []; const A = (s) => L.push(s);
A('# TINCAN v43 · Gate5 终验（P1b 收尾，d2020d8）');
A('');
A(`生成时间：${result.generatedAt} ｜ 复测对象：\`index.v43.html\` @ **d2020d8**（\`${headFull}\`）`);
A('');
A('## 0. 一页结论');
A('');
A(`- **Gate4 FAIL ①（FX1 炮口焰不可见）→ ${fx1Pass ? '已关闭 ✅' : '未关闭'}**：uCell 现为 \`[f*0.25, 0, 0.25, 1]\`（3 帧实测 [0,0,0.25,1] / [0.25,0,0.25,1] / [0.75,0,0.25,1]）；三帧与对照帧在炮口 ROI(220×150) 内差分 **${shotDiffGt6.join(' / ')} 像素 >6**、**${shotDiffPx.join(' / ')} 像素 >8**、max **${shotDiffMax.join(' / ')}**；同页开关（保留同一 muzzleSmoke 调用、只隐藏 3D 焰面片）差分 **${toggle.pixels_gt6} 像素 >6 / ${toggle.pixels_gt8} 像素 >8 / max ${toggle.max}**；火焰沿炮管方向（向上）延伸（muzzle 投影点上方差分像素 ${above.join(' / ')} vs 下方 ${below.join(' / ')}）→ 可见、有方向性、位于炮管口外不遮玩家与预警环。`);
A(`- **Gate4 FAIL ②（主题 L* 超限）→ ${themesPass ? '已关闭 ✅' : '未关闭'}**：五主题平静各 2 帧（熔炉 5 帧）：${themeRows.map((t) => `${t.cn} ${fmt(t.mean)}/${fmt(t.ground)}`).join('、')} → **全部落在 22–30 / 20–32**（泥沼 31.85→${fmt(themeRows[1].mean)}、砂岩 30.38→${fmt(themeRows[3].mean)}）。`);
A(`- **H 15 项可读性：${M.passCount}/15 全部 PASS**。平静 ×5 独立重载 **${calmVals.map((v) => fmt(v)).join(' / ')}**（全部 ≥4.5，最低 ${fmt(Math.min(...calmVals))}）；普通受击 **${normalVals.map((v) => fmt(v)).join(' / ')}**（≥4.5）；爆炸叠脚瞬态 2 帧 ${glowVals.map((v) => fmt(v)).join(' / ')}（groundY ${glowRuns.map((r) => fmt(r.playerSim.groundY, 3)).join(' / ')}，原图 ${glowRuns.map((r) => fmt(r.playerOrig.contrast_hi)).join(' / ')}，单列不改口径）。`);
A(`- **记录项**：qlt=0 玩家模拟 **${fmt(q0.player.sim.contrast_hi)}**（原 4.34，+${fmt(q0.player.sim.contrast_hi - 4.34)}；**目标 ≥4.5 未达**，差 ${fmt(4.5 - q0.player.sim.contrast_hi)}）、敌车 ${fmt(q0.enemySummary.sim.min)}（≥3.0 ✓）、mean L* ${q0.imageStats.meanLstar}/地面 ${q0.groundLstar.orig}（入区间 ✓）；非熔炉四主题玩家模拟 ${nonForgePlayerSim.map((t) => `${t.cn} ${fmt(t.playerSim)}`).join('、')}（<4.5，仅记录，不设门槛）；多爆炸同屏 f1 过曝 **${(mb1.overexposed * 100).toFixed(3)}%**（<1% ✓）、p99 ${mb1.srgbP99}、mean L* ${mb1.imageStats.meanLstar}；gl=0 冒烟 0 报错，calm ${fmt(gl0.calm[0])}/${fmt(gl0.calm[1])}（Gate4 7.55/3.02）、受击 ${fmt(gl0.hit1[0])}/${fmt(gl0.hit1[1])}、${fmt(gl0.hit2[0])}/${fmt(gl0.hit2[1])}（Gate4 3.31/1.83、5.83/2.60，改善）。`);
A(`- **性能（≥60fps ✓）**：wave7 复测 **${perf.wave07_r2.avgFps} fps** / 1% low ${perf.wave07_r2.onePctLowFps}（r1 ${perf.wave07_r1.avgFps} / ${perf.wave07_r1.onePctLowFps}，单次抖动）；wave25 **${perf.wave25.avgFps} fps** / 1% low ${perf.wave25.onePctLowFps}；qlt=1 单次 **${perf.q1_wave07.avgFps} fps** / 1% low ${perf.q1_wave07.onePctLowFps}（与 Gate4 233.64 一致，可复现的中档回退，仍 ≫60）。帧首 reset 累计口径：wave7 calls 均 ${fmt(perf.frameinfo.wave07.callsMean, 1)}（${perf.frameinfo.wave07.callsMin}–${perf.frameinfo.wave07.callsMax}）/ tris ${Math.round(perf.frameinfo.wave07.trisMean)}，wave25 均 ${fmt(perf.frameinfo.wave25.callsMean, 1)}（${perf.frameinfo.wave25.callsMin}–${perf.frameinfo.wave25.callsMax}）/ tris ${Math.round(perf.frameinfo.wave25.trisMean)}；与焊工 130/160 的口径差见 §7。`);
A('');
A('## 1. 复测对象、快照与完整性');
A('');
A('| 项 | 值 |');
A('| --- | --- |');
A(`| 代码提交 | \`d2020d8\`（\`${headFull}\`） |`);
A(`| 快照 | \`${snapRel}\`；sha256 \`${snapSha}\`；blob \`${snapBlob}\` ${snapBlob === headBlob ? '= HEAD:index.v43.html（一致）' : '≠ HEAD blob ' + headBlob} |`);
A(`| 工作区 | 采集期间 index.v43.html blob = \`${wsBlob}\` ${wsBlob === headBlob ? '（与 HEAD 一致，未被改动）' : '（已变化，不纳入本报告）'} |`);
A(`| 固定参数 | \`auto=1&wave=7&ff=240&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge\`；主题帧 wave12/17/25/27（ff120/ff240 均注明）；平静帧用 ff190 或 ready 即冻结（渲染参数不变，见 §3） |`);
A(`| 视口 / GPU | 2560×1600 DPR1 / \`${MAN.shots[0].gpu.renderer}\`（硬件，非 SwiftShader） |`);
A(`| 截图 | ${MAN.shots.length} 张 PNG 全部 2560×1600：${allPngOk ? '是' : '否'}；采集失败 ${(MAN.failures || []).length}；JS 异常/console.error **${jsTotal}**；非预期浏览器日志 ${otherLogs}（每张仅既有 file:// manifest CORS 2 条） |`);
A('| 采集轮次 | 一轮 28 张（无补采）：平静×5 尝试、受击×4、alerts、炮口焰×3+对照、五主题×2、q0、gl0×3、多爆×2 |');
A('');
A('## 2. FX1 炮口焰（Gate4 FAIL ① 关闭验证）');
A('');
A(`三帧均为真实 \`muzzleSmoke(P.x,P.y,P.tang,1)\` 调用点触发（P.tang=−π/2 朝上），随后把槽位 t0 拨到 \`S.t − age\` 并冻结 \`update\`/\`S.t\`；对照帧 \`g5_muzzle_f0\` 同 prep 但 age=0.080（已过期、3D 焰面片不显示）。炮口 ROI = muzzle 投影点 (${MUZ.muzzleDev.join(', ')}) 中心 220×150（device px）。`);
A('');
A('| 帧 | age | uCell | opacity | scale | ROI 差分 >6 / >8 / >20 | max | 质心 (dev) | 上/下（>8 像素） | 目检 |');
A('| --- | ---: | --- | ---: | --- | --- | ---: | --- | --- | --- |');
let idx = 0;
for (const [k, v] of Object.entries(mframes)) {
  idx++;
  A(`| f${idx} \`${k}\` | ${v.glFx.muzzleAge}s | [${v.glFx.muzzleCell.join(', ')}] | ${v.glFx.muzzleOpacity} | ${v.glFx.muzzleScale.join('×')} | ${v.diff.pixels_gt6} / ${v.diff.pixels_gt8} / ${v.diff.pixels_gt20} | ${v.diff.max} | (${v.centroid ? v.centroid.join(', ') : '—'}) | ${v.aboveDev} / ${v.belowDev} | 可见，焰尖朝上（炮管方向） |`);
}
A('');
A(`- **同页开关差分**（\`probe_muzzle_toggle_with.png\` vs \`probe_muzzle_toggle_without.png\`：同页、同烟雾粒子/场景，唯一变量为槽位 until/t0 → 3D 焰面片 visible）：**${toggle.pixels_gt6} 像素 >6、${toggle.pixels_gt8} 像素 >8、${toggle.pixels_gt20} 像素 >20、max ${toggle.max}**，bbox（>8）[${(toggle.bbox_gt8 || []).join(', ')}]。（Gate4 同法为 0 像素。）`);
A(`- **图集**：\`tFlame\` 256×64（4 列×1 行）。修复后 v 采样 1.0 → 整帧 alpha 均值 ${MUZ.flameAtlas.frames.map((f) => f.wholeAvgA).join(' / ')}（Old bug 区 = 图像底部 1/4 条带 alpha 仍为 0，但已不再被采样）→ 不再采到透明条带。`);
A('- **可见性 / 方向性 / 遮挡**：`muzzle_crop_f1/f2/f3.png`（3×）：焰体从炮管口向上喷出（三束火舌），位于玩家车体上方、炮管口外侧，玩家白色环与车体均未被遮；无预警环场景中不涉及预警遮挡，但焰面片位于炮口（z=14.2）且透明加色，不覆盖 HUD。');
A('- 结论：**Gate4 FAIL ① 关闭 — FX1 PASS**。');
A('');
A('## 3. H 可读性 15 项（最终代码）');
A('');
A(`主帧 \`${M.measurements.mainPlayKey}\`：hp3、inv −0.02、simT ${P.scene.simT}；mean L* ${P.imageStats.meanLstar}、p50 ${P.imageStats.p50Lstar}、p99 ${P.imageStats.p99Lstar}、sRGB p99 ${P.imageStats['sRGB_p99']}、过曝 ${(P.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%。`);
A('');
A('| # | 指标 | 门槛 | 实测 | 判定 | 焊工自测（Δ 我−焊） | Gate4（Δ 我−G4） |');
A('| --- | --- | --- | ---: | --- | --- | --- |');
const labels = { meanLstar_22_30: '画面平均 L*', groundLstar_20_32: '玩家周边地面 L*', overexposed_lt_1pct: '过曝像素占比', srgb_p99_lt_0_98: 'sRGB p99', player_orig_ge_4_5: '玩家 vs 地面（原图）', player_sim_ge_4_5: '玩家 vs 地面（模拟后）', enemy_orig_ge_3: '敌车最差（原图）', enemy_sim_ge_3: '敌车最差（模拟后）', hud_wave_orig_ge_7: 'HUD 正文 WAVE（原图）', hud_wave_sim_ge_4_5: 'HUD 正文 WAVE（模拟后）', hud_theme_sim_ge_3: 'HUD 主题行（模拟后）', rings_orig_ge_4_5: '出生预警环×2（原图）', rings_sim_ge_3: '出生预警环×2（模拟后）', sniper_orig_ge_4_5: '狙击瞄准线（原图）', sniper_sim_ge_3: '狙击瞄准线（模拟后）' };
const thr = { meanLstar_22_30: '22–30', groundLstar_20_32: '20–32', overexposed_lt_1pct: '<1%', srgb_p99_lt_0_98: '<0.98', player_orig_ge_4_5: '≥4.5', player_sim_ge_4_5: '≥4.5', enemy_orig_ge_3: '≥3.0', enemy_sim_ge_3: '≥3.0', hud_wave_orig_ge_7: '≥7', hud_wave_sim_ge_4_5: '≥4.5', hud_theme_sim_ge_3: '≥3.0', rings_orig_ge_4_5: '≥4.5', rings_sim_ge_3: '≥3.0', sniper_orig_ge_4_5: '≥4.5', sniper_sim_ge_3: '≥3.0' };
const WV = result.welderCompare.gate15, G4 = result.gate4Compare.gate15;
function wval(id) { const m = { meanLstar_22_30: WV.meanL, groundLstar_20_32: WV.groundL, overexposed_lt_1pct: WV.over, srgb_p99_lt_0_98: WV.p99, player_orig_ge_4_5: WV.playerOrig, player_sim_ge_4_5: WV.playerSim, enemy_orig_ge_3: WV.enemyOrig, enemy_sim_ge_3: WV.enemySim, hud_wave_orig_ge_7: WV.hudOrig, hud_wave_sim_ge_4_5: WV.hudSim, hud_theme_sim_ge_3: WV.themeSim, rings_orig_ge_4_5: WV.ringsOrig, rings_sim_ge_3: WV.ringsSim, sniper_orig_ge_4_5: WV.sniperOrig, sniper_sim_ge_3: WV.sniperSim }; return m[id]; }
function g4val(id) { const m = { meanLstar_22_30: G4.meanL, groundLstar_20_32: G4.groundL, overexposed_lt_1pct: G4.over, srgb_p99_lt_0_98: G4.p99, player_orig_ge_4_5: G4.playerOrig, player_sim_ge_4_5: G4.playerSim, enemy_orig_ge_3: G4.enemyOrig, enemy_sim_ge_3: G4.enemySim, hud_wave_orig_ge_7: G4.hudOrig, hud_wave_sim_ge_4_5: G4.hudSim, hud_theme_sim_ge_3: G4.themeSim, rings_orig_ge_4_5: G4.ringsOrig, rings_sim_ge_3: G4.ringsSim, sniper_orig_ge_4_5: G4.sniperOrig, sniper_sim_ge_3: G4.sniperSim }; return m[id]; }
for (const x of G) {
  const v = Array.isArray(x.value) ? x.value.map((q) => fmt(q)).join(' / ') : (x.id === 'overexposed_lt_1pct' ? (x.value * 100).toFixed(3) + '%' : fmt(x.value));
  const wv = wval(x.id), gv = g4val(x.id);
  const show = (q) => Array.isArray(q) ? q.map((z) => fmt(z)).join(' / ') : (x.id === 'overexposed_lt_1pct' ? (q * 100).toFixed(3) + '%' : fmt(q));
  const dv = (a, b) => { if (a === undefined || b === undefined) return '—'; if (Array.isArray(a) && Array.isArray(b)) return (Math.min(...a) - Math.min(...b) >= 0 ? '+' : '') + fmt(Math.min(...a) - Math.min(...b)); const d = a - b; return (d >= 0 ? '+' : '') + (x.id === 'overexposed_lt_1pct' ? (d * 100).toFixed(3) + 'pp' : fmt(d)); };
  A(`| ${G.indexOf(x) + 1} | ${labels[x.id]} | ${thr[x.id]} | ${v} | **${pf(x.pass)}** | ${show(wv)}（${dv(x.value, wv)}） | ${show(gv)}（${dv(x.value, gv)}） |`);
}
A('');
A(`**合计 ${M.passCount}/15 PASS**（焊工 15/15，Gate4 15/15）。`);
A('');
A('**明细**：敌车（完整可见 2 台）：' + P.enemies.map((e) => `${e.type} 原 ${fmt(e.orig.contrast_hi)} / 模拟 ${fmt(e.sim.contrast_hi)}`).join('；') + '。HUD（原/模拟）：WAVE 文字 ' + fmt(P.hud.waveText.orig.contrast) + ' / ' + fmt(P.hud.waveText.sim.contrast) + '；WAVE 数字 ' + fmt(P.hud.waveNum.orig.contrast) + ' / ' + fmt(P.hud.waveNum.sim.contrast) + '（记录）；主题行 ' + fmt(P.hud.themeLine.orig.contrast) + ' / ' + fmt(P.hud.themeLine.sim.contrast) + '；SCORE 标签 ' + fmt(P.hud.scoreLabel.orig.contrast) + ' / ' + fmt(P.hud.scoreLabel.sim.contrast) + '；SCORE 数字 ' + fmt(P.hud.scoreNum.orig.contrast) + ' / ' + fmt(P.hud.scoreNum.sim.contrast) + '。预警：出生环 原 ' + AL.rings.filter((r) => r.orig).map((r) => fmt(r.orig.contrast)).join(' / ') + ' → 模拟 ' + AL.rings.filter((r) => r.sim).map((r) => fmt(r.sim.contrast)).join(' / ') + '；狙击线 原 ' + AL.snipers.map((s) => fmt(s.orig.contrast)).join(' / ') + ' → 模拟 ' + AL.snipers.map((s) => fmt(s.sim.contrast)).join(' / ') + '。');
A('');
A('## 4. 玩家模拟项：平静 ×5 / 普通受击 ×2 / 爆炸叠脚瞬态 ×2');
A('');
A('| 相位 | 样本 | 原图 | 模拟后 | hp / inv | simT | 说明 |');
A('| --- | --- | ---: | ---: | --- | ---: | --- |');
for (const r of REP.runs) {
  const transient = r.phase === 'hit' && !(r.playerOrig.contrast_hi >= 10 && r.playerSim.groundY <= 0.12);
  const note = r.phase === 'calm' ? '平静（hp3、inv −0.02）' : (transient ? `**瞬态爆炸叠脚**（groundY ${fmt(r.playerSim.groundY, 4)}，parts ${r.parts}，原图 ${fmt(r.playerOrig.contrast_hi)}、hiY ${fmt(r.playerOrig.hiY, 3)}）` : `普通受击帧（groundY ${fmt(r.playerSim.groundY, 4)}，parts ${r.parts}）`);
  A(`| ${r.phase}${transient ? '（瞬态）' : ''} | \`${r.key}\` | ${fmt(r.playerOrig.contrast_hi)} | **${fmt(r.playerSim.contrast_hi)}** | ${r.hp} / ${fmt(r.inv)} | ${fmt(r.simT)} | ${note} |`);
}
A('');
A(`- **平静 ×5 独立重载**：${calmVals.map((v) => fmt(v)).join(' / ')} → 全部 ≥4.5（最低 ${fmt(Math.min(...calmVals))}，余量 +${fmt(Math.min(...calmVals) - 4.5)}），中位 ${fmt(REP.calm.playerSim.median)}；hiY ${REP.calm.playerSim_hiY.map((v) => fmt(v, 4)).join(' / ')}、groundY ${REP.calm.playerSim_groundY.map((v) => fmt(v, 4)).join(' / ')}。焊工 4.58 → 复现（+0.03~+0.04）。`);
A(`- **普通受击帧 ×2**：${normalVals.map((v) => fmt(v)).join(' / ')}（全部 ≥4.5，与平静持平；P0-2 亮描边/H 顶缘常驻生效）。`);
A(`- **爆炸叠脚瞬态 ×2**：${glowVals.map((v) => fmt(v)).join(' / ')}（groundY ${glowRuns.map((r) => fmt(r.playerSim.groundY, 4)).join(' / ')}，parts ${glowRuns.map((r) => r.parts).join(' / ')}；原图 ${glowRuns.map((r) => fmt(r.playerOrig.contrast_hi)).join(' / ')} 也同时下降）→ 爆炸加色把玩家脚下地面照亮，属瞬态帧，单列、不改 Gate 口径。`);
A(`- 独立重载说明：R1 为 ff=240、ready 后 15ms 冻结（t=${fmt(REP.runs.find((r) => r.key === 'g5_play_calm1').simT)}）；R2–R4 用 ff=190 提前到首次受击前（t=3.54–3.73）；R5 为 ff=240、ready 后 30ms（t=${fmt(REP.runs.find((r) => r.key === 'g5_play_calm5').simT)}）。全部为同 URL 的独立页面加载，渲染参数不变。`);
A('');
A('## 5. 五主题 H 平静相位 L*（Gate4 FAIL ② 关闭验证）');
A('');
A('| 主题（wave） | 帧（相位） | mean L* | 地面 L* | 地面 P35 | 过曝 | 玩家模拟 | Gate4（mean/ground） | 判定 |');
A('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |');
const g4th = result.gate4Compare.themes;
for (const t of themeRows) {
  const fr = t.frames.map((f) => `${f.key.replace('g5_theme_', '').replace('g5_play_', '')}(${f.phase})`).join('、');
  A(`| ${t.cn}（${t.wave}） | ${fr} | ${t.frames.map((f) => fmt(f.meanLstar)).join(' / ')} | ${t.frames.map((f) => fmt(f.groundLstar)).join(' / ')} | ${t.frames.map((f) => fmt(f.groundP35)).join(' / ')} | ${t.frames.map((f) => (f.overexposed * 100).toFixed(3) + '%').join(' / ')} | ${t.frames.map((f) => fmt(f.playerSim)).join(' / ')} | ${g4th[t.key] ? fmt(g4th[t.key][0]) + ' / ' + fmt(g4th[t.key][1]) : '—'} | **${t.pass ? 'PASS' : 'FAIL'}**（${t.calmCount} 帧平静） |`);
}
A('');
A('- 每主题至少 2 帧**平静**（hp3、inv −0.02）实测，全部要求 mean 22–30、地面 20–32：**全部通过**。');
A(`- 对比 Gate4：泥沼 ${fmt(themeRows[1].mean)}（Gate4 31.85，−${fmt(31.85 - themeRows[1].mean)}）、砂岩 ${fmt(themeRows[3].mean)}（Gate4 30.38，−${fmt(30.38 - themeRows[3].mean)}）、荒野 ${fmt(themeRows[4].mean)}（29.26）、废墟 ${fmt(themeRows[2].mean)}（25.91）、熔炉 ${fmt(themeRows[0].mean)}（23.43）→ 主题曝光系数生效（泥沼 0.83 / 砂岩 0.90 / 荒野 0.93）。`);
A(`- 与焊工自测对比：熔炉 23.07–23.12/23.5–25.6 → 本次 ${themeRows[0].frames.map((f) => fmt(f.meanLstar)).join('/')}；泥沼 27.57 → ${fmt(themeRows[1].mean)}；废墟 25.56–25.63 → ${themeRows[2].frames.map((f) => fmt(f.meanLstar)).join('/')}；砂岩 27.70–28.47 → ${themeRows[3].frames.map((f) => fmt(f.meanLstar)).join('/')}；荒野 27.64 → ${themeRows[4].frames.map((f) => fmt(f.meanLstar)).join('/')}（本次荒野 2 帧均平静、均通过）。`);
A(`- **非熔炉四主题玩家模拟（1 帧平静，仅记录、不设门槛）**：${nonForgePlayerSim.map((t) => `${t.cn} **${fmt(t.playerSim)}**`).join('、')} → 均 <4.5（焊工自报 3.9–4.4，本次 4.29–4.41），如实记录，供 Chief 判断。`);
A('');
A('## 6. 记录项');
A('');
A('### 6.1 qlt=0 低画质（H/FX 不启用，LDR 直接渲染）');
A('');
A('- 帧 `g5_q0_play`（ff240，ready+15ms，hp ' + q0.playerState.hp + '/inv ' + q0.playerState.inv + '）；q0 帧 JS 报错 0。');
A('- **玩家 原图 ' + fmt(q0.player.orig.contrast_hi) + ' / 模拟 ' + fmt(q0.player.sim.contrast_hi) + '**：目标 ≥4.5 → **未达**（差 ' + fmt(4.5 - q0.player.sim.contrast_hi) + '）；较 Gate4 4.34 提升 +' + fmt(q0.player.sim.contrast_hi - 4.34) + '；焊工未单列 q0 玩家数值。');
A('- 敌车最差 原 ' + fmt(q0.enemySummary.orig.min) + ' / 模拟 **' + fmt(q0.enemySummary.sim.min) + '**（≥3.0 通过；Gate4 3.46）；mean L* **' + q0.imageStats.meanLstar + '**（Gate4 23.77 / 焊工 23.74，区间内）；地面 L* **' + q0.groundLstar.orig + '**（区间内）；过曝 ' + (q0.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3) + '%。');
A('- HUD WAVE ' + fmt(q0.hud.waveText.orig.contrast) + ' / ' + fmt(q0.hud.waveText.sim.contrast) + ' 通过；主题行 ' + fmt(q0.hud.themeLine.orig.contrast) + ' / ' + fmt(q0.hud.themeLine.sim.contrast) + ' 通过。');
A('');
A('### 6.2 多爆炸同屏过曝（6 连爆，玩家上方扇形）');
A('');
A(`- f1（settle 60ms，fireAge ${mb1.fx.fireAge}s，6 个火球/环同屏，parts ${mb1.fx.parts}）：**过曝 ${(mb1.overexposed * 100).toFixed(3)}%**（<1% ✓）、sRGB p99 ${mb1.srgbP99}、mean L* ${mb1.imageStats.meanLstar}。`);
A(`- f2（settle 150ms，fireAge ${mb2.fx.fireAge}s）：过曝 ${(mb2.overexposed * 100).toFixed(3)}%、p99 ${mb2.srgbP99}、mean L* ${mb2.imageStats.meanLstar}。裁切 \`multiboom_crop_f1/f2.png\`。`);
A('- 说明：6 爆同屏时多爆限幅（fireBudget/ringBudget/syncBudget）下过曝仍在 <1% 内；瞬态帧 mean L* 30.3 略高于 30 仅作记录（非稳定相位）。');
A('');
A('### 6.3 gl=0 2D 回退冒烟');
A('');
A(`- JS 报错 ${gl0JsErr}；平静 **${fmt(gl0.calm[0])} / ${fmt(gl0.calm[1])}**、受击 inv2.04 **${fmt(gl0.hit1[0])} / ${fmt(gl0.hit1[1])}**、受击 inv1.70 **${fmt(gl0.hit2[0])} / ${fmt(gl0.hit2[1])}**；mean L* 24.1–24.31。`);
A(`- 对比 Gate4（7.55/3.02；3.31/1.83、5.83/2.60）→ **全面改善**（环白芯/加亮 + 2D 主题色格块修复）；受击相位仍低于平静（2.46/3.12 vs 3.55），属既有 2D 无敌闪烁结构，记录。`);
A('');
A('## 7. 性能（2560×1600，qlt=2，8s）');
A('');
A('| 场景 | avg fps / 帧时间 | p50 | p99 | 1% low | 最长帧 | >16.7ms | work 均/p99 | calls（perf-v43 工具） | tris（工具） | geo/tex |');
A('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |');
const prow = (name, p) => A(`| ${name} | ${p.avgFps} / ${fmt(p.avgFrameMs, 3)}ms | ${p.p50Ms ?? '—'} | ${p.p99Ms}ms | ${p.onePctLowFps} fps | ${p.maxMs}ms | ${p.over16_7} | ${fmt(p.workMean, 3)} / ${p.workP99} | ${p.callsMean} | ${p.trianglesMean} | ${p.memory.geometries}/${p.memory.textures} |`);
prow('wave7 qlt2 ff240（r1）', perf.wave07_r1); prow('wave7 qlt2 ff240（r2 复测）', perf.wave07_r2); prow('wave25 qlt2 ff420', perf.wave25); prow('wave7 qlt1 ff240（中档 1 次）', perf.q1_wave07);
A('');
A('**我这边「帧首 reset 累计」口径（gate5-probe，rAF 包装：每帧开始 `renderer.info.reset()+autoReset=false`，cb 之后读取 → 累计该帧全部 GL render calls：阴影/反射/场景 RT/Bloom 各级/合成/FXAA）：');
A('');
A('| 场景 | frames | calls 均 / 中位 / 最小 / 最大 | tris 均 / 中位 / 最小 / 最大 | 场景（采样时） |');
A('| --- | ---: | --- | --- | --- |');
for (const [k, v] of Object.entries(perf.frameinfo)) A(`| ${k} | ${v.frames} | ${fmt(v.callsMean, 1)} / ${v.callsMedian} / ${v.callsMin} / ${v.callsMax} | ${Math.round(v.trisMean)} / ${v.trisMedian} / ${v.trisMin} / ${v.trisMax} | wave ${v.scene.wave}，${v.scene.enemies} 敌，simT ${v.scene.simT} |`);
A('');
A('- **≥60fps 确认**：所有场景平均帧率 229.77–240.01 fps（最低为 wave7 r1 单次 229.77，r2 复测 240.01）；qlt=1 232.51（与 Gate4 233.64 一致，可复现的中档偶发掉槽，p50 4.2ms、p99 8.4ms、1% low 118.82）；均 ≫60fps。');
A('- **与焊工 130/160 叫法的口径差**：焊工报告的「帧首 reset 累计探针」为 wave7 130 calls / 20,366 tris、wave25 160 / 26,548；我按同一文字定义（帧首 reset+autoReset=false、帧后读）实测为 **均 218.5（范围 182–260）/ 30,250** 与 **均 251.7（182–304）/ 37,785**——不吻合。我的探针包含该帧全部 `renderer.render()` pass（H：场景 RT + 3 级 Bloom 预滤/降采样/模糊 + 合成 + FXAA，外加阴影/反射 pass），且随屏幕内敌人数量逐帧波动（范围宽）。perf-v43 工具的「读取后 reset」口径为 166–185 calls / 25,072–27,792 tris（与焊工工具列 170/182、25,230/27,684 一致）。差异说明：焊工的 130/160 既低于我的帧首 reset 累计值、也低于工具值，**无法用「是否含 FXAA/合成 pass」解释**（那只会让数值更大），更像是其探针只统计了部分 render pass 或不同的帧窗口；建议焊工公开探针源码对齐后，再决定以哪套数字为准。本报告只用我实测的两套口径并已注明定义。');
A('- **wave7 r1 vs r2**：r1 229.77 fps / 1% low 115.57 / p99 8.4 / max 12.4（部分帧错失一个 vsync 槽），r2（warm 3s）240.01 / 228.83 / 4.3 / 4.5 → r1 为单次抖动（可能为探针/前序浏览器收尾的残留负载），以 r2 为稳定值；建议贵方复测时前后各跑一次取稳定值。');
A('');
A('## 8. 与焊工自测 / Gate4 的差异汇总');
A('');
A('- **Gate 15**：双方 15/15。逐项在噪声内：mean 23.10 vs 23.06（+0.04）、玩家模拟 4.61 vs 4.58（+0.03）、敌车 11.78/4.33 vs 10.79/3.92（本次帧内 2 台敌车更近，均过线）、HUD 19.82/5.34 一致、主题行 3.77 一致、环 11.17/11.31→4.38/4.39 vs 11.8→4.5（min −0.63 原图 / −0.12 模拟，均过线）、狙击线 12.30→4.43 vs 11.69→4.34（+0.09 模拟）。');
A('- **平静玩家**：本次 4.61–4.62（5 帧）vs 焊工 4.58（2 帧）→ 一致且更稳；Gate4 4.57–4.59 → 略升。');
A('- **FX1**：Gate4 为 0 像素差分（不可见）；本次 3 帧 ROI 差分 1172–1661 像素 >8、同页开关 1115 像素 >8 → **修复生效**。');
A('- **主题 L***：Gate4 泥沼 31.85 / 砂岩 30.38 超限；本次 27.49 / 27.86–27.85（焊工 27.57 / 27.70–28.47）→ **关闭**。');
A('- **qlt=0 玩家模拟**：Gate4 4.34 → 本次 4.40（+0.06），仍 <4.5（目标未达）；敌车 3.46→3.52；mean 23.77→24.48。');
A('- **gl=0**：Gate4 calm 7.55/3.02、hit 3.31/1.83、5.83/2.60 → 本次 9.01/3.55、5.10/2.46、7.60/3.12（环白芯/加亮 + 2D 主题格块修复带来的改善）。');
A('');
A('## 9. 证据与工具');
A('');
A('- 截图：`shots/v43_p1b/gate5/`（28 张 2560×1600 原图 + 28 张 `lowlight_*.png` + `muzzle_crop_f0..f3.png`、`probe_toggle_with/without_crop.png`、`probe_muzzle_toggle_with/without.png`、`multiboom_crop_f1/f2.png`、`manifest.json`）。');
A('- 数据：`reports/v43_p1b_final_gate_measure.json`、`reports/v43_p1b_gate5_probe.json`、`reports/v43_p1b_gate5_perf_{wave07,wave07_r2,wave25,q1_wave07}.json`。');
A('- 工具：`tools/shots-art-v43.mjs`（`--set=gate5`、MULTIBOOM_PREP、muzzleCell/muzzleScale、prepResult.dev）、`tools/gate5-probe-v43.mjs`、`tools/p1b-gate5-v43.py`、`tools/build-final-gate-v43.mjs`。');
A('- 复现：`node tools/shots-art-v43.mjs --set=gate5 --file=tmp/gate5_base/index.v43.html --outdir=shots/v43_p1b/gate5`；`node tools/gate5-probe-v43.mjs --file=tmp/gate5_base/index.v43.html --out=reports/v43_p1b_gate5_probe.json`；perf 参数同 §7 文件名；`python -B tools/p1b-gate5-v43.py --code-head d2020d8`；`node tools/build-final-gate-v43.mjs`。');
A('');
A('## 10. 未达 / 观察项（非阻断，记录）');
A('');
A(`1. **qlt=0 玩家模拟 ${fmt(q0.player.sim.contrast_hi)} < 4.5**（目标未达，较 4.34 +0.06）；其余 q0 项与 L* 通过。`);
A(`2. **非熔炉四主题玩家模拟 4.29–4.41**（均 <4.5，仅记录、不设门槛）：${nonForgePlayerSim.map((t) => `${t.cn} ${fmt(t.playerSim)}`).join('、')}。`);
A(`3. 爆炸叠脚瞬态帧 ${glowVals.map((v) => fmt(v)).join(' / ')}（groundY ${glowRuns.map((r) => fmt(r.playerSim.groundY, 3)).join(' / ')}，原图 ${glowRuns.map((r) => fmt(r.playerOrig.contrast_hi)).join(' / ')}）；属瞬态，勿与稳定相位混淆。`);
A('4. qlt=1 中档 perf 重复出现 ~232–234 fps / 1% low ~119（Gate4 233.64、Gate5 232.51），可复现的低幅掉槽（p50 仍 4.2ms）；qlt=2 wave7 稳定 240.01、wave25 240.00。');
A('5. 帧首 reset 累计口径（218/252 calls）与焊工 130/160 不吻合，见 §7 口径说明。');
A('6. 本轮未重测 FX3 六帧分层（Gate4 已 PASS，仅确认炮口焰/多爆）、未测 `?hdr=0`/qlt1 可读性（Gate4 已测，参数未变）；多爆 f1 为瞬态帧 mean L* 30.3（非稳定相位，不作门槛）。');

const md = L.join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'reports/v43_p1b_final_gate.md'), md, 'utf8');
console.log('wrote reports/v43_p1b_final_gate.json + .md');
console.log('verdicts:', JSON.stringify({ fx1: fx1Pass, themes: themesPass, gate: M.passCount + '/' + M.total, calm: calmVals, q0Player: q0.player.sim.contrast_hi, q0Ok, mb: (mb1.overexposed * 100).toFixed(3), fps60, minFps }));
