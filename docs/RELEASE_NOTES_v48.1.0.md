# TINCAN v48.1.0 发布说明

> 发布日期：2027-01-01 · 类型：体验收口包（手柄全菜单焦点 + 成绩分享卡 + 解锁进度与首用引导 + 平衡测量 + 工程/开源收口）
> 状态：**已发布（2027-01-01）** —— 发布提交 `27e17d1`（`27e17d18798b34025449b295c8a84bae8c2e3a3b`）已 push；GitHub Release `v48.1.0`、GitHub Pages 与 itch 均已上线；Actions `53134158660` success、Pages `built@27e17d1`。本文线上数据已回填，完整记录见 `docs/project/RELEASE_RECORD_v48.1.0.md`。
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan
> 基线：v48.0.0（`5720e72`，v48.0.0 发布提交 `6a5d02e`；入口 `index.v48.0.0.html` 1,076,294 字节 / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`）；本版入口 `index.html` ＝ `index.v48.1.0.html` ＝ **1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，**61 个 src 模块**，scriptBytes 1,126,533（18,238 行）；`<title>TINCAN · 铁罐 v48.1.0</title>`、`VER='v48.1.0'`。

## 这一版带来什么

v48.0.0 把每日挑战 2.0 与模式层（周常 / Boss Rush / 无尽 / 11 条词缀）落地之后，v48.1.0 是一次**体验收口包**：不改任何玩法数值、不加新内容，只把玩家在 v47.2 之后一直缺的几件「顺手」补齐，并把工程侧收进仓库。三条开发线（pad / ux / tools）并行实现，另有一条只测不改的平衡测量线，由 Lead 合并后统一验证（新 QA 112 + 58 条与既有回归全部通过）。

- **A · 手柄全菜单焦点**（`src/js/57-v481-gamepad.js`，437 行）：焦点引擎覆盖 **8 个上下文**——标题 / 模式面板 / 成就·军械库·战绩面板 / 选卡 / 整备 / 结算 / 暂停与设置 / 改装车间。D-pad 四向边沿或左摇杆移动焦点，A 激活，B / Back 返回或关闭，Start 沿用旧语义；焦点环（圆角描边 + 外发光 + 左上小三角）加底部提示「A 选择 · B 返回 · 方向键移动」。对局内（play）仍是 v47.2 的旧逻辑，一字未动。
- **B · 成绩分享卡**（`src/js/58-v481-share.js`，656 行）：结算屏右上角新增「成绩卡」chip（鼠标点击或手柄 A），本机生成 **1200×630 PNG** 并下载 `tincan-<mode>-<date>-<score>.png`；六种结算态（普通 / 每日 / 每日回放 / 周常 / Boss Rush / 无尽）各有明细，中英按 `LANG`，系统字体、无外部资源、无网络请求，**不改 `S.mode` / 分数 / 存档**。
- **C · 解锁进度、玩法说明与首用引导**：模式面板底部新增两块文字——解锁进度（只列未解锁项，全解锁显示「全部模式已解锁」）与玩法一句话；首次进标题 ≥0.6 s 弹一次引导 toast（写新键 `tincan.guide={v:1,modesTip:1}`，只出现一次）。
- **D · 平衡测量（只量未改数值）**：内置 `?demo=1` bot 打 Boss Rush 32 局 0 通关；强化 AIM 对照 bot 32 局 4 通关（全部在简单难度，S×2 / A×2），普通 0/16、困难 0/8。结论：**维持** S≤180 s / A≤300 s / B≤450 s 与时间奖励 `max(0, 1200−4×round(T))` 现阈值；无尽深潜倍率 21/21 与实现一致、w=120 快进无异常；周常 105 个 ISO 周无禁配、48 种组合。**v48.1 未改任何平衡数值**，真人校准仍待玩家试玩反馈。
- **E · 工程与开源收口**：`tools/qa/qa-daily2.mjs`（12 组 112 条）与 `tools/qa/qa-modes.mjs`（12 组 122 条）入仓并配 `tools/qa/README.md`；新增 `package.json`（`private`、MIT、`build`/`check`/`test`/`qa` 四个零依赖脚本）与 `CONTRIBUTING.md`（142 行）；文档「104 周」口径修正为 **105 个 ISO 周**（6 文件 7 行，词缀最少出现 16→17 次）；`docs/ENGINEERING_zh.md` 新增 §6.4「仓库内 QA（tools/qa）」。

| 项 | v48.0.0 | v48.1.0 |
|---|---|---|
| 入口字节数 | 1,076,294 | **1,128,095** |
| src 模块数 | 59 | **61** |
| scriptBytes | 1,074,732 | **1,126,533** |
| 模块总行数 | 17,136 | **18,238** |
| 成就 / 设置行 / 可重绑定动作 | 11 / 19 / 9 | 11 / 19 / 9（不变） |
| 军械库 | 11 件 / 295 徽章 | 11 件 / 295 徽章（不变） |
| 新增 localStorage 键 | `tincan.daily2` / `tincan.weekly` / `tincan.rush` / `tincan.endless` | 仅 `tincan.guide`（一次性引导标记） |
| 平衡数值 | v48 口径 | **零改动** |

本版**未做**：任何玩法数值 / 阈值 / 公式调整；新成就、新设置行、新按键动作、新主题（`59-v48-themes.js` 仍为占位，v49 主题 6「霜港」）；周榜 / 联网 / 云同步 / 后端；手柄对教程与引导遮罩、`keysPanel` 改键、挑战码 HTML 输入浮层的操作；成绩卡的 Web Share / 剪贴板贴图；真人平衡校准。

### 1. 手柄全菜单焦点（`src/js/57-v481-gamepad.js`，437 行）

- **引擎**：`v481PadCtx()` 判定当前上下文 `''`（对局 / 教程 / 挑战码输入）`title` `modes` `panel` `cards` `between` `over` `pause` `garage`；`v481FocusList(ctx)` 给出该屏全部可聚焦项 `{id, rect, act, lr?, back?}`（第 1 项 = 默认焦点）；`v481PadPick()` 按「同行 / 同列优先 + 欧氏距离」找同方向最近项。每个 `act()` 调的都是既有点击处理器（`clickTitle` / `v48ClickModal` / `clickV46Panel` / `clickCard` / `clickBetween` / `clickOver` / `clickPause` / `clickGarage`），不复制业务分支。
- **导航**：D-pad 四向边沿（`PAD.edges`）优先；左摇杆在 `PAD.mx/my ≥ 0.55` 时：新方向立即 1 步 → 250 ms 首延迟 → 每 130 ms 连发，斜向只取主轴，**按 60 fps 帧步进（16.67 ms/tick）计时**；每次 tick 至多移动一步。`lr` 项（起点、HEAT、镜头外的手动项、跳波数字、设置行、选卡 `card0..N` 之间的左右）在左右方向优先走 `lr`。
- **A / B / Back / Start**：A 激活当前项；B 在 `modes` 关面板、`panel` 关面板、`pause` 走 `back` 项（继续 / 返回）、`title` 焦点非默认时回默认 `wave`、`garage` 走 `back`；Back 键在 `modes` / `panel` 同 B，其余（title / cards / between / over / pause / garage）复刻旧 View 切换（`OPT.yaw` 0↔40）；Start 沿用旧语义（`paused && settingsFromMenu` 退出设置；`play / cards / between` 切换暂停并 `S.jumpSel=S.wave`）。`v481PadTick()` 返回 `true` = 本帧已消费，旧 `E.start/E.back/E.a/标题 D-pad` 不再执行；返回 `false` = 沿用旧逻辑（无手柄 / 对局内 / 教程）。
- **焦点环**：仅 `v481PadFocusOn && (PAD.connected || 强制)` 时绘制——圆角描边 + 外发光 + 左上小三角，并在底部画提示 pill（中 `A 选择 · B 返回 · 方向键移动` / EN `A Select · B Back · D-pad Move`）；不写 `flashA`、不画全屏闪。`52-main-draw.js` 在 title / garage / 通用分支各调 1 行。
- **各屏焦点清单**：

| 上下文 | 默认焦点 | 可聚焦项 |
|---|---|---|
| `title` | `wave`（选择起点） | `wave`（左右改 `S.sel`、A = `initAudio(); startGame(WAVES_TO[S.sel])`，与 v47.2 逐字节 / 语义一致）· `modeChip` · `heat`（左右走原 `v47ClickHeatChip`：解锁 ±1 / 边界保存 / 未解锁 toast）· `cam0..3`（1.0× / 1.2× / 1.4× / 1.7×）· `view`（俯视 / 等距）· `resume`（若有）· `start` · `daily` · `garage` · `opt` · `ach` · `hist` |
| `modes` | `mode:daily` | `mode:daily / weekly / rush / endless / code`（5 行，锁定行 A 仍 toast 条件原文并停留）· `close` |
| `panel` | 当前 tab 或 `close` | `ach`：三个 tab（左右切换；当前 tab 排第 1）+ `daily` tab 的 `dailyCopy` / `dailyCode` + `armory` tab 的 `arm:<id>` 11 格 + `close`；`hist`：仅 `close` |
| `cards` | `card0` | `card0..n-1` · `lock0..n-1`（锁定 pin，按入场动画位移补偿后走 `clickCard`）· `reroll`（换一批） |
| `between` | 带 `main` 的按钮（通常 `b:next`）；事件 offer 时为首个可用事件按钮 | `b:next / b:opt / b:home` · `e:evt*`（take / skip；分数不足 take 禁用 → 默认 skip，此时不出现 `b:next`）· `w<n>` 波次芯片（非每日 / 仅标准局） |
| `over` | `reset` | 普通：`reset` / `home`；每日、每日回放、周常：`reset` / `copy` / `home`；Boss Rush、无尽：`reset` / `copy`（无 `home`，未绘制）；**六态均追加 `card`（成绩卡 chip，A = `v481CardClick` 保存，不离开结算）** |
| `pause` | 第一个 act（继续 / 设置返回） | `act:resume / retry / home / back / replay`（`resume` / `back` 标 `back:true`）· 普通局跳波 `j:d2 / d1 / num / u1 / u2 / go`（`j:num` 左右改 `S.jumpSel`）· 19 行设置 `row:<id>`（slider 左右 `optSet(id,±1)`、A = `+1` 步；toggle / cycle 左右与 A 均 `optSet(id,1)`；action 行 `keys` 的 A 打开 `keysPanel`） |
| `garage` | `go` | `go` · `gtab:<slot>` · `gcell:<i>` · `gsw:<i>`（showCol 时）· `back`（B 也回标题） |

- **不覆盖（沿用原输入方式）**：`tutorialStep >= 0` 与 `TUT.active`（教程 / 引导遮罩期间 `v481PadCtx()` 返回 `''`，选择 / 选卡仍由鼠标 / 触屏）；`keysPanel` 改键子面板（由 `08-input.js` 在 `v481PadTick` 之前先处理，Start / Back 关闭，子面板内 A 无动作，手柄不改键）；挑战码输入浮层（`v48CodeInputOpen` 为真时 `v481PadTick()` 返回 `true` 吞掉手柄输入，文本输入仍需键盘 / 触屏）。
- **接线**：`08-input.js` 的 `pollGamepad()` 在 `keysPanel` 分支之后调用 `v481PadTick()`（1 行）；把 `pointerdown` 里 `S.mode==='over'` 的整段分派抽成顶层 `clickOver(p)`（首行 `if(S.mode!=='over') return;`），`pointerdown` 与手柄 A 共用同一函数，并挂到 `window.__v46.clickOver`。`08-input.js` 由 411 → 416 行，`52-main-draw.js` 由 203 → 206 行。

### 2. 成绩分享卡（`src/js/58-v481-share.js`，656 行）

- **入口**：所有结算屏右上角新增「成绩卡」chip，`v481CardRect()` = `{x: W-120, y: 12, w: 108, h: 28}`（`!touchMode` 时 hover 高亮；中 `成绩卡` / EN `Score Card`）。鼠标点击走 `08-input.js` `clickOver()` 的首行 `v481CardClick(p)`；手柄在 `over` 上下文追加焦点 id `card` 由 A 触发。`52-main-draw.js` 在 `if(S.mode==='over') drawOver();` 之后调 1 行 `v481DrawOverCardBtn()`。
- **生成**：`v481SaveShareCard()` → `v481RunSummary()`（当前结算态摘要）→ `v481BuildShareCard()` 在离屏 canvas 上画 **1200×630** → `toDataURL('image/png')` → 隐藏 `<a download>` 点击下载 → toast。文件名 `tincan-<mode>-<date>-<score>.png`，`<mode>` ∈ `normal / daily / replay / weekly / bossrush / endless`（回放为 `replay`），`<date>` 为 `YYYYMMDD`，`<score>` 为原始分数；成功 toast「成绩卡已保存」/ EN `Score card saved`，失败 toast「成绩卡生成失败，请截屏保存」/ EN `Could not build the score card — take a screenshot instead`（不抛错）。
- **六种结算态摘要**（`v481RunSummary()` → `{mode, modeTag, title, subtitle, scoreText, lines[], fileTag, dateStr, dateDisp, scoreVal}`）：

| mode | 模式标签 | 副标题 | 明细行（`lines`，≤5 行） |
|---|---|---|---|
| `normal` | 普通 | 最高 {best} · 撑到第 {wave} 波 | 到达 第 {wave} 波 · 击杀 {kills} · 难度 {diff} · H{heat} · 最高分 {best}（Heat>0 取 `ASC.best[heat]`） |
| `daily` | 每日挑战 | 今日最佳 {best} · 词缀 {affix} | 到达 第 {wave} 波 · 今日最佳 {best} · 近 7 日最佳 {best} · 词缀 {affix} · 挑战码 {code} |
| `replay` | 每日回放 | 每日回放 · 本机该日最佳 {best} | 到达 第 {wave} 波 · 该日回放最佳 {best} · 词缀 {affix} · 挑战码 {code} · 日期 {date} |
| `weekly` | 周常挑战 | 周常 {wk} · 词缀 {a} + {b} | 到达 第 {wave} 波 · 词缀 {a} + {b} · 本周最佳 {best} · 近 7 周最佳 {best} |
| `bossrush` | Boss Rush | 评级 {rank} · 用时 {t} · 到达 {st}/5 | 评级 {rank} · 用时 {t} · 到达 {st}/5 · 最佳 {bs}（{br}）· 难度 {diff}（未通关时 rank 为 `—`） |
| `endless` | 无尽模式 | 无尽 · 到达第 {wave} 波（通关加「· 通关」） | 到达 第 {wave} 波 · 击杀 {kills} · 本档最佳 第 {bw} 波 / {bs} 分 · 难度 {diff} · H{heat} |

- **版式**：深底 `#0a0c10` 系渐变 + 斜纹 / 金色边框 / 四角标 + 矢量铁罐插画（无外部图片）+ 金色 `TINCAN` + `铁罐`（EN：`TIN CAN`）+ 模式胶囊 + 日期 + 副标题 + 大号分数（金色渐变 / 柔光，`scoreText` 用 `v48FmtScore` 简写 ≥100000）+ 逐行明细 + 页脚「贴到 itch 评论区晒成绩 · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN」（EN：`Share your score in the itch comments · …`）。每处文本 `measureText` 自动缩字号 / 省略号截断，不溢出。文案中英按 `LANG`（`V481_TXT` + `EN_V481` 47 条整串），系统字体 `'Segoe UI','Microsoft YaHei','PingFang SC','Noto Sans CJK SC',Arial`。
- **无副作用**：不改 `S.mode` / 分数 / 波次 / 击杀 / 存档；不写 `flashA`；不新增外部资源或网络请求；`<a download>` 被宿主 WebView / iframe 拦截或 `toDataURL` 失败时静默降级为失败 toast。

