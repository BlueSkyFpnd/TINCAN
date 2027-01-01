# TINCAN v49.1.0 CHANGELOG

> 发布日期：2027-01-01 · 状态：**发布候选（local-ready）**（本地 `main` 候选内容基线 `404ef76`，未 push；发布提交、Release `v49.1.0`、Actions / Pages / itch 均**待回填**）· 基线：线上 v48.1.0（发布提交 `27e17d1`）；v49.0.0 内容包（进化/合成 + 自定义挑战码 UGC）候选从未单独发布，已全部包含在本 v49.1.0 中
> 候选入口：`index.html` ＝ **1,177,626 字节**，SHA-256 `DEA63297964E29F5B0778B87CDDAFD18F1D1155A9885675FCB76EAC97C2344F5`（指纹以当前 HEAD `404ef76` 为准，若 Lead 回归后改动由发布方收尾回填）
> 构建：**64 个 src 模块**，scriptBytes 1,176,064（19,186 行）；`<title>TINCAN · 铁罐 v49.1.0</title>`、`VER='v49.1.0'`；`src/snapshot.json`：`version=v49.1.0`、`bytes=1177626`、`sha256=DEA63297…44F5`、`scriptInnerBytes=1176064`、`modules=64`

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| 线上基线 | `f051594` | `origin/main`；v48.1.0 收尾（发布提交 `27e17d1`） |
| v49.0.0 内容包（未单独发布） | `fadf2b5` → `a5a0303` → `19b0e0f` → `9c73dd3` → `b3f6d04` → `a97e0d2` → `1dbb11e` → `f160f03` → `39848a8` | 进化/合成（8 条）+ 自定义挑战码 UGC（`TINCAN-C`）+ bump v49.0.0 + v49.0.0 文档；详见 [CHANGELOG_v49.0.0.md](CHANGELOG_v49.0.0.md)。本版实现与数据未再改动 |
| v49.1 D0（编号让位） | `8948ee8` | `v49.1 D0: module numbering - 62-v491-freelook placeholder, main-loop 62 -> 63`：新增 `src/js/62-v491-freelook.js` 占位（1 行）；原 `src/js/62-main-loop.js` → `src/js/63-main-loop.js`（仅改名，0 行变更）；`src/manifest.json` 序号保持 00…63 连续（**64 模块**）；`src/snapshot.json`、`index.html`、`tools/ci-smoke.mjs` 锚点切到 D0 基线；6 files（+19 / −11） |
| v49.1 实现 | `7e6145c` | `v49.1: free-look camera - 360-degree yaw, middle-drag orbit, wheel zoom, Q/E/R/T keys, double-click reset, smooth damping, HUD & first-use tip, 360-degree slider`：`62-v491-freelook.js` 由占位（1 行 / 56 B）实现为 239 行 / 11,549 B（`404ef76` 后 +3 行 → 242 行 / 11,879 B）；host 接线 `02 / 08 / 36 / 52 / 58 / 63` + `manifest.json`；10 files（+554 / −36） |
| v49.1.0 bump | `c19410c` | `v49.1.0: bump version + ci-smoke anchors`：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version`、`src/snapshot.json`、`index.html`、`tools/ci-smoke.mjs` 锚点（`v49.1.0` / `DEA63297…44F5` / `1177626`）；6 files（+25 / −25） |
| v49.1 收尾修正 | `404ef76` | `v49.1: drag/wheel/key paths mark view dirty so settle refreshes caches once (smoke 37/37)`：`62-v491-freelook.js` +3 行（`v491CamMove` dy≠0 / `v491Wheel` / `v491CamTick` R·T 路径置 `v491DirtyView = true`）；`index.html`、`src/snapshot.json`、`src/manifest.json`、`tools/ci-smoke.mjs` 同步；5 files（+16 / −10）；`62-v491-freelook.js` 最终 **242 行 / 11,879 B** |
| 发布 | **待回填** | 发布提交（只动根 `manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html` / `dist/TINCAN-v49.1.0.zip` / `docs/project/RELEASE_RECORD_v49.1.0.md`；不改 `src/` 与 `index.html`） |

## Added

### 自由视角（`src/js/62-v491-freelook.js`，242 行 / 11,879 B；`7e6145c` + `404ef76`）

- **文案**：`V491_TXT` 中文源 + `EN_V491`（`Object.assign(EN, EN_V491)`）——HUD `视角 {y}° · 倾斜 {t}° · 缩放 {z}×`（EN `Orbit {y}° · Tilt {t}° · Zoom {z}×`）、操作提示 `中键拖动 旋转/俯仰 · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键 复位`（EN `Middle-drag orbit/tilt · Wheel zoom · Q/E rotate · R/T tilt · Double-click middle reset`）、首次提示 `新：中键拖动可 360° 自由旋转视角 · 滚轮缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键复位`（EN `New: middle-drag to orbit the camera 360° · wheel zoom · Q/E rotate · R/T tilt · double-click middle reset`）+ 3 个标签词 `视角 / 倾斜 / 缩放`。
- **函数**：
  - `v491NormYaw(d)`：任意角归一到 `(-180, 180]`（`-180 → 180`）；`v491YawDelta(from, to)`：最短角差 `((to − from + 540) % 360) − 180` ∈ `(-180, 180]`；`v491YawNow / v491TiltNow / v491ZoomNow` 读 `OPT` 默认值（0 / 33 / 1.4）；`v491Fmt(key, o)` 占位替换。
  - `v491CamSync()`：把 `camT` 同步为当前 `OPT`；`v491KeyBusy(code)`：若该键被 `OPT.keys` 9 个动作占用则返回 true（相机键让位）；`v491CamSetTarget(axis, val)`：写 `camT` 目标（yaw 归一，tilt clamp 0..55，zoom clamp 1.0..2.0）、`camDampActive=true`、`v491DirtyView=true`、HUD 1.2 s；`v491CamReset()`：`yaw 0 / tilt 33 / zoom 1.4`，dirty，HUD 1.4 s。
  - `v491CamDown(p, e)`：仅 `S.mode==='play' && !paused && tutorialStep<0 && !TUT.active`；两次中键按下间隔 `< 360 ms` = 复位（`SFX.ui()`）；否则记拖动起点、光标 `grabbing`。`v491CamMove(u)`：`yaw += dx_UI × 0.38°/px`（无角度上限，归一）、`tilt += dy_UI × 0.22°/px`（clamp 0..55）；`dy≠0` 时 `v491DirtyView=true`。`v491CamUp()`：结束拖动、`camDampActive=true`、恢复光标。
  - `v491Wheel(e)`：`S.mode ∈ {play, cards, between}` 且未暂停、非教程 / 教学浮层、非挑战码输入浮层；`deltaMode` 行 ×32、页 ×240；累积阈值 90；向上滚 = 放大（`steps++` 当 acc ≤ −90）；反向滚动先清累积；`zoom = clamp(round((zoom + steps×0.1)×10)/10, 1.0, 2.0)`；标记 dirty；返回 true 供 `preventDefault()`。
  - `v491Guide()`：每页一次；demo 或 URL 含 `auto=` / `demo=` / `perf=` 跳过；要求 `S.mode==='play'`、`S.t > 0.9`；写 `tincan.guide.camTip=1` 并保留已有字段（`{...g, v:1, camTip:1}`）。
  - `v491CamTick(dt)`：每帧——`v491Guide()`；对局内非暂停 / 非教程 / 非拖动时 `Q/E` 旋转 `±110°/s`、`R` 更俯视 / `T` 更斜 `±42°/s`（经 `v491KeyBusy` 过滤），`td≠0` 标记 dirty；更新 HUD 计时；**`v491DirtyView && !camDampActive` → `refreshView()` 一次并清标记**；返回 false。
  - `v491DrawCamHud()`：底部居中两行 pill（`h=46, w=min(W−24,470), y=H−h−10`），仅 `v491HudT>0 && S.mode==='play' && !paused && tutorialStep<0`；`alpha = clamp(hudT/0.35, 0, 1)` 淡出。
  - `v491CamState()`：`{yaw, tilt, zoom, tYaw, tTilt, tZoom, damp, dragging, hudT, dirty, yawRad}`。
- **钩子**：`window.__v491 = {normYaw, yawDelta, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, hud}`（`Object.assign(window.__v491 || {}, …)`）。
- **模块头注释**：纯视觉选项，不碰玩法状态；列出 360° 环绕 / 0..55° / 1.0–2.0× / 中键 / 滚轮 / Q·E·R·T / 滑条 / HUD / 首用提示 / 钩子。

## Changed

| 文件（`src/js/`） | 行数 / 字节（v49.0.0 → v49.1.0） | 改动 |
|---|---|---|
| `02-config.js` | 388 / 18,018 → **391 / 18,168** | `applyYaw(deg)`：`let d = ((+deg + 180) % 360 + 360) % 360 − 180; if (d <= −180) d = 180;` 再转弧度（任意角归一 `(-180,180]`）；移除旧 `YAW = Math.max(-60, Math.min(60, deg)) * …` 的 ±60° clamp |
| `08-input.js` | 416 / 20,306 → **432 / 21,961** | ① 新增 `camNormYaw` / `camYawDelta`（与 62 同式）；② `updateCamGesture` 触屏 yaw `camT.yaw = g.yaw0 + da*180/Math.PI + (midX−g.midX0)*0.16`（不再 clamp ±60）；tilt 仍 0..55、zoom 仍 1.0..2.0；③ `updateCamDamping`：yaw 按最短角差插值（178 → −178 不绕远路）；近目标吸附（yaw < 0.03°、tilt < 0.03°、zoom < 0.003 直接取目标）；阻尼期间直接应用原值（不再每帧 `Math.round(x*100)/100`）；settle 阈值放宽为 0.03 / 0.03 / 0.003 并统一吸附到目标、`saveOpt()`；④ `blur` 监听追加 `v491CamUp()`；⑤ `pointerdown` 在右键冲刺分支后加中键分支 `e.button === 1 → v491CamDown(p, e)`（其它界面中键忽略，不触发 UI）；⑥ `pointermove` 非触屏分支加 `v491CamMove(u)`；⑦ `endPointer` 首行加 `v491CamUp()`；⑧ 末尾新增 `cv.addEventListener('wheel', …{passive:false})` 调 `v491Wheel` 并 `preventDefault()` |
| `36-pause-settings.js` | 327 / 18,211 → **327 / 18,565** | `optVal('yaw')` → `clamp(((OPT.yaw===undefined?0:OPT.yaw)+180)/360, 0, 1)`；`optSet('yaw', d)` → `clamp(yaw + d*6, −180, 180)`；滑条拖动行 `tilt` → `v491CamSetTarget('tilt', t*55)`、`yaw` → `v491CamSetTarget('yaw', t*360 − 180)`（均带回退旧代码）。其余 17 行与 19 行总数不变；箭头 tilt ±3°、yaw ±6° 保留 |
| `52-main-draw.js` | 206 / 8,435 → **207 / 8,566** | `drawV46Toasts()` 之后 `v491DrawCamHud()`（在 `v481DrawPadFocus` 之前，1 行） |
| `58-v481-share.js` | 673 / 32,246 → **673 / 32,343** | `v481GuideTick` 写 `tincan.guide` 时改为合并对象（`const o = (g && typeof g === 'object') ? g : {}; o.v = 1; o.modesTip = 1; store(...)`），保留 `camTip` 等已有字段 |
| `63-main-loop.js`（原 `62-main-loop.js`） | 111 / 4,193 → **112 / 4,338** | D0 仅改名；`frame()` 中在 `updateCamDamping(dt)` **之前**加 1 行 `if(typeof v491CamTick === 'function') v491CamTick(dt);` |
| `62-v491-freelook.js` | 占位 1 行 → **242 / 11,879** | 见 Added |
| `src/manifest.json` | 64 模块 | 62 标题「v49.1 自由视角：360° 环绕 / 中键拖动 / 滚轮缩放 / Q·E·R·T / 双击复位 / HUD」；63 标题「主循环 frame()、启动与 Service Worker 注册（原 62 改名）」；`version` → `v49.1.0` |
| `00-core.js` / `src/template.html` | 字节不变 | `VER` → `'v49.1.0'`；`<title>TINCAN · 铁罐 v49.1.0</title>` |
| `src/snapshot.json` / `index.html` / `tools/ci-smoke.mjs` | — | 重建产物 + 刷新快照（`bytes=1177626` / `sha256=DEA63297…44F5` / `scriptInnerBytes=1176064` / `modules=64`）；ci-smoke 锚点 `v49.1.0` / `DEA63297…44F5` / `1177626` |
| 合计 | 63 模块 / 18,923 行 / 1,161,653 B → **64 模块 / 19,186 行 / 1,176,064 B** | `src/manifest.json` 同步（序号 00…63 连续）；`node tools/build.mjs` 重建 |

- **版本 bump**（`c19410c`）：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version` → `v49.1.0`；`src/snapshot.json` 刷新；`index.html` 重建；`tools/ci-smoke.mjs` 锚点 → `EXPECTED_VERSION='v49.1.0'`、`EXPECTED_INDEX_SHA256=DEA63297964E29F5B0778B87CDDAFD18F1D1155A9885675FCB76EAC97C2344F5`、`EXPECTED_INDEX_BYTES=1177626`。
- **根清单未动**：候选仓库的根 `manifest.json`（name `TINCAN 铁罐 v48.1.0`）、`sw.js`（`CACHE='tincan-v48.1.0'`）、`package.json.version`（`48.1.0`）仍为 v48.1.0，由**发布提交**切换为 v49.1.0 / `tincan-v49.1.0` / `index.v49.1.0.html`（**待回填**）。
- **文档**：新增 `docs/RELEASE_NOTES_v49.1.0.md`、`docs/CHANGELOG_v49.1.0.md`、`docs/KNOWN_LIMITATIONS_v49.1.0.md`、`docs/ROLLBACK_v49.1.0.md`、`docs/perf/PERF_SUMMARY_v49.1.0.md`；`README.md` / `README.en.md` 当前版本 → v49.1.0（发布候选）、模块 64；`docs/GAMEPLAY_zh.md` 追加「v49.1.0 新增：自由视角」章节；`docs/ENGINEERING_zh.md` 模块地图 64 模块、新增 §「v49.1 自由视角」（§6.6）并更新快照 / bump 实例 / QA 钩子；`docs/ITCH_PAGE.md` 追加 §23（不碰 §22 及以前）；旧 v49.0.0 文档顶部加注「未单独发布、内容已并入 v49.1.0」。

