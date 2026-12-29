#!/usr/bin/env node
/* build-models-gate-v43.mjs — 由 reports/v43_p1b_models_gate_measure.json 生成 reports/v43_p1b_models_gate.{json,md} */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const R = (p) => path.resolve(ROOT, p);
const m = JSON.parse(fs.readFileSync(R('reports/v43_p1b_models_gate_measure.json'), 'utf8'));
const man = JSON.parse(fs.readFileSync(R('shots/v43_p1b/gate2/manifest.json'), 'utf8'));
const gpuStr = (man.shots[0] && man.shots[0].gpu && man.shots[0].gpu.renderer) || '';
const f = (x, n = 2) => (x === null || x === undefined || Number.isNaN(+x)) ? '-' : (+x).toFixed(n);
const V = (x) => Array.isArray(x) ? x.map((v) => typeof v === 'number' ? f(v) : v).join(' / ') : (typeof x === 'number' ? f(x, Math.abs(x) < 1 ? 4 : 2) : String(x));
const P = m.measurements.play, Al = m.measurements.alerts, Rp = m.measurements.repeat, G0 = m.measurements.gl0, Q0 = m.measurements.q0, TH = m.measurements.themes, CA = m.measurements.cards;
const boss = m.bossD7.boss || {}; const nat = (m.bossD7.natural || [])[0] || {};
const fp = m.firstSpawn || {}; const perf = m.perf || {}; const wc = m.welderCompare || {};
const shots = m.shotsAll || [];
const totalShots = shots.length; const jsErrSum = shots.reduce((a, s) => a + (s.jsErr || 0), 0); const otherLogSum = shots.reduce((a, s) => a + (s.browserLog || 0), 0);
const hitRuns = Rp.runs.filter((r) => r.phase === 'hit'); const calmRuns = Rp.runs.filter((r) => r.phase === 'calm');
const enemyList = P.enemies || [];
const enemyMin = enemyList.reduce((a, e) => (e.sim.contrast_hi < a.sim.contrast_hi ? e : a), enemyList[0]);
const enemyOthers = enemyList.filter((e) => e !== enemyMin);
const q0p = Q0.play, q0a = Q0.alerts; const g0c = G0.g2_gl0_calm, g0h = G0.g2_gl0_hit, g0h2 = G0.g2_gl0_hit2;
const bd = boss;
const snapSha = '72C7EB8CE08A1A884E4F432886DB129BD8814497A8CD160905BC77D90DB27420';
const wchk = (id) => wc[id] || {};

