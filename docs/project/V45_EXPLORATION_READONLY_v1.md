# TINCAN v45 方向A · 阶段0只读调研与基线可读性证据 v1

> 状态：**阶段0只读报告；未批准/未执行任何spike代码、tmp试验页、候选、预算占用或发布资产改动。** 作者 Chief，2026-12-20。评审：Lead/锈笔/哨兵。基线：已发布 `index.v44.1.0.html` = `index.v44.html` 790,615B `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD441E7A9777F`；正式包 `dist/TINCAN-v44.1.0.zip` 541,510B `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`。
>
> 批准范围：Lead裁定仅方向A阶段0只读代码/渲染链/成本估算+既有基线证据索引；方向B暂缓；v45预算未批。锈笔预审 `docs/V45_ART_PRE_REVIEW_01_THREAT_OUTLINE.md` 3,765B `817CD7C3DE6301F126D63B01B36F40BE7C9646650662C45FE0AE642DF0052915`：最窄只heavy接触边界/接触阴影，不做BOSS/fast、不做整圈/前向箭头/外发光；若基线没有明确heavy难辨应停A。

## 1. 结论（先给Lead/锈/哨兵）

1. **GL正常路径下敌方坦克是真实3D Mesh，不是2D sprite。** `drawEnemy3`/`drawTank3`只在非GL回退路径执行；GL路径 `glRenderWorld→glUpdateTanks→glBuildTank/glPoseTank` 逐敌建3D几何并渲染。`drawGLOverlay2D`只画弹道/灯光/粒子/底圈/预警/护盾泡/玩家环/血条/充能狙击线/BOSS环等，不画车体。
2. 现有3D敌车**已经有材质化亮条**：`glBuildTank`为每车建 `G.rimHull/G.rimTur` 并挂缓存 `rimMat`（layer1、无光照MeshBasicMaterial）；敌方非BOSS rim色约为车色的偏白插值，BOSS有自己的冷钢/轮廓系统。故再做“轮廓”必须回答是否只是与既有rim/红heavy本体重复；**目前没有发现可信的“既只作用于heavy下缘/接触边界、又零新增program/纹理/geometry/call/tri”的路径。**
3. 2D overlay路线在GL模式**没有现成敌车alpha/sprite可复用**；想沿真实3D车底画接触边，必须新画近似描边或从GL取轮廓（后者需离屏pass/纹理/回读，不在低风险范围）。近似2D描边可不新增GL资源，但会新增Canvas2D光栅成本且存在旋转/倾角/缩放对不齐风险，是否“零常驻GPU资源”成立需另审CPU预算。
4. **基线证据目前不足以证明玩家痛点成立**：已发布v44.1受控five-theme all_on与暗炉/亮砂隔离图中的红heavy/黄fast/白环/预警均清楚，未见heavy被damage/dash/tread遮没的确定案例。已有证据是低活动受控夹具，不是密集自然混战，不能据此宣称“没问题”；但也不能据提案设想直接推spike。**建议先补密集自然/压力基线证据再决定；若heavy现有红体/轮廓已足够可读，应停A，不叠描边。**

## 2. 只读代码/渲染链事实（行号对发布入口v44.1.0）

| 事实 | 代码位置/证据 |
|---|---|
| GL模式分支：`if(GLMODE) glRenderWorld(); else {…Canvas2D drawEnemy3…}`；GL模式不同时跑2D车体绘制 | `draw()` L11710–11723、L11721–11722 |
| GL世界更新：`glUpdateDecals→glUpdateWalls→glUpdateTanks→glUpdateBullets→glFxUpdate→shadow/reflect→HDR/Bloom/直渲` | `glRenderWorld()` L9708–9759（更新L9744–9748） |
| 每敌在GL建3D：`glBuildTank({hull:e.col,turret:e.col2,track:e.dark},ENEMY_LOOKS[e.type],e.size,e.type==='boss',true,e.type)`；`GL.tanks`按敌对象映射group，死亡/离场dispose | `glUpdateTanks()` L9277–9289；`glBuildTank` L8878起 |
| **已有rim**：`rimHull/rimTur` 合并子几何；enemy非boss rim色=车色往白lerp0.72，boss=`#7498b1`；`rimMat=glTankMat('rim',…)`无光照MeshBasic | L8981–8998、L9030–9033、L9049/L9056 |
| rim材质缓存：key=`kind|colorHex|enemy|isTurret`共享；`refs++`复用；同一look/颜色的敌车共用同一材质对象 | `glTankMat()` L8340–8350 |
| 其它已有可读层：受击白闪壳(专用flashMat/Mesh, additive, 仅受击)、BOSS装甲/trim/核心/环、底层暗描边2D、预警/护盾/血条等 | L9039–9044；L9076+；GL overlay L11592–11637、L11648–11691 |
| BOSS既有识别远强于普通heavy：宽肩冷钢装甲、冷钢镶边/罩甲、核心+环+阶段条/状态等；不宜首做 | L9076–9115及锈笔预审 |
| 非GL回退确有完整2D车体绘制：`drawEnemy3→drawTank3`、`drawTankLook`等；但这是整个2D视觉栈，不是GL可用缓存 | L3397、L4039–4043、L4791等 |

