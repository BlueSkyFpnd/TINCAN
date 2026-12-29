# v44.1.0 发布入口 UI最小独立回归（有界）／36run未完成

> 被测发布入口 `index.v44.1.0.html`，实测 **790,615B SHA `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`**（=根index.v44.html/dist内同hash）。新增哨兵QA副本工具与QA报告；未改发布资产/旧证据，未commit。

## 结论：**F2真实鼠标键盘UI套件在v44.1发布入口独立 56/56 PASS；独立手动rAF事件冒烟v43 vs v44.1核心玩法状态逐值相同，唯一save事件原始结构差异为预期F2存档v1→v2迁移（最终状态/存档存在/saved true相同）。36run长局未跑、实际击杀/敌弹受伤/胜负边界/continue读档在本轮事件脚本未触发，如实列未覆盖，不写完整玩法全绿。**

### 1. F2真实交互套件在发布入口
- 新副本 `tools/v441-qa-ui-real-flows.mjs`由integrated_v2套件改编：固定读 `index.v44.1.0.html`字节，expect SHA90d…，VER期望v44.1.0，输出改QA新名；`--`真实CDP鼠标/键盘而非直接调状态。
- 独立运行约23.3s EXIT0：**56/56 PASS**：syntax1/1、render10/10（GL1真实HDR/GL0回退、VER实测`v44.1.0`、wave7、异常/错误0）、fresh-flow30/30（全新存档/教练/热区/锁定/换批/继续/暂停/完成/跳过/重看等）、legacy-save15/15（旧档迁移/刷新/续步/跳过）。
- 原始 `reports/v441/qa/ui_v441_f2_real.json`47,469B SHA `E35C8A2218B0FC0FFEDC8B96A7C472F2A7539DA3A353A8719473F81866FE4A52`；MD9,654B `69EB8B4F…5952`；两张实际交互1280×720截图 `ui_v441_f2_gl1_1280x720.png` SHA `9198F22A…B677F2`、gl0 `45B82006…BF46`。
- F2原专用4项源码diff/TXT在v2曾验收，本副本沿用跳过；口径=v44.1新入口真实运行交互56项全过，不伪称v44.1直接跑60。

### 2. 独立事件级最小对照 v43 vs v44.1（同seed手动rAF）
- 新脚本 `tmp/v43_baseline_recheck/gameplay_smoke_v441.mjs`，同动作固定seed：startGame(1)、5帧、按住KeyD+mouse.down移动开火24帧、P.inv=0 hurtPlayer(1)、尝试killEnemy、pickCards/clickCard、ESC暂停、saveRun。原始 `reports/v441/qa/ui_v441_gameplay_min.json`6,326B SHA `4951CF4B5B72C7E80EDAB9FAB30A95A7DC1706404C285445E3197F722241601A`。
- **逐值相同**：启动play/wave1/hp4/t0；5帧t.0833,P(630,852),inv1.5167；移动开火24帧 t.4833,P(684.767,861.63),inv1.1167,dmg1,shots1,bullets3,parts20；直接伤害 hp4→3/inv1.8/score0；cards offered[`pierce`,`spread`,`life`,`freeze`,`bounce`]首选pierce→taken新增pierce、mode between、hp3；ESC paused false→true；final state逐值相同（含taken/parts48/score/hp/paused/saved）。两版本errors0。
- **唯一差异（预期，不是回归）**：save事件 v43 `{bytes1742,v1,hasTuttrue}` vs v44.1 `{bytes1806,v2,hasTuttrue}`，mode play/wave1/score0/hp3相同、存档存在true。原因=v44.1含已正式验收的F2 onboarding v43.1存档v2格式；旧档迁移/刷新由上面真实UI套件15/15通过。因此核心玩法状态逐值同，存档原始JSON结构按F2预期升级；不写成“save逐字节同v43”。
- **未触发/覆盖缺口**：该短窗wave1无敌人`kill:{noEnemy:true,count0}`，实际击杀/敌人受击数值未独立在此脚本验证；敌弹伤害轨迹/玩家受伤事件用直接hurtPlayer(1)而非真弹命中；没有真实鼠标点击选卡（直接调用clickCard）、没有继续/读档恢复后的状态逐字段比对（存档存在+真实UI旧档续步回归已过）；没有波次推进/胜利/失败边界；不把此最小脚本称完整全流程。

### 3. 36run/长局
- 本轮未运行36run/多小时自然长局；无该raw/时长/帧波次/内存数据可报，不写PASS。保留为阶段A残余（连同自然长局显存/完整UI端到端/真实敌弹击杀边界），需后续专门时间窗/CI任务。

### 4. 结论范围
最终发布入口F2真实UI 56/56独立通过；手动rAF最小对照核心状态/伤害/选卡/暂停/保存成功且与v43逐值一致，save版本差异为F2已知设计。未独立覆盖项与36run如实列，**仅回归范围内PASS WITH NOTES，不写全绿/全玩法/长局通过**。未改发布资产、旧证据，未commit。
