# TINCAN v47.2.0 发布记录

> 发布日期：2026-12-30（Asia/Shanghai；itch/GitHub 操作跨至 12-31 00:0x）｜ 类型：手感/无障碍 + 平衡补丁（含 v47.1.1 BOSS 可见性校准）
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v47.2.0

## 发布物

| 项 | 值 |
|---|---|
| 发布提交 | **`25dc1944db8ed7b5d8a5b1ec1a6ce6edf5c65223`**（`25dc194`）`Release TINCAN v47.2.0: gamepad support, key rebinding, colour-blind palettes, Reduce Flashing + boss visibility tuning`（13 files changed，+16,459/−65） |
| 之前提交（bump/开发收尾） | `afff482`（bump v47.2.0 + ci-smoke 锚点）；合并 `bd4d085`（pad）、`2963b4e`（access）；支线 `eb3d424`（pad）、`cbaa4f7`（access）；v47.1.1 三连 `bd77167` / `b7ab57e` / `66a3988` |
| 基线（已发布 v47.1.0） | 远端先前 `origin/main` = `be1c4ab` |
| 入口 `index.html` / `index.v47.2.0.html` | **989,736 字节**，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`（单文件、离线；`<title>TINCAN · 铁罐 v47.2.0</title>`，`VER='v47.2.0'`；56 个 src 模块，scriptBytes 988,174） |
| `dist/TINCAN-v47.2.0.zip`（离线包 / Release 资产） | **1,085,320 字节**，SHA-256 `A30FB61126A18361149FF7D7AE961157C4D71AEA653508A0A24F19BB76702898`，17 条目，未压缩 2,836,176 B |
| `tincan-html5-v47.2.0.zip`（itch HTML5 包） | **1,030,981 字节**，SHA-256 `929A558D1EB1ED84926700895BDA137DF28015EAA04E5D3271493D181CB52BDD`，11 条目，未压缩 2,730,085 B |
| 包清单 | `v48/v472/publish/dist-manifest.json`、`v48/v472/launch/itch-html5-build/build-manifest.json`（逐条 bytes/压缩后/CRC/SHA-256） |
| PWA | 根 `manifest.json` → `TINCAN 铁罐 v47.2.0`；`sw.js` `CACHE='tincan-v47.2.0'`、`CORE` 含 `./index.v47.2.0.html`、导航回退 `./index.v47.2.0.html` |
| 文档 | `docs/RELEASE_NOTES_v47.2.0.md`(178 行)、`CHANGELOG_v47.2.0.md`(148)、`KNOWN_LIMITATIONS_v47.2.0.md`(80)、`ROLLBACK_v47.2.0.md`(52)、`perf/PERF_SUMMARY_v47.2.0.md`(62)；`README.md`(212)、`README.en.md`(359)、`docs/GAMEPLAY_zh.md`(350)、`docs/ITCH_PAGE.md`(468，§19 已回填) |
| 保留回退 | 根 `index.v47.1.0.html`（968,929 B / `452159BC…A4B2`，线上仍 200）、`index.v47.0.0.html` 等；`dist/TINCAN-v47.1.0.zip` 与 Release `v47.1.0` 保留 |

## 版本构成（相对 v47.1.0）

- **A · v47.1.1 BOSS 手感可见性**：`wilds.lungeFirst 3.5→2.0`；`mire.subFirst 5.0→1.2`、`subDur 1.15→0.90`、`subDur2 0.95→0.75`、`hpMul 1.00→0.86`；`v47BossPhase2Init` 转场不再重置已累计签名计时（`sigCd = min(剩余, P2 间隔)`；ruins `sig2Cd` 同）。TTK 复跑：15 行全在 ±15%（forge +8.0、ruins −10.0、wilds −14.9/−14.5/−14.5、mire +13.3/+8.1/+6.2、sand 0.0；max 14.9% Easy/w30/wilds）；bot：mire −1.5/−2.1/+0.4%、下潜占比 8.06%/7.44%/6.05%（v47.1.0 为 0/0/6.37%），wilds +11.9/+8.5/+13.6%。
- **B1 · 手柄**：标准映射——左摇杆+D-pad 移动、右摇杆瞄准（松手回落鼠标）、RT/RB 开火、A 冲刺、Start 暂停、Back 切视角；标题 D-pad 选波/A 开始。
- **B2 · 按键重绑定**：`OPT.keys` 9 个动作（up/down/left/right/fire/dash/view/scan/full；默认 W/S/A/D、Space、ShiftLeft、V、C、F）；设置「按键设置」子面板：捕获、Esc 取消、冲突交换、恢复默认、返回；固定：暂停 P/Esc、确认 Space/Enter；别名：方向键、ShiftRight、鼠标左键。存 `tincan.opt`。
- **B3 · 色弱配色**：`OPT.cb` off/rg/by；rg `enemyAlert→#FF4DA6` 品红、by `→#FF2E63` 玫瑰红；仅 `enemyAlert`；2D+GL 即时（`glApplyAlertColors` 刷新 `GL.be` 材质色与 `FX.cEnemy`）。
- **B4 · 减少闪屏**：`OPT.reduceFlash`；全屏白闪（`flashA` 叠层）与泥沼雷光洗屏不绘制；telegraph/预警亮芯 8 处 sin 振荡→常量（0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5）。`OPT.shake`/`OPT.crt` 独立不变。
- **设置面板 16 → 19 行**（`cb`、`reduceFlash` 在 assist 之后；`keys` 在 lang 之后）；`ph=min(600, H-(compact?16:40))`、`rh=max(compact?13:18, 可用/19)`；5 视口（1280×720/960×630/780×690/960×600/640×360）不溢出、可点、标签齐全。
- **兼容性**：无新增存储键；`tincan.run` 仍 `v:2`；旧 `tincan.opt` 缺 `keys/cb/reduceFlash` → 默认行为同 v47.1.0（integration 1.3–1.5 对 v46.0.0 基线逐字节确定性签名通过）。

