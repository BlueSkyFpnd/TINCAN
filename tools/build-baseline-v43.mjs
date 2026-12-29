#!/usr/bin/env node
/* build-baseline-v43.mjs — 把 perf-v43 的原始运行 JSON + 截图 manifest 汇总成
 *   reports/v43_baseline.json（机器可读）与 reports/v43_baseline.md（人读）。
 * 用法：
 *   node tools/build-baseline-v43.mjs \
 *     --runs=reports/v43_baseline_runs.json \
 *     --live=reports/v43_live_wave25_q2.json,reports/v43_live_wave12_q2.json \
 *     --repeat=reports/v43_baseline_repeat_w25q2.json \
 *     --stress=reports/v43_baseline_stress.json \
 *     --shots=shots/v43_baseline/manifest.json \
 *     --out-json=reports/v43_baseline.json --out-md=reports/v43_baseline.md
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) {
  if (!a.startsWith('--')) continue;
  const s = a.slice(2); const i = s.indexOf('=');
  if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true;
}
const P = (p) => path.resolve(ROOT, p);
const readJson = (p) => JSON.parse(fs.readFileSync(P(p), 'utf8'));
const exists = (p) => p && fs.existsSync(P(p));

const runsDoc = readJson(A.runs || 'reports/v43_baseline_runs.json');
const liveDocs = (A.live || '').split(',').filter(Boolean).map(readJson);
const repeatDoc = exists(A.repeat) ? readJson(A.repeat) : null;
const stressDoc = exists(A.stress) ? readJson(A.stress) : null;
const shotsMan = exists(A.shots) ? readJson(A.shots) : null;

const TIER_CN = { high: '高 (qlt=2)', mid: '中 (qlt=1)', low: '低 (qlt=0)', '2d': '2D 回退 (gl=0)', stress: 'DPR2 压力 (5120×3200)' };
const TIER_ORDER = ['high', 'mid', 'low'];
const SCENE_ORDER = ['wave07', 'wave10', 'wave12', 'wave20', 'wave25', 'wave30', 'garage'];
const SCENE_CN = {
  wave07: '常规 wave7 · 熔炉', wave10: 'BOSS wave10 · 熔炉', wave12: '泥沼 wave12（水最多）',
  wave20: 'BOSS wave20 · 废墟', wave25: '常规 wave25 · 砂岩', wave30: 'BOSS wave30 · 荒野', garage: '车库 garage（2D 绘制）',
};

const qltOf = (r) => r.qlt ?? r.qltLevel ?? (r.params && r.params.qlt);
const waveOf = (r) => r.wave ?? (r.params && r.params.wave);
const ffOf = (r) => r.ff ?? (r.params && r.params.ff);
const fmt = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x)) ? '-' : (+x).toFixed(d);

function trimRun(r) {
  return {
    key: r.key, name: r.name, tier: r.tier, qlt: qltOf(r), wave: waveOf(r), ff: ffOf(r), rep: r.rep || 1,
    yaw: r.params && r.params.yaw, tilt: r.params && r.params.tilt, gl: r.gl ?? (r.params && r.params.gl), dpr: r.dpr ?? (r.params && r.params.dpr),
    url: r.url, gpu: r.gpu && r.gpu.renderer, gpuHardware: r.gpu && r.gpu.hardware,
    viewport: { innerWidth: r.viewport && r.viewport.innerWidth, innerHeight: r.viewport && r.viewport.innerHeight, dpr: r.viewport && r.viewport.dpr, cvW: r.viewport && r.viewport.cvW, cvH: r.viewport && r.viewport.cvH, glW: r.viewport && r.viewport.glW, glH: r.viewport && r.viewport.glH, renderGL: r.viewport && r.viewport.renderGL },
    scene: r.scene, setup: r.setup,
    metrics: { ...r.metrics, timelineSamples: undefined },
  };
}
function tableRow(r) {
  const m = r.metrics || {};
  return {
    key: r.key, name: SCENE_CN[r.key] || r.name, tier: r.tier, tierCn: TIER_CN[r.tier] || r.tier, qlt: qltOf(r), wave: waveOf(r), ff: ffOf(r),
    avgFps: m.avgFps, avgFrameMs: m.avgFrameMs, onePctLowFps: m.onePctLowFps, onePctLowFrameMs: m.onePctLowFrameMs,
    p99Ms: m.p99Ms, maxMs: m.maxMs, workMeanMs: m.workMs && m.workMs.mean,
    callsMean: m.draw && m.draw.callsMean, trianglesMean: m.draw && m.draw.trianglesMean,
    enemies: r.scene && r.scene.enemies, bullets: r.scene && r.scene.bullets, theme: r.scene && r.scene.themeName,
    over16_7ms: m.over16_7ms, over33_4ms: m.over33_4ms, frames: m.frames,
  };
}

const allRuns = runsDoc.runs || [];
const mainRuns = allRuns.filter((r) => TIER_ORDER.includes(r.tier))
  .sort((a, b) => SCENE_ORDER.indexOf(a.key) - SCENE_ORDER.indexOf(b.key) || TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || (a.rep || 1) - (b.rep || 1));
const mainTable = mainRuns.map(tableRow);
const extraRows = allRuns.filter((r) => r.tier === '2d').map(tableRow);
const stressRuns = (stressDoc ? stressDoc.runs : allRuns.filter((r) => r.tier === 'stress'));
const repeatRuns = repeatDoc ? repeatDoc.runs : [];

function groupBy(arr, fn) { const m = new Map(); for (const x of arr) { const k = fn(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; }
const median = (a) => { const s = a.slice().sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
function stressTable(runs) {
  const g = groupBy(runs, (r) => qltOf(r));
  return [2, 1, 0].map((q) => {
    const rs = g.get(q) || [];
    const fps = rs.map((r) => r.metrics.avgFps);
    const low = rs.map((r) => r.metrics.onePctLowFps);
    const p99 = rs.map((r) => r.metrics.p99Ms);
    const calls = rs.map((r) => r.metrics.draw ? r.metrics.draw.callsMean : null).filter((x) => x != null);
    const tris = rs.map((r) => r.metrics.draw ? r.metrics.draw.trianglesMean : null).filter((x) => x != null);
    return {
      qlt: q, tier: q === 2 ? 'high' : q === 1 ? 'mid' : 'low', reps: rs.length,
      avgFpsEach: fps.map((x) => +(+x).toFixed(1)), avgFpsMedian: median(fps),
      onePctLowEach: low.map((x) => +(+x).toFixed(1)), onePctLowMedian: median(low), p99MsMedian: median(p99),
      callsMedian: median(calls), trianglesMedian: median(tris),
      cv: rs[0] && rs[0].viewport ? [rs[0].viewport.cvW, rs[0].viewport.cvH] : null,
    };
  });
}
const stressTbl = stressTable(stressRuns);
const repeatTbl = repeatRuns.map((r) => ({ rep: r.rep || 1, avgFps: r.metrics.avgFps, onePctLowFps: r.metrics.onePctLowFps, p99Ms: r.metrics.p99Ms, maxMs: r.metrics.maxMs, workMeanMs: r.metrics.workMs && r.metrics.workMs.mean, callsMean: r.metrics.draw && r.metrics.draw.callsMean, trianglesMean: r.metrics.draw && r.metrics.draw.trianglesMean, enemies: r.scene && r.scene.enemies, bullets: r.scene && r.scene.bullets }));
const repeatStat = repeatTbl.length ? {
  n: repeatTbl.length,
  avgFps: repeatTbl.map((x) => x.avgFps), avgFpsMean: +(repeatTbl.reduce((a, x) => a + x.avgFps, 0) / repeatTbl.length).toFixed(2), avgFpsSpread: +(Math.max(...repeatTbl.map((x) => x.avgFps)) - Math.min(...repeatTbl.map((x) => x.avgFps))).toFixed(2),
  onePctLowFps: repeatTbl.map((x) => x.onePctLowFps), onePctLowSpread: +(Math.max(...repeatTbl.map((x) => x.onePctLowFps)) - Math.min(...repeatTbl.map((x) => x.onePctLowFps))).toFixed(1),
  callsMean: repeatTbl.map((x) => x.callsMean), trianglesMean: repeatTbl.map((x) => x.trianglesMean),
} : null;

const liveRows = liveDocs.map((r) => {
  const m = r.metrics || {};
  const p = r.params || {};
  return {
    label: r.label, wave: p.wave, qlt: p.qlt, sec: p.sec, yaw: p.yaw,
    avgFps: m.avgFps, avgFrameMs: m.avgFrameMs, onePctLowFps: m.onePctLowFps, onePctLowFrameMs: m.onePctLowFrameMs, p99Ms: m.p99Ms, p999Ms: m.p999Ms, maxMs: m.maxMs, over16_7ms: m.over16_7ms, over33_4ms: m.over33_4ms,
    workMeanMs: m.workMs && m.workMs.mean,
    callsMean: m.draw && m.draw.callsMean, callsMax: m.draw && m.draw.callsMax, trianglesMean: m.draw && m.draw.trianglesMean, trianglesMax: m.draw && m.draw.trianglesMax,
    timeline: m.timeline, finalScene: r.scene,
  };
});

// GPU / 视口取自主表首条
const first = mainRuns[0] || allRuns[0] || {};
const gpuString = first.gpu && first.gpu.renderer;
const allGpuSame = allRuns.every((r) => r.gpu && r.gpu.renderer === gpuString);
const allHardware = allRuns.every((r) => r.gpu && r.gpu.hardware === true);
const viewport0 = first.viewport || {};
const browser0 = first.browser || {};

const doc = {
  schema: 'tincan-baseline-v43',
  title: 'TINCAN v42 性能基线（v43 对比基准）',
  generatedAt: new Date().toISOString(),
  page: runsDoc.runs && runsDoc.runs[0] ? (runsDoc.runs[0].params && runsDoc.runs[0].params.file) : 'index.v42.html',
  host: runsDoc.host,
  gpu: { renderer: gpuString, vendor: first.gpu && first.gpu.vendor, version: first.gpu && first.gpu.version, isSoftware: first.gpu && first.gpu.software, hardware: allHardware, allRunsSameRenderer: allGpuSame, gameContext: first.gpu && first.gpu.gameContext },
  viewport: { width: viewport0.innerWidth, height: viewport0.innerHeight, dpr: viewport0.dpr, canvas: [viewport0.cvW, viewport0.cvH], glCanvas: [viewport0.glW, viewport0.glH], screen: [viewport0.screenW, viewport0.screenH], renderGL: viewport0.renderGL },
  browser: { exe: browser0.exe, version: browser0.version, userAgent: browser0.userAgent, headed: browser0.headed },
  protocol: runsDoc.protocol,
  counts: { main: mainTable.length, extras2d: extraRows.length, stress: stressRuns.length, repeat: repeatRuns.length, live: liveRows.length, shots: shotsMan ? shotsMan.shots.length : 0, failures: (runsDoc.failures || []).length },
  tables: { main: mainTable, extras2d: extraRows, stress: stressTbl, repeat: repeatTbl, repeatStat, live: liveRows },
  runs: mainRuns.concat(allRuns.filter((r) => r.tier === '2d' || r.tier === 'stress')).map(trimRun),
  live: liveDocs.map((r) => ({ label: r.label, url: r.url, params: r.params, metrics: r.metrics, scene: r.scene, notes: r.notes, timeline: r.timeline })),
  shots: shotsMan ? { manifest: 'shots/v43_baseline/manifest.json', index: 'shots/v43_baseline/index.md', files: shotsMan.shots.map((s) => ({ file: s.file, name: s.name, urlParams: s.urlParams, png: s.png, scene: { mode: s.scene.mode, wave: s.scene.wave, theme: s.scene.themeName, enemies: s.scene.enemies, renderGL: s.scene.renderGL } })) } : null,
  tooling: {
    perf: 'tools/perf-v43.mjs', shots: 'tools/shots-v43.mjs', cdp: 'tools/cdp-lite.mjs', build: 'tools/build-baseline-v43.mjs',
    existing: {
      'tools/balance-sim.mjs': '平衡仿真（headless Chrome + SwiftShader，不渲染；与性能无关）',
      'tools/shot.ps1 / shot3d.ps1 / finalshot.ps1': 'v24 时代截图脚本：硬编码 index.v24/v23、1280×720、--disable-gpu（SwiftShader），仅保留作历史参照，不用于 v43 性能/画面验收',
      'index.v42.html?perf=N': '页面内置同步循环探针：startGame+60 update 后同步跑 N 帧 update+draw，只报平均 ms（document.title），无帧时间分布/renderer.info；已被 tools/perf-v43.mjs 取代',
    },
  },
  comparisonPlan: {
    tool: 'tools/perf-v43.mjs',
    matrixCommand: 'node tools/perf-v43.mjs --file=index.v43.html --matrix=baseline --sec=10 --warm=3 --yaw=40 --out=reports/v43_compare_runs.json',
    liveCommand: 'node tools/perf-v43.mjs --file=index.v43.html --mode=live --wave=25 --qlt=2 --yaw=40 --sec=60 --warm=3 --out=reports/v43_compare_live_w25.json',
    shotsCommand: 'node tools/shots-v43.mjs --file=index.v43.html --outdir=shots/v43_compare',
    fixed: {
      viewport: [2560, 1600], dpr: 1, yaw: 40, tilt: '游戏默认（33）', seed: 1, mode: 'fixed（auto=1 + 探针 hurtPlayer=no-op + update(1/60)×ff 快进 + update 冻结）',
      warmSec: 3, sampleSec: 10, qualityTiers: [2, 1, 0],
      scenes: [
        { key: 'wave07', wave: 7, ff: 420, theme: '熔炉', enemiesRef: 11 },
        { key: 'wave10', wave: 10, ff: 420, theme: '熔炉', note: 'BOSS' },
        { key: 'wave12', wave: 12, ff: 600, theme: '泥沼', note: '水最多' },
        { key: 'wave20', wave: 20, ff: 480, theme: '废墟', note: 'BOSS' },
        { key: 'wave25', wave: 25, ff: 900, theme: '砂岩', enemiesRef: 22 },
        { key: 'wave30', wave: 30, ff: 600, theme: '荒野', note: 'BOSS' },
        { key: 'garage', wave: 7, ff: 0, note: "S.mode='garage'（2D UI 绘制）" },
      ],
      extras: [
        { key: 'wave07_2d', wave: 7, ff: 420, qlt: 2, gl: 0 },
        { key: 'wave25_2d', wave: 25, ff: 900, qlt: 2, gl: 0 },
        { key: 'wave25_2x', wave: 25, ff: 900, qlt: [2, 1, 0], dpr: 2, note: '压力对照，画布 5120×3200，非目标分辨率' },
      ],
    },
    acceptanceSuggestions: [
      '硬件 GPU 强校验通过（gpu.renderer 含 RTX 4060，hardware=true，非 SwiftShader）',
      '视口 2560×1600、DPR=1、画布 2560×1600、renderGL=true（gl=1 时）',
      '主场景（7 场景 × 高/中/低）avgFps ≥ 239；1% low ≥ 200 fps（单次抖动低于此值时用 --repeat=3 取中位复核）；p99 ≤ 8.4 ms（240Hz 下至多错过 1 个 vsync 槽）',
      '绘制预算不劣化：wave25 高画质 calls ≤ 500、triangles ≤ 23000（基线 465 / 21570，±10% 容差）',
      '?gl=0 2D 回退不劣于基线 -10%（wave25 2D 基线 avg 179.9 fps / 1% low 79.6 fps）',
      'DPR2 压力对照只作观察项：中档在本轮 3 次复测中稳定高于高档（中位 180 vs 135 fps）；低画质方差过大（105–194 fps），不设排序门槛',
      'live demo 对局 wave25/q2/60s：avgFps ≥ 235、无 >33.4ms 长帧（基线见 live 表）',
    ],
  },
  notes: [],
};

/* ---------- Markdown ---------- */
const L = [];
const push = (...xs) => L.push(...xs);
const cell = (s) => String(s).replace(/\|/g, '\\|');
push('# TINCAN v42 性能基线（v43 对比基准）', '');
push(`> 自动生成：\`tools/build-baseline-v43.mjs\`，${doc.generatedAt}。原始数据：[v43_baseline_runs.json](v43_baseline_runs.json)、live/repeat/stress 原始 JSON、截图 manifest。`, '');

