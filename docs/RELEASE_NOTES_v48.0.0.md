# TINCAN v48.0.0 发布说明

> 发布日期：2026-12-31（凌晨） · 类型：每日挑战 2.0（挑战码 / 回放 / 每日词缀 / 连续与周目标）+ 模式公共层（11 条词缀 / 周常挑战 / Boss Rush / 无尽模式 / 空降波型）
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan
> 基线：v47.2.0（`index.v47.2.0.html` 989,736 字节 / `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`）；本版入口 `index.html` = `index.v48.0.0.html`（**1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`，**59 个 src 模块**，scriptBytes 1,074,732）。

## 这一版带来什么

v47.2.0 把输入与无障碍能力（手柄、按键重绑定、色弱配色、减少闪屏）补齐之后，v48.0.0 回答的是「打完一局之后玩什么」：每日挑战重做成 2.0，并第一次让标题界面有了模式入口。两条开发线（daily2 / modes）并行实现、由 Lead 合并后统一验证（新 QA 112 + 122 条全过，既有回归全部转绿）。

- **A · 每日挑战 2.0**：挑战码 `TINCAN-YYYYMMDD-XXXX`（20 字符）可回放最近 7 天的每日；每日带 1 条 D 级词缀；新增连续天数（3 / 7 / 14 天徽章）、本周 3 天周目标、7 日曲线、成就面板第三个 tab「每日」、新分享模板与「上次 / 该日最佳到达第 W 波」轻幽灵。
- **B · 模式公共层**：`S.kind ∈ normal | daily | weekly | endless | bossrush` 与 `S.mods`；`V48_MODS` 11 条词缀（6 条每日池 + 5 条周常池）；标题左下「模式」chip（固定快捷键 `M`）打开 5 行模式面板：每日挑战 / 周常挑战 / Boss Rush / 无尽模式 / 输入挑战码…。
- **C · 周常挑战**：每周一刷新，固定普通难度 + Heat 0、第 1 波起，11 条词缀取 2（不重复、无禁配、相邻周不同组合），击杀第 10 波 BOSS 得周常首通徽章 +10。
- **D · Boss Rush**：5 关连战（熔渣暴君 → 残垣炮垒 → 荒原头狼 → 泥沼潜鳄 → 沙暴旋涡），开局 `lives=1` + 3 张草稿，每关清场三选一、回满血并 `lives+1`（上限 3），计时评级 S / A / B / C，通关有 `ALL CLEAR` 与时间奖励分。
- **E · 无尽模式**：200 波封顶，禁跳波 / 无芯片 / 死亡后不可继续；50 波后进入「深潜」——敌血、数量、移速上升，开火间隔缩短；33 个档位最佳（难度 × Heat）本地记录。
- **F · 兼容与边界**：普通 Heat 0 局行为与 v47.2.0 完全一致（integration 1.3–1.5 对 v46.0.0 基线逐字节确定性签名通过）；不新增成就（仍 11 条）、设置仍 19 行、军械库仍 11 件 295、`OPT.keys` 仍 9 动作。

| 项 | v47.2.0 | v48.0.0 |
|---|---|---|
| 入口字节数 | 989,736 | **1,076,294** |
| src 模块数 | 56 | **59** |
| scriptBytes | 988,174 | **1,074,732** |
| 成就 / 设置行 / 可重绑定动作 | 11 / 19 / 9 | 11 / 19 / 9（不变） |
| 军械库 | 11 件 / 295 徽章 | 11 件 / 295 徽章（不变） |
| 新增 localStorage 键 | — | `tincan.daily2` / `tincan.weekly` / `tincan.rush` / `tincan.endless` |

本版**未做**：主题 6「霜港」（`57-v48-themes.js` 为占位，v49 计划）；周榜 / 联网 / 后端（纯本地）；新的全屏闪白或频闪；手柄对模式面板 / 每日 tab 的焦点接入（沿用 v47.2 菜单不可达现状，见已知限制）。

### 1. 每日挑战 2.0（`src/js/55-v48-daily2.js`，723 行）

**挑战码**：`TINCAN-YYYYMMDD-XXXX`，恒为 **20 字符**（设计稿中「21 字符」为笔误）。日期 8 位 + 4 位校验；字母表为 Crockford Base32 `0123456789ABCDEFGHJKMNPQRSTVWXYZ`（无 I / L / O / U）；校验 4 位 = FNV-1a 32bit over `"TINCAN-DAILY2|" + date8` 的低 20 bit，每 5 bit 取一个字符（`(h >>> i*5) & 31`，i=0..3）。**挑战码只编码日期**：同码 = 同种子、同难度、同词缀、同规则；它不是防作弊手段（校验只有 20 bit，随手可误），也没有周榜或联网。

| 防呆顺序 | 规则 | 失败文案（画布红字以「✕ 」开头，浮层不关、不启动） |
|---|---|---|
| 归一化 | 去空白与 `-`、转大写、去 `TINCAN` 前缀；`O→0`、`I/L→1` | — |
| 1 格式 | `^\d{8}[0-9A-Z]{4}$` 且 4 位均属字母表 | 挑战码格式不正确 |
| 2 日历 | 年份 2025–2099，且日期真实存在 | 挑战码里的日期不存在 |
| 3 校验 | 4 位校验段与重算一致 | 挑战码校验失败，请核对 |
| 4 未来 | 日期晚于本地今天 | 不能挑战未来的日期 |
| 5 过期 | 早于今天超过 7 天 | 挑战码已过期（仅可回放最近 7 天） |
| 空输入 | — | 请输入挑战码 |

- **输入浮层**：HTML `<input>`（`#v48CodeInputEl`，`maxlength=32`、`autocomplete=off`、`autocapitalize=characters`、`spellcheck=false`）+「确认 / 取消」按钮，浮在画布挑战码面板之上；`Enter` 确认、`Esc` 取消、点浮层外 / 失焦关闭并吞掉该次点击；`keydown` 首行 `if(v48CodeInputOpen) return;` 做键盘隔离（打开期间 Space / Enter / M 等不触发游戏动作）。入口：成就面板「每日」tab 的「输入挑战码…」按钮，或模式面板第 5 行。
- **同码同局**：`dailySeed = parseInt(date8, 10)`；固定普通难度（`OPT.diff=1`）、`S.heat=0`、第 1 波起、不可跳波（`jumpTo` 对非 `normal` 一律返回 false）、无芯片、`S.mods=[v48DailyAffix(date)]` 整局只读。今日码 → 今日局；过去 7 天 → 回放局（`S.dailyReplay=true`）。
- **今日局**：照常写 `tincan.daily` / `tincan.daily.hist`、解锁 `daily_done`、发 `daily:<date>` 徽章（+5）、调用 `v47MetaOnDaily`，并新增 `v48Daily2OnCommit`（连续 / 周目标 / 回放档 / 轻幽灵）。
- **回放局**：只写 `tincan.daily2.replay[date]`、`prev[date]`、`bestWave[date]` 与 `tincan.history` 条目（`mode:'daily'`、`replay:1`）；**不写** `tincan.daily` / `daily.hist`、不推进连续、不发徽章、不解锁 `daily_done`；仍走 `v46CheckAch()` 与 `v47MetaOnRunOver()`（波次类成就照旧）。结算显示「每日回放 {date} · 本机该日最佳 {best}」+「重试本日回放 / 复制成绩 / 返回标题」+ 提示「回放不写入每日记录与连续天数 · 仅记录回放最佳」。
- **每日词缀**：`V48_DAILY_MODS = ['elite_watch','altar_plus','heavy_shells','light_treads','iron_skin','no_dash']`，取 `V48_DAILY_MODS[v48CodeHash(date8 + '|affix') % 6]`（实际哈希串 `TINCAN-DAILY2|date8|affix`），纯日期哈希、零 `grnd` 消耗。HUD 左面板主题行下显示「词缀 {名}」。
- **`tincan.daily2` 存档**：`{ v:1, streak:{cur,best,last}, week:{k,days,runs,best}, prev:{date:{wave,score}}, bestWave:{date}, replay:{date:{best,runs,lastScore,lastWave}}, seen:{guide} }`。坏档回落默认；`map` 只留最近 7 个日期；写失败静默。
- **连续与周目标**（与既有 `daily:<date>` +5 并存、额外发放）：连续 3 / 7 / 14 天 → `streak:3/7/14` 徽章 **+10 / +25 / +50**；同一 ISO 周（`v48IsoWeek`，周四规则）完成 3 天 → `weekgoal:<YYYY-Www>` 徽章 **+15**（周幂等）。同日多局 `cur` 不变、`week.runs` 递增；隔一天未打则 `cur` 重置为 1、`best` 保留；断签显示「已断 · 今日完成重新计 1」。**不新增成就**（`V46_ACH` 仍 11 条）。
- **成就面板第三个 tab「每日」**：三 tab 等宽 `min(96,(pw-52-16)/3)`（成就 / 军械库 / 每日）。内容：今日挑战码 + 复制按钮、词缀卡（名 + 规则句）、「今日最佳 · 次数 · 连续（最佳）· 本周 x/3 天」、7 日柱状曲线（末位=今日）、该日回放最佳、输入挑战码按钮、底部小字「挑战码只编码日期：同码 = 同种子同规则」。640×360 / 844×390 / 2560×1600 三视口实测不溢出。
- **复制成绩**：`v48ShareText()` 新模板——今日 `TINCAN 每日挑战 {date} · 第 {wave} 波 · 得分 {score} · 今日最佳 {best} · 词缀 {affix} · 挑战码 {code} · {url}`；回放 `TINCAN 每日回放 {date} · … · 本机该日最佳 {best} · 词缀 {affix} · 挑战码 {code} · {url}`。旧 `v46ShareText()` 保留不动。
- **轻幽灵**：结算追加「上次 {score}（±N）」与「该日最佳到达 第 {W} 波」（取 `prev` / `bestWave`）；首次无上次时不显示「上次」段。

