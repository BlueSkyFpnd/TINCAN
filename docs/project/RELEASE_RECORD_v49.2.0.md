# TINCAN v49.2.0 发布记录

> 发布日期：2027-01-02（Asia/Shanghai）｜ 类型：体验补丁「2.5D 打磨」——档位 1 GL 定向补齐（看板底板厚度 / 底面材质 / 板外远景 / 轻雾 + FX camera-facing billboard）+ 随机流泄漏修复（`grnd` 视觉私有流）+ 手柄相机绑定（`LB` 修饰键）+ 触屏右摇杆瞄准 YAW 修正
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.2.0（发布后生效）· itch：https://cest.itch.io/tincan（**停留 v49.1.0；itch 未动**）
> 状态：**发布候选（local-ready，仅 GitHub），尚未发布** —— 候选入口 `index.html` = **1,199,241 字节** / SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`；**发布提交、Actions、Pages、GitHub Release `v49.2.0`、线上冒烟、`dist/TINCAN-v49.2.0.zip` 字节 / SHA、`index.v49.2.0.html` 字节、回填提交等发布类字段待回填**（Lead 发布后回填本文与各 v49.2.0 文档）；**全套回归 r1 16 步 / 18 套件 / 1,421 条全过（`allOk=true`）；性能 1 轮 60 s avgFps 235.5（与基线持平、无明显回归）**。
> **itch.io 仍暂停同步**（用户规则）：**itch 停留 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch）；v49.2.0 只发 GitHub（Release / Pages / 文档），itch 页面 / 描述 / 安装说明 / Devlog / 截图 / 包**一律不动**，待用户另行说明。见 `docs/ITCH_PAGE.md` §25（与 §24）。
> 内容摘要、操作方式与已知限制详见 `docs/RELEASE_NOTES_v49.2.0.md`、`docs/CHANGELOG_v49.2.0.md`、`docs/KNOWN_LIMITATIONS_v49.2.0.md`（本文只记发布事实与核验数据）。

## 发布物

| 项 | 值 |
|---|---|
| 发布提交 | **待回填**（预期只动根 `manifest.json` / `sw.js` / `package.json` / 新增 `index.v49.2.0.html` / 新增 `dist/TINCAN-v49.2.0.zip`；**不改 `src/` 与 `index.html`**；**不更新 itch**；push 待回填） |
| 提交链（main 线性） | `54d1e53`（v49.1.1 Release）→ `5f2b0fa`（`docs: record v49.1.1 release …`，文档回填）→ `65e73b6`（`docs: note v49.1.1 docs-backfill verification in release record`，补记 = 发布前 `origin/main`）→ v49.2.0 候选实现与文档（提交哈希**待回填**）→ **v49.2.0 发布提交（待回填）** → 文档回填提交（待回填） |
| 基线（上一正式版） | **v49.1.1**（发布提交 `54d1e536746fa99c118b292ea941a5d7e3948c1a`；入口 `index.v49.1.1.html` **1,189,091 B** / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`，64 模块 / scriptBytes 1,187,529 / 19,319 行，保留回退；发布包 `dist/TINCAN-v49.1.1.zip` 1,332,122 B / `B2ECF697…0023`）；`index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）与 `index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`）继续保留；v49.0.0 内容包候选从未单独发布 |
| 候选入口 `index.html` | **1,199,241 字节**，SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`（单文件、离线；`<title>TINCAN · 铁罐 v49.2.0</title>`、`VER='v49.2.0'`；**64 个 src 模块**，scriptBytes **1,197,679**，**19,430 行**） |
| `index.v49.2.0.html`（入口副本） | **待回填**（发布提交新建；预期与 `index.html` 逐字节相等：1,199,241 B / `9B163F80…D8BB`） |
| `dist/TINCAN-v49.2.0.zip`（离线包 / GitHub Release 资产） | **待回填**（字节 / SHA-256 / 条目数 / 未压缩大小 / Release digest / 下载 URL / manifest builtAt） |
| PWA 三件（候选阶段仍 v49.1.1） | 根 `manifest.json`（name「TINCAN 铁罐 v49.1.1」）/ `sw.js`（`CACHE='tincan-v49.1.1'`）/ `package.json`（`49.1.1`）；**发布提交切到 `TINCAN 铁罐 v49.2.0` / `CACHE='tincan-v49.2.0'`、`CORE` 含 `./index.v49.2.0.html` / `49.2.0`（字节与内容待回填）** |
| itch.io | **不更新**（仍暂停；**itch 停留 v49.1.0**——`tincan-html5-v49.1.0.zip` 1,220,935 B / `B608E3C5…5A7D`、`TINCAN-v49.1.0.zip` 1,317,599 B / `18FEA621…1007`、描述 v8、安装说明、Devlog `1951468`、18 张截图 + 封面均保持 v49.1.0；v49.1.1 发布时亦未动 itch） |

