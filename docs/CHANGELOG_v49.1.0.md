# TINCAN v49.1.0 CHANGELOG

> 发布日期：2027-01-01 · 状态：**已发布（2027-01-01）**（发布提交 `decef21`，已 push `f051594..decef21 main -> main`；Actions `smoke` run `53156106581` success、`pages build and deployment` run `53156105198` success、Pages `built@decef21`、GitHub Release `v49.1.0` Latest（published 2027-01-01T15:06:53Z）、itch 两包 / 描述 v8 / 安装说明 / Devlog `1951468` / 18 张截图均已上线；候选内容基线 `93c7e07`）· 基线：上一正式版 v48.1.0（发布提交 `27e17d1`）；v49.0.0 内容包（进化/合成 + 自定义挑战码 UGC）候选从未单独发布，已全部包含在本 v49.1.0 中
> 入口 `index.html`（= `index.v49.1.0.html`）：**1,180,252 字节**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`（最终候选 `93c7e07` 与发布提交 `decef21` 内容一致）
> 构建：**64 个 src 模块**，scriptBytes **1,178,690**（**19,202 行**）；`<title>TINCAN · 铁罐 v49.1.0</title>`、`VER='v49.1.0'`；`src/snapshot.json`：`version=v49.1.0`、`bytes=1180252`、`sha256=09CC96E8…9C8674`、`scriptInnerBytes=1178690`、`modules=64`

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| 线上基线（发布前） | `f051594` | 发布前 `origin/main`；v48.1.0 收尾（发布提交 `27e17d1`） |
| v49.0.0 内容包（未单独发布） | `fadf2b5` → `a5a0303` → `19b0e0f` → `9c73dd3` → `b3f6d04` → `a97e0d2` → `1dbb11e` → `f160f03` → `39848a8` | 进化/合成（8 条）+ 自定义挑战码 UGC（`TINCAN-C`）+ bump v49.0.0 + v49.0.0 文档；详见 [CHANGELOG_v49.0.0.md](CHANGELOG_v49.0.0.md)。本版实现与数据未再改动 |
| v49.1 D0（编号让位） | `8948ee8` | 新增 `src/js/62-v491-freelook.js` 占位（1 行 / 56 B）；原 `src/js/62-main-loop.js` → `src/js/63-main-loop.js`（仅改名）；manifest 序号 00…63 连续（**64 模块**）；`snapshot.json`、`index.html`、`ci-smoke.mjs` 锚点切到 D0 基线；6 files（+19 / −11） |
| v49.1 实现 | `7e6145c` | `v49.1: free-look camera - 360-degree yaw, middle-drag orbit, wheel zoom, Q/E/R/T keys, double-click reset, smooth damping, HUD & first-use tip, 360-degree slider`：`62-v491-freelook.js` 由占位实现为 239 行 / 11,549 B；host 接线 `02 / 08 / 36 / 52 / 58 / 63` + `manifest.json`；10 files（+554 / −36） |
| v49.1.0 bump | `c19410c` | `v49.1.0: bump version + ci-smoke anchors`：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version`、`src/snapshot.json`、`index.html`、`tools/ci-smoke.mjs` 锚点；6 files（+25 / −25） |
| v49.1 收尾修正 | `404ef76` | `v49.1: drag/wheel/key paths mark view dirty so settle refreshes caches once (smoke 37/37)`：`62-v491-freelook.js` +3 行（`v491CamMove` dy≠0 / `v491Wheel` / `v491CamTick` R·T 路径置 `v491DirtyView = true`）；`62-v491-freelook.js` 242 行 / 11,879 B；5 files（+16 / −10） |
| **俯仰 360°** | **`45e3cc4`** | `v49.1: pitch 360 - tilt wraps 0..360, underside turntable view (GL orbit camera + under-lighting + double-sided floor; 2D signed projection with abs radii, reversed depth sort, abs wall sprites); settings tilt slider 0..360`：**19 files（+207 / −175）**——`index.html`、`02 / 03 / 07 / 08 / 21 / 23 / 24 / 29 / 36 / 38 / 41 / 45 / 46 / 51 / 52 / 62 / 63` 共 18 个模块 + `src/snapshot.json`；`62-v491-freelook.js` 243 行 / 12,311 B |
| **提示文案 + 锚点 + 文档** | **`92331ac`** | `v49.1: tilt-360 tip text + ci-smoke anchors (49/49 freelook smoke)`（v49.1 内容基线）：`62-v491-freelook.js` 首用提示文案改为「中键拖动可 360° 旋转与俯仰（超过 90° 翻到看板底面）…」（EN 对应）；`src/manifest.json` 62 / 63 标题与 `src/snapshot.json`、`index.html`、`tools/ci-smoke.mjs` 锚点（`v49.1.0` / `09CC96E8…9C8674` / `1180252`）；v49.1.0 全部文档初稿与 v49.0.0 文档顶注；20 files（+789 / −132） |
| 文档修订 | `93c7e07` | `docs: v49.1.0 docs revised for pitch-360 free-look (yaw + tilt 360, underside view), final candidate 09CC96E8/1180252/64 modules, r2 regression 1,387 checks, official perf rounds e/f`（只动文档；`index.html` 未变） |
| **发布** | **`decef21`** | `Release TINCAN v49.1.0: 360-degree free-look camera (yaw + pitch, underside view), evolutions & custom challenge codes, daily 2.0, weekly, Boss Rush, endless, gamepad menus`（`decef219e4ce14fc3c94bff516926c5998f1c6e0`）：**5 files changed +19,243 / −7**——`manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html`（新增）/ `dist/TINCAN-v49.1.0.zip`（新增）；不改 `src/` 与 `index.html`；已 push `f051594..decef21 main -> main`；随后文档回填提交 `docs: record v49.1.0 release`（只动文档与 README） |

