# TINCAN v49.2.0 性能摘要（PERF SUMMARY）

> 日期：2027-01-02 ｜ 版本：**v49.2.0（已发布 2027-01-02，GitHub 上线；发布提交 `4d5a3ab`；仅 GitHub，itch 未动）** ｜ 被测入口：`v491/release/index.html`（= 已发布 `github-publish/index.html`，**1,199,241 B**，SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`，64 模块 / scriptBytes 1,197,679 / 19,430 行）
> **状态：已采样 —— 1 轮 60 s**（日志 `v492/perf/perf-a.log`、原始 `v492/perf/raw/v49.2-final-a-r1.{raw,summary}.json` + `.cpuprofile`）；结论：与 v49.1.0 官方两轮基线持平、无明显回归。发布类字段已回填（发布提交 `4d5a3ab`；`dist/TINCAN-v49.2.0.zip` 1,355,170 B / `89B3EFE8…FA65`；GitHub Release `v49.2.0` Latest published 2027-01-01T17:45:37Z；详见 `docs/project/RELEASE_RECORD_v49.2.0.md`）。
> 说明：v49.2.0 只「补齐 / 打磨」GL 观感并修复视觉随机流，不改玩法逻辑、AI、波次、卡牌与 2D 回退视觉；性能关注点为 A 新增的 5 个 Mesh（4 `boardRim` + 1 `underMesh`）、3 张程序化贴图（512² `underMat` / 256² `baseMat` tile）与 `scene.fog` 对帧时 / draw call / tris 的影响，以及 C 让相机收尾 / `refreshView` / `rebuildFilters` / `buildFloorCells` 不再消耗 `grnd()` 后视觉侧开销的变化。

## 1. 采样配置

| 项 | 值 |
|---|---|
| 工具 | `v46.1/perf/perf-spike.mjs`（60 s live demo，1 轮） |
| 视口 / 画质 | 2560×1600@1 / `qlt=2` / `gl=1` |
| URL 参数 | `?demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`（与 v49.1.0 官方两轮同构型）；seed 43；warm 2 s |
| 硬件 / 浏览器 | Chrome/159.0.8154.113；ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028A0) Direct3D11 vs_5_0 ps_5_0, D3D11)；视口 2560×1600@1（与 v49.1.0 官方两轮同坐标） |
| 被测入口 | `v491/release/index.html`（= v49.2.0 发布内容，与线上 `index.html` 同字节：1,199,241 B / `9B163F80…D8BB`） |
| 日志 / 原始数据 | `v492/perf/perf-a.log`；`v492/perf/raw/v49.2-final-a-r1.{raw,summary}.json` + `v49.2-final-a-r1.cpuprofile` |
| 运行状态 | loadMs **4,990**；elapsed **67.74 s**；finalState：mode play、wave **6**、kills 32、score 695、simT 62.41、title「TINCAN · 铁罐 v49.2.0」、perfOpt 2、art A、gl hdrEnabled true / programs 34 / geometries 77 / textures 38；wavesSeen 1–6；modeMs play 54,958.5 / cards 122.2 / between 4,948.8 |

## 2. 指标表（`v49.2-final-a-r1`，1 轮 60 s）

| 指标 | v49.1.0 官方两轮（基线参考） | v49.1.1（未重采样） | **v49.2.0 本轮（v49.2-final-a-r1）** |
|---|---|---|---|
| avgFps | 232.72 / 237.05 | 未重采样（沿用） | **235.5** |
| 帧数 / sampledMs | 13,989 / 14,244；— | — | **14,151 / 60,090.1 ms** |
| 帧 dt p50 / p95 / p99 / p99.9 / max (ms) | 4.2 / 4.3 / 8.3 / 37.5 / 183.3；4.2 / 4.3 / 4.3 / 25.0 / 179.1 | — | **4.2 / 4.3 / 4.3 / 33.4 / 175.1** |
| work mean（p50 / p99 / p99.9 / max）(ms) | 1.59 / 2.7 / 183.2；1.38 / 2.3 / 179.7 | — | **1.57**（p50 1.3 / p99 3.2 / p99.9 36.6 / max 176.1） |
| gap mean（p50 / p99 / max）(ms) | 2.7 / 2.83 | — | **2.66**（p50 2.8 / p99 3.4 / max 101.3） |
| heap（min / first / last / max）MB | max 28.25（min 12.73）/ 29.87（min 13.02） | — | **min 13.22 / first 15.64 / last 24.12 / max 29.01** |
| calls 均（p50 / p95 / max） | 82.9 / 73.5（p95 171 / 115；max 218 / 126） | — | **85.1**（p50 75 / p95 171 / max 200） |
| tris 均（p50 / p95 / max） | 10,961 / 9,465（max 30,810 / 16,506） | — | **10,487.3**（p50 9,584 / p95 22,314 / max 25,190） |
| longtasks | 6 / 2 | — | **3** |
| longFrames > 50 ms | —（未单列） | — | **5**（totalMs 521.2，work share 1.67%） |
| 波次 | wave 1–6 | — | **wave 1–6**（finalState wave 6） |
| pageErrors / probeErrors / ltErr | 0 / 0 | — | **0 / 0 / null** |
| loadMs | 5,238 / 5,241 | — | **4,990** |

- v49.1.0 官方两轮原始读数见 `docs/perf/PERF_SUMMARY_v49.1.0.md`（`v49.1-final-e` / `v49.1-final-f`：avgFps 232.72 / 237.05、p99.9 37.5 / 25.0 ms、work mean 1.59 / 1.38 ms、heap max 28.25 / 29.87 MB、pageErrors 0 / 0）；v49.1.1 未重采样（沿用）。
- v49.2.0 **新增 / 变更的渲染项**（供解读本轮数字）：
  - A：`boardRim` 4 × `BoxGeometry`（`thick=16`、`edge=5`、`y ∈ [−16.05, −0.05]`）；`underMesh` 1 Mesh + `underMat`（`MeshStandardMaterial` + 512² 程序化贴图）；`floorMat.side` `DoubleSide` → `FrontSide`；`baseMat` 256² 程序化 tile；`scene.fog = Fog(色, 1900, 5600)`。新增对象仅 **5 个 Mesh**；未改既有 draw call 结构。
  - B：5 类 FX camera-facing（炮口焰 / 冲击环 / 火球 / BOSS 烟 / 点光光晕）——只改实例 quaternion / scale / overlay 绘制，无新增 Mesh / 贴图。
  - C：视觉私有流（`grndVis`）——仅随机数来源切换，不新增每帧运算；`refreshView` / `rebuildFilters` 在 GL 下 v49.1.1 起已不重建 2D 缓存（v49.2.0 沿用）。
  - 2D 回退：视觉不变（不新增 rim / underMesh / fog / tile）。
- 本轮 finalState 的 GL 计数（hdrEnabled true / programs 34 / geometries 77 / textures 38）可与后续轮次对比；本轮仅 1 轮，无多轮方差数据。

## 3. 结论

- **与基线持平、无明显回归**：avgFps **235.5** 落在 v49.1.0 官方两轮 232.72 / 237.05 之间；p99.9 **33.4 ms**（基线 37.5 / 25.0）、max **175.1 ms**（基线 183.3 / 179.1）、work mean **1.57 ms**（基线 1.59 / 1.38）、heap max **29.01 MB**（基线 28.25 / 29.87）、longtasks **3**（基线 6 / 2）、pageErrors **0 / probeErrors 0 / ltErr null**。
- **calls / tris**：calls 均 **85.1** vs 基线 82.9 / 73.5（对第一轮 **+2.2**，属同量级；p95 171 与第一轮持平，max 200 低于基线 218 / 126）；tris 均 **10,487.3** vs 10,961 / 9,465（较第一轮 −473.7、较第二轮 +1,022.3，仍同量级；max 25,190 低于基线第一轮 30,810、高于第二轮 16,506，属波次差异）。新增 4 rim + 1 underMesh 等少量几何，未改 draw call 结构 → **无明显性能回归**。
- **口径说明**：v49.2.0 只做了这 **1 轮** 60 s 采样（`v49.2-final-a-r1`）；仅默认 `tilt 33°`（`?demo=1&yaw=40`、不移动相机）的非相机交互 demo；**俯仰 70° / 85° / 180° 展示、底面 underMesh 视角、自由视角交互、手柄相机操作下的性能未采样**；v49.1.1 未重采样；`scene.fog` 只作用于内置材质（自定义 `ShaderMaterial` FX 不受影响）。
- 相关：回归侧 `v492/run-qa.mjs r1` **16 步 / 18 套件 / 1,421 条全过（`allOk=true`）**（含 `qa_v47_integration` 1.3–1.5 Heat 0 逐字节 === v46.0.0），详见 `docs/RELEASE_NOTES_v49.2.0.md` / `docs/project/RELEASE_RECORD_v49.2.0.md`。

## 4. 复现与文件清单

```powershell
# 工具：v46.1/perf/perf-spike.mjs（1 轮 60 s；视口 2560×1600@1 / qlt=2 / gl=1 / yaw=40 / art=rustforge / demo=1 / wave=1 / seed=43 / warm=2s）
# 本轮实际命令行与日志见 v492/perf/perf-a.log；被测入口 v491/release/index.html（= v49.2.0 发布内容，1,199,241 B / 9B163F80…D8BB）
```

- 原始数据：`v492/perf/raw/v49.2-final-a-r1.raw.json`、`v49.2-final-a-r1.summary.json`、`v49.2-final-a-r1.cpuprofile`；运行日志 `v492/perf/perf-a.log`。
- 相关截图：`v492/probe/shots/v492-gl-{default33,fx,tilt70,tilt85,showcase180}.png`、`v492/probe/shots/v492-2d-default33.png`、`v492/qa/shots/v492-gl-tilt70-fx.png`、`v492/qa/shots/v492-2d-default33.png`。
