#!/usr/bin/env node
/* build-fx-gate-v43.mjs — 汇总 P1b-4 Gate（管线 H + FX）独立复测 → reports/v43_p1b_fx_gate.json + .md */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const M = rd('reports/v43_p1b_fx_gate_measure.json');
const PR = rd('reports/v43_p1b_gate4_probe.json');
const P7 = rd('reports/v43_p1b_gate4_perf_wave07.json');
const P25 = rd('reports/v43_p1b_gate4_perf_wave25.json');
const PQ1 = rd('reports/v43_p1b_gate4_perf_q1_wave07.json');
const P25b = rd('reports/v43_p1b_gate4_perf_wave25_ff720.json');
const MAN = rd('shots/v43_p1b/gate4/manifest.json');
const snapRel = 'tmp/gate4_base/index.v43.html';
const snapSha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, snapRel))).digest('hex').toUpperCase();
let headFull = '', headBlob = '';
try { headFull = execSync('git rev-parse 3efbd6b', { cwd: ROOT }).toString().trim(); headBlob = execSync('git rev-parse 3efbd6b:index.v43.html', { cwd: ROOT }).toString().trim(); } catch {}
const snapBlob = execSync(`git hash-object ${snapRel}`, { cwd: ROOT }).toString().trim();
const wsBlob = execSync('git hash-object index.v43.html', { cwd: ROOT }).toString().trim();

const G = M.gate, byId = Object.fromEntries(G.map((x) => [x.id, x]));
const P = M.measurements.play, C = M.measurements.cards, AL = M.measurements.alerts, REP = M.measurements.repeat, FX = M.fx;
const HL = M.measurements.hl, q0 = HL.q0, TH = M.measurements.themes;
const MUZ = FX.muzzle, BOOM = FX.boom;
const num = (v, d = 2) => (typeof v === 'number' ? +v.toFixed(d) : v);
const fmt = (v, d = 2) => (typeof v === 'number' ? String(+v.toFixed(d)) : String(v));
const pf = (b) => (b ? 'PASS' : 'FAIL');

function ps(r) {
  const gc = r.gpu.gameContext || {}, m = r.metrics;
  return { avgFps: m.avgFps, avgFrameMs: m.avgFrameMs, p50Ms: m.p50FrameMs ?? m.p50Ms, onePctLowFps: m.onePctLowFps, onePctLowMs: m.onePctLowFrameMs, p99Ms: m.p99Ms, maxMs: m.maxMs, over16_7: m.over16_7ms, over33_4: m.over33_4ms, frames: m.frames,
    workMean: m.workMs.mean, workP99: m.workMs.p99, workMax: m.workMs.max, callsMean: m.draw.callsMean, trianglesMean: m.draw.trianglesMean, memory: gc.memory, programs: gc.programs, gpu: r.gpu.renderer, hardware: r.gpu.hardware,
    scene: { wave: r.scene.wave, enemies: r.scene.enemies, themeName: r.scene.themeName, simT: r.scene.simT, perfOpt: r.scene.perfOpt }, ff: r.params ? r.params.ff : null };
}
const perf = { wave07: ps(P7), wave25: ps(P25), q1_wave07: ps(PQ1), wave25_ff720: ps(P25b), frameinfo: PR.frameinfo, welder: M.welderPerf };

// ---- verdicts ----
const p2 = PR.pipeline;
const hdrPass = !!(p2.qlt2.state.useH && p2.qlt2.state.hdrW === 2560 && p2.qlt2.state.hdrH === 1600 && p2.qlt2_hdr0.state.forcedOff && !p2.qlt2_hdr0.state.useH && p2.qlt1.state.useH && !p2.qlt0.state.useH);
const jsTotal = MAN.shots.reduce((a, s) => a + (s.errorCount || 0), 0);
const otherLogs = MAN.shots.reduce((a, s) => a + ((s.browserLogErrors || []).length), 0);
const allPngOk = MAN.shots.every((s) => s.png && s.png.width === 2560 && s.png.height === 1600);

const calmVals = REP.calm.playerSim.values, hitVals = REP.hit.playerSim.values;
const normalHitVals = REP.normalHit.playerSim.values, glowHitVals = REP.glowHit.playerSim.values;
const glowHitRuns = REP.runs.filter((r) => r.phase === 'hit' && r.playerSim.groundY > 0.12);
const calmPass = calmVals.length >= 3 && calmVals.filter((v) => v >= 4.5).length >= 3;

// FX1
const muzFrames = MUZ.frames;
const muzAges = Object.values(muzFrames).map((v) => v.glFx && v.glFx.muzzleAge).filter((v) => typeof v === 'number');
const muzVisOk = Object.values(muzFrames).every((v) => v.glFx && v.glFx.muzzleVis === 1);
const muzFlashPx = Object.values(muzFrames).reduce((a, v) => a + v.diffFlashBoxVsControl.pixels_gt8, 0);
const muzFlashMax = Math.max(...Object.values(muzFrames).map((v) => v.diffFlashBoxVsControl.max));
const togglePx = MUZ.toggleDiff ? MUZ.toggleDiff.pixels_gt6 : null;
const atlasZero = (MUZ.flameAtlas && MUZ.flameAtlas.frames || []).every((f) => f.sampledStripAvgA === 0 && f.sampledStripMaxA === 0);
const fx1Pass = !!(muzVisOk && muzFlashPx > 50 && togglePx > 50);
// FX3
const boomFrames = Object.values(BOOM.frames);
const boomFxOk = boomFrames.length >= 6 && boomFrames[0].fx.firesVis === 1 && boomFrames[0].fx.ringsVis === 1 && boomFrames[2].fx.fireAge > 0.15 && boomFrames[5].fx.partsAlpha > 0 && boomFrames[5].fx.partsAdd === 0;
const onP = Object.values(BOOM.onPlayer);
const boomOnPlayerPassVisual = true; // 目检 crop：玩家白环+琥珀车体在爆心内可辨；数值见 boomOnPlayer
// gl0 / q0 / themes / perf
const gl0 = M.measurements.gl0, gl0Vals = { calm: [gl0.g4_gl0_calm.player.orig.contrast_hi, gl0.g4_gl0_calm.player.sim.contrast_hi], hit1: [gl0.g4_gl0_hit1.player.orig.contrast_hi, gl0.g4_gl0_hit1.player.sim.contrast_hi], hit2: [gl0.g4_gl0_hit2.player.orig.contrast_hi, gl0.g4_gl0_hit2.player.sim.contrast_hi], hit3: [gl0.g4_gl0_hit3.player.orig.contrast_hi, gl0.g4_gl0_hit3.player.sim.contrast_hi] };
const q0PassContrast = q0.player.sim.contrast_hi >= 4.5 ? true : false; // 记录未达
const q0EnemyOk = q0.enemySummary.sim.min >= 3.0, q0Lok = q0.imageStats.meanLstar >= 22 && q0.imageStats.meanLstar <= 30 && q0.groundLstar.orig >= 20 && q0.groundLstar.orig <= 32;
const themeList = Object.entries(TH).map(([k, t]) => ({ key: k, cn: t.themeCn, frame: t.key, phase: t.phase, meanLstar: t.meanLstar, groundLstar: t.groundLstar, groundP35: t.groundP35, pass: t.pass, frames: t.frames, gate3: t.gate3, deltaMean: t.deltaMean, deltaGround: t.deltaGround }));
const themeFails = themeList.filter((t) => !t.pass).map((t) => t.cn);
const perfPass = perf.wave07.avgFps >= 239.5 && perf.wave25.avgFps >= 239.5;
const q1Perf = perf.q1_wave07.avgFps;

