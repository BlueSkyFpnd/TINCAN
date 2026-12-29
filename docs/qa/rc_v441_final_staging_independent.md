# TINCAN v44.1.0 final-staging包 最终独立复检（哨兵）

> 独立只读 `candidates/v441/rc/TINCAN-v44.1.0.final-staging.zip`，解压到哨兵专目录 `tmp/v441_rc_final_sentinel_extract/`；未覆盖在审RC zip，未改dist/根/候选/旧证据，未commit。**final-staging仍待Lead GO落dist，不预签发布授权。**

## 结论：**final-staging 独立 PASS WITH NOTES（可交Lead最终GO审核）。** 新zip哈希/14entries/入口/运行资产与已独立runtime的原RC逐字节一致；文档清单/RELEASED/STRESS_TREAD96/hard预算已实际更新。注意一项非阻断文档卫生问题：EVIDENCE内层`evidence.artIntegration`仍列旧美术hash C563…，同JSON顶层`artIntegration`已是新11154B/19B7…且文档正文引用新hash；建议Lead/Chief知情，是否重封由Lead定，不据此自行宣称全净。

### 1. 新ZIP/entries逐项
- 实际 **541,945B SHA `1966D79B36BABC2A7F738131B3C89DDA85C9FB01FE136A34B913420C7B65EEE4`**；独立解压14 entries无重复/多层根/dev/raw/tmp。
- 运行资产与旧RC独立核验时相同：入口 **790,615B `90D6815A…9777F`**=release_v44.1.0_v1逐字节；manifest709B`6623DB7E…`、sw1051B`58CC0EBC…`、icons `F7FEB318…`/`E24C5B22…`、vendor `F34446BF…`/`FBF39439…`全部同。
- 更新文档实际哈希：顶层`README.md` **2,520B `B77DE94C4DDB7EABC7F83EF7E3E914F839CCB836EE61C0A2339B563549D68CFA`**；`docs/ACCEPTANCE`4,744B `A4B1BF45…C778`；`CHANGELOG`2,138B `84E061BC…8128`；`KNOWN_LIMITATIONS`5,126B `FB879010…C7CC`；`RELEASE_NOTES`4,168B `91A0ADD4…58AA`；`ROLLBACK`2,146B `FF9D8924…9E37`；EVIDENCE **3,127B `00CD15E362AA006EC8945D8347FD6AC47F1C49319E4D896E48A82928E453D3D2`**。

### 2. 文档修正实际核验
- README包结构现明确“README为顶层README.md，不在docs；docs仅RELEASE_NOTES、CHANGELOG、KNOWN_LIMITATIONS、ROLLBACK、ACCEPTANCE五件”；独立列出无docs/README_v44.1.0.md，旧错误清单已修。
- README/docs/EVIDENCE状态均为 **RELEASED v44.1.0 ·发布日期2026-12-20**、最终zip hash由Lead外部记录；实际包内现已包含正式RELEASED文案，符合Lead指示；是否已发布仍以Lead外部GO/发行记录为准，文件本身不是发布动作。
- STRESS_TREAD96已纳入README/docs/EVIDENCE：报告6957B`27BA44D1…9DC40C`、raw105545B`87DAB968…7E1976`、d96 written/count96 tri192 over0、d100 spawn100 over4 tri192、Δ+1call/+192tri、bbox[398,456,1271,499]/diff>1=31419/max50、协补非独立/附加艺术补审通过均明确；旧“未补”句更新为“未纳入visual_pack_v1，已由焊工STRESS协补非独立”，并未冒充独立。
- hard预算不普遍common、Δtri244–302≤512、Δcall−2、资源+2prog/+2geo/tex0；一次性warm成本/切档约+100ms、各继承WARN/StageA残余均保留。EVIDENCE顶层`artIntegration`正确为新审阅01 **11154B `19B7DDD1…7F2521`**，warm补证notIndependentRerun true。
- **非阻断文档卫生问题**：同一EVIDENCE JSON的 `evidence.artIntegration` 仍写旧 `7438B / C563D2DF… / candidate-level`，而顶层`artIntegration`已是11154B/19B7…；仓库现行审阅01文件已无旧hash C563，旧hash为历史。JSON解析取最后同名键之外此处为不同层级两处引用，阅读者可能误认现行证据仍是旧版。建议发布记录说明以顶层/正文新19B7为准；若重封文档需新zip hash再核，不阻当前独立复检结论但披露。

### 3. 解压入口运行继承（入口字节相同）
- 新包入口SHA与前次哨兵独立解压入口 `rc_v441_runtime_independent.json` 所测同hash `90D6815A…9777F`；manifest/sw/vendor/icons同，差异仅README/docs/EVIDENCE。故前次独立runtime结果可作**同字节入口继承**：21/21 true、实测VER`v44.1.0`、GLerr0/errors[]、烟图集原生约4.4ms单次、q0/gl0正常、R3A_STATE无注入门控约1309ms/fadeN32/.78；原JSON13516B SHA`344A4B83…08C2`、实拍638C9118…。本轮未在新解压目录重跑runtime/指纹/900，明确是继承而非新包重跑；入口若在最终发布改任一字节则须重测。
- 旧在审zip绑定报告`rc_v441_package_independent.md`5,835B `5A5315D3…`保持不覆盖；本报告仅绑定新zip `1966D79B…EEE4`。

