# TINCAN v49.2.0 CHANGELOG

> 发布日期：2027-01-02 · 状态：**已发布（2027-01-02，GitHub 上线；itch 未动）** —— 发布提交 **`4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`**（`4d5a3ab`，5 files changed +19,471/−7：`manifest.json` / `sw.js` / `package.json` / `index.v49.2.0.html` / `dist/TINCAN-v49.2.0.zip`；push `65e73b6..4d5a3ab main -> main`）；`index.html` = `index.v49.2.0.html` = **1,199,241 字节** / `9B163F80…D8BB`，64 模块 / scriptBytes 1,197,679 / 19,430 行；`dist/TINCAN-v49.2.0.zip` 1,355,170 B / `89B3EFE8…FA65`（17 条目 / 3,606,872 B）；Actions `smoke` `53175213124` / Pages `53175211707` success、`built@4d5a3ab`；GitHub Release `v49.2.0` Latest（published 2027-01-01T17:45:37Z，body 18,070 字符）；回填提交 `docs: record v49.2.0 release`（`eb261fe`，已 push）。全套回归 r1 **16 步 / 18 套件 / 1,421 条全过（`allOk=true`）**；性能 60 s 单轮 avgFps 235.5（与基线持平、无明显回归）。基线：上一正式版 **v49.1.1**（发布提交 `54d1e53`；文档回填 `5f2b0fa`、补记 `65e73b6`）；v49.0.0 内容包（进化/合成 + 自定义挑战码 UGC）候选从未单独发布，已包含在 v49.1.0 起各版中。
> **itch.io 仍暂停同步**（用户规则）：v49.2.0 **只发 GitHub**（GitHub Release / Pages / 文档）；**itch 停留 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch），itch 页面 / 描述 / 安装说明 / Devlog / 截图 / 包一律不动。见 [docs/ITCH_PAGE.md](ITCH_PAGE.md) §25（与 §24）。
> 候选入口 `index.html`：**1,199,241 字节**，SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`；**64 个 src 模块**，scriptBytes **1,197,679**（**19,430 行**）；`src/snapshot.json`：`version=v49.2.0`、`bytes=1199241`、`sha256=9B163F80…D8BB`、`scriptInnerBytes=1197679`、`modules=64`
> 类型：**体验补丁「2.5D 打磨」**——档位 1 GL 定向补齐（A：看板 / 环境；B：FX camera-facing billboard）+ C 随机流泄漏修复 + D 手柄相机绑定 + E 触屏右摇杆瞄准过 YAW 修正。**R3 相机语义（v49.1.1）不变**；不改玩法数值 / AI / 波次 / 卡牌 / 进化 / 自定义码 / 存档结构。

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| 线上基线（发布前） | `65e73b6` | `docs: note v49.1.1 docs-backfill verification in release record`（v49.1.1 补记 = 发布前 `origin/main`）；线上 v49.1.1（发布提交 `54d1e53`、文档回填 `5f2b0fa`、补记 `65e73b6`）；itch 停留 v49.1.0 |
| v49.2.0 实现 | `b536aa6`（21 files changed **+337/−115**） | A–E：`src/js/{00-core,02-config,06-art-tokens,08-input,12-player,22-draw-cache-tiles,34-qa-hooks,38-webgl-core,41-gl-scene-update,43-gl-colossus-art,47-gl-fx-pools,49-gl-fx-trail-pools,50-gl-fx-update,51-overlay2d,62-v491-freelook,63-main-loop}.js`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`、`index.html`、`tools/ci-smoke.mjs`（锚点）；64 模块不变 |
| 发布 | **`4d5a3ab`**（`4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`） | `Release TINCAN v49.2.0: 2.5D polish (GL board/sky polish, billboards, RNG isolation, gamepad camera, touch aim yaw), PWA v49.2.0, GitHub-only (itch stays v49.1.0)`；**5 files changed +19,471/−7**：只动根 `manifest.json` / `sw.js` / `package.json` / 新增 `index.v49.2.0.html` / 新增 `dist/TINCAN-v49.2.0.zip`（不改 `src/` 与 `index.html`；**不更新 itch**）；push `65e73b6..4d5a3ab main -> main` |
| 候选文档 | `39f5bd7`（11 files changed **+837/−67**） | 本文等 6 份新文档 + README×2 / ENGINEERING / GAMEPLAY / ITCH §25：`RELEASE_NOTES_v49.2.0.md`、`CHANGELOG_v49.2.0.md`、`KNOWN_LIMITATIONS_v49.2.0.md`、`ROLLBACK_v49.2.0.md`、`perf/PERF_SUMMARY_v49.2.0.md`、`project/RELEASE_RECORD_v49.2.0.md`（候选态 + r1 / 性能回填；发布实数由本次回填写入） |
| 回填提交 | `docs: record v49.2.0 release`（`eb261fe`，已 push） | 写入发布实数（只动文档与 README）；r1 / 性能结果已在上一步回填 |