## Added

### 自由视角：yaw + 俯仰双轴 360°（`src/js/62-v491-freelook.js`，243 行 / 12,311 B；`7e6145c` + `404ef76` + `45e3cc4` + `92331ac`）

- **文案**：`V491_TXT` 中文源 + `EN_V491`（`Object.assign(EN, EN_V491)`）——HUD `视角 {y}° · 倾斜 {t}° · 缩放 {z}×`（EN `Orbit {y}° · Tilt {t}° · Zoom {z}×`；t 显示 0..359 取整）、操作提示 `中键拖动 旋转/俯仰 · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键 复位`（EN `Middle-drag orbit/tilt · Wheel zoom · Q/E rotate · R/T tilt · Double-click middle reset`，本轮不变）、**首次提示（`92331ac` 更新文案）** `新：中键拖动可 360° 旋转与俯仰（超过 90° 翻到看板底面）· 滚轮缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键复位`（EN `New: middle-drag for 360° orbit and 360° tilt (past 90° flips to the underside) · wheel zoom · Q/E rotate · R/T tilt · double-click middle reset`）+ 3 个标签词 `视角 / 倾斜 / 缩放`。
- **函数**：
  - `v491NormYaw(d)`：任意角归一到 `(-180, 180]`；**`v491NormTilt(d)`：任意角归一到 `[0, 360)`**（`d = (+d||0) % 360; if(d<0) d += 360; if(d>=360) d = 0;`）；`v491YawDelta(from, to)`：最短角差 ∈ `(-180, 180]`（yaw 与 tilt 共用）；`v491YawNow / v491TiltNow / v491ZoomNow` 读 `OPT`（默认 0 / 33 / 1.4）；`v491Fmt`。
  - `v491CamSync()`：`camT` 同步为当前 `OPT`；`v491KeyBusy(code)`：若该键被 `OPT.keys` 9 个动作占用则返回 true（相机键让位）；`v491CamSetTarget(axis, val)`：yaw 归一 `(-180,180]`、**tilt 归一 `[0,360)`**、zoom clamp 1.0..2.0；`camDampActive=true`、`v491DirtyView=true`、HUD 1.2 s；`v491CamReset()`：`yaw 0 / tilt 33 / zoom 1.4`，dirty，HUD 1.4 s。
  - `v491CamDown(p, e)`：仅 `S.mode==='play' && !paused && tutorialStep<0 && !TUT.active`；两次中键按下间隔 `< 360 ms` = 复位（`SFX.ui()`）；否则记拖动起点、光标 `grabbing`。**`v491CamMove(u)`**：`yaw += dx_UI × 0.38°/px`（无角度上限，归一）；**`tilt += dy_UI × 0.22°/px` 不封顶、归一 `[0,360)` 环绕**（向下拖增大：更斜 → 90° → 底面 → 270° → 360=0）；`dy≠0` 时 `v491DirtyView=true`。`v491CamUp()`：结束拖动、`camDampActive=true`、恢复光标。
  - **`v491Wheel(e)`**：`S.mode ∈ {play, cards, between}` 且未暂停、非教程 / 教学浮层、非挑战码输入浮层；`deltaMode` 行 ×32、页 ×240；累积阈值 90；向上滚 = 放大；反向滚动先清累积；`zoom = clamp(round((zoom + steps×0.1)×10)/10, 1.0, 2.0)`；标记 dirty；返回 true 供 `preventDefault()`。
  - **`v491Guide()`**：每页一次；demo 或 URL 含 `auto=` / `demo=` / `perf=` 跳过；要求 `S.mode==='play'`、`S.t > 0.9`；写 `tincan.guide.camTip=1` 并保留已有字段。
  - **`v491CamTick(dt)`**：每帧——`v491Guide()`；对局内非暂停 / 非教程 / 非拖动时 `Q/E` 旋转 `±110°/s`、`R` 更俯视 / `T` 更斜 `±42°/s`（经 `v491KeyBusy` 过滤；**tilt 归一 `[0,360)` 环绕不封顶**），`td≠0` 标记 dirty；更新 HUD 计时；**`v491DirtyView && !camDampActive` → `refreshView()` 一次并清标记**；返回 false。
  - **`v491DrawCamHud()`**：底部居中两行 pill（`h=46, w=min(W−24,470), y=H−h−10`），仅 `v491HudT>0 && S.mode==='play' && !paused && tutorialStep<0`；`alpha = clamp(hudT/0.35, 0, 1)` 淡出；倾斜显示 `Math.round(v491TiltNow()) % 360`。
  - **`v491CamState()`**：`{yaw, tilt, zoom, tYaw, tTilt, tZoom, damp, dragging, hudT, dirty, yawRad}`（tilt / tTilt 为归一 [0,360)）。
