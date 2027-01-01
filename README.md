# TINCAN · 铁罐

> 正交俯视坦克 Roguelite：改装一辆坦克，清波、选卡、打要塞，尽量活得久。  
> 当前版本：**v49.0.0（2027-01-01，发布候选 local-ready；未 push / 未发布）** · 单人、离线可玩、单文件 HTML 游戏 · **简体中文 / English**

TINCAN 是一个以“装一辆自己的坦克、在随机波次里活下去”为核心的俯视坦克 Roguelite。游戏包含五种主题、五类波型、每 10 波一次的要塞 BOSS（二阶段）、三档难度、五选一升级卡、8 槽改装车间、自动存档与 2D 回退。**v49.0.0 新增（内容/玩法包，发布候选 local-ready）：进化/合成**（22 条升级线中取 16 条组成 8 条配方——弹幕风暴 / 相位壁垒 / 钢铁堡垒 / 磁轨炮 / 弹射风暴 / 掠食者 / 霰射核心 / 冰霜核心；两条源线都达到配方等级时，选卡后自动触发：一次性效果 + 两条源线满级封存 + toast「进化！{名}」+ 选卡屏「已进化 ✦ …」一行）；**自定义挑战码 UGC**（新码制 `TINCAN-C-<seed7>-<meta3>-<chk4>` 编码 种子 + 1–3 条词缀 + 难度，输入即开**同码同局**；模式面板挑战码浮层加高，新增**本周精选 3 档**（每周一轮换）与**随机挑战**；唯一新存档键 `tincan.custom` 记**本码最佳**；结算屏「再战本码 / 复制成绩 / 返回标题」+ 分享文本 + 成绩卡 `mode='custom'`；手柄结算焦点 `reset / copy / home / card`；不写续玩档 / 战绩 / 总最佳 / 徽章，不改既有 22 卡与全部玩法数值）。**v48.1.0 新增（体验收口包）：手柄全菜单焦点（标题 / 模式面板 / 成就面板 / 选卡 / 整备 / 暂停与设置 / 结算 / 改装车间；D-pad 或左摇杆移动、A 确认、B 返回）；成绩分享卡（结算屏右上角「成绩卡」chip，一键保存 1200×630 PNG，六种结算态，中英双语）；模式面板底部解锁进度与玩法一句话、首次进标题的一次性引导 toast；Boss Rush / 无尽深潜 / 周常词缀平衡测量（只量未改数值）；仓库内 QA（`tools/qa/qa-daily2.mjs` 112 条、`qa-modes.mjs` 122 条）、`package.json` 与 `CONTRIBUTING.md`。不改玩法数值、不加新内容。** v48.0.0 的每日挑战 2.0（挑战码 `TINCAN-YYYYMMDD-XXXX` 可回放最近 7 天、每日词缀、连续天数 3/7/14 天徽章与本周 3 天周目标、7 日曲线、成就面板第三 tab「每日」、新分享模板）；模式公共层（11 条词缀 `V48_MODS`、标题「模式」chip 与模式面板、固定快捷键 `M`）；周常挑战（每周两词缀、固定普通难度 + Heat 0、周常首通徽章 +10）；Boss Rush（5 关连战、计时评级 S/A/B/C、`ALL CLEAR`）；无尽模式（200 波封顶、50 波后深潜、33 档本地最佳）；空降波型 `drop`（仅周常词缀 `drop_ops` 触发），以及 v47.2.0 的手柄、按键重绑定、色弱配色、减少闪屏、设置 19 行，v47.1.0 的 5/5 主题专属 BOSS、精英悬赏、军械库二期 6 件（共 11 件 / 295 徽章），v47.0.0 的波间事件、Heat 1–10、钢铁徽章与军械库、成就 11 个，v46 系列的每日挑战、中英双语界面、战绩、性能修复全部保留。

## 立即游玩

- **在线试玩（GitHub Pages）**：<https://blueskyfpnd.github.io/TINCAN/>（根 `index.html`，支持中文 / English；**线上当前仍为 v48.1.0**——v49.0.0 为发布候选 local-ready，用户确认「发布」后才更新 Pages / Release / itch，线上数据**待回填**）。
- **itch.io 页面**：<https://cest.itch.io/tincan>（当前线上：可免费下载 `TINCAN-v48.1.0.zip`，并可在页内直接试玩 v48.1.0 HTML5 版；Devlog：<https://cest.itch.io/tincan/devlog/1950436/tincan-v4810-is-out-full-gamepad-menus-shareable-score-cards-and-unlock-progress>。v49.0.0 的两包 / 页面描述 v8 / 安装说明 / Devlog 均**待回填**，见 [docs/ITCH_PAGE.md](docs/ITCH_PAGE.md) §22）。
- **下载正式包**：当前正式包仍为 **v48.1.0**：`dist/TINCAN-v48.1.0.zip` —— **1,215,716 字节**，SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`（GitHub Release `v48.1.0` 资产同字节；记录见 [docs/project/RELEASE_RECORD_v48.1.0.md](docs/project/RELEASE_RECORD_v48.1.0.md)）。解压后打开 `index.html`（或 `index.v48.1.0.html`）即可。**v49.0.0 发布包** `dist/TINCAN-v49.0.0.zip`、`index.v49.0.0.html`、Release `v49.0.0`、itch `tincan-html5-v49.0.0.zip`：**待回填**（尚未创建 / 未发布）。更早的 `dist/TINCAN-v48.0.0.zip`（1,167,399 字节 / `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`）保留供回退。
- **仓库内直接打开**：`index.html`（当前 **v49.0.0 发布候选**；**1,163,215 字节**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`；63 个 src 模块；发布时另存 `index.v49.0.0.html` 入口副本 —— **待回填**）。上一正式版入口 `index.v48.1.0.html`（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`）保留回退。
- **本地 HTTP 服务（推荐，支持 PWA/离线缓存）**：

```powershell
python -m http.server 8080
# 然后访问 http://127.0.0.1:8080/index.html
```

- **旧版本入口**（保留回退）：`index.v48.1.0.html`（1,128,095 字节，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB5…508C`）、`index.v48.0.0.html`（1,076,294 字节，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`）、`index.v47.2.0.html`（989,736 字节，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`）、`index.v47.1.0.html`（968,929 字节，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`）、`index.v47.0.0.html`（935,186 字节，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`）、`index.v46.1.0.html`（846,193 字节，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`）与 `index.v44.1.0.html`（790,615 字节，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`）；对应 `dist/TINCAN-v48.0.0.zip`、`dist/TINCAN-v47.2.0.zip`、`dist/TINCAN-v47.1.0.zip`、`dist/TINCAN-v47.0.0.zip`、`dist/TINCAN-v46.1.0.zip`、`dist/TINCAN-v44.1.0.zip` 亦保留（回退到 v48.1.0 见 [docs/ROLLBACK_v49.0.0.md](docs/ROLLBACK_v49.0.0.md)；更早见 [docs/ROLLBACK_v48.1.0.md](docs/ROLLBACK_v48.1.0.md)）。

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
| 模式面板（每日挑战 / 周常挑战 / Boss Rush / 无尽 / 输入挑战码…） | 标题左下「**模式**」chip，或固定快捷键 **`M`**（标题界面；`Esc` 关闭；不进按键重绑定） |
| 色弱配色 / 减少闪屏 / 按键设置 | 设置面板第 7、8、19 行（立即生效并存 `tincan.opt`） |
| 切换语言 | 设置 → Language（中文 / English） |

- **手柄（Gamepad API 标准映射；局内自 v47.2.0，菜单自 v48.1.0）**：局内——左摇杆 + D-pad 移动（死区 0.2，与 WASD 同向含 yaw 变换）、右摇杆瞄准（松手回落鼠标）、RT 或 RB 开火、A 冲刺、Start 暂停 / 恢复、Back / Select 切视角。**菜单（v48.1.0）**——标题 / 模式面板 / 成就·军械库·战绩面板 / 选卡 / 整备 / 暂停与设置 / 结算 / 改装车间全部有焦点环：D-pad 四向或左摇杆（阈值 0.55，约 250 ms 后每约 130 ms 连发）移动焦点，**A 确认**（选卡、锁定、换一批、点按钮、调设置、保存成绩卡……），**B 返回 / 关闭**，Back 在模式 / 成就面板当关闭、其余仍是切视角，Start 沿用旧语义；底部提示「A 选择 · B 返回 · 方向键移动」。标题默认焦点「选择起点」（左右改起点、A 开局，与 v47.2 一致）。**不覆盖**：教程 / 引导遮罩、按键设置子面板（改键）、挑战码 HTML 输入浮层（仍需键盘 / 触屏）。无实体手柄实测（仅 `simPad` 注入 + 标准映射代码路径）。
- **键盘按键重绑定（v47.2.0）**：设置面板末行「按键设置」→ 子面板 9 个动作（上 / 下 / 左 / 右移动、开火、冲刺、切换视角、扫描线、全屏；默认 `W/S/A/D`、`Space`、`ShiftLeft`、`KeyV`、`KeyC`、`KeyF`）；点动作 → 按新键；`Esc` 取消；冲突自动交换；可恢复默认；存 `tincan.opt` 的 `keys`。固定不可改：暂停 `P` / `Esc`、确认 `Space` / `Enter`；固定别名：方向键 = 移动、`ShiftRight` = 冲刺、鼠标左键 = 开火。新手引导文案仍写 WASD / Shift（改键后不动态更新）。
- **色弱配色 / 减少闪屏（v47.2.0）**：设置 →「色弱配色」三态 关 / 红绿色弱（`enemyAlert` → `#FF4DA6` 品红）/ 蓝黄色弱（→ `#FF2E63` 玫瑰红），只重映射敌方危险主色，2D 与 GL 即时生效；「减少闪屏」开关让全屏白闪与泥沼雷光洗屏不再绘制、telegraph / 预警亮芯 8 处 sin 闪烁改常量（0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5），游戏状态不变。屏幕震动与扫描线仍是独立设置。
- **模式（v48.0.0）**：标题左下「模式」chip 或 `M` 打开模式面板 5 行——每日挑战 / 周常挑战 WEEK {ISO}（解锁 `daily_done`）/ Boss Rush（解锁 `boss_first`）/ 无尽模式（解锁 `wave_20`）/ 输入挑战码…。未解锁点击只 toast 条件原文、不启动。成就面板（标题「成就」）新增第三 tab「每日」：今日挑战码 + 复制、今日词缀卡、今日最佳 / 次数 / 连续 / 本周 x/3 天、7 日曲线、该日回放最佳、「输入挑战码…」按钮。**v48.1.0 起手柄可操作模式面板与成就面板三 tab（含每日 tab 的复制 / 输入挑战码按钮）**；仅挑战码输入浮层仍需键盘 / 触屏。模式面板底部新增解锁进度（只列未解锁项）与玩法一句话；首次进标题约 0.6 s 后弹一次引导 toast（写 `tincan.guide`）。

