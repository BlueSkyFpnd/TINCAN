# TINCAN v49.1.1 发布说明

> 发布日期：2027-01-02 · 类型：**体验补丁「视角止血」——R3 相机语义（可玩俯仰 0–85° + 显式 180°「看板底面展示」）+ 附带修复**；修复 v49.1.0 俯仰 360° 向上拖越过 0° 后（HUD 显示 287° / 292° 一带）画面上下倒挂的问题。**这是 R3 语义：不再有连续 360° 俯仰**（v49.1.0 的「俯仰 0–360° 环绕」被本版取代）。
> 状态：**已发布（2027-01-02，GitHub 上线；itch 未动）** —— 发布提交 **`54d1e536746fa99c118b292ea941a5d7e3948c1a`**（`54d1e53`，`Release TINCAN v49.1.1: perspective first-aid (R3 camera: playable tilt 0-85 deg, X 180-deg underside showcase), layout/aim/rust-band/GL-refresh fixes, PWA v49.1.1, GitHub-only (itch stays v49.1.0)`；5 files changed +19,360/−7：`manifest.json` / `sw.js` / `package.json` / `index.v49.1.1.html`（新增）/ `dist/TINCAN-v49.1.1.zip`（新增）；**不改 `src/` 与 `index.html`**；**不更新 itch**）；已 push（`f490181..54d1e53 main -> main`）。GitHub Pages、GitHub Release `v49.1.1` 已上线 v49.1.1（Actions `smoke` run `53170322093` success、Pages `built@54d1e53`、Release published 2027-01-01T17:06:09Z）。**itch.io 同步自 v49.1.1 起暂停**：用户 2027-01-02 决定「itch.io 的同步版本更新就到这里吧…之后一段时间的版本我们同步到 GitHub 上就行了。itch.io 的话，等我再说明。」**v49.1.0 是 itch 上最后一个同步版本**，itch 停留在 v49.1.0，**本次上线 itch 完全未动**（无上传、无描述 / 安装说明 / Devlog / 截图改动）；其余 itch 事项待用户另行说明。
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.1.1 · itch：https://cest.itch.io/tincan（**停留在 v49.1.0；itch 未动**）
> 基线（上一正式版）：**v49.1.0**（发布提交 `decef21` / `decef219e4ce14fc3c94bff516926c5998f1c6e0`；文档回填 `dcaaf3f`、补记 `f490181`；入口 `index.v49.1.0.html` **1,180,252 字节** / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`，仍保留作回退）。**v49.0.0 内容/玩法包候选从未单独发布**，其全部内容（8 条进化/合成 + 自定义挑战码 UGC）包含在 v49.1.0 与 v49.1.1 中。
> 本版入口 `index.html`（= `index.v49.1.1.html`，两文件逐字节相等）＝ **1,189,091 字节**，SHA-256 `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`，**64 个 src 模块**，scriptBytes **1,187,529**（**19,319 行**）；`<title>TINCAN · 铁罐 v49.1.1</title>`、`VER='v49.1.1'`。发布提交 `54d1e53` 不改 `src/` 与 `index.html`（与最终候选 `1,189,091 B / 74886648…F8EC4 / 64 模块` 一致）。
> 根 `manifest.json`（name「TINCAN 铁罐 v49.1.1」，1,156 B）、`sw.js`（`CACHE='tincan-v49.1.1'`、`CORE` 含 `./index.v49.1.1.html`，1,063 B）、`package.json`（`49.1.1`，448 B）已由发布提交 `54d1e53` 切到 v49.1.1，并新增 `index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）与 `dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）；`index.v48.1.0.html` 与 `index.v49.1.0.html` 回退入口保留。

## 这一版带来什么

v49.1.1 是 v49.1.0「自由视角」的**止血补丁**：v49.1.0 把俯仰放开成 0–360° 环绕后，用户在对局里**向上拖中键越过 0°**（HUD 倾斜显示 287° / 292° 一带）时画面上下倒挂、观感错乱。v49.1.1 不再用「连续 360° 俯仰」，改为 **R3 相机语义**：

- **可玩俯仰 0–85°**（`V491_TILT_MAX = 85`）：所有入口两端夹住（中键拖动、R / T 键、设置滑条、滑条箭头、触屏双指、`?tilt=`）。向上拖到 0° 停、向下拖到 85° 停，**不再绕到 270–360° 的倒挂区**；85° 仍保留很强的立体感，同时避开 90° 地平线附近的投影 / 布局奇异（`|cos 85°| ≈ 0.087`）。
- **新增「看板底面展示」模式（180° 正底视）**：真实对局中按 **`X`** 进入——镜头阻尼过渡到 tilt 180°（正底视看板底面），**对局冻结**（`update(dt)` 跳过：时间 / 敌人 / 玩家 / 分数 / 波次全部不推进）、**屏蔽全部玩法输入**（开火 / 冲刺 / 暂停都无效，只保留镜头操作）；HUD 显示「**看板底面展示 · 已暂停 · 视角 X° · 缩放 Z×**」。按 **`X`**、**`Esc`** 或**双击中键**退出：X / Esc 恢复进入前的视角（yaw / tilt / zoom 阻尼回原值），双击中键 = 退出并复位到 `yaw 0° / tilt 33° / zoom 1.4×`。展示独立于 `paused`——**不弹暂停菜单**，不写入成绩、不动存档。
- **yaw 仍 360°**（`(-180,180]` 归一、最短角差阻尼、滑条 −180..+180）；缩放仍 1.0–2.0×；Q / E / R / T 固定键、双击中键复位照旧；`tincan.guide.camTip` 由 1 升到 **2**（老玩家会再看到一次更新后的首用提示）。
- **附带修复（同批）**：① `02-config.js` 的 `chooseLayout()` / `OYW` 与 `22-draw-cache-tiles.js` 的 `refreshView()` 改用 `COS_TA = |cos|`（展示 / 过渡的 tilt>90° 时 resize / 转屏布局与居中不再退化）；② `41-gl-scene-update.js` 的 `glToWorld()` 近地平线保护（`|COS_T| < 0.08` 或射线不朝下时返回上次有效瞄准点 `GL.lastAim`，不再在 90° 附近漂到极远 / 返回 `{0,0}`）；③ `41` 的 `glUpdateWalls()` 墙根锈带改为**四向实例**（南 +Z / 北 −Z / 东 +X / 西 −X 各一片、向外偏 0.35，东 / 西向额外按 hash 的 z 偏移 `rz0`；修复原仅 +Z 朝南、`|yaw|>90°` 被背面剔除看不到锈带；实例上限 4096 不变）；④ `22` 的 `refreshView()` 在 GL 路径（`RENDER_GL && GL`）只做 `computeView()`、**不再调用 `rebuildFilters()`**（GL 下 2D 离屏缓存 / 墙贴图用不上；也消除 GL 下拖相机收尾重建 2D 缓存并消耗 `grnd` 的额外随机数消耗）。2D 回退仍重建。

**纯视觉补丁**：不改玩法逻辑、不改 `OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11、`UPGS` 22、`V49_EVOS` 8、v49.0.0 内容（进化 / 自定义挑战码）与手柄行为；无新 localStorage 键、无新外部资源、无新全屏闪白。**v49.1.0 的俯仰 360° 语义（含 90–270° 底面 / 270–360° 倒挂区）被本版取代**。

