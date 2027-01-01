# TINCAN v49.2.0 发布说明

> 发布日期：2027-01-02 · 类型：**体验补丁「2.5D 打磨」**——档位 1 GL 定向补齐（看板底板厚度 / 底面材质 / 板外远景 / 轻雾 + FX camera-facing billboard）＋ **随机流泄漏修复**（`grnd` 视觉私有流）＋ **手柄相机绑定**（LB 修饰键）＋ **触屏右摇杆瞄准 yaw 修正**
> 状态：**已发布（2027-01-02，GitHub 上线；itch 未动）** —— 发布提交 **`4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`**（`4d5a3ab`，`Release TINCAN v49.2.0: 2.5D polish (GL board/sky polish, billboards, RNG isolation, gamepad camera, touch aim yaw), PWA v49.2.0, GitHub-only (itch stays v49.1.0)`；5 files changed +19,471/−7：`manifest.json` / `sw.js` / `package.json` / `index.v49.2.0.html` / `dist/TINCAN-v49.2.0.zip`；不改 `src/` 与 `index.html`；不更新 itch）；线上入口 `index.html` = `index.v49.2.0.html` = **1,199,241 字节** / `9B163F80…D8BB`；`dist/TINCAN-v49.2.0.zip` **1,355,170 字节** / `89B3EFE8…FA65`（17 条目 / 3,606,872 B）；Actions `smoke` `53175213124` / Pages `53175211707` success；GitHub Release `v49.2.0` Latest（published 2027-01-01T17:45:37Z，body 18,070 字符）；根 PWA 已切 `TINCAN 铁罐 v49.2.0`（1,406 B）/ `tincan-v49.2.0`（1,063 B）/ `49.2.0`（448 B）。**itch.io 仍暂停同步**（用户规则）：v49.2.0 只发 GitHub（GitHub Release / Pages / 文档），**itch 停留在 v49.1.0**（v49.1.1 发布时也未动 itch），itch 页面 / 描述 / 安装说明 / Devlog / 截图 / 包一律不动。回填提交 = `docs: record v49.2.0 release`（`eb261fe`，已 push）。
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.2.0（已上线）· itch：https://cest.itch.io/tincan（**停留 v49.1.0**）
> 基线（上一正式版）：**v49.1.1**（发布提交 `54d1e53` / `54d1e536746fa99c118b292ea941a5d7e3948c1a`；文档回填 `5f2b0fa`、补记 `65e73b6`；入口 `index.v49.1.1.html` **1,189,091 字节** / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`，保留作回退；发布包 `dist/TINCAN-v49.1.1.zip` 1,332,122 字节 / `B2ECF697B36DCEDD17563F92E2F92B70ED7570AD7A4BD2EB9048881A69C40023`，16 条目 / 未压缩 3,545,601 B）。**线上当前仍为 v49.1.1**（GitHub Pages / GitHub Release）；**v49.0.0 内容包候选从未单独发布**，其全部内容包含在 v49.1.0 起各版中。**itch 停留在 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch）。
> 本版**候选**入口 `index.html` ＝ **1,199,241 字节**，SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`，**64 个 src 模块**，scriptBytes **1,197,679**（**19,430 行**）；`<title>TINCAN · 铁罐 v49.2.0</title>`、`VER='v49.2.0'`。
> 发布提交 `4d5a3ab` 已把根 `manifest.json`（name「TINCAN 铁罐 v49.2.0」，1,406 B）、`sw.js`（`tincan-v49.2.0`，1,063 B）、`package.json`（`49.2.0`，448 B）切到 v49.2.0，并新增 `index.v49.2.0.html` 与 `dist/TINCAN-v49.2.0.zip`（发布前候选阶段根三件仍为 v49.1.1：`TINCAN 铁罐 v49.1.1` 1,156 B / `tincan-v49.1.1` 1,063 B / `49.1.1` 448 B）；`index.v49.1.1.html`、`index.v49.1.0.html`、`index.v48.1.0.html` 回退入口保留。

## 这一版带来什么

v49.2.0 是「2.5D 打磨」体验补丁（**档位 1 第一段**）：不改玩法数值 / AI / 波次 / 卡牌 / 进化 / 自定义码 / 存档结构 / `OPT.keys` 9 动作 / 设置 19 行 / 成就 11 / 军械库 11 件 295 / `V48_MODS` 11 / `UPGS` 22 / `V49_EVOS` 8；2D 回退视觉不变；**R3 相机语义不变**（可玩俯仰 0–85° + `X` 的 180°「看板底面展示」、2D 同限）。改动分五块：