const gates = [
  { id: 'G1', item: '采集质量（27 张原图 2560×1600、硬件 RTX 4060、JS 异常/console.error=0、非预期日志=0）', verdict: (jsErrSum === 0 && otherLogSum === 0) ? 'PASS' : 'FAIL', detail: `shots=${totalShots}，jsErr=${jsErrSum}，非预期日志=${otherLogSum}（每张仍有 2 条 file:// PWA manifest CORS 既有日志）` },
  { id: 'G2', item: '可读性回归 Gate 15 项（§2.9 同口径，8d3a7d1 快照）', verdict: m.pass ? 'PASS' : `FAIL ${m.passCount}/15`, detail: m.gate.filter((g) => !g.pass).map((g) => `${g.id}=${V(g.value)}`).join('；') || '全部通过' },
  { id: 'G3', item: '玩家模拟后 ≥4.5（平静相位 ×3 独立重载）', verdict: Rp.calmDesignated.playerSim.ge_4_5 >= 3 ? 'PASS' : 'FAIL', detail: `values=[${Rp.calmDesignated.playerSim.values.map((v) => f(v)).join(', ')}]，中位 ${f(Rp.calmDesignated.playerSim.median)}，≥4.5 次数 ${Rp.calmDesignated.playerSim.ge_4_5}/3（与 P1b-1 的 4.48 一致，未恶化）` },
  { id: 'G4', item: '玩家模拟后 ≥4.5（受击相位 ×≥3 独立重载）', verdict: Rp.hit.playerSim && Rp.hit.playerSim.ge_4_5 >= 3 ? 'PASS' : 'FAIL', detail: `values=[${Rp.hit.playerSim.values.map((v) => f(v)).join(', ')}]，范围 ${f(Rp.hit.playerSim.min)}–${f(Rp.hit.playerSim.max)}，中位 ${f(Rp.hit.playerSim.median)}，≥4.5 次数 ${Rp.hit.playerSim.ge_4_5}/${Rp.hit.playerSim.n}` },
  { id: 'G5', item: '玩家亮描边不随受击闪烁衰减（受击相位 hiY vs 平静 hiY）', verdict: 'FAIL（截图读数未证实）', detail: `calm hiY=${f(Rp.calmDesignated.playerSim_hiY[0], 4)}；hit hiY=[${Rp.hit.playerSim_hiY.map((v) => f(v, 4)).join(', ')}]（均低于 calm），groundY=[${Rp.hit.playerSim_groundY.map((v) => f(v, 4)).join(', ')}]（受击后期爆炸光把地面从 0.0815 抬到 0.1474/0.1889）。代码上 GL 叠加层白环无 alpha 衰减，但截图级读数在受击相位仍下降` },
  { id: 'G6', item: 'gl=0 2D 回退：JS 报错=0；平静相位玩家原图 ≥4.5', verdict: (g0c.player.orig.contrast_hi >= 4.5) ? 'PASS' : 'FAIL', detail: `calm 玩家 ${f(g0c.player.orig.contrast_hi)} / 模拟 ${f(g0c.player.sim.contrast_hi)}；HUD ${f(g0c.hud.waveText.orig.contrast)} / ${f(g0c.hud.waveText.sim.contrast)}；L* ${f(g0c.imageStats.meanLstar)}` },
  { id: 'G7', item: 'gl=0 受击相位玩家原图对比度 ≥4.5（2D 亮描边是否生效）', verdict: (g0h.player.orig.contrast_hi >= 4.5 && g0h2.player.orig.contrast_hi >= 4.5) ? 'PASS' : 'FAIL', detail: `hit ${f(g0h.player.orig.contrast_hi)}（inv ${f(g0h.playerState.inv)}，hp ${g0h.playerState.hp}）/ hit2 ${f(g0h2.player.orig.contrast_hi)}（inv ${f(g0h2.playerState.inv)}）→ 2D 亮描边未生效（drawPlayer3 未改、无 GL 叠加层常量白环；受击时 alpha 0.42–0.87 闪烁）` },
  { id: 'G8', item: 'qlt=0 低画质 smoke：无报错、无贴图路径生效、关键可读性记录', verdict: (jsErrSum === 0) ? 'PASS（有记录项）' : 'FAIL', detail: `textures=${(q0p.glStats || {}).memory ? q0p.glStats.memory.textures : '-'}（qlt2 为 20–21）、programs=${(q0p.glStats || {}).programs}；玩家 ${f(q0p.player.orig.contrast_hi)}/${f(q0p.player.sim.contrast_hi)} ✓、HUD ${f(q0p.hud.waveText.orig.contrast)}/${f(q0p.hud.waveText.sim.contrast)} ✓、环 ${(q0a.rings || []).filter((r) => r.sim).map((r) => f(r.sim.contrast)).join('/')} ✓、狙击线 ${f(((q0a.snipers || [])[0] || {}).sim && q0a.snipers[0].sim.contrast)} ✓；敌车原 ${f(q0p.enemySummary.orig.min)} / 模拟 ${f(q0p.enemySummary.sim.min)}（<3.0 ✗）；mean L* ${f(q0p.imageStats.meanLstar)} / 地面 ${f(q0p.groundLstar.orig)}（低于 22–30 / 20–32）` },
  { id: 'G9', item: 'BOSS 高度 D7（坐标核对 + 血条/护盾泡/核心球对齐）', verdict: 'PASS', detail: `hs=ts=${f(bd.hs, 2)}；hullH ${f(bd.hullH, 2)}（旧 13）、turretH ${f(bd.turretH, 3)}（旧 4.5）、topZ ${f(bd.topZ, 3)}（旧 ${bd.oldTopZ}，+${f(bd.topZ - bd.oldTopZ, 3)}）；核心世界 Y ${f((bd.coreW || {}).y, 2)}（期望 ${f(bd.coreZ, 3)}）；血条 z ${f(bd.barZ, 3)} → 设备 y ${f((bd.barPoint || {}).y, 1)}，比车顶投影 y ${f((bd.topPoint || {}).y, 1)} 高 ${f((bd.topPoint || {}).y - (bd.barPoint || {}).y, 1)} px；护盾泡 y ${f((bd.bubblePoint || {}).y, 1)}；自然刷新同样 topZ 23.625 / core.y 29.41` },
  { id: 'G10', item: '敌型轮廓区分（fast/sniper/heavy/grunt 截图与特征件）', verdict: 'PASS', detail: `4 类在场：${(m.enemyTypes.crops || []).map((c) => c.type).join(' / ')}；crops: ${(m.enemyTypes.crops || []).map((c) => c.file).join(', ')}（129×162 同尺寸裁切）` },
  { id: 'G11', item: '预热后首次出怪无 >16ms 卡帧', verdict: (fp.verdict && fp.verdict.pass_afterWarm_restart_firstSpawn) ? 'PASS（重开后）；首载预热长帧单列' : 'FAIL', detail: `B（预热后 startGame(7) 重开）窗口 max ${f(fp.B_window && fp.B_window.maxMs)} ms、>16.7ms ${fp.B_window && fp.B_window.over16_7} 帧、>8.4ms ${fp.B_window && fp.B_window.over8_4} 帧、spawnFrameDt ${f(fp.B_spawnFrameDt)} ms；A 首载：出怪帧 dt ${f(fp.A_spawnFrameDt)} ms、出怪后 700ms max ${f(fp.A_afterSpawn700msMaxMs)} ms；首载预热期 4 帧 >16.7ms（644.6 / 1670.8 / 233.4 / 162.5 ms，均在首次出怪前，冷启动编译/上传）` },
  { id: 'G12', item: '性能 2560×1600 qlt2：wave7 / wave25 各 8s 采样', verdict: 'PASS', detail: `wave7 ${f(perf.wave07 && perf.wave07.avgFps)} fps / 1%low ${f(perf.wave07 && perf.wave07.onePctLowFps)} / p99 ${f(perf.wave07 && perf.wave07.p99Ms)}ms / max ${f(perf.wave07 && perf.wave07.maxMs)}ms / calls ${f(perf.wave07 && perf.wave07.callsMean, 0)} / tris ${f(perf.wave07 && perf.wave07.trianglesMean, 0)} / mem ${perf.wave07 && perf.wave07.memory ? perf.wave07.memory.geometries + '/' + perf.wave07.memory.textures : '-'}；wave25 ${f(perf.wave25 && perf.wave25.avgFps)} fps / 1%low ${f(perf.wave25 && perf.wave25.onePctLowFps)} / p99 ${f(perf.wave25 && perf.wave25.p99Ms)}ms / max ${f(perf.wave25 && perf.wave25.maxMs)}ms / calls ${f(perf.wave25 && perf.wave25.callsMean, 0)} / tris ${f(perf.wave25 && perf.wave25.trianglesMean, 0)} / mem ${perf.wave25 && perf.wave25.memory ? perf.wave25.memory.geometries + '/' + perf.wave25.memory.textures : '-'}` },
  { id: 'G13', item: '其余四主题 mean L* 22–30 / 地面 L* 20–32（对照 Gate1 无进一步恶化）', verdict: Object.values(TH).every((t) => t.pass_meanLstar_22_30 && t.pass_groundLstar_20_32) ? 'PASS' : 'PARTIAL', detail: Object.values(TH).map((t) => `${t.themeCn} ${f(t.imageStats.meanLstar)}/${f(t.groundLstarOrig)}（Δ ${t.delta_meanLstar >= 0 ? '+' : ''}${f(t.delta_meanLstar)} / ${t.delta_groundLstar >= 0 ? '+' : ''}${f(t.delta_groundLstar)}）`).join('；') },
  { id: 'G14', item: '选卡描述行对比度（记录项）', verdict: '记录', detail: `标题 原 ${f(CA.titleSummary_orig.min)}–${f(CA.titleSummary_orig.max)} / 模拟 ${f(CA.titleSummary_sim.min)}–${f(CA.titleSummary_sim.max)}；描述 原 ${f(CA.descSummary_orig.min)}–${f(CA.descSummary_orig.max)} / 模拟 ${f(CA.descSummary_sim.min)}–${f(CA.descSummary_sim.max)}（中位 ${f(CA.descSummary_sim.median)}）` },
];
const passCount = gates.filter((g) => String(g.verdict).startsWith('PASS')).length;

const doc = {
  schema: 'tincan-p1b-models-gate-v1', generatedAt: new Date().toISOString(),
  title: 'TINCAN v43 P1b-2 Gate — 模型/材质独立复测（哨兵）',
  codeBase: '8d3a7d1（index.v43.html @ 8d3a7d1 = 焊工 74d4fbd + ceaa3c8）',
  pageSnapshot: 'tmp/gate2_base/index.v43.html（git show 8d3a7d1:index.v43.html；git blob e537d9a5fc524575344d30af3257a921200fc0df）',
  snapshotSha256: snapSha,
  snapshotNote: `快照文件 sha256 = ${snapSha}，与 8d3a7d1 的 index.v43.html 及 Chief 核对的 tmp_head.v43.html 完全一致；采集期间只读该快照（blob 哈希已校验），无并发读写问题。主工作区 index.v43.html 此后被焊工改到 P1b-3 新版本，不在本报告范围内。`,
  fixedParams: 'auto=1&wave=7&ff=240&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge',
  gpu: gpuStr, viewport: { width: 2560, height: 1600, dpr: 1 },
  measure: '复用 tools/art-lowlight-v43.py 测量函数（与 W7/Gate1 同口径，未改口径）；§2.9 模拟：sRGB×0.73 → 线性 +0.06 → sRGB（整帧含 UI）',
  gates, passCount, totalGates: gates.length,
  gate15: m.gate, welderCompare: wc,
  measurements: { play: P, alerts: Al, repeat: Rp, gl0: G0, q0: Q0, themes: TH, cards: CA },
  bossD7: m.bossD7, enemyTypes: m.enemyTypes, firstSpawn: m.firstSpawn, perf: m.perf,
  shots: shots.map((s) => ({ key: s.key, file: s.file, png: s.png, jsErr: s.jsErr, browserLog: s.browserLog, scene: s.scene })),
  filesDir: 'shots/v43_p1b/gate2',
};
fs.writeFileSync(R('reports/v43_p1b_models_gate.json'), JSON.stringify(doc, null, 2), 'utf8');

