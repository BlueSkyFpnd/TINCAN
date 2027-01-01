# KNOWN LIMITATIONS / 已知限制 v48.0.0

> 发布版本：**v48.0.0 · 2026-12-31（凌晨）**。入口 `index.html` = `index.v48.0.0.html`（**1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`，59 个 src 模块，scriptBytes 1,074,732）。
> 本文件只列 v48.0.0 的相对变化、范围外未做项与验证边界；v47.2.0 及更早的完整披露见 `docs/KNOWN_LIMITATIONS_v47.2.0.md`（并由其引用 `v47.1.0` / `v47.0.0` / `v46.1.0` / `v46.0.0` / `v44.1.0`）。
> v47.2.0 的边界全部继承：手柄仅覆盖局内 + 标题（菜单 / 选卡 / 面板仍需鼠标 / 键盘 / 触屏）、无实体手柄实测、按键重绑定固定键与固定别名不变、色弱只重映射 `enemyAlert` 一族、减少闪屏覆盖 10 处绘制点、设置 19 行在小横屏行高约 15.4px 偏密。本版**未**新增手柄焦点、未改设置行数、未新增成就。

## 一、每日挑战 2.0（挑战码 / 词缀 / 回放）

- **挑战码只证明日期**：`TINCAN-YYYYMMDD-XXXX` 仅由日期 + 4 位校验（FNV-1a 32bit over `"TINCAN-DAILY2|"+date8` 的低 20 bit）组成，**不是防作弊**——任何人都能算出任意日期的合法挑战码；校验 20 bit 意味着手改一个字符仍有 1/2^20 概率误判为合法（文案为「挑战码校验失败，请核对」）。无周榜、无联网、无服务器校验、无云同步，纯本地。
- **回放窗口 7 天**：只接受今天及之前 7 天内的日期（`V48_CODE_MAX_AGE_DAYS=7`，与 `tincan.daily.hist` 保留 7 天对齐）；更早 → 「挑战码已过期（仅可回放最近 7 天）」；未来日期 → 「不能挑战未来的日期」；日期必须在 2025–2099 且真实存在。
- **v48 起每日带词缀（设计变化，非缺陷）**：每日固定为 6 条 D 级词缀之一（`elite_watch / altar_plus / heavy_shells / light_treads / iron_skin / no_dash`），由日期哈希决定（整局只读、零 `grnd`）。因此**同一日期的每日成绩 / 体验与 v47.x 不再逐位相同**；每日与普通难度（`OPT.diff=1`）、Heat 0、第 1 波、无跳波 / 无芯片的既有口径不变。回放历史日期时使用该日期自己的词缀。
- **回放局不写每日记录**：回放只写 `tincan.daily2.replay[date]` / `prev[date]` / `bestWave[date]` 与 `tincan.history` 条目（`mode:'daily'`、`replay:1`）；**不写** `tincan.daily` / `tincan.daily.hist`、不推进连续、不发 `daily:<date>` / `streak:*` / `weekgoal:*` 徽章、不解锁 `daily_done`。仍走 `v46CheckAch()` 与 `v47MetaOnRunOver()`——回放局里达成的波次类成就 / `wave:30/50` 等仍按既有触发点发放。回放结算界面标明「回放不写入每日记录与连续天数 · 仅记录回放最佳」。
- **连续 / 周目标**：`tincan.daily2` 的 `streak.cur` 只按「今天是新的一天」推进（同日多局只加 `week.runs`、`best` 取 max）；隔一天未打则下次结算重置为 1、`best` 保留。`week` 按 ISO 周（周四规则）懒重置：`2026-12-28` → `2026-W53`、`2027-01-04` → `2027-W01`。`streak:3/7/14` 由 `v47MetaGrant` 幂等发放（+10/+25/+50），`weekgoal:<YYYY-Www>` 每周一次（+15）；它们都建立在既有每日结算 `daily:<date>` +5 之外。周目标只统计「今日局」完成天数，回放不计入。
- **存档容量**：`tincan.daily2` 的 `prev / bestWave / replay` 只保留最近 7 个日期键；`seen` 只存引导标记。坏 JSON / 非法字段回落默认（`parseInt||0` 截断、负值→0、`last` 非 8 位→''）；localStorage 写失败静默（不提示、不影响游戏）。
- **输入浮层是 HTML `<input>`（非画布）**：依赖 DOM 输入事件与焦点；在极少数嵌入式 WebView / 无输入法的环境里，键盘输入可能需先点一下输入框（浮层打开时已自动 `focus()`）；`blur` 延迟 40ms 关闭并吞掉浮层外点击，属有意的「点外面就取消」行为。浮层打开期间全键盘隔离（Space / Enter / M 不触发游戏动作），`maxlength=32` 仅限制原始输入长度，归一化后仍需通过 `^\d{8}[0-9A-Z]{4}$`。
- **每日 tab 版面**：三 tab 等宽 `min(96,(pw-52-16)/3)`；640×360 / 844×390 / 2560×1600 实测不溢出（`v46PanelOverflow` 兜底）；更小视口或 `OPT.ui` 放大到 1.4 倍时的极端组合未逐一实测（与 v47.2 设置面板同一类边界）。

## 二、模式公共层与 11 条词缀

- **词缀只来自每日（1 条 D 级）与周常（2 条）**：普通、无尽、Boss Rush、每日回放之外的任何入口都不会带词缀；`S.mods` 默认 `[]`，`v48Mod(id)` 空数组时恒 false、`v48ApplyStartMods()` 空词缀直接 return（零副作用）。
- **`drop` 波型不进标准循环**：`WAVE_TYPES.drop` 只在周常词缀 `drop_ops` 下把 `rush` 波改成 `drop`（标准 / 每日 / 无尽 / Boss Rush 的 `waveTypeFor` 结果不变）。空降落点为场内可站格（非砖 / 钢 / 水）且离玩家 ≥170px，48 次取样失败回落 `freeSpot(170,false)`——极端拥挤地图下可能略偏离期望距离；入场环沿用 0.85s 既有机制。
- **`tight_draft` 的「换一批」限次只约束常规清波抽卡**：`S.v48Reroll={w,n}` 每波最多 2 次（第 3 次 toast「每波最多换 2 次」，不改卡、不保存）；**不约束事件额外抽卡**（祭坛 / 补给箱等额外抽卡流照旧）；`nextWave` 时重置。
- **`elite_watch`**：第 6 / 12 / 18 / 24… 个常规敌人（跳过 BOSS、不覆盖别人已写的 affix）按 `swift → shield → burst → split` 轮换；不耗 `grnd`；总数量 <6 的波自然没有带词缀敌人。
- **`no_boss_tide`**：要塞波不 push BOSS、`n=round(n*1.5)`、`maxN+=4`（上限 30），清波奖励仍走 `picksForWave(wave)`（Heat 0 的 BOSS 波 = 3 次）；`S.waveType` 仍为 `'fortress'`（Boss 横幅文案沿用既有）。**因此该周没有 BOSS**：周常首通徽章与 BOSS 类成就自然拿不到（见 §三）。
- **`bounty_rush`**：事件波必为精英悬赏；押金 150 / 奖励 200 / 下波多抽 1 张卡的口径不变；`score<150` 仍禁用「接单」。
- **模式面板 / chip**：未解锁行点击只 toast 条件原文、不启动；解锁条件读 `tincan.ach.unlocked`（`daily_done` / `boss_first` / `wave_20`）。窄屏 chip 按第二行按钮左界收窄（实测 640×360 / 844×390 为 89 / 88 / 96 宽，不与标题控件相交）；`M` 为**固定快捷键**，不进 `OPT.keys` 重绑定；面板打开时 `M` 仅在 modes ↔ 空 之间切换，`Esc` / `P` 关闭。面板不拦截滚轮 / 触屏手势，也不改 OPT。
- **`glass_cannon`**：开局 `P.dmg=round(dmg×1.5×10)/10`、`hurtPlayer` 受伤 ×2（`Math.max(1,dmg)*2`）；每日池一次只取 1 条，不会出现组合；周常禁配表（`v48mBannedPair`）已禁 `iron_skin+glass_cannon` 与 `no_dash+light_treads`，因此 105 个 ISO 周（2026-W01…2027-W52）实测无这两组配对。

## 三、周常挑战（`weekly`）

- **固定普通难度 + Heat 0**：进入时临时把 `OPT.diff=1`，退出（结算返回 / 暂停 home / 整备 home / 标题）时由 `v48ExitAlt()` 恢复原值；期间玩家原有的难度选择不会丢，但若在周常局中异常中断（刷新 / 关页）则按一般模式状态处理（`OPT.diff` 不回写，`S` 重建）。**无跳波、无芯片**：`jumpTo` 非 `normal` 一律 false，暂停无跳波行，整备 chips 为空。
- **不写 `tincan.run`**：周常不写续玩档，玩家原本的普通续玩档被保留（`v48NoRunSave()` 守卫 `saveRun / clearRunSave`）；刷新即丢当前周常进度（`tincan.weekly` 中已结算的 `best/runs` 保留）。不写 `tincan.best` / `tincan.asc.best`。
- **不发徽章 / 不解锁 Heat**：`v47MetaOnBoss` 对 weekly / bossrush 直接 return，Heat 解锁只在 `S.kind==='normal'`；因此周常**不发** `boss:20/30`、`wave:30/50`、`heat5:*` 徽章（完成波次 30 / 50 的 wave 类成就也走 `v47MetaOnRunOver` 的 gate，周常不触发）；仅击杀第 10 波 BOSS → `weekly:<wk>` 徽章 +10（周幂等）。`S._v48Cleared=1` 后结算写 `cleared:1`。
- **`no_boss_tide` 周的已知后果**：该周两词缀之一为「无主之潮」时，第 10 波（要塞波）没有 BOSS → 无法触发 `weekly:<wk>` 首通徽章与 `boss_first` / `boss:*` 等 BOSS 成就（词缀本身的设计结果，不是 bug）；`weeks[wk].cleared` 只由第 10 波 BOSS 击杀置 1，因此该周 `cleared` 恒 0。
- **周次与种子**：`v48WeekMods(wk)` 是纯函数，自 `2026-W01` 锚点逐周累积保证「相邻周组合不同」；锚点之前或超长跨度的周回退为单周选取（只保证互异 / 无禁配）。105 个 ISO 周（2026-W01…2027-W52）实测 11 条词缀各出现 ≥8 次（最小 17 次）、相邻周相同组合 0；扩展 300 周相邻相同 0。`tincan.weekly.weeks` 只留最近 8 周（按 `YYYY-Www` 字符串排序裁旧）。结算页「近 7 周最佳」取最近 7 个周键的 `best` 最大值。
- **复制成绩**：周常复制文案含周次与两词缀（`TINCAN 周常 {wk} · 词缀 {a}+{b} · …`）；剪贴板不可用走 `v46LegacyCopy` 兜底与 toast（成功 / 失败沿用 `V46_TXT.copyOk/copyFail`）。

## 四、Boss Rush（`bossrush`）

- **不计入 Heat 解锁与 BOSS/波次徽章**：BOSS 击杀不参与 `v47AscUnlock`（仅 normal）、`v47MetaOnBoss` 在 bossrush return → 不发 `boss:20/30`、`wave:30/50`、`heat5:*`；通用成就（如 `boss_first`、`first_blood` 等按既有击杀触发点）照常自然解锁。`rush:clear` 徽章 +20 一次性（`v47MetaGrant` 幂等 key）。这是刻意的：连战是「独立挑战」，不应成为刷 Heat 解锁的捷径。
- **规则细节**：开局 `lives=1` + 3 张草稿选 1；每关清场后 3 张选 1（`runPicks=1`、`v47CardCount()=3`），选完回满血、`lives=min(3,lives+1)`、进入下一关；`lives=1` 首死复活（回满血）→ 再死才「连战中断」。`OPT.diff` 保持玩家当前档（连战各关都按该档），`S.heat=0`。
- **计时**：`S.brT` 只在 `S.kind==='bossrush' && S.mode==='play'` 时按真实 `dt` 累加（hitstop 缩放之前），选卡 / BOSS 未清场 / 暂停不计；`t=round(brT)`（整数秒）用于评级与时间奖励。**评级 S ≤180s / A ≤300s / B ≤450s / C 其余**；通关 `S.score += 1000 + max(0, 1200 − 4t)`（300s 起时间奖励 0）；`S.score` 硬顶 999,999,999。
- **记录**：`tincan.rush.best[String(OPT.diff|0)]` 三个档位（简单 / 普通 / 困难各一），更优 = `cleared` 优先、再 `score`（失败记录 `cleared:0、rank:'—'`，不会覆盖已通关记录）；`stage` clamp 0..4。`v48RushFinish` 有 `S._rushDone` 幂等；同一局重复触发不重复加分。重开再通关徽章不叠加。
- **结算界面**：通关标题 `ALL CLEAR`、失败「连战中断」；`评级 {r} · 用时 {t} · 得分 {score} · 最佳 {bs}（{br}） · 到达 {st}/5`；按钮 `再来一次 / 返回标题`；提示 `5 关连战 · 计时评级 S/A/B/C`。连战不写 `tincan.run / tincan.best / tincan.asc.best`；`tincan.history` 条目 `mode:'rush'`。
- **HUD**：计时块位于暂停键右侧 8px（`x=W/2+30`，`mm:ss` 在 y=28、`{stage+1}/5` 在 y=46），W 为逻辑宽；v47.2 暂停键在顶部正中，故未放在「顶部居中」。
- **事件关闭**：`evtOnEnterBetween` 对 bossrush 直接 return（连战中没有补给箱 / 祭坛 / 精英悬赏面板）。

## 五、无尽模式（`endless`）

- **不发 Heat 解锁与 `asc_*` 成就**：`v47MetaOnRunOver` 对 endless 照常（`wave:30/50` 照发），`v47MetaOnBoss` 对 endless 不 return（`boss:20/30`、`heat5:*` 照发）；但 `v47AscUnlock` 只在 `S.kind==='normal'`，所以**无尽不解锁 Heat、不发 `asc_*` 成就**。无尽最佳记录不写 `tincan.best / tincan.asc.best`，只写 `tincan.endless.best`。
- **33 个档位**：`tincan.endless.best['d-h']`，`d` 取 `OPT.diff|0`（0..2），`h` 取 `heatOn()`（0..10，Heat 未解锁恒 0）；读档正则 `^[0-2]-(10|[0-9])$`，非法键丢弃；`wave` clamp 0..200、`score` ≤ 999,999,999、`kills ≥ 0`。更优 = `wave` 大者、同波比 `score`。
- **续玩口径**：无尽**写 `tincan.run`**（`kind:'endless'`，`restoreRun` 保留 `kind / mods / heat`，刷新后可点「继续」恢复）；但 `tincan.run` 沿用标准模式的存档口径（**不存 grid**）与既有读档行为——与普通续玩相同的已知限制（地图碎片 / 网格按既有方式重建，属 v46 既有边界，非 v48 新增）。
- **禁跳波、无芯片、无「继续」**：`jumpTo` 对非 normal 返回 false；暂停 `showJump=false`；整备 chips 为空；结算只有 [重新开始][返回标题]（死亡与 200 波封顶都一样）——**「无『继续』」指无尽结算页没有标准模式那种「继续 第 N 波」按钮**；无尽续玩走的是刷新 / 标题后的 `tincan.run` 读取（`kind:'endless'`）。
- **200 波封顶**：清场且 `S.wave>=200` → `v48EndlessFinish()`（`S.endlessClear=1`、写记录、`v46HistPut`、`S.mode='over'`、`clearRunSave()`、`SFX.clear()`）；`nextWave` 越界（>200）也直接 finish 并 return（防御，不推进、不重复记录）；封顶后 `devJump(201)` 不再生效。结算标题 `ENDLESS CLEAR` + 「通关」。
- **深潜只在 50 波后**：`L(w)=clamp(floor((w-1)/10)-4,0,15)`；w≤50 → L=0（无任何乘数）；51–60 → 1；61–70 → 2；…；191–200 → 15。敌 HP ×1.06^L（**上限 1e7**，含 BOSS；`makeEnemy` 在 `*df.hp` / BOSS `bossHp` 之后乘）；每波数量 `+ceil(L/4)`（L=1..4 → +1，L=7 → +2，L=15 → +4；`maxN ≤ 30`，即 `maxN=min(30,maxN+4)`、`n=clamp(n,2,maxN)`）；敌移速 ×1.01^L；敌开火间隔 ×(1−0.01L)（L=15 → ×0.85）。无参 helper 仅 `S.kind==='endless'` 生效，其余模式恒等 ×1（普通局逐位不变）。
- **分数**：`S.score` 在 `killEnemy` 与 `update` 硬顶 999,999,999；`v48FmtScore` 仅在无尽且 `score ≥ 100000` 时用于 HUD 分数行（`123.4K` / `1.23M`；`99999` 仍原值、`999.99M` 上限），结算行仍显示原始整数分。
- **测试钩子**：`__v48.devJump(w)` 仅 `S.kind==='endless'` 时生效（`S.wave=w-1; nextWave()`），非无尽拒绝；`__v48.endlessMods(w)` 为纯函数。这两个是调试 / QA 钩子，不是玩家功能。
- **随机种子**：无尽可用 `?seed` 指定，否则每局随机（`Date.now() ^ random`，非 0）；曲目平衡未做人类实战校准。

## 六、界面 / 输入 / 无障碍

- **手柄仍不能操作模式面板 / 每日 tab**：沿用 v47.2「局内 + 标题可达，菜单 / 面板需鼠标 / 键盘 / 触屏」的现状——标题「模式」chip、模式面板 5 行、成就面板第三 tab「每日」、挑战码输入浮层均无手柄焦点 / 按键映射。`M` 是固定快捷键，**不进 `OPT.keys` 重绑定**（9 个动作不变）。
- **触屏**：模式面板 / 每日 tab / 输入浮层走既有 pointer 事件（可点）；挑战码输入依赖系统软键盘，横屏小视口下软键盘遮挡输入框的情况未实测。
- **无新增全屏闪白 / 频闪**：v48 没有新增 `flashA` 叠层或循环闪烁；新 UI 的错误 / 锁定状态均带文字或「✕」字形，不只靠颜色。
- **i18n**：全部新文案中英整串（`EN_V48D` 48 条、`EN_V48M` 约 80 条键值），qa_i18n 与新增 harness 的 EN 用例验证无汉字残留；但英文 UI 整体仍未经英语母语审校（继承 v47.2 边界）。
- **整备界面**：`S.kind!=='normal'`（含每日、周常、Boss Rush、无尽）时 chips 为空、不显示跳波芯片；`showJump` 仅普通非每日局为真。周常 / 连战 / 无尽的暂停菜单布局与普通局行数一致（19 行设置未变）。
- **`v46Panel` / `v48Modal` 互斥**：打开模式面板不强制关闭成就面板（沿用 `v46Panel` 既有行为；模式面板绘制在 `drawTitle` 中 `if(v46Panel) drawV46Panel();` 之后）；若两者同时处于打开状态，点击首先命中 `v48ClickModal`。`v48Modal==='code'` 时 `v48ClickModal` 直接 return（由 HTML 浮层接管）。

## 七、存档与兼容

- **新增 localStorage 键**：`tincan.daily2`、`tincan.weekly`、`tincan.rush`、`tincan.endless`（旧版忽略不崩）。`tincan.run` 增 `kind / mods / v48Reroll` 三个可选字段（旧档缺省 `normal / [] / null`）。`tincan.history` 条目新增 `mode` 值 `weekly / endless / rush`（daily / normal 既有）与可选 `replay:1`；`tincan.daily` / `tincan.daily.hist` 结构未变。`tincan.opt`、`tincan.ach`、`tincan.meta`、`tincan.asc`、`tincan.lang` 未改。
- **v47.2.0 读 v48 存档**：未知键忽略不崩；`tincan.daily/.hist` 结构未变；新徽章 key（`streak:3/7/14`、`weekgoal:<YYYY-Www>`、`weekly:<wk>`、`rush:clear`）留在 `tincan.meta.granted` 中被旧版忽略、不重复发；`tincan.history` 中的 `weekly / endless / rush` 条目在旧版按普通模式显示（仅文案差异）；`tincan.run` 中 `kind:'endless'` 的续玩档在旧版按普通局恢复（`mods / kind` 被忽略，`v48Reroll` 被忽略）。**回退后 v48 产生的记录不再显示但保留在本地**（重新升级后恢复可见）。
- **多标签页**：读改写后写覆盖（同 v46 既有，无跨标签同步 / 锁）；同时开两个标签页玩每日 / 周常 / 无尽时，后写的一方覆盖 `best` 等字段。
- **`tincan.run` 里的 `v48Reroll`**：`tight_draft` 的换一批计数随档保存（`{w,n}`），`restoreRun` 恢复；旧档无此字段 → `null`（下次 `nextWave` 重建）。
- **版本号升级时的 PWA 缓存**：`tincan-v48.0.0` 与 `tincan-v47.2.0` 缓存名不同，二者不会互相复用；回退时旧客户端首次需刷新一两次完成 SW 切换（见 `ROLLBACK_v48.0.0.md`）。`manifest.json` / `sw.js` 由发布方更新，不属于本版源码构建产物。

## 八、性能与验证边界

- **60s live 采样**：最终候选 `1,076,294 B / 5B3E3754…C9486` 的 round 1 结果为（`v48/v480/perf/raw/v48.0-release-r1.summary.json`）：avgFps **236.22**、p99.9 **37.4ms**、max **187.5ms**（wave 1 早期单发回调外停顿）、frames 14,203、wave 6、长帧 3、longtasks 4、work mean 1.82ms、heap max 29.29MB、pageErrors **0**；v47.2.0 基线（空载复测）为 avgFps **236.01**、p99.9 **37.6ms**、max **166.6ms**、frames 14,222、wave 6、work mean 1.35ms、长帧 6、longtasks 7、pageErrors **0**。**仅单轮采样（开了 profile），未做第二轮空载复测**；work mean 的 +0.47ms 如实记录，不作归因。采样配置沿用 `demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`、seed 43、2560×1600。详表见 `docs/perf/PERF_SUMMARY_v48.0.0.md`。
- **未覆盖**：60s demo 只跑到 wave 1–6，**未覆盖第 10 波起 BOSS 战逐帧**；周常 / Boss Rush / 无尽 / 每日词缀的专项性能未单独采样（只测了功能与零异常）。本版新增每帧工作为常量级：`v48Mod` 布尔查表（空词缀短路）、`v48WaveTypeFor` 一次字符串比较、`S.brT += dt` 一次加法、深潜 helper 只在 `makeEnemy` / `nextWave` 调用、`v48FmtScore` 只在无尽 HUD 分数行。长局、低端机、移动端、2D 回退性能未复测。
- **验证口径**：新 QA（`qa_v48_daily2` 112/112、`qa_v48_modes` 122/122）与既有回归（integration 64/64、extra 26/26、pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99）全部在最终候选上运行；`verify-v48` = qa_daily 89/89 + qa_i18n 132/132 + ci-smoke 13/13 → ALL PASS。既有 harness 的适配点（qa_daily T5/T6/T7、qa_i18n A12/E1、access S5、elite H2、armory2 S1）均为测试脚本的过期假设 / 夹具，**未为过测改动游戏行为**。
- **公开仓库回归测试**：仍只有 `tools/build.test.mjs`（T1–T5）+ CI `tools/ci-smoke.mjs`（13 项）；特性 / 双语 / 视觉 QA harness 在仓库外本机工作区（`v48/v480/qa-new/`、`qa-merged/`、`eng/verify-v48.mjs`），不进 CI。
- **平衡**：周常词缀组合（11 取 2）、深潜曲线（1.06^L / 1.01^L / 1−0.01L / +ceil(L/4)）、Boss Rush 评级阈值（180 / 300 / 450s）与时间奖励（1200 − 4t）均为设计取值 + 自动机 / 形态验证，**未经人类实战平衡校准**；`no_boss_tide` 的 ×1.5 基数按设计稿字面实现（wave 10：9 → 12；wave 30：20 → 29）。

## 九、未做（留待后续）

- **主题 6「霜港」**：`src/js/57-v48-themes.js` 为 1 行 / 127 B 占位，v49 计划；v48 不碰。
- **周榜 / 联网 / 云同步 / 账号**：无；每日挑战与模式记录全部纯本地。
- **后端防作弊**：挑战码不防作弊（设计如此）；没有服务器校验、没有签名。
- **手柄焦点系统**：v48 未新增（沿用 v47.2 现状）；模式面板 / 每日 tab / 输入浮层不可用手柄到达。
- **新成就 / 新设置行 / 新按键动作**：均未新增（成就 11、设置 19 行、`OPT.keys` 9 动作）。
- **更多词缀效果**：`V48_MODS` 11 条已全部落地（6 条每日池 + 5 条周常池）；没有更多。
- **音乐扩展、更多模式**：未做。

## 十、继承边界

- v47.2.0 的已知边界（手柄覆盖范围 / 无实体手柄实测 / 热插拔轮询 / 色弱只覆盖 `enemyAlert` 一族 / 减少闪屏 10 处绘制点 / 设置 19 行小屏偏密 / wilds 极端构筑观察项 / mire Easy +13.3% 偏上沿 / 平衡为估算模型 + 自动机）**全部继承**，详见 `docs/KNOWN_LIMITATIONS_v47.2.0.md`。
- v47.1.0 / v47.0.0 / v46.1.0 / v46.0.0 / v44.1.0 的未闭合项（精英悬赏无持久悬赏环、新底盘 / 附件 3D 无专属贴饰、新 BOSS 色值未经美术签字、FX 已知 WARN、36 局长测 / 显存未闭合项、换波整备 56–64ms 停顿、~23.5MB 画布缓存）继续保留，不再逐条重复。