- **A. GL 定向补齐（看板 / 环境）**（`38-webgl-core.js`、`41-gl-scene-update.js`）：看板底板厚度（`boardRim` 四边框）、朝下的底面材质（`underMesh` 程序化金属面板贴图；`floorMat.side` 由 `DoubleSide` 改为 `FrontSide`）、板外远景（`baseMat` 256² 程序化 tile 贴图）、轻雾（`scene.fog = new THREE.Fog(色, 1900, 5600)`）。新增对象仅 5 个 Mesh（4 rim + 1 underMesh）。
- **B. FX camera-facing billboard（最像贴纸的 5 类特效）**：炮口焰、冲击环 / 火球、BOSS 烟、点光光晕改为朝向相机（屏幕平面内对齐）；其余粒子池 / 弹壳 / 履带印 / 焦痕 / 水面 / 墙根**未纳入本档**。
- **C. 随机流泄漏修复（`grnd` 共享流）**：`06-art-tokens.js` 新增视觉私有流 `_grndVis = grndMake(0x51ED5EED)`（`grndVis()` / `rndV` / `rndiV`）；启动阶段经 `v492BootCompat` 保持旧消耗以维持 v46.0.0 集成基线逐字节，启动后视觉全部走私有无状态流。**拖相机 / 缩放 / 重排触发的 `refreshView()` / `rebuildFilters()` / `buildFloorCells()` 不再消耗玩法随机数**（GL 与 2D 都是）；**同种子 `gl=1` vs `gl=0` 初始与 +90 帧签名逐字节一致**；对局中移动 / 开火不再因 GL / 画质档不同而改变玩法随机序列 →「同码同局」更稳。**与 v49.1.1 的具体某局相比，因旧版泄漏已被移除，结果可能不同（属修复）**；普通 Heat 0 集成基线（auto 静止）仍逐字节 === v46.0.0。
- **D. 手柄相机绑定**：`LB`（button 4）按住为相机修饰键 `PAD.camMod`——右摇杆环绕（110°/s）/ 俯仰（55°/s，死区 0.22），D-pad 上 / 下 = 缩放（0.55/s 连续累积），`LB + B` = 相机复位（`yaw 0° / tilt 33° / zoom 1.4×`）；`LB` 按住时右摇杆不再瞄准、A 不冲刺。不按 `LB` 时右摇杆仍瞄准、D-pad / 左摇杆移动照旧。展示模式中 `v491CamTick` 补调 `pollGamepad()`：`Start` / `Back` / `B` 退出展示（不弹暂停、不触发其它手柄动作）；`LB + 右摇杆` 仍可转 yaw（tilt 固定 180）。
- **E. 触屏右摇杆瞄准过 YAW 修正**（`12-player.js`）：`want = atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)`（与手柄 `PAD.ang` 同式；原实现漏了 yaw 变换，`yaw ≠ 0` 时触屏瞄准方向偏离）——顺手修复的已知小缺陷。

| 项 | v49.1.1（上一正式版，已发布 2027-01-02） | v49.2.0（已发布 2027-01-02） |
|---|---|---|
| 入口字节数 | 1,189,091 | **1,199,241** |
| src 模块数 | 64 | **64**（不变；改 15 个模块 + `00-core` `VER`） |
| scriptBytes / 行数 | 1,187,529 / 19,319 | **1,197,679 / 19,430** |
| 版本串 | `v49.1.1` | **`v49.2.0`** |
| 俯仰 / 相机 | R3：可玩 0–85° + `X` 的 180° 展示；yaw 360° | **R3 不变**；新增手柄相机绑定（LB 修饰键） |
| 随机流 | `grnd()` 共享流泄漏（GL / 2D 视觉消耗扰动玩法流） | **视觉私有流 `grndVis`；boot 后视觉不再消耗玩法随机数**（boot 期兼容保留） |
| GL 看板 / 环境 | 单面地板 + 底衬；板外纯色；无雾 | **boardRim 四边框 + underMesh 底面 + base tile 远景 + Fog(1900,5600)** |
| FX billboard | 贴地 / 2D | **炮口焰 / 冲击环·火球 / BOSS 烟 / 点光光晕 camera-facing**；其余未纳入 |
| 触屏瞄准 | 漏 yaw 变换 | **过 YAW 修正** |
| 成就 / 设置行 / 可重绑定动作 | 11 / 19 / 9 | 11 / 19 / 9（不变） |
| 军械库 | 11 件 / 295 徽章 | 11 件 / 295 徽章（不变） |
| 新增 localStorage 键 | 无（`tincan.guide.camTip` 字段 1→2） | **无**（`camTip` 仍为 2；无新键） |
| 发布渠道 | 仅 GitHub（itch 同步暂停） | **仅 GitHub**（itch 仍暂停，停留 v49.1.0） |

**未做 / 范围外**：档位 1 第二段的其余视觉项（粒子池 pAlp / pAdd、弹壳、履带印、焦痕、水面 / 墙根）；2D 回退的 GL 化；任何玩法数值 / AI / 波次 / 卡牌 / 进化 / 自定义码 / 存档结构改动；`OPT.keys` / 设置 / 成就 / 军械库 / 模式阈值改动；R3 相机语义改动；itch 同步；85° / 180° 展示与手柄相机操作下的性能采样（已做默认 tilt 33° 的 1 轮 60 s：avgFps 235.5，见 `docs/perf/PERF_SUMMARY_v49.2.0.md`）。

