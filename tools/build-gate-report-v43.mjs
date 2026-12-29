#!/usr/bin/env node
/* build-gate-report-v43.mjs — 由 reports/v43_p1b_readability_gate.json 生成 reports/v43_p1b_readability_gate.md */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/v43_p1b_readability_gate.json'), 'utf8'));
const f = (x, n = 2) => (x === null || x === undefined) ? '-' : (+x).toFixed(n);
const V = (x) => Array.isArray(x) ? x.map((v) => f(v)).join(' / ') : (typeof x === 'number' ? f(x, Math.abs(x) < 1 ? 4 : 2) : String(x));
const P = d.measurements.play, Al = d.measurements.alerts, Rp = d.measurements.repeat, Q0 = d.measurements.q0, G0 = d.measurements.gl0, TH = d.measurements.themes, CA = d.measurements.cards;
const L = [];
const W = (...x) => L.push(...x);

W('# TINCAN v43 P1b-1 Gate — 可读性加固独立复测（哨兵）', '');
W(`> 复测对象：\`index.v43.html\` @ HEAD \`${d.head || '7efb46e'}\`（焊工 Step 1 可读性加固，step1k）　分支 \`v43\`　生成 ${d.generatedAt}`);
W('> 工具链：`tools/shots-art-v43.mjs --set=gate1`（硬件 GPU + 2560×1600 + 与 W7 相同的冻结/停 rAF 截图法）→ `tools/p1b-gate-v43.py`（复用 `tools/art-lowlight-v43.py` 的同一套 WCAG / ROI / L* 测量函数；不读取焊工自测 JSON 的数值，仅事后对照）');
W('> 原始数据：[v43_p1b_readability_gate.json](v43_p1b_readability_gate.json)；截图与模拟图：`shots/v43_p1b/gate1/`（含 manifest.json）。', '');

W('## 0. 结论', '');
W(`- **Gate 15 项：${d.passCount}/${d.total} 通过 → 不通过（差一项）**：唯一未达 \`player_sim_ge_4_5\`——玩家 vs 局部地面（§2.9 模拟后）实测 **${f(P.player.sim.contrast_hi)}**，门槛 4.5。`);
W(`- **4.48 是否属测量误差：不属于。** 5 次独立重载（settle 250/600/1000/1500/2000ms 相位）：player-sim = [${Rp.summary.playerSim.values.map((x) => f(x)).join(', ')}]，**0/5 达 4.5**，范围 ${f(Rp.summary.playerSim.min)}–${f(Rp.summary.playerSim.max)}，中位 ${f(Rp.summary.playerSim.median)}，均值 ${f(Rp.summary.playerSim.mean)}。前 3 次（玩家未受击）三次完全复现 4.48（hiY 0.5395 ÷ groundY 0.0815 → 0.5895/0.1315 = 4.4829，距 4.5 差 ${(4.5 - 4.4829).toFixed(4)}）；后 2 次进入受击相位（hp 2，inv>0，爆炸粒子多、地面被照亮）降到 **${f(Rp.runs[3].playerSim.contrast_hi)} / ${f(Rp.runs[4].playerSim.contrast_hi)}**。即 **4.48 是平静相位的上限而非波动中值，受击后会进一步下滑**。`);
W(`- 其余 14 项均有明确余量：玩家原图 ${f(P.player.orig.contrast_hi)}（≥4.5）、敌车最差 原 ${f(P.enemySummary.orig.min)} / 模拟 ${f(P.enemySummary.sim.min)}（≥3.0）、HUD 正文 WAVE 原 ${f(P.hud.waveText.orig.contrast)}（≥7）/ 模拟 ${f(P.hud.waveText.sim.contrast)}（≥4.5）、主题行模拟 ${f(P.hud.themeLine.sim.contrast)}（≥3.0）、出生环原 ${Al.rings.filter((r) => r.orig).map((r) => f(r.orig.contrast)).join(' / ')}（≥4.5）/ 模拟 ${Al.rings.filter((r) => r.sim).map((r) => f(r.sim.contrast)).join(' / ')}（≥3.0）、狙击线原 ${Al.snipers.map((s) => f(s.orig.contrast)).join(' / ')} / 模拟 ${Al.snipers.map((s) => f(s.sim.contrast)).join(' / ')}；画面 mean L* ${f(P.imageStats.meanLstar)}（22–30）、地面 L* ${f(P.groundLstar.orig)}（20–32）、过曝 ${(P.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%（<1%）、sRGB p99 ${f(P.imageStats.sRGB_p99)}（<0.98）。`);
W(`- **判定建议**：严格按 Gate 门槛 → **FAIL（14/15）**。若 Chief 认为 0.02 可豁免，则属"降门槛/豁免"决定，而不是测量误差；按我的重复采样，即使豁免也建议先补一点余量（见 §1 的量化建议），否则正常对局进入受击相位后会低于 4.5。`);
W('');

