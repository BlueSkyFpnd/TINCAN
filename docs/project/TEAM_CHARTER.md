# TINCAN 工作队常驻章程 / TEAM CHARTER

> **这是跨上下文压缩的常驻领导记忆。任何新回合、任何压缩后的 lead/Chief，先读本文件，再读 `docs/TEAM_MEMORY_LOG.md` 的最新记录。**
> 维护者：lead（主代理）。最后更新：2026-12-20（v44.0.0-3d 正式发布、v43.1 收口完成后）。

## 0. 用户使命（北星，最高优先级）

- 用户 2026-12-19 明确：**目标就是「更为优秀的 3D 化」**；时间、token 不成问题；由 lead 自行安排推进并把控。
- 用户要求：**重要的任务与团队领导角色不能因为上下文压缩而失忆**；不要重复唤醒用户、不要让路线漂移、不要徒增消耗。
- 因此：v43.1 新手引导/早期曲线是已投入的在制工作，**只做收口与验证，不再扩 scope**；**主攻方向转为 v44 真 3D 美术跃迁**。二者并行，但资源/优先级以 3D 化为主。

## 0.1 当前发布状态（2026-12-20 最终收口）

- **最新正式发布：`v44.0.1`（稳态版，2026-12-20；现行实际最终包）** — `dist/TINCAN-v44.0.1.zip` **545,712B，SHA-256 `B30CD97DF4866D69EB35009077465695AC874F3119F4DB98F32D1E5A9AC27D3F`**（14 entries）；入口 `index.v44.0.1.html` 755,828B，SHA-256 `92B6A96B75E3AB5D1DD0BD78A8B5D59A6547F3AD53CE4210C390A17F597C7BEF`；根 `index.v44.html` 已同步为该字节。内容 = `v44.0.0-3d`（`release_v44.0.0-3d_v2` `CD370353…`）+ R3A 生产字段卫生化 `core_r3a_hygiene_v1`（`7C43A3D5…`）+ FX 烟图集预热优化 `fx_fx2_v2e`（`5127E398…`）；集成候选 `integrated_v4401_v1` `4E065EFF…`。v2e 原生冷载独立 p50 4.5/p95 5.2/max5.2ms（v2d p50 52/p95 60.1），RGBA texel-exact diff0，q0 懒建/切档 12/12；atob 非原生回退 p95 8.7/max8.7（软目标超0.7ms，残余 WARN）；hygiene matched A/B PASS，R3A waiver 仍 54/56、两边界1/56 不改写；正式文档现行哈希：README `AAAE534D…`、RELEASE_NOTES 7,878B `61272B7F…FF8C`、CHANGELOG 3,333B `20B90048…CC1A`、KNOWN 7,693B `BA42F129…7EDC`、ROLLBACK `C4DCB65E…`、ACCEPTANCE 8,427B `2C3A1606…72A1`、EVIDENCE 20,659B `17260168…D158`；final_zip_verification 4,943B `F842212D…0E46`、final_release_smoke 5,080B `553C9D76…E4CC8` 21/21 PASS。注：GO 初签时引用的旧 544,902B/`3FBAB990…` 被时间线交叉的最终文档重建替换（已不存在，勿引用）；现行权威为 545,712B/`B30CD97D…`。发布说明如实保留硬件矩阵首轮 WARN、all-open 池硬顶修订（v44.0.1 `C0+2/T0+1728`；v44.1 hard `T0+4240`/首选 `T0+3440`）、阶段 A 证据缺口/UI/36run/长局显存等 OPEN。
- **v44.1 专用冷稳定件 v2 按时间盒停止**：proto1 `A6F158A5…`→proto2b `B9450003…`→proto3 `B5970288…` 三轮均被锈笔判美术 REWORK（`V441_ART_REVIEW_05` `A956E265…`），不并入；v44.1 保留已签 B 过渡冷件 `38D17489…`；proto1/2b/3 只读留档供后续研究（教训 pieces-first：先交专件100%标注/两簇图再调 D-ID/C/B）。面工工作副本由 Lead 复位为已签 water v2 组合 `16A531F7…`。
- **前一正式发布：`v44.0.0-3d`** — `dist/TINCAN-v44.0.0-3d.zip` 440,536B，SHA-256 `0E166FE5A4156C006297E0EB14D9CF9A9081D36002A2AB20328ED91D27B074CA`（14 entries）；包内入口 `index.v44.0.0-3d.html` 606,865B，SHA-256 `CD370353264FF562AA8E28E405901A4525AAE001BE7443EBA0F20BFD40131304`；发布说明/已知限制/验收见 `docs/RELEASE_NOTES_v44.0.0-3d.md`、`docs/KNOWN_LIMITATIONS_v44.0.0-3d.md`、`docs/ACCEPTANCE_v44.0.0-3d.md`；最终计划 `docs/V44_3D_PLAN.md` v3.34。
- **v44.0.0-3d 内容与验收详情（历史；已并入 v44.0.1）** — 发布说明/已知限制/验收见 `docs/RELEASE_NOTES_v44.0.0-3d.md`、`docs/KNOWN_LIMITATIONS_v44.0.0-3d.md`、`docs/ACCEPTANCE_v44.0.0-3d.md`；计划 `docs/V44_3D_PLAN.md` v3.34。
- **v44 内容** = v43 四视觉 lane 最终固定件的纯并集 + v43.1 F2 onboarding：
  - core = `core_deco_v3`（R4-D2，`897F3B27…BD9D8B2B`）+ `core_r3a_v2b`（`59069818…6591B92`，P0-02 lead waiver）；
  - surface = v4 五主题地面 + A `brick_cleanup_v2` + B `cold_stabilizers_v2`（过渡基线）+ `water_v2`（组合 `16A531F7…F3BA2`）；
  - fx = `fx_casings_v1` + `fx_trail_v1` + `fx_fx2_v2d`（`46BEA07F…A1738`）；
  - boss = `boss_silhouette_v3`（`88215C81…AFCC`）+ `boss_landmarks_v1`（`087ACA42…156D`）；
  - onboarding = `candidates/v431/F2_b1_fixed.html`（`D3FA472A…92A6`，v43.1.0-onboarding 正式发布源）。