## A. GL 定向补齐（档位 1 第一段：看板 / 环境）

实现落点在 `38-webgl-core.js`（621 → **676 行 / 38,108 → 42,711 B**）与 `41-gl-scene-update.js`（287 → **289 行 / 18,559 → 18,751 B**）：

1. **看板底板厚度（`boardRim`）**：新增北 / 南 / 西 / 东四条 `BoxGeometry` 边框，`thick = 16` 世界 px、向外扩 `edge = 5`，位于 `y ∈ [−16.05, −0.05]`；`v492BoardLayout()` 在初始化与主题 / 尺寸变化（`floorSig` 变化）时按 `W / H` 重排。看板由此有可见厚度（不再是零厚平面）。
2. **底面材质（`underMesh` / `underMat`）**：新增朝下的 `underMesh` —— `underMat`（`MeshStandardMaterial`）+ **512² 程序化金属面板贴图**（4×4 面板 + 接缝 + 铆钉 + 斜向加强筋，repeat `W/240 × H/240`）；**`floorMat.side` 由 `DoubleSide` 改为 `FrontSide`** —— 底面展示（180°）与水面镜像相机由 `underMesh` 接管（原先把顶面烘焙贴图直接透出）；顶面视角被地板遮住（underMesh 只在底面 / 镜像可见）。
3. **板外远景（`baseMat` tile）**：`baseMat` 增加 **256² 程序化 tile 贴图**（浅灰底 + 淡碎点 / 网格，随主题 `th.base` tint，repeat 随 `W+700 / H+700` 重算）——看板外不再是纯色平面。
4. **轻雾（`scene.fog`）**：`scene.fog = new THREE.Fog(色, 1900, 5600)`（随主题 base 色更新；**只作用于内置标准 / 基础材质，不影响自定义 `ShaderMaterial` FX**）——纵深更自然、近景不变。
5. **新增对象**：仅 **5 个 Mesh**（4 rim + 1 underMesh）；不改既有渲染对象 / draw call 结构（性能 1 轮 60 s：avgFps **235.5**、calls 均 **85.1**（基线 82.9 / 73.5）、tris 均 **10,487.3**（基线 10,961 / 9,465）、pageErrors 0 → 与基线持平、无明显回归；见 `docs/perf/PERF_SUMMARY_v49.2.0.md`）。

## B. FX camera-facing billboard（档位 1 第二段：最像贴纸的 5 类特效）

| 特效 | 文件 / 位置 | 改法 |
|---|---|---|
| **炮口焰** | `49-gl-fx-trail-pools.js` `glFxBuildMuzzlePool` + `50-gl-fx-update.js` | 实例几何不再 `rotateX(−π/2)`；每实例 `quaternion = camera.quaternion × qz(roll)`，`roll` 由炮管世界方向在相机 right / up 上的投影 `atan2(sy, sx)` 得到（屏幕平面内沿炮管方向对齐）；`scale = (len, wid, 1)` |
| **冲击环 / 火球** | `47-gl-fx-pools.js` `quadGeo` + `50-gl-fx-update.js` | 几何不旋转；`r.mesh.quaternion.copy(camera.quaternion)`，`scale = (2rad, 2rad, 1)`；火球在相机四元数基础上 `rotateZ((fx*0.13 + fy*0.07) % 6.28)` 保留屏幕内自转 |
| **BOSS 烟** | `43-gl-colossus-art.js` `glBossArtInit` / `glBossFxPose` | 几何不旋转；实例矩阵改为 `camera.quaternion × qz(自转角)`，`scale = (sz*1.28, sz*0.92, 1)` |
| **点光光晕** | `51-overlay2d.js` | GL FX 启用时 `ctx.drawImage(img, p.x − r*Z, p.y − r*Z, 2rZ, 2rZ)` 正圆（不再乘 `COS_TA` 压成椭圆）；非 GL FX 路径保持原椭圆 |

- **未纳入本档（仍贴地 / 2D）**：烟 / 尘 / 余烬 / 闪光粒子池（`pAlp` / `pAdd` InstancedMesh）、弹壳（`48-gl-fx-casings.js` 已自有确定性序列）、履带印、焦痕、水面 / 墙根；**2D 回退不变**。
- 目的：让这 5 类最像「贴纸」的特效在自由视角（含 yaw / 俯仰 70° / 85° / 180° 展示）下始终朝向相机，不再贴地变形。

## C. 随机流泄漏修复（`grnd` 共享流）

