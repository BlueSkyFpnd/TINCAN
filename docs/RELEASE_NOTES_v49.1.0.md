# TINCAN v49.1.0 发布说明

> 发布日期：2027-01-01 · 类型：**体验补丁「自由视角」（纯视觉选项）**，叠加全部 v49.0.0 内容（8 条进化/合成 + 自定义挑战码 UGC）
> 状态：**发布候选（local-ready）** —— 本地 `main` 已含 v49.1.0 全部候选内容（HEAD `404ef76`，未 push）；**用户确认「发布」后**由发布方执行 Release / Pages / itch 并回填本文件所有「待回填」项。
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan
> 基线：线上仍为 **v48.1.0**（发布提交 `27e17d1`；入口 `index.v48.1.0.html` 1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`）。**v49.0.0 内容/玩法包候选（进化/合成 + 自定义挑战码 UGC）从未单独发布**，其全部内容包含在本 v49.1.0 中；v49.0.0 候选（`f160f03`，1,163,215 B / 63 模块）的指纹只对应那个时点，不再等于当前 HEAD。
> 本版**候选**入口 `index.html` ＝ **1,177,626 字节**，SHA-256 `DEA63297964E29F5B0778B87CDDAFD18F1D1155A9885675FCB76EAC97C2344F5`，**64 个 src 模块**，scriptBytes 1,176,064（19,186 行）；`<title>TINCAN · 铁罐 v49.1.0</title>`、`VER='v49.1.0'`。候选指纹以当前 HEAD `404ef76` 为准；若 Lead 回归后改动，由发布方收尾统一回填。

## 这一版带来什么

v49.1.0 是继 v49.0.0 内容包之后的**体验补丁「自由视角」**：把镜头从「俯视 ↔ 等距」两档切换扩展为**键鼠 360° 自由相机**——对局内**鼠标中键拖动**旋转/俯仰、**滚轮**缩放、**Q / E / R / T** 键盘旋转与俯仰、**双击中键**复位、设置里「视角旋转」放开到 **−180°..+180° 全 360°**，底部居中 HUD 短暂显示当前视角参数，首次进真实对局弹一次操作提示。全部逻辑在新模块 `src/js/62-v491-freelook.js`（242 行 / 11,879 B），host 只做最小接线（02 / 08 / 36 / 52 / 58 / 63）。**纯视觉选项**：不改玩法、随机流、分数、成就、续玩档；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11 条、`UPGS` 22 条、`V49_EVOS` 8 条全部未改。

本版同时**首次交付 v49.0.0 内容/玩法包**（候选从未单独发布）：

- **进化/合成**（`src/js/60-v49-evolve.js`，147 行 / 8,132 B）：22 条升级线中取 16 条组成 **8 条进化配方**（弹幕风暴 / 相位壁垒 / 钢铁堡垒 / 磁轨炮 / 弹射风暴 / 掠食者 / 霰射核心 / 冰霜核心）；两条源线都达到配方等级时，**选卡（`clickCard`）后自动判定**并触发：一次性把效果写进 `P` / `S` → `clampStats()` → 两条源线**满级封存**（不再进抽卡池、从 pins 移除）→ `S.evos.push(id)` → toast「进化！{名}」→ 金色 ring（不写 `flashA`）。每局每条只触发一次、幂等。
- **自定义挑战码 UGC**（`src/js/61-v49-custom.js`，421 行 / 17,898 B）：新码制 `TINCAN-C-<seed7>-<meta3>-<chk4>`（25 字符），编码「32-bit 种子 + 1–3 条词缀 + 难度（简单/普通/困难）」；**输入即开同一局**（同码同种子、同词缀、同难度、同地图与生成队列），不写 `tincan.run` / `tincan.history`、不动 `tincan.best`、不发徽章 / Heat 解锁 / 成就。模式面板「输入挑战码…」浮层加高（186 → 340）并新增 **本周精选 3 档**（每周一随 ISO 周轮换，确定性）与 **随机挑战**；唯一存档键 **`tincan.custom`** 记录**本码最佳**；结算屏「再战本码 / 复制成绩 / 返回标题」+ 分享文本 + 成绩卡 `mode='custom'`（PNG 仍 1200×630）；手柄结算焦点 `reset / copy / home / card`。

| 项 | v48.1.0（线上） | v49.0.0 候选（未发布） | v49.1.0（发布候选） |
|---|---|---|---|
| 入口字节数 | 1,128,095 | 1,163,215 | **1,177,626** |
| src 模块数 | 61 | 63 | **64**（新增 `62-v491-freelook.js`，原 `62-main-loop.js` → `63-main-loop.js`） |
| scriptBytes / 行数 | 1,126,533 / 18,238 | 1,161,653 / 18,923 | **1,176,064 / 19,186** |
| 版本串 | `v48.1.0` | `v49.0.0` | **`v49.1.0`** |
| 视角旋转范围 | ±60°（`applyYaw` clamp） | ±60° | **−180°..+180° 全 360°**（任意角归一，最短角差插值） |
| 视角倾斜 / 缩放 | 0–55° / 1.0–2.0× | 0–55° / 1.0–2.0× | 0–55° / 1.0–2.0×（拖动与滚轮改为阻尼平滑） |
| 成就 / 设置行 / 可重绑定动作 | 11 / 19 / 9 | 11 / 19 / 9 | 11 / 19 / 9（不变） |
| 军械库 | 11 件 / 295 徽章 | 11 件 / 295 徽章 | 11 件 / 295 徽章（不变） |
| 22 张升级卡 `max` / `f()` | 原样 | 零改动 | 零改动 |
| 该版新增 localStorage 键 | `tincan.guide` | `tincan.custom` | **无新键**（仅 `tincan.guide` 对象内新增 `camTip` 字段；`tincan.opt` 的 `yaw / tilt / zoom` 为原字段） |

本版**未做**：任何既有玩法数值 / 阈值 / 公式调整；新成就、新设置行、新按键动作、新主题（`59-v48-themes.js` 仍为占位）；手柄相机绑定（右摇杆瞄准、Back/Select 切视角照旧）；负倾斜 / 画面翻转；缩放超出 1.0–2.0×；独立「进化图鉴 / 说明屏」；自定义挑战的排行榜 / 云端 / 昵称 / 防伪签名；真人平衡校准；发布本身（当前为候选，等用户说「发布」）。

## 自由视角（v49.1 新增）

### 1. 操作方式

| 输入 | 生效范围 | 行为与参数 |
|---|---|---|
| **鼠标中键拖动** | 仅对局进行中（`S.mode==='play'`、未暂停、不在新手教程 / 教学浮层内） | 水平拖动 → yaw 旋转，`yaw += dx_UI × 0.38°/px`，**无角度上限**（归一到 −180..+180）；垂直拖动 → 俯仰，`tilt += dy_UI × 0.22°/px`，clamp **0..55°**；拖动期间光标 `grabbing`，松开进入阻尼收尾。选卡 / 整备 / 标题 / 结算界面中键无效（不触发任何 UI） |
| **双击中键** | 仅对局进行中 | 两次中键按下间隔 **< 360 ms** = 视角复位：`yaw 0° / tilt 33° / zoom 1.4×`（阻尼过渡，伴随 `SFX.ui()`）；HUD 显示约 1.4 s |
| **滚轮** | 对局 / 选卡 / 整备（未暂停、非教程、非挑战码输入浮层） | 缩放平滑 **±0.1×/格**，clamp **1.0–2.0×**；**向上滚 = 放大**；累积阈值 **90**（`deltaMode` 行模式 ×32、页模式 ×240；触控板小步累积到 90 才跳一格；反向滚动先清累积）；`preventDefault()` 阻止页面滚动。整备 / 标题 / 结算界面无效 |
| **`Q` / `E`** | 对局内按住（未暂停、非教程、非拖动中） | yaw 连续旋转 **±110°/s**（Q 逆、E 顺） |
| **`R` / `T`** | 同上 | `R` 更俯视（tilt −42°/s）、`T` 更斜更立体（tilt +42°/s）；tilt 仍 clamp 0..55°。**固定键**：仅当该键未被 `OPT.keys` 9 个动作占用时生效——玩家把动作绑到 Q/E/R/T 时相机键自动让位（`v491KeyBusy`） |
| **设置 → 视角旋转** | 暂停 / 设置面板（滑条行） | 滑条范围 **−180°..+180°（全 360°）**，`optVal` 归一 `(yaw+180)/360`，拖动映射 `t*360−180`；箭头每次 **±6°**，`clamp −180..180`；拖动走 `v491CamSetTarget('yaw', …)` 阻尼平滑，收尾后统一 `refreshView()` 一次 |
| **设置 → 视角倾斜** | 暂停 / 设置面板（滑条行） | 范围 0–55° 不变；拖动改走 `v491CamSetTarget('tilt', t*55)` 阻尼平滑（带回退旧代码路径），箭头每次 ±3° 不变 |
| **保留不变** | — | `V`（俯视 ↔ 等距切换，即 `OPT.yaw` 0↔40）、`P`/`Esc`、`Space`/`Enter`、Back 切视角、手柄右摇杆瞄准 / Back 切视角；`V` 的往返行为由冒烟 K 组复核（`V` 仍 0↔40） |

### 2. HUD 与首次提示

- **HUD**（`v491DrawCamHud()`，由 `52-main-draw.js` 在 `drawV46Toasts()` 之后、`v481DrawPadFocus` 之前调用）：底部居中两行 pill，`h=46`、`w=min(W−24, 470)`、`y=H−h−10`；第一行 `视角 {y}° · 倾斜 {t}° · 缩放 {z}×`（EN `Orbit {y}° · Tilt {t}° · Zoom {z}×`，y/t 取整、z 两位小数），第二行操作提示 `中键拖动 旋转/俯仰 · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键 复位`（EN `Middle-drag orbit/tilt · Wheel zoom · Q/E rotate · R/T tilt · Double-click middle reset`）。仅 `v491HudT > 0 && S.mode==='play' && !paused && tutorialStep<0` 时绘制；拖动 / 按键 / 滚轮 / 滑条后显示约 **1.2 s**，复位 **1.4 s**，最后 0.35 s 淡出（`alpha = clamp(hudT/0.35, 0, 1)`）。与左上 toast、顶部提示条不重叠。
- **首次提示**（`v491Guide()`，每帧在 `v491CamTick` 内调用）：首次进入**真实对局**（`S.mode==='play'`、`S.t > 0.9 s`、非暂停、非教程 / 教学浮层）时 toast 一次 `新：中键拖动可 360° 自由旋转视角 · 滚轮缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键复位`（EN `New: middle-drag to orbit the camera 360° · wheel zoom · Q/E rotate · R/T tilt · double-click middle reset`），并写 `tincan.guide.camTip=1`（合并写入，保留 `modesTip` 等已有字段；`58-v481-share.js` 的 `v481GuideTick` 写 `tincan.guide` 时同步改为合并对象）。`?auto=1` / `?demo=1` / `?perf=1` 启动、demo 演示、教学关均不弹；每浏览器只弹一次。
- **EN**：`V491_TXT` 中文源 + `EN_V491`（3 条整串 + 3 个标签词）`Object.assign(EN, EN_V491)`；EN 下 HUD / 提示无汉字（冒烟 K 组核对）。

### 3. 平滑阻尼、收尾重建与修复

- **共用通道**：中键拖动 / 滚轮 / Q·E·R·T / 设置滑条 / 复位 / 触屏双指手势共用 `camT` 目标 + `camDampActive` 阻尼通道；`frame()`（`63-main-loop.js`）中 **`v491CamTick(dt)` 先于 `updateCamDamping(dt)`** 调用——tick 只改目标、做键位与首用提示、在阻尼结束后统一 `refreshView()`；`updateCamDamping` 负责指数平滑与收尾 `saveOpt()`（yaw `k=18`、tilt `k=14`、zoom `k=16`）。
- **dirty → 收尾一次重建**（`404ef76`）：`v491DirtyView` 在 `v491CamMove`（仅 dy≠0，即倾斜变化）、`v491Wheel`（缩放变化）、`v491CamTick`（R/T 俯仰变化）、`v491CamSetTarget` / `v491CamReset`（滑条 / 复位）时置位；`v491CamTick` 每帧在 **`v491DirtyView && !camDampActive`** 时调用 `refreshView()` 一次并清标记。效果：拖动 / 滚轮 / 按键**过程中不再每个 pointermove 整表重建**，阻尼收尾后统一重建并落盘一次；墙面贴图 / 离屏缓冲不陈旧（冒烟 D2b「拖动中 dirty=true 不重建」、D3b「收尾后 dirty 清、refreshView 已执行」、L2「真实拖动后收尾 dirty 清、damp=false、tilt 在 0..55」）。
- **`updateCamDamping` 取整停住修复**（`08-input.js`）：旧代码阻尼期间每帧把 yaw / tilt / zoom 做两位或三位小数取整，高帧率 / 小步长下会停在距目标 0.01°（zoom 0.001×）处、settle 永不触发（触屏旧路径的潜在问题顺带修复）。现改为：阻尼期间**直接应用原值**（不取整）；近目标吸附（`|Δyaw| < 0.03°`、`|Δtilt| < 0.03°`、`|Δzoom| < 0.003` 直接取目标）；yaw 按**最短角差**插值（178° → −178° 走 4° 近路，不绕 356°）；settle 阈值放宽为 0.03 / 0.03 / 0.003 并统一吸附到目标、`saveOpt()`。阻尼期间 `OPT.yaw / tilt / zoom` 为浮点数（原先每帧两位小数），settle 时精确吸附到目标并落盘。

### 4. 设置滑条与触屏

- **设置 19 行不变**（`36-pause-settings.js`）：`optVal('yaw')` → `clamp(((OPT.yaw===undefined?0:OPT.yaw)+180)/360, 0, 1)`；`optSet('yaw', d)` → `clamp(yaw + d*6, −180, 180)`；滑条拖动行 `tilt` → `v491CamSetTarget('tilt', t*55)`、`yaw` → `v491CamSetTarget('yaw', t*360−180)`（均带回退旧代码）。效果：设置里「视角旋转」从旧 −60°..+60° 改为 **−180°..+180° 全 360°**，「视角倾斜」拖动改为阻尼平滑；拖动时不再每个 pointermove 整表重建，而是收尾后 `refreshView()` 一次。
- **触屏双指手势**（`08-input.js`）：手势仍存在，yaw 也**放开到 360°**（原先 ±60°）——`camT.yaw = g.yaw0 + da*180/Math.PI + (midX−g.midX0)*0.16`，不再 clamp；tilt 仍 0..55°、zoom 仍 1.0–2.0×；yaw 在阻尼里按最短角差归一。

## 兼容性、存档与红线

- **纯视觉**：不改变玩法、随机流、分数、成就、续玩档、每日 / 周常 / 连战 / 无尽 / 自定义记录；不新增全屏闪白（无新 `flashA`）；无新外部资源、不联网。
- **存储**：唯一新增字段 `tincan.guide.camTip=1`（并入既有 `tincan.guide` 对象；`tincan.guide` 仍是同一键）；`tincan.opt` 的 `yaw / tilt / zoom` 仍为原有字段，未改键名、未改默认值（yaw 0 / tilt 33 / zoom 1.4）。
- **旧存档**：旧 yaw 在 ±60° 内的存档继续有效（新 `applyYaw` 对 ±60° 内角度给出相同 `YAW` 弧度）；旧版 v48.1.0 若读到本版写入的超出 ±60° 的 yaw，会按旧 `applyYaw` 的 `Math.max(-60, Math.min(60, deg))` 夹回 ±60°，不崩。
- **不改动项**：`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11 条、`UPGS` 22 条、`V49_EVOS` 8 条、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑——全部不变。
- **按键冲突**：相机固定键 Q/E/R/T 只在该键未被 `OPT.keys` 绑定时生效（`v491KeyBusy` 查 `OPT.keys`）；玩家把动作绑到相机键时，相机让位、不产生一键两用。
- **模块编号**（`8948ee8`）：新增 `62-v491-freelook.js`（D0 先占位 1 行），原 `62-main-loop.js` → `63-main-loop.js`（仅改名），manifest 序号 00…63 连续、**64 模块**；`404ef76` 后 `62-v491-freelook.js` 242 行 / 11,879 B（任务简报中的「239 行」是 `404ef76` 之前的数，最终为 242 行）。
- **PWA / 版本常量**：候选仓库的根 `manifest.json`（name `TINCAN 铁罐 v48.1.0`）、`sw.js`（`CACHE='tincan-v48.1.0'`）、`package.json.version`（`48.1.0`）**仍为 v48.1.0**；**发布提交**统一改为 `v49.1.0` / `tincan-v49.1.0` / `index.v49.1.0.html`（待回填）。`src/template.html`、`00-core.js`、`src/manifest.json`、`src/snapshot.json`、`tools/ci-smoke.mjs` 锚点已在 `c19410c` / `404ef76` 更新。

