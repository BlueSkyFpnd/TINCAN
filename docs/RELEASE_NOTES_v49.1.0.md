# TINCAN v49.1.0 发布说明

> 发布日期：2027-01-01 · 类型：**体验补丁「自由视角」：yaw + 俯仰双轴 360°（纯视觉选项）**，叠加全部 v49.0.0 内容（8 条进化/合成 + 自定义挑战码 UGC）
> 状态：**已发布（2027-01-01）** —— 用户 23:03「可以，先发布」。发布提交 **`decef219e4ce14fc3c94bff516926c5998f1c6e0`**（`decef21`，`Release TINCAN v49.1.0: 360-degree free-look camera (yaw + pitch, underside view), evolutions & custom challenge codes, daily 2.0, weekly, Boss Rush, endless, gamepad menus`；5 files changed +19,243/−7：`manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html`（新增）/ `dist/TINCAN-v49.1.0.zip`（新增）；**不改 `src/` 与 `index.html`**）；已 push（`f051594..decef21 main -> main`）。GitHub Pages、GitHub Release `v49.1.0`、itch 均已上线 v49.1.0（Actions `53156106581` success、Pages `built@decef21`、Release published 2027-01-01T15:06:53Z、itch 两包 / 描述 v8 / Devlog 1951468）。
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.1.0
> 基线：上一正式版为 **v48.1.0**（发布提交 `27e17d1`；入口 `index.v48.1.0.html` 1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，仍保留作回退）。**v49.0.0 内容/玩法包候选（进化/合成 + 自定义挑战码 UGC）从未单独发布**，其全部内容包含在本 v49.1.0 中；v49.0.0 候选（`f160f03`，1,163,215 B / 63 模块）的指纹只对应那个时点。
> 本版入口 `index.html`（= `index.v49.1.0.html`）＝ **1,180,252 字节**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`，**64 个 src 模块**，scriptBytes **1,178,690**（**19,202 行**）；`<title>TINCAN · 铁罐 v49.1.0</title>`、`VER='v49.1.0'`。候选内容基线 `93c7e07`（发布提交未改 `src/` 与 `index.html`，指纹一致）。

## 这一版带来什么

v49.1.0 是继 v49.0.0 内容包之后的**体验补丁「自由视角」**：把镜头从「俯视 ↔ 等距」两档切换扩展为**双轴 360° 自由相机**——**水平 yaw 360° 环绕** + **俯仰 tilt 360° 环绕**（0° 正俯视 → 90° 贴地平线 → 90°–270° 翻到看板底面，180° 正底视 → 270° 另一侧地平线 → 360° 回正俯视）。键鼠：对局内**鼠标中键拖动**旋转/俯仰、**滚轮**缩放、**Q / E / R / T** 键盘旋转与俯仰、**双击中键**复位、设置里「视角旋转」**−180°..+180°** 与「视角倾斜」**0–360°** 两条 360° 滑条、底部居中 HUD 短暂显示当前视角参数、首次进真实对局弹一次操作提示（文案说明「超过 90° 翻到看板底面」）。全部相机逻辑在新模块 `src/js/62-v491-freelook.js`（243 行 / 12,311 B）；俯仰 360° 另触及 `02 / 08 / 36 / 63` 的归一与滑条、GL 轨道相机 / 底面光照 / 地板 `DoubleSide` / 水面反射关闭（`38 / 41 / 45 / 46`）与 2D 带符号投影 / 绝对半径 / 反序排序 / 墙贴图高度（`03 / 07 / 21 / 23 / 24 / 29 / 51 / 52`；提交 `45e3cc4`，19 files +207/−175）。**纯视觉选项**：不改玩法、随机流、分数、成就、续玩档；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11 条、`UPGS` 22 条、`V49_EVOS` 8 条全部未改。

本版同时**首次交付 v49.0.0 内容/玩法包**（候选从未单独发布）：

- **进化/合成**（`src/js/60-v49-evolve.js`，147 行 / 8,132 B）：22 条升级线中取 16 条组成 **8 条进化配方**（弹幕风暴 / 相位壁垒 / 钢铁堡垒 / 磁轨炮 / 弹射风暴 / 掠食者 / 霰射核心 / 冰霜核心）；两条源线都达到配方等级时，**选卡（`clickCard`）后自动判定**并触发：一次性把效果写进 `P` / `S` → `clampStats()` → 两条源线**满级封存**（不再进抽卡池、从 pins 移除）→ `S.evos.push(id)` → toast「进化！{名}」→ 金色 ring（不写 `flashA`）。每局每条只触发一次、幂等。
- **自定义挑战码 UGC**（`src/js/61-v49-custom.js`，421 行 / 17,898 B）：新码制 `TINCAN-C-<seed7>-<meta3>-<chk4>`（25 字符），编码「32-bit 种子 + 1–3 条词缀 + 难度（简单/普通/困难）」；**输入即开同一局**（同码同种子、同词缀、同难度、同地图与生成队列），不写 `tincan.run` / `tincan.history`、不动 `tincan.best`、不发徽章 / Heat 解锁 / 成就。模式面板「输入挑战码…」浮层加高（186 → 340）并新增 **本周精选 3 档**（每周一随 ISO 周轮换，确定性）与 **随机挑战**；唯一存档键 **`tincan.custom`** 记录**本码最佳**；结算屏「再战本码 / 复制成绩 / 返回标题」+ 分享文本 + 成绩卡 `mode='custom'`（PNG 仍 1200×630）；手柄结算焦点 `reset / copy / home / card`。

| 项 | v48.1.0（上一正式版） | v49.0.0 候选（未发布） | v49.1.0（已发布） |
|---|---|---|---|
| 入口字节数 | 1,128,095 | 1,163,215 | **1,180,252** |
| src 模块数 | 61 | 63 | **64**（新增 `62-v491-freelook.js`，原 `62-main-loop.js` → `63-main-loop.js`） |
| scriptBytes / 行数 | 1,126,533 / 18,238 | 1,161,653 / 18,923 | **1,178,690 / 19,202** |
| 版本串 | `v48.1.0` | `v49.0.0` | **`v49.1.0`** |
| 视角旋转（yaw） | ±60°（`applyYaw` clamp） | ±60° | **−180°..+180° 全 360°**（任意角归一，最短角差插值） |
| 视角倾斜 / 俯仰（tilt） | 0–55°（`applyTilt` clamp） | 0–55° | **0–360° 环绕**（0° 正俯视 → 90° 贴地平线 → 90°–270° 看板底面/背面，180° 正底视 → 360° 回正） |
| 缩放 | 1.0–2.0× | 1.0–2.0× | 1.0–2.0×（滚轮 ±0.1×/格，阻尼平滑） |
| 成就 / 设置行 / 可重绑定动作 | 11 / 19 / 9 | 11 / 19 / 9 | 11 / 19 / 9（不变） |
| 军械库 | 11 件 / 295 徽章 | 11 件 / 295 徽章 | 11 件 / 295 徽章（不变） |
| 22 张升级卡 `max` / `f()` | 原样 | 零改动 | 零改动 |
| 该版新增 localStorage 键 | `tincan.guide` | `tincan.custom` | **无新键**（仅 `tincan.guide` 对象内新增 `camTip` 字段；`tincan.opt` 的 `yaw / tilt / zoom` 为原字段，`OPT.tilt` 现存归一值 0..360） |

本版**未做**：任何既有玩法数值 / 阈值 / 公式调整；新成就、新设置行、新按键动作、新主题（`59-v48-themes.js` 仍为占位）；手柄相机绑定（右摇杆瞄准、Back/Select 切视角照旧）；缩放超出 1.0–2.0×；把底面视角做成常规作战视角；物理精确的 2D 底面遮挡 / 背面剔除；独立「进化图鉴 / 说明屏」；自定义挑战的排行榜 / 云端 / 昵称 / 防伪签名；真人平衡校准。发布已于 2027-01-01 完成（见「发布物」）。

## 自由视角（v49.1 新增）：双轴 360°

### 1. 操作方式

| 输入 | 生效范围 | 行为与参数 |
|---|---|---|
| **鼠标中键拖动** | 仅对局进行中（`S.mode==='play'`、未暂停、不在新手教程 / 教学浮层内） | 水平拖动 → yaw 旋转，`yaw += dx_UI × 0.38°/px`，**无角度上限**（归一到 −180..+180）；垂直拖动 → 俯仰，`tilt += dy_UI × 0.22°/px`，**不封顶**，归一到 **[0,360) 环绕**（向下拖增大：更斜 → 90° → 底面 → 270° → 360=0）。拖动期间光标 `grabbing`，松开进入阻尼收尾。选卡 / 整备 / 标题 / 结算界面中键无效（不触发任何 UI） |
| **双击中键** | 仅对局进行中 | 两次中键按下间隔 **< 360 ms** = 视角复位：`yaw 0° / tilt 33° / zoom 1.4×`（阻尼过渡，伴随 `SFX.ui()`）；HUD 显示约 1.4 s。**先设 yaw 90° / tilt 135°（底面视角）再双击，同样复位到 0 / 33 / 1.4**（冒烟 E） |
| **滚轮** | 对局 / 选卡 / 整备（未暂停、非教程、非挑战码输入浮层） | 缩放平滑 **±0.1×/格**，clamp **1.0–2.0×**；**向上滚 = 放大**；累积阈值 **90**（`deltaMode` 行模式 ×32、页模式 ×240；触控板小步累积到 90 才跳一格；反向滚动先清累积）；`preventDefault()` 阻止页面滚动。标题 / 结算界面无效 |
| **`Q` / `E`** | 对局内按住（未暂停、非教程、非拖动中） | yaw 连续旋转 **±110°/s**（Q 逆、E 顺） |
| **`R` / `T`** | 同上 | `R` 更俯视（tilt −42°/s）、`T` 更斜更立体（tilt +42°/s），**360° 环绕不封顶**（按住 T 可越过 90° 进底面，按住 R 可回到 < 90°；冒烟 M4）。**固定键**：仅当该键未被 `OPT.keys` 9 个动作占用时生效——玩家把动作绑到 Q/E/R/T 时相机键自动让位（`v491KeyBusy`） |
| **设置 → 视角旋转** | 暂停 / 设置面板（滑条行） | 滑条范围 **−180°..+180°（全 360°）**，`optVal` 归一 `(yaw+180)/360`，拖动映射 `t*360−180`；箭头每次 **±6°**，`clamp −180..180`；拖动走 `v491CamSetTarget('yaw', …)` 阻尼平滑，收尾后统一 `refreshView()` 一次 |
| **设置 → 视角倾斜** | 暂停 / 设置面板（滑条行） | 滑条范围 **0–360°**：`optVal('tilt') = tilt/360`（点 50% → 180°、25% → 90°）；拖动映射 `t*360` → `v491CamSetTarget('tilt', …)` 阻尼平滑，收尾 `refreshView()` + `saveOpt()`；箭头每次 **±3° 环绕**（2−3→359；358+3→1） |
| **触屏双指** | 上方手势区 | 两指同向水平滑 / 转动 → yaw（放开到 360°，归一到 −180..+180）；两指上下拖 → `g.tilt0 + (midY−midY0)×0.12` 归一 [0,360) 环绕；开合 → zoom 1.0–2.0× |
| **`?tilt=度`** | 启动 URL 覆盖（调试 / 截图） | `camNormTilt(tq)` 归一到 [0,360) 后 `applyTilt`（`?yaw=` 同前归一 −180..+180） |
| **保留不变** | — | `V`（俯视 ↔ 等距切换，即 `OPT.yaw` 0↔40）、`P`/`Esc`、`Space`/`Enter`、Back 切视角、手柄右摇杆瞄准 / Back 切视角；`V` 的往返行为由冒烟 K 组复核（`V` 仍 0↔40） |

### 2. 俯仰 360° 与翻面视角

- **角度语义**：`tilt` 归一到 **[0,360)** 环绕。**0°=正俯视**；0→90° 越来越斜（投影纵向压缩 `cos`，高度沿屏幕向上 `sin`）；**90°=贴地平线**（侧面剪影：地面压成一条线、墙体 / 坦克立在一条水平线上，GL 与 2D 都呈地平线视图）；**90°–180°–270°：镜头绕到看板底面 / 背面**（**180°=正底视**，地图上下镜像、高度仍朝上；>180° 后高度朝屏幕下方生长）；**270°=另一侧地平线**；270→360° 回到正俯视。跨 0/360 无缝、跨 90/270 连续。HUD 倾斜显示取整到 0..359（`Math.round(tilt) % 360`）。
- **接近地平线**：`applyTilt` 把 `cos` 夹到 **±0.05**（±2.9° 内近似投影，避免 `tan` 无穷 / 地面零厚度）；90° / 270° 时地图为一条细线是几何必然（冒烟 M6 对 2D 与 GL 各 19 个俯仰角逐一渲染无异常）。
- **GL（默认 WebGL）——真·轨道相机**：`cam.position = (cx + sinY·sinT·D, cosT·D, cz + cosY·sinT·D)`（D = 1800），`cam.up = (−cosT·sinY, sinT, −cosT·cosY)` 随俯仰连续变化（过 0° / 180° 极点无 lookAt 退化、无翻滚；`41-gl-scene-update.js`）。**从底面看（`COS_T < 0`）时**：地板材质 `side: THREE.DoubleSide`（`38-webgl-core.js`）、底衬 baseMesh 保持单面（不遮底面）；主光 / 补光 / 轮廓光自下而上、半球光天 / 地色对调且强度 ×1.35（`46-gl-hdr-pipeline.js` 的 `uf = COS_T<0 ? −1 : 1`）；水面反射在 `COS_T < 0` 时关闭（`strength = 0`，省一遍镜像渲染，`45-gl-bloom-water.js`）；墙盒（`BoxGeometry`）本身有底面与侧面、坦克盒同理可见；投影坐标仍走 GL 相机矩阵，2D 叠加层（血条等）正确跟随。**底面视角是真实的 3D 底视**——单面贴花 / 阴影 / 水面等平面在底面不绘制。
- **2D 回退**：所有 2D 绘制共用带符号的 `COS_T`（`cos < 0` 时纵深镜像，`ctx.scale(1, COS_T)` 4 处保留带符号）与 `TAN_T`（`sin < 0` 时高度朝屏幕下方）；新增全局 `COS_TA = |COS_T|` 专供椭圆半径 / `drawImage` 高度等不可为负处（`03 / 07 / 21 / 23 / 24 / 29 / 51 / 52`）；`dl.sort` 在 `COS_T < 0` 时反向（近大远小画家顺序反转，`52-main-draw.js`）；`buildWallFaceSprites` 贴图高度取 `|lift|`（`21-pseudo3d-draw.js`）。**2D 的底面区是风格化的**：地面镜像 + 高度方向翻转的 2.5D 呈现（坦克 / 墙体仍按原精灵画法，只是投影翻面），无异常、可玩、好认；不是物理精确的底面遮挡 / 背面剔除。
- **无新外部资源、无新全屏闪白**；玩法 / 碰撞 / 随机流 / 分数 / 成就 / 存档键不变。

### 3. HUD 与首次提示

- **HUD**（`v491DrawCamHud()`，由 `52-main-draw.js` 在 `drawV46Toasts()` 之后、`v481DrawPadFocus` 之前调用）：底部居中两行 pill，`h=46`、`w=min(W−24, 470)`、`y=H−h−10`；第一行 `视角 {y}° · 倾斜 {t}° · 缩放 {z}×`（EN `Orbit {y}° · Tilt {t}° · Zoom {z}×`；y 取整、**t 显示 0..359 取整**、z 两位小数），第二行操作提示 `中键拖动 旋转/俯仰 · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键 复位`（EN `Middle-drag orbit/tilt · Wheel zoom · Q/E rotate · R/T tilt · Double-click middle reset`，本轮不变）。仅 `v491HudT > 0 && S.mode==='play' && !paused && tutorialStep<0` 时绘制；拖动 / 按键 / 滚轮 / 滑条后显示约 **1.2 s**，复位 **1.4 s**，最后 0.35 s 淡出（`alpha = clamp(hudT/0.35, 0, 1)`）。与左上 toast、顶部提示条不重叠。冒烟 M5 核对底面视角下 HUD 显示「倾斜 135°」。
- **首次提示**（`v491Guide()`，文案于 `92331ac` 更新）：首次进入**真实对局**（`S.mode==='play'`、`S.t > 0.9 s`、非暂停、非教程 / 教学浮层）时 toast 一次 **「新：中键拖动可 360° 旋转与俯仰（超过 90° 翻到看板底面）· 滚轮缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键复位」**（EN `New: middle-drag for 360° orbit and 360° tilt (past 90° flips to the underside) · wheel zoom · Q/E rotate · R/T tilt · double-click middle reset`），并写 `tincan.guide.camTip=1`（合并写入，保留 `modesTip` 等已有字段；`58-v481-share.js` 的 `v481GuideTick` 写 `tincan.guide` 时同步为合并对象）。`?auto=1` / `?demo=1` / `?perf=1` 启动、demo 演示、教学关均不弹；每浏览器只弹一次（冒烟 J 核对含「中键拖动」「翻到看板底面」）。
- **EN**：`V491_TXT` 中文源 + `EN_V491`（3 条整串 + 3 个标签词）`Object.assign(EN, EN_V491)`；EN 下 HUD / 提示无汉字（冒烟 K 组核对）。

### 4. 平滑阻尼、收尾重建与修复

- **共用通道**：中键拖动 / 滚轮 / Q·E·R·T / 设置滑条 / 复位 / 触屏双指手势共用 `camT` 目标 + `camDampActive` 阻尼通道；`frame()`（`63-main-loop.js`）中 **`v491CamTick(dt)` 先于 `updateCamDamping(dt)`** 调用——tick 只改目标、做键位与首用提示、在阻尼结束后统一 `refreshView()`；`updateCamDamping` 负责指数平滑与收尾 `saveOpt()`（yaw `k=18`、tilt `k=14`、zoom `k=16`）。
- **tilt 最短角差**：`updateCamDamping` 对 tilt 也按最短角差插值（复用 `camYawDelta` / `camNormTilt`）：**350° → 10° 经 0/360 走 20° 近路，不绕 180°**（冒烟 M2）；`camNormTilt(d)` 归一到 [0,360)：−30°→330°（M1）、390°→30°（M1b）。近目标吸附（yaw < 0.03°、tilt < 0.03°、zoom < 0.003 直接取目标）、阻尼期间直接应用原值（浮点数、不取整）、settle 阈值 0.03 / 0.03 / 0.003 并统一吸附到目标、`saveOpt()`；`tiltChanged` 时 `applyTilt` + `buildWallFaceSprites`。
- **dirty → 收尾一次重建**（`404ef76`）：`v491DirtyView` 在 `v491CamMove`（仅 dy≠0，即倾斜变化）、`v491Wheel`（缩放变化）、`v491CamTick`（R/T 俯仰变化）、`v491CamSetTarget` / `v491CamReset` 时置位；`v491CamTick` 每帧在 **`v491DirtyView && !camDampActive`** 时调用 `refreshView()` 一次并清标记。效果：拖动 / 滚轮 / 按键**过程中不再每个 pointermove 整表重建**，阻尼收尾后统一重建并落盘一次。
- **本轮修复**：① **俯仰 0–55° 硬夹 → 360° 环绕**（`applyTilt` 任意角归一到 [0,360)；`08-input.js` 的 `updateCamGesture` / `updateCamDamping`、`62` 的 `v491CamMove` / `v491CamTick` / `v491CamSetTarget`、`36` 的 `optVal / optSet / 拖条`、`63` 的 `?tilt=` 全部走归一，不再 clamp）；② **`cos < 0` 时椭圆半径 / `drawImage` 高度为负导致 `IndexSizeError`**（新增 `COS_TA = |COS_T|` 专供不可为负的参数）；③ **底面无光 / 被底衬遮挡**（`38` 地板 `DoubleSide`、`46` 底面光照翻转、`41` 轨道 `up` 向量连续、`45` 底面关反射）；④ `updateCamDamping` 取整停住修复（`7e6145c`，旧代码每帧两位小数取整，高帧率下停在距目标 0.01° 处、settle 永不触发）。

### 5. 兼容性、存档与红线

- **纯视觉**：不改变玩法、随机流、分数、成就、续玩档、每日 / 周常 / 连战 / 无尽 / 自定义记录；不新增全屏闪白（无新 `flashA`）；无新外部资源、不联网。
- **存储**：唯一新增字段 `tincan.guide.camTip=1`（并入既有 `tincan.guide` 对象）；`tincan.opt` 的 `yaw / tilt / zoom` 仍为原有字段；**`OPT.tilt` 存归一值 0..360**，旧存档 0..55 原值继续有效（仍是 [0,360) 内的值）；默认值不变（yaw 0 / tilt 33 / zoom 1.4）。
- **旧版回读**：v48.1.0 的 `applyTilt` 会把 `OPT.tilt` 夹回 0..55——本版写入的 >55° 的 tilt 在回退后显示为 55°（不崩）；旧 yaw ±60° 内继续有效（v48.1.0 `applyYaw` 对 ±60° 外夹回）。
- **不改动项**：`OPT.keys` 9 动作、设置 19 行（行序不变）、成就 11、军械库 11 件 295、`V48_MODS` 11 条、`UPGS` 22 条、`V49_EVOS` 8 条、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑——全部不变；`V` 键 0↔40、Back 切视角、手柄行为保留；Q/E/R/T 仍让位给玩家绑定。
- **模块编号**（`8948ee8`）：新增 `62-v491-freelook.js`（D0 先占位 1 行），原 `62-main-loop.js` → `63-main-loop.js`（仅改名），manifest 序号 00…63 连续、**64 模块**；`62-v491-freelook.js` 最终 **243 行 / 12,311 B**（`7e6145c` 239 行 / 11,549 B → `404ef76` 242 行 / 11,879 B → `45e3cc4` 243 行 / 12,311 B）。
- **PWA / 版本常量**：发布提交 `decef21` 已把根 `manifest.json`（name `TINCAN 铁罐 v49.1.0`，description 同步 v49.1）、`sw.js`（`CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`）、`package.json.version`（`49.1.0`）切到 v49.1.0，并新增 `index.v49.1.0.html` 与 `dist/TINCAN-v49.1.0.zip`（见「发布物」）。`src/template.html`、`00-core.js`、`src/manifest.json`、`src/snapshot.json`、`tools/ci-smoke.mjs` 锚点已在 `c19410c` / `404ef76` / `92331ac` 更新。

## 验证数据

| 验证 | 结果 |
|---|---|
| `node tools/build.mjs --check`（最终候选 `93c7e07`；发布提交 `decef21` 不改 `src/` 与 `index.html`） | **PASS**（`index.html` == src 构建，bytes 1,180,252 / SHA `09CC96E8…9C8674` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `node tools/ci-smoke.mjs`（锚点已刷到 `v49.1.0` / `09CC96E8…9C8674` / `1180252`） | **13/13 PASS**（CI run `53156106581` success） |
| `v491/qa/freelook-smoke.mjs`（自由视角专项，真实 CDP） | **49/49 通过**（A–M 组，见「QA 覆盖要点」；`v491/qa/freelook-smoke-results.json` 49 项全 `ok`） |
| 截图目检（`v491/qa/shots/`） | `freelook-{2d,gl}-yaw{45,135,225,315}.png`、`freelook-{2d,gl}-drag-settle.png`、`freelook-{2d,gl}-tilt{90,135,180,225,270}.png`、`freelook-2d-tilt-underside.png`；Lead 已目检 2D / GL 四象限、拖动收尾与俯仰 90 / 135 / 180 / 225 / 270（地平线、底面）截图 |
| **全套回归 r2**（`v491/logs-r2/`） | **ALL PASS：15 个运行步骤 / 17 个套件 / 1,387 条全部通过，产品缺陷 0**：`verify-v491` ALL PASS —— qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**；freelook **49/49**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 普通 Heat 0 逐字节 === v46.0.0）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126** |
| 性能 60 s live demo（默认 tilt 33，`?demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`；`v491/perf/raw/`；见 [docs/perf/PERF_SUMMARY_v49.1.0.md](perf/PERF_SUMMARY_v49.1.0.md)） | **与基线持平、无可见回归**。**官方两轮（环境空载，最终候选 1,180,252 B / `09CC96E8…9C8674`）**：`v49.1-final-e` avgFps **232.72**、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 8.3 / 37.5 / 183.3 ms**、work mean/p99/max **1.59 / 2.7 / 183.2 ms**、gap mean 2.7 ms、heap max **28.25 MB**（min 12.73）、longtasks **6**、**13,989** 帧、1–6 波、pageErrors 0；`v49.1-final-f` avgFps **237.05**、**4.2 / 4.3 / 4.3 / 25.0 / 179.1 ms**、work **1.38 / 2.3 / 179.7 ms**、gap mean 2.83 ms、heap max **29.87 MB**（min 13.02）、longtasks **2**、**14,244** 帧、1–6 波、pageErrors 0；loadMs 5,238 / 5,241。对比基线 v49.0.0 候选 235.73 / 235.65（p99.9 37.5 / 37.5、max 204.1 / 191.7、work mean 1.68 / 1.63、heap max 29.13 / 28.05）、v48.1.0 234.37 / 235.53 → **持平**（avgFps 232.72 / 237.05 落在 235.7±2；p99.9 37.5 / 25.0 不劣于基线；work mean 1.59 / 1.38 低于基线；heap max 28.25 / 29.87 同量级；pageErrors 0 / 0）。俯仰 360° 前对照（`v49.1-release` / `v49.1-release-b`，1,177,626 B / `DEA63297…`）：234.90 / 236.00 fps、p99.9 33.5 / 37.5 ms、work mean 1.42 / 1.41 ms、heap max 29.16 / 29.48 MB、pageErrors 0 / 0。环境争用备注：用户浏览器同时占用时曾 4 次读数受限（`v49.1-final` 156.07、`-b` 127.17、`-c` 128.63、`-d` 197.02；dt p50 4.2–8.3 ms 外部 rAF 限速；work mean 1.65–1.89），不进主表。性能只测默认俯仰 33°，未覆盖底面 / 翻面视角 |
| GitHub Actions / Pages / GitHub Release / itch | **全部完成**：Actions `smoke` run **53156106581**（headSha `decef219e4ce14fc3c94bff516926c5998f1c6e0`，created 2027-01-01T15:05:31Z）completed / success；`pages build and deployment` run **53156105198** success；Pages `built@decef21`（created_at 15:05:30Z、updated_at 15:06:20Z、build_type legacy）；GitHub Release `v49.1.0` **Latest**（非 draft / 非 prerelease，published `2027-01-01T15:06:53Z`，target `decef21`，说明 = 本文件，`gh` body 25,548 字符；资产 `TINCAN-v49.1.0.zip` 1,317,599 B / digest `sha256:18fea621ee2fad4e11372fcf216f7944d3b961b75d0040387ca9bec2bb591007`）；itch 两包上传 Success（HTML5 15:11:35Z、Executable 约 15:12Z，已删旧 v48.1.0 两包）、描述 v8（35,700 字符 / 36,230 B / 156 行）、安装说明、Devlog `1951468`（Published）、截图追加 3 张（共 18 张 + 封面）、页内 Run game 加载标题界面。详见 [docs/ITCH_PAGE.md](ITCH_PAGE.md) §23 与 [docs/project/RELEASE_RECORD_v49.1.0.md](project/RELEASE_RECORD_v49.1.0.md) |

**测试适配（r2）**：只改 v49 harness 副本，未为过测改游戏行为；产品缺陷 0。仅改版本锚（`v49.0.0` → `v49.1.0`，含转义正则）与 `test-access.mjs` S5 模块数 63 → 64（并改文案列出 `62-v491-freelook` / `63-main-loop`）；**俯仰 360° 改动没有导致任何旧断言失效，无需放宽或改功能断言**；被改的副本原文件备份在 `v491/qa-backup-v49.0.0/`。r1 曾因 Lead 未先建 `v491/release` 目录导致 7 步未启动（环境问题，非产品失败），r2 为完整有效一轮。

```powershell
# 候选自检（仓库根 C:\DSH Game\github-publish）
node tools/build.mjs --check          # CHECK PASS（index.html == src 构建结果；1,180,252 B / 09CC96E8…9C8674 / 64 模块）
node --test tools/build.test.mjs      # T1–T5 5/5
node tools/ci-smoke.mjs               # 13/13（锚点已为 v49.1.0 / 09CC96E8…9C8674 / 1180252）
# 自写冒烟（本地，需 Node ≥ 22 + 本机 Chrome/Edge；不在 CI）
node "C:\DSH Game\v491\qa\freelook-smoke.mjs"
```

### QA 覆盖要点（`v491/qa/freelook-smoke.mjs`，49/49）

- **A** `applyYaw` 任意角归一 / sin·cos；**A2** 最短角差（`v491YawDelta`）；**B** `setTarget` 阻尼平滑 → 收尾 90 / 50 / 1.8 落盘；**B3** `YAW` 同步；**C** 178 → −178 跨 ±180 最短路径（4° 而非 356°）；**D** 真实 CDP 中键拖动 200 / 80 客户端 px → yaw / tilt 按 UI px ×0.38° / ×0.22° → 不误触开火 / 冲刺 → 松开阻尼收尾落盘；**D2b** 拖动中 `dirty=true` 不重建；**D3 / D3b** 收尾落盘 + `dirty` 清、`refreshView` 已执行；**E** **先设 yaw 90° / tilt 135°（底面视角）再双击中键 → 复位 0 / 33 / 1.4**；**F** 滚轮 1.4 → 1.5 → 1.6 → 1.5；**G** E/Q 旋转与 T/R 俯仰、键位占用让位；**H** yaw 滑条 360°（`optVal` 0.5@0°、点 75% → 目标 90 阻尼收尾、箭头 ±6、边界 clamp ±180）；**H3** tilt 滑条 50% → 180°、`optVal('tilt')=0.5`；**H3b** 25% → 90°；**H6** tilt 箭头 ±3° 环绕（2−3→359；358+3→1）；**H7** `applyTilt(180)`：`COS_T<0`、`SIN_T≈0`、`optVal=0.5`；**I** HUD 中文文本 + 1.5 s 后消失；**J** 首用提示一次并写 `tincan.guide.camTip=1`（含「中键拖动」「翻到看板底面」）、二次不弹；**K** 红线 9 / 19 / 11 / 11 / 295 / 11 / 22、`V` 仍 0↔40、EN HUD 无汉字、0 异常；**L** 2D / GL yaw 四象限（tilt 46）渲染无异常 + **L2** 真实拖动后收尾 `dirty` 清、`damp=false`、tilt ∈ [0,360)；**M1** `setTarget('tilt', −30°)` → 330°；**M1b** 390° → 30°；**M2** 350° → 10° 经 0/360 最短；**M3** 真实中键向下拖 380 客户端 px：tilt 越过 55° 直到 > 90° 进底面，`OPT.tilt = 33 + dy_UI×0.22`、`COS_T<0`、`SIN_T>0`、收尾干净；**M4** 按住 T 先 > 55° 再 > 90° 进底面，按住 R 回到 < 90°；**M5** HUD 显示「倾斜 135°」；**M6** 2D 与 GL 各 19 个俯仰角 `[0,30,55,70,89,90,91,110,135,160,180,200,225,250,270,289,300,330,359]`（yaw 30）渲染无异常；**M7** 全程 0 异常。结果文件 `v491/qa/freelook-smoke-results.json`（49 项全 `ok`）；截图见上表。

## 发布物

- **入口** `index.html` = `index.v49.1.0.html`：**1,180,252 字节**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`（单文件、离线、无新外部资源；`<title>TINCAN · 铁罐 v49.1.0</title>`，`VER='v49.1.0'`；64 个 src 模块，scriptBytes 1,178,690 / 19,202 行；两个文件逐字节相等）。
- **发布提交**：**`decef219e4ce14fc3c94bff516926c5998f1c6e0`**（`decef21`）`Release TINCAN v49.1.0: 360-degree free-look camera (yaw + pitch, underside view), evolutions & custom challenge codes, daily 2.0, weekly, Boss Rush, endless, gamepad menus` —— 5 files changed +19,243/−7（`manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html`（新增）/ `dist/TINCAN-v49.1.0.zip`（新增））；**不改 `src/` 与 `index.html`**；已 push（`f051594..decef21 main -> main`）。候选内容基线 `93c7e07`（文档修订，`index.html` 1,180,252 B / `09CC96E8…9C8674`）。
- **提交链**（`github-publish`）：`f051594`（v48.1.0 收尾 = 发布前 `origin/main`，线上 v48.1.0）→ v49.0.0 内容包（未单独发布）：`fadf2b5` → `a5a0303` → `19b0e0f` → `9c73dd3` → `b3f6d04` → `a97e0d2` → `1dbb11e` → `f160f03`（bump v49.0.0）→ `39848a8`（v49.0.0 文档）→ v49.1.0：`8948ee8`（D0 编号让位：`62-v491-freelook.js` 占位，原 `62-main-loop.js` → `63-main-loop.js`）→ `7e6145c`（自由视角实现：yaw 360° / 中键拖动 / 滚轮 / Q/E/R/T / 双击复位 / HUD / 首用提示 / yaw 滑条 360°；10 files，+554 / −36）→ `c19410c`（bump v49.1.0 + ci-smoke 锚点）→ `404ef76`（dirty / `refreshView()` 收尾修正；冒烟 37/37）→ `45e3cc4`（俯仰 360°：tilt 归一 [0,360) 环绕、看板底面转台视角；GL 轨道相机 + 底面光照 + 地板 DoubleSide；2D 带符号投影 + 绝对半径 + 反序排序 + 绝对墙贴图；设置 tilt 滑条 0..360；19 files，+207 / −175）→ `92331ac`（俯仰 360° 首用提示文案 + ci-smoke 锚点 + 全部文档初稿；20 files，+789 / −132；freelook 冒烟 49/49）→ `93c7e07`（文档修订：俯仰 360° 与最终候选指纹 / 性能更正）→ **`decef21`（Release）** → 本次文档回填提交（`docs: record v49.1.0 release`）。
- `index.v49.1.0.html`（入口副本）：**已建**，**1,180,252 字节**，SHA-256 `09CC96E8…9C8674`（与 `index.html` 逐字节相等）。
- `dist/TINCAN-v49.1.0.zip`（离线包 / Release 资产）：**1,317,599 字节**，SHA-256 `18FEA621EE2FAD4E11372FCF216F7944D3B961B75D0040387CA9BEC2BB591007`，**17 条目** / 未压缩 **3,486,836 B**；Release digest `sha256:18fea621ee2fad4e11372fcf216f7944d3b961b75d0040387ca9bec2bb591007`（与本地一致）；下载 https://github.com/BlueSkyFpnd/TINCAN/releases/download/v49.1.0/TINCAN-v49.1.0.zip ；manifest builtAt `2027-01-01T15:04:18.666Z`（`v491/publish/dist-manifest.json`）。
- `tincan-html5-v49.1.0.zip`（itch 页内试玩包）：**1,220,935 字节**，SHA-256 `B608E3C5725DE626211126227B995AA063337965C9E6812396C3DC5728875A7D`，**11 条目** / 未压缩 **3,275,114 B**；builtAt `2027-01-01T15:04:18.804Z`（`v491/launch/itch-html5-build/build-manifest.json`）；上传 Success `2027-01-01T15:11:35Z`（已勾「该文件将在浏览器中运行」）。
- **itch**：页面描述 v8（`v491/launch/ITCH_DESCRIPTION_v8.html`，**35,700 字符 / 36,230 B / 156 行**，含 `New in v49.1.0 (2027-01-01)` 段、Free-look camera、8 evolutions、custom challenge codes、Controls 加 Free-look camera / Camera presets 两行）；安装说明已保存为 v49.1.0 文本；Devlog id **1951468**（General Update / Announcement，封面 `cover-1200x630.png`，Published）https://cest.itch.io/tincan/devlog/1951468/tincan-v4910-is-out-360-free-look-camera-orbit-pitch-flip-the-board-8-evolutions-and-custom-challenge-codes ；追加 3 张截图（`freelook-gl-tilt90.png` / `freelook-gl-tilt180.png` / `freelook-gl-yaw135.png`，共 18 张 + 封面）；旧 `tincan-html5-v48.1.0.zip` / `TINCAN-v48.1.0.zip` 已从其页面删除。
- **PWA / 线上**：根 `manifest.json`（1,174 B，name「TINCAN 铁罐 v49.1.0」）、`sw.js`（1,063 B，`CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`）、`package.json`（448 B，`"version": "49.1.0"`）由 `decef21` 切换；Actions `smoke` **53156106581** success、`pages build and deployment` **53156105198** success、Pages `built@decef21`；GitHub Release `v49.1.0` Latest（published 2027-01-01T15:06:53Z）；线上 curl 核验 `index.html` / `index.v49.1.0.html` 200 同字节同哈希、`dist/TINCAN-v49.1.0.zip` 200 / 1,317,599 B / 同 SHA、`docs/RELEASE_NOTES_v49.1.0.md` 200 / 38,997 B；线上真机冒烟 `mode=play`、`wave=1`、`ver=v49.1.0`、`lang=en`、`title="TINCAN v49.1.0"`、`renderGL=true`、`sw=true`、`__v491=true`、`exceptions=[]`、`consoleErrors=[]`，随后线上 `OPT.tilt=180; applyTilt(180); refreshView()` 底面验证 `COS_T=-1`、`SIN_T=0`、`renderGL=true`、0 异常（截图 `v491/shared/live-v49.1-en.png` 821,437 B、`v491/shared/live-v49.1-tilt180.png` 801,321 B）。
- 保留回退资产（不动）：`index.v48.1.0.html`（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，线上仍 200）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`）、GitHub Release `v48.1.0`；更早版本资产不动。

## 变更文件清单（行数 / 字节为 v49.1.0 最终候选 `93c7e07` 实测；vs v49.0.0 候选）

| 文件（`src/js/`） | v49.0.0 → v49.1.0 | 改动摘要 |
|---|---|---|
| `62-v491-freelook.js` | 新增（D0 占位 1 行 / 56 B → **243 / 12,311**） | 全部自由视角：`V491_TXT` / `EN_V491`（首用提示文案为俯仰 360° 版）、`v491NormYaw` / `v491NormTilt` / `v491YawDelta` / `v491CamSync` / `v491KeyBusy` / `v491CamSetTarget`（tilt 归一 [0,360)）/ `v491CamReset` / `v491CamDown` / `v491CamMove`（tilt += dy×0.22 不封顶、归一环绕）/ `v491CamUp` / `v491Wheel` / `v491Guide` / `v491CamTick`（R/T ±42°/s 环绕）/ `v491DrawCamHud`（t 显示 0..359）/ `v491CamState`、`window.__v491 = {normYaw, yawDelta, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, hud}` |
| `63-main-loop.js`（原 `62-main-loop.js`） | 111 / 4,193 → **112 / 4,357** | 改名（D0）+ `frame()` 在 `updateCamDamping(dt)` 之前 1 行 `v491CamTick(dt)` + `?tilt=度` 改 `camNormTilt` 归一 [0,360) |
| `02-config.js` | 388 / 18,018 → **400 / 18,805** | `applyYaw(deg)` 任意角归一到 `(-180,180]`；**`applyTilt(deg)` 任意角归一到 [0,360)（`TILT_DEG`）+ `cos` 夹 ±0.05 + `COS_TA = |COS_T|` + `TAN_T = SIN_T / c`**（不再 clamp 0..55） |
| `08-input.js` | 416 / 20,306 → **434 / 22,413** | 新增 `camNormYaw` / `camYawDelta` / **`camNormTilt`**；触屏 yaw 放开 360°、tilt 改 `camNormTilt(g.tilt0 + (midY−midY0)×0.12)`；`updateCamDamping` yaw 与 **tilt 都按最短角差**插值（yaw / tilt 用 `camYawDelta` 判近目标 < 0.03°、zoom < 0.003）、`camNormTilt` 归一、写回 `camNormTilt(nt)`、settle 时 `OPT.tilt = camNormTilt(camT.tilt)` + `applyTilt` + `buildWallFaceSprites`；`blur` / `endPointer` → `v491CamUp()`；`pointerdown` 中键分支 `e.button===1 → v491CamDown`；`pointermove` 非触屏 → `v491CamMove`；`wheel` 监听（`passive:false`）→ `v491Wheel` 并 `preventDefault()` |
| `36-pause-settings.js` | 327 / 18,211 → **327 / 18,696** | `optVal('yaw')` = `(yaw+180)/360`、`optSet('yaw', d)` `clamp(yaw + d*6, −180, 180)`；**`optVal('tilt') = camNormTilt(tilt)/360`、`optSet('tilt', d)` 环绕步进 ±3°（`camNormTilt(round(tilt + d*3))`）、拖动 `t*360` → `v491CamSetTarget('tilt', …)`**（回退旧代码为 `Math.round(t*360)%360`）；行数/行序不变（19 行） |
| `52-main-draw.js` | 206 / 8,435 → **207 / 8,682** | `drawV46Toasts()` 之后 `v491DrawCamHud()`；**`dl.sort` 在 `COS_T < 0` 时反向（近大远小画家顺序反转）**；`ctx.ellipse` 半径改 `COS_TA` |
| `21-pseudo3d-draw.js` | 678 / 28,760 → **678 / 28,875** | 椭圆半径改 `COS_TA`（8 处）；**`buildWallFaceSprites` 贴图高度取 `|lift|`** |
| `23-extrude3d.js` | 370 / 18,563 → **370 / 18,577** | 椭圆半径改 `COS_TA`（透视挤出） |
| `24-draw-tank.js` | 647 / 25,278 → **647 / 25,281** | 椭圆半径改 `COS_TA`（3 处） |
| `03-boss-variants.js` | 774 / 42,544 → **774 / 42,549** | 椭圆半径改 `COS_TA` |
| `07-fx-entities-gear.js` | 206 / 11,744 → **206 / 11,745** | 半径改 `COS_TA` |
| `29-garage.js` | 148 / 7,627 → **148 / 7,629** | 椭圆半径改 `COS_TA`（2 处） |
| `51-overlay2d.js` | 260 / 15,003 → **260 / 15,015** | 椭圆半径 / `drawImage` 高度改 `COS_TA` |
| `38-webgl-core.js` | 621 / 38,085 → **621 / 38,108** | 地板材质 `side: THREE.DoubleSide`（底视可见；底衬 baseMesh 保持单面） |
| `41-gl-scene-update.js` | 270 / 17,094 → **273 / 17,366** | GL 相机改真·轨道相机：`cam.position = (cx+sinY·sinT·D, cosT·D, cz+cosY·sinT·D)`（D=1800）、`cam.up = (−cosT·sinY, sinT, −cosT·cosY)`（过 0°/180° 无退化、无翻滚） |
| `45-gl-bloom-water.js` | 175 / 8,855 → **175 / 8,935** | `glRenderWaterReflection`：`strength = (COS_T < 0) ? 0.0 : …`（底面关水面反射，省一遍镜像渲染） |
| `46-gl-hdr-pipeline.js` | 254 / 15,691 → **255 / 16,003** | `uf = (COS_T < 0) ? −1 : 1`：主光 / 补光 / 轮廓光自下而上、半球光天/地色对调且强度 ×1.35 |
| `58-v481-share.js` | 673 / 32,246 → **673 / 32,343** | `v481GuideTick` 写 `tincan.guide` 时改为合并对象（保留 `camTip` 等已有字段） |
| `00-core.js` / `src/template.html` | 字节不变 | `VER` → `'v49.1.0'`；`<title>TINCAN · 铁罐 v49.1.0</title>` |
| `src/manifest.json` | 64 模块 | 新增 62 条目（「v49.1 自由视角：…」）、63 标题「主循环 frame()、启动与 Service Worker 注册（原 62 改名）」、`version` → `v49.1.0`、`scriptBytes` 1,178,690 |
| 合计 | 63 模块 / 18,923 行 / 1,161,653 B → **64 模块 / 19,202 行 / 1,178,690 B** | `index.html` 与 `src/snapshot.json` 由 `node tools/build.mjs` 重建 |
| `tools/ci-smoke.mjs` | 锚点 | `EXPECTED_VERSION='v49.1.0'`、`EXPECTED_INDEX_SHA256=09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`、`EXPECTED_INDEX_BYTES=1180252` |
| 根 `manifest.json` / `sw.js` / `package.json` | v48.1.0 → **v49.1.0**（发布提交 `decef21`） | 切为 `TINCAN 铁罐 v49.1.0` / `tincan-v49.1.0` / `package.json` 49.1.0；新增 `index.v49.1.0.html` 与 `dist/TINCAN-v49.1.0.zip`；不改 `src/` 与 `index.html` |

- **版本常量**（`c19410c` → `92331ac`）：`src/snapshot.json`：`version=v49.1.0`、`bytes=1180252`、`sha256=09CC96E8…9C8674`、`scriptInnerBytes=1178690`、`modules=64`。
- **未改**：`src/js/00–61` 中除上表外的全部文件（含 `60-v49-evolve.js` 147 行 / 8,132 B、`61-v49-custom.js` 421 行 / 17,898 B、`59-v48-themes.js` 占位）、`01-i18n.js`、`UPGS` 22 条、`V49_EVOS` 8 条、`V48_MODS` 11 条、`tools/*`（除 `ci-smoke.mjs` 锚点）。根 `manifest.json` / `sw.js` / `package.json` 在发布提交 `decef21` 由 v48.1.0 切到 v49.1.0（见「发布物」）。

## 上线记录与发布后核验

- **上线时间线**：2027-01-01 21:53 用户反馈「倾斜只到 55° 卡得难受，要求倾斜也 360°」→ Lead 实现俯仰 360°（`45e3cc4`）并完成 49/49 冒烟与 r2 全部回归（1,387 条）→ 23:03 用户「可以，先发布」→ 23:04 发布提交 `decef21` 并 push（`f051594..decef21 main -> main`）→ 23:05–23:15 Actions / Pages / 线上 curl / GitHub Release / 线上真机冒烟（含 tilt 180° 底面）/ itch 两包、描述 v8、安装说明、Devlog 1951468、截图 3 张 / 页内 Run game 全部完成核验。
- **GitHub**：Actions `smoke` run **53156106581**（headSha `decef219e4ce14fc3c94bff516926c5998f1c6e0`，created 2027-01-01T15:05:31Z）completed / success；`pages build and deployment` run **53156105198** success；Pages latest build `status built`、commit `decef21`、created_at 15:05:30Z、updated_at 15:06:20Z、build_type legacy；Release `v49.1.0` Latest（published 2027-01-01T15:06:53Z，target `decef21`，name `TINCAN v49.1.0`，资产 `TINCAN-v49.1.0.zip` 1,317,599 B / digest `sha256:18fea621ee2fad4e11372fcf216f7944d3b961b75d0040387ca9bec2bb591007`）；仓库描述已更新为 `TINCAN 铁罐 v49.1.0 — 360° free-look camera (orbit + pitch, flip to the underside), evolutions, custom challenge codes; daily 2.0, weekly, Boss Rush, endless, gamepad menus`。
- **GitHub Pages 线上**（curl 2027-01-01 23:06–23:15 local）：`index.html` 200 / **1,180,252 B** / `09CC96E8…9C8674`；`index.v49.1.0.html` 200 同字节同哈希；`index.v48.1.0.html` 200 / 1,128,095 B / `4D47D53E…44EE`（回退入口）；`manifest.json` 200 / 1,174 B，「TINCAN 铁罐 v49.1.0」；`sw.js` 200 / 1,063 B，`CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`；`package.json` 200 / 448 B / `"version": "49.1.0"`；`dist/TINCAN-v49.1.0.zip` 200 / 1,317,599 B / `18FEA621…1007`；`docs/RELEASE_NOTES_v49.1.0.md` 200 / 38,997 B。
- **线上真机冒烟**（`v491/shared/live-check-v491.mjs`，`https://blueskyfpnd.github.io/TINCAN/?auto=1&gl=1&wave=1&seed=43&lang=en`）：`mode=play`、`wave=1`、`score=0`、`ver=v49.1.0`、`lang=en`、`title="TINCAN v49.1.0"`、`docLang=en`、`renderGL=true`、`isDaily=false`、`heat=0`、`sw=true`、`tilt=33`、`yaw=0`、`__v491=true`、`exceptions=[]`、`consoleErrors=[]`；截图 `v491/shared/live-v49.1-en.png` 821,437 B。随后线上直接 `OPT.tilt=180; applyTilt(180); refreshView()`：`COS_T=-1`、`SIN_T=0`、`renderGL=true`、`tilt=180`、`ver=v49.1.0`、`newExceptions=[]`、`newConsoleErrors=[]`；截图 `v491/shared/live-v49.1-tilt180.png` 801,321 B（Lead 已目检 GL 底面俯视正常、HUD 正常）。
- **itch**：见「发布物」与 [docs/ITCH_PAGE.md](ITCH_PAGE.md) §23（已上线）；公开页 `https://cest.itch.io/tincan` curl 200 / 70,551 B，含 `New in v49.1.0` ×1、`Free-look camera` ×2、`360° free-look` ×1、`v49.1.0` ×11、`TINCAN-v49.1.0.zip` ×3、`index.v49.1.0.html` ×2、`html_embed_widget` ×1、`Run game` ×3，旧包名 0 次；Devlog 公开页 curl 200 / 34,384 B。页内点 **Run game** 加载 TINCAN 标题界面；唯一勾选「该文件将在浏览器中运行」的包为 `tincan-html5-v49.1.0.zip`（未在 iframe 内读取 VER 文本，记录为「页内加载标题界面可见；浏览器播放包唯一且为 v49.1.0」）。
- **v49.0.0 内容包在 v49.1.0 中**：v49.0.0 的 8 条进化与自定义挑战码代码 / 数据 / 存档键（`tincan.custom`、`S.evos`）与候选时点完全一致；v49.0.0 系列文档里已填写的验证 / 性能数字对 v49.0.0 候选时点仍为真实，但**发布记录以 v49.1.0 系列文档与 [docs/project/RELEASE_RECORD_v49.1.0.md](project/RELEASE_RECORD_v49.1.0.md) 为准**。
- **回退路径随时可用**：v48.1.0 的入口副本（线上仍 200）、发布包与 Release 都在原位（见 [ROLLBACK_v49.1.0.md](ROLLBACK_v49.1.0.md)）；v49 的存档字段（`tincan.custom`、`S.evos`、`tincan.guide.camTip`）被 v48.1.0 安全忽略（`OPT.tilt` 超出 0..55 的部分回退时被夹回 55°）。
- **历史注（候选阶段，已完成）**：发布前本文件曾记录「发布候选（local-ready）、本地 `main` 领先 `origin/main` 16 个提交、发布类字段留空（发布后回填）」；2027-01-01 23:03 用户确认「可以，先发布」后由 `decef21` 上线，候选状态已结束，发布类字段均已回填为实数。文档回填由本次提交 `docs: record v49.1.0 release` 完成（只动文档与 README，不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`）。

## 已知限制

- **自由视角（双轴 360°）**：中键拖动只在「对局进行中」（`S.mode==='play'`、未暂停、不在新手教程 / 教学浮层内）生效，选卡 / 整备 / 标题 / 结算界面中键无效（不触发任何 UI）；滚轮缩放对局 / 选卡 / 整备生效，标题 / 结算界面无效，触控板小步累积到 90 才跳 0.1×；键盘 Q/E/R/T 为固定键，仅当未被 `OPT.keys` 9 个动作绑定时生效；yaw 360° 无限环绕（−180..+180 归一），**tilt 0–360° 环绕**（0° 正俯视 → 90° 贴地平线 → 90°–270° 看板底面/背面，180° 正底视 → 270° 另一侧地平线 → 360° 回正）；**俯仰 > 90° 的底面视图是 v49.1 新增的「翻面」玩具视角，不是可玩的常规作战视角**（地面压扁 / 镜像，地图在 90° / 270° 收成一条线，接近地平线 ±2.9° 内 `cos` 夹 ±0.05 为近似投影）；**2D 底面为风格化近似**（地面镜像 + 高度方向翻转的 2.5D，无物理精确底面遮挡 / 背面剔除）；GL 底面是真实 3D 底视（单面贴花 / 阴影 / 水面等平面在底面不绘制、底面关水面反射）；缩放仍 1.0–2.0×；手柄未绑定相机操作；首次提示每浏览器一次（`tincan.guide.camTip=1`；`?auto=1` / `?demo=1` / `?perf=1`、demo、教学关不弹）；HUD 仅在拖动 / 按键 / 滚轮 / 复位后约 1.2–1.4 s 显示并淡出；纯视觉，不改玩法 / 随机流 / 分数 / 成就 / 续玩档；`OPT.tilt` 存归一值 0..360（旧存档 0..55 原值有效，v48.1.0 回读时夹回 0..55）；阻尼期间 `OPT.yaw / tilt / zoom` 为浮点数，settle 时精确吸附并落盘；性能只在默认俯仰 33° 下测了 60 s demo（wave 1–6），未覆盖底面 / 翻面视角。
- **v49.0.0 内容（沿用）**：进化只在 `clickCard` 选卡路径触发（开局保底 / 起步补发不触发）、源线满级封存后不可再抽、含军械库卡的配方受持有门控、无独立「进化图鉴 / 说明屏」、8 条配方为设计值未真人校准；自定义挑战码只编码 seed + 词缀 + 难度（20-bit 校验，**不是防伪 / 防作弊**），无昵称、无后端、无排行榜、无云同步，本周精选按本地日期 ISO 周轮换，custom 局不写 `tincan.run` / `tincan.history` / 不发成就徽章 / 不解锁 Heat，`tincan.custom` best ≤32 码、recent ≤8，挑战码浮层仍是 HTML DOM、手柄不覆盖输入与精选行点击，浮层高度 340 在极小视口（高度约 <364）可能溢出，`qa_v49_evolve` / `qa_v49_custom` 不在 CI，需本机 Chrome/Edge + Node ≥ 22。
- **继承**：v48.1.0 / v48.0.0 的全部边界（主题 6「霜港」未做、手柄不覆盖教程 / 改键 / 浮层、成绩卡系统字体与下载降级、`tools/qa` 本地验收、英文 UI 未经母语审校、性能采样仅 60 s 等）继续有效。
- 完整清单见 [KNOWN_LIMITATIONS_v49.1.0.md](KNOWN_LIMITATIONS_v49.1.0.md)。

## 升级与回退

- **玩家（在线）**：2027-01-01 起线上已是 v49.1.0，刷新页面即可；PWA 首次刷新会在后台把 Service Worker 切到 `tincan-v49.1.0`，必要时再刷新一次。旧存档自动继承：`tincan.guide.camTip` 缺省视为未提示过（首次进对局会再提示一次），`tincan.opt` 的 yaw / tilt / zoom 原字段照读（旧 tilt 0..55 原值有效）。
- **玩家（离线）**：下载 `dist/TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`）或 Release `v49.1.0` 资产解压覆盖；旧存档自动继承。
- **回退到 v48.1.0**：用 `index.v48.1.0.html`（1,128,095 字节 / `4D47D53E…44EE`）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB5…508C`）或 GitHub Release `v48.1.0`；仓库 / Pages / itch 步骤与缓存注意点见 [ROLLBACK_v49.1.0.md](ROLLBACK_v49.1.0.md)。
- 变更明细见 [CHANGELOG_v49.1.0.md](CHANGELOG_v49.1.0.md)；玩法说明见 [GAMEPLAY_zh.md](GAMEPLAY_zh.md) 末尾「v49.1.0 新增：自由视角（双轴 360°）」小节；工程说明见 [ENGINEERING_zh.md](ENGINEERING_zh.md) §6.6。