## 内容摘要（相对 v49.1.1）

1. **A. GL 定向补齐（档位 1 第一段：看板 / 环境）**（`38-webgl-core.js` 621 → 676 行 / 38,108 → 42,711 B；`41` 287 → 289 行）
   - `boardRim`：北 / 南 / 西 / 东四条 `BoxGeometry` 边框，`thick=16` 世界 px、向外扩 `edge=5`，`y ∈ [−16.05, −0.05]`；`v492BoardLayout()` 在初始化与主题 / 尺寸变化（`floorSig`）时按 `W/H` 重排。
   - `underMesh` / `underMat`：朝下的底面材质（`MeshStandardMaterial` + 512² 程序化金属面板贴图：4×4 面板 + 接缝 + 铆钉 + 斜向加强筋，repeat `W/240 × H/240`）；`floorMat.side` 由 `DoubleSide` → **`FrontSide`**（底面展示 180° 与水面镜像相机由 `underMesh` 接管；顶面视角被地板遮住）。
   - `baseMat` tile：256² 程序化贴图（浅灰底 + 淡碎点 / 网格，随主题 `th.base` tint，repeat 随 `W+700 / H+700` 重算）——板外不再纯色。
   - `scene.fog = new THREE.Fog(色, 1900, 5600)`（随主题 base 色更新；只作用于内置标准 / 基础材质，不影响自定义 `ShaderMaterial` FX）。
   - 新增对象仅 **5 个 Mesh**（4 rim + 1 underMesh）。