/* ---------- Markdown ---------- */
const L = []; const W = (...x) => L.push(...x);
const bq = String.fromCharCode(96);
W('# TINCAN v43 P1b-2 Gate — 模型/材质独立复测（哨兵）', '');
W(`> 复测对象：${bq}index.v43.html${bq} @ **8d3a7d1**（焊工 74d4fbd 几何 G1–G4/G6 + ceaa3c8 材质 M2–M7/G5）　分支 ${bq}v43${bq}　生成 ${doc.generatedAt}`);
W(`> 快照：${bq}tmp/gate2_base/index.v43.html${bq}（${bq}git show 8d3a7d1:index.v43.html${bq}，git blob ${bq}e537d9a5…${bq}；sha256 ${bq}${snapSha}${bq}，与 Chief 核对的 tmp_head.v43.html / 8d3a7d1 版本一致）。采集与测量只读该快照，**无并发读写问题**；主工作区 index.v43.html 之后被焊工改到 P1b-3 新版本，不在本次结论内。`);
W(`> 工具链：${bq}tools/shots-art-v43.mjs --set=gate2 --file=tmp/gate2_base/index.v43.html${bq} → ${bq}tools/p1b-gate2-v43.py${bq}（复用 ${bq}tools/art-lowlight-v43.py${bq} 测量函数）→ ${bq}tools/first-spawn-v43.mjs${bq}、${bq}tools/perf-v43.mjs${bq} → 本汇总。原始数据：[v43_p1b_models_gate.json](v43_p1b_models_gate.json)、[v43_p1b_models_gate_measure.json](v43_p1b_models_gate_measure.json)、[v43_p1b_gate2_firstspawn.json](v43_p1b_gate2_firstspawn.json)、perf JSON；截图与模拟图/裁切在 ${bq}shots/v43_p1b/gate2/${bq}。`, '');

W('## 0. 结论摘要（逐项 PASS/FAIL）', '');
W('| # | 检查项 | 判定 | 关键数字 |', '|---|---|---|---|');
for (const g of gates) W(`| ${g.id} | ${g.item} | **${g.verdict}** | ${String(g.detail).replace(/\|/g, '\\|')} |`);
W('');
W(`- **可读性 Gate 15 项 = ${m.passCount}/15（FAIL）**，与焊工自测同分：两项未达 = ①玩家模拟后 **${f(P.player.sim.contrast_hi)} <4.5**（与 P1b-1 的 4.48 逐位一致、未恶化）；②敌车最差模拟后 **${f(P.enemySummary.sim.min)} <3.0**（该最差样本是被顶部钢墙半遮挡的 fast；其余 2 台完全可见 fast 为 ${enemyOthers.map((e) => `${f(e.orig.contrast_hi)}/${f(e.sim.contrast_hi)}`).join('、')}，均 ≥3.0。原图 5.32 ≥3.0 达标）。**未为过线改口径**，遮挡事实照实记录。`);
W(`- **玩家平静相位 ×3**：模拟后 [${Rp.calmDesignated.playerSim.values.map((v) => f(v)).join(', ')}]（0/3 ≥4.5）；**受击相位 ×5**：模拟后 [${Rp.hit.playerSim.values.map((v) => f(v)).join(', ')}]（范围 ${f(Rp.hit.playerSim.min)}–${f(Rp.hit.playerSim.max)}，中位 ${f(Rp.hit.playerSim.median)}，0/5 ≥4.5）。受击相位 hiY ${Rp.hit.playerSim_hiY.map((v) => f(v, 3)).join('/')} 均低于平静 0.5397，且受击后期爆炸/粒子把地面读数从 0.0815 抬高到 0.1474/0.1889 → 玩家模拟跌到 2.56/2.34（连原图 3.88/3.17 也 <4.5）。“亮描边不随受击闪烁衰减”**未能由截图读数证实**（代码上 GL 叠加层白环无 alpha 衰减，如实并列）。`);
W(`- **其余**：2D 回退 gl=0 无报错但无亮描边（平静 ${f(g0c.player.orig.contrast_hi)} ✓；受击 ${f(g0h.player.orig.contrast_hi)} / ${f(g0h2.player.orig.contrast_hi)} ✗）；qlt=0 无报错（textures 9），玩家/HUD/预警过线，敌车模拟 1.97、mean L* 18.09 / 地面 16.9 偏低；**BOSS D7 PASS、敌型 PASS、预热后首次出怪 PASS（重开后 max ${f(fp.B_window && fp.B_window.maxMs)}ms）、性能 PASS（wave7/wave25 均 240.01 fps）、四主题 L* 全部落入 22–30 / 20–32**。`, '');

W('## 1. 快照、采集与无报错确认', '');
W(`- 固定参数：${bq}${doc.fixedParams}${bq}；alerts 沿用 W7 的 ALERTS_PREP；BOSS wave10 固定构图用 ${bq}makeEnemy('boss', P.x-70, P.y-300, 'shield')${bq}（hp55%、charge 0.9）+ sniper/fast/heavy/grunt 各一；敌型排排站同理（4 台一排、spd=0）。`);
W(`- GPU（每张记录）：${bq}${gpuStr}${bq} — 硬件 RTX 4060；视口 2560×1600、DPR=1、画布 2560×1600。`);
W(`- 采集：${totalShots} 张原图（全部 2560×1600）+ 低亮度模拟图 + BOSS/敌型裁切，均在 ${bq}shots/v43_p1b/gate2/${bq}；**JS 异常 ${jsErrSum} / console.error ${jsErrSum} / 非预期浏览器日志 ${otherLogSum}**（仅每张 2 条 file:// PWA manifest CORS 既有日志）。`);
W('');
W('| key | 文件 | 尺寸 | JS错 | 场景（mode/wave/theme/qlt/GL/t） |', '|---|---|---|---:|---|');
for (const s of shots) W(`| ${s.key} | [${s.file}](${s.file}) | ${s.png.width}×${s.png.height} | ${s.jsErr} | ${s.scene.mode}/${s.scene.wave}/${s.scene.themeName}/q${s.scene.perfOpt}/GL=${s.scene.renderGL}/t=${s.scene.simT} |`);
W('');

