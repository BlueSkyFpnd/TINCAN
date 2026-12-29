#!/usr/bin/env node
/* build-art-report-v43.mjs — 汇总 P1a 美术方向对比与低亮度可读性报告
 * 读取：shots/v43_art_directions/final/manifest.json、reports/v43_art_readability.json、reports/art_perf_*.json
 * 写出：reports/v43_art_directions.json、reports/v43_art_directions.md、shots/v43_art_directions/final/index.md
 */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const R = (p) => path.resolve(ROOT, p);
const J = (p) => JSON.parse(fs.readFileSync(R(p), 'utf8'));
const DIR = 'shots/v43_art_directions/final';
const man = J(DIR + '/manifest.json');
const rd = J('reports/v43_art_readability.json');
const perf = {};
for (const k of ['v42', 'rustforge', 'gilded', 'forged']) {
  const p = `reports/art_perf_${k}.json`;
  if (fs.existsSync(R(p))) perf[k] = J(p);
}
const getShot = (key) => man.shots.find((s) => s.key === key);
const DIRS = [
  { key: 'rustforge', id: 'A', cn: '锈炉余烬', en: 'RUSTFORGE' },
  { key: 'gilded', id: 'B', cn: '熔金黎明', en: 'GILDED FOUNDRY' },
  { key: 'forged', id: 'C', cn: '铸钢写实', en: 'FORGED REALISM' },
];
const f = (x, d = 2) => (x === null || x === undefined) ? '-' : (+x).toFixed(d);
const p = rd.measurements.play;
const A = p.rustforge, B = p.gilded, C = p.forged;
const al = rd.measurements.alerts.rustforge;

/* ---------- 判定 ---------- */
const verdict = {
  A_pass: false,
  criteria: [
    { id: 'player_orig', item: '玩家轮廓 vs 地面（原始 ≥4.5）', value: A.player.orig.contrast_hi, threshold: 4.5, pass: A.player.orig.contrast_hi >= 4.5, note: '实测=车体 bbox 内 P80+ 亮部均值 vs 外环地面中位' },
    { id: 'enemy_orig', item: '敌车轮廓 vs 地面（原始 ≥3.0，取在场敌车最差）', value: A.enemySummary.orig.min, threshold: 3.0, pass: A.enemySummary.orig.min >= 3.0 },
    { id: 'hud_orig', item: 'HUD 正文 vs 面板（原始 ≥7）', value: A.hud.waveText.orig.contrast, threshold: 7, pass: A.hud.waveText.orig.contrast >= 7 },
    { id: 'alert_orig', item: '敌方预警 vs 地面（原始 ≥4.5）', value: Math.min(...al.rings.filter((r) => r.orig).map((r) => r.orig.contrast), ...al.snipers.filter((s) => s.orig).map((s) => s.orig.contrast)), threshold: 4.5, pass: false, note: '出生预警环 2.65 / 4.48；狙击瞄准虚线 2.10' },
    { id: 'player_sim', item: '玩家 ↔ 地面（模拟后参考，基准 ≥4.5）', value: A.player.sim.contrast_hi, threshold: 4.5, pass: A.player.sim.contrast_hi >= 4.5, note: '§2.9 对玩家未明示模拟后门槛，按同一 4.5 口径参考' },
    { id: 'enemy_sim', item: '敌车 ↔ 地面（模拟后参考，基准 ≥3.0）', value: A.enemySummary.sim.min, threshold: 3.0, pass: A.enemySummary.sim.min >= 3.0 },
    { id: 'hud_sim', item: 'HUD 正文 vs 面板（模拟后 ≥4.5）', value: A.hud.waveText.sim.contrast, threshold: 4.5, pass: A.hud.waveText.sim.contrast >= 4.5 },
    { id: 'alert_sim', item: '敌方预警 vs 局部地面（模拟后 ≥3.0）', value: null, threshold: 3.0, pass: false, note: '环 1.48 / 1.98；狙击线 1.30' },
    { id: 'ground_lstar', item: '地面平均 L*（暗色总原则 20–32）', value: A.groundLstar.orig, threshold: 20, pass: A.groundLstar.orig >= 20 && A.groundLstar.orig <= 32, note: '玩家周边地面环带像素平均 L*' },
    { id: 'image_lstar', item: '画面平均 L*（§2.8 预期 22–30 参考）', value: A.imageStats.meanLstar, threshold: 22, pass: A.imageStats.meanLstar >= 22, note: '整图 2560×1600（含 HUD/暗角/雾）' },
  ],
};
function _minAlerts() {
  const vals = [];
  for (const r of al.rings) if (r.sim) vals.push(r.sim.contrast);
  for (const s of al.snipers) if (s.sim) vals.push(s.sim.contrast);
  return vals.length ? vals : [null];
}
// 小工具：上面 criteria 中调用的 snipesSafe 在对象字面量里不可用，改为事后计算
verdict.criteria.find((c) => c.id === 'alert_sim').value = Math.min(..._minAlerts());
verdict.criteria.find((c) => c.id === 'alert_orig').value = Math.min(...al.rings.filter((r) => r.orig).map((r) => r.orig.contrast), ...al.snipers.filter((s) => s.orig).map((s) => s.orig.contrast));
verdict.failedCount = verdict.criteria.filter((c) => !c.pass).length;
verdict.summary = 'A（rustforge）按 §2.9 模拟口径不通过：模拟后玩家 3.21 / 敌车最低 2.07 / HUD 正文 2.85 / 预警 1.30–1.98 均低于门槛；画面平均 L* 9.82、玩家周边地面 L* 10.2 远低于规范（22–30 / ≥20）；预警在原始截图下也仅 2.10–4.48（要求 ≥4.5）';

