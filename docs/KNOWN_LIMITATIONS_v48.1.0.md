# KNOWN LIMITATIONS / 已知限制 v48.1.0

> 版本：**v48.1.0 · 2027-01-01 · 发布候选（local-ready）**（本地 `main` 最新提交 `3b0dd52`，未 push；用户确认发布后由发布负责人回填发布提交与线上数据）。候选入口 `index.html`（发布时另存 `index.v48.1.0.html`）＝ **1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，**61 个 src 模块**，scriptBytes 1,126,533（18,238 行）。
> 本文件只列 v48.1.0 的相对变化、范围外未做项与验证边界；v48.0.0 及更早的完整披露见 `docs/KNOWN_LIMITATIONS_v48.0.0.md`（并由其引用 `v47.2.0` / `v47.1.0` / `v47.0.0` / `v46.1.0` / `v46.0.0` / `v44.1.0`）。
> v48.0.0 的边界**全部继承**：主题 6「霜港」仍为占位（`59-v48-themes.js`，v49 计划）、无周榜 / 联网 / 云同步 / 后端、挑战码只编码日期（不防作弊）、回放不写每日记录 / 连续 / 徽章、周常与 Boss Rush 不发 `boss:20/30` / `wave:30/50` / `heat5:*` 徽章、无尽不发 Heat 解锁与 `asc_*`、多标签页读改写后写覆盖、英文 UI 未经英语母语审校等。本版**未**新增成就、设置行、按键动作或玩法数值。

## 一、手柄全菜单焦点（v48.1 新增）

- **不覆盖教程 / 引导遮罩**：`tutorialStep >= 0` 或 `TUT.active` 时 `v481PadCtx()` 返回 `''`、`v481PadTick()` 返回 `false`，不做焦点；教程与新手引导期间的选择 / 选卡仍由鼠标 / 触屏完成（沿用 `tutPlayClick` / `tutCardsClick`）。
- **不覆盖 `keysPanel` 改键**：按键设置子面板由 `08-input.js` 在 `v481PadTick` 之前先处理（Start / Back 关闭子面板），子面板内手柄 A 无动作，**手柄不能改键**，也不修改 `OPT.keys` 9 动作与重绑定界面。
- **不覆盖挑战码输入**：挑战码输入浮层是 HTML `<input>`（`v48CodeInputOpen` 为真时 `v481PadTick()` 清焦点并返回 `true` 吞掉手柄输入，避免 A 误开局）；文本输入仍需键盘 / 触屏（沿用 v48 边界）。
- **左摇杆连发计时**：按 60 fps 帧步进（`16.67 ms/tick`）计时——首延迟 250 ms、连发间隔 130 ms；60 Hz 下准确，高刷屏首延迟略短、低帧率略长。D-pad 四向边沿不受影响。
- **底部焦点提示 pill**：居中贴底（`hy = H − h − 6`，`h = 22`）；640×360 下与结算屏底部提示行 / 暂停面板底缘可能轻微重叠（半透明深底、文字仍可读、不阻挡操作，属已知观感项，已记录；无全屏闪、无新 `flashA`）。
- **焦点保留与清除**：鼠标 / 触屏点击不强制清除手柄焦点（保留上次焦点项）；`ctx` 变化或当前 id 不在列表时自动重置到该 ctx 的默认项；`padReset()` 可清状态。
- **B / Back 的范围**：`B` 在 `modes` / `panel` 关闭、`pause` / `garage` 走 `back` 项、`title` 焦点非默认时回 `wave`；**在 `cards` / `between` / `over` 无动作**（不误触选卡 / 下一波 / 结算）。`Back`（Select）键只在 `modes` / `panel` 当关闭用，其余上下文仍是 v47.2 的「切视角」（`OPT.yaw` 0↔40）。
- **导航取舍**：同方向最近项按「同行 / 同列优先 + 欧氏距离」，个别屏的到达顺序是空间最近而非阅读顺序（如暂停屏 `→` 在 `resume→retry→home` 间移动；`modes` 行 `→` 落到 `close`；选卡 `↓` 从卡片落到 `reroll`、锁定角标 `lock*` 由 `→` / 上下可达）。`over` 的 `card` 焦点追加在末尾，默认焦点仍是 `reset`。
- **设置行 A 语义**：slider 行 A = `optSet(id,+1)`（不点进度条，避免跳到条上取值）；toggle / cycle 行左右与 A 均 `optSet(id,1)`；`keys` 行 A 打开 `keysPanel`。`3D 渲染（gl）` 行 toggle 的实际结果取决于浏览器能否启用 GL。
- **无实体手柄实测**（继承 v47.2）：手柄菜单焦点只在 `simPad` 注入 + 标准映射代码路径下验证（`test-pad481` 112/112、`test-pad` 98/98）；热插拔仍靠每帧轮询，无震动 / 响应曲线 / 长按连发。

