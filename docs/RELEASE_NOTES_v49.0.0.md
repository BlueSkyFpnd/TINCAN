# TINCAN v49.0.0 发布说明

> 注：v49.0.0 内容/玩法包候选**未单独发布**，其全部内容已包含在 v49.1.0 中；本页记录的候选指纹（1,163,215 B / 92A62861…3605 / 63 模块）对应 v49.0.0 候选时点，不再等于当前 HEAD；v49.1.0 的最终说明、验证与发布记录以 v49.1.0 系列文档为准。

> 发布日期：2027-01-01 · 类型：内容/玩法包（a 自定义挑战码 UGC + c 进化/合成）
> 状态：**发布候选（local-ready）** —— 本地 `main` 已含 v49.0.0 全部候选内容，候选内容基线 `f160f03`（未 push）；**用户确认「发布」后**由发布方执行 Release / Pages / itch 并回填本文件所有「待回填」项。
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan
> 基线：v48.1.0（发布提交 `27e17d1`；入口 `index.v48.1.0.html` 1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`）；本版**候选**入口 `index.html` ＝ **1,163,215 字节**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`，**63 个 src 模块**，scriptBytes 1,161,653（18,923 行）；`<title>TINCAN · 铁罐 v49.0.0</title>`、`VER='v49.0.0'`。候选指纹以当前 HEAD `f160f03` 为准；若 QA 修复导致变化，以发布方收尾回填为准。

## 这一版带来什么

v49.0.0 是继 v48 系列「每日 2.0 + 模式层」与 v48.1「体验收口」之后的**内容/玩法包**：给对局加一层 roguelite 构筑深度（**进化/合成**），给社区加一层可互发的玩法（**自定义挑战码 UGC**）。两条线并行实现、互不重叠（C 线只碰 `07 / 17 / 18 / 19 / 27 / 60`；A 线只碰 `08 / 31 / 35 / 55 / 56 / 57 / 58 / 61`），由 Lead 合并、bump 并统一验证。

- **C · 进化/合成**（`src/js/60-v49-evolve.js`，147 行 / 8,132 B）：22 条升级线中取 16 条组成 **8 条进化配方**。两条源线都达到配方等级时，在**选卡（`clickCard`）后自动判定**并触发：一次性把效果写进 `P` / `S` → `clampStats()` → 两条源线**满级封存**（不再进抽卡池、从 pins 移除）→ `S.evos.push(id)` → toast「进化！{名}」→ 金色 ring（不写 `flashA`）。8 条：弹幕风暴 / 相位壁垒 / 钢铁堡垒 / 磁轨炮 / 弹射风暴 / 掠食者 / 霰射核心 / 冰霜核心。每局每条只触发一次、幂等；未触发时普通 Heat 0 与 v48.1.0 逐位一致。
- **A · 自定义挑战码**（`src/js/61-v49-custom.js`，421 行 / 17,898 B）：新码制 `TINCAN-C-<seed7>-<meta3>-<chk4>`（25 字符），编码「32-bit 种子 + 1–3 条词缀 + 难度（简单/普通/困难）」；**输入即开同一局**（同码同种子、同词缀、同难度、同地图与生成队列），不写 `tincan.run` / `tincan.history`、不动 `tincan.best`、不发徽章 / Heat 解锁 / 成就。模式面板「输入挑战码…」浮层加高（186 → 340）并新增 **本周精选 3 档**（每周一随 ISO 周轮换，确定性）与 **随机挑战**；新增唯一存档键 **`tincan.custom`** 记录**本码最佳**（score 大者优、同分 wave 大者优）；结算屏「再战本码 / 复制成绩 / 返回标题」+ 分享文本 + 成绩卡 `mode='custom'`（PNG 仍 1200×630）；手柄结算焦点 `reset / copy / home / card`。

| 项 | v48.1.0（已发布） | v49.0.0（发布候选） |
|---|---|---|
| 入口字节数 | 1,128,095 | **1,163,215** |
| src 模块数 | 61 | **63**（新增 60 / 61，原主循环改名 62） |
| scriptBytes / 行数 | 1,126,533 / 18,238 | **1,161,653 / 18,923** |
| 版本串 | `v48.1.0` | **`v49.0.0`** |
| 成就 / 设置行 / 可重绑定动作 | 11 / 19 / 9 | 11 / 19 / 9（不变） |
| 军械库 | 11 件 / 295 徽章 | 11 件 / 295 徽章（不变） |
| 22 张升级卡 `max` / `f()` | 原样 | **零改动**（只读 `taken`，不改定义） |
| 新增 localStorage 键 | `tincan.guide` | 仅 **`tincan.custom`**（`tincan.run` 增可选字段 `S.evos`） |
| 周常 105 周逻辑 / 深潜 / Boss Rush 阈值 / 时间奖励公式 | 不变 | 不变 |