### 2. 模式公共层与 11 条词缀（`src/js/56-v48-modes.js`，693 行）

- **模式身份**：`S.kind ∈ normal | daily | weekly | endless | bossrush`，`S.mods` 为词缀 id 数组；`reset()` 统一清零；`07-fx-entities-gear.js` 的 `S` 字面量补默认值（`kind:'normal'`、`mods:[]` 等），使标题态与旧版一致。
- **入口**：标题左下「模式」chip（`{x:8,y:H-32,w:96,h:24}`；窄屏自动按第二行按钮左界收窄避让）；快捷键 **`M`**（固定快捷键，不进 `OPT.keys` 重绑定；标题态且无浮层时开 / 关，`Esc` 关闭面板；面板打开时 `M` 仅在 modes ↔ 空 之间切换）。
- **模式面板 5 行**（`v48Modal==='modes'`，行高 44 / 间距 8，三视口实测不重叠）：

| 行 | 入口 | 解锁条件（成就 key） | 未解锁点击 |
|---|---|---|---|
| 1 | 每日挑战（副标题：今日最佳 · 今日词缀） | 无 | — |
| 2 | 周常挑战 WEEK {ISO 周}（副标题：两词缀 + 本周最佳） | `daily_done`（完成一次每日挑战） | toast「完成一次每日挑战后解锁周常」，不启动 |
| 3 | Boss Rush（副标题：最佳评级与分数） | `boss_first`（击败任意 BOSS） | toast「击败任意 BOSS 后解锁 Boss Rush」 |
| 4 | 无尽模式（副标题：最佳第 w 波 / 分数（难度 · H 值）） | `wave_20`（到达第 20 波） | toast「到达第 20 波后解锁无尽模式」 |
| 5 | 输入挑战码…（副标题：回放最近 7 天的每日） | 无 | — |