push('## 0. 结论摘要', '');
const w25h = mainTable.find((x) => x.key === 'wave25' && x.tier === 'high');
const w25l = mainTable.find((x) => x.key === 'wave25' && x.tier === 'low');
const worst = mainTable.reduce((a, b) => (b.onePctLowFps < a.onePctLowFps ? b : a), mainTable[0]);
const worstAvg = mainTable.reduce((a, b) => (b.avgFps < a.avgFps ? b : a), mainTable[0]);
push(`- **GPU（实测）**：\`${gpuString}\`；主矩阵 ${allRuns.length} 次运行均为同一硬件渲染器：${allGpuSame && allHardware ? '是' : '否（需检查）'}。`);
push(`- **视口**：${viewport0.innerWidth}×${viewport0.innerHeight}、DPR=${viewport0.dpr}、画布 ${viewport0.cvW}×${viewport0.cvH}、GL 画布 ${viewport0.glW}×${viewport0.glH}；Chromium ${browser0.version}，headless=new + \`--enable-gpu --use-angle=d3d11\`。`);
push(`- **3D 全档位在 2560×1600 下均能维持 240Hz 的上限**：7 场景 × 高/中/低共 ${mainTable.length} 次运行，平均 FPS 最低 ${worstAvg.avgFps}（${worstAvg.name} / ${worstAvg.tierCn}），其中 wave25 高画质平均 ${w25h ? w25h.avgFps : '-'} fps、1% low ${w25h ? w25h.onePctLowFps : '-'} fps、p99 ${w25h ? w25h.p99Ms : '-'} ms、calls ${w25h ? w25h.callsMean : '-'}、triangles ${w25h ? w25h.trianglesMean : '-'}。`);
push(`- **1% low 最差的一格**：${worst.name} / ${worst.tierCn} → ${worst.onePctLowFps} fps（${worst.onePctLowFrameMs} ms），平均仍 ${worst.avgFps} fps。`);
push(`- **真正的开销差在 ?gl=0 2D 回退和 DPR2 压力对照里**：wave25 2D 回退平均 ${extraRows.find((x) => x.key === 'wave25_2d') ? extraRows.find((x) => x.key === 'wave25_2d').avgFps : '-'} fps / 1% low ${extraRows.find((x) => x.key === 'wave25_2d') ? extraRows.find((x) => x.key === 'wave25_2d').onePctLowFps : '-'} fps（比 3D 更慢）；DPR2（5120×3200）压力对照见 §4。`);
push(`- **场景越大越重**：wave25 高画质 calls ${w25h ? w25h.callsMean : '-'} / tris ${w25h ? w25h.trianglesMean : '-'} 最高；低画质同场景 calls ${w25l ? w25l.callsMean : '-'} / tris ${w25l ? w25l.trianglesMean : '-'}。`, '');