| 项 | v49.1.0（上一正式版，已发布 2027-01-01） | v49.1.1（已发布） |
|---|---|---|
| 入口字节数 | 1,180,252 | **1,189,091** |
| src 模块数 | 64 | **64**（不变；`62-v491-freelook.js` 243 → 309 行） |
| scriptBytes / 行数 | 1,178,690 / 19,202 | **1,187,529 / 19,319** |
| 版本串 | `v49.1.0` | **`v49.1.1`** |
| 视角旋转（yaw） | −180°..+180° 全 360° | **−180°..+180° 全 360°（不变）** |
| 视角倾斜 / 俯仰（tilt） | 0–360° 环绕（含 90–270° 底面、270–360° 倒挂） | **可玩 0–85° 夹住（`V491_TILT_MAX=85`）+ 按 `X` 的 180°「看板底面展示」**（固定 180°，不再有连续 360° 俯仰） |
| 缩放 | 1.0–2.0× | 1.0–2.0×（不变） |
| 成就 / 设置行 / 可重绑定动作 | 11 / 19 / 9 | 11 / 19 / 9（不变） |
| 军械库 | 11 件 / 295 徽章 | 11 件 / 295 徽章（不变） |
| 22 张升级卡 `max` / `f()`、`V49_EVOS`、`V48_MODS`、`UPGS` | 原样 | 零改动 |
| 新增 localStorage 键 | 无（仅 `tincan.guide.camTip` 字段 = 1） | **无新键**（`tincan.guide.camTip` 值 1 → **2**；`OPT.tilt` 可玩带 0..85，展示期 180 只在内存） |
| 发布渠道 | GitHub Pages / GitHub Release / itch | **仅 GitHub（Release / Pages / 文档）**；**itch 同步暂停**（itch 停留 v49.1.0） |

本版**未做**：任何既有玩法数值 / 阈值 / 公式调整；新成就、新设置行、新按键动作、新主题（`59-v48-themes.js` 仍占位）；手柄相机绑定（v49.2 计划）；触屏进入 / 退出看板底面展示的绑定（仅键鼠 X / Esc / 双击中键）；把 180° 展示做成可玩视角；修复 `grnd()` 随机流泄漏（v49.2 计划）；itch 同步（已暂停）；60 s live 性能重采样（沿用 v49.1.0 官方两轮，见「验证数据」）。

## R3 相机语义

### 1. 角度语义

| 角度 | 语义 | 说明 |
|---|---|---|
| **0°** | 正俯视（可玩下限） | 向上拖 / R 键到 0° 停（不再越过 0° 绕到 360° 倒挂） |
| **0–85°** | **可玩俯仰带** | 越来越斜：纵深 ×cos、高度沿屏幕向上 ×sin；默认 33°；双击中键复位 33°；85° 时 `|cos| ≈ 0.087`，仍强立体感且远离 90° 奇异 |
| **85°** | 可玩上限 | 向下拖 / T 键 / 滑条 / `?tilt=` 到 85° 停 |
| **90°** | 只在**进出展示的阻尼过渡**中经过 | 贴地平线（几何奇异点）；可玩带与展示都不停留在这里；`applyTilt` 仍保留 `cos` 夹 ±0.05 与 `COS_TA = |COS_T|` |
| **180°** | **看板底面展示（固定）** | 按 `X` 进入：正底视看地图底面（地板 DoubleSide、底衬单面、底面光照翻转、关水面反射；2D 为风格化近似）；退出阻尼回进入前的可玩俯仰 |
| **> 180° / 270–360°** | **不再可达** | 没有任何输入能进入 270–360° 的倒挂区；2D 回退同样只允许 0–85° 可玩 + 180° 展示 |

- `applyTilt(deg)` 底层仍接受任意角（180 展示 / 阻尼过渡穿过 90° 需要），`COS_T` 保持带符号、`COS_TA = |cos|` 供不可为负的参数；**可玩入口全部经 `v491ClampTilt` / `camNormTilt` 夹在 [0, 85]**（180 仅由展示模式内部经 `camT` 设置）。
- `V491_TILT_MAX = 85` 定义在 `src/js/02-config.js`（`applyTilt` 上方常量区）。

### 2. 操作表

| 输入 | 生效范围 | 行为与参数 |
|---|---|---|
| **鼠标中键拖动** | 仅对局进行中（`S.mode==='play'`、未暂停、非教程 / 教学浮层） | 水平 → yaw `+= dx_UI × 0.38°/px`（无上限，归一到 −180..+180）；垂直 → tilt `+= dy_UI × 0.22°/px`，**夹在 0–85°**（向上拖到 0° 停、向下拖到 85° 停，不再环绕）。**展示模式中**：水平仍可旋转 yaw，垂直被忽略（tilt 固定 180°） |
| **双击中键** | 仅对局进行中；展示模式中亦可 | 间隔 **< 360 ms** = 视角复位 `yaw 0° / tilt 33° / zoom 1.4×`（阻尼过渡）；**展示模式中 = 退出展示并复位**（先 `v491ShowcaseExit()` 再复位） |
| **滚轮** | 对局 / 选卡 / 整备（未暂停、非教程、非挑战码输入浮层）；展示模式中仍生效 | 缩放 **±0.1×/格**、clamp **1.0–2.0×**、向上滚 = 放大、累积阈值 90（`deltaMode` 行 ×32 / 页 ×240、反向清累积）；标题 / 结算无效 |
| **`Q` / `E`** | 对局内按住（未暂停、非教程、非拖动中）；展示模式中仍生效 | yaw 连续旋转 **±110°/s**（Q 逆、E 顺） |
| **`R` / `T`** | 对局内按住；**展示模式中忽略** | `R` 更俯视（tilt −42°/s，到 **0° 停**）、`T` 更斜（tilt +42°/s，到 **85° 停**）；固定键，被 `OPT.keys` 9 个动作占用时让位（`v491KeyBusy`） |
| **`X`** | 仅真实对局（`S.mode==='play'`、未暂停、非教程 / 教学浮层、非挑战码输入浮层、非 demo） | **进入「看板底面展示」**（180°）；展示中 **`X` = 退出展示**并恢复进入前视角。固定键：若 `OPT.keys` 把某动作绑到 `X`，相机键让位（`v491KeyBusy('KeyX')`）。不进改键面板、不新增可重绑定动作 |
| **`Esc`** | 展示模式中 | **退出展示**并恢复进入前视角；**不弹暂停菜单**、不切换 `paused`（展示独立于 `paused`；非展示时 `Esc` 仍是暂停 / 设置） |
| **设置 → 视角旋转** | 暂停 / 设置面板 | 滑条 **−180°..+180°**（`(yaw+180)/360`，拖动 `t*360−180`，箭头 ±6°）；拖动走 `v491CamSetTarget('yaw', …)` 阻尼平滑，收尾统一 `refreshView()` 一次 |
| **设置 → 视角倾斜** | 暂停 / 设置面板 | 滑条改为 **0–85°**：`optVal('tilt') = clamp(tilt, 0, 85)/85`（**点 50% → 42.5°、25% → 21.25°**）；拖动映射 `t × 85` → `v491CamSetTarget('tilt', …)` 阻尼平滑；箭头每次 **±3° 夹住**（2−3→**0**；85+3→**85**；0−3→**0**）；显示 `round(clamp(tilt, 0, 85))°`；19 行总数 / 行序不变 |
| **触屏双指** | 上方手势区 | yaw 仍 360°（归一到 −180..+180）；**俯仰夹 0–85°**（`camNormTilt`）；展示模式中触屏俯仰被忽略；开合 → zoom 1.0–2.0×。触屏无进入 / 退出展示的绑定 |
| **`?tilt=度`** | 启动 URL 覆盖（调试 / 截图） | `camNormTilt(tq)` **夹 0–85°** 后 `applyTilt`；`?yaw=` 同前归一 −180..+180 |
| **保留不变** | — | `V`（俯视 ↔ 等距切换，`OPT.yaw` 0↔40）、`P` / `Space` / `Enter`、Back 切视角、手柄右摇杆瞄准 / Back 切视角；`V` 往返由冒烟 K 组复核 |

