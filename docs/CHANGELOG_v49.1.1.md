# TINCAN v49.1.1 CHANGELOG

> 发布日期：2027-01-02 · 状态：**已发布（2027-01-02，GitHub 上线；itch 未动）**（发布提交 `54d1e53` / `54d1e536746fa99c118b292ea941a5d7e3948c1a`，已 push `f490181..54d1e53 main -> main`；Actions `smoke` run `53170322093` success、`pages build and deployment` run `53170320422` success、Pages `built@54d1e53`、GitHub Release `v49.1.1` Latest（published 2027-01-01T17:06:09Z）；**含最终版本指纹的地址仅 GitHub，itch 未动**）· 基线：上一正式版 **v49.1.0**（发布提交 `decef21`；文档回填 `dcaaf3f`、补记 `f490181`）；v49.0.0 内容包（进化/合成 + 自定义挑战码 UGC）候选从未单独发布，已包含在 v49.1.0 / v49.1.1 中。
> **itch.io 同步自 v49.1.1 起暂停**（用户 2027-01-02 决定）：v49.1.0 是 itch 上最后一个同步版本，itch 停留在 v49.1.0；v49.1.1 只发 GitHub（Release / Pages / 文档）， itch 页面 / 描述 / 安装说明 / Devlog / 截图 / 包一律不动。见 [docs/ITCH_PAGE.md](ITCH_PAGE.md) §24。
> 入口 `index.html`（= `index.v49.1.1.html`）：**1,189,091 字节**，SHA-256 `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`；**64 个 src 模块**，scriptBytes **1,187,529**（**19,319 行**）；`src/snapshot.json`：`version=v49.1.1`、`bytes=1189091`、`sha256=74886648…F8EC4`、`scriptInnerBytes=1187529`、`modules=64`
> **v49.1.0 的「俯仰 0–360° 环绕」语义（含 90–270° 可玩底面与 270–360° 倒挂区）已被 v49.1.1 取代**：现行语义为 **R3 —— 可玩俯仰 0–85° 夹住 + 按 `X` 的 180°「看板底面展示」**。

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| 线上基线（发布前） | `f490181` | `docs: note v49.1.0 docs-backfill verification in release record`；`origin/main` = v49.1.0 发布提交 `decef21` → 文档回填 `dcaaf3f` → 补记 `f490181`；线上 v49.1.0（GitHub Pages / Release / itch） |
| v49.1.1 实现 | **`97dd30f`** | R3 相机语义 + 附带修复（13 files，+398 / −164）：`src/js/{00-core,02-config,08-input,22-draw-cache-tiles,36-pause-settings,41-gl-scene-update,62-v491-freelook,63-main-loop}.js`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`、`tools/ci-smoke.mjs`、`index.html` |
| v49.1.1 候选文档 | **`e342fe5`** | `docs: v49.1.1 release candidate docs (R3 camera semantics + underside showcase + side fixes; r2 regression 1,406 checks pass; itch sync paused, stays v49.1.0)`（10 files，+812 / −71；只动文档与 README） |
| **发布** | **`54d1e53`** | `Release TINCAN v49.1.1: perspective first-aid (R3 camera: playable tilt 0-85 deg, X 180-deg underside showcase), layout/aim/rust-band/GL-refresh fixes, PWA v49.1.1, GitHub-only (itch stays v49.1.0)`（`54d1e536746fa99c118b292ea941a5d7e3948c1a`）：**5 files changed +19,360 / −7**——`manifest.json` / `sw.js` / `package.json` / `index.v49.1.1.html`（新增）/ `dist/TINCAN-v49.1.1.zip`（新增）；不改 `src/` 与 `index.html`；**不更新 itch**；已 push `f490181..54d1e53 main -> main` |
| 文档 | 本文等 5 份新文档 + README×2 / ENGINEERING / GAMEPLAY / ITCH §24 | `RELEASE_NOTES_v49.1.1.md`、`CHANGELOG_v49.1.1.md`、`KNOWN_LIMITATIONS_v49.1.1.md`、`ROLLBACK_v49.1.1.md`、`project/RELEASE_RECORD_v49.1.1.md`（发布后已回填）；v49.1.0 旧文档未改内容 |
| 回填提交 | **`5f2b0faf67ce7cbc0a5926fb672db4a1f1e921bd`**（`5f2b0fa`，`docs: record v49.1.1 release`，10 files +154/−151；只动文档与 README）；Actions smoke `53171184473` success / pages `53171181901` success，Pages `built@5f2b0fa`（updated_at 2027-01-01T17:12:14Z）；回填后线上二次核对不变（1,189,091 B / `74886648…F8EC4`）→ 补记提交（`docs: note v49.1.1 docs-backfill verification in release record`） |

## Added

### R3 相机语义（`src/js/62-v491-freelook.js` 309 行 / 16,823 B；`02-config.js` 414 行 / 19,965 B；`08-input.js` 455 行 / 23,855 B；`36-pause-settings.js` 327 行 / 18,791 B；`63-main-loop.js` 113 行 / 4,549 B）

- **可玩俯仰 0–85°**：`02-config.js` 新增 `const V491_TILT_MAX = 85`；`62` 新增 `v491ClampTilt(d)`（`[0, V491_TILT_MAX]`，`v491NormTilt` 改为委托它）；`08` 的 `camNormTilt(d)` 改为夹 `[0, V491_TILT_MAX]`（不再归一到 [0,360)）；新增 `camTiltCur()`（展示 / 退出过渡允许 0–180，正常玩法夹 0–85）。所有入口两端夹住：
  - 中键拖动垂直 `tilt += dy_UI × 0.22°/px` **夹在 0–85°**（向上拖到 0° 停、向下拖到 85° 停；展示中忽略垂直拖动）；
  - `R` / `T` 键 `±42°/s`，**到 0° / 85° 停**（展示中 R/T 被忽略）；
  - 设置 →「视角倾斜」滑条改为 **0–85°**：`optVal('tilt') = camNormTilt(tilt)/85`（点 50% → 42.5°、25% → 21.25°）；拖动 `t × 85` → `v491CamSetTarget('tilt', …)`；箭头 **±3° 夹住**（2−3→0、85+3→85、0−3→0）；显示 `round(clamp(tilt, 0, 85))°`；
  - 触屏双指俯仰 `camNormTilt(g.tilt0 + (midY − g.midY0) × 0.12)` **夹 0–85°**（展示中忽略）；
  - `?tilt=度` → `camNormTilt(tq)` 夹 0–85°（`63-main-loop.js`）。
  - **yaw 仍 360°**：`(-180,180]` 归一、最短角差阻尼、滑条 −180..+180、触屏双指 yaw 360°、`?yaw=` 同前。
- **「看板底面展示」模式（180° 固定）**：`62` 新增状态 `v491Showcase` / `v491ShowPrev`、`v491ShowcaseActive()`、`v491ShowcaseSavedTilt()`、`v491ShowcaseEnter()`、`v491ShowcaseExit()`：
  - **进入**：真实对局中按 `X`（`08-input.js` keydown：`!e.repeat && !v491KeyBusy('KeyX') && v491ShowcaseEnter()`；`v491ShowcaseEnter` 要求 `S.mode==='play'`、`!paused`、`tutorialStep<0`、`!TUT.active`、`!v48CodeInputOpen`、`!demo`）；记录 `v491ShowPrev = {yaw, tilt（夹 0–85）, zoom}`，清空 `keys` / `mouse.down` / `stick.left` / `stick.right` / `activeTouch` / `camGesture`，`camT.tilt = 180`、`camDampActive = true`、`v491DirtyView = true`、`v491HudT = 2.2`。
  - **冻结对局**：`63-main-loop.js` `frame()`：`if(!(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive())) update(dt)` —— `S.t` / 敌我位置 / 弹幕 / 分数 / 波次不推进；`v491CamTick` / `updateCamDamping` / `musicUpdate` / `draw()` 继续。
  - **输入屏蔽**：`08-input.js` keydown 顶部新增展示分支——`Esc` / `X` = 退出（`v491ShowcaseExit()`）；`Q/E/R/T` 写入 `keys`（Q/E 转 yaw、R/T 被 `v491CamTick` 忽略）；`Space/Enter/方向键` 仅 `preventDefault`；其余键吞掉（不触发开火 / 冲刺 / 暂停 / 模式面板）。pointerdown 展示分支只放行中键（`e.button === 1 → v491CamDown`，可旋转 yaw / 双击退出并复位），其余点击忽略（左 / 右键不设 `mouse.down`、不点 UI、不暂停）。
  - **HUD**：`V491_TXT` 新增 `hudShow = '看板底面展示 · 已暂停 · 视角 {y}° · 缩放 {z}×'`、`hudShowHint = '按 X / Esc / 双击中键 返回对局 · Q/E 旋转 · 滚轮 缩放'`；`v491DrawCamHud()` 按 `v491Showcase` 切换两套文案；仍 Canvas2D `fillText`。
  - **退出**：`X` / `Esc` → `v491ShowcaseExit()`：恢复 `v491ShowPrev` 的 `{yaw, tilt, zoom}`（`camT` 目标，阻尼回原值；展示中旋转过的 yaw 也一并恢复），`v491DirtyView = true`、`v491HudT = 1.8`；双击中键 → `v491CamDown` 双击分支 → `v491CamReset()`（展示中先 `v491ShowcaseExit()` 再设 `0 / 33 / 1.4`）。不弹暂停菜单（独立于 `paused`），不写成绩 / 不写 `tincan.run` / `tincan.history`。
  - **存档**：展示期间 `OPT.tilt` 仅在内存 / 渲染中为 180；`02-config.js` `saveOpt()` 在 `v491ShowcaseActive()` 时写回 `v491ShowcaseSavedTilt()`（夹 0–85）—— 不把 180 写进 `tincan.opt`；读档 `OPT.tilt = clamp(o.tilt, 0, V491_TILT_MAX)` 且 `isFinite` 保护（非数 → 33）——旧 v49.1.0 存档 `tilt > 85`（287 / 292 / 180 等）夹到 85°。
- **文案**：`V491_TXT.tip` → 「新：中键拖动可 360° 旋转；倾斜 0–85° 俯视可玩（R/T 俯仰）· 按 X 进入看板底面展示（暂停对局、不记成绩）· 滚轮缩放 · Q/E 旋转 · 双击中键复位」；`hudHint` → 「中键拖动 旋转/俯仰(0–85°) · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · X 看板底面 · 双击中键 复位」；`EN_V491` 同步为五条整串（`Orbit {y}° · Tilt {t}° · Zoom {z}×`、`Middle-drag orbit/tilt (0–85°) · Wheel zoom · Q/E rotate · R/T tilt · X underside · Double-click middle reset`、`Underside showcase · Paused · Orbit {y}° · Zoom {z}×`、`X / Esc / double-click middle to resume · Q/E rotate · Wheel zoom`、新 tip `New: middle-drag for 360° orbit; playable tilt 0–85° (R/T tilt) · press X for the underside showcase (run paused, not scored) · wheel zoom · Q/E rotate · double-click middle reset`）+ 3 个标签词；`tincan.guide.camTip` 1 → **2**（`v491Guide()` 仅 `camTip >= 2` 跳过 → 老玩家会再看一次；仍合并写保留已有字段，`?auto=1` / `?demo=1` / `?perf=1`、demo、教学关不弹）。
- **钩子**：`window.__v491` 保留全部旧键并新增 `showcaseEnter / showcaseExit / showcaseActive / tiltMax: 85`；`v491CamState()` 新增 `showcase / showcasePrev`。

### 附带修复（同批）

- **`02-config.js` `chooseLayout()` / `fit()` 的 `OYW`、`22-draw-cache-tiles.js` `refreshView()` 改用 `COS_TA`（\|cos\|）**：`gh = floor(devH/(T·k·COS_TA))`、`fill` 评分、`OYW = floor((devH − H·K·COS_TA)/2)` —— tilt > 90°（展示 / 过渡）时 resize / 转屏布局与居中不再退化（旧代码用带符号 `COS_T` 会反号）。
- **`41-gl-scene-update.js` `glToWorld()` 近地平线保护**：`const last = GL.lastAim || (GL.lastAim = {x:W/2, y:H/2}); if(Math.abs(COS_T) < 0.08 || !(dir.y < −0.06)) return {x:last.x, y:last.y};` 有效交点 `isFinite` 后写回 `lastAim` —— 90° 附近不再漂到极远 / 返回 `{0,0}`；可玩带 0–85° 内 `|cos 85°| ≈ 0.087 > 0.08` 正常工作。
- **`41-gl-scene-update.js` `glUpdateWalls()` 墙根锈带四向实例**：每面锈墙 4 片——南 `+Z`（`pz + T/2 + 0.35`、旋转 0）、北 `−Z`（`pz − T/2 − 0.35`、旋转 π）、东 `+X`（`px + T/2 + 0.35`、旋转 π/2、z 用 `rz0`）、西 `−X`（`px − T/2 − 0.35`、旋转 −π/2、z 用 `rz0`）；`rz0 = pz + (_ar(gx·7.13 + gy·3.91 + 1.7) − 0.5) · (T − rw2)`；循环 `for(let side = 0; side < 4 && nr < 4096; side++)`；上限 4096 不变（每面锈墙 4 片，`nr < 4096` 截断）；修复原仅 +Z 朝南、`|yaw| > 90°` 被背面剔除看不到锈带。不写 per-instance 颜色（沿用与基线一致的渲染路径）。
- **`22-draw-cache-tiles.js` `refreshView()` GL 路径不重建 2D 缓存**：`computeView()` 之后 `if(!(typeof RENDER_GL !== 'undefined' && RENDER_GL && typeof GL !== 'undefined' && GL)) rebuildFilters();` —— GL 下只做投影重算（2D 离屏缓存 / 墙贴图 / 发光 / 焦痕 / 软影在 GL 下不用），2D 回退仍重建；GL 下拖动 / 滑条收尾更省，并消除 GL 下拖相机收尾重建 2D 缓存带来的额外 `grnd` 随机数消耗。
- **`02-config.js` `saveOpt()` 展示模式判断内层 `try/catch`**：`saveOpt()` 里若 `v491ShowcaseActive()` 命中 `let v491Showcase` 的 TDZ（`33-v47` 模块加载期 IIFE 调 `saveOpt()` 早于 `62` 模块执行）→ 内层 `try{…}catch(e2){}` 捕获后按**非展示模式**落盘（`o = OPT` 原样 `store`），不再因外层 `catch` 吞错而漏写 `tincan.opt`。

## Changed

| 文件（`src/js/`） | 行数 / 字节（v49.1.0 → v49.1.1） | 改动 |
|---|---|---|
| `62-v491-freelook.js` | 243 / 12,311 → **309 / 16,823** | R3：`v491ClampTilt`（[0,85]）；展示模式 5 函数 + 2 状态；`v491CamMove` / `v491CamTick` / `v491CamSetTarget` 夹 0–85 且展示中忽略俯仰；`v491CamReset` 展示中先退出；新 `hudHint` / `hudShow` / `hudShowHint` / 新 tip；`EN_V491` 五条整串；`v491Guide` 写 `camTip = 2`；HUD 两套文案；`__v491` 新键 |
| `02-config.js` | 400 / 18,805 → **414 / 19,965** | `V491_TILT_MAX = 85`；`chooseLayout` / `OYW` 用 `COS_TA`；读档 `tilt` 夹 0–85 + `isFinite`；`saveOpt()` 展示中写回进入前可玩俯仰；`applyTilt(deg)` 底层仍接受任意角（180 展示 / 过 90° 过渡）；`saveOpt()` 展示判断内层 `try/catch`（加载期 TDZ → 按非展示模式落盘） |
| `08-input.js` | 434 / 22,413 → **455 / 23,855** | `camNormTilt` 夹 0–85；`camTiltCur()`；触屏俯仰夹 0–85、展示中忽略；keydown 展示分支 + `X` 进入分支；pointerdown 展示分支只放行中键 |
| `36-pause-settings.js` | 327 / 18,696 → **327 / 18,791** | tilt 滑条 0–85 映射（50%→42.5°、25%→21.25°）、箭头 ±3° 夹住（2−3→0、85+3→85、0−3→0）、拖动 `t×85`；显示夹 0–85；yaw 行不变；19 行 / 行序不变 |
| `41-gl-scene-update.js` | 273 / 17,366 → **287 / 18,559** | `glToWorld` 近地平线保护（`GL.lastAim`）；`glUpdateWalls` 锈带四向实例（偏 0.35、东西用 `rz0`、上限 4096 不变） |
| `22-draw-cache-tiles.js` | 215 / 8,198 → **216 / 8,443** | `refreshView`：`OYW` 用 `COS_TA`；GL 路径只 `computeView()` 不 `rebuildFilters()`；2D 回退仍重建 |
| `63-main-loop.js` | 112 / 4,357 → **113 / 4,549** | `frame()`：展示模式跳过 `update(dt)`（冻结对局）；`?tilt=` 夹 0–85 |
| `00-core.js` / `src/template.html` | 字节不变 | `VER` → `'v49.1.1'`；`<title>TINCAN · 铁罐 v49.1.1</title>` |
| `src/manifest.json` | 64 模块 | `version` → `v49.1.1`、`scriptBytes` 1,187,529；模块数不变 64 |
| 合计 | 64 / 19,202 行 / 1,178,690 B → **64 / 19,319 行 / 1,187,529 B** | `src/snapshot.json` / `index.html` 重建（`bytes=1189091`、`sha256=74886648…F8EC4`、`scriptInnerBytes=1187529`、`modules=64`）；`tools/ci-smoke.mjs` 锚点 `v49.1.1` / `74886648…F8EC4` / `1189091` |
| 根 `manifest.json` / `sw.js` / `package.json` | v49.1.0 → **v49.1.1**（发布提交 `54d1e53`） | 切为 `TINCAN 铁罐 v49.1.1`（1,156 B）/ `CACHE='tincan-v49.1.1'`（`CORE=['./index.html','./index.v49.1.1.html','./vendor/three.min.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png']`，1,063 B）/ `package.json` `49.1.1`（448 B）；新增 `index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）与 `dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）；线上均 200 |

- **未改**：其余模块（`60 / 61` v49.0.0 内容、`59` 占位、`38 / 45 / 46 / 21 / 52` 等 v49.1.0 底面渲染层、`58` 等）；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11、`UPGS` 22、`V49_EVOS` 8；玩法逻辑、分数、成就、续玩档。
- **文档**：新 `docs/RELEASE_NOTES_v49.1.1.md`、`docs/CHANGELOG_v49.1.1.md`、`docs/KNOWN_LIMITATIONS_v49.1.1.md`、`docs/ROLLBACK_v49.1.1.md`、`docs/project/RELEASE_RECORD_v49.1.1.md`；`README.md` / `README.en.md` 切 v49.1.1 候选态（线上仍 v49.1.0、itch 同步暂停）；`docs/GAMEPLAY_zh.md` 末尾加 v49.1.1 小节并更新操作 / 触屏 / 手柄条目；`docs/ENGINEERING_zh.md` 模块统计、模块行、§6.7 更新；`docs/ITCH_PAGE.md` 文末追加 §24「v49.1.1 起仅 GitHub：itch 同步暂停」（§23 及以前不动）。v49.1.0 历史文档（RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK / PERF_SUMMARY / RELEASE_RECORD_v49.1.0.md）不改内容（仅其「当前版本」指向以新版文档为准）。

## Fixed

- **俯仰向上越过 0° 后画面上下倒挂**（v49.1.0 回归）：v49.1.0 的 tilt 归一到 [0,360) 环绕——向上拖过 0° 后 HUD 显示 287° / 292° 一带，`sin < 0` 高度朝屏幕下方生长，画面上下倒挂。v49.1.1 **R3**：可玩俯仰夹在 **0–85°**（不再有 270–360° 倒挂区），180° 只由显式「看板底面展示」提供。
- **`tilt > 90°` 时 resize / 转屏布局与居中退化**：`chooseLayout` / `OYW` / `refreshView` 用带符号 `COS_T` → 改 `COS_TA = |cos|`。
- **GL `glToWorld` 在 90° 附近瞄准点漂到极远 / 返回 `{0,0}`**：近地平线保护（`|COS_T| < 0.08` 或 `dir.y ≥ −0.06` → `GL.lastAim`）。
- **GL 墙根锈带只在 +Z 朝南方向可见**（`|yaw| > 90°` 被背面剔除）：锈带改四向实例（南 / 北 / 东 / 西，各偏 0.35，东西用 `rz0`；上限 4096 不变）。
- **GL 下拖相机收尾重建整套 2D 缓存**（无用且多消耗 `grnd`）：GL 路径 `refreshView()` 只 `computeView()`，不 `rebuildFilters()`。
- **`tincan.opt` 可能被写入 180**（若在展示中触发 `saveOpt`）：`saveOpt()` 展示中写回进入前可玩俯仰。
- **旧 v49.1.0 存档 `tilt > 85`**：读档夹到 85°（`isFinite` 保护）。
- **加载期 `saveOpt()` 漏写（`v491Showcase` TDZ）**：`33-v47` 模块加载期 IIFE 调 `saveOpt()` 早于 `62` 模块执行，`v491ShowcaseActive()` 命中 `let v491Showcase` 的 TDZ 抛 `ReferenceError`、被 `saveOpt()` 外层 `catch` 吞掉 → `store('tincan.opt', …)` 未执行（旧档清洗后未落盘）。修：`saveOpt()` 的展示模式判断再包**内层 `try{…}catch(e2){}`**，TDZ 时按非展示模式落盘（`o = OPT` 原样 `store`）。

## Removed / 被取代

- **移除 v49.1.0 的连续 360° 俯仰语义**：tilt 不再归一到 [0,360) 环绕；**可玩区不再能进入 90–270° 底面与 270–360° 倒挂区**（`270–360°` 整段不可达）；`R` / `T` 越过 85°、滑条 / 箭头越过 85°、触屏俯仰越过 85°、`?tilt=` 越过 85° 全部不再可能。
- **移除「滑条点 50% = 180°、25% = 90°」「箭头 ±3° 环绕（2−3→359、358+3→1）」「触屏俯仰 [0,360) 环绕」「`applyTilt` 经可玩入口接受任意角」**：改为 0–85° 线性映射 / 夹住；180° 仅展示模式内部使用。
- **移除 v49.1.0 的「底面视角是翻面玩具视角、可玩」的定位**：180° 改为显式、冻结、不记成绩的展示模式，不再作为可玩视角。

## Compatibility

- **纯视觉补丁**：不改玩法逻辑、分数、成就、续玩档、每日 / 周常 / 连战 / 无尽 / 自定义记录；`OPT.keys` 9 动作、设置 19 行（行序不变）、成就 11、军械库 11 件 295、`V48_MODS` 11、`UPGS` 22、`V49_EVOS` 8、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑全部不变；无新全屏闪白、无新外部资源 / 不联网。
- **存储**：无新增 localStorage 键；`tincan.guide.camTip` 由 1 升到 **2**（老玩家再看一次首用提示；`58-v481-share.js` 的 `v481GuideTick` 仍合并写 `tincan.guide`）；`tincan.opt` 的 `yaw / tilt / zoom` 原字段（默认 0 / 33 / 1.4）；**`OPT.tilt` 可玩带 0..85**（展示期间内存为 180、落盘写回进入前可玩俯仰）；`tincan.opt` 旧 0..55 原值有效。
- **旧档**：v49.1.0 存档 `tilt > 85`（287 / 292 / 180 等）→ 读档夹到 **85°**（双击中键复位 33°）；旧 0..55 原值继续有效；默认 33°。旧 yaw ±180 内的存档继续有效。
- **旧版回读**：v49.1.0 的 `applyTilt` 接受 0–360（v49.1.1 写入的 0–85 在 v49.1.0 中合法）；v48.1.0 仍把 `OPT.tilt` 夹回 0..55（>55° 显示 55°，不崩），yaw 超出 ±60° 夹回 ±60°。
- **RNG**：对局逻辑 / 随机流在「不动相机」路径与 v49.1.0 逐字节一致（`qa_v47_integration` 1.3–1.5 普通 Heat 0 === v46.0.0 须仍通过）；**唯一差异**：GL 且拖过相机收尾后，v49.1.1 的 `refreshView()` 不再重建 2D 缓存 → 不再消耗那部分 `grnd` 随机数；`grnd()` 共享流泄漏本身仍在（v49.2 计划修）。
- **PWA**：发布提交 `54d1e53` 已把根 `manifest.json`（`TINCAN 铁罐 v49.1.1`，1,156 B）/ `sw.js`（`CACHE='tincan-v49.1.1'`、`CORE` 含 `./index.v49.1.1.html`，1,063 B）/ `package.json`（`49.1.1`，448 B）切到 v49.1.1，并生成 `index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）与 `dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）；`index.v49.1.0.html` 与 `index.v48.1.0.html` 回退入口保留。
- **itch**：**不更新**（同步暂停；itch 停留 v49.1.0）。

## 测试与文件清单

| 项 | 结果 / 状态 |
|---|---|
| `node tools/build.mjs --check` | **PASS**（bytes 1,189,091 / SHA `74886648…F8EC4` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5** |
| `node tools/ci-smoke.mjs` | **13/13 PASS**（锚点已刷到 `v49.1.1` / `74886648…F8EC4` / `1189091`） |
| `v491/qa/freelook-smoke.mjs`（重写，68 条 A–O 组） | **68/68 PASS**（`v491/qa/freelook-smoke-results.json`：`pass 68, fail 0`；旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`）；截图 `v491/qa/shots/freelook-{2d,gl}-tilt85.png`、`freelook-{2d,gl}-showcase180.png`、`freelook-gl-tilt0.png`、`freelook-2d-tilt0.png` 等 |
| 全套回归 r2（最终候选 1,189,091 B / `74886648…F8EC4`；`v491/run-qa.mjs r2`，15 步 / 17 套件；`v4911/run-qa-r2.log`、`v491/logs-r2/`） | **全套回归 r2（最终候选 1,189,091 B / `74886648…F8EC4`；`v491/run-qa.mjs r2`，15 步 / 17 套件；日志 `v4911/run-qa-r2.log`、`v491/logs-r2/`）：ALL PASS —— 15 步 / 17 套件 / 1,406 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 Heat0 逐字节 === v46.0.0）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**（合计 89+132+13+68+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,406）。**r1（修复前候选 1,188,929 B / `88D1AD9B…C489`）**：15 步 / 17 套件中 armory2 **98/99**，唯一失败 T44（加载期 `saveOpt()` 命中 `v491Showcase` TDZ → 旧档清洗未落盘）→ 已修（`02-config.js` `saveOpt()` 内层 `try/catch`，重建后为最终候选 1,189,091 B / `74886648…F8EC4`）；r2 为修复后最终候选的完整有效一轮。 |
| 性能 | **未重采样**；沿用 v49.1.0 官方两轮 avgFps **232.72 / 237.05**（RTX 4060 Laptop 2560×1600 QHD，默认 tilt 33°，60 s demo wave 1–6，不进行相机交互；`docs/perf/PERF_SUMMARY_v49.1.0.md`）；v49.1.1 只减不增每帧渲染负担、不改渲染对象 / 管线 |
| Actions / Pages / Release `v49.1.1` / 线上冒烟 / `dist/TINCAN-v49.1.1.zip` | **全部完成**：Actions `smoke` run `53170322093`（headSha `54d1e536746fa99c118b292ea941a5d7e3948c1a`）success；`pages build and deployment` run `53170320422` success；Pages `built@54d1e53`；GitHub Release `v49.1.1` Latest（published 2027-01-01T17:06:09Z，target `54d1e53`，body 25,603 字符，资产 `TINCAN-v49.1.1.zip` 1,332,122 B / digest `sha256:b2ecf697…0023`）；线上 `index.html` / `index.v49.1.1.html` 200 / 1,189,091 B / `74886648…F8EC4`；线上真机冒烟 `ver=v49.1.1` / `tiltMax=85` / 0 异常（`setTarget('tilt',120)` → 85、`showcaseEnter()` → 180 / `COS_T=−1` / `camY=−1800`、`showcaseExit()` → 85）；**itch 未动**（停留 v49.1.0） |
| 发布记录 `docs/project/RELEASE_RECORD_v49.1.1.md` | 已建并完成发布后回填（候选态 → 已发布） |