## Added

### A. GL 定向补齐（档位 1 第一段：看板 / 环境）（`38-webgl-core.js` 621 → 676 行 / 38,108 → 42,711 B；`41-gl-scene-update.js` 287 → 289 行 / 18,559 → 18,751 B）

- **看板底板厚度 `boardRim`**：北 / 南 / 西 / 东四条 `BoxGeometry` 边框，`thick = 16` 世界 px、向外扩 `edge = 5`，位于 `y ∈ [−16.05, −0.05]`；`v492BoardLayout()` 在初始化与主题 / 尺寸变化（`floorSig` 变化）时按 `W / H` 重排。
- **底面材质 `underMesh` / `underMat`**：朝下的 `underMesh`（`MeshStandardMaterial` + **512² 程序化金属面板贴图**：4×4 面板 + 接缝 + 铆钉 + 斜向加强筋，repeat `W/240 × H/240`）；**`floorMat.side` 由 `DoubleSide` 改为 `FrontSide`** —— 底面展示（180°）与水面镜像相机由 `underMesh` 接管（原先把顶面烘焙贴图直接透出）；顶面视角被地板遮住。
- **板外远景 `baseMat` tile**：**256² 程序化 tile 贴图**（浅灰底 + 淡碎点 / 网格，随主题 `th.base` tint，repeat 随 `W+700 / H+700` 重算）——看板外不再是纯色平面。
- **轻雾**：`scene.fog = new THREE.Fog(色, 1900, 5600)`（随主题 base 色更新；**只作用于内置标准 / 基础材质，不影响自定义 `ShaderMaterial` FX**）；纵深更自然、近景不变。
- **新增对象仅 5 个 Mesh**（4 rim + 1 underMesh）；性能 1 轮 60 s 采样：avgFps **235.5**、calls 均 **85.1**、tris 均 **10,487.3**、pageErrors 0 → 与基线持平（`docs/perf/PERF_SUMMARY_v49.2.0.md`）。

### B. FX camera-facing billboard（档位 1 第二段：最像贴纸的 5 类特效）

- **炮口焰**（`49-gl-fx-trail-pools.js` `glFxBuildMuzzlePool`，626 行 / 45,663 → 45,804 B；`50-gl-fx-update.js`，331 → 339 行 / 21,663 → 22,547 B）：实例几何不再 `rotateX(−π/2)`；每实例 `quaternion = camera.quaternion × qz(roll)`，`roll` 由炮管世界方向在相机 right / up 上的投影 `atan2(sy, sx)` 得到（屏幕平面内沿炮管方向对齐）；`scale = (len, wid, 1)`。
- **冲击环 / 火球**（`47-gl-fx-pools.js` `quadGeo`，509 行 / 180,779 → 180,802 B；`50`）：几何不旋转；`r.mesh.quaternion.copy(camera.quaternion)`，`scale = (2rad, 2rad, 1)`；火球在相机四元数基础上 `rotateZ((fx*0.13 + fy*0.07) % 6.28)` 保留屏幕内自转。
- **BOSS 烟**（`43-gl-colossus-art.js` `glBossArtInit / glBossFxPose`，193 → 201 行 / 11,535 → 11,970 B）：几何不旋转；实例矩阵改为 `camera.quaternion × qz(自转角)`，`scale = (sz*1.28, sz*0.92, 1)`。
- **点光光晕**（`51-overlay2d.js`，260 → 261 行 / 15,015 → 15,188 B）：GL FX 启用时 `ctx.drawImage(img, p.x − r*Z, p.y − r*Z, 2rZ, 2rZ)` 正圆（不再乘 `COS_TA` 压成椭圆）；非 GL FX 路径保持原椭圆。
- **未纳入本档（仍贴地 / 2D）**：烟 / 尘 / 余烬 / 闪光粒子池（`pAlp / pAdd` InstancedMesh）、弹壳（`48-gl-fx-casings.js` 已自有确定性序列）、履带印、焦痕、水面 / 墙根；**2D 回退不变**。