### 3. 解锁进度、玩法一句话与首用引导

- **模式面板底部两行**（`56-v48-modes.js` 的 `v48DrawModal` 在 5 行 rows 之后调 1 行 `v481DrawModesFooter(L)`；绘制实现 `v481DrawModesFooter` / `v481ModesFooterLines` 在 58）：
  - ① 解锁进度：`v481ModeProgress()` 读成就 `daily_done` / `boss_first` / `wave_20`，**只列未解锁项**——`解锁进度 · 周常 0/1（完成一次每日） · Boss Rush 0/1（击败任意 BOSS） · 无尽 最佳 第 N/20 波`；全部解锁时显示 `全部模式已解锁`。`bestWave` 取 `tincan.history` 最大 wave、局内 `S.wave`（非 title / garage）、`tincan.endless` 各档最大 wave 三者最大值（`wave_20` 已解锁时至少 20）。
  - ② 玩法一句话：`每日=今日词缀+挑战码 · 周常=每周两词缀 · Boss Rush=5 连战评级 · 无尽=50 波后深潜`（EN 整套）。
  - 低饱和 `rgba(150,158,168,0.85)`、12 px / 11 px、`cnFit` 限宽 `L.pw-48`；640×360 / 844×390 / 2560×1600 实测不溢出、不压 5 行 rows；极小可用高度（<24 px）时置 `v46PanelOverflow` 不绘制。未改 5 行 row 的任何文案 / 坐标 / 点击。