## 二、成绩分享卡（v48.1 新增）

- **系统字体、无字体嵌入**：成绩卡用 `'Segoe UI','Microsoft YaHei','PingFang SC','Noto Sans CJK SC',Arial` 绘制；Windows 实测中 / 英文均清晰；其它 OS 退到各自 sans-serif，版式按 `measureText` 自适应不溢出，但字形略有差异。
- **下载依赖 `<a download>` + dataURL**：`file://` / itch iframe / https 均可触发；若宿主 WebView 拦截下载或 `toDataURL` 失败，返回 `false` 并 toast「成绩卡生成失败，请截屏保存」/ EN `Could not build the score card — take a screenshot instead`（不抛错、不改状态）。**未做 Web Share / 剪贴板贴图 / 二维码**（不在本版范围）。
- **仅本机生成、无网络**：卡片由离屏 canvas 矢量绘制（含矢量铁罐插画），不加载外部图片 / 字体 / 脚本，不上传任何数据；无分享短链、无服务器。
- **无副作用、但也不持久化**：保存不改 `S.mode` / 分数 / 波次 / 击杀 / 存档；反之，卡片不写入任何存档、不进入战绩 / 历史，重新生成以当时结算屏状态为准。
- **摘要口径**：`v481RunSummary()` 的「今日最佳 / 近 7 日最佳 / 本周最佳 / 近 7 周最佳 / 该日回放最佳 / 本档最佳」读当前本机存档（`tincan.daily` / `daily2` / `weekly` / `rush` / `endless` / `ASC`），可能等同或区别于本次运行的分数；普通 Heat>0 的「最高分」取 `ASC.best[heat]`。`scoreText` 在 ≥100000 时走 `v48FmtScore` 简写（`123.4K` / `1.23M`），文件名与 `scoreVal` 用原始整数分。
- **文件名**：`tincan-<fileTag>-<YYYYMMDD>-<score>.png`，`fileTag ∈ normal / daily / replay / weekly / bossrush / endless`（回放为 `replay` 而非 `daily`）；`dateStr` 为结算当日日期（`v46DateStr()`），非回放日期（回放日期画在明细「日期 {date}」里）。
- **卡片版面**：当前以「模式胶囊 + 日期 + 副标题 + 大号分数 + 明细 + 页脚」呈现，summary 的 `title` 字段（`GAME OVER` / `ALL CLEAR` / `ENDLESS CLEAR` / `每日回放` / `周常挑战` / `连战中断` / `无尽通关`）未单独画在卡片上；EN 下品牌副标题为 `TIN CAN`。`cardRect` 与标题 / 分数 / 按钮不重叠（六态实测），但不随 `OPT.ui` 放大而移动（与结算布局同一坐标系）。
- **手柄可达性**：`over` 上下文的 `card` 焦点只有 `v481CardRect` / `v481CardClick` 存在时追加（本版恒存在）；非 `over` 屏不绘制 chip，`v481CardClick` 对非 `over` 安全返回 `false`。

## 三、解锁进度与首用引导（v48.1 新增）

