# v45 方向A · 密集自然基线证据采集 v1（只读时间盒；证据不足，不立项）

> 状态：**BOUNDED READ-ONLY CAPTURE / EVIDENCE INSUFFICIENT**。对象为已发布正式入口 `index.v44.1.0.html` 790,615B SHA `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD441E7A9777F`（只读未改）。未写任何新效果/描边/接触阴影/试验候选或预算；只以正常 `auto=1` 自然demo和手动rAF时间步推进并截图+只读遥测。时间盒内完成一个有界采集session（seed43；wave20与wave30两段），共5关键帧。**未产生“自然密集多heavy+BOSS关键阶段+全FX同屏”的合格样本；按Lead/锈预设停止规则记证据不足、停止继续耗时，不建议立项/spike；A维持不投产，除非未来真实自然数据出现可重复痛点。**

## 1. 采集范围与边界

- 工具行为：只打开已发布根入口，query `auto=1&ff=0&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge`；按正常demo推进，无注入敌人/无手动输入/无叠堆heavy/无强制FX/无修改候选，截图full2560×1600+动作区crop100 1800×1200、crop200 3600×2400（NEAREST；全幅框[380,300,2180,1500]）。
- 有界探索/排除：先短探wave10(seed43)、wave20/30(seed43)。wave10自然仅约1heavy+BOSS HP51+snipers，玩家hp低、Boss未进入关键阶段；wave20/30在前6–7秒自然出现BOSS和heavy但数量仅1–2。考虑工程时间盒（上限30–45min，未超）与多次采样均为同一seed、只两种主题画面，决定不继续耗时刷局。
- **不得把以下“2 heavy+BOSS阶段1+约7–10总敌”冒充密集多heavy+BOSS关键阶段；也没有人为叠堆。** 本文只记录真实观察到的东西与证据不足结论。

## 2. 帧索引/遥测（raw：`natural_baseline_raw.json`；完整字段可复算）

RAW文件：**11,110B SHA-256 `E4999BF15AA60DA2EBBDF3A95AB82877A44ED999A12B00535FA357DD125A83D4`**。字段：`id,wave,requestedTarget,screenshot,full,crop100,crop200,cropBox,telemetry{theme,themeName,seed,wave,elapsed,mode,hp,natural,totalEnemies,types,heavyCount,heavy,boss,bossPhase,fxTelemetry,warnings,...}`。下表为只读遥测；`muzzleSpawns`为累计，`muzzleActive`为当刻；`dmg/dash/tread written`为当前帧诊断，非累计。

| id | theme | seed | wave | elapsed(s) | hp | total | heavyCount | BOSS | bossPhase | heavy位置(x,y) | fxTelemetry当帧 | 预警/弹/画面 |
|---|---|---:|---:|---:|---:|---:|---:|---|---:|---|---|---|
| w20_s43_t04 | ruins | 43 | 20 | 4.083 | 3 | 6 | 2 | hp76/76 | 1（phase0） | (409.2,850.5),(103.7,823.7) | muzzleActive0/spawns0; dmg0; dashWritten0; tread0; trail0 | 无spawn警示/无charge；未见可靠敌弹；未来得及判读全部 |
| w20_s43_t058 | ruins | 43 | 20 | 5.783 | 2 | 9 | 2 | hp76/76 | 1 | (429.3,875.1),(216.3,855.7) | muzzleActive1/spawns5; dmg0; dashWritten0(active诊断10); tread0; trail0 | charge0；截图含自然战斗光效/敌弹可见度高；非正式判读 |
| w20_s43_t066 | ruins | 43 | 20 | 6.583 | 2 | 10 | 2 | hp76/76 | 1 | (487.9,868.4),(275.4,855.1) | muzzleActive0/spawns6; dmg0; dashWritten0(active诊断16); tread0; trail0 | 无charge；**Chief目检full：两辆红色heavy位于画面下方清晰可辨、轮廓完整；粉色敌弹及BOSS血条/HUD可见，无被遮认或误认**；判读仅此帧初检，非正式玩家研究 |
| w30_s43_t058 | wilds | 43 | 30 | 5.783 | 1 | 8 | 1 | hp145/145 | 1 | (782,841.1) | muzzleActive0/spawns5; dmg0; dashWritten0(active10); tread0; trail0 | chargeTypes[boss,sniper]，BOSS charge0.11；未逐帧目检 |
| w30_s43_t066 | wilds | 43 | 30 | 6.583 | 1 | 9 | 2 | hp145/145 | 1 | (710.5,846.2),(1090.1,319.9; spawn0临界) | muzzleActive0/spawns9; dmg0; dashWritten0(active10); tread0; trail0 | chargeTypes[sniper]；未逐帧目检 |