- **首用引导**：`v481GuideTick()` 由 `52-main-draw.js` 的 `draw()` 每帧调用（1 行）。条件：`S.mode==='title'` 且 `!v46Panel && !v48Modal && !paused && tutorialStep<0 && S.t>0.6` 且 `tincan.guide.modesTip` 未置位 → `v46Toast('新内容：左下「模式」或按 M → 每日挑战 · 周常 · Boss Rush · 无尽')`（EN `New: bottom-left "Modes" or press M → Daily Challenge · Weekly · Boss Rush · Endless`）并写 `tincan.guide = {v:1, modesTip:1}`（`load` / `store`，try/catch 静默）。只出现一次；清站点数据 / 换浏览器会再提示一次（预期）。
- **测试钩子**：`window.__v481 = {summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`（`guide()` 返回 `tincan.guide` 原始串）；`window.__v46.padNav() → {ctx, id, ids, on, rect}`、`padFocusSet(id)`、`padReset()`、`padFocusState()`、`clickOver(p)`。

### 4. 平衡测量（`v481/balance/REPORT.md`，只量未改数值）

- **被测**：v48.0.0 发布候选 `index.html`（1,076,294 B / `5B3E3754…C9486`；56 号模块与 `github-publish/src/js/56-v48-modes.js` 同哈希）。v48.1 未改任何数值 / 阈值 / 公式，测量结论对 v48.1.0 同样成立。
- **Boss Rush**：内置 `?demo=1` bot 32 局（简单 8 / 普通 16 / 困难 8）**0 通关**（最多 3/5 关；0 timeout / 0 异常 / 0 NaN）。强化对照 bot AIM（页面注入输入、非内置）32 局 **4 通关，全部在简单难度（4/8）**，用时 144.48 / 178.48 / 189.02 / 209.12 s（中位 183.75、均值 180.28）→ 评级 **S×2、A×2**；普通 0/16、困难 0/8。AIM 明显强于内置 demo AI、仍弱于熟练人类。
- **阈值结论**：**维持** S≤180 s / A≤300 s / B≤450 s 与通关时间奖励 `max(0, 1200−4×round(T))`。依据：不存在「还行的 bot 轻松 S」（AIM 简单难度中位 183.75 s 恰在 S 线外 3.75 s）；A≤300 对 4 个通关样本余量 ≥90.9 s；B/C 档无任何 bot 样本；普通 / 困难瓶颈是生存而非时间。
- **无尽深潜**：w = 50 / 51 / 60 / 100 / 120 / 150 / 200 的 hp / spd / rate 实际倍率与 `__v48.endlessMods(w)` **21/21 项一致**；w=120 快进：demo bot 17.4 s 被杀（0 NaN / 0 异常），120 s 无敌 soak 推进到 wave 121（0 NaN / 0 异常 / 0 卡死）。曲线温和（hp 封顶 ×2.3966、spd ×1.1610、rate ×0.85、cntAdd +4）。
- **周常词缀**：105 个 ISO 周（2026-W01…2027-W52）无禁配、无相邻同组合、同周不重复；11 条词缀各出现 17–23 次（共 210 位，均值 19.09）；无序组合 48 种（理论上限 53）；当周（2026-W53）为 `no_dash + no_boss_tide`。
- **边界**：无人类实战样本；B/C 档、Heat、高波配装的无尽压力、周常强弱均未验证；AIM bot 结果对 seed 敏感（诊断批次普通 1/8 通关、最终批次 0/16）。**真人校准仍待玩家试玩反馈**，本版不建议也不执行任何数值改动。

