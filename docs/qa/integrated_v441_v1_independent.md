# integrated_v441_v1 整件独立QA · 候选阶段

> 候选 `candidates/v441/integrated_v441_v1.html` **790,615B SHA `196C6B6400EA5D61109233030105656E2220BA3887A6629744FA763486CF5A6D`**；同hash staged副本 `tmp/v441_qa_integrated_stage/index.v44.html`+vendor。release变体 `release_v44.1.0_v1.html` **790,615B SHA `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`**。报告INTEGRATION_v1_REPORT.md16,387B `12CAAA6C…D0A3`及four raw33,675B`9F88C9AD…92CA`核存在。未改候选/旧证据未commit；当前仅候选未发布，关闭三件/tread v1e正式美术签后输入保持只读。

## 结论：**候选阶段独立：固定哈希/标签白名单/runtime21/21/R3A门控/四件真实同屏与资源增量独立通过；但独立持续满载样本实测合计新增tri 244–302，末段>256→只满足hard C0+4/T0+2240，不能普遍标common C0+3/T0+1984；常规call增量反而−2≤+1。未发现REWORK级，整件候选独立PASS WITH NOTES（common仅低活动样可，高活动实测按hard），最终包另检。**

### 1. 哈希/标签/静态
- 候选/staged实测同hash790,615B；release与candidate均12,264行，**仅2显示行不同**：L14 title `v44.0.1`→`v44.1.0`；L43 `VER='v44.0.1'`→`'v44.1.0'`。运行代码逐行相同；候选实际VER v44.0.1（release才有v44.1.0）。
- 本轮独立未重做整份并集merge/diff白名单；报告/commit说明+运行证据支持。候选已包含全部四FX；旧三件只读未变（前哈希）。

### 2. 独立runtime（QA副本读裸R3A_STATE，新截图路径）
- `reports/v441/qa/integrated_v441_runtime_independent.json`；candidate实测790615B/196C6B64…；EXIT0约15.0s，**21/21 checks true**。
- 实测VER=`v44.0.1`、GL1 q2 GL正常/错误0；smokeAtlas=true原生约4.1ms单次信息、textures31；R3A_STATE不入GL；q0懒建、gl0正常；errors[]。
- normal-play gl0无注入：约1341ms hp2/inv2.103384/parts70/fadeSmN32/fadeSmMin.78/环不削/errors[]；实拍 `reports/v441/qa/integrated_v441_r3a_fade_independent.png`859,622B。证明并入四stretch后hygiene/v2e/FX基座仍运行；本探针未单测muzzle/damage/dash/tread全部状态（见下独立四同屏）。

### 3. 独立四stretch真实同屏/资源（新自写探针，非沿用Chief raw）
脚本 `tmp/v43_baseline_recheck/integrated_v441_four_independent.mjs`；raw `reports/v441/qa/integrated_v441_four_resources_independent.json` **47,436B SHA `c05ca838aeb1e2de25f12e4fc2e9680b00ca0ac277e128fa6737ff61d2678678`**。对照真实v44.0.1基线解压入口 vs staged integrated，各fresh同seed同130帧+真实移动开火+受控muzzle每tick+24heavy损伤+24explode+16采样。**独立确认四lane同时written/active>0全部16帧**：
- on每帧 muzzle active/mesh count=3；damage written50→48→64；dash written32；tread written41…56；同时trail48–52 visible、pAlp up to546、pAdd640、parts约1132、rings48。全部四stretch真实活跃，不是只计数名称。
- 资源：v44.0.1基线恒 **programs32/textures33/geometries48**；integrated on恒 **programs34/textures33/geometries50**→Δ **program+2、geometry+2、texture0**。支持muzzle新program+1、tread新program+1；geometry两件真实+1/+1；texture无新增。真实增量须记预算/披露，不写全Δ0；首用/warm成本另外保留。
- 调用/三角逐帧独立实测：

|帧|muzzleA|dmgW|dashW|treadW|Δcalls(on−base)|Δtri(on−base)|
|---:|---:|---:|---:|---:|---:|---:|
|1|3|50|32|41|−2|244|
|2|3|50|32|42|−2|246|
|3|3|50|32|43|−2|248|
|4|3|50|32|44|−2|250|
|5|3|50|32|45|−2|252|
|6|3|48|32|46|−2|250|
|7|3|64|32|47|−2|284|
|8|3|64|32|48|−2|286|
|9|3|64|32|49|−2|288|
|10|3|64|32|50|−2|290|
|11|3|64|32|51|−2|292|
|12|3|64|32|52|−2|294|
|13|3|64|32|53|−2|296|
|14|3|64|32|54|−2|298|
|15|3|64|32|55|−2|300|
|16|3|64|32|56|−2|302|