本版**未做**：任何既有玩法数值 / 阈值 / 公式调整；新成就、新设置行、新按键动作、新主题（`59-v48-themes.js` 仍为占位）；独立「进化图鉴 / 说明屏」；自定义挑战的排行榜、云端、昵称、防伪签名；真人平衡校准；发布本身（当前为候选，等用户说「发布」）。

### 1. 进化/合成（C 线，`60-v49-evolve.js`）

- **数据 `V49_EVOS`**（8 条，顺序即判定顺序；每条 `{id,n,d,a,la,b,lb,f}`，`a`/`b` 为 `UPGS` 卡 id，`la`/`lb` 为所需等级 `taken[id] >= lv`）：

| id | 名称 | 配方 | 效果 `f()`（之后统一 `clampStats()`） | 描述（中文原文；EN 整串查表） |
|---|---|---|---|---|
| `barrage` | 弹幕风暴 | `spread` Lv4 + `pierce` Lv3 | `P.shots+=2; P.spread*=0.5; P.pierce+=2; P.bspd*=1.15;` | 束流 Lv4 + 穿甲弹 Lv3：弹丸 +2 · 穿透 +2 · 散射再减半 · 弹速 +15% |
| `phasewall` | 相位壁垒 | `shield` Lv3 + `phase` Lv2 | `P.shield+=1.2; P.crit+=0.10; P.regen+=1;` | 相位护盾 Lv3 + 相位校准 Lv2：无敌 +1.2s · 暴击 +10% · 每波回复 +1 |
| `fortress` | 钢铁堡垒 | `hp` Lv4 + `regen` Lv3 | `P.maxhp+=3; P.hp=P.maxhp; P.regen+=1; P.shield+=0.6;` | 附加装甲 Lv4 + 战地维修 Lv3：生命上限 +3 并回满 · 每波回复 +1 · 无敌 +0.6s |
| `railgun` | 磁轨炮 | `bspd` Lv5 + `rail` Lv2 | `P.bspd*=1.25; P.pierce+=2; P.dmg+=2;` | 长管炮 Lv5 + 磁轨加速 Lv2：弹速 ×1.25 · 穿透 +2 · 伤害 +2 |
| `ricostorm` | 弹射风暴 | `bounce` Lv4 + `ricochet` Lv2 | `P.bounces+=3; P.ricochet=1; P.shots+=1;` | 跳弹 Lv4 + 弹射强化 Lv2：反弹 +3 · 弹射强化生效 · 弹丸 +1 |
| `apex` | 掠食者 | `vamp` Lv3 + `scav` Lv2 | `P.vamp=2; P.splash+=1; S.lives+=1;` | 掠夺 Lv3 + 以战养战 Lv2：每 2 次击杀回复 1 点生命 · 冲击波 +1 · 备用坦克 +1 |
| `scattercore` | 霰射核心 | `shot` Lv5 + `muzzle` Lv3 | `P.shots+=2; P.muzzle+=1; P.rate*=0.90; P.spread*=0.75;` | 双联装 Lv5 + 枪口爆破 Lv3：弹丸 +2 · 枪口爆破 +1 · 射击间隔 ×0.90 · 散射 ×0.75 |
| `cryocore` | 冰霜核心 | `freeze` Lv1 + `splash` Lv3 | `P.splash+=2; P.dmg+=1; P.crit+=0.10; P.freeze=1;` | 减速弹 Lv1 + 冲击波 Lv3：冲击波 +2 · 伤害 +1 · 暴击 +10% · 减速弹生效 |

