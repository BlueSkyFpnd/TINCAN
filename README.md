# TINCAN · 铁罐

> 正交俯视坦克 Roguelite：改装一辆坦克，清波、选卡、打要塞，尽量活得久。  
> 当前发布版本：**v47.2.0（2026-12-30）** · 单人、离线可玩、单文件 HTML 游戏 · **简体中文 / English**

TINCAN 是一个以“装一辆自己的坦克、在随机波次里活下去”为核心的俯视坦克 Roguelite。游戏包含五种主题、五类波型、每 10 波一次的要塞 BOSS（二阶段）、三档难度、五选一升级卡、8 槽改装车间、自动存档与 2D 回退。**v47.2.0 新增：手柄支持（Gamepad API 标准映射）、键盘按键重绑定（9 个动作可改键）、色弱配色（红绿色弱 / 蓝黄色弱两套敌方危险主色）、减少闪屏（全屏白闪 / 泥沼雷光洗屏 / 8 处预警亮芯闪烁），并包含 v47.1.1 BOSS 手感可见性校准（荒原头狼首轮扑击提前、泥沼潜鳄首轮下潜落地、二阶段转场不再吞签名计时）。** v47.1.0 带来的 5/5 主题专属 BOSS（荒原头狼、泥沼潜鳄、沙暴旋涡补齐）、精英悬赏（事件 P1）、军械库二期 6 件（共 11 件 / 295 徽章）、主题 BOSS TTK 平衡校准继续保留；v47.0.0 的波间事件（补给箱、祭坛）、Heat 1–10 进阶难度、钢铁徽章与军械库、成就 11 个，v46 系列的每日挑战、中英双语界面（设置内即时切换）、战绩、长帧性能修复与换波整备优化同样保留。

## 立即游玩

- **在线试玩（GitHub Pages）**：<https://blueskyfpnd.github.io/TINCAN/>（根 `index.html`，支持中文 / English）。
- **itch.io 页面**：<https://cest.itch.io/tincan>（可免费下载 TINCAN-v47.2.0.zip，并可在页内直接试玩 HTML5 版）。
- **下载正式包**：`dist/TINCAN-v47.2.0.zip`（字节数与 SHA-256 见 [docs/project/RELEASE_RECORD_v47.2.0.md](docs/project/RELEASE_RECORD_v47.2.0.md) 与 GitHub Release `v47.2.0`）。解压后打开 `index.html`（或 `index.v47.2.0.html`）即可。
- **仓库内直接打开**：`index.v47.2.0.html`（与 `index.html` 相同字节；**989,736 字节**，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`）。
- **本地 HTTP 服务（推荐，支持 PWA/离线缓存）**：

```powershell
python -m http.server 8080
# 然后访问 http://127.0.0.1:8080/index.html
```

- **旧版本入口**（保留回退）：`index.v47.1.0.html`（968,929 字节，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`）、`index.v47.0.0.html`（935,186 字节，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`）、`index.v46.1.0.html`（846,193 字节，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`）与 `index.v44.1.0.html`（790,615 字节，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`）；对应 `dist/TINCAN-v47.1.0.zip`、`dist/TINCAN-v47.0.0.zip`、`dist/TINCAN-v46.1.0.zip`、`dist/TINCAN-v44.1.0.zip` 亦保留（[docs/ROLLBACK_v47.2.0.md](docs/ROLLBACK_v47.2.0.md)）。

![TINCAN 标题界面（English）](docs/screenshots/title-en.png)

## 语言 / Language

- **设置 → Language** 一行可切换 **中文 / English**，立即生效并记住选择（`localStorage['tincan.lang']`，默认中文）。
- 标题、设置、改装车间、升级卡、整备/结算、每日挑战、成就、战绩、提示与 BOSS 横幅等全部界面文案已中英双语；`<html lang>` 与 `document.title` 同步。
- 调试/截图可用 `?lang=en` 或 `?lang=zh` 仅覆盖当前加载语言（不写盘）。

## 操作

| 操作 | 按键 |
|---|---|
| 移动 | `W A S D` 或方向键（可在 设置 → 按键设置 改绑；手柄：左摇杆 + D-pad） |
| 瞄准 / 开火 | 鼠标瞄准，按住左键（手柄：右摇杆瞄准，RT / RB 开火） |
| 冲刺（短暂无敌、可穿弹幕） | `Shift` / 鼠标右键（手柄 A） |
| 切换视角（俯视 ↔ 等距） | `V`（手柄 Back / Select） |
| 暂停 / 设置 | `P` / `Esc`（手柄 Start） |
| 扫描线滤镜 | `C` |
| 全屏 | `F` |
| 色弱配色 / 减少闪屏 / 按键设置 | 设置面板第 7、8、19 行（立即生效并存 `tincan.opt`） |
| 切换语言 | 设置 → Language（中文 / English） |

- **手柄（v47.2.0，Gamepad API 标准映射）**：左摇杆 + D-pad 移动（死区 0.2，与 WASD 同向含 yaw 变换）、右摇杆瞄准（松手回落鼠标）、RT 或 RB 开火、A 冲刺、Start 暂停 / 恢复、Back / Select 切视角。标题界面 D-pad 左 / 右选起始波、A 开始。覆盖局内 + 标题；选卡 / 整备 / 车间 / 面板等菜单仍需鼠标 / 触屏 / 键盘（卡牌无手柄选卡）。无实体手柄实测（仅 `simPad` 注入 + 标准映射代码路径）。
- **键盘按键重绑定（v47.2.0）**：设置面板末行「按键设置」→ 子面板 9 个动作（上 / 下 / 左 / 右移动、开火、冲刺、切换视角、扫描线、全屏；默认 `W/S/A/D`、`Space`、`ShiftLeft`、`KeyV`、`KeyC`、`KeyF`）；点动作 → 按新键；`Esc` 取消；冲突自动交换；可恢复默认；存 `tincan.opt` 的 `keys`。固定不可改：暂停 `P` / `Esc`、确认 `Space` / `Enter`；固定别名：方向键 = 移动、`ShiftRight` = 冲刺、鼠标左键 = 开火。新手引导文案仍写 WASD / Shift（改键后不动态更新）。
- **色弱配色 / 减少闪屏（v47.2.0）**：设置 →「色弱配色」三态 关 / 红绿色弱（`enemyAlert` → `#FF4DA6` 品红）/ 蓝黄色弱（→ `#FF2E63` 玫瑰红），只重映射敌方危险主色，2D 与 GL 即时生效；「减少闪屏」开关让全屏白闪与泥沼雷光洗屏不再绘制、telegraph / 预警亮芯 8 处 sin 闪烁改常量（0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5），游戏状态不变。屏幕震动与扫描线仍是独立设置。