/* ---------- 文件清单 ---------- */
const files = [];
for (const s of man.shots) files.push({ file: s.file, kind: '原图 ' + s.kind, dir: s.dir, width: s.png.width, height: s.png.height, bytes: s.png.bytes, note: s.note });
for (const c of rd.compares) files.push({ file: c.file, kind: '并排对比（左 v42 / 右 v43）', dir: c.dir, width: c.width, height: c.height, note: `${c.kind}：v42 近似机位 vs v43 ${c.dir}` });
for (const sf of rd.simFiles) files.push({ file: sf.file, kind: '低亮度模拟（§2.9）', dir: sf.file.replace('lowlight_', '').replace(/_(play|cards|alerts)\.png$/, ''), width: sf.width, height: sf.height, note: 'source: ' + sf.source });
const statBytes = (name) => { try { return fs.statSync(R(DIR + '/' + name)).size; } catch { return null; } };
for (const x of files) if (!x.bytes) x.bytes = statBytes(x.file);
files.push({ file: 'manifest.json', kind: '采集清单', note: '每张原图的 URL/参数/GPU/视口/场景/ROI/错误' });
files.push({ file: 'index.md', kind: '本目录索引', note: '' });

/* ---------- 性能表 ---------- */
const perfRows = [];
for (const k of ['v42', 'rustforge', 'gilded', 'forged']) {
  const r = perf[k]; if (!r) continue;
  perfRows.push({ key: k, label: r.label, url: r.url, art: r.params.art || '(none)', avgFps: r.metrics.avgFps, avgFrameMs: r.metrics.avgFrameMs, onePctLowFps: r.metrics.onePctLowFps, p99Ms: r.metrics.p99Ms, maxMs: r.metrics.maxMs, workMeanMs: r.metrics.workMs && r.metrics.workMs.mean, callsMean: r.metrics.draw && r.metrics.draw.callsMean, trianglesMean: r.metrics.draw && r.metrics.draw.trianglesMean, frames: r.metrics.frames, scene: r.scene });
}

