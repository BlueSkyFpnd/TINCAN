# TINCAN v49.1.1 发布记录

> 发布日期：2027-01-02（Asia/Shanghai）｜ 类型：体验补丁「视角止血」——R3 相机语义（可玩俯仰 0–85° + 按 `X` 的 180°「看板底面展示」）+ 附带修复（GL `glToWorld` 近地平线保护、墙根锈带四向实例、GL `refreshView` 不重建 2D 缓存、`chooseLayout/OYW` 取 `|cos|`）
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.1.1（发布后生效）· itch：https://cest.itch.io/tincan（**停留 v49.1.0**）
> 状态：**发布候选（local-ready，仅 GitHub），尚未发布** —— 发布提交、Actions、Pages、GitHub Release `v49.1.1`、线上冒烟、`dist/TINCAN-v49.1.1.zip` 字节 / SHA、`index.v49.1.1.html` 字节、回填提交等**发布类字段全部待回填**（Lead 发布后回填本文与各 v49.1.1 文档）。
> **itch.io 同步自 v49.1.1 起暂停**：用户 2027-01-02 决定「itch.io 的同步版本更新就到这里吧…之后一段时间的版本我们同步到 GitHub 上就行了。itch.io 的话，等我再说明。」**v49.1.0 是 itch 上最后一个同步版本**；v49.1.1 只发 GitHub（Release / Pages / 文档），itch 页面 / 描述 / 安装说明 / Devlog / 截图 / 包**一律不动**，待用户另行说明。见 `docs/ITCH_PAGE.md` §24。
> 内容摘要、操作方式与已知限制详见 `docs/RELEASE_NOTES_v49.1.1.md`、`docs/CHANGELOG_v49.1.1.md`、`docs/KNOWN_LIMITATIONS_v49.1.1.md`（本文只记发布事实与核验数据）。

## 发布物