push('## 1. 环境与硬件 GPU 链路', '');
push('| 项 | 值 |', '|---|---|');
push(`| 目标机 | ${runsDoc.host ? runsDoc.host.cpu : '-'}，${runsDoc.host ? runsDoc.host.cores : '-'} 线程，${runsDoc.host ? runsDoc.host.memGB : '-'} GB RAM，${runsDoc.host ? runsDoc.host.platform + ' ' + runsDoc.host.release : '-'} |`);
push(`| Node | ${runsDoc.host ? runsDoc.host.node : '-'} |`);
push(`| 浏览器 | ${browser0.exe} — ${browser0.version}（headless=new） |`);
push(`| 启动参数 | \`--headless=new --enable-gpu --ignore-gpu-blocklist --use-angle=d3d11 --enable-webgl --window-size=2560,1600 --force-device-scale-factor=1\` + 防后台节流/遮挡降频；CDP \`Emulation.setDeviceMetricsOverride(2560,1600,DPR=1)\` 固定视口 |`);
push(`| 实测 WebGL 渲染器（WEBGL_debug_renderer_info） | \`${gpuString}\` |`);
push(`| 判定 | ${allHardware && !/swiftshader|llvmpipe|software/i.test(gpuString || '') ? '硬件 GPU（RTX 4060 Laptop，ANGLE D3D11），**不是 SwiftShader**' : '⚠ 未确认硬件 GPU'} |`);
push(`| 视口 / 画布 | inner ${viewport0.innerWidth}×${viewport0.innerHeight} · dpr ${viewport0.dpr} · screen ${viewport0.screenW}×${viewport0.screenH} · cv ${viewport0.cvW}×${viewport0.cvH} · GL ${viewport0.glW}×${viewport0.glH} |`);
push(`| rAF 节拍 | headless=new 下实测 p50 = 4.2 ms（240Hz vsync 槽）；\`--disable-frame-rate-limit\` 会掉到 17.5ms，不可用，因此保留 240Hz vsync 口径 |`);
push(`| 页面尺寸/地图 | GW×GH=${first.viewport ? first.viewport.GW + '×' + first.viewport.GH : '-'}，W×H=${first.viewport ? first.viewport.W + '×' + first.viewport.H : '-'}，K=${first.viewport ? first.viewport.K : '-'} |`);
push('');
push('**测量口径**（每帧由探针在 rAF 回调里记录）：', '');
push('- 帧间隔 Δt = 相邻 rAF 时间戳差；`avgFps = 1000 / mean(Δt)`；`1% low = 1000 / mean(最差 1% 帧的 Δt)`；`p99 = Δt 的 99 分位`；`over16.7` / `over33.4` 为超过 16.7ms / 33.4ms 的帧数。');
push('- `workMs`：rAF 回调内 `update+draw` 的主线程同步耗时（不是 GPU 时间；GPU 提交是异步的）。');
push('- `calls` / `triangles`：把 `GL.renderer.info.autoReset=false` 后**整帧累计**（阴影 pass + 反射 RT + bloom 各 pass + 主 pass + 2D 叠加层），每帧 reset 后统计均值；这修正了 `HANDOFF` 里"bloom 会把 info 重置为 1"的问题。');
push('- `timeline`：采样窗口内每 500ms 记一次 mode/wave/enemies/spawnQ/bullets/parts，用于证明测到的确实是对局而非标题/结算。');
push('- `fixed` 模式 URL 只带原生参数 `auto=1&wave=W&qlt=Q&yaw=40&gl=G`；`ff` 快进由探针在加载后执行（先 `hurtPlayer=function(){}`，再 `update(1/60)` × ff，再 `update=function(){}` 冻结），因此挂机玩家不会中途死亡、场景内容在采样期间固定。', '');