- **16 条源线互不重复**：`spread / pierce / shield / phase / hp / regen / bspd / rail / bounce / ricochet / vamp / scav / shot / muzzle / freeze / splash`；未用 `rate / dmg / crit / spd / life / glass`。含军械库卡（`phase / rail / scav`）的配方只有在玩家已拥有该卡（能抽到）时才可能达成——自然门控。
- **触发**：`clickCard()` 选卡结算并写 pins 之后调用 `v49EvoCheck()`。遍历 `V49_EVOS`：`S.evos` 未含该 id 且两条源线 `taken >= l` → ① `e.f(); clampStats();` ② 两线 `taken = max`（满级封存，`pickCards` 的 `(taken[id]||0) < u.max` 自动挡在池外）③ `S.evos.push(id)` ④ 从 `S.pins` 去掉 a/b 并 `savePins()` ⑤ toast「进化！{名}」⑥ `ring(P.x, P.y, '#ffe9a8', 4, 52, 0.4)`。返回本次新触发 id 数组；已含跳过，重复调用幂等；自然对局一次选卡至多触发 1 条（注入态可一次触发多条，按判定顺序）。
- **EN**：`Barrage Storm / Phase Bulwark / Iron Citadel / Railgun / Ricochet Storm / Apex Predator / Scatter Core / Cryo Core` + 逐条意译描述 + toast `Evolution! {n}` / `Evolved`（`EN_V49E` 18 条并入共享 `EN`）。
- **HUD**：选卡屏在标题下多一行「已进化 ✦ {名} · {名}」；没有进化时 `drawCards()` 调用序列与 v48.1.0 完全一致。
- **存档**：`S.evos`（本局已触发 id 数组，按获得顺序；初始/重置为 `[]`）；`tincan.run` 的 `S` 里增 `evos`，`restoreRun()` 恢复后清洗（非数组 → `[]`；只保留 `V49_EVOS` 已知 id；去重；保持顺序）。旧档缺 `evos` → `[]`。
- **只读不写**：未改 `UPGS` 的 22 条定义、`pickCards` 选择逻辑、`clickCard` 其它分支；host 仅 5 处最小接线（`07` `S.evos: []`、`17` 选卡后 1 行、`18` `reset` 1 行、`19` 存/取 `evos`、`27` 有进化时画表头 1 行）。不写 `flashA`、不新增 SFX。

### 2. 自定义挑战码（A 线，`61-v49-custom.js`）

- **码制**：`TINCAN-C-<seed7>-<meta3>-<chk4>`，规范码 25 字符（去空格 / 横线 / `TINCAN` 前缀后 15 字符）；字母表 Crockford Base32 `0123456789ABCDEFGHJKMNPQRSTVWXYZ`。`seed7` = 32-bit 非 0 种子（低 5 bit 在前的 little-endian 5-bit 组，末字符仅低 2 bit 有效）；`meta3`（15 bit）= `diff 2bit | 词缀位图 11bit << 2`，位序固定 `V49C_MOD_IDS`（= `Object.keys(V48_MODS)`：`elite_watch, altar_plus, heavy_shells, light_treads, iron_skin, no_dash, bounty_rush, no_boss_tide, tight_draft, glass_cannon, drop_ops`），1–3 条去重升序、`diff 0/1/2` = 简单/普通/困难；`chk4` = `FNV-1a32('TINCAN-CUSTOM|' + payload)` 低 20 bit（payload = seed7+meta3 共 10 字符）。归一化复用 `v48NormCode`：小写、空格替横线、省略前缀、去横线、`O→0`、`I/L→1` 均可。
- **解析**：`v49cParse(str)` → `{ok, spec:{seed,mods,diff}, code, reason}`；拒因 `format / checksum / seed / diff / mods`，失败 `{ok:false, spec:null, code:''}`；`v49cErrText(res)` 中英错误文案（格式无效 / 校验失败请检查是否抄全 / 种子无效 / 难度无效 / 词缀需为 1–3 个）。`v49cMake(spec)` 先 `v49cNormSpec` 再编码，规范码稳定。
- **本周精选**：`v49cFeatured(wk)` 纯函数、确定性，3 条——i=0/1/2 → 难度 简单/普通/困难、词缀 1/2/3 个；`seed_i = FNV-1a32('TINCAN-CUSTOM-FEATURED|' + wk + '|' + i)`（0 → `0x9E3779B9`）；词缀 `FNV('…|i|m'+k) % 11` 取、冲突 +1 循环去重，输出按规范序；每周一随 ISO 周（`v49cWeek()`）轮换，离线可用。
- **随机挑战**：`v49cRandomSpec()`——种子 `1..0xFFFFFFFE`、词缀 1–3 条随机不重复、难度 = 当前 `OPT.diff`；同样走规范码开局。
- **浮层**：模式面板「输入挑战码…」行（仍 5 行；副标题改「每日回放 · 自定义挑战 · 本周精选」）→ 原 HTML 输入浮层加高（`h 186 → 340`）：保留输入框 / 确认 / 取消 / 内联错误；新增「本周精选 {wk}」3 个可点行（DOM `v49Feat0/1/2`，文本如「精选 1 · 简单 · 1 词缀」，右侧画词缀名）+「随机挑战」（DOM `v49CodeRandom`）。输入 `TINCAN-YYYYMMDD-XXXX` 仍走每日 / 回放；输入 `TINCAN-C-…`（归一后首字符 `C`）走自定义，失败不关浮层并显示错误；`maxLength` 32 足够。
- **开局**：`v49cStart(spec)` → `v48StartAlt('custom', {seed, mods, diff, code})`：`S.kind='custom'`、`OPT.diff=spec.diff`、`S.heat=0`、`S.runSeed=spec.seed`、`S.mods=spec.mods`、`S.customCode`、`S.customDiff`、`grndSeed(runSeed)`、第 1 波；**同码同局**（runSeed / mods / diff / 主题 / 生成队列一致）；`v48NoRunSave` 含 custom（不写 `tincan.run`）；退出 `v48ExitAlt()` 恢复 `OPT.diff` 与 `grndRestore()`；不写 `tincan.history`、不动 `tincan.best`、不发徽章 / Heat 解锁 / 成就。
- **本码最佳**：唯一新键 **`tincan.custom = {v:1, best:{[code]:{score,wave,ts}}, recent:[≤8]}`**；`best` ≤32 个码按 `ts` 最旧淘汰；score 大者优、同分 wave 大者优；`recent` 去重、最近在前、≤8；清洗只认规范挑战码键与合法数字（脏值归 0）。只在 custom 结算（`v48OnRunOverAlt` custom 分支 → `v49cRecordRun()`）写入一次，幂等。
- **结算屏**：`GAME OVER` + 分数 + tag「自定义 · {code} · {难度} · 词缀 {名 + 名} · 本码最佳 {best}」+ 三按钮「再战本码 / 复制成绩 / 返回标题」+ hint「同一挑战码同一局 · 把码发给朋友比分数」；`v48OverClick` custom 分支（reset → `v49cRestart()` 同码重开；copy → `v49cShareText()`；home → 回标题并恢复难度）；`08 / 31 / 35 / 57` 的 kind 条件加 `custom`，手柄 over 焦点 `reset / copy / home / card`、默认 `reset`。
- **分享与成绩卡**：`v49cShareText()` =「TINCAN 自定义挑战 {code} · 难度 {diff} · 词缀 {mods} · 第 {wave} 波 · 得分 {score} · 本码最佳 {best} · {url}」（EN 对应）；`v481RunSummary()` 新增 `mode='custom'`（`modeTag`「自定义挑战」/ EN `Custom Challenge`，`lines` 含挑战码、到达波次、本码最佳、击杀、难度·词缀；`fileTag` 随 mode → `custom`），PNG 仍 1200×630。
- **文案 / i18n**：`V49C_TXT` 中文源 + `EN_V49C` 整串并入 `EN`（EN 值无汉字）；`V48M_TXT.codeSub` → 「每日回放 · 自定义挑战 · 本周精选」（EN `Daily replays · Custom challenges · Weekly picks`）；`V48D_TXT.codeSub` 同步为「每日码回放最近 7 天 · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX」（EN 对应）。
- **A 线 host 改动**（8 文件 + 新模块，仅最小接线）：`55`（`codeHint`/`codeSub` 文案、浮层布局 `h=340` + 4 个 DOM 按钮、提交路由）、`56`（`v48StartAlt` / `v48ExitAlt` / `v48NoRunSave` / `v48OnRunOverAlt` / `v48DrawOverAlt` / `v48OverClick` / `codeSub`）、`31` `v46OnRunOver`、`35` `drawOver`、`08` `clickOver`、`57` over 焦点、`58` `v481RunSummary`、`61` 新模块。逐处行号见 `v49/custom/REPORT.md`。