### 3. 「看板底面展示」模式（180°）

| 方面 | 行为 |
|---|---|
| **进入** | 真实对局中按 `X`（`v491ShowcaseEnter()`）：要求 `S.mode==='play'`、`!paused`、`tutorialStep<0`、`!TUT.active`、`!v48CodeInputOpen`、`!demo`；`X` 未被 `OPT.keys` 占用（否则让位）。进入时记录进入前视角 `v491ShowPrev = {yaw, tilt（夹 0–85）, zoom}`，清空 `keys` / `mouse.down` / 双指 `stick` / `activeTouch` / `camGesture`，`camT.tilt = 180`、`camDampActive = true`、`v491DirtyView = true`、HUD 计时 2.2 s |
| **镜头** | 阻尼过渡到 `tilt 180°`（正底视）；GL 下轨道相机 `cam.position.y = cosT·D = −1800`（板下）、`up.y ≈ 0`、`COS_T ≈ −1`、`SIN_T = 0`；地板 DoubleSide、底衬单面、底面光照翻转、水面反射关闭（沿用 v49.1.0 的底视渲染）；2D 回退同步（`dl.sort` 反序、`COS_TA` 半径、`|lift|` 墙高） |
| **对局冻结** | `frame()`（`63-main-loop.js`）：`v491CamTick(dt)`、`updateCamDamping(dt)`、`musicUpdate(dt)` 照常，**`if(!v491ShowcaseActive()) update(dt)`** —— `S.t`、敌我位置、弹幕、分数、波次全部不推进；渲染与镜头阻尼继续（冒烟 M：S.t / 玩家位置 / 分数 / 波次 700 ms 不变） |
| **输入屏蔽** | 展示期间 `keydown` 走独立分支：`Esc` / `X` = 退出；`Q/E/R/T` 记入 keys（Q/E 转 yaw，R/T 被忽略）；`Space/Enter/方向键` 仅 `preventDefault()`；**其余键（`P`、`W/A/S/D`、`Shift`、`M` 等）一律吞掉**——不触发开火 / 冲刺 / 暂停 / 模式面板。`pointerdown`：仅中键交给 `v491CamDown`（拖动 yaw / 双击复位退出），左 / 右键点击一概忽略（不设置 `mouse.down`、不开火 / 不冲刺 / 不点 UI / 不暂停）。触屏双指只保留 yaw / zoom（俯仰忽略） |
| **HUD** | 第一行「**看板底面展示 · 已暂停 · 视角 {y}° · 缩放 {z}×**」（EN `Underside showcase · Paused · Orbit {y}° · Zoom {z}×`）；第二行「**按 X / Esc / 双击中键 返回对局 · Q/E 旋转 · 滚轮 缩放**」（EN `X / Esc / double-click middle to resume · Q/E rotate · Wheel zoom`）；仍为 Canvas2D `fillText`（未 3D 化）。展示逻辑有独立的 HUD 计时（进入 2.2 s、退出 1.8 s），且展示中 `S.mode==='play' && !paused` 成立，所以展示期间 HUD 持续可见 |
| **退出** | `X` 或 `Esc` → `v491ShowcaseExit()`：`v491Showcase = false`，`camT` 目标恢复为 `v491ShowPrev` 的 `{yaw, tilt, zoom}`（**阻尼回原值**；展示期间旋转过的 yaw 也一并恢复），`v491DirtyView = true`，HUD 1.8 s；`update(dt)` 恢复推进。**双击中键** → `v491CamReset()`：若在展示中先 `v491ShowcaseExit()` 再把目标设为 `0 / 33 / 1.4`（阻尼过渡） |
| **与暂停的关系** | 展示**独立于 `paused`**：进入不设 `paused`，退出也不改 `paused`；展示中 `Esc` 只退出展示、不打开暂停菜单（冒烟 M：Esc 退出不弹暂停）；展示中 `P` 不触发暂停 |
| **成绩 / 存档** | 展示不写分数 / 不结算 / 不写 `tincan.history` / 不改 `tincan.run`；`saveOpt()` 在展示期间落盘时把 `OPT.tilt` 写回**进入展示前的可玩俯仰**（`v491ShowcaseSavedTilt()`），**不会把 180 写进 `tincan.opt`**；`OPT.tilt` 在内存 / 渲染中为 180 仅用于展示 |
| **不可触发的情形** | 暂停中、新手教程 / 教学浮层、挑战码输入浮层、`?demo=1` 演示、模式面板 / 成就面板等浮层打开时（这些状态在 `X` 分支之前或 `v491ShowcaseEnter()` 内被拒绝）；`X` 被 `OPT.keys` 绑定给某个动作时让位 |

### 4. 存档、旧档与 2D 回退