触屏横屏：左半屏拖动移动、左半屏双击冲刺；右半屏拖动瞄准开火；双指旋转/倾斜/缩放视角。详见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)（末尾「**v49.0.0 新增：进化/合成与自定义挑战码**」小节含 8 条进化配方表、触发 / 封存规则、挑战码格式与手抄容忍、本周精选 3 档、随机挑战、本码最佳、浮层 / 结算 / 手柄 / 成绩卡与 FAQ；其前为 v48.1.0 手柄全菜单操作、成绩分享卡、解锁进度与首用引导、平衡说明，以及 v48.0.0 模式入口 / 挑战码 / 周常 / Boss Rush / 无尽 / 11 条词缀表，和 v47.2.0 手柄 / 改键 / 色弱 / 减闪）。

## v49.0.0 更新内容（发布候选 local-ready；在 v48.1.0 基础上）

> 状态：本地 `main` 已含 v49.0.0 候选（候选内容基线 `f160f03`，未 push）；**用户确认「发布」后**才执行 Release / Pages / itch，线上数据**待回填**。候选入口 `index.html` 1,163,215 字节 / `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`，**63 模块**，scriptBytes 1,161,653（18,923 行）。完整说明见 [docs/RELEASE_NOTES_v49.0.0.md](docs/RELEASE_NOTES_v49.0.0.md) 与 [docs/CHANGELOG_v49.0.0.md](docs/CHANGELOG_v49.0.0.md)。

| 类别 | 内容 |
|---|---|
| **进化/合成（C 线）** | `src/js/60-v49-evolve.js`（147 行 / 8,132 B）：`V49_EVOS` 8 条配方（顺序即判定顺序）——`barrage` 弹幕风暴（束流 Lv4 + 穿甲弹 Lv3 → 弹丸 +2 · 穿透 +2 · 散射 ×0.5 · 弹速 +15%）、`phasewall` 相位壁垒（相位护盾 Lv3 + 相位校准 Lv2 → 无敌 +1.2 s · 暴击 +10% · 每波回复 +1）、`fortress` 钢铁堡垒（附加装甲 Lv4 + 战地维修 Lv3 → 上限 +3 并回满 · 每波回复 +1 · 无敌 +0.6 s）、`railgun` 磁轨炮（长管炮 Lv5 + 磁轨加速 Lv2 → 弹速 ×1.25 · 穿透 +2 · 伤害 +2）、`ricostorm` 弹射风暴（跳弹 Lv4 + 弹射强化 Lv2 → 反弹 +3 · 弹射强化生效 · 弹丸 +1）、`apex` 掠食者（掠夺 Lv3 + 以战养战 Lv2 → 每 2 击杀回复 1 · 冲击波 +1 · 备用坦克 +1）、`scattercore` 霰射核心（双联装 Lv5 + 枪口爆破 Lv3 → 弹丸 +2 · 枪口爆破 +1 · 间隔 ×0.90 · 散射 ×0.75）、`cryocore` 冰霜核心（减速弹 Lv1 + 冲击波 Lv3 → 冲击波 +2 · 伤害 +1 · 暴击 +10% · 减速弹生效）。触发：`clickCard()` 选卡结算后 `v49EvoCheck()` 自动判定 → `f(); clampStats()` → 两条源线 `taken = max` **满级封存**（不再进抽卡池、从 pins 移除）→ `S.evos.push(id)` → toast「进化！{名}」→ 金色 ring（不写 `flashA`）；幂等、每局每条一次；含军械库卡（`phase / rail / scav`）的配方仅持有该卡时可达成。HUD：选卡屏标题下多一行「已进化 ✦ {名} · {名}」。存档：`tincan.run.S.evos`（旧档缺省 `[]`，恢复时清洗）。**不改 22 张卡定义与既有数值**；未触发时普通 Heat 0 与 v48.1.0 逐位一致（integration 1.3–1.5 === v46.0.0 基线）。EN `Barrage Storm / Phase Bulwark / Iron Citadel / Railgun / Ricochet Storm / Apex Predator / Scatter Core / Cryo Core`。 |
| **自定义挑战码 UGC（A 线）** | `src/js/61-v49-custom.js`（421 行 / 17,898 B）：码制 `TINCAN-C-<seed7>-<meta3>-<chk4>`（25 字符；Crockford Base32；seed 32-bit 非 0 按 little-endian 5-bit 组；meta 15 bit = diff 2 bit \| 词缀位图 11 bit << 2；chk4 = `FNV-1a32('TINCAN-CUSTOM\|'+payload)` 低 20 bit；归一化沿用 `v48NormCode`：小写 / 空格 / 横线 / 省略 `TINCAN` 前缀 / `O→0`、`I·L→1`）。编码种子 + 1–3 条词缀（`V49C_MOD_IDS` = `V48_MODS` 键序 11 条）+ 难度 0/1/2（简单 / 普通 / 困难）；`v49cParse` 拒因 `format / checksum / seed / diff / mods` 附中英错误文案。**同码同局**：`v49cStart(spec)` → `v48StartAlt('custom', {seed,mods,diff,code})`（`S.kind='custom'`、`OPT.diff=码内难度`、`S.heat=0`、`S.runSeed=seed`、`S.mods`、`S.customCode`、`grndSeed(runSeed)`、第 1 波）；不写 `tincan.run`、不写 `tincan.history`、不动 `tincan.best`、不发徽章 / Heat 解锁 / 成就；退出 `v48ExitAlt` 恢复难度与随机流。 |
| **浮层 / 本周精选 / 随机挑战** | 模式面板仍 5 行，「输入挑战码…」行副标题改为「**每日回放 · 自定义挑战 · 本周精选**」；原 HTML 输入浮层加高（`h 186→340`），新增「**本周精选 {wk}**」3 个可点行（DOM `v49Feat0/1/2`，文本如「精选 1 · 简单 · 1 词缀」，右侧画词缀名）与「**随机挑战**」（DOM `v49CodeRandom`）。`v49cFeatured(wk)` 3 条**确定性**（i=0/1/2 → 难度 简单/普通/困难、词缀 1/2/3 个；seed = `FNV('TINCAN-CUSTOM-FEATURED\|'+wk+'\|'+i)`（0→`0x9E3779B9`）；词缀 `FNV('…\|i\|m'+k) % 11` 冲突 +1；规范序），每周一随 ISO 周轮换、离线可用；`v49cRandomSpec()` = 随机种子 + 1–3 随机不重复词缀 + 当前 `OPT.diff`。输入框打 `TINCAN-YYYYMMDD-XXXX` 仍走每日 / 回放；打 `TINCAN-C-…` 走自定义，校验失败内联报错不关浮层。`V48D_TXT.codeSub` 同步为「每日码回放最近 7 天 · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX」（EN 对应）。 |
| **本码最佳（唯一新键）** | `tincan.custom = {v:1, best:{[code]:{score,wave,ts}}, recent:[≤8]}`：best ≤32 码（`ts` 最旧淘汰）、score 大者优、同分 wave 大者优；`recent` 去重最近在前；清洗只认规范码键、脏数值归 0、坏 JSON 回默认；**只在 custom 结算**（`v48OnRunOverAlt` custom 分支 → `v49cRecordRun()`）写入一次、幂等。 |
| **结算 / 分享 / 成绩卡 / 手柄** | 结算屏 `GAME OVER` + 分数 + tag「自定义 · {code} · {难度} · 词缀 {名 + 名} · 本码最佳 {best}」+ 三按钮「再战本码 / 复制成绩 / 返回标题」+ hint「同一挑战码同一局 · 把码发给朋友比分数」；`v49cShareText()` =「TINCAN 自定义挑战 {code} · 难度 {diff} · 词缀 {mods} · 第 {wave} 波 · 得分 {score} · 本码最佳 {best} · {url}」；`v481RunSummary()` 新增 `mode='custom'`（modeTag「自定义挑战」/ EN `Custom Challenge`，lines：挑战码 / 到达波次 / 本码最佳 / 击杀 / 难度·词缀；PNG 仍 1200×630，文件名 `tincan-custom-<日期>-<分数>.png`）；`08 / 31 / 35 / 57` 的 kind 条件加 `custom`，手柄 over 焦点 `reset / copy / home / card`、默认 `reset`；`V49C_TXT` + `EN_V49C` 整串并入 `EN`。 |
| **兼容性** | 既有玩法零改动（22 卡 `max`/`f()`、`V48_MODS` 11 条、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑全部不变）；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295 不变；无新全屏闪白、无新外部资源 / 不联网；新增 localStorage 键仅 `tincan.custom`；`tincan.run` 增可选 `S.evos`（`v:2` 不变）；旧版忽略新键 / 新字段；模块 61 → **63**（新增 `60-v49-evolve.js` / `61-v49-custom.js`，原 `60-main-loop.js` → `62-main-loop.js` 仅改名）；PWA 缓存名发布时 `tincan-v48.1.0` → `tincan-v49.0.0`（候选仓库根 `manifest.json` / `sw.js` / `package.json` 仍为 v48.1.0，发布提交切换）。回退见 [docs/ROLLBACK_v49.0.0.md](docs/ROLLBACK_v49.0.0.md)。 |
| **验证（候选 `f160f03`）** | `build --check` PASS、`build.test` 5/5、`ci-smoke` 13/13；独立 QA `qa_v49_evolve` **88/88**（对 `19b0e0f`）、`qa_v49_custom` **126/126**（对 `9c73dd3`）；实现线自测 evolve 118/118 + `qa_v47_integration` 64/64（Heat 0 === v46.0.0）、custom 81/81 + `qa_v48_daily2` 112/112 + `qa_v48_modes` 122/122 + `test-pad481` 112/112；**合并候选 r3 全套回归 ALL PASS（14 套件 / 1,338 条，见 RELEASE_NOTES 验证表）、性能两轮 235.73 / 235.65 fps 持平；Actions / Pages / Release / itch：待回填**。 |