### 3. 兼容、存档与红线

- **不变项**：`OPT.keys` 9 动作、设置 19 行、成就 11 条、军械库 11 件 295 徽章、`V48_MODS` 11 条、深潜 / Boss Rush 阈值与时间奖励公式、周常 105 周逻辑、22 张卡的 `max` 与 `f()` 全部不变；不新增全屏闪白（无新 `flashA`）；无新外部资源、不联网。
- **普通 Heat 0 护栏**：未触发进化、未进 custom 时，对局与 v48.1.0 / v46.0.0 基线行为一致（`qa_v47_integration` 1.3–1.5 状态签名逐字节 === v46.0.0；`qa_v49_evolve` F2/F3 对 D0 基线无进化文本序列与 540 帧状态签名一致）。
- **存档**：新增键仅 `tincan.custom`；`tincan.run.S` 增可选 `evos`（v2 不变；旧档缺省 `[]`）；custom 局不写 `tincan.run` / `tincan.history` / `tincan.best` / `tincan.daily*` / `tincan.weekly` / `tincan.rush` / `tincan.endless` / `tincan.ach` / `tincan.asc` / `tincan.meta`。v48.1.0 读 v49 存档：忽略 `tincan.custom` 与 `S.evos`，不崩。
- **PWA / 版本常量**：候选仓库的根 `manifest.json`（name `TINCAN 铁罐 v48.1.0`）、`sw.js`（`CACHE='tincan-v48.1.0'`）、`package.json.version`（`48.1.0`）仍为 v48.1.0，**发布提交**统一改为 v49.0.0 / `tincan-v49.0.0` / `index.v49.0.0.html`；`src/template.html`、`00-core.js`、`src/manifest.json`、`src/snapshot.json`、`tools/ci-smoke.mjs` 锚点已在 `f160f03` 更新。