- **展示期间**：`OPT.tilt` 仅在内存 / 渲染中为 180；`saveOpt()` 落盘时写回进入展示前的可玩俯仰（`Math.max(0, Math.min(85, prevTilt))`）。退出 / 双击复位后 `OPT.tilt` 回到可玩带（0–85）。
- **读档夹持**：`tincan.opt` 读档时 `OPT.tilt = Math.max(0, Math.min(V491_TILT_MAX, o.tilt))`（`isFinite` 保护：非数 → 33）；**旧 v49.1.0 存档 `tilt > 85`（如 287 / 292 / 180）读档夹到 85°**（双击中键可复位 33°）；旧 0..55 原值继续有效；默认 33° 不变。
- **旧版回读（v49.1.0 / v48.1.0）**：v49.1.0 的 `applyTilt` 接受 0–360；v48.1.0 的 `applyTilt` 仍把 `OPT.tilt` 夹回 0..55（>55° 显示 55°，不崩）；yaw 超出 ±60° 时 v48.1.0 夹回 ±60°。回退到 v49.1.0 的步骤见 `docs/ROLLBACK_v49.1.1.md`。
- **`tincan.guide.camTip`**：1 → **2**（`v491Guide()` 仅在 `camTip >= 2` 时跳过提示 → 老玩家会再看一次更新后的提示；`?auto=1` / `?demo=1` / `?perf=1`、demo、教学关不弹；每浏览器一次；`58-v481-share.js` 的 `v481GuideTick` 仍合并写 `tincan.guide`，保留 `camTip` 字段）。
- **2D 回退**：与 GL 同一套入口夹持（`camNormTilt` 0–85、展示 180 由 `camT` 设置）；`applyTilt(180)` 仍可用（`COS_T = −1`、`COS_TA = 1`、`SIN_T ≈ 0`），2D 底面为风格化近似（`dl.sort` 反序、`COS_TA` 半径、墙贴图 `|lift|`）；**不再允许 90–270° 可玩底面与 270–360° 倒挂区**。

### 5. 文案与 HUD

- **首用提示（v49.1.1 更新）**：「新：中键拖动可 360° 旋转；倾斜 0–85° 俯视可玩（R/T 俯仰）· 按 X 进入看板底面展示（暂停对局、不记成绩）· 滚轮缩放 · Q/E 旋转 · 双击中键复位」；EN `New: middle-drag for 360° orbit; playable tilt 0–85° (R/T tilt) · press X for the underside showcase (run paused, not scored) · wheel zoom · Q/E rotate · double-click middle reset`；写 `tincan.guide.camTip = 2`。
- **HUD 操作提示行（v49.1.1 更新）**：「中键拖动 旋转/俯仰(0–85°) · 滚轮 缩放 · Q/E 旋转 · R/T 俯仰 · X 看板底面 · 双击中键 复位」；EN `Middle-drag orbit/tilt (0–85°) · Wheel zoom · Q/E rotate · R/T tilt · X underside · Double-click middle reset`。
- **HUD 第一行（可玩）**：`视角 {y}° · 倾斜 {t}° · 缩放 {z}×`（EN `Orbit {y}° · Tilt {t}° · Zoom {z}×`；tilt 取整 0..85）；**展示时**见上表「看板底面展示 · 已暂停 · 视角 {y}° · 缩放 {z}×」。
- **`EN_V491` 五条整串**（`Object.assign(EN, EN_V491)`）+ 3 个标签词（`视角 / 倾斜 / 缩放`）：对应「HUD 第一行 / HUD 提示行 / 展示 HUD / 展示返回提示 / 首用提示」；EN 下 HUD 与提示无汉字（冒烟 K 组核对）。HUD 与提示仍为 Canvas2D `fillText`，未 3D 化。

## 附带修复（v49.1.1 同批）

| # | 文件 | 修复 |
|---|---|---|
| 1 | `02-config.js` `chooseLayout()` / `OYW`；`22-draw-cache-tiles.js` `refreshView()` | 改用 **`COS_TA = |cos|`**：`chooseLayout` 的 `gh = floor(devH/(T·k·COS_TA))` 与 `fill` 评分、`fit()` 里 `OYW = floor((devH − H·K·COS_TA)/2)`、`refreshView()` 的 `OYW` 全部取 `|cos|` → **tilt > 90°（展示 / 阻尼过渡穿过 90°）时 resize / 转屏布局与居中不再退化**（旧代码用带符号 `COS_T`，cos<0 时行数 / 偏移反号）。可玩带（0–85°）`COS_T > 0` 取值与旧一致 |
| 2 | `41-gl-scene-update.js` `glToWorld(cx, cy)` | **近地平线保护**：`|COS_T| < 0.08` 或 `dir.y >= −0.06`（射线不朝下）时返回上次有效瞄准点 `GL.lastAim`（初值 `{x:W/2, y:H/2}`），不再在 90° 附近把射线与 y=0 平面的交点爆到极远或返回 `{0,0}`；有效交点写回 `lastAim`（`isFinite` 校验）。**可玩带 0–85° 内 `|cos 85°| ≈ 0.087 > 0.08` 正常工作**（85° 下仍可瞄准）；保护只在展示（180°）与进出 90° 的阻尼过渡中生效 |
| 3 | `41-gl-scene-update.js` `glUpdateWalls()` | **墙根锈带四向实例**：每面锈墙生成 4 片（南 +Z 朝南、北 −Z 朝北、东 +X、西 −X，各向外偏 **0.35**；西 / 北旋转 `±π/2` / `π`；东 / 西向的位置改用按 hash 的 z 偏移 **`rz0`**）；修复原实现只有 +Z 朝南一片、**`|yaw| > 90°` 时被背面剔除看不到锈带**的问题。实例上限 **4096 不变**（每面锈墙 4 片，`nr < 4096` 截断）；不写 per-instance 颜色（沿用 v46.1 与基线一致的渲染路径） |
| 4 | `22-draw-cache-tiles.js` `refreshView()` | **GL 路径不重建 2D 缓存**：`if(!(RENDER_GL && GL)) rebuildFilters()` —— GL 下只做 `computeView()`（`OX / OY / OYW` 重算），不再调用 `rebuildFilters()`（2D 离屏缓存 / 墙贴图 / 发光贴图 / 焦痕 / 软影在 GL 下不用）；**2D 回退仍重建**。效果：GL 下拖相机 / 滑条收尾更省，且**消除 GL 下「拖相机收尾重建 2D 缓存」带来的额外 `grnd` 随机数消耗**（见「已知保留」） |
| 5 | `02-config.js` `saveOpt()` | **展示模式判断内层 `try/catch`**：`saveOpt()` 里 `v491ShowcaseActive()` 的判断再包一层 `try{…}catch(e2){}`——**加载期旧档清洗（`33-v47` 模块 IIFE 调 `saveOpt()`）早于 `62` 模块执行，`let v491Showcase` 尚在 TDZ、`v491ShowcaseActive()` 抛 `ReferenceError` 时按非展示模式落盘**（`o = OPT` 原样 `store('tincan.opt', …)`），不再因外层 `catch` 吞错而漏写。 |

**已知保留**：
- **随机流泄漏（`grnd()` 共享流）仍未修**（v49.2 计划修）。对局逻辑 / 随机流在「不动相机」路径与 v49.1.0 逐字节一致（`qa_v47_integration` 的 1.3–1.5 普通 Heat 0 === v46.0.0 必须仍通过；全套回归 r2 已通过——integration 64/64）。**唯一与 v49.1.0 不同的 RNG 消耗**：GL 渲染下、拖过相机且收尾触发 `refreshView()` 时，v49.1.0 会重建 2D 缓存并消耗 `grnd` 随机数，v49.1.1 不再消耗。
- 其它沿用项：`updateCamDamping` 的近目标吸附 / 去取整 / settle 阈值、dirty → 收尾一次 `refreshView()`、`v491CamTick` 先于 `updateCamDamping` 的调用顺序、`camTip` 合并写入等均与 v49.1.0 相同。

