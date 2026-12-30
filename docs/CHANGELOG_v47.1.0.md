# TINCAN v47.1.0 CHANGELOG

> 发布日期：2026-12-30 · 基线：v47.0.0（保留 `index.v47.0.0.html` 与 `dist/TINCAN-v47.0.0.zip` 可回退）
> 入口：`index.html` = `index.v47.1.0.html`（**968,929 字节**，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`）
> 构建：56 个 src 模块，scriptBytes 967,367；`<title>TINCAN · 铁罐 v47.1.0</title>`、`VER='v47.1.0'`

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| `v471/boss` | `a8e8664` | `v47.1 boss: Prairie Alpha + Sirocco Vortex + Mire Lurker (5/5 themed bosses)`；自测 94/94 |
| `v471/events` | `da21795` | `v47.1 events: implement Elite Bounty (P1)`；自测 58/58 |
| `v471/armory` | `0ceb2ef` | `v47.1 armory: phase-2 unlocks (shade, twin mount, ember plating, scavenger, phase tune, prism)`；自测 99/99 |
| merge | `22c4624` | `Merge branch 'v471/armory'`（events 已快进至 `da21795`；仅 `src/snapshot.json` 冲突，取 ours 后重建） |
| merge | `b4fc913` | `Merge branch 'v471/boss'`（`index.html` / `snapshot` 重建；唯一源码冲突 `src/js/20-main-update.js` 用并集：`if(q.elite){…}` 与 `if(q.add) en.add = true;` 两块并存） |
| bump / 调参 | `3e11594` | `v47.1.0: 5/5 themed bosses, Elite Bounty (P1), Armory phase 2, TTK tuning`（7 files，+465/−95；含 TTK 微调、`ci-smoke` 锚点） |

- 三线均起自 `ae1758e`（v47.0.0 后的模块化重构提交）；合并后 main 相对 `origin/main` ahead 6（发布提交另行生成，见 `docs/project/RELEASE_RECORD_v47.1.0.md`）。
- 源码相对 `ae1758e`：`src/js/` 22 个模块 **+610 / −110 行**；`src/template.html`、`src/manifest.json`、`src/snapshot.json`、`index.html` 重建；`tools/ci-smoke.mjs` 锚点更新。

## Added

### 主题专属 BOSS 5/5（`v471/boss` → `a8e8664`）

- 新增 3 个主题变体（`src/js/03-boss-variants.js` 主体，`BOSS_ENABLED` 5/5 全 true；`__v47.boss().variant` = forge / ruins / wilds / mire / sand）：
  - **荒野 · 荒原头狼（Prairie Alpha）**，第 30、80、130… 波：绕圈游斗（`orbitT` 3→4→5s 确定性换向，不耗 `grnd`）+ 红色通道预警后直线扑击（通道起点 = 扑击起点，蓄势期原地 `v47Hold`，扑击 `lungeT=0.38s`，落点后硬直）+ 唤群跟班（`spawnQ` 条目 `add:true`，上限 4，二阶段转场先唤 2 只、之后 `packCd` 再唤、w ≥ 60 每次 3 只；随 `enemies` 入档）。
  - **泥沼 · 泥沼潜鳄（Mire Lurker）**，第 40、90、140… 波：下潜不可选中 / 不可见（`hitEnemy` 早退、友方子弹穿行不消耗、燃烧每跳跳过、2D/GL 隐藏、HUD BOSS 血条保留）→ 地面白环（`bossZones` `dmg:0` 仅画）收完后从出水点冒出并射出水环（P1 8 发 / P2 10 发，二阶段双环），随后约 0.25s 硬直。
  - **砂岩 · 沙暴旋涡（Sirocco Vortex）**，第 50、100、150… 波：双联旋臂螺旋扫射——实时旋转扇区预警（`rot`，两臂对置）→ 每轮 6 发、轮间隔 0.28s；P1 3 轮 step 0.42，P2 5 轮 step 0.36；首轮 3.5s 后每 6.0s（P1）/ 5.0s（P2）；P2 固定在三拍循环「环 → 扇 → 旋臂」的第三拍；每次起手方向交替；主炮扇面 7 发、P2 环形 15 发照旧。
- 熔炉·熔渣暴君（第 10、60、110… 波）与废墟·残垣炮垒（第 20、70、120… 波）回归：v47.0.0 行为不变（回归断言全过），ruins 仅重甲系数调参（见 Changed）。
- HUD：wilds / sand / mire 在 BOSS 名后追加一行机制提示小字（`26-hud`；文案进 `EN_V47B`，中英双语）。
- 共享模块改动（10 个）：`11-bullets`、`13-enemies`、`14-flow-field`（keepRange 侧移 / 后撤朝向，6 处）、`19-run-save`、`20-main-update`（spawn 循环 `q.add`）、`23-extrude3d`、`26-hud`、`44-gl-landmarks`、`51-overlay2d`、`52-main-draw`。`__v47.boss()` 仅增量扩字段，旧字段名 / 义不变。
- 确定性：新签名选点 / 时序零随机，不改主 `grnd` 流（测试锁定同页重放与独立加载一致）；新色值 `BOSS_IRON.wilds/mire/sand` 3 组（暮玫瑰 / 苔绿 / 暖金，设计稿值，未经美术签字）。

### 精英悬赏 Elite Bounty（P1，`v471/events` → `da21795`）

- 事件池：`evtOfferType` 不再降级（= `evtTypeFor` 别名），elite 以约 **30% 权重**真实进入事件波（7、12、17…）的实发；纯哈希 `(runSeed, wave)`，不耗主随机流；相邻事件波不重复；每日同规则。
- 面板「精英悬赏」：说明 + 两选项「接单（押 150 分）」/「不接」；`S.score < 150` 接单禁用并显示原因。接单：`S.score -= 150; S.bounty = {wave: S.wave+1, state:'armed'}`。
- 下一波 `nextWave()`：`armed|active` 且 `bounty.wave === S.wave` → `spawnQ.push({type:'heavy', affix:'shield', elite:true, t:2.2})`（目标波 8+5k，永不落 BOSS 波）；生成循环（`20-main-update`）写 `en.elite=true; en.hp*=1.6; en.maxhp=en.hp; en.score*=2`，并画入场警报环（`ART.tok.enemyAlert`）。
- 击杀 `killEnemy`（`13-enemies`）：`e.elite && S.bounty.state==='active'` → `state='killed'`、`S.score += 350`（返还 150 + 奖励 200；常规击杀分另计）、`S.bonusPicks++`、横幅「悬赏达成」/ `BOUNTY CLAIMED`（1.3s）。
- 额外抽卡：`checkWave()` 中 `S.runPicks = picksForWave(S.wave) + (S.bonusPicks||0); S.bonusPicks = 0`（与 Heat 5 选卡收缩可叠加）。
- 失败：`checkWave` 入口 `active→failed`；强制清场（`waveT>80`、`stall>=3`）**先置 `failed` 再逐杀**，不算击杀；`failed` 横幅「悬赏失败」/ `BOUNTY FAILED`，押金不退。
- 边界：`retryWave` 重开同波（`armed|active`）经 `nextWave()` 再次压入精英（连续 retry 不叠）；普通模式 `jumpTo()` 清 `S.bounty=null`、押金不退；`reset` / 新局 / `restoreRun` 清理与坏值兜底（`19-run-save` 仅加兜底，`v:2` 与 key 列表未动）。
- 改动模块：`32-v47-events`（主）、`16-waves`、`13-enemies`、`20-main-update`、`18-run-start`、`19-run-save`。

### 军械库二期 6 件（`v471/armory` → `0ceb2ef`）

- 军械库 **5 → 11 件，总价 95 → 295 徽章**（新 6 件只追加，索引 0..N-1 的 MVP 5 件不动）：

| id | 名称 | 类型 | 效果 | 价格 | 条件 |
|---|---|---|---|---:|---|
| `hull_shade` | 车体·掠影 | 新底盘（被动 2） | 生命 −1 · 移速 +18% · 滑步：冲刺冷却 −25%（`P.dashCdMul=0.75`；`PARTS.hull[9]`，`HULLF[9]=0.88`） | 35 | 已拥有 `hull_forgeheart`（`cond:'forgeheart'`） |
| `gadget_twin` | 附件·双联炮座 | 新附件 | 弹丸 +1 · 射速 −10%（`PARTS.gadget[11]`） | 35 | Heat 已解锁（`cond:'asc'` → `ASC.unlocked`） |
| `armor_ember` | 装甲·余烬镀层 | 新装甲 | 生命 +1 · 受伤无敌 +0.3s · 受击反弹 1（`PARTS.armor[8]`） | 30 | — |
| `card_scav` | 以战养战 | 新升级卡（max 4） | 每 5 次击杀回复 1 生命（等级越高越易）；`P.vamp = P.vamp ? max(2, P.vamp−1) : 5` | 30 | — |
| `card_phase` | 相位校准 | 新升级卡（max 3） | 受伤无敌 +0.8s · 暴击 +10%；`P.shield += 0.8; P.crit += 0.10` | 25 | — |
| `hull_prism` | 车体·棱镜 | 新底盘（被动 3） | 生命 +1 · 移速 −4% · 折光：受伤后无敌时间 +0.5s（`PARTS.hull[10]`） | 45 | `cond:'h3_boss10'`（`ASC.flags.h3_boss10`，即 Heat ≥ 3 击败第 10 波 BOSS） |

- 计数：`PARTS.hull` 11、`PARTS.gadget` 12、`PARTS.armor` 9、`PAL` 12、`UPGS` 22。
- 购买新卡后进入卡池：**18 → 22**（下次开局 / 每日种子序列会变，预期）。
- 布局 / 展示：军械库列规则改 `lw>=420(zh)/500(en)` → 2 列；条件单独第三行；窄格省略「解锁」标签；车间仅排不下时压缩行距；新底盘 2D 加 2–3 行贴饰、3D 无新专属件；`25-text-ui-shapes` 新增 `cnClip` 截断；`26-hud` 冲刺冷却显示分母。
- 改动模块：`33-v47-meta-heat-armory`（主：目录 / 条件 / 布局）、`07-fx-entities-gear`、`10-movement-dash`（冲刺冷却乘 `dashCdMul`）、`17-upgrade-cards`（UPGS +scav +phase）、`18-run-start`（`baseStats`）、`24-draw-tank`（新底盘 2D 外观）、`25-text-ui-shapes`、`26-hud`、`29-garage`（车间布局自适配）。

### 平衡校准（TTK，`3e11594` 内）

- 新增 `v48/v471/balance/ttk-sim.mjs`（零依赖可复跑）与 `TTK_REPORT.md` / `ttk-results.json`：Heat 0、3 难度 × BOSS 波 10/20/30/40/50，基线 = 同波同构筑未变体巨像，阈值 ±15%。（工作区产物，不进公开仓库。）

## Changed

- **版本 / 构建**：`src/template.html` `<title>` → `TINCAN · 铁罐 v47.1.0`；`src/js/00-core.js` `VER='v47.1.0'`；`src/manifest.json` `version` → `v47.1.0`，统计刷新（56 模块、scriptBytes 967,367）；`node tools/build.mjs` 重建 `index.html`（968,929 B / `452159BC…A4B2`）。
- **平衡（TTK 校准后）**：`wilds.hpMul 0.90 → 0.85`；`ruins.armorFront 0.65 → 0.70`、`ruins.armorRear 1.25 → 1.10`（即残垣炮垒 P1 正面受伤 **70%**、背面受伤 **110%**，P2 全 1.0 不变）。预测：ruins 三面最大 |偏差| 20.8% → 14.9%；wilds bot +18.3/+19.2/+14.9% → +12.0/+12.8/+12.0%。forge / mire / sand 不调。
- **事件池**：实发类型由「cache / shrine 两种（elite 降级）」变为「cache / shrine / elite 三种」；`S.bounty` / `S.bonusPicks` 从「存档管道预留」变为真实参与玩法。
- **军械库**：货架 5 → 11 件、总价 95 → 295；`?unlock=meta` 从 5 件 → 11 件（仅内存，不写盘）。
- **测试锚点**：`tools/ci-smoke.mjs` → `EXPECTED_VERSION 'v47.1.0'`、SHA `452159BC…A4B2`、BYTES `968,929`。
- **文档**（发布批次）：新增 `docs/RELEASE_NOTES_v47.1.0.md`、`docs/CHANGELOG_v47.1.0.md`、`docs/KNOWN_LIMITATIONS_v47.1.0.md`、`docs/ROLLBACK_v47.1.0.md`、`docs/perf/PERF_SUMMARY_v47.1.0.md`；更新 `README.md`、`README.en.md`；`docs/GAMEPLAY_zh.md` 末尾追加 v47.1.0 小节；`docs/ITCH_PAGE.md` 追加 §18；`docs/project/RELEASE_RECORD_v47.1.0.md` 由发布负责人发布后记录。`docs/ENGINEERING_zh.md` 无需改（模块数未变）。
- **PWA**：`manifest.json` name / description → v47.1.0；`sw.js` `CACHE='tincan-v47.1.0'`、`CORE` 指向 `./index.v47.1.0.html`（旧缓存 `tincan-v47.0.0` 在 activate 时清）。

## Fixed

- **TTK 失衡（校准）**：荒野荒原头狼在自动机实测下偏慢（+18.3/+19.2/+14.9%，因高机动 + 扑击位移使命中率降约 25%）→ `hpMul 0.90→0.85`；残垣炮垒重甲随命中面在两极摆动（−20.8% ~ +19.1%）→ 收窄为 `armorFront 0.70 / armorRear 1.10`。均为单行常量，见 `v48/v471/balance/TTK_REPORT.md` §8 / §11 采纳记录。
- **合并冲突（`20-main-update.js`）**：`v471/events` 的精英生成块 `if(q.elite){…}` 与 `v471/boss` 的 `if(q.add) en.add = true;` 以并集保留（`v48/v471/resolve-merge.mjs`），两线行为均生效。
- **无真实产品缺陷**：特性 / 集成 QA 全部失败项均为测试脚本过期假设或测试夹具问题，已适配并记录在案——`qa_v47_integration.mjs` 原样首跑 60/64，4 项 FAIL（1.2 版本号、4.6 elite 入池、5.3 军械库 11 件、5.5b owned 11）为 v47.0.0 假设过期，适配后 64/64；合并后未发现需产品侧修补的缺陷。

## Compatibility

- 存档键与格式全部不变（**无新增键**）：`tincan.save` / `tincan.run` / `tincan.opt` / `tincan.daily` / `tincan.daily.hist` / `tincan.ach` / `tincan.history` / `tincan.lang` / `tincan.asc` / `tincan.meta`。
- `tincan.run` 仍 `v:2`；`S.bounty` / `S.bonusPicks` 沿用 v47.0.0 预留字段，`restoreRun` 仅加坏值兜底（未知 state / 非数值 wave / 负 bonusPicks → 安全缺省）。
- **v47.0.0 旧档**：缺新字段 = 默认巨像（`variant=-1`）/ 悬赏空 / 未拥有新 6 件；旧档 fixture 往返测试通过（含无 `runSeed/evt/bounty`、敌人无 `e.elite`、`spawnQ` 无 elite 的旧档）。
- **回退到 v47.0.0**：v47.0.0 读本版档忽略 `e.elite` 与活动悬赏（不消费 `S.bounty`）；`scav` / `phase` 卡与 4 个新部件 id 在旧版被过滤（少一张卡不崩，属预期）。
- 每日挑战规则不变；每日局不写 `tincan.run`（接单 / 击杀全程内存态）；每日固定 Heat 0。
- 回退见 [docs/ROLLBACK_v47.1.0.md](ROLLBACK_v47.1.0.md)；限制见 [docs/KNOWN_LIMITATIONS_v47.1.0.md](KNOWN_LIMITATIONS_v47.1.0.md)。

## 验证

- `node tools/build.mjs --check` PASS（bytes=968929 sha256=452159BC… modules=56）；`node --test tools/build.test.mjs` **5/5**。
- `v48/v471/eng/verify-v471.mjs`（对最终候选）：**ALL PASS** —— qa_daily **87/87**、qa_i18n **132/132**、ci-smoke **13/13**；仓库根 `node tools/ci-smoke.mjs` 独立实跑 13/13 PASS。
- 特性 / 集成 QA（对同一最终候选，日志 `v48/v471/logs-r1/`）：boss3 **94/94**、elite **58/58**、armory2 **99/99**、`qa_v47_integration` **64/64**、`qa_v471_extra` **26/26**；调参前候选同五套同样全绿（94/58/99/64/26）。
- 性能（60s live，2560×1600 GL，demo，seed 43）：avgFps **235.95**、p99.9 **37.4 ms**、max **175.1 ms**、frames 14,175、wave 7、pageErrors **0**；v47.0.0 基线 236.16 / 33.4 ms / 175 ms / 0（持平）。
- 发布打包遗留（QA 报告 §2 的根 `manifest.json` / `sw.js` v47.0.0 残留、`index.v47.1.0.html` 副本）由发布批次统一刷新，不属于代码变更。

## 模块改动索引（相对 `ae1758e`）

| 模块 | 所属线 | 改动要点 |
|---|---|---|
| `00-core.js` | bump | `VER='v47.1.0'` |
| `03-boss-variants.js` | boss | 主体：3 个新变体 + 共享钩子；TTK 校准（`wilds.hpMul`、`ruins.armorFront/armorRear`） |
| `07-fx-entities-gear.js` | armory | 新部件 / 护甲 / 新底盘参数（`P` / `PARTS`） |
| `10-movement-dash.js` | armory | 冲刺冷却乘 `dashCdMul`（掠影） |
| `11-bullets.js` | boss | 变体子弹 / 预警共享逻辑 |
| `13-enemies.js` | boss + events | 下潜不可选中早退；`killEnemy` 悬赏结算（+350 / `bonusPicks++` / 横幅） |
| `14-flow-field.js` | boss | `keepRange` 侧移 / 后撤朝向（6 处） |
| `16-waves.js` | events | `nextWave` 压入精英条目；`checkWave` 额外抽卡并入与 `bonusPicks` 归零、`active→failed` |
| `17-upgrade-cards.js` | armory | `UPGS` 追加 `scav`（max 4）/ `phase`（max 3） |
| `18-run-start.js` | events + armory | `jumpTo` 清悬赏；`baseStats` 新件效果；`reset` 清零 |
| `19-run-save.js` | boss + events | 存档往返 + 坏值兜底（`v:2` 未动） |
| `20-main-update.js` | boss + events | spawn 循环 `q.add`；精英属性 ×1.6 / ×2 与警报环；强制清场先置 failed；合并并集 |
| `23-extrude3d.js` | boss | GL 侧隐藏 / 新色值 |
| `24-draw-tank.js` | armory | 新底盘 2D 外观（贴饰） |
| `25-text-ui-shapes.js` | armory | 新增 `cnClip` 截断 |
| `26-hud.js` | boss + armory | BOSS 机制提示小字；冲刺冷却显示分母 |
| `29-garage.js` | armory | 车间布局自适配（11 件） |
| `32-v47-events.js` | events | 主体：`evtOfferType` 不降级、精英悬赏面板 / 结算 / 新钩子 |
| `33-v47-meta-heat-armory.js` | armory | 主体：11 件目录 / 条件 / 布局 / 文案 |
| `44-gl-landmarks.js` | boss | BOSS 线 GL 共享改动 |
| `51-overlay2d.js` | boss | BOSS 线 2D 共享改动 |
| `52-main-draw.js` | boss | BOSS 线主绘制共享改动 |

（另：`src/template.html`、`src/manifest.json`、`src/snapshot.json`、`index.html`、`tools/ci-smoke.mjs`。）

## 验证口径备注

- 特性 QA 三套件原始版本在 `v48/v471/tests-{boss3,elite,armory2}/`（worktree 期版本，boss3 断言仍是旧标定值）；正式回归用 `v48/v471/qa-merged/*` 与 `v48/v471/qa-run/*`（`ROOT` 改指 `release/`、版本号与锚点适配后）。
- 上文「调参后」数据均对最终候选 `968,929 B / 452159BC…A4B2`；TTK 报告主表 / §6 数据对应调参前候选 `363CD63F…9814`，预测值与调参后 QA 复跑不冲突（`TTK_REPORT.md` §11 采纳记录）。