W('## 2. 可读性回归 Gate 15 项（§2.9 同口径；对照 Gate1 与焊工自测）', '');
W('| # | 指标 | 门槛 | 哨兵实测（8d3a7d1） | 判定 | Gate1（7efb46e） | 焊工自测（p1b2_regress2） | 哨兵−焊工 |', '|---:|---|---:|---:|---|---:|---:|---:|');
m.gate.forEach((g, i) => {
  const w = wchk(g.id); let diff = '-';
  if (Array.isArray(g.value) && Array.isArray(w.welderValue)) diff = 'min ' + (w.diff_mine_minus_welder >= 0 ? '+' : '') + w.diff_mine_minus_welder;
  else if (typeof g.value === 'number' && typeof w.welderValue === 'number') diff = (w.diff_mine_minus_welder >= 0 ? '+' : '') + w.diff_mine_minus_welder.toFixed(3);
  W(`| ${i + 1} | ${g.item} | ${g.min}${g.max !== null && g.max !== undefined ? '–' + g.max : '+'} | ${typeof g.value === 'number' ? f(g.value, Math.abs(g.value) < 1 ? 4 : 2) : g.value.map((v) => f(v)).join(' / ')} | ${g.pass ? 'PASS' : '**FAIL**'} | ${w.gate1Value !== undefined ? V(w.gate1Value) : '-'} | ${w.welderValue !== undefined ? V(w.welderValue) : '-'} | ${diff} |`);
});
W('');
W(`- 合计 **${m.passCount}/${m.total}**（焊工自测 JSON 同为 ${(wc._meta || {}).welderPassCount || '?'}/15）。两项未达：`);
W(`  1. ${bq}player_sim ≥4.5${bq}：**${f(P.player.sim.contrast_hi)}**（hiY ${f(P.player.sim.hiY, 4)}、groundY ${f(P.player.sim.groundY, 4)}；与 Gate1 4.48 逐位相同，未恶化，差 0.02）。`);
W(`  2. ${bq}enemy_sim ≥3.0${bq}：**${f(P.enemySummary.sim.min)}**（原图 ${f(P.enemySummary.orig.min)} ≥3.0 达标）。在场 ${enemyList.length} 台敌车明细：`);
W('');
W('| 敌车 | 类型 | bbox（设备 px） | 位置/遮挡判断 | 原图 | 模拟后 |', '|---|---|---|---|---:|---:|');
enemyList.forEach((e) => {
  const isMin = e === enemyMin;
  const note = isMin ? `**位于最上排钢墙/墙后（bbox y0=${Math.round(e.bbox[1])}，屏幕顶部墙带 y≈66–190；坦克只有上半/局部可见，ROI 混入墙体与地面）**` : '完全可见（屏幕左侧中部，无遮挡）';
  W(`| ${isMin ? '**最差样本**' : '样本'} | ${e.type} | ${e.bbox.map((v) => Math.round(v)).join(', ')} | ${note} | ${f(e.orig.contrast_hi)} | ${f(e.sim.contrast_hi)} |`);
});
W('');
W(`  - 最差样本位置：x ${Math.round(enemyMin.bbox[0])}–${Math.round(enemyMin.bbox[2])}、y ${Math.round(enemyMin.bbox[1])}–${Math.round(enemyMin.bbox[3])}（屏幕左上角、顶部钢墙行 y≈66–190 处，fast 坦克被墙半掩）。其 ROI 内 P80+ 亮部均值只有 ${f(enemyMin.orig.hiY, 4)}（其余两台 ${enemyOthers.map((e) => f(e.orig.hiY, 4)).join('/')}）→ 原图 ${f(enemyMin.orig.contrast_hi)}、模拟 ${f(enemyMin.sim.contrast_hi)}。**这是“被墙半遮挡”的样本**：半遮挡使车体亮部被墙/地面稀释，不代表材质变暗；完全可见的两台 fast 为 ${enemyOthers.map((e) => `${f(e.orig.contrast_hi)} / ${f(e.sim.contrast_hi)}`).join('、')}（均 ≥3.0）。**按 Gate 口径仍记 FAIL（未剔除、未改口径）**；如 Chief 认可“遮挡样本另列”的处理方式，可参考“无遮挡子集”。焊工自测为 ${V(wchk('enemy_orig_ge_3').welderValue)} / ${V(wchk('enemy_sim_ge_3').welderValue)}，同样因同一台半掩 fast 未达。`);
W(`- 其余 13 项全部 PASS，且与 Gate1 持平或更好：mean L* ${f(P.imageStats.meanLstar)}（Gate1 22.92）、ground ${f(P.groundLstar.orig)}、过曝 ${(P.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%、p99 ${f(P.imageStats.sRGB_p99)}、HUD WAVE 原 ${f(P.hud.waveText.orig.contrast)} / 模拟 ${f(P.hud.waveText.sim.contrast)}、主题行模拟 ${f(P.hud.themeLine.sim.contrast)}、出生环 原 ${Al.rings.filter((r) => r.orig).map((r) => f(r.orig.contrast)).join('/')} → 模拟 ${Al.rings.filter((r) => r.sim).map((r) => f(r.sim.contrast)).join('/')}、狙击线 原 ${Al.snipers.map((s) => f(s.orig.contrast)).join('/')} → 模拟 ${Al.snipers.map((s) => f(s.sim.contrast)).join('/')}。`);
W('');

W('## 3. 玩家亮描边 vs 受击闪烁（平静相位 ×3 / 受击相位 ×5 独立重载）', '');
W('| # | key | settle ms | simT | hp / inv | 相位 | 在场/弹丸/粒子 | 玩家原图 | 玩家模拟 | 模拟 hiY | 模拟 groundY |', '|---:|---|---:|---:|---|---|---|---:|---:|---:|---:|');
Rp.runs.forEach((r, i) => W(`| ${i + 1} | ${r.key} | ${r.settleMs} | ${f(r.simT, 2)} | ${r.hp} / ${f(r.inv, 2)} | ${r.phase === 'hit' ? '**受击**' : '平静'} | ${r.enemiesOnScreen}/${r.bullets}/${r.parts} | ${f(r.playerOrig.contrast_hi)} | ${f(r.playerSim.contrast_hi)} | ${f(r.playerSim.hiY, 4)} | ${f(r.playerSim.groundY, 4)} |`));
W('');
W('分类规则：`hp < 3 或 inv > 0` 记为受击相位（否则平静）；settle = 截图前实时帧等待（相位由游戏自然演化决定，非人为放血）。');
W(`- **平静相位 ×3**（g2_play / calm2 / calm3）：模拟后 **[${Rp.calmDesignated.playerSim.values.map((v) => f(v)).join(', ')}]**，中位 **${f(Rp.calmDesignated.playerSim.median)}**，≥4.5 次数 **${Rp.calmDesignated.playerSim.ge_4_5}/3**；hiY 均 0.5397、groundY 均 0.0815；原图 11.62。→ 与 P1b-1 相同 **FAIL（差 0.02，未恶化）**。`);
W(`- **受击相位 ×${Rp.hit.playerSim.n}**（${Rp.hit.keys.join(' / ')}；settle 2700–3700ms，hp 2，inv 0.97–1.63）：模拟后 **[${Rp.hit.playerSim.values.map((v) => f(v)).join(', ')}]**，范围 **${f(Rp.hit.playerSim.min)}–${f(Rp.hit.playerSim.max)}**，中位 **${f(Rp.hit.playerSim.median)}**，≥4.5 次数 **${Rp.hit.playerSim.ge_4_5}/${Rp.hit.playerSim.n}**；原图 [${Rp.hit.playerOrig.values.map((v) => f(v)).join(', ')}]（3/5 ≥4.5；hit8/hit9 连原图都掉到 ${f(hitRuns[3].playerOrig.contrast_hi)}/${f(hitRuns[4].playerOrig.contrast_hi)}）。→ **FAIL（0/${Rp.hit.playerSim.n} 达 4.5）**。`);
W(`- 全部平静样本（含未被击中的 4 次晚相位尝试，共 ${Rp.calmAll.playerSim.n} 次）：[${Rp.calmAll.playerSim.values.map((v) => f(v)).join(', ')}]，≥4.5 次数 **${Rp.calmAll.playerSim.ge_4_5}/${Rp.calmAll.playerSim.n}**。`);
W(`- **“亮描边不随受击闪烁衰减”的验证**：代码上 GL 叠加层常量白环（${bq}drawGLOverlay2D${bq}）无 alpha 衰减、3D rim 用 MeshBasicMaterial；但截图读数里受击 5 次的 hiY = [${Rp.hit.playerSim_hiY.map((v) => f(v, 4)).join(', ')}] 均低于平静 0.5397（−2%～−16%），groundY 为 [${Rp.hit.playerSim_groundY.map((v) => f(v, 4)).join(', ')}]。其中 hit4/hit6（受击初期，粒子 34/18）模拟 ${f(Rp.runs[6].playerSim.contrast_hi)}/${f(Rp.runs[8].playerSim.contrast_hi)}；hit8/hit9（粒子 115/222，近场爆炸光把地面亮度从 0.0815 抬到 0.1474/0.1889，同时烟雾/白闪遮住亮部）模拟 **${f(Rp.runs[10].playerSim.contrast_hi)} / ${f(Rp.runs[11].playerSim.contrast_hi)}**。→ **结论：描边常量在代码上成立，但“受击相位仍 ≥4.5”在截图实测中不成立（0/5），描边不衰减这一说法未获读数支持；受击/爆炸相位玩家可读性反而更差。**（对比 P1b-1 受击样本 3.05/3.93，本次有 2 次到 4.08/4.40，但最差到 2.34。）`);
W('');
W('> 注：本表第 11–12 行（hit8/hit9）的 settle 较晚，采样时玩家附近恰逢连续击杀/爆炸（粒子 115/222），属正常对局里真实存在的“爆炸+受击”时刻；不是异常帧。');
W('');

