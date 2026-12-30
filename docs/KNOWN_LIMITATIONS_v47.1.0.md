# KNOWN LIMITATIONS / 已知限制 v47.1.0

> 发布版本：**v47.1.0 · 2026-12-30**。入口 `index.html` = `index.v47.1.0.html`（968,929 字节，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`）。
> 本文件只列 v47.1.0 的相对变化、范围外未做项与验证边界；v47.0.0 及更早的完整披露见 `docs/KNOWN_LIMITATIONS_v47.0.0.md`（并由其引用 `docs/KNOWN_LIMITATIONS_v46.1.0.md` / `v46.0.0` / `v44.1.0`）。
> v47.0.0 的四项边界（其余 3 主题回退为巨像、精英悬赏未实装、军械库仅 5 件、TTK 未校准）**已在本版闭合**；本版未做项见 §六。

## 一、主题 BOSS（5/5 后的范围与边界）

- **5/5 已启用**：熔炉·熔渣暴君（第 10、60、110… 波）、废墟·残垣炮垒（第 20、70、120… 波）回归不变（ruins 仅调重甲系数）；新增荒野·荒原头狼（第 30、80、130… 波）、泥沼·泥沼潜鳄（第 40、90、140… 波）、砂岩·沙暴旋涡（第 50、100、150… 波）。`BOSS_ENABLED` 全 true，`e.variant` 恒为 5 个变体之一，**不再回退为要塞巨像**。
- **TTK 平衡为估算模型 + 自动机，未经人类实战验证**：Heat 0、3 难度 × BOSS 波 10/20/30/40/50 的偏差数据来自「候选页面真实数值 + 60Hz 状态机估算模型」与页面 demo 自动机单挑（擂台图、玩家无敌、16 seeds/格），不是人类真实对局；不含护卫、地图掩体、走位失误，bot 的线性提前量瞄准对高速目标偏悲观。模型以「战斗秒」计、bot 以墙钟计（hitstop 慢放会放大 2.5–3×），两者只能各自看「变体 / 基线」的比值，不能直接相加比较。
- **调参后的数字**：已应用 `wilds.hpMul 0.90→0.85`、`ruins.armorFront 0.65→0.70`、`ruins.armorRear 1.25→1.10`。调参后的 bot / 模型数字为同一脚本的**预测值**（wilds +12.0/+12.8/+12.0%，ruins 三面 ≤14.9%），未再跑人类实战；调参前的主表 / bot 实测（wilds +18.3/+19.2/+14.9%、ruins −20.8%~+19.1%）对应旧候选 `363CD63F…9814`。
- **mire 首轮下潜常被二阶段转场吃掉**：`v47BossPhase2Init` 进入 P2 时重置 `sigCd`，首轮签名在短 TTK 下几乎不触发（greedy 中位构筑实测下潜占比 0%）；长 TTK 稳态 +11.4~+12.4% 贴住 ±15% 上限（余量 2.6–3.6 pt）。属**玩法可见性问题**（`sigCd` / `sigFirst` 未调，留待真实玩家反馈），不是本次调参的阻断项。
- **wilds 的扑击在短 TTK 下同样很少落地**；P2 旋涡的旋臂只在「环 → 扇 → 旋臂」三拍循环的第三拍出现（P2 不再有独立 `sigCd` 触发的旋臂）；mire 的 P2 双环严格等于 `ringN`（不含 `+1` 瞄准快弹）；头狼蓄势期原地（`v47Hold`）、唤群冷却从过载停顿结束起算 — 均为实现取舍，已由测试锁定（详见 `v48/v471/tests-boss3/REPORT.md` §2）。
- **新 BOSS 色值取自设计稿（暮玫瑰 / 苔绿 / 暖金），未经美术签字**；2D / GL 配色可再调。
- **HUD 提示行**：wilds / sand / mire 在 BOSS 名后多一行机制提示小字（12px，`cnFit` 自动缩到 ≥9px），与 v47.0.0 仅 ruins 有提示不同；不需要时删 `BOSS_BY_THEME[*].hint` 或 `26-hud` 的 `else if(BV.hint)` 一行即可（EN 词条可留）。
- **地面区固定上限 6**、**弹幕闸门**沿用 v47.0.0：三新变体困难 60s 模拟 max(nonFriendly) 22/19/24、max(bullets) 23/19/24、zones 峰值 0/0/1，均远未接近上限。
- **60s live 性能未覆盖 BOSS 战逐帧**：demo 跑到第 7 波（含 w7 事件波），第 10 波起的 BOSS 战帧内开销未单独测量；新 BOSS 新增每帧开销仅 1 次 `v47BossTick` + 预警绘制，boss3 测试含 94 项含窗口 2D+GL 截图，但更细的 BOSS 战逐帧剖析（如 `?perf=200`）未做。
- 唤群跟班是既有 `fast` 自爆机（16 分、可带词缀），高波 w ≥ 60 每次 3 只、上限 4；若实机压力不足可调 `packCd` / `packN60`。
- **旧 harness 已过期**：`v47/qa-run`、`v47/candidates/*/test-*.mjs` 对 v47.1 行为（elite 不再降级、5/5 变体、11 件 / 22 卡）的断言已失效，以 `v48/v471`（`qa-merged/*`、`qa-run/*`、`tests-*/REPORT.md`）为准确认口径。

## 二、精英悬赏与波间事件（边界）

- **精英悬赏（P1）已实装**；精工三选一（P2）仍未做：血祭 / 财祭的奖励统一为「额外 1 次常规五选一」（`S.pickMode = null`），无精工池、无 3 张卡布局。
- **悬赏环**：只做了生成瞬间的警报色入场环 + 既有护盾泡 / 护盾条（设计列为可选）；**无持久「悬赏」椭圆环**。
- **事件池**：elite 约 30% 权重实发（20000 次采样份额 shrine 30.9% / cache 35.4% / elite 33.6%）；三类同池、相邻事件波不重复，由 `(runSeed, wave)` 纯哈希决定，不耗主随机流。
- **押金规则**：接单即扣 150 分不可退（除非击杀）；未击杀清波 → 押金不退；超时（`waveT>80`）与卡关（`stall≥3`）强制清场先把悬赏置 `failed` 再逐杀，**不算击杀**、无 +350、无额外抽卡；普通模式 `jumpTo` 跳波清空悬赏、押金不退；`retryWave` 重开同波会重新压入精英（连续 retry 不叠加）；每日挑战没有跳波芯片，接单 / 击杀全程不写 `tincan.run`。
- **额外抽卡**：`bonusPicks+1` 在清波时并入 `runPicks` 后归零；与 Heat 5 的选卡收缩可叠加（如 H5 w8：1+1 → 2 张卡、实抽 4 张）。
- **存档**：`S.bounty`（`{wave, state}`）与 `S.bonusPicks` 沿用 v47.0.0 预留字段，`tincan.run` 仍 `v:2`，无新增键；坏值（未知 state / 非数值 wave / 负 bonusPicks）兜底为安全缺省。
- 事件面板几何自适应、旧档 `runSeed=0` 不补发事件、教学局跳过等 v47.0.0 边界不变。

## 三、军械库二期与 TTK 校准（边界）

- **军械库 11 件、总价 295 徽章**（MVP 5 件 95 + 二期 6 件 200）。一次性徽章来源上限（235 + 每日 +5）足够覆盖 295 需要多日积累，属设计预期。
- **新底盘 / 附件 3D 无专属贴饰**（2D 新底盘加 2–3 行贴饰）；3D 车体轮廓沿用现有模型。
- **新卡进入卡池**：购买 `card_scav` / `card_phase` 后卡池 **18 → 22**，会改变下次开局 / 每日种子序列（预期，设计已知）；未拥有时新卡不进池。
- **条件门控**：`hull_shade` 需已拥有炉心；`gadget_twin` 需 Heat 已解锁；`hull_prism` 需 `h3_boss10`（Heat ≥ 3 击败第 10 波 BOSS）；条件未满足不可购买并显示条件。
- **`?unlock=meta` 调试参数**：忽略条件直接拥有全部 11 件（仅内存，不写盘；QA 用于全量效果验证）。
- **布局取舍**：军械库列规则 `lw>=420(zh)/500(en)` → 2 列；条件单独第三行；`colW<260` 窄格省略「解锁」标签；车间仅在排不下时压缩行距；`cnClip` 截断仅为 9px 仍放不下的描述（数据原文不变）。
- **TTK 校准**：`forge` / `mire` / `sand` 不调；`sigCd` / `sigFirst` 均未动；`hitstop` 慢放、DDA 的 `playerPower()` 把 pierce / splash 计入血量等全局口径问题不在本次范围（见 `TTK_REPORT.md` §10）；Heat > 0 的 TTK 未覆盖（报告仅 Heat 0）。
- **无真实产品缺陷**：boss3 94/94、elite 58/58、armory2 99/99、integration 64/64、extra 26/26（调参后对最终候选复跑全绿）；integration 首跑 60/64 的 4 项 FAIL 为 v47.0.0 过期假设（版本号、elite 入池、军械库 11 件、owned 11），适配后通过。

## 四、存档与成就

- **无新增存储键**；`tincan.save` / `tincan.run` / `tincan.opt` / `tincan.daily` / `tincan.daily.hist` / `tincan.ach` / `tincan.history` / `tincan.lang` / `tincan.asc` / `tincan.meta` 全部向后兼容；`tincan.run` 仍 `v:2`。
- **v47.0.0 旧档照常读取**：旧档无新字段 = 默认巨像（`variant` 不存在）/ 悬赏空（`bounty=null`）/ 未拥有新 6 件；`e.elite` 缺省 falsy；旧 `tincan.run` fixture（无 `runSeed/evt/pickMode/buff/bounty/bonusPicks`、敌人无 `e.elite`、`spawnQ` 无 elite）恢复成功且下一波不产生精英。
- **回退到 v47.0.0**：活动中的悬赏在旧版不再结算（v47.0.0 不消费 `S.bounty`）；`e.elite` 被忽略；新升级卡 id（`scav` / `phase`）在恢复或抽到时被过滤（少一张卡、不崩，属预期）；越界的新底盘 / 附件 / 装甲索引走既有兜底逻辑。详见 `docs/ROLLBACK_v47.1.0.md`。
- 成就仍为 11 个（v47.1.0 无新增成就）；成就面板 n/11 不变。

## 五、验证边界

- `v48/v471/eng/verify-v471.mjs` 对最终候选：**ALL PASS** —— qa_daily **87/87**、qa_i18n **132/132**、ci-smoke **13/13**；`node tools/build.mjs --check` PASS；`node --test tools/build.test.mjs` **5/5**。
- 特性 / 集成 QA 合计 **341 项全 PASS**（94 + 58 + 99 + 64 + 26）；调参前候选同五套同样全绿。三套件原始版本（`tests-boss3|elite|armory2`）为 worktree 期脚本，正式回归用 `qa-merged/*` 适配副本（`ROOT` → `release/`、版本号 / 锚点更新），原始报告与偏差记录保留在 `v48/v471/tests-*/REPORT.md`。
- **性能复测范围**：60s live、2560×1600、GL、Chrome 159、RTX 4060 Laptop D3D11、`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`、seed 43（avgFps **235.95** / p99.9 **37.4 ms** / max **175.1 ms** / pageErrors **0**，跑到第 7 波）；**移动端与低端设备未测**、长局（> 7 波、多 BOSS）未全量复测、2D 回退性能未复测、`between` 单帧与 Heat 纯逻辑未在 v47.1 重测（沿用 v47.0.0 数据）。
- **英文界面**经自动化 QA（qa_i18n 132/132）与新增 EN 文案无汉字检查（`EN_V47B` 17 条、`EN_V47E`、`V47_TXT`），但**未经英语母语审校**。
- **公开仓库回归测试仍只有 `tools/build.test.mjs` + CI `ci-smoke`**（特性 QA harness 在本机工作区 `v48/v471`，不进仓库）。
- **旧 harness 过期**：见 §一 末尾。

## 六、继承自 v47.0.0（未在本版重测 / 未闭合）与未做项

- **未做（留待后续）**：手柄支持、按键重绑定、色弱 / 无障碍选项、音乐扩展、每日挑战 2.0（每日排行榜 / 云同步等）。
- **继承自 v47.0.0 且本版未改**：每日挑战为纯本地记录（`tincan.daily` + `tincan.daily.hist` 最近 7 天，无排行榜 / 云同步）；每日局不写 `tincan.run`、刷新重开；每日固定 Heat 0；英文未经母语审校、`SETTINGS/PAUSED` 等既有英文标题保持原设计；剪贴板权限兜底（复制成绩）行为不变。
- **性能继承项**：换波整备仍存在单次 56–64ms 的暂停（v46.1 数据）；`play` 早期一次性约 184–203ms 长帧（v47.1 实测长帧 175.1ms 属回调外停顿 work 1.7ms，另 1 帧 58.4ms 换波）；首屏 `loadMs` +0.2–0.3s、约 23.5MB CPU 画布 / 纹理缓存（v46.1 数据）；v47.1 实测 heap max 28.0 MB、longtasks 3。
- 继承 v44.1.0 的 FX WARN（muzzle 首用余量约 0.4ms、tread 冷启一次性约 +562.8ms、damage/dash 视觉边界）与未闭合的 36run / 长局 / 显存等项；本版未对其做回归性复测。
- 以上各条的完整披露见 `docs/KNOWN_LIMITATIONS_v47.0.0.md` → `docs/KNOWN_LIMITATIONS_v46.1.0.md` 及其引用的 v46.0.0 / v44.1.0 文档。
