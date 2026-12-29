# TINCAN v44.1 集成美术审阅 01 · `integrated_v441_v1` / `release_v44.1.0_v1` 集成视觉意见：**PASS WITH NOTES（集成视觉通过；候选级，不发布 GO）**

| 项 | 内容 |
| --- | --- |
| 审阅人 | 锈笔（美术总监）· 2026-12-20 |
| 候选 | `candidates/v441/integrated_v441_v1.html` **790,615B SHA `196C6B6400EA5D61109233030105656E2220BA3887A6629744FA763486CF5A6D`**；`candidates/v441/release_v44.1.0_v1.html` 790,615B SHA `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`（已核；仅 title/VER 差异由报告声明）。未发布、不预签发布 GO。 |
| 证据 | `reports/v441/integration/visual_pack_v1/`：17 full2560×1600 +17 crop1001200×730 +17 crop2002400×1460；`VISUAL_PACK_v1.md` 11,817B SHA `D040E1B240C2D36EB633D616FEA4824B6631BEC4A9E5A82B7B432B414F8B39B0`；manifest 30,817B `AE47E179…11CB23C`；raw 199,996B；stats 22,229B；集成报告更新 20,228B SHA `794712776202240B869B20AA36986312AD6FAFE6BBD2081A9069377D2E3C82E1`；哨兵集成独立 7,476B `47F1B32A…DAF2A1`；焊工 warm像素协补 8,086B `CFE6FCA0…D274CC71`（哨兵独立 Get-FileHash 抽核）；四件固定原件已关闭未改（muzzle3B00…/damageF422…/dashFA565…/tread65D8…）。 |
| 目检 | 暗炉/亮砂 `crop100`：all_off、muzzle_only、damage_only、dash_only、tread_only、all_on；`full/furnace_all_on.png`；`crop100/sandstone_all_on/swamp_all_on/ruins_all_on/wilds_all_on.png`；先前 integration/probe_base_v4401、probe_integrated_on、four_active_i12_integrated。未逐张看全部 51 图；未自行重算全量 ROI/并集源diff（采信报告/Chief/哨兵独立）。 |
| 结论 | **正式集成视觉意见：PASS WITH NOTES（集成视觉通过，用于候选收口；非发布 GO）。** 五主题 all_on 未见脏污/糊化/泛光/抢焦/遮盖白环/HUD/预警/敌车/R4/水；暗炉/亮砂逐件隔离与all_on无新白爆/粗白圈/黑烟墙/冷蓝泛光/黑胶带脏污；published_v4401≡integrated all_off（报告PNG哈希全等、目检一致）。**残余明确**：tread96整对饱和压力集成帧未纳入本包、泥沼/废墟/荒野仅all_on未逐项isolated、natural长时/多轮首用/RC/zip未验——列残余交v44.1集成final/RC；其余继承 WARN 如实入签（见§2）；无需因美术回退本候选，RC前应补饱和压力视觉更稳。 |

---

## 1. 集成目检（视觉）

- **暗炉 crop100 隔离/合并**：all_off与published_v4401同景；muzzle_only只在玩家炮口/既有爆炸暖光区多出短促暖桃/白黄高光，无新粗白圈/白爆，白主环/粉舱盖/橙炮管仍清楚；damage_only/dash_only在低活动单帧较淡（ROI显示局部暗烟bbox max40/dash bbox max57），未见黑烟墙/冷蓝泛光/脏污，不盖红heavy/黄fast/预警黑圈；tread_only为玩家后方淡暖灰褐双轨局部暗印（bbox约x1133–1299,y1374–1419、max25、signed约−5,−8,−8），不黑沟/不脏/不裂缝；all_on叠加后整体仍干净，玩家白环、红heavy、黄fast、预警圈、砖墙、蓝水、HUD波次/分数/缩放/冲刺条清楚，无互抢、无明显新缝/颗粒异常。
- **亮砂 crop100 all_on**：暖棕土/钢墙/玩家白环/红黄敌车清楚，无脏污/过曝/蓝白泛光/黑轨；既有暖桃muzzle高光克制，不盖白环/敌车。
- **泥沼/废墟/荒野 crop100 all_on**：泥沼绿底+深蓝水v2、废墟棕土+蓝灰钢墙/旧裂纹、荒野灰蓝金属地+砖块/R4均清楚；all_on无脏污/模糊/发白/遮盖玩家白环、敌方轮廓或障碍；tread/dash/damage/muzzle叠合未见抢焦。
- **full/furnace_all_on**：全幅HUD、白环、敌车、地形与水/墙清楚，仅见少量局部烟/暖光/淡轨暗印，无屏幕泛光/大片污渍/过曝。
- **published_v4401 vs integrated all_off**：报告称PNG哈希全等；我目检两图一致（尺寸/场景/色彩/无额外效果）。→ 旧v2e/hygiene与集成基线在all_off下外观一致（依报告哈希，不冒称全量源审计）。
- **muzzle_only/all_on大范围diff说明**：因触发既有muzzleSmoke大范围暖光/2D事件，不是纯GL mesh ROI；目检为既有暖桃短促与大范围柔光，无新增白爆/粗白圈/盖HUD，接受（继承muzzle PWS documented prog+1/首用WARN）。
- **低活动单帧可读性边界**：damage_only/dash_only/tread_only在crop100 preview偏淡、不是每一件都能第一眼命名；但ROI stats证实为局部定点增量、各件独立签已审其可读性，集成后无回归/互相遮盖/色偏；我不把低活动单帧当作“任何自然战斗都明显可读”的证据。