1. **视觉私有流**（`06-art-tokens.js`，482 → **490 行 / 24,935 → 25,631 B**）：新增 `_grndVis = grndMake(0x51ED5EED)`、`let v492BootCompat = true`、`grndVis()`（boot 期仍返回 `_grnd()`；boot 后返回 `_grndVis()`）、`rndV / rndiV`。
2. **视觉消费改走 `grndVis / rndV / rndiV`**：`02-config.js` `fit()` 的 shade 填充；`22-draw-cache-tiles.js` 的 shade 填充与 `buildFloorCells`（每格 4 次）；`49` 的 `glFxOnExplode` 两处 `rnd`；`50` 履带尘的 `grnd / rnd`。`39 / 43 / 48` 原本就是自有确定性序列（未用 `grnd`）。
3. **boot 兼容**：`63-main-loop.js` 在 `fit(); rebuildFilters();` 之后置 `v492BootCompat = false` —— **启动阶段保持旧消耗以维持 v46.0.0 集成基线逐字节**（探针实测 load 28,141 次、+120 帧 28,426、+540 帧 29,817，与 v49.1.1 完全一致）；启动后视觉全部走私有无状态流。
4. **效果**：
   - 拖相机 / 缩放 / 重排触发的 `refreshView()` / `rebuildFilters()` / `buildFloorCells()` **不再消耗玩法随机数**（GL 与 2D 都是；旧版 2D 每次 `refreshView` +1,576、每次 `rebuildFilters` +1,576 次 `grnd`）；
   - GL 尘 / 爆炸视觉随机不再扰动玩法流；
   - **同种子 `gl=1` vs `gl=0` 初始与 +90 帧签名逐字节一致**（`v492` smoke C4）；
   - 对局中移动 / 开火不再因 GL / 画质档不同而改变玩法随机序列 →「同码同局」更稳。
5. **与 v49.1.1 的差异（属修复）**：与 v49.1.1 的具体某局相比，因旧版泄漏已被移除，结果**可能不同**；普通 Heat 0 集成基线（auto 静止）仍**逐字节 === v46.0.0**（`qa_v47_integration` 1.3–1.5）。

## D. 手柄相机绑定（`LB` 修饰键）

实现落点：`08-input.js`（`pollGamepad / padReset / PAD`，455 → **469 行**）、`62-v491-freelook.js`（`v491CamTick`，309 → **320 行**）、`34-qa-hooks.js`（`padInfo`，209 → **210 行**）。

| 手柄输入 | 行为 |
|---|---|
| **`LB`（button 4）按住** | 相机修饰键 `PAD.camMod`（`PAD.aim = false`——右摇杆不再瞄准） |
| **`LB` + 右摇杆** | 环绕（水平，**110°/s**）/ 俯仰（垂直，**55°/s**，死区 0.22）——写入与键鼠同一套 `camT` 目标 + 阻尼通道（受 R3 夹持：俯仰 0–85°；展示中只转 yaw，tilt 固定 180°） |
| **`LB` + D-pad 上 / 下** | 缩放：上 = 放大、下 = 缩小，**0.55/s 连续累积**（1.0–2.0×） |
| **`LB` + `B`** | 相机复位 `v491CamReset`：`yaw 0° / tilt 33° / zoom 1.4×`（阻尼过渡；展示中 = 退出展示并复位） |
| **`LB` 按住时 `A`** | **不冲刺**（修饰键优先） |
| 不按 `LB` | 右摇杆仍瞄准（`PAD.ang` 世界角，原逻辑）；D-pad / 左摇杆移动照旧；其它手柄行为不变（`OPT.keys` 9 动作、菜单焦点、切视角 Back 等） |
| **展示模式中**（`X` 进入的 180°） | `v491CamTick` 补调 `pollGamepad()`：**`Start` / `Back` / `B` 退出展示**（不弹暂停、不触发其它手柄动作）；`LB + 右摇杆` 仍可转 yaw（tilt 固定 180）；其余手柄动作屏蔽 |

- `padInfo()` 新增 `camMod / camX / camY / camZoom` 字段（**附加**，不改旧字段）。
- HUD：手柄操作相机时沿用现有 HUD（`v491HudT` 续期显示 `视角 / 倾斜 / 缩放`），**不新增独立手柄提示**；首用提示 `camTip` 仍为 2（不因本版重弹）。
- 手柄相机**不进 `OPT.keys` / 改键面板**（仍 9 个可重绑定动作）；无新字首 / 新键位。

## E. 触屏右摇杆瞄准过 YAW 修正

`12-player.js`（238 → **240 行 / 8,169 → 8,387 B**）：`want = atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)`（与手柄 `PAD.ang` 同式）；原实现漏了 yaw 变换，`yaw ≠ 0` 时触屏瞄准方向偏离。**顺手修复的已知小缺陷**（影响：仅触屏右半屏瞄准方向；不改触屏移动 / 冲刺 / 双指视角手势）。

## 兼容性、存档与红线