触屏横屏：左半屏拖动移动、左半屏双击冲刺；右半屏拖动瞄准开火；双指旋转/倾斜/缩放视角。详见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)（末尾「v47.2.0 新增」小节含手柄映射表、改键规则与色弱 / 减闪开关位置）。

## v47.2.0 更新内容（在 v47.1.0 基础上）

| 类别 | 内容 |
|---|---|
| **v47.1.1 BOSS 手感可见性** | 荒野头狼 `lungeFirst 3.5→2.0`（首轮扑击提前）；泥沼潜鳄 `subFirst 5.0→1.2`、`subDur 1.15→0.90`、`subDur2 0.95→0.75`、`hpMul 1.00→0.86`（首轮下潜在二阶段之前落地，下潜真实出现）；`v47BossPhase2Init` 转场不再重置签名计时：`sigCd = min(剩余冷却, P2 间隔)`（ruins `sig2Cd` 同理），`e.tele=null` 打断语义不变。TTK 复跑（Heat 0，3 难度 × 5 BOSS 波）**15 行全在 ±15%**（forge +8.0、ruins −10.0、wilds −14.9/−14.5/−14.5、mire +13.3/+8.1/+6.2、sand 0.0；max 14.9%）；bot mire 下潜占比 **8.06% / 7.44% / 6.05%**（v47.1.0：0% / 0% / 6.37%），bot mire −1.5/−2.1/+0.4%、wilds +11.9/+8.5/+13.6%。平衡仍为估算模型 + 自动机，非人类实战。 |
| **手柄支持** | Gamepad API 标准映射（取第一个 connected 手柄）：左摇杆 + D-pad 移动（死区 0.2，与 WASD 同向含 yaw 变换）、右摇杆瞄准（幅值 >0.3，松手回落鼠标）、RT 或 RB 开火、A 冲刺、Start 暂停 / 恢复、Back / Select 切视角（同 V）；标题界面 D-pad 左 / 右选起始波、A 开始。边沿触发一次；`getGamepads` 缺失 / 抛错 / 无 pad 安全返回空状态；无手柄时零行为变化。覆盖局内 + 标题，菜单与选卡仍需鼠标 / 触屏 / 键盘。无实体手柄实测（仅 `simPad` 注入 + 标准映射代码路径）。 |
| **键盘按键重绑定** | 设置面板末行「按键设置」→ 子面板 9 个动作：上 / 下 / 左 / 右移动（默认 `W/S/A/D`）、开火（`Space`）、冲刺（`ShiftLeft`）、切换视角（`KeyV`）、扫描线（`KeyC`）、全屏（`KeyF`）。点击动作 → 按下新键；`Esc` 取消；冲突自动交换；恢复默认；返回。固定不可改：暂停 `P` / `Esc`、确认 `Space` / `Enter`；固定别名：方向键 = 移动、`ShiftRight` = 冲刺、鼠标左键 = 开火。存 `tincan.opt` 的 `keys`（旧档缺省 = 默认）；新手引导文案仍写 WASD / Shift（不随改键动态更新）。 |
| **色弱配色** | 新设置「色弱配色」三态：关 / 红绿色弱（`enemyAlert` → `#FF4DA6` 品红）/ 蓝黄色弱（→ `#FF2E63` 玫瑰红）；只重映射敌方危险主色 `enemyAlert`（不重画主题 / 地图 / UI 整体；`14-flow-field` 的 `#ff9ed0` 过载环等未覆盖）。2D 与 GL 即时生效（`glApplyAlertColors` 刷新 `GL.be` 材质色与 `FX.cEnemy` 火焰色，不重建 GL）；存 `OPT.cb`（off / rg / by）。 |
| **减少闪屏** | 新设置「减少闪屏」开关（默认关）：全屏白闪与泥沼主题雷光洗屏不再绘制（游戏状态不变）；telegraph / 预警亮芯 8 处 sin 闪烁改为常量（0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5）；存 `OPT.reduceFlash`。屏幕震动 `OPT.shake` 与扫描线 `OPT.crt` 仍是独立设置；其它低频脉冲与局部瞬时反馈未纳入。 |
| **设置面板 19 行** | 由 16 行增至 19 行（顺序：音效音量、音乐音量、屏幕震动、扫描线滤镜、显示摇杆、瞄准辅助、**色弱配色**、**减少闪屏**、界面大小、镜头缩放、色调、主题色强度、视角倾斜、视角旋转、性能档位、3D 渲染、难度、语言、**按键设置**）；面板高度上限 520→600、行高自适应（非 compact 最小 18、compact 最小 13）；1280×720 / 960×630 / 780×690 / 960×600 / 640×360 下不溢出、可点，中英标签齐全（640×360 行高约 15.4px 偏密，不重叠、已测）。 |
| **兼容性** | 无新增存储键；`tincan.run` 仍 `v:2`；旧 `tincan.opt` 缺 `keys/cb/reduceFlash` → 默认（默认键位、`cb='off'`、`reduceFlash=false`），不改键位 / 无手柄 / 默认关时行为与 v47.1.0 一致（integration 1.3–1.5 对 v46.0.0 基线逐字节确定性签名通过）；PWA 缓存名 `tincan-v47.2.0`（旧缓存 activate 时清）；回退 v47.1.0 见 [docs/ROLLBACK_v47.2.0.md](docs/ROLLBACK_v47.2.0.md)。 |