### 2.1 路径A‑GL：复用现有车体/亮条（只改渲染，无玩法/AI/RNG）

- **零新增draw/tris的仅有形态**：不新建Mesh、不新几何，只改现有材质/实例参数。但缓存`rimMat`是共享的（同色/同look敌车同材质），改它会影响所有用同材质的敌车，不能做到只heavy；即使给heavy缓存独立材质（新material对象，program可复用），它驱动的现有`rimHull/rimTur`是整组既有上缘亮条，不是“下缘/接触边界”局部层。将其调亮/调色等于改已有全轮廓亮条，有违“不做整圈高亮/不改识别色相”，也可能让heavy更亮更抢焦。
- **新增专用下缘/接触边Mesh**：可尝试复用既有MeshBasic/Standard缓存program与现有几何片段，避免新program/纹理；但每heavy至少新增1个渲染对象/子网格 → 每帧**新增常规call与tri**；若从hull切出下缘/裙板子几何还可能要新geometry或改缓存几何，均非零新增，必须另报Lead预算，不能称Δ0。若用材质深度/offset技巧则仍依赖几何与pass规则，未验证前不能当可行。
- 因此：**GL路径未发现满足锈笔最窄美术约束且零新增资源的成熟路线。** 可能存在“program复用但新增material实例+额外call/tri”的低量方案，待基线与预算都成立后才值得纸面展开，不自行推进。

### 2.2 路径A‑2D：Canvas2D overlay描边/接触阴影（不新增GL调用的候选，但非已批准）

- GL模式overlay每帧已做大量Canvas2D路径：敌车底圈暗描边、预警环、护盾、血条、BOSS充能循环等。可在`drawGLOverlay2D`里只读heavy投影位置/朝向/尺寸，画接地椭圆/下缘软带；**不需要新纹理/program/geometry，不增加GL calls/tris**。
- 但GL模式下没有真实敌车像素alpha/sprite；2D接触边界只能由既有投影公式近似车体下缘（或额外近似的几段弧/多边形）。倾斜、旋转、zoom、BOSS无关；若近似不准会像外加椭圆环/阴影贴片，与现有底圈暗描边/预警环竞争，误导为护盾/敌弹圈。**只接触阴影（中性暗，半透明地贴底）比整圈亮边更安全；亮砂/废墟暗印可能可读，暗炉/荒野深底加深阴影几乎无效甚至变黑脏；暗底提亮边则又可能接近整圈/发光。**
- 成本只可纸面估算：若每heavy用1–2条无blur的软边/渐变短线或一个扁椭圆填色，CPU路径构建近乎常量、内存无新增大缓冲。像素覆盖约每heavy百–千级px；10个heavy约万级px，占4.096MP画面远小于1%，理论填充量低。但Canvas2D渐变创建/状态切换/抗锯齿/与现有2D图元混合可能有固定开销；**无实测代码不得报毫秒数保证**。若用`shadowBlur`/OffscreenCanvas/离屏alpha掩膜，成本与内存会显著增加（2560×1600 RGBA全屏≈16.4MB/缓冲），不建议。
- q0：GLMODE可能q0仍GL（qlt0 GL）或gl0走非GL2D全栈；若仅GL overlay路线，q0也需决定关闭(仅v44.1等价)；gl0不该叠加，因为已有2D自有车体轮廓风格不同。切换不建资源、无泄漏；只读渲染、不耗RNG。
- **2D overlay增量不体现在WebGL calls/tris，不等于零成本**；若未来被批准，必须另设Canvas/总帧时间预算，不能以GL账冒充全零。

### 2.3 成本/资源可行性小结

