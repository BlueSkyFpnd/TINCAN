# TINCAN v48.1.0 CHANGELOG

> 发布日期：2027-01-01 · 状态：**已发布**（发布提交 `27e17d1`，`main` 已推送；Actions `53134158660` success；Pages `built@27e17d1`）· 基线：v48.0.0（`5720e72`，发布提交 `6a5d02e`；保留 `index.v48.0.0.html` 与 `dist/TINCAN-v48.0.0.zip` 可回退）
> 入口：`index.html` = `index.v48.1.0.html` = **1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`
> 构建：**61 个 src 模块**，scriptBytes 1,126,533（18,238 行）；`<title>TINCAN · 铁罐 v48.1.0</title>`、`VER='v48.1.0'`

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| 基线 | `5720e72` | v48.0.0 文档回填提交（v48.0.0 发布提交为 `6a5d02e`） |
| 编号让位（D0） | `4932e83` | `v48.1: module numbering - 57-v481-gamepad / 58-v481-share placeholders, themes -> 59, main-loop -> 60`：原 `57-v48-themes.js` → `59-v48-themes.js`（占位不变）、原 `58-main-loop.js` → `60-main-loop.js`（仅改名），新增 `57-v481-gamepad.js` / `58-v481-share.js` 占位；manifest 序号保持 00…60 连续，61 模块 |
| pad 线 | `b7f8efb` | `v481 pad: 手柄菜单焦点引擎 57-v481-gamepad（title/modes/panel/cards/between/over/pause/garage）+ 08-input tick/clickOver 抽出 + 52-main-draw 焦点层`：`57-v481-gamepad.js` 由占位 1 行实现为 **437 行 / 19,763 B** |
| ux 线 | `69fba5b` | `v481 ux: score share card + unlock progress / modes footer + first-use guide (58-v481-share, host wiring, build)`：`58-v481-share.js` 由占位 1 行实现为 **656 行 / 31,130 B** |
| tools 线 | `3b4cfcc` | `v481 tools: adopt v48 daily2/modes QA harnesses into tools/qa with npm scripts`：新增 `tools/qa/qa-daily2.mjs`（905 行）、`tools/qa/qa-modes.mjs`（965 行）、`tools/qa/README.md`（120 行）、`package.json`（13 行） |
| tools 线 | `961c2a1` | `v481 tools: add CONTRIBUTING guide`：新增 `CONTRIBUTING.md`（142 行） |
| tools 线 | `b7edfcb` | `v481 tools: correct weekly span to 105 ISO weeks in docs; document in-repo QA`：7 个文档 +23 / −7（104 周 → 105 周、min 16 → 17、ENGINEERING §6.4） |
| merge | `8af0f18` | `v48.1: merge pad (gamepad menu focus: title/modes/panel/cards/between/over/pause/garage)` |
| merge | `9b61d4c` | `v48.1: merge ux (score share card, unlock progress/modes footer, first-use guide)` |
| merge | `a16dc62` | `v48.1: merge tools (in-repo QA harnesses, package.json, CONTRIBUTING, 105-week docs fix)` |
| bump | `947ea3b` | `v48.1.0: bump version + ci-smoke anchors`：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version` → v48.1.0；`tools/ci-smoke.mjs` 锚点改 `v48.1.0` / `4D47D53E…44EE` / `1128095` |
| 收尾 | `3b0dd52` | `v48.1.0: include share-card chip in gamepad over-screen focus (57 module) + anchors`：`over` 焦点追加 `card`（成绩卡 chip，A 触发保存）；manifest / ci-smoke 锚点刷新 |

- 最终快照 `src/snapshot.json`：`version=v48.1.0`、`bytes=1128095`、`sha256=4D47D53E…44EE`、`scriptInnerBytes=1126533`、`modules=61`。
- 发布提交 `27e17d1`（`27e17d18798b34025449b295c8a84bae8c2e3a3b`）；Release `v48.1.0` 资产 `TINCAN-v48.1.0.zip` 1,215,716 B / digest `sha256:5d177fb52216413e0273cd62bd8a8e9b6c67ca96874319ebb50e0338156b508c`；dist 包 1,215,716 B / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`（17 条目 / 未压缩 3,220,266 B）；itch HTML5 包 1,143,697 B / `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`（11 条目 / 未压缩 3,071,081 B）；线上核验（Pages：`index.html` = `index.v48.1.0.html` 200 / 1,128,095 B / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`；`index.v48.0.0.html` 仍 200；线上冒烟 `ver=v48.1.0` 0 异常）见 `docs/project/RELEASE_RECORD_v48.1.0.md`。