## 变更文件清单（行数 / 字节为 v49.1.1 最终候选 / 已发布实测；vs v49.1.0 已发布）

| 文件（`src/js/`） | v49.1.0 → v49.1.1 | 改动摘要 |
|---|---|---|
| `62-v491-freelook.js` | 243 / 12,311 → **309 / 16,823** | R3 语义：`V491_TILT_MAX`（引用 02 常量）；`v491ClampTilt(d)`（[0,85]）取代 `v491NormTilt` 的 [0,360) 环绕；`v491Showcase*`（`v491ShowcaseActive / v491ShowcaseSavedTilt / v491ShowcaseEnter / v491ShowcaseExit`，状态 `v491Showcase` / `v491ShowPrev`）；`v491CamMove` 垂直夹 0–85、展示中忽略俯仰；`v491CamTick` R/T 夹 0–85、展示中忽略 R/T；`v491CamSetTarget('tilt')` 夹 0–85；`v491CamReset` 展示中先退出；`V491_TXT` 新 `hudHint` / 新 tip / 新增 `hudShow` / `hudShowHint`；`EN_V491` 五条整串 + 三标签；`v491Guide` 判定 `camTip >= 2` 并写 `camTip = 2`；`v491DrawCamHud` 按 `v491Showcase` 切换两套文案；`v491CamState` 加 `showcase / showcasePrev`；`window.__v491` 加 `showcaseEnter / showcaseExit / showcaseActive / tiltMax: 85`（保留全部旧键） |
| `02-config.js` | 400 / 18,805 → **414 / 19,965** | 新增 **`const V491_TILT_MAX = 85`**（可玩俯仰上限，避开 90° 奇异）；`chooseLayout()` 的 `gh` / `fill`、`fit()` 的 `OYW` 改用 `COS_TA`（\|cos\|）；读档 `OPT.tilt` 加 `isFinite` 保护并夹 `[0, V491_TILT_MAX]`（旧档 >85 夹 85）；`saveOpt()` 展示中写回进入前可玩俯仰（`v491ShowcaseActive()` → `v491ShowcaseSavedTilt()`，否则原样）；`applyTilt(deg)` 仍在底层接受任意角（180 展示 / 过 90° 过渡用）；`saveOpt()` 的展示模式判断再包**内层 `try/catch`**（加载期旧档清洗早于 62 模块执行、`v491Showcase` 尚在 TDZ 时按非展示模式落盘），`COS_T` 带符号、`COS_TA = |COS_T|`、`cos` 夹 ±0.05 不变 |
| `08-input.js` | 434 / 22,413 → **455 / 23,855** | `camNormTilt(d)` 改为夹 **[0, V491_TILT_MAX]**；新增 `camTiltCur()`（展示 / 退出过渡允许 0–180，正常玩法夹 0–85）；触屏俯仰 `camNormTilt(...)` 夹 0–85、展示中忽略触屏俯仰；`keydown` 顶部新增展示分支（`Esc` / `X` 退出；`Q/E/R/T` 入 keys；`Space/Enter/方向键` preventDefault；其余吞掉）与 `X` 进入分支（`!v491KeyBusy('KeyX') && v491ShowcaseEnter()`）；`pointerdown` 展示分支只放行中键（`v491CamDown`），其余点击忽略 |
| `36-pause-settings.js` | 327 / 18,696 → **327 / 18,791** | `optVal('tilt') = camNormTilt(tilt) / V491_TILT_MAX`（点 50% → 42.5°、25% → 21.25°）；`optSet('tilt', d)` 箭头 ±3° **夹住**（`clamp(round(tilt + d*3), 0, V491_TILT_MAX)`：2−3→0、85+3→85、0−3→0）；拖动 `t × V491_TILT_MAX` → `v491CamSetTarget('tilt', …)`（回退分支同值）；显示 `round(clamp(tilt, 0, 85))°`；yaw 行不变（−180..+180）；19 行 / 行序不变 |
| `41-gl-scene-update.js` | 273 / 17,366 → **287 / 18,559** | `glToWorld()` 近地平线保护（`|COS_T| < 0.08 \|\| !(dir.y < −0.06)` → 返回 `GL.lastAim`；初值 `{W/2, H/2}`；有效交点写回）；`glUpdateWalls()` 锈带四向实例（南 / 北 / 东 / 西各偏 0.35，东 / 西用 `rz0`；`for(side 0..3)`、`nr < 4096` 截断；上限 4096 不变） |
| `22-draw-cache-tiles.js` | 215 / 8,198 → **216 / 8,443** | `refreshView()`：`OYW` 取 `COS_TA`；**GL 路径（`RENDER_GL && GL`）只做 `computeView()`，不再 `rebuildFilters()`**；2D 回退仍重建 |
| `63-main-loop.js` | 112 / 4,357 → **113 / 4,549** | `frame()`：`if(!(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive())) update(dt)` —— 展示模式冻结对局（`updateCamDamping` / `musicUpdate` / 渲染继续）；`?tilt=` 经 `camNormTilt` 夹 0–85（`fit()` 同前）；其余不变 |
| `00-core.js` / `src/template.html` | 637 B（12 行）不变 / 模板字节不变 | `VER` → `'v49.1.1'`；`<title>TINCAN · 铁罐 v49.1.1</title>` |
| `src/manifest.json` | 64 模块 | `version` → `v49.1.1`、`scriptBytes` 1,187,529（64 模块行数 / 字节见上）；62 标题仍为 v49.1 自由视角条目 |
| 合计 | 64 模块 / 19,202 行 / 1,178,690 B → **64 模块 / 19,319 行 / 1,187,529 B** | `index.html` 与 `src/snapshot.json` 由 `node tools/build.mjs` 重建：`version=v49.1.1`、`bytes=1189091`、`sha256=74886648…F8EC4`、`scriptInnerBytes=1187529`、`modules=64` |
| `tools/ci-smoke.mjs` | 锚点 | `EXPECTED_VERSION='v49.1.1'`、`EXPECTED_INDEX_SHA256=74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`、`EXPECTED_INDEX_BYTES=1189091` |
| 根 `manifest.json` / `sw.js` / `package.json` | v49.1.0 → **v49.1.1**（发布提交 `54d1e53`） | 切为 `TINCAN 铁罐 v49.1.1`（1,156 B）/ `CACHE='tincan-v49.1.1'`（`CORE` 含 `./index.v49.1.1.html`，1,063 B）/ `package.json` `49.1.1`（448 B）；新增 `index.v49.1.1.html` 与 `dist/TINCAN-v49.1.1.zip`；不改 `src/` 与 `index.html` |