## 验证数据

| 验证 | 结果 |
|---|---|
| `node tools/build.mjs --check`（候选 `f160f03`） | **PASS** |
| `node --test tools/build.test.mjs` | **5/5**（T1–T5） |
| `node tools/ci-smoke.mjs`（最终候选，锚点已刷新） | **13/13** |
| `qa_v49_evolve`（独立 QA，88 条） | **88/88**（对实现提交 `19b0e0f`）；**合并候选 r3 复跑：88/88**（`v49/logs-r3/qa49evolve.log`） |
| `qa_v49_custom`（独立 QA，126 条） | **126/126**（对实现提交 `9c73dd3`，r6）；**合并候选 r3 复跑：126/126**（`v49/logs-r3/qa49custom.log`） |
| evolve 线自写冒烟（`qa_v49_evolve_self`） | **118/118**（G/A/B/C/D/E/F/G/Z） |
| `qa_v47_integration`（evolve 线副本，断言零改动） | **64/64**（含 1.3–1.5 普通 Heat 0 对 v46.0.0 基线逐字节 ===，540 帧仍 identical） |
| custom 线自写冒烟（`qa_v49_custom_smoke`） | **81/81** |
| `qa_v48_daily2`（custom 线副本） | **112/112**（断言零改动） |
| `qa_v48_modes`（custom 线副本） | **122/122**（断言零改动） |
| `test-pad481`（custom 线副本） | **112/112**（断言零改动） |
| 合并候选全套回归（r3，日志 `v49/logs-r3/`） | **ALL PASS（14 套件 / 1,338 条）**：`verify-v49` ALL PASS —— qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**；test-pad **98/98**、test-access **47/47**、test-boss3 **94/94**、test-elite **58/58**、test-armory2 **99/99**；qa_v47_integration **64/64**、qa_v471_extra **26/26**；qa_v48_daily2 **112/112**、qa_v48_modes **122/122**；test-pad481 **112/112**、test-ux481 **58/58**；qa_v49_evolve **88/88**、qa_v49_custom **126/126**（末两项已含在上方） |
| `npm run qa`（仓库内 `tools/qa`：daily2 112 + modes 122） | **112/112 + 122/122**（`node tools/qa/qa-daily2.mjs` / `qa-modes.mjs` 在最终候选实跑） |
| 性能 60 s live 两轮 | **完成**：avgFps **235.73 / 235.65**（基线 v48.1.0 234.37 / 235.53）、frame dt p50/p95/p99 4.2/4.3/4.3 ms（相同）、p99.9 **37.5 / 37.5 ms**（基线 50.0 / 41.7）、max 204.1 / 191.7 ms、work mean 1.68 / 1.63 ms（基线 1.83 / 1.53）、heap max 29.13 / 28.05 MB（基线 29.39 / 28.77）、pageErrors 0 / 0、wave 6 → **持平、无可见回归**（见 [docs/perf/PERF_SUMMARY_v49.0.0.md](perf/PERF_SUMMARY_v49.0.0.md)） |
| GitHub Actions / Pages / GitHub Release / itch | **待回填** |

- **测试适配（只改 harness 副本，未为过测改游戏行为；产品缺陷 0）**：合并候选回归的 harness 副本（`v49/qa-run` / `qa-merged` / `qa-new` / `eng/verify-v49.mjs`）只改路径（`v481`→`v49`）、版本锚（`v48.1.0`→`v49.0.0`，含转义正则 `v48\.1\.0`→`v49\.0\.0`）与 access S5 模块数 61→63（文案同步）；r1 的失败项全部为适配遗漏（access S1 正则 / S5 计数、armory2 S1 正则；pad481 / ux481 副本里的钩子名 `__v481` / `v481PadTick` 被路径替换误伤成 `__v49` / `v49PadTick`），修正后 r2 四项全绿、r3 全套 ALL PASS；**零功能断言被放宽**。实现线自测中 custom 副本的 `qa_i18n` 125/132、`qa_daily` 87/89 只是其副本未改版本锚（与 v48.1.0 基线产物复跑逐项一致），合并副本改锚后 132/132、89/89。详见 `docs/CHANGELOG_v49.0.0.md`「测试适配」。

```powershell
# 候选自检（仓库根 C:\DSH Game\github-publish）
node tools/build.mjs --check          # CHECK PASS（index.html == src 构建结果）
node --test tools/build.test.mjs      # T1–T5 5/5
node tools/ci-smoke.mjs               # 13/13（锚点已为 v49.0.0 / 92A62861…3605 / 1163215）
# v49 独立 QA（本地，需 Node ≥ 22 + 本机 Chrome/Edge；不在 CI）
node "C:\DSH Game\v49\qa-new\evolve\qa_v49_evolve.mjs" "C:\DSH Game\github-publish\index.html" "C:\DSH Game\github-publish"
node "C:\DSH Game\v49\qa-new\custom\qa_v49_custom.mjs" "C:\DSH Game\github-publish\index.html" "C:\DSH Game\github-publish"
```

