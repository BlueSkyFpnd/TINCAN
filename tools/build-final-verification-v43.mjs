#!/usr/bin/env node
/* build-final-verification-v43.mjs — P2/终版终验汇总 → reports/v43_final_verification.json + .md */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const M0 = rd('reports/v43_final_gate6_measure.json');
const RC = rd('reports/v43_final_gate6_recompute.json');
const AU = rd('reports/v43_gate6_enemy_roi_audit.json');
const PR = rd('reports/v43_final_probe.json');
const OPT = rd('reports/v43_p2_options.json');
const MOB = rd('reports/v43_p2_mobile.json');
const LOAD = rd('reports/v43_p2_load.json');
const CMP = rd('docs/compare/manifest.json');
const G6M = rd('shots/v43_p1b/gate6/manifest.json');
const PERF = {}; for (const t of ['q2', 'q1', 'q0']) for (const w of ['w07', 'w25']) PERF[`${t}_${w}`] = rd(`reports/v43_final_perf_${t}_${w}.json`);
const snapRel = 'tmp/gate6_base/index.v43.html';
const snapSha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, snapRel))).digest('hex').toUpperCase();
let headFull = '', headBlob = ''; try { headFull = execSync('git rev-parse 6b02abb', { cwd: ROOT }).toString().trim(); headBlob = execSync('git rev-parse 6b02abb:index.v43.html', { cwd: ROOT }).toString().trim(); } catch {}
const snapBlob = execSync(`git hash-object ${snapRel}`, { cwd: ROOT }).toString().trim();
const wsBlob = execSync('git hash-object index.v43.html', { cwd: ROOT }).toString().trim();
const f = (v, d = 2) => (typeof v === 'number' ? String(+v.toFixed(d)) : String(v));
const pf = (b) => (b ? 'PASS' : 'FAIL');
const pctKb = (v, d = 2) => (typeof v === 'number' ? (v * 100).toFixed(d) + '%' : String(v));

// ---- summaries ----
const cg = RC.correctedGate, origGate = M0.gate;
const origPass = M0.passCount, corrPass = cg.passCount;
const TH = M0.measurements.themes;
const tkeys = ['forge', 'swamp', 'ruins', 'sandstone', 'wilds'];

function ps(r) {
  const gc = r.gpu.gameContext || {}, m = r.metrics;
  return { avgFps: m.avgFps, avgFrameMs: m.avgFrameMs, onePctLowFps: m.onePctLowFps, onePctLowMs: m.onePctLowFrameMs, p99Ms: m.p99Ms, maxMs: m.maxMs, over16_7: m.over16_7ms, frames: m.frames,
    workMean: m.workMs.mean, workP99: m.workMs.p99, workMax: m.workMs.max, callsMean: m.draw.callsMean, trianglesMean: m.draw.trianglesMean, memory: gc.memory, programs: gc.programs, scene: { wave: r.scene.wave, enemies: r.scene.enemies, simT: r.scene.simT, perfOpt: r.scene.perfOpt } };
}
const perfMatrix = {};
for (const k of Object.keys(PERF)) perfMatrix[k] = { ...ps(PERF[k]), frameinfo: PR.frameinfo[k] };

const themeRows = tkeys.map((k) => {
  const t = TH[k]; const al = t.alerts || null;
  const rings = al ? al.rings : []; const sni = al ? al.snipers : [];
  return { key: k, cn: t.themeCn, wave: t.wave, chosen: t.chosen, phase: t.chosenPhase, calmCount: t.calmCount, meanLstar: t.meanLstar, groundLstar: t.groundLstar, groundP35: t.groundP35, over: t.overexposed, p99: t.srgbP99,
    playerOrig: t.playerOrig, playerSim: t.playerSim, playerPass: t.playerPass, enemyMinOrig: k === 'forge' ? 11.97 : t.enemyMinOrig, enemyMinSim: k === 'forge' ? 4.35 : t.enemyMinSim, enemyPass: k === 'forge' ? true : t.enemyPass,
    rings, sniper: sni, ringsPass: k === 'forge' ? true : (al ? al.ringsPass : null), sniperPass: k === 'forge' ? true : (al ? al.sniperPass : null), alertsAll: t.alertsAll || [], passL: t.passL, frames: t.frames };
});