- **钩子**：`window.__v491 = {normYaw, yawDelta, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, hud}`。

### 俯仰 360° 与翻面视角（`45e3cc4`，`02 / 08 / 36 / 62 / 63` + GL / 2D 渲染层）

- **tilt 归一 [0,360) 环绕**：0°=正俯视；0→90° 越来越斜（投影纵向压缩 `cos`，高度沿屏幕向上 `sin`）；**90°=贴地平线**（侧面剪影：地面压成一条线、墙体 / 坦克立在一条水平线上，GL 与 2D 都呈地平线视图）；**90°–180°–270°：镜头绕到看板底面 / 背面**（180°=正底视，地图上下镜像、高度仍朝上；>180° 后高度朝屏幕下方生长）；270°=另一侧地平线；270→360° 回到正俯视。跨 0/360 无缝、跨 90/270 连续。双击中键复位仍 33°。
- **`applyTilt(deg)`（`02-config.js`）**：任意角归一 `[0,360)`（`TILT_DEG`）；`TILT = d·π/180`；`let c = cos(TILT); if(Math.abs(c) < 0.05) c = (c < 0 ? -0.05 : 0.05);` → `COS_T = c`（带符号，`cos<0` 即从底面看）、`SIN_T = sin(TILT)`（`sin<0` 时高度朝屏幕下方）、`TAN_T = SIN_T / c`、**`COS_TA = |COS_T|`**（专供椭圆半径 / `drawImage` 高度等不可为负处）；不再 clamp 0..55。
- **`08-input.js`**：新增 **`camNormTilt(d)`**（归一 `[0,360)`，与 62 的 `v491NormTilt` 同式）；触屏双指 `camT.tilt = camNormTilt(g.tilt0 + (midY − g.midY0) × 0.12)`（不再夹 0..55）；`updateCamDamping` **tilt 改用最短角差** `nt = camNormTilt(tiltNow + camYawDelta(tiltNow, camT.tilt) * kt)`（350→10 走 0/360 不绕 180）、近目标吸附、settle 时 `OPT.tilt = camNormTilt(camT.tilt)` + `applyTilt` + `buildWallFaceSprites`。
- **`36-pause-settings.js`**：`optVal('tilt') = camNormTilt(tilt)/360`（点 50% → 180°、25% → 90°）；`optSet('tilt', d)` 箭头 **±3° 环绕**（`camNormTilt(Math.round(tilt + d*3))`，2−3→359；358+3→1）；拖动 `t*360` → `v491CamSetTarget('tilt', …)`（阻尼平滑，收尾 `refreshView` + `saveOpt`；回退旧代码 `Math.round(t*360)%360`）；显示 `Math.round(tilt)%360 + '°'`；行数 / 行序不变。
- **`63-main-loop.js`**：`?tilt=度` 启动覆盖改 `OPT.tilt = camNormTilt(tq); applyTilt(OPT.tilt); fit();`（`?yaw=` 同前）。
- **GL（默认 WebGL）——真·轨道相机**：`41-gl-scene-update.js`：`cam.position = (cx + sinY·sinT·D, cosT·D, cz + cosY·sinT·D)`（D = 1800），`cam.up = (−cosT·sinY, sinT, −cosT·cosY)`（`CS = cos(tilt)`、`SN = sin(tilt)`，随俯仰连续变化；过 0°/180° 极点无 lookAt 退化、无翻滚，替代原固定 up / 固定轨道）。**底面（`COS_T < 0`）**：`38-webgl-core.js` 地板材质 `side: THREE.DoubleSide`（底衬 baseMesh 保持单面，不遮底面）；`46-gl-hdr-pipeline.js` `uf = (COS_T < 0) ? −1 : 1` → 主光 / 补光 / 轮廓光 `y` 取 `uf·|y|` 自下而上，半球光 `color / groundColor` 对调且 `intensity × 1.35`；`45-gl-bloom-water.js` `glRenderWaterReflection` 的 `strength = (COS_T < 0) ? 0.0 : …`（底面关水面反射，省一遍镜像渲染）；墙盒（`BoxGeometry`）本身有底面与侧面、坦克盒同理可见；投影仍走 GL 相机矩阵，2D 叠加层正确跟随。**底面是真实的 3D 底视**——单面贴花 / 阴影 / 水面等平面在底面不绘制。
- **2D 回退**：`COS_TA` 用于椭圆半径 / `drawImage` 高度（`03 / 07 / 21 / 23 / 24 / 29 / 51 / 52`）；`52-main-draw.js` `dl.sort` 在 `COS_T < 0` 时反向（近大远小画家顺序反转）；`21-pseudo3d-draw.js` `buildWallFaceSprites` 贴图高度取 `|lift|`；`ctx.scale(1, COS_T)` 4 处保留带符号。**2D 底面区为风格化**（地面镜像 + 高度方向翻转的 2.5D；坦克 / 墙体仍按原精灵画法，只是投影翻面），无异常、可玩、好认；不是物理精确的底面遮挡 / 背面剔除。
- **无新外部资源 / 无新全屏闪白**；玩法 / 碰撞 / 随机 / 分数 / 成就 / 存档键不变；性能只在默认俯仰 33° 下测（60 s demo，未覆盖底面 / 翻面视角）。