## 发布物

- **候选入口** `index.html`：**1,163,215 字节**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`（单文件、离线、无新外部资源；`<title>TINCAN · 铁罐 v49.0.0</title>`，`VER='v49.0.0'`；63 个 src 模块，scriptBytes 1,161,653）。
- **发布提交**：**待回填**（提交哈希 / 标题 / 变更文件；候选内容基线 `f160f03`；提交链 `f051594` → `fadf2b5` → `a5a0303` → `19b0e0f` → `9c73dd3` → `b3f6d04` → `a97e0d2` → `1dbb11e` → `f160f03` → 发布提交）。发布提交只动根 `manifest.json` / `sw.js` / `package.json` / `index.v49.0.0.html` / `dist/TINCAN-v49.0.0.zip` / `docs/project/RELEASE_RECORD_v49.0.0.md`，不改 `src/` 与 `index.html`。
- `index.v49.0.0.html`（入口副本）：**待回填**（字节数 / SHA-256，应与候选 `index.html` 等字节）。
- `dist/TINCAN-v49.0.0.zip`（离线包 / Release 资产）：**待回填**（字节数 / SHA-256 / 条目数 / 未压缩字节 / Release digest）。
- `tincan-html5-v49.0.0.zip`（itch 页内试玩包）：**待回填**（字节数 / SHA-256 / 条目数）。
- 页面描述 v8 / 安装说明 / Devlog / 包清单（`v49/publish/dist-manifest.json`、`v49/launch/itch-html5-build/build-manifest.json`）：**待回填**。
- PWA / 线上：`manifest.json` name、`sw.js` `CACHE='tincan-v49.0.0'`、Actions run、Pages `built@<发布提交>`、线上真机冒烟（`ver=v49.0.0`、`renderGL`、`sw`、0 异常）：**待回填**。
- 保留回退资产（不动）：`index.v48.1.0.html`（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`）、GitHub Release `v48.1.0`；更早版本资产不动。

## 变更文件清单（host 接线一览；行数 / 字节为 v49.0.0 候选实测）

| 文件（`src/js/`） | v48.1.0 → v49.0.0 | 改动摘要 |
|---|---|---|
| `07-fx-entities-gear.js` | 205/11,661 → 206/11,744 | `S` 字面量加 `evos: []`（+1 行） |
| `08-input.js` | 416/20,261 → 416/20,306 | `clickOver` 条件加 custom → `v48OverClick(p)` |
| `17-upgrade-cards.js` | 173/8,302 → 174/8,428 | `clickCard()` 选卡结算并写 pins 后 1 行 `v49EvoCheck()` |
| `18-run-start.js` | 129/7,363 → 130/7,430 | `reset()` 加 `S.evos = [];` |
| `19-run-save.js` | 126/7,032 → 130/7,431 | `saveRun()` 写 `evos`；`restoreRun()` 恢复并清洗（归一 / 过滤 / 去重） |
| `27-card-draft.js` | 79/4,219 → 80/4,383 | 有进化时 `v49EvoHeader(r0)` 画一行 |
| `31-v46-progress.js` | 478/24,915 → 478/24,960 | `v46OnRunOver` 条件加 custom |
| `35-gameover.js` | 56/3,912 → 56/3,957 | `drawOver` 条件加 custom |
| `55-v48-daily2.js` | 723/37,900 → 785/42,121 | 浮层 `h 186→340` + 精选 / 随机 DOM 按钮 + 提交路由 + `codeSub / codeHint` 文案 |
| `56-v48-modes.js` | 694/36,534 → 725/39,222 | custom 分支（开局 / 退出 / 不存续玩 / 结算 / 绘制 / 点击）+ `codeSub` 副标题 |
| `57-v481-gamepad.js` | 437/19,763 → 437/19,854 | over 焦点加 custom（`reset / copy / home / card`） |
| `58-v481-share.js` | 656/31,130 → 673/32,246 | `v481RunSummary()` 新增 `mode='custom'` 分支 |
| `60-v49-evolve.js` | 占位 1 行 → 147 行 / 8,132 B | 新模块：进化 / 合成（C 线） |
| `61-v49-custom.js` | 占位 1 行 → 421 行 / 17,898 B | 新模块：自定义挑战码 UGC（A 线） |
| `60-main-loop.js` → `62-main-loop.js` | 111/4,193 → 111/4,193 | 仅改名（内容不变） |
| 合计 | 61 模块 / 18,238 行 / 1,126,533 B → **63 模块 / 18,923 行 / 1,161,653 B** | `src/manifest.json` 同步（序号 00…62 连续）；`index.html` 与 `src/snapshot.json` 由 `node tools/build.mjs` 重建 |

