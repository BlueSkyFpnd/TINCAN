# TINCAN v47.2.0 CHANGELOG

> 发布日期：2026-12-30 · 基线：v47.1.0（`be1c4ab`；保留 `index.v47.1.0.html` 与 `dist/TINCAN-v47.1.0.zip` 可回退）
> 入口：`index.html` = `index.v47.2.0.html`（**989,736 字节**，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`）
> 构建：56 个 src 模块，scriptBytes 988,174；`<title>TINCAN · 铁罐 v47.2.0</title>`、`VER='v47.2.0'`

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| `v472`（v47.1.1 三连） | `bd77167` | `v47.1.1: first boss signatures land earlier (wind-up carry-over across phase 2)` —— 首轮签名提前 + `v47BossPhase2Init` 转场不再把 `sigCd` 重置为 P2 间隔（`min(剩余冷却, P2 间隔)`；ruins `sig2Cd` 同理）；具体数值由后两笔定稿（`wilds.lungeFirst 3.5→2.0`、`mire.subFirst 5.0→1.2` 见 `66a3988`） |
| `v472` | `b7ab57e` | `v47.1.1 balance: mire hpMul 1.00 -> 0.88 after the visibility fix (submerge now lands; model back within +-15%)`（中间试参，后被 `66a3988` 取代） |
| `v472` | `66a3988` | `v47.1.1 balance: mire subFirst 1.2 + subDur 0.90/0.75 + hpMul 0.86 (submerge lands in model and bot; all 15 rows within +-15%)` |
| `v472/pad` | `eb3d424` | `v47.2 pad: gamepad support + keyboard key rebinding`；自测 `test-pad` **98/98** |
| merge | `bd4d085` | `Merge branch 'v472/pad'`（仅 `src/snapshot.json` 冲突，取 ours 后重建） |
| `v472/access` | `cbaa4f7` | `v47.2 access: color-blind palettes + reduce flashing`；自测 `test-access` **47/47** |
| merge | `2963b4e` | `Merge branch 'v472/access'`（冲突：`index.html`、`src/snapshot.json` 重建；`01-i18n.js` 两段 `Object.assign(EN,…)` 并列保留；`02-config.js` OPT 默认合并为 `keys:keyDefaults(), cb:'off', reduceFlash:false`；`34-qa-hooks.js` 保留 `cbInfo` + pad 钩子；`36-pause-settings.js` 19 行布局 + cycle / action / toggle 绘制合并） |
| bump | `afff482` | `v47.2.0: bump version + ci-smoke anchors (gamepad, key rebinding, color-blind palettes, reduce flashing merged)` —— `src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version` → v47.2.0；`tools/ci-smoke.mjs` 锚点改 `v47.2.0` / `FB69B8D5…D157` / `989736` |

- 开发收尾时本地 main 相对 `origin/main`（`be1c4ab`）**ahead 8**；工作树干净。分支 `v472/pad`、`v472/access` 保留。发布提交另行生成，见 `docs/project/RELEASE_RECORD_v47.2.0.md`。
- 源码相对 `be1c4ab`：`git diff --stat be1c4ab..HEAD` = 22 files，**+870 / −164**（含 `index.html`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`、`tools/ci-smoke.mjs`）；其中 `src/js/` **17 个模块**有改动。`03-boss-variants.js` 为 v47.1.1 与 access 两线改动自动合并（数值 + reduceFlash 常量 / 颜色 helper 共存）。

## Added

### 手柄支持（`v472/pad` → `eb3d424`；`08-input.js` `PAD` / `pollGamepad()`，`update(dt)` 首行调用）