## Changed

| 文件（`src/js/`） | 行数 / 字节（v49.0.0 → v49.1.0） | 改动 |
|---|---|---|
| `62-v491-freelook.js` | 新增（占位 1 行 → **243 / 12,311**） | 见 Added（`7e6145c` 239/11,549 → `404ef76` 242/11,879 → `45e3cc4` 243/12,311 → `92331ac` 文案） |
| `63-main-loop.js`（原 `62-main-loop.js`） | 111 / 4,193 → **112 / 4,357** | D0 改名；`frame()` 在 `updateCamDamping(dt)` 之前 1 行 `v491CamTick(dt)`；`?tilt=` → `camNormTilt` |
| `02-config.js` | 388 / 18,018 → **400 / 18,805** | `applyYaw` 任意角归一 `(-180,180]`；**`applyTilt` 任意角归一 `[0,360)` + `TILT_DEG` + `cos` 夹 ±0.05 + `COS_TA` + `TAN_T = SIN_T/c`** |
| `08-input.js` | 416 / 20,306 → **434 / 22,413** | `camNormYaw / camYawDelta / camNormTilt`；触屏 yaw 360°、tilt `camNormTilt`；`updateCamDamping` 最短角差（yaw + **tilt**）+ 近目标吸附 + 去取整 + settle 阈值 0.03 / 0.03 / 0.003 与统一吸附 `saveOpt()`；`blur` / `endPointer` → `v491CamUp()`；`pointerdown` 中键分支；`pointermove` 非触屏 → `v491CamMove`；`wheel` 监听 |
| `36-pause-settings.js` | 327 / 18,211 → **327 / 18,696** | yaw 滑条 360°；**tilt 滑条 0–360°（`optVal = tilt/360`、拖动 `t*360` 走 `v491CamSetTarget`、箭头 ±3° 环绕）**；19 行不变 |
| `52-main-draw.js` | 206 / 8,435 → **207 / 8,682** | `drawV46Toasts()` 之后 `v491DrawCamHud()`；**`dl.sort` 在 `COS_T<0` 时反向**；椭圆半径 `COS_TA` |
| `21-pseudo3d-draw.js` | 678 / 28,760 → **678 / 28,875** | `COS_TA` 半径（8 处）；**`buildWallFaceSprites` 高度取 `|lift|`** |
| `23-extrude3d.js` | 370 / 18,563 → **370 / 18,577** | `COS_TA` 半径 |
| `24-draw-tank.js` | 647 / 25,278 → **647 / 25,281** | `COS_TA` 半径（3 处） |
| `03-boss-variants.js` | 774 / 42,544 → **774 / 42,549** | `COS_TA` |
| `07-fx-entities-gear.js` | 206 / 11,744 → **206 / 11,745** | `COS_TA` |
| `29-garage.js` | 148 / 7,627 → **148 / 7,629** | `COS_TA` |
| `51-overlay2d.js` | 260 / 15,003 → **260 / 15,015** | `COS_TA`（椭圆 / `drawImage`） |
| `38-webgl-core.js` | 621 / 38,085 → **621 / 38,108** | 地板 `DoubleSide` |
| `41-gl-scene-update.js` | 270 / 17,094 → **273 / 17,366** | GL 轨道相机 `position` + `up` 向量 |
| `45-gl-bloom-water.js` | 175 / 8,855 → **175 / 8,935** | `COS_T<0` 时 `strength = 0`（关水面反射） |
| `46-gl-hdr-pipeline.js` | 254 / 15,691 → **255 / 16,003** | `uf = COS_T<0 ? −1 : 1`：底面光、半球对调 ×1.35 |
| `58-v481-share.js` | 673 / 32,246 → **673 / 32,343** | `v481GuideTick` 合并写 `tincan.guide` |
| `00-core.js` / `src/template.html` | 字节不变 | `VER` → `'v49.1.0'`；`<title>TINCAN · 铁罐 v49.1.0</title>` |
| `src/manifest.json` | 64 模块 | 62 / 63 标题、`version` → `v49.1.0`、`scriptBytes` 1,178,690 |
| 合计 | 63 模块 / 18,923 行 / 1,161,653 B → **64 模块 / 19,202 行 / 1,178,690 B** | `src/snapshot.json` / `index.html` 重建；`tools/ci-smoke.mjs` 锚点 `v49.1.0` / `09CC96E8…9C8674` / `1180252` |