### 5. 工程与开源收口（`a16dc62` 合并）

- **仓库内 QA**：`tools/qa/qa-daily2.mjs`（12 组 112 条断言）与 `tools/qa/qa-modes.mjs`（12 组 122 条），零 npm 依赖（Node ≥ 22 + 本机 Chrome/Edge），**默认对仓库根 `index.html`** 运行，结果 JSON 与截图默认写系统临时目录（`<os.tmpdir()>/tincan-qa/daily2|modes/`）；`tools/qa/README.md` 说明参数（`--out` / `--no-shots` / `--baseline` / `--root` / `--help`）与「怎么加断言」。断言、阈值、文案与工作区原版一致，仅路径 / 输出参数化。
- **`package.json`**（新建，13 行）：`name:"tincan"`、`private:true`、`license:"MIT"`、无依赖；`scripts`：`build` = `node tools/build.mjs`、`check` = `node tools/build.mjs --check`、`test` = `node --test tools/build.test.mjs`、`qa` = 依次跑两条 QA。`version` 为元数据（仍 `48.0.0`，构建 / 测试不读取；发版时与 `src/manifest.json` 同步）。
- **`CONTRIBUTING.md`**（142 行）：项目结构、本地运行、改代码流程、bump 清单、常见改动 → 模块、QA 断言维护原则、Issue / PR 模板与 CI、MIT 与素材、AI 辅助披露。
- **文档口径修正**：周常抽样范围「104 周」→ **105 个 ISO 周（2026-W01…2027-W52）**，涉及 6 个文件 7 行（`README.md`、`README.en.md`、`docs/CHANGELOG_v48.0.0.md`、`docs/ENGINEERING_zh.md`、`docs/GAMEPLAY_zh.md`、`docs/KNOWN_LIMITATIONS_v48.0.0.md`、`docs/RELEASE_NOTES_v48.0.0.md` 中的相应行），同批把「最少 16 次」改为实测的 **17 次**（105 周 × 2 词缀 = 210 位，min 17 / max 23）；`docs/ENGINEERING_zh.md` 新增 §6.4「仓库内 QA（tools/qa）」。
- **`npm run qa` 实测**（tools 线、v48.1 D0 构建）：`SUMMARY: pass=112 fail=0` + `SUMMARY: pass=122 fail=0`；最终候选上同样 **112/112 / 122/122**。