- **战绩面板模式列**：`daily` 每日 / `normal` 普通 / `weekly` 周常 / `endless` 无尽 / `rush` 连战（`tincan.history` 的 `run` 键不变，仅 `mode` 取值新增；模式列高亮口径为 `mode ∈ {daily, weekly, endless, rush}`）。
- **11 条词缀**（`V48_MODS`，固定插入顺序；6 条 D 级进每日池，5 条进周常池；普通 / 无尽 / Boss Rush 不带词缀）：

| id | 名称 | 规则 |
|---|---|---|
| `elite_watch` | 精英值守 | 每 6 个常规敌人必有 1 个带词缀（`swift → shield → burst → split` 轮换，不耗 `grnd`，不覆盖已有词缀） |
| `altar_plus` | 祭坛加码 | 祭坛额外抽卡 1→2 次 |
| `heavy_shells` | 重弹 | 弹速 ×0.78 · 射击间隔 ×0.83 · 伤害 +1 |
| `light_treads` | 轻履 | 移速 ×1.15 · 冲刺冷却 ×0.60 · 无敌 −0.3s |
| `iron_skin` | 薄甲 | 生命上限固定 2 · 开局复活 +1 · 每清一波 +150 分 |
| `no_dash` | 重履 | 禁用冲刺 · 移速 ×1.25 · 无敌 +0.4s |
| `bounty_rush` | 悬赏潮 | 所有事件波必为精英悬赏（押金 / 奖励不变） |
| `no_boss_tide` | 无主之潮 | 要塞波不出现 BOSS：常规构成 ×1.5、上限 +4，清波仍给 3 次选卡 |
| `tight_draft` | 紧缩草案 | 清波选卡 5→3 张 · 每波「换一批」最多 2 次 |
| `glass_cannon` | 玻璃大炮 | 造成伤害 ×1.5 · 受到伤害 ×2 |
| `drop_ops` | 空降潮 | 所有「突袭」波改为「空降」（场内空位落点，入场环 0.85s） |