完整说明见 [docs/RELEASE_NOTES_v47.2.0.md](docs/RELEASE_NOTES_v47.2.0.md) 与 [docs/CHANGELOG_v47.2.0.md](docs/CHANGELOG_v47.2.0.md)；已知限制见 [docs/KNOWN_LIMITATIONS_v47.2.0.md](docs/KNOWN_LIMITATIONS_v47.2.0.md)。

## v47.1.0 更新内容（历史）

| 类别 | 内容 |
|---|---|
| **5/5 主题 BOSS** | 补齐荒野·**荒原头狼** Prairie Alpha（第 30、80、130… 波：绕圈游斗 + 红色通道预警后直线扑击 + 唤群跟班上限 4）、泥沼·**泥沼潜鳄** Mire Lurker（第 40、90、140… 波：下潜不可选中 / 不可见 → 地面白环收完后从出水点冒出发射）、砂岩·**沙暴旋涡** Sirocco Vortex（第 50、100、150… 波：双联旋臂螺旋扫射，实时旋转扇区预警，每轮 6 发、间隔 0.28s，P1 3 轮 step 0.42 / P2 5 轮 step 0.36）。熔炉·熔渣暴君与废墟·残垣炮垒回归（ruins 重甲系数见下行）。 |
| **精英悬赏（事件 P1）** | 事件池约 30% 权重（原降级逻辑移除）；面板两选项「接单（押 150 分；`score<150` 禁用）/ 不接」。接单后下一波（8+5k 波，永不落 BOSS 波）多来 1 台护盾精英重装（heavy + shield + elite，HP×1.6、得分×2）；击杀 **+350 分**（返还 150 + 奖励 200）+ **下波多抽 1 张卡**（`bonusPicks+1`），横幅「悬赏达成」；未击杀清波 → 「悬赏失败」、押金不退；超时（`waveT>80`）/ 卡关（`stall≥3`）强制清场先置 failed 不算击杀；普通模式跳波 `jumpTo` 清空悬赏押金不退；`retryWave` 重开同波重新压入精英；每日无跳波芯片。 |
| **军械库二期 6 件** | 5 → **11 件、总价 295 徽章**（MVP 5 件不变）：`hull_shade` 车体·掠影 35（条件：已拥有炉心；生命−1 · 移速+18% · 冲刺冷却−25%）、`gadget_twin` 附件·双联炮座 35（条件：Heat 已解锁；弹丸+1 · 射速−10%）、`armor_ember` 装甲·余烬镀层 30（生命+1 · 受伤无敌+0.3s · 受击反弹 1）、`card_scav` 以战养战 30（每 5 次击杀回复 1 生命，上限 4 级）、`card_phase` 相位校准 25（受伤无敌+0.8s · 暴击+10%，上限 3 级）、`hull_prism` 车体·棱镜 45（条件 `h3_boss10`：Heat≥3 击败第 10 波 BOSS；生命+1 · 移速−4% · 受伤后无敌+0.5s）。购买新卡后卡池 18→22，下次开局 / 每日种子序列会变（预期）。 |
| **TTK 平衡校准** | Heat 0 × 3 难度 × BOSS 波 10/20/30/40/50，估算模型 + demo 自动机（非人类实战）；已应用 `wilds.hpMul 0.90→0.85`、`ruins.armorFront 0.65→0.70`、`ruins.armorRear 1.25→1.10`——**v47.1 校准后残垣炮垒 P1 正面受伤 70%、背面受伤 110%**，P2 全 1.0 不变；forge / mire / sand 不调。 |
| **兼容性** | 无新增存储键，`tincan.run` 仍 `v:2`；v47.0.0 旧档照常读取（旧档无新字段 = 默认巨像 / 悬赏空 / 未拥有新件）；回退旧版时 `scav` / `phase` 卡被过滤（少一张不崩）；PWA 缓存名 `tincan-v47.1.0`（旧缓存 activate 时清）。 |

