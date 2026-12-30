# KNOWN LIMITATIONS / 已知限制 v47.2.0

> 发布版本：**v47.2.0 · 2026-12-30**。入口 `index.html` = `index.v47.2.0.html`（989,736 字节，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`）。
> 本文件只列 v47.2.0 的相对变化、范围外未做项与验证边界；v47.1.0 及更早的完整披露见 `docs/KNOWN_LIMITATIONS_v47.1.0.md`（并由其引用 `docs/KNOWN_LIMITATIONS_v47.0.0.md` / `v46.1.0` / `v46.0.0` / `v44.1.0`）。
> v47.1.0 留下的四项未做（手柄支持、按键重绑定、色弱配色、减少闪屏）**已在本版闭合**；v47.1.0 的 mire 首轮下潜被二阶段转场吞掉、wilds 扑击很少落地两项也由 v47.1.1 补丁处理（残留见 §六）。本版未做项与边界见各节。

## 一、手柄支持（Gamepad API 标准映射）

- **覆盖范围**：仅局内 + 标题界面。卡牌选择 / 整备 / 车间 / 成就 / 战绩 / 设置 / 按键子面板等菜单仍需鼠标 / 触屏 / 键盘；**卡牌无手柄选卡**（`27-card-draft.js` 没有按索引选中高亮的现成绘制，硬加隐藏光标会无视觉反馈，本轮未做）。手柄在 cards 模式仍可用 Start 暂停；B 键边沿已记录但无动作。
- **无实体手柄实测**：仅以 `simPad` 注入 + 标准映射代码路径验证（无头 Chrome 的 `navigator.getGamepads` 真实返回空路径）；未做硬件实测、未调手感（无震动、无死区外曲线、无按住连发；开火按住持续由 `P.cd` 原逻辑控制）。不同浏览器 / 手柄在 standard mapping 之外的表现不在覆盖范围。
- **热插拔**：未监听 `gamepadconnected` / `gamepaddisconnected` 事件，靠每帧 `pollGamepad()` 轮询 `getGamepads()` 自然发现新 pad；`blur` 时 `padReset()` 清空。浏览器要求页面先有用户手势才暴露手柄，插着无反应时先在页面按任意键。
- **映射细节**：左摇杆 + D-pad 求和后 clamp 到长度 1（死区 0.20、重标定 0..1）；右摇杆 `mag>0.30` 有效（`amag=(mag-0.30)/0.70`），松手即回落鼠标 / 触屏瞄准，不改 `mouse/mw/stick`；RT（7，value>0.5 或 pressed）/ RB（5）开火；A 冲刺（方向取当前摇杆 / 键位向量，幅值 <0.25 时沿用原「朝车头」兜底）；Start 同 P / Esc；Back 同 V；标题 D-pad 左右改 `S.sel`、A 开始。
- **安全**：`getGamepads` 缺失 / 抛错 / 无 connected pad / 缺 `axes` / `buttons` 字段 → 返回空状态，不抛错；无手柄时不写输入状态、不消耗随机数（确定性测试与基线逐字节一致）。

## 二、键盘按键重绑定（`OPT.keys`）

- **固定不可改**：暂停 `P` / `Esc`、确认 `Space` / `Enter`。
- **固定别名恒存**：方向键 = 移动、`ShiftRight` = 冲刺、鼠标左键（及触屏右半屏）= 开火。改绑 `fire` 后 `Space` 不再开火，但标题 `Space` / `Enter` 确认与暂停 `P` / `Esc` 固定；改绑 `dash` 后 `ShiftLeft` 不再冲刺但 `ShiftRight` 始终可用；改绑 `view` 后 `KeyV` 不再切视角。标题左右 = 绑定键（默认 A / D，可改）+ 方向键固定。
- **新手引导 / 标题 / 教程的固定提示文案仍写 WASD / Shift / V / P 等默认键名**，不随改键动态更新（`34-qa-hooks.js` / `37-tutorial.js` / `01-i18n.js` 的固定文案）；仅设置行与按键子面板显示当前绑定。
- **子面板**：9 动作 + 「恢复默认」「返回」；替代式整面板（不透明覆盖设置行），未做行内滚动；冲突自动交换；`Esc` 取消捕获；捕获期间与子面板打开期间其它键不触发游戏动作；未捕获时 `Esc` / `KeyP` 只关闭子面板。
- **读档校验**：旧档无 `keys` → 全默认；非法 / 未知键丢弃补默认；`keys` 非对象 → 全默认；坏 JSON 不崩。键码长度上限 40，仅接受非空字符串。
- `?auto=1` 的 demo 自动机不受键位影响；改键不会重置 `tincan.run`。

## 三、色弱配色（`OPT.cb`：off / rg / by）

- **只重映射敌方危险主色 `enemyAlert` 一族**，**不重画主题 / 地图 / UI 整体配色**：rg（红绿色弱）→ `#FF4DA6` 品红；by（蓝黄色弱）→ `#FF2E63` 玫瑰红；off → 各画风原值。
- **未覆盖项**：`enemyCore` / `alertHot` 保持原值（敌弹白芯仍是白色）；`ART.tok.danger`（受击屏幕边缘 3px 细线）、`14-flow-field` 的 `#ff9ed0` 过载环、`21-pseudo3d-draw` BOSS 核心装饰环、rubble / emerge 区内部砖尘 / 苔白内圈、标题流光、UI 色表、敌车车体色（`PAL` / `col2`，不经 `enemyAlert`）均保持原样。
- **已随 token / helper 变化**：BOSS 预警线 / 通道 / 旋臂 / 蓄力环 / 地面区描边、悬赏入场环、2D 回退狙击线 / 蓄力环、出生预警环、GL 叠加层预警环 / 狙击线 / BOSS 环、2D 敌弹弹体与拖尾、BOSS 预警 15% 红底与加色辉光。
- **GL 即时生效**经 `glApplyAlertColors()`（刷新 `GL.be` 材质色与 `FX.cEnemy` 火焰色，以及 `GL.bf` / `cEnergy` / `cCore`；不重建 GL）；若未来新增缓存 `enemyAlert` 的 GL 材质需同步加入该函数。三画风通用（同一 `ART.tok` 机制，off 还原各自 base），逐像素取值实测以 forge 为主。
- **验证边界**：色板经色觉模拟矩阵论证（Machado 2009 严重度 1.0、Lab CIE76 ΔE），**未做真实色弱用户可用性测试**；仅验证 forge 的像素 / 取值，gilded / steel 走同一机制并测了循环与还原零错误。