2. **B. FX camera-facing billboard（5 类）**：炮口焰（`49` `glFxBuildMuzzlePool` + `50`：几何不 `rotateX(−π/2)`；`quaternion = camera.quaternion × qz(roll)`，`roll` 由炮管世界方向投影 `atan2(sy,sx)`；`scale=(len,wid,1)`）；冲击环 / 火球（`47` `quadGeo` + `50`：几何不旋转；`quaternion.copy(camera.quaternion)`、`scale=(2rad,2rad,1)`；火球 `rotateZ((fx*0.13+fy*0.07)%6.28)` 保留屏幕内自转）；BOSS 烟（`43` `glBossArtInit/glBossFxPose`：`camera.quaternion × qz(自转角)`、`scale=(sz*1.28,sz*0.92,1)`）；点光光晕（`51`：GL FX 下 `drawImage(img, p.x−r*Z, p.y−r*Z, 2rZ, 2rZ)` 正圆，非 GL FX 保持椭圆）。**未纳入**：烟 / 尘 / 余烬 / 闪光粒子池（`pAlp/pAdd`）、弹壳（`48` 自有确定性序列）、履带印、焦痕、水面 / 墙根；2D 回退不变。
3. **C. 随机流泄漏修复（`grnd` 共享流）**：`06-art-tokens.js`（482 → 490 行）新增 `_grndVis = grndMake(0x51ED5EED)`、`v492BootCompat = true`、`grndVis()`、`rndV/rndiV`；`02` `fit()` shade、`22` shade 与 `buildFloorCells`（每格 4 次）、`49` `glFxOnExplode` 两处 `rnd`、`50` 履带尘 `grnd/rnd` 改走视觉私有流（`39/43/48` 原为自有确定性序列）；`63-main-loop.js` 在 `fit(); rebuildFilters();` 之后置 `v492BootCompat = false`（启动期保持旧消耗以维持 v46.0.0 集成基线逐字节：探针 load 28,141 次、+120 帧 28,426、+540 帧 29,817，与 v49.1.1 完全一致）。效果：`refreshView` / `rebuildFilters` / `buildFloorCells` 不再消耗玩法随机数（GL 与 2D；旧版 2D 每次 refreshView / rebuildFilters 各 +1,576 次 `grnd`）；GL 尘 / 爆炸不再扰动玩法流；**同种子 `gl=1` vs `gl=0` 初始与 +90 帧签名逐字节一致**；**与 v49.1.1 具体某局相比因旧泄漏移除可能不同（属修复）**；Heat 0 集成基线（auto 静止）仍逐字节 === v46.0.0。
4. **D. 手柄相机绑定**：`08-input.js`（455 → 469 行）`PAD.camMod` = `LB`（button 4）按住：右摇杆环绕 110°/s、俯仰 55°/s（死区 0.22）；D-pad 上 / 下缩放 0.55/s 连续累积；`LB+B` 相机复位 `0/33/1.4`；`LB` 按住时右摇杆不瞄准（`PAD.aim=false`）、`A` 不冲刺。不按 `LB` 时右摇杆仍瞄准、D-pad / 左摇杆移动照旧。`62-v491-freelook.js`（309 → 320 行）`v491CamTick` 接入相机修饰分支并在展示模式中补调 `pollGamepad()`（Start / Back / B 退出展示，不弹暂停、不触发其它手柄动作；LB+右摇杆仍转 yaw，tilt 固定 180°；其余手柄动作屏蔽）。`34-qa-hooks.js`（209 → 210 行）`padInfo()` 增 `camMod / camX / camY / camZoom`（附加字段）。`LB` 不进 `OPT.keys`（仍 9 动作）；无独立手柄提示（沿用 HUD）。
5. **E. 触屏右摇杆瞄准过 YAW 修正**（`12-player.js` 238 → 240 行）：`want = atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)`（与手柄 `PAD.ang` 同式；原实现漏 yaw 变换，`yaw≠0` 时触屏瞄准偏离）。
6. **未改**：玩法数值 / AI / 波次 / 卡牌 / 进化 / 自定义码 / 存档结构 / `OPT.keys` 9 动作 / 设置 19 行 / 成就 11 / 军械库 11 件 295 / `V48_MODS` 11 / `UPGS` 22 / `V49_EVOS` 8；2D 回退视觉；R3 相机语义（0–85° 可玩 + `X` 180° 展示、2D 同限）；无新 localStorage 键、无新外部资源。

## 实施过程（2027-01-02，Asia/Shanghai）