完整说明见 [docs/RELEASE_NOTES_v47.1.0.md](docs/RELEASE_NOTES_v47.1.0.md) 与 [docs/CHANGELOG_v47.1.0.md](docs/CHANGELOG_v47.1.0.md)。

## v47.0.0 更新内容（历史）

> 以下为 v47.0.0 当时的更新内容（保留作历史）。其中「其余 3 主题仍为巨像」「精英悬赏未实装」「军械库仅 5 件」「数值未做 TTK 校准」已在 v47.1.0 补齐；数值以 v47.1.0 小节为准（如废墟重甲 v47.0.0 为 ×0.65 / ×1.25，v47.1.0 校准后为 ×0.70 / ×1.10）。

| 类别 | 内容 |
|---|---|
| **主题专属 BOSS（首批 2 个）** | **熔炉·熔渣暴君**（第 10、60、110… 波）：9 发宽慢扇面、炉口喷发地面区（白环收缩后爆炸并射出环弹，P1 3 落点 / P2 3 落点，爆后 6 / 8 发）、二阶段环形与扇面交替、侧舱点射。**废墟·残垣炮垒**（第 20、70、120… 波）：正面重甲 ×0.65 / 背面 ×1.25（P2 装甲剥落）、绕后打核心、重炮线 P1 2 条 / P2 3 条、落石地面区（P1 3 / P2 4 个）、keepRange 走位。当时其余 3 主题（Wilds / Mire / Sandstone）仍为现行要塞巨像（回退）。 |
| **波间事件** | 第 7 波起每 5 波一次（10 的倍数不触发），纯哈希确定性、不耗主随机流、读档不重摇；内嵌整备界面。**补给箱**：抢修 +2 HP（满血 +100 分）/ 整备强化（下一波移速 +12%、射速 +10%、无敌 +0.4s，仅生效一波）/ 拆解换分 +200。**祭坛（简化版）**：血祭 `maxhp−1`（下限 2 禁用）/ 财祭扣 `clamp(floor(score×0.12),150,500)`（分不足禁用）/ 离开；血 / 财均给额外 1 次常规五选一。当时精英悬赏（P1）与精工三选一（P2）未实装。 |
| **Heat 进阶难度 1–10** | 任意基础难度非每日局击败第 30 波要塞 BOSS 解锁（旧战绩 wave≥31 回溯）；H1–H10 累计词缀（敌弹 / 敌移速 / 精英保底 / 敌血 / 选卡收缩 / 预警缩减 / 取消回血 / BOSS 阈值 / 护盾重装护卫 / 要塞随从 0.60→0.80，完整表见玩法文档）；每日挑战固定 Heat 0；Heat≥1 最高分写 `tincan.asc.best[h]`，`tincan.best` 语义不变；标题 HEAT 选择器 + HUD / 结算 / 战绩展示；战绩难度列如「困难 · H7」。 |
| **钢铁徽章 / 军械库（MVP）** | 钢铁徽章：一次性来源（成就、BOSS 20/30、到达 30/50 波、Heat 相关成就等）+ 每日首局 +5。军械库并入成就面板 tab（成就 / 军械库），当时 5 件合计 95 徽章：涂装·锈金 10、涂装·极光 10、玻璃大炮 20（伤害 +2 · 生命上限 −1，上限 3 级）、车体·炉心 25（生命 +2 · 移速 −10% · 余温：每波开始生命为 1 时回 1 点）、磁轨加速 30（弹速 +35% · 穿透 +1 · 射速 −10%，上限 3 级）；不锁任何现有 69 部件 / 18 升级线 / 10 配色。 |
| **成就 9 → 11** | 新增 `asc_first` 初燃（Heat≥1 击败任意要塞 BOSS）、`asc_melt` 熔毁行者（Heat 10 击败第 20 波要塞 BOSS）。 |
| **存档兼容** | 新键 `tincan.asc`、`tincan.meta`；`tincan.run.S` 追加可选字段 `runSeed / evt / pickMode / buff / bounty / bonusPicks / heat` 与顶层 `bossZones`（≤6 条）；旧档缺省安全，v46.1.0 读新档忽略未知字段。 |