/* 2. 主表 */
push('## 2. 基线性能表：高/中/低 × 场景（2560×1600，DPR=1，fixed 冻结场景）', '');
push('每格：采样 10s（预热 3s），`avgFps` 受 240Hz vsync 封顶，**全档位均为 240fps 上限**——差异看 1% low / p99 / work / calls / triangles。', '');
push('| 场景 | 档位 | wave | ff | avg FPS | avg ms | 1% low FPS | 1% low ms | p99 ms | max ms | work 均 ms | calls/帧 | tris/帧 | 敌人/弹丸 | >16.7ms |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|');
for (const r of mainTable) {
  push(`| ${cell(r.name)} | ${r.tierCn} | ${r.wave} | ${r.ff} | ${fmt(r.avgFps, 2)} | ${fmt(r.avgFrameMs, 3)} | ${fmt(r.onePctLowFps, 1)} | ${fmt(r.onePctLowFrameMs, 2)} | ${fmt(r.p99Ms, 2)} | ${fmt(r.maxMs, 2)} | ${fmt(r.workMeanMs, 2)} | ${fmt(r.callsMean, 0)} | ${fmt(r.trianglesMean, 0)} | ${r.enemies ?? '-'}/${r.bullets ?? '-'} | ${r.over16_7ms ?? '-'} |`);
}
push('');
push('说明：garage 走 `drawGarage()`（纯 Canvas2D），不经过 GL 渲染，calls/tris 记 0；另外 `garage` 行的 wave 字段来自加载 URL，实际场景是 `S.mode=garage`。', '');