## Changed

| 文件（`src/js/`） | 行数 / 字节（v49.1.1 → v49.2.0） | 改动 |
|---|---|---|
| `06-art-tokens.js` | 482 / 24,935 → **490 / 25,631** | 视觉私有流：`_grndVis = grndMake(0x51ED5EED)`、`v492BootCompat = true`、`grndVis()`（boot 期 `_grnd()` → boot 后 `_grndVis()`）、`rndV / rndiV` |
| `02-config.js` | 414 / 19,965 → **414 / 20,018** | `fit()` 的 shade 填充改走 `grndVis`；无新设置 / 无新行为参数 |
| `22-draw-cache-tiles.js` | 216 / 8,443 → **216 / 8,563** | shade 填充与 `buildFloorCells`（每格 4 次）改走视觉私有流 |
| `38-webgl-core.js` | 621 / 38,108 → **676 / 42,711** | A：`boardRim` 四边框 + `v492BoardLayout()`；`underMesh` / `underMat`（512² 程序化金属面板贴图）；`floorMat.side` → `FrontSide`；`baseMat` 256² tile 贴图；`scene.fog = Fog(色, 1900, 5600)` |
| `41-gl-scene-update.js` | 287 / 18,559 → **289 / 18,751** | A：`boardRim` / `underMesh` / `baseMat` tile 的布局与主题色同步（`floorSig` 变化时重排） |
| `43-gl-colossus-art.js` | 193 / 11,535 → **201 / 11,970** | B：BOSS 烟 camera-facing（`camera.quaternion × qz(自转角)`，`scale = (sz*1.28, sz*0.92, 1)`） |
| `47-gl-fx-pools.js` | 509 / 180,779 → **509 / 180,802** | B：`quadGeo` 几何不旋转；冲击环 / 火球 quaternion = camera |
| `49-gl-fx-trail-pools.js` | 626 / 45,663 → **626 / 45,804** | B：炮口焰实例 quaternion / roll / scale；C：`glFxOnExplode` 两处 `rnd` 改视觉私有流 |
| `50-gl-fx-update.js` | 331 / 21,663 → **339 / 22,547** | B：炮口焰 / 冲击环 / 火球 / BOSS 烟的 quaternion 更新（camera 朝向）；C：履带尘 `grnd / rnd` 改视觉私有流 |
| `51-overlay2d.js` | 260 / 15,015 → **261 / 15,188** | B：点光光晕在 GL FX 下正圆（`2rZ`；非 GL FX 保持椭圆） |
| `08-input.js` | 455 / 23,855 → **469 / 25,230** | D：`PAD.camMod`（LB=button 4）；`pollGamepad` 的相机修饰分支（右摇杆环绕 110°/s、俯仰 55°/s 死区 0.22；D-pad 上/下缩放 0.55/s；`LB+B` 复位；`LB` 按住时 `aim=false`、A 不冲刺）；`padReset` 清相机字段 |
| `62-v491-freelook.js` | 309 / 16,823 → **320 / 17,822** | D：`v491CamTick` 接入手柄相机（camMod 时改 `camT` 目标，沿用阻尼与 R3 夹持）；展示模式中补调 `pollGamepad()`（Start/Back/B 退出展示；LB+右摇杆仍转 yaw） |
| `34-qa-hooks.js` | 209 / 12,431 → **210 / 12,535** | D：`padInfo()` 增 `camMod / camX / camY / camZoom`（附加字段，不改旧字段） |
| `12-player.js` | 238 / 8,169 → **240 / 8,387** | E：触屏右摇杆瞄准过 YAW：`want = atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)` |
| `63-main-loop.js` | 113 / 4,549 → **114 / 4,683** | C：`fit(); rebuildFilters();` 之后置 `v492BootCompat = false`（启动后视觉全部走私有无状态流；boot 期保留旧消耗以维持 Heat 0 基线逐字节） |
| `00-core.js` / `src/template.html` | 637 B（12 行）不变 / 模板字节不变 | `VER` → `'v49.2.0'`；`<title>TINCAN · 铁罐 v49.2.0</title>` |
| `src/manifest.json` | 64 模块 | `version` → `v49.2.0`、`scriptBytes` 1,197,679 |
| 合计 | 64 模块 / 19,319 行 / 1,187,529 B → **64 模块 / 19,430 行 / 1,197,679 B** | `index.html` 与 `src/snapshot.json` 由 `node tools/build.mjs` 重建：`version=v49.2.0`、`bytes=1199241`、`sha256=9B163F80…D8BB`、`scriptInnerBytes=1197679`、`modules=64` |
| `tools/ci-smoke.mjs` | 锚点 | `EXPECTED_VERSION='v49.2.0'`、`EXPECTED_INDEX_SHA256=9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`、`EXPECTED_INDEX_BYTES=1199241` |
| 根 `manifest.json` / `sw.js` / `package.json` | v49.1.1 → **v49.2.0**（发布提交 `4d5a3ab`） | 已切为 `TINCAN 铁罐 v49.2.0`（1,406 B）/ `CACHE='tincan-v49.2.0'`、`CORE` 含 `./index.v49.2.0.html`（1,063 B）/ `package.json` `49.2.0`（448 B）；新增 `index.v49.2.0.html`、`dist/TINCAN-v49.2.0.zip`（1,355,170 B / `89B3EFE8…FA65`）；不改 `src/` 与 `index.html` |