W('## 1. 差多少能过线（量化）', '');
W(`- 门槛换算：\`(hiY + 0.05) / (groundY + 0.05) ≥ 4.5\`。当前平静相位 groundY = 0.0815 → 需要 hiY ≥ ${f(4.5 * (0.0815 + 0.05) - 0.05, 4)}，实测 0.5395，差 **+0.0022**（相对 +0.4%）。`);
W(`- 但受击相位（r4）groundY 升到 0.1141、hiY 降到 0.4514 → 仅 3.05；受击时玩家车体亮度下降（hiY 0.79→0.45 量级）叠加地面被爆炸/护盾照亮。若要求在正常对局里也稳过 4.5，建议把玩家亮部再提 ~8–10%，或降低受击闪烁时车体/描边的亮度衰减（让白描边不随受击闪烁），同时别把环绕玩家的橙色护盾环/爆炸光算进"地面"亮度。`);
W('- 以上只是整改方向，不改判本次 Gate 结论。', '');

W('## 2. 固定参数、采集与无报错确认', '');
W('| 项 | 值 |', '|---|---|');
W(`| 固定参数 | \`auto=1&wave=7&ff=240&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge\`（zoom/tilt 为 OPT 默认值；采集记录 zoom=1.4、tilt=33、yaw=0） |`);
W(`| 页面 / HEAD / 视口 | index.v43.html @ ${d.head}；2560×1600、DPR=1、画布 2560×1600 |`);
W(`| GPU（每张记录） | \`${d.gpu && d.gpu.renderer}\`（硬件 RTX 4060，非 SwiftShader） |`);
W('| 截图流程 | 与 W7 完全一致：就绪 +250ms → 可选 prep（cards：清场 checkWave + 1.3s settle；alerts：W7 的 ALERTS_PREP）→ settleMs → `update=function(){}` → 350ms → 停 rAF → 320ms → `Page.captureScreenshot(png)` |');
W('| 低亮度模拟（§2.9） | `c1=sRGB×0.73 → lin=srgb2lin(c1) → lin2=clip(lin+0.06,0,1) → out=lin2srgb(lin2)`，整张 2560×1600 含 UI；本次共生成 12 张 `lowlight_*.png` |');
W(`| 采集数量 / 报错 | ${d.shotsAll.length} 张原图（全部 2560×1600）：JS 异常 0、console.error 0、非预期浏览器日志 0；每张仍有 2 条 file:// PWA manifest CORS 既有日志（v42/v43 相同，单列 expectedFileLogs） |`);
W('');
W('原图与模拟图清单（`shots/v43_p1b/gate1/`）：', '');
W('| key | 文件 | 尺寸 | JS 错 | 场景 |', '|---|---|---|---:|---|');
for (const s of d.shotsAll) W(`| ${s.key} | [${s.file}](${s.file}) | ${s.png.width}×${s.png.height} (${(s.png.bytes / 1048576).toFixed(2)} MB) | ${s.jsErr} | mode=${s.scene.mode}, wave=${s.scene.wave}, theme=${s.scene.themeName}, qlt=${s.scene.perfOpt}, GL=${s.scene.renderGL}, t=${s.scene.simT} |`);
W('');
W('模拟图：`lowlight_play.png`、`lowlight_play_r2..r5.png`、`lowlight_cards.png`、`lowlight_alerts.png`、`lowlight_q0_play.png`、`lowlight_q0_alerts.png`、`lowlight_gl0_play.png`、`lowlight_gl0_play_calm.png`、`lowlight_gl0_play_early.png`（均为 2560×1600）。', '');