说明：`dashActive`诊断有非零但`dashWritten=0`，不当作自然dash已绘制证据；没有把容量/active逻辑量当可读性证据。raw的敌人子弹字段未可靠采集（null），不从null推断无弹；仅w20_t066目检可见粉色弹，其他不判。

## 3. 主证据文件哈希

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `full/w20_s43_t04.png` | 以manifest/raw实算 | `F8ED62CAFE39310140515EEE4E7421A91FC928843FD87925AE62C93DBBCFAD8D` |
| `full/w20_s43_t058.png` | — | `585B3F361697B326A34D17B515AA3363AFA4243D938FDFABF0839D64CD385DE8` |
| `full/w20_s43_t066.png` | — | `948C3B9995D711526C77EE9EF25902E48FA94028475957C210A17054AAF59401` |
| `full/w30_s43_t058.png` | — | `E834FEBEDB5613E6A8277D24CC201ED788B76F9EDB37C27B6B5D4C83B1729ED0` |
| `full/w30_s43_t066.png` | — | `B302940C3ECC29C26093AB5480395C4ECA9FF414797EF9C47727C78B1544ED4B` |
| `natural_baseline_raw.json` | 11,110 | `E4999BF15AA60DA2EBBDF3A95AB82877A44ED999A12B00535FA357DD125A83D4` |

每帧crop100/crop200路径、尺寸、字节、SHA在raw对应`crop100/crop200`字段；文件在`reports/v45/natural_baseline/{full,crop100,crop200}/`。原始采集只写reports，不改发布入口/资产/旧证据。

## 4. 预设判读/停止规则如何应用

- **目标合格样本（自然密集多heavy+BOSS关键阶段+全FX同屏）未出现**：实际最多heavy2、BOSS phase0/阶段条未进二阶段、无BOSS蓄力关键帧被采；muzzleSpawns有自然开火但dmgWritten/treadWritten/dashWritten均0，未形成全FX同屏。样本主题仅废墟/荒野（短探另见暗炉wave10但未保存合格帧），未覆盖亮砂/泥沼等五主题全。不得把受控/人为叠堆补成自然证据，也不得把未采到写成“自然中不存在”；结论是**时间盒内证据不足**。
- **在唯一逐帧初检的自然样本w20_t066中，红heavy本体/预警/HUD清楚，未见被v44.1 FX遮没或误认；未发现确定痛点或误读类型（misreadType=none observed in sampled frame）。** 其余帧仅机器遥测留档，未声称目检通过；不冒充正式玩家/多人盲评研究。
- 因此按锈预审/Lead规则：**若标准时间盒无法产生合格密集样本→证据不足，不假造、停止继续耗时，建议停A/不立项（除非未来真实自然数据出现可重复heavy识别痛点）。** 本次没有可归因的“heavy自身轮廓/接触边界”痛点，不应提S-HEAVY-CONTACT实现；若未来有样本，仍需区分轮廓 vs 烟/遮挡/弹道/读序，仅前者另纸面申请且预算另批。

## 5. 一页结论/建议

1. 有界只读采集已完成并落盘raw+5 full+10 crops；零代码改动、零新效果、零预算占用、未改发布资产。
2. 自然demo在本机自动游玩下寿命短（wave20约6.6s hp2；wave30约5.8s hp1）、标准时间盒内未自然形成密集heavy+BOSS关键阶段全FX叠加；实际只是稀疏2heavy+BOSS stage1。
3. 采样中唯一目检帧heavy清晰，无确定误认；不足以宣称全场景无问题，亦不足以支持投入任何美术描边/阴影实现。
4. **建议Lead/锈/哨兵共定：A继续EXPLORED / NOT PROMOTED（收口），不批spike/预算；B继续暂缓。** 若未来真实玩法/自然长局出现反复heavy识别失败，先归档原始帧和误读类型，再按V45_EXPLORATION_DECISION_v1重开门槛另议。v44.1.0正式版保持现行，不默启v44.2。