- **版本常量**（`f160f03`）：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version` → `v49.0.0`；`src/snapshot.json`：`bytes=1163215`、`sha256=92A62861…3605`、`scriptInnerBytes=1161653`、`modules=63`；`tools/ci-smoke.mjs` 锚点：`EXPECTED_VERSION='v49.0.0'`、`EXPECTED_INDEX_SHA256=92A62861…3605`、`EXPECTED_INDEX_BYTES=1163215`。
- **未改**：`src/template.html` 的其它内容、`src/js/00–54` 中除上表外的全部文件、`01-i18n.js`、`UPGS` 22 条、`V48_MODS`、`tools/*`（除 `ci-smoke.mjs` 锚点）、根 `manifest.json` / `sw.js` / `package.json` 候选期仍为 v48.1.0。

## QA 覆盖要点（独立 harness，只读候选）

- **`qa_v49_evolve.mjs`（88 条，对 `19b0e0f` 88/88）**：A 数据自洽（导出、8 条 id 顺序、字段齐全、中文名 / 描述逐字、16 源线互不重复且未用 6 条、阈值 ≤ `UPGS.max`、`UPGS` 仍 22 条、干净新局 `S.evos=[]`）；B 8 配方直驱（每条 `startGame(1)` → 注入阈值 → `check()` 返回 `[id]`、全 18 项 stat 对比期望、两线封到 `UPGS.max`、`pins` 去 a/b 且落盘、toast「进化！{名}」仅 +1、再 `check()` 幂等、`pickCards()` 200 次不含源线）；B-R1 真实鼠标点击选卡（`barrage`）触发 + 存档落盘；B-R2 `apex` 经 `clickCard` 路径触发；C 封存 / 幂等（超阈值仍封到 max、一次运行先后两条累积、16 线同时达标一次触发 8 条、不写 `flashA`、空态返回 `[]`）；D 持久化（`saveRun` / `restoreRun` 往返、旧档缺 `evos` → `[]`、脏 id 过滤、非数组归一）；E 提示 / 绘制（`fillText` 捕获「已进化 ✦ 弹幕风暴 · 磁轨炮」、`draw()` 不抛错）；F 红线（无进化 `drawCards` 文本序列 === D0 基线、普通 Heat 0 载入 / +120 / +540 帧状态签名逐字节 === D0 基线、`OPT.keys` 9 / 设置 19 / 成就 11 / 军械库 11 件 295 / `UPGS` 22）；G EN（8 名称 / 描述 / toast / 表头无汉字）；H 全程 0 异常。
- **`qa_v49_custom.mjs`（126 条，对 `9c73dd3` r6 126/126；A 26 / B 17 / C 11 / D 13 / E 13 / F 14 / G 12 / G-EN 9 / H 10 / Z 1）**：A 码制往返（11 组 spec，含 seed 边界 `1 / 0xFFFFFFFF / 0x80000000 / …`、词缀首 / 中 / 尾、diff 0/1/2；独立参考编码器逐位比对 11/11；手抄容忍 8 类）；B 拒因（篡改 chk / seed / meta、seed=0、diff=3、mask 0/4/11、meta 高位、末字符 ≥4、非法字符、空串、长度越界 → 对应 reason 与中英错误文案）；C 本周精选（3 条结构 / 去重 / 稳定 / 回解、12 个连续 ISO 周 36 条自洽、周间轮换、seed 与词缀与独立参考 42 组全等）；D 开局与随机流（`kind='custom'` / `OPT.diff` / `S.heat=0` / 同码两次开局 16 项签名字节级相等且各跑 30 帧、退出恢复 `OPT.diff` 与 `grnd` 默认流、不写 `tincan.run` / `history` / `best` / `ach` / `meta`）；E 本码最佳（500/4 → 400/9 不覆盖 → 500/5 覆盖 → 450/12 不覆盖 → 600/2 覆盖、recent 去重、坏 JSON 默认值、脏字段归 0、32 码淘汰）；F 浮层 DOM（8 个元素、`h=340`、ZH 标签逐字、鼠标点击 `v49Feat1/0` 与 `v49CodeRandom` 开局 spec 一致、手抄码 / Enter 开局、4 类非法码不关浮层、每日码仍走每日）；G 结算 / 分享（真实鼠标点击 reset 重开同码 / home 回标题恢复难度、`shareText`、`__v481.summary()` custom、PNG 1200×630）；G-EN；H 手柄（over ids `reset,copy,home,card`、A 重开同码）与红线（`OPT.keys` 9 / 设置 19 / 成就 11 / 军械库 11 件 295）。
- **实现线自测**（提交分支上）：evolve 自写冒烟 118 条（静态红线 5 + 加载 1 + A 10 + B 3 + C 64 + D 10 + E 8 + F 11 + G 6 + Z 1）；custom 自写冒烟 81 条（A 17 / B 9 / C 9 / D 7 / E 7 / F 15 / G 2 / H 9 / I 3 + C4 等）。这些数字来自实现线，合并候选上的复跑以 Lead 回填为准。

## 未发布期间的状态说明

- 本文件写于**发布候选阶段**：`index.html` 已是 v49.0.0 内容（`VER='v49.0.0'`），但仓库根的 PWA 清单 / Service Worker / `package.json` 仍是 v48.1.0；`index.v49.0.0.html`、`dist/TINCAN-v49.0.0.zip`、Release `v49.0.0`、itch 两包 / 描述 v8 / Devlog 都还不存在。从仓库直接打开或部署 `index.html` 只会看到「内容 v49.0.0、PWA 缓存名 v48.1.0」的候选状态，属预期。
- **回退路径随时可用**：v48.1.0 的入口副本、发布包与 Release 都在原位（见 [ROLLBACK_v49.0.0.md](ROLLBACK_v49.0.0.md)）；v49 的存档键 `tincan.custom` 与 `S.evos` 被 v48.1.0 安全忽略。
- **若用户取消发布**：保持候选状态即可——不 push、不建 Release、不更新 itch；`docs/ITCH_PAGE.md` §22 保持「发布进行中」；各文件的「待回填」保持原样不改写为发布数据。

## 已知限制

- **进化**：只在 `clickCard` 选卡路径触发（开局保底、起步补发、注入 `taken` 均不触发）；源线满级封存后不可再抽（`S.pins` 同步移除）；含军械库卡的配方受持有门控；无独立「进化图鉴 / 说明屏」，效果只在触发 toast 与选卡屏「已进化」行展示；8 条配方数值为设计值、未真人校准；EN 描述为意译、未经母语审校。
- **自定义挑战码**：只编码 seed + 词缀 + 难度（20-bit 校验，**不是防伪 / 防作弊**），不含昵称、无后端、无排行榜、无云同步，好友互发靠复制文本 / 成绩卡；本周精选按**本地日期**的 ISO 周轮换（离线可用，跨时区 / 改系统日期会得到不同当周）；自定义局不写 `tincan.run`（刷新即重开），不写战绩 / 不更新总最佳 / 不发成就徽章 / 不解锁 Heat；`tincan.custom` 的 best ≤32 码、recent ≤8；挑战码浮层仍是 HTML DOM，手柄不覆盖输入与精选行点击（沿用 v48.1 边界）；浮层高度增至 340，极小视口（高度约 <364）可能溢出（以实测为准，待合并后 r1 确认）；`qa_v49_evolve` / `qa_v49_custom` 不在 CI，需本机 Chrome/Edge + Node ≥ 22。
- **继承**：v48.1.0 / v48.0.0 的全部边界（手柄不覆盖教程 / 改键 / 浮层、成绩卡系统字体与下载降级、`tools/qa` 本地验收、主题 6「霜港」未做、英文 UI 未经母语审校、性能采样仅 60 s 等）继续有效。
- 完整清单见 [KNOWN_LIMITATIONS_v49.0.0.md](KNOWN_LIMITATIONS_v49.0.0.md)。

## 升级与回退

- **玩家（在线）**：发布后刷新页面即可；PWA 首次刷新会在后台把 Service Worker 切到 `tincan-v49.0.0`，必要时再刷新一次。旧存档自动继承：`tincan.custom` 缺省为空、`tincan.run` 旧档缺 `evos` 归 `[]`。
- **玩家（离线）**：发布后重新下载 `dist/TINCAN-v49.0.0.zip` 解压覆盖（或 Release `v49.0.0` 资产）；旧存档自动继承。
- **回退到 v48.1.0**：用 `index.v48.1.0.html`（1,128,095 字节 / `4D47D53E…44EE`）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB5…508C`）或 GitHub Release `v48.1.0`；仓库 / Pages / itch 步骤与缓存注意点见 [ROLLBACK_v49.0.0.md](ROLLBACK_v49.0.0.md)。
- 变更明细见 [CHANGELOG_v49.0.0.md](CHANGELOG_v49.0.0.md)；玩法说明见 [GAMEPLAY_zh.md](GAMEPLAY_zh.md) 末尾「v49.0.0 新增」小节；工程说明见 [ENGINEERING_zh.md](ENGINEERING_zh.md) §6.5。