- **`tincan.guide` 新键仅一次引导标记**：`{v:1, modesTip:1}`；清站点数据 / 换浏览器 / 换 origin（Pages、itch 页内、离线包三处 origin 不同）会再提示一次（预期）；写失败静默（不提示、不影响游戏）。不新增其它存档键，不改 `tincan.*` 结构。
- **引导时机**：只在标题出现且 `!v46Panel && !v48Modal && !paused && tutorialStep<0 && S.t>0.6`；面板 / 模式面板打开时不弹，关闭后补弹一次；`v481GuideTick` 在 title 每帧 `JSON.parse` 一次短串（开销可忽略）。
- **解锁进度口径**：`v481ModeProgress()` 的 `done` 取成就 `daily_done` / `boss_first` / `wave_20`；`bestWave` 为稳健口径——`tincan.history`（最多 10 条）最大 wave、局内 `S.wave`（非 title / garage）、`tincan.endless` 各档最大 wave 三者取最大，`wave_20` 已解锁时至少 20（防历史被挤出导致显示 <20）。**它不是独立的全历史最高波次统计**（不为此新增存档键）。
- **面板底部文字**：只列未解锁项（全部解锁显示「全部模式已解锁」），是说明文字不是可点击项；占用 `L.py+350 .. L.py+L.ph-12` 的底部空白区，可用高度 <24 px 或 9 px 仍超宽时置 `v46PanelOverflow` 并退化为不绘制 / 标记溢出；不改 5 行 rows 的文案 / 坐标 / 点击。
- **三视口实测**：640×360 / 844×390 / 2560×1600 不溢出、不压 rows；更小视口或 `OPT.ui` 放大到 1.4× 的极端组合未逐一实测（与 v47.2 设置面板同一类边界）。

## 四、平衡（v48.1 未改数值，只测量）

- **未做人类实战校准**：`v481/balance/REPORT.md` 全部数据来自自动机，无任何人类样本；Boss Rush 的 B / C 档（T>300 s）无样本，Heat 维度未测（Boss Rush 恒 `S.heat=0`）；周常词缀强弱无胜率数据；高波配装的无尽压力未测。**真人校准仍待玩家试玩反馈**。
- **bot 数据口径**：内置 `?demo=1` bot Boss Rush 32 局 **0 通关**（最多 3/5 关）；AIM 对照 bot（页面注入输入、非内置、明显强于 demo AI 仍弱于熟练人类）32 局 **4 通关，全部在简单难度（4/8）**，用时 144.48 / 178.48 / 189.02 / 209.12 s（中位 183.75、均值 180.28）→ S×2 / A×2；普通 0/16、困难 0/8。手动注入 bot 结果对 seed 敏感（同 seed 跨批次不完全一致：固定 `grnd()`，不固定 `Math.random` 与首帧真实 dt）。
- **阈值维持**：Boss Rush 评级维持 S≤180 s / A≤300 s / B≤450 s，通关时间奖励维持 `max(0, 1200 − 4×round(T))`（线性项在 T≥300 归零，B/C 档通关无时间奖励区分——已记录为设计取舍，无人类数据前不改）；无尽深潜倍率与实现 21/21 一致、w=120 快进无异常；周常 105 周无禁配、48 种组合。
- **可选文案建议未采纳**：平衡报告建议的「评级仅按通关用时，与难度无关」提示文案属可选改动，v48.1 未改任何游戏文案（除新增的进度 / 引导 / 成绩卡文案外）。

## 五、工程 / 开源收口