W('## 4. 2D 回退 gl=0（平静 / 受击）', '');
W('| 场景 | simT / hp / inv | JS错 | mean L* | 玩家原/模 | HUD 原/模 | 敌车最差原 | 说明 |', '|---|---|---:|---:|---:|---:|---:|---|');
W(`| g2_gl0_calm（ff120≈2.5s 平静） | ${f(g0c.scene.simT)} / ${g0c.playerState.hp} / ${f(g0c.playerState.inv)} | 0 | ${f(g0c.imageStats.meanLstar)} | ${f(g0c.player.orig.contrast_hi)} / ${f(g0c.player.sim.contrast_hi)} | ${f(g0c.hud.waveText.orig.contrast)} / ${f(g0c.hud.waveText.sim.contrast)} | ${g0c.enemySummary.orig.min === null ? '无在场敌车' : f(g0c.enemySummary.orig.min)} | 原图可读（≥4.5） |`);
W(`| g2_gl0_hit（ff240 settle250） | ${f(g0h.scene.simT)} / ${g0h.playerState.hp} / ${f(g0h.playerState.inv)} | 0 | ${f(g0h.imageStats.meanLstar)} | ${f(g0h.player.orig.contrast_hi)} / ${f(g0h.player.sim.contrast_hi)} | ${f(g0h.hud.waveText.orig.contrast)} / ${f(g0h.hud.waveText.sim.contrast)} | ${f(g0h.enemySummary.orig.min)} | 受击闪烁相位 → 玩家 **<4.5** |`);
W(`| g2_gl0_hit2（ff240 settle600） | ${f(g0h2.scene.simT)} / ${g0h2.playerState.hp} / ${f(g0h2.playerState.inv)} | 0 | ${f(g0h2.imageStats.meanLstar)} | ${f(g0h2.player.orig.contrast_hi)} / ${f(g0h2.player.sim.contrast_hi)} | ${f(g0h2.hud.waveText.orig.contrast)} / ${f(g0h2.hud.waveText.sim.contrast)} | ${f(g0h2.enemySummary.orig.min)} | 受击相位，压线 |`);
W('');
W(`- 结论：${bq}gl=0${bq} 无 JS 报错/无非预期日志；平静相位玩家原图 ${f(g0c.player.orig.contrast_hi)}（≥4.5 ✓）、HUD ${f(g0c.hud.waveText.orig.contrast)}、L* ${f(g0c.imageStats.meanLstar)} → 可读；**受击相位玩家 ${f(g0h.player.orig.contrast_hi)} → ${f(g0h2.player.orig.contrast_hi)}，最低 ${f(Math.min(g0h.player.orig.contrast_hi, g0h2.player.orig.contrast_hi))} <4.5 → FAIL（2D 亮描边未生效）**。代码核对：${bq}drawPlayer3()${bq} 未改，仍是 ${bq}ctx.globalAlpha = P.inv>0 ? 0.42+0.45*… : 1${bq} 的受击闪烁、且没有 W7 之后加的常驻亮描边（常量白环只在 GL 路径 ${bq}drawGLOverlay2D${bq} 中）。与 P1b-1 的 2D 读数（6.60；2.66）一致，属**未修遗留**（焊工报告遗留 TODO 已列“2D 回退路径仍是旧材质/无新描边”）。`);
W('');

W('## 5. qlt=0 低画质 smoke（无 Bloom/反射/无贴图路径）', '');
W('| 指标 | 实测 | 参考门槛 | 判定 |', '|---|---:|---|---|');
W(`| JS 报错 / 非预期日志 | 0 / 0 | 0 | PASS（无贴图路径无报错） |`);
W(`| renderer.info.memory（q0 play） | geometries ${q0p.glStats.memory.geometries} / textures ${q0p.glStats.memory.textures} / programs ${q0p.glStats.programs}（q2 为 20–21 textures） | — | 无贴图路径生效（textures 9） |`);
W(`| 玩家 原图 / 模拟后 | ${f(q0p.player.orig.contrast_hi)} / ${f(q0p.player.sim.contrast_hi)} | ≥4.5 / ≥4.5 | PASS |`);
W(`| 敌车最差 原 / 模（${q0p.enemySummary.orig.n} 台） | ${f(q0p.enemySummary.orig.min)} / ${f(q0p.enemySummary.sim.min)} | ≥3.0 / ≥3.0 | 原图 PASS；模拟后 **FAIL（${f(q0p.enemySummary.sim.min)}）** |`);
W(`| HUD 正文 WAVE 原 / 模 | ${f(q0p.hud.waveText.orig.contrast)} / ${f(q0p.hud.waveText.sim.contrast)} | ≥7 / ≥4.5 | PASS |`);
W(`| HUD 主题行 原 / 模 | ${f(q0p.hud.themeLine.orig.contrast)} / ${f(q0p.hud.themeLine.sim.contrast)} | — / ≥3.0 | PASS |`);
W(`| 出生环 原 / 模 | ${(q0a.rings || []).filter((r) => r.orig).map((r) => f(r.orig.contrast)).join(' / ')} → ${(q0a.rings || []).filter((r) => r.sim).map((r) => f(r.sim.contrast)).join(' / ')} | ≥4.5 / ≥3.0 | PASS |`);
W(`| 狙击线 原 / 模 | ${(q0a.snipers || []).map((s) => f(s.orig.contrast)).join(' / ')} → ${(q0a.snipers || []).map((s) => f(s.sim.contrast)).join(' / ')} | ≥4.5 / ≥3.0 | PASS |`);
W(`| 画面 mean L* / 地面 L* | ${f(q0p.imageStats.meanLstar)} / ${f(q0p.groundLstar.orig)} | 22–30 / 20–32 | 偏低（记录） |`);
W(`| 过曝 / sRGB p99 | ${(q0p.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}% / ${f(q0p.imageStats.sRGB_p99)} | <1% / <0.98 | PASS |`);
W('', `结论：${bq}qlt=0${bq} **无贴图路径无报错**（textures 9），玩家/预警/HUD 过线；敌车模拟后 ${f(q0p.enemySummary.sim.min)} 与 mean L* ${f(q0p.imageStats.meanLstar)}、地面 ${f(q0p.groundLstar.orig)} 低于规范区间 → 记录为 P1b-3/后续参考（低画质去掉 env/贴图与 Bloom，画面显著变暗、敌车在模拟环境下对比不足）。`, '');