- **玩法 / 数值 / 资产零改动**：不改 `UPGS` 22 条 `max`/`f()`、`V48_MODS` 11、`V49_EVOS` 8、v49.0.0 内容（进化 / 自定义挑战码）、AI / 波次 / 阈值 / 公式；`OPT.keys` 9 动作、设置 19 行（行序不变）、成就 11、军械库 11 件 295 不变。
- **存档**：无新增 localStorage 键（`tincan.guide.camTip` 仍为 2；`tincan.opt` 字段不变）；**`tincan.run` 的随机流结果**：因 C 修复，与 v49.1.1 的具体某局可能不同（旧泄漏移除，属修复）；普通 Heat 0（auto 静止）集成基线仍逐字节 === v46.0.0。
- **R3 相机语义不变**：可玩俯仰 0–85°、`X` 180° 看板底面展示、`OPT.tilt` 可玩带 0–85 / 展示期 180 仅内存、旧档 `tilt>85` 夹 85°、2D 同限。
- **2D 回退**：视觉与 v49.1.1 相同（GL 补齐与 billboard 只在 GL 路径）；随机流修复对 2D 也生效（视觉走私有流）。
- **新增外部资源 / 网络**：无（贴图均为程序化生成）。
- **PWA**：发布提交 `4d5a3ab` 已切 `TINCAN 铁罐 v49.2.0`（1,406 B）/ `CACHE='tincan-v49.2.0'`（1,063 B，`CORE` 含 `./index.v49.2.0.html`）/ `package.json` `49.2.0`（448 B）；`index.v49.1.1.html` / `index.v49.1.0.html` / `index.v48.1.0.html` 回退入口保留。
- **itch**：**仍暂停同步**（用户规则）；v49.2.0 只发 GitHub；itch 停留 v49.1.0（v49.1.1 也未动 itch）。

## 验证数据（候选）

| 验证 | 结果 |
|---|---|
| `node tools/build.mjs --check`（v49.2.0 已发布） | **PASS**（`index.html` == src 构建，bytes 1,199,241 / SHA `9B163F80…D8BB` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `node tools/ci-smoke.mjs`（锚点已刷到 `v49.2.0` / `9B163F80…D8BB` / `1199241`） | **13/13 PASS**（本地；CI run `53175213124` success） |
| `v492/qa/v492-smoke.mjs`（新，15 条，A–E + Z；真实 CDP） | **15/15 PASS**（`v492/v492-smoke-r3.log`：`SUMMARY: pass=15 fail=0 total=15`） |
| `v491/qa/freelook-smoke.mjs`（旧 68 条，v49.2.0） | **68/68 PASS**（`v492/freelook-v492.log`：`pass=68 fail=0 total=68`） |
| **全套回归 r1**（`v492/run-qa.mjs r1`，**16 步 / 18 套件**；日志 `v492/run-qa-r1.log`、`v492/logs-r1/`） | **ALL PASS —— 16 步 / 18 套件 / 1,421 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；**v492 15/15**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 Heat 0 逐字节 === v46.0.0 仍过）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**（合计 89+132+13+68+15+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,421）；r1 无失败、无代码改动 |
| 性能（60 s live demo，1 轮；`v46.1/perf/perf-spike.mjs`；2560×1600 / qlt=2 / gl=1 / yaw=40 / demo=1 / wave=1 / art=rustforge；日志 `v492/perf/perf-a.log`；见 [docs/perf/PERF_SUMMARY_v49.2.0.md](perf/PERF_SUMMARY_v49.2.0.md)） | **avgFps 235.5**；dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 4.3 / 33.4 / 175.1 ms**；work mean **1.57 ms**（p99 3.2 / max 176.1）；calls 均 **85.1**（p50 75 / p95 171 / max 200）；tris 均 **10,487.3**（p50 9,584 / p95 22,314 / max 25,190）；heap max **29.01 MB**（min 13.22）；longtasks **3**；frames 14,151；pageErrors 0 / probeErrors 0；loadMs 4,990；wave 1–6。对比 v49.1.0 官方两轮 avgFps 232.72 / 237.05、calls 均 82.9 / 73.5、tris 均 10,961 / 9,465、work mean 1.59 / 1.38 ms → **持平、无明显回归**（calls 均 +2.2 属同量级）；仅 1 轮、仅默认 tilt 33°（85° / 180° / 手柄相机未采样）；v49.1.1 未重采样 |
| 截图 | `v492/probe/shots/v492-gl-{default33,fx,tilt70,tilt85,showcase180}.png`、`v492/probe/shots/v492-2d-default33.png`、`v492/qa/shots/v492-gl-tilt70-fx.png`、`v492/qa/shots/v492-2d-default33.png`（字节见 `v492/` 归档） |
| GitHub Actions / Pages / GitHub Release `v49.2.0` / 线上冒烟 / `dist/TINCAN-v49.2.0.zip` 字节与 SHA / `index.v49.2.0.html` / 回填提交 | **已填**：Actions `smoke` `53175213124` success、Pages `53175211707` success / `built@4d5a3ab`（updated_at 2027-01-01T17:45:13Z）；Release `v49.2.0` Latest published 2027-01-01T17:45:37Z（target `4d5a3ab`、body 18,070 字符、资产 digest `sha256:89b3efe8…fa65`）；线上冒烟 `ver=v49.2.0` / 0 异常（见下）；zip 1,355,170 B / `89B3EFE8…FA65`；`index.v49.2.0.html` 1,199,241 B / `9B163F80…D8BB`；回填提交 `docs: record v49.2.0 release`（`eb261fe`，已 push） |