- **未改**：`00–63` 中除上表外的全部模块（含 `60-v49-evolve.js` 147 行 / 8,132 B、`61-v49-custom.js` 421 行 / 17,898 B、`59-v48-themes.js` 占位、`38-webgl-core.js` / `45` / `46` / `21` / `52` 等 v49.1.0 底面渲染层、`58-v481-share.js`）、`01-i18n.js`、`UPGS` 22 条、`V49_EVOS` 8 条、`V48_MODS` 11 条、`src/snapshot.json` 由构建写入、`tools/*`（除 `ci-smoke.mjs` 锚点）。
- **未新增模块**：64 模块不变（无新文件、无改名）。

## 验证数据

| 验证 | 结果 |
|---|---|
| `node tools/build.mjs --check`（v49.1.1 最终候选；发布提交 `54d1e53` 不改 `src/` 与 `index.html`） | **PASS**（`index.html` == src 构建，bytes 1,189,091 / SHA `74886648…F8EC4` / modules 64） |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `node tools/ci-smoke.mjs`（锚点已刷到 `v49.1.1` / `74886648…F8EC4` / `1189091`） | **13/13 PASS**（CI run `53170322093` success） |
| `v491/qa/freelook-smoke.mjs`（重写，真实 CDP） | **68/68 PASS**（A–O 组，结果 `v491/qa/freelook-smoke-results.json`：`pass=68, fail=0, total=68`；旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`） |
| 截图（`v491/qa/shots/`） | 新增 / 更新 `freelook-{2d,gl}-tilt85.png`、`freelook-{2d,gl}-showcase180.png`、`freelook-gl-tilt0.png`、`freelook-2d-tilt0.png` 等（2D / GL 可玩角 0–85 与 180° 展示） |
| **全套回归 r2（最终候选 1,189,091 B / `74886648…F8EC4`）**（`v491/run-qa.mjs r2`，15 步 / 17 套件；日志 `v4911/run-qa-r2.log`、`v491/logs-r2/`） | **全套回归 r2（最终候选 1,189,091 B / `74886648…F8EC4`；`v491/run-qa.mjs r2`，15 步 / 17 套件；日志 `v4911/run-qa-r2.log`、`v491/logs-r2/`）：ALL PASS —— 15 步 / 17 套件 / 1,406 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 Heat0 逐字节 === v46.0.0）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**（合计 89+132+13+68+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,406）。**r1（修复前候选 1,188,929 B / `88D1AD9B…C489`）**：15 步 / 17 套件中 armory2 **98/99**，唯一失败 T44（加载期 `saveOpt()` 命中 `v491Showcase` TDZ → 旧档清洗未落盘）→ 已修（`02-config.js` `saveOpt()` 内层 `try/catch`，重建后为最终候选 1,189,091 B / `74886648…F8EC4`）；r2 为修复后最终候选的完整有效一轮。 |
| 性能 | **v49.1.1 未重采样 60 s live perf**；沿用 **v49.1.0 官方两轮** avgFps **232.72 / 237.05**（RTX 4060 Laptop 2560×1600 QHD，默认俯仰 33°、60 s demo wave 1–6、不进行相机交互；`docs/perf/PERF_SUMMARY_v49.1.0.md`）。v49.1.1 只减不增每帧渲染负担（GL 下拖相机收尾不再重建 2D 缓存），**不改渲染对象 / 管线** |
| GitHub Actions / Pages / GitHub Release `v49.1.1` / 线上冒烟 / `dist/TINCAN-v49.1.1.zip` 字节与 SHA / 回填提交 | **全部完成**：Actions `smoke` run **53170322093**（headSha `54d1e536746fa99c118b292ea941a5d7e3948c1a`）completed / success；`pages build and deployment` run **53170320422** success；Pages `built@54d1e53`（updated_at 2027-01-01T17:05:13Z）；GitHub Release `v49.1.1` **Latest**（非 draft / 非 prerelease，published `2027-01-01T17:06:09Z`，target `54d1e53`，说明 = 本文件，`gh` body 25,603 字符；资产 `TINCAN-v49.1.1.zip` 1,332,122 B / digest `sha256:b2ecf697b36dcedd17563f92e2f92b70ed7570ad7a4bd2eb9048881a69c40023`）；线上 `index.html` / `index.v49.1.1.html` 200 / 1,189,091 B / `74886648…F8EC4`，`index.v49.1.0.html` 200 / 1,180,252 B / `09CC96E8…9C8674`、`index.v48.1.0.html` 200 / 1,128,095 B / `4D47D53E…44EE`；线上真机冒烟 `ver=v49.1.1`、`title="TINCAN v49.1.1"`、`renderGL=true`、`sw=true`、`tilt=33`、`yaw=0`、`tiltMax=85`、0 异常，`setTarget('tilt',120)` → 85，`showcaseEnter()` → 180 / `COS_T=−1` / `SIN_T=0` / GL `camY=−1800` / `up.y=0`，`showcaseExit()` → 回到 85，0 异常；**itch 未动**（停留 v49.1.0）；回填提交 = `5f2b0fa`（`5f2b0faf67ce7cbc0a5926fb672db4a1f1e921bd`，`docs: record v49.1.1 release`）。详见 [docs/project/RELEASE_RECORD_v49.1.1.md](project/RELEASE_RECORD_v49.1.1.md) |

```powershell
# 自检（最终候选 / 已发布；仓库根 C:\DSH Game\github-publish）
node tools/build.mjs --check          # CHECK PASS（1,189,091 B / 74886648…F8EC4 / 64 模块）
node --test tools/build.test.mjs      # T1–T5 5/5
node tools/ci-smoke.mjs               # 13/13（锚点已为 v49.1.1 / 74886648…F8EC4 / 1189091）
# 自写冒烟（本地，需 Node ≥ 22 + 本机 Chrome/Edge；不在 CI）
node "C:\DSH Game\v491\qa\freelook-smoke.mjs"   # 68/68
```

### QA 覆盖要点（`v491/qa/freelook-smoke.mjs`，68 条，A–O 组）

- **A** 归一 / 夹持（`__v491` 暴露 `showcaseEnter / showcaseExit / clampTilt / tiltMax = 85`；`V491_TXT` 五条文案均有 EN 映射；`applyYaw` 任意角归一；`v491ClampTilt` 负值→0、超 85→85）。
- **B / C** 阻尼平滑与 yaw 最短角差（`setTarget` 收尾落盘；`YAW` 同步；178 → −178 走 4° 近路）。
- **D** 真实 CDP 中键拖动（水平 / 垂直按 UI px ×0.38° / ×0.22°、两轴夹住；不误触开火 / 冲刺；松开阻尼收尾落盘；拖动中 `dirty=true` 不重建；收尾 `dirty` 清、`refreshView` 已执行）。
- **E** 双击中键复位 `yaw 0° / tilt 33° / zoom 1.4×`。
- **F** 滚轮 `1.4 → 1.5 → 1.6 → 1.5` 等。
- **G** Q / E 旋转 ±110°/s、R / T 俯仰 ±42°/s；**G4 T 长按 → 85° 停、R 长按 → 0° 停**；键位占用让位（`v491KeyBusy`）。
- **H** 设置 19 行；**tilt 滑条 0–85 映射（点 50% → 42.5°、25% → 21.25°）**；**箭头 ±3° 夹住（2−3→0、85+3→85、0−3→0）**；`applyTilt(180)` 底层可用（`COS_T < 0`、`SIN_T ≈ 0`、`optVal = 0.5`）；yaw 滑条 360° 不变。
- **I** HUD 中文文本与消失。
- **J** 首用提示一次并写 **`tincan.guide.camTip = 2`**（含「中键拖动」「看板底面展示」），二次不弹。
- **K** 红线：9 / 19 / 11 / 11 / 295 / 11 / 22；`V` 仍 0↔40；EN HUD 无汉字；0 异常。
- **L** 2D / GL yaw 四象限（tilt 46）渲染无异常 + 真实拖动收尾 + **`refreshView` 行为（GL 路径 `floorCells` 引用不变——未重建 2D 缓存；2D 回退更换）**。
- **M（R3 核心）**：`setTarget('tilt', −30)` → **0**、`120` → **85**、`390` → **85**；真实中键向下拖 380 客户端 px **夹在 85°（`COS_T > 0`）**；向上拖**夹在 0°**；按 `X` 进入展示（tilt → 180、`COS_T ≈ −1`、`SIN_T ≈ 0`、**存档仍写回 50**）；**冻结对局**（`S.t` / 玩家位置 / 分数 / 波次 700 ms 不变）；**输入屏蔽**（左键 `mouse.down = false`、`Space` 不进 `keys`、`P` 暂停无效）；HUD 展示文案；`E` 旋转 yaw 仍生效；`X` 退出恢复视角（`yaw 30 / tilt 50 / zoom 1.5`）并恢复推进；`Esc` 退出不弹暂停；双击中键退出并复位（`0 / 33 / 1.4`）。
- **N** 2D / GL 扫描可玩角 `0 / 20 / 33 / 50 / 70 / 80 / 85` + showcase `180` 无异常并截图；**GL 展示 180°：`camY ≈ −1800`（板下）、`up.y ≈ 0`、`COS_T = −1`**；退出展示回到可玩带（`tilt ≈ 85`、`COS_T > 0`）；全程无页面异常。
- **O** 红线 / EN / 异常汇总（结果 `v491/qa/freelook-smoke-results.json`：`at` 2027-01-01T16:34:23.435Z、`pass 68, fail 0`）。

**测试适配**：重写 `v491/qa/freelook-smoke.mjs`（49 → 68 条，A–O 组）；旧版 49 条留档于 `v491/qa/freelook-smoke-v49.1.0.mjs`。v49 harness 副本版本锚 `v49.1.0` → `v49.1.1`（12 个 `.mjs`，备份 `v4911/qa-backup-v49.1.0/`）；`v491/release` 刷新为最终候选；模块数不变 64；qa_daily 89/89、qa_i18n 132/132 等旧断言未受 R3 影响。r1 仅 armory2 T44 失败（已修）；r2 为修复后最终候选的完整有效一轮（15 步 / 17 套件 / 1,406 条全过，见上）。

## 发布物（已回填）

| 项 | 状态 |
|---|---|
| 入口 `index.html` = `index.v49.1.1.html`（已发布） | **1,189,091 字节**，SHA-256 `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`（`<title>TINCAN · 铁罐 v49.1.1</title>`、`VER='v49.1.1'`；64 个 src 模块，scriptBytes 1,187,529 / 19,319 行；两文件逐字节相等，线上均 200 同字节同哈希） |
| 发布提交 | **`54d1e536746fa99c118b292ea941a5d7e3948c1a`**（`54d1e53`）`Release TINCAN v49.1.1: perspective first-aid (R3 camera: playable tilt 0-85 deg, X 180-deg underside showcase), layout/aim/rust-band/GL-refresh fixes, PWA v49.1.1, GitHub-only (itch stays v49.1.0)` —— **5 files changed +19,360 / −7**：`manifest.json` / `sw.js` / `package.json` / `index.v49.1.1.html`（新增）/ `dist/TINCAN-v49.1.1.zip`（新增）；**不改 `src/` 与 `index.html`**；**不更新 itch**；已 push `f490181..54d1e53 main -> main`。提交链：`f490181`（v49.1.0 补记）→ `97dd30f`（v49.1.1 实现，13 files +398/−164）→ `e342fe5`（v49.1.1 候选文档，10 files +812/−71）→ **`54d1e53`（Release）** → `5f2b0fa`（`docs: record v49.1.1 release`，回填提交）→ 补记提交（`docs: note v49.1.1 docs-backfill verification in release record`） |
| `index.v49.1.1.html` 入口副本 | **已建**，**1,189,091 字节**，SHA-256 `74886648…F8EC4`（与 `index.html` 逐字节相等；线上 200） |
| `dist/TINCAN-v49.1.1.zip`（离线包 / GitHub Release 资产） | **1,332,122 字节**，SHA-256 `B2ECF697B36DCEDD17563F92E2F92B70ED7570AD7A4BD2EB9048881A69C40023`，**16 条目** / 未压缩 **3,545,601 B**；Release digest `sha256:b2ecf697b36dcedd17563f92e2f92b70ed7570ad7a4bd2eb9048881a69c40023`（与本地一致）；下载 https://github.com/BlueSkyFpnd/TINCAN/releases/download/v49.1.1/TINCAN-v49.1.1.zip ；manifest builtAt `2027-01-01T17:03:14.227Z`（`v4911/publish/dist-manifest.json`）；线上 `dist/TINCAN-v49.1.1.zip` 200 同字节同 SHA；**无 itch html5 包**（itch 未动） |
| 根 `manifest.json` / `sw.js` / `package.json` | **已由发布提交 `54d1e53` 切到 v49.1.1**：`TINCAN 铁罐 v49.1.1`（1,156 B）/ `CACHE='tincan-v49.1.1'`、`CORE=['./index.html','./index.v49.1.1.html','./vendor/three.min.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png']`（1,063 B）/ `49.1.1`（448 B）；线上均 200 |
| GitHub Actions `smoke` / `pages build and deployment` | `smoke` run **53170322093**（headSha `54d1e536746fa99c118b292ea941a5d7e3948c1a`）completed / success；`pages build and deployment` run **53170320422** success；Pages 最新 build `status built`、commit `54d1e53`、updated_at `2027-01-01T17:05:13Z` |
| GitHub Pages 线上（curl 2027-01-02 01:05–01:06 local，经代理） | `index.html` **200 / 1,189,091 B / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`**；`index.v49.1.1.html` **200 / 同字节同哈希**；`index.v49.1.0.html` 200 / 1,180,252 B / `09CC96E8…9C8674`；`index.v48.1.0.html` 200 / 1,128,095 B / `4D47D53E…44EE`；`manifest.json` 200 / 1,156 B（「TINCAN 铁罐 v49.1.1」）；`sw.js` 200 / 1,063 B（`CACHE='tincan-v49.1.1'`、`CORE` 含 `./index.v49.1.1.html`）；`package.json` 200 / 448 B（`49.1.1`）；`dist/TINCAN-v49.1.1.zip` 200 / 1,332,122 B / `B2ECF697…0023` |
| GitHub Release `v49.1.1` | https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.1.1 —— **Latest**（非 draft / 非 prerelease），published `2027-01-01T17:06:09Z`，target `54d1e536746fa99c118b292ea941a5d7e3948c1a`；name `TINCAN v49.1.1`；说明 = 本文件（`gh` body 25,603 字符）；资产 `TINCAN-v49.1.1.zip` 1,332,122 B / digest `sha256:b2ecf697b36dcedd17563f92e2f92b70ed7570ad7a4bd2eb9048881a69c40023`；仓库描述已更新为 `TINCAN 铁罐 v49.1.1 — free-look camera (360° orbit + playable tilt 0–85°, X for 180° underside showcase), evolutions, custom challenge codes; daily 2.0, weekly, Boss Rush, endless, gamepad menus` |
| 线上真机冒烟 | `v4911/shared/live-check-v4911.mjs`（日志 `v4911/shared/live-check-result.txt`）：`?auto=1&gl=1&wave=1&seed=43&lang=en` → `mode=play`、`wave=1`、`score=0`、`ver=v49.1.1`、`lang=en`、`title="TINCAN v49.1.1"`、`renderGL=true`、`sw=true`、`tilt=33`、`yaw=0`、`__v491=true`、`tiltMax=85`、`exceptions=[]`、`consoleErrors=[]`（截图 `v4911/shared/live-v49.1.1-en.png` **822,263 B**）；`__v491.setTarget('tilt',120)` → `t=85`、`COS_T=0.087`、`SIN_T=0.996`、`damp=false`、`showcase=false`，0 异常；`__v491.showcaseEnter()` → `true`，收尾 `t=180`、`COS_T=−1`、`SIN_T=0`、`showcase=true`、GL `camera.y=−1800`、`up.y=0`；`showcaseExit()` → `true`，回到 `t=85`、`COS_T=0.087`、`showcase=false`、`damp=false`，0 异常（截图 `v4911/shared/live-v49.1.1-showcase180.png` **809,077 B**） |
| itch.io | **不更新**（自 v49.1.1 起 itch 同步暂停；itch 停留 v49.1.0，见 [docs/ITCH_PAGE.md](ITCH_PAGE.md) §24） |
| 发布记录 `docs/project/RELEASE_RECORD_v49.1.1.md` | 已建并完成发布后回填（候选态 → 已发布）；回填提交 `5f2b0fa`（`5f2b0faf67ce7cbc0a5926fb672db4a1f1e921bd`，`docs: record v49.1.1 release`）已推送，补记提交 `docs: note v49.1.1 docs-backfill verification in release record` |