W('## 3. Gate 15 项逐项（哨兵实测 vs 焊工自测）', '');
W('| # | 指标 | 门槛 | 哨兵实测 | 判定 | 焊工自测 | 差（哨兵−焊工） |', '|---:|---|---:|---:|---|---:|---:|');
d.gate.forEach((g, i) => {
  const w = d.welder ? d.welder[g.id] : null;
  let diff = '-';
  if (w) {
    if (Array.isArray(g.value) && Array.isArray(w.welderValue)) diff = 'min ' + (w.diff_mine_minus_welder ? (w.diff_mine_minus_welder.min_diff >= 0 ? '+' : '') + w.diff_mine_minus_welder.min_diff : '-') + '（mine ' + g.value.map((v) => f(v)).join('/') + ' vs ' + w.welderValue.map((v) => f(v)).join('/') + '）';
    else if (typeof g.value === 'number' && typeof w.welderValue === 'number') diff = (g.value - w.welderValue >= 0 ? '+' : '') + (g.value - w.welderValue).toFixed(3);
  }
  W(`| ${i + 1} | ${g.item} | ${g.min}${g.max !== null && g.max !== undefined ? '–' + g.max : '+'} | ${typeof g.value === 'number' ? f(g.value, Math.abs(g.value) < 1 ? 4 : 2) : g.value.map((v) => f(v)).join(' / ')} | ${g.pass ? 'PASS' : '**FAIL**'} | ${w ? V(w.welderValue) : '-'} | ${diff} |`);
});
W('');
W('差值说明：亮度/p99/玩家原图与模拟/HUD 等确定项与焊工逐位一致（同一确定性帧）；敌车与预警项因两次采集各自独立重载、冻结前 250ms 实时 settle 相位不同，自然浮动 ±0.2–1.2（哨兵：敌车原 7.03/模 3.13、环 6.87/6.15→3.30/3.10、狙击线 9.99→3.94；焊工：7.64/3.31、5.57/6.40→3.05/3.20、11.16→4.34），**双方结论均为 PASS，不影响 Gate 判定**。唯一 FAIL 项双方数值完全一致（4.48）。', '');

W('## 4. 玩家模拟后重复采样（5 次独立加载，settle 相位不同）', '');
W('| # | key | settle ms | simT | hp / inv | 在场敌人 | 弹丸 | 粒子 | 玩家原图 | 玩家模拟 | 模拟 hiY | 模拟 groundY |', '|---:|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|');
Rp.runs.forEach((r, i) => {
  const s = d.shotsAll.find((x) => x.key === r.key) || {};
  W(`| ${i + 1} | ${r.key} | ${r.settleMs} | ${f(r.simT, 2)} | ${r.hp ?? '-'} / ${r.inv ?? '-'} | ${r.enemiesOnScreen} | ${r.bullets} | ${r.parts} | ${f(r.playerOrig.contrast_hi)} | ${f(r.playerSim.contrast_hi)} | ${f(r.playerSim.hiY, 4)} | ${f(r.playerSim.groundY, 4)} |`);
});
W('');
W(`- **player-sim 统计**：values [${Rp.summary.playerSim.values.map((x) => f(x)).join(', ')}]，min ${f(Rp.summary.playerSim.min)}，max ${f(Rp.summary.playerSim.max)}，**median ${f(Rp.summary.playerSim.median)}**，mean ${f(Rp.summary.playerSim.mean)}，stdev ${f(Rp.summary.playerSim.stdev)}，**≥4.5 次数 ${Rp.summary.playerSim.ge_4_5_count}/5**。`);
W(`- player-orig 统计：values [${Rp.summary.playerOrig.values.map((x) => f(x)).join(', ')}]，min ${f(Rp.summary.playerOrig.min)}，max ${f(Rp.summary.playerOrig.max)}，median ${f(Rp.summary.playerOrig.median)}，5/5 ≥4.5。`);
W('- r4/r5 说明：这两次玩家已被击中（hp 2、inv 1.6/1.11，粒子 102/26），白描边/受击闪烁叠加地面被照亮 → hiY 降到 0.4514/0.4675、groundY 升到 0.1141/0.0815 → 3.05 / 3.93。**正常对局进入交火后会比 4.48 更低。**', '');