- 集成链：`integrated_v1` `AA2BF3D4…FE7A`（四 lane 纯视觉，v43 基线）→ `integrated_v2` `72B00DC1…8492D`（606,862B，三方并入 F2、0 冲突、精确并集）→ `release_v44.0.0-3d_v2.html` `CD370353…31304`（仅两显示行 VER/title 标签变体）→ 最终包。
- **v43.1 收口**：`v43.1.0-onboarding` 仍为独立正式包（`index.v43.1.html` `D3FA472A…92A6`；`dist/TINCAN-v43.1.0-onboarding.zip` `BA6FFD…2E65`）；B2a–e 早期曲线未过独立签阈，**由 lead 裁定延后 v43.2，固定件与证据保留不发布**，不并入 v44；F2 onboarding 修复已并入 v44。
- **保护基线未动**：`index.v43.html` `7556ECD5…1CE4`；根 manifest/sw 仍指 v43，根 PWA 未切；`dist/` 旧包与 v44 的 RC1/RC2/DRAFT 历史包保留；无 commit/push。v44 为独立自包含包，回退可回根 v43 或 v43.1-onboarding。
- **验收摘要**：锈笔 `V44_ART_REVIEW_29`（47,261B `90A739A0…`）全五主题联合美术 + 四底受控 FX + 非熔炉摆位 BOSS 第一体量 PASS WITH NOTES；`V44_ART_REVIEW_30`（8,409B `FC17DE03…`）对 v2/release/RC2 最终联合美术确认通过。哨兵 `integrated_v2_independent.md`（F2 真实 UI 56/56 运行交互 + runtime 21/21 + R3A normal-play 门控 + 三 seed 深指纹同 v43）；`integrated_v2_release_rc2_check.md`（`0A4835D2…`）RC2 独立 PASS；最终 zip 解压 HTTP 硬件 smoke 21/21（`final_release_smoke.json` `F5246B7C…`）。
- **如实保留的限制/OPEN**：R3A v2b 为 lead waiver（自测 16 批 31/32、独立 12 批 23/24、合并 54/56=96.4% 全项；强爆炸叠脚白化 1/56、轻 Δ.16 边界 1/56；Stage B 未做、不写 100%）；B 冷件仅过渡基线（专用件 v2 未做）；yaw40 贴线；q0/R2a/R2b 旧债（砂岩 sim4.39 等）；FX q≥1 烟图集首建约 48–74ms 预热 WARN；硬件三档 240/p99/1%low/长帧/显存矩阵、36-run、手动 rAF calm 逐像素、完整卡牌/存档 UI 专项、四底尾烟/弹壳同屏集成帧、自然非熔炉 BOSS+敌车群同帧、BOSS ≥4/5 真人剪影盲测等未独立闭合——全部随 `KNOWN_LIMITATIONS_v44.0.0-3d.md` 交付，不得改写为全过。
- **后续 backlog（不属本次发布）**：专用冷稳定件 v2（旧混凝土扶壁/压顶梁、铆接旧钢补板/角钢、钢梁过梁、交界碎砖落灰锈水；backlog `reports/v44/surface/BACKLOG_P2_dedicated_cold_and_water_v3.md`）；FX v2e 预热优化（若硬件矩阵判超线）；水面 v3 可选外角圆化/墙垛轮廓；R3A `__R3A_DBG` 生产字段卫生化；硬件正式三档/36-run 矩阵；v43.2 早期曲线工作（校尺方案/阈值见 `docs/V43_1_IMPLEMENTATION_SPEC.md`、`docs/V43_1_BACKLOG.md`、`docs/V431_P0_06_THRESHOLDS_SIGNOFF.md` 与 `reports/v431/`）。