## 已知限制（摘要；详见 [KNOWN_LIMITATIONS_v49.1.1.md](KNOWN_LIMITATIONS_v49.1.1.md)）

- **不再有 360° 俯仰 / 270–360° 倒挂区**：可玩俯仰只到 **85°**（`V491_TILT_MAX=85`）；85–90° 之间不可停；90° 仅在进出 180° 展示的阻尼过渡中经过（±2.9° 内 `cos` 夹 ±0.05 为近似）；180° 展示为**固定角度**（展示中垂直拖动 / R·T 无效），不能停在 135° / 225° 等其它底面角。
- **看板底面展示仅键鼠**：`X` 进入、`X` / `Esc` / 双击中键退出；**手柄、触屏无绑定**（v49.2 计划手柄相机绑定）；`X` 若被 `OPT.keys` 占用则让位；暂停中 / 教程 / 挑战码浮层 / 面板打开 / demo 不触发；展示中**不可操作玩法、不记成绩、无暂停菜单**；展示期间 `OPT.tilt` 内存为 180、落盘写回进入前可玩俯仰。
- **旧档**：v49.1.0 存档 `tilt > 85`（287 / 292 / 180 等）读档夹到 **85°**（双击中键复位 33°）。
- **随机流泄漏（`grnd()` 共享流）仍未修**（v49.2 计划修）；**GL 且拖过相机收尾**后随机数消耗与 v49.1.0 不同（`refreshView` 不再重建 2D 缓存）；「不动相机」路径与 v49.1.0 逐字节一致（`qa_v47_integration` 1.3–1.5 Heat 0 === v46.0.0 须仍通过）。
- **2D 回退**：只允许 0–85° 可玩 + 180° 展示；底面仍为风格化近似（无物理精确底面遮挡 / 背面剔除）。
- **性能**：v49.1.1 未重采样 60 s perf，沿用 v49.1.0 官方两轮（默认俯仰 33°、不进行相机交互）；85°、180° 展示、进出过渡、持续相机交互的性能未单独测量。
- 其它沿用 v49.1.0 / v49.0.0 / v48.1.0：手柄无相机绑定、主题 6「霜港」占位、进化无独立图鉴、含军械库卡配方受持有门控、自定义码无后端排行榜 / 不防伪、custom 不写续玩 / 战绩 / 成就 / 徽章、平衡未真人校准等。