W('## 5. 次要抽查', '');
W('### 5.1 `qlt=0` 低画质（无 Bloom / 无反射 / 512 阴影）—— 同参数改 `qlt=0`', '');
const q0p = Q0.play, q0a = Q0.alerts;
W('| 指标 | 实测 | 参考门槛 | 判定 |', '|---|---:|---|---|');
W(`| 玩家原图 / 模拟后 | ${f(q0p.player.orig.contrast_hi)} / ${f(q0p.player.sim.contrast_hi)} | ≥4.5 / ≥4.5 | ${q0p.player.orig.contrast_hi >= 4.5 && q0p.player.sim.contrast_hi >= 4.5 ? 'PASS（模拟后 4.57 过线）' : 'FAIL'} |`);
W(`| 敌车最差 原图 / 模拟后（${q0p.enemySummary.orig.n} 台） | ${f(q0p.enemySummary.orig.min)} / ${f(q0p.enemySummary.sim.min)} | ≥3.0 / ≥3.0 | ${q0p.enemySummary.orig.min >= 3 && q0p.enemySummary.sim.min >= 3 ? 'PASS' : 'FAIL'} |`);
W(`| HUD 正文 WAVE 原图 / 模拟后 | ${f(q0p.hud.waveText.orig.contrast)} / ${f(q0p.hud.waveText.sim.contrast)} | ≥7 / ≥4.5 | ${q0p.hud.waveText.orig.contrast >= 7 && q0p.hud.waveText.sim.contrast >= 4.5 ? 'PASS' : 'FAIL'} |`);
W(`| HUD 主题行 原图 / 模拟后 | ${f(q0p.hud.themeLine.orig.contrast)} / ${f(q0p.hud.themeLine.sim.contrast)} | — / ≥3.0 | ${q0p.hud.themeLine.sim.contrast >= 3 ? 'PASS' : 'FAIL'} |`);
W(`| 出生环 原图 / 模拟后 | ${q0a.rings.filter((r) => r.orig).map((r) => f(r.orig.contrast)).join(' / ')} → ${q0a.rings.filter((r) => r.sim).map((r) => f(r.sim.contrast)).join(' / ')} | ≥4.5 / ≥3.0 | ${q0a.rings.filter((r) => r.orig).every((r) => r.orig.contrast >= 4.5) && q0a.rings.filter((r) => r.sim).every((r) => r.sim.contrast >= 3) ? 'PASS' : 'FAIL'} |`);
W(`| 狙击线 原图 / 模拟后 | ${q0a.snipers.map((s) => f(s.orig.contrast)).join(' / ')} → ${q0a.snipers.map((s) => f(s.sim.contrast)).join(' / ')} | ≥4.5 / ≥3.0 | ${q0a.snipers.every((s) => s.orig.contrast >= 4.5) && q0a.snipers.every((s) => s.sim.contrast >= 3) ? 'PASS' : 'FAIL'} |`);
W(`| 画面平均 L* / 地面 L* | ${f(q0p.imageStats.meanLstar)} / ${f(q0p.groundLstar.orig)} | 22–30 / 20–32 | mean 21.76 略低于 22（低画质无 Bloom，仅记录）；地面 PASS |`);
W(`| 过曝占比 / sRGB p99 | ${(q0p.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}% / ${f(q0p.imageStats.sRGB_p99)} | <1% / <0.98 | PASS |`);
W('', '结论：`qlt=0` 关掉 Bloom/反射后所有可读性对比项仍通过，**玩家模拟后 4.57 反而比 qlt=2 的 4.48 过线**（低画质无 Bloom 柔光；仅记录该差异，不推断成因）。', '');