| 项 | 值 |
|---|---|
| 发布提交 | **待回填**（预期只动根 `manifest.json` / `sw.js` / `package.json` / 新增 `index.v49.1.1.html` / 新增 `dist/TINCAN-v49.1.1.zip`；**不改 `src/` 与 `index.html`**；**不更新 itch**；push 待回填） |
| 提交链（main 线性） | `decef21`（v49.1.0 Release）→ `dcaaf3f`（`docs: record v49.1.0 release`，文档回填）→ `f490181`（`docs: note v49.1.0 docs-backfill verification in release record`，补记 = 发布前 `origin/main`）→ v49.1.1 候选实现与文档（提交哈希**待回填**）→ **v49.1.1 发布提交（待回填）** → 文档回填提交（待回填） |
| 基线（上一正式版） | **v49.1.0**（发布提交 `decef219e4ce14fc3c94bff516926c5998f1c6e0`；入口 `index.v49.1.0.html` **1,180,252 B** / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`，64 模块 / scriptBytes 1,178,690 / 19,202 行，保留回退）；v49.0.0 内容包候选从未单独发布 |
| 候选入口 `index.html` | **1,189,091 字节**，SHA-256 `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`（单文件、离线；`<title>TINCAN · 铁罐 v49.1.1</title>`、`VER='v49.1.1'`；**64 个 src 模块**，scriptBytes **1,187,529**，**19,319 行**） |
| `index.v49.1.1.html`（入口副本） | **待回填**（发布提交新建；预期与 `index.html` 逐字节相等：1,189,091 B / `74886648…F8EC4`） |
| `dist/TINCAN-v49.1.1.zip`（离线包 / GitHub Release 资产） | **待回填**（字节 / SHA-256 / 条目数 / 未压缩大小 / Release digest / 下载 URL / manifest builtAt） |
| PWA 三件（候选阶段仍 v49.1.0） | 根 `manifest.json`（name「TINCAN 铁罐 v49.1.0」）/ `sw.js`（`CACHE='tincan-v49.1.0'`）/ `package.json`（`49.1.0`）；**发布提交切到 `TINCAN 铁罐 v49.1.1` / `CACHE='tincan-v49.1.1'`、`CORE` 含 `./index.v49.1.1.html` / `49.1.1`（字节与内容待回填）** |
| itch.io | **不更新**（同步暂停；itch 停留 v49.1.0——`tincan-html5-v49.1.0.zip` 1,220,935 B / `B608E3C5…5A7D`、`TINCAN-v49.1.0.zip` 1,317,599 B / `18FEA621…1007`、描述 v8、安装说明、Devlog `1951468`、18 张截图 + 封面均保持 v49.1.0） |

## 内容摘要（相对 v49.1.0）

1. **R3 相机语义（核心，`src/js/62-v491-freelook.js` 309 行 / 16,823 B；`02` 414 / 19,965；`08` 455 / 23,855；`36` 327 / 18,791；`63` 113 / 4,549）**
   - **可玩俯仰 0–85°**（`V491_TILT_MAX = 85`，`02-config.js`）：不再 360° 环绕；中键垂直拖动 0.22°/px 夹 0–85°（上拖到 0° 停、下拖到 85° 停）；`R` / `T` ±42°/s 到 0 / 85° 停；设置「视角倾斜」滑条 **0–85°**（点 50% → 42.5°、25% → 21.25°；箭头 ±3° 夹住：2−3→0、85+3→85、0−3→0）；触屏双指俯仰夹 0–85°；`?tilt=` 夹 0–85°；yaw 仍 360°（(−180,180] 归一、最短角差阻尼、滑条 −180..+180）。
   - **「看板底面展示」模式（180° 固定）**：真实对局中按 **`X`** 进入（暂停中 / 教程 / 挑战码浮层 / 面板打开 / demo 不触发；`X` 被 `OPT.keys` 占用则让位）；相机阻尼到 tilt 180° 正底视，**对局冻结**（`63` `frame()` 跳过 `update(dt)`：`S.t` / 敌我位置 / 分数 / 波次不推进，渲染与镜头阻尼继续），**屏蔽全部玩法输入**（左 / 右键、`Space` / `Enter` / 方向键、`P` / `Esc` 均不触发开火 / 冲刺 / 暂停；只保留中键旋转 yaw、`Q` / `E` 旋转 yaw、滚轮缩放）；HUD 改为「**看板底面展示 · 已暂停 · 视角 X° · 缩放 Z×**」+「**按 X / Esc / 双击中键 返回对局 · Q/E 旋转 · 滚轮 缩放**」；`X` / `Esc` 退出恢复进入前视角（yaw / tilt / zoom 阻尼回原值；展示中旋转的 yaw 也一并恢复），**双击中键 = 退出并复位** `0° / 33° / 1.4×`；展示独立于 `paused`（`Esc` 不弹暂停菜单），不写成绩 / 不动存档。
   - **存档**：展示期间 `OPT.tilt` 仅在内存 / 渲染中为 180；`saveOpt()` 落盘写回进入前可玩俯仰（不把 180 写进 `tincan.opt`）；读档 `tilt` 夹 0–85 + `isFinite` 保护（旧 v49.1.0 存档 `tilt > 85` 如 287 / 292 / 180 夹到 85°；双击中键复位 33°）；2D 回退同样只允许 0–85° 可玩 + 180° 展示。
   - **文案**：首用提示更新（「中键拖动可 360° 旋转；倾斜 0–85° 俯视可玩（R/T 俯仰）· 按 X 进入看板底面展示（暂停对局、不记成绩）…」）；`tincan.guide.camTip` 1 → **2**（老玩家再看一次）；HUD 提示行更新（含 `X 看板底面`）；`EN_V491` 五条整串；HUD / 提示仍 Canvas2D `fillText`。
2. **附带修复（同批）**
   - `02` `chooseLayout()` / `OYW`、`22` `refreshView()` 改 `COS_TA = |cos|`：tilt > 90°（展示 / 过渡）时 resize / 转屏布局与居中不再退化。
   - `41` `glToWorld()` 近地平线保护：`|COS_T| < 0.08` 或 `dir.y ≥ −0.06` → 返回 `GL.lastAim`（初值 `W/2, H/2`），90° 附近不再漂到极远 / 返回 `{0,0}`；可玩带 0–85° 正常（`|cos 85°| ≈ 0.087 > 0.08`）。
   - `41` `glUpdateWalls()` 墙根锈带**四向实例**（南 +Z / 北 −Z / 东 +X / 西 −X 各偏 0.35；东 / 西用 hash 的 `rz0`）；上限 4096 不变；修复 `|yaw| > 90°` 背面剔除看不到锈带。
   - `22` `refreshView()`：GL 路径（`RENDER_GL && GL`）只 `computeView()`、**不再 `rebuildFilters()`**（2D 缓存 GL 下不用；消除 GL 下拖相机收尾重建 2D 缓存的额外 `grnd` 消耗）；2D 回退仍重建。
   - **已知保留**：`grnd()` 随机流泄漏仍在（v49.2 计划修）；对局逻辑 / RNG 在「不动相机」路径与 v49.1.0 逐字节一致（`qa_v47_integration` 1.3–1.5 Heat0 === v46.0.0 须仍通过）；仅「GL 且拖过相机收尾」后随机数消耗与 v49.1.0 不同。
3. **未改**：玩法逻辑、`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11、`UPGS` 22、`V49_EVOS` 8、v49.0.0 内容（进化 / 自定义挑战码）、手柄行为（v49.2 才加手柄相机绑定）；无新 localStorage 键、无新外部资源。
4. **被取代**：v49.1.0 的俯仰 0–360° 环绕（90–270° 可玩底面、270–360° 倒挂区）不再存在。