- **`tools/qa` 仍为本地验收，不进 CI**：`npm run qa` 需本机 Windows + Chrome / Edge + Node ≥ 22（`tools/cdp-lite.mjs` 的浏览器探测为 Windows 路径，`CHROME` 可覆盖）；CI 仍只跑 `build --check` + `build.test` + `tools/ci-smoke.mjs`。`qa-modes` 的 12.4–12.7 依赖仓库内 `index.v47.2.0.html`，缺失时记 `SKIP` 不计 fail。
- **`package.json.version` 为元数据**：仍为 `48.0.0`（构建 / 测试不读取；按 `CONTRIBUTING.md` 约定发版时与 `src/manifest.json` 同步为 `48.1.0`）。`private:true`，未发布到 npm。
- **根 `manifest.json` / `sw.js`**：候选仓库中仍为 v48.0.0（`TINCAN 铁罐 v48.0.0`、`CACHE='tincan-v48.0.0'`）；发布时由发布方更新为 v48.1.0（`tincan-v48.1.0`、`CORE` 含 `./index.v48.1.0.html`），旧缓存在 activate 时清除。`index.v48.1.0.html` 副本与 `dist/TINCAN-v48.1.0.zip` 亦在发布时生成——**待回填**。
- **`CONTRIBUTING.md` 的 AI 辅助披露**为中性表述（使用 AI 编程助手 / 自动化代理作辅助、维护者审核负责）；未虚构 README 引文。
- **周数口径修正为 105 个 ISO 周**（2026 有 53 个 ISO 周、2027 有 52 个；2026-W01…2027-W52），词缀最少出现 17 次；仅改文档 6 文件 7 行 + `ENGINEERING_zh.md` §6.4，未改游戏抽样逻辑。

## 六、性能与验证边界

- **性能复测（已完成两轮，见 `docs/perf/PERF_SUMMARY_v48.1.0.md`）**：60 s live 两轮（`v481/perf/raw/v48.1-release-r1.summary.json` 与 `v48.1-release-b-r1.summary.json`）：avgFps **234.37 / 235.53**（基线 v48.0.0 236.22；−0.8% / −0.3%）、frame dt p50/p95/p99 与基线相同（4.2/4.3/4.3 ms）、p99.9 **50.0 / 41.7 ms**（基线 37.4；由 14 / 7 个 50–70 ms 稀疏长帧驱动，两轮自身波动 14→7，属环境噪声）、max 166.7 / 170.7 ms、work mean 1.83 / 1.53 ms（基线 1.82）、heap max 29.39 / 28.77 MB、pageErrors 0 / 0、loadMs 5,026 / 4,725。结论：**与 v48.0.0 持平、无可见回归**；仍仅 2 轮采样，未覆盖 wave 10+ BOSS、长局、移动端 / 低端机、2D 回退与新模式专项。
- **v48.1 新增每帧开销（静态审阅；两轮采样未见对局内回归）**：`v481PadTick()` 仅 `PAD.connected` 且处于菜单上下文时工作（`v481PadCtx()` 在对局内先返回 `''` 并 `return false`）；`v481DrawPadFocus()` 仅在焦点开启时绘制一次焦点环 + 底部 pill；`v481GuideTick()` 只在 `title` 每帧读一次 `tincan.guide` 短串（`JSON.parse`）；`v481DrawOverCardBtn()` 仅在 `over` 屏；成绩卡 PNG 仅在点击时生成一次（1200×630 离屏 canvas）；`v481DrawModesFooter()` 仅模式面板打开时。无新增全屏闪 / 频闪，无新外部资源。
- **验证口径**：最终候选 `1,128,095 B / 4D47D53E…44EE` 上 `build --check` PASS、`build.test` 5/5、`verify-v481` ALL PASS（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；integration 64/64、extra 26/26、daily2 112/112、modes 122/122、pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99、**新** pad481 112/112、**新** ux481 58/58；日志在 `v481/logs-r4/`、`v481/logs-r5/`。既有 harness 适配点均为测试副本的过期假设 / 身份断言（见 `CHANGELOG_v48.1.0.md`「测试适配」），**未为过测改动游戏行为**。
- **未覆盖**：无实体手柄；移动端 / 低端机 / 2D 回退下的手柄焦点与成绩卡渲染未单独实测；60 s live（待采样）按惯例只到 wave 1–6，不覆盖第 10 波起 BOSS 战逐帧；长局、周常 / Boss Rush / 无尽专项性能未复测。

