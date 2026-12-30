# TINCAN v47.1.0 发布记录

> 发布日期：2026-12-30（Asia/Shanghai）｜ 类型：内容补齐 + 平衡校准（v47.0.0 的补完版）
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v47.1.0

## 发布物

| 项 | 值 |
|---|---|
| 发布提交 | **`56a4c875fc0b8bfbd860dfbe212b95953164fd58`**（`56a4c87`）`Release TINCAN v47.1.0: all five themed bosses, Elite Bounty, Armory phase 2, TTK tuning`（13 files changed，+15,991/−73） |
| 上一提交（开发收尾） | `3e115945235a2c5b8927b7f5544f5ed96df04de9` `v47.1.0: 5/5 themed bosses, Elite Bounty (P1), Armory phase 2, TTK tuning` |
| 基线（v47.0.0 + E） | `ae1758e9fc134c378beeae5994158fce1b879224` |
| 支线提交（worktree，已合并） | `v471/boss` `a8e8664`；`v471/events` `da21795`；`v471/armory` `0ceb2ef`；合并 `22c4624`（armory）、`b4fc913`（boss） |
| 入口 `index.html` / `index.v47.1.0.html` | **968,929 字节**，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`（单文件、离线、无新外部资源；`<title>TINCAN · 铁罐 v47.1.0</title>`，`VER='v47.1.0'`；56 个 src 模块，scriptBytes 967,367） |
| `dist/TINCAN-v47.1.0.zip`（离线包 / Release 资产） | **1,050,528 字节**，SHA-256 `F87AB21E31DE4276A4F3958E5D8F92C6957425B3ED312DE484C689EEA6814483`，17 条目，未压缩 2,741,640 B |
| `tincan-html5-v47.1.0.zip`（itch HTML5 包） | **1,007,646 字节**，SHA-256 `A2FF072E090EA75F498F519AEEE22447B743531EDB541864C0DC1C70892969FA`，11 条目，未压缩 2,662,338 B |
| 包清单 | `v48/v471/publish/dist-manifest.json`、`v48/v471/launch/itch-html5-build/build-manifest.json`（逐条 bytes/压缩后/CRC/SHA-256） |
| PWA | 根 `manifest.json` → `TINCAN 铁罐 v47.1.0`；`sw.js` `CACHE='tincan-v47.1.0'`、`CORE` 含 `./index.v47.1.0.html`、导航回退 `./index.v47.1.0.html` |
| 文档 | `docs/RELEASE_NOTES_v47.1.0.md`、`CHANGELOG_v47.1.0.md`、`KNOWN_LIMITATIONS_v47.1.0.md`、`ROLLBACK_v47.1.0.md`、`perf/PERF_SUMMARY_v47.1.0.md`；`README.md`/`README.en.md`/`GAMEPLAY_zh.md`/`ITCH_PAGE.md`（§18）已更新为 v47.1.0 |
| 保留回退 | 根 `index.v47.0.0.html`（935,186 B / `77F1F78F…E6FE`，线上仍 200）；`dist/TINCAN-v47.0.0.zip` 仍在本仓库与 Release v47.0.0；v46.1/v46.0/v44.1 入口文件保留 |

## 版本构成（相对 v47.0.0）

- **BOSS 线（5/5）**：荒野·荒原头狼（w30/80，绕圈游斗 + 红通道扑击 + 唤群上限 4）、泥沼·泥沼潜鳄（w40/90，下潜不可选中/不可见 → 白环出水）、砂岩·沙暴旋涡（w50/100，双联旋臂螺旋扫射：每轮 6 发、间隔 0.28s、P1 3 轮 / P2 5 轮）；熔炉·熔渣暴君、废墟·残垣炮垒保留。
- **事件线**：精英悬赏（P1）实装——事件池约 30%；押 150 分 → 下一波（8+5k）护盾精英重装（HP×1.6、得分×2）→ 击杀 +350 分（返 150 + 奖 200）+ 下波多抽 1 张；清波/超时/卡关强制清场不算击杀且押金不退；跳波作废；重开重押；存档兼容。
- **军械库二期 6 件** → 共 11 件 / 295 徽章：掠影 35（需炉心）、双联炮座 35（需 Heat 解锁）、余烬镀层 30、以战养战 30、相位校准 25、棱镜 45（需 h3_boss10）；计数 hull 11 / gadget 12 / armor 9 / PAL 12 / UPGS 22；卡池 18→22。
- **TTK 平衡（Heat 0，3 难度 × BOSS 波 10/20/30/40/50）**：`wilds.hpMul 0.90→0.85`；`ruins.armorFront 0.65→0.70`、`ruins.armorRear 1.25→1.10`；其余不调。报告 `v48/v471/balance/TTK_REPORT.md`（中性模型 15 行 ±15% 内，max 10.0%；bot 实测 wilds 偏慢 +18.3/+19.2/+14.9%、ruins −20.8~+19.1%；调参预测三面 max 20.8→14.9%、wilds bot → +12.0/+12.8/+12.0%）。
- **兼容性**：无新增存储键；`tincan.run` 仍 `v:2`；v47.0.0 旧档照常读取；成就仍 11 个。

## Lead 回归（对最终候选 968,929 B / `452159BC…A4B2`，调参后）

| 套件 | 结果 |
|---|---|
| `node tools/build.mjs --check` | PASS（bytes=968929 sha256=452159BC… modules=56） |
| `node --test tools/build.test.mjs` | 5/5 |
| `node tools/ci-smoke.mjs`（仓库根，新锚点） | 13/13 PASS |
| `verify-v471`（qa_daily + qa_i18n + ci-smoke） | ALL PASS：87/87、132/132、13/13（118.8s） |
| boss3 | 94/94（63.4s） |
| elite | 58/58（63.3s） |
| armory2 | 99/99（58.3s） |
| qa_v47_integration | 64/64（81.9s） |
| qa_v471_extra | 26/26（39.3s） |
| 性能 60s live（2560×1600，GL，demo） | avgFps **235.95**、p99.9 **37.4ms**、max **175.1ms**、frames 14,175、wave 7、pageErrors **0**（v47.0：236.16 / 33.4ms / 175ms / 0，持平） |

日志：`v48/v471/logs-r1/`；报告：`v48/v471/REPORT.md`、`v48/v471/qa-run/V471_FEATURE_QA_REPORT.md`（含 §6 调参后复验）、`v48/v471/balance/TTK_REPORT.md`（含 §11 采纳记录）。

## 发布步骤（用户确认「发布」后由 Lead 执行）

1. 同步 PWA：根 `manifest.json`（name/description → v47.1.0）、`sw.js`（`tincan-v47.1.0` / `./index.v47.1.0.html`）；复制 `index.html` → `index.v47.1.0.html`。
2. 文档：五份 v47.1.0 文档 + README×2 + GAMEPLAY_zh + ITCH_PAGE §18（release-docs-v471 子代理撰写，Lead 核事实）。
3. 打包：`node "C:\DSH Game\v48\v471\publish\build-v471-zips.mjs"` → `dist/TINCAN-v47.1.0.zip` + `v48/v471/launch/itch-html5-build/tincan-html5-v47.1.0.zip`（写后回读校验逐条 SHA-256/CRC）。
4. 提交并推送 `main` → 等 Actions smoke 与 Pages；核对线上 index / manifest / sw / `index.v47.1.0.html`；真机冒烟。
5. GitHub Release `v47.1.0`（资产 `dist/TINCAN-v47.1.0.zip`）；仓库描述更新。
6. itch：上传 HTML5 包（勾 browser play）与离线包（Executable：Win/Linux/macOS），删除旧 v47.0.0 两个包；页面描述（`v48/v471/launch/ITCH_DESCRIPTION_v4.html`）与下载/安装说明更新；发 Devlog（`v48/v471/launch/DEVLOG_v47.1.0.md` + `DEVLOG_BODY_v47.1.0_EN.html`，封面 cover-1200x630.png）。

## 发布后核验（2026-12-30，Lead）

### GitHub

- **推送**：`ae1758e..56a4c87 main -> main`（push_exit=0；本次一次成功，无 OAuth 超时重试）。
- **Actions `smoke`**：run **`52768296577`** @`56a4c87` → **success**；job `smoke` 步骤：Checkout success → Setup Node 22 success → **Source/build consistency + build snapshot tests (E: src/ → index.html) success** → Show browser → **Headless smoke success** → Upload smoke screenshot success。
- **Pages**：`built @ 56a4c87`（created 2026-12-30T14:18:04Z）。
- **线上入口**（curl -L 经 Clash，--max-time 90）：
  - `https://blueskyfpnd.github.io/TINCAN/index.html` → **200，968,929 B，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`**（与本地一致）
  - `index.v47.1.0.html` → 200，968,929 B，同哈希
  - `index.v47.0.0.html` → 200，935,186 B（回退入口仍在）
  - `manifest.json` → `"name": "TINCAN 铁罐 v47.1.0"`；`sw.js` → `CACHE='tincan-v47.1.0'`、CORE 含 `./index.v47.1.0.html`、无 `tincan-v47.0.0` 残留
  - `dist/TINCAN-v47.1.0.zip` → 200，1,050,528 B