### 测试适配记录（已填）

- 重写 `v491/qa/freelook-smoke.mjs`（49 → 68 条，A–O 组）；旧版留档 `v491/qa/freelook-smoke-v49.1.0.mjs`。
- 全套回归 r2（`v491/run-qa.mjs r2`，15 步 / 17 套件，**1,406 条全过**，`allOk=true`；日志 `v4911/run-qa-r2.log`、`v491/logs-r2/`）：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 **99/99**；integration 64/64（1.3–1.5 Heat0 逐字节 === v46.0.0）；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126。**r1（修复前候选 1,188,929 B / `88D1AD9B…C489`）**：15 步 / 17 套件中 armory2 **98/99**，唯一失败 T44（加载期 `saveOpt()` 命中 `v491Showcase` TDZ → 旧档清洗未落盘）→ 已修（`02-config.js` `saveOpt()` 内层 `try/catch`）并重建为最终候选。
- 适配：v49 harness 副本版本锚 `v49.1.0` → `v49.1.1`（12 个 `.mjs`，备份 `v4911/qa-backup-v49.1.0/`）；`v491/release` 刷新为最终候选（1,189,091 B / `74886648…F8EC4`）；`v491/qa/freelook-smoke.mjs` 重写 68 条（旧 49 条版留档 `v491/qa/freelook-smoke-v49.1.0.mjs`）；qa_daily 89/89、qa_i18n 132/132 等旧断言未受 R3 影响。

