# TINCAN v44.1.0 正式发布记录（Lead GO · 2026-12-20）

状态：**RELEASED / FINAL GO**。发布包由 Lead 于 2026-12-20 复制落盘到 `dist/TINCAN-v44.1.0.zip`；文档中“最终zip SHA由Lead外部发布记录”即本文件。

## 最终发布物
| 项 | 路径 | 字节 | SHA-256 |
|---|---|---:|---|
| 正式发布包 | `dist/TINCAN-v44.1.0.zip` | 541,510 | `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42` |
| 根入口（当前） | `index.v44.html` | 790,615 | `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F` |
| 根版本入口 | `index.v44.1.0.html` | 790,615 | `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F` |
| 发布入口源 | `candidates/v441/release_v44.1.0_v1.html` | 790,615 | `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F` |
| 包内 EVIDENCE（外部抽取） | `reports/v441/release/EVIDENCE_SUMMARY_v44.1.0.json` | 3,188 | `BE22817375E17D74733666A08C241CA4D64CD7CA0C9FCCC213DD7571905FB393` |

发布 zip 来自 `candidates/v441/rc/TINCAN-v44.1.0.final-staging.zip`（同一字节：541,510B / EB446D7A…ADEF42），14 entries；清单 `reports/v441/integration/final_staging_zip_entries.txt`（F3A6E9626C7F121BEBEC6AA3E95ED91C827E0CF4B5E58F225FC0BA2C3A1E1CB9）。入口 `index.v44.1.0.html`（包内）与 `release_v44.1.0_v1.html` 逐字节相同；运行代码与 `integrated_v441_v1.html`（790,615B，196C6B64…CF5A6D）仅 L14 title 与 L43 VER 两显示行差异。

## 基线与四件已关闭输入（只读）
- 基线 v44.0.1：`dist/TINCAN-v44.0.1.zip` 545,712B `B30CD97D…27D3F`、入口 `92B6A96B…7C7BEF`（发布后实测未变；根 `manifest.json` `6FD9316A…8E958`、`sw.js` `867935EA…0E21C` 未改）。
- ①muzzle v1：`candidates/v441/fx_muzzle_v1.html` 643,267B `3B00E813…45B92BC`（PASS WITH DOCUMENTED WARN）。
- ②damage_smoke v1art2b：`candidates/v441/fx_damage_smoke_v1art2b.html` 656,314B `F422EE29…5923B799`（CLOSED/PWS）。
- ③dash_tail v1：`candidates/v441/fx_dash_tail_v1.html` 662,356B `FA565971…39EAEE9`（CLOSED/PWS）。
- ④tread v1e：`candidates/v441/fx_tread_v1e.html` 672,058B `65D84120…89CCA7`（CLOSED/PWS，审16终稿 `V441_ART_REVIEW_16_TREAD_V1E_FINAL.md` 7,896B `BFD2AE90…CD7C81`）。

## 审批/独立证据（发布时现行）
- 哨兵最终包独立复检：`reports/v441/qa/rc_v441_final_staging_independent.md` 8,941B `5757E777994D30EF5FB47B3E93F08A7D3B6213CE7F189B4C6034C9CB43AC0792` — **PASS WITH NOTES**，绑定 EB446D7A…；解压 14 entries、入口/资产/EVIDENCE内层+顶层/ACCEPTANCE/硬预算/残余核到；同字节入口继承独立 runtime 21/21、VER v44.1.0、GLerr0/errors[]。
- 锈笔集成美术审阅01（含 tread96 补审附记）：`docs/V441_INTEGRATION_ART_REVIEW_01.md` 11,154B `19B7DDD1DF119DD8C9057872AB37CA839EE39676AB0426D11B195585D07F2521` — **PASS WITH NOTES**；最终文档/视觉披露一致，**无美术异议，可 Lead GO 发布**（绑定 EB446D7A…）。
- 哨兵集成候选独立：`reports/v441/qa/integrated_v441_v1_independent.md` 7,476B `47F1B32A…B8DAF2A1` — 候选级 PASS WITH NOTES（hard）。
- tread warm 直接像素协补：`reports/v441/qa/tread_warm_pixel/tread_warm_pixel_report.md` 8,086B `CFE6FCA0…D274CC71`（warm f2 GL+整页对OFF严格0差；焊工协补，非独立重跑）。
- tread96 饱和压力协补：`reports/v441/integration/stress_tread96/STRESS_TREAD96.md` 6,957B `27BA44D1…9DC40C`（d96/d100 无异常；焊工协补，锈笔补审通过）。
- 发布前审计：README 2,520B `B77DE94C…D68CFA`、ACCEPTANCE 3,986B `3260DCA4…D53650`、CHANGELOG 2,138B `84E061BC…0F8128`、KNOWN 4,261B `B969C729…41BFCF`、RELEASE_NOTES 3,303B `3D83688D…58CF57`、ROLLBACK 2,146B `FF9D8924…529E37`、EVIDENCE 3,188B `BE228173…5FB393`（内层/顶层 artIntegration 均 11,154B/19B7DDD1…）；全包无过期 RC/待GO/旧hash残留；README 顶层+docs五件说明正确。