/* ---------- JSON ---------- */
const doc = {
  schema: 'tincan-art-directions-report-v1', generatedAt: new Date().toISOString(),
  title: 'TINCAN v43 P1a 美术方向正式对比图 + 暗色低亮度可读性验证',
  page: 'index.v43.html', baselinePage: 'index.v42.html',
  gpu: man.shots[0].gpu, viewport: man.viewport,
  fixedParams: man.fixedParams, captureMethod: man.captureMethod,
  v42Ref: { method: 'index.v42.html 同参数（无 zoom/seed/art 解析；zoom 默认 1.4、tilt 33、yaw 0、qlt 2、gl 1、ff 240）；探针 document-start 注入同款 mulberry32(43) 作为近似随机序列；两次取景（未注入/注入）选注入版（敌人可见、构图接近）', note: 'v42/v43 初始化阶段 RNG 消耗点不同，地图/敌人位置仍与 v43 不同；仅作同参数近似机位对照' },
  simMethod: rd.simMethod,
  measureMethod: {
    roi: 'ROI 来自截图时页面投影（glProjectDevice / uiTf / cardRect），非目测',
    contrast: 'WCAG 2.1：(L1+0.05)/(L2+0.05)，L 为线性化 sRGB 相对亮度',
    playerEnemy: 'bbox 内缩 15% 区域取亮度 P80 及以上像素的均值 作为「车体亮部」；bbox 外扩 30% 环带（排除 bbox）像素中位 作为「局部地面」；另给出中位对比参考',
    hud: 'HUD 文字 ROI 内：前 8%（P92+）亮部像素均值 作为「文字」，整 ROI 中位 作为「面板底」',
    alert: '出生预警环：沿椭圆 2° 步进、法向 r∈[0.88,1.12] 取最亮像素，角度集合取 70 分位作为描边亮度；狙击虚线：沿线每 1px 采样、法向 ±3px 取最亮，取 75 分位；局部地面取邻近像素中位',
    caveat: '截图级近似：含 bloom、抗锯齿、半透明面板透出背景的影响；与 token 理论值不同（例如 HUD 面板在实现里是 rgba(…,0.45) 近似全透明底板）。只测了 qlt=2 高画质、单一 wave7/ff240 场景；未做低档、手机真机与 5 人盲评。',
  },
  files,
  measurements: rd.measurements,
  verdict,
  b_c_reference: {
    gilded: { playerOrig: B.player.orig.contrast_hi, playerSim: B.player.sim.contrast_hi, enemyMinOrig: B.enemySummary.orig.min, enemyMinSim: B.enemySummary.sim.min, hudOrig: B.hud.waveText.orig.contrast, hudSim: B.hud.waveText.sim.contrast, imageLstar: B.imageStats.meanLstar, groundLstar: B.groundLstar.orig, overexposedFrac: B.imageStats['overexposed_frac_ge0.98'], sRGB_p99: B.imageStats.sRGB_p99 },
    forged: { playerOrig: C.player.orig.contrast_hi, playerSim: C.player.sim.contrast_hi, enemyMinOrig: C.enemySummary.orig.min, enemyMinSim: C.enemySummary.sim.min, hudOrig: C.hud.waveText.orig.contrast, hudSim: C.hud.waveText.sim.contrast, imageLstar: C.imageStats.meanLstar, groundLstar: C.groundLstar.orig },
  },
  perfNote: { tool: 'tools/perf-v43.mjs', protocol: 'fixed 模式：index.v43.html ?auto=1&wave=7&qlt=2&yaw=0&gl=1&art=<dir>（探针 ff=240、seed=43、update 冻结），预热 2s / 采样 8s；2560×1600 DPR1；RTX 4060；vsync 240Hz 封顶', runs: perfRows, note: '全部 240.0fps 上限；短测仅作三方向开销量级参考（各方向调用数/三角数差异主要来自当帧在场对象不同）' },
  tools: ['tools/shots-art-v43.mjs', 'tools/art-lowlight-v43.py', 'tools/build-art-report-v43.mjs', 'tools/perf-v43.mjs（新增 --art / --zoom）'],
  conclusion: verdict.summary,
};
fs.writeFileSync(R('reports/v43_art_directions.json'), JSON.stringify(doc, null, 2), 'utf8');

/* ---------- Markdown ---------- */
const L = [];
const W = (...x) => L.push(...x);
const s0 = getShot('rustforge_play');
W('# TINCAN v43 P1a 美术方向正式对比图 + 暗色低亮度可读性验证', '');
W(`> 自动汇总：\`tools/build-art-report-v43.mjs\`，${doc.generatedAt}。原始数据：[v43_art_readability.json](v43_art_readability.json)、截图清单 [manifest.json](../../${DIR}/manifest.json)。`, '');