## 未做（留待后续）

- 手柄相机绑定（v49.2 计划；本版手柄行为不变，展示仅键鼠）；触屏的进入 / 退出展示绑定；把 180° 展示做成可玩视角；180° 以外的底面角度（135° / 225° 等）；85–90° 之间的可玩停靠。
- 随机流泄漏 `grnd()` 的修复（v49.2 计划）。
- 60 s live 性能重采样（v49.1.1 未采样，沿用 v49.1.0 官方两轮）；85° / 180° 展示 / 过渡 / 持续相机交互的性能测量。
- itch 同步（**已暂停**，v49.1.0 是最后同步版本，待用户另行说明）；itch 描述 / Devlog / 安装说明 / 截图不更新。
- 主题 6「霜港」；独立「进化图鉴 / 说明屏」；自定义挑战排行榜 / 云同步 / 反作弊；既有数值 / 阈值 / 公式调整；真人平衡校准。
- ~~发布本身（Release / Pages / 文档回填）~~ —— 已于 2027-01-02 完成（发布提交 `54d1e53`；GitHub Pages / GitHub Release `v49.1.1` 已上线；**itch 未动**；见 `docs/RELEASE_NOTES_v49.1.1.md`「发布物（已回填）」与 `docs/project/RELEASE_RECORD_v49.1.1.md`）。