## Added

### A. 手柄全菜单焦点（`src/js/57-v481-gamepad.js`，437 行 / 19,763 B；`b7f8efb` + `3b0dd52`）

- **上下文判定** `v481PadCtx()` → `''`（对局 / 教程 / 挑战码输入）· `title` · `modes`（`v48Modal==='modes'`）· `panel`（`v46Panel`）· `cards` · `between` · `over` · `pause`（含 `settingsFromMenu`）· `garage`。优先级：`v48CodeInputOpen` → `''`；`tutorialStep>=0` / `TUT.active` → `''`；`paused` → `pause`；`v48Modal==='modes'` → `modes`；`v46Panel` → `panel`；再按 `S.mode` 依次 `title / garage / cards / between / over`。
- **焦点清单** `v481FocusList(ctx)` → `[{id, rect, act, lr?, primary?, back?}]`，第 1 项 = 默认焦点：`title`→`wave`；`modes`→`mode:daily`；`panel`→当前 tab（`ach` / `armory` / `daily`）或 `close`（`hist`）；`cards`→`card0`；`between`→带 `main` 的按钮（事件 offer 时为首个 `!disabled` 的事件按钮）；`over`→`reset`；`pause`→第一个 `act`；`garage`→`go`。
- **导航** `v481PadPick(list, idx, dx, dy)` 同方向最近项（同行 / 同列优先，否则 `along + 2.4×perp`；嵌在卡内的锁定角标不抢左右）；D-pad 四向边沿优先，否则 `v481PadStickStep()` 左摇杆（`PAD.mx/my ≥ 0.55`：新方向立即 1 步 → 250 ms 首延迟 → 每 130 ms 连发；斜向只取主轴；`16.67 ms/tick` 帧步进）；每次 tick 至多移动一步。`lr` 项左右优先走 `lr`：标题 `wave`（`S.sel` 循环）、`heat`（原 `v47ClickHeatChip` 处理器）、暂停 `j:num`（`S.jumpSel`）、19 行设置（slider `optSet(id,±1)`；toggle / cycle `optSet(id,1)`）。
- **A / B / Back / Start**：A = 当前项 `act()`（调既有点击处理器，不复制分支）；B = `modes` / `panel` 关闭、`pause` / `garage` 走 `back` 项、`title` 焦点非默认时回 `wave`、其余忽略；Back 键 = `modes` / `panel` 关闭，其余复刻 `OPT.yaw` 0↔40 切换（`applyYaw` + `saveOpt`）；Start = `paused&&settingsFromMenu` 退出设置、`play/cards/between` 切换暂停（未暂停时 `S.jumpSel=S.wave`）。`v481PadTick()` 返回 `true` = 本帧已消费；`!PAD.connected` 或 `ctx===''` 返回 `false` 沿用旧逻辑。
- **焦点环** `v481DrawPadFocus()`：仅 `v481PadFocusOn && (PAD.connected || 强制)` 时画——圆角描边 + 外发光（`shadowBlur 14`）+ 左上小三角（颜色 `ART.tok.primaryHi`）+ 底部提示 pill（`A 选择 · B 返回 · 方向键移动` / EN `A Select · B Back · D-pad Move`）；不写 `flashA`、不画全屏闪。
- **各屏焦点**：`title` = `wave · modeChip · heat · cam0..3 · view · resume/start/daily/garage/opt/ach/hist`；`modes` = `mode:daily|weekly|rush|endless|code · close`；`panel` = `tab:ach|armory|daily`（当前 tab 排第 1）+ `dailyCopy / dailyCode`（daily tab）+ `arm:<id>` 11 格（armory tab）+ `close`（`hist` 仅 `close`）；`cards` = `card0..n-1 · lock0..n-1 · reroll`；`between` = `b:next|opt|home · e:evt* · w<n>`；`over` = `reset / copy / home / card`（按模式取子集，见下）；`pause` = `act:resume|retry|home|back|replay · j:d2|d1|num|u1|u2|go（showJump）· row:<id>` 19 行；`garage` = `go · gtab:<slot> · gcell:<i> · gsw:<i> · back`。
- **`over` 的 `card` 焦点**（`3b0dd52`）：`if(typeof v481CardRect==='function' && typeof v481CardClick==='function')` 时追加 `{id:'card', act: v481CardClick(center)}`——普通 / 每日 / 回放 / 周常 / 连战 / 无尽六态均有；追加在末尾，**默认焦点仍是 `reset`**；按 A 保存成绩卡且不离开结算。
- **测试钩子**（`Object.assign(window.__v46, …)`）：`padNav()` → `{ctx, id, ids, on, rect}`；`padFocusSet(id)`（强制设焦点并置 `forced`，无手柄也画焦点环）；`padReset()`；`padFocusState()`；`clickOver`（08-input 抽出的函数）。
- **i18n**：`EN_V481P` 1 条（底部提示），模块末尾 `Object.assign(EN, EN_V481P)`。

