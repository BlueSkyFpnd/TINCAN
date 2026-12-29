> 状态：**RELEASED v44.1.0 · 发布日期 2026-12-20**；最终zip SHA由Lead外部发布记录，文档不自含zip hash。

> 状态：**RELEASED v44.1.0 · 发布日期 2026-12-20**；正式发布记录/最终zip SHA见外部发行记录（文档不自含zip hash）。

# KNOWN LIMITATIONS / WARN v44.1.0（候选，必须阅读）


## v44.1.0 事实表
- 发布正式入口 index.v44.1.0.html：790,615B，SHA-256 90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F（=release_v44.1.0_v1，仅title/VER两行异于integrated196C6B64…）。
- 基线v44.0.1 zip B30CD97D…/入口92B6A96B…；四stretch输入muzzle 3B00E813…、damage F422EE29…、dash FA565971…、tread 65D84120…均CLOSED。
- **预算最终hard T0+2240/C0+4(all-open)；common T0+1984/C0+3不普遍成立，不作发布主张；低活动受控样本仅观察。** 独立重活动样本Δcall=−2≤+1、Δtri244→302≤512；资源相对基program+2/geometry+2/texture0。
- 哨兵独立 integrated_v441_v1_independent.md 7,476B 47F1B32A… 整件独立PASS WITH NOTES(hard)；锈笔集成视觉审01 19B7DDD1DF119DD8C9057872AB37CA839EE39676AB0426D11B195585D07F2521 集成视觉PASS WITH NOTES。
- 继承WARN：muzzle documented（首用min14.7/p50 14.8/p95-max16.3ms余量约0.4ms、program+1）；damage F422 PWS（cb0/base8、eff范围、部分ROI仅目检/协测、历史1LSB）；dash FA565（tb0===0零call、慢行可能不可见、eff .0186–.2711等、资源绝对值按场景）；tread v1e（warm瞬态+1call/+2tri零像素非稳态、焊工直接像素0差协补非独立、启动约+562.8ms单次样本/切档约+100ms、prog+1/geo+1、首可见≈OFF）。
- 残余：tread96压力帧未纳入visual_pack_v1（已由焊工STRESS_TREAD96协补，非独立）、泥沼/废墟/荒野仅all_on未逐项isolated、自然长局/多轮首用/warm/完整UI/36run/四底混战ROI等交final；旧1LSB保留。当前正式发布版，发布日期2026-12-20。

## 继承WARN
### muzzle v1 documented WARN
program+1/geometry+1；首用min14.7/p50 14.8/p95-max16.3ms贴近16.7ms余量约0.4ms，有抖动超线风险；不写无代价/稳定余量。
### damage F422 PWS
cbBase===0→written0硬守卫；base8合成审片/回退口径；effMax约.172–.357/effMean约.077–.296；部分逐纹素/暖色ROI仅目检/协测；历史gl0 1LSB。
### dash FA565 PWS
tb0===0零call边界、玩家静止/慢行可能完全看不到fast拖影，不宣传持续可见；effMax.0186–.2711/effMean.0115–.2293含age0峰.27偏高；受控manual/AI冻结/multi16非自然波；绝对资源按场景，禁写统一29/31/43；旧1LSB。
### tread v1e PWS
warm为真实主HDR一帧零scale/alpha0 dummy（count1/visibletrue、+1call/+2tri、零可见像素、非稳态）；直接GL/整页像素0差为焊工协补非独立重跑；集成冷启f2约2672.5 vs OFF2109.7≈+562.8ms一次性（单次含首渲染/编译波动，多轮final），切档约+100ms；首可见≈OFF1.9vs1.6；首真实4.7ms；prog+1/geo+1/tex0；性能不waive。
### 集成残余
budget hard only；tread96压力帧未纳入visual_pack_v1，已由焊工STRESS_TREAD96协补（非独立）并锈笔补审通过，待final采信。



## tread96整对饱和压力协补（焊工协补，非哨兵独立；已纳入正式披露）
- 报告 reports/v441/integration/stress_tread96/STRESS_TREAD96.md 6,957B SHA 27BA44D1181AAC7FF66DF0631B21123444A83F0AD1F384A9F3350A0F3F9DC40C；最终raw stress_tread96_raw.json 105,545B SHA 87DAB9684CF100D3B33E49B8F9CB7FFA3295268723C6FF2BC24BE2B84D7E1976（旧107,115B中间版、空白回读图作废）。
- d96 active=written=count=96/spawned96/overwritten0/triDrawn192；d100 active=written=count=96/spawned100/overwritten4仅最旧tread整对/expired0/triDrawn192，无半对超96；ON vs OFF其它FX池除tread*规范化快照SHA全同；Δcall+1、Δtris+192（2×96）均于d96/d100；errors/warns/glErr0。
- 像素：全页ON/OFF diff>1=31,419全在车后双轨带bbox[398,456,1271,499]，max50、mean.11939；带外仅diff==1栅格噪声1,467px。开阔熔炉灰地面连续清晰深灰褐双轨、无发黑糊块/偏色/遮挡HUD或其它FX；OFF无轨。焊工协补非独立，锈笔补审通过（审阅01附记11,154B 19B7DDD1…7F2521）。