### 4. 最终意见
**final-staging 独立 PASS WITH NOTES**：包完整性/运行资产/文档清单与内容修正/正式RELEASED文案/STRESS纳入/hard与WARN披露均核到；入口同字节继承独立runtime与候选/审计证据。Notes：EVIDENCE内层旧美术hash引用建议发布说明以新19B7/顶层为准（非阻断）；入口runtime本轮继承；全部StageA/协补/多轮长局残余仍如实交final，不写全独立。待Lead最终GO/外部发布记录落dist；未改冻结件/旧证据，未commit。

## 追加最终快核：重封最新包 **7E600FE4…2E3E**（取代1966中间复核；旧在审RC 7FB9保留）
- Lead发现README docs外另有EVIDENCE内层旧美术hash/ACCEPTANCE过期待GO句后，Chief再次重封；哨兵独立从 `candidates/v441/rc/TINCAN-v44.1.0.final-staging.zip` 解压到 `tmp/v441_rc_final3_sentinel_extract/` 实测：**541,957B SHA `7E600FE41F82FE5077B4F26222F5F6AA949370B36E305A6E8CFD39C28BB32E3E`**，14 entries，无重复/多层根/dev/raw；旧RC `TINCAN-v44.1.0.zip` 独立复算仍 `7FB9D0C9…E21E93` 未动。
- 入口仍790,615B **`90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`**逐字节；manifest709B`6623DB7E…`、sw1051B`58CC0EBC…`、icons/vendor全部与旧RC/前独立runtime所测相同；README仍2,520B`B77DE94C…8CFA`；CHANGELOG2,138B`84E061BC…`、KNOWN5,126B`FB879010…`、RELEASE_NOTES4,168B`91A0ADD4…`、ROLLBACK2,146B`FF9D8924…`均同前封；入口同hash继承独立runtime21/21/VERv44.1.0/GLerr0等（本轮未重跑）。
- **过期项独立确认已清**：`docs/ACCEPTANCE_v44.1.0.md`现 **4,851B SHA `CE7CBE41540D5400EFF63039330D666376D443EB0195B10C5F1653EA9D5AFF03`**；实读尾部改“本文件为正式RELEASED v44.1.0验收记录：RC独立QA已PASS WITH NOTES（hard），最终入口已解压复验；仅余残余交final，发布记录见外部EVIDENCE”，旧“非最终发布GO/仍需RC/Lead GO”不再存在。全包md/json/html扫描无旧`C563D2DF`、`非最终发布GO`、`待GO`、`未入包`、`docs/README_v44`旧串；现行引用均19B7DDD1…。
- `EVIDENCE_SUMMARY_v44.1.0.json`现 **3,188B SHA `BE22817375E17D74733666A08C241CA4D64CD7CA0C9FCCC213DD7571905FB393`**；独立解析实际JSON：内层`evidence.artIntegration`与顶层`artIntegration`**均 bytes11154 / SHA `19B7DDD1DF119DD8C9057872AB37CA839EE39676AB0426D11B195585D07F2521`**，旧7438/C563不再存在；STRESS_TREAD96协补非独立/hard预算/残余保留。
- **最终版本独立结论：最新zip `7E600FE4…2E3E` PASS WITH NOTES，无阻断文档/资产/入口差异。** Notes仅为已披露的继承WARN/hard非普遍common/一次性warm成本/协补与StageA残余/runtime同字节继承非新包重跑；正式发布由Lead GO落dist，不预签发布动作。原报告前段绑定1966为历史，最终独立结论以本追加与最终SHA `7E600FE4…`为准；未改包/dist/根/旧证据，未commit。

## 最终重封快核：**EB446D7A…ADEF42（541,510B）**，取代7E600中间稿；绑定此SHA为最终独立结论
- 独立从磁盘最新 `candidates/v441/rc/TINCAN-v44.1.0.final-staging.zip` 解压到 `tmp/v441_rc_final4_sentinel_extract/`：实际 **541,510B SHA `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`**，**14entries**；旧7FB9/1966/7E600均历史不发布。
- 入口仍790,615B **`90D6815A…9777F`**逐字节；manifest709B`6623DB7E…`、sw1051B`58CC0EBC…`、README2,520B`B77DE94C…`、CHANGELOG2,138B`84E061BC…`、ROLLBACK2,146B`FF9D8924…`、icons/vendor全部不变；EVIDENCE仍3,188B **`BE22817375E17D74733666A08C241CA4D64CD7CA0C9FCCC213DD7571905FB393`**，实际解析内层/顶层artIntegration均11154B/`19B7DDD1…`。
- 文档去重后实测：ACCEPTANCE **3,986B `3260DCA47AEE269B475C675073E1A16D9A7525C8F8160556D3941E8503D53650`**、KNOWN_LIMITATIONS **4,261B `B969C729C22D5BBD2CDC6DA41483687783A950040EB2A8EBB72A74BA8541BFCF`**、RELEASE_NOTES **3,303B `3D83688D2EE99CF996ACFC1B45FC9FC6D15D73CA9B70880C98BCAFE6B558CF57`**。全包md/json/html扫描无`C563D2DF`、非最终发布GO、未入包、docs/README_v44、待GO、未发布、候选稿、RC staging旧串；压力段每文档只保留应有一节，正式RELEASED/PWS/hard/残余一致。
- **最终独立结论：zip `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`（541,510B）PASS WITH NOTES，无阻断差异，可交Lead GO落dist。** 入口同哈希继承独立runtime21/21及同字节证据（本轮未重跑）；Notes仅继承WARN/hard非普遍common/一次性warm成本/协补与final残余/运行继承说明。原7E600/1966等段落为历史，最终独立结论仅绑定本SHA；未改包/dist/根/旧证据，未commit。