v47.0.0 完整说明见 [docs/RELEASE_NOTES_v47.0.0.md](docs/RELEASE_NOTES_v47.0.0.md) 与 [docs/CHANGELOG_v47.0.0.md](docs/CHANGELOG_v47.0.0.md)。

## v46.1.0 更新内容（历史）

| 类别 | 内容 |
|---|---|
| **每日挑战加固** | 每日局禁用暂停菜单跳波与整备界面波次芯片；"不复活"标记（`usedRevive`）随普通续玩档持久化；`tincan.daily.hist` 保留最近 7 天每日记录（跨日归档，不再直接丢失）；每日结算新增「复制成绩 / Copy Result」按钮（剪贴板+兜底）与「近 7 日最佳 / 7-Day Best」副标题。 |
| **性能 P1/P2** | 主题静态底与细节贴图按主题缓存、`glBuildDeco` 平方距离优化、`glUpdateWalls` 签名脏检查、deco 几何缓存等：换波整备阶段单次最大帧 **367–381ms → 56–64ms**（3 轮 between 总 149/192/232ms），avgFps **236**、p99.9 **33–37ms**，画面与 v46.0.0 等价（整帧差与基线自拍噪声同级；10/11 波逐字节相等，1 波 1 像素 ±1 LSB）。 |

## v46.0.0 新增内容（历史；成就数现为 11）

| 功能 | 说明 |
|---|---|
| **每日挑战** | 标题「每日挑战」按钮：以本地日期 `YYYYMMDD` 为种子，固定普通难度、从第 1 波开始（当天每次相同随机流）。`tincan.daily` 记录今日最佳/次数/最近分数，跨日重置；结算页显示今日最佳并可重开。**不污染普通最高分 `tincan.best` 与续玩档 `tincan.run`**。 |
| **成就（v46.0.0 时为 9 个，v47.0.0 起为 11 个）** | 首战告捷、铁壁新兵、十波老兵、要塞克星、百人斩、火力全开、改装大师、每日一练、二十连捷；v47 追加初燃、熔毁行者。解锁时左上轻量提示；标题「成就」面板查看 n/11 与解锁时间。存于 `tincan.ach`。 |
| **战绩** | 标题「战绩」面板查看最近 10 局（日期、模式、波次、分数、击杀、难度）。存于 `tincan.history`；同一局续玩后再次结束原地更新、不重复。 |
| **中英双语** | 全站可见文本 364 条可译文案 + 运行时语言切换；英文版面适配（`cnFit` 无溢出，修复设置面板/教程/车库/提示条等 6 项版面问题）。 |
| **性能 P0 修复** | 碎砖不再触发整图地面重烘焙与 O(n²) 装饰重排：60s 实测 p99.9 141.7–237.5ms → **41.7ms**，avgFps 183.6–206.8 → **228.4**。换波整备阶段的主题重建（约 260–383ms）已由 v46.1.0 的 P1/P2 优化降到 56–64ms。 |

更多截图见 [docs/screenshots/](docs/screenshots/)（标题中文/English、每日挑战、结算、成就、战绩、设置、车库、升级卡、BOSS、教程）。性能摘要：[docs/perf/PERF_SUMMARY_v47.2.0.md](docs/perf/PERF_SUMMARY_v47.2.0.md)（v47.2.0）、[docs/perf/PERF_SUMMARY_v47.1.0.md](docs/perf/PERF_SUMMARY_v47.1.0.md)（v47.1.0）、[docs/perf/PERF_SUMMARY_v47.0.0.md](docs/perf/PERF_SUMMARY_v47.0.0.md)（v47.0.0）、[docs/perf/PERF_REPORT_v46.md](docs/perf/PERF_REPORT_v46.md)（v46 剖析）；itch.io 文案包见 [docs/ITCH_PAGE.md](docs/ITCH_PAGE.md)，英文完整 README 见 [README.en.md](README.en.md)。

## v44.1.0 内容（继承）

在 v44.0.1 稳态 3D 底、BOSS、地标与引导基础上，并入四件 FX stretch：

| 项 | 说明 | 固定件 SHA-256（前 12 位） |
|---|---|---|
| muzzle v1 | 玩家炮口短促暖桃热芯；带既有 muzzleSmoke 暖光/2D 事件 | `3B00E81357C4` |
| damage_smoke v1art2b | heavy/BOSS 受损短羽烟，只受真实 HP 下降驱动 | `F422EE2924A7` |
| dash_tail v1 | fast 敌兵高速移动时的冷灰蓝短尘线（只在玩家基础 trail 已绘制时附加） | `FA565971C845` |
| tread v1e | 仅玩家坦克在可通行地面上留下的低对比暖灰褐双轨压纹 | `65D841202EB2` |