W('### 5.2 `gl=0` Canvas2D 回退（无报错 + 可读性）', '');
W('| 场景 | simT / 状态 | JS 错 | mean L* | 玩家原/模 | HUD 原/模 | 敌车最差原 | 备注 |', '|---|---|---:|---:|---:|---:|---:|---|');
const gmain = G0.play, gcalm = G0.calm, gearly = G0.early;
W(`| \`gate_gl0_play\`（ff240, settle250） | t=${f(gmain.scene.simT)}，hp${(gmain.playerState || {}).hp ?? '-'} / inv ${(gmain.playerState || {}).inv ?? '-'} | 0 | ${f(gmain.imageStats.meanLstar)} | ${f(gmain.player.orig.contrast_hi)} / ${f(gmain.player.sim.contrast_hi)} | ${f(gmain.hud.waveText.orig.contrast)} / ${f(gmain.hud.waveText.sim.contrast)} | ${f(gmain.enemySummary.orig.min)} | 受击闪烁相位（车体 alpha 0.42–0.87）+ 无新描边 → 玩家偏弱 |`);
if (gcalm) W(`| \`gate_gl0_play_calm\`（ff240, settle≈0） | t=${f(gcalm.scene.simT)}，hp${(gcalm.playerState || {}).hp ?? '-'} / inv ${(gcalm.playerState || {}).inv ?? '-'} | 0 | ${f(gcalm.imageStats.meanLstar)} | ${f(gcalm.player.orig.contrast_hi)} / ${f(gcalm.player.sim.contrast_hi)} | ${f(gcalm.hud.waveText.orig.contrast)} / ${f(gcalm.hud.waveText.sim.contrast)} | ${f(gcalm.enemySummary.orig.min)} | 仍赶上受击闪白（全屏闪 → L* 36.61），不算平静帧 |`);
if (gearly) W(`| \`gate_gl0_play_early\`（ff120≈2s, settle≈0） | t=${f(gearly.scene.simT)}，hp${(gearly.playerState || {}).hp ?? '-'} / inv ${(gearly.playerState || {}).inv ?? '-'} | 0 | ${f(gearly.imageStats.meanLstar)} | ${f(gearly.player.orig.contrast_hi)} / ${f(gearly.player.sim.contrast_hi)} | ${f(gearly.hud.waveText.orig.contrast)} / ${f(gearly.hud.waveText.sim.contrast)} | 无在场敌车 | **平静相位**：原图玩家 6.6 ✓、HUD 19.7 ✓、L* 22.95 ✓ |`);
W('', '结论：`gl=0` 回退 **无 JS 报错/无非预期日志**；平静相位下玩家原图 6.6（≥4.5）、HUD 19.72、画面 mean L* 22.95（22–30）→ **原图可读**；模拟后玩家 2.81、HUD 5.34。受击/闪烁相位玩家掉到 2.66（2D 回退没有 W7 之后加的常驻白描边，且受击时车体 alpha 会降到 0.42）。属遗留项：建议 2D 回退也给玩家加常驻亮描边、或受击闪烁不压白描边。', '');