## Fixed

- **墙面贴图 / 离屏缓冲陈旧**（`404ef76`）：`7e6145c` 只在滑条拖动与复位路径标记 `v491DirtyView`，中键拖动 / 滚轮 / Q·E·R·T 改变倾斜或缩放时视图缓存不刷新。修正：`v491CamMove`（仅 dy≠0）、`v491Wheel`（缩放变化）、`v491CamTick`（R/T 俯仰变化）置 `v491DirtyView = true`，`v491CamTick` 在 `!camDampActive` 时统一 `refreshView()` 一次并清标记。冒烟 D2b / D3b / L2 复核，37/37。
- **`updateCamDamping` 取整停住**（`08-input.js`，随 `7e6145c`）：旧代码每帧对 yaw / tilt 做 `Math.round(x*100)/100`、zoom 三位小数取整，在高帧率 / 小步长下停在距目标 0.01°（zoom 0.001×）处、settle 永不触发（触屏旧路径的潜在问题顺带修复）。修正：阻尼期间直接应用原值（不取整）；近目标吸附 0.03 / 0.03 / 0.003；settle 阈值同值并统一吸附到目标、`saveOpt()`。冒烟 B / C / D 组覆盖。
- **设置滑条拖动每步整表重建**（`36-pause-settings.js`）：旧路径每个 `pointermove` 直接 `applyTilt / applyYaw + refreshView + saveOpt`；改为 `v491CamSetTarget` → 阻尼平滑 → 收尾后 `refreshView()` 一次并 `saveOpt()`（仍保留旧代码回退分支）。
- **`tincan.guide` 字段被覆盖的风险**（`58-v481-share.js`）：`v481GuideTick` 原先整体写 `{v:1, modesTip:1}` 会冲掉 `camTip`；改为合并写入。
- **测试 / 夹具侧**：`tools/ci-smoke.mjs` 锚点随 bump 更新到 `v49.1.0` / `DEA63297…44F5` / `1177626`（`c19410c`、`404ef76`）；v49.1.0 harness 的全套回归适配记录**（待回填）**（由 Lead 收尾回填：harness 副本路径 / 版本锚 / 模块数 64 / access S5 等适配点）。