- 在 v49.1.1 已发布（`54d1e53` / 文档回填 `5f2b0fa` / 补记 `65e73b6`）基础上，Lead 实施「2.5D 打磨」档位 1 第一段：A GL 定向补齐（`38-webgl-core.js` / `41`）与 B FX billboard（`43 / 47 / 49 / 50 / 51`）；C 随机流修复（`06-art-tokens.js` 私有流、`02 / 22 / 49 / 50` 视觉消费切换、`63` boot 兼容开关）；D 手柄相机（`08 / 34 / 62`）；E 触屏 yaw 修正（`12`）；bump v49.2.0（`00-core` / `template` / `manifest` / `snapshot` / `index.html` / `ci-smoke`）。
- 候选自检：`build --check` PASS（1,199,241 B / `9B163F80…D8BB` / 64 模块）、`build.test` 5/5、`ci-smoke` 13/13；新 `v492/qa/v492-smoke.mjs` **15 条** → **15/15 PASS**（`v492/v492-smoke-r3.log`：`SUMMARY: pass=15 fail=0 total=15`）；旧 `v491/qa/freelook-smoke.mjs` **68/68 PASS**（`v492/freelook-v492.log`）。
- 全套回归 `v492/run-qa.mjs r1`（**16 步 / 18 套件**；日志 `v492/run-qa-r1.log`、`v492/logs-r1/`）：**ALL PASS —— 16 步 / 18 套件 / 1,421 条全过，`allOk=true`**（verify-v491 ALL PASS：qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13；freelook 68/68；v492 15/15；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64〔1.3–1.5 Heat 0 逐字节 === v46.0.0 仍过〕；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126；合计 1,421）；测试适配：v49 harness 副本版本锚 `v49.1.1` → `v49.2.0`（12 个 `.mjs`，备份 `v492/qa-backup-v49.1.1/`）；`v491/release` 刷新为 v49.2.0 候选；旧断言零改动；r1 无失败、无代码改动。
- 性能：**已采样 1 轮 60 s**（`v49.2-final-a-r1`；`v46.1/perf/perf-spike.mjs`，2560×1600@1 / qlt=2 / gl=1 / yaw=40 / demo=1 / wave=1 / art=rustforge / seed=43 / warm=2s；日志 `v492/perf/perf-a.log`、原始 `v492/perf/raw/v49.2-final-a-r1.{raw,summary}.json` + `.cpuprofile`；`docs/perf/PERF_SUMMARY_v49.2.0.md`）：avgFps **235.5**、frames 14,151 / sampledMs 60,090.1、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 4.3 / 33.4 / 175.1 ms**、work mean **1.57**（p50 1.3 / p99 3.2 / p99.9 36.6 / max 176.1）、gap mean 2.66、calls 均 **85.1**（p50 75 / p95 171 / max 200）、tris 均 **10,487.3**（p50 9,584 / p95 22,314 / max 25,190）、longtasks **3**、longFrames>50ms 5（totalMs 521.2，work share 1.67%）、heap min 13.22 / first 15.64 / last 24.12 / max **29.01 MB**、pageErrors 0 / probeErrors 0 / ltErr null、loadMs 4,990、elapsed 67.74 s、finalState mode play / wave 6 / kills 32 / score 695 / simT 62.41 / title「TINCAN · 铁罐 v49.2.0」/ perfOpt 2 / art A / gl hdrEnabled true / programs 34 / geometries 77 / textures 38、wavesSeen 1–6、modeMs play 54,958.5 / cards 122.2 / between 4,948.8。对比 v49.1.0 官方两轮 avgFps 232.72 / 237.05、p99.9 37.5 / 25.0、max 183.3 / 179.1、work mean 1.59 / 1.38、calls 均 82.9 / 73.5（p95 171 / 115；max 218 / 126）、tris 均 10,961 / 9,465（max 30,810 / 16,506）、heap max 28.25 / 29.87、longtasks 6 / 2 → **持平、无明显回归**（calls 均 +2.2 属同量级）；仅 1 轮、仅默认 tilt 33°、不移动相机（85° / 180° / 手柄相机未采样）；v49.1.1 未重采样。
- 文档线（docs-v491）：新建 `docs/RELEASE_NOTES_v49.2.0.md`、`docs/CHANGELOG_v49.2.0.md`、`docs/KNOWN_LIMITATIONS_v49.2.0.md`、`docs/ROLLBACK_v49.2.0.md`、`docs/perf/PERF_SUMMARY_v49.2.0.md`、`docs/project/RELEASE_RECORD_v49.2.0.md`；`README.md` / `README.en.md` 切 v49.2.0 候选态（线上仍 v49.1.1、itch 停留 v49.1.0）；`docs/GAMEPLAY_zh.md` 追加 v49.2.0 小节；`docs/ENGINEERING_zh.md` 更新头注 / §4 统计 / 模块行 / 新增 §6.8；`docs/ITCH_PAGE.md` 文末追加 §25（§24 及以前不动）；不 commit / push（由 Lead 处理）。