### B. 成绩分享卡（`src/js/58-v481-share.js`，656 行 / 31,130 B；`69fba5b`）

- **文案**：`V481_TXT`（中文 49 条 / 47 个唯一整串）+ `EN_V481`（47 条整串英文），`Object.assign(EN, EN_V481)`。`cardBtn: '成绩卡'`、`cardSaved: '成绩卡已保存'`、`cardFail: '成绩卡生成失败，请截屏保存'`、`modesTip`、`progHead / progAll / progWeekly / progRush / progEndless / helpLine`、六态 `tag*` / `sub*` / `ln*` 模板。
- **摘要** `v481RunSummary()` → `{mode, modeTag, title, subtitle, scoreText, lines[], fileTag, dateStr, dateDisp, scoreVal}`：六态 `normal / daily / replay / weekly / bossrush / endless`；跨模块取数（`v46DailyLoad`、`v46DailyWeekBest`、`v46DateStr`、`v46AchLoad`、`v46HistLoad`、`v48DailyAffix`、`v48CodeMake`、`v48ReplayBest`、`v48mIsoWeek`、`v48WeekMods`、`v48mWeeklyLoad`、`v48mWeeklyRecentBest`、`v48mAffixName`、`v48mRushLoad`、`v48RushRank`、`v48mEndlessBest`、`v48FmtScore`、`v48mEndlessLoad`、`ASC`、`DIFF`、`OPT`、`S`、`tr`）全部 `typeof` 防护。
- **成绩卡** `v481BuildShareCard(summary)`：**1200×630** 离屏 canvas；深底 `#0a0c10` 系渐变 + 斜纹 / 金框 / 四角标 + 矢量铁罐插画（无外部图片 / 网络）+ 金色 `TINCAN` + `铁罐`（EN `TIN CAN`）+ 模式胶囊 + 日期 + 副标题 + 大号分数 + 逐行明细（≤5 行）+ 页脚 `贴到 itch 评论区晒成绩 · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN`；每处文本 `measureText` 自动缩字号 + 省略号截断；中英按 `LANG`；系统字体。
- **导出** `v481ShareCardDataURL()`；`v481SaveShareCard()`：`toDataURL('image/png')` → 隐藏 `<a download>` → `a.download = 'tincan-' + fileTag + '-' + dateStr + '-' + (scoreVal|0) + '.png'` → `click()` → toast；失败静默降级（`v46Toast(tr(cardFail))`），返回 `ok` 布尔；不改 `S.mode` / 分数 / 存档 / `flashA`。
- **结算屏 chip** `v481CardRect()` = `{x: W-120, y: 12, w: 108, h: 28}`；`v481DrawOverCardBtn()`（`uiPanel` 切角 chip + `cnFit`，hover `!touchMode && inRect(mouse,r)`；无 `uiPanel` 时纯自绘兜底）；`v481CardClick(p)`（非 `over` 返回 `false`；命中 → `SFX.ui()` → 保存 → `true`）。
- **解锁进度** `v481ModeProgress()` → `{weekly:{done,need:'daily_done'}, rush:{done,need:'boss_first'}, endless:{done,needWave:20,bestWave}}`：`done` 取 `v46AchLoad().unlocked[daily_done|boss_first|wave_20]`；`bestWave` = max(`tincan.history` 最大 wave、局内 `S.wave`（非 title/garage）、`tincan.endless` 各档最大 wave)，`wave_20` 已解锁时至少 20。
- **面板底部** `v481ModesFooterLines()` / `v481DrawModesFooter(L)`：两块低饱和文字（`rgba(150,158,168,0.85)`，12 px / 11 px），`cnFit` 限宽 `L.pw-48`，画在 `L.py+350 .. L.py+L.ph-12` 垂直居中；只列未解锁项，全解锁显示 `全部模式已解锁`；可用高度 <24 px 或 9 px 仍超宽时置 `v46PanelOverflow`。
- **首用引导** `v481GuideTick()`：`title` + `!v46Panel` + `!v48Modal` + `!paused` + `tutorialStep<0` + `S.t>0.6` 且 `tincan.guide.modesTip` 未置位 → `v46Toast(modesTip)` + `store('tincan.guide', JSON.stringify({v:1, modesTip:1}))`；`load` / `store` try/catch 静默；不碰 `OPT`。
- **钩子** `window.__v481 = Object.assign(window.__v481 || {}, {summary, cardDataURL, cardRect, saveCard, modeProgress, guide})`（`guide()` 返回 `load('tincan.guide')` 原始串）。
- **新存档键**：仅 `tincan.guide`；未新增其它键 / 未改 `tincan.*` 结构；无外部资源 / 无网络 / 不写 `flashA`。