- **未改**：`36-pause-settings.js`（327 / 18,791，本版未动）、`48-gl-fx-casings.js`、`39`、其余模块；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11、`UPGS` 22、`V49_EVOS` 8；玩法数值 / AI / 波次 / 卡牌 / 进化 / 自定义码 / 存档结构；R3 相机语义（0–85° 可玩 + `X` 180° 展示、2D 同限）；2D 回退视觉。
- **文档**：新 `docs/RELEASE_NOTES_v49.2.0.md`、`docs/CHANGELOG_v49.2.0.md`、`docs/KNOWN_LIMITATIONS_v49.2.0.md`、`docs/ROLLBACK_v49.2.0.md`、`docs/perf/PERF_SUMMARY_v49.2.0.md`、`docs/project/RELEASE_RECORD_v49.2.0.md`；`README.md` / `README.en.md` 切 v49.2.0（当时候选态，线上 v49.1.1、itch 停留 v49.1.0；发布后回填为已发布态）；`docs/GAMEPLAY_zh.md` 追加 v49.2.0 小节；`docs/ENGINEERING_zh.md` 更新头注 / §4 统计 / 模块行 / 新增 §6.8；`docs/ITCH_PAGE.md` 文末追加 §25（§24 及以前不动）。v49.1.x / v49.1.0 旧文档未改内容。

## Fixed

- **随机流泄漏（`grnd` 共享流）**：视觉消费（`fit()` shade、`buildFloorCells`、`glFxOnExplode`、履带尘）改走私有流 `grndVis / rndV / rndiV`——拖相机 / 缩放 / 重排触发的 `refreshView()` / `rebuildFilters()` / `buildFloorCells()` 不再消耗玩法随机数（GL 与 2D；旧版 2D 每次 `refreshView` +1,576、每次 `rebuildFilters` +1,576 次 `grnd`）；GL 尘 / 爆炸视觉随机不再扰动玩法流；**同种子 `gl=1` vs `gl=0` 初始与 +90 帧签名逐字节一致**（`v492` smoke C4）。启动期用 `v492BootCompat` 保持旧消耗（探针：load 28,141 次、+120 帧 28,426、+540 帧 29,817，与 v49.1.1 完全一致）→ 普通 Heat 0 集成基线仍逐字节 === v46.0.0。
- **触屏右摇杆瞄准漏 YAW 变换**（`12-player.js`）：`yaw ≠ 0` 时触屏瞄准方向偏离；改为 `atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)`（与手柄 `PAD.ang` 同式；`v492` smoke E1：`yaw=30°` 时屏幕向右推 → `P.tang ≈ −30°`；旧实现 0）。
- **GL 看板零厚 / 底面透出顶面贴图 / 板外纯色**：A 的 `boardRim` / `underMesh`（`floorMat.side=FrontSide`）/ `baseMat` tile / `Fog` 补齐。
- **5 类 FX 贴地 / 2D 变形**：B 的 camera-facing billboard 改为屏幕平面内对齐（含倾斜 70° + yaw 30° 下 `|quat·camQuat| ≈ 1`，`v492` smoke B2）。