- **空降波型 `drop`**：`WAVE_TYPES.drop = { n:'空降', mult:1.05, mix:[0.28,0.60,0.02,0.10] }`；只由周常词缀 `drop_ops` 触发（把 `rush` 波改为 `drop`），落点为场内可站格且离玩家 ≥170px，`q.drop` 在 20-main-update 走 `v48DropSpot()`，入场环 0.85s；**不进标准循环**（标准 / 每日的波型签名不变）。

### 3. 周常挑战（`weekly`）

- **刷新与种子**：ISO 周（周一为始）；`v48IsoWeek` → `'YYYY-Www'`（如 2026-12-28 → `2026-W53`，2027-01-04 → `2027-W01`）；`v48WeekSeed(wk)` = FNV over `'TINCAN-WEEKLY|' + wk`（非 0）；`v48WeekMods(wk)` 纯函数：11 取 2 不重复，禁配 `iron_skin + glass_cannon`、`no_dash + light_treads`，且与上一周最终组合不同（自 `2026-W01` 锚点逐周累积；105 个 ISO 周（2026-W01…2027-W52）实测各词缀出现 ≥8 次（最小 17 次）、相邻周同组合 0；扩展 300 周相邻相同 0）。
- **开局**：固定普通难度（临时 `OPT.diff=1`，退出恢复原值）+ `S.heat=0`、第 1 波、`S.runSeed=weekSeed`、`grndSeed(weekSeed)` 接管并在退出时 `grndRestore()` 归还；无跳波、无芯片（整备 chips 为空）、暂停无跳波行；**不写 `tincan.run`**（保留玩家的普通续玩档）、不写 `tincan.best / tincan.asc.best`。
- **记录**：`tincan.weekly.weeks[wk] = { best, runs, lastScore, lastWave, cleared, mods, ts }`，只留最近 8 周；`cleared` 由击杀第 10 波 BOSS 置 1；`tincan.history` 条目 `mode:'weekly'`。
- **徽章**：击杀第 10 波 BOSS → `weekly:<wk>` 徽章 **+10**（周幂等）；**不发** `boss:20/30`、`wave:30/50`、`heat5:*` 徽章，**不解锁 Heat**。`no_boss_tide` 周没有 BOSS → 自然拿不到周常首通徽章与 BOSS 成就。
- **结算**：标题「周常挑战」；`周常 {wk} · 词缀 {a} + {b} · 本周最佳 {best} · 近 7 周最佳 {n}`；按钮 [重开本周挑战][复制成绩][返回标题]；提示「每周一刷新 · 固定普通难度 · Heat 0」；复制文案 `TINCAN 周常 {wk} · 词缀 {a}+{b} · 第 {wave} 波 · 得分 {score} · 本周最佳 {best} · {url}`。HUD 显示「周常 {wk} · {a} + {b}」。