### C. 仓库内 QA 与开源收口（`3b4cfcc` / `961c2a1` / `b7edfcb`；合并 `a16dc62`）

- **`tools/qa/qa-daily2.mjs`**（905 行）：每日挑战 2.0，12 组 112 条断言；零依赖；默认候选 = 仓库根 `index.html`（由 `import.meta.url` 推算，无写死绝对路径）；`[candidateIndex.html]` 位置参数、`--out=DIR`、`--no-shots`、`--help`；结果 / 截图默认写 `<os.tmpdir()>/tincan-qa/daily2/`；静态资源从候选所在目录提供；`cdp-lite` 直接 `import` 仓库 `tools/cdp-lite.mjs`（16,808 B，SHA-256 `60DD5533387F85DEC7B683B91A02D92D5DE288FF746E2B02A62A0E579EA33F45`）。
- **`tools/qa/qa-modes.mjs`**（965 行）：模式层（周常 / Boss Rush / 无尽 / 模式面板 / 回归 / EN），12 组 122 条；默认候选同上；`--root=DIR`（默认候选目录）、`--baseline=FILE`（12.4–12.7 的 v47.2 基线，默认仓库根 `index.v47.2.0.html`，缺失时该组记 `SKIP` 不计 fail）；结果 / 截图默认写 `<os.tmpdir()>/tincan-qa/modes/`。
- **`tools/qa/README.md`**（120 行）：两条命令与全部参数、环境（Node ≥ 22 + 本机 Chrome/Edge，`CHROME` 可覆盖）、覆盖组两张表、输出位置、如何加断言、断言维护原则与已知边界。
- **`package.json`**（13 行）：`name:"tincan"`、`private:true`、`version:"48.0.0"`（元数据，构建 / 测试不读取）、`license:"MIT"`、无 `dependencies` / `devDependencies`；`scripts`：`build`=`node tools/build.mjs`、`check`=`node tools/build.mjs --check`、`test`=`node --test tools/build.test.mjs`、`qa`=`node tools/qa/qa-daily2.mjs && node tools/qa/qa-modes.mjs`。
- **`CONTRIBUTING.md`**（142 行）：项目结构、本地运行、改代码流程（改 `src/js/*.js` → build → `node --test` → `npm run qa` → 提交 `src/` + `index.html` + `src/snapshot.json`）、bump 清单（`src/template.html` title + `00-core.js` VER + `src/manifest.json` version；根 `manifest.json`、`sw.js`、`index.vX.Y.Z.html`、`tools/ci-smoke.mjs` 锚点；`package.json.version` 为元数据）、常见改动 → 模块、QA 断言维护原则、Issue / PR 模板与 CI、MIT 与素材、AI 辅助披露。
- **文档修正**（`b7edfcb`，6 文件 7 行 + `ENGINEERING_zh.md` §6.4）：「104 周」→「105 个 ISO 周（2026-W01…2027-W52）」；因 2026 有 53 个 ISO 周、2027 有 52 个，实测 105 周词缀最少出现 17 次（原 16），同批修正 `README.md`、`README.en.md`、`CHANGELOG_v48.0.0.md`、`GAMEPLAY_zh.md`、`KNOWN_LIMITATIONS_v48.0.0.md`、`RELEASE_NOTES_v48.0.0.md` 的相应行；`ENGINEERING_zh.md` 新增 `### 6.4 仓库内 QA（tools/qa）`。

### D. 平衡测量报告（仓库外 `v481/balance/REPORT.md`，不改源码）