## 2. 继承 WARN / 边界 / 残余（如实入签；不waive）

- **预算（Lead定型）**：v44.1按 **hard T0+2240 / C0+4**；common 不普遍主张。哨兵独立真实满载样 Δtri峰 **302>256**（f7–16）但 **≤512**，Δcalls全−2（≤+1）、Δprog+2/geo+2/tex0；Chief低活动60–62仅样本。硬顶和464只证hard。
- **muzzle**：program+1、首用编译max16.3ms余量小、非恒0资源；短促暖白/琥珀小焰、无粗白圈/白爆；继承审阅06 PWS documented WARN。
- **damage**：`cbBase===0`本轮不绘制（安静无基础烟可能看不到受损烟）、合成基烟`base8`仅审片夹具、a0/eff范围偏高（effMax .0186–.2711/effMean .0115–.2293）、仅heavy/BOSS、历史1LSB；继承审阅12 PWS已关闭。
- **dash**：`tb0===0`零call边界（静止/慢行玩家可能看不到fast拖影、不宣传持续可见）、eff范围、受控审片残余（亮暗多fast全范围独立像素等交final）；继承审阅14 PWS已关闭。
- **tread**：warm一帧zero-scale/alpha0 dummy主HDR预热（+1call/+2tri/零像素瞬态非稳态、非count0隐藏）；**warm当帧直接像素**已由焊工实测GL+整页ON/OFF全等、哨兵独立Get-FileHash抽核采信（非哨兵独立重跑），原残余可关闭；真实`program+1/geometry+1/texture0`、首可见+1call/+2tri、static基线读数；**一次性启动成本约+562.8ms（焊工单次）与切档约+100ms不waive**、cold多轮待final；继承审阅16 FINAL PWS。
- **残余未验交v44.1集成final/RC**：① **tread96整对饱和压力集成帧未纳入本包**（各帧低活动；单件v1d/饱和96曾自测、非本轮集成视觉，RC前建议补视觉/压力确认）；②泥沼/废墟/荒野只all_on未逐项isolated（单件五主题ON/OFF已有，但集成isolated未跑）；③natural长时/多轮首用/warm、RC/zip、其他lane联合回归；④四件同屏hard实测峰302/资源自测待哨兵final；⑤warm直接像素为协补非哨兵独立；⑥历史1LSB WARN；⑦RC/zip发布 GO 未签。
- **范围**：候选未发布、不并正式包；四件固定原件/旧v44.0.1未动；不捆绑已关闭件或追加新功能；任何后续改参/改脚本/集成都另审；正式发布 GO 由Lead/RC决定。

**签字**：锈笔（美术总监）· 2026-12-20 · **`integrated_v441_v1`（196C6B64…CF5A6D）/ `release_v44.1.0_v1`（90D6815A…9777F，同视觉代码）：集成视觉意见 PASS WITH NOTES（通过候选收口）。** 五主题all_on与暗炉/亮砂逐件隔离无美术回归/互抢/遮盖；published≡all_off；继承WARN与残余（tread96饱和集成帧、泥/废/荒野集成isolated、natural长时/RC/zip、启动一次性约+562.8ms/切档约+100ms等）如实交v44.1集成final/RC，不waive、不写全部已验；候选不发布、不签发布GO。

---