## 发布前 QA（对最终候选 989,736 B / `FB69B8D5…`）

| 套件 | 结果 |
|---|---|
| `build --check` / `build.test` / 仓库根 `ci-smoke` | PASS / 5/5 / 13/13 |
| verify-v472（qa_daily + qa_i18n + ci-smoke） | ALL PASS：87/87、132/132、13/13 |
| pad / access | 98/98 / 47/47 |
| boss3 / elite / armory2 | 94/94 / 58/58 / 99/99 |
| integration / extra | 64/64 / 26/26 |
| TTK（最终候选） | 15 行 ±15% 内（同 A） |
| 性能 60s live（空载复测） | avgFps 236.01、p99.9 37.6ms、max 166.6ms、frames 14,222、wave 6、pageErrors 0（首跑 125.78/70.9/333.4 为环境争用） |

日志：`v48/v472/logs-r1/`；报告：`v48/v472/REPORT.md`。

## 发布步骤（用户确认「发布」后由 Lead 执行）

1. 根 `manifest.json`（v47.2.0）、`sw.js`（`tincan-v47.2.0` / `./index.v47.2.0.html`）；复制 `index.html` → `index.v47.2.0.html`。
2. 文档（release-docs-v472 子代理）：五份 v47.2.0 文档 + README×2 + GAMEPLAY_zh + ITCH_PAGE §19。
3. 打包 `v48/v472/publish/build-v472-zips.mjs` → `dist/TINCAN-v47.2.0.zip` + `v48/v472/launch/itch-html5-build/tincan-html5-v47.2.0.zip`（回读校验 + 锚点校验）。
4. 提交推送 main → Actions/Pages → 线上核对 → 真机冒烟。
5. GitHub Release `v47.2.0`（资产 `dist/TINCAN-v47.2.0.zip`）；仓库描述更新。
6. itch：上传 HTML5 包（browser play）与离线包（Executable：Win/Linux/macOS），删除旧 v47.1.0 两包；描述 `v48/v472/launch/ITCH_DESCRIPTION_v5.html`；下载与安装说明更新；发 Devlog（`v48/v472/launch/DEVLOG_v47.2.0.md` / `DEVLOG_BODY_v47.2.0_EN.html`，封面 `cover-1200x630.png`）。