## v48.1.0 更新内容（历史；在 v48.0.0 基础上；2027-01-01 已发布为上一正式版）

| 类别 | 内容 |
|---|---|
| **手柄全菜单焦点** | `src/js/57-v481-gamepad.js`（437 行）：焦点引擎覆盖 8 个上下文——`title / modes / panel / cards / between / over / pause / garage`；D-pad 四向边沿 + 左摇杆（阈值 0.55、首步立即、250 ms 后每 130 ms 连发、按 60 fps 帧步进计时），A 激活、B 返回 / 关闭、Back 关面板 / 其余切视角、Start 沿用旧语义；焦点环（圆角描边 + 外发光 + 左上小三角）+ 底部提示「A 选择 · B 返回 · 方向键移动」（EN `A Select · B Back · D-pad Move`）。标题默认焦点 `wave`（左右改 `S.sel`、A 开局，与 v47.2 逐字节一致）；`modes` 5 行 + 关闭；`panel` 三 tab + 每日 tab 复制 / 输入挑战码 + 军械库 11 格 + 关闭；`cards` 卡牌 / 锁定 pin / 换一批；`between` 下一波 / 事件 take / skip / 返回标题 / 波次芯片（事件 offer 默认落可用事件按钮）；`over` 六态按钮 + 新增 `card`（成绩卡 chip，A 保存且不离开结算）；`pause` 暂停按钮 + 跳波控件 + 19 行设置（slider 左右 ±1；toggle / cycle 左右 / A 切换；`keys` 行 A 打开子面板）+ 按键子面板旧逻辑；`garage` `go` / 页签 / 格子 / 色块 / 返回。**不覆盖**：教程 / 引导遮罩（`tutorialStep>=0`、`TUT.active`）、`keysPanel` 改键、挑战码输入浮层（吞掉手柄输入）。钩子 `__v46.padNav / padFocusSet / padReset / padFocusState / clickOver`。`08-input.js` 抽出 `clickOver(p)` 供鼠标与手柄 A 共用（`pointerdown` 与 `v481PadTick` 同源）。 |
| **成绩分享卡** | `src/js/58-v481-share.js`（656 行）：结算屏右上角「成绩卡」chip（`v481CardRect()` = `{x:W-120,y:12,w:108,h:28}`，hover 高亮；鼠标点击或手柄 A）→ 本机离屏 canvas 生成 **1200×630 PNG** → 下载 `tincan-<mode>-<date>-<score>.png`（`mode` ∈ `normal / daily / replay / weekly / bossrush / endless`）→ toast「成绩卡已保存」/ 失败「成绩卡生成失败，请截屏保存」。六种结算态摘要 `v481RunSummary()`（模式标签、日期、大号分数、副标题、≤5 行明细、`fileTag`、`scoreVal`）；卡片含金色 `TINCAN` / `铁罐`、模式胶囊、分数、明细、页脚「贴到 itch 评论区晒成绩 · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN」；中英按 `LANG`（`V481_TXT` + `EN_V481` 47 条）、系统字体、无外部资源 / 无网络；**不改 `S.mode` / 分数 / 存档**。`<a download>` 被拦截时静默降级为失败 toast。 |
| **解锁进度 / 玩法一句话 / 首用引导** | 模式面板底部两块文字（`v481DrawModesFooter`，`56-v48-modes.js` 1 行调用）：解锁进度只列未解锁项——`解锁进度 · 周常 0/1（完成一次每日） · Boss Rush 0/1（击败任意 BOSS） · 无尽 最佳 第 N/20 波`（全解锁 `全部模式已解锁`）+ 玩法一句话 `每日=今日词缀+挑战码 · 周常=每周两词缀 · Boss Rush=5 连战评级 · 无尽=50 波后深潜`；三视口 640×360 / 844×390 / 2560×1600 不溢出。首用引导：首次进标题 ≥0.6 s 弹一次 toast「新内容：左下「模式」或按 M → 每日挑战 · 周常 · Boss Rush · 无尽」，写新键 `tincan.guide={v:1,modesTip:1}`（只一次）。`window.__v481 = {summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`。 |
| **平衡测量（只量未改数值）** | `v481/balance/REPORT.md`：内置 `?demo=1` bot Boss Rush 32 局 **0 通关**（最多 3/5 关）；AIM 对照 bot（注入输入、非内置）32 局 **4 通关，全部简单难度（4/8）**，用时 144.48 / 178.48 / 189.02 / 209.12 s（中位 183.75、均值 180.28）→ S×2 / A×2；普通 0/16、困难 0/8。结论：**维持** S≤180 s / A≤300 s / B≤450 s 与时间奖励 `max(0, 1200−4×round(T))`；无尽深潜倍率 21/21 一致、w=120 快进无异常；周常 105 周无禁配、48 种组合。**v48.1 未改任何平衡数值**，真人校准仍待玩家试玩反馈。 |
| **工程 / 开源收口** | 仓库新增 `tools/qa/qa-daily2.mjs`（12 组 112 条）、`tools/qa/qa-modes.mjs`（12 组 122 条）、`tools/qa/README.md`；`package.json`（`private`、MIT、`build`/`check`/`test`/`qa` 四个零依赖脚本）；`CONTRIBUTING.md`（142 行）；文档「104 周」→ **105 个 ISO 周**修正（6 文件 7 行，词缀最少 16→17 次）；`docs/ENGINEERING_zh.md` 增 §6.4「仓库内 QA（tools/qa）」。`npm run qa` → `pass=112` + `pass=122`。 |
| **兼容性** | **零玩法改动**：`src/js/00–56` 仅 3 个 host 文件 7 行接线（08 / 52 / 56）；成就 11、设置 19 行、`OPT.keys` 9 动作、军械库 11 件 295 不变；`V48_MODS` / 深潜 / 阈值 / 公式不变；普通 Heat 0 对 v46.0.0 基线逐字节 ===。新增 localStorage 键仅 `tincan.guide`（旧版忽略、无副作用）。模块 59 → **61**（新增 `57-v481-gamepad.js`、`58-v481-share.js`；`57-v48-themes.js` → `59-v48-themes.js` 占位；`58-main-loop.js` → `60-main-loop.js`）。PWA 缓存名 `tincan-v48.1.0`（根 `manifest.json` / `sw.js` 已在发布提交更新；`package.json.version` 48.1.0）。回退见 [docs/ROLLBACK_v48.1.0.md](docs/ROLLBACK_v48.1.0.md)。 |

**v49.0.0** 完整说明见 [docs/RELEASE_NOTES_v49.0.0.md](docs/RELEASE_NOTES_v49.0.0.md) 与 [docs/CHANGELOG_v49.0.0.md](docs/CHANGELOG_v49.0.0.md)；已知限制见 [docs/KNOWN_LIMITATIONS_v49.0.0.md](docs/KNOWN_LIMITATIONS_v49.0.0.md)；性能见 [docs/perf/PERF_SUMMARY_v49.0.0.md](docs/perf/PERF_SUMMARY_v49.0.0.md)（两轮**待回填**，基线 v48.1.0：234.37 / 235.53 fps）。**v48.1.0**（上一正式版）完整说明见 [docs/RELEASE_NOTES_v48.1.0.md](docs/RELEASE_NOTES_v48.1.0.md) 与 [docs/CHANGELOG_v48.1.0.md](docs/CHANGELOG_v48.1.0.md)；已知限制见 [docs/KNOWN_LIMITATIONS_v48.1.0.md](docs/KNOWN_LIMITATIONS_v48.1.0.md)；性能见 [docs/perf/PERF_SUMMARY_v48.1.0.md](docs/perf/PERF_SUMMARY_v48.1.0.md)（v48.1.0 两轮：234.37 / 235.53 fps，与 v48.0.0 持平）。

## v48.0.0 更新内容（历史；在 v47.2.0 基础上）