## 验证数据

| 验证 | 结果 |
|---|---|
| `node tools/build.mjs --check`（候选 `404ef76`） | **PASS** |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `node tools/ci-smoke.mjs`（锚点已更新为 `v49.1.0` / `DEA63297…44F5` / `1177626`） | **13/13** |
| `v491/qa/freelook-smoke.mjs`（自由视角专项，真实 CDP） | **37/37 通过**（A–L 组，见「QA 覆盖要点」） |
| 截图目检（`v491/qa/shots/`） | Lead 已目检 2D / GL 四个象限与拖动收尾图：世界旋转正确、墙体 / 贴图正常、HUD 不随之旋转 |
| 全套既有回归（v49.1.0 harness：`verify-v491` = qa_daily / qa_i18n / ci-smoke + 15 步；14 套旧套件含 `qa_v49_evolve` 88、`qa_v49_custom` 126 等） | **（待回填）**（由 Lead 收尾回填每条数字与结果、适配说明） |
| 性能两轮 60 s live（`v491/perf/raw/`） | **（待回填）**（v49.0.0 候选基线两轮 avgFps 235.73 / 235.65、p99.9 37.5 / 37.5 ms、work mean 1.68 / 1.63 ms、heap max 29.13 / 28.05 MB、pageErrors 0 / 0；v48.1.0 234.37 / 235.53；见 [docs/perf/PERF_SUMMARY_v49.1.0.md](perf/PERF_SUMMARY_v49.1.0.md)） |
| GitHub Actions / Pages / GitHub Release / itch | **待回填** |