## 验证数据（候选 `1,199,241 B / 9B163F80…D8BB / 64 模块 / 19,430 行`）

| 项 | 结果 |
|---|---|
| `node tools/build.mjs --check` | **PASS**（`index.html` == src 构建，bytes 1,199,241 / SHA `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `node tools/ci-smoke.mjs` | **13/13 PASS**（本地；锚点已刷到 `v49.2.0` / `9B163F80…D8BB` / `1199241`；CI run 待回填） |
| `v492/qa/v492-smoke.mjs`（新，15 条：A1 / B1 / B2 / C1–C4 / D1–D5 / E1 / E2 / Z） | **15/15 PASS**（`v492/v492-smoke-r3.log`：`SUMMARY: pass=15 fail=0 total=15`） |
| `v491/qa/freelook-smoke.mjs`（旧 68 条，v49.2.0 候选） | **68/68 PASS**（`v492/freelook-v492.log`：`pass=68 fail=0 total=68`） |
| 全套回归 r1（`v492/run-qa.mjs r1`，**16 步 / 18 套件**；`v492/run-qa-r1.log`、`v492/logs-r1/`） | **ALL PASS —— 16 步 / 18 套件 / 1,421 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；freelook 68/68；v492 15/15；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64（1.3–1.5 Heat 0 逐字节 === v46.0.0 仍过）；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126（合计 1,421）；适配：版本锚 v49.1.1 → v49.2.0（12 个 .mjs，备份 `v492/qa-backup-v49.1.1/`）；`v491/release` 刷新；旧断言零改动；r1 无失败、无代码改动 |
| 性能 | **已采样 1 轮 60 s**（`v49.2-final-a-r1`；avgFps **235.5**、p99.9 33.4 ms、max 175.1 ms、work mean 1.57 ms、calls 均 85.1、tris 均 10,487.3、heap max 29.01 MB、longtasks 3、pageErrors 0 / probeErrors 0、loadMs 4,990、wave 6；对比 v49.1.0 官方两轮 232.72 / 237.05 持平、无明显回归）；仅默认 tilt 33°、不移动相机；85° / 180° / 手柄相机未采样；`docs/perf/PERF_SUMMARY_v49.2.0.md` |
| 截图 | `v492/probe/shots/v492-gl-{default33,fx,tilt70,tilt85,showcase180}.png`、`v492/probe/shots/v492-2d-default33.png`、`v492/qa/shots/v492-gl-tilt70-fx.png`、`v492/qa/shots/v492-2d-default33.png` |
| 日志 / 原始数据 | `v492/v492-smoke-r3.log`、`v492/freelook-v492.log`、`v492/run-qa-r1.log`、`v492/logs-r1/`、`v492/probe/`、`v492/qa/`；适配备份 `v492/qa-backup-v49.1.1/` |

## 发布后核验（待回填）

| 项 | 状态 |
|---|---|
| GitHub Actions `smoke`（run id / headSha / created / 结论）与 `pages build and deployment`（run id / 结论） | **待回填** |
| Pages latest build（status / commit / created_at / updated_at / build_type） | **待回填** |
| GitHub Pages 线上 curl：`index.html`、`index.v49.2.0.html`、`index.v49.1.1.html`（回退仍 200）、`index.v49.1.0.html`、`index.v48.1.0.html`、`manifest.json`（v49.2.0）、`sw.js`（`tincan-v49.2.0`、`CORE` 含 `./index.v49.2.0.html`）、`package.json`（`49.2.0`）、`dist/TINCAN-v49.2.0.zip`、`docs/RELEASE_NOTES_v49.2.0.md` | **待回填** |
| GitHub Release `v49.2.0`（Latest / published / target / name / body 字符数 / 资产 digest / 下载 URL / 仓库描述） | **待回填** |
| 线上真机冒烟（`ver=v49.2.0`、`title`、`renderGL`、`sw`、`tilt`、`yaw`、`__v491`、`tiltMax=85`、`exceptions=[]`、`consoleErrors=[]`；含线上展示 180 / 退出验证与截图） | **待回填** |
| `index.v49.2.0.html` 字节 / 哈希；`dist/TINCAN-v49.2.0.zip` 字节 / SHA / 条目 / 未压缩大小 / builtAt | **待回填** |
| 文档回填（本次 v49.2.0 文档 + README×2 + ENGINEERING / GAMEPLAY / ITCH §25 的发布类字段；r1 与性能结果已填；回填提交哈希 / push / 回填后线上二次核对） | **待回填** |
| itch.io | **不更新**（仍暂停；**itch 停留 v49.1.0**；包 / 描述 v8 / 安装说明 / Devlog `1951468` / 18 张截图 + 封面均不变；v49.1.1 发布时亦未动 itch） |
| 回退资产保留 | `index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）、`dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）、GitHub Release `v49.1.1`；更早 `index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）、`index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`）与 `dist/TINCAN-v49.1.0.zip` / `TINCAN-v48.1.0.zip` 保留；v49.0.0 无发布资产（未单独发布） |