主要特性：
- 五主题轮换（荒野、熔炉、泥沼、废墟、砂岩）、五类普通波型、每 10 波要塞 BOSS（二阶段过载）；v47.0 起熔炉与废墟的 BOSS 为专属变体，**v47.1 起 5 个主题 BOSS 均为专属变体**。
- 简单/普通/困难三档（v47 起可叠加 Heat 1–10）；低/中/高画质三档；默认 WebGL 3D，失败时回退 Canvas2D。
- 五选一升级卡、锁定卡牌、改装车间、备用坦克复活、自动存档 `tincan.run` 与旧档兼容。
- 桌面键盘鼠标与横屏触屏操作；PWA 离线缓存。

> 更完整的玩法说明见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)；版本说明：[v47.2.0](docs/RELEASE_NOTES_v47.2.0.md)、[v47.1.0](docs/RELEASE_NOTES_v47.1.0.md)、[v47.0.0](docs/RELEASE_NOTES_v47.0.0.md)、[v46.1.0](docs/RELEASE_NOTES_v46.1.0.md)、[v44.1.0](docs/RELEASE_NOTES_v44.1.0.md)；变更记录：[CHANGELOG_v47.2.0.md](docs/CHANGELOG_v47.2.0.md)、[CHANGELOG_v47.1.0.md](docs/CHANGELOG_v47.1.0.md)、[CHANGELOG_v47.0.0.md](docs/CHANGELOG_v47.0.0.md)、[CHANGELOG_v46.1.0.md](docs/CHANGELOG_v46.1.0.md)。

## 仓库结构

```text
index.v47.2.0.html / index.html   可直接运行的 v47.2.0 正式入口（中/英）
index.v47.1.0.html                上一版入口（保留回退）
index.v47.0.0.html                更早版本入口（保留回退）
index.v46.1.0.html                更早版本入口（保留回退）
index.v44.1.0.html                更早版本入口（保留回退）
src/                              模块化源码（E 路线）：template.html + manifest.json + snapshot.json + js/ 56 个有序模块
tools/build.mjs                   src/ → 单文件 index.html 构建器（--check / --out / --list / --no-syntax）
tools/build.test.mjs              构建快照/一致性自检（node --test，T1–T5）
manifest.json / sw.js / icons/    PWA 清单（v47.2.0）、Service Worker（缓存 tincan-v47.2.0）、图标
vendor/                           本地 Three.js 与许可证
dist/TINCAN-v47.2.0.zip           正式发布包（v47.2.0；字节数与 SHA-256 见 Release 与 docs/project/RELEASE_RECORD_v47.2.0.md）
dist/TINCAN-v47.1.0.zip           上一版发布包（回退用）
dist/TINCAN-v47.0.0.zip           更早版本发布包（回退用）
dist/TINCAN-v46.1.0.zip           更早版本发布包（回退用）
dist/TINCAN-v44.1.0.zip           更早版本发布包（回退用）
docs/                             发布文档、玩法说明、限制与回退、性能报告、截图
  RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK（v47.2.0、v47.1.0、v47.0.0、v46.1.0 与 v44.1.0）
  GAMEPLAY_zh.md                  玩法说明（含 v47.2 新内容：手柄 / 按键重绑定 / 色弱配色 / 减少闪屏 / v47.1.1 BOSS 可见性）
  perf/PERF_SUMMARY_v47.2.0.md    v47.2.0 60s live 性能复测摘要
  perf/PERF_SUMMARY_v47.1.0.md    v47.1.0 60s live 性能复测摘要
  perf/PERF_REPORT_v46.md         60s live 性能尖峰剖析与修复验证
  screenshots/                    中英界面截图
  ITCH_PAGE.md                    itch.io 页面文案与发布记录（已上线 https://cest.itch.io/tincan）
  ENGINEERING_zh.md               工程结构、构建校验、模块地图与开发约定（E 路线）
  project/                        发布记录、路线图、历史 QA/审阅
  qa/                             历史 QA 摘要（v44.1.0）
README.en.md                      English README
LICENSE                           MIT License
source/                           最终关闭的 FX 固定件与集成构建输入（只读参考）
tools/                            构建、集成与 QA 工具（含 ci-smoke.mjs 无头冒烟）
reports/v441/release/             包内 EVIDENCE 摘要
.github/workflows/smoke.yml       GitHub Actions 无头冒烟
```

## 源码结构与构建（E 路线）

v47.0.0 的内联脚本（933,624 B / 14,761 行）已从 `index.html` 拆出为 `src/` 下的 56 个有序片段模块（`src/js/00-core.js … 55-main-loop.js`）+ 整页骨架 `src/template.html` + 模块清单 `src/manifest.json`。`tools/build.mjs` 按 manifest 顺序拼接片段、替换模板中的唯一标记 `@@TINCAN_SCRIPT_INNER@@`，产出仍是**单文件** `index.html`，且与拆分前的发布文件逐字节一致（纯结构重构，行为/数值/文案零变化）。这样多路并行时可以各改各的模块文件，不必对同一份 14.7k 行内联脚本反复做 3-way merge。v47.2.0 未增删模块，脚本经 `src/` 构建后为 988,174 B（scriptBytes）。