- 内置 `?demo=1` bot Boss Rush 32 局（简单 8 / 普通 16 / 困难 8）**0 通关**（最多 3/5 关；0 timeout、0 异常、0 NaN）。
- AIM 对照 bot（页面注入输入、非内置）32 局 **4 通关，全部简单难度（4/8）**：144.48 / 178.48 / 189.02 / 209.12 s（中位 183.75、均值 180.28）→ **S×2、A×2**；普通 0/16、困难 0/8。
- 阈值结论：**维持** S≤180 s / A≤300 s / B≤450 s 与 `max(0, 1200−4×round(T))`（A 余量 ≥90.9 s；B/C 无样本；无「bot 轻松 S」）。
- 无尽深潜：w = 50 / 51 / 60 / 100 / 120 / 150 / 200 的 hp / spd / rate 实际倍率与 `__v48.endlessMods(w)` **21/21 一致**；w=120 快进 0 NaN / 0 异常 / 0 卡死（120 s 无敌 soak 推进到 wave 121）。
- 周常：105 周无禁配、无相邻同组合；11 条词缀 17–23 次；无序组合 48 种；当周（2026-W53）`no_dash + no_boss_tide`。
- **未改任何平衡数值**；无人类实战样本，真人校准仍待玩家反馈。

## Changed