- **Gamepad API 标准映射**（取第一个 `gp.connected` 的 pad）：
  - 左摇杆 `axes[0]/[1]` + D-pad（button 12/13/14/15）→ 移动：死区 0.20、重标定为 0..1 幅值，摇杆与 D-pad 求和后 clamp 到长度 1；按 yaw 变换后与 WASD 同向（`PAD.mx/my` → `updatePlayer` / `tryDash` 与 WASD 同路径）。
  - 右摇杆 `axes[2]/[3]` → 瞄准：幅值 > 0.30 有效（`amag=(mag-0.30)/0.70`），方向按 yaw 变换；松开即回落鼠标 / 触屏瞄准（不写 `mouse/mw/stick`，无记忆）。
  - RT（button 7，value > 0.5 或 pressed）或 RB（button 5）→ 开火（按住持续，`firing || PAD.fire`）。
  - A（button 0）→ 冲刺（边沿一次，`tryDash()` 方向取当前摇杆 / 键位向量）；标题界面（未暂停）→ `initAudio(); startGame(WAVES_TO[S.sel])`。
  - Start（button 9）→ 暂停 / 恢复（与 KeyP / Esc 同语义；`paused && settingsFromMenu` 时退出设置；按键子面板打开时先关子面板；标题 / 车库无操作）。
  - Back / Select（button 8）→ 切换视角（与 V 相同：`OPT.yaw` 0 ↔ 40，`applyYaw`、`saveOpt`、`SFX.ui`）。
  - 标题界面 D-pad 左 / 右（14 / 15）→ 改起始波 `S.sel`（循环，仅 `S.mode==='title' && !paused`）。
  - B（button 1）→ 只记录边沿状态，当前无绑定动作。
- **边沿检测**：保存上一帧 `{a,b,start,back,up,down,left,right}.pressed`，只在 false→true 触发一次；`blur` 时 `padReset()` 清空。
- **安全**：`navigator.getGamepads` 不存在 / 抛错 / 无 connected pad / 缺 `axes` / `buttons` 字段 → 返回空状态（`padReset()`），不抛错；按钮既支持 `{pressed,value}` 也支持数字（`simPad` 注入兼容）。无手柄 / 全 0 时 PAD 全 0、`connected=false`，不消耗 `grnd()`、不写 `mouse/keys/stick/recentInput/touchMode`（确定性测试与 v46 基线逐字节一致）。
- **QA 钩子**（`34-qa-hooks.js`，只读 / 注入，不改旧钩子）：`__v46.simPad(obj|null)`、`padInfo()`、`keysInfo()`、`keysRects()`。

### 键盘按键重绑定（`v472/pad` → `eb3d424`；`02-config.js` `OPT.keys` + `08-input.js` 读取 + `36-pause-settings.js` 面板）