## 四、减少闪屏（`OPT.reduceFlash`，默认关）

- **已覆盖**：全屏白闪（`flashA` 叠层不绘制，状态照常）、泥沼主题雷光的全屏洗屏不绘制（就地闪电折线保留）、telegraph / 预警亮芯 8 处 sin 振荡改为常量（0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5）。
- **未逐一改造的其它低频脉冲 / 小面积装饰**：pick-up 脉冲、能量盾呼吸、BOSS 核心环 / 涡轮尾焰 / 反应堆 / 护盾（`21-pseudo3d-draw.js`）、无敌脉冲环（`23-extrude3d.js`）、准星、教程引导脉冲、GL 叠加层无敌环、GL 地标 / 附件 4–16 rad/s 呼吸（`44-gl-landmarks.js`）、水面 / 瓦片相位动画、天气、标题流光。
- **局部瞬时反馈未纳入**：受击车体白闪、枪口闪光、粒子爆炸等属 gameplay 反馈。
- 屏幕震动 `OPT.shake` 与扫描线 `OPT.crt` 仍是独立设置，不受 reduceFlash 影响；开启减闪不改变游戏状态、伤害与时序。

## 五、设置面板 19 行

- 顺序：音效音量、音乐音量、屏幕震动、扫描线滤镜、显示摇杆、瞄准辅助、**色弱配色**、**减少闪屏**、界面大小、镜头缩放、色调、主题色强度、视角倾斜、视角旋转、性能档位、3D 渲染、难度、语言、**按键设置**。
- 面板高度上限 `520 → 600`、行高自适应（非 compact 最小 18、compact 最小 13）；1280×720 / 960×630 / 780×690 / 960×600 / 640×360 五视口全部行在面板内、不重叠、可点，中英标签齐全（含按键子面板）。
- **640×360 等小横屏行高约 15.4px、文字偏密**（不重叠、可点、已测）；更大字号（`OPT.ui=1.4`）在极小窗可能拥挤 —— 属已知取舍。手动把窗口拉到比 640×360 更小的视口未纳入 5 视口实测。

## 六、v47.1.1 BOSS 手感可见性补丁与平衡