## 附记一：tread96整对饱和压力帧补审 + RC包/正式文档视觉一致性（2026-12-20）

- **stress_tread96已到**：`reports/v441/integration/stress_tread96/STRESS_TREAD96.md` **6,957B SHA `27BA44D1181AAC7FF66DF0631B21123444A83F0AD1F384A9F3350A0F3F9DC40C`**（已核；hangong协补，非哨兵独立；绑integrated196C6B64…）；raw `stress_tread96_raw.json` 105,545B `87DAB968…4D7E1976`、diff stats 987B、`on_crop100_path.png`（`B3564632…EA0C42EE`）/`off_crop100_path.png`（`F44AAEB4…A382330B`）/`on_crop200_path.png`（`A73C22EB…98F1A8D`）/`on_page_full_2560x1600.png`（`F7377787…C39A22C56`）/`off_page_full_2560x1600.png`（`44525CFE…1D80941`）。我核 raw `at96`：tread `cap96/count96/visibletrue/active96/written96/spawned96/overwritten0/peak96/triPerPair2/triDrawn192`；ON calls61/tris10432/prog30/tex28/geo28 vs OFF calls60/tris10240/prog29/tex28/geo27 → `Δcall+1、Δtris+192=2×96、Δprog+1、Δgeo+1、Δtex0`，glErr0/errors[]/warns[]；`at100`：active96/written96/peak96/**spawned100/overwritten4**/expired0/triDrawn192，poolActive96——**整对池推满96并与最旧整对覆盖，无半对/无超96/无挤其它池**；other counts ON/OFF同`{add0,alp5,base5,dmg0}`、`otherPoolHashEqual=true`（`D48FF0E1…29835`）。焊工报告：wave7开阔FLOOR内廊gy=6，QA-only P.x+3.2/tread+8×100帧保持游戏态，overwrite仅相对寿命最旧tread整对槽，crop/全页diff stats与raw一致。
- **目检**：`on_crop100_path.png`（1100×420）两条平行暖灰褐轨带沿玩家路径延伸、横向短齿断续磨损、中缝透地、无矩形底板/暗晕，较v1d低活动更连续但仍是旧土压痕、不是黑沟/裂缝/箭头；玩家白环/琥珀车体/橙炮/蓝水清楚不被盖；OFF无轨印；`on_page_full_2560x1600.png`全幅轨印只占路径局部，HUD/白环/墙/水/吊牌清楚，无脏雾/泛光/抢焦。diff stats page_full diff>1=31419像素全集中top band（bbox约x398–1271,y456–499），max50，其它散点diff≤1为Chrome栅格噪声注；**视觉接受，tread96压力集成帧补审通过（协补/非独立）**。
- **文档更新项（须RC/final修正）**：当前草案KNOWN/ACCEPTANCE/README/RELEASE_NOTES仍写“tread96饱和压力集成帧未入包”属过期表述；请改为“tread96压力帧已由hangong协补raw/PNG，锈笔集成美术附记补审通过（协补非哨兵独立）；仍待哨兵/final采信”。其余残余保留：w12/w17/w27仅all_on未逐项isolated、natural长局/多轮首用/warm/完整UI/36run、四底混战ROI等交final；继承WARN照旧。若RC zip内含旧文档须同步更新并回新hash/entries。
- **RC/正式文档一致性核（草案）**：`index.v44.1.0.html` 790,615B `90D6815A…9777F`（=release label；运行代码同integrated仅title/VER两行已由报告声明）；KNOWN/ACCEPTANCE/README/RELEASE_NOTES/CHANGELOG均写hard T0+2240/C0+4、common不普遍主张、继承WARN（muzzle首用max16.3余0.4ms/prog+1；damage cb0/base8/eff/历史1LSB；dash tb0零call慢行可能不可见/eff；tread warm+1call/+2tri零像素协补/启动约+562.8ms单次/切档约+100ms）与我审阅01的残余；版本标签v44.1.0一致，无夸大common/性能/全验。**除tread96过期句外未发现文案边界漏项；RC包未发布、发布GO仍由Lead。**

**附记签字**：锈笔（美术总监）· 2026-12-20 · **tread96压力补审：通过（整对96/192tri/覆盖最旧4整对/Δ+1call/+192tri/prog+1/geo+1/tex0，视觉不脏不黑不盖识别）；原“压力未入包”残余可关闭为已协补补审；RC文档/zip须同步更新该句；其余继承WARN/残余与候选级PWS结论不变，不签发布GO。**