```powershell
# 候选自检（仓库根 C:\DSH Game\github-publish）
node tools/build.mjs --check          # CHECK PASS（index.html == src 构建结果）
node --test tools/build.test.mjs      # T1–T5 5/5
node tools/ci-smoke.mjs               # 13/13（锚点已为 v49.1.0 / DEA63297…44F5 / 1177626）
# 自写冒烟（本地，需 Node ≥ 22 + 本机 Chrome/Edge；不在 CI）
node "C:\DSH Game\v491\qa\freelook-smoke.mjs"
```

### QA 覆盖要点（`v491/qa/freelook-smoke.mjs`，37/37）

- **A** `applyYaw` 任意角归一 / sin·cos；**A2** 最短角差（`v491YawDelta`）；**B** `setTarget` 阻尼平滑 → 收尾 90 / 50 / 1.8 落盘；**B3** `YAW` 同步；**C** 178 → −178 跨 ±180 最短路径（4° 而非 356°）；**D** 真实 CDP 中键拖动 200 / 80 客户端 px → yaw / tilt 按 UI px ×0.38° / ×0.22° 变化 → 不误触开火 / 冲刺 → 松开阻尼收尾落盘；**D2b** 拖动中 `dirty=true` 不重建；**D3b** 收尾后 `dirty` 清、`refreshView` 已执行；**E** 双击中键复位 0 / 33 / 1.4；**F** 滚轮 1.4 → 1.5 → 1.6 → 1.5；**G** E/Q 旋转与 T/R 俯仰、键位占用让位；**H** yaw 滑条 360°（`optVal` 0.5@0°、点 75% → 目标 90 阻尼收尾、tilt 50% → 27.5、箭头 ±6、边界 clamp ±180）；**I** HUD 中文文本 + 1.5 s 后消失；**J** 首次进对局 toast 一次并写 `tincan.guide.camTip=1`、二次不弹；**K** 红线 9 / 19 / 11 / 11 / 295 / 11 / 22、`V` 仍 0↔40、EN HUD 无汉字、0 异常；**L** 2D 与 GL 各 4 象限 yaw 45 / 135 / 225 / 315 渲染无异常 + **L2** 真实拖动后收尾 `dirty` 清、`damp=false`、tilt 在 0..55。结果文件 `v491/qa/freelook-smoke-results.json`（37 项全 `ok`）；截图 `v491/qa/shots/freelook-{2d,gl}-yaw{45,135,225,315}.png` 与 `freelook-{2d,gl}-drag-settle.png`。