## 1. 恢复工作时的读取顺序（压缩后必做）

1. 本文件 `docs/TEAM_CHARTER.md`
2. `docs/TEAM_MEMORY_LOG.md`（最新追加在末尾）
3. 当前目标：`get_goal`（goal id `goal-f77d9378-40c5-4222-9371-d5653a6b3caf`，40 rounds）
4. `docs/NEXT_MILESTONE_PLAN.md`（v43.1 计划与状态）
5. `docs/V44_ART_DIRECTION.md`（锈笔：v43 终审 + v44 四大方向 + 红线）
6. `docs/V44_RENDER_AUDIT_DRAFT.md`（焊工：v44 渲染收尾技术审计 R1–R6）
7. `docs/V431_P0_06_THRESHOLDS_SIGNOFF.md`（lead 签字的 P0-06 阈值）
8. timeline：`tree=tree-148c273ab8f21ef1`（`timeline_pull`）；`list_agents` 看队员状态；`reports/v431/` 看最新证据。
9. git 基线：`git log -1`、`git status --short`、`Get-FileHash index.v43.html`。

## 2. 冻结基线与不可违反的红线

- **v43 发布基线冻结**：`index.v43.html` 436,524B，SHA-256 `7556ECD5116739278BDDF375E41F03227CBF0399BEFB50E6648C45EDA25E1CE4`（HEAD `d03f6a8`）；`vendor/`、`dist/`、`manifest.json`、`sw.js` 未经 lead 明确放行不得改动。根 v43 的哈希每轮必须复核。
- **不 git commit / 不 push**（用户未授权新提交）；所有候选/快照/报告只在工作区新文件，分批留证据。
- **候选隔离**：v43.1 主候选 `index.v43.1.html`（校尺唯一写入），P1-05 render 隔离副本 `index.v43.1-render.html`（焊工唯一写入）；v44 将使用独立候选文件/目录（见 §5），不得覆盖 v43/v43.1 固定快照。
- **快照冻结**：每个阶段先另存 `candidates/.../Bxx.html` 等固定件并记录 大小 + SHA-256；冻结后不得改，调参只能另存新快照并保留旧证据。
- **独立验证**：实现者 selfcheck 只能算开发证据，关闭 P0 必须等独立验证者（哨兵/针眼/审校/数尺）对固定哈希出报告；不拿有利代理替代两策略并报。
- **v43.1 玩法冻结边界**：仅放行早期引导/首次选卡/W1–10 编排/词缀起始/starterBuff/首卡保底；其他核心公式、伤害、装备、升级卡基础值冻结；不做新玩法/永久成长/云存档；BUG-13 留 v43.2；TUT-13 奖励不做；CURVE-07 通用配额/FX4 美术等归 v44。
- **美术红线（锈笔 V44_ART_DIRECTION）**：不再抬全局 exposure/白点/CSS brightness；不放宽 Bloom 阈值/不加全屏泛光；不加粗加亮玩家白环/低档 emissive；爆炸近玩家淡出与多爆限幅只收紧不取消；主题补偿用局部手段不叠全局滤镜；不做全屏体积光/热浪（俯视收益低且扭曲预警，最多局部 ≤1–2px 热羽流）；不靠暗角/颗粒/雾遮丑，不堆高频细节，不新增动态点光/阴影 pass/全量 HDR 迁移。
- **数值/视觉随机流隔离**：渲染/特效不得调用玩法 `grnd()/rnd()`，需要视觉随机用独立确定性序列；渲染改动不得改变 seeded 玩法结果（除非是经 lead 批准的早期规则改动）。