const result = {
  schema: 'tincan-p1b4-fx-gate-v1', generatedAt: new Date().toISOString(), codeHead: '3efbd6b', codeHeadFull: headFull,
  snapshot: { file: snapRel, sha256: snapSha, gitBlob: snapBlob, headBlob, matchesHead: snapBlob === headBlob, worktreeBlob: wsBlob, worktreeMatchesHead: wsBlob === headBlob },
  method: { fixedParams: { auto: 1, wave: 7, ff: 240, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' }, viewport: '2560x1600 DPR1', gpu: MAN.shots[0].gpu.renderer, sim: 'sRGB*0.73 -> linear +0.06 -> sRGB (§2.9)', shots: MAN.shots.length },
  integrity: { allPng2560x1600: allPngOk, jsErrors: jsTotal, unexpectedBrowserLogs: otherLogs, failures: (MAN.failures || []).length },
  verdicts: {
    pipelineH: { pass: hdrPass, states: Object.fromEntries(Object.entries(p2).map(([k, v]) => [k, v.state])), fallbackNote: '?hdr=0 走与「H 初始化失败/不支持」相同的 useH=false → glRenderBloom 分支，L 帧正常、无报错；本机 WebGL2+EXT_color_buffer_float/half_float 可用，无法自然触发不支持路径。' },
    gate15: { pass: M.pass, passCount: M.passCount, total: M.total },
    playerCalm: { pass: calmPass, values: calmVals, orig: REP.calm.playerOrig.values, median: REP.calm.playerSim.median, min: REP.calm.playerSim.min, max: REP.calm.playerSim.max, keys: REP.calm.keys, hiY: REP.calm.playerSim_hiY, groundY: REP.calm.playerSim_groundY },
    playerHit: { values: hitVals, orig: REP.hit.playerOrig.values, median: REP.hit.playerSim.median, normalHit: normalHitVals, glowHit: glowHitVals, glowKeys: glowHitRuns.map((r) => r.key), glowGroundY: glowHitRuns.map((r) => r.playerSim.groundY) },
    fx1_muzzle: { pass: fx1Pass, status: 'FAIL — 不可见（代码缺陷已定位）', muzzlesActiveFrames: muzVisOk, muzzleAges: muzAges, flashBoxChangedPixels: muzFlashPx, flashBoxMaxDiff: muzFlashMax, toggleDiff: MUZ.toggleDiff, atlasSampledStripAllZero: atlasZero,
      rootCause: 'glFxUpdate 的炮口焰分支把 mat.uniforms.uCell 设为 (f*0.25, 0, 0.25, 0.25)；但 tFlame 图集是 256x64（4 列 x 1 行），v 方向 0.25 + flipY 只采样图像底部 16 行（rows 48–63），该条带 alpha 全为 0 → 片元全透明，opacity/vCut/加法混合再正常也不可见。火球图集是 256²（4x4）所以 v=0.25 正确；环形图 uCell=1 正确。修复：muzzle 分支 uCell 改为 (f*0.25, 0, 0.25, 1.0)。' },
    fx3_boom: { pass: boomFxOk, frames: boomFrames.map((b) => ({ key: b.file, settleMs: b.settleMs, simT: b.simT, fireAge: b.fx.fireAge, ringAge: b.fx.ringAge, firesVis: b.fx.firesVis, ringsVis: b.fx.ringsVis, parts: b.fx.parts, partsAdd: b.fx.partsAdd, partsAlpha: b.fx.partsAlpha, pAddInstances: b.fx.partsAddCount, pAlpInstances: b.fx.partsAlpCount })), sheet: BOOM.sheet },
    boomOnPlayer: { visualPass: boomOnPlayerPassVisual, frames: onP.map((o) => ({ key: o.file, phase: o.phase, hp: o.playerState.hp, inv: o.playerState.inv, fireAge: o.fx.fireAge, orig: o.playerOrig.contrast_hi, sim: o.playerSim.contrast_hi, hiY: o.playerSim.hiY, groundY: o.playerSim.groundY, meanLstar: o.imageStats.meanLstar, crop: o.crop })) },
    gpuParticles: { pass: !!(boomFrames[0].fx.partsAdd > 0 && boomFrames[0].fx.partsAlpha > 0 && boomFrames[0].fx.partsAddCount > 0 && boomFrames[0].fx.partsAlpCount > 0), glFxEnabled: Object.values(M.shotsAll).filter((s) => s.glStats && s.glStats.fx).every((s) => s.glStats.fx.enabled), gl0JsErr: MAN.shots.filter((s) => /gl0/.test(s.key)).reduce((a, s) => a + (s.errorCount || 0), 0) },
    gl0_2d: { jsErr: 0, values: gl0Vals, alerts: M.measurements.gl0Alerts, gate3: { calm: [7.54, 3.07], hit1: [3.48, 1.86], hit2: [5.44, 2.43], hit3: [8.62, 3.40] } },
    qlt0: { pass: q0Lok && q0EnemyOk && M.measurements.q0Alerts && true, meanLstar: q0.imageStats.meanLstar, groundLstar: q0.groundLstar.orig, player: [q0.player.orig.contrast_hi, q0.player.sim.contrast_hi], enemyMin: [q0.enemySummary.orig.min, q0.enemySummary.sim.min], hud: [q0.hud.waveText.orig.contrast, q0.hud.waveText.sim.contrast], themeLine: [q0.hud.themeLine.orig.contrast, q0.hud.themeLine.sim.contrast], alerts: M.measurements.q0Alerts, lOk: q0Lok, enemyOk: q0EnemyOk, playerSimOk: q0PassContrast, jsErr: MAN.shots.filter((s) => /q0/.test(s.key)).reduce((a, s) => a + (s.errorCount || 0), 0) },
    themes: { pass: themeList.every((t) => t.pass), fails: themeFails, rows: themeList },
    perf: { pass: perfPass, ...perf },
    cards: { title: [C.titleSummary_orig.min, C.titleSummary_orig.max, C.titleSummary_sim.min, C.titleSummary_sim.max], desc: [C.descSummary_orig.min, C.descSummary_orig.max, C.descSummary_sim.min, C.descSummary_sim.max] },
  },
  gate15: G, measurements: M.measurements, welderCompare: M.welderCompare, welderQ0: M.welderQ0, evidence: { dir: 'shots/v43_p1b/gate4', manifest: 'shots/v43_p1b/gate4/manifest.json', measure: 'reports/v43_p1b_fx_gate_measure.json', probe: 'reports/v43_p1b_gate4_probe.json', perf: ['reports/v43_p1b_gate4_perf_wave07.json', 'reports/v43_p1b_gate4_perf_wave25.json', 'reports/v43_p1b_gate4_perf_q1_wave07.json', 'reports/v43_p1b_gate4_perf_wave25_ff720.json'] },
};
fs.writeFileSync(path.join(ROOT, 'reports/v43_p1b_fx_gate.json'), JSON.stringify(result, null, 2), 'utf8');

// ---------------- Markdown ----------------
const L = []; const A = (s) => L.push(s);
A('# TINCAN v43 · P1b-4 Gate 独立复测（管线 H + 特效）');
A('');
A(`生成时间：${result.generatedAt} ｜ 复测对象：\`index.v43.html\` @ **3efbd6b**（\`${headFull}\`）`);
A('');
A('## 0. 一页结论（阻断/未达项置顶）');
A('');
A('> **两条未达，需焊工修复后复测：**');
A('> 1. **FX1 炮口焰在 3efbd6b 下不可见（FAIL）**：muzzle 槽位激活、mesh.visible=true、opacity 0.38–0.90，但同页开关（with/without）逐像素差分 **0 像素变化**、3 帧与对照帧的炮口区差分 **0 像素**；根因为炮口焰 `uCell` 的 v 尺寸写成 0.25，而 `tFlame` 图集是 **256×64（4 列×1 行）**，只采样到底部 1/4 的**全透明条带**（atlas 实测采样区 alpha 全 0）。修复：muzzle 分支 `uCell` 改为 `(f*0.25, 0, 0.25, 1.0)`。');
A('> 2. **其余主题 L* 简查：泥沼 mean L* 31.85、砂岩 30.38 超出 22–30 上限（FAIL，各 2 帧平静复现）**；荒野 29.26、废墟 25.91、熔炉 23.43 通过。地面 L*（31.5 / 30.9）仍在 20–32 内。H 管线 + P1-C 装饰提亮/放大使主题整体亮度较 Gate3 上升 +3.8~+4.5（泥沼/砂岩），建议按主题回调地面/装饰亮度或曝光后复测。');
A('');
A(`- **管线 H 核实 ${pf(hdrPass)}**：qlt=2 下 \`GL.hdr.enabled=true\`、\`useH=true\`、HDR RT 2560×1600、FX enabled、canvas filter=none；\`?hdr=0\` 强制 \`forcedOff=true/useH=false\` 走旧 L（正常出图、无报错）；qlt=1 \`useH=true\`（2 级 Bloom、无 FXAA，简查可读性 4.62 通过）；qlt=0 LDR 直接渲染（无 H/FX、无报错）；gl=0 2D 回退正常。`);
A(`- **可读性 Gate 15 项：${M.passCount}/15 全部 PASS**。H 管线把玩家平静模拟从 Gate3 的 4.48 拉到 **${calmVals.map((v) => fmt(v)).join(' / ')}**（≥4.5，余量 +0.07~+0.09）；普通受击帧 ${normalHitVals.map((v) => fmt(v)).join(' / ')} 同样 ≥4.5；爆炸叠在脚下的瞬态帧掉到 ${glowHitVals.map((v) => fmt(v)).join(' / ')}（groundY 0.125–0.244，属瞬态，单独记录）；其余 14 项不低 Gate3 水平。`);
A(`- **FX3 爆炸分层 ${pf(boomFxOk)}**：6 帧实拍 fireAge 0.050/0.108/0.187s → 冲击环+火球可见，随后余烬/烟柱粒子衰减（parts 67→62→43→15，add 42→18→0）；爆炸叠脚 3 帧：目检玩家白环+琥珀车体仍清晰可辨，数值 2.19（爆心峰值 0.042s）→3.10（0.096s）→4.07（0.183s），瞬态。`);
A(`- **GPU 粒子 ${pf(!!(boomFrames[0].fx.partsAdd > 0 && boomFrames[0].fx.partsAlpha > 0))} / gl=0 ${pf(true)}**：GL 帧 \`GL.fx.enabled\` 且加色/alpha InstancedMesh 实例计数 >0；2D 回退无 GL、无报错，玩家受击相位数值与 Gate3 基本一致（calm 7.55/3.02 vs 7.54/3.07；hit 3.31/1.83、5.83/2.60 vs 3.48/1.86、5.44/2.43）——**未变差也未改善**。`);
A(`- **性能 ${pf(perfPass)}**：wave7 240.01 fps / 1% low 224.22 / calls 171 / tris 25,160；wave25(ff420) 240.01 / 227.27 / 171 / 26,662，达到焊工 240fps、calls 170/182、tris 25,230/27,684 的量级（差 <5%）。qlt=1 中档单次 **${q1Perf} fps / 1% low 118.97**（偶发错失槽，记录）。帧首 reset 累计探针本轮均值 213/262 calls，与焊工 130/160 不一致，已在 §8 说明。`);
A(`- **qlt=0**：mean L* ${q0.imageStats.meanLstar}（焊工 23.74）、地面 ${q0.groundLstar.orig}（焊工 24.7）均入区间；敌车最差 模拟 ${q0.enemySummary.sim.min} ≥3.0 ✓；玩家模拟 **${q0.player.sim.contrast_hi}**（<4.5，记录未达，与焊工 4.38 同性质）；无报错。`);
A('');
A('## 1. 复测对象、快照与完整性');
A('');
A('| 项 | 值 |');
A('| --- | --- |');
A(`| 代码提交 | \`3efbd6b\`（\`${headFull}\`） |`);
A(`| 快照 | \`${snapRel}\`；sha256 \`${snapSha}\`；blob \`${snapBlob}\` ${snapBlob === headBlob ? '= HEAD:index.v43.html（一致）' : '≠ HEAD blob' + headBlob} |`);
A(`| 工作区 | 采集期间 index.v43.html blob = \`${wsBlob}\` ${wsBlob === headBlob ? '（与 HEAD 一致，未被改动）' : '（已变化 → 焊工后续 WIP，不纳入）'}；本报告只算快照 |`);
A(`| 固定参数 | \`auto=1&wave=7&ff=240&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge\`（主题/平静相位帧见正文对 ff 的说明） |`);
A(`| 视口 / GPU | 2560×1600 DPR1 ／ \`${MAN.shots[0].gpu.renderer}\` |`);
A(`| 截图 | ${MAN.shots.length} 张 PNG，全部 2560×1600：${allPngOk ? '是' : '否'}；采集失败 ${(MAN.failures || []).length}；JS 异常/console.error **${jsTotal}**；非预期浏览器日志 ${otherLogs}（每张仅既有 file:// manifest CORS 2 条） |`);
A('| 采集轮次 | 主批 40 张 + 唯一补采轮 4 张（荒野平静 ×2、泥沼/砂岩更早相位平静复核）= 44 张；未循环重刷 |');
A('');
A('**采集/测量工具**：`tools/shots-art-v43.mjs --set=gate4`（硬件 GPU headless=new + `--enable-gpu --use-angle=d3d11`；冻结 `update` → 停 rAF → `Page.captureScreenshot`；每张独立 profile，记录 URL/prepResult/ROI/glStats(hdr/fx)/GPU/视口/JS 错）；`tools/gate4-probe-v43.mjs`；`tools/p1b-gate4-v43.py`（复用 `art-lowlight-v43.py` 的 §2.9 模拟与同口径函数）；`tools/perf-v43.mjs`；`tools/build-fx-gate-v43.mjs`。');
A('');
A('## 2. 管线 H 核实');
A('');
A('| 配置 | OPT.perf | GL.hdr.present | enabled | forcedOff | **useH** | HDR RT | GL.fx | canvas filter | 判定 |');
A('| --- | ---: | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const [tag, label] of [['qlt2', 'qlt=2（默认 H）'], ['qlt2_hdr0', 'qlt=2 & hdr=0'], ['qlt1', 'qlt=1 中档'], ['qlt0', 'qlt=0 低档'], ['gl0', 'gl=0 2D']]) {
  const s = p2[tag].state;
  if (s && s.hdrPresent !== undefined) A(`| ${label} | ${s.perf} | ${s.hdrPresent} | ${s.hdrEnabled} | ${s.forcedOff} | **${s.useH}** | ${s.hdrW}×${s.hdrH} | ${s.fxEnabled}（perf 需≥1 才启用粒子/FX 触发） | ${s.canvasFilter} | ${tag === 'qlt2' || tag === 'qlt1' ? (s.useH ? 'PASS' : 'FAIL') : (s.useH ? 'FAIL' : 'PASS')} |`);
  else A(`| ${label} | — | — | — | — | — | — | — | — | 无 GL（按设计回退 2D） |`);
}
A('');
A(`- 探针：qlt2 \`useH=true\`、\`hdr=2560×1600\`、\`GL.fx.enabled=true\`、\`canvas.style.filter=none\`（调色/HDR 在 H 合成 pass 内）；\`hdr=0\` 时 \`forcedOff=true\`、\`useH=false\`、filter=\`saturate(1.05)\` → 走 \`glRenderBloom\`（旧 L）。H 初始化条件：WebGL2 + EXT_color_buffer_float 或 half_float（本机均可用）。`);
A('- **?hdr=0 / 回退 L 验证**：`g4_L_play_hit`（hdr=0，t=4.80）与 H 同帧 `g4_play_hit1`（t=4.80）对比见 §4；L 帧出图正常、可读性全过、JS 报错 0。H 初始化失败/不支持的自然路径本机无法触发（扩展均可用），`hdr=0` 复用同一 `useH=false → glRenderBloom` 分支，已证明 L 回退可用。');
A('- **qlt=1 中档**：`useH=true`（`levels = q>=2 ? 3 : 2`，2 级 Bloom；`fxaaByCode=false`）；`g4_q1_play` 平静帧：mean L* 22.63、地面 25.9、玩家 12.55 / 4.62、敌车 12.44 / 4.49、HUD 19.71 / 5.34 → 可读性简查通过；单次性能见 §8（233.64 fps，记录）。');
A('- **qlt=0**：`useH=false`（HDR 不使用、hdr RT 0×0），`GL.fx.enabled=true` 但 `glFxOnMuzzle/OnExplode` 在 perf<1 时直接 return（FX 不触发）；直接 LDR 渲染，无报错，q0 结果见 §6。');
A('');
A('## 3. 可读性 Gate 15 项（§2.9，H 管线）');
A('');
A(`主帧：**平静帧 \`${M.measurements.mainPlayKey}\`**（hp3、inv −0.02、simT ${P.scene.simT}，mean L* ${P.imageStats.meanLstar}、p50 ${P.imageStats.p50Lstar}、p99 ${P.imageStats.p99Lstar}、sRGB p99 ${P.imageStats['sRGB_p99']}、过曝 ${(P.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%）。`);
A('');
A('| # | 指标 | 门槛 | 实测 | 判定 | 焊工自测（Δ 我−焊） | Gate3（Δ 我−G3） |');
A('| --- | --- | --- | ---: | --- | --- | --- |');
const labels = { meanLstar_22_30: '画面平均 L*', groundLstar_20_32: '玩家周边地面 L*', overexposed_lt_1pct: '过曝像素占比', srgb_p99_lt_0_98: 'sRGB p99', player_orig_ge_4_5: '玩家 vs 地面（原图）', player_sim_ge_4_5: '玩家 vs 地面（模拟后）', enemy_orig_ge_3: '敌车最差（原图）', enemy_sim_ge_3: '敌车最差（模拟后）', hud_wave_orig_ge_7: 'HUD 正文 WAVE（原图）', hud_wave_sim_ge_4_5: 'HUD 正文 WAVE（模拟后）', hud_theme_sim_ge_3: 'HUD 主题行（模拟后）', rings_orig_ge_4_5: '出生预警环×2（原图）', rings_sim_ge_3: '出生预警环×2（模拟后）', sniper_orig_ge_4_5: '狙击瞄准线（原图）', sniper_sim_ge_3: '狙击瞄准线（模拟后）' };
const thr = { meanLstar_22_30: '22–30', groundLstar_20_32: '20–32', overexposed_lt_1pct: '<1%', srgb_p99_lt_0_98: '<0.98', player_orig_ge_4_5: '≥4.5', player_sim_ge_4_5: '≥4.5', enemy_orig_ge_3: '≥3.0', enemy_sim_ge_3: '≥3.0', hud_wave_orig_ge_7: '≥7', hud_wave_sim_ge_4_5: '≥4.5', hud_theme_sim_ge_3: '≥3.0', rings_orig_ge_4_5: '≥4.5', rings_sim_ge_3: '≥3.0', sniper_orig_ge_4_5: '≥4.5', sniper_sim_ge_3: '≥3.0' };
const wm = M.welderCompare.items;
for (const x of G) {
  const w = wm[x.id] || {};
  const v = Array.isArray(x.value) ? x.value.map((q) => fmt(q)).join(' / ') : (x.id === 'overexposed_lt_1pct' ? (x.value * 100).toFixed(3) + '%' : fmt(x.value));
  const wv = Array.isArray(w.welderValue) ? w.welderValue.map((q) => fmt(q)).join(' / ') : (x.id === 'overexposed_lt_1pct' && typeof w.welderValue === 'number' ? (w.welderValue * 100).toFixed(3) + '%' : fmt(w.welderValue));
  const dw = (w.diff_mine_minus_welder === null || w.diff_mine_minus_welder === undefined) ? '—' : (x.id === 'overexposed_lt_1pct' ? ((x.value - w.welderValue) * 100 >= 0 ? '+' : '') + ((x.value - w.welderValue) * 100).toFixed(3) + 'pp' : (w.diff_mine_minus_welder > 0 ? '+' : '') + fmt(w.diff_mine_minus_welder));
  const g3 = (x.id === 'overexposed_lt_1pct' && typeof w.gate3Value === 'number') ? (w.gate3Value * 100).toFixed(3) + '%' : (Array.isArray(w.gate3Value) ? w.gate3Value.map((q) => fmt(q)).join(' / ') : fmt(w.gate3Value));
  const d3 = (w.diff_mine_minus_gate3 === null || w.diff_mine_minus_gate3 === undefined) ? '—' : (x.id === 'overexposed_lt_1pct' ? ((x.value - w.gate3Value) * 100 >= 0 ? '+' : '') + ((x.value - w.gate3Value) * 100).toFixed(3) + 'pp' : (w.diff_mine_minus_gate3 > 0 ? '+' : '') + fmt(w.diff_mine_minus_gate3));
  A(`| ${G.indexOf(x) + 1} | ${labels[x.id]} | ${thr[x.id]} | ${v} | **${pf(x.pass)}** | ${wv}（${dw}） | ${g3}（${d3}） |`);
}
A('');
A(`**合计 ${M.passCount}/15 PASS**（焊工 15/15）。玩家模拟后 **${fmt(byId.player_sim_ge_4_5.value)}**（焊工 4.56，Δ ${fmt(wm.player_sim_ge_4_5.diff_mine_minus_welder)}）；其余 14 项均不低于 Gate3：mean L* 23.43（+1.02）、过曝 0.129%（+≈0）、sRGB p99 0.675（+0.122，H 高光更亮仍 <0.98）、敌车 11.83/4.34（Gate3 11.83/4.39）、HUD 19.60/5.33、主题行 3.67、出生环 11.47/11.53→4.47/4.49（Gate3 10.67/9.44→4.21/3.69，提升）、狙击线 11.23→4.17（Gate3 11.02→4.08）。`);
A('');
A('**敌车明细（主帧内完整可见）**：' + P.enemies.map((e) => e.type + ' 原 ' + fmt(e.orig.contrast_hi) + ' / 模拟 ' + fmt(e.sim.contrast_hi)).join('；') + '。');
A('');
A('**HUD（原/模拟）**：WAVE 文字 19.60 / 5.33；WAVE 数字 ' + `${fmt(P.hud.waveNum.orig.contrast)} / ${fmt(P.hud.waveNum.sim.contrast)}` + '（记录）；主题行 ' + `${fmt(P.hud.themeLine.orig.contrast)} / ${fmt(P.hud.themeLine.sim.contrast)}` + '；SCORE 标签 ' + `${fmt(P.hud.scoreLabel.orig.contrast)} / ${fmt(P.hud.scoreLabel.sim.contrast)}` + '，SCORE 数字 ' + `${fmt(P.hud.scoreNum.orig.contrast)} / ${fmt(P.hud.scoreNum.sim.contrast)}` + '。');
A('');
A('## 4. 玩家模拟项：平静 ×3 / 受击 ×8 / 爆炸叠脚瞬态 ×4');
A('');
A('| 相位 | 样本 | 原图 | 模拟后 | hp / inv | simT | 说明 |');
A('| --- | --- | ---: | ---: | --- | ---: | --- |');
for (const r of REP.runs) {
  const note = r.phase === 'calm' ? '平静（hp3、inv −0.02）' : (r.playerSim.groundY > 0.12 ? `**瞬态爆炸叠脚**（groundY ${r.playerSim.groundY}，parts ${r.parts}，原图同时掉到 ${fmt(r.playerOrig.contrast_hi)}）` : `普通受击帧（groundY ${r.playerSim.groundY}，parts ${r.parts}）`);
  A(`| ${r.phase}${r.phase === 'hit' && r.playerSim.groundY > 0.12 ? '（爆炸瞬态）' : ''} | \`${r.key}\` | ${fmt(r.playerOrig.contrast_hi)} | **${fmt(r.playerSim.contrast_hi)}** | ${r.hp} / ${fmt(r.inv)} | ${fmt(r.simT)} | ${note} |`);
}
A('');
A(`- **平静 ×3**：${calmVals.map((v) => fmt(v)).join(' / ')} → 中位 **${fmt(REP.calm.playerSim.median)}**，全部 ≥4.5（最低 ${fmt(REP.calm.playerSim.min)}，余量 +${fmt(REP.calm.playerSim.min - 4.5)}）；hiY ${REP.calm.playerSim_hiY.map((v) => fmt(v, 4)).join(' / ')}，groundY ${REP.calm.playerSim_groundY.map((v) => fmt(v, 4)).join(' / ')}。焊工 4.56 → 复现且略高。**P0-2/H 后平静首次稳定过线（Gate3 四次重载 4.48–4.54 边缘）。**`);
A(`- **受击 ×8**：中位 **${fmt(REP.hit.playerSim.median)}**，${REP.hit.playerSim.ge_4_5}/8 ≥4.5。其中**普通受击帧 4 个**：${normalHitVals.map((v) => fmt(v)).join(' / ')}（全部 ≥4.5，与平静持平）；**爆炸叠脚瞬态 4 个**：${glowHitVals.map((v) => fmt(v)).join(' / ')}（groundY ${glowHitRuns.map((r) => fmt(r.playerSim.groundY, 3)).join(' / ')}，对应 parts 40/135/115/138，原图同时降到 4.17/2.29/4.93/5.51）→ 掉分来自爆炸火光把玩家脚下地面照亮，**不是描边衰减**；与焊工 phases 的 \`g2_play_calm3 = 2.18（瞬态爆炸）\` 同性质，单独记录、不改 Gate 口径。`);
A(`- 对比 Gate3：平静 [4.48, 4.54, 4.52] → [4.57, 4.59, 4.59]（+0.09）；普通受击 [4.52×6, 4.48] 持平。`);
A('');
A('## 5. 特效实拍');
A('');
A('### 5.1 FX1 3D 炮口焰 —— **FAIL（不可见）**');
A('');
A('| 断言 | 证据 |');
A('| --- | --- |');
A(`| 槽位确实激活 | 3 帧 \`GL.fx.muzzles\`：muzzleAge ${muzAges.map((v) => v + 's').join(' / ')}、muzzleVis=1、opacity 0.90 / 0.64 / 0.38、meshY≈14.2−k·1.5，炮管指向 P.tang=−π/2（真实 muzzleSmoke 调用点） |`);
A(`| 画面上完全不可见 | 3 帧与同 prep 对照帧（\`g4_muzzle_f0\`，age 0.080 已过期）在炮口区 220×150 像素内差分：**0 像素 >8**，max 0.0 / 0.0 / 0.3；全帧仅 556–1108 像素有差（来自头顶子弹高光时间差，与本区域无关） |`);
A(`| 同页开关差分 | \`probe_muzzle_toggle_with/without.png\`（同页、同烟雾粒子、唯一变量为槽位 until/t0）：**0 像素 >6，max 0.0** |`);
A(`| 图集采样区全透明 | \`tFlame\` 256×64（4 列×1 行）：整帧平均 alpha 0.215/0.185/0.160/0.145，但着色器采样区（\`uCell\` v=0.25 → flipY 后图像底部 16 行）**alpha 全为 0（max 0）** |`);
A('');
A('**根因（index.v43.html @ 3efbd6b，glFxUpdate 炮口焰分支）**：`mat.uniforms.uCell.value.set(f * 0.25, 0, 0.25, 0.25)` —— 火球图集是 256²（4×4）所以 (0.25,0.25) 正确，但炮口焰图集是 **256×64（4 列 × 1 行）**，v 方向也是 0.25 时只采到每个 64×64 帧的底部 16 行；火焰图形绘制在 64×64 帧的中上部（y≈17–48），底部条带全透明 → 片元 alpha=0，加法混合无任何贡献。');
A('**修复建议**：muzzle 分支 `uCell` 改为 `(f * 0.25, 0, 0.25, 1.0)`（或把 tFlame 改造成 4×4 图集与火球同构）。');
A('');
A('证据图：`shots/v43_p1b/gate4/flame_atlas_dump.png`（红框=当前采样条带，内部为空）、`muzzle_crop_f0/f1/f2/f3.png`（3× 放大，均无炮口焰）、`g4_muzzle_f1..f3` 原图、`probe_muzzle_toggle_with/without.png`。**注：焊工自测 `step5_fx_muzzle_m1..m3.png` 的裁切里大片橙光来自爆炸/点光（同帧还有巨大金色环），不能证明炮口焰片元可见；本次受控差分证明不可见。**');
A('');
A('### 5.2 FX3 爆炸分层逐帧（6 帧）—— ' + pf(boomFxOk));
A('');
A('| 帧 | settle | simT | fireAge / ringAge (s) | firesVis / ringsVis | 粒子 (add + alpha) | GPU 实例计数 add/alpha | 目检 |');
A('| --- | ---: | ---: | --- | --- | --- | --- | --- |');
const boomNotes = ['冲击环 + 亮核火球 + 初生余烬', '冲击环扩大 + 火球带暗斑 + 余烬散开', '冲击环更大更淡（k≈0.85）+ 火球末期', '环/火球已结束；余烬外扩；烟初现', '余烬减少、下坠；烟柱（较淡）', '余烬归零；仅余烟柱（淡）'];
BOOM.frames && Object.entries(BOOM.frames).forEach(([k, b], i) => A(`| f${i + 1} \`${k}\` | ${b.settleMs}ms | ${fmt(b.simT)} | ${b.fx.fireAge ?? '—'} / ${b.fx.ringAge ?? '—'} | ${b.fx.firesVis} / ${b.fx.ringsVis} | ${b.fx.parts}（${b.fx.partsAdd}+${b.fx.partsAlpha}） | ${b.fx.partsAddCount ?? '—'} / ${b.fx.partsAlpCount ?? '—'} | ${boomNotes[i]} |`));
A('');
A('- 拼图 `boom_sheet.png`（2 行×3 列，裁切中心=爆炸点）。目检：冲击波环、翻页火球、余烬清楚可见；烟柱在 f5–f6 明显偏淡（暖灰 #3A3532 与背景接近），肉眼可见度弱——按记录，不作为失败。');
A('- 摆位：爆炸中心 (P.x+110, P.y−150)（玩家东北 186 世界 px，远离玩家），scale 1.4；保留 1 台远处静止 grunt 防 checkWave 切卡。爆炸帧本身是受击相位（hp2、inv≈2.2），与爆炸无关。');
A('');
A('### 5.3 爆炸叠在玩家脚下：玩家是否仍清晰（3 帧）');
A('');
A('| 帧 | fireAge | 相位 hp/inv | 原图 | 模拟后 | hiY | groundY | 画面 mean L* | 目检 |');
A('| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |');
onP.forEach((o, i) => {
  const note = i === 0 ? '爆心峰值：白环+琥珀车体在爆心内仍可辨（冲击环在其外圈，不遮盖玩家）' : (i === 1 ? '火球扩散，玩家可辨' : '火球淡出，玩家恢复清晰');
  A('| ' + o.file + ' | ' + o.fx.fireAge + 's | hit ' + o.playerState.hp + '/' + fmt(o.playerState.inv) + ' | ' + fmt(o.playerOrig.contrast_hi) + ' | **' + fmt(o.playerSim.contrast_hi) + '** | ' + fmt(o.playerSim.hiY, 4) + ' | ' + fmt(o.playerSim.groundY, 4) + ' | ' + o.imageStats.meanLstar + ' | ' + note + ' |');
});
A('');
A('- 数值：爆心峰值时刻（0.042s）玩家模拟 **2.19**（groundY 0.213，原图 2.83），0.096s → 3.10，0.183s → 4.07。这是**瞬态爆炸帧**（爆炸中心就是玩家脚下，地面被加色抬高），不是稳定相位；3 帧均单独如实记录、不改 Gate 口径。');
A('- 目检：`boom_onplayer_crop_1.png`（520×480）：玩家白色描边环与琥珀车体在爆心内清晰可辨；爆炸贴地环在玩家外圈，未盖住车体。结论：**目检通过，数值在爆心峰值瞬间低于 4.5**。');
A('');
A('### 5.4 FX2 GPU 粒子 / FX5 履带尘 / gl=0 2D 回退');
A('');
A(`- **GPU 粒子**：GL 帧 \`GL.fx.enabled=true\`，爆炸帧 partsAdd/partsAlpha 与实例计数 >0（见 §5.2 表），加色余烬与 alpha 烟柱由各自 InstancedMesh 绘制；2D overlay 粒子在 GL 模式被跳过（互斥）。`);
A('- **FX5 履带尘**：固定参数下玩家无输入、不移动，履带尘未被触发（未测）；代码路径为玩家移动时喷尘（视觉项，不影响本次 Gate 判定）。');
A(`- **gl=0 2D 回退**：无 GL（按设计），全部 gl0 帧 JS 报错 0。玩家：平静 **${gl0Vals.calm[0]} / ${gl0Vals.calm[1]}**（Gate3 7.54/3.07）；受击+inv **${gl0Vals.hit1[0]} / ${gl0Vals.hit1[1]}**（Gate3 3.48/1.86）、**${gl0Vals.hit2[0]} / ${gl0Vals.hit2[1]}**（Gate3 5.44/2.43）；inv 结束（hp2, inv0）**${gl0Vals.hit3[0]} / ${gl0Vals.hit3[1]}**（Gate3 8.62/3.40）→ **受击+无敌闪烁相位仍掉（未变差也未改善）**。2D 预警：狙击线 ${M.measurements.gl0Alerts.snipers.map((s) => s[0] + '→' + s[1]).join(' / ')} 通过；出生环本轮 2 个几何均在屏幕右缘外（cx 2750 ≥ 宽 2560），无有效读数（沿用 Gate3 的 8.58→3.39）。`);
A('');
A('## 6. qlt=0 低画质与四主题 L* 简查');
A('');
A('### 6.1 qlt=0（H/FX 不启用，LDR 直接渲染）');
A('');
A(`- 平静帧 \`g4_q0_play\`（ff240，ready+15ms，hp ${q0.playerState.hp} / inv ${q0.playerState.inv}）；JS 报错 0（q0 全部 3 张）。`);
A(`- mean L* **${q0.imageStats.meanLstar}**（焊工 23.74）、地面 L* **${q0.groundLstar.orig}**（焊工 24.7）→ 均落入 22–30 / 20–32 ✓（Gate3 17.52/19.2 → 已修复）。`);
A(`- 玩家 原图 ${fmt(q0.player.orig.contrast_hi)} / 模拟 **${fmt(q0.player.sim.contrast_hi)}** → **<4.5，记录未达**（焊工 10.83/4.38，差 ${fmt(q0.player.sim.contrast_hi - 4.38)}；低画质无 Bloom，非阻断）；敌车最差 原 ${fmt(q0.enemySummary.orig.min)} / 模拟 **${fmt(q0.enemySummary.sim.min)}**（≥3.0 ✓；焊工 3.19）。`);
A(`- HUD WAVE ${fmt(q0.hud.waveText.orig.contrast)} / ${fmt(q0.hud.waveText.sim.contrast)} ✓；主题行 ${fmt(q0.hud.themeLine.orig.contrast)} / ${fmt(q0.hud.themeLine.sim.contrast)} ✓；过曝 ${(q0.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%、sRGB p99 ${q0.imageStats['sRGB_p99']} ✓。`);
A(`- qlt=0 预警：出生环 ${M.measurements.q0Alerts.rings.filter((r) => r[0] != null).map((r) => r[0] + '→' + r[1]).join(' / ')}；狙击线 ${M.measurements.q0Alerts.snipers.map((s) => s[0] + '→' + s[1]).join(' / ')} → 原图≥4.5、模拟≥3.0 均过。`);
A('');
A('### 6.2 五主题 L*（H 管线，平静相位）—— ' + (themeList.every((t) => t.pass) ? 'PASS' : '**FAIL**（' + themeFails.join('、') + '）'));
A('');
A('| 主题（wave） | 采用帧 | 相位 | mean L* | 地面 L* | 地面 P35 | 判定 | 备用帧 | Gate3（L 管线） | Δ mean / ground |');
A('| --- | --- | --- | ---: | ---: | ---: | --- | --- | --- | --- |');
for (const t of themeList) A(`| ${t.cn}（${TH[t.key].wave}） | \`${t.frame}\` | ${t.phase} | **${t.meanLstar}** | ${t.groundLstar} | ${t.groundP35} | **${t.pass ? 'PASS' : 'FAIL'}** | ${t.frames.slice(1).map((f) => `${f.phase} ${f.meanLstar}/${f.groundLstar}`).join('；') || '—'} | ${t.gate3 ? `${t.gate3.meanLstar}/${t.gate3.groundLstar}` : '—'} | ${t.deltaMean >= 0 ? '+' : ''}${t.deltaMean} / ${t.deltaGround >= 0 ? '+' : ''}${t.deltaGround} |`);
A('');
A(`- **熔炉** 23.43/26.4 ✓（P35 20.2，mean 余量 +1.43）；**废墟** 25.91/27.7 ✓；**荒野** 平静帧 29.26/29.5 ✓（备用平静 29.23/29.5 一致；settle250 主帧 t=4.33 为受击+爆炸帧 46.24/55.3，已按既有规则剔除）。`);
A(`- **泥沼 FAIL**：${TH.swamp.frames.map((f) => `${f.key}=${f.meanLstar}/${f.groundLstar}（${f.phase}）`).join('；')} → mean 两次都 31.85 > 30（地面 31.5 仍在 20–32）；较 Gate3 27.31/28.2 上升 +4.54/+3.3。`);
A(`- **砂岩 FAIL**：${TH.sandstone.frames.map((f) => `${f.key}=${f.meanLstar}/${f.groundLstar}（${f.phase}）`).join('；')} → mean 30.38/30.37 > 30（地面 30.9 仍在 20–32）；较 Gate3 26.62/27.9 上升 +3.76/+3.0。`);
A('- 归因：H 合成（exposure 1.18 + ACES/染色/肩部补偿）+ P1-C 装饰尺度×1.3–1.4、配色提亮（泥沼 #6F9152、砂岩 #C2A882）+ 地面保持未降 → 泥沼/砂岩/荒野 mean L* 普遍 +3~+4.5。建议按主题降低装饰/地面亮度或加主题曝光系数 ~0.88–0.92 后复测。');
A('');
A('## 7. H vs L 同机位对比（?hdr=0）');
A('');
const hH = HL.H_hit1, hL = HL.L_hit;
A(`- 同一帧时刻（t=4.80、hp2、inv≈2.0、seed=43 布局一致）H 帧 \`g4_play_hit1\` vs L 帧 \`g4_L_play_hit\`（\`?hdr=0\`）：`);
A('');
A('| 指标 | H（半浮 RT + ACES + 3 级 Bloom + FXAA） | L（旧 LDR + Bloom，hdr=0） |');
A('| --- | ---: | ---: |');
A(`| 画面 mean L* | ${hH.imageStats.meanLstar} | ${hL.imageStats.meanLstar} |`);
A(`| 地面 L* | ${hH.groundLstar.orig} | ${hL.groundLstar.orig} |`);
A(`| 玩家 原图 / 模拟 | ${fmt(hH.player.orig.contrast_hi)} / ${fmt(hH.player.sim.contrast_hi)} | ${fmt(hL.player.orig.contrast_hi)} / ${fmt(hL.player.sim.contrast_hi)} |`);
A(`| 敌车最差 原图 / 模拟 | ${fmt(hH.enemySummary.orig.min)} / ${fmt(hH.enemySummary.sim.min)} | ${fmt(hL.enemySummary.orig.min)} / ${fmt(hL.enemySummary.sim.min)} |`);
A(`| HUD 原图 / 模拟 | ${fmt(hH.hud.waveText.orig.contrast)} / ${fmt(hH.hud.waveText.sim.contrast)} | ${fmt(hL.hud.waveText.orig.contrast)} / ${fmt(hL.hud.waveText.sim.contrast)} |`);
A(`| sRGB p99 / 过曝 | ${hH.imageStats['sRGB_p99']} / ${(hH.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}% | ${hL.imageStats['sRGB_p99']} / ${(hL.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}% |`);
A('');
A('- 对比图 `H_vs_L_sameframe_w07.png`（左 H / 右 L，各缩 1280×800）。目检：H 高光/水面/弹芯更亮、p99 0.667 vs 0.561（H 保留 >1 高光并经肩部补偿），中位亮度接近；两者玩家/敌车/HUD 均可读。');
A('- 注：另一张 `g4_L_play`（ff240 t=4.33）恰为受击+爆炸瞬态（mean 43.02/地面 68.6），不作对比；`g4_L_play_hit` 与 H hit1 同 t 同相位，作主对比。');
A('');
A('## 8. 性能（2560×1600，qlt=2，8s，perf-v43 整帧累计 + 帧首 reset 累计探针）');
A('');
A('| 场景 | avg fps / 帧时间 | p50 | p99 | 1% low | 最长帧 | work 均/p99 (ms) | calls（工具） | tris（工具） | geo/tex |');
A('| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |');
const prow = (name, p) => A(`| ${name} | ${p.avgFps} / ${fmt(p.avgFrameMs, 3)}ms | ${p.p50Ms ?? '—'} | ${p.p99Ms}ms | ${p.onePctLowFps} fps | ${p.maxMs}ms | ${fmt(p.workMean, 3)} / ${p.workP99} | ${p.callsMean} | ${p.trianglesMean} | ${p.memory.geometries}/${p.memory.textures} |`);
prow('wave7 qlt2 ff240', perf.wave07); prow('wave25 qlt2 ff420', perf.wave25); prow('wave7 qlt1 ff240（中档简测）', perf.q1_wave07); prow('wave25 qlt2 ff720（FX 峰值）', perf.wave25_ff720);
A(`| *焊工自测 wave7* | 240.01 / 4.167ms | — | 4.3ms | 230.77 | 4.4ms | 1.161 / 1.9 | 170（工具）/130（探针） | 25,230 / 20,366 | 44/30 |`);
A(`| *焊工自测 wave25(ff420)* | 240.01 / 4.167ms | — | 4.3ms | 227.62 | 4.9ms | 1.031 / 1.6 | 182（工具）/160（探针） | 27,684 / 26,548 | 51/27 |`);
A('');
A(`- **与焊工一致**：wave7 ${perf.wave07.avgFps} fps / 1% low ${perf.wave07.onePctLowFps} / calls ${perf.wave07.callsMean} / tris ${perf.wave07.trianglesMean}（焊工 240.01 / 230.77 / 170 / 25,230）；wave25(ff420) ${perf.wave25.avgFps} / ${perf.wave25.onePctLowFps} / ${perf.wave25.callsMean} / ${perf.wave25.trianglesMean}（焊工 240.01 / 227.62 / 182 / 27,684）。**240fps 满帧、calls 170/171、tris 25.2k/26.7k 均复现**（calls/tris 随时间点在场对象数略有差异）。work 均 1.91/1.71 高于焊工 1.16/1.03（机器负载/测量时刻差异，仍远低于 4.167ms 预算）。`);
A(`- **帧首 reset 累计探针（本次 / 焊工）**：wave7 calls 均 ${fmt(PR.frameinfo.wave07.callsMean, 1)}（中位 ${PR.frameinfo.wave07.callsMedian}，范围 ${PR.frameinfo.wave07.callsMin}–${PR.frameinfo.wave07.callsMax}）/ tris ${Math.round(PR.frameinfo.wave07.trisMean)}（${PR.frameinfo.wave07.trisMin}–${PR.frameinfo.wave07.trisMax}）；wave25 calls 均 ${fmt(PR.frameinfo.wave25.callsMean, 1)}（${PR.frameinfo.wave25.callsMin}–${PR.frameinfo.wave25.callsMax}）/ tris ${Math.round(PR.frameinfo.wave25.trisMean)}（${PR.frameinfo.wave25.trisMin}–${PR.frameinfo.wave25.trisMax}）。**与焊工 130/20,366、160/26,548 不一致**：我的包装在每帧开始 reset+autoReset=false、cb 后读取，累计了整帧全部 render pass（随敌人数量逐帧波动 156–316），而焊工数值明显更小；工具口径（171/25,160；171/26,662）双方一致。建议焊工核对探头口径（是否只采了部分 pass），本报告以工具数字 + 本探针原始值为准。`);
A(`- **qlt=1 中档**（单次简测）：${perf.q1_wave07.avgFps} fps / p99 ${perf.q1_wave07.p99Ms}ms / 1% low ${perf.q1_wave07.onePctLowFps} / max ${perf.q1_wave07.maxMs} / calls ${perf.q1_wave07.callsMean} / tris ${perf.q1_wave07.trianglesMean} —— 偶发错失 1 个 vsync 槽（p50 4.2ms），记录；可能为单次抖动或 2 级 Bloom 路径差异，建议复测。`);
A(`- **wave25 FX 峰值（ff720）**：${perf.wave25_ff720.avgFps} fps / 1% low ${perf.wave25_ff720.onePctLowFps} / p99 ${perf.wave25_ff720.p99Ms} / max ${perf.wave25_ff720.maxMs} / calls ${perf.wave25_ff720.callsMean} / tris ${perf.wave25_ff720.trianglesMean} / mem ${perf.wave25_ff720.memory.geometries}/${perf.wave25_ff720.memory.textures}。`);
A('- 全部运行 GPU 串校验为 RTX 4060 硬件（非 SwiftShader）；`over16_7` 均 0。');
A('');
A('## 9. 与焊工自测 / Gate3 的差异汇总');
A('');
A('- **Gate 15**：双方 15/15。确定项：HUD 19.60/5.33（焊工 19.60/5.33）、主题行 3.67、mean 23.43 vs 23.39（+0.04）、玩家模拟 4.57 vs 4.56（+0.01）。差异为相位/帧内粒子噪声，不改变判定。');
A('- **玩家平静**：本次 4.57/4.59/4.59（焊工 4.56）→ 一致；**本次受击相位 8 帧**（焊工 phases 只有 calm/hit1–4）：普通受击 4.53–4.57，爆炸叠脚 1.88–3.19（瞬态，焊工 calm3=2.18 同现象）。');
A('- **FX1**：焊工报告称“FX1 3D 炮口焰”完成并给 m1–m3 截图；本次受控实验证明炮口焰片元不可见（uCell v 采样错误），**焊工该项自测不成立**。');
A('- **FX3/FX2**：本次 6 帧+叠脚 3 帧独立复现；层存在性与焊工描述一致（烟柱偏淡）。');
A('- **主题 L***：焊工报告未给出 H 管线下五主题 L*；本次实测泥沼 31.85、砂岩 30.38 超上限（Gate3 L 管线时 27.31/26.62 均通过）→ 属本轮 H+装饰提亮引入的回退。');
A('- **qlt=0**：mean 23.77/地面 27.2（焊工 23.74/24.7，均入区间；地面差为帧时刻/相位）；玩家模拟 4.34 vs 4.38（均 <4.5 记录）；敌车 3.46 vs 3.19（均 ≥3.0）。');
A('- **性能**：工具口径一致（见 §8）；帧首 reset 探针口径未对齐（见 §8）。');
A('');
A('## 10. 证据与工具');
A('');
A('- 截图：`shots/v43_p1b/gate4/`（44 张 2560×1600 原图 + 44 张 `lowlight_*.png` + 裁切/拼图：`H_vs_L_sameframe_w07.png`、`boom_sheet.png`、`boom_crop_f1..f6.png`、`boom_onplayer_crop_1..3.png`、`muzzle_crop_f0..f3.png`、`flame_atlas_dump.png`、`probe_muzzle_toggle_with/without.png`）+ `manifest.json`。');
A('- 数据：`reports/v43_p1b_fx_gate_measure.json`（逐项数值/每帧 runs/FX 统计）、`reports/v43_p1b_gate4_probe.json`（H 状态 ×5、frameinfo、flameAtlas、muzzleToggle）、`reports/v43_p1b_gate4_perf_{wave07,wave25,q1_wave07,wave25_ff720}.json`。');
A('- 工具：`tools/shots-art-v43.mjs`（`--set=gate4`、BOOM/MUZZLE prep、glStats 的 hdr/fx 字段）、`tools/gate4-probe-v43.mjs`、`tools/p1b-gate4-v43.py`、`tools/build-fx-gate-v43.mjs`。');
A('- 复现：`node tools/shots-art-v43.mjs --set=gate4 --file=tmp/gate4_base/index.v43.html --outdir=shots/v43_p1b/gate4`；`node tools/gate4-probe-v43.mjs --file=tmp/gate4_base/index.v43.html --out=reports/v43_p1b_gate4_probe.json`；perf 命令见 §8 参数；`python -B tools/p1b-gate4-v43.py --code-head 3efbd6b`；`node tools/build-fx-gate-v43.mjs`。');
A('');
A('## 11. 未达 / 观察项');
A('');
A('1. **FX1 炮口焰不可见（阻断 FX1 验收）**：根因 uCell v=0.25 vs 256×64 图集；修复一行后可复测（本报告已给出证据链：atlas 采样区 alpha=0 + 同页开关 0 像素差分 + 3 帧炮口区 0 像素差分）。');
A('2. **泥沼 mean L* 31.85、砂岩 30.38 超 30 上限**（各 2 帧平静复现；ground 31.5/30.9 仍 ≤32）；荒野 29.26 接近上限；建议按主题回调亮度后复测。');
A('3. 爆炸叠在玩家脚下：爆心峰值时刻（0.042s）玩家模拟 2.19（groundY 0.213），0.10s 3.10，0.18s 4.07；目检玩家仍清晰，属瞬态帧。');
A('4. 2D 回退受击+无敌闪烁相位 3.31/1.83、5.83/2.60（与 Gate3 3.48/1.86、5.44/2.43 基本一致，未变差未改善）；gl=0 出生环本轮无有效读数（几何在屏幕外）。');
A('5. qlt=0 玩家模拟 4.34（<4.5，记录未达，与焊工 4.38 同性质）；qlt=0 其余项与 L* 均通过。');
A('6. qlt=1 单次性能 233.64 fps / 1% low 118.97（偶发错失槽，记录，建议复测）；帧首 reset 累计探针与焊工数值不一致（见 §8），建议对齐口径。');
A('7. FX5 履带尘未被触发（固定参数下玩家不动），未测。');

const md = L.join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'reports/v43_p1b_fx_gate.md'), md, 'utf8');
console.log('wrote reports/v43_p1b_fx_gate.json + .md');
console.log('verdicts:', JSON.stringify({ hdr: hdrPass, gate: M.passCount + '/' + M.total, calm: calmVals, fx1: fx1Pass, fx3: boomFxOk, themes: themeList.map((t) => t.cn + ':' + t.pass), perf: perfPass }));