```powershell
cd github-publish
node tools/build.mjs                    # 重建 index.html 并刷新 src/snapshot.json
node tools/build.mjs --check            # 校验 index.html == src 构建结果（逐字节）
node tools/build.mjs --list             # 打印 56 个模块的职责与字节
node tools/build.mjs --out=tmp/x.html   # 写到指定路径（不覆盖 index.html，不写 snapshot）
node --test tools/build.test.mjs        # T1–T5 构建快照/一致性自检
```

- **改代码改 `src/`，不要手改 `index.html`**（它只是构建产物，`--check` 与 CI 会拦截不一致）；提交时把 `src/` 与重建出的 `index.html` 一起提交。
- 新增模块要登记到 `src/manifest.json`（序号连续递增；推荐追加到末尾）；模块首行必须落在顶层边界、模块内不得出现 `</script` 字面量、文件以 LF 结尾。
- 版本 bump：`src/template.html` 的 `<title>` 与 `src/js/00-core.js` 的 `VER` 同改后 rebuild（`snapshot.json` 自动更新）；另需同步 `src/manifest.json` 的 `version` 与 `tools/build.test.mjs` 中 T4 的版本期望值，其余发布常量（根 `manifest.json`、`sw.js`、`tools/ci-smoke.mjs`）照旧。
- 模块地图（56 行表）、「常见改动 → 去哪改」、失败排查与完整约定见 [docs/ENGINEERING_zh.md](docs/ENGINEERING_zh.md)。

## 验证与哈希