- **9 个动作**（`KEY_DEFS` / `OPT.keys`）：`up:'KeyW'`、`down:'KeyS'`、`left:'KeyA'`、`right:'KeyD'`、`fire:'Space'`、`dash:'ShiftLeft'`、`view:'KeyV'`、`scan:'KeyC'`、`full:'KeyF'`。
- **固定不可改**：暂停 `KeyP` / `Escape`、确认 `Space` / `Enter`。**固定别名恒存**：方向键 = 移动（`Arrow*`）、`ShiftRight` = 冲刺、鼠标左键（及触屏右半屏）= 开火。
- **面板入口**：设置面板末行（`lang` 之后）新增 `{ id:'keys', label:'按键设置', kind:'action' }`（右侧「修改 ›」）→ 点击打开子面板（`keysPanel=true`，`paused/settingsFromMenu` 不变，`SFX.ui()`）。
- **子面板**：标题「按键设置 / Controls」+ 副标题「点击动作行，再按下新按键」；9 行动作（上移 / 下移 / 左移 / 右移 / 开火 / 冲刺 / 切换视角 / 扫描线 / 全屏）左标签右键名；底部「恢复默认」「返回」两按钮；替代式整面板（不透明覆盖设置行）。
- **交互**：点动作行 → `keysCapture=id`（该行显示「按下新按键…（Esc 取消）」）；`keydown` 监听最前处理：`preventDefault`；`Esc` 取消捕获；其它（非 repeat）→ `keyBindSet`：若该 code 已绑定到另一动作 → **两动作交换绑定**；`saveOpt()`、`SFX.ui()`、结束捕获、面板保持打开。捕获期间与子面板打开期间其它键不触发游戏动作。未捕获时 `Esc` / `KeyP` 只关闭子面板；`返回` 关闭子面板；`恢复默认` 恢复 9 项默认并 `saveOpt()`；离开设置 / 暂停切换 / pad Start 清 `keysCapture`。
- **键码标签** `keyLabel(code)`：`Key*` → 去前缀、`Digit*` → 数字、`F1–F12` 原样、Space / Shift / Ctrl / Alt / Tab / Enter / Backspace、方向键 → ↑↓←→、其它原样。
- **读档校验** `normKeys`：只接受非空字符串（长度 ≤ 40）；缺失补默认；未知动作丢弃；`keys` 非对象（字符串 / 数组 / null）→ 全默认；旧档无 `keys` → 全默认；坏 JSON 不崩。`saveOpt()` 整包写入 `tincan.opt`（`keys` 天然持久化）。
- **i18n**：`01-i18n.js` 末尾独立 `Object.assign(EN,{…})` 块 13 条（按键设置 / 修改 › / 点击动作行，再按下新按键 / 上移 / 下移 / 左移 / 右移 / 开火 / 切换视角 / 扫描线 / 全屏 / 按下新按键…（Esc 取消） / 恢复默认；冲刺 / 返回 复用既有词条）。

### 色弱配色（`v472/access` → `cbaa4f7`；`06-art-tokens.js` `CB_PAL` / `applyCbMode()`）

- **`OPT.cb` 三态**：`'off' | 'rg' | 'by'`；`CB_PAL = { rg: { enemyAlert:'#FF4DA6' }, by: { enemyAlert:'#FF2E63' } }`（rg 红绿色弱 → 品红；by 蓝黄色弱 → 玫瑰红）。
- **只覆盖 `enemyAlert`**（敌方 / 预警专色）；`enemyCore` / `alertHot`（敌弹白芯）保持原值（`alertHot` 三画风恒为 `#FFFFFF`）。`applyCbMode()` 从 `_cbBaseTok` 记录 / 还原各画风原始 `enemyAlert`（forge `#FF4D5E` / gilded `#FF3B4A` / steel `#E04A52`），`ART.tok` 与 `ART_DEFS[ART_KEY].tok` 同一对象，off 时还原为各自 base，不永久污染 `ART_DEFS`。
- **随 token / helper 变化的位置**：`03-boss-variants.js`（预警线 / 通道 / 旋臂 / 蓄力环 / 地面区描边读 `ART.tok.enemyAlert` 即时生效；15% 红底 → `cbAlertFill(0.15)`；加色辉光 → `cbAlertGlowRGB(hot)`）、`20-main-update.js`（悬赏入场环）、`23-extrude3d.js`（2D 回退狙击线 / 蓄力环；敌弹硬编码 `rgba(255,120,140,0.44)` / `#ffc0cc` → `cbEnemyShot('trail',0.44)` / `cbEnemyShot('body')`）、`24-draw-tank.js`（2D 敌弹拖尾 0.42 → `cbEnemyShot`）、`51-overlay2d.js` 与 `52-main-draw.js`（GL 叠加层 / 2D 出生预警环、狙击线、BOSS 环读 token + `cbAlertFill(0.15)`）。
- **GL 即时生效**：`38-webgl-core.js` 新增 `glApplyAlertColors()` —— 重算 `GL.be` / `GL.bf.material.color` 与 `GL.fx.cEnergy/cCore/cEnemy`（与初始化公式一致；不重建 GL、不重编译材质、对象恒等）；`applyCbMode()` 末尾 `try{ glApplyAlertColors() }catch{}`（06 初始化时 GL 尚在 TDZ，安全跳过）。`?gl=1` 启动时 06 初始化先于 `enableGL()`，GL 初始化直接读到覆盖后的 token。
- **设置行**「色弱配色」cycle：关 / 红绿色弱 / 蓝黄色弱（EN：OFF / Red-green / Blue-yellow）；`optSet('cb',d)` 循环 `off→rg→by→off` 并调用 `applyCbMode()` 后 `saveOpt()`。读档 `if(o.cb !== 'rg' && o.cb !== 'by') o.cb='off'`。
- **色板依据**：`tests-access/cvd-sim.mjs`（Machado 2009 严重度 1.0 矩阵、线性 sRGB、Lab CIE76 ΔE）—— 原警示红 deutan 下 vs 玩家琥珀 ΔE 仅 28.0 / 30.2 / 27.8，rg 品红 65.2 / 72.4 / 60.6（protan 88.3 / 98.5 / 83.9），by 玫瑰红 tritan 下 47.1 / 58.0 / 47.1。
- **i18n**：`Object.assign(EN,{ 色弱配色, 减少闪屏, 红绿色弱, 蓝黄色弱 })` 4 条。**QA 钩子**：`__v46.cbInfo()`。