## 七、继承边界（v48.0.0 全部继承，摘要）

- **主题 6「霜港」未做**：`src/js/59-v48-themes.js` 为 1 行 / 127 B 占位（原 `57-v48-themes.js` 编号让位），v49 计划；v48.1 不碰。
- **周榜 / 联网 / 云同步 / 账号 / 后端防作弊**：无；每日挑战、周常、Boss Rush、无尽全部纯本地；挑战码只编码日期（20 bit 校验，不是防作弊）。
- **v48 模式边界**：v48 起每日带 1 条词缀（同一日期与 v47.x 不再逐位相同）；回放不写 `tincan.daily` / `.hist`、不推进连续、不发徽章、不解锁 `daily_done`；周常 / Boss Rush 不发 BOSS / 波次 / heat 徽章、不解锁 Heat（`no_boss_tide` 周无 BOSS 自然拿不到首通）；无尽不发 Heat 解锁与 `asc_*`、续玩沿用 `tincan.run` 不存 grid、结算无「继续」；`tight_draft` 换一批限次只约束常规清波抽卡；无尽深潜 50 波后启动（w=51 起 L=1）、200 波封顶。
- **界面 / 输入**：`M` 为固定快捷键，不进 `OPT.keys` 重绑定；模式面板 / 每日 tab / 输入浮层在 v48.0.0 中不可手柄到达——**v48.1 起模式面板、成就面板三 tab（含每日 tab 的复制 / 输入挑战码按钮）已可用手柄操作**，仅输入挑战码浮层、`keysPanel` 改键、教程 / 引导遮罩仍需键盘 / 触屏；触屏输入依赖系统软键盘，横屏小视口软键盘遮挡未实测。
- **存档 / 兼容**：`tincan.daily / daily.hist / ach / meta / asc / opt / lang / history` 结构与 v48.0.0 相同；v48.0.0 读 v48.1.0 存档时 `tincan.guide` 被忽略不崩；多标签页读改写后写覆盖；`tincan.daily.hist` 与 `tincan.daily2` 日期表只留最近 7 天；`tincan.weekly` 留 8 周。
- **v47.2.0 / v47.1.0 / v47.0.0 / v46.1.0 / v46.0.0 / v44.1.0 的未闭合项全部继承**：色弱只重映射 `enemyAlert` 一族、减少闪屏覆盖 10 处绘制点、设置 19 行小横屏行高约 15.4 px 偏密、wilds 极端构筑观察项、mire Easy +13.3% 偏上沿、精英悬赏无持久悬赏环、新底盘 / 附件 3D 无专属贴饰、新 BOSS 色值未经美术签字、FX 已知 WARN、36 局长测 / 显存未闭合项、换波整备 56–64 ms 停顿、约 23.5 MB 画布 / 纹理缓存等，详见 `docs/KNOWN_LIMITATIONS_v48.0.0.md` §十 与 `docs/KNOWN_LIMITATIONS_v47.2.0.md`。
- **英文 UI**：v48.1 新文案全部中英整串并通过自动化 EN 用例（qa_i18n 132/132、qa481ux EN），整体仍未经英语母语审校（继承 v47.2 / v48 边界）；`SETTINGS` / `PAUSED` 面板标题仍为英文（既有风格）。

## 八、未做（留待后续）

- 主题 6「霜港」（v49 计划）；周榜 / 联网 / 云同步 / 账号；后端防作弊 / 签名。
- 手柄：教程 / 引导遮罩、`keysPanel` 改键、挑战码输入；震动 / 响应曲线；实体手柄实测。
- 成绩卡：Web Share / 剪贴板贴图 / 自定义主题；卡片版式未单独绘制 title 字样。
- 更多词缀 / 更多模式 / 音乐扩展；任何平衡数值调整（无人类数据前不做）。
- 新成就 / 新设置行 / 新按键动作（保持 11 / 19 / 9）。