| 类别 | 内容 |
|---|---|
| **每日挑战 2.0** | 挑战码 `TINCAN-YYYYMMDD-XXXX`（20 字符；Crockford Base32 4 位校验 = FNV-1a 32bit over `"TINCAN-DAILY2\|"+date8` 低 20 bit；**只编码日期，不是防作弊**）。6 关防呆（归一化 `O→0`、`I/L→1`、格式、日历、校验、未来、过期 7 天），HTML `<input>` 浮层（`Enter` 确认 / `Esc` 取消 / 打开时键盘隔离 / 剪贴板兜底不依赖）。今日码 = 今日局（照常写 `tincan.daily/.hist`、`daily_done`、`daily:<date>`）；过去 7 天 = **回放局**（只写 `tincan.daily2.replay/prev/bestWave` + `tincan.history` 条目 `replay:1`，不写 `tincan.daily/.hist`、连续、徽章、`daily_done`）。每日带 1 条 D 级词缀（6 条池，日期哈希纯函数、整局只读、零 `grnd`）。`tincan.daily2`：连续 `streak{cur,best,last}`、ISO 周 `week{k,days,runs,best}`、`prev/bestWave/replay`、`seen`。连续 3/7/14 天徽章 **+10/+25/+50**，本周完成 3 天 `weekgoal:<YYYY-Www>` **+15**（周幂等），均在 `daily:<date>` +5 之外新增；不新增成就（仍 11 条）。成就面板第三 tab「每日」（今日挑战码 + 复制、词缀卡、今日最佳/次数/连续/本周 x/3、7 日柱状曲线、该日回放最佳、输入挑战码按钮、底部小字），640×360 / 844×390 / 2560×1600 三视口不溢出。复制成绩新模板含「词缀 … · 挑战码 …」（`v46ShareText` 旧模板保留）；结算轻幽灵「上次 {score}（±N）」「该日最佳到达 第 {W} 波」。 |
| **模式公共层** | `S.kind ∈ normal/daily/weekly/endless/bossrush`、`S.mods`；`V48_MODS` 11 条词缀；`v48ApplyStartMods`；标题左下「模式」chip（`{x:8,y:H-32,w:96,h:24}`，窄屏自动收窄）；固定快捷键 `M`（不进 `OPT.keys` 重绑定）。模式面板 5 行：每日挑战 / 周常挑战 WEEK {ISO}（解锁 `daily_done`）/ Boss Rush（解锁 `boss_first`）/ 无尽模式（解锁 `wave_20`）/ 输入挑战码…；未解锁点击 → toast 条件原文、不启动；`Esc` 关闭。战绩面板模式列 5 种（每日 / 普通 / 周常 / 无尽 / 连战）。`tincan.run` 白名单 `kind/mods/v48Reroll`（旧档缺省 `normal/[]/null`）。 |
| **11 条词缀** | 每日池 6 条：`elite_watch` 精英值守（每 6 个常规敌人必有 1 个带词缀，轮换 swift→shield→burst→split）、`altar_plus` 祭坛加码（祭坛额外抽卡 1→2 次）、`heavy_shells` 重弹（弹速 ×0.78 · 射击间隔 ×0.83 · 伤害 +1）、`light_treads` 轻履（移速 ×1.15 · 冲刺冷却 ×0.60 · 无敌 −0.3s）、`iron_skin` 薄甲（生命上限固定 2 · 开局复活 +1 · 每清一波 +150 分）、`no_dash` 重履（禁用冲刺 · 移速 ×1.25 · 无敌 +0.4s）。周常池另 5 条：`bounty_rush` 悬赏潮（所有事件波必为精英悬赏）、`no_boss_tide` 无主之潮（要塞波无 BOSS：常规构成 ×1.5、上限 +4，清波仍 3 次选卡）、`tight_draft` 紧缩草案（清波选卡 5→3 张 · 每波「换一批」最多 2 次）、`glass_cannon` 玻璃大炮（造成伤害 ×1.5 · 受到伤害 ×2）、`drop_ops` 空降潮（「突袭」波改为「空降」）。 |
| **周常挑战** | `v48IsoWeek` / `v48WeekSeed(wk)` = FNV of `'TINCAN-WEEKLY\|'+wk` / `v48WeekMods(wk)`：11 取 2 不重复、禁配 `iron_skin+glass_cannon`、`no_dash+light_treads`、相邻周不同组合（105 个 ISO 周（2026-W01…2027-W52）实测各词缀 ≥8 次、相邻同组合 0）。固定普通（`OPT.diff=1`，退出恢复）+ Heat 0、第 1 波、无跳波 / 无芯片、不写 `tincan.run`、`grndSeed(weekSeed)` 接管与退出归还。`tincan.weekly.weeks[wk]{best,runs,lastScore,lastWave,cleared,mods,ts}` 留 8 周；击杀第 10 波 BOSS → `weekly:<wk>` 徽章 **+10**（周幂等）；结算 [重开本周挑战][复制成绩][返回标题]，复制文案含周次与两词缀；不发 `boss:20/30`、`wave:30/50`、`heat5:*`，不解锁 Heat。 |
| **Boss Rush** | 5 关连战 `BR_WAVES=[10,20,30,40,50]`（熔炉·熔渣暴君 → 废墟·残垣炮垒 → 荒野·荒原头狼 → 泥沼·泥沼潜鳄 → 砂岩·沙暴旋涡，复用 v47 五主题 BOSS 变体）。开局 `lives=1` + 开局草稿三选一（3 张）；每关清场后三选一 → 选完进入下一关并 `P.hp=P.maxhp`、`S.lives=min(3,lives+1)`、`brStage++`。计时 `S.brT`（真实 dt、hitstop 前累加）；清场 `S.brReward=2`、`S.brDown` 标记。通关 `S.score += 1000 + max(0, 1200 − 4*round(T))`（T=300s 起时间奖励 0）；评级 **S ≤180s / A ≤300s / B ≤450s / C 其余**；`tincan.rush.best[String(OPT.diff\|0)]{score,time,rank,stage,cleared,ts}`（更优 = cleared 优先、再 score）；`rush:clear` 徽章 **+20** 一次；结算 `ALL CLEAR` / 「连战中断」+ 评级 / 用时 / 得分 / 最佳 / 到达 x/5 + [再来一次][返回标题]；事件关闭；`OPT.diff` 保持玩家当前档、`S.heat=0`；不写 `tincan.run/best/asc.best`；HUD 顶部计时 `mm:ss {stage+1}/5`；`v47CardCount` bossrush→3；BOSS 击杀不参与 Heat 解锁与 `boss:20/30` 等徽章（通用成就照常按既有触发点自然解锁）。 |
| **无尽模式** | `tincan.endless.best['d-h']{wave,score,kills,ts}` 33 槽（d 0..2 × h 0..10，更优 = wave 大者、同波比 score）；`OPT.diff + ASC.sel→S.heat`（未解锁恒 0）；随机种子或 `?seed`；**禁跳波 / 无芯片 / 结算无「继续」**；死亡结算 [重新开始][返回标题]，200 波封顶通关 `S.endlessClear=1`（`ENDLESS CLEAR`）；写 `tincan.run`（`kind:'endless'` 可续玩）但不写 `tincan.best/asc.best`。深潜 `L(w)=clamp(floor((w-1)/10)-4,0,15)`（w≤50: 0；51–60: 1；…；191–200: 15）：敌 HP ×1.06^L（上限 1e7，含 BOSS）、每波数量 +ceil(L/4)（`maxN ≤ 30`）、敌移速 ×1.01^L、敌开火间隔 ×(1−0.01L)。`S.score` clamp 999,999,999；`v48FmtScore` 仅无尽且 ≥100000 时用（123.4K / 1.23M）；测试钩子 `__v48.devJump(w)` / `__v48.endlessMods(w)`。不发 Heat 解锁与 `asc_*`，`boss:20/30`、`wave:30/50` 照发。 |
| **空降波型 `drop`** | 只由周常词缀 `drop_ops` 触发（把 `rush` 波改为 `drop`，场内空位落点、离玩家 ≥170px、入场环 0.85s），**不进标准循环**（标准 / 每日波型签名不变）；`WAVE_TYPES.drop = {n:'空降', mult:1.05, mix:[0.28,0.60,0.02,0.10]}`。 |
| **兼容性** | 新存储键 `tincan.daily2 / tincan.weekly / tincan.rush / tincan.endless`（旧版忽略不崩）；`tincan.history` 条目新增 `mode` 取值（weekly / endless / rush）与可选 `replay:1`；`tincan.run` 增可选 `kind/mods/v48Reroll`（旧档缺省 normal/[]/null）；`tincan.daily/.hist` 结构未变；`OPT.keys` 9 动作、设置 19 行、军械库 11 件 295、成就 11 条均不变。**v48 起每日带词缀：同一日期的每日成绩 / 体验与 v47.x 不再逐位相同。** 普通 Heat 0 局与 v47.2.0 行为一致（integration 1.3–1.5 对 v46.0.0 基线逐字节 ===）。PWA 缓存名 `tincan-v48.0.0`（旧缓存 activate 时清）；回退见 [docs/ROLLBACK_v48.0.0.md](docs/ROLLBACK_v48.0.0.md)。 |

完整说明见 [docs/RELEASE_NOTES_v48.0.0.md](docs/RELEASE_NOTES_v48.0.0.md) 与 [docs/CHANGELOG_v48.0.0.md](docs/CHANGELOG_v48.0.0.md)；已知限制见 [docs/KNOWN_LIMITATIONS_v48.0.0.md](docs/KNOWN_LIMITATIONS_v48.0.0.md)；性能见 [docs/perf/PERF_SUMMARY_v48.0.0.md](docs/perf/PERF_SUMMARY_v48.0.0.md)。

