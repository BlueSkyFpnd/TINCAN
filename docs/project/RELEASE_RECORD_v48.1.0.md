# TINCAN v48.1.0 发布记录

> 发布日期：2027-01-01（Asia/Shanghai，19:47–20:05 上线）｜ 类型：体验收口包（手柄全菜单焦点 + 成绩分享卡 + 解锁进度与首用引导 + 平衡测量 + 工程/开源收口；**零玩法数值改动**）
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v48.1.0
> 授权：用户 2027-01-01 19:46「发布」（此前 18:30 指示「先做 v48.1。完成之后我们再评估后续的方向」；候选在本地完成全套 QA 后等用户明确「发布」才执行上线）。

## 发布物

| 项 | 值 |
|---|---|
| 发布提交 | **`27e17d18798b34025449b295c8a84bae8c2e3a3b`**（`27e17d1`）`Release TINCAN v48.1.0: full gamepad menu focus, shareable score cards, unlock progress and first-use guide, in-repo QA + CONTRIBUTING`（5 files changed，+18,279/−7；只动 `manifest.json` / `sw.js` / `package.json` / `index.v48.1.0.html` / `dist/TINCAN-v48.1.0.zip`，**不改 `src/` 与 `index.html`**） |
| 提交链（main 线性） | v48.0.0 `5720e72` → `4932e83`（v48.1 D0 编号让位：57-v481-gamepad / 58-v481-share 占位、themes → 59、main-loop → 60）→ `b7f8efb`（pad 线）→ `69fba5b`（ux 线）→ `3b4cfcc` / `961c2a1` / `b7edfcb`（tools 线）→ `8af0f18`（merge pad）→ `9b61d4c`（merge ux；冲突 08-input over 分派 / 52-main-draw 分支 / snapshot / index 按并集解）→ `a16dc62`（merge tools）→ `947ea3b`（bump v48.1.0 + ci-smoke 锚点）→ `3b0dd52`（结算「成绩卡」chip 纳入手柄焦点 + manifest / ci-smoke 刷新）→ `4a56df1`（docs v48.1.0，10 files +803/−111）→ **`27e17d1`（Release）** → `docs: record v48.1.0 release`（文档回填，见文末） |
| 基线 | v48.0.0（发布提交 `6a5d02e`，`main` `5720e72`；入口 `index.v48.0.0.html` 1,076,294 B / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`） |
| 候选内容基线 | `4a56df1`（`index.html` = 1,128,095 B / `4D47D53E…44EE`，61 模块；发布提交只加 PWA 清单 / SW / 入口副本 / 包） |
| 入口 `index.html` / `index.v48.1.0.html` | **1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`（单文件、离线；`<title>TINCAN · 铁罐 v48.1.0</title>`，`VER='v48.1.0'`；**61 个 src 模块**，scriptBytes 1,126,533；两文件逐字节相等） |
| `dist/TINCAN-v48.1.0.zip`（离线包 / Release 资产） | **1,215,716 字节**，SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`，17 条目，未压缩 3,220,266 B；Release digest `sha256:5d177fb52216413e0273cd62bd8a8e9b6c67ca96874319ebb50e0338156b508c`（与本地一致） |
| `tincan-html5-v48.1.0.zip`（itch 页内试玩包） | **1,143,697 字节**，SHA-256 `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`，11 条目，未压缩 3,071,081 B（根 index.html、index.v48.1.0.html、vendor、manifest、sw、icons、LICENSE、README×2） |
| 包清单 | `v481/publish/dist-manifest.json`（builtAt 2027-01-01T11:47:11Z）、`v481/launch/itch-html5-build/build-manifest.json`（同刻） |
| PWA | 根 `manifest.json` name `TINCAN 铁罐 v48.1.0`（description 同步 v48.1）；`sw.js` `CACHE='tincan-v48.1.0'`、`CORE` 含 `./index.v48.1.0.html`（旧缓存 activate 时清除）；`package.json.version` → `48.1.0` |

## 内容（相对 v48.0.0；详见 `docs/RELEASE_NOTES_v48.1.0.md` / `docs/CHANGELOG_v48.1.0.md`）

1. **手柄全菜单焦点**（`src/js/57-v481-gamepad.js`，437 行；host 接线 `08-input.js` / `52-main-draw.js`）
   - `v481PadCtx()` 上下文 `title / modes / panel / cards / between / over / pause / garage`（挑战码输入/教程/TUT.active 不接管；对局内 `''` 走 v47.2 旧逻辑）。
   - 每屏可聚焦列表：标题 `wave`（默认；左右改起点、A 开局与 v47.2 完全一致）/ `modeChip` / `heat`（左右 ±1）/ `cam0..3` / `view` / 标题按钮 resume/start/daily/garage/opt/ach/hist；模式面板 5 行 + close；面板三 tab + daily tab 的 dailyCopy / dailyCode + 军械库 11 格 + close；选卡 card\* / lock\* / reroll；整备 next / opt / home / 事件 `e:*`；结算各模式按钮 + **`card`（成绩卡 chip，追加在末尾，默认焦点仍是 reset）**；暂停 acts + 跳波 + 19 行设置（slider 左右 ±1、toggle/cycle 左右/A 切换）+ 按键设置行 A 开 `keysPanel`（子面板仍 Start/Back 关）；车库 go / back / tab / cell。
   - 输入：D-pad 边沿优先，否则左摇杆（阈值 0.55；新方向立即 1 步 → 250 ms 首延迟 → 每 130 ms 连发，按 60 fps 帧步进计时）；方向选择按行/列优先的最近邻；A 激活（走原 `clickTitle/clickPause/optSet/clickOver…` 处理器），B/Back 返回（modes/panel 关、pause 走 back/resume）；焦点环（圆角描边 + 阴影 + 左上小三角）+ 底部提示「A 选择 · B 返回 · 方向键移动」/ EN `A Select · B Back · D-pad Move`。对局内手柄行为零改动。
   - `08-input.js`：`pollGamepad` 在 keysPanel 后 `if(typeof v481PadTick==='function' && v481PadTick()) return;`；`pointerdown` 的 over 段抽成 `clickOver(p)`（首行 `v481CardClick(p)`；手柄 A 与鼠标共用；`window.__v46.clickOver` 导出）。`52-main-draw.js`：`v481GuideTick()`、title/garage 分支与末尾 `v481DrawPadFocus()`、over 后 `v481DrawOverCardBtn()`。`56-v48-modes.js`：`v48DrawModal` 尾部 `v481DrawModesFooter`。
   - 钩子：`__v46.{padNav, padFocusSet, padReset, padFocusState, clickOver}`（`simPad` / `keysInfo` / `keysRects` 沿用）。
2. **成绩分享卡**（`src/js/58-v481-share.js`，656 行）
   - 所有结算屏右上角「成绩卡」chip（`v481CardRect() = {x: W-120, y: 12, w: 108, h: 28}`；鼠标点击或手柄 A）→ 本机离屏 canvas 生成 **1200×630 PNG** → `<a download>` 保存为 `tincan-<mode>-<date>-<score>.png` → toast「成绩卡已保存」；失败（下载被拦截 / `toDataURL` 异常）→「成绩卡生成失败，请截屏保存」。
   - 六种结算态摘要：normal / daily / replay / weekly / bossrush / endless（模式标签、日期、大分数、波次 / 最佳 / 词缀 / 挑战码 / 评级 / 用时 / 关数 / 击杀 / 难度 · H，按模式取用）；深底金色 TINCAN / 铁罐 + 矢量插画 + 页脚「贴到 itch 评论区晒成绩 · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN」；中英按 LANG；系统字体、无外部资源、无网络；**不改 `S.mode` / 分数 / 存档**。
   - 钩子 `window.__v481.{summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`。
3. **解锁进度 / 玩法一句话 / 首用引导**：模式面板底部 `v481DrawModesFooter`（未解锁项：周常 0/1（完成一次每日）· Boss Rush 0/1（击败任意 BOSS）· 无尽 最佳 第 N/20 波；全解锁「全部模式已解锁」+ 玩法一句话）；640×360 / 844×390 / 2560×1600 不溢出。首次进标题 ≥0.6 s 弹一次 toast「新内容：左下「模式」或按 M → 每日挑战 · 周常 · Boss Rush · 无尽」，写新 localStorage 键 `tincan.guide={v:1,modesTip:1}`（只一次；v48.0.0 忽略）。
4. **平衡测量（只量未改数值）**：`v481/balance/REPORT.md` — 内置 `?demo=1` bot Boss Rush 32 局 **0 通关**（最多 3/5 关）；AIM 对照 bot（注入输入）32 局 **4 通关，全部简单难度 4/8**，用时 144.48 / 178.48 / 189.02 / 209.12 s（中位 183.75、均值 180.28），S×2 / A×2；普通 0/16、困难 0/8 → **维持** S≤180 s / A≤300 s / B≤450 s 与 `max(0, 1200−4×round(T))`；无尽 21/21 一致、w=120 无异常；周常 105 周无禁配、48 组合。**未改任何平衡数值**。
5. **工程 / 开源收口**：仓库新增 `tools/qa/qa-daily2.mjs`（12 组 112 条）、`tools/qa/qa-modes.mjs`（12 组 122 条）、`tools/qa/README.md`；`package.json`（`private`、MIT、`build`/`check`/`test`/`qa` 零依赖脚本）；`CONTRIBUTING.md`（12,041 B / 142 行）；文档「104 周」→ **105 个 ISO 周**修正（6 文件 7 行，词缀最少 16→17 次）；`docs/ENGINEERING_zh.md` 增 §6.4。仓内 `npm.cmd run qa`（或 `node tools/qa/qa-daily2.mjs` / `qa-modes.mjs`）在最终候选实跑 `pass=112` + `pass=122`。
6. **兼容性**：**零玩法改动**（`src/js/00–56` 仅 08 / 52 / 56 三个 host 文件接线）；成就 11、设置 19 行、`OPT.keys` 9 动作、军械库 11 件 295 不变；普通 Heat 0 对 v46.0.0 基线逐字节 ===；模块 59 → **61**（`57-v481-gamepad.js`、`58-v481-share.js`；`57-v48-themes.js` → `59-v48-themes.js` 占位；`58-main-loop.js` → `60-main-loop.js`）。
7. **未做**：任何玩法数值 / 阈值 / 公式调整；新成就 / 设置行 / 按键动作 / 主题（v49 主题 6「霜港」）；周榜 / 联网 / 云同步；手柄对教程 / 改键 / 挑战码输入的操作；成绩卡 Web Share / 剪贴板贴图；真人平衡校准（详见 `docs/KNOWN_LIMITATIONS_v48.1.0.md`）。

## 实施过程（2027-01-01，Asia/Shanghai）

- 18:30 用户指示先做 v48.1。Lead 写 `v481/CONTRACT.md`、`4932e83` D0 编号让位、建 timeline `tree-7f421d13d7b7a7f3`（v481 组），派 4 线：`pad`（wt-pad，`v481/pad`）、`ux`（wt-ux，`v481/ux`）、`tools`（wt-tools，`v481/tools`）、`balance`（只测不改，`v481/balance`）。
- 18:37–18:47 各线交付：pad（57 模块 428 行 + host 接线；自测 98/98 既有 + 新增 `test-pad481` 111 项；shots 9 张）；ux（58 模块 656 行 + 56 模式面板 footer + 08/52 接线 + 新存档键 `tincan.guide`；新增 `test-ux481` 58 项；shots 15 张）；tools（qa-daily2 / qa-modes 入仓并实跑 112/122、`package.json`、`CONTRIBUTING`、104→105 周修正 6 文件 7 行；`npm.cmd run qa` exit 0）；balance（demo bot 0/32、AIM bot 4/32 → 维持阈值；报告 `v481/balance/REPORT.md`）。
- 18:48–19:05 合并：pad `8af0f18`（干净）；ux `9b61d4c`（冲突 `index.html` / `08-input.js` / `52-main-draw.js` / `snapshot.json`；`v481/resolve-merge.mjs` 按并集解：`clickOver` 首行 `v481CardClick`、`52` 分支 guide 钩子 + 两处焦点环；重建 `index.html`、build.test 5/5）；tools `a16dc62`（干净）。
- 19:05–19:16 bump `947ea3b`（title / VER / src manifest / snapshot / tools/ci-smoke 锚点；`v481/bump.mjs`）；回归 r1/r2 发现 4 处 harness 适配：qa_daily T7 允许新增绘制文本「成绩卡」；access S5 模块数 59→61；qa481ux G1 版本断言→v48.1.0；qa-merged/qa-run/qa-new 路径与版本锚（`v481/adapt-qa-r1.mjs`）。另将 pad 线未纳入的「成绩卡」chip 并入 `over` 焦点（`57` `mkCard` + pad481 over ids 追加 `card` 并新增 F3b；重建 → 1,128,095 B / `4D47D53E…44EE`，`3b0dd52`；`v481/add-card-focus.mjs`、`v481/refresh-anchors.mjs`）。
- 19:25–19:40 最终候选全套回归 r4/r5 + 性能两轮 + 仓内 tools/qa 复跑；docs 线 `docs-v481` 写 10 个文档文件并在 `4a56df1` 本地提交（`RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK / perf/PERF_SUMMARY_v48.1.0.md`、`README×2`、`GAMEPLAY_zh`、`ENGINEERING_zh`、`ITCH_PAGE §21` 占位）；Lead 回填性能实数。物料：`v481/launch/ITCH_DESCRIPTION_v7.html`（30,875 字符 / 31,244 B / 139 行）、`DEVLOG_v48.1.0.md` + `DEVLOG_BODY_v48.1.0_EN.html`（3,933 字符 / 3,956 B）、`v481/publish/build-v481-zips.mjs`、`v481/shared/live-check-v481.mjs`。
- 19:46 用户「发布」。19:46–19:47 `v481/publish/apply-release-state.mjs`：根 manifest name/description、`sw.js` 4 处 v48.0.0→v48.1.0、`package.json` 48.1.0、复制 `index.v48.1.0.html`（1,128,095 B 等字节）；`build --check` PASS、`build.test` 5/5。19:47 `build-v481-zips.mjs` 打包两 zip（回读自校验 PASS）。19:47:18 发布提交 `27e17d1` 并 push（`5720e72..27e17d1 main -> main`）。
- 19:48–19:56 Actions `53134158660` success；Pages `built@27e17d1`；线上 curl 核验；19:53 Release `v48.1.0`；仓库描述更新；线上真机冒烟通过。同时段 CUA 操作 itch 编辑页：上传两新包（Success，HTML5 行勾「该文件将在浏览器中运行」；Executable 行 Win/Linux/macOS 勾选）、删除两旧包（弹窗勾确认后 Delete）、保存后 F5 核对；粘贴描述 v7 与安装说明（Redactor HTML 源模式），F5 核对；发 Devlog 1950436（General Update，封面 `cover-1200x630.png`，Comments 开，Published）；追加 5 张 v48.1 截图并保存（F5 后 15 张）。公开页 Run game 加载标题界面。

## 验证数据（最终候选 1,128,095 B / `4D47D53E…44EE`；日志 `v481/logs-r4`、`logs-r5`）

| 套件 | 结果 |
|---|---|
| `node tools/build.mjs --check` / `node --test tools/build.test.mjs` | PASS / 5/5 |
| `verify-v481`（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13） | **ALL PASS** |
| `test-pad481`（新，手柄菜单焦点 + `card` 焦点 / F3b） | **112/112**（`logs-r4/qa481pad.log`） |
| `test-ux481`（新，成绩卡六态 / PNG 1200×630 / chip 点击 / 模式面板 footer 三视口 / 首用引导 / EN / 红线） | **58/58**（`logs-r4/qa481ux.log`） |
| `qa_v48_daily2` / `qa_v48_modes`（仓内 `tools/qa/` 同源） | **112/112** / **122/122**（`logs-r4/`；仓内实跑 `pass=112` / `pass=122`） |
| `test-pad` / `test-access` / `test-boss3` / `test-elite` / `test-armory2` | 98/98 / 47/47 / 94/94 / 58/58 / 99/99 |
| `qa_v47_integration` / `qa_v471_extra` | 64/64 / 26/26 |
| perf 60s live demo（2560×1600，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，Chrome 159 headless，RTX 4060 Laptop D3D11） | 两轮背靠背：**round 1** frames 14,085、avgFps **234.37**、p50 4.2 / p95 4.3 / p99 4.3 ms、p99.9 **50.0 ms**、max 166.7 ms、work mean 1.83 ms、longtasks 14、heap max 29.39 MB、wave 7 / kills 40 / score 1,077、loadMs 5,026、pageErrors 0；**round 2** frames 14,154、avgFps **235.53**、p99.9 **41.7 ms**、max 170.7 ms、work mean 1.53 ms、longtasks 8、heap max 28.77 MB、wave 6 / kills 31 / score 749、loadMs 4,725、pageErrors 0；基线 v48.0.0 236.22 / 37.4 / 187.5 / 1.82 / 29.29 / 0 → **持平、无可见回归**（p99.9 由 14 / 7 个 50–70 ms 稀疏长帧驱动，两轮自身波动即 14→7 属环境噪声） |
| 线上真机冒烟 `v481/shared/live-check-v481.mjs` | mode=play、wave=1、ver=v48.1.0、lang=en、title「TINCAN v48.1.0」、renderGL=true、sw=true、exceptions=[]、consoleErrors=[]，截图 `v481/shared/live-v48.1-en.png` 821,479 B |
| 日志 / 原始数据 | `v481/logs-r4/`、`logs-r5/`（armory2 / extra 重跑）、`v481/perf/raw/v48.1-release-r1.*` 与 `v48.1-release-b-r1.*`、`v481/qa-new/{pad481,ux481}` |

## 发布后核验

- **Actions**：run `53134158660`（`smoke.yml`，headSha `27e17d18798b34025449b295c8a84bae8c2e3a3b`）completed/success；**Pages** `built@27e17d18798b34025449b295c8a84bae8c2e3a3b`。
- **GitHub Pages 线上**（19:52 前后 curl，走 Clash 代理）：`index.html` 200 / **1,128,095 B** / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`；`index.v48.1.0.html` 200 / 同字节同哈希；`index.v48.0.0.html` 200 / 1,076,294 B / `5B3E3754…C9486`（回退入口仍可用）；`manifest.json` name「TINCAN 铁罐 v48.1.0」；`sw.js` `CACHE='tincan-v48.1.0'`、`CORE` 含 `./index.v48.1.0.html`；`dist/TINCAN-v48.1.0.zip` 200 / 1,215,716 B / `5D177FB5…508C`；`docs/RELEASE_NOTES_v48.1.0.md` 200；`package.json` 200 / version 48.1.0。
- **GitHub Release**：`v48.1.0` Latest（releases 列表首条，非 draft / 非 prerelease，published 2027-01-01T11:53:00Z），target `27e17d18798b34025449b295c8a84bae8c2e3a3b`；说明 = `docs/RELEASE_NOTES_v48.1.0.md`（18,342 字符，回填前版本）；资产 `TINCAN-v48.1.0.zip` 1,215,716 B / digest `sha256:5d177fb52216413e0273cd62bd8a8e9b6c67ca96874319ebb50e0338156b508c` 与本地一致；仓库描述更新为 v48.1.0（full gamepad menus, 1200×630 shareable score cards, unlock progress; Daily Challenge 2.0, Weekly, Boss Rush, Endless）。
- **itch 编辑页**（`itch.io/game/edit/5827200`）：`tincan-html5-v48.1.0.zip` 上传 Success（2027-01-01 11:49:00 UTC），「该文件将在浏览器中运行」已勾；`TINCAN-v48.1.0.zip` 上传 Success（11:49:44 UTC），Executable，Win/Linux/macOS 已勾、未勾 browser play；旧 `tincan-html5-v48.0.0.zip` 与 `TINCAN-v48.0.0.zip` 已删（弹窗勾确认后 Delete）；描述 v7（`v481/launch/ITCH_DESCRIPTION_v7.html`，30,875 字符 / 139 行）与安装说明（v48.1.0）已保存；F5 核对：`tincan-html5-v48.1.0.zip` / `TINCAN-v48.1.0.zip` / `同一份 v48.1.0` / `New in v48.1.0` / `Gamepad everywhere` / `Share card` / `index.v48.1.0.html` / `v48.1.0 browser build` 均在，`tincan-html5-v48.0.0.zip` / `TINCAN-v48.0.0.zip` / `同一份 v48.0.0` / `v48.0.0 browser build` 均不在（0 次）。公开页 curl 200：`TINCAN-v48.1.0.zip` ×3、`New in v48.1.0` ×1、`Gamepad everywhere` ×1、`Share card` ×2、`html_embed_widget` ×1、`Run game` ×3，旧包名 0 次。
- **itch 截图刷新**：编辑页「添加截图」追加 5 张并保存，F5 后 15 张（原 10 张 v46–v48 时代截图保留）：`ux-06-modes-unlocked.png`（38,223 B，1280×720 模式面板底部解锁进度）、`ux-07-modes-en.png`（42,853 B，EN 模式面板）、`ux-01-over-daily-chip.png`（111,844 B，结算屏右上「成绩卡」chip）、`over-normal-focus-reset.png`（93,201 B，手柄焦点环 on 结算 reset）、`ux-card-daily.png`（843,820 B，1200×630 成绩卡样例）；全部 < 3 MB 上限。公开页顶部提示「新增5张图片」。
- **Devlog**：https://cest.itch.io/tincan/devlog/1950436/tincan-v4810-is-out-full-gamepad-menus-shareable-score-cards-and-unlock-progress （id 1950436，General Update，封面 `cover-1200x630.png`，Comments 开，Published，无 sticky（平台无置顶））；公开页 curl 200 / 30,916 B，含 `TINCAN v48.1.0 is out` / `Gamepad everywhere` / `Share card` / `Unlock progress` / `v48.1.0 is live`；`og:image` 为 itch 上传的封面；项目公开页已出现该 Devlog 链接。
- **itch 页内试玩**：公开页点「Run game」→ 加载出标题界面（TINCAN 铁罐、继续 · 第 65 波 / 开始战斗 / 每日挑战 / 改装车间 / 设置 / 成就 / 战绩 / HEAT 0 / 镜头档 / 选择起点 / 热键提示）；页内 iframe 即本次上传的 `tincan-html5-v48.1.0.zip`（其 `index.html` 与已校验的 1,128,095 B / `4D47D53E…44EE` 逐字节相同的 v48.1.0 入口；同一入口在 GitHub Pages 真机冒烟读出 `VER=v48.1.0`）。**未在 itch iframe 内交互点到结算屏 / 模式面板**（改为直接核对包字节与 Pages 同入口冒烟）。
- **文档回填**：本记录与 `docs/ITCH_PAGE.md` §21、`RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK / README / ENGINEERING_zh / perf/PERF_SUMMARY_v48.1.0.md` 的发布数据由 `docs: record v48.1.0 release` 提交推送（不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`）；回填提交的 Actions run / Pages 与线上二次核对见文末补记。

## 发布后补记（文档回填提交核验）

- 文档回填提交 'bd2e3（'bd2e3e321f8bde37a56fa9905ecf6abec64675，docs: record v48.1.0 release (release record + itch record + backfill hashes/URLs)，10 files changed，+171/−86；只动文档与 README，不改 index.html / src/ / manifest.json / sw.js / dist/）。
- 其 **Actions** run +135365013（smoke.yml，headSha 'bd2e3e321f8bde37a56fa9905ecf6abec64675）→ **completed / success**；**Pages** uilt@47bd2e3e321f8bde37a56fa9905ecf6abec64675。
- 线上二次核对（curl）：index.html 200 / 1,128,095 B / D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE（未变）；index.v48.1.0.html 200 / 同字节同哈希；index.v48.0.0.html 200 / 1,076,294 B / B3E3754…C9486；dist/TINCAN-v48.1.0.zip 200 / 1,215,716 B / D177FB5…508C；docs/RELEASE_NOTES_v48.1.0.md 200（28,969 B，已含「已发布（2027-01-01）」）；docs/ITCH_PAGE.md 200（80,564 B，§21「已上线 2027-01-01」）；docs/project/RELEASE_RECORD_v48.1.0.md 200（20,884 B，回填版）。
- 随后补记提交 docs: note v48.1.0 docs-backfill verification in release record（仅改本记录）推送后同样核验 Actions success / Pages built 与线上入口未变（见 git log 与 Actions 列表）。

## 已知限制（详见 `docs/KNOWN_LIMITATIONS_v48.1.0.md`）

手柄焦点不覆盖教程 / 引导遮罩、`keysPanel` 改键（Start/Back 可关）、挑战码 HTML 输入（需键盘 / 触屏）；左摇杆连发按 60 fps 帧步进计时（高刷 / 低帧率偏差仅影响摇杆，D-pad 不受影响）；640×360 下底部焦点提示与结算 / 暂停底部文字可能轻微重叠（不挡操作）；焦点不随鼠标点击清除；成绩卡系统字体、无外部资源，`<a download>` 被拦截时降级失败 toast，不做 Web Share / 剪贴板贴图；平衡未真人校准（维持阈值）；两轮性能未覆盖 wave 10+ BOSS / 长局 / 移动端 / 2D 回退 / 新模式专项；主题 6 霜港等 v48 边界继承；多标签页读改写后写覆盖（既有）。

## 回退

见 `docs/ROLLBACK_v48.1.0.md`：线上回退把 `index.html` 换回 `index.v48.0.0.html`（1,076,294 B / `5B3E3754…C9486`，仍在线 200），或从 Release v48.0.0 取 `TINCAN-v48.0.0.zip`（1,167,399 B / `8D9C3F30…E98D`）；itch 旧包已删，可从 GitHub Release / Pages 取得旧入口；新键仅 `tincan.guide`（v48.0.0 忽略、无副作用）；或 `git revert --no-edit 27e17d1` 后推送并重新等 Pages。