### 减少闪屏（`v472/access` → `cbaa4f7`；`OPT.reduceFlash` 布尔，默认 false）

- **`54-theme-ambient-events.js`**：全屏白闪（`flashA` 加色叠层）开启时不绘制（`flashA` 赋值 / 衰减不变，仅绘制点门控）；泥沼主题雷光（th=2，每 9.5s 双脉冲）去掉全屏 `rgba(130,220,190,0.10*fl)` 洗屏，保留就地闪电折线。
- **telegraph / 预警亮芯 8 处 sin 振荡 → 常量**：`03-boss-variants.js` `v47BDrawLanes` / `v47BDrawLaneChannel`（`0.88+0.12*abs(sin(S.t*26))` → 0.95）、`v47BDrawArms`（`0.86+0.14*…` → 0.95）；`23-extrude3d.js` 2D 回退狙击瞄准线白芯（→ 0.95）、玩家无敌护盾 sheen `k1`（`0.5+0.5*sin(S.t*26)` → 0.5）；`51-overlay2d.js` GL 叠加层出生预警环（`0.86+0.14*abs(sin(S.t*22))` → 0.93）与狙击线白芯（→ 0.95）；`52-main-draw.js` 2D 出生预警环（→ 0.93）。
- 所有门控均为 `OPT.reduceFlash ? 常量 : (原表达式)` 或 `&& !OPT.reduceFlash` 绘制跳过；默认 false 时表达式逐字符等价。`OPT.shake`（屏幕震动）与 `OPT.crt`（扫描线）语义未改。
- **设置行**「减少闪屏」toggle（EN：Reduce Flashing / ON / OFF）；读档 `o.reduceFlash = !!o.reduceFlash`。

### 设置面板 16 → 19 行（合并后）

- 19 行顺序：`vol, music, shake, crt, sticks, assist, cb, reduceFlash, ui, zoom, warm, themeAmt, tilt, yaw, perf, gl, diff, lang, keys`（`assist` 之后插入 `cb`、`reduceFlash`；`lang` 之后插入 `keys`）。
- `pauseLayout()`：`ph = min(600, H-(compact?16:40))`（上限 520→600）、`rh = Math.max(compact?13:18, 可用高度/19)`；`drawPause` 字号按行高封顶（`Math.floor(r.h-4)`）。
- 5 视口实测（1280×720 / 960×630 / 780×690 / 960×600 非 compact `rh≈21.79`；640×360 compact `rh≈15.42`）：全部行在面板内、不重叠、可点（pad 与 access 两套测试均验证）。

### 平衡（v47.1.1 三连，`03-boss-variants.js`）