## v47.2.0 更新内容（历史）

| 类别 | 内容 |
|---|---|
| **v47.1.1 BOSS 手感可见性** | 荒野头狼 `lungeFirst 3.5→2.0`（首轮扑击提前）；泥沼潜鳄 `subFirst 5.0→1.2`、`subDur 1.15→0.90`、`subDur2 0.95→0.75`、`hpMul 1.00→0.86`（首轮下潜在二阶段之前落地，下潜真实出现）；`v47BossPhase2Init` 转场不再重置签名计时：`sigCd = min(剩余冷却, P2 间隔)`（ruins `sig2Cd` 同理），`e.tele=null` 打断语义不变。TTK 复跑（Heat 0，3 难度 × 5 BOSS 波）**15 行全在 ±15%**（forge +8.0、ruins −10.0、wilds −14.9/−14.5/−14.5、mire +13.3/+8.1/+6.2、sand 0.0；max 14.9%）；bot mire 下潜占比 **8.06% / 7.44% / 6.05%**（v47.1.0：0% / 0% / 6.37%），bot mire −1.5/−2.1/+0.4%、wilds +11.9/+8.5/+13.6%。平衡仍为估算模型 + 自动机，非人类实战。 |
| **手柄支持** | Gamepad API 标准映射（取第一个 connected 手柄）：左摇杆 + D-pad 移动（死区 0.2，与 WASD 同向含 yaw 变换）、右摇杆瞄准（幅值 >0.3，松手回落鼠标）、RT 或 RB 开火、A 冲刺、Start 暂停 / 恢复、Back / Select 切视角（同 V）；标题界面 D-pad 左 / 右选起始波、A 开始。边沿触发一次；`getGamepads` 缺失 / 抛错 / 无 pad 安全返回空状态；无手柄时零行为变化。覆盖局内 + 标题，菜单与选卡仍需鼠标 / 触屏 / 键盘。无实体手柄实测（仅 `simPad` 注入 + 标准映射代码路径）。 |
| **键盘按键重绑定** | 设置面板末行「按键设置」→ 子面板 9 个动作：上 / 下 / 左 / 右移动（默认 `W/S/A/D`）、开火（`Space`）、冲刺（`ShiftLeft`）、切换视角（`KeyV`）、扫描线（`KeyC`）、全屏（`KeyF`）。点击动作 → 按下新键；`Esc` 取消；冲突自动交换；恢复默认；返回。固定不可改：暂停 `P` / `Esc`、确认 `Space` / `Enter`；固定别名：方向键 = 移动、`ShiftRight` = 冲刺、鼠标左键 = 开火。存 `tincan.opt` 的 `keys`（旧档缺省 = 默认）；新手引导文案仍写 WASD / Shift（不随改键动态更新）。 |
| **色弱配色** | 新设置「色弱配色」三态：关 / 红绿色弱（`enemyAlert` → `#FF4DA6` 品红）/ 蓝黄色弱（→ `#FF2E63` 玫瑰红）；只重映射敌方危险主色 `enemyAlert`（不重画主题 / 地图 / UI 整体；`14-flow-field` 的 `#ff9ed0` 过载环等未覆盖）。2D 与 GL 即时生效（`glApplyAlertColors` 刷新 `GL.be` 材质色与 `FX.cEnemy` 火焰色，不重建 GL）；存 `OPT.cb`（off / rg / by）。 |
| **减少闪屏** | 新设置「减少闪屏」开关（默认关）：全屏白闪与泥沼主题雷光洗屏不再绘制（游戏状态不变）；telegraph / 预警亮芯 8 处 sin 闪烁改为常量（0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5）；存 `OPT.reduceFlash`。屏幕震动 `OPT.shake` 与扫描线 `OPT.crt` 仍是独立设置；其它低频脉冲与局部瞬时反馈未纳入。 |
| **设置面板 19 行** | 由 16 行增至 19 行（顺序：音效音量、音乐音量、屏幕震动、扫描线滤镜、显示摇杆、瞄准辅助、**色弱配色**、**减少闪屏**、界面大小、镜头缩放、色调、主题色强度、视角倾斜、视角旋转、性能档位、3D 渲染、难度、语言、**按键设置**）；面板高度上限 520→600、行高自适应（非 compact 最小 18、compact 最小 13）；1280×720 / 960×630 / 780×690 / 960×600 / 640×360 下不溢出、可点，中英标签齐全（640×360 行高约 15.4px 偏密，不重叠、已测）。 |
| **兼容性** | 无新增存储键；`tincan.run` 仍 `v:2`；旧 `tincan.opt` 缺 `keys/cb/reduceFlash` → 默认（默认键位、`cb='off'`、`reduceFlash=false`），不改键位 / 无手柄 / 默认关时行为与 v47.1.0 一致（integration 1.3–1.5 对 v46.0.0 基线逐字节确定性签名通过）；PWA 缓存名 `tincan-v47.2.0`（旧缓存 activate 时清）；回退 v47.1.0 见 [docs/ROLLBACK_v47.2.0.md](docs/ROLLBACK_v47.2.0.md)。 |

v47.2.0 完整说明（历史）见 [docs/RELEASE_NOTES_v47.2.0.md](docs/RELEASE_NOTES_v47.2.0.md) 与 [docs/CHANGELOG_v47.2.0.md](docs/CHANGELOG_v47.2.0.md)；已知限制见 [docs/KNOWN_LIMITATIONS_v47.2.0.md](docs/KNOWN_LIMITATIONS_v47.2.0.md)。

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

更多截图见 [docs/screenshots/](docs/screenshots/)（标题中文/English、每日挑战、结算、成就、战绩、设置、车库、升级卡、BOSS、教程）。性能摘要：[docs/perf/PERF_SUMMARY_v49.0.0.md](docs/perf/PERF_SUMMARY_v49.0.0.md)（v49.0.0 候选：两轮 235.73 / 235.65 fps，与 v48.1.0 持平）、[docs/perf/PERF_SUMMARY_v48.1.0.md](docs/perf/PERF_SUMMARY_v48.1.0.md)（v48.1.0，两轮 live 采样完成：234.37 / 235.53 fps，与 v48.0.0 持平）、[docs/perf/PERF_SUMMARY_v48.0.0.md](docs/perf/PERF_SUMMARY_v48.0.0.md)（v48.0.0）、[docs/perf/PERF_SUMMARY_v47.2.0.md](docs/perf/PERF_SUMMARY_v47.2.0.md)（v47.2.0）、[docs/perf/PERF_SUMMARY_v47.1.0.md](docs/perf/PERF_SUMMARY_v47.1.0.md)（v47.1.0）、[docs/perf/PERF_SUMMARY_v47.0.0.md](docs/perf/PERF_SUMMARY_v47.0.0.md)（v47.0.0）、[docs/perf/PERF_REPORT_v46.md](docs/perf/PERF_REPORT_v46.md)（v46 剖析）；itch.io 文案包见 [docs/ITCH_PAGE.md](docs/ITCH_PAGE.md)（§22 为 v49.0.0 上线记录（发布进行中／待回填），§21 为 v48.1.0 上线记录（已上线）），英文完整 README 见 [README.en.md](README.en.md)。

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

> 更完整的玩法说明见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)；版本说明：[v48.1.0](docs/RELEASE_NOTES_v48.1.0.md)、[v48.0.0](docs/RELEASE_NOTES_v48.0.0.md)、[v47.2.0](docs/RELEASE_NOTES_v47.2.0.md)、[v47.1.0](docs/RELEASE_NOTES_v47.1.0.md)、[v47.0.0](docs/RELEASE_NOTES_v47.0.0.md)、[v46.1.0](docs/RELEASE_NOTES_v46.1.0.md)、[v44.1.0](docs/RELEASE_NOTES_v44.1.0.md)；变更记录：[CHANGELOG_v48.1.0.md](docs/CHANGELOG_v48.1.0.md)、[CHANGELOG_v48.0.0.md](docs/CHANGELOG_v48.0.0.md)、[CHANGELOG_v47.2.0.md](docs/CHANGELOG_v47.2.0.md)、[CHANGELOG_v47.1.0.md](docs/CHANGELOG_v47.1.0.md)、[CHANGELOG_v47.0.0.md](docs/CHANGELOG_v47.0.0.md)、[CHANGELOG_v46.1.0.md](docs/CHANGELOG_v46.1.0.md)。

## 仓库结构