### 4. Boss Rush（`bossrush`）

- **5 关连战**：`BR_WAVES = [10, 20, 30, 40, 50]` —— 熔炉·熔渣暴君 → 废墟·残垣炮垒 → 荒野·荒原头狼 → 泥沼·泥沼潜鳄 → 砂岩·沙暴旋涡（复用 v47 五主题 BOSS 变体）。
- **开局**：`S.kind='bossrush'`、`S.wave=9 → nextWave()` 进第 10 波、`S.lives=1`、`S.heat=0`、`OPT.diff` 保持玩家当前档；**开局草稿三选一**（3 张卡，`S.brReward=1`）；不写 `tincan.run` / `tincan.best` / `tincan.asc.best`。
- **每关**：清场（`checkWave`）→ `S.brReward=2`、`S.mode='cards'`、`S.runPicks=1`、`v47CardCount()=3`（`tight_draft` 同样 3）→ 选完 1 张：`brStage>=4 ? v48RushFinish() : { brStage++; P.hp=P.maxhp; S.lives=min(3, lives+1); brReward=0; brDown=0; S.wave=BR_WAVES[brStage]-1; nextWave(); }`。事件在连战中关闭（`evtOnEnterBetween` 对 bossrush 直接 return）。
- **计时与评级**：`S.brT` 在 `update` 里按真实 `dt` 累加（hitstop 缩放之前、仅 play 态）；HUD 顶部显示 `mm:ss` 与 `{brStage+1}/5`。通关 **`S.score += 1000 + max(0, 1200 − 4*round(T))`**（T=用时秒；300s 起时间奖励为 0）；评级 **S ≤180s / A ≤300s / B ≤450s / C 其余**。
- **记录**：`tincan.rush.best[String(OPT.diff|0)] = { score, time, rank, stage, cleared, ts }`；更优 = `cleared` 优先、再比 `score`；`rush:clear` 徽章 **+20**（一次性，重复通关不叠加）。失败记录 `cleared:0`、`rank:'—'`。
- **结算**：通关标题 `ALL CLEAR`、失败「连战中断」；`评级 {r} · 用时 {t} · 得分 {score} · 最佳 {bs}（{br}） · 到达 {st}/5`；按钮 [再来一次][返回标题]；提示「5 关连战 · 计时评级 S/A/B/C」。`lives=1` 首死复活（回满血）→ 再死才结算中断。
- **边界**：BOSS 击杀不参与 Heat 解锁与 `boss:20/30` 等徽章（`v47MetaOnBoss` 在 weekly / bossrush 直接 return；Heat 解锁只认 `S.kind==='normal'`）；通用成就（如 `boss_first`）按既有触发点自然解锁；`tincan.history` 条目 `mode:'rush'`。

### 5. 无尽模式（`endless`）