W('### 5.3 其余四主题（同固定参数，仅 wave 改到对应主题）', '');
W('| 主题 | wave | 截图 | mean L* | p50 L* | 地面 L*（均值） | 地面 P35 L* | 玩家原图 | 敌车最差原图 | HUD WAVE 原图 | mean 22–30 | 地面 20–32 | 采集时 hp/inv |', '|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|');
W(`| 熔炉（基准 gate_play） | 7 | \`${P.file}\` | ${f(P.imageStats.meanLstar)} | ${f(P.imageStats.p50Lstar)} | ${f(P.groundLstar.orig)} | — | ${f(P.player.orig.contrast_hi)} | ${f(P.enemySummary.orig.min)} | ${f(P.hud.waveText.orig.contrast)} | ✓ | ✓ | hp3 / inv -0.02 |`);
for (const k of ['gate_theme_swamp', 'gate_theme_ruins', 'gate_theme_sandstone', 'gate_theme_wilds']) {
  const t = TH[k]; if (!t) continue;
  W(`| ${t.themeCn}${t.themeName && t.themeName !== t.themeCn ? '（' + t.themeName + '）' : ''} | ${t.wave} | \`${t.file}\` | ${f(t.imageStats.meanLstar)} | ${f(t.p50Lstar)} | ${f(t.groundLstarOrig)} | ${f(t.groundLstarP35Orig)} | ${f(t.playerOrig)} | ${f(t.enemyMinOrig)} | ${f(t.hudWaveTextOrig)} | ${t.pass_meanLstar_22_30 ? '✓' : '**✗**'} | ${t.pass_groundLstar_20_32 ? '✓' : '**✗**'} | hp${t.hp ?? '-'} / inv${t.inv ?? '-'} |`);
}
W('');
W('结论：**4 个非熔炉主题里，废墟、砂岩落在范围内；泥沼 mean L* 31.96（>30）且地面 35.0（>32，P35 32.4 也略超）；荒野地面 37.3（>32，P35 32.8 仍略超），mean 26.73 正常**。泥沼/荒野采集时玩家都处于受击相位（hp 2/1，inv 1.58/2.02，身边有护盾环/爆炸光），会抬高"玩家周边地面"读数（无法精确剥离）；但即使看 P35 底色，这两个主题的地面也贴在 32 上限边缘/略超，建议把泥沼、荒野的地面 base/cell 明度各下调一点（约 -3–5%）后再复测。玩家原图对比度：熔炉 11.61 / 泥沼 7.41 / 废墟 10.40 / 砂岩 9.04 / 荒野 4.88（荒野刚好压线 ≥4.5，需关注）。', '');

W('### 5.4 选卡界面描述行对比度（`gate_cards`，同帧）', '');
W(`- 整图：mean L* ${f(CA.imageStats.meanLstar)}（选卡遮罩压暗），模拟后 mean L* ${f(CA.simImageStats.meanLstar)}；sRGB p99 ${f(CA.imageStats.sRGB_p99)}；过曝 ${(CA.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}%。`);
W(`- 卡面标题（5 张）：原图 ${f(CA.titleSummary_orig.min)}–${f(CA.titleSummary_orig.max)}（中位 ${f(CA.titleSummary_orig.median)}）→ 模拟后 ${f(CA.titleSummary_sim.min)}–${f(CA.titleSummary_sim.max)}（中位 ${f(CA.titleSummary_sim.median)}）。按 HUD 正文模拟后 ≥4.5：中位 PASS，但最低一张 ${f(CA.titleSummary_sim.min)}（"${CA.cards.find((c) => c.title.sim && c.title.sim.contrast === CA.titleSummary_sim.min)?.name || '-'}"）未达。`);
W(`- 卡面描述行（5 张）：原图 ${f(CA.descSummary_orig.min)}–${f(CA.descSummary_orig.max)}（中位 ${f(CA.descSummary_orig.median)}）→ 模拟后 ${f(CA.descSummary_sim.min)}–${f(CA.descSummary_sim.max)}（中位 ${f(CA.descSummary_sim.median)}）。原图充足；模拟后 3.4–3.67，按次要文字可读线 3.0 **PASS**，按 HUD 正文 4.5 口径则不足（描述行非正文，记录供审片）。`);
W('');
W('| 卡片 | 标题 原 / 模 | 描述 原 / 模 |', '|---|---:|---:|');
for (const c of CA.cards) W(`| ${c.name} | ${f(c.title.orig.contrast)} / ${f(c.title.sim.contrast)} | ${f(c.desc.orig.contrast)} / ${f(c.desc.sim.contrast)} |`);
W('');