## Compatibility

- **纯视觉选项**：不改玩法、随机流、分数、成就、续玩档；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11 条、`V49_EVOS` 8 条、`UPGS` 22 条 `max` / `f()`、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑全部不变；无新全屏闪白（`flashA`）；无新外部资源 / 不联网。
- **存储**：唯一新增字段 `tincan.guide.camTip=1`（并入既有 `tincan.guide` 对象；`modesTip` 保留，`tincan.guide` 仍是同一键）；`tincan.opt` 的 `yaw / tilt / zoom` 仍为原有字段与默认值（0 / 33 / 1.4）。
- **旧版读新档**：v48.1.0 忽略 `tincan.guide.camTip`（`tincan.guide` 整体被忽略）；读到 `OPT.yaw` 超出 ±60° 时按旧 `applyYaw` 的 `Math.max(-60, Math.min(60, deg))` 夹回 ±60°，不崩；tilt 0–55 / zoom 1–2 旧版即支持。旧的 ±60° 内 yaw 存档在新 `applyYaw` 下给出相同 `YAW` 弧度（旧版 clamp 过的 yaw 本就在 ±60° 内）。
- **PWA**：缓存名在发布提交由 `tincan-v48.1.0` 切到 `tincan-v49.1.0`（`CORE` 含 `./index.v49.1.0.html`）；候选阶段仓库内 `sw.js` 仍为 v48.1.0。