| 路线 | 新program/texture | 新geometry | 新增常规GL call/tri | 仅heavy/接触边语义 | 风险判断 |
|---|---|---|---|---|---|
| 改现有共享rim材质 | 0 | 0 | 0 | 否（全敌共享+整组既有亮条） | 不可取，影响范围失控/非下缘 |
| heavy专用材质仅调现有rim | 0（同MeshBasic程序） | 0 | 0（同mesh重绘次数不变） | 否（整个existing rim亮条，非接触下缘） | 与锈“不是整圈高亮/只下缘接触”冲突；性能最省但美术不匹配 |
| 新专用下缘/接触边GL子mesh复用缓存程序 | 0（若同材质类） | 可能+1或复用片段；未证0 | **≥1 call、若干tri/每heavy** | 可精确贴3D几何 | 非零新增，需Lead另批v45预算；几何拆分/绘序需spike |
| Canvas2D overlay接触阴影/薄软下缘 | 0 | 0 | 0 GL；新增CPU光栅 | 可只heavy；近似对齐风险 | 可行候选但需测CPU/总帧；暗底需另策；无现成alpha缓存 |
| GL离屏轮廓/读回/掩膜 | 可能new program/FBO/texture | — | 新pass | 可精确 | 直接超出低风险/零新增，不建议 |

**阶段0判定：不能确认A存在同时满足“最窄仅heavy接触边界/噪声低”与“严格零新增所有资源/call/tri”的现成路线。** 只调已有rim可做到零draw但美术语义不符；2D overlay是可能零GL增量但非零CPU，需要新预算；新GL子mesh必有draw/tri增量。故不建议现在把“零新增预算spike”列为可批；先看基线是否真需要。

## 3. 基线可读性证据索引（已有，只读；未新开试验页）

| 证据 | 位置/哈希 | 对heavy/BOSS可读性的观察与局限 |
|---|---|---|
| v44.1受控五主题all_on全幅+100/200 | `reports/v441/integration/visual_pack_v1/`：`full/{furnace,sandstone,swamp,ruins,wilds}_all_on.png`及各crop100/200同名；manifest30,817B`AE47E179…11CB23C`；报告11,817B`D040E1B2…8B39B0`；raw199,996B`5F8657E8…ADD04` | 暗炉/亮砂/泥沼/废墟/荒野all_on：红heavy与黄fast本体、预警黑圈、白环/HUD清楚，未见damage/dash/tread/muzzle遮没heavy；锈审01据此给集成视觉PWS。**低活动受控单帧（dmg written2,dash7–24,tread12），不是密集自然长局/多Boss/24heavy压力。** |
| 暗炉/亮砂逐件only与all_off | 同pack `crop100/{theme}_{all_off,muzzle_only,damage_only,dash_only,tread_only,all_on}.png`等；roi_diff_stats22,229B`66272178…6B76A` | 低活动damage/dash/tread较淡且局部；muzzle暖光大范围但未遮红heavy/黄fast；tread在玩家后方暗印。**重敌在多层下的误读率没有测；不能由“作者觉得清楚”推断玩家一致。** |
| tread96压力附证 | `reports/v441/integration/stress_tread96/STRESS_TREAD96.md`6,957B`27BA44D1…9DC40C`；PNG等 | 目视白环/琥珀/HUD/水清楚、无糊块；仅tread压力，未触发muzzle/damage/dash；仍非自然重敌混战。 |
| 公开基线UI/运行范围 | `reports/v441/qa/rc_v441_package_independent.md`5,835B`5A5315D3…075B1F`（RC入口）；哨兵后续UI bounded报告`ui_regression_v441_bounded.md`4,157B（F2真实56/56，限制已列）；正式发布记录/证据见`reports/v441/release/RELEASE_RECORD_v44.1.0.md` | 证明现有交互/运行稳定，不提供重敌混淆率；不能替代可读性研究。 |
| 美术/集成审阅 | `docs/V441_INTEGRATION_ART_REVIEW_01.md`现行11,154B`19B7DDD1…7F2521`；此前各件审06/12/14/16 | 多轮目检反复确认红heavy/预警/HUD清楚；也强调低活动单帧damage/dash/tread有些非第一眼可命名、依赖ROI/单件签。**“某些FX第一眼弱”不等于“heavy轮廓难辨”**，不能偷换目标给heavy加边。 |

### 3.1 目前能说/不能说

