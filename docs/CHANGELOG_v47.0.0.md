# TINCAN v47.0.0 CHANGELOG

> 发布日期：2026-12-30 · 基线：v46.1.0（保留 `index.v46.1.0.html` 与 `dist/TINCAN-v46.1.0.zip` 可回退）
> 入口：`index.html` = `index.v47.0.0.html`（**935,186 字节**，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`）

## Added

### 主题专属 BOSS（首批 2 个）
- 新增 BOSS 公共脚手架：`BOSS_BY_THEME`（5 主题全表，仅 `forge` / `ruins` 启用 `BOSS_ENABLED`）、`e.variant`、变体 GL 配色 `BOSS_IRON`、地面区系统 `bossZones`（先预警后结算，≤6 条，随存档入档）、敌方弹幕闸门、变体 HUD 名 / 横幅 / 规则行；文案走独立双语块 `EN_V47B`。
- **熔炉 · 熔渣暴君（Slag Tyrant）**，第 10、60、110… 波：9 发宽慢扇面（0.105 rad 间隙、0.72× 弹速）；炉口喷发地面区（半径 54、白环 1.10s 收缩后爆炸并伤害 1 点，P1 爆后 6 发 / P2 8 发慢速环弹；P1 / P2 均 3 个落点）；二阶段环形弹幕与 9 发扇面交替，侧舱点射保留。
- **废墟 · 残垣炮垒（Ruin Bastion）**，第 20、70、120… 波：正面重甲 ×0.65、背面 ×1.25（P2 装甲剥落恢复 ×1.0）；重炮点射 420px 实时跟瞄虚线（P1 2 条 / P2 3 条，重炮弹 1.70× 弹速）；落石地面区（半径 46、白环 0.95s；P1 3 个 / P2 4 个）；`keepRange` 走位（<240 后撤 / 240–360 切向 / ≥360 接近）；二阶段环形 8 / 12 / 16 发与三线重炮交替。
- 其余 3 个主题（Wilds / Mire / Sandstone）仍为现行要塞巨像（`e.variant=-1` 回退），数值 / RNG 与 v46.1.0 逐位一致。
- 变体新招式预警下限：普通 ≥0.85s、困难 ≥0.70s；测试钩子 `window.__v47.boss()/zones()/bossConfig()`。

### 波间事件（2 种 + 确定性基建）
- 排期与类型：`evtHash / evtWave / evtTypeFor` 纯哈希（`runSeed` + `wave`），不调 `grnd()`；第 7 波起每 5 波一次（7、12、17、22、27…），10 的倍数不触发；教学局跳过；每日同规则。
- 状态与入口：`S.evt`（内嵌 between 子状态）、`evtOnEnterBetween()` 单入口、`evtResolve()` 单结算、`evtOfferType()` 确定性降级；`S.runSeed / pickMode / buff / bounty / bonusPicks` 随 `tincan.run` 入档（`reset()` 清零）。
- **补给箱（cache）**：抢修 +2 生命（满血改 +100 分）/ 整备强化（下一波移速 +12%、射速 +10%、受击无敌 +0.4s，用后精确回退，仅生效一波）/ 拆解换分 +200 / 离开。
- **祭坛（shrine，简化版）**：血祭 `maxhp −1`（`maxhp ≤ 2` 禁用；`hp` clamp 到 `[1, maxhp]`）/ 财祭扣 `clamp(floor(score × 0.12), 150, 500)`（分数 < 150 禁用）/ 离开；血祭与财祭均奖励额外 1 次常规五选一（`S.runPicks=1` 复用 cards 循环）。
- 额外抽卡走独立随机流（`evtPickCardsIso`）：临时切换 `_grnd` 后还原，选不同选项不推进主随机流。
- 文案走独立双语块 `EN_V47E`；钩子 `window.__v47.evt*`。

### Heat 进阶难度 1–10
- 解锁：任意基础难度非每日局击败第 30 波要塞 BOSS；旧战绩 `tincan.history` 中 `wave ≥ 31` 回溯发放；新存储键 `tincan.asc`。
- 累计词缀 H1–H10（余烬 / 灼热 / 淬火 / 过载 / 断供 / 锁喉 / 焦土 / 白热 / 处刑 / 熔毁）：
  - H1 敌弹速度 +6%、敌人开火间隔 −4%；
  - H2 敌人移速 +5%、每波敌人 +5%、敌人数量上限每 2 点 Heat +1；
  - H3 精英保底每 6 个敌人必有 1 个带词缀（`swift → shield → burst → split` 轮换、不掷骰）、词缀起始波 −1、词缀概率 +10%；
  - H4 敌人生命 +8%、敌方子弹伤害升档波次提前 4 波；
  - H5 清波选卡 5→4 张、BOSS 奖励 3→2 次；
  - H6 敌人开火间隔再 −5%、狙击/BOSS 蓄力预警 −10%、词缀概率 +20%（上限 36%）；
  - H7 取消每 3 波清波回血、开局复活次数 −1；
  - H8 BOSS 核心过载阈值 +8%、BOSS 生命 +10%；
  - H9 精英保底加密为每 4 个、BOSS 波额外 1 辆带护盾重装（`t=3.2s`）；
  - H10 敌弹速度再 +8%、敌人数再 +8%、敌移速再 +4%、词缀上限 42%、要塞波随从系数 0.60→0.80。
- 单一事实源：`heatOn() / heatMods() / diffNow()` 读侧合成有效难度，`DIFF` 表与 `OPT.diff` 永不改写；H0 与 v46.1.0 逐字节同流。
- 记录：Heat ≥ 1 最高分写 `tincan.asc.best[h]`，`tincan.best` 语义不变；每日挑战固定 Heat 0。
- UI：标题界面 HEAT 选择器（锁定态提示「未解锁」）；HUD / 结算 / 战绩显示 Heat；战绩条目新增 `heat` 字段，难度列如「困难 · H7」；双语由 `V47_TXT` + `EN_V47` 承接。

### 钢铁徽章与军械库（MVP）
- **钢铁徽章**：表 B-1 全部一次性来源（成就、BOSS 20/30、到达 30/50 波、Heat≥5 击败第 20 波 BOSS、Heat 相关新成就）计入 `tincan.meta`；每日挑战当日首次结算 +5；旧档按 `tincan.ach` / `tincan.history` 回溯迁移；`granted` 台账防重复。
- **军械库**：成就面板新增「成就 / 军械库」tab；MVP 5 件（合计 95 徽章）：涂装·锈金 10、涂装·极光 10、玻璃大炮 20（伤害 +2 · 生命上限 −1，上限 3 级）、车体·炉心 25（生命 +2 · 移速 −10% · 余温：每波开始生命为 1 时回 1 点）、磁轨加速 30（弹速 +35% · 穿透 +1 · 射速 −10%，上限 3 级）。
- 新升级卡未拥有时不会进入抽卡池；新配色 / 新车体在车间按已拥有过滤；不锁任何现有 69 个部件、18 条升级线、10 种配色。
- 调试 URL `?heat=N`、`?unlock=asc|meta` 仅本次加载内存生效、不写盘；钩子 `window.__v47.meta*`。

### 成就
- 成就 9 → 11：`asc_first`「初燃」（以 Heat ≥ 1 击败任意要塞 BOSS）、`asc_melt`「熔毁行者」（以 Heat 10 击败第 20 波要塞 BOSS），追加于 `V46_ACH` 末尾。

## Changed

- 版本：`<title>` 与 `const VER` → `v47.0.0`；`manifest.json` name → `TINCAN 铁罐 v47.0.0`；`sw.js` 缓存名 `tincan-v47.0.0`、CORE 加入 `./index.v47.0.0.html`；`tools/ci-smoke.mjs` 锚点 → v47.0.0 / `77F1F78F…E6FE` / 935186。
- 存档：`tincan.run.S` 追加可选字段 `runSeed / evt / pickMode / buff / bounty / bonusPicks / heat` 与顶层 `bossZones`（≤6 条）；`restoreRun()` 白名单并集；旧档缺省安全（`S.heat` 显式为 0，`evt/buff/bounty` 为 null，`runSeed` 为 0）。
- BOSS 变体波：熔炉 / 废墟主题的 BOSS 波改为主题变体；BOSS 击杀分支改为并集（`v46AchUnlock('boss_first')` + 清空 `bossZones` + `v47OnBossKilled(e)`）。
- `nextWave()` 顺序：`evtBuffRevert` → `S.wave++` → `evtBuffApply` → `genMap` → 数量/heatMods → `spawnQ` → baseN → boss push → `v47AnnotateSpawnQ`；`makeEnemy(q.type, p.x, p.y, q.affix)` 透传 `affix`。
- 成就面板 / 结算 / 战绩 / HUD / 标题界面：成就数 n/9 → n/11；Heat 徽标与 HEAT 选择器；军械库 tab。
- 测试夹具：`qa_daily` / `qa_i18n` 版本期望改为 v47.0.0、成就 11，A12 允许新增文案 `['未解锁']`；`v47/eng/verify-v47.mjs` 依次跑 qa_daily / qa_i18n / ci-smoke。

## Fixed

- **R-01（合并后修补）**：`v47BDiffIdx()` 原先用 `diffNow().bossCharge` 反推难度档，Heat H6/H10 将 `bossCharge` 降为 0.75×0.90=0.675 后被误判为困难档，普通档变体预警下限从 0.85s 掉到 0.70s（H6/H10 实测 forge 0.70 / ruins 0.7088）。改为 `clamp(OPT.diff | 0, 0, 2)`（按基础难度分档）后，普通档 H6/H10 预警恢复 0.85 / 1.10 / 0.95s。release 935,130B `C4993EB3…` → 935,186B `77F1F78F…`。
- 随 R-01 一并记录：Heat H6/H10 下预警时长只受基础难度影响，不再叠加 `bossCharge` 缩减——这是设计要求（普通新招式 ≥0.85s），不是回归。

## Compatibility

- 新增存储键：`tincan.asc`（Heat：`unlocked / sel / best / cleared` 等）、`tincan.meta`（`badges / earned / granted / owned`）。
- 旧存储键与格式不变：`tincan.opt` / `tincan.run` / `tincan.best` / `tincan.daily` / `tincan.daily.hist` / `tincan.ach` / `tincan.history` / `tincan.lang` / `tincan.pins`。
- v46.1.0 读新档：忽略 `tincan.asc` / `tincan.meta` 与 `tincan.run` 未知字段；`OPT.load.hull` 若指向未拥有的新车体（索引 8）按标准车体兜底、新配色 `% PAL.length` 兜底、未知升级卡 id 被过滤（实测回退无错）。
- 每日挑战记录与规则不变；每日固定 Heat 0，不写 `tincan.run`。
- 回退：保留 `index.v46.1.0.html` 与 `dist/TINCAN-v46.1.0.zip`；见 [docs/ROLLBACK_v47.0.0.md](ROLLBACK_v47.0.0.md)。
- 已知限制见 [docs/KNOWN_LIMITATIONS_v47.0.0.md](KNOWN_LIMITATIONS_v47.0.0.md)。

## 验证

- `v47/eng/verify-v47.mjs` 对最终 release（`77F1F78F…`）：**ALL PASS** —— qa_daily **87/87**（55.8s）、qa_i18n **132/132**（56.9s）、ci-smoke **PASS=13 WARN=0 FAIL=0**（8.7s，exit 0）。
- 特性 / 集成 QA（`v47/qa-run/V47_FEATURE_QA_REPORT.md`，适配后）：boss **56/56**、meta **199/199**、联合回归 **64/64**、events **89/90**；合计 **408/409**，唯一 FAIL 为 E4 测试夹具跨页 `tincan.pins` 残留的假阳性（非产品缺陷）。
- 性能（60s live，2560×1600 GL，RTX 4060 Laptop，`demo=1&wave=1…`，seed 43）：avgFps **236.16**、p99.9 **33.4ms**、max **175ms**（单帧回调外停顿，work 1.5ms）、pageErrors **0**，跑到第 7 波（含 w7 事件波）；v46.1 基线 236.08 / 37.5ms / 200.2ms。between：事件面板单帧最大 **4.1ms**、BOSS 整备 **3.6ms**（≤70ms 目标）；Heat10/Heat0 纯逻辑 **×1.16**。
- 冒烟（10s 静置 ×5）：`gl=1/gl=0` wave1、wave10（forge）、wave20（ruins）、heat10 —— 0 page error / console error / unhandled rejection，rAF ≈122–124/500ms。