- **根清单（发布提交已切换）**：根 `manifest.json`（`TINCAN 铁罐 v49.1.0`，1,174 B）、`sw.js`（`CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`，1,063 B）、`package.json.version`（`49.1.0`，448 B）由发布提交 `decef21` 切到 v49.1.0，并新增 `index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）与 `dist/TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`）。
- **文档**：新增 `docs/RELEASE_NOTES_v49.1.0.md`、`docs/CHANGELOG_v49.1.0.md`、`docs/KNOWN_LIMITATIONS_v49.1.0.md`、`docs/ROLLBACK_v49.1.0.md`、`docs/perf/PERF_SUMMARY_v49.1.0.md`；`README.md` / `README.en.md` 当前版本 → v49.1.0（已发布）、模块 64；`docs/GAMEPLAY_zh.md` 追加「v49.1.0 新增：自由视角」章节；`docs/ENGINEERING_zh.md` 模块地图 64 模块、新增 §6.6；`docs/ITCH_PAGE.md` 追加 §23（已上线）；旧 v49.0.0 文档顶部加注；`docs/project/RELEASE_RECORD_v49.1.0.md` 发布记录。初稿随 `92331ac` 入库，俯仰 360° 后按最终候选全面修订（`93c7e07`），发布后回填发布实数（`docs: record v49.1.0 release`）。

## Fixed

- **俯仰 0–55° 硬夹 → 360° 环绕**（`45e3cc4`）：`applyTilt` 由旧 clamp 改为任意角归一 `[0,360)`；`08` 触屏 / 阻尼、`62` 中键 / R·T / `setTarget`、`36` 滑条 / 箭头、`63` `?tilt=` 全部去 clamp 并归一到 [0,360)；tilt 阻尼按最短角差（350→10 走 20° 近路）。冒烟 H3 / H3b / H6 / H7 / M1 / M1b / M2 / M3 / M4 复核。
- **`cos < 0` 时椭圆负半径 `IndexSizeError`**（`45e3cc4`）：底面视角下 `COS_T < 0`，旧代码把带符号 `COS_T` 直接当椭圆纵向半径 / `drawImage` 高度用 → 负半径抛错。新增 `COS_TA = |COS_T|` 专供不可为负的参数（`03 / 07 / 21 / 23 / 24 / 29 / 51 / 52`）；世界矩阵仍用带符号 `COS_T`；`ctx.scale(1, COS_T)` 4 处保留带符号。
- **底面无光 / 被底衬遮挡**（`45e3cc4`）：地板材质单面 → 底视不可见（改 `DoubleSide`）；底衬 baseMesh 保持单面避免遮住底面；主光 / 补光 / 轮廓光固定自上而下 → 底面漆黑（改 `uf` 翻转自下而上 + 半球光天/地色对调 ×1.35）；底面关水面反射（`COS_T<0` → `strength=0`）。
- **墙面贴图 / 离屏缓冲陈旧**（`404ef76`）：`v491CamMove`（仅 dy≠0）、`v491Wheel`（缩放变化）、`v491CamTick`（R/T 俯仰变化）置 `v491DirtyView = true`，`v491CamTick` 在 `!camDampActive` 时统一 `refreshView()` 一次并清标记。
- **`updateCamDamping` 取整停住**（`7e6145c`）：旧代码每帧两位 / 三位小数取整，高帧率 / 小步长下停在距目标 0.01°（zoom 0.001×）处、settle 永不触发（触屏旧路径潜在问题顺带修复）。改为阻尼期间直接应用原值（不取整）；近目标吸附 0.03 / 0.03 / 0.003；settle 阈值同值并统一吸附到目标、`saveOpt()`。
- **设置滑条拖动每步整表重建**（`7e6145c` / `45e3cc4`）：`tilt` / `yaw` 滑条拖动改走 `v491CamSetTarget` → 阻尼平滑 → 收尾 `refreshView()` 一次并 `saveOpt()`（保留旧代码回退分支）。
- **`tincan.guide` 字段被覆盖的风险**（`7e6145c`）：`v481GuideTick` 原先整体写 `{v:1, modesTip:1}` 会冲掉 `camTip`；改为合并写入。

## Compatibility

- **纯视觉选项**：不改玩法、随机流、分数、成就、续玩档；`OPT.keys` 9 动作、设置 19 行（行序不变）、成就 11、军械库 11 件 295、`V48_MODS` 11 条、`V49_EVOS` 8 条、`UPGS` 22 条 `max` / `f()`、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑全部不变；无新全屏闪白（`flashA`）；无新外部资源 / 不联网。
- **存储**：唯一新增字段 `tincan.guide.camTip=1`（并入既有 `tincan.guide` 对象）；`tincan.opt` 的 `yaw / tilt / zoom` 仍为原有字段与默认值（0 / 33 / 1.4）；**`OPT.tilt` 存归一值 0..360**，旧存档 0..55 原值继续有效。
- **旧版读新档**：v48.1.0 忽略 `tincan.guide.camTip`；`applyTilt` 把 `OPT.tilt` 夹回 0..55（>55° 的 tilt 回退后显示为 55°，不崩）；`OPT.yaw` 超出 ±60° 时按旧 `applyYaw` 夹回 ±60°（不崩）；tilt 0–55 / zoom 1–2 旧版即支持。
- **PWA**：缓存名在发布提交 `decef21` 由 `tincan-v48.1.0` 切到 `tincan-v49.1.0`（`CORE` 含 `./index.v49.1.0.html`）；根 `manifest.json` / `sw.js` / `package.json` 已切 v49.1.0（线上 `sw.js` 200 / 1,063 B、`manifest.json` 200 / 1,174 B、`package.json` 200 / 448 B）。

## 测试与文件清单

| 项 | 结果 / 状态 |
|---|---|
| `node tools/build.mjs --check`（最终候选 `93c7e07`；发布提交 `decef21` 不改 `src/` 与 `index.html`） | **PASS**（bytes 1,180,252 / SHA `09CC96E8…9C8674` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5** |
| `node tools/ci-smoke.mjs` | **13/13 PASS**（锚点已刷到 `v49.1.0` / `09CC96E8…9C8674` / `1180252`） |
| `v491/qa/freelook-smoke.mjs` | **49/49 通过**（A–M 组；结果 `v491/qa/freelook-smoke-results.json` 49 项全 `ok`；截图 `v491/qa/shots/` 含 yaw 四象限、drag-settle、tilt 90/135/180/225/270 与 2D underside） |
| 全套回归 r2（`v491/logs-r2/`） | **ALL PASS：15 个运行步骤 / 17 个套件 / 1,387 条全部通过，产品缺陷 0**：`verify-v491` ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **49/49**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 普通 Heat 0 逐字节 === v46.0.0）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126** |
| 性能 60 s live demo（默认 tilt 33；`v491/perf/raw/`） | **与基线持平、无可见回归**。**官方两轮（环境空载，最终候选 1,180,252 B / `09CC96E8…9C8674`，最终候选 `93c7e07`）**：`v49.1-final-e` avgFps **232.72**、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 8.3 / 37.5 / 183.3 ms**、work mean/p99/max **1.59 / 2.7 / 183.2 ms**、gap mean 2.7 ms、heap max **28.25 MB**（min 12.73）、longtasks **6**、13,989 帧、1–6 波、pageErrors 0；`v49.1-final-f` avgFps **237.05**、**4.2 / 4.3 / 4.3 / 25.0 / 179.1 ms**、work **1.38 / 2.3 / 179.7 ms**、gap mean 2.83 ms、heap max **29.87 MB**（min 13.02）、longtasks **2**、14,244 帧、1–6 波、pageErrors 0；loadMs 5,238 / 5,241（`v49.1-final-e-r1.*`、`v49.1-final-f-r1.*`）。俯仰 360 前对照（1,177,626 B / `DEA63297…`）：avgFps 234.90 / 236.00、p99.9 33.5 / 37.5 ms、work mean 1.42 / 1.41 ms、heap max 29.16 / 29.48 MB、pageErrors 0 / 0（`v49.1-release-r1`、`v49.1-release-b-r1`）。环境争用备注（不进主表）：同候选在用户浏览器同时占用时 4 次受限读数 `v49.1-final` 156.07、`-b` 127.17、`-c` 128.63、`-d` 197.02（dt p50 4.2–8.3 ms 外部 rAF 限速；work mean 1.65–1.89）。基线 v49.0.0 235.73 / 235.65、v48.1.0 234.37 / 235.53。详见 `docs/perf/PERF_SUMMARY_v49.1.0.md` |
| Actions / Pages / Release `v49.1.0` / itch 两包 / 描述 v8 / Devlog | **全部完成**：Actions `smoke` run **53156106581**（headSha `decef219e4ce14fc3c94bff516926c5998f1c6e0`，created 2027-01-01T15:05:31Z）completed / success；`pages build and deployment` run **53156105198** success；Pages `built@decef21`；GitHub Release `v49.1.0` Latest（published 2027-01-01T15:06:53Z，target `decef21`，资产 `TINCAN-v49.1.0.zip` 1,317,599 B / digest `sha256:18fea621…b591007`）；itch `tincan-html5-v49.1.0.zip`（1,220,935 B / `B608E3C5…5A7D`）与 `TINCAN-v49.1.0.zip` 上传 Success、描述 v8（35,700 字符 / 36,230 B / 156 行）、安装说明、Devlog `1951468`、3 张新截图（共 18 张 + 封面）、页内试玩 |
| 发布记录 `docs/project/RELEASE_RECORD_v49.1.0.md` | **已创建**（发布后回填） |

### 测试适配记录（r2，已填）

- 只改 v49 harness 副本，未为过测改游戏行为；**产品缺陷 0**。
- 仅改版本锚（`v49.0.0` → `v49.1.0`，含转义正则）与 `test-access.mjs` S5 模块数 63 → 64（并改文案列出 `62-v491-freelook` / `63-main-loop`）。
- **俯仰 360° 改动没有导致任何旧断言失效，无需放宽或改功能断言**。
- 被改的副本原文件备份在 `v491/qa-backup-v49.0.0/`。
- r1 曾因 Lead 未先建 `v491/release` 目录导致 7 步未启动（环境问题，非产品失败），r2 为完整有效一轮（`v491/logs-r2/`）。

## 未做（留待后续）

- 手柄相机绑定（右摇杆瞄准、Back/Select 切视角保持现状）；把底面视角做成常规作战视角；物理精确的 2D 底面遮挡 / 背面剔除；缩放超出 1.0–2.0×；相机位置 / 焦点偏移；底面 / 翻面视角下的性能采样。
- 主题 6「霜港」（`59-v48-themes.js` 仍为 1 行占位）；独立「进化图鉴 / 说明屏」；自定义挑战的排行榜 / 云端 / 昵称 / 签名防伪。
- 既有数值 / 阈值 / 公式的任何调整；真人平衡校准。
- ~~发布本身（Release / Pages / itch / 文档回填）~~ —— 已于 2027-01-01 完成（发布提交 `decef21`；见 `docs/RELEASE_NOTES_v49.1.0.md`「发布物」与 `docs/project/RELEASE_RECORD_v49.1.0.md`）。