## 回退

见 `docs/ROLLBACK_v49.2.0.md`：候选阶段无需回退；发布后回退到 v49.1.1——用 `index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）或 GitHub Release `v49.1.1` 的 `TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）；`git revert` v49.2.0 发布提交 + 实现提交（哈希发布后回填；`main` 已推送，避免 `reset --hard`）；PWA 缓存名 `tincan-v49.2.0` → `tincan-v49.1.1`；**itch 无需动作**（一直停留 v49.1.0）；存档：结构两版一致，`tincan.opt` 的 yaw / tilt / zoom 字段不变、`tincan.guide.camTip=2` 无害；回退会带回旧随机流泄漏（拖相机 / 缩放 / 重排消耗玩法随机数、gl1 vs gl0 可能不一致）、触屏 yaw 缺陷与无手柄相机绑定。

## 回填说明（发布后由 Lead 回填）

1. 把本记录「发布物」「发布后核验」「回退」中的 **待回填** 换成发布实数（发布提交哈希 / 标题 / 变更文件 / push、Actions run、Pages build、线上 curl、Release、线上冒烟、`index.v49.2.0.html` 与 `dist/TINCAN-v49.2.0.zip` 字节 / SHA、回填提交）；（全套回归 r1 逐套件结果与 `docs/perf/PERF_SUMMARY_v49.2.0.md` 性能数字已回填；回填时只需核对与新实数一致，勿再留 r1 / 性能「待回填」。）
2. 同步回填 `docs/RELEASE_NOTES_v49.2.0.md`、`docs/CHANGELOG_v49.2.0.md`、`docs/KNOWN_LIMITATIONS_v49.2.0.md`、`docs/ROLLBACK_v49.2.0.md`、`README.md`、`README.en.md`、`docs/ENGINEERING_zh.md`、`docs/GAMEPLAY_zh.md`、`docs/ITCH_PAGE.md` §25 的发布类字段（r1 / 性能已填，无需再动）；**不要改 `docs/ITCH_PAGE.md` §24 及以前**，**不要动 itch.io 任何内容**。
3. 回填提交只动文档与 README（不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`）；回填后二次核对线上 `index.html` / `index.v49.2.0.html` 仍为 1,199,241 B / `9B163F80…D8BB`、`index.v49.1.1.html` 仍 200。
4. 若 Lead 在发布前因 QA 修复改动代码：产物字节 / SHA、`src/snapshot.json`、`tools/ci-smoke.mjs` 锚点与全部 v49.2.0 文档里的候选指纹（1,199,241 / `9B163F80…D8BB` / 64 模块 / 1,197,679 / 19,430 行）须统一更新；模块行 / 字节以 `src/manifest.json` 为准。