## Removed / 未纳入本档

- **未纳入本档（仍贴地 / 2D）**：烟 / 尘 / 余烬 / 闪光粒子池（`pAlp / pAdd` InstancedMesh）、弹壳（`48` 已自有确定性序列）、履带印、焦痕、水面 / 墙根；2D 回退不变。
- **移除旧行为**：视觉代码不再消耗 `grnd()` 玩法流（boot 期除外）；`floorMat` 不再 `DoubleSide`（顶面视角被地板遮住）；`quadGeo` / 炮口焰 / BOSS 烟实例几何不再预旋转贴地；点光光晕在 GL FX 下不再乘 `COS_TA` 压成椭圆。
- **未做**：任何玩法数值 / AI / 波次 / 卡牌 / 进化 / 自定义码 / 存档结构改动；R3 相机语义改动；切换 / 新增可重绑定动作；itch 同步。

## Compatibility

- **玩法零改动**：`UPGS` 22、`V48_MODS` 11、`V49_EVOS` 8、v49.0.0 内容（进化 / 自定义挑战码）、`OPT.keys` 9 动作、设置 19 行（行序不变）、成就 11、军械库 11 件 295 不变；无新 localStorage 键（`tincan.guide.camTip` 仍为 2；`tincan.opt` 字段不变）。
- **随机流**：boot 兼容仅保 Heat 0 集成基线（auto 静止）路径；启动后视觉走私有无状态流。**与 v49.1.1 的具体某局相比结果可能不同（旧泄漏被移除，属修复）**；普通 Heat 0（auto 静止）仍逐字节 === v46.0.0（`qa_v47_integration` 1.3–1.5 已通过：r1 integration 64/64）。
- **R3 相机**：不变（可玩俯仰 0–85°、`X` 180° 展示、`OPT.tilt` 可玩带 0–85、旧档 `tilt>85` 夹 85°、2D 同限）。
- **手柄**：不按 `LB` 时与 v49.1.1 完全一致（右摇杆瞄准、D-pad / 左摇杆移动、A 冲刺…）；`LB` 修饰只在按住时生效；`LB+B` 复位；展示中 Start / Back / B 退出（不弹暂停）。`padInfo()` 旧字段不变、新增字段为附加。
- **触屏**：仅右半屏瞄准方向修正（过 YAW）；移动 / 冲刺 / 双指相机手势不变。
- **PWA**：发布提交 `4d5a3ab` 已把根 `manifest.json` / `sw.js` / `package.json` 切到 v49.2.0 / `tincan-v49.2.0` 并新增 `index.v49.2.0.html`（1,199,241 B / `9B163F80…D8BB`）。`index.v49.1.1.html` / `index.v49.1.0.html` / `index.v48.1.0.html` 回退入口保留。
- **itch**：**不更新**（仍暂停；停留 v49.1.0）。

## 测试与文件清单