```powershell
# 候选自检（仓库根 C:\DSH Game\github-publish）
node tools/build.mjs --check          # CHECK PASS（1,199,241 B / 9B163F80…D8BB / 64 模块）
node --test tools/build.test.mjs      # T1–T5 5/5
node tools/ci-smoke.mjs               # 13/13（锚点已为 v49.2.0 / 9B163F80…D8BB / 1199241）
# v492 冒烟（本地，需 Node ≥ 22 + 本机 Chrome/Edge；不在 CI）
node "C:\DSH Game\v492\qa\v492-smoke.mjs"   # 15/15
```

### QA 覆盖要点（`v492/qa/v492-smoke.mjs`，15 条）

- **A1** GL 结构：`underMesh` / `boardRim` / `floor FrontSide` / `scene.fog` / `baseMat` tile 贴图存在（A 组无额外断言）。
- **B1** billboard 几何 y 跨度 ≈ 1（ring / fire / muzzle / boss 四类实例几何不再贴地压扁）。
- **B2** 倾斜 70° + yaw 30°：环 `|quat·camQuat| ≈ 1` 且 `scale = (2rad, 2rad, 1)`。
- **C1** `refreshView + rebuildFilters + buildFloorCells` 同步 `grnd` 增量 **0**。
- **C2** `glFxOnExplode + glFxOnMuzzle + glFxUpdate` 一帧 → `parts / rings / fires / muzzleActive` 产生且 `grnd` 增量 **0**。
- **C3** `grndVis` 增量 **0** / `grnd()` **+1**。
- **C4** 同种子 `gl=1` vs `gl=0`：初始签名与 +90 帧签名**逐字节一致**（`same0=true, same1=true`）。
- **D1** `LB` + 右摇杆：`yaw > 30°`、`tilt < 20°` 且 `aim=false`。
- **D2** `LB` + D-pad 上：`zoom 1.4 → 1.73`。
- **D3** `LB + B` 复位 `0 / 33 / 1.4`。
- **D4** 无 `LB`：右摇杆仍瞄准（`PAD.aim=true, camMod=false`），相机不动（`yaw ≈ 0`）。
- **D5** 展示模式中手柄 `Start`（经 `v491CamTick` 补轮询 `pollGamepad`）退出展示、不弹暂停；回到可玩带 tilt。
- **E1** 触屏右摇杆瞄准过 YAW：`yaw=30°` 时屏幕向右推 → `P.tang ≈ −30°`（`−0.5236`；旧实现 0）。
- **E2** 2D 回退：`refreshView / rebuildFilters / buildFloorCells` 同样不消耗玩法随机流（同步增量 0）。
- **Z** 全程无页面异常 / console error。
- **结果**：`v492/v492-smoke-r3.log` → **`SUMMARY: pass=15 fail=0 total=15`**；旧 `v491/qa/freelook-smoke.mjs` 68/68（`v492/freelook-v492.log`）。

**测试适配（已填）**：v49 harness 副本版本锚 `v49.1.1` → `v49.2.0`（12 个 `.mjs`，备份 `v492/qa-backup-v49.1.1/`）；`v491/release` 刷新为 v49.2.0；旧断言零改动；`v492/run-qa.mjs r1` 16 步 / 18 套件 / **1,421 条全过（`allOk=true`）**，r1 无失败、无代码改动。

## 发布物（已回填）