- **记录**：`tincan.endless.best['d-h'] = { wave, score, kills, ts }`，33 槽（难度 d 0..2 × Heat h 0..10）；更优 = `wave` 大者、同波比 `score`；`wave` clamp 0..200、`score` ≤ 999,999,999。
- **开局**：`S.kind='endless'`、`S.mods=[]`、`S.heat` 取 `OPT.diff + ASC.sel → S.heat`（Heat 未解锁恒 0）；随机种子（或 `?seed`）；**写 `tincan.run`**（`kind:'endless'` 可续玩，刷新后 restoreRun 保留 kind / heat / mods）但**不写 `tincan.best / tincan.asc.best`**。
- **规则**：禁跳波（`jumpTo` 非 normal 返回 false、暂停 `showJump=false`）、无芯片、结算只有 [重新开始][返回标题]（无「继续」）；死亡结算；**200 波封顶**：清场且 `S.wave>=200` → `v48EndlessFinish()`，`S.endlessClear=1`，结算标题 `ENDLESS CLEAR` +「通关」；封顶后不再 `nextWave`。
- **深潜曲线**：`L(w) = clamp(floor((w-1)/10) - 4, 0, 15)`（w≤50 → 0；51–60 → 1；61–70 → 2；…；191–200 → 15）。效果（仅 `S.kind==='endless'` 且 L>0）：

| 项目 | 公式 | 上限 / 说明 |
|---|---|---|
| 敌人 HP（含 BOSS） | ×1.06^L | 上限 1e7（`makeEnemy` 在 `*df.hp` / BOSS `bossHp` 之后乘） |
| 每波数量 | `+ceil(L/4)` | `maxN ≤ 30` |
| 敌人移速 | ×1.01^L | — |
| 敌人开火间隔 | ×(1 − 0.01L) | L=15 时 ×0.85 |

- **分数显示**：`S.score` clamp 999,999,999；`v48FmtScore` 仅在无尽且 ≥100000 时使用（如 `123.4K` / `1.23M`；`99999` 仍原值）。
- **结算**：`无尽 · 到达第 {wave} 波 · 得分 {score} · 击杀 {kills} · 本档最佳 第 {bw} 波 / {bs} 分`（通关版多「通关」）；提示「200 波封顶 · 死亡后不可继续 · 50 波后开启深潜」。徽章：`wave:30/50`、`boss:20/30`、`heat5:*` 照发；**不发** Heat 解锁与 `asc_*`（无尽不计入 Heat 解锁）。
- **测试钩子**：`window.__v48.devJump(w)`（仅 `S.kind==='endless'` 时 `S.wave=w-1; nextWave()`）、`__v48.endlessMods(w)` → `{L, hp, cntAdd, spd, rateMul}`。

### 6. 兼容、存档与无障碍

- **不变项**：`OPT.keys` 9 动作、设置 19 行、军械库 11 件 295 徽章、成就 11 条、`tincan.daily` / `tincan.daily.hist` / `tincan.ach` / `tincan.meta` / `tincan.asc` / `tincan.opt` / `tincan.lang` 格式均未改。
- **新增 localStorage 键**：`tincan.daily2`、`tincan.weekly`、`tincan.rush`、`tincan.endless`（旧版忽略）；`tincan.history` 条目新增 `mode` 取值（daily / normal / weekly / endless / rush）与可选 `replay:1`；`tincan.run` 增 `kind / mods / v48Reroll` 三个可选字段（旧档缺省 `normal` / `[]` / `null`）。
- **i18n**：新文案全部中英整串（55 的 `EN_V48D` 48 条、56 的 `EN_V48M`），`tr()` 整串查表；错误 / 状态不只靠颜色（带「✕」与文字）；不新增全屏闪白（`flashA`）或循环频闪。
- **手柄**：标题「模式」chip、模式面板 5 行、成就面板「每日」tab 仍需鼠标 / 键盘 / 触屏（沿用 v47.2 菜单不可达现状）；`M` 是固定快捷键，不进按键重绑定。
- **PWA**：缓存名将由发布方改为 `tincan-v48.0.0`（`CORE` 指向 `./index.v48.0.0.html`），旧缓存 `tincan-v47.2.0` 在 activate 时清除。
- **回退**：回退到 v47.2.0 见 [ROLLBACK_v48.0.0.md](ROLLBACK_v48.0.0.md)。