W('## 6. BOSS 高度 D7 核对（固定构图 + 自然刷新）', '');
W('| 项 | 数值 | 旧值 | 判定 |', '|---|---:|---:|---|');
W(`| size / glTankHeights | size=${bd.size} → hs=${f(bd.hs, 2)}、ts=${f(bd.ts, 2)} | 旧 hs=ts=1（不拔高） | — |`);
W(`| 车体高 hullH3*hs | ${f(bd.hullH, 2)} | 13 | +${f(bd.hullH - 13, 2)}（+${f((bd.hullH / 13 - 1) * 100, 1)}%） |`);
W(`| 炮塔高 turretH3*ts | ${f(bd.turretH, 3)} | 4.5 | +${f(bd.turretH - 4.5, 3)}（+${f((bd.turretH / 4.5 - 1) * 100, 1)}%） |`);
W(`| 车顶 Z glTankTopZ(1.7,true) | ${f(bd.topZ, 3)} | ${bd.oldTopZ} | +${f(bd.topZ - bd.oldTopZ, 3)}（+${f((bd.topZ / bd.oldTopZ - 1) * 100, 1)}%） |`);
W(`| 核心球世界 Y（实测 GL 槽位 core.getWorldPosition） | ${f((bd.coreW || {}).y, 2)} | 期望 topZ + 3.4×size = ${f(bd.coreZ, 3)} | Δ ${f((bd.coreW || {}).y - bd.coreZ, 3)} ✓ |`);
W(`| 炮塔枢轴世界 Y（实测 glTankGeo/turret world） | ${f((bd.turretW || {}).y, 2)} | 期望 hullH = ${f(bd.hullH, 2)} | ✓ |`);
W(`| 顶部血条 Z / 设备像素 y | z=${f(bd.barZ, 3)} → y=${f((bd.barPoint || {}).y, 1)} | 车顶投影 y=${f((bd.topPoint || {}).y, 1)}；旧车顶 y=${f((bd.oldTopPoint || {}).y, 1)} | 血条比车顶高 ${f((bd.topPoint || {}).y - (bd.barPoint || {}).y, 1)} px ✓ |`);
W(`| 护盾泡 Z / 设备像素 y | z=${f(bd.topZ + 3, 3)} → y=${f((bd.bubblePoint || {}).y, 1)} | — | 位于车顶投影 ${f((bd.topPoint || {}).y, 1)} 与血条 ${f((bd.barPoint || {}).y, 1)} 之间 ✓ |`);
W(`| 核心投影点 | y=${f((bd.projectCore || {}).y, 1)}（z=${f(bd.coreZ, 3)}） | — | 在车顶投影之上 ✓ |`);
W(`| 自然刷新（wave10 ff240 不摆位） | boss 数 ${(m.bossD7.natural || []).length}，topZ ${f(nat.topZ, 3)}、coreW.y ${f((nat.coreW || {}).y, 2)}、turretW.y ${f((nat.turretW || {}).y, 2)}、hp ${f(nat.hp, 1)}/${f(nat.maxhp, 1)} | — | 自然 BOSS 同样 D7 ✓ |`);
W(`| 状态 | shieldMax ${bd.shieldMax} / shieldA ${f(bd.shieldA, 1)}、affix ${bd.affix}、charge ${f(bd.charge, 2)}、hp ${f(bd.hp, 1)}/${f(bd.maxhp, 1)}、phase2 ${bd.phase2}；GL 槽位 hasCore=${(bd.parts || {}).hasCore}、hasRing=${(bd.parts || {}).hasRing} | — | — |`);
W('');
W(`- 目检裁切 [${m.bossD7.crop ? m.bossD7.crop.file : 'boss_d7_crop.png'}](${m.bossD7.crop ? m.bossD7.crop.file : 'boss_d7_crop.png'})（区域 ${m.bossD7.crop ? m.bossD7.crop.region.map((v) => Math.round(v)).join(',') : '-'}）：BOSS 车体明显高于普通车（1.35×），青蓝护盾泡包住抬高的车体、红/白蓄力环与核心球同高、头顶血条与幕顶「要塞核心」HUD 条对齐，无压扁。**D7 PASS**。`, '');

W('## 7. 敌型轮廓区分（g2_enemy_types）', '');
W('| 类型 | 裁切 | 中心 (设备 px) | 目检特征 |', '|---|---|---|---|');
const feat = { grunt: '青绿基准车：短车身、单管、无附加大件', fast: '亮黄：车身短、尾部特征件（后掠尾翼/扰流板）+ 加大双排气管', sniper: '紫色：明显加长炮管（×1.35）+ 瞄准镜筒/雷达盘；炮管投影明显长于其他三型', heavy: '红色：加厚侧裙 + 双炮管 + 炮塔前备用履带，车体最宽最重' };
for (const c of (m.enemyTypes.crops || [])) W(`| ${c.type} | [${c.file}](${c.file}) (${c.size[0]}×${c.size[1]}) | ${c.center.join(', ')} | ${feat[c.type] || '-'} |`);
W('', '目检：4 类在 2560×1600 同帧并列可区分（长度/颜色/炮管数/车宽四路差异），裁切图同尺寸 129×162。**敌型轮廓 PASS**。', '');

W('## 8. 预热后首次出怪是否卡帧（first-spawn-v43）', '');
W('| 相位 | 窗口 | 帧数 | avg ms | max ms | >16.7ms | >8.4ms | 首次出怪 | 出怪帧 dt |', '|---|---|---:|---:|---:|---:|---:|---:|---:|');
if (fp.A_window) W(`| A 首载（含冷启动预热） | 首帧+0.3s → 出怪+1.0s | ${fp.A_window.frames} | ${f(fp.A_window.avgMs, 2)} | **${f(fp.A_window.maxMs, 1)}** | ${fp.A_window.over16_7} | ${fp.A_window.over8_4} | t=${f(fp.A_spawnT, 1)} ms | ${f(fp.A_spawnFrameDt, 2)} |`);
if (fp.B_window) W(`| B 预热后 startGame(7) 重开 | 重开+0.3s → 出怪+1.0s | ${fp.B_window.frames} | ${f(fp.B_window.avgMs, 2)} | **${f(fp.B_window.maxMs, 2)}** | ${fp.B_window.over16_7} | ${fp.B_window.over8_4} | t=${f(fp.B_spawnT, 1)} ms | ${f(fp.B_spawnFrameDt, 2)} |`);
W('');
W(`- **A 首载会话的长帧全部发生在首次出怪之前（冷启动编译/上传，一次性）**：${(fp.A_slowFrames || []).map((s) => `${f(s.dt, 1)}ms@t=${f(s.t, 0)}(gameT ${f(s.gameT, 2)})`).join('、')}。出怪帧 dt ${f(fp.A_spawnFrameDt, 2)}ms、出怪后 700ms max ${f(fp.A_afterSpawn700msMaxMs, 2)}ms → 出怪动作本身无卡帧；但若把冷启动预热也纳入“首载不得 >16ms”的口径，则首载有 4 帧 >16.7ms（max ${f(fp.A_window && fp.A_window.maxMs, 1)}ms = 1.67s）。`);
W(`- **B 预热后重开一局**：窗口 ${fp.B_window && fp.B_window.frames} 帧，avg ${f(fp.B_window && fp.B_window.avgMs, 3)}ms（${f(fp.B_window && fp.B_window.avgFps, 1)} fps）、1% low ${f(fp.B_window && fp.B_window.onePctLowFps, 1)} fps、p99 ${f(fp.B_window && fp.B_window.p99Ms, 2)}ms、max **${f(fp.B_window && fp.B_window.maxMs, 2)}ms**、**0 帧 >8.4ms** → **PASS**（预热后首次出怪无 >16ms 卡帧）。`);
W(`- **是首载预热一次，还是每次出怪？**：1.67s/0.64s/0.23s/0.16s 这 4 个长帧只在**首载会话**出现（gameT 0–1.01，出怪前）；页面预热后调用 startGame(7) 重开，首次出怪窗口（含出怪前 300ms 到出怪后 1000ms）${fp.B_window && fp.B_window.frames} 帧内 **0 帧 >8.4ms、max ${f(fp.B_window && fp.B_window.maxMs, 2)}ms** → 说明**不是每次出怪都卡**，而是冷启动首次加载的一次性预热成本。`);