## 发布后核验（2026-12-31 00:05–00:20 Asia/Shanghai，Lead）

### GitHub

- **推送**：`be1c4ab..25dc194 main -> main`（第一次 git push 失败：`schannel: failed to receive handshake, SSL/TLS connection failed`；重试一次成功，push_exit=0）。
- **Actions `smoke`**：run **`52785611175`** @`25dc194` → **success**（排队约 10 分钟后被 runner 取走；job `smoke` 步骤：Checkout / Setup Node 22 / **Source/build consistency + build snapshot tests (E: src/ → index.html)** / Show browser / **Headless smoke** / Upload smoke screenshot 全部 success）。
- **Pages**：`built @ 25dc1944db8ed7b5d8a5b1ec1a6ce6edf5c65223`（created 2026-12-30T15:54:29Z；22:04 前后完成）。
- **线上入口**（curl -L 经 Clash）：
  - `index.html` → **200，989,736 B，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`**（与本地一致）
  - `index.v47.2.0.html` → 200，989,736 B，同哈希；`index.v47.1.0.html` → 200，968,929 B（回退入口）
  - `manifest.json` → `"name": "TINCAN 铁罐 v47.2.0"`；`sw.js` → `CACHE='tincan-v47.2.0'`、CORE 含 `./index.v47.2.0.html`、无 v47.1.0 残留
  - `dist/TINCAN-v47.2.0.zip` → 200，1,085,320 B
- **线上真实浏览器冒烟**（`v48/v472/shared/live-check-v472.mjs`，headless 1280×720，`?auto=1&gl=1&wave=1&seed=43&lang=en`）：`mode=play, wave=1, score=0, ver=v47.2.0, lang=en, title="TINCAN v47.2.0", docLang=en, renderGL=true, isDaily=false, heat=0, sw=true`，`exceptions=[]`，`consoleErrors=[]`；截图 `v48/v472/shared/live-v47.2-en.png`（824,338 B）。
- **GitHub Release**：`v47.2.0` — name `TINCAN v47.2.0`，**Latest**，draft=false，prerelease=false，target `25dc1944db8ed7b5d8a5b1ec1a6ce6edf5c65223`；资产 `TINCAN-v47.2.0.zip` **1,085,320 B**，digest `sha256:a30fb61126a18361149ff7d7ae961157c4d71aea653508a0a24f19bb76702898`（与本地 ZIP 一致）；说明 = `docs/RELEASE_NOTES_v47.2.0.md`（12,151 字符）。URL：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v47.2.0
- **仓库描述**：`TINCAN · 铁罐 — 正交俯视坦克 Roguelite（单文件 HTML，离线可玩，中英双语；v47.2.0：5 主题 BOSS、精英悬赏、Heat 与军械库 11 件、手柄与按键重绑定、色弱配色与减少闪屏）`。

### itch.io（Chrome 窗口 85336212，编辑页 5827200；窗口原本全部最小化，操作后已最小化还原）

- **HTML5 包**：`tincan-html5-v47.2.0.zip` 上传成功（页面显示 1,007kb，`Success`），勾选「该文件将在浏览器中运行」（保存并刷新后旧行勾选已转移）。
- **离线包**：`TINCAN-v47.2.0.zip` 上传成功（页面显示 1mb，`Success`），类型 Executable，平台勾选 Windows / Linux / macOS（未勾「在浏览器中运行」）。
- **旧包删除**：`TINCAN-v47.1.0.zip` 与 `tincan-html5-v47.1.0.zip` 已在编辑页删除（勾选确认 → Delete）；刷新后旧包名不在页面/文档中，仅剩 v47.2.0 两件。
- **页面描述**：`v48/v472/launch/ITCH_DESCRIPTION_v5.html`（23,920 字符）经 Redactor HTML 源模式整体替换并保存；刷新后核对：含 `New in v47.2.0`、「同一份 v47.2.0」、Gamepad / Keyboard rebinding / Colour-blind palettes / Reduce Flashing 段；无「同一份 v47.1.0」与旧包名残留。公开页匿名 curl：http 200（51,505 B），含 `TINCAN-v47.2.0.zip`、`New in v47.2.0`、`Gamepad support`、`Keyboard rebinding`、`Colour-blind palettes`、`Reduce Flashing`、`html_embed_widget`、`Run game`；不含 `TINCAN-v47.1.0.zip`。
- **下载与安装说明**：已更新为 v47.2.0 文本（浏览器版 v47.2.0；离线 `TINCAN-v47.2.0.zip` / `index.v47.2.0.html`）；刷新后核对：`v47.2.0 browser build loads in-page`、`download TINCAN-v47.2.0.zip`、`index.v47.2.0.html` 均在，旧 v47.1.0 文本/包名/入口名全无。
- **页内 Run game 实测**：公开页点击 embed 的 Run game → 加载出 TINCAN 标题界面（HEAT 0 已解锁、继续·第 65 波（同源旧档）等）；点击标题「设置」→ 设置面板 19 行可见（含 色弱配色 / 减少闪屏 / 按键设置）→ 确认 itch HTML5 即 v47.2.0。
- **Devlog**：已发布 — **https://cest.itch.io/tincan/devlog/1939498/tincan-v4720-is-out-gamepad-support-key-rebinding-colour-blind-palettes-and-reduce-flashing**（标题 `TINCAN v47.2.0 is out — gamepad support, key rebinding, colour-blind palettes and Reduce Flashing`；类型 General Update or Announcement；封面 `cover-1200x630.png`；Comments 开；Visibility Published；正文 = `DEVLOG_BODY_v47.2.0_EN.html`（3,728 字符）；Devlog 页匿名 curl 200（30,136 B），`<title>` 含该标题且正文含 Gamepad support / Keyboard rebinding / Colour-blind palettes / Reduce Flashing / releases/tag/v47.2.0）。无 sticky 选项，未置顶（同前）。

## 已知残余 / 备注

- 手柄仅覆盖局内 + 标题；选卡/整备/车间/面板等菜单仍需鼠标/触屏/键盘；无实体手柄实测（仅 `simPad` 注入 + 标准映射代码路径）；新手引导文案仍写 WASD/Shift（改键不动态更新）；色弱仅重映射 `enemyAlert` 一族；减少闪屏覆盖白闪/雷光/8 处 sin 振荡，其余低频脉冲未逐一改造；设置 19 行在 640×360 行高约 15.4px 偏密（已测不重叠、可点）；wilds 在 greedy 极端构筑（约 2.3 战斗秒）下仍可能来不及扑击（观察项）。
- itch 的浏览器版与离线包为不同 origin，存档互不相通（既有行为）。
- 发布提交后本记录与 `docs/ITCH_PAGE.md` §19 的回填以文档提交推送（`docs: record v47.2.0 release`），不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`；线上入口指纹保持不变：
  - **文档回填提交** `b8d5fc0` `docs: record v47.2.0 release (release record + itch record)`（2 files changed，+97/−13）已推送；Actions run `52789126040` **success**、Pages `built@b8d5fc0`；线上 `index.html` 二次核对 2026-12-31 00:14 → 200 / 989,736 B / `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`（未变）；本记录线上 200（12,040 B）。