- `wilds.lungeFirst 3.5 → 2.0`；`mire.subFirst 5.0 → 1.2`、`mire.subDur 1.15 → 0.90`、`mire.subDur2 0.95 → 0.75`、`mire.hpMul 1.00 → 0.86`；`v47BossPhase2Init` 转场 `sigCd = min(剩余冷却, P2 间隔)`（ruins `sig2Cd` 同理），`e.tele=null` 打断语义不变。
- 工作区产物（不进公开仓库）：`v48/v471/balance/v4711/V4711_NOTE.md`（以它为准；同目录 `TTK_REPORT.md` 叙述文字为脚本内嵌旧文，已过时）、`v48/v472/balance/`（最终候选复跑，数值与 v47.1.1 一致）。

## Changed

- **版本 / 构建**：`src/template.html` `<title>` → `TINCAN · 铁罐 v47.2.0`；`src/js/00-core.js` `VER='v47.2.0'`；`src/manifest.json` `version` → `v47.2.0`，统计刷新（56 模块、scriptBytes 988,174）；`node tools/build.mjs` 重建 `index.html`（989,736 B / `FB69B8D5…D157`）。
- **输入语义**：移动键读取改为 `keyFor('left'|'right'|'up'|'down') || Arrow*`（`10-movement-dash.js` `tryDash`、`12-player.js` `updatePlayer`）；冲刺 `keyFor('dash') || ShiftRight`；开火 `keys[keyFor('fire')] || PAD.fire`（+ 鼠标 / 触屏照旧）；扫描线 `keyFor('scan')`、视角 `keyFor('view')`、全屏 `keyFor('full')`、标题左右 `keyFor('left'/'right') || ArrowLeft/ArrowRight`。
- **`02-config.js`**：`const OPT` 前新增 `KEY_DEFS`（9 动作默认键）、`KEY_ROWS`（9 行标签）、`keyDefaults()`、`normKeys(raw)`、`keyFor(action)`、`keyLabel(code)`；`OPT` 字面量末尾追加 `keys:keyDefaults()`、`cb:'off'`、`reduceFlash:false`；读档后 `o.keys = normKeys(o.keys)`、`o.cb` 归一、`o.reduceFlash = !!o.reduceFlash`。
- **`08-input.js`**：`keydown` 监听最前插入 `if(keysPanel){…}` 分支；`blur` 末尾加 `padReset()`；新增 `PAD` / `PAD_SIM` / `padPrev` / `padReset()` / `padBtn(gp,i)` / `pollGamepad()`。
- **`20-main-update.js`**：`update(dt)` 第一行 `pollGamepad();`（在 `PORTRAIT` / `paused` 早退之前，每帧一次；暂停 / 选卡 / 标题也轮询边沿）。
- **`06-art-tokens.js`**：新增 `CB_PAL`、`_cbBaseTok`、`cbAlertFill` / `cbAlertGlowRGB` / `cbEnemyShot`、`applyCbMode()`。
- **`38-webgl-core.js`**：新增 `glApplyAlertColors()`（重算 `GL.be` / `GL.bf` 材质色与 `FX.cEnergy/cCore/cEnemy`）。
- **`34-qa-hooks.js`**：`Object.assign(window.__v46,{ simPad, padInfo, keysInfo, keysRects, cbInfo })`（不改旧字段）；`__v47` 块未动。
- **测试锚点**：`tools/ci-smoke.mjs` → `EXPECTED_VERSION 'v47.2.0'`、SHA `FB69B8D5…D157`、BYTES `989,736`。
- **QA 适配（非产品改动）**：qa_daily T7 由「暂停布局与 v46 基线逐字节相等」改为「整备 btn/chips 与基线一致 + 暂停动作 id / jump 键集不变」；qa_i18n A7 / A7b 由 16 行 → 19 行并补新 EN 标签（Color-blind Palette / Reduce Flashing / Controls）；pad（17→19 行、ROOT→release、cdp 路径）、access（ROOT→`github-publish`、S1 版本断言 → v47.2.0）、boss3（`MUL.mire 0.86`、T4a hpEx×0.86、T4b subDur 0.90、T4f P2 subDur 0.85）、elite / armory2（版本 token）均只改校验口径；日志 `v48/v472/logs-r1/`。
- **文档（发布批次）**：新增 `docs/RELEASE_NOTES_v47.2.0.md`、`docs/CHANGELOG_v47.2.0.md`、`docs/KNOWN_LIMITATIONS_v47.2.0.md`、`docs/ROLLBACK_v47.2.0.md`、`docs/perf/PERF_SUMMARY_v47.2.0.md`；更新 `README.md`、`README.en.md`；`docs/GAMEPLAY_zh.md` 末尾追加 v47.2.0 小节；`docs/ITCH_PAGE.md` 追加 §19；`docs/project/RELEASE_RECORD_v47.2.0.md` 由发布负责人发布后记录。`docs/ENGINEERING_zh.md` 无需改（模块数未变）。
- **PWA**：根 `manifest.json` name / description → v47.2.0；`sw.js` `CACHE='tincan-v47.2.0'`、`CORE` 指向 `./index.v47.2.0.html`（旧缓存 `tincan-v47.1.0` 在 activate 时清）；复制 `index.html` → `index.v47.2.0.html`。