## 测试与文件清单

| 项 | 结果 / 状态 |
|---|---|
| `v491/qa/freelook-smoke.mjs`（自由视角专项，真实 CDP） | **37/37 通过**（结果 `v491/qa/freelook-smoke-results.json`：37 项 `ok:true`；截图 `v491/qa/shots/` 10 张） |
| `node tools/build.mjs --check` / `--test tools/build.test.mjs` / `ci-smoke.mjs` | **PASS / 5/5 / 13/13**（对候选 `404ef76`，锚点 `v49.1.0` / `DEA63297…44F5` / `1177626`） |
| 全套既有回归（v49.1.0 harness：`verify-v491` = qa_daily / qa_i18n / ci-smoke + 15 步；14 套旧套件含 `qa_v49_evolve` 88、`qa_v49_custom` 126 等） | **（待回填）**（Lead 收尾回填每条数字 / 结果 / 适配说明） |
| 性能两轮 60 s live（`v491/perf/raw/`） | **（待回填）**（v49.0.0 候选两轮 avgFps 235.73 / 235.65、p99.9 37.5 / 37.5 ms、work mean 1.68 / 1.63 ms、heap max 29.13 / 28.05 MB、pageErrors 0 / 0；见 `docs/perf/PERF_SUMMARY_v49.1.0.md`） |
| Actions / Pages / Release `v49.1.0` / itch 两包 / 描述 v8 / Devlog | **待回填** |
| 发布记录 `docs/project/RELEASE_RECORD_v49.1.0.md` | **待回填**（Lead 发布后写） |

### 测试适配记录（占位）

- **（待回填）**：v49.1.0 harness（`v49.1.0` 版本锚、64 模块、`access S5` 等）的适配点、失败项与修正、复跑结果，由 Lead 收尾回填到本节；本文件不预判「零产品缺陷」的结论。

## 未做（留待后续）

- 手柄相机绑定（右摇杆瞄准、Back/Select 切视角保持现状）；负倾斜 / 画面翻转；缩放超出 1.0–2.0×；手柄 / 触屏对 Q·E·R·T 或中键拖动之外的新增相机操作入口；相机位置 / 焦点偏移。
- 主题 6「霜港」（`59-v48-themes.js` 仍为 1 行占位）；独立「进化图鉴 / 说明屏」；自定义挑战的排行榜 / 云端 / 昵称 / 签名防伪。
- 既有数值 / 阈值 / 公式的任何调整；真人平衡校准。
- 发布本身（Release / Pages / itch / 文档回填）——等用户明确说「发布」后由 Lead 执行。