W('## 0. 结论摘要', '');
W(`- **产物**：\`${DIR}/\` 共 ${files.length} 个文件（9 张 2560×1600 原图：A/B/C 各 play+cards + A alerts + v42 两张参考；6 张左 v42/右 v43 并排对比 5120×1696；5 张 §2.9 低亮度模拟图；manifest.json / index.md）。`);
W(`- **采集无报错**：9 张原图 JS 异常 0、console.error 0、非预期浏览器日志 0（仅 file:// 下既有 PWA manifest CORS 日志 2 条/张，v42/v43 相同，已单列在 manifest.expectedFileLogs）。全部 PNG 实测 2560×1600。`);
W(`- **GPU**：\`${man.shots[0].gpu.renderer}\`（硬件 RTX 4060，非 SwiftShader）；视口 2560×1600、DPR=1、画布 2560×1600。`);
W('- **三方向观感差异**（同 wave7/ff240/qlt2/zoom1.4/tilt33/yaw0/seed43）：A rustforge 最暗、冷青钢墙 + 暖锈砖 + 琥珀玩家；B gilded 最亮（整体橙金、砖/钢/地一色暖）；C forged 低饱和灰褐、层次靠阴影与纹理；三方向同一地图/敌人布点（seed=43）。选卡界面各方向抽到的 5 张卡内容略有不同（各方向粒子/后处理消耗随机数节奏不同），不影响卡片样式对比。');
W('- **§2.9 50% 亮度 + 强环境光可读性（A 方向）**：');
W('  - **判定：不通过**（按文档原样口径）。');
W(`  - 模拟后（sRGB×0.73 → 线性 +0.06 灰）：玩家 **${f(A.player.sim.contrast_hi)}:1**（原始 ${f(A.player.orig.contrast_hi)}:1，原始 ≥4.5 ✓）；敌车最低 **${f(A.enemySummary.sim.min)}:1**（原始最低 ${f(A.enemySummary.orig.min)}:1，原始 ≥3.0 ✓）；HUD 正文 WAVE **${f(A.hud.waveText.sim.contrast)}:1**（原始 ${f(A.hud.waveText.orig.contrast)}:1，原始 ≥7 ✓；模拟后要求 ≥4.5 ✗）；敌方预警 **${f(Math.min(...al.rings.filter(r=>r.sim).map(r=>r.sim.contrast), ...al.snipers.map(s=>s.sim.contrast)))}–${f(Math.max(...al.rings.filter(r=>r.sim).map(r=>r.sim.contrast), ...al.snipers.map(s=>s.sim.contrast)))}:1**（要求模拟后 ≥3.0；原始 ${f(A.enemySummary ? Math.min(...al.rings.filter(r=>r.orig).map(r=>r.orig.contrast), ...al.snipers.map(s=>s.orig.contrast)) : 0)}–${f(Math.max(...al.rings.filter(r=>r.orig).map(r=>r.orig.contrast), ...al.snipers.map(s=>s.orig.contrast)))}:1，原始要求 ≥4.5 也未达）。`);
W(`  - **亮度**：画面平均 L* **${f(A.imageStats.meanLstar, 1)}**（§2.8 预期 22–30）；玩家周边地面平均 L* **${f(A.groundLstar.orig, 1)}**（暗色总原则要求 20–32，低于 20 ✗）；模拟后地面 L* 被 +0.06 灰抬到 ${f(A.groundLstar.sim, 1)}。`);
W(`  - **主观**：模拟后的 A 像蒙了一层灰雾——砖/钢材质层次几乎消失，出生预警圈只剩淡淡的彩圈，狙击瞄准虚线几乎看不见；玩家琥珀车体仍是第一落点、能认出来，HUD 大字可读但吃力、主题行与卡片描述很难读。原图 A 的玩家/敌车/HUD 主文字其实达标，问题集中在「整体太暗 + 面板半透明 + 预警细线太弱」三处。`);
W(`- **B / C 参考**：同法模拟下 B（gilded）原图最亮（画面 L* ${f(B.imageStats.meanLstar, 1)}，地面 ${f(B.groundLstar.orig, 1)}，略高于 32 上限；过曝 ${ (B.imageStats['overexposed_frac_ge0.98']*100).toFixed(2)}% <1% ✓，sRGB p99 ${f(B.imageStats.sRGB_p99, 2)} <0.98 ✓），模拟后玩家 ${f(B.player.sim.contrast_hi)} / 敌车最低 ${f(B.enemySummary.sim.min)} / HUD 正文 ${f(B.hud.waveText.sim.contrast)}；C（forged）画面 L* ${f(C.imageStats.meanLstar, 1)}、地面 ${f(C.groundLstar.orig, 1)}，原图对比度最高（玩家 ${f(C.player.orig.contrast_hi)} / 敌车最低 ${f(C.enemySummary.orig.min)} / HUD ${f(C.hud.waveText.orig.contrast)}），模拟后 ${f(C.player.sim.contrast_hi)} / ${f(C.enemySummary.sim.min)} / ${f(C.hud.waveText.sim.contrast)}。B/C 不适用 §2.9 的 A 专属门槛，仅作横向参考。`);
W('');

W('## 1. 文件清单（`shots/v43_art_directions/final/`）', '');
W('| 文件 | 类型 | 尺寸 | 大小 | 说明 |', '|---|---|---|---:|---|');
for (const x of files) W(`| [${x.file}](${x.file}) | ${x.kind} | ${x.width ? x.width + '×' + x.height : '-'} | ${x.bytes ? (x.bytes / 1048576).toFixed(2) + ' MB' : '-'} | ${String(x.note || '').replace(/\|/g, '\\|')} |`);
W('');