- **正式入口** `index.html` = `index.v47.2.0.html`：**989,736 字节**，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`（56 个 src 模块，scriptBytes 988,174；`VER='v47.2.0'`、`<title>TINCAN · 铁罐 v47.2.0</title>`）。
- **正式包** `dist/TINCAN-v47.2.0.zip`：字节数与 SHA-256 见 [docs/project/RELEASE_RECORD_v47.2.0.md](docs/project/RELEASE_RECORD_v47.2.0.md) 与 GitHub Release `v47.2.0`；上一版 `dist/TINCAN-v47.1.0.zip`（1,050,528 字节 / `F87AB21E…4483`）保留。
- 自动化测试（v47.2.0，对最终候选 `989,736 B / FB69B8D5…D157`）：`node tools/build.mjs --check` PASS、`node --test tools/build.test.mjs` **5/5**；仓库根 `node tools/ci-smoke.mjs` **13/13**；一键回归 `v48/v472/eng/verify-v472.mjs` **ALL PASS** —— 每日挑战 QA **87/87**、双语 i18n QA **132/132**、CI 冒烟 **13/13**；特性 / 集成 QA **486/486**（pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99、联合回归 64/64、extra 26/26），**真实产品缺陷 0**（失败项均为测试脚本过期假设 / 夹具，已适配并记录）。
- TTK（Heat 0，3 难度 × 5 BOSS 波，估算模型 + demo 自动机，**非人类实战**）：15 行全在 ±15% 内（max 14.9%；forge +8.0、ruins −10.0、wilds −14.9/−14.5/−14.5、mire +13.3/+8.1/+6.2、sand 0.0）；bot mire 下潜占比 8.06% / 7.44% / 6.05%（v47.1.0：0% / 0% / 6.37%）。
- 性能（60s live，2560×1600，Chrome 159，RTX 4060 Laptop D3D11，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，空载复测）：avgFps **236.01**、p99.9 **37.6ms**、max **166.6ms**（单帧回调外停顿，work 3.2ms）、frames **14,222**、wave 6、pageErrors **0**；v47.1.0 基线 235.95 / 37.4ms / 175.1ms / 0 → 持平。首跑 125.78 / 70.9ms / 333.4ms 属环境争用（用户 Chrome 窗口 / 其它活动），空载复测恢复，如实记录。详见 [docs/perf/PERF_SUMMARY_v47.2.0.md](docs/perf/PERF_SUMMARY_v47.2.0.md)。
- GitHub Actions 无头冒烟：`tools/ci-smoke.mjs`（校验 index.html 哈希/大小、标题含版本、无异常、进入 play、wave=1、GL 与 rAF）；`.github/workflows/smoke.yml` 在 push main 时运行。
- **源码/构建一致性（E 路线）**：CI 在无头冒烟之前先跑 `node tools/build.mjs --check` 与 `node --test tools/build.test.mjs`（T1–T5：index.html 与 src 构建逐字节一致、构建确定性、manifest↔src/js 对应、snapshot 无漂移、拼装脚本语法），即 CI 现在同时校验 `src/` ↔ `index.html` 一致性；v47.2.0 重建产物 989,736 B / `FB69B8D5…D157`（56 模块，scriptBytes 988,174）。
- CI 锚点常量随本版更新为 `EXPECTED_VERSION='v47.2.0'`、`EXPECTED_INDEX_SHA256=FB69B8D5…D157`、`EXPECTED_INDEX_BYTES=989736`。

### 已知残余（如实披露）

- **v47.2 范围边界**：手柄仅覆盖局内 + 标题（选卡 / 整备 / 车间 / 面板等菜单仍需鼠标 / 触屏 / 键盘，卡牌无手柄选卡），**无实体手柄实测**（仅 `simPad` 注入 + 标准映射代码路径），热插拔靠每帧轮询自然发现；暂停 P / Esc 与确认 Space / Enter 固定不可改，方向键 / `ShiftRight` / 鼠标左键为固定别名；新手引导文案仍写 WASD / Shift（改键后不动态更新）；色弱仅重映射 `enemyAlert` 一族（不重画主题 / 地图 / UI 整体；如 `14-flow-field` 的 `#ff9ed0` 过载环未覆盖）；减少闪屏覆盖全屏白闪、泥沼雷光洗屏、telegraph / 亮芯 8 处 sin 振荡（常量 0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5），其它低频脉冲与局部瞬时反馈未逐一改造；设置 19 行在 640×360 等小横屏行高约 15.4px 偏密（不重叠、可点、已测）；wilds 对 greedy 极端构筑（约 2.3 战斗秒）仍可能来不及扑击（观察项），mire Easy 模型偏差 +13.3% 偏上沿，平衡仍为估算模型 + 自动机非人类实战；音乐扩展、每日挑战 2.0 未做；移动端 / 低端机未测，60s 性能未覆盖第 10 波起 BOSS 战逐帧（本次到 wave 6）。
- **v47.2 验证说明**：特性 / 集成 QA 全部失败项均为测试脚本过期假设（qa_daily T7 暂停布局与 v46 基线逐字节相等、qa_i18n A7 / A7b 写死 16 行、版本 token 等）或测试夹具问题，非产品缺陷；qa_daily T7 已改为「整备 btn/chips 与基线一致 + 暂停动作 id / jump 键集不变」（设置 16→19 行属设计变化）；新英文文案经自动化 QA，整体仍未经英语母语审校。旧 harness（`v48/v471` 及更早）对 v47.2 的 16 行设置与无手柄 / 无 cb 断言已过期，以 `v48/v472` 为准。
- 公开仓库内回归测试仍只有 `tools/build.test.mjs` + CI `ci-smoke`（特性 QA harness 在本机工作区）。
- 性能（v46.1 起延续）：换波整备仍有单次 56–64ms 的暂停（本次 longFrames50 中 58.4–62.7ms 的 5 帧为同类）；v46.1 增加约 23.5MB CPU 画布/纹理缓存，loadMs 约 +0.2–0.3s；本次 longtasks 7、heap max 29.52MB。
- 每日挑战为纯本地记录（无排行榜/云同步）；`tincan.daily.hist` 保留最近 7 天；每日局不写续玩档、刷新重开；每日固定 Heat 0。
- 继承 v47.1.0 / v47.0.0 / v46.1.0 / v44.1.0 的未闭合项（精英悬赏无持久悬赏环、新底盘 / 附件 3D 无专属贴饰、新 BOSS 色值未经美术签字、FX 已知 WARN 如 muzzle 首用余量约 0.4ms / tread 冷启一次性约 +562.8ms 等、36run / 长局 / 显存未闭合项）：完整清单见 [docs/KNOWN_LIMITATIONS_v47.2.0.md](docs/KNOWN_LIMITATIONS_v47.2.0.md)、[docs/KNOWN_LIMITATIONS_v47.1.0.md](docs/KNOWN_LIMITATIONS_v47.1.0.md) 与 [docs/KNOWN_LIMITATIONS_v47.0.0.md](docs/KNOWN_LIMITATIONS_v47.0.0.md)。

## License / 许可证

- 本项目以 [MIT License](LICENSE) 开源：可自由使用、复制、修改、合并、发布、分发、再许可和/或销售，须在副本中保留版权声明与许可声明；软件按“现状”提供，不附带任何明示或暗示的担保。
- `vendor/three.min.js` 适用 [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)（MIT）。

## English quick start

See [README.en.md](README.en.md) for the full English README. **Play online**: <https://blueskyfpnd.github.io/TINCAN/> — switch language via **Settings → Language** (中文 / English). Download `dist/TINCAN-v47.2.0.zip`, extract it and open `index.html`, or serve the repository over HTTP and open `index.html`. Controls: `WASD` move, hold left mouse to fire, `Shift`/right-click dash, `V` toggle view, `P`/`Esc` pause, `F` fullscreen, `C` scanlines — or rebind 9 actions in **Settings → Controls**; gamepad: left stick / D-pad move, right stick aim, RT / RB fire, A dash, Start pause, Back view. Settings also add **Colour-blind Palette** and **Reduce Flashing**. Latest release: **v47.2.0** (2026-12-30). License: MIT.
