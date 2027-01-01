# TINCAN 工程结构、构建与开发约定（E 路线 · 技术债）

> 面向维护者与贡献者 · 适用：v47.0.0 的 E 路线（源码拆分）落地后，随 v48.0.0 更新（2026-12-31）。
> 本文所有数字均来自对仓库文件的实测（2026-12-31，v48.0.0）：`src/manifest.json` **59 个模块**（17,136 行 / 1,074,732 字节）、`node tools/build.mjs --check` 通过、`node --test tools/build.test.mjs` 5/5 通过；入口 `index.html` = **1,076,294 字节 / SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`**。§1–§2 中「v47.0.0 时 56 模块 / 933,624 字节 / 935,186 字节」等表述为 E 落地时的历史数字，当前值见 §4 与 §6.1。

## 1. 概述：E 路线做了什么、为什么

v47.0.0 发布时，整个游戏的脚本以单段内联形式写在 `index.html` 里：**933,624 字节 / 14,761 行 / 714 个顶层声明**，所有状态、绘制、i18n、渲染管线挤在同一个作用域里。v47 三路并行（BOSS / 事件 / 元进度）时，只能给每一路做「独立候选副本」，最后靠 `git merge-file` 做 3-way merge —— 合并时出现过 4 处冲突，每次冲突都要人工按功能区域解。

**E 路线（技术债）做的是一次纯结构重构**：

- 把 `index.html` 拆成整页骨架 `src/template.html` + 56 个**有序**脚本片段 `src/js/00-core.js … 55-main-loop.js` + 模块清单 `src/manifest.json`；
- `tools/build.mjs` 按 manifest 顺序把片段原样拼接，替换模板中唯一的标记 `@@TINCAN_SCRIPT_INNER@@`，重新生成**单文件** `index.html`；
- 产物指纹记入 `src/snapshot.json`，`tools/build.test.mjs`（T1–T5）与 CI 负责拦截「改了 src 忘了重建」「manifest 与文件对不上」等漂移。

**保底原则（验收线）**：重建出的 `index.html` 与拆分前的发布文件**逐字节相同**——

| 项 | 值 |
|---|---|
| 产物 | `index.html`（与 `index.v47.0.0.html` 同字节） |
| 字节数 | **935,186** |
| SHA-256 | `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE` |
| 内联脚本字节 | 933,624（= manifest.scriptBytes = snapshot.scriptInnerBytes） |
| 模块数 | 56 |

E 是**纯结构**改动：行为、数值、文案零变化；离线 / 单文件发布的卖点不变。

## 2. 源码结构

```text
github-publish/
├─ index.html                       构建产物 / 发布入口（勿手改）
├─ index.v47.0.0.html               v47.0.0 入口副本（与 index.html 同字节）
├─ src/
│  ├─ template.html                 整页骨架：head / CSS / #stage 两个 canvas / vendor/three.min.js / 内联 <script> 唯一标记
│  ├─ manifest.json                 有序模块清单：name、version、marker、scriptBytes、modules[]（file/title/lines/bytes）
│  ├─ snapshot.json                 最近一次正常构建的产物指纹
│  └─ js/
│     ├─ 00-core.js                 第 1 个片段
│     ├─ 01-i18n.js
│     ├─ …
│     └─ 55-main-loop.js            第 56 个片段（共享同一脚本作用域，无 import/export）
├─ tools/
│  ├─ build.mjs                     src → index.html 构建/校验器
│  └─ build.test.mjs                node:test 构建自检 T1–T5
├─ docs/ENGINEERING_zh.md           本文
└─ .github/workflows/smoke.yml      CI：build --check + build.test → 无头冒烟
```

两点容易混淆的地方：

- 仓库根目录的 `manifest.json` 是 **PWA 清单**；`src/manifest.json` 是**构建用模块清单**，两者无关。
- `src/template.html` 里除了骨架只有一行内联 `<script>` 块，标记 `@@TINCAN_SCRIPT_INNER@@` 在模板中必须**恰好出现一次**；`<script src="vendor/three.min.js">` 是唯一的 vendor 外链脚本。

## 3. 构建与校验

所有命令在 `github-publish/` 目录执行（`build.mjs` 自己按脚本位置定位仓库根，`--out` 的相对路径按当前目录解析）。

```powershell
node tools/build.mjs                     # 重建 index.html，并自动重写 src/snapshot.json
node tools/build.mjs --check             # 只校验 index.html == src 构建结果（逐字节）；不一致 exit 1
node tools/build.mjs --out=tmp/x.html    # 写到指定文件；不覆盖 index.html，也不写 snapshot
node tools/build.mjs --list              # 打印模块清单（实时字节数 + 职责），exit 0
node tools/build.mjs --no-syntax         # 跳过 node --check（一般不需要）
node --test tools/build.test.mjs         # 构建快照/一致性自检 T1–T5
```

`--list` 会先做清单一致性检查（缺漏 / 孤儿 / 重复 / 空模块 / 含模板标记 / 含 `</script`），随后打印模块表并退出，不写盘、不做语法检查。

### 3.1 `tools/build.mjs` 内置的校验

1. `src/template.html`、`src/manifest.json` 存在，`modules` 非空；
2. 模板中标记恰好出现 1 次；任何模块内不得含模板标记；
3. manifest ↔ `src/js` 一一对应：无缺漏、无孤儿、无重复、模块非空；
4. 模块内不得出现 `</script`（大小写不敏感）字面量——否则会提前截断内联脚本；
5. 构建结果不得残留模板标记；必须存在内联 `<script>` 块，且内联块之后不得再出现 `<script`；
6. 未加 `--no-syntax` 时，把拼好的脚本写入临时文件跑 `node --check`，失败 exit 1；
7. 成功时输出一行指纹，例如：

```text
[build] CHECK PASS: index.html == src build  bytes=1076294 sha256=5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486 modules=59
[build] bytes=1076294 sha256=5B3E3754…C9486 modules=59 scriptInnerBytes=1074732   ← 正常构建的输出（v48.0.0 实测）
```

正常构建（不带 `--out`）会额外重写 `src/snapshot.json`；`--check` / `--list` / `--out` 都不写 snapshot。

### 3.2 CI 步骤

`.github/workflows/smoke.yml`（`push main` 与 `workflow_dispatch`，`windows-latest`，Node 22）在 Node 步骤之后、无头冒烟之前新增了：

```yaml
- name: Source/build consistency + build snapshot tests (E: src/ → index.html)
  shell: pwsh
  run: |
    node tools/build.mjs --check
    node --test tools/build.test.mjs