W('## 9. 性能（RTX 4060 Laptop，2560×1600，qlt=2，gl=1，yaw=0，zoom=1.4，art=rustforge，seed=43；fixed 冻结；warm 2s、采样 8s）', '');
W('| 场景 | avg FPS | avg ms | 1% low FPS | 1% low ms | p99 ms | max ms | >16.7ms | work 均/p99 ms | calls/帧 | tris/帧 | memory geo/tex | programs | 在场敌人 |', '|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---|---:|---|');
for (const [k, nm] of [['wave07', 'wave7（ff=240）'], ['wave25', 'wave25（ff=720）']]) {
  const p = perf[k]; if (!p) continue;
  W(`| ${nm}（哨兵） | ${f(p.avgFps)} | ${f(p.avgFrameMs, 3)} | ${f(p.onePctLowFps, 1)} | ${f(p.onePctLowMs, 3)} | ${f(p.p99Ms)} | ${f(p.maxMs)} | ${p.over16_7} | ${f(p.workMs.mean, 2)} / ${f(p.workMs.p99, 2)} | ${f(p.callsMean, 0)} | ${f(p.trianglesMean, 0)} | ${p.memory ? p.memory.geometries + ' / ' + p.memory.textures : '-'} | ${p.programs} | ${p.scene.enemies} |`);
}
const wp = perf.welder_wave07;
if (wp) W(`| wave7（焊工自测 perf_p1b2） | ${f(wp.avgFps)} | - | ${f(wp.onePctLowFps)} | - | ${f(wp.p99Ms)} | ${f(wp.maxMs)} | - | ${f(wp.workMs.mean, 2)} / ${f(wp.workMs.p99, 2)} | ${f(wp.callsMean, 0)} | ${f(wp.trianglesMean, 0)} | ${wp.memory ? wp.memory.geometries + ' / ' + wp.memory.textures : '-'} | ${wp.programs} | 7 |`);
W('');
W(`- 两次 8s 采样均 **240.01 fps（4.167ms 贴 240Hz vsync 上限）**、1% low ${f(perf.wave07 && perf.wave07.onePctLowFps)}/${f(perf.wave25 && perf.wave25.onePctLowFps)} fps、p99 4.3ms、max ${f(perf.wave07 && perf.wave07.maxMs)}/${f(perf.wave25 && perf.wave25.maxMs)}ms、0 帧 >16.7ms；主线程 work 均 ${f(perf.wave07 && perf.wave07.workMs.mean, 2)}/${f(perf.wave25 && perf.wave25.workMs.mean, 2)}ms。`);
W(`- calls/tris 随冻结帧的可见对象/朝向浮动：wave7 哨兵本次 239 / 29768（焊工 282 / 35970，同一量级）；wave25 487 / 62336（22 敌人）。memory：wave7 ${perf.wave07 && perf.wave07.memory ? perf.wave07.memory.geometries + '/' + perf.wave07.memory.textures : '-'}、wave25 ${perf.wave25 && perf.wave25.memory ? perf.wave25.memory.geometries + '/' + perf.wave25.memory.textures : '-'}（geometries/textures），programs 19。与焊工 perf_p1b2（45/22、19 programs）基本一致；其报告表格写的 18→20 为中间版本，以实测 JSON 为准。`);
W(`- 说明：调试采样中曾出现一次并发干扰样本（avg 235.26 fps / p99 8.4ms / 1% low 118.8），重跑即恢复 240.01/4.3；正式值以本表快照重跑为准。`);

W('## 10. 其余四主题 L*（同固定参数，仅 wave 改到对应主题；与 Gate1 对照）', '');
W('| 主题 | wave | mean L* | 地面 L*（均值） | 地面 P35 L* | p50 L* | 玩家原图 | 敌车最差原图 | HUD WAVE 原图 | mean 22–30 | 地面 20–32 | Gate1 mean/ground | Δ mean / Δ ground | hp/inv |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---|');
for (const [k, t] of Object.entries(TH)) W(`| ${t.themeCn} | ${t.wave} | ${f(t.imageStats.meanLstar)} | ${f(t.groundLstarOrig)} | ${f(t.groundLstarP35Orig, 1)} | ${f(t.p50Lstar, 1)} | ${f(t.playerOrig)} | ${f(t.enemyMinOrig)} | ${f(t.hudWaveTextOrig)} | ${t.pass_meanLstar_22_30 ? '✓' : '**✗**'} | ${t.pass_groundLstar_20_32 ? '✓' : '**✗**'} | ${f(t.gate1_meanLstar)} / ${f(t.gate1_groundLstar)} | ${t.delta_meanLstar >= 0 ? '+' : ''}${f(t.delta_meanLstar)} / ${t.delta_groundLstar >= 0 ? '+' : ''}${f(t.delta_groundLstar)} | ${t.hp} / ${f(t.inv, 2)} |`);
W('');
W(`- 四主题在 Gate2 全部落在区间内（泥沼 ${f(TH.g2_theme_swamp.imageStats.meanLstar)}/${f(TH.g2_theme_swamp.groundLstarOrig)}、废墟 ${f(TH.g2_theme_ruins.imageStats.meanLstar)}/${f(TH.g2_theme_ruins.groundLstarOrig)}、砂岩 ${f(TH.g2_theme_sandstone.imageStats.meanLstar)}/${f(TH.g2_theme_sandstone.groundLstarOrig)}、荒野 ${f(TH.g2_theme_wilds.imageStats.meanLstar)}/${f(TH.g2_theme_wilds.groundLstarOrig)}）；Gate1 时泥沼 31.96/35.0、荒野 26.73/37.3 的超限来自当次采集玩家处于受击相位（护盾环提亮环带 + 画面瞬时变亮）。本次各主题均平静相位（hp3, inv −0.02），相对 Gate1 均为下降或持平（砂岩 +0.82/+0.20 仍在区间）→ **无进一步恶化，且四主题本轮全部达标**。`, '');

W('## 11. 选卡同帧（g2_cards）描述行对比度', '');
W(`- 整图 mean L* ${f(CA.imageStats.meanLstar)}（遮罩压暗），模拟后 ${f(CA.simImageStats.meanLstar)}；sRGB p99 ${f(CA.imageStats.sRGB_p99)}；过曝 ${(CA.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%。`);
W(`- 标题（5 张）：原 ${f(CA.titleSummary_orig.min)}–${f(CA.titleSummary_orig.max)} → 模拟 ${f(CA.titleSummary_sim.min)}–${f(CA.titleSummary_sim.max)}（中位 ${f(CA.titleSummary_sim.median)}）。`);
W(`- 描述行：原 ${f(CA.descSummary_orig.min)}–${f(CA.descSummary_orig.max)} → 模拟 ${f(CA.descSummary_sim.min)}–${f(CA.descSummary_sim.max)}（中位 ${f(CA.descSummary_sim.median)}）；按次要文字 ≥3.0 通过，按正文 4.5 不足。`);
W('');