## Fixed

- **BOSS 首轮签名被二阶段转场吞掉**（v47.1.0 TTK 报告 §10 观察项 → v47.1.1 三连）：`v47BossPhase2Init` 原先 `e.sigCd = P2 间隔` 重置且 `e.tele=null`，greedy 中位构筑战斗秒仅 1.7–5.1s，wilds（3.5+0.85s）与 mire（5.0s）首轮签名常被整段吃掉。修复后 mire 首轮下潜（`subFirst 1.2`）在 P2 之前落地、转场不再吞已累计计时；荒原头狼首轮扑击提前（`lungeFirst 2.0`，2.0+0.85≈2.85s 出扑击）。
- **复跑数据**：TTK 主表 15 行全部在 ±15%（forge +8.0、ruins −10.0、wilds −14.9 / −14.5 / −14.5、mire +13.3 / +8.1 / +6.2、sand 0.0；max 14.9% Easy/w30/wilds）；随机构筑 15 行在带；bot wilds +11.9 / +8.5 / +13.6%、mire −1.5 / −2.1 / +0.4%，mire 下潜占比 8.06% / 7.44% / 6.05%（v47.1.0：0% / 0% / 6.37%），hits/tick 1.91 vs 2.18；模型里 mire 有效 HP 17,576 / 18,631 / 17,928 vs HP 13,339 / 14,821 / 14,524。
- **被否的中间调参（如实）**：`hpMul 0.88 + subFirst 2.5`（greedy 中位在机制前击杀 BOSS，有效 HP≈HP）→ 否；`subFirst 1.2 + hpMul 0.80`（bot Easy −18.4% 超下限）→ 否；最终 `subFirst 1.2 + subDur 0.90 / 0.75 + hpMul 0.86`。
- **合并冲突**：`2963b4e` 解决 6 个文件（`index.html` / `src/snapshot.json` 重建、`01-i18n.js` 两段 EN 块并列、`02-config.js` 三新键合并、`34-qa-hooks.js` 保留 `cbInfo` + pad 钩子、`36-pause-settings.js` 19 行布局与绘制合并）。
- **无真实产品缺陷**：全部失败项均为测试脚本过期假设（16 行硬编码、布局与 v46 基线逐字节相等、版本 token）或夹具，已适配并记录。

## Compatibility