## 3. 团队名册与所有权

| 角色 | agent name | 所有权/职责（只写这些） |
|---|---|---|
| Lead | `lead`（root） | 定方向/签阈值/审证据/控制范围/对用户交付；不直接改候选核心代码（紧急除外） |
| Chief（主 Bot） | `chief` | 排期、派工、集成、里程碑文档（`docs/NEXT_MILESTONE_PLAN.md`、v44 计划）、发布产物；唯一合并发布者 |
| 锈笔（美术总监） | `xiubi` | 美术方向/终审/红线；只写评审/美术文档与截图（`docs/V44_ART_DIRECTION.md` 等） |
| 焊工（渲染实现） | `hangong` | 渲染代码审计与实现；v43.1 只写 `index.v43.1-render.html`；`docs/V44_RENDER_AUDIT_DRAFT.md`；v44 候选中将分配独立副本/补丁 |
| 哨兵（QA/性能） | `shaobing` | 仿真器、回归、性能、验收探针；独占 `tools/early-sim-v431.mjs`（冻结）及 v44 新 QA 工具；不改候选 |
| 校尺（引导/平衡） | `jiaochi` | v43.1 唯一玩法/引导 HTML 写入者（`index.v43.1.html`）；`candidates/v431/*` 快照；不改根 v43 |
| 针眼（交互探针） | `zhenyan` | 新手引导/选卡交互状态矩阵探针；只写 `tools/v431-onboarding-probe.mjs`、`reports/v431/onboarding/` |
| 审校（文案/规则审计） | `shenjiao` | 文案与规则常量一致性审计；只写 `tools/v431-text-audit.mjs`、`docs/V431_TEXT_AUDIT.md`、`reports/v431/text_audit/` |
| 数尺（统计分析） | `shuchi` | 早期仿真统计/CI/验收矩阵；只写 `tools/v431-analyze.mjs`、`reports/v431/analysis/` |
| 机动位（最多 1–2 个 v44 新队员） | 待命名 | 经 lead 批准后加入；负责 v44 独立方向（如地表去程序化/FX 材质），只写自己的隔离候选/工具/报告 |

- 协作规则：发现缺陷先回报 lead + Chief + 对应写入者；不要跨所有权改文件；不要删旧快照/旧证据；不要 `git add -A`；报告必须带候选哈希/工具哈希/命令/原始数据路径；用简体中文。
- 队员持续工作方式：lead 用 `send_message` 派发/追问，用 `timeline_tasks` 记进度；空闲队员可重新唤醒。

## 4. 当前在制工作流 A：v43.1「新手首局闭环」（收口，不扩 scope）

- 基线证据：`tools/early-sim-v431.mjs` 49,212B SHA `D4E8A5A7…9EEC` 已冻结；`reports/v431/early_baseline_v43.json/.md` 已冻结（1200 runs，0错误，0超时）。真实读数见签阈文档。
- 签字阈值：`docs/V431_P0_06_THRESHOLDS_SIGNOFF.md`（lead 2026-12-19）：W1–3/W1–5 gameOver 全组 0.0%；到达/首 BOSS 点估计 ≥基线−3pp、配对差95%CI下界≥−5pp；难度单调性；hpLost/hurts≤+1.0；时长 >1.4×基线或超 sanity 为 blocker、<0.7×为 WARN；W1–10 三档零词缀；starterBuff 一致。
- 固定快照（`candidates/v431/`）：
  - `B1.html` 450,866B SHA `F2647B70…1B2A`：引导状态/迁移/输入源/非阻塞教练/HINT 底座/重看沙盒/v2 run 存档；自测通过但**独立验收未关闭**（针眼/审校/哨兵在读）。
  - `B2a_starter.html` 451,814B SHA `0BCCE711…E389`：STARTER_BUFF 配置/单次发放/元数据/HUD「护航：射速↑ · 生命+1（本局）」；diff B1 +19/-9。
  - `B2b_affix11.html` 451,817B SHA `9CFDB25A…A546`：相对 B2a 仅三档 `DIFF.affixStart:11`。
  - `B2c_early_v1.html` 455,486B SHA `3E5E4C05…F0D5`：EARLY_WAVES/显式配额/早波类型/旧 v1 run starterBuff 显示补记；diff B2b +68/-14；普通数量 3/4/5/5/6/8/9/10/9/7+BOSS，W3 sniper=1、W4 heavy=1；已冻结禁改。