## 实施过程（2027-01-02，Asia/Shanghai）

- v49.1.0 发布上线后，用户反馈：俯仰向上拖越过 0° 后画面上下倒挂（HUD 倾斜显示 287° / 292° 一带）。Lead 定 R3 相机语义：不再连续 360° 俯仰——可玩俯仰夹 0–85°（`V491_TILT_MAX=85`），底面观感改由按 `X` 的 180°「看板底面展示」提供（冻结对局、屏蔽玩法输入、不记成绩）。
- 实现落点：`src/js/02-config.js`（`V491_TILT_MAX=85`、`chooseLayout/OYW` 取 `COS_TA`、读档夹 0–85 + `isFinite`、`saveOpt()` 展示写回 + 展示判断内层 `try/catch`〔加载期旧档清洗早于 62 模块执行、`v491Showcase` TDZ 时按非展示模式落盘〕）、`src/js/08-input.js`（`camNormTilt` 夹 0–85、`camTiltCur()`、`X` 进入与展示输入屏蔽分支）、`src/js/36-pause-settings.js`（tilt 滑条 0–85 映射 / 箭头夹住）、`src/js/62-v491-freelook.js`（`v491ClampTilt`、展示模式 5 函数、新文案、`camTip=2`、HUD 两套、`__v491` 新键）、`src/js/63-main-loop.js`（展示冻结 `update(dt)`、`?tilt=` 夹 0–85）、`src/js/41-gl-scene-update.js`（`glToWorld` 近地平线保护、锈带四向实例）、`src/js/22-draw-cache-tiles.js`（`refreshView` GL 不重建 2D 缓存）、`src/js/00-core.js` / `src/template.html`（`VER` / `<title>` → v49.1.1）、`src/manifest.json` / `src/snapshot.json` / `index.html` / `tools/ci-smoke.mjs`（bump 与锚点）。
- 候选自检：`build --check` PASS（1,189,091 B / `74886648…F8EC4` / 64 模块）、`build.test` 5/5、`ci-smoke` 13/13；重写 `v491/qa/freelook-smoke.mjs` 为 **68 条（A–O 组）** 并跑出 **68/68 PASS**（旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`；结果 `v491/qa/freelook-smoke-results.json`、`at 2027-01-01T16:34:23.435Z`）。
- 全套回归：**r1**（修复前候选 1,188,929 B / `88D1AD9B…C489`；`v4911/run-qa-r1.log`、`v491/logs-r1/`）15 步 / 17 套件中 **armory2 98/99，唯一失败 T44**（加载期 `saveOpt()` 命中 `v491Showcase` TDZ → 旧档清洗未落盘）→ 已修（`02-config.js` `saveOpt()` 内层 `try/catch`）并重建；**r2**（最终候选 1,189,091 B / `74886648…F8EC4`；`node v491/run-qa.mjs r2`，`v4911/run-qa-r2.log`、`v491/logs-r2/`）**15 步 / 17 套件 / 1,406 条全过，`allOk=true`**（逐套件见验证数据表）；性能本次未重采样（沿用 v49.1.0 官方两轮 232.72 / 237.05）。
- 文档线（docs-v491）：新建 `docs/RELEASE_NOTES_v49.1.1.md`、`docs/CHANGELOG_v49.1.1.md`、`docs/KNOWN_LIMITATIONS_v49.1.1.md`、`docs/ROLLBACK_v49.1.1.md`、`docs/project/RELEASE_RECORD_v49.1.1.md`；`README.md` / `README.en.md` 切 v49.1.1 候选态（线上仍 v49.1.0、itch 同步暂停）；`docs/GAMEPLAY_zh.md` 更新操作 / 触屏 / 手柄条目并追加 v49.1.1 小节；`docs/ENGINEERING_zh.md` 更新模块统计 / 模块行 / §6.7；`docs/ITCH_PAGE.md` 文末追加 §24（§23 及以前不动）；不 commit / push（由 Lead 处理）。

## 验证数据（候选 `1,189,091 B / 74886648…F8EC4 / 64 模块 / 19,319 行`）

| 项 | 结果 |
|---|---|
| `node tools/build.mjs --check` | **PASS**（`index.html` == src 构建，bytes 1,189,091 / SHA `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `node tools/ci-smoke.mjs` | **13/13 PASS**（锚点已刷到 `v49.1.1` / `74886648…F8EC4` / `1189091`） |
| `v491/qa/freelook-smoke.mjs`（重写，A–O 组，真实 CDP） | **68/68 PASS**（`v491/qa/freelook-smoke-results.json`：`pass 68, fail 0, total 68`）；旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`；截图 `v491/qa/shots/freelook-{2d,gl}-tilt85.png`、`freelook-{2d,gl}-showcase180.png`、`freelook-gl-tilt0.png`、`freelook-2d-tilt0.png` 等 |
| 全套回归 r2（最终候选 1,189,091 B / `74886648…F8EC4`；`node v491/run-qa.mjs r2`，15 步 / 17 套件；`v4911/run-qa-r2.log`、`v491/logs-r2/`） | **ALL PASS —— 15 步 / 17 套件 / 1,406 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；freelook 68/68；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64（1.3–1.5 Heat0 逐字节 === v46.0.0）；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126（合计 89+132+13+68+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,406）。**r1（修复前候选 1,188,929 B / `88D1AD9B…C489`）**：armory2 98/99，唯一失败 T44（加载期 `saveOpt()` 命中 `v491Showcase` TDZ → 旧档清洗未落盘）→ 已修（`02-config.js` `saveOpt()` 内层 `try/catch`）并重建为最终候选。适配：版本锚 12 个 `.mjs`（备份 `v4911/qa-backup-v49.1.0/`）；`v491/release` 刷新为最终候选；freelook 重写 68 条（旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`）。 |
| 性能 | **未重采样 60 s live**；沿用 v49.1.0 官方两轮 `v49.1-final-e` avgFps **232.72** / `v49.1-final-f` **237.05**（RTX 4060 Laptop 2560×1600 QHD，默认 tilt 33°、60 s demo wave 1–6、不进行相机交互；p99.9 37.5 / 25.0 ms、work mean 1.59 / 1.38 ms、pageErrors 0 / 0；`docs/perf/PERF_SUMMARY_v49.1.0.md`）；v49.1.1 只减不增每帧渲染负担、不改渲染对象 / 管线 |