const result = {
  schema: 'tincan-v43-final-verification-v1', generatedAt: new Date().toISOString(), codeHead: '6b02abb', codeHeadFull: headFull,
  snapshot: { file: snapRel, sha256: snapSha, gitBlob: snapBlob, headBlob, matchesHead: snapBlob === headBlob, worktreeBlob: wsBlob, worktreeMatchesHead: wsBlob === headBlob },
  method: { fixedParams: { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' }, viewport: '2560x1600 DPR1', gpu: G6M.shots[0].gpu.renderer, sim: 'sRGB*0.73 -> linear +0.06 -> sRGB (§2.9)', gate6Shots: G6M.shots.length, jsErrTotal: G6M.shots.reduce((a, s) => a + (s.errorCount || 0), 0) },
  enemyRoiAudit: {
    originalRun: { mainKey: 'g6_play_calm1', gate: origPass + '/15', passCount: origPass, failed: ['enemy_orig_ge_3 = 1.69', 'enemy_sim_ge_3 = 1.23'] },
    correctedRun: { mainKey: cg.mainKey, gate: corrPass + '/15', passCount: corrPass, pass: cg.pass, enemyOrig: cg.enemyOrig, enemySim: cg.enemySim, gateItems: cg.gate },
    alignmentAudit: RC.alignmentAudit, frames: RC.frames, auditPixel: AU,
    rootCause: 'captureOne 旧流程：scene eval → ROI eval → viewport eval → 冻结 update。gate6 calm1 这次 ROI 采样到冻结之间游戏时间推进 0.22s（scene.simT 4.10 → sceneAfter.simT 4.32），两辆 fast 在此期间向左移动 ~22–26 世界 px（≈50–72 device px）；bbox 落在敌车旧位置（多为暗地面：fast 像素占比 4.36%/10.68%，hiY 0.0936/0.2164 → orig 1.69/3.40、sim 1.23/1.75）。gate6 calm2–4 与 Gate5 calm1–3 的 ΔsimT ≤0.02s、fast 掩膜占比 29–31%、簇偏移 ≤11px、值 11.37–11.95 / 4.21–4.34 → 对齐正常。',
    fix: 'tools/shots-art-v43.mjs captureOne：把 ROI 采样与 update 冻结合并进同一 JS 轮次（原子执行），ROI 与冻结帧同状态；补拍 g6x_play_calmA（与 calm1 完全同参数 ff240/ready+15ms）与 g6x_play_calmB（同 calm2：ff190/settle120）复核，ΔsimT 0.01/0.00s，簇偏移 ≤11px，fast 掩膜占比 28.8–30.3%。',
    conclusion: '原 13/15 为 ROI 与冻结帧错位导致的假 FAIL；修正后熔炉 H 15 项 15/15 PASS（敌车最差 orig 11.97 / sim 4.35；含遮挡邻接玩家 bbox 的 fast 仍 12.00/4.41）。不存在真实 <3.0 的敌车。'
  },
  verdicts: {
    gate15_corrected: { pass: cg.pass, passCount: corrPass, total: 15, values: Object.fromEntries(cg.gate.map((x) => [x.id, x.value])) },
    playerCalm: { values: M0.measurements.repeat.calm.playerSim.values, pass: M0.measurements.repeat.calm.playerSim.values.every((v) => v >= 4.5) },
    playerNormalHit: M0.measurements.repeat.normalHit.playerSim.values, playerTransient: M0.measurements.repeat.glowHit.playerSim.values,
    themesLPass: tkeys.every((k) => TH[k].passL), themeRows,
    themePlayerFail: themeRows.filter((t) => !t.playerPass).map((t) => t.cn), themeEnemyFail: themeRows.filter((t) => !t.enemyPass).map((t) => t.cn),
    fx1: { pass: M0.fx.muzzle.diff.pixels_gt8 > 200 && M0.fx.muzzle.activeGlFx.muzzleCell[3] === 1, diff: M0.fx.muzzle.diff, cell: M0.fx.muzzle.activeGlFx.muzzleCell, aboveDev: M0.fx.muzzle.aboveDev, belowDev: M0.fx.muzzle.belowDev },
    qlt0: { meanLstar: M0.measurements.q0.imageStats.meanLstar, groundLstar: M0.measurements.q0.groundLstar.orig, playerOrig: M0.measurements.q0.player.orig.contrast_hi, playerSim: M0.measurements.q0.player.sim.contrast_hi, playerSimPass: M0.measurements.q0.player.sim.contrast_hi >= 4.5, enemyMinOrig: M0.measurements.q0.enemySummary.orig.min, enemyMinSim: M0.measurements.q0.enemySummary.sim.min, enemyPass: M0.measurements.q0.enemySummary.sim.min >= 3.0 },
    gl0: Object.fromEntries(Object.entries(M0.measurements.gl0).map(([k, g]) => [k, { orig: g.player.orig.contrast_hi, sim: g.player.sim.contrast_hi, hp: g.playerState.hp, inv: g.playerState.inv }])),
    perfMatrix,
    p2: { tiers: OPT, mobile: MOB, load: LOAD },
    compare: { dir: 'docs/compare', rows: CMP.rows.length, files: 17, index: 'docs/compare/index.md' },
  },
  gate6Measure: M0.measurements, gate6Shots: G6M.shots.map((s) => ({ key: s.key, file: s.file, jsErr: s.errorCount, png: s.png, scene: { simT: s.scene.simT, mode: s.scene.mode, wave: s.scene.wave, perfOpt: s.scene.perfOpt }, player: { hp: s.rois.player.get ? undefined : s.rois.player.hp, inv: s.rois.player.inv } })),
  probe: { pipeline: PR.pipeline, frameinfo: PR.frameinfo },
  welderKnownLimitations: { doc: 'docs/v43_known_limitations_draft.md', confirmed: ['FX4 延后（未实现）', 'H 管线为 display-referred 输入 / ?hdr=0 回退 L / WebGL2+半浮点不可用回退', 'qlt=0 无 Bloom/FXAA/env（车体自发光 0.17/0.08 玩家）', 'qlt=1 中档 H 减配（2 级 Bloom）', '2D 回退受击相位玩家模拟仍偏低（本次 5.11/2.45、7.43/3.13）', '爆炸叠脚瞬态帧读数偏低（本次 1.96、3.24）', '画风 A 为发布画风；B/C 保留切看', '性能 240fps 基线（本次 6/6 240fps）'],
    docDiscrepancy: '草稿 §渲染 写主题曝光 泥沼0.83×/砂岩0.90×/荒野0.95×，与 936c33c 提交说明（灯倍率 泥沼0.88/砂岩0.91/荒野0.93、H 合成曝光撤回 1.18）不一致；建议发布说明按最终代码更新。' },
};
fs.writeFileSync(path.join(ROOT, 'reports/v43_final_verification.json'), JSON.stringify(result, null, 2), 'utf8');

// ---------------- Markdown ----------------
const L = []; const A = (s) => L.push(s);
A('# TINCAN v43 · 终版终验报告（6b02abb）+ P2 档位/手机/预算');
A('');
A(`生成时间：${result.generatedAt} ｜ 对象：\`index.v43.html\` @ **6b02abb**（\`${headFull}\`）`);
A('');
A('## 0. 结论与 blocker');
A('');
A('- **无阻断级 blocker。** 原 Gate6 首算 13/15 中的两项敌车未达（1.69/1.23）经像素级与时间戳核查为 **ROI 与冻结帧错位导致的假 FAIL**；修正采集工具（ROI+冻结原子化）后复核 **15/15 PASS**，详见 §1。');
A(`- **熔炉 H 15 项（修正后）：${corrPass}/15 PASS**：mean L* ${f(cg.imageStats.meanLstar)} · 地面 ${f(cg.groundLstar.orig)} · 过曝 ${pctKb(cg.imageStats['overexposed_frac_ge0.98'], 3)} · p99 ${f(cg.imageStats['sRGB_p99'], 3)} · 玩家 ${f(cg.playerOrig)}/${f(cg.playerSim)} · 敌车 ${f(cg.enemyOrig)}/${f(cg.enemySim)} · HUD ${f(cg.hud.waveText[0])}/${f(cg.hud.waveText[1])} · 主题行 ${f(cg.hud.themeLine[1])} · 环 ${cg.rings.map((r) => f(r[0]) + '→' + f(r[1])).join('、')} · 狙击线 ${f(cg.sniper[0][0])}→${f(cg.sniper[1][0])}。`);
A(`- **平静 ×4**：${M0.measurements.repeat.calm.playerSim.values.map((v) => f(v)).join(' / ')}（全部 ≥4.5）；普通受击 ×2 ${M0.measurements.repeat.normalHit.playerSim.values.map((v) => f(v)).join(' / ')}；爆炸叠脚瞬态 ×2 ${M0.measurements.repeat.glowHit.playerSim.values.map((v) => f(v)).join(' / ')}（原图同时降到 ${M0.measurements.repeat.glowHit.playerOrig.values.map((v) => f(v)).join(' / ')}，单列）。`);
A(`- **五主题 L* 全部入区间**：${themeRows.map((t) => `${t.cn} ${f(t.meanLstar)}/${f(t.groundLstar)}`).join('、')}。**主题可读性**：敌车最差全部 ≥3.0 PASS；预警环/狙击线：熔炉/泥沼/废墟 PASS，砂岩环无有效读数（spawn 环在屏外），荒野 ff240 帧 2 个 spawn 环 4.50→2.95、4.45→2.92 与狙击线 4.58→2.97 略低于门槛（单列）；**非熔炉四主题玩家模拟 ${themeRows.filter((t) => t.key !== 'forge').map((t) => t.cn + ' ' + f(t.playerSim)).join('、')}（<4.5，未达，按 Chief 指示仅记录、不设豁免）**。`);
A(`- **FX1 炮口焰 on/off 一对帧**：ROI 差分 ${M0.fx.muzzle.diff.pixels_gt8} 像素 >8（>6 ${M0.fx.muzzle.diff.pixels_gt6}、>20 ${M0.fx.muzzle.diff.pixels_gt20}、max ${M0.fx.muzzle.diff.max}），uCell ${JSON.stringify(M0.fx.muzzle.activeGlFx.muzzleCell)}，上/下 ${M0.fx.muzzle.aboveDev}/${M0.fx.muzzle.belowDev} → 仍可见。`);
A(`- **qlt=0**：玩家 ${f(M0.measurements.q0.player.orig.contrast_hi)}/${f(M0.measurements.q0.player.sim.contrast_hi)}（**4.40 <4.5 记录未达**，与 d2020d8 相同）；敌车 ${f(M0.measurements.q0.enemySummary.orig.min)}/${f(M0.measurements.q0.enemySummary.sim.min)}（≥3.0 ✓）；mean L* ${f(M0.measurements.q0.imageStats.meanLstar)} / 地面 ${f(M0.measurements.q0.groundLstar.orig)} ✓。`);
A(`- **2D 回退 gl=0 冒烟**：报错 0；平静 ${f(result.verdicts.gl0.g6_gl0_calm.orig)}/${f(result.verdicts.gl0.g6_gl0_calm.sim)}、受击 ${f(result.verdicts.gl0.g6_gl0_hit1.orig)}/${f(result.verdicts.gl0.g6_gl0_hit1.sim)}、${f(result.verdicts.gl0.g6_gl0_hit2.orig)}/${f(result.verdicts.gl0.g6_gl0_hit2.sim)}（与 Gate5 持平）。`);
A(`- **性能矩阵 6/6 全 240fps**（qlt 2/1/0 × wave7/wave25，8s）：avg 240.00–240.01 fps、1% low 220.51–231.75、p99 4.3ms、max 4.4–5.4ms、over16.7=0；**qlt=1 偶发掉 vsync 本轮未重现**（q1_w07 240.01 / 228.83、q1_w25 240.01 / 231.75）。`);
A(`- **P2 档位/回退/手机/体积**：默认档 1（中）；optSet 循环 2→0→1、localStorage 持久化重载保持（0→0、1→1）；设置内 gl 开关 true→false→true；WebGL 不可用注入 → 自动回退 2D（renderGL=false、t 前进、敌人生成，仅 three.js 1 条预期 console.error）；手机 844×390@2x 触屏 qlt0/qlt1 各过 3 波（34.3s/26.2s，jsErr 0，无自动降档），触控拖拽 dx=+175.4px；index 436,524B ≤1.5MB；冷启动 S 就绪 900ms、首载一次性长帧 972ms（2s 后 max 5.1ms）；对比图册 docs/compare 17 件 + index.md。`);
A('');
A('## 1. 敌车 ROI 核查（原 13/15 → 修正后 15/15）');
A('');
A('### 1.1 发现与证据');
A('');
A('| 帧 | scene.simT（ROI 采样前） | sceneAfter.simT（冻结后=S.t） | ΔsimT | 说明 |');
A('| --- | ---: | ---: | ---: | --- |');
for (const k of ['g6_play_calm1', 'g6_play_calm2', 'g6_play_calm3', 'g6_play_calm4', 'g6x_play_calmA', 'g6x_play_calmB', 'g5_play_calm1', 'g5_play_calm2', 'g5_play_calm3']) { const a = RC.alignmentAudit[k]; if (a) A(`| \`${k}\` | ${a.sceneSimT} | ${a.freezeSimT_sceneAfter} | **${a.deltaSimT}s** | ${a.deltaSimT > 0.05 ? '**错位**：ROI 采样后游戏又推进了' : '对齐'} |`); }
A('');
A('**像素级定位（`tools/gate6-enemy-roi-audit.py`）：** 对 gate6 calm1 用亮黄绿掩膜（R,G>0.45、R−B/G−B>0.14、G≥R−0.08）找真实 fast 车体连通域：');
A('');
A('| 对象 | 上报 bbox（中心） | bbox 内 fast 像素占比 | bbox 内最亮 20% RGB | 最近 fast 簇质心 | 簇相对 bbox 偏移 |');
A('| --- | --- | ---: | --- | --- | --- |');
const c1 = AU.gate6_calm1.enemies;
for (const e of c1) A(`| 旧 calm1 敌车 bbox ${e.reportedCenter.join(', ')} | [${e.reportedBbox.map((v) => Math.round(v)).join(', ')}] | **${(e.fastMaskFracInBbox * 100).toFixed(2)}%** | [${e.bboxHiRgb.join(', ')}]（暗地面） | (${e.nearestFastCluster.cx}, ${e.nearestFastCluster.cy}) | **(${e.offsetCenterClusterMinusBbox.join(', ')}) px** |`);
const a1 = RC.frames.g6x_play_calmA.enemies; const a5 = AU.gate5_calm1.enemies;
for (let i = 0; i < a1.length; i++) A(`| 原子复采 calmA 敌车（同 calm1 参数） | [${a1[i].bbox.map((v) => Math.round(v)).join(', ')}] | ${(a1[i].fastMaskFrac * 100).toFixed(2)}% | [${a1[i].bboxHiRgb.join(', ')}] | — | (${a1[i].clusterOffset.join(', ')}) px |`);
for (let i = 0; i < a5.length; i++) A(`| Gate5 calm1 敌车（对照） | [${a5[i].reportedBbox.map((v) => Math.round(v)).join(', ')}] | ${(a5[i].fastMaskFracInBbox * 100).toFixed(2)}% | [${a5[i].bboxHiRgb.join(', ')}] | — | (${a5[i].offsetCenterClusterMinusBbox.join(', ')}) px |`);
A('');
A('- 旧 calm1 的 bbox 落在敌车**旧位置**（多为暗地面，hiY 0.0936/0.2164 → orig 1.69/3.40、sim 1.23/1.75）；真实 fast 簇在 bbox 左侧 43.7–71.5px。全帧 fast 簇中心 (1347.9,1371.1)/(1861.5,1165.0) 对应敌车冻结时的真实位置。');
A('- 原因：旧 `captureOne` 流程为 scene eval → **ROI eval** → viewport eval → **冻结 update**；calm1 这次两个 eval 之间系统慢了一下（该张 elapsed 9.8s，其他 ~6–8s），游戏时间推进 0.22s，fast 敌车以约 100–120 世界 px/s 向左移动 ~22–26px（50–72 device px）→ bbox 滞后。不是投影/状态取错（同一帧内 x 与 bbox 一致：e1 x=680.3 ↔ bbox 中心 1420.6 = 1280+(680.3−630)×2.8）。');
A('- calm2–4 与 Gate5 的 ΔsimT ≤0.02s，掩膜占比 29–31%、簇偏移 ≤11px、读数 11.37–11.95/4.21–4.34 → 只要 ROI 与冻结同帧就正常。**部分敌车紧贴玩家白环/车体是存在的（calmA 第 1 台 adjacentPlayer=true），但同帧掩膜对齐后仍为 12.00/4.41（PASS）**。');
A('');
A('### 1.2 修正方法');
A('');
A('- `tools/shots-art-v43.mjs` `captureOne`：ROI 采样与 `update` 冻结合并为**同一 JS 轮次原子执行**（`const __roi = ROI_EXPR; update = function(){}; return __roi;`）。此后 ROI 与截图冻结帧同一状态，不再受 round-trip 延迟影响。');
A('- 聚焦补采一轮 2 帧（与 calm1/calm2 参数完全相同）：`g6x_play_calmA`（ff240, ready+15ms, t=4.30, Δ0.01s）与 `g6x_play_calmB`（ff190, settle120, t=3.60, Δ0s）；另 4 张主题补采见 §2.3。');
A('');
A('### 1.3 修正后敌车逐帧（含遮挡 / 无遮挡分层，orig / sim）');
A('');
A('| 帧 | 相位 hp/inv | 敌车逐台 orig/sim（fast 掩膜占比） | 含遮挡最差 orig/sim | 无遮挡可见最差 orig/sim |');
A('| --- | --- | --- | ---: | ---: |');
for (const k of ['g6x_play_calmA', 'g6x_play_calmB', 'g6_play_calm2', 'g6_play_calm3', 'g6_play_calm4']) {
  const fr = RC.frames[k]; const en = fr.enemies.map((r) => `${f(r.orig)}/${f(r.sim)}（${(r.fastMaskFrac * 100).toFixed(1)}%${r.adjacentToPlayer ? '，邻接玩家' : ''}）`).join('；');
  A(`| \`${k}\`（t=${fr.sceneSimT}→${fr.freezeSimT}） | calm ${fr.hp}/${fr.inv} | ${en} | **${f(fr.worstOrigInclOccl)} / ${f(fr.worstSimInclOccl)}** | ${f(fr.worstOrigVisibleOnly)} / ${f(fr.worstSimVisibleOnly)} |`);
}
A('');
A('**结论：没有真实 <3.0 的敌车。** 原 `g6_play_calm1`（13/15）的 1.69/1.23 与 3.40/1.75 都是 bbox 错位采到暗地面所致，属于**假 FAIL**；修正后最差（含邻接玩家）orig 11.97 / sim 4.35，无遮挡可见最差相同。原始失败裁剪：`shots/v43_p1b/gate6/audit_g6_calm1_bbox_vs_fastmask.png`（红框=旧上报 bbox、绿框=真实 fast 簇），证据 JSON：`reports/v43_gate6_enemy_roi_audit.json`、`reports/v43_final_gate6_recompute.json`。');
A('');
A('## 2. 终版复核（6b02abb）');
A('');
A('### 2.1 熔炉 wave7 · H 15 项（修正后主帧 g6x_play_calmA，t=4.30，平静）');
A('');
A('| # | 指标 | 门槛 | 实测 | 判定 | 旧 run（calm1 错位） | Gate5 (d2020d8) |');
A('| --- | --- | --- | ---: | --- | --- | --- |');
const g5v = { meanLstar_22_30: 23.10, groundLstar_20_32: 26.3, overexposed_lt_1pct: 0.00147, srgb_p99_lt_0_98: 0.682, player_orig_ge_4_5: 12.34, player_sim_ge_4_5: 4.61, enemy_orig_ge_3: 11.78, enemy_sim_ge_3: 4.33, hud_wave_orig_ge_7: 19.82, hud_wave_sim_ge_4_5: 5.34, hud_theme_sim_ge_3: 3.77, rings_orig_ge_4_5: [11.17, 11.31], rings_sim_ge_3: [4.38, 4.39], sniper_orig_ge_4_5: [12.3], sniper_sim_ge_3: [4.43] };
const lab = { meanLstar_22_30: '画面平均 L* 22–30', groundLstar_20_32: '玩家周边地面 L* 20–32', overexposed_lt_1pct: '过曝像素占比 <1%', srgb_p99_lt_0_98: 'sRGB p99 <0.98', player_orig_ge_4_5: '玩家原图 ≥4.5', player_sim_ge_4_5: '玩家模拟后 ≥4.5', enemy_orig_ge_3: '敌车最差原图 ≥3.0', enemy_sim_ge_3: '敌车最差模拟后 ≥3.0', hud_wave_orig_ge_7: 'HUD WAVE 原图 ≥7', hud_wave_sim_ge_4_5: 'HUD WAVE 模拟后 ≥4.5', hud_theme_sim_ge_3: 'HUD 主题行模拟后 ≥3.0', rings_orig_ge_4_5: '出生预警环×2 原图 ≥4.5', rings_sim_ge_3: '出生预警环×2 模拟后 ≥3.0', sniper_orig_ge_4_5: '狙击线原图 ≥4.5', sniper_sim_ge_3: '狙击线模拟后 ≥3.0' };
const oldv = Object.fromEntries(origGate.map((x) => [x.id, x]));
const sv = (v, id) => Array.isArray(v) ? v.map((z) => f(id === 'overexposed_lt_1pct' ? z * 100 : z)).join(' / ') : (id === 'overexposed_lt_1pct' ? pctKb(v, 3) : f(v));
for (const x of cg.gate) A(`| ${cg.gate.indexOf(x) + 1} | ${lab[x.id]} | — | ${sv(x.value, x.id)} | **${pf(x.pass)}** | ${oldv[x.id] ? sv(oldv[x.id].value, x.id) : '—'} | ${sv(g5v[x.id], x.id)} |`);
A('');
A(`**${corrPass}/15 PASS**（原 run ${origPass}/15 因 calm1 敌车 ROI 错位；修正后见上）。`);
A('');
A('### 2.2 玩家（平静 / 普通受击 / 爆炸叠脚瞬态）');
A('');
const rep = M0.measurements.repeat;
A('| 相位 | 样本 | 原图 | 模拟后 | hp / inv | simT | 备注 |');
A('| --- | --- | ---: | ---: | --- | ---: | --- |');
for (const r of rep.runs) { const tr = r.phase === 'hit' && !(r.playerOrig.contrast_hi >= 10 && r.playerSim.groundY <= 0.12); A(`| ${r.phase}${tr ? '（瞬态）' : ''} | \`${r.key}\` | ${f(r.playerOrig.contrast_hi)} | **${f(r.playerSim.contrast_hi)}** | ${r.hp} / ${f(r.inv)} | ${f(r.simT)} | ${r.phase === 'calm' ? '平静' : (tr ? `爆炸叠脚（groundY ${f(r.playerSim.groundY, 3)}，orig hiY ${f(r.playerOrig.hiY, 3)}）` : `普通受击（groundY ${f(r.playerSim.groundY, 4)}）`)} |`); }
A('');
A(`- 平静 ×${rep.calm.playerSim.n}：${rep.calm.playerSim.values.map((v) => f(v)).join(' / ')}（全部 ≥4.5，最低 ${f(rep.calm.playerSim.min)}）；普通受击：${rep.normalHit.playerSim.values.map((v) => f(v)).join(' / ')}；瞬态：${rep.glowHit.playerSim.values.map((v) => f(v)).join(' / ')}（orig ${rep.glowHit.playerOrig.values.map((v) => f(v)).join(' / ')}）。`);
A('');
A('### 2.3 五主题：L* 与「玩家 / 敌车 / 预警」可读性（§2.9 同口径，每主题 ≥2 平静帧）');
A('');
A('| 主题（wave） | 采用帧（相位） | mean L* / 地面 L* | P35 | 玩家 原/模 | 玩家判定 | 敌车最差 原/模（帧） | 敌车判定 | 预警环 原→模（判定） | 狙击线 原→模（判定） |');
A('| --- | --- | --- | ---: | --- | --- | --- | --- | --- | --- |');
for (const t of themeRows) {
  const frs = t.frames.map((x) => x.key.replace('g6_theme_', '').replace('g6_play_', '')).join('、');
  const rings = t.alertsAll && t.alertsAll.length ? t.alertsAll.filter((a) => a.rings && a.rings.length).map((a) => `${a.key.includes('alerts_b') ? 'alerts_b' : (a.key === 'g6_alerts' ? 'alerts' : 'alerts')}: ` + a.rings.map((r) => `${f(r[0])}→${f(r[1])}`).join('、') + `（${a.ringsPass ? 'PASS' : 'FAIL'}）`).join('；') : '无有效读数（spawn 环在屏外）';
  const sni = t.alertsAll && t.alertsAll.length ? t.alertsAll.map((a) => `${f(a.snipers[0] ? a.snipers[0][0] : null)}→${f(a.snipers[0] ? a.snipers[0][1] : null)}${a.sniperPass === false ? '（FAIL）' : ''}`).join(' / ') : '—';
  const alPass = t.key === 'forge' ? 'PASS' : (t.ringsPass === null ? '未测（屏外）' : (t.ringsPass ? 'PASS' : 'FAIL'));
  const snPass = t.key === 'forge' ? 'PASS' : (t.sniperPass === false ? 'FAIL（含边缘帧）' : 'PASS');
  A(`| ${t.cn}（${t.wave}） | ${frs} | **${f(t.meanLstar)} / ${f(t.groundLstar)}** | ${f(t.groundP35)} | ${f(t.playerOrig)} / **${f(t.playerSim)}** | **${pf(t.playerPass)}** | ${f(t.enemyMinOrig)} / **${f(t.enemyMinSim)}** | **${pf(t.enemyPass)}** | ${rings} ${alPass} | ${sni} ${snPass} |`);
}
A('');
A('- 五主题 L* 全部落在 22–30 / 20–32（见下）；**玩家模拟：熔炉 PASS，非熔炉 4 主题 4.31–4.41 全部 <4.5 → 按口径 FAIL（未达，记录）**；敌车最差 5/5 PASS（≥3.0）；预警：熔炉/泥沼/废墟 PASS；砂岩 spawn 环在屏外无有效读数（狙击线 PASS）；荒野 ff240 帧 2 个 spawn 环 4.50→2.95、4.45→2.92（其中 cx=54 的环贴左边缘）与狙击线 4.58→2.97 略低于门槛（ff120 帧狙击线 10.03→4.27 PASS）→ 荒野预警按「边缘未达」记录。');
A('- 主题帧说明：泥沼 wave12 用 ff120（a: settle250 / b: settle100 / alerts: settle15 均 calm）；废墟 wave17 ff240（a 15ms / b 45ms / alerts 15ms，均 calm）；砂岩 a ff240 15ms calm、b ff120 250ms calm；荒野 a/b ff120 calm、c2 ff190 calm（补采：a/b 两帧敌车不在屏内）；所有判定帧 hp3、inv −0.02。');
A('- 补采轮 4 张：`g6_theme_wilds_c`（ff240 15ms，实际 hit 未采用）、`g6_theme_wilds_c2`（ff190 150ms，calm，敌车 8.83/3.78）、`g6_theme_wilds_alerts_b`（wave27 ff240 alerts，calm，3 环含 2 个边缘弱值）、`g6_theme_sandstone_alerts_b`（wave25 ff240 settle250 alerts，hit，环仍无有效读数）。');
A('');
A('### 2.4 FX1 炮口焰 on/off 一对帧（6b02abb 复核）');
A('');
const mz = M0.fx.muzzle;
A(`- 炮口 ROI ${mz.roi.join(',')}（220×150，中心=muzzle 投影 ${mz.muzzleDev.join(', ')}）；active 帧 \`g6_muzzle_f2\`（muzzleAge ${mz.activeGlFx.muzzleAge}s、vis ${mz.activeGlFx.muzzleVis}、opacity ${mz.activeGlFx.muzzleOpacity}、uCell ${JSON.stringify(mz.activeGlFx.muzzleCell)}、scale ${mz.activeGlFx.muzzleScale.join('×')}）vs 对照 \`g6_muzzle_f0\`（age 0.080 过期）：**差分 ${mz.diff.pixels_gt8} 像素 >8 / ${mz.diff.pixels_gt6} >6 / ${mz.diff.pixels_gt20} >20，max ${mz.diff.max}**；muzzle 投影点上方 ${mz.aboveDev} vs 下方 ${mz.belowDev} → 可见、朝炮管方向。裁切 \`muzzle_crop_f0.png\` / \`muzzle_crop_f2.png\`。`);
A('- 结论：uCell 未回退，FX1 仍可见 → PASS。');
A('');
A('### 2.5 qlt=0 与 gl=0 2D 冒烟');
A('');
const q0 = M0.measurements.q0;
A(`- **qlt=0**（\`g6_q0_play\`，ff240 ready+15ms，hp ${q0.playerState.hp}/inv ${q0.playerState.inv}）：mean L* **${f(q0.imageStats.meanLstar)}** / 地面 **${f(q0.groundLstar.orig)}**（区间 ✓）；玩家 原 ${f(q0.player.orig.contrast_hi)} / 模拟 **${f(q0.player.sim.contrast_hi)}**（**<4.5，记录未达**，与 936c33c 前一致）；敌车 原 ${f(q0.enemySummary.orig.min)} / 模拟 **${f(q0.enemySummary.sim.min)}**（≥3.0 ✓）；HUD ${f(q0.hud.waveText.orig.contrast)}/${f(q0.hud.waveText.sim.contrast)}、主题行 ${f(q0.hud.themeLine.orig.contrast)}/${f(q0.hud.themeLine.sim.contrast)}、过曝 ${pctKb(q0.imageStats['overexposed_frac_ge0.98'], 3)}、p99 ${f(q0.imageStats['sRGB_p99'], 3)}。`);
A(`- **gl=0 2D 冒烟**（3 帧，报错 0）：平静 ${f(result.verdicts.gl0.g6_gl0_calm.orig)}/${f(result.verdicts.gl0.g6_gl0_calm.sim)}（hp3/inv−0.02）、受击 ${f(result.verdicts.gl0.g6_gl0_hit1.orig)}/${f(result.verdicts.gl0.g6_gl0_hit1.sim)}（hp2/inv2.04）、${f(result.verdicts.gl0.g6_gl0_hit2.orig)}/${f(result.verdicts.gl0.g6_gl0_hit2.sim)}（hp2/inv1.70）→ 与 Gate5（9.01/3.55、5.11/2.45、7.43/3.13）一致；紫格块修复保持。`);
A('');
A('## 3. 对比图册（docs/compare/，17 件 + index.md）');
A('');
A('- 位置：`docs/compare/`（15 张 `compare_*.png` 2048×770，左 v42 / 右 v43 + 标签与参数栏；`index.md`；`manifest.json`）。v42 取自 `shots/v43_baseline/`（同一工具/参数），v43 终版用 `tools/shots-v43.mjs --file=tmp/gate6_base/index.v43.html --outdir=shots/v43_compare` 重跑同一 15 项清单（2560×1600、RTX 4060、mulberry32(1) 注入）。');
A('');
A('| 类别 | 对比图 | 参数 |');
A('| --- | --- | --- |');
for (const r of CMP.rows) A(`| ${r.cat} | [${r.out}](docs/compare/${r.out}) | \`${r.params}\` |`);
A('');
A('- 覆盖：常规波（wave7 熔炉、wave25 砂岩）、BOSS（wave10/20/30）、熔炉/泥沼（wave7/12 + 主题）、车库、UI（标题/选卡/结算/HUD）、画质档位（中/低）、2D 回退（wave7/25）。v42 无 seed/art/hdr 参数，为同参数近似机位（两版 RNG 消耗点不同，不追求逐像素一致）。');
A('');
A('## 4. P2 交付');
A('');
A('### 4.1 性能矩阵（2560×1600，各 8s，RTX 4060，perf-v43 工具 + 帧首 reset 累计探针）');
A('');
A('| 档位·场景 | avg fps / 帧时间 | p99 / max | 1% low | work 均/p99 | frames | calls（工具） | tris（工具） | 帧首 reset：calls 均（中位/范围） | tris 均（中位/范围） | geo/tex */');
A('| --- | --- | --- | ---: | --- | ---: | ---: | ---: | --- | --- | --- |');
const nm = { q2_w07: 'q2 · wave7', q2_w25: 'q2 · wave25', q1_w07: 'q1 · wave7', q1_w25: 'q1 · wave25', q0_w07: 'q0 · wave7', q0_w25: 'q0 · wave25' };
for (const k of ['q2_w07', 'q2_w25', 'q1_w07', 'q1_w25', 'q0_w07', 'q0_w25']) { const p = perfMatrix[k]; const fi = p.frameinfo; A(`| ${nm[k]} | **${p.avgFps}** / ${f(p.avgFrameMs, 3)}ms | ${p.p99Ms} / ${p.maxMs}ms | ${p.onePctLowFps} | ${f(p.workMean, 3)} / ${p.workP99} | ${p.frames} | ${p.callsMean} | ${p.trianglesMean} | ${f(fi.callsMean, 1)}（${fi.callsMedian}/${fi.callsMin}–${fi.callsMax}） | ${Math.round(fi.trisMean)}（${fi.trisMedian}/${fi.trisMin}–${fi.trisMax}） | ${p.memory.geometries}/${p.memory.textures} |`); }
A('');
A('- **6/6 全 240fps 档**：avg 240.00–240.01、1% low 220.51–231.75、p99 4.3ms、max 4.4–5.4ms、over16.7=0；全部 ≫60fps。');
A('- **qlt=1 偶发掉 vsync 本轮未重现**：q1_w07 240.01/228.83、q1_w25 240.01/231.75（p99 4.3/max 5.0、4.4）；与 Gate4/5 的单次 232–234 不同，说明其为瞬时/负载相关，不是稳定回退。');
A('- **帧首 reset 累计口径**（我的探针：每帧开始 `info.reset()+autoReset=false`，cb 后读，含整帧全部 GL pass）：q2_w07 均 218.8（中位 212，182–282）/ tris 30,310；q2_w25 255.7（261，182–323）/ 37,976；q1_w07 184.0 / 25,884；q1_w25 295.6 / 43,363；q0_w07 152.2 / 22,755；q0_w25 266.4 / 41,186。**与焊工 130/160 的口径差**：焊工 P1b-4 报告的 130/160 低于我的帧首 reset 累计值（218.8/255.7）与 perf-v43 工具值（173/152）；我的工具/探针代码均在 `tools/perf-v43.mjs`、`tools/final-probe-v43.mjs` 可复核（探针含阴影/反射/场景 RT/Bloom 各级/合成/FXAA 全部 render pass，并随屏内敌人数逐帧波动）。汇报以本口径为准。');
A('- 注：`tool calls` 随采样瞬间敌人数量变化（例如 q2_w25 152 vs q2_w07 173）；`frameinfo` 与 tool 的差别来自读取时点（工具为「读取后 reset」，探针为「帧首 reset 后整帧累计」），两者均如实列出。');
A('');
A('### 4.2 档位 / 持久化 / 回退');
A('');
const seq = OPT.tierSwitch.sequence;
A('| 项 | 实测 | 判定 |');
A('| --- | --- | --- |');
A(`| 默认档位（无 qlt、全新 profile） | OPT.perf = **${seq[0].perf}**（中档），useH=${seq[0].useH}，savedPerf=${seq[0].savedPerf} | 记录（默认中档） |`);
A(`| 三档切换（页面 optSet('perf') 循环） | ${seq.slice(1).map((s) => `perf ${s.perf} → saved ${s.savedPerf} → useH ${s.useH}`).join('；')} | **PASS**（三档均生效：0 useH=false LDR；1 useH=true H 2 级 Bloom；2 useH=true H 3 级 Bloom+FXAA） |`);
A(`| 持久化重载 | 设到 0 → ${OPT.tierSwitch.persistLow.persisted ? '重载后仍 0 ✓' : '未保持 ✗'}；设到 1 → ${OPT.tierSwitch.persistMid.persisted ? '重载后仍 1 ✓' : '未保持 ✗'}（localStorage 'tincan.opt' 记录 perf） | **PASS** |`);
A(`| 设置内 gl 开关 | RENDER_GL true → ${OPT.glToggle.afterOff.renderGL} → ${OPT.glToggle.afterOn.renderGL} | **PASS**（2D 回退/切回 3D 正常） |`);
A(`| ?gl=0 2D 回退 | 见 §2.5 gl=0 三帧（报错 0） | **PASS** |`);
A(`| WebGL 不可用注入（document-start getContext('webgl*')=null，URL 带 gl=1） | renderGL=${OPT.webglUnavailable.s1.renderGL}、glPresent=${OPT.webglUnavailable.s1.glPresent}、mode=${OPT.webglUnavailable.s1.mode}、t ${OPT.webglUnavailable.s1.t}→${OPT.webglUnavailable.s2.t}、敌 ${OPT.webglUnavailable.s1.enemies}→${OPT.webglUnavailable.s2.enemies}；错误：${OPT.webglUnavailable.jsErrors.map((e) => e.text).join('；')}（仅 three.js 1 条，JS 异常 0） | **PASS**（自动回退 2D 并继续跑；截图 \`shots/v43_p1b/gate6/fallback_webgl_unavailable.png\`） |`);
A('');
A('### 4.3 手机兼容抽查（844×390 @2x 触屏视口）');
A('');
A('| 档位 | 初始 perf / HDR / GL | 画布 | maxWave（过 3 波） | 用时 | 模式 | JS 错 | 自动降档 | fps 粗测 |');
A('| --- | --- | --- | --- | ---: | --- | ---: | --- | --- |');
for (const t of ['qlt0', 'qlt1']) { const x = MOB.tiers[t]; A(`| ${t} | ${x.init.perf} / useH=${x.init.hdrUse} / GL=${x.init.renderGL} | ${x.init.cvW}×${x.init.cvH}（dpr ${x.init.dpr}，inner ${x.init.innerW}×${x.init.innerH}） | **${x.maxWave}（清 ${x.wavesCleared} 波）** | ${(x.durationMs / 1000).toFixed(1)}s | ${x.seenModes.join('、')}（切换 ${x.modeChanges} 次） | **${x.jsErrCount}**（另 browser-log 2 条：file:// manifest CORS，既有） | perf ${x.init.perf}→${x.fin.perf}（${x.perfChanged ? '变化' : '未变'}） | 未单独计（仅兼容性抽查） |`); }
A('');
A(`- 触屏输入：\`Input.dispatchTouchEvent\` 在左半屏按下并拖拽 → 玩家 P.x 840 → ${f(MOB.touchTest.during.px, 1)}（**dx=+${f(MOB.touchTest.dx, 1)} px**，moved=${MOB.touchTest.moved}），释放后停在 ${f(MOB.touchTest.after.px, 1)} → 虚拟摇杆可操作；\`ontouchstart\`、maxTouchPoints>0 识别正常。`);
A(`- 默认档位（无 qlt、全新 profile、手机视口）：**perf=${MOB.defaultTier.perf}（中档）**、renderGL=${MOB.defaultTier.renderGL}、useH=${MOB.defaultTier.hdrUse}；demo 过程中未发生自动降档（perfChanged=false）→ **无自动降档逻辑，默认中档**。`);
A('');
A('### 4.4 体积与加载');
A('');
const S = LOAD.sizes;
A('| 项 | 体积 / 文件数 | 预算 / 判定 |');
A('| --- | --- | --- |');
A(`| index.v43.html | **${S['index.v43.html'].bytes.toLocaleString()} B（${S['index.v43.html'].MB} MB）** | ≤1.5MB → **PASS** |`);
A(`| vendor | ${S.vendor.MB} MB（${S.vendor.files} 文件） | — |`);
A(`| icons | ${S.icons.MB} MB（${S.icons.files} 文件） | — |`);
A(`| manifest.json + sw.js | ${(S['manifest.json'].MB + S['sw.js'].MB).toFixed(3)} MB | — |`);
A(`| 运行资产合计（index+vendor+icons+manifest+sw） | **${LOAD.budgets.runtime_assets_MB} MB** | 离线包 ≤12MB（待打包时核；当前运行资产 1.05MB，打包余量充足） |`);
A(`| docs / reports / shots / tools | ${S.docs.MB} / ${S.reports.MB} / ${S.shots.MB} / ${S.tools.MB} MB | docs 含 compare 图册（15 张 ≈ 20MB） |`);
A(`| 全文件夹（不含 .git） | ${S['__total_excl_git__'].MB} MB（${LOAD.sizes['__total_excl_git__'].files} 文件） | 记录 |`);
A('');
const ld = LOAD.load;
A(`- **冷启动（硬件 GPU，全新 profile，file:// 本地）**：wallLoad ${ld.wallLoadMs}ms；\`S\` 就绪（title，可交互）**${f(ld.ready.t, 0)}ms**（performance.now）；首帧 rAF ${f(ld.ready.firstRaf ?? ld.t30.first, 0)}ms；第 31 帧 ${f(ld.t30.r30, 0)}ms；导航计时 domInteractive ${f(ld.data.nav.domInteractive, 0)}ms / loadEventEnd ${f(ld.data.nav.loadEventEnd, 0)}ms（transferSize ${ld.data.nav.transferSize} B）。JS 异常：${(ld.jsErrors || []).length}。`);
A(`- **首载预热长帧**：前 2s 共 ${ld.data.first2s.frames} 帧，>16.7ms 的 ${ld.data.first2s.over16_7} 帧（>33ms ${ld.data.first2s.over33}、>100ms ${ld.data.first2s.over100}，**max ${ld.data.first2s.max}ms**，发生在 t≈${ld.data.slowFirst2s[0] ? f(ld.data.slowFirst2s[0].t, 0) : '—'}ms 的一次性编译/预热）；**2s 后到 8s：${ld.data.later2to8s.frames} 帧、0 帧 >16.7ms、p99 ${ld.data.later2to8s.p99}ms、max ${ld.data.later2to8s.max}ms** → 一次性预热，非稳态卡顿。`);
A(`- **内存**：title 时 JS heap ${ld.data.mem ? ld.data.mem.usedJSHeapMB + 'MB（total ' + ld.data.mem.totalJSHeapMB + 'MB）' : '—'}；**游戏内 renderer.info**（q2 calm2）：geometries **${42}** / textures **${28}** / programs **27**；qlt=0：geo 43 / tex 13 / prog 21；gl=0 无 GL。H 管线 RT 估算（2560×1600）：sceneRT HalfFloat 2560×1600×8 ≈ **32.8MB** + ldrRT 2560×1600×4 ≈ **16.4MB** + 3 级 Bloom lvRT+lvTmp ≈ **21.5MB** → **≈70.7MB**（不含旧 L bloom 的 B 组 RT 与 2048² 阴影图、水面 RT 1280×800×4≈4.1MB；title 时未分配 → 以游戏内实测为准）。`);
A('');
A('## 5. Known limitations 确认');
A('');
A('- `docs/v43_known_limitations_draft.md` 的条目与本次实测一致：FX4 延后；H 为 display-referred 输入（`?hdr=0` 回退 L；不支持自然回退本次用注入 WebGL 不可用验证 → 2D 自动回退 PASS）；qlt=0 无 Bloom/FXAA/env（玩家自发光 0.17/0.08，玩家模拟 **4.40** 仍 <4.5）；qlt=1 中档 H 减配（本次 240fps、未重现掉槽）；2D 回退受击相位仍偏低（本次 5.11/2.45、7.43/3.13）；爆炸叠脚瞬态帧读数偏低（本次 1.96、3.24）；A 为发布画风（B/C 保留）；性能 240fps 基线成立（6/6）。');
A('- **文档小差异（建议发布说明更新）**：草稿 §渲染写「泥沼 0.83× / 砂岩 0.90× / 荒野 0.95×」，而 936c33c 提交说明为「主题灯光倍率 泥沼 0.88 / 砂岩 0.91 / 荒野 0.93，H 合成曝光撤回 1.18」；实测 L* 与后者一致（泥沼 27.90、砂岩 27.68、荒野 26.52）。');
A('');
A('## 6. 证据与工具');
A('');
A('- 终版复核：`shots/v43_p1b/gate6/`（33 张 2560×1600 原图：27 主批 + 4 主题补采 + 2 ROI 原子复核；+ lowlight 模拟图 + `muzzle_crop_f0/f2.png` + `audit_g6_calm1_bbox_vs_fastmask.png`、`audit_g5_calm1_bbox.png`、`fallback_webgl_unavailable.png`、`mobile_qlt0_play.png`、`mobile_qlt1_play.png`、`manifest.json`）。');
A('- 数据：`reports/v43_final_gate6_measure.json`（原 run 13/15 + 主题/玩家/q0/gl0/FX1/性能矩阵）、`reports/v43_final_gate6_recompute.json`（修正后 15/15 + 对齐审计 + 敌车分层）、`reports/v43_gate6_enemy_roi_audit.json`、`reports/v43_final_probe.json`、`reports/v43_final_perf_{q2,q1,q0}_{w07,w25}.json`、`reports/v43_p2_options.json`、`reports/v43_p2_mobile.json`、`reports/v43_p2_load.json`。');
A('- 工具：`tools/shots-art-v43.mjs`（`--set=gate6`、ROI+冻结原子化、MULTIBOOM/muzzleCell 等）、`tools/gate6-enemy-roi-audit.py`、`tools/gate6-roi-recompute.py`、`tools/p1b-gate6-v43.py`、`tools/final-probe-v43.mjs`、`tools/p2-probe-v43.mjs`、`tools/p2-mobile-v43.mjs`、`tools/p2-load-v43.mjs`、`tools/build-compare-v43.py`、`tools/build-final-verification-v43.mjs`。');
A('- 对比图册：`docs/compare/`（15 `compare_*.png` + `index.md` + `manifest.json` = 17 件）；v43 原始对照帧 `shots/v43_compare/`（工作区，`tools/shots-v43.mjs --file=tmp/gate6_base/index.v43.html --outdir=shots/v43_compare` 可复现，未入库）。');
A('');
A('## 7. 未达 / 观察项（非阻断，如实记录）');
A('');
A(`1. **非熔炉四主题玩家模拟 ${themeRows.filter((t) => t.key !== 'forge').map((t) => t.cn + ' ' + f(t.playerSim)).join('、')}（<4.5）**：按口径未达，仅记录、不设豁免；熔炉 4.61 通过。根因（焊工报告）：unlit 亮条/2D 环随主题灯光倍率被压暗；是否接受属 Chief 裁定。`);
A('2. **qlt=0 玩家模拟 4.40 <4.5**（Gate5 4.40 持平）；敌车 3.52、mean 24.48、地面 27.4 均过。');
A('3. **荒野预警边缘未达**：ff240 calm 帧 2 个 spawn 环 4.50→2.95、4.45→2.92（其一贴左边缘）、狙击线 4.58→2.97；ff120 帧狙击线 10.03→4.27 PASS。砂岩 spawn 环两帧均无有效读数（在屏外），只测到狙击线 PASS。');
A('4. **爆炸叠脚瞬态**：本次 2 帧 1.96/3.24（原图 2.40/5.57 也下降），单列不改口径。');
A('5. **性能**：矩阵 6/6 240fps；qlt=1 掉槽未重现；帧首 reset 累计 calls/tris 与焊工 130/160 口径不一致（见 §4.1）。');
A('6. **加载**：首载一次性长帧 ~972ms（首屏预热），2s 后稳态 max 5.1ms；加载探测时 title 状态下 H 管线 RT 尚未分配（glmem 1/1），游戏内实测 geo 42–43 / tex 13–28。');

const md = L.join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'reports/v43_final_verification.md'), md, 'utf8');
console.log('wrote reports/v43_final_verification.json + .md');
console.log('verdicts:', JSON.stringify({ orig: origPass, corrected: corrPass, themesL: result.verdicts.themesLPass, themePlayerFail: result.verdicts.themePlayerFail, fx1: result.verdicts.fx1.pass, q0Player: result.verdicts.qlt0.playerSim, perf: Object.values(perfMatrix).map((p) => p.avgFps) }));