- **改动（`src/js/03-boss-variants.js`）**：`wilds.lungeFirst 3.5 → 2.0`；`mire.subFirst 5.0 → 1.2`、`subDur 1.15 → 0.90`、`subDur2 0.95 → 0.75`、`hpMul 1.00 → 0.86`；`v47BossPhase2Init` 转场 `sigCd = min(剩余冷却, P2 间隔)`（ruins `sig2Cd` 同理），`e.tele=null` 打断语义不变。
- **效果**：mire 首轮下潜在 P2 之前落地；二阶段转场不吞已累计的签名计时；荒原头狼首轮扑击提前。TTK 复跑（Heat 0，3 难度 × 5 BOSS 波，greedy 中位）：**15 行全在 ±15%**（forge +8.0、ruins −10.0、wilds −14.9 / −14.5 / −14.5、mire +13.3 / +8.1 / +6.2、sand 0.0）；随机构筑 15 行在带；bot：mire 下潜占比 **8.06% / 7.44% / 6.05%**（v47.1.0 为 0% / 0% / 6.37%），bot mire −1.5 / −2.1 / +0.4%、wilds +11.9 / +8.5 / +13.6%；模型里 mire 有效 HP 17,576 / 18,631 / 17,928 vs HP 13,339 / 14,821 / 14,524。
- **被否的中间调参**：`hpMul 0.88 + subFirst 2.5`（greedy 中位在机制前击杀 BOSS，有效 HP≈HP）→ 否；`subFirst 1.2 + hpMul 0.80`（bot Easy −18.4% 超下限）→ 否；最终 `subFirst 1.2 + subDur 0.90 / 0.75 + hpMul 0.86`。
- **残留观察项 1**：**wilds 在 greedy 极端构筑（约 2.3–2.5 战斗秒）下仍可能来不及扑击** —— 该构筑 BOSS 在过载转场（`phasePause=1.15s` 期间仍可受击）结束前排空血量，模型 `有效HP ≈ HP`；随机构筑（TTK 5.9–6.4s）、bot 与真人（远慢于满输出理论构筑）会吃到扑击。若要连极端构筑也保证，需把 `lungeFirst` 压到 <1.1s 或让转场不取消进行中的 lane 预警（本轮未做）。
- **残留观察项 2**：**mire Easy 模型偏差 +13.3% 偏上沿**（bot −1.5%，随机 −0.9%）；若后续实测反馈偏慢，优先 `subDur` 或 `hpMul` 微调，`subFirst 1.2` 保持（它是可见性的关键）。
- **平衡仍为估算模型 + 自动机，非人类实战**；Heat > 0 的 TTK 未覆盖（仅 Heat 0）；`TTK_REPORT.md` 自动生成的内嵌叙述为旧文（以 `V4711_NOTE.md` 为准）。
- 其余 v47.1.0 边界（`ruins.armorFront 0.70` / `armorRear 1.10`、`forge.hpMul 1.08`、`wilds.hpMul 0.85`、`sand.hpMul 1.00`、`sigCd` / `sigFirst` 未动等）不变。

## 七、存档与兼容

- **无新增存储键**；`tincan.opt` 追加 `keys` / `cb` / `reduceFlash` 三个可选字段（旧档缺省 = 默认键位、`cb='off'`、`reduceFlash=false`）；`tincan.run` 仍 `v:2`；其他存档键与格式全部不变。
- **旧档**：旧 `tincan.opt` 照常读取；不改键位、无手柄、默认关时行为与 v47.1.0 一致（integration 1.3–1.5 对 v46.0.0 基线逐字节确定性签名通过；access 线默认路径对 `bd77167` 基线逐字节一致）。
- **回退到 v47.1.0**：v47.1.0 读档只取自己认识的字段，`keys` / `cb` / `reduceFlash` 被忽略（不崩）；键位恢复默认（WASD / Space / ShiftLeft / V / C / F）、色弱与减闪回到关、手柄不被识别；若在 v47.1.0 期间保存过设置（`saveOpt` 整包写回 OPT），这三项会从 `tincan.opt` 中消失，再次升级到 v47.2.0 后需重新设置一次。详见 `docs/ROLLBACK_v47.2.0.md`。
- 成就仍为 11 个；每日挑战规则、Heat 1–10、波间事件、军械库 11 件、5 个主题 BOSS 机制与波次均未变。

## 八、验证边界