## 发布后核验（待回填）

| 项 | 状态 |
|---|---|
| GitHub Actions `smoke`（run id / headSha / created / 结论）与 `pages build and deployment`（run id / 结论） | **待回填** |
| Pages latest build（status / commit / created_at / updated_at / build_type） | **待回填** |
| GitHub Pages 线上 curl：`index.html`、`index.v49.1.1.html`、`index.v49.1.0.html`（回退仍 200）、`index.v48.1.0.html`（仍 200）、`manifest.json`（v49.1.1）、`sw.js`（`tincan-v49.1.1`、`CORE` 含 `./index.v49.1.1.html`）、`package.json`（`49.1.1`）、`dist/TINCAN-v49.1.1.zip`、`docs/RELEASE_NOTES_v49.1.1.md` | **待回填** |
| GitHub Release `v49.1.1`（Latest / published / target / name / body 字符数 / 资产 digest / 下载 URL / 仓库描述） | **待回填** |
| 线上真机冒烟（`ver=v49.1.1`、`title`、`renderGL`、`sw`、`tilt`、`yaw`、`__v491`、`tiltMax=85`、`exceptions=[]`、`consoleErrors=[]`；含线上 `X` 展示 / `applyTilt(180)` 验证与截图） | **待回填** |
| `index.v49.1.1.html` 字节 / 哈希；`dist/TINCAN-v49.1.1.zip` 字节 / SHA / 条目 / 未压缩大小 / builtAt | **待回填** |
| 文档回填（本次 v49.1.1 文档 + README×2 + ENGINEERING / GAMEPLAY / ITCH §24 的发布类字段；回填提交哈希 / push / 回填后线上二次核对） | **待回填** |
| itch.io | **不更新**（同步暂停；itch 停留 v49.1.0；包 / 描述 v8 / 安装说明 / Devlog `1951468` / 18 张截图 + 封面均不变） |
| 回退资产保留 | `index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`，仍应 200）、`dist/TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`）、GitHub Release `v49.1.0`；更早 `index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`）与 `dist/TINCAN-v48.1.0.zip`（1,215,716 B / `5D177FB5…508C`）保留；v49.0.0 无发布资产（未单独发布） |