| 项 | 状态 |
|---|---|
| 入口 `index.html`（候选） | **1,199,241 字节**，SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`；`<title>TINCAN · 铁罐 v49.2.0</title>`、`VER='v49.2.0'`；64 个 src 模块，scriptBytes 1,197,679（19,430 行） |
| 发布提交（哈希 / 标题 / 变更文件 / push） | **`4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`**（`4d5a3ab`）`Release TINCAN v49.2.0: 2.5D polish (GL board/sky polish, billboards, RNG isolation, gamepad camera, touch aim yaw), PWA v49.2.0, GitHub-only (itch stays v49.1.0)`；**5 files changed +19,471/−7**：`manifest.json` / `sw.js` / `package.json` / `index.v49.2.0.html`（新增）/ `dist/TINCAN-v49.2.0.zip`（新增）；**不改 `src/` 与 `index.html`**；**不更新 itch**；push `65e73b6..4d5a3ab main -> main`（提交链：`65e73b6` → `b536aa6` 实现 21 files +337/−115 → `39f5bd7` 候选文档 11 files +837/−67 → `4d5a3ab` 发布） |
| `index.v49.2.0.html` 入口副本 | **1,199,241 字节**，SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`（发布提交 `4d5a3ab` 新建；与 `index.html` 逐字节相等；线上 200） |
| `dist/TINCAN-v49.2.0.zip`（离线包 / GitHub Release 资产） | **1,355,170 字节**，SHA-256 `89B3EFE8522EBF3C10588CD26F0766D09C7DB66A95C3A2C1A49C43071D68FA65`；**17 条目** / 未压缩 **3,606,872 B**；`v492/publish/dist-manifest.json` builtAt `2027-01-01T17:43:03.610Z`；Release 资产 digest `sha256:89b3efe8522ebf3c10588cd26f0766d09c7db66a95c3a2c1a49c43071d68fa65`（与本地一致）；下载 URL <https://github.com/BlueSkyFpnd/TINCAN/releases/download/v49.2.0/TINCAN-v49.2.0.zip>；线上 200；**无 itch 包** |
| 根 `manifest.json` / `sw.js` / `package.json` | **已由发布提交 `4d5a3ab` 切到 v49.2.0**：`TINCAN 铁罐 v49.2.0`（1,406 B）/ `CACHE='tincan-v49.2.0'`、`CORE=['./index.html','./index.v49.2.0.html','./vendor/three.min.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png']`（1,063 B）/ `49.2.0`（448 B）；线上均 200 |
| GitHub Actions `smoke` / `pages build and deployment` | `smoke` run **53175213124** success（headSha `4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`）；`pages build and deployment` run **53175211707** success |
| GitHub Pages 线上（`index.html` / `index.v49.2.0.html` / 根 PWA / `dist/TINCAN-v49.2.0.zip` / `index.v49.1.1.html` / `index.v49.1.0.html` / `index.v48.1.0.html` 回退入口保留） | 2027-01-02 01:45–01:46 local curl（经代理）：`index.html` / `index.v49.2.0.html` 200 / 1,199,241 B / `9B163F80…D8BB`；`index.v49.1.1.html` 200 / 1,189,091 B / `74886648…F8EC4`；`index.v49.1.0.html` 200 / 1,180,252 B / `09CC96E8…9C8674`；`manifest.json` 200 / 1,406 B（`TINCAN 铁罐 v49.2.0`）；`sw.js` 200 / 1,063 B（`CACHE='tincan-v49.2.0'`、`CORE` 含 `./index.v49.2.0.html`）；`package.json` 200 / 448 B（`49.2.0`）；`dist/TINCAN-v49.2.0.zip` 200 / 1,355,170 B / `89B3EFE8…FA65`；`index.v48.1.0.html` 保留（1,128,095 B / `4D47D53E…44EE`，本轮未重列 curl） |
| GitHub Release `v49.2.0`（Latest / published 时间 / target / body 字符数 / 资产 digest / 下载 URL / 仓库描述） | **Latest**、非 draft / 非 prerelease、published **2027-01-01T17:45:37Z**、target `4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`、name「TINCAN v49.2.0」；说明 = `docs/RELEASE_NOTES_v49.2.0.md`（`gh` body **18,070 字符**）；资产 `TINCAN-v49.2.0.zip` 1,355,170 B / digest `sha256:89b3efe8522ebf3c10588cd26f0766d09c7db66a95c3a2c1a49c43071d68fa65`（与本地一致）；<https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.2.0>；仓库描述已更新：`TINCAN 铁罐 v49.2.0 — 2.5D polish: GL board underside/thickness/fog, camera-facing FX billboards, RNG isolation (same-seed parity across GL/2D), gamepad camera; free-look tilt 0–85° + X underside showcase; evolutions, custom challenge codes` |
| 线上真机冒烟（`ver=v49.2.0`、`title`、`renderGL`、`sw`、`tilt`、`yaw`、`__v491`、`tiltMax=85`、0 异常；含线上展示 180 / 退出验证） | `v492/shared/live-check-v492.mjs`（日志 `v492/shared/live-check-result.txt`）：`?auto=1&gl=1&wave=1&seed=43&lang=en` → mode=play wave=1 score=0 `ver=v49.2.0` lang=en `title="TINCAN v49.2.0"` `renderGL=true` `sw=true` tilt=33 yaw=0 `__v491=true` `tiltMax=85`；`exceptions=[] consoleErrors=[]`；截图 `v492/shared/live-v49.2.0-en.png` **821,695 B**。结构 / 隔离探测：`{under:true, underMap:true, rim:true, floorSide:0, fog:true, fogNear:1900, baseMap:true, fx:true, geoRing:1, geoFire:1, geoMuzzle:1, geoBoss:1, rngDeltaOnRefresh:0}`（newExceptions=[] newConsoleErrors=[]）。`__v491.setTarget('tilt',120)` → t=85 / COS_T=0.087 / SIN_T=0.996 / damp=false / showcase=false（0 异常）；`showcaseEnter()` → true，收尾后 t=180 / COS_T=−1 / SIN_T=0 / showcase=true / GL camera.y=−1800 / up.y=0；`showcaseExit()` → true，回到 t=85 / COS_T=0.087 / showcase=false / damp=false（0 异常）；截图 `v492/shared/live-v49.2.0-showcase180.png` **197,675 B** |
| itch.io | **不更新**（仍暂停；itch 停留 v49.1.0，见 [docs/ITCH_PAGE.md](ITCH_PAGE.md) §25 与 §24） |
| 发布记录 `docs/project/RELEASE_RECORD_v49.2.0.md` | 已回填发布实数（2027-01-02）；回填提交 `docs: record v49.2.0 release`（`eb261fe`，已 push） |