- **预算判定**：常规call on比旧基线低2（muzzle InstancedMesh合并节省超过tread新增等），实测新增常规call≤+1条件满足；但四件实际合计新增tri在样本后10帧 **284–302 >256**，故该持续重活动样本 **不能标common T0+1984/C0+3**；302仍≤hard512→按 **hard T0+2240/C0+4** 正常记。与Chief受控短样（muzzle1,dmg2,dash15,tread12→tri60–62）不矛盾：那是低written样达common数值门槛，**不能外推所有活动帧达common**。tread单件Δtri=2×writtenPairs=82…112≤192≤256；dash64；damage≤128；muzzle≤6均单件内。合计common需共同活动峰值实测≤256，本重样未达，只支持hard；不否决集成、不篡改。
- on/off/基线各setup null/errors0/glErr0；独立raw保存逐帧完整calls/tris/prog/tex/geo/pAlp/pAdd/parts/rings等。真实最坏/长时间自然波峰值未全扫；本样本已足证“common不可普遍主张、hard通过”。候选预算结论：**hard PASS；common仅部分低活动样可能达，不写保证**。

### 4. 残余WARN/待最终包
- 未独立重跑Chief全部runtime24项/q1补探/9×900指纹/静态RNG/36run；独立runtime21项+四同屏探针通过，剩余作残余交集成final/抽验。首用/warm集成计时冷启切档成本、warm帧单列像素、驾驶拒发饱和旧前缀等继承muzzle/damage/dash/tread已披露WARN；美术四件集成逐项ON/OFF裁切/暗亮/饱和/遮挡未独立由锈笔正式集成视觉签（目前初检仅方向）。
- 候选整件独立 **PASS WITH NOTES（无候选级REWORK；预算按hard，不冒称common；真实program/geo+2/+2与一次性成本透明）**。最终发布须另检RC/zip哈希/entries/解压入口/manifest/sw/标签VER/最终smoke；当前不预签不发布。未commit。

## 5. 追加：集成warm像素专项/启动成本协补核（hangong raw，非哨兵重跑）
- 焊工协补 `reports/v441/qa/tread_warm_pixel/tread_warm_pixel_report.md`8,086B SHA `CFE6FCA0…`、raw `warm_pixel_raw.json`31,735B SHA `4B8078FD2B8310249387B2F10447175F1F9833A0AB4B381CCE964485E9B9D3F3`、脚本 `run_warm_pixel.mjs`6,619B SHA `2A42C1E4E02C4E46C569EB42CAE1F0A5D94FC0DA9DB3E4AB0F3E55C6E8DF7556`、diff `warm_pixel_diff_stats.json` SHA前`869156CD…`；绑integrated196C…与v1e65D8…。
- **哨兵独立Get-FileHash核实PNG原始文件**：`integrated_on_gl_f2.png`（warm帧）与`integrated_off_gl_f2.png`字节/SHA同前缀`721A6B47C6AD670C`；f3/f4 ON/OFF各同`49C4E66F…`/`AD086D88…`；整页`integrated_on_page_f2.png`与OFF同`0F96B324…`；故协补结论warm dGPU默认帧缓冲readPixels与整页截图均对OFF严格0差（f2/f3/f4）有实际PNG哈希支撑；`diff_stats`列diff>0=0/>1=0/max0/bbox null。首次move1 ON图独立存在（非空），但逐像素ROI本轮未重算；焊工报首次真实move1 calls45/tris8410（相对place+1/+2）、ms4.7≈OFF4.4稳态，v1e单独2.6、v1d无预热首次25.3ms。
- **启动成本如实**：焊工报integrated ON warm f2 **2672.5ms** vs OFF f2 **2109.7ms**→约 **+562.8ms一次性启动成本**（单次样本，含整体首次编译抖动；不能当永久稳态、也不能写零成本）。首次真实tread move1已4.7ms无二次百ms尖峰；warm后f3起count0/false/oktrue。哨兵未独立重跑计时/逐像素readPixels；独立核PNG哈希相等+raw文件存在。结论：warm当帧无污染/无残影得到协补PNG支持，残余WARN改为“协补非独立重跑+一次性启动成本Lead/焊工实测”。整件独立PWS/hard预算结论不变；正式RC/zip仍待另检，不预签不发布。未commit。