## 验证数据

对最终候选 `1,076,294 B / 5B3E3754…C9486`（`v48/v480/release/index.html`，与 `github-publish/index.html` 相同字节）：

| 验证 | 结果 |
|---|---|
| `node tools/build.mjs --check` | **PASS**（`CHECK PASS`） |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| 仓库根 `node tools/ci-smoke.mjs` | **13/13** PASS（锚点 v48.0.0 / 1,076,294 / `5B3E3754…C9486`） |
| `v48/v480/eng/verify-v48.mjs` | **ALL PASS**：qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13** |
| `qa_v48_daily2`（新增，`qa-new/daily2`） | **112/112** PASS |
| `qa_v48_modes`（新增，`qa-new/modes`） | **122/122** PASS |
| integration（联合回归，适配后） | **64/64**（含 1.3–1.5 普通 Heat 0 对 v46.0.0 基线逐字节 ===、4.9 旧续玩档、5.1 成就 11、5.3 军械库 11 件 295） |
| extra | **26/26** |
| pad（手柄 + 按键重绑定） | **98/98** |
| access（色弱配色 + 减少闪屏） | **47/47** |
| boss3（三新 BOSS） | **94/94** |
| elite（精英悬赏） | **58/58** |
| armory2（军械库二期） | **99/99** |
| 性能 60s live（2560×1600，demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge，seed 43，round 1） | avgFps **236.22**（v47.2.0 基线 236.01）、p99.9 **37.4ms**（37.6）、max **187.5ms**（166.6，wave 1 早期单发回调外停顿）、frames **14,203**、wave 6、长帧 3（基线 6）、longtasks 4（7）、heap max 29.29MB、**pageErrors 0**。数据 `v48/v480/perf/raw/v48.0-release-r1.summary.json`；详表见 [docs/perf/PERF_SUMMARY_v48.0.0.md](perf/PERF_SUMMARY_v48.0.0.md) |

- **测试适配（只改副本断言，未为过测改游戏行为）**：
  - `qa_daily` T5 / T6 / T7：复制文案改为 v48 新模板（含「词缀 … · 挑战码 …」），并保留旧模板 `__v46.shareText()` 的断言；
  - `qa_i18n` A12 标题新增「模式」；E1 新增「Modifier … · Code …」与「New Daily Record · Best this day: Wave 1」；
  - `access` S5 模块数 56→59；
  - `elite` H2：20261230 的每日词缀为 `iron_skin`，清波 +150 使押金后分数为 500（原 350）。
- **真实产品缺陷 0**：上述失败项均为测试脚本的过期假设 / 夹具，已适配并记录。日志在 `v48/v480/logs-r1/`、`logs-r2/`、`logs-r3/`。

## 发布物