- **`src/js/08-input.js`**（411 → 416 行）：`pollGamepad()` 在 `keysPanel` 分支（L231–234）之后新增 1 行 `if(typeof v481PadTick === 'function' && v481PadTick()) return;`；顶层新增 `clickOver(p)`（把原 `pointerdown` 内 `S.mode==='over'` 整段分派原样抽出，首行 `if(S.mode!=='over') return;`，段首调 `v481CardClick(p)`，再 `S.isDaily`（回放先于今日）→ `weekly|bossrush|endless → v48OverClick` → `overBtn(0)/overBtn(1)`）；`cv` 的 `pointerdown` 监听器 `if(S.mode==='over'){ clickOver(p); return; }`（其它分支未动）。
- **`src/js/52-main-draw.js`**（203 → 206 行）：`draw()` 的 title 分支、garage 分支、通用分支各追加 1 行 `if(typeof v481DrawPadFocus==='function') v481DrawPadFocus();`（画在 `overlay()` 之前）；`draw()` 在 `if(PORTRAIT){ drawRotateHint(); return; }` 之后追加 1 行 `if(typeof v481GuideTick==='function') v481GuideTick();`；`if(S.mode==='over') drawOver();` 之后追加 1 行 `if(S.mode==='over' && typeof v481DrawOverCardBtn==='function') v481DrawOverCardBtn();`。
- **`src/js/56-v48-modes.js`**（693 → 694 行）：`v48DrawModal()` 在 5 行 rows 循环之后、`uiBtn(L.close…)` 之前追加 1 行 `if(typeof v481DrawModesFooter === 'function') v481DrawModesFooter(L);`；未改 5 行 rows 的文案 / 坐标 / 点击。
- **模块编号**（`4932e83`）：`src/js/57-v48-themes.js` → `59-v48-themes.js`（占位 1 行 / 127 B 不变）、`src/js/58-main-loop.js` → `60-main-loop.js`（111 行 / 4,193 B，仅改名）；新增 `57-v481-gamepad.js`、`58-v481-share.js`；`src/manifest.json` 同步（61 模块，序号 00…60 连续）。
- **版本 bump**（`947ea3b`）：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version` → `v48.1.0`；`tools/ci-smoke.mjs` `EXPECTED_VERSION='v48.1.0'`、`EXPECTED_INDEX_SHA256=4D47D53E…44EE`、`EXPECTED_INDEX_BYTES=1128095`。
- **文档**：新增本版 `RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK / perf/PERF_SUMMARY_v48.1.0.md`；`README.md` / `README.en.md` 当前版本 → v48.1.0、模块数 59 → 61、加 v48.1 亮点与 docs 链接；`GAMEPLAY_zh.md` 追加 v48.1 章节并改掉「手柄不能操作菜单 / 面板」旧表述；`ENGINEERING_zh.md` 模块地图 59 → 61、新符号 / 钩子清单、QA 数字与命令更新；`ITCH_PAGE.md` 追加 §21 v48.1.0 上线记录（发布后已回填）；另新增 `docs/project/RELEASE_RECORD_v48.1.0.md` 发布记录。

## Fixed

- **周常抽样周数口径**：文档由「104 周」改为实测的 **105 个 ISO 周（2026-W01…2027-W52）**，并把由此不符的「最少 16 次」改为 **17 次**（`qa-modes` 2.4 实测 `{"min":17,"max":23}`，总次数 210 = 105×2）；`docs/ITCH_PAGE.md` 原文已是 105 周，未改。
- **`57-v481-gamepad.js` 的 `over` 焦点**（`3b0dd52`）：把结算屏右上角「成绩卡」chip 纳入手柄焦点（id `card`），并在 `qa481pad` 适配中追加 `card` 与 F3b 断言。
- **模块清单陈旧数**：`README.md` / `README.en.md` / `docs/ENGINEERING_zh.md` 的 59 模块与 `57-v48-themes.js / 58-main-loop.js` 旧编号统一更新为 61 模块新编号。
- **测试 / 夹具侧（非产品缺陷）**：见下节「测试适配」。

## Compatibility

- **玩法零改动**：`src/js/00–56` 除 `08-input.js`（tick 钩子 + `clickOver` 抽取 / 成绩卡点击）、`52-main-draw.js`（4 处绘制调用）、`56-v48-modes.js`（1 行 footer 调用）外未改；普通 Heat 0 局状态签名仍 `===` v46.0.0 基线（integration 1.3–1.5 逐字节通过）；成就 11 条、设置 19 行、`OPT.keys` 9 动作、军械库 11 件 295 徽章不变；`V48_MODS` / 深潜 / Boss Rush 阈值 / 时间奖励公式均未改。
- **新增 localStorage 键**：仅 `tincan.guide = {v:1, modesTip:1}`；`tincan.run / opt / ach / meta / asc / daily / daily.hist / daily2 / weekly / rush / endless / history / lang` 结构均未变。
- **v48.0.0 读 v48.1.0 存档**：`tincan.guide` 被忽略（无副作用）；成就 / 记录 / 设置照常读取；v48.1 的手柄焦点、成绩卡、模式面板底部进度在 v48.0.0 中不存在（自然消失）。
- **i18n**：`EN_V481P`（1 条）+ `EN_V481`（47 条）并入共享词典，`tr()` 整串查表；EN 下无汉字残留（qa_i18n 132/132、qa481ux EN 用例）。
- **PWA**：缓存名随发布提交 `27e17d1` 改为 `tincan-v48.1.0`（`CORE` 含 `./index.v48.1.0.html`），旧缓存 `tincan-v48.0.0` 在 activate 时清除；根 `manifest.json`（name `TINCAN 铁罐 v48.1.0`）/ `sw.js` 已更新为 v48.1.0。
- **手柄旧行为保留**：对局内移动 / 瞄准 / 开火 / 冲刺 / Start 暂停 / Back 视角仍走旧代码；标题默认焦点 `wave` 复刻「D-pad 左右改起点、A 开始」；`test-pad` 98/98 零适配。

## 测试适配（只改 harness 副本，不为过测改游戏行为）

| harness | 适配内容 |
|---|---|
| `qa_daily` T7 | 普通结算屏绘制文本集合剔除期望新增的 `'成绩卡'`（`V481_OVER_EXTRA = ['成绩卡']`）后仍与 v46.0.0 基线逐项一致；其余 88 项未动 → **89/89** |
| `qa-merged` access S5 | 模块数 59 → **61**（版本断言随 v48.1.0）→ **47/47** |
| `qa481ux` G1 | 版本断言 → `v48.1.0` → **58/58** |
| `qa481pad` over 焦点 | 焦点 ids 追加 `card`；新增 **F3b**：成绩卡 chip 在 `over` 上下文中按 A 触发保存且 `S.mode` 仍为 `over` → **112/112** |
| `qa-merged` / `qa-run` / `qa-new` 系列 | 路径与版本锚点 → `v48.1.0` / `1,128,095` / `4D47D53E…44EE`；`test-pad` 零断言改动（98/98） |

- 自测线内新增（仓库外）：pad 线 `test-pad481` 111 → Lead 最终候选 **112/112**（含 F3b）；ux 线 `test-ux481` **58/58**；tools 线 `npm run qa` = `pass=112` + `pass=122`。
- 最终候选全套回归（Lead r4 / r5，`v481/logs-r4/`、`v481/logs-r5/`）：`build --check` PASS、`build.test` 5/5；`verify-v481` **ALL PASS**（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；integration 64/64、extra 26/26、daily2 112/112、modes 122/122、pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99、pad481 112/112、ux481 58/58 → **真实产品缺陷 0**（r4 的 2 项失败为测试副本对 `release/src/snapshot.json` 的过期身份断言，r5 重跑转绿）。