W('## 2. 采集参数与固定复现步骤', '');
W('| 项 | 值 |', '|---|---|');
W(`| 被检页面 | v43：\`index.v43.html\`（HEAD a395162 之后，含三方向 art）；参考：\`index.v42.html\` |`);
W(`| v43 固定 URL 参数 | \`auto=1&wave=7&ff=240&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=<rustforge\\|gilded\\|forged>\` |`);
W('| 等价别名 | 代码解析：a/1/rustforge→forge(A)；b/2→gilded(B)；c/3/forged→steel(C)；缺省 forge |');
W(`| 实际场景 | wave 7 · 熔炉主题(rush) · 2560×1600 · qlt=2 高画质 · OPT.zoom=${s0.scene.zoom} · tilt=${s0.scene.tilt} · yaw=${s0.scene.yaw} · renderGL=${s0.scene.renderGL} |`);
W('| zoom 说明 | v43 当前不解析 `zoom=` URL 参数（`PERF/OPT.zoom` 默认即 1.4）；探针记录 `OPT.zoom=1.4` 与 `x1.4` HUD 显示一致 |');
W('| GPU / 视口 | 见 §0；每张原图都在 manifest.json 记录 WEBGL_debug_renderer_info 串 |');
W('| 截图流程 | 硬件 GPU headless=new（cdp-lite.mjs，真 GPU）→ 加载 → 就绪 +250ms → 可选 prep（选卡/预警）→ settleMs 实时帧 → `update=function(){}` 冻结 → 350ms → 覆盖 `requestAnimationFrame` 停掉渲染循环 → 320ms → `Page.captureScreenshot(png)` |');
W('| 为什么停 rAF | CDP 下页面持续 240Hz 渲染时 captureScreenshot 可能久等/断连；冻结+停循环后合成器稳态，配合 cdp-lite 的无上限 WS 稳定拿到 3–7MB PNG |');
W('| 选卡 prep | `enemies=[]; spawnQ=[]; S.mode="play"; checkWave();` → 留 1.3s 让入场动画停稳 → 冻结 → 截图（HUD 同帧变暗可见） |');
W('| 预警 prep（仅 A alerts） | 冻结前把「离玩家最近的在场敌人」临时置 `type=sniper, charge=0.40, tang=朝向玩家`，另 3 个置 `spawn=0.50/0.30/0.62` → 触发游戏原有预警绘制（出生环 + 狙击瞄准虚线）；不改绘制代码，仅用于可读性测量 |');
W('| v42 参考 | v42 不解析 zoom/seed/art（zoom 默认 1.4 同值）；探针 document-start 注入同款 `mulberry32(43)` 近似随机序列；共取景 2 次（未注入 / 注入），选注入版（敌人可见、构图接近）。因 v42/v43 初始化 RNG 消耗点不同，地图/敌人位置仍与 v43 不同——属于「同参数近似机位」 |');
W('');

W('## 3. 低亮度模拟方法（§2.9 原样）', '');
W('```');
W('c1 = c_srgb * 0.73                 # sRGB 空间 ×0.73（屏幕亮度减半等效）');
W('lin = srgb_to_linear(c1)');
W('lin2 = clip(lin + 0.06, 0, 1)      # 线性空间整体 +0.06 灰（强环境光反射）');
W('out = linear_to_srgb(lin2)         # 写回 8bit PNG');
W('```');
W('- 模拟作用于整张 2560×1600 截图（含 UI 与 HUD，因为手机屏上它们同样被减半亮度并叠环境反光）。');
W('- **门槛解读**：+0.06 线性灰把纯黑抬到 sRGB≈0.27 / L*≈28；线性对比度被压向 1。以 A 的面板色 #101418 与正文 #E6E1D6 为例，即使面板纯黑、正文纯白，该模拟下理论最大也只有约 4.4–5.4:1；文档要求的「HUD 模拟后 ≥4.5」「预警模拟后 ≥3.0」是很硬的门槛，当前实现没有留出余量。');
W('- 模拟图清单：`lowlight_rustforge_play.png`、`lowlight_rustforge_cards.png`、`lowlight_rustforge_alerts.png`、`lowlight_gilded_play.png`、`lowlight_forged_play.png`。');
W('');