```text
index.html                        当前 v49.0.0 候选入口（中/英；1,163,215 字节 / 92A62861…3605；发布时另存 index.v49.0.0.html）
index.v49.0.0.html                v49.0.0 入口副本（待发布回填；发布时与 index.html 同字节）
index.v48.1.0.html                v48.1.0 正式入口副本（1,128,095 字节 / 4D47D53E…44EE；保留回退）
index.v48.0.0.html                上一版入口（保留回退）
index.v47.2.0.html                更早版本入口（保留回退）
index.v47.1.0.html                更早版本入口（保留回退）
index.v47.0.0.html                更早版本入口（保留回退）
index.v46.1.0.html                更早版本入口（保留回退）
index.v44.1.0.html                更早版本入口（保留回退）
src/                              模块化源码（E 路线）：template.html + manifest.json + snapshot.json + js/ 63 个有序模块（新增 60-v49-evolve / 61-v49-custom；原 60-main-loop → 62-main-loop）
tools/build.mjs                   src/ → 单文件 index.html 构建器（--check / --out / --list / --no-syntax）
tools/build.test.mjs              构建快照/一致性自检（node --test，T1–T5）
tools/qa/                         仓库内 QA：qa-daily2.mjs（112 条）、qa-modes.mjs（122 条）、README.md
package.json                      npm 元数据与脚本（private、MIT、零依赖：build / check / test / qa）
CONTRIBUTING.md                   贡献指南（结构 / 构建 / 测试 / QA / bump 清单 / 许可 / AI 披露）
manifest.json / sw.js / icons/    PWA 清单、Service Worker（候选仓库仍为 v48.1.0：name「TINCAN 铁罐 v48.1.0」、缓存 tincan-v48.1.0、CORE 含 ./index.v48.1.0.html；发布提交切到 v49.0.0：name「TINCAN 铁罐 v49.0.0」、缓存 tincan-v49.0.0、CORE 含 ./index.v49.0.0.html —— 待回填）、图标
vendor/                           本地 Three.js 与许可证
dist/TINCAN-v49.0.0.zip           v49.0.0 发布包（待发布：字节 / SHA-256 / 条目数待回填）
dist/TINCAN-v48.1.0.zip           v48.1.0 发布包（1,215,716 字节 / 5D177FB5…508C；17 条目；保留回退）
dist/TINCAN-v48.0.0.zip           更早发布包（1,167,399 字节 / 8D9C3F30…5BE2E98D；回退用）
dist/TINCAN-v47.2.0.zip           更早版本发布包（回退用）
dist/TINCAN-v47.1.0.zip           更早版本发布包（回退用）
dist/TINCAN-v47.0.0.zip           更早版本发布包（回退用）
dist/TINCAN-v46.1.0.zip           更早版本发布包（回退用）
dist/TINCAN-v44.1.0.zip           更早版本发布包（回退用）
docs/                             发布文档、玩法说明、限制与回退、性能报告、截图
  RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK（v49.0.0 发布候选；v48.1.0、v48.0.0、v47.2.0、v47.1.0、v47.0.0、v46.1.0 与 v44.1.0）
  GAMEPLAY_zh.md                  玩法说明（末尾为 v49.0.0 进化/合成与自定义挑战码；其前为 v48.1.0 手柄全菜单 / 成绩分享卡 / 解锁进度与引导，再前为 v48.0.0 模式入口 / 每日 2.0 / 周常 / Boss Rush / 无尽 / 11 条词缀，及 v47.2 手柄 / 改键 / 色弱 / 减闪）
  perf/PERF_SUMMARY_v49.0.0.md    v49.0.0 性能复测摘要（两轮 60 s live：235.73 / 235.65 fps；基线 v48.1.0 234.37 / 235.53 fps）
  perf/PERF_SUMMARY_v48.1.0.md    v48.1.0 性能复测摘要（两轮 live：avgFps 234.37 / 235.53，与 v48.0.0 持平）
  perf/PERF_SUMMARY_v48.0.0.md    v48.0.0 60s live 性能复测摘要
  perf/PERF_SUMMARY_v47.2.0.md    v47.2.0 60s live 性能复测摘要
  perf/PERF_SUMMARY_v47.1.0.md    v47.1.0 60s live 性能复测摘要
  perf/PERF_REPORT_v46.md         60s live 性能尖峰剖析与修复验证
  screenshots/                    中英界面截图
  ITCH_PAGE.md                    itch.io 页面文案与发布记录（https://cest.itch.io/tincan；§22 为 v49.0.0 上线记录（发布进行中／待回填），§21 为 v48.1.0 上线记录（已上线），§20 为 v48.0.0 上线记录）
  ENGINEERING_zh.md               工程结构、构建校验、模块地图与开发约定（E 路线）
  project/                        发布记录、路线图、历史 QA/审阅（v49.0.0 发布记录待发布后写入 RELEASE_RECORD_v49.0.0.md）
  qa/                             历史 QA 摘要（v44.1.0）
README.en.md                      English README
LICENSE                           MIT License
source/                           最终关闭的 FX 固定件与集成构建输入（只读参考）
tools/                            构建、集成与 QA 工具（含 ci-smoke.mjs 无头冒烟）
reports/v441/release/             包内 EVIDENCE 摘要
.github/workflows/smoke.yml       GitHub Actions 无头冒烟
```

## 源码结构与构建（E 路线）

v47.0.0 的内联脚本（933,624 B / 14,761 行）已从 `index.html` 拆出为 `src/` 下的有序片段模块（`src/js/00-core.js … 62-main-loop.js`）+ 整页骨架 `src/template.html` + 模块清单 `src/manifest.json`。`tools/build.mjs` 按 manifest 顺序拼接片段、替换模板中的唯一标记 `@@TINCAN_SCRIPT_INNER@@`，产出仍是**单文件** `index.html`。v48.0.0 模块数 56 → 59（新增 `55-v48-daily2.js` 723 行 / 37,900 B、`56-v48-modes.js` 693 行 / 36,406 B、占位 `57-v48-themes.js`；`55-main-loop.js` → `58-main-loop.js`）。**v48.1.0：模块数 59 → 61**——新增 `57-v481-gamepad.js`（437 行 / 19,763 B，手柄菜单焦点）、`58-v481-share.js`（656 行 / 31,130 B，成绩卡 / 进度 / 引导）；原 `57-v48-themes.js` → `59-v48-themes.js`（占位 1 行 / 127 B，内容不变，v49 计划）、原 `58-main-loop.js` → `60-main-loop.js`（111 行 / 4,193 B，仅改名）；manifest 序号保持 00…60 连续；脚本经 `src/` 构建后为 **1,126,533 B**（scriptBytes，18,238 行）。**v49.0.0：模块数 61 → 63**——新增 `60-v49-evolve.js`（147 行 / 8,132 B，进化/合成）、`61-v49-custom.js`（421 行 / 17,898 B，自定义挑战码 UGC）；原 `60-main-loop.js` → `62-main-loop.js`（111 行 / 4,193 B，仅改名）；manifest 序号保持 00…62 连续；脚本经 `src/` 构建后为 **1,161,653 B**（scriptBytes，18,923 行），入口 `index.html` 1,163,215 B / `92A62861…3605`（候选 `f160f03`）。`tools/qa/` 提供两套仓库内 QA，`package.json` 与 `CONTRIBUTING.md` 提供零依赖的脚本入口与贡献指南；v49 的 `qa_v49_evolve` / `qa_v49_custom` 为仓库外本地 harness（不在 `npm run qa`）。

```powershell
cd github-publish
node tools/build.mjs                    # 重建 index.html 并刷新 src/snapshot.json
node tools/build.mjs --check            # 校验 index.html == src 构建结果（逐字节）
node tools/build.mjs --list             # 打印 63 个模块的职责与字节
node tools/build.mjs --out=tmp/x.html   # 写到指定路径（不覆盖 index.html，不写 snapshot）
node --test tools/build.test.mjs        # T1–T5 构建快照/一致性自检
npm run qa                              # 仓库内 QA：qa-daily2（112 条）+ qa-modes（122 条）
```

- **改代码改 `src/`，不要手改 `index.html`**（它只是构建产物，`--check` 与 CI 会拦截不一致）；提交时把 `src/` 与重建出的 `index.html` 一起提交。
- 新增模块要登记到 `src/manifest.json`（序号连续递增；推荐追加到末尾）；模块首行必须落在顶层边界、模块内不得出现 `</script` 字面量、文件以 LF 结尾。
- 版本 bump：`src/template.html` 的 `<title>` 与 `src/js/00-core.js` 的 `VER` 同改后 rebuild（`snapshot.json` 自动更新）；另需同步 `src/manifest.json` 的 `version` 与 `tools/build.test.mjs` 中 T4 的版本期望值，其余发布常量（根 `manifest.json`、`sw.js`、`tools/ci-smoke.mjs`）照旧。
- 模块地图（63 行表；v49 的 `60-v49-evolve` / `61-v49-custom` / `62-main-loop` 与 §6.5「v49 新增」）、「常见改动 → 去哪改」、失败排查与完整约定见 [docs/ENGINEERING_zh.md](docs/ENGINEERING_zh.md)；QA 用法见 [tools/qa/README.md](tools/qa/README.md)，贡献流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 验证与哈希