- 当前在跑：哨兵对 B2c 全量 200 seeds×三难度×demo/novice 配对；数尺独立 CI/验收表；针眼/审校/哨兵对 B1 固定件的独立验收。主候选 `index.v43.1.html` 当前应等于 B2c 哈希（需要时核对）。
- 关闭条件：P0-03/04 三线独立通过；B2c 配对达到签阈；P0-07 回归/性能/触控通过；Chief 集成候选/发布产物；根 v43 哈希不变。
- 已知未做（不强塞）：TUT-05 打靶、TUT-06 演示、TUT-08 完整提示、TUT-10 补课、TUT-11–13、TUT-12 紧凑按钮<44px（P1）；重看仅标题设置入口、重看中刷新退出但保留存档；FX4 归 v44。

### 4.1 v43.1.0-onboarding 已发布（2026-12-19，Lead 已独立核验）
- 正式交付包：`dist/TINCAN-v43.1.0-onboarding.zip` 664,220B，SHA-256 `BA6FFD35205062C22D5A1FF49B0504911698AE87213666CEF9A04412D45F2E65`；23 entries；包内 `index.v43.1.0-onboarding.html` 450,987B SHA `D3FA472A…92A6` = F2 `candidates/v431/F2_b1_fixed.html`（纯 onboarding，仅4行 diff：VER/TXT-01/TXT-02/REPLAY_TUT seen 守卫）。
- 三线独立验收全过：审校 WARN 8PASS/1GAP(P1-03)/0FAIL；针眼 PASS73/FAIL0/WARN2（原 seen FAIL 转 PASS）；哨兵 F2 gate PASS（browser 60/60、early-sim seeds1..20 120/120 对 v43 差异0、触控 qlt0/qlt1 正常）。
- 正式文档：`CHANGELOG_v43.1.0-onboarding.md`、`docs/KNOWN_LIMITATIONS_v43.1.0-onboarding.md`、`docs/RELEASE_NOTES_v43.1.0-onboarding.md`、`docs/ACCEPTANCE_v43.1.0-onboarding.md`、`docs/ROLLBACK_v43.1.0-onboarding.md`；旧 `.DRAFT.md` 仅历史。
- 发布策略：根 PWA 不动（仍指向 v43）；新包独立自洽，包内 manifest/sw 用新入口/新 cache；根 `index.v43.html` 仍 `7556…1CE4`，`dist/TINCAN-v43.zip` 仍 `E7641F7A…` 未改；无 commit/push。
- 曲线里程碑（W1–10 显式编排/词缀 W11/starterBuff 透明）B2c/B2d/B2e 均未过签阈，按预案延后 v43.2；B2a–e 固定件/证据全保留不发布。B1/B2c/B2d/B2e 的失败/试验记录是后续 v43.2 输入，不要再拿它们当发布候选。

## 5. 主攻工作流 B：v44 真 3D 美术跃迁（北星，立即启动规划/原型）

依据：
- `docs/V44_ART_DIRECTION.md`（锈笔，43.5KB）：v43 终审通过附 known limitations；v44 四方向：
  1. **地表去程序化（P0，收益最高/成本中/风险低）**：取消整格双色棋盘/数码迷彩亮格→非对齐低频磨损 + 主题污渍；砖墙洞纹权重≤1/8，废墟加冷色钢/混凝土稳定件；水面加湿边、把大亮斑压成沿墙竖向倒影。
  2. **烟、火、尘材质升级（P1）**：独立 512² 烟翻页图集 + 烘焙受光 + 边缘侵蚀；火花按速度拉长；冲击环更细更短、火球不规则、烟提前受火照亮；近玩家加色上限 0.30–0.32→≤0.20 试调、窗口外扩约 24–72px 试调。
  3. **BOSS 造型与场景层次（P1 后半）**：D7 只增高不扩 XZ 剪影；宽肩肩舱、非对称装甲、背部反应堆笼；深铁主体 + 品红仅核心/相位；二阶段露核+烟囱细烟+BOSS 条阶段刻度；每主题 1 主地标+2 副件（≤2k tri，draw call +≤4），只放大形体不堆小件。
  4. **3D 弹壳 + 尾烟/履带痕迹（P2 可并行）**：InstancedMesh 6–8 边棱柱池 64、抛壳弧线/一次弹跳/静置淡出；heavy/BOSS 受损黑烟、fast 冲刺淡尾迹、可选履带印 decal。
  - 红线：见 §2。
