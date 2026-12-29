> 状态：**RELEASED v44.1.0 · 发布日期 2026-12-20**；最终zip SHA由Lead外部发布记录，文档不自含zip hash。

> 状态：**RELEASED v44.1.0 · 发布日期 2026-12-20**；正式发布记录/最终zip SHA见外部发行记录（文档不自含zip hash）。

# ACCEPTANCE v44.1.0（正式发布版验收记录，发布记录见外部EVIDENCE）


## v44.1.0 事实表
- 发布正式入口 index.v44.1.0.html：790,615B，SHA-256 90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F（=release_v44.1.0_v1，仅title/VER两行异于integrated196C6B64…）。
- 基线v44.0.1 zip B30CD97D…/入口92B6A96B…；四stretch输入muzzle 3B00E813…、damage F422EE29…、dash FA565971…、tread 65D84120…均CLOSED。
- **预算最终hard T0+2240/C0+4(all-open)；common T0+1984/C0+3不普遍成立，不作发布主张；低活动受控样本仅观察。** 独立重活动样本Δcall=−2≤+1、Δtri244→302≤512；资源相对基program+2/geometry+2/texture0。
- 哨兵独立 integrated_v441_v1_independent.md 7,476B 47F1B32A… 整件独立PASS WITH NOTES(hard)；锈笔集成视觉审01 19B7DDD1DF119DD8C9057872AB37CA839EE39676AB0426D11B195585D07F2521 集成视觉PASS WITH NOTES。
- 继承WARN：muzzle documented（首用min14.7/p50 14.8/p95-max16.3ms余量约0.4ms、program+1）；damage F422 PWS（cb0/base8、eff范围、部分ROI仅目检/协测、历史1LSB）；dash FA565（tb0===0零call、慢行可能不可见、eff .0186–.2711等、资源绝对值按场景）；tread v1e（warm瞬态+1call/+2tri零像素非稳态、焊工直接像素0差协补非独立、启动约+562.8ms单次样本/切档约+100ms、prog+1/geo+1、首可见≈OFF）。
- 残余：tread96压力帧未纳入visual_pack_v1（已由焊工STRESS_TREAD96协补，非独立）、泥沼/废墟/荒野仅all_on未逐项isolated、自然长局/多轮首用/warm/完整UI/36run/四底混战ROI等交final；旧1LSB保留。当前正式发布版，发布日期2026-12-20。

## 已完成
Chief：集成报告修正后20,309B SHA3087E422…935ED；静态14/14；继承runtime gates24/24两版本；q1补探；900帧×9全等；受控四件同活跃低活动样Δtri60–62仅观察；visual_pack_v1 17full+34crops/manifestAE47…。
哨兵：独立runtime21/21+R3A门控、四件持续重活动/资源真实+2prog/+2geo/tex0，候选整件独立PWS(hard)7476/47F1…。
焊工：warm直接像素报告8086/CFE6…对OFF GL/整页0差，标协补非独立；冷启一次性成本已列WARN。
美术：锈笔集成视觉审01 19B7DDD1…／11,154B PWS+压力补审附记；此前四单件签齐。
## 未闭合
96饱和压力帧、w12/w17/w27逐项isolated、natural长局/完整UI/36run/多轮首用/四底混战ROI等残余交final；本文件为正式RELEASED v44.1.0验收记录：RC独立QA已PASS WITH NOTES（hard），最终入口已解压复验；仅余残余交final，发布记录见外部EVIDENCE。



## tread96整对饱和压力协补（焊工协补，非哨兵独立；已纳入正式披露）
- 报告 reports/v441/integration/stress_tread96/STRESS_TREAD96.md 6,957B SHA 27BA44D1181AAC7FF66DF0631B21123444A83F0AD1F384A9F3350A0F3F9DC40C；最终raw stress_tread96_raw.json 105,545B SHA 87DAB9684CF100D3B33E49B8F9CB7FFA3295268723C6FF2BC24BE2B84D7E1976（旧107,115B中间版、空白回读图作废）。
- d96 active=written=count=96/spawned96/overwritten0/triDrawn192；d100 active=written=count=96/spawned100/overwritten4仅最旧tread整对/expired0/triDrawn192，无半对超96；ON vs OFF其它FX池除tread*规范化快照SHA全同；Δcall+1、Δtris+192（2×96）均于d96/d100；errors/warns/glErr0。
- 像素：全页ON/OFF diff>1=31,419全在车后双轨带bbox[398,456,1271,499]，max50、mean.11939；带外仅diff==1栅格噪声1,467px。开阔熔炉灰地面连续清晰深灰褐双轨、无发黑糊块/偏色/遮挡HUD或其它FX；OFF无轨。焊工协补非独立，锈笔补审通过（审阅01附记11,154B 19B7DDD1…7F2521）。