### 6. 兼容、存档与无障碍

- **不变项**：`OPT.keys` 9 动作、设置 19 行、成就 11 条、军械库 11 件 295 徽章；纯玩法逻辑（`src/js/00–56`）除 3 处接线（08 / 52 / 56 各 1–2 行）外未改；普通 Heat 0 局与 v48.0.0 行为一致（integration 1.3–1.5 对 v46.0.0 基线逐字节 ===）。
- **新增 localStorage 键**：仅 `tincan.guide`（`{v:1, modesTip:1}`，一次性引导标记；写失败静默）。`tincan.run / opt / ach / meta / asc / daily / daily2 / weekly / rush / endless / history / lang` 格式均未改。
- **旧版读新档**：v48.0.0 忽略 `tincan.guide`（无副作用）；其它键与格式不变。
- **i18n**：v48.1 新文案中英整串（`EN_V481P` 1 条、`EN_V481` 47 条），`tr()` 整串查表；EN 下成绩卡 / 结算 chip / 模式面板底部 / 引导 toast 均无汉字。
- **PWA**：发布时由发布方把根 `manifest.json`（name）与 `sw.js`（`CACHE='tincan-v48.1.0'`、`CORE` 含 `./index.v48.1.0.html`）更新为 v48.1.0，旧缓存 `tincan-v48.0.0` 在 activate 时清除；发布提交 `27e17d1` 已把根 `manifest.json` / `sw.js` 更新为 v48.1.0。
- **回退**：回退到 v48.0.0 见 [ROLLBACK_v48.1.0.md](ROLLBACK_v48.1.0.md)。