## 发布物

- **候选入口** `index.html`：**1,177,626 字节**，SHA-256 `DEA63297964E29F5B0778B87CDDAFD18F1D1155A9885675FCB76EAC97C2344F5`（单文件、离线、无新外部资源；`<title>TINCAN · 铁罐 v49.1.0</title>`，`VER='v49.1.0'`；64 个 src 模块，scriptBytes 1,176,064 / 19,186 行）。
- **发布提交**：**待回填**（提交哈希 / 标题 / 变更文件；候选内容基线 `404ef76`；提交链见下）。发布提交只动根 `manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html` / `dist/TINCAN-v49.1.0.zip` / `docs/project/RELEASE_RECORD_v49.1.0.md`，不改 `src/` 与 `index.html`。
- **提交链**（`github-publish`，本地 `main` 领先 `origin/main` 14 个提交；`origin/main` = `f051594`，线上 v48.1.0）：
  - v49.0.0 内容包（未单独发布）：`fadf2b5`（v49 D0）→ `a5a0303` → `19b0e0f`（evolve 线）→ `9c73dd3`（custom 线）→ `b3f6d04`（merge evolve）→ `a97e0d2`（merge custom）→ `1dbb11e`（浮层副标题）→ `f160f03`（bump v49.0.0）→ `39848a8`（v49.0.0 文档）；
  - v49.1.0 自由视角：`8948ee8`（D0 编号让位：新增 `62-v491-freelook.js` 占位，原 `62-main-loop.js` → `63-main-loop.js`，63→64 模块）→ `7e6145c`（自由视角实现，10 files，+554 / −36）→ `c19410c`（bump v49.1.0：template title、00-core `VER`、manifest `version`、ci-smoke 锚点）→ `404ef76`（拖动 / 滚轮 / 按键路径在倾斜或缩放变化时标记 dirty → 阻尼收尾后统一 `refreshView()` 一次；冒烟 37/37）→ **发布提交：待回填**。