W('## 4. 对比度实测（WCAG 2.1）', '');
W('测量口径（ROI 来自页面投影，非目测）：玩家/敌车 = bbox 内缩 15% 取 P80+ 亮部均值 ÷ bbox 外环带中位地面；HUD = 文字 ROI 内前 8% 亮部均值 ÷ ROI 中位；预警 = 沿椭圆/虚线采样最亮的 70/75 分位 ÷ 邻近地面中位。详见 JSON `measureMethod`。', '');
W('### 4.1 A（rustforge）—— play（wave7/ff240/qlt2/yaw0/seed43）', '');
W('| 项目 | 原图 | 模拟后 | 门槛（§2.9） | 原图判定 | 模拟后判定 |', '|---|---:|---:|---|---|---|');
W(`| 玩家车体亮部 vs 局部地面 | ${f(A.player.orig.contrast_hi)}:1 | ${f(A.player.sim.contrast_hi)}:1 | ≥4.5:1 | ${A.player.orig.contrast_hi>=4.5?'✓':'✗'} | ${A.player.sim.contrast_hi>=4.5?'✓':'✗（参考口径）'} |`);
W(`| 敌车亮部 vs 局部地面（4 台在场，取最差） | ${f(A.enemySummary.orig.min)}:1 | ${f(A.enemySummary.sim.min)}:1 | ≥3.0:1 | ${A.enemySummary.orig.min>=3?'✓':'✗'} | ${A.enemySummary.sim.min>=3?'✓':'✗（参考口径）'} |`);
W(`| HUD 正文「WAVE」vs 面板 | ${f(A.hud.waveText.orig.contrast)}:1 | ${f(A.hud.waveText.sim.contrast)}:1 | 原始 ≥7 / 模拟后 ≥4.5 | ${A.hud.waveText.orig.contrast>=7?'✓':'✗'} | ${A.hud.waveText.sim.contrast>=4.5?'✓':'✗'} |`);
W(`| HUD 主题行「熔炉 2/5」（次要文字） | ${f(A.hud.themeLine.orig.contrast)}:1 | ${f(A.hud.themeLine.sim.contrast)}:1 | —（正文口径 7 / 4.5） | 次要文字，未达正文门槛 | ✗ |`);
W(`| HUD 波次数字「7」vs 面板 | ${f(A.hud.waveNum.orig.contrast)}:1 | ${f(A.hud.waveNum.sim.contrast)}:1 | — | 参考 | 参考 |`);
W(`| HUD SCORE 数字「0」vs 面板 | ${f(A.hud.scoreNum.orig.contrast)}:1 | ${f(A.hud.scoreNum.sim.contrast)}:1 | — | 参考 | 参考 |`);
W('');
W('敌车明细（同场景在场 4 台，按原图对比度升序）：' + A.enemies.map((e) => `${e.type} 原 ${f(e.orig.contrast_hi)} / 模拟 ${f(e.sim.contrast_hi)}`).join('；') + '。', '');
W('### 4.2 A（rustforge）—— alerts（预警场景）', '');
W('| 预警元素 | 原图 | 模拟后 | 门槛（§2.9：原始 ≥4.5 / 模拟后 ≥3.0） |', '|---|---:|---:|---|');
for (const r of al.rings) if (r.orig) W(`| 出生预警环（${r.geom.type}，环心 ${r.geom.cx},${r.geom.cy}，rx=${r.geom.rx}） | ${f(r.orig.contrast)}:1 | ${f(r.sim.contrast)}:1 | 均 ✗ |`);
for (const s of al.snipers) W(`| 狙击瞄准虚线（${s.geom.cx},${s.geom.cy} → ${s.geom.ex},${s.geom.ey}） | ${f(s.orig.contrast)}:1 | ${f(s.sim.contrast)}:1 | 均 ✗ |`);
W('');
W('注：另有 3 个出生环环心在画布外（cx 为负），未测；出生环使用敌人本体色（e.col）而非 rf-enemy-alert，线宽约 2px、α 0.35–0.75 随 S.t 闪烁；狙击线是 1.2–2.6px 细虚线，α 0.35–0.70。均没有 §2.9 要求的「1px 暗描边 + 内圈亮边」。', '');
W('### 4.3 亮度与直方图（参考）', '');
W('| 方向/场景 | 画面平均 L* | 中位 L* | P99 L* | 玩家周边地面 L*（原图） | 模拟后地面 L* | 过曝像素占比(任一通道≥0.98) | sRGB P99 |', '|---|---:|---:|---:|---:|---:|---:|---:|');
for (const [k, d] of [['A rustforge', A], ['B gilded', B], ['C forged', C]]) {
  W(`| ${k} play | ${f(d.imageStats.meanLstar, 1)} | ${f(d.imageStats.p50Lstar, 1)} | ${f(d.imageStats.p99Lstar, 1)} | ${f(d.groundLstar.orig, 1)} | ${f(d.groundLstar.sim, 1)} | ${(d.imageStats['overexposed_frac_ge0.98'] * 100).toFixed(3)}% | ${f(d.imageStats.sRGB_p99, 3)} |`);
}
W('');
W(`规格对照：§2.8 / §3.8 / §4.8 预期画面平均 L* 分别约 A 22–30 / B 38–48（§3.9 另要求过曝 <1%、P99<0.98）/ C 20–28；§2.9 暗色总原则地面平均 L* 20–32。实测 A/C 远低于下限，B 接近上限。`);
W('');
W('### 4.4 B / C 参考读数（同口径）', '');
W('| 方向 | 玩家 原/模拟 | 敌车最差 原/模拟 | HUD 正文 原/模拟 | 画面 mean L* | 地面 L* |', '|---|---:|---:|---:|---:|---:|');
W(`| B gilded | ${f(B.player.orig.contrast_hi)} / ${f(B.player.sim.contrast_hi)} | ${f(B.enemySummary.orig.min)} / ${f(B.enemySummary.sim.min)} | ${f(B.hud.waveText.orig.contrast)} / ${f(B.hud.waveText.sim.contrast)} | ${f(B.imageStats.meanLstar, 1)} | ${f(B.groundLstar.orig, 1)} |`);
W(`| C forged | ${f(C.player.orig.contrast_hi)} / ${f(C.player.sim.contrast_hi)} | ${f(C.enemySummary.orig.min)} / ${f(C.enemySummary.sim.min)} | ${f(C.hud.waveText.orig.contrast)} / ${f(C.hud.waveText.sim.contrast)} | ${f(C.imageStats.meanLstar, 1)} | ${f(C.groundLstar.orig, 1)} |`);
W('');