- **候选入口（v49.0.0，发布候选 local-ready；未 push / 未发布）** `index.html`：**1,163,215 字节**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`（**63 个 src 模块**，scriptBytes 1,161,653，18,923 行；`VER='v49.0.0'`、`<title>TINCAN · 铁罐 v49.0.0</title>`；候选 `f160f03`，指纹若因 QA 修复变化由 Lead 收尾回填）。`index.v49.0.0.html`、`dist/TINCAN-v49.0.0.zip`、Release `v49.0.0`、itch `tincan-html5-v49.0.0.zip` / 描述 v8 / Devlog、Actions / Pages / 线上冒烟：**待回填**（用户确认「发布」后才执行）。
- **自动化测试（v49.0.0 候选 `f160f03`）**：`node tools/build.mjs --check` **PASS**、`node --test tools/build.test.mjs` **5/5**、`node tools/ci-smoke.mjs` **13/13**（锚点已为 `v49.0.0` / `92A62861…3605` / `1163215`）；独立 QA `qa_v49_evolve` **88/88**（对 `19b0e0f`）、`qa_v49_custom` **126/126**（对 `9c73dd3` r6）；实现线自测：evolve 自写冒烟 118/118、`qa_v47_integration` **64/64**（1.3–1.5 普通 Heat 0 对 v46.0.0 基线逐字节 ===）、custom 自写冒烟 81/81、`qa_v48_daily2` **112/112**、`qa_v48_modes` **122/122**、`test-pad481` **112/112**；`qa_i18n` 125/132 与 `qa_daily` 87/89 的失败项在 v48.1.0 基线产物上同样出现（版本锚 / 既有 v48.1 文本差异，非 v49 回归）。**合并候选 r3 全套回归 ALL PASS（`v49/logs-r3/`）：qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13、pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99、integration 64/64、extra 26/26、qa_v48_daily2 112/112、qa_v48_modes 122/122、test-pad481 112/112、test-ux481 58/58、qa_v49_evolve 88/88、qa_v49_custom 126/126；`npm run qa`（tools/qa）= 112/112 + 122/122；零产品缺陷，适配仅 harness 副本（路径 / 版本锚 / access S5 61→63 / 钩子名误替换修正）**。
- **兼容性硬线（v49.0.0）**：既有玩法零改动（`UPGS` 22 条 `max`/`f()` 与 `pickCards` 逻辑未改；`V48_MODS` 11 条、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑不变）；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295 不变；无新全屏闪白、无新外部资源 / 不联网；新增 localStorage 键仅 `tincan.custom`；`tincan.run` 增可选 `S.evos`（`v:2` 不变）；`src/` 既有模块仅最小接线（C 线 07/17/18/19/27；A 线 08/31/35/55/56/57/58），新逻辑在 `60-v49-evolve.js` / `61-v49-custom.js`，原 `60-main-loop.js` 改名 `62-main-loop.js`；候选仓库根 `manifest.json` / `sw.js` / `package.json` 仍为 v48.1.0，发布提交切到 v49.0.0 / `tincan-v49.0.0` / `index.v49.0.0.html`。
- **正式入口（v48.1.0，上一正式版，已发布）** `index.html` = `index.v48.1.0.html`：**1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`（**61 个 src 模块**，scriptBytes 1,126,533，18,238 行；`VER='v48.1.0'`、`<title>TINCAN · 铁罐 v48.1.0</title>`）。
- **正式包**：`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`，17 条目 / 未压缩 3,220,266 B；GitHub Release `v48.1.0` 资产 digest 与本地一致）；itch HTML5 包 `tincan-html5-v48.1.0.zip`（1,143,697 字节 / `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`）；回退保留 `dist/TINCAN-v48.0.0.zip`（1,167,399 字节 / `8D9C3F30…5BE2E98D`）与 `index.v48.0.0.html`（1,076,294 字节 / `5B3E3754…C9486`），Pages `index.v48.0.0.html` 仍 200。发布后核验（Actions `53134158660` success、Pages `built@27e17d1`、线上 `index.html` 200 / 1,128,095 B / `4D47D53E…44EE`、线上冒烟 `ver=v48.1.0` 0 异常）见 [docs/project/RELEASE_RECORD_v48.1.0.md](docs/project/RELEASE_RECORD_v48.1.0.md)。
- 自动化测试（v48.1.0，对最终候选 `1,128,095 B / 4D47D53E…44EE`，Lead r4 / r5 日志 `v481/logs-r4/`、`v481/logs-r5/`）：`node tools/build.mjs --check` **PASS**、`node --test tools/build.test.mjs` **5/5**；`v481/eng/verify-v481.mjs` **ALL PASS** —— qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**；`qa_v48_daily2` **112/112**、`qa_v48_modes` **122/122**；既有回归 **486/486**（integration 64/64（含 1.3–1.5 普通 Heat 0 对 v46.0.0 基线逐字节 ===）、extra 26/26、pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99）；**新** `test-pad481` **112/112**、`test-ux481` **58/58**；`npm run qa` = `pass=112` + `pass=122`；**真实产品缺陷 0**（r4 的 2 项失败为测试副本对 `release/src/snapshot.json` 的过期身份断言，r5 重跑转绿）。测试适配仅改 harness 副本：qa_daily T7 允许新增绘制文本「成绩卡」、access S5 模块数 59→61、qa481ux G1 版本断言 → v48.1.0、qa481pad over 焦点 ids 追加 `card` 并新增 F3b（A 触发保存且不离开结算）、qa-merged / qa-run / qa-new 路径与版本锚点（记录见 [docs/CHANGELOG_v48.1.0.md](docs/CHANGELOG_v48.1.0.md)「测试适配」）。
- 兼容性硬线：**v48.1.0 零玩法改动**（`src/js/00–56` 仅 3 个 host 文件 7 行接线：`08-input.js` 的 `v481PadTick` 钩子 / `clickOver` 抽取 / `v481CardClick`、`52-main-draw.js` 的 5 处绘制调用、`56-v48-modes.js` 的 1 行 footer）；普通 Heat 0 局（`S.kind==='normal'`、`S.mods=[]`）状态签名 === v46.0.0 基线；成就 11 条、设置 19 行、军械库 11 件 295、`OPT.keys` 9 动作不变；新增存档键仅 `tincan.guide`（旧版忽略不崩）；v48 的 `tincan.daily2 / tincan.weekly / tincan.rush / tincan.endless` 照旧。
- 性能：**v49.0.0 两轮 60 s live 完成：avgFps 235.73 / 235.65、p99.9 37.5 / 37.5 ms、max 204.1 / 191.7 ms、work mean 1.68 / 1.63 ms、heap max 29.13 / 28.05 MB、pageErrors 0 / 0 → 与 v48.1.0 基线（avgFps 234.37 / 235.53、p99.9 50.0 / 41.7 ms、work mean 1.83 / 1.53 ms、heap max 29.39 / 28.77 MB）持平、无可见回归**（见 [docs/perf/PERF_SUMMARY_v49.0.0.md](docs/perf/PERF_SUMMARY_v49.0.0.md)）。**v48.1.0 已完成两轮 60 s live 采样（`v481/perf/raw/v48.1-release-r1.summary.json` 与 `v48.1-release-b-r1.summary.json`）：avgFps 234.37 / 235.53、p99.9 50.0 / 41.7 ms、max 166.7 / 170.7 ms、work mean 1.83 / 1.53 ms、heap max 29.39 / 28.77 MB、pageErrors 0 / 0 → 与基线持平、无可见回归**。对比基线 v48.0.0（60s live，2560×1600，Chrome 159.0.8154.113 headless，RTX 4060 Laptop D3D11，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，round 1，profile 开）：avgFps **236.22**、p99.9 **37.4ms**、max **187.5ms**、frames **14,203**、wave 6、kills 35、长帧 3、longtasks 4、work mean 1.82ms、heap max 29.29MB、**pageErrors 0**（与 v47.2.0 基线持平）。v48.1 新增内容均位于菜单 / 结算 / 点击路径或对局外，两轮 live 采样未见对局内回归（采样期均停在 play）；详见 [docs/perf/PERF_SUMMARY_v48.1.0.md](docs/perf/PERF_SUMMARY_v48.1.0.md) 与 [docs/perf/PERF_SUMMARY_v48.0.0.md](docs/perf/PERF_SUMMARY_v48.0.0.md)。
- GitHub Actions 无头冒烟：`tools/ci-smoke.mjs`（校验 index.html 哈希/大小、标题含版本、无异常、进入 play、wave=1、GL 与 rAF）；`.github/workflows/smoke.yml` 在 push main 时运行。
- **源码/构建一致性（E 路线）**：CI 在无头冒烟之前先跑 `node tools/build.mjs --check` 与 `node --test tools/build.test.mjs`（T1–T5：index.html 与 src 构建逐字节一致、构建确定性、manifest↔src/js 对应、snapshot 无漂移、拼装脚本语法），即 CI 现在同时校验 `src/` ↔ `index.html` 一致性；v48.1.0 重建产物 1,128,095 B / `4D47D53E…44EE`（**61 模块**，scriptBytes 1,126,533）。
- CI 锚点常量随本版更新为 `EXPECTED_VERSION='v48.1.0'`、`EXPECTED_INDEX_SHA256=4D47D53E…44EE`、`EXPECTED_INDEX_BYTES=1128095`（`tools/ci-smoke.mjs` 在 `947ea3b` / `3b0dd52` 已更新）。

### 已知残余（如实披露）