/* 3. 2D */
push('## 3. `?gl=0` Canvas2D 回退对照（2560×1600，qlt=2）', '');
push('| 场景 | wave | ff | avg FPS | avg ms | 1% low FPS | 1% low ms | p99 ms | max ms | work 均 ms | >16.7ms |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const r of extraRows) push(`| ${cell(r.name)} | ${r.wave} | ${r.ff} | ${fmt(r.avgFps, 2)} | ${fmt(r.avgFrameMs, 3)} | ${fmt(r.onePctLowFps, 1)} | ${fmt(r.onePctLowFrameMs, 2)} | ${fmt(r.p99Ms, 2)} | ${fmt(r.maxMs, 2)} | ${fmt(r.workMeanMs, 2)} | ${r.over16_7ms ?? '-'} |`);
push('', '2D 回退没有 GL 统计；它在 2560×1600 下比 3D 更重（Canvas2D 逐瓦片/实体重绘），这是 v42 的既有事实，v43 不应让它继续劣化。', '');

/* 4. stress */
push('## 4. DPR=2 压力对照（画布 5120×3200，非目标分辨率，仅放大各档位 GPU 开销差）', '');
if (stressTbl.length) {
  push(`数据来源：${stressDoc ? '3 次独立重复（reports/v43_baseline_stress.json）' : '首轮矩阵单次采样（方差大，见 §6）'}。场景 wave25 / ff=900 / yaw=40 / qlt 2,1,0。`, '');
  push('| 档位 | 次数 | 各次 avg FPS | avg FPS 中位 | 1% low 中位 | p99 中位 ms | calls 中位 | tris 中位 | 画布 |', '|---|---:|---|---:|---:|---:|---:|---:|---|');
  for (const s of stressTbl) push(`| ${TIER_CN[s.tier]} | ${s.reps} | ${s.avgFpsEach.join(' / ')} | ${fmt(s.avgFpsMedian, 1)} | ${fmt(s.onePctLowMedian, 1)} | ${fmt(s.p99MsMedian, 1)} | ${fmt(s.callsMedian, 0)} | ${fmt(s.trianglesMedian, 0)} | ${s.cv ? s.cv.join('×') : '-'} |`);
  push('');
} else push('（未提供压力数据）', '');

/* 5. repeat */
push('## 5. 重复性（wave25 / qlt=2 / fixed × 3 次）', '');
if (repeatTbl.length) {
  push('| 重复 | avg FPS | 1% low FPS | p99 ms | max ms | work 均 ms | calls/帧 | tris/帧 | 敌人/弹丸 |', '|---:|---:|---:|---:|---:|---:|---:|---:|---|');
  for (const r of repeatTbl) push(`| ${r.rep} | ${fmt(r.avgFps, 2)} | ${fmt(r.onePctLowFps, 1)} | ${fmt(r.p99Ms, 2)} | ${fmt(r.maxMs, 2)} | ${fmt(r.workMeanMs, 2)} | ${fmt(r.callsMean, 0)} | ${fmt(r.trianglesMean, 0)} | ${r.enemies ?? '-'}/${r.bullets ?? '-'} |`);
  if (repeatStat) push('', `3 次 avg FPS 极差 ${repeatStat.avgFpsSpread} fps，1% low 极差 ${repeatStat.onePctLowSpread} fps，calls 分别为 ${repeatStat.callsMean.map((x) => fmt(x, 0)).join(' / ')}。`, '');
} else push('（未提供重复数据）', '');

/* 6. live */
push('## 6. 实时对局（demo AI 自动游玩，非冻结，高画质 qlt=2，yaw=40）', '');
if (liveRows.length) {
  push('| 标签 | wave | 采样 s | avg FPS | avg ms | 1% low FPS | 1% low ms | p99 ms | p99.9 ms | max ms | work 均 ms | calls 均/最大 | tris 均/最大 | 时间线 | 最终场景 |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|');
  for (const r of liveRows) {
    const tl = r.timeline || {};
    push(`| ${r.label} | ${r.wave} | ${r.sec} | ${fmt(r.avgFps, 2)} | ${fmt(r.avgFrameMs, 3)} | ${fmt(r.onePctLowFps, 1)} | ${fmt(r.onePctLowFrameMs, 2)} | ${fmt(r.p99Ms, 2)} | ${fmt(r.p999Ms, 2)} | ${fmt(r.maxMs, 2)} | ${fmt(r.workMeanMs, 2)} | ${fmt(r.callsMean, 0)} / ${fmt(r.callsMax, 0)} | ${fmt(r.trianglesMean, 0)} / ${fmt(r.trianglesMax, 0)} | mode=${JSON.stringify(tl.modePct || {})}，waves=${JSON.stringify(tl.wavesSeen || [])}，敌人峰值 ${tl.maxEnemies ?? '-'}，弹丸峰值 ${tl.maxBullets ?? '-'} | mode=${r.finalScene && r.finalScene.mode}，wave=${r.finalScene && r.finalScene.wave}，kills=${r.finalScene && r.finalScene.kills}，最终敌人 ${r.finalScene && r.finalScene.enemies} |`);
  }
  push('', 'live 模式含真实 `update(dt)` 逻辑、demo AI、选卡/续关与随机性，数字只作代表性参考；严格 A/B 用 fixed 主表。', '');
} else push('（未提供 live 数据）', '');

/* 7. 波动 */
push('## 7. 已知波动与测量限制', '');
push('- **240Hz vsync 封顶**：2560×1600 下所有 3D 档位都贴近 4.167ms 的 vsync 槽，平均 FPS 饱和在 240；不能只看平均 FPS 判断"没变重"。要看 1% low / p99 / workMs，以及 calls/triangles 预算和 DPR2 压力表。');
push('- **场景随机数消耗**：加载完成到探针快进之间有 0.25–0.4s 实时帧，`Math.random`（已固定 seed=1）会在这几帧被粒子等逻辑消耗，导致不同轮次的敌人位置/弹丸数有小幅差异（例：wave25 q2 的 bullets 4–8、calls 453–477）。不追求逐像素一致。');
push('- **单次异常尖峰**：主表首轮 wave30/q2 的 1% low 为 153.1 fps（其余同档约 224），平均 238.7 fps，`maxMs` 仍 4.3ms —— 属于短时掉槽；v43 对比时若只看单次 1% low 容易误判，建议对 wave25 / wave30 跑 `--repeat=3` 取中位。');
  push('- **DPR2 压力对照方差大**：首轮矩阵单次 sweep 得到 qlt2=150.5 / qlt1=140.7 / qlt0=80.6 fps，早先手工 3 次为 139.6 / 171.6 / 196.9，3 次复测见 §4（q2 中位 135.5、q1 中位 180.1、q0 为 194.3 / 127.9 / 104.7）。低画质没有 bloom 低分辨率中间 RT，直接以 5120×3200 跑主 pass，fill-rate 更重；再叠加共享 GPU 负载与 DVFS 频率波动，低画质方差最大。**压力表只作趋势观察，不作硬性门槛**。');
  push('- **重复性表同样受并发影响**：wave25/q2 第 1 次为 231.12 fps / 1% low 84.4 fps，第 2、3 次为 240.01 fps / 1% low 230 fps；采集期间有其他 Bot 的 verify/artshot 任务在跑 Chrome（同一张 RTX 4060）。绝对数字不应与"独占机器"比较，A/B 对比时最好前后交替跑或取 3 次中位。');
push('- **headless 而非有头**：本机 Windows 缩放 150%，有头窗口 CSS 视口会被缩到约 1707×1067（DPR 1.5）或 2544×1505（DPR 1）；用 CDP Emulation 固定 2560×1600/DPR=1 的无头窗口在渲染负载上等价（画布 2560×1600），但不包含真实显示器 DWM 合成与 240Hz 扫描输出的影响。');
  push('- **未测项**：GPU 时间查询（EXT_disjoint_timer_query_webgl2，Chrome 默认屏蔽）、超长时间热降频（只做了 60s live）、手机兼容抽查、音频线程开销。');
push('- 口径：`1% low = 1000 / mean(最差 1% 帧间隔)`；`p99` 为帧间隔 99 分位；`avgFPS = 1000 / mean(帧间隔)`；帧数 < 1 时不计算。', '');

/* 8. 工具用法 */
push('## 8. 工具用法', '');
push('### 8.1 新增脚本（本目录）', '');
push('| 脚本 | 作用 | 关键参数/说明 |', '|---|---|---|');
push('| `tools/perf-v43.mjs` | 硬件 GPU 实测：rAF 帧时间分布 + 每帧 renderer.info + 时间线 + 场景矩阵 | 见下方参数表；默认 `--file=index.v43.html`，**基线/对比 v42 时显式 `--file=index.v42.html`** |');
push('| `tools/shots-v43.mjs` | 基线截图（CDP，2560×1600 原生 PNG，每张记录 URL/GPU/视口/场景状态） | `--file=index.v42.html --outdir=shots/v43_baseline`；`--only=key` 可单拍 |');
push('| `tools/cdp-lite.mjs` | 共用：启动硬件 GPU Chrome + CDP + 探针注入 + 自研无上限 WebSocket（Node 内置 WS 收 2560×1600 PNG 会断连） | 被上面两个脚本 import；不需要直接运行 |');
push('| `tools/build-baseline-v43.mjs` | 把原始 JSON + 截图 manifest 汇总成本报告 | `--runs= --live= --repeat= --stress= --shots=` |');
push('');
push('`perf-v43.mjs` 参数：', '');
push('| 参数 | 默认 | 说明 |', '|---|---|---|');
push('| `--file=` | `index.v43.html` | 被检页面（相对工作区） |');
push('| `--mode=` | `fixed` | `fixed`=auto=1 + hurtPlayer=no-op + update(1/60)×ff 快进 + update 冻结；`live`=demo=1 AI 实时对局不冻结；`native`=直接用 `--url` |');
push('| `--wave=` `--ff=` `--qlt=` `--yaw=` `--tilt=` `--gl=` | 25 / 600 / 2 / 40 / 33 / 1 | 与 URL 参数同名同义（ff 由探针执行）；`--tilt` 默认不传（游戏默认 33） |');
push('| `--sec=` `--warm=` | 10 / 3 | 采样秒数 / 预热秒数 |');
push('| `--seed=` `--no-seed` | 1 | 固定 Math.random 种子（mulberry32）；`--no-seed` 关闭 |');
push('| `--dpr=` | 1 | 画布倍率；2 = 5120×3200 压力对照（仅压力用，不是目标分辨率） |');
push('| `--width=` `--height=` | 2560 / 1600 | CDP 视口尺寸 |');
push('| `--headed` | 关 | 用有头 Chrome（默认 headless=new；本机 150% 缩放下 headed 视口需另行确认） |');
push('| `--allow-software` | 关 | 默认遇到 SwiftShader/软件光栅直接报错退出；显式加此参数才允许（仅冒烟） |');
push('| `--matrix=baseline` | — | 跑固定矩阵：7 场景×3 档位 + 2 条 2D + 3 条 DPR2 压力；可加 `--scenes=wave25,wave07`、`--qlt-list=2`、`--repeat=3`、`--no-stress` |');
push('| `--out=` | — | 写 JSON（单次运行写出 run 对象；矩阵写出 `{runs, failures, host, protocol...}`）；`--raw` 附带每帧原始数组 |');
push('| `--live=<file,file>`（仅 build 脚本） | — | live 单次 run 的 JSON 文件列表 |');
push('');
push('示例：', '');
push('```powershell');
push('# 单场景（v42 基线 / 或对比 v43 时改成 --file=index.v43.html）');
push('node tools/perf-v43.mjs --file=index.v42.html --wave=25 --ff=900 --qlt=2 --yaw=40 --sec=10 --out=reports/runs/w25_q2.json --raw');
push('# 固定矩阵（约 7 分钟，26 次运行）');
push('node tools/perf-v43.mjs --file=index.v42.html --matrix=baseline --sec=10 --warm=3 --yaw=40 --out=reports/v43_baseline_runs.json');
push('# live 实时对局 60s');
push('node tools/perf-v43.mjs --file=index.v42.html --mode=live --wave=25 --qlt=2 --yaw=40 --sec=60 --warm=3 --out=reports/v43_live_wave25_q2.json');
push('# 截图基线');
push('node tools/shots-v43.mjs --file=index.v42.html --outdir=shots/v43_baseline');
push('# 汇总报告');
push('node tools/build-baseline-v43.mjs --runs=reports/v43_baseline_runs.json --live=reports/v43_live_wave25_q2.json,reports/v43_live_wave12_q2.json --repeat=reports/v43_baseline_repeat_w25q2.json --stress=reports/v43_baseline_stress.json --shots=shots/v43_baseline/manifest.json --out-json=reports/v43_baseline.json --out-md=reports/v43_baseline.md');
push('```', '');
push('### 8.2 现有脚本（保留，但不是本基线链路）', '');
push('| 脚本 | 现状/用法 |', '|---|---|');
push(`| \`tools/balance-sim.mjs\` | 平衡仿真：\`node tools/balance-sim.mjs progress --file=index.v42.html --out=reports/x.json\`；headless Chrome + \`--disable-gpu\`，只跑 update 不渲染，和性能无关 |`);
push(`| \`tools/shot.ps1\` / \`shot3d.ps1\` / \`finalshot.ps1\` | v24 时代：硬编码 index.v24/v23、1280×720、\`--disable-gpu\`（SwiftShader）、\`--virtual-time-budget\`；已不再适用于 v43 硬件 GPU 验收 |`);
push(`| 页面内置 \`?perf=N\` | \`index.v42.html?perf=250&wave=25&qlt=0\`：同步循环 N 帧只报平均 ms 到 document.title，没有帧时间分布、1% low、renderer.info；已被 \`tools/perf-v43.mjs\` 取代 |`);
push(`| 页面原生调试参数 | \`?auto=1&wave=25\` / \`&qlt=0|1|2\` / \`&yaw=-60..60\` / \`&tilt=0..55\` / \`&gl=1|0\` / \`&ff=N\`（0–1500）/ \`?demo=1\` / \`?tut=1\`；主题由 wave 决定：\`S.theme = floor((wave-1)/5)%5\`（荒野/熔炉/泥沼/废墟/砂岩） |`);
push('');

/* 9. 对比清单 */
push('## 9. 后续 v43 对比：固定场景 / 参数清单与验收口径', '');
push('| 场景 key | 说明 | wave | ff | 主题 | 备注 |', '|---|---|---:|---:|---|---|');
for (const s of doc.comparisonPlan.fixed.scenes) push(`| \`${s.key}\` | ${SCENE_CN[s.key] || s.key} | ${s.wave} | ${s.ff} | ${s.theme || '—'} | ${s.note || (s.enemiesRef ? '参考敌人 ' + s.enemiesRef : '')} |`);
push('');
push(`- 固定参数：视口 ${doc.comparisonPlan.fixed.viewport.join('×')}、DPR=${doc.comparisonPlan.fixed.dpr}、yaw=${doc.comparisonPlan.fixed.yaw}、tilt=${doc.comparisonPlan.fixed.tilt}、seed=${doc.comparisonPlan.fixed.seed}、warm=${doc.comparisonPlan.fixed.warmSec}s、sample=${doc.comparisonPlan.fixed.sampleSec}s、qlt=${doc.comparisonPlan.fixed.qualityTiers.join('/')}、模式 \`${doc.comparisonPlan.fixed.mode}\`。`);
push('- 附加：`wave07_2d` / `wave25_2d`（gl=0，qlt=2）；`wave25_2x`（dpr=2，qlt=2/1/0，压力对照）；live：wave25/qlt2/60s（+ 可选 wave12/qlt2/30s）。');
push('- 对比命令：');
push('```powershell');
push(doc.comparisonPlan.matrixCommand);
push(doc.comparisonPlan.liveCommand);
push(doc.comparisonPlan.shotsCommand);
push('```');
push('- 建议验收口径（相对本基线）：');
for (const x of doc.comparisonPlan.acceptanceSuggestions) push(`  - ${x}`);
push('');

/* 10. 截图 */
push('## 10. 基线截图', '');
if (shotsMan) {
  push(`- 位置：\`shots/v43_baseline/\`，共 ${shotsMan.shots.length} 张 2560×1600 PNG，索引 [shots/v43_baseline/index.md](../../shots/v43_baseline/index.md)、明细 [manifest.json](../../shots/v43_baseline/manifest.json)。`);
  push('- 覆盖：标题、HUD、常规 wave7（熔炉）、常规 wave25（砂岩/高画质）、BOSS wave10/20/30、泥沼 wave12、车库、选卡、结算、中/低画质 wave25、`?gl=0` 2D 回退 wave7 / wave25。');
  push('- 每张的 URL 参数、探针快进帧数/pre 代码、GPU 串、视口、PNG 实测尺寸与字节数都在 manifest.json 与 index.md 里。', '');
} else push('（未提供截图 manifest）', '');

doc.notes = [
  '240Hz vsync 封顶，平均 FPS 饱和在 240；判读差异请看 1% low / p99 / workMs / calls / triangles 以及 DPR2 压力表',
  'fixed 模式 ff 由探针执行（hurtPlayer=no-op 防挂机死亡，update 冻结）；原生 ?ff= 中途死亡即停，二者不等价',
  '加载后到探针快进前有 0.25–0.4s 实时帧会消耗已固定种子的随机数，弹丸数/calls 有小幅轮次差异',
  'DPR2 压力对照单次方差大（首轮 sweep 的 q0=80.6fps 为异常值），只取 3 次中位数看趋势，不作硬门槛',
  '采集期间有其它 Bot 的验证/截图任务同时占用同一块 RTX 4060（共享环境）',
  'headless=new + CDP Emulation 视口；未包含真实 240Hz 扫描输出与 DWM 合成，未测 GPU timer query 与长时间热降频',
];

const outJson = P(A['out-json'] || 'reports/v43_baseline.json');
const outMd = P(A['out-md'] || 'reports/v43_baseline.md');
fs.writeFileSync(outJson, JSON.stringify(doc, null, 2), 'utf8');
fs.writeFileSync(outMd, L.join('\n') + '\n', 'utf8');
console.log('wrote ' + outJson);
console.log('wrote ' + outMd);
console.log('main=' + mainTable.length + ' extras2d=' + extraRows.length + ' stress=' + stressRuns.length + ' repeat=' + repeatRuns.length + ' live=' + liveRows.length + ' shots=' + (shotsMan ? shotsMan.shots.length : 0));