## 验证数据

对最终候选 `1,128,095 B / 4D47D53E…44EE`（`v481/release/index.html`，与 `github-publish/index.html` 相同字节；Lead r4 / r5 日志在 `v481/logs-r4/`、`v481/logs-r5/`）：

| 验证 | 结果 |
|---|---|
| `node tools/build.mjs --check` | **PASS**（`CHECK PASS`） |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `v481/eng/verify-v481.mjs` | **ALL PASS**：qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13** |
| `qa_v47_integration` | **64/64**（含 1.3–1.5 普通 Heat 0 对 v46.0.0 基线逐字节 ===） |
| `qa_v471_extra` | **26/26**（r4 的 1 项候选身份失配已在 r5 重跑转绿） |
| `qa_v48_daily2`（`tools/qa/qa-daily2.mjs` 同源） | **112/112** |
| `qa_v48_modes`（`tools/qa/qa-modes.mjs` 同源） | **122/122** |
| `test-pad`（手柄 + 按键重绑定，零适配） | **98/98** |
| `test-access`（色弱 + 减少闪屏） | **47/47**（S5 模块数 59→61 适配） |
| `test-boss3` | **94/94** |
| `test-elite` | **58/58** |
| `test-armory2` | **99/99**（r4 的 S2 候选快照失配已在 r5 重跑转绿） |
| **新** `test-pad481`（手柄菜单焦点） | **112/112**（`v481/logs-r4/qa481pad.log`：`pass=112 fail=0`） |
| **新** `test-ux481`（成绩卡 / 进度 / 引导） | **58/58**（`v481/logs-r4/qa481ux.log`：`pass=58 fail=0`） |
| 性能 60 s live | 两轮背靠背：avgFps **234.37 / 235.53**、frame dt p50/p95/p99 4.2/4.3/4.3 ms（与基线一致）、p99.9 **50.0 / 41.7 ms**、max 166.7 / 170.7 ms、work mean 1.83 / 1.53 ms、heap max 29.39 / 28.77 MB、pageErrors **0 / 0**（基线 v48.0.0：236.22 / 37.4 / 187.5 / 1.82 / 29.29 / 0）→ **与 v48.0.0 持平、无可见回归**；见 [docs/perf/PERF_SUMMARY_v48.1.0.md](perf/PERF_SUMMARY_v48.1.0.md) |