## 已知限制（摘要；详见 [KNOWN_LIMITATIONS_v49.2.0.md](KNOWN_LIMITATIONS_v49.2.0.md)）

- **随机流**：boot 兼容仅保 Heat 0 集成基线（auto 静止）路径；启动后视觉走私有流 —— 与 v49.1.1 具体某局结果可能不同（属修复）；`grnd()` 共享流本身仍在（boot 期与非视觉代码仍用）；私有流 `_grndVis` 种子固定 `0x51ED5EED`，不随对局种子变化（视觉观感一致，但不同对局视觉随机相同）。
- **Billboard 只覆盖 5 类**：粒子池（`pAlp / pAdd`：烟 / 尘 / 余烬 / 闪光）、弹壳、履带印、焦痕、水面 / 墙根仍贴地 / 2D；2D 回退不变。
- **GL 底板 rim / underMesh / fog 只在 GL 路径**：2D 回退不绘制 rim / underMesh / 雾 / base tile；`floorMat.side = FrontSide` 后顶面视角被地板遮住（underMesh 只在底面 / 镜像可见）。
- **手柄相机**：仅 `LB` 修饰键映射（右摇杆环绕 / 俯仰、D-pad 上 / 下缩放、`LB+B` 复位）；无独立手柄提示（沿用 HUD）；展示中只 `Start / Back / B` 退出、其余手柄动作屏蔽；`LB` 按住时右摇杆不瞄准、A 不冲刺。
- **触屏瞄准修正仅 yaw**（右半屏瞄准方向）；不改触屏移动 / 冲刺 / 双指手势。
- **R3 边界继承 v49.1.1**：可玩俯仰 0–85°、180° 展示固定仅键鼠 `X` 进入（展示中手柄可 `Start / Back / B` 退出、`LB+右摇杆` 转 yaw）/ `Esc` / 双击中键退出；85–90° 不可停；`OPT.tilt` 可玩带 0–85；旧档 `tilt>85` 夹 85°；2D 只 0–85° + 180°。
- **性能**：v49.2.0 已采样 **1 轮 60 s**（`v49.2-final-a-r1`）：avgFps **235.5**、p99.9 33.4 ms、max 175.1 ms、work mean 1.57 ms、calls 均 85.1（基线 82.9 / 73.5，+2.2 属同量级）、tris 均 10,487.3（基线 10,961 / 9,465）、heap max 29.01 MB、longtasks 3、pageErrors 0 → **与 v49.1.0 官方两轮 232.72 / 237.05 持平、无明显回归**；仅默认 tilt 33°、不移动相机（85° / 180° 展示与手柄相机未采样；`docs/perf/PERF_SUMMARY_v49.2.0.md`）。
- **发布后状态**：发布提交 / Actions / Pages / Release / 线上冒烟 / zip / 入口副本均已回填（发布提交 `4d5a3ab`）；回填提交 `docs: record v49.2.0 release` 已由 Lead commit/push（`eb261fe`）；85° / 180° 展示与手柄相机操作下的性能未采样。

## 升级与回退

- **玩家（GitHub Pages，发布后）**：刷新页面即可；PWA 首次刷新会在后台把 Service Worker 切到 `tincan-v49.2.0`（发布提交切换后），必要时再刷新一次。旧存档自动继承（无新键）；`tilt` 解析同 v49.1.1。
- **玩家（离线，已上线）**：下载 `dist/TINCAN-v49.2.0.zip`（1,355,170 字节 / `89B3EFE8…FA65`）或 GitHub Release `v49.2.0` 资产解压覆盖；旧存档自动继承。
- **itch**：**不更新**；itch 页面 / 包 / 描述 / 安装说明 / Devlog / 截图保持 v49.1.0 状态（v49.1.0 为 itch 上最后一个同步版本；v49.1.1 与 v49.2.0 均未动 itch）。
- **回退到 v49.1.1**：用 `index.v49.1.1.html`（**1,189,091 字节** / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`，保留）、`dist/TINCAN-v49.1.1.zip`（1,332,122 字节 / `B2ECF697B36DCEDD17563F92E2F92B70ED7570AD7A4BD2EB9048881A69C40023`）或 GitHub Release `v49.1.1`；仓库 / Pages 步骤、PWA 缓存与存档注意点见 [ROLLBACK_v49.2.0.md](ROLLBACK_v49.2.0.md)。
- 变更明细见 [CHANGELOG_v49.2.0.md](CHANGELOG_v49.2.0.md)；玩法说明见 [GAMEPLAY_zh.md](GAMEPLAY_zh.md) 末尾「v49.2.0 新增：2.5D 打磨」小节；工程说明见 [ENGINEERING_zh.md](ENGINEERING_zh.md) §6.8。