- **线上真实浏览器冒烟**（`v48/v471/shared/live-check-v471.mjs`，headless Chrome 1280×720，带 `?auto=1&gl=1&wave=1&seed=43&lang=en`）：`mode=play, wave=1, score=0, ver=v47.1.0, lang=en, title="TINCAN v47.1.0", docLang=en, renderGL=true, isDaily=false, heat=0, sw=true`，`exceptions=[]`，`consoleErrors=[]`；截图 `v48/v471/shared/live-v47.1-en.png`（821,544 B）。
- **GitHub Release**：`v47.1.0` — name `TINCAN v47.1.0`，Latest，draft=false，prerelease=false，target `56a4c875fc0b8bfbd860dfbe212b95953164fd58`；资产 `TINCAN-v47.1.0.zip` **1,050,528 B**，digest `sha256:f87ab21e31de4276a4f3958e5d8f92c6957425b3ed312de484c689eea6814483`（与本地 ZIP 一致）；说明 = `docs/RELEASE_NOTES_v47.1.0.md`（10,239 字符）。URL：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v47.1.0
- **仓库描述**：`TINCAN · 铁罐 — 正交俯视坦克 Roguelite（单文件 HTML，离线可玩，中英双语；v47.1.0：5 主题 BOSS、精英悬赏、Heat 进阶难度与军械库 11 件）`。