- **测试适配（只改 harness 副本，未为过测改游戏行为）**：
  - `qa_daily` T7：普通结算屏绘制文本集合允许新增「成绩卡」chip 的文本 `V481_OVER_EXTRA = ['成绩卡']`，其余仍与 v46.0.0 基线逐项一致；
  - `qa-merged` access S5：模块数 59 → **61**；
  - `qa481ux` G1：版本断言 → `v48.1.0`；
  - `qa481pad` over 焦点 ids 追加 `card`，并新增 F3b（成绩卡 chip 在 `over` 上下文中 A 触发保存且不离开结算）；
  - `qa-merged` / `qa-run` / `qa-new` 系列：路径与版本锚点 → `v48.1.0` / `1,128,095` / `4D47D53E…44EE`。
- **真实产品缺陷 0**：r4 的 2 项失败（`armory2` S2、`extra` A1）均为测试副本对 `release/src/snapshot.json` 的过期身份断言，r5 以最终候选快照重跑后转绿（99/99、26/26）。

## 发布物

- `index.html` = `index.v48.1.0.html`：**1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`（单文件、离线、无新外部资源；`<title>TINCAN · 铁罐 v48.1.0</title>`，`VER='v48.1.0'`；61 个 src 模块，scriptBytes 1,126,533）。
- 发布提交：**`27e17d1`**（`27e17d18798b34025449b295c8a84bae8c2e3a3b`，`Release TINCAN v48.1.0: full gamepad menu focus, shareable score cards, unlock progress and first-use guide, in-repo QA + CONTRIBUTING`，5 files changed，+18,279/−7；内容链：`4932e83` 编号让位 → `b7f8efb` pad → `69fba5b` ux → `3b4cfcc` / `961c2a1` / `b7edfcb` tools → `8af0f18` merge pad → `9b61d4c` merge ux → `a16dc62` merge tools → `947ea3b` bump v48.1.0 + ci-smoke 锚点 → `3b0dd52` 成绩卡 chip 纳入手柄焦点 → `4a56df1` docs → `27e17d1` Release）。
- `dist/TINCAN-v48.1.0.zip`（离线包 / Release 资产）：**1,215,716 字节**，SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`（17 条目，未压缩 3,220,266 B）；GitHub Release `v48.1.0` 资产 digest `sha256:5d177fb52216413e0273cd62bd8a8e9b6c67ca96874319ebb50e0338156b508c` 与本地一致（说明 = 本文件，18,342 字符）。
- `tincan-html5-v48.1.0.zip`（itch 页内试玩包）：**1,143,697 字节**，SHA-256 `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`（11 条目，未压缩 3,071,081 B），已勾「该文件将在浏览器中运行」；itch 描述 v7（30,875 字符）、安装说明 v48.1.0、新增 5 张 v48.1 截图、Devlog `https://cest.itch.io/tincan/devlog/1950436/tincan-v4810-is-out-full-gamepad-menus-shareable-score-cards-and-unlock-progress` 均已发布于 itch。
- PWA：`manifest.json` name「TINCAN 铁罐 v48.1.0」、`sw.js` `CACHE='tincan-v48.1.0'` / `CORE` 含 `./index.v48.1.0.html`、`package.json.version` `48.1.0` 已随发布提交更新；GitHub Actions run `53134158660` success、Pages `built@27e17d1`；线上真机冒烟 `ver=v48.1.0` / `renderGL=true` / `sw=true` / 0 异常（`v481/shared/live-v48.1-en.png` 821,479 B）；详见 `docs/project/RELEASE_RECORD_v48.1.0.md`。
- 保留 v48.0.0 的 `index.v48.0.0.html`（1,076,294 字节 / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`）、`dist/TINCAN-v48.0.0.zip`（1,167,399 字节 / `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`）与 GitHub Release `v48.0.0`；更早版本资产不动。

## 已知限制

- **手柄**：不覆盖教程 / 引导遮罩、`keysPanel` 改键子面板、挑战码 HTML 输入浮层（仍需鼠标 / 触屏 / 键盘输入文本）；左摇杆连发按 60 fps 帧步进计时（高刷屏首延迟略短、低帧率略长，D-pad 不受影响）；640×360 下底部焦点提示 pill 与结算屏底部提示行 / 暂停面板底缘可能轻微重叠（半透明深底、文字可读、不阻挡操作）；焦点不随鼠标点击清除；`B` 在选卡 / 整备 / 结算无动作，`Back` 在这些屏仍是旧 View 切换；无实体手柄实测（沿用 `simPad` 注入）。
- **成绩卡**：系统字体（无字体嵌入；其它 OS 退到各自 sans-serif，版式自适应不溢出但字形略有差异）；`<a download>` 被拦截 / `toDataURL` 失败时降级为失败 toast，不做 Web Share / 剪贴板贴图；仅本机生成、无网络；摘要中的「今日最佳 / 本周最佳 / 本档最佳」取当前存档口径而非本次运行；卡片不单独绘制 title 字样；`scoreText` 在 ≥100000 时用 `v48FmtScore` 简写（文件名仍用原始分数）。
- **解锁进度与引导**：`tincan.guide` 仅作一次性引导标记（清站点数据 / 换浏览器 / 换 origin 会再提示一次）；`bestWave` 是稳健口径（history 最多 10 条 + 局内 + endless 各档取最大），不是独立的全历史最高波次统计；模式面板底部在极小视口（可用高度 <24 px）不绘制并置 `v46PanelOverflow`。
- **平衡**：未做人类校准；bot 通关率 / 时间只作对照（AIM bot 非内置、对 seed 敏感；B/C 档无样本）；v48.1 **未改任何数值**，阈值与时间奖励公式维持 v48 口径。
- **工程**：`tools/qa` 仍需本机 Windows + Chrome / Edge + Node ≥ 22，不进 CI（CI 仍 `build --check` + `build.test` + `ci-smoke`）；`qa-modes` 的 12.4–12.7 依赖仓库内 `index.v47.2.0.html`；`package.json.version` 为元数据（发布提交已改 `48.1.0`）。
- **继承边界**：主题 6「霜港」（`59-v48-themes.js` 占位，v49 计划）、周榜 / 联网 / 云同步、挑战码不防作弊、回放不写每日记录、周常 / Boss Rush 不发 BOSS 与波次徽章、无尽续玩口径、多标签页读改写覆盖、英文 UI 未经母语审校等 v48.0.0 边界全部继承，完整清单见 [KNOWN_LIMITATIONS_v48.1.0.md](KNOWN_LIMITATIONS_v48.1.0.md) 与其引用的 `KNOWN_LIMITATIONS_v48.0.0.md`。

## 升级与回退

- **玩家（在线）**：刷新页面即可；发布后 PWA 首次刷新会在后台把 Service Worker 切到 `tincan-v48.1.0`，必要时再刷新一次。旧存档自动继承，新键 `tincan.guide` 缺省即未提示。
- **玩家（离线）**：发布后重新下载 `dist/TINCAN-v48.1.0.zip` 解压覆盖（或 GitHub Release `v48.1.0` 资产）；旧存档自动继承。
- **回退到 v48.0.0**：用 `index.v48.0.0.html`（1,076,294 字节 / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`）、`dist/TINCAN-v48.0.0.zip`（1,167,399 字节 / `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`）或 GitHub Release `v48.0.0`；仓库 / Pages / itch 步骤与缓存注意点见 [ROLLBACK_v48.1.0.md](ROLLBACK_v48.1.0.md)。
- 变更明细见 [CHANGELOG_v48.1.0.md](CHANGELOG_v48.1.0.md)；玩法说明见 [GAMEPLAY_zh.md](GAMEPLAY_zh.md) 末尾「v48.1.0 新增」小节。