- `index.v49.1.0.html`（入口副本）：**待回填**（字节数 / SHA-256，应与候选 `index.html` 等字节）。
- `dist/TINCAN-v49.1.0.zip`（离线包 / Release 资产）：**待回填**（字节数 / SHA-256 / 条目数 / 未压缩字节 / Release digest）。
- `tincan-html5-v49.1.0.zip`（itch 页内试玩包）：**待回填**（字节数 / SHA-256 / 条目数）。
- 页面描述 v8 / 安装说明 / Devlog / 包清单：**待回填**。
- PWA / 线上：`manifest.json` name `TINCAN 铁罐 v49.1.0`、`sw.js` `CACHE='tincan-v49.1.0'`、Actions run、Pages `built@<发布提交>`、线上真机冒烟（`ver=v49.1.0`、`renderGL`、`sw`、0 异常）：**待回填**。
- 保留回退资产（不动）：`index.v48.1.0.html`（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`）、GitHub Release `v48.1.0`；更早版本资产不动。

## 变更文件清单（行数 / 字节为 v49.1.0 候选实测；vs v49.0.0 候选）

| 文件（`src/js/`） | v49.0.0 → v49.1.0 | 改动摘要 |
|---|---|---|
| `62-v491-freelook.js` | 新增（D0 占位 1 行 → **242 / 11,879**） | 全部自由视角逻辑：`V491_TXT` / `EN_V491`、`v491NormYaw` / `v491YawDelta` / `v491CamSync` / `v491KeyBusy` / `v491CamSetTarget` / `v491CamReset` / `v491CamDown` / `v491CamMove` / `v491CamUp` / `v491Wheel` / `v491Guide` / `v491CamTick` / `v491DrawCamHud` / `v491CamState`、`window.__v491 = {normYaw, yawDelta, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, hud}` |
| `63-main-loop.js`（原 `62-main-loop.js`） | 111 / 4,193 → **112 / 4,338** | 仅改名（D0）+ `frame()` 中在 `updateCamDamping(dt)` **之前**加 1 行 `v491CamTick(dt)` |
| `02-config.js` | 388 / 18,018 → **391 / 18,168** | `applyYaw(deg)` 改为任意角归一 `let d=((+deg+180)%360+360)%360−180; if(d<=−180)d=180;`，移除旧 `±60°` clamp |
| `08-input.js` | 416 / 20,306 → **432 / 21,961** | 新增 `camNormYaw` / `camYawDelta`；触屏双指 yaw 去掉 ±60 限制；`updateCamDamping` 最短角差插值 + 近目标吸附 + 去取整 + settle 阈值 0.03 / 0.03 / 0.003 与统一吸附 `saveOpt()`；`blur` 追加 `v491CamUp()`；`pointerdown` 右键冲刺分支后加中键分支 `e.button===1 → v491CamDown(p,e)`（其它界面中键忽略）；`pointermove` 非触屏分支加 `v491CamMove(u)`；`endPointer` 首行加 `v491CamUp()`；末尾新增 `cv.addEventListener('wheel', …{passive:false})` 调 `v491Wheel` 并 `preventDefault()` |
| `36-pause-settings.js` | 327 / 18,211 → **327 / 18,565** | `optVal('yaw')` 归一 360°；`optSet('yaw',d)` `clamp(yaw + d*6, −180, 180)`；滑条拖动行 `tilt` / `yaw` 改走 `v491CamSetTarget`（带回退旧代码）；19 行总数不变 |
| `52-main-draw.js` | 206 / 8,435 → **207 / 8,566** | `drawV46Toasts()` 之后 `v491DrawCamHud()`（在 `v481DrawPadFocus` 之前） |
| `58-v481-share.js` | 673 / 32,246 → **673 / 32,343** | `v481GuideTick` 写 `tincan.guide` 时改为合并对象（保留 `camTip` 等已有字段） |
| `00-core.js` | 12 / 637（字节不变） | `VER` → `'v49.1.0'` |
| `src/template.html` | 字节不变 | `<title>TINCAN · 铁罐 v49.1.0</title>` |
| `src/manifest.json` | 64 模块 | 新增 62 条目（标题「v49.1 自由视角：360° 环绕 / 中键拖动 / 滚轮缩放 / Q·E·R·T / 双击复位 / HUD」）；63 标题「主循环 frame()、启动与 Service Worker 注册（原 62 改名）」；`version` → `v49.1.0`；`scriptBytes` 1,176,064 |
| 合计 | 63 模块 / 18,923 行 / 1,161,653 B → **64 模块 / 19,186 行 / 1,176,064 B** | `index.html` 与 `src/snapshot.json` 由 `node tools/build.mjs` 重建 |
| `tools/ci-smoke.mjs` | 锚点 | `EXPECTED_VERSION='v49.1.0'`、`EXPECTED_INDEX_SHA256=DEA63297…44F5`、`EXPECTED_INDEX_BYTES=1177626` |
| 根 `manifest.json` / `sw.js` / `package.json` | 未动（仍 v48.1.0） | 发布提交才切换为 v49.1.0 / `tincan-v49.1.0` / `index.v49.1.0.html` |

- **版本常量**（`c19410c` + `404ef76`）：`src/snapshot.json`：`version=v49.1.0`、`bytes=1177626`、`sha256=DEA63297…44F5`、`scriptInnerBytes=1176064`、`modules=64`。
- **未改**：`src/js/00–61` 中除上表外的全部文件（含 `60-v49-evolve.js` / `61-v49-custom.js`）、`01-i18n.js`、`UPGS` 22 条、`V49_EVOS` 8 条、`V48_MODS` 11 条、`tools/*`（除 `ci-smoke.mjs` 锚点）、根 `manifest.json` / `sw.js` / `package.json`。

## 未发布期间的状态说明

- 本文件写于**发布候选阶段**：`index.html` 已是 v49.1.0 内容（`VER='v49.1.0'`），但仓库根的 PWA 清单 / Service Worker / `package.json` 仍是 v48.1.0；`index.v49.1.0.html`、`dist/TINCAN-v49.1.0.zip`、Release `v49.1.0`、itch 两包 / 描述 v8 / Devlog 都还不存在；线上（GitHub Pages / Release / itch）仍是 v48.1.0。从仓库直接打开或部署 `index.html` 只会看到「内容 v49.1.0、PWA 缓存名 v48.1.0」的候选状态，属预期。
- **v49.0.0 内容包在 v49.1.0 中**：v49.0.0 的 8 条进化与自定义挑战码代码 / 数据 / 存档键（`tincan.custom`、`S.evos`）与候选时点完全一致；v49.0.0 系列文档里已填写的验证 / 性能数字对 v49.0.0 候选时点仍为真实，但**发布记录以 v49.1.0 系列文档为准**。
- **回退路径随时可用**：v48.1.0 的入口副本、发布包与 Release 都在原位（见 [ROLLBACK_v49.1.0.md](ROLLBACK_v49.1.0.md)）；v49 的存档字段（`tincan.custom`、`S.evos`、`tincan.guide.camTip`）被 v48.1.0 安全忽略。
- **若用户取消发布**：保持候选状态即可——不 push、不建 Release、不更新 itch；`docs/ITCH_PAGE.md` §23 保持「发布进行中」；各文件的「待回填」保持原样不改写为发布数据。

## 已知限制

- **自由视角**：中键拖动只在「对局进行中」（`S.mode==='play'`、未暂停、不在新手教程 / 教学浮层内）生效，选卡 / 整备 / 标题 / 结算界面中键无效（不触发任何 UI）；滚轮缩放对局 / 选卡 / 整备生效，整备、标题、结算界面无效，触控板小步累积到 90 才跳 0.1×；键盘 Q/E/R/T 为固定键，仅当未被 `OPT.keys` 9 个动作绑定时生效，玩家把动作绑到 Q/E/R/T 时相机键自动让位；倾斜仍限定 0–55°（不提供负倾斜 / 翻转），缩放仍 1.0–2.0×，yaw 可 360° 无限环绕（−180..+180 归一）；触屏双指手势仍在、yaw 也放开到 360°（原先 ±60°）；首次进真实对局提示每浏览器只弹一次（`tincan.guide.camTip=1`），`?auto=1` / `?demo=1` / `?perf=1`、demo、教学关不弹；HUD 仅在拖动 / 按键 / 滚轮 / 复位后约 1.2–1.4 s 显示并淡出；纯视觉，不改玩法 / 随机流 / 分数 / 成就 / 续玩档；阻尼期间 `OPT.yaw / tilt / zoom` 为浮点数，settle 时精确吸附并落盘；性能只测了 60 s demo（wave 1–6）。
- **v49.0.0 内容（沿用）**：进化只在 `clickCard` 选卡路径触发（开局保底 / 起步补发不触发）、源线满级封存后不可再抽、含军械库卡的配方受持有门控、无独立「进化图鉴 / 说明屏」、8 条配方为设计值未真人校准；自定义挑战码只编码 seed + 词缀 + 难度（20-bit 校验，**不是防伪 / 防作弊**），无昵称、无后端、无排行榜、无云同步，本周精选按本地日期 ISO 周轮换，custom 局不写 `tincan.run` / `tincan.history` / 不发成就徽章 / 不解锁 Heat，`tincan.custom` best ≤32 码、recent ≤8，挑战码浮层仍是 HTML DOM、手柄不覆盖输入与精选行点击，浮层高度 340 在极小视口（高度约 <364）可能溢出，`qa_v49_evolve` / `qa_v49_custom` 不在 CI，需本机 Chrome/Edge + Node ≥ 22。
- **继承**：v48.1.0 / v48.0.0 的全部边界（主题 6「霜港」未做、手柄不覆盖教程 / 改键 / 浮层、成绩卡系统字体与下载降级、`tools/qa` 本地验收、英文 UI 未经母语审校、性能采样仅 60 s 等）继续有效。
- 完整清单见 [KNOWN_LIMITATIONS_v49.1.0.md](KNOWN_LIMITATIONS_v49.1.0.md)。

## 升级与回退

- **玩家（在线）**：发布后刷新页面即可；PWA 首次刷新会在后台把 Service Worker 切到 `tincan-v49.1.0`，必要时再刷新一次。旧存档自动继承：`tincan.guide.camTip` 缺省视为未提示过（首次进对局会再提示一次），`tincan.opt` 的 yaw / tilt / zoom 原字段照读。
- **玩家（离线）**：发布后重新下载 `dist/TINCAN-v49.1.0.zip` 解压覆盖（或 Release `v49.1.0` 资产）；旧存档自动继承。
- **回退到 v48.1.0**：用 `index.v48.1.0.html`（1,128,095 字节 / `4D47D53E…44EE`）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB5…508C`）或 GitHub Release `v48.1.0`；仓库 / Pages / itch 步骤与缓存注意点见 [ROLLBACK_v49.1.0.md](ROLLBACK_v49.1.0.md)。
- 变更明细见 [CHANGELOG_v49.1.0.md](CHANGELOG_v49.1.0.md)；玩法说明见 [GAMEPLAY_zh.md](GAMEPLAY_zh.md) 末尾「v49.1.0 新增：自由视角」小节；工程说明见 [ENGINEERING_zh.md](ENGINEERING_zh.md) §6.6。