W('## 5. 判定与整改建议', '');
W('| # | 检查项 | 实测 | 门槛 | 结果 |', '|---:|---|---:|---|---|');
verdict.criteria.forEach((c, i) => W(`| ${i + 1} | ${c.item} | ${typeof c.value === 'number' ? f(c.value) : c.value} | ${c.threshold} | ${c.pass ? '✓ 通过' : '✗ 未达'} |`));
W('');
W('**结论：A（锈炉余烬）在 2560×1600 高画质的 §2.9 模拟下未通过可读性验证**；主要问题按优先级：');
W('1. **整体过暗**：画面平均 L* 9.8、玩家周边地面 L* 10.2，远低于规范 22–30 / 20–32。原图下玩家/敌车对比度靠车体自身亮色达标，但 +0.06 灰一抬，地面与主体同时被拉向灰，余量不足。→ 提升地面 base/cell 亮度或主光/半球光强度、减弱暗角与顶部雾对下半区的压暗，先把地面 L* 做到 ≥20。');
W('2. **HUD 面板几乎透明**：`drawHUD` 的左上/右上底板来自 `rgba(5,4,9,0.45)`（经 token 门映射为 void 色但仍是 0.45 α），模拟后背景被抬高，正文 WAVE 只剩 2.85:1（要求 ≥4.5）。→ 面板 α 提到 ≥0.72（§2.9 原文要求）、正文用更亮 token、主题行提亮到 ≥7:1 原始（当前 5.67）。');
W('3. **预警元素太弱**：GL 覆盖层的出生环用敌人本体色 + 2px 半透明细线，狙击线是 α 0.35–0.70 的细虚线——原图 2.10–4.48（要求 ≥4.5）就不达标，模拟后 1.30–1.98（要求 ≥3.0）。→ 按 §2.9 落实「外圈 1px #0A0C0E 暗描边 + 内圈亮边 + 线宽 ≥2 逻辑 px + 填充 ≥12%」，统一走 `*-enemy-alert` / danger token 并提高不透明度。');
W('4. **敌车**：原图 4.91（≥3.0 ✓），模拟后 2.07：建议按 §2.9 给敌车 1px 暗描边并保留亮缘，提高在亮底/灰蒙下的分离度（C 方向原图 6.15 最好，A 的敌车在暖锈地面上的分离度是三方向里偏低的）。');
W('5. 另：卡片在模拟后整体偏灰，标题尚可、描述行（「命中使敌人减速 1.5 秒」等）与次要说明很难读——同样受面板低对比 + 整体偏暗影响。');
W('');
W('通过项：玩家原图 9.59（≥4.5 ✓）、敌车原图最差 4.91（≥3.0 ✓）、HUD 正文 WAVE 原图 8.18（≥7 ✓）——A 的基础配色方向成立，问题在亮度/不透明度/预警描边的执行。');
W('');

W('## 6. 性能备注（短测，RTX 4060，2560×1600，fixed 冻结场景）', '');
W('固定场景：wave7 / ff=240（探针）/ qlt=2 / gl=1 / yaw=0 / zoom=1.4 / seed=43；预热 2s、采样 8s；240Hz vsync 封顶。命令见 §7。', '');
W('| 版本/方向 | avg FPS | avg ms | 1% low FPS | p99 ms | max ms | work 均 ms | calls/帧 | tris/帧 | 在场敌人(队列) |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---|');
for (const r of perfRows) W(`| ${r.key === 'v42' ? 'v42 参考 (yaw0)' : r.key + (r.art && r.art !== '(none)' ? ' (art=' + r.art + ')' : '')} | ${f(r.avgFps)} | ${f(r.avgFrameMs, 3)} | ${f(r.onePctLowFps, 1)} | ${f(r.p99Ms, 2)} | ${f(r.maxMs, 2)} | ${f(r.workMeanMs, 2)} | ${f(r.callsMean, 0)} | ${f(r.trianglesMean, 0)} | ${r.scene ? r.scene.enemies + '(' + r.scene.spawnQ + ')' : '-'} |`);
W('');
W('说明：三方向与 v42 均贴 240Hz 上限、1% low 约 228–231、p99 4.3ms、无 >16.7ms 帧；主线程回调 work 约 1.0–1.1ms（v42 参考 0.85ms）。短测只作量级参考，三方向调用数/三角数差异主要来自当帧在场对象（子弹/敌人）不同；完整性能基线见 `reports/v43_baseline.md`。');
W('');

