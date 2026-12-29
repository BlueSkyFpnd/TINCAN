# v44.1.0 发布入口 36run／长局有界冒烟（哨兵）

> 被测已发布 `index.v44.1.0.html` **790,615B SHA `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`**。使用既有 `tools/perf-v43.mjs` **22,625B SHA `063A0FA3829CB303B156F26A2A4CDB7E418531B90540747A258492CD31B89F8D`** `--mode=live --wave=1 --qlt=2 --gl=1 --sec=60 --warm=2 --seed=43 --art=rustforge --raw`；新增QA raw与报告，未改发布资产/旧证据，未commit。

## 结论：**完成1次有界60秒真实demo AI持续对局（墙钟总67.07s、实际采样60.144s），自然从wave1推进到wave6（between选卡8.4%），errors/notes空；不是完整36run长时间验收，也未人工核暂停/恢复/存档continue/最终胜负边界。取得性能WARN（avg212.47fps、over16.7=59、max312.4ms单次尖峰）。**

### 1. 运行原始
- `reports/v441/qa/36run_v441_live60.json` **1,845,443B SHA `658057E3F51B47F39428662392B62766E1BD520C0C30AFD889AF2896CC675CA4`**，含逐帧12779条raw、timeline、metrics；tools/perf-v43流程退出0，wall约68.4s（含启动/收尾；文件elapsedSec67.07，loadMs4296）。GPU ANGLE NVIDIA RTX4060 Laptop hardware=true/software=false；2560×1600 DPR1；q2 GL1熔炉art rustforge seed43。
- 自然demo AI真实持续运行、自动选卡/续关；不冻结、不快进；无额外人工输入或玩法改写。**不是36轮/36分钟全部长局**，只完成其中1个60s时间盒样本；其余未跑不冒签。

### 2. 玩法进程取证（工具timeline/scene）
- `frames=12779`、`durationSec=60.144`、`simT=60.76`；`wavesSeen=[1,2,3,4,5,6]`；mode百分比 `play91.6% / between8.4%`（between为正常波次间选卡/过渡）；scene末态 `mode play,wave6,theme熔炉,normal,enemies7,kills28,score687,parts54,bullets5`。证明真实对局持续运行、波次由1推进到6、自然击杀/得分/选卡阶段均有发生（具体每张卡选择结果未在perf timeline记录，不伪称逐卡日志）。
- 工具输出 `notes=[]`；perf探针未提供独立JS exceptions/console/GLerr字段全量，因此只能写“工具notes空、未报告错误”，不写独立errors/warns/GLerr全量0。未采集暂停/恢复手动输入、存档/continue读档、胜负边界最终over或胜利；自动选卡仅timeline between证明阶段发生。

### 3. 性能观测（真实live，非固定冻结）
- avgFps212.47；p50 4.2ms、p95 4.3、p99 4.4、p99.9 **133.42ms**、max **312.4ms**；1%low17.16fps；over16.7ms=**59**帧（约0.46%）、over33.4ms=53；workMean1.719/p501.1/p992.5/**max311.8ms**。
- calls mean84.74/median72/max229/min44；triangles mean10963/median9428/max31138/min5010。渲染调用/三角随自然敌人/FX峰值变动；无冻结稳态保证。
- 观测解释：存在少量大尖峰（max312.4/p999133ms），**与warm/阶段切换/加载或GC等原因未定位**；不能归因tread/muzzle某一项，也不能写全程240/无长帧。avg212反映这些长帧影响；固定冻结静默矩阵两轮约240≠live全绿。列性能WARN/需后续隔离profiling。

### 4. 未覆盖/后续
- 未完成完整36run（全部轮次/更长自然波次/显存峰值/内存泄漏/36分钟或36局定义需Lead明确工具）；未完成手动暂停恢复、存档continue/读档往返、真实hold击杀边界专项、最终over/win截图；未独立JS/GL/warn全量审计。本轮只有perf原始1份+本报告，无额外截图（工具未带截图选项）。
- 结论仅“**1次60s自然live长局冒烟跑通、到wave6、工具notes空；性能WARN**”，不写36run通过/全玩法全绿。后续可用同一工具扩sec/重复，或接现有输入套件补手动边界；发布资产只读，未commit。