- `node tools/build.mjs --check` PASS；`node --test tools/build.test.mjs` **5/5**；仓库根 `node tools/ci-smoke.mjs` **13/13**。
- `v48/v472/eng/verify-v472.mjs` 对最终候选：**ALL PASS** —— qa_daily **87/87**、qa_i18n **132/132**、ci-smoke **13/13**（139.6s）。
- 特性 / 集成 QA 合计 **486 项全 PASS**（98 + 47 + 94 + 58 + 99 + 64 + 26，对最终候选 `989,736 B / FB69B8D5…D157`，日志 `v48/v472/logs-r1/`）：pad **98/98**、access **47/47**、boss3 **94/94**、elite **58/58**、armory2 **99/99**、integration **64/64**、extra **26/26**。
- **真实产品缺陷 0**：全部失败项均为测试脚本过期假设并已适配 —— qa_daily T7 由「暂停布局与 v46 基线逐字节相等」改为「整备 btn/chips 与基线一致 + 暂停动作 id / jump 键集不变」（设置 16→19 行属设计变化）；qa_i18n A7 / A7b 由 16 行更新为 19 行并补新 EN 标签；pad / access 两套为 ROOT 路径与版本断言适配；tests-pad / tests-access 的 worktree 期报告写的是 17 / 18 行中间态，以最终 19 行为准。
- **性能复测范围**：60s live、2560×1600、GL、Chrome 159.0.8154.113 headless、RTX 4060 Laptop D3D11、24 核 / 32 GB、`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`、seed 43。**空载复测**：avgFps **236.01** / p99.9 **37.6ms** / max **166.6ms** / frames 14,222 / wave 6 / kills 29 / pageErrors **0**（v47.1.0：235.95 / 37.4 / 175.1 / 14,175 / wave 7 / 0 → 持平）。**首跑**：125.78 / 70.9 / 333.4 / frames 7,561 / longtasks 14，属环境争用（同时存在用户 Chrome 窗口 / 其它活动），空载复测恢复；两次均 `pageErrors 0`。原始记录 `v48/v472/perf/raw/v47.2-release-r1.*`（首跑）与 `v47.2-release-b-r1.*`（复测）。
- **性能未覆盖**：未跑到第 10 波起 BOSS 战逐帧（本次到 wave 6）；移动端与低端设备未测；长局（>7 波、多 BOSS）未全量复测；2D 回退性能未复测；`between` 单帧与 Heat 纯逻辑沿用 v47.0.0 / v47.1.0 数据；未单独量化手柄轮询对 live 帧率的影响（实测 `pollGamepad()` ≈0.0018ms/次、无手柄时 `getGamepads()` ≈0.0014ms/次）。
- **英文界面**经自动化 QA（qa_i18n 132/132；pad / access 的 EN 面板、子面板、捕获态 fillText 采样无汉字残留），整体仍未经英语母语审校。
- **公开仓库回归测试仍只有 `tools/build.test.mjs` + CI `ci-smoke`**（特性 QA harness 在本机工作区 `v48/v472`）。
- **旧 harness 过期**：`v48/v471` 及更早对「设置 16 行」「无手柄 / 无 cb / 无 reduceFlash」的断言已过期，以 `v48/v472`（`qa-merged/*`、`tests-pad/REPORT.md`、`tests-access/REPORT.md`）为准确认口径。

## 九、继承自 v47.1.0 及更早（未在本版重测 / 未闭合）与未做项

- **未做（留待后续）**：音乐扩展、每日挑战 2.0（每日排行榜 / 云同步等）；**v48 设计稿**（每日 2.0、周常词缀、Boss Rush、无尽、主题 6 霜港、后端周榜）为纸面规划，未写一行实现代码（4 份文档见 `v48/design/`，需用户拍板 Top3）。
- **继承自 v47.1.0 且本版未改**：每日挑战为纯本地记录（`tincan.daily` + `tincan.daily.hist` 最近 7 天，无排行榜 / 云同步）；每日局不写 `tincan.run`、刷新重开；每日固定 Heat 0；精英悬赏只有生成瞬间的警报色入场环 + 既有护盾表现，无持久悬赏环；新底盘 / 附件 3D 无专属贴饰（2D 有贴饰）；新 BOSS 色值取自设计稿未经美术签字；剪贴板权限兜底（复制成绩）行为不变。
- **性能继承项**：换波整备仍存在单次 56–64ms 的暂停（v46.1 数据；本次 longFrames50 中 58.4–62.7ms 的 5 帧为同类）；`play` 早期一次性长帧（本次 max 166.6ms 为回调外停顿，work 3.2ms）；首屏 `loadMs` +0.2–0.3s、约 23.5MB CPU 画布 / 纹理缓存（v46.1 数据）；本次 heap max 29.52 MB、longtasks 7。
- 继承 v44.1.0 的 FX WARN（muzzle 首用余量约 0.4ms、tread 冷启一次性约 +562.8ms、damage / dash 视觉边界）与未闭合的 36run / 长局 / 显存等项；本版未对其做回归性复测。
- 以上各条的完整披露见 `docs/KNOWN_LIMITATIONS_v47.1.0.md` → `docs/KNOWN_LIMITATIONS_v47.0.0.md` → `docs/KNOWN_LIMITATIONS_v46.1.0.md` 及其引用的 v46.0.0 / v44.1.0 文档。