## 预算/性能（发布口径）
- **最终预算定型：hard `T0+2240 / C0+4`（all-open）**；common `T0+1984 / C0+3` 不普遍成立、不作发布主张（仅低活动受控样本曾达数值门槛）。
- 独立持续重活动同屏样本16帧：muzzle active3/帧、damage written50→48→64、dash written32、tread written41→56 均真实活跃；逐帧 Δcalls(on−base) 全 **−2≤+1**；Δtri **244→284–302**（峰302≤512 hard通过）；真实资源相对基线恒 `programs+2 / geometries+2 / textures0`；四件各自单件上限均合规；tread 96整对压力帧 Δcall+1/Δtri+192=96×2、其它FX池对OFF快照同、overwrite仅最旧整对。
- tread warm：一帧零scale/alpha0 dummy 真实HDR预热（+1call/+2tri、零可见像素、非稳态）；后续首真实 tread 4.7ms、无二次尖峰；**一次性启动成本约 +562.8ms（单次样本，含整体首渲染波动，多轮final）/切换档约 +100ms，不waive、不写无代价**；真实 program+1/geometry+1/texture0。

## 已知限制/残余 WARN（必须保留，不写全绿）
- muzzle：program+1/geometry+1、首用 min14.7/p50 14.8/p95–max16.3ms 贴近16.7ms余量约0.4ms、抖动风险；不写无代价。
- damage：`cbBase===0` 不绘制硬守卫；base8 合成审片夹具；仅heavy/BOSS；effMax≈.172–.357/effMean≈.077–.296（内层峰偏高）；部分逐纹素ROI仅目检/协测；历史 gl0 1LSB。
- dash：`tb0===0` 零call边界，仅玩家基础trail绘制时附加fast尘线，静止/慢行可能完全看不到，不宣传持续可见；effMax .0186–.2711/effMean .0115–.2293（含age0、young峰.27偏高）；终色均值(.640,.671,.704)/B−R.063；受控manual/AI冻结、multi16 3×5+1非自然波、wet/slow为观测速度模拟、无逐像素过曝全范围统计；资源绝对值按场景（禁写统一29/31/43）；旧1LSB。
- tread：warm一帧零scale/alpha0 dummy预热规格（+1call/+2tri零像素非稳态）；warm当帧直接像素由焊工GL+整页ON/OFF严格0差协补、哨兵Get-FileHash抽核（非独立重跑）；启动/切档一次性成本如上不waive；驾驶/拒发/96饱和等功能部分为焊工协补+差分；只在可通行 FLOOR/GRASS 生成、整对拒水/墙/OOB（OOB归wall诊断字段）；仅玩家、敌/BOSS不生成。
- 集成/阶段A残余：泥沼/废墟/荒野仅all_on未逐项isolated；静默硬件安静窗复测两轮18例近全240、over16.7=0（`hardware_matrix_v4401_retest.md` 2,466B `F6DB4D33…`），但旧首轮WARN不回收，live长局/显存峰值/正式36run/完整UI回归/四底真实非熔炉BOSS群战与定量ROI等未全闭合，交后续/final如实披露；历史Canvas 1LSB WARN保留，不承诺跨GPU恒0。
- cold v2专用件按时间盒停止（proto REWORK不计入预算，保留已签B过渡）；不捆绑新功能；v44.1不改变玩法/RNG/碰撞/预警/输入，仅视觉FX层。

## 保护/回滚
- v44.0.1 正式包/入口、根 manifest/sw、v43/v43.1/v44.0.0-3d 等历史资产只读未动；旧候选与旧证据仅历史不引用。
- 回滚：恢复发布前 `index.v44.html`（v44.0.1 入口 92B6A96B…）或直接使用 `dist/TINCAN-v44.0.1.zip`；v44.1新增/关闭件仅视觉层不改存档格式。根 manifest/sw 未改；包内 manifest/sw 属 v44.1.0 自包含。