- **存储键与格式**：无新增存储键；`tincan.run` 仍 `v:2`；`tincan.opt` 追加 `keys` / `cb` / `reduceFlash` 三个可选字段（旧档缺省 = 默认键位、`cb='off'`、`reduceFlash=false`）。
- **零行为变化**：不改键位、无手柄、默认关时行为与 v47.1.0 一致 —— integration 1.3–1.5 对 v46.0.0 基线逐字节确定性签名通过；access 线默认路径对 `bd77167` 基线的确定性签名逐字节一致；`?auto=1` demo 自动机不受键位 / 手柄影响。
- **回退到 v47.1.0**：v47.1.0 读档只取自己认识的字段，`keys` / `cb` / `reduceFlash` 被忽略（不崩）；键位恢复默认、色弱 / 减闪回到关、手柄不被识别；若在 v47.1.0 期间保存过设置（`saveOpt` 整包写回 OPT），这三项会从 `tincan.opt` 中消失，再次升级到 v47.2.0 后需重新设置一次。详见 [docs/ROLLBACK_v47.2.0.md](ROLLBACK_v47.2.0.md)。
- **PWA 缓存名**：`tincan-v47.1.0` → `tincan-v47.2.0`（旧缓存 activate 时清）。
- 每日挑战规则、成就（11 个）、Heat 1–10、波间事件、军械库 11 件、BOSS 波次与机制均未变。
- 回退见 [docs/ROLLBACK_v47.2.0.md](ROLLBACK_v47.2.0.md)；限制见 [docs/KNOWN_LIMITATIONS_v47.2.0.md](KNOWN_LIMITATIONS_v47.2.0.md)。

## 验证

- `node tools/build.mjs --check` PASS（bytes=989736 sha256=FB69B8D5… modules=56）；`node --test tools/build.test.mjs` **5/5**。
- `v48/v472/eng/verify-v472.mjs`（对最终候选）：**ALL PASS** —— qa_daily **87/87**、qa_i18n **132/132**、ci-smoke **13/13**；仓库根 `node tools/ci-smoke.mjs` 独立实跑 **13/13** PASS。
- 特性 / 集成 QA（对同一最终候选，日志 `v48/v472/logs-r1/`）：pad **98/98**、access **47/47**、boss3 **94/94**、elite **58/58**、armory2 **99/99**、integration **64/64**、extra **26/26**。
- TTK：`ttk-sim` 对最终候选复跑（`v48/v472/balance/`）与 v47.1.1 一致 —— 15 行全在 ±15% 内；bot mire 下潜占比 8.06 / 7.44 / 6.05%、wilds +11.9 / +8.5 / +13.6%。
- 性能（60s live，2560×1600 GL，demo，seed 43，空载复测）：avgFps **236.01**、p99.9 **37.6 ms**、max **166.6 ms**、frames **14,222**、wave 6、kills 29、pageErrors **0**；v47.1.0 基线 235.95 / 37.4 ms / 175.1 ms / 0（持平）。首跑 125.78 / 70.9 / 333.4 属环境争用，空载复测恢复（`perf/raw/v47.2-release-r1.*` 首跑、`v47.2-release-b-r1.*` 复测）。
- 发布打包遗留（根 `manifest.json` / `sw.js` / `index.v47.2.0.html` 副本 / `dist/TINCAN-v47.2.0.zip` / itch 包）由发布批次统一刷新，不属于代码变更；v47.2.0 的 zip 字节数与 SHA-256 见 GitHub Release `v47.2.0` 与 `docs/project/RELEASE_RECORD_v47.2.0.md`。

## 模块改动索引（相对 `be1c4ab`）