- `docs/V44_RENDER_AUDIT_DRAFT.md`（焊工，52.9KB）：技术审计 R1–R6：
  - R1 FX4 3D 弹壳（InstancedMesh 64 槽、黄铜色、独立粒子池，不调用 rnd/grnd）；
  - R2 玩家模拟对比度：先 qlt0 地面提亮 1.5→~1.33，再做非熔炉局部 AO；不继续加白/自发光；
  - R3 2D 回退无敌/受击：不再整车降 alpha，改加色脉冲环（Stage A）；
  - R4 装饰分布：`glBuildDeco` 左上角偏置修复（全图确定性均匀抽样、锚点 2–3 个、放大提亮+接触影）；
  - R5 draw calls 统计口径统一 + 水面反射仅在视野内有水时渲染；
  - R6 H 管线口径文档 + 可选线性 Bloom 试验（默认关）。
  - 推荐顺序：R2a(qlt0) → R4(D1+D2) → R3(Stage A) → R1a(3D 弹壳) → R2b(非熔炉) → R1b(3D 尾烟) → R5(M1+M2) → R6(S0/S1)。

**下一步（lead 已决定，待 Chief 领办）**：
- Chief 被唤醒后，在 1 个回合内产出 `docs/V44_3D_PLAN.md`：把锈笔四方向 + 焊工 R1–R6 合并为 v44 3D 跃迁移里程碑，给出 owner、隔离候选文件、每阶段验收指标（视觉/截图/帧率/可读性不回归/不改玩法 RNG），并明确先做 P0「地表去程序化 + R4 装饰修复 + R2a/R3 低风险可读性」还是分批。候选建议：从冻结 v43 复制 `index.v44.html` 或 `candidates/v44/…`，不得触碰 v43/v43.1 固定件。
- 需要新增/唤醒的 v44 实现角色：锈笔（美术验收/方向守门）、焊工（渲染实现）、Chief（集成）；可再派 1–2 名机动队员专攻「地表/材质」与「FX 烟尘火/弹壳」并行，须先经 lead 批准并分配独立文件。

## 6. 里程碑记忆纪律

- 每次重要决定/提交证据/阶段完成：append 一条到 `docs/TEAM_MEMORY_LOG.md`（日期、角色、决定、哈希/文件、未决风险、下一步），并在 `timeline_tasks` 更新对应任务 note/status。
- 新候选产生：记录路径+大小+SHA-256；冻结后只读；调参另存新快照，不覆盖旧快照。
- 上下文压缩后：不要重新问用户方向；按 §0/§1 读取本文件与日志，核对 `list_agents` 和 git/文件哈希，从最新未完成项继续。
- 完成 v44 阶段或 v43.1 关闭时：更新本文件 §4/§5 状态与日志；最终向用户交付时用 `present` 附关键文件/截图并如实说明 known limitations。

## 7. 关键链接（持久）

- 目标 id：`goal-f77d9378-40c5-4222-9371-d5653a6b3caf`
- Timeline tree：`tree-148c273ab8f21ef1`
- 冻结 v43 基线：`index.v43.html` / `dist/TINCAN-v43.zip`
- v43.1 计划：`docs/NEXT_MILESTONE_PLAN.md`；阈值：`docs/V431_P0_06_THRESHOLDS_SIGNOFF.md`
- v43 已知限制：`docs/KNOWN_LIMITATIONS_v43.md`；验收：`docs/ACCEPTANCE_v43.md`
- v44 美术：`docs/V44_ART_DIRECTION.md`；焊工审计：`docs/V44_RENDER_AUDIT_DRAFT.md`
- 基线报告：`reports/v431/early_baseline_v43.md`；数尺分析：`reports/v431/analysis/early_baseline_v43.summary.md`
- 固定快照目录：`candidates/v431/`（B1/B2a/B2b/B2c）