- 能说：**现有制度下未记录任何“heavy被v44.1 FX遮到不可辨/误认成友军或拾取”的确定案例。** 五主题受控all_on红heavy轮廓与预警仍可读；tread96压力也无遮HUD/白环。若锈笔基线与后续压力仍判heavy清楚，应按预审**停A**。
- 不能说：五主题受控低活动=全场景没问题；也不能说heavy在自然密集heavy+24弹+Boss阶段混合下一定清楚。缺的是**真实密集自然波/多heavy同屏+BOSS关键阶段+muzzle/damage/dash/tread全活动**的基线图与指认测试。
- 因此本轮不把A宣称为“确认玩家痛点”；A只保留为待证伪候选。若继续approved阶段0基线采集，重点应是找“heavy本身轮廓哪里难辨”的实例，而不是先设计边。

## 4. refined最窄spike提案（仅纸面；**若证据成立且另获书面批准才可做**）

**S-HEAVY-CONTACT（最窄）**：只对普通`type==='heavy'`活化敌；只研究“接地边界/接触阴影局部加深（或暗底极薄低饱和中性亮边）”的一种；不是整圈、不是箭头。

- 首要验证形态：**仅接触阴影局部加深**（中性暗、极薄贴底、无发光、无方向），比亮边更不可能被误读护盾/预警。只有证明暗炉等暗底完全无效且确需，才纸面考虑极薄下缘中性明暗双边；仍不做闭环亮线。若2D近似不能贴合真实下缘就停。
- **先不做**：BOSS、fast、普通grunt、玩家、墙后透视、整圈闭环、外发光/Bloom/脉冲/闪烁/星芒、车体前向/炮管线/箭头/chevron；不改车体红/黄身份色、模型比例、轮廓、命中盒、AI/移动/碰撞/伤害/RNG；不盖核心/阶段条/血条/充能/狙击线/预警/白环/敌弹/HUD/拾取。
- 候选实现范围（仅后续经批spike一选）：仅Canvas2D overlay内加单个低成本接触暗印/短下缘软带，读`e.x/e.y/e.size/e.ang/e.type/e.spawn`只读；不加离屏纹理/alpha提取、不改3D几何/材质/pass。若GL路线必要则另纸面申请明确新增资源/call/tri预算，不在本refined提案授权内。
- **建议预算上限（待Lead批，不是已批/不是v45配额）**：新增GL calls=0、tri=0、program=0、texture=0、geometry=0；Canvas2D新增仅无blur的路径/渐变填充，纸面配额可提**总帧耗时平均增量≤0.10ms、单帧最大≤0.30ms（fixed同轮A/B，含多heavy最坏）**，超任一即停。内存新增≤0（不建离屏缓冲）。若无法实测达标则回退关闭零残留。任何不同数值须Lead书面批准，不能从v44.1 hard挪。
- q0/gl0：GL overlay路线q0/切档默认关闭或若相同overlay绘制须保证不新增常驻资源；gl0不启用，保持原2D车体；errors/GLerr0、旧回归/900抽样。
- **验收/美术/QA输入**：先交锈笔纸面确认“只heavy接触阴影/薄下缘”且不是标记；ON/OFF成对full2560×1600+100/200，五主题、暗/亮、多heavy密集+Boss不参与heavy效果；灰度/色弱、无频闪；内部盲评速度快准度/误读类型；性能同轮A/B；哨兵整件独立。若需新用户样本/统计方案由Lead另定。
- **时间盒**：基线证据整理/评审优先（无代码）；只有书面批spike后≤1工作日做单形态可逆小样，超时或需多形态反复调亮即停。
- **停止条件**：基线显示heavy已清楚/无确定误读；或需新增GL资源/call/tri却无预算；或2D近似对不齐/像外加环/被读作护盾预警；或任何主题脏黑/抢焦/遮HUD；或CPU/总帧超上限；或灰度/色盲/盲评无正向；或要扩大到BOSS/fast/全敌/方向箭头/外发光才能有效。任一触发即停A或维持原版，不继续美化。

## 5. 需要的下一步输入（决定是否继续A）

1. **锈笔纸面**：认可“先只heavy接触阴影/薄下缘”并明确暗底无效时是否允许亮边及最大感知强度；若基线清楚直接停A。已收到预审方向，待基线与本报告结论共审。
2. **哨兵**：审成本估算/盲评与性能门槛是否可独立验证；建议采样规模与误读分类；确认2D overlay新增光栅如何纳入预算。
3. **Lead**：是否仅再批“补密集自然基线截图/指认证据”（不含代码），或暂存A；不批任何spike/预算。若baseline证明痛点成立，再由锈/哨兵/Chief共审refined提案另报书面批准。
4. **当前完成项**：只读代码链/资源可行性/粗略CPU估算/既有证据索引；无spike、无tmp试验页、无候选、无预算占用、发布资产/根/旧证据只读。