W('## 6. 与焊工自测的差异与一致性', '');
W('- 一致项：画面 mean L* 22.92、地面 L* 23.8、过曝 0.187%、sRGB p99 0.486、玩家原 11.61、**玩家模拟 4.48**、HUD WAVE 19.46 / 5.34、主题行模拟 3.68 —— 与焊工 step1 报告逐位一致（同一确定性帧 + 同一测量函数）。焊工自测结论 14/15、player sim 4.48 被独立复现。');
W('- 浮动项（均 PASS）：敌车最差 原 7.03 vs 7.64（−0.61）/ 模 3.13 vs 3.31（−0.18）；出生环 原 6.87,6.15 vs 5.57,6.40（min +0.58）/ 模 3.30,3.10 vs 3.05,3.20（min +0.05）；狙击线 原 9.99 vs 11.16（−1.17）/ 模 3.94 vs 4.34（−0.40）。原因：独立重载后冻结前 250ms 的实时 settle 相位不同（敌人位置/弹道/预警闪烁 α 相位），属 W7 已记录的自然浮动。');
W('- 结论差异：无。双方唯一未达项相同（player sim 4.48 < 4.5）；我的额外 5 次重复采样进一步表明该值 0/5 达 4.5，**不是可以靠重测"碰过线"的波动**。', '');

W('## 7. 复现命令', '');
W('```powershell');
W('# 1) 采集 Gate 全部原图（16 张：主三张 + 4 重复 + qlt0×2 + gl0×3 + 四主题；硬件 GPU 2560×1600）');
W('node tools/shots-art-v43.mjs --set=gate1 --outdir=shots/v43_p1b/gate1');
W('# 2) 低亮度模拟 + 15 项测量 + 重复统计 + 与焊工自测对照（复用 art-lowlight-v43.py 测量函数）');
W('& "C:\\Users\\27448\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe" tools/p1b-gate-v43.py --dir=shots/v43_p1b/gate1 --out-json=reports/v43_p1b_readability_gate.json --welder=reports/v43_p1b_readability_step1.json');
W('# 3) 生成本报告');
W('node tools/build-gate-report-v43.mjs');
W('```');
W('');
W('- 工具变更：`tools/shots-art-v43.mjs` 新增 `--set=gate1` 清单与选卡 ROI（cards/title/desc）、`projectDevice` 通用投影（GL/2D 均可算 ROI）；新增 `tools/p1b-gate-v43.py`、`tools/build-gate-report-v43.mjs`。`tools/art-lowlight-v43.py` 未改。');
W('- 已知限制：只测 `art=rustforge`、单一 2560×1600 视口、qlt=2 主场景 + qlt=0/gl=0 抽查；未做手机真机、5 人盲评与色盲模拟；对比度为截图级 ROI 采样（受 bloom/抗锯齿/半透明影响）；主题 L* 的"地面"是玩家周边环带（受护盾环/爆炸/受击相位影响，已给 P35 佐证）。');
W('');
fs.writeFileSync(path.join(ROOT, 'reports/v43_p1b_readability_gate.md'), L.join('\n') + '\n', 'utf8');
console.log('wrote reports/v43_p1b_readability_gate.md');