| 模块 | 所属线 | 改动要点 |
|---|---|---|
| `00-core.js` | bump | `VER='v47.2.0'` |
| `01-i18n.js` | pad + access | EN 词典追加：按键设置 / 修改 › / 动作名 / 捕获提示（13 条）+ 色弱配色 / 减少闪屏 / 红绿色弱 / 蓝黄色弱（4 条） |
| `02-config.js` | pad + access | `KEY_DEFS` / `KEY_ROWS` / `keyDefaults()` / `normKeys()` / `keyFor()` / `keyLabel()`；`OPT.keys`、`OPT.cb`、`OPT.reduceFlash` 默认与读档校验 |
| `03-boss-variants.js` | v47.1.1 + access | 数值（`lungeFirst` / `subFirst` / `subDur` / `subDur2` / `hpMul`）+ 转场 `sigCd=min(剩余, P2 间隔)`；预警亮芯 sin → reduceFlash 常量；`cbAlertFill` / `cbAlertGlowRGB` |
| `06-art-tokens.js` | access | `CB_PAL` / `_cbBaseTok` / `applyCbMode()`（`ART.tok.enemyAlert` 三画风覆盖 / 还原）+ `cbAlertFill` / `cbAlertGlowRGB` / `cbEnemyShot` |
| `08-input.js` | pad | `PAD` / `PAD_SIM` / `padReset()` / `pollGamepad()`；keydown 顶部按键子面板分支 + 绑定键读取；blur 清 pad |
| `10-movement-dash.js` | pad | `tryDash` 方向读绑定键 + `PAD.mx/my` 覆盖（同一 yaw 旋转） |
| `12-player.js` | pad | 移动读绑定键 + PAD；`PAD.aim` 覆盖瞄准 `want`；`firing` 加绑定开火 + `PAD.fire` |
| `20-main-update.js` | pad | `update(dt)` 首行 `pollGamepad()` |
| `23-extrude3d.js` | access | 2D 回退狙击线 / 蓄力环读 token；敌弹硬编码色 → `cbEnemyShot`；reduceFlash 常量（狙击线白芯 / 无敌护盾 sheen） |
| `24-draw-tank.js` | access | 2D 敌弹拖尾 / 弹体 → `cbEnemyShot` |
| `34-qa-hooks.js` | pad + access | `simPad` / `padInfo` / `keysInfo` / `keysRects` / `cbInfo` |
| `36-pause-settings.js` | pad + access | ROWDEF 19 行（`cb`、`reduceFlash`、`keys`）；`pauseLayout` ph 600 / rh 13 / 18；按键子面板（`keysPanelLayout` / `keyBindSet` / `clickKeysPanel` / `drawKeysPanel`）；cb cycle 文案 / reduceFlash toggle |
| `38-webgl-core.js` | access | `glApplyAlertColors()` 刷新 `GL.be` / `GL.bf` 材质色与 `FX.cEnergy/cCore/cEnemy` |
| `51-overlay2d.js` | access | GL 叠加层出生预警环 / 狙击线 / BOSS 环读 token + `cbAlertFill(0.15)`；reduceFlash 常量 |
| `52-main-draw.js` | access | 2D 出生预警环读 token + `cbAlertFill(0.15)`；reduceFlash 常量 |
| `54-theme-ambient-events.js` | access | 全屏白闪与泥沼雷光全屏洗屏 `!OPT.reduceFlash` 门控（就地闪电折线保留） |

（另：`src/template.html`、`src/manifest.json`、`src/snapshot.json`、`index.html`、`tools/ci-smoke.mjs`。）

## 验证口径备注

- 特性 QA 套件适配副本在 `v48/v472/qa-merged/{pad,access,boss3,elite,armory2}/`，原始报告在 `v48/v472/tests-pad/REPORT.md`、`v48/v472/tests-access/REPORT.md`（worktree 期版本，行数为 17 / 18 行中间态）；正式口径以最终候选上的 19 行与 `v48/v472/logs-r1/` 为准。
- TTK 报告：`v48/v471/balance/v4711/V4711_NOTE.md`（v47.1.1 口径）与 `v48/v472/balance/`（最终候选复跑，数字一致）；自动生成的 `TTK_REPORT.md` 内嵌叙述为 v47.1.0 旧文，已过时。
- 性能数据：`v48/v472/perf/raw/v47.2-release-b-r1.*`（空载复测，正式引用）与 `v47.2-release-r1.*`（首跑，环境争用，仅作如实记录）；摘要见 [docs/perf/PERF_SUMMARY_v47.2.0.md](perf/PERF_SUMMARY_v47.2.0.md)。