W('## 7. 工具与复现命令', '');
W('```powershell');
W('# 1) 采原图（9 张：A/B/C 各 play+cards、A alerts、v42 参考 play+cards；每张独立新 profile）');
W('node tools/shots-art-v43.mjs --outdir=shots/v43_art_directions/final');
W('# 2) 并排对比 + 低亮度模拟 + 对比度测量（需要 bundled python：Pillow + numpy）');
W('& "C:\\Users\\27448\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe" tools/art-lowlight-v43.py --dir=shots/v43_art_directions/final --out-json=reports/v43_art_readability.json');
W('# 3) 性能短测（v43 三方向 + v42 参考）');
W('node tools/perf-v43.mjs --file=index.v43.html --wave=7 --ff=240 --qlt=2 --yaw=0 --gl=1 --art=rustforge --zoom=1.4 --seed=43 --sec=8 --warm=2 --out=reports/art_perf_rustforge.json');
W('node tools/perf-v43.mjs --file=index.v42.html --wave=7 --ff=240 --qlt=2 --yaw=0 --gl=1 --sec=8 --warm=2 --out=reports/art_perf_v42.json');
W('# 4) 汇总报告 + 目录索引');
W('node tools/build-art-report-v43.mjs');
W('```');
W('');
W('- `tools/shots-art-v43.mjs`：CDP 硬件 GPU 采集，冻结 update + 停 rAF 后截图；记录 URL/GPU/视口/场景/JS 错误/ROI 投影；`--only=key` 可单拍并合并 manifest。');
W('- `tools/art-lowlight-v43.py`：并排拼图（顶栏标签）、§2.9 模拟、WCAG 对比度与 L* 统计。');
W('- `tools/perf-v43.mjs`：新增 `--art=<dir>`、`--zoom=<n>` 参数（URL 参数同名透传），fixed 模式探针 ff + 冻结；用法见 `reports/v43_baseline.md` §8。');
W('- 已知限制：只测 qlt=2 高画质、单一 wave7/ff240 场景；未测低档（无 bloom）、未做手机真机与 5 人盲评；截图级对比度受 bloom/抗锯齿/半透明面板影响，与 token 理论值不同。');
W('');

fs.writeFileSync(R('reports/v43_art_directions.md'), L.join('\n') + '\n', 'utf8');

/* ---------- final/index.md ---------- */
const I = [];
I.push('# shots/v43_art_directions/final — P1a 三方向正式对比图与低亮度模拟', '');
I.push(`- 生成：${doc.generatedAt}；采集工具：\`tools/shots-art-v43.mjs\`、\`tools/art-lowlight-v43.py\`、\`tools/build-art-report-v43.mjs\``);
I.push(`- 固定参数：\`${Object.entries(man.fixedParams).map(([k, v]) => k + '=' + v).join('&')}&art=<rustforge|gilded|forged>\`；视口 ${man.viewport.width}×${man.viewport.height} DPR=${man.viewport.dpr}；GPU：\`${man.shots[0].gpu.renderer}\``);
I.push('- 所有原图 2560×1600，JS 报错 0；v42 参考为「同参数近似机位」（v42 无 zoom/seed/art，探针注入 mulberry32(43)，地图/敌位与 v43 不同）。');
I.push('- 结论与读数见 [reports/v43_art_directions.md](../../../reports/v43_art_directions.md)、[reports/v43_art_directions.json](../../../reports/v43_art_directions.json)、[reports/v43_art_readability.json](../../../reports/v43_art_readability.json)。');
I.push('');
I.push('| 文件 | 类型 | 尺寸 | 说明 |', '|---|---|---|---|');
for (const x of files) I.push(`| [${x.file}](${x.file}) | ${x.kind} | ${x.width ? x.width + '×' + x.height : '-'} | ${String(x.note || '').replace(/\|/g, '\\|')} |`);
I.push('');
fs.writeFileSync(R(DIR + '/index.md'), I.join('\n') + '\n', 'utf8');
console.log('wrote reports/v43_art_directions.json, reports/v43_art_directions.md, ' + DIR + '/index.md');
console.log('A verdict: ' + (verdict.criteria.every((c) => c.pass) ? 'PASS' : 'FAIL (' + verdict.criteria.filter((c) => !c.pass).length + ' items failed)'));