```

顺序为：Checkout → Setup Node 22 → **build --check + build.test** → 环境探针 → `node tools/ci-smoke.mjs`（校验 index.html 哈希 / 大小 / 版本标题、进入 play、wave=1、GL 与 rAF）→ 上传冒烟截图。也就是说 CI 先证明「`index.html` 就是 `src/` 的构建产物」，再证明「它能跑」。

### 3.3 失败怎么修

| 报错 / 失败断言 | 原因 | 修复 |
|---|---|---|
| `CHECK FAIL: index.html 与 src 构建结果不一致` | 改了 `src/` 没重建，或手改了 `index.html` | `node tools/build.mjs` 重建后把 `src/`、`index.html`（及 `snapshot.json`）一起提交；若 `index.html` 才是想要的，先把改动搬回 `src/` |
| `清单中的模块文件缺失` | manifest 登记了但文件不存在 | 补文件，或修正 manifest 的 `file` |
| `src/js 中存在未登记到 manifest.json 的孤儿模块` | 新增了 js 文件没登记 | 登记到 manifest，或删除该文件 |
| `manifest 中有重复模块` | 同一文件登记两次 | 去重 |
| `模板标记 ... 应恰好出现 1 次` / `模块 ... 含有模板标记` | 模板被改坏，或把标记粘进了模块 | 恢复模板中的唯一标记；删掉模块里的标记 |
| `模块 xxx 含有 </script 字面量` | 内联脚本会被截断 | 改写这段代码，避免出现连续的 `</script`（例如拆成 `<` + `/script` 拼接） |
| `模块为空` | 空文件 | 删除并同步 manifest，或填入内容 |
| `拼装脚本 node --check 语法检查失败` | 拼接边界问题（缺分号 / 括号跨了模块）或模块内语法错 | 看 stderr 行号；对照本仓库规范把切点放回顶层边界 |
| T3 `模块首行应为顶层语句/注释（不得缩进或以闭括号开头）` | 切点落在函数体 / 表达式中间 | 把该段代码还原到相邻模块，直到模块首行是顶层语句或注释 |
| T3 `模块序号应连续递增` | 文件名数字前缀不连续或 manifest 顺序乱 | 保持 `00…58`（v48.0.0：59 个模块）连续递增、manifest 按同序排列 |
| T3 `模块字节总和应等于快照中的 scriptInnerBytes` / T4 快照不一致 | 改了 `src/` 却只跑了 `--out`（`--out` 不写 snapshot）或没重建 | 跑一次不带 `--out` 的 `node tools/build.mjs` |
| T4 版本一致性断言失败 | `manifest.version`、`src/template.html` 的 `<title>`、`src/js/00-core.js` 的 `VER` 三处不一致（或 snapshot 过期） | 按 5.6 bump 清单改齐并重建 |

## 4. 模块地图

由 `src/manifest.json` 生成（`node tools/build.mjs --list` 可随时重新打印）。**行数**是 manifest 的 `lines` 字段，等于文件内换行符个数（等价 `wc -l`）：每个模块都以 LF 结尾，因此 `split('\n').length` 会比它多 1（末尾空串）。**字节**是该文件的 UTF-8 字节数。v48.0.0 实测 59/59 个模块的 `lines` / `bytes` 与磁盘文件一致；合计 **17,136 行 / 1,074,732 字节**（= `scriptBytes` = `snapshot.scriptInnerBytes`）。模块序号 **00…58 连续**：原 `55-main-loop.js` 改名 `58-main-loop.js`（内容不变，111 行 / 4,193 B），`55-v48-daily2.js`（723 行 / 37,900 B）与 `56-v48-modes.js`（693 行 / 36,406 B）为 v48 两条线的实现，`57-v48-themes.js`（1 行 / 127 B）是 v49 主题 6 的占位。

> 下表按主题分组只是**阅读导航**；运行时顺序永远是 manifest 顺序（即原单文件里的先后顺序）。有些模块的「住处」和主题不一致（例如 03 是 v47 内容却排在配置之后；标题绘制在 34），原因见 8.2。

### A. 核心、配置与资源（8 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 00 | 00-core.js | 'use strict'、全局画布与常量、VER | 12 | 637 |
| 01 | 01-i18n.js | i18n 运行时（i18nBootLang/LANG/tr/syncDocLang/setLanguage）与基础英文词典 `EN`（各线 EN_V47B/E、V47_TXT/EN_V47、EN_V48D/EN_V48M 在 03/32/33/55/56 定义并并入） | 421 | 18771 |
| 02 | 02-config.js | 3D 视图参数、分辨率/铺满适配、工具函数、设置 OPT/DIFF 等 | 388 | 18018 |
| 04 | 04-audio.js | WebAudio 音效与程序化背景音乐 | 286 | 11641 |
| 05 | 05-map.js | 地图网格/瓦片类型/setTile 等 | 28 | 1809 |
| 06 | 06-art-tokens.js | v43 三方向画风 token 与取色/噪声工具；v48 追加 `WAVE_TYPES.drop` 一行 | 482 | 24935 |
| 07 | 07-fx-entities-gear.js | 特效状态、实体、装备数据；`S` 字面量含 v48 默认字段（kind/mods/brStage…） | 205 | 11661 |
| 08 | 08-input.js | 输入（键盘/鼠标/触屏）；v48 挑战码浮层键盘隔离、`M` 键、模式面板 / over alt 点击分发 | 411 | 19837 |

### B. 玩法 / 模拟（12 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 09 | 09-particles.js | 粒子 | 39 | 1404 |
| 10 | 10-movement-dash.js | 移动与碰撞、冲刺；v48 `no_dash` 冲刺守卫 | 80 | 2807 |
| 11 | 11-bullets.js | 子弹 | 124 | 4688 |
| 12 | 12-player.js | 玩家状态与行为；v48 `glass_cannon` 受伤 ×2、`gameOver` 仅 normal 写 best | 238 | 8169 |
| 13 | 13-enemies.js | 敌人（AI/受击/击杀/BOSS 弹幕）；v48 无尽深潜 3 处乘数、分数硬顶 | 174 | 8576 |
| 14 | 14-flow-field.js | 流场寻路（8 方向 Dijkstra） | 307 | 13333 |
| 15 | 15-explosions.js | 爆炸 | 49 | 1739 |
| 16 | 16-waves.js | 波次（nextWave/checkWave）；v48 `v48WaveTypeFor`、`v48AnnotateSpawnQ`、`q.drop`、`no_boss_tide`、`iron_skin` +150、`brReward`、200 波封顶、`tight_draft` 重置 | 123 | 6605 |
| 17 | 17-upgrade-cards.js | 升级卡数据与抽取；v48 `tight_draft` 换一批限次、Boss Rush 结尾分支 | 173 | 8302 |
| 18 | 18-run-start.js | 开局 / 重来（startGame/reset）；v48 `opts.date`、`kind/mods/dailyReplay`、`v48ApplyStartMods`、`reset` 清 v48 字段、`jumpTo` 守卫 | 129 | 7363 |
| 19 | 19-run-save.js | 断点续玩存档 tincan.run；v48 `v48NoRunSave()` 守卫、`kind/mods/v48Reroll` | 126 | 7032 |
| 20 | 20-main-update.js | 主更新 update()；v48 `S.brT += dt`、`q.drop ? v48DropSpot()`、分数硬顶 | 109 | 4771 |

### C. 2D 绘制与界面（13 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 21 | 21-pseudo3d-draw.js | 伪 3D 投影绘制原语（quad/box3/墙体/坦克/贴花） | 678 | 28760 |
| 22 | 22-draw-cache-tiles.js | 绘制：静态层缓存与瓦片预烘焙 | 215 | 8198 |
| 23 | 23-extrude3d.js | 伪 3D 挤出 | 370 | 18563 |
| 24 | 24-draw-tank.js | 绘制：坦克（2D） | 647 | 25278 |
| 25 | 25-text-ui-shapes.js | 文本绘制与 UI 形状级语言 | 119 | 5150 |
| 26 | 26-hud.js | HUD；v48 每日词缀行、周常词缀行、Boss Rush 计时块、无尽 `v48FmtScore` | 293 | 15711 |
| 27 | 27-card-draft.js | 升级卡选择界面 | 79 | 4219 |
| 28 | 28-between-refit.js | 整备界面；v48 chips 仅 normal、home 调 `v48ExitAlt()` | 106 | 4683 |
| 29 | 29-garage.js | 改装车间 | 148 | 7627 |
| 30 | 30-title.js | 标题界面布局（stepperLayout / camBtns / titleBtns / CAM_LEVELS） | 58 | 2343 |
| 35 | 35-gameover.js | 结束（game over 界面）；v48 回放 / alt 模式结算分派、tag 与新纪录附加 | 56 | 3912 |
| 36 | 36-pause-settings.js | 暂停 / 设置；v48 `showJump` 仅 normal、home 调 `v48ExitAlt()`（布局 19 行不变） | 327 | 18211 |
| 37 | 37-tutorial.js | 新手引导与 HINT_DEFS | 338 | 14431 |

### D. v46 / v47 / v48 内容线与 QA 钩子（8 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 03 | 03-boss-variants.js | v47 主题 BOSS 变体（五主题）与 bossZones、EN_V47B | 774 | 42544 |
| 31 | 31-v46-progress.js | v46 每日挑战/成就/战绩与面板；v48 回放分支、`v48Daily2OnCommit`、`v48ShareText`、三 tab、mode 列 5 种 | 478 | 24915 |
| 32 | 32-v47-events.js | v47 波间事件（补给箱/祭坛）与 EN_V47E；v48 `altar_plus`、`bounty_rush`、bossrush 事件关闭 | 322 | 18165 |
| 33 | 33-v47-meta-heat-armory.js | v47 Heat 1–10、钢铁徽章、军械库（V47_TXT/EN_V47）；v48 `v47PanelTabRects` 3 等分、`v47CardCount`、`v47MetaOnBoss` gate、`v47OnBossKilled`（`brDown` / `weekly:<wk>` / Heat 解锁仅 normal） | 560 | 34522 |
| 34 | 34-qa-hooks.js | QA/调试钩子（v47Probe、window.__v46/__v47/__v48）与标题界面绘制/点击（viewToggleRect / drawTitle / clickTitle）；v48 模式 chip 绘制、`clickTitle` modal 分派、chip 点击 | 209 | 12431 |
| 55 | 55-v48-daily2.js | **v48 每日挑战 2.0**：挑战码（`v48CodeHash/Chk/Make/Parse/NormCode`）、回放、每日词缀（`v48DailyAffix`）、`tincan.daily2` 连续/周目标/轻幽灵、每日 tab、挑战码 HTML 输入浮层、`v48ShareText`、`V48D_TXT`/`EN_V48D` | 723 | 37900 |
| 56 | 56-v48-modes.js | **v48 模式与词缀**：`V48_MODS`（11 条）、`v48Mod/v48ApplyStartMods/v48AnnotateSpawnQ`、周常（`v48WeekSeed/Mods`、`tincan.weekly`）、Boss Rush（`BR_WAVES`、`v48RushFinish`、`tincan.rush`）、无尽（`v48EndlessL` 系列、`v48FmtScore`、`tincan.endless`）、空降波型、模式 chip / 面板、`V48M_TXT`/`EN_V48M` | 693 | 36406 |
| 57 | 57-v48-themes.js | **v48 预留占位**：v49 主题 6 霜港（1 行，无逻辑） | 1 | 127 |

### E. 3D / GL 渲染（13 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 38 | 38-webgl-core.js | WebGL 3D 渲染器核心 | 621 | 38085 |
| 39 | 39-gl-surface-forge.js | v44 程序化地表烘焙（forge 面工 lane）与地面缓存 | 704 | 51014 |
| 40 | 40-gl-textures-deco.js | 主题缓存预热、坦克贴图集、细节/锈带贴图、deco 几何与 glBuildDeco | 413 | 28524 |
| 41 | 41-gl-scene-update.js | glEnsureTextures、相机/投影、贴花、墙体更新 | 270 | 17094 |
| 42 | 42-gl-tank-geometry.js | 坦克 3D 几何 | 179 | 10931 |
| 43 | 43-gl-colossus-art.js | 巨像 BOSS 3D 造型 | 193 | 11535 |
| 44 | 44-gl-landmarks.js | 主题地标 3D | 715 | 47636 |
| 45 | 45-gl-bloom-water.js | Bloom 后处理与水面反射 | 175 | 8855 |
| 46 | 46-gl-hdr-pipeline.js | HDR 管线（HalfFloat / 降采样 Bloom / FXAA / ACES） | 254 | 15691 |
| 47 | 47-gl-fx-pools.js | 3D 特效层（炮口焰 / 爆炸 / GPU 粒子 / 履带尘） | 509 | 180779 |
| 48 | 48-gl-fx-casings.js | 3D 黄铜弹壳池 | 216 | 11326 |
| 49 | 49-gl-fx-trail-pools.js | 车尾细烟 / 受损烟 / 枪口池 / 冲刺尾迹 / 履带压纹池 | 626 | 45663 |
| 50 | 50-gl-fx-update.js | glFxUpdate 逐帧更新与同步缓冲 | 331 | 21663 |

### F. 2D 叠加层、主绘制、主题环境与主循环（5 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 51 | 51-overlay2d.js | 2D 叠加层（粒子/灯光/血条/预警投影） | 260 | 15003 |
| 52 | 52-main-draw.js | 主绘制 draw()；v48 title 分支追加 `if(v48Modal) v48DrawModal();` | 203 | 8079 |
| 53 | 53-theme-weather.js | 主题环境天气 | 119 | 5504 |
| 54 | 54-theme-ambient-events.js | 主题周期性环境事件 | 139 | 6963 |
| 58 | 58-main-loop.js | 主循环 frame()、启动与 Service Worker 注册（原 `55-main-loop.js`，v48 仅改名） | 111 | 4193 |

### 4.1 常见改动 → 去哪改

| 想改什么 | 首选文件（src/js/） | 说明 |
|---|---|---|
| 版本号 / 页面标题 | `00-core.js`（`VER`）+ `src/template.html`（`<title>`） | 两处同改后 rebuild；完整清单见 5.1 |
| 英文词典、语言切换 | `01-i18n.js` | 基础词典 `EN`、`tr()`、`syncDocLang()`、`setLanguage()`。**v47 三条线的词典不在 01**：`EN_V47B` 在 03、`EN_V47E` 在 32、`V47_TXT`/`EN_V47` 在 33，加载时各自并入共享 `EN`；v46 文案 `V46_TXT` 在 31 |
| 3D 视图参数、设置存取、布局适配 | `02-config.js` | `saveOpt` / `computeView` / `chooseLayout` / `fit` |
| 主题 BOSS 变体（熔渣暴君 / 残垣炮垒）、`bossZones` | `03-boss-variants.js` | `v47Boss*` 系列、`BOSS_BY_THEME`；普通 BOSS / 敌人 AI 仍在 13；巨像 3D 造型在 43 |
| 音效 / 背景音乐 | `04-audio.js` | |
| 地图网格 / 瓦片类型 | `05-map.js` | |
| 画风 token / 取色工具 | `06-art-tokens.js` | |
| 实体、装备数据、残影/受击特效状态 | `07-fx-entities-gear.js` | `PARTS` / `PAL` / `SLOT_*` 等 |
| 输入（键鼠、触屏、手势） | `08-input.js` | 各界面「点了谁」的分发（`clickTitle` / `clickPause` / `clickGarage` 的调用点）也在这里 |
| 粒子 / 移动与冲刺 / 子弹 | `09-particles.js` / `10-movement-dash.js` / `11-bullets.js` | |
| 玩家 / 敌人 / 流场寻路 | `12-player.js` / `13-enemies.js` / `14-flow-field.js` | |
| 爆炸 / 波次生成 | `15-explosions.js` / `16-waves.js` | `nextWave` / `checkWave` |
| 升级卡（数据 `UPGS`、抽取 `pickCards`、锁定、重掷、点选 `clickCard`） | `17-upgrade-cards.js` | 选卡界面绘制在 `27-card-draft.js`（`drawCards`） |
| 开局 / 重来 | `18-run-start.js` | `startGame` / `reset` / `retryWave` / `jumpTo` |
| 断点续玩存档 `tincan.run` | `19-run-save.js` | `RUN_KEY`、`saveRun` / `restoreRun`；v47 新增字段的消费在 32 / 33 |
| 主更新 `update()` | `20-main-update.js` | |
| 2D 伪 3D 绘制原语 / 静态层与瓦片缓存 / 挤出 / 坦克 | `21-pseudo3d-draw.js` / `22-draw-cache-tiles.js` / `23-extrude3d.js` / `24-draw-tank.js` | |
| 文本与 UI 形状 / HUD | `25-text-ui-shapes.js` / `26-hud.js` | `txt` / `cnFit` / `uiBtn`、`drawHUD` |
| 升级卡界面 / 整备界面 / 改装车间 | `27-card-draft.js` / `28-between-refit.js` / `29-garage.js` | |
| **标题界面** | 布局 `30-title.js`；绘制与点击 `34-qa-hooks.js`；HEAT 选择器 `33` | `30-title.js` 只有 `stepperLayout` / `camBtns` / `titleBtns` / `CAM_LEVELS`；`drawTitle` / `clickTitle` 实际住在 34 |
| 每日挑战 / 成就 / 战绩 | `31-v46-progress.js` | 键 `tincan.daily` / `tincan.ach` / `tincan.history` |
| 波间事件（补给箱 / 祭坛） | `32-v47-events.js` | `evt*` 系列、`EN_V47E` |
| Heat 1–10 / 钢铁徽章 / 军械库 / 成就面板 tab | `33-v47-meta-heat-armory.js` | 键 `tincan.asc` / `tincan.meta` |
| QA 调试钩子 `window.__v47` | `34-qa-hooks.js` | 同文件还含标题绘制/点击（历史原因，见 8.2） |
| 结算界面 | `35-gameover.js` | `drawOver` |
| 暂停 / 设置 | `36-pause-settings.js` | `drawPause` / `clickPause`；设置值存取在 02，点击分发在 08 |
| 新手引导 / 提示定义 | `37-tutorial.js` | `TUT_STEPS` / `HINT_DEFS` |
| GL 核心 / 地表 / 贴图 / 场景更新 / 坦克几何 / 巨像 / 地标 | `38` / `39` / `40` / `41` / `42` / `43` / `44` | WebGL 3D 渲染器主链 |
| Bloom 与水面 / HDR 管线 / FX 池 / 弹壳 / 烟与尾迹池 / FX 更新 | `45` / `46` / `47` / `48` / `49` / `50` | GL 特效与后处理 |
| 2D 叠加层 / 主绘制 `draw()` / 主题天气 / 环境事件 | `51` / `52` / `53` / `54` | |
| 主循环 `frame()`、启动、Service Worker 注册 | `58-main-loop.js` | 文件的最后一段（原 `55-main-loop.js`，v48 仅改名） |
| **每日挑战 2.0**（挑战码 / 回放 / 每日词缀 / 连续与周目标 / 轻幽灵 / 每日 tab / 输入浮层 / 分享文案） | `55-v48-daily2.js` | 键 `tincan.daily2`；入口 `v48OpenCodeInput / v48CloseCodeInput / v48SubmitCodeInput`，文案 `V48D_TXT` / `EN_V48D`；`__v48` 导出 `codeHash / codeMake / codeParse / dayDiff / dailyAffix / daily2 / dailyCurve / shareText / isoWeek / setDate` |
| **模式层**（词缀 / 周常 / Boss Rush / 无尽 / 空降波型 / 模式 chip 与面板） | `56-v48-modes.js` | 键 `tincan.weekly / tincan.rush / tincan.endless`；`V48_MODS`（11 条）、`v48Mod / v48ApplyStartMods / v48AnnotateSpawnQ`、`v48StartWeekly / v48StartBossRush / v48StartEndless / v48ExitAlt`、`v48WeekSeed / v48WeekMods`、`v48RushFinish / v48RushRank`、`v48EndlessL / v48EndlessHpMul / v48EndlessCntAdd / v48EndlessSpdMul / v48EndlessRateMul / v48EndlessFinish / v48FmtScore`、`v48WaveTypeFor / v48DropSpot`、`v48DrawModal / v48ClickModal / v48ModeChipRect`、`v48DrawOverAlt / v48OverClick / v48OnRunOverAlt`、`v48NoRunSave`；文案 `V48M_TXT` / `EN_V48M`；`__v48` 导出 `mods / modOf / weekSeed / weekMods / weekly / rush / endless / startWeekly / startBossRush / startEndless / endlessMods / devJump` |
| 待做：主题 6 霜港 | `57-v48-themes.js` | 占位 1 行（v49 计划）；v48 不要往这里写逻辑 |
| 词缀实际生效点（host 钩子） | `10` `tryDash`（no_dash）、`12` `hurtPlayer`（glass_cannon）、`16` `nextWave / checkWave`（`v48WaveTypeFor`、`v48AnnotateSpawnQ`、`q.drop`、`no_boss_tide`、`iron_skin`、`brReward`、深潜、`tight_draft`、封顶）、`17` `clickCard`（`tight_draft`、bossrush 结尾）、`20` `update`（`S.brT`、`v48DropSpot`、分数硬顶）、`26` `drawHUD`（词缀行 / 计时 / `v48FmtScore`）、`32` `evtOfferType / evtOnEnterBetween / evtResolveShrine`、`33` `v47CardCount / v47MetaOnBoss / v47OnBossKilled / v47PanelTabRects`、`36` `showJump`、`28` chips | 见 §4 各组表内「v48」标注 |

存档键速查：`tincan.run` → 19（v48 增 `kind / mods / v48Reroll`）；`tincan.ach` / `tincan.history` / `tincan.daily` → 31（`history` 增 `mode` 值 `weekly / endless / rush` 与可选 `replay:1`）；`tincan.daily2` → 55；`tincan.weekly` / `tincan.rush` / `tincan.endless` → 56；`tincan.asc` / `tincan.meta` → 33；`tincan.best` → 12 / 35；`tincan.lang` → 01；`tincan.opt` → 02。

QA 钩子速查（v48）：`window.__v48`（55 + 56 各自 `Object.assign(window.__v48||{}, …)` 合并）；`__v48.codeMake / codeParse / dailyAffix / dailyCurve / daily2.{load,save,commit,replay,defaults,key} / shareText / isoWeek / setDate`，`__v48.mods / modOf / weekSeed / weekMods / weekly / rush / endless / startWeekly / startBossRush / startEndless / endlessMods(w) / devJump(w)`，另有测试便利键（`openCode / closeCode / submitCode / modal / inputOpen / codeErr / chipRect / rows / rowInfo / overLayout / rushRank / fmtScore / weeklyShare / exitAlt / overClick / clickModal / applyMods / annotateSpawnQ / waveTypeFor / dropSpot / rushFinish / endlessFinish / state` 等）。`__v47.tab` 允许 `'daily'`（成就面板第三 tab）。

## 5. 开发约定

### 5.1 只改 src，不手改 index.html

- **只改** `src/js/*.js` 与 `src/template.html`（必要时 `src/manifest.json`）；`index.html` 是构建产物，**不要手改**——`--check` 与 CI 会拦截不一致。
- 提交时把 `src/` 与重建出的 `index.html` **一起提交**；`src/snapshot.json`、`src/manifest.json` 若随本次改动变化也一并提交。
- 编码统一 **UTF-8 无 BOM、LF**。
- 不要格式化/重排无关代码：即使已拆模块，最小 diff 仍利于审阅、blame 与回溯。

### 5.2 模块的硬性规则

| 规则 | 由谁校验 |
|---|---|
| 每个模块是**共享同一脚本作用域的有序片段**：不是 ES Module，不写 `import` / `export`，也没有包一层 IIFE | 构建按原样拼接（写了 `export` 会直接语法失败，T5 会报） |
| 模块边界必须在**顶层**：首行不得是缩进语句，也不得以 `)` `]` `}` 开头（应是顶层语句或注释） | T3 |
| 序号 = 文件名前两位数字，必须 `00…58` **连续递增**（v48.0.0：59 个模块），manifest 顺序与之一致 | T3（`parseInt(file.slice(0,2))` 逐项 +1） |
| 文件名数字前缀固定两位（`00`–`99`），后接小写 slug 与 `.js` | 约定（T3 只读前两位） |
| 模块内不得出现 `</script` 字面量（大小写不敏感） | `build.mjs` + T3 |
| 模块非空；**每个文件以 LF 结尾** | T3 查非空；结尾换行由构建的拼接方式决定——`parts.join('')` 不补分隔符，缺了结尾换行会和下一模块首行粘在一起 |
| 模块清单（file / title / lines / bytes）准确登记 | `build.mjs` 校验 file 的存在、唯一、序号；`lines` / `bytes` 是展示字段，**构建与测试不校验其与磁盘一致**，请改完顺手同步（`--list` 打印的是实时字节数） |

### 5.3 新增模块

1. 新建 `src/js/NN-slug.js`，`NN` 取下一个未用序号（当前 59 个 → 下一个是 `59-…`；v48 追加 55/56/57 时已把原 `55-main-loop.js` 改名为 `58-main-loop.js` 以保持序号连续）；
2. 在 `src/manifest.json` 的 `modules` 末尾登记 `file`、`title`、`lines`、`bytes`；
3. **推荐追加到末尾**（运行时顺序即依赖顺序，追加到末尾不会改变任何既有初始化的先后）。如确需插入中间（例如把某段逻辑挪到使用方之前），必须把其后的文件全部重命名以保持序号连续，并同步 manifest 与 `snapshot`（重建即更新）；
4. `node tools/build.mjs` → `node --test tools/build.test.mjs` → 回归（5.5）。

### 5.4 依赖顺序：顺序即依赖

所有模块拼进同一个 `<script>`，等价于原单文件的一段连续代码：

- **函数声明会提升**，所以模块 A 里调用模块 B 里定义的 `function` 通常没问题（哪怕 B 在 A 之后）；
- 但**顶层 `const` / `let` 的初始化顺序**必须先定义后使用：`00-core.js` 的 `cv`/`ctx`/`T`/`VER`、`02-config.js` 的视图与设置常量、`07-fx-entities-gear.js` 的 `PARTS`/`PAL`/`SLOT_*`、`01-i18n.js` 的 `EN`/`LANG` 等，都在顶层被后续模块直接读取或执行（例如 `03`/`32`/`33` 在加载时就 `Object.assign(EN, …)`）。
- **当前顺序就是原单文件的顺序**，是已验证可工作的顺序。不要为了「看起来按主题排好」而移动模块；需要移动时按 5.3 第 3 条处理，并跑完整回归。

### 5.5 改动后的标准流程（本机）

```powershell
cd "C:\DSH Game\github-publish"
node tools/build.mjs
node --test tools/build.test.mjs
node "C:\DSH Game\v48\v480\eng\verify-v48.mjs" "C:\DSH Game\github-publish\index.html"
```

1. `build.mjs`：重建 `index.html` 并刷新 `snapshot.json`；
2. `build.test.mjs`：T1–T5 自检（见第 6 节）；
3. `verify-v48.mjs`：一键回归，依次跑 `qa_daily.mjs`（每日/成就/战绩/普通回归，**89 项**）、`qa_i18n.mjs`（双语 i18n，**132 项**）、`ci-smoke.mjs`（无头冒烟，版本/SHA/字节从候选自动推导，**13 项**），v48.0.0 候选实测约 53 + 56 + 9 秒。注意它不是仓库内工具（在 `v48/v480/eng`，路径写死 `C:/DSH Game`），也不包含 v48 新模式 / 词缀 / Boss Rush / 无尽 / 每日 2.0 的专项 QA——需要时另跑 `v48/v480/qa-new/daily2/qa_v48_daily2.mjs`（**112 项**）、`v48/v480/qa-new/modes/qa_v48_modes.mjs`（**122 项**），以及 `v48/v480/qa-run/` 的 integration（64）/ extra（26）与 `v48/v480/qa-merged/` 下的 pad（98）、access（47）、boss3（94）、elite（58）、armory2（99）；
4. 全部通过后再提交 `src/` 与 `index.html` 一起。

### 5.6 版本 bump

版本号不是单一来源，bump 时按下面顺序一次改齐：

1. `src/template.html` 的 `<title>`（`TINCAN · 铁罐 vX.Y.Z`）；
2. `src/js/00-core.js` 的 `const VER = 'vX.Y.Z'`；
3. `src/manifest.json` 的 `version`（构建时写入 `snapshot.version`）；
4. `tools/build.test.mjs` T4 会断言 `snapshot.version === manifest.version` 且 `index.html` 的 `<title>` 与 `const VER` 均等于该版本（无硬编码，三处改齐即可通过）；
5. 运行 `node tools/build.mjs`（自动重写 `snapshot.json`）与 `node --test tools/build.test.mjs`；
6. 发布流程照旧同步其余常量：根 `manifest.json`（PWA 清单）、`sw.js` 缓存名、`tools/ci-smoke.mjs` 的 `EXPECTED_VERSION` / `EXPECTED_INDEX_SHA256` / `EXPECTED_INDEX_BYTES`，并复制一份 `index.vX.Y.Z.html` 入口副本；然后再提交、推送、等 Actions 与 Pages。

## 6. 快照与回归测试

### 6.1 `src/snapshot.json`

最近一次**正常构建**（不带 `--out`）自动写入的产物指纹：

| 字段 | 当前值（v48.0.0） | 含义 |
|---|---|---|
| `version` | `v48.0.0` | 构建时 `src/manifest.json` 的 `version` |
| `file` | `index.html` | 产物文件名 |
| `bytes` | `1076294` | 产物字节数 |
| `sha256` | `5B3E3754…C9486` | 产物 SHA-256（大写 hex） |
| `scriptInnerBytes` | `1074732` | 59 个模块 UTF-8 字节总和（= 内联脚本字节） |
| `modules` | `59` | 模块数 |
| `generatedBy` | `tools/build.mjs` | 生成者 |

**用途**：防「改了 src 忘了重建」和「版本 bump 后产物漂移」——T3 拿模块字节总和 / 模块数对照 snapshot，T4 拿 snapshot 对照当前 `index.html`。它是**产物指纹**，不是源码哈希；改 src 后只要做过一次正常构建，snapshot 就随之更新，不需要手改。

### 6.2 构建自检 T1–T5（`tools/build.test.mjs`，`node:test`）

| 用例 | 断言 | 失败意味着 |
|---|---|---|
| **T1** | `node tools/build.mjs --check` exit 0 且输出 `CHECK PASS`（等价于 index.html 与 src 构建结果逐字节一致） | `index.html` 不是 `src/` 的产物（忘重建 / 手改 / 合并残留） |
| **T2** | 两次独立 `--out` 构建产物字节与 SHA-256 相同，且与 `index.html` 相同（确定性 / 可复现） | 构建结果不确定，或 `index.html` 与 `--out` 输出不一致 |
| **T3** | manifest ↔ `src/js` 文件集合完全一致（无缺漏、无孤儿、无重复）、序号连续递增、模块非空、首行顶层、无 `</script`、模块字节总和 = `snapshot.scriptInnerBytes`、模块数 = `snapshot.modules` | 清单登记错 / 切点不在顶层 / 新增模块没登记 / 快照过期 |
| **T4** | `snapshot.bytes` = `index.html` 字节数、`snapshot.sha256` = `index.html` 的 SHA-256、`snapshot.version === 'v48.0.0'` | 忘重建、手改产物，或 bump 后未更新 T4 期望值 |
| **T5** | 按 manifest 拼出的脚本单独跑 `node --check` 通过 | 拼接后的脚本有语法错误（含跨模块边界的问题） |

实测（v48.0.0 最终候选 `1,076,294 B / 5B3E3754…C9486`）：`tests 5 / pass 5 / fail 0`，约 0.6 秒。E 落地时（v47.0.0 / 56 模块）同样 5/5。

### 6.3 回归测试体系（仓库外本地）

E 本身是纯结构重构，行为回归由既有 QA 体系兜底。这些脚本在 `C:\DSH Game\v48\v480\` 等工作区，不在发布仓库内，也不进 CI：

| 工具（v48.0.0 候选实测） | 覆盖 | 规模 |
|---|---|---|
| `v48/v480/eng/verify-v48.mjs <candidate>` | 一键跑 `qa_daily.mjs` + `qa_i18n.mjs` + `ci-smoke.mjs` | **89 + 132 项 + 冒烟 13 项 → ALL PASS** |
| `v48/v480/qa-run/qa_daily.mjs`（verify-v48 直接使用） | 每日挑战 / 成就 / 战绩 / 普通回归（v48 适配 T5/T6/T7 分享模板） | **89 项** |
| `v48/v480/qa-run/qa_i18n.mjs`（verify-v48 直接使用） | 双语 i18n（v48 适配 A12 标题「模式」、E1 新文案） | **132 项** |
| `v48/v480/qa-new/daily2/qa_v48_daily2.mjs` | **新增**：每日 2.0（挑战码、词缀、回放、连续 / 周目标、每日 tab、输入浮层、EN、跨线） | **112 项** |
| `v48/v480/qa-new/modes/qa_v48_modes.mjs` | **新增**：模式层（11 词缀、周常、Boss Rush 状态机、无尽深潜 / 封顶、模式面板三视口、EN、回归） | **122 项** |
| `v48/v480/qa-run/qa_v47_integration.mjs`、`v48/v480/qa-run/qa_v471_extra.mjs` | 联合回归（1.3–1.5 普通 Heat 0 对 v46.0.0 基线逐字节 ===、4.9 旧续玩档、5.1 成就 11、5.3 军械库 11 件 295）与 v47 专属集成断言 | **64 项 / 26 项** |
| `v48/v480/qa-merged/{access,armory2,boss3,elite,pad}/test-*.mjs` | 既有特性回归（v48 适配：access S5 模块数 59、elite H2 因 `iron_skin` +150 押金后 500、armory2 S1 版本号；pad 含手柄 + 改键 + integration-pad 副本） | **47 / 99 / 94 / 58 / 98 项** |
| `v48/v480/perf/raw/v48.0-release-r1.summary.json`（`v46.1/perf/perf-spike.mjs`） | 60s live 性能：avgFps 236.22、p99.9 37.4ms、max 187.5ms、frames 14,203、pageErrors 0 | 单轮（profile 开） |

- v48.0.0 汇总：`build --check` PASS、`build.test` 5/5、`ci-smoke` 13/13；`verify-v48` ALL PASS（89 + 132 + 13）；新增 112 + 122；既有回归 486/486（64 + 26 + 98 + 47 + 94 + 58 + 99）；**真实产品缺陷 0**（失败项均为测试脚本的过期假设 / 夹具，已适配并记录，未为过测改游戏行为）。日志在 `v48/v480/logs-r1/`、`logs-r2/`、`logs-r3/`；性能摘要见 `docs/perf/PERF_SUMMARY_v48.0.0.md`。
- 注意：QA 断言里写死了部分文案与版本号；改文案 / bump 版本时要同步更新对应 QA。旧 harness（`v48/v472` 及更早）对 v48 的模块数 / 分享模板 / 版本断言已过期，以 `v48/v480/qa-merged` 与 `qa-new` 为准。

### 6.4 仓库内 QA（tools/qa）

v48.0.0 的两套特性验收 harness 已从工作区收编进仓库 `tools/qa/`，零 npm 依赖（Node ≥ 22 + 本机 Chrome/Edge，共用 `tools/cdp-lite.mjs`），对构建产物 `index.html` 运行。在仓库根执行：

```powershell
node tools/qa/qa-daily2.mjs      # 每日挑战 2.0，12 组 112 条 → SUMMARY: pass=112 fail=0
node tools/qa/qa-modes.mjs       # 模式层（周常/Boss Rush/无尽/面板/回归/EN），12 组 122 条 → pass=122 fail=0
npm run qa                       # 依次跑两条（= 上面两条命令）
```

- **默认候选**：仓库根 `index.html`（由 `import.meta.url` 推算，无写死绝对路径）；也可传 `[candidateIndex.html]` 指定其它单文件入口。静态资源从候选所在目录只读提供（默认即仓库根：`vendor/`、`icons/`、`manifest.json`）。
- **输出位置**：默认写系统临时目录 `<os.tmpdir()>/tincan-qa/daily2|modes/`（`qa-v48-daily2-results.json` / `qa-v48-modes-results.json` 与 `shots/*.png`）；`--out=DIR` 改输出目录，`--no-shots` 跳过截图。不在仓库内留产物。
- **modes 参数**：`--baseline=FILE` 改 12.4–12.7 的 v47.2 基线（默认仓库根 `index.v47.2.0.html`，缺失时该组记 `SKIP` 不计 fail）；`--root=DIR` 改静态资源根。
- **覆盖组**：daily2 = G0 钩子、G1 挑战码格式、G2 解析防呆、G3 窗口、G4 同码同局、G5 回放开局、G6 回放结算、G7 连续、G8 周目标、G9 词缀（纯函数/副作用冒烟）、G10 7 日曲线、G11 面板/输入、G12 EN；modes = G0 组装预检、G1 ISO 周、G2 选词/种子（105 个 ISO 周）、G3 周常开局、G4 词缀效果逐条、G5 周常结算、G6 Boss Rush、G7 Boss Rush 失败、G8 无尽曲线、G9 无尽交互、G10 无尽封顶、G11 模式面板、G12 回归/EN。
- **与 §6.3 的关系**：§6.3 表中的 `qa-new/daily2`（112 项）与 `qa-new/modes`（122 项）即这两套脚本的原始工作区版本，现仓库内入口为 `tools/qa/qa-daily2.mjs` / `tools/qa/qa-modes.mjs`（断言原样，仅参数化路径/输出）。用法、加断言方法与原则见 `tools/qa/README.md`；CI 仍只跑构建自检 + `tools/ci-smoke.mjs`，`npm run qa` 为本地验收。

## 7. 与旧 `v47/eng/CONVENTIONS.md` 的关系

旧的《v47 轻量工程化约定（E 方案）》（`C:\DSH Game\v47\eng\CONVENTIONS.md`，仓库外）是在**拆分之前**写的：当时结论是「不先做全量模块化重构」，保留单文件为唯一可发布真源，用「每路独立候选副本 + 最小 diff + 3-way merge + 一键回归」撑住 v47 三路并行；并写明「等 v47 后若合并冲突成常态，再做『按 render / ui / state / i18n / features 拆文件 + 构建打包回单文件』的专项」。v47 合并时出现的 4 处冲突正是这个触发条件，E 路线就是这个专项。

现在（全量 `src/` 拆分落地后）：

- 并行开发可以直接**各自负责 `src/js` 中的模块文件**，不再需要先复制整份 `index.html` 候选；改动落在不同模块文件上，git 层面天然分开；
- 跨模块改动（共享状态 `S` / `P`、`UPGS`、`EN` 词典、`OPT` 等）仍按 Lead 合并，合并前各自先过 5.5 的构建 + 自检；
- 旧文档的其余约定（`tincan.<name>` 存档键、新文案进词典、发布常量同步、发布走原流程）继续有效；仅「唯一真源是单文件 index.html」这一条被本文取代——**源码真源是 `src/`，`index.html` 是构建产物**。

## 8. 未做 / 边界

1. **不是 ES Module**：没有 `import` / `export`，没有打包器、转译器、压缩器或 source map。构建就是「按 manifest 顺序读文本 → `join('')` → 替换模板标记」，产物即原始脚本的逐字节重现。引入打包器不在 E 的范围。
2. **模块是「按原文件顺序切的片段」，不是按职责重新架构**：切点只保证落在顶层边界，不保证主题内聚。已知的错位包括：
   - 标题界面的**绘制与点击**（`drawTitle` / `clickTitle` / `viewToggleRect`）实际在 `34-qa-hooks.js`，`30-title.js` 只有布局辅助（`stepperLayout` / `camBtns` / `titleBtns`）；改标题外观请去 34；
   - `03-boss-variants.js` 是 v47 内容，却位于 `02-config.js` 之后（原文件顺序），没有与 31–33 排在一起；
   - `01-i18n.js` 只有基础 `EN` 词典，v47 的 `EN_V47B` / `EN_V47E` / `V47_TXT` / `EN_V47` 定义在 03 / 32 / 33 并由各模块自行并入 `EN`（manifest 中 01 的 title 写「EN_V47B/E/V47 并入」指的是并入后的共享 `EN`，不是文件里含有它们）；
   - `viewToggleRect` 等少量函数因切点粒度被分到了相邻片段。以上都不影响运行，只是阅读/定位时的注意点；若将来要「按职责搬家」，属于行为等价的模块重排，须走完整回归。
3. **GL / 2D 仍是双渲染栈**：WebGL 3D（38–50）与 Canvas2D 伪 3D / 2D 叠加（21–24、51–52）并存，`?gl=0` / `?gl=1` 可强制切换，E 没有动它们。
4. **不要把它当作重写引擎的许可**：E 的验收线是「产物逐字节一致、行为零变化」。任何玩法、数值、文案、渲染改造都应另立任务，按 `src/` 正常开发流程走并跑回归；不要借「已经模块化了」在 E 里夹带行为改动。
5. **CI 只做「构建一致性 + 无头冒烟」**：T1–T5 与 `ci-smoke.mjs` 在 GitHub Actions 里跑；功能/双语/性能 QA 仍是仓库外本地脚本（路径写死本机），未进 CI。
6. **`manifest.lines` / `manifest.bytes` 是展示字段**：构建和测试都不校验它们与磁盘文件一致（`snapshot.scriptInnerBytes` 由实时读取的模块字节算出）。改模块后请手动同步，避免模块地图漂移。
7. **PWA 的 `manifest.json` / `sw.js` 不参与构建**：`src/template.html` 里保留了对 `vendor/three.min.js`、`manifest.json`、`icons/` 的引用；Service Worker 注册仍在 `58-main-loop.js`（原 `55-main-loop.js`，v48 仅改名）。发布时 `index.vX.Y.Z.html` 副本与 `dist/` 打包仍需按发布流程重新生成。