W('## 12. 与焊工自测的差异', '');
W(`- 可读性 15 项：焊工自测 JSON **${(wc._meta || {}).welderPassCount}/15**（player sim ${V(wchk('player_sim_ge_4_5').welderValue)}、enemy sim ${V(wchk('enemy_sim_ge_3').welderValue)} 未达）；哨兵 **${m.passCount}/15**（player sim ${f(P.player.sim.contrast_hi)}、enemy sim ${f(P.enemySummary.sim.min)} 未达）。确定项（mean L* ${f(P.imageStats.meanLstar)}、ground ${f(P.groundLstar.orig)}、过曝 ${(P.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%、p99 ${f(P.imageStats.sRGB_p99)}、player ${f(P.player.orig.contrast_hi)}/${f(P.player.sim.contrast_hi)}、HUD ${f(P.hud.waveText.orig.contrast)}/${f(P.hud.waveText.sim.contrast)}、主题行 ${f(P.hud.themeLine.sim.contrast)}）与焊工逐位或 ≤0.01 一致；敌车 ${f(P.enemySummary.orig.min)}/${f(P.enemySummary.sim.min)} vs ${V(wchk('enemy_orig_ge_3').welderValue)}/${V(wchk('enemy_sim_ge_3').welderValue)}、环 ${V(m.gate.find((g) => g.id === 'rings_orig_ge_4_5').value)}→${V(m.gate.find((g) => g.id === 'rings_sim_ge_3').value)} vs ${V(wchk('rings_orig_ge_4_5').welderValue)}→${V(wchk('rings_sim_ge_3').welderValue)}、狙击线 ${V(m.gate.find((g) => g.id === 'sniper_orig_ge_4_5').value)}→${V(m.gate.find((g) => g.id === 'sniper_sim_ge_3').value)} vs ${V(wchk('sniper_orig_ge_4_5').welderValue)}→${V(wchk('sniper_sim_ge_3').welderValue)}，属独立重载 settle 相位差异（敌车最差样本均为同一位置半掩 fast）。双方结论一致：13/15。`);
W(`- 性能：焊工 wave7 为 240.00 fps / 1% low ${f(wp && wp.onePctLowFps)} / p99 4.3 / max ${f(wp && wp.maxMs)} / work ${f(wp && wp.workMs.mean, 2)} / calls ${f(wp && wp.callsMean, 0)} / tris ${f(wp && wp.trianglesMean, 0)} / mem ${wp && wp.memory ? wp.memory.geometries + '/' + wp.memory.textures : '-'} / 19 programs；哨兵快照 wave7 240.01 / ${f(perf.wave07 && perf.wave07.onePctLowFps)} / 4.3 / ${f(perf.wave07 && perf.wave07.maxMs)} / ${f(perf.wave07 && perf.wave07.workMs.mean, 2)} / ${f(perf.wave07 && perf.wave07.callsMean, 0)} / ${f(perf.wave07 && perf.wave07.trianglesMean, 0)} / ${perf.wave07 && perf.wave07.memory ? perf.wave07.memory.geometries + '/' + perf.wave07.memory.textures : '-'} / 19；哨兵另测 wave25 240.01 / ${f(perf.wave25 && perf.wave25.onePctLowFps)} / calls ${f(perf.wave25 && perf.wave25.callsMean, 0)} / tris ${f(perf.wave25 && perf.wave25.trianglesMean, 0)} / mem ${perf.wave25 && perf.wave25.memory ? perf.wave25.memory.geometries + '/' + perf.wave25.memory.textures : '-'}。`);
W(`- BOSS D7：焊工报告称 topZ 23.625、核心/环随 TH、血条与护盾泡用 glTankTopZ 同步；哨兵用 GL 槽位 core.getWorldPosition / turret.getWorldPosition 独立验证：core.y ${f((bd.coreW || {}).y, 2)} = topZ+3.4×size（Δ${f((bd.coreW || {}).y - bd.coreZ, 3)}）、turret.y ${f((bd.turretW || {}).y, 2)} = hullH，自然刷新的 BOSS 同样 topZ 23.625 / core.y 29.41 → 一致，**D7 PASS**。`);
W(`- 其他：qlt=0 无贴图路径无报错（textures 9）；2D 回退仍无亮描边（与焊工 TODO 一致）；**受击相位玩家对比度焊工未单独采**（其报告只给平静相位回归），哨兵新增 5 次受击样本并如实报 FAIL（2.34–4.40）；“亮描边不随受击闪烁衰减”在截图读数上未获支持。`);
W('');

W('## 13. 已知限制', '');
W('- 只测 art=rustforge、2560×1600、qlt=2 主场景 + qlt=0/gl=0 抽查；未做手机真机、5 人盲评、色盲模拟；未做长时间热降频。');
W('- 对比度为截图级 ROI 采样（含 bloom/抗锯齿/半透明/烟雾遮挡），不是 token 理论值；敌车最差项受墙体遮挡影响（已给完全可见子集读数）；受击相位读数含白闪/烟尘/爆炸光的影响，未逐像素归因。');
W('- 首载会话的冷启动长帧（644.6/1670.8/233.4/162.5ms）在全新 profile 下出现，未区分 shader 缓存/首次上传；未做生产环境二次加载（有 shader cache）的对比。');
W('- 快照 tmp/gate2_base/ 不在 git 内（由 git show 8d3a7d1:index.v43.html + vendor/manifest/icons/sw 重建，sha256 72C7EB8C… 已校验）。');
W('');

W('## 14. 复现命令', '');
W('```powershell');
W('# 0) 固定 8d3a7d1 快照（sha256 72C7EB8C…；git blob e537d9a5…）');
W('cmd /c "git show 8d3a7d1:index.v43.html > tmp\\gate2_base\\index.v43.html"');
W('Copy-Item vendor tmp/gate2_base/vendor -Recurse -Force; Copy-Item manifest.json,sw.js tmp/gate2_base -Force; Copy-Item icons tmp/gate2_base/icons -Recurse -Force');
W('# 1) 采集 27 张原图（主三张 + 受击/平静重复 9 次 + wave25 多车 + BOSS 自然/固定 + qlt0×2 + gl0×3 + 四主题 + 敌型排排站）');
W('node tools/shots-art-v43.mjs --set=gate2 --file=tmp/gate2_base/index.v43.html --outdir=shots/v43_p1b/gate2');
W('# 2) 首次出怪卡帧');
W('$env:FS_PAGE="tmp/gate2_base/index.v43.html"; node tools/first-spawn-v43.mjs; Remove-Item Env:FS_PAGE');
W('# 3) 性能（wave7 / wave25）');
W('node tools/perf-v43.mjs --file=tmp/gate2_base/index.v43.html --wave=7 --ff=240 --qlt=2 --yaw=0 --gl=1 --art=rustforge --zoom=1.4 --seed=43 --sec=8 --warm=2 --out=reports/v43_p1b_gate2_perf_wave07.json');
W('node tools/perf-v43.mjs --file=tmp/gate2_base/index.v43.html --wave=25 --ff=720 --qlt=2 --yaw=0 --gl=1 --art=rustforge --zoom=1.4 --seed=43 --sec=8 --warm=2 --out=reports/v43_p1b_gate2_perf_wave25.json');
W('# 4) 低亮度模拟 + 测量 + 汇总');
W('& "C:\\Users\\27448\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe" tools/p1b-gate2-v43.py --code-head 8d3a7d1');
W('node tools/build-models-gate-v43.mjs');
W('```');
W('');
W('- 工具变更：`tools/shots-art-v43.mjs` 新增 `--set=gate2` 清单、BOSS/GL 缓存 ROI 与 `bosses`/`glStats` 记录；新增 `tools/first-spawn-v43.mjs`、`tools/p1b-gate2-v43.py`、`tools/build-models-gate-v43.mjs`。未修改 `index.v43.html`。');
W('');
fs.writeFileSync(R('reports/v43_p1b_models_gate.md'), L.join('\n') + '\n', 'utf8');
console.log('wrote reports/v43_p1b_models_gate.json & .md; gates PASS-start=' + passCount + '/' + gates.length + '; gate15=' + m.passCount + '/' + m.total);