### itch.io（Chrome 窗口操作，账号 Aurora / cest.itch.io；编辑页 5827200）

- **HTML5 包**：`tincan-html5-v47.1.0.zip` 上传成功（页面显示 984kb），勾选「该文件将在浏览器中运行」；保存并刷新后勾选转移生效（旧包该勾已取消）；旧 `tincan-html5-v47.0.0.zip`（953kb）已删除。
- **离线包**：`TINCAN-v47.1.0.zip` 上传成功（页面显示 1mb），类型 Executable，平台勾选 Windows / Linux / macOS（未勾「在浏览器中运行」）；旧 `TINCAN-v47.0.0.zip`（983kb）已删除。
- **页面描述**：`v48/v471/launch/ITCH_DESCRIPTION_v4.html`（19,889 字符）经 Redactor HTML 源模式整体替换并保存；刷新后核对：含「同一份 v47.1.0」「New in v47.1.0」，无「同一份 v47.0.0」残留。公开页匿名 curl（UA 模拟）：http 200（47,306 B），含 `TINCAN-v47.1.0.zip`、`New in v47.1.0`、`html_embed_widget`、`Run game`、`Prairie Alpha`、`Elite Bounty`；不含 `TINCAN-v47.0.0.zip`。
- **下载与安装说明**：已更新为 v47.1.0 文本（浏览器版 v47.1.0；离线 `TINCAN-v47.1.0.zip` / `index.v47.1.0.html`）；刷新后核对：无 `v47.0.0 browser build` / `download TINCAN-v47.0.0.zip` / `index.v47.0.0.html` 残留。
- **Devlog**：已发布 — **https://cest.itch.io/tincan/devlog/1938949/tincan-v4710-is-out-all-five-themed-bosses-elite-bounty-and-armory-phase-2**（标题 `TINCAN v47.1.0 is out — all five themed bosses, Elite Bounty, and Armory phase 2`；类型 General Update or Announcement；封面 `cover-1200x630.png`；Comments 开；Visibility Published；正文 = `DEVLOG_BODY_v47.1.0_EN.html`，4,010 字符；Devlog 页匿名 curl 200（29,795 B），`<title>` 含该标题，正文含 Elite Bounty / Armory phase 2 / Prairie Alpha / Sirocco Vortex / Mire Lurker / releases/tag/v47.1.0）。无 sticky 选项，未置顶（同 v47.0）。
- **页内 Run game 实测**：公开页点击 embed 的 Run game → 加载出 TINCAN 标题界面（第 1 波起点 / 每日挑战 / 第 1 波 / 改装箱等按钮可见，HEAT 显示「未解锁」）；说明 HTML5 包已被 itch 作为可玩构建加载。

## 已知残余 / 备注

- 平衡为估算模型 + 自动机，未经人类实战；mire 首轮下潜常被二阶段转场重置 sigCd 吃掉（观察项）；新 BOSS 色值未经美术签字；悬赏环只做生成瞬间警报环 + 既有护盾表现；新底盘/附件 3D 无专属贴饰（2D 有贴饰）；旧 harness（`v47/qa-run`、`v47/candidates/*`）对 v47.1 行为已过期，以 `v48/v471` 为准。
- itch 的浏览器版与离线包为不同 origin，存档互不相通（既有行为，描述已写明）。
- devlog 正文中「Not in this build yet: gamepad support and key rebinding, colour-blind palettes and music expansion, and the Daily Challenge 2.0 rework.」为如实说明未做项。
- 发布提交后本记录与 `docs/ITCH_PAGE.md` §18 的回填以文档提交推送（`docs: record v47.1.0 release`），不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`；线上入口指纹应保持不变（发布后二次核对见下）。