## 回退

见 `docs/ROLLBACK_v49.1.1.md`：候选阶段无需回退；发布后回退到 v49.1.0——用 `index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）或 GitHub Release `v49.1.0` 的 `TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`）；`git revert` v49.1.1 发布提交 + 实现提交（哈希发布后回填；`main` 已推送，避免 `reset --hard`）；PWA 缓存名 `tincan-v49.1.1` → `tincan-v49.1.0`；**itch 无需动作**（停留 v49.1.0）；存档：`tincan.opt.tilt`（0–85）在 v49.1.0 合法、`tincan.guide.camTip=2` 无害（v49.1.0 判定 `>= 1` 即跳过）；回退会带回 v49.1.0 的俯仰 360° 环绕问题（含倒挂）。

## 回填说明（发布后由 Lead 回填）

1. 把本记录「发布物」「发布后核验」「回退」中的 **待回填** 换成发布实数（发布提交哈希 / 标题 / 变更文件 / push、Actions run、Pages build、线上 curl、Release、线上冒烟、`index.v49.1.1.html` 与 `dist/TINCAN-v49.1.1.zip` 字节 / SHA、回填提交）。
2. 同步回填 `docs/RELEASE_NOTES_v49.1.1.md`、`docs/CHANGELOG_v49.1.1.md`、`docs/KNOWN_LIMITATIONS_v49.1.1.md`、`docs/ROLLBACK_v49.1.1.md`、`README.md`、`README.en.md`、`docs/ENGINEERING_zh.md`、`docs/GAMEPLAY_zh.md`、`docs/ITCH_PAGE.md` §24 的发布类字段；**不要改 `docs/ITCH_PAGE.md` §23 及以前**，**不要动 itch.io 任何内容**。
3. 回填提交只动文档与 README（不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`）；回填后二次核对线上 `index.html` / `index.v49.1.1.html` 仍为 1,189,091 B / `74886648…F8EC4`、`index.v49.1.0.html` 仍 200。
4. 若 Lead 在发布前因 QA 修复改动代码：产物字节 / SHA、`src/snapshot.json`、`tools/ci-smoke.mjs` 锚点与全部 v49.1.1 文档里的候选指纹（1,189,091 / `74886648…F8EC4` / 64 模块 / 1,187,529 / 19,319 行）须统一更新。