| 项 | 结果 / 状态 |
|---|---|
| `node tools/build.mjs --check` | **PASS**（bytes 1,199,241 / SHA `9B163F80…D8BB` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5** |
| `node tools/ci-smoke.mjs` | **13/13 PASS**（锚点已刷到 `v49.2.0` / `9B163F80…D8BB` / `1199241`） |
| `v492/qa/v492-smoke.mjs`（新，15 条：A1 / B1 / B2 / C1 / C2 / C3 / C4 / D1–D5 / E1 / E2 / Z） | **15/15 PASS**（`v492/v492-smoke-r3.log`：`SUMMARY: pass=15 fail=0 total=15`） |
| `v491/qa/freelook-smoke.mjs`（旧 68 条，v49.2.0） | **68/68 PASS**（`v492/freelook-v492.log`：`pass=68 fail=0 total=68`） |
| 全套回归 r1（`v492/run-qa.mjs r1`，**16 步 / 18 套件**；`v492/run-qa-r1.log`、`v492/logs-r1/`） | **ALL PASS —— 16 步 / 18 套件 / 1,421 条全过，`allOk=true`**（verify-v491 ALL PASS：qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**；freelook **68/68**；**v492 15/15**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**〔1.3–1.5 Heat 0 逐字节 === v46.0.0 仍过〕；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**；合计 89+132+13+68+15+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,421）；r1 无失败、无代码改动 |
| 性能（60 s live demo，1 轮，`v46.1/perf/perf-spike.mjs`，2560×1600 / qlt=2 / gl=1 / yaw=40 / demo=1 / wave=1 / art=rustforge；日志 `v492/perf/perf-a.log`、`v492/perf/raw/v49.2-final-a-r1.*`） | **avgFps 235.5**、dt **4.2 / 4.3 / 4.3 / 33.4 / 175.1 ms**、work mean **1.57**（p99 3.2 / max 176.1）、calls 均 **85.1**（p95 171 / max 200）、tris 均 **10,487.3**（max 25,190）、heap max **29.01 MB**、longtasks **3**、frames 14,151、pageErrors 0 / probeErrors 0、loadMs 4,990、wave 1–6；对比 v49.1.0 官方两轮 232.72 / 237.05、calls 82.9 / 73.5、tris 10,961 / 9,465、work mean 1.59 / 1.38 → **持平、无明显回归**（calls 均 +2.2 属同量级）；仅默认 tilt 33°、未采样 85° / 180° / 手柄相机（`docs/perf/PERF_SUMMARY_v49.2.0.md`） |
| Actions / Pages / Release `v49.2.0` / 线上冒烟 / `dist/TINCAN-v49.2.0.zip` | **已填**：Actions `smoke` `53175213124` success / Pages `53175211707` success / `built@4d5a3ab`；Release `v49.2.0` Latest published 2027-01-01T17:45:37Z（body 18,070 字符，资产 digest `sha256:89b3efe8…fa65`）；线上冒烟 `ver=v49.2.0` / `title="TINCAN v49.2.0"` / `renderGL=true` / `sw=true` / `tiltMax=85` / 0 异常；zip 1,355,170 B / `89B3EFE8…FA65`（17 条目 / 3,606,872 B） |
| 发布记录 `docs/project/RELEASE_RECORD_v49.2.0.md` | 已建并回填发布实数（2027-01-02） |

### 测试适配记录（已填）

- v49 harness 副本版本锚 `v49.1.1` → `v49.2.0`（12 个 `.mjs`，备份 `v492/qa-backup-v49.1.1/`）。
- 全套回归 r1：**16 步 / 18 套件 / 1,421 条全过，`allOk=true`**（verify-v491 ALL PASS〔qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**〕+ freelook **68/68** + **v492 15/15** + pad **98/98** + access **47/47** + boss3 **94/94** + elite **58/58** + armory2 **99/99** + integration **64/64**〔1.3–1.5 Heat 0 逐字节 === v46.0.0 仍过〕+ extra **26/26** + daily2 **112/112** + modes **122/122** + pad481 **112/112** + ux481 **58/58** + evolve **88/88** + custom **126/126**）；r1 无失败、无代码改动。

## 未做（留待后续）

- 档位 1 第二段其余视觉项（粒子池 `pAlp / pAdd`、弹壳、履带印、焦痕、水面 / 墙根）；2D 回退 GL 化。
- ~~60 s perf 采样数字~~ —— 已采样 1 轮（`v49.2-final-a-r1`：avgFps 235.5、calls 均 85.1、tris 均 10,487.3、pageErrors 0；见 `docs/perf/PERF_SUMMARY_v49.2.0.md`）；未采样 85° / 180° 展示与手柄相机操作；截图字节以文件实测为准。
- 任何既有数值 / 阈值 / 公式调整；真人平衡校准；主题 6「霜港」；独立「进化图鉴 / 说明屏」；自定义挑战排行榜 / 云同步 / 反作弊。
- itch 同步（**仍暂停**；itch 停留 v49.1.0，待用户另行说明）；itch 描述 / 安装说明 / Devlog / 截图不更新。
- ~~发布本身（Release / Pages / 文档回填）~~ —— 已于 2027-01-02 完成（发布提交 `4d5a3ab`；GitHub Pages / GitHub Release `v49.2.0` 上线；**itch 未动**）；回填提交 `docs: record v49.2.0 release` 已由 Lead commit/push（`eb261fe`）。