- **v49.0.0 范围边界（发布候选，待发布）**：**进化**只在选卡路径（`clickCard`）触发——开局保底 / 起步补发不触发；源线满级封存后不可再抽（`S.pins` 同步移除）；含军械库卡（`phase / rail / scav`）的配方受持有门控；无独立「进化图鉴 / 说明屏」，效果只在触发 toast 与选卡屏「已进化」行展示；8 条配方为设计值、未真人校准；**自定义挑战码**只编码 seed + 词缀 + 难度（20-bit 校验，**不是防伪 / 防作弊**），不含昵称、无后端 / 排行榜，好友互发靠复制文本 / 成绩卡；本周精选按本地日期 ISO 周轮换、离线可用；自定义局不写 `tincan.run`（刷新即重开）、不写 `tincan.history` / 不上 `tincan.best` / 不发成就徽章 / 不解锁 Heat；`tincan.custom` 的 best ≤32 码、recent ≤8；挑战码浮层仍是 HTML DOM，手柄不覆盖输入与精选行点击；浮层高度 340，极小视口（高度约 <364）可能溢出（以合并后 r1 实测为准）；`qa_v49_evolve` / `qa_v49_custom` 不在 CI；候选仓库根 `manifest.json` / `sw.js` 仍为 v48.1.0（发布提交切换）；发布两轮性能与全套回归数字**待回填**。完整清单见 [docs/KNOWN_LIMITATIONS_v49.0.0.md](docs/KNOWN_LIMITATIONS_v49.0.0.md)。
- **v48.1 范围边界**：**零玩法数值改动**；手柄不覆盖教程 / 引导遮罩、`keysPanel` 改键、挑战码 HTML 输入（仍需键盘 / 触屏）；左摇杆连发按 60 fps 帧步进计时（高刷 / 低帧率下首延迟略有偏差，D-pad 不受影响）；640×360 下底部焦点提示 pill 与结算 / 暂停底部文字可能轻微重叠（不挡操作）；焦点不随鼠标点击清除，`B` 在选卡 / 整备 / 结算无动作、`Back` 在这些屏仍是切视角；无实体手柄实测。成绩卡用系统字体（其它 OS 字形略有差异）、`<a download>` 被宿主拦截时降级为失败 toast「成绩卡生成失败，请截屏保存」、仅本机生成无网络、不做 Web Share / 剪贴板贴图、不改 `S.mode` / 分数 / 存档；摘要里的「今日最佳 / 本周最佳 / 本档最佳」取当前存档口径。`tincan.guide` 仅是一次性引导标记（清站点数据 / 换浏览器会再提示一次）；解锁进度的 `bestWave` 是稳健口径（history 最多 10 条 + 局内 + endless 各档取最大），不是独立的全历史最高波次统计。平衡未做人类校准（bot 数据见上、未改数值；AIM bot 非内置、对 seed 敏感，B/C 档无样本）。`tools/qa` 仍为本地验收（需 Windows + Chrome/Edge + Node ≥ 22，不进 CI；`qa-modes` 的 12.4–12.7 依赖仓库内 `index.v47.2.0.html`）；`package.json.version` 已在发布提交同步为 `48.1.0`；PWA 已切到 `tincan-v48.1.0`（根 `manifest.json` / `sw.js` 随发布提交更新）；性能两轮采样已完成（与 v48.0.0 持平）。完整清单见 [docs/KNOWN_LIMITATIONS_v48.1.0.md](docs/KNOWN_LIMITATIONS_v48.1.0.md)。
- **v48 范围边界**：挑战码只编码日期（20-bit 校验随手可误，**不是防作弊**），无周榜 / 无联网 / 纯本地；**v48 起每日带词缀**，同一日期的每日成绩 / 体验与 v47.x 不再逐位相同；回放局不写每日记录 / 连续 / 徽章 / 成就（`daily_done` 等）；周常与 Boss Rush 不发 `boss:20/30`、`wave:30/50`、`heat5:*` 徽章、不解锁 Heat（`no_boss_tide` 周无 BOSS，自然拿不到周常首通徽章与 BOSS 成就）；无尽不发 Heat 解锁与 `asc_*`，但 `boss:20/30`、`wave:30/50` 照发；无尽续玩沿用标准模式口径（`tincan.run` 不存 grid）与既有读档行为；周常词缀 `tight_draft` 的「换一批」限次只约束常规清波抽卡，不约束事件额外抽卡；手柄对模式面板 / 每日 tab 的不可达已在 **v48.1.0 解决**（输入挑战码浮层仍需键盘 / 触屏），`M` 固定快捷键不进按键重绑定；主题 6 霜港未做（`59-v48-themes.js` 占位，v49 计划）；多标签页读改写后写覆盖（同 v46 既有）；旧版 v47.2.0 读 v48 存档：未知键忽略不崩，`tincan.daily/.hist` 结构未变，新徽章 key 留在 `granted` 中被旧版忽略不重复发（回退见 [docs/ROLLBACK_v48.0.0.md](docs/ROLLBACK_v48.0.0.md)）。
- **v48 验证说明**：既有 harness 的失败项全部为测试脚本过期假设 / 夹具（见上「自动化测试」括号内适配点），未为过测改动游戏行为；新 QA（`v48/v480/qa-new/daily2`、`qa-new/modes`）与既有回归均在最终候选上运行。性能仅单轮 60s 采样（wave 1–6，未覆盖第 10 波起 BOSS 战逐帧）；周常 / Boss Rush / 无尽 / 词缀专项性能与长局、移动端 / 低端机、2D 回退未复测；平衡（词缀组合、深潜曲线、Boss Rush 评级 / 时间奖励）为设计取值 + 自动机 / 形态验证，未经人类实战校准。英文 UI 经自动化 QA，整体仍未经英语母语审校。
- 公开仓库内回归测试：`tools/build.test.mjs` + CI `ci-smoke`，v48.1.0 起另有两套仓库内 QA（`tools/qa/qa-daily2.mjs` 112 条、`tools/qa/qa-modes.mjs` 122 条，`npm run qa`，**本地验收、不进 CI**）；其余特性 / 双语 / 性能 harness 仍在本机工作区。
- 性能（v46.1 起延续）：换波整备仍有单次 56–64ms 的暂停（本次 66.6ms 两条为同类外部停顿）；v46.1 增加约 23.5MB CPU 画布/纹理缓存，loadMs 约 +0.2–0.3s；本次 loadMs 5482、longtasks 4、heap max 29.29MB。
- 每日挑战 2.0 为纯本地记录（无排行榜 / 云同步）；`tincan.daily.hist` 与 `tincan.daily2` 的日期表均只保留最近 7 天；今日每日局按既有口径不写续玩档（刷新重开），回放局同样不写续玩档；每日固定 Heat 0。
- 继承 v47.2.0 / v47.1.0 / v47.0.0 / v46.1.0 / v44.1.0 的未闭合项（手柄范围与无实体手柄实测、色弱仅 `enemyAlert` 一族、减少闪屏 10 处绘制点、wilds 极端构筑观察项、mire Easy +13.3% 偏上沿、精英悬赏无持久悬赏环、新底盘 / 附件 3D 无专属贴饰、新 BOSS 色值未经美术签字、FX 已知 WARN、36run / 长局 / 显存未闭合项）：完整清单见 [docs/KNOWN_LIMITATIONS_v48.0.0.md](docs/KNOWN_LIMITATIONS_v48.0.0.md)、[docs/KNOWN_LIMITATIONS_v47.2.0.md](docs/KNOWN_LIMITATIONS_v47.2.0.md)、[docs/KNOWN_LIMITATIONS_v47.1.0.md](docs/KNOWN_LIMITATIONS_v47.1.0.md) 与 [docs/KNOWN_LIMITATIONS_v47.0.0.md](docs/KNOWN_LIMITATIONS_v47.0.0.md)。

## License / 许可证

- 本项目以 [MIT License](LICENSE) 开源：可自由使用、复制、修改、合并、发布、分发、再许可和/或销售，须在副本中保留版权声明与许可声明；软件按“现状”提供，不附带任何明示或暗示的担保。
- `vendor/three.min.js` 适用 [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)（MIT）。

## English quick start

See [README.en.md](README.en.md) for the full English README. **Play online**: <https://blueskyfpnd.github.io/TINCAN/> — switch language via **Settings → Language** (中文 / English). The online build is still **v48.1.0**; **v49.0.0 is a local-ready release candidate** (not pushed / not published yet — Release, Pages and itch are updated only after the user says release; those fields are **TBD**). Run the candidate from the repo: `index.html` is **1,163,215 bytes**, SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605` (63 modules). Released packages: `dist/TINCAN-v48.1.0.zip` (1,215,716 bytes, SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`; `dist/TINCAN-v49.0.0.zip` TBD), extract and open `index.html`, or serve the repository over HTTP and open `index.html`. Controls: `WASD` move, hold left mouse to fire, `Shift`/right-click dash, `V` toggle view, `P`/`Esc` pause, `F` fullscreen, `C` scanlines — or rebind 9 actions in **Settings → Controls**; gamepad: left stick / D-pad move, right stick aim, RT / RB fire, A dash, Start pause, Back view. **New in v49.0.0 (content/gameplay pack, release candidate)**: **Evolutions / Fusion** — 16 of the 22 upgrade lines form 8 evolution recipes (Barrage Storm, Phase Bulwark, Iron Citadel, Railgun, Ricochet Storm, Apex Predator, Scatter Core, Cryo Core); when both source lines reach the recipe levels, the evolution fires automatically right after a card pick (`clickCard`): one-shot effect, both source lines sealed at max (gone from the draft pool), toast `Evolution! {name}`, an `Evolved ✦ …` line on the card screen; **Custom Challenge Codes** — `TINCAN-C-<seed7>-<meta3>-<chk4>` (25 chars, Crockford Base32) encodes a 32-bit seed + 1–3 modifiers + difficulty; same code = same run; the taller code overlay adds **3 weekly picks** (rotating every ISO week) and **Random Challenge**; the only new save key `tincan.custom` stores the **best per code**; result screen Retry This Code / Copy Result / Back to Title + share text + Score Card `mode='custom'` (1200×630 PNG); gamepad result focus `reset / copy / home / card`; never writes `tincan.run` / history / best, grants no badges; all existing card / modifier / difficulty / mode values unchanged. **New in v48.1.0 (experience polish, released 2027-01-01)**: full gamepad menu focus (title / mode panel / Achievements panel / card draft / refit / pause & settings / result screen / Workshop — D-pad or left stick moves, A confirms, B goes back), the **Score Card** chip on every result screen (saves a 1200×630 PNG locally, six result types, zh/en), unlock progress + a one-line mode summary at the bottom of the mode panel, a one-time first-run hint toast, and a balance measurement study (nothing rebalanced). **Modes (v48.0.0)**: click the **Mode** chip at the bottom-left of the title screen or press `M` — Daily Challenge (challenge code `TINCAN-YYYYMMDD-XXXX`, replays of the last 7 days), Weekly Challenge, Boss Rush, Endless; 11 modifiers in total. Current version: **v49.0.0** (2027-01-01, **release candidate / local-ready — not yet published**; v48.1.0 is the latest released build). License: MIT.