- `index.html` = `index.v48.0.0.html`：**1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`（单文件、离线、无新外部资源；`<title>TINCAN · 铁罐 v48.0.0</title>`，`VER='v48.0.0'`；59 个 src 模块，scriptBytes 1,074,732）。
- `dist/TINCAN-v48.0.0.zip`（离线包 / Release 资产）与 itch HTML5 包：字节数与 SHA-256 **待回填**（见 GitHub Release `v48.0.0` 与 `docs/project/RELEASE_RECORD_v48.0.0.md`，发布后由发布负责人写入）。
- PWA：`manifest.json` name / description、`sw.js`（`CACHE='tincan-v48.0.0'`、`CORE` 含 `./index.v48.0.0.html`）由发布方更新。
- 保留 v47.2.0 的 `index.v47.2.0.html`、`dist/TINCAN-v47.2.0.zip` 与 GitHub Release `v47.2.0`；更早版本资产不动。
- 生成发布提交的哈希与线上核验（Release 资产 digest、Pages / Actions run、itch 新包、Devlog URL）**待 Lead 回填**。

## 已知限制

- **每日 2.0**：挑战码只证明日期（20-bit 校验随手可误），不是防作弊；无周榜 / 无联网 / 纯本地。**v48 起每日带词缀：同一日期的每日成绩 / 体验与 v47.x 不再逐位相同。** 回放局不写每日记录 / 连续 / 徽章 / 成就（`daily_done` 等）。`tincan.daily2` 的 `map` 只留最近 7 个日期。
- **周常 / Boss Rush**：不发 `boss:20/30`、`wave:30/50`、`heat5:*` 徽章，不解锁 Heat；`no_boss_tide` 周无 BOSS，自然拿不到周常首通徽章与 BOSS 成就。`tight_draft` 的「换一批」限次只约束常规清波抽卡，不约束事件额外抽卡。
- **无尽**：不发 Heat 解锁与 `asc_*`，但 `boss:20/30`、`wave:30/50` 照发；续玩沿用标准模式口径（`tincan.run` 不存 grid）与既有读档行为；深潜 50 波后才启动，200 波封顶。
- **界面 / 输入**：手柄仍不能操作模式面板 / 每日 tab（沿用 v47.2 菜单不可达）；`M` 固定快捷键不进按键重绑定；57 号模块 `57-v48-themes.js` 为占位（主题 6 霜港未做，v49 计划）。
- **存档**：多标签页读改写后写覆盖（同 v46 既有）；v47.2.0 读 v48 存档时未知键忽略不崩、`tincan.daily/.hist` 结构未变、新徽章 key 留在 `granted` 中被旧版忽略不重复发。
- **性能**：60s live 采样仅到 wave 1–6，未覆盖 BOSS 战逐帧、长局、移动端 / 低端机；本版新增每帧工作均为常量级（模式判定 / 词缀布尔查表 / 无尽 helper），`v48Mod` 空词缀短路。单轮采样（round 1）的 work mean 为 1.82ms（基线 1.35ms），未做第二轮复测。详表见 [docs/perf/PERF_SUMMARY_v48.0.0.md](perf/PERF_SUMMARY_v48.0.0.md)。
- 完整清单见 [docs/KNOWN_LIMITATIONS_v48.0.0.md](KNOWN_LIMITATIONS_v48.0.0.md)。

## 升级与回退

- **玩家（在线）**：刷新页面即可（PWA 首次刷新完成后台 SW 切换到 `tincan-v48.0.0`，必要时再刷新一次）；旧存档自动继承，新键缺省即默认。**注意**：自 v48 起每日挑战带词缀，同一日期的每日分数 / 体验与 v47.x 不同（属设计变化，不是丢档）。
- **玩家（离线）**：重新下载 `dist/TINCAN-v48.0.0.zip` 解压覆盖（或 GitHub Release `v48.0.0` 资产），旧存档自动继承。
- **回退到 v47.2.0**：用 `index.v47.2.0.html`（**989,736 字节** / `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`）、`dist/TINCAN-v47.2.0.zip`（1,085,320 字节 / `A30FB61126A18361149FF7D7AE961157C4D71AEA653508A0A24F19BB76702898`）或 GitHub Release `v47.2.0`；itch 旧包 v47.2.0。仓库 / Pages / itch 的回退步骤与缓存注意点见 [docs/ROLLBACK_v48.0.0.md](ROLLBACK_v48.0.0.md)。
- 变更明细见 [docs/CHANGELOG_v48.0.0.md](CHANGELOG_v48.0.0.md)；玩法说明见 [docs/GAMEPLAY_zh.md](GAMEPLAY_zh.md) 末尾「v48.0.0 新增」小节。