## 升级与回退

- **玩家（GitHub Pages，2027-01-02 起）**：刷新页面即可；PWA 首次刷新会在后台把 Service Worker 切到 `tincan-v49.1.1`（发布提交切换后），必要时再刷新一次。旧存档自动继承：`tincan.guide.camTip` 为 1 的老玩家会再看到一次更新后的首用提示；`tincan.opt.tilt` 旧值 0..55 原值有效，v49.1.0 存档中 >85° 的 tilt 读档夹到 85°（不崩）。
- **玩家（离线）**：下载 `dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）或 GitHub Release `v49.1.1` 资产解压覆盖；旧存档自动继承。
- **itch**：**不更新**；itch 页面 / 包 / 描述 / 安装说明 / Devlog / 截图保持 v49.1.0 状态（v49.1.0 为 itch 上最后一个同步版本）。
- **回退到 v49.1.0**：用 `index.v49.1.0.html`（**1,180,252 字节** / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`，保留）、`dist/TINCAN-v49.1.0.zip`（1,317,599 字节 / `18FEA621EE2FAD4E11372FCF216F7944D3B961B75D0040387CA9BEC2BB591007`）或 GitHub Release `v49.1.0`；仓库 / Pages 步骤、PWA 缓存与存档注意点见 [ROLLBACK_v49.1.1.md](ROLLBACK_v49.1.1.md)。
- 变更明细见 [CHANGELOG_v49.1.1.md](CHANGELOG_v49.1.1.md)；玩法说明见 [GAMEPLAY_zh.md](GAMEPLAY_zh.md) 末尾「v49.1.1 新增：视角止血——R3 相机语义」小节；工程说明见 [ENGINEERING_zh.md](ENGINEERING_zh.md) §6.7。
