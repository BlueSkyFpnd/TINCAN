# KNOWN LIMITATIONS / 已知限制 v47.0.0

> 发布版本：**v47.0.0 · 2026-12-30**。入口 `index.html` = `index.v47.0.0.html`（935,186 字节，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`）。
> 本文件只列 v47.0.0 的相对变化、范围外未做项与验证边界；v46.1.0 及更早的完整披露见 `docs/KNOWN_LIMITATIONS_v46.1.0.md`（并由其引用 `docs/KNOWN_LIMITATIONS_v46.0.0.md` / `docs/KNOWN_LIMITATIONS_v44.1.0.md`）。

## 一、主题 BOSS（新增范围与边界）

- **只启用了 2 个主题**：熔炉（`forge`，第 10、60、110… 波）与废墟（`ruins`，第 20、70、120… 波）。其余 3 个主题——Wilds（第 30 波起）、Mire（第 40 波起）、Sandstone（第 50 波起）——仍回退为现行**要塞巨像**（`e.variant = -1`），数值 / RNG 与 v46.1.0 逐位一致；主题专属变体为后续版本工作。
- **数值平衡未做 TTK 校准**：未跑「3 难度 × 5 BOSS 波」的 TTK 偏差脚本，设计建议的 ±15% 调参（`sigCd` 等）尚未执行；当前数值来自设计稿默认值（`hpMul 1.08 / 0.90`、`fan 9 发 @0.105`、`ring 10/14/18` 与 `8/12/16`、`ventR 54`、`rubbleR 46` 等）。
- **废墟 P2 同时保留主炮三线与签名三线**（设计未明确删减，按实现说明）；变体环形整批弹也走 `bossEmit` 闸门（设计原文写「环形不丢」，实现为整批闸门，整批丢弃的优先级见 `v47/candidates/boss` 报告）。
- **BOSS 预警 floor 与 P2 提速的取舍**：对变体主炮 / 重炮线按普通 0.85s、困难 0.70s 取 floor（按基础难度分档）；Heat H6 的 `bossCharge ×0.90` 不再压低变体新招式的 floor（R-01 修复后的既定行为）。
- 地面区 `bossZones` 固定上限 6；超出的落点被丢弃（由设计规则决定，未做排队）。
- **60s live 性能未覆盖 w10 BOSS 战逐帧**：60s demo 跑到第 7 波（含 w7 事件波），BOSS 与事件的帧内开销由集成 QA 的 between 计时（事件面板 4.1ms / BOSS 整备 3.6ms）与 10s × 5 冒烟覆盖；更细的 BOSS 战逐帧剖析（如 `?perf=200`）未做。

## 二、波间事件（未实装项与边界）

- **精英悬赏（P1）未实装**：`evtTypeFor` 仍按设计返回 shrine / cache / elite，但实发经 `evtOfferType()` 以哈希确定性把 elite 降级为 cache 或 shrine（并相邻去重）；事件池实际只有补给箱与祭坛两种。`S.bounty` / `S.bonusPicks` 为**存档管道预留**（真实玩法恒为 `null` / `0`），不参与玩法、不发放奖励。
- **精工三选一（P2）未做**：血祭 / 财祭的奖励统一为「额外 1 次常规五选一」（`S.pickMode = null`），无精工池、无 3 张卡布局。
- **额外抽卡走独立随机流**（`evtPickCardsIso`）：设计原文为直接 `pickCards()`，但那样会推进主 `grnd`、破坏「选项不污染随机流」的验收；实现改为临时切换 `_grnd` 后还原（`S.evt.rerolls` 为新增可选子字段）。
- **事件面板几何自适应**：按钮高自适应（clamp 42–54，小屏压至 26、两行并单行），不是设计图固定像素；1280×720 下全部 ≥42px 且不越界，更小视口仅做了布局压缩，未做真机触屏验证。
- **旧档不补发**：`evtOnEnterBetween()` 跳过 `runSeed === 0` 的局（v46.1.0 遗留的续玩档不补发事件）；`jumpTo()` 清未结算的 `S.evt`（跳过的波不保留事件）。
- **教学局跳过**、每日挑战同规则；事件不写 `tincan.run` 的每日局路径未变。
- `OPT.events` 开关未做（设计范围外）。

## 三、Heat 1–10 与钢铁徽章 / 军械库（MVP 边界）

- **解锁口径**：仅「任意基础难度、非每日局、击败第 30 波要塞 BOSS」；击败后从暂停菜单直接返回标题（不经过 `gameOver`、不写 `tincan.history`）的玩家不会解锁，需下次再打。旧档回溯以 `tincan.history` 中 `wave ≥ 31` 为准（`history` 最多 10 条，超出即无法回溯）。
- **解锁后 1–10 全部可选**，不做逐级解锁；每日挑战固定 Heat 0，Heat 最高分不写入 `tincan.best`。
- **平衡未验证**：Heat 10 叠普通 / 困难的强度（设计估算约「困难 + 一档半」）未跑模拟脚本确认。
- **军械库仅 5 件 MVP**（涂装·锈金 10、涂装·极光 10、玻璃大炮 20、车体·炉心 25、磁轨加速 30，合计 95 徽章）。二期 6 件**未做**：车体·掠影、附件·双联炮座、装甲·余烬镀层、以战养战、相位校准、车体·棱镜。因此一次性徽章来源（上限 235 + 每日 +5）在当前版本会明显多于可消费量（95）。
- 新升级卡（玻璃大炮 / 磁轨加速）未拥有时不会进入抽卡池；拥有后进入池子会稀释原有卡池概率（设计预期内）。
- 军械库并入成就面板（tab），无独立入口。
- 炉心车体的余温被动只在「每波开始、生命恰为 1 且上限 > 1」时回 1 点，不改变 `tincan.best` / 每日规则。

## 四、成就与存档

- 成就 **9 → 11**：`asc_first`「初燃」（Heat ≥ 1 击败任意要塞 BOSS）、`asc_melt`「熔毁行者」（Heat 10 击败第 20 波要塞 BOSS）。成就面板仍为 Canvas 面板（不滚动），现显示 n/11。
- 新增键 `tincan.asc`（`{v, unlocked, sel, best:{h:score}, cleared:{h:1}, flags:{}, seenUnlock}`）与 `tincan.meta`（`{v, badges, earned, granted, owned}`）；`tincan.run.S` 追加可选字段 `runSeed / evt / pickMode / buff / bounty / bonusPicks / heat` 与顶层 `bossZones`（≤6 条）。
- 回退兼容：v46.1.0 读新档忽略未知字段、`OPT.load.hull` 指向未拥有新车体时按标准车体兜底、未知升级卡被过滤（实测回退无错）；但新内容在 v46.1.0 中不可用，详见 `docs/ROLLBACK_v47.0.0.md`。

## 五、验证边界

- `v47/eng/verify-v47.mjs` 对最终 release：**ALL PASS** —— qa_daily **87/87**、qa_i18n **132/132**、ci-smoke **PASS=13**。
- 特性 / 集成 QA 合计 **408/409**；唯一 FAIL 为 events **E4** 测试夹具跨页 `tincan.pins` 残留的**假阳性**（Phase D 旧页 rAF 在 `fresh()` 清空 localStorage 后写回 pin，导致 leave 页抽到锁定卡、击杀顺序与其它页不同；独立无 pin 复现与注入 `S.pins=['spread']` 反证均已做，playout 行为无缺陷）。该用例在合并 QA 中仍标记为 FAIL；未改测试夹具。
- 性能复测范围：60s live、2560×1600 GL、RTX 4060 Laptop、默认画风、demo 1–7 波、seed 43（avgFps 236.16 / p99.9 33.4ms / max 175ms / pageErrors 0）；**移动端与低端设备未测**、长局（>7 波、多 BOSS）未全量复测、2D 回退性能未复测。
- 英文界面经自动化 QA（132/132）与新增 EN 文案无汉字检查，但**未经英语母语审校**；新文案为独立字典（`EN_V47B` / `EN_V47E` / `V47_TXT` + `EN_V47`）。
- 未做全量模块化（按轻量 E 约定）；`v47/launch/build-html5-zip.mjs` 等上线脚本的版本号由发布负责人同步。
- 未做：`OPT.events` 开关、精英悬赏（P1）、精工三选一（P2）、其余 3 主题 BOSS、军械库二期 6 件、新成就与事件 / 徽章的额外扩展、TTK 平衡脚本、移动端真机。

## 六、继承自 v46.1.0（未在本版重测 / 未闭合）

- 换波整备仍存在单次 56–64ms 的暂停、`play` 早期一次性约 184–203ms 长帧、首屏 `loadMs` +0.2–0.3s、约 23.5MB CPU 画布/纹理缓存（v46.1 数据；本版 60s live 的 max 175ms 属回调外停顿）。
- 每日挑战为纯本地记录（`tincan.daily` + `tincan.daily.hist` 最近 7 天，无排行榜 / 云同步）；每日局不写 `tincan.run`、刷新重开。
- 英文未经母语审校、`SETTINGS/PAUSED` 等既有英文标题保持原设计；剪贴板权限兜底（复制成绩）行为不变。
- 继承 v44.1.0 的 FX WARN（muzzle 首用余量约 0.4ms、tread 冷启一次性约 +562.8ms、damage/dash 视觉边界）与未闭合的 36run / 长局 / 显存等项。
- 以上各条的完整披露见 `docs/KNOWN_LIMITATIONS_v46.1.0.md` 及其引用的 v46.0.0 / v44.1.0 文档；本版未对其做回归性复测。
