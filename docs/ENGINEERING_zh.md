# TINCAN 工程结构、构建与开发约定（E 路线 · 技术债）

> 面向维护者与贡献者 · 适用：v47.0.0 的 E 路线（源码拆分）落地后，随 **v49.2.0** 更新（2027-01-02，**已发布**；发布提交 `4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`（`4d5a3ab`，5 files changed +19,471/−7），已 push `65e73b6..4d5a3ab main -> main`；线上入口 `index.html` = `index.v49.2.0.html` = **1,199,241 B** / `9B163F80…D8BB` / 64 模块 / scriptBytes 1,197,679 / 19,430 行；`VER='v49.2.0'`、`<title>TINCAN · 铁罐 v49.2.0</title>`；`build --check` PASS、`build.test` 5/5、`ci-smoke` 13/13；全套回归 r1 **16 步 / 18 套件 / 1,421 条全过（`allOk=true`）**；性能 60 s 单轮 avgFps **235.5**（与 v49.1.0 基线持平、无明显回归）；`dist/TINCAN-v49.2.0.zip` 1,355,170 B / `89B3EFE8…FA65`（17 条目 / 3,606,872 B）；Actions `smoke` run `53175213124` success、`pages build and deployment` run `53175211707` success、Pages `built@4d5a3ab`（updated_at 2027-01-01T17:45:13Z）、GitHub Release `v49.2.0` Latest（published 2027-01-01T17:45:37Z）；回填提交 `docs: record v49.2.0 release`（待 Lead commit；哈希待补记）。**线上为 v49.2.0**；上一正式版 v49.1.1（2027-01-02 已发布，发布提交 `54d1e53`、文档回填 `5f2b0fa`、补记 `65e73b6`；`index.v49.1.1.html` = 1,189,091 B / `74886648…F8EC4`，保留回退；发布包 `dist/TINCAN-v49.1.1.zip` 1,332,122 B / `B2ECF697…0023`）；更早正式版 v49.1.0（`index.v49.1.0.html` = 1,180,252 B / `09CC96E8…9C8674`）与 v48.1.0 入口保留。**itch 同步自 v49.1.1 起暂停**——v49.1.0 是 itch 上最后一个同步版本，itch 停留 v49.1.0（v49.1.1 与 v49.2.0 均未动 itch）；**v49.2.0 只发 GitHub**（Release / Pages / 文档）。v49.2.0 文档见 `docs/RELEASE_NOTES_v49.2.0.md`、`docs/project/RELEASE_RECORD_v49.2.0.md`；v49.1.1 已发布记录见同名 v49.1.1 文档。
> 本文所有数字均来自对仓库文件的实测（2027-01-02，v49.2.0 已发布）：`src/manifest.json` **64 个模块**（19,430 行 / 1,197,679 字节）、`node tools/build.mjs --check` 通过、`node --test tools/build.test.mjs` 5/5 通过；入口 `index.html` = `index.v49.2.0.html` = **1,199,241 字节 / SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`**（`<title>TINCAN · 铁罐 v49.2.0</title>`、`VER='v49.2.0'`）。v49.1.1 已发布（`54d1e53`）为 64 模块 / 19,319 行 / 1,187,529 字节 / 入口 1,189,091 字节（`74886648…F8EC4`）；v49.1.0 已发布（`93c7e07` / `decef21`）为 64 模块 / 19,202 行 / 1,178,690 字节 / 入口 1,180,252 字节（`09CC96E8…9C8674`）；v49.0.0 候选（`f160f03`）为 63 模块 / 18,923 行 / 1,161,653 字节 / 入口 1,163,215 字节（`92A62861…3605`）；v48.1.0 已发布时为 61 模块 / 18,238 行 / 1,126,533 字节 / 入口 1,128,095 字节（`4D47D53E…44EE`）。§1–§2 中「v47.0.0 时 56 模块 / 933,624 字节 / 935,186 字节」「v48.0.0 时 59 模块 / 1,076,294 字节」「v48.1.0 时 61 模块 / 1,128,095 字节」等表述为历史数字，当前值见 §4 与 §6.1。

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
│     └─ 63-main-loop.js            最后 1 个片段（v49.1：64 个；历史 55-main-loop.js → 58 → 60 → 62 → 63；共享同一脚本作用域，无 import/export）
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
[build] CHECK PASS: index.html == src build  bytes=1180252 sha256=09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674 modules=64
[build] bytes=1180252 sha256=09CC96E8…9C8674 modules=64 scriptInnerBytes=1178690   ← 正常构建的输出（v49.1.0 候选实测）
```
（v49.0.0 候选为 `bytes=1163215 … modules=63 scriptInnerBytes=1161653`；v48.1.0 已发布时为 `bytes=1128095 … modules=61 scriptInnerBytes=1126533`；v48.0.0 时为 `bytes=1076294 … modules=59 scriptInnerBytes=1074732`。）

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
| T3 `模块序号应连续递增` | 文件名数字前缀不连续或 manifest 顺序乱 | 保持 `00…63`（v49.1.0：64 个模块；v49.0.0 为 `00…62` / 63 个；v48.1.0 为 `00…60` / 61 个；v48.0.0 时为 `00…58` / 59 个）连续递增、manifest 按同序排列 |
| T3 `模块字节总和应等于快照中的 scriptInnerBytes` / T4 快照不一致 | 改了 `src/` 却只跑了 `--out`（`--out` 不写 snapshot）或没重建 | 跑一次不带 `--out` 的 `node tools/build.mjs` |
| T4 版本一致性断言失败 | `manifest.version`、`src/template.html` 的 `<title>`、`src/js/00-core.js` 的 `VER` 三处不一致（或 snapshot 过期） | 按 5.6 bump 清单改齐并重建 |

## 4. 模块地图

由 `src/manifest.json` 生成（`node tools/build.mjs --list` 可随时重新打印）。**行数**是 manifest 的 `lines` 字段，等于文件内换行符个数（等价 `wc -l`）：每个模块都以 LF 结尾，因此 `split('\n').length` 会比它多 1（末尾空串）。**字节**是该文件的 UTF-8 字节数。v49.2.0 已发布实测 64/64 个模块的 `lines` / `bytes` 与磁盘文件一致；合计 **19,430 行 / 1,197,679 字节**（= `scriptBytes` = `snapshot.scriptInnerBytes`）。模块序号 **00…63 连续**：v49 D0 `fadf2b5` 让位出 `60-v49-evolve.js` / `61-v49-custom.js` 与原 `60-main-loop.js` → `62-main-loop.js`；**v49.1 D0 `8948ee8` 再让位**：新增 **`62-v491-freelook.js`**（自由视角），原 `62-main-loop.js` 改名 **`63-main-loop.js`**（仅改名，v49.1 实现再加 1 行 `v491CamTick(dt)`；`45e3cc4` 俯仰 360° 再让 63 加 `?tilt=` 归一；**v49.1.1 无模块增减 / 改名，仍 64 模块**；**v49.2.0 仍 64 模块，无新增 / 改名，改 15 个模块 + `00-core`（VER）**）。`55-v48-daily2.js`（785 行 / 42,121 B，v49 加浮层扩展与自定义路由）与 `56-v48-modes.js`（725 行 / 39,222 B，v49 加 custom 分支与副标题）为 v48 两条线的实现并承接 v49 接线；`57-v481-gamepad.js`（437 行 / 19,854 B，手柄菜单焦点；v49 over 加 custom）与 `58-v481-share.js`（673 行 / 32,343 B，成绩分享卡 / 解锁进度 / 首用引导；v49 summary 加 custom、v49.1 `v481GuideTick` 合并写 `tincan.guide`）；`59-v48-themes.js`（占位 1 行 / 127 B，v49 主题 6 预留，本版未动）；**`60-v49-evolve.js`**（147 行 / 8,132 B，进化/合成，C 线）与 **`61-v49-custom.js`**（421 行 / 17,898 B，自定义挑战码 UGC，A 线）；**`62-v491-freelook.js`**（**309 行 / 16,823 B；v49.1.1 R3：yaw 360° + 可玩俯仰 0–85° + `X` 看板底面展示（180°）**）；`63-main-loop.js`（**113 行 / 4,549 B**，主循环；v49.1.1 展示冻结 `update(dt)`）。v49.1 / v49.1.1 另有 host / 渲染层改动：`02-config.js`（**414 / 19,965**，v49.1.1 加 `V491_TILT_MAX=85` / `COS_TA` 布局 / 读档夹持 / `saveOpt` 展示写回）、`08-input.js`（**455 / 23,855**，v49.1.1 夹 0–85 / `camTiltCur` / 展示输入屏蔽 / `X` 入口）、`22-draw-cache-tiles.js`（**216 / 8,443**，v49.1.1 `refreshView` 用 `COS_TA`、GL 路径不重建 2D 缓存）、`36-pause-settings.js`（**327 / 18,791**，v49.1.1 tilt 滑条 0–85 / 箭头夹住）、`41-gl-scene-update.js`（**287 / 18,559**，v49.1.1 `glToWorld` 近地平线保护 / 锈带四向实例）、`52-main-draw.js`（207 / 8,682）、`03`（774 / 42,549）、`07`（206 / 11,745）、`21`（678 / 28,875）、`23`（370 / 18,577）、`24`（647 / 25,281）、`29`（148 / 7,629）、`38`（621 / 38,108）、`45`（175 / 8,935）、`46`（255 / 16,003）、`51`（260 / 15,015）。**v49.2.0（64 模块，改 15 个模块 + `00-core` VER，上列为 v49.1 / v49.1.1 历史值）**：`02`（**414 / 20,018**，fit shade 私有流）、`06`（**490 / 25,631**，视觉私有流 `_grndVis / v492BootCompat / grndVis / rndV / rndiV`）、`08`（**469 / 25,230**，手柄相机 `PAD.camMod` / LB 修饰键 / D-pad 缩放 / LB+B 复位 / 展示中 `pollGamepad`）、`12`（**240 / 8,387**，触屏瞄准过 YAW）、`22`（**216 / 8,563**，shade 与 `buildFloorCells` 私有流）、`34`（**210 / 12,535**，`padInfo` 增 camMod/camX/camY/camZoom）、`38`（**676 / 42,711**，看板 rim / underMesh / 底面贴图 / base tile / fog）、`41`（**289 / 18,751**，`v492BoardLayout`）、`43`（**201 / 11,970**，BOSS 烟 billboard）、`47`（**509 / 180,802**，quadGeo billboard）、`49`（**626 / 45,804**，炮口焰 billboard + `glFxOnExplode` 私有流）、`50`（**339 / 22,547**，billboard 四元数 + 履带尘私有流）、`51`（**261 / 15,188**，点光光晕正圆）、`62`（**320 / 17,822**，`v491CamTick` 手柄相机 + 展示中 `pollGamepad`）、`63`（**114 / 4,683**，boot 后 `v492BootCompat=false`）；`00-core` 仅 VER（12 / 637 不变）。合计 **19,430 行 / 1,197,679 字节**。

> 下表按主题分组只是**阅读导航**；运行时顺序永远是 manifest 顺序（即原单文件里的先后顺序）。有些模块的「住处」和主题不一致（例如 03 是 v47 内容却排在配置之后；标题绘制在 34），原因见 8.2。

### A. 核心、配置与资源（8 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 00 | 00-core.js | 'use strict'、全局画布与常量、VER | 12 | 637 |
| 01 | 01-i18n.js | i18n 运行时（i18nBootLang/LANG/tr/syncDocLang/setLanguage）与基础英文词典 `EN`（各线 EN_V47B/E、V47_TXT/EN_V47、EN_V48D/EN_V48M 在 03/32/33/55/56 定义并并入） | 421 | 18771 |
| 02 | 02-config.js | 3D 视图参数、分辨率/铺满适配、工具函数、设置 OPT/DIFF 等；**v49.1** `applyYaw(deg)` 任意角归一到 `(-180,180]`（移除旧 ±60° clamp）；**`applyTilt(deg)` 任意角归一到 `[0,360)`（`TILT_DEG`，不再 clamp 0..55）+ `cos` 夹 ±0.05（避免 tan 无穷 / 地面零厚度；±2.9° 内近似）+ `COS_TA = |COS_T|` + `TAN_T = SIN_T / c`（`COS_T` 保持带符号，`cos<0` 即底面视角）**；**v49.1.1 R3** 新增 `const V491_TILT_MAX = 85`（可玩俯仰上限，避开 90° 奇异）；`chooseLayout()` 的 `gh` / `fill` 与 `fit()` 的 `OYW` 改用 `COS_TA`（\|cos\|，展示 / 过渡 tilt>90° 布局与居中不再退化）；读档 `OPT.tilt = clamp(o.tilt, 0, V491_TILT_MAX)` + `isFinite` 保护（旧 v49.1.0 存档 >85 夹 85）；`saveOpt()` 展示中写回进入前可玩俯仰（`v491ShowcaseActive()` → `v491ShowcaseSavedTilt()`，不写 180）；`applyTilt(deg)` 底层仍接受任意角（180 展示 / 过 90° 过渡）；**v49.2.0** `fit()` 的 shade 填充改走视觉私有流 `rndV`（不再消耗玩法 `grnd`） | 414 | 20018 |
| 04 | 04-audio.js | WebAudio 音效与程序化背景音乐 | 286 | 11641 |
| 05 | 05-map.js | 地图网格/瓦片类型/setTile 等 | 28 | 1809 |
| 06 | 06-art-tokens.js | v43 三方向画风 token 与取色/噪声工具；v48 追加 `WAVE_TYPES.drop` 一行；**v49.2.0** 新增视觉私有流 `_grndVis = grndMake(0x51ED5EED)`、`v492BootCompat`、`grndVis()`、`rndV` / `rndiV`（boot 期返回 `_grnd()`，boot 后走私有流） | 490 | 25631 |
| 07 | 07-fx-entities-gear.js | 特效状态、实体、装备数据；`S` 字面量含 v48 默认字段（kind/mods/brStage…）；**v49** `S` 字面量加 `evos: []`（+1 行）；**v49.1** 半径改 `COS_TA` | 206 | 11745 |
| 08 | 08-input.js | 输入（键盘/鼠标/触屏）；v48 挑战码浮层键盘隔离、`M` 键、模式面板 / over alt 点击分发；**v48.1** `pollGamepad()` 调 `v481PadTick()`（1 行）、顶层抽出 `clickOver(p)`；**v49** `clickOver` 的 over 分派条件加 `\|\| S.kind==='custom'` → `v48OverClick(p)`；**v49.1** 新增 `camNormYaw` / `camYawDelta` / `camNormTilt`、`updateCamDamping` 最短角差（yaw + tilt）+ 近目标吸附 + 去取整 + settle 阈值 0.03 / 0.03 / 0.003、`blur` / `endPointer` → `v491CamUp()`、`pointerdown` 中键分支、`pointermove` 非触屏 `v491CamMove`、`wheel` 监听 `v491Wheel`；**v49.1.1 R3** `camNormTilt(d)` 改夹 **`[0, V491_TILT_MAX]`**（0–85，不再归一到 [0,360)）；新增 `camTiltCur()`（展示 / 退出过渡允许 0–180，正常玩法 0–85）；触屏俯仰 `camNormTilt(...)` 夹 0–85、展示中忽略触屏俯仰；`keydown` 顶部新增展示分支（`Esc` / `X` → `v491ShowcaseExit()`；`Q/E/R/T` 入 keys；`Space/Enter/方向键` 仅 preventDefault；其余吞掉）+ `X` 进入分支（`!e.repeat && !v491KeyBusy('KeyX') && v491ShowcaseEnter()`）；`pointerdown` 展示分支只放行中键（`e.button===1 → v491CamDown`），其余点击忽略；**v49.2.0** 手柄相机：`PAD.camMod`（`LB` / button 4 按住）→ 右摇杆环绕 110°/s / 俯仰 55°/s（死区 0.22，夹 0–85°）、D-pad 上/下缩放 0.55/s（1.0–2.0×，`PAD.camZoom`）、`LB+B` 复位；LB 按住时 `PAD.aim=false`、A 不冲刺；不按 LB 时右摇杆瞄准 / D-pad 与左摇杆移动照旧；`padReset` 清 camMod/camX/camY/camZoom | 469 | 25230 |

### B. 玩法 / 模拟（12 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 09 | 09-particles.js | 粒子 | 39 | 1404 |
| 10 | 10-movement-dash.js | 移动与碰撞、冲刺；v48 `no_dash` 冲刺守卫 | 80 | 2807 |
| 11 | 11-bullets.js | 子弹 | 124 | 4688 |
| 12 | 12-player.js | 玩家状态与行为；v48 `glass_cannon` 受伤 ×2、`gameOver` 仅 normal 写 best；**v49.2.0** 触屏右半屏瞄准修正 YAW 变换：`want = atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)`（与手柄 `PAD.ang` 同式；仅方向，不改移动 / 冲刺 / 手势） | 240 | 8387 |
| 13 | 13-enemies.js | 敌人（AI/受击/击杀/BOSS 弹幕）；v48 无尽深潜 3 处乘数、分数硬顶 | 174 | 8576 |
| 14 | 14-flow-field.js | 流场寻路（8 方向 Dijkstra） | 307 | 13333 |
| 15 | 15-explosions.js | 爆炸 | 49 | 1739 |
| 16 | 16-waves.js | 波次（nextWave/checkWave）；v48 `v48WaveTypeFor`、`v48AnnotateSpawnQ`、`q.drop`、`no_boss_tide`、`iron_skin` +150、`brReward`、200 波封顶、`tight_draft` 重置 | 123 | 6605 |
| 17 | 17-upgrade-cards.js | 升级卡数据与抽取；v48 `tight_draft` 换一批限次、Boss Rush 结尾分支；**v49** `clickCard()` 选卡结算并写 pins 之后调用 `v49EvoCheck()`（1 行） | 174 | 8428 |
| 18 | 18-run-start.js | 开局 / 重来（startGame/reset）；v48 `opts.date`、`kind/mods/dailyReplay`、`v48ApplyStartMods`、`reset` 清 v48 字段、`jumpTo` 守卫；**v49** `reset()` 加 `S.evos = [];`（+1 行） | 130 | 7430 |
| 19 | 19-run-save.js | 断点续玩存档 tincan.run；v48 `v48NoRunSave()` 守卫、`kind/mods/v48Reroll`；**v49** `saveRun()` 写 `evos`、`restoreRun()` 恢复并清洗（归一 / 过滤未知 id / 去重），旧档缺省 `[]` | 130 | 7431 |
| 20 | 20-main-update.js | 主更新 update()；v48 `S.brT += dt`、`q.drop ? v48DropSpot()`、分数硬顶 | 109 | 4771 |

### C. 2D 绘制与界面（13 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 21 | 21-pseudo3d-draw.js | 伪 3D 投影绘制原语（quad/box3/墙体/坦克/贴花）；**v49.1** 椭圆半径改 `COS_TA`（8 处）、`buildWallFaceSprites` 墙贴图高度取 `|lift|` | 678 | 28875 |
| 22 | 22-draw-cache-tiles.js | 绘制：静态层缓存与瓦片预烘焙；**v49.1.1** `refreshView()`：`OYW` 改用 `COS_TA`；**GL 路径（`RENDER_GL && GL`）只做 `computeView()`、不再调用 `rebuildFilters()`**（2D 离屏缓存 / 墙贴图 / 发光 / 焦痕 / 软影 GL 下不用；消除 GL 下拖相机收尾重建 2D 缓存的额外 `grnd` 随机数消耗）；2D 回退仍重建；**v49.2.0** shade 填充与 `buildFloorCells`（每格 4 次）改走视觉私有流 `grndVis / rndV`（刷新 / 重排不再消耗玩法随机数） | 216 | 8563 |
| 23 | 23-extrude3d.js | 伪 3D 挤出；**v49.1** 椭圆半径改 `COS_TA` | 370 | 18577 |
| 24 | 24-draw-tank.js | 绘制：坦克（2D）；**v49.1** 椭圆半径改 `COS_TA`（3 处） | 647 | 25281 |
| 25 | 25-text-ui-shapes.js | 文本绘制与 UI 形状级语言 | 119 | 5150 |
| 26 | 26-hud.js | HUD；v48 每日词缀行、周常词缀行、Boss Rush 计时块、无尽 `v48FmtScore` | 293 | 15711 |
| 27 | 27-card-draft.js | 升级卡选择界面；**v49** `drawCards()` 在有 `S.evos` 时调 `v49EvoHeader(r0)` 画「已进化 ✦ …」一行（无进化时调用序列不变） | 80 | 4383 |
| 28 | 28-between-refit.js | 整备界面；v48 chips 仅 normal、home 调 `v48ExitAlt()` | 106 | 4683 |
| 29 | 29-garage.js | 改装车间；**v49.1** 椭圆半径改 `COS_TA`（2 处） | 148 | 7629 |
| 30 | 30-title.js | 标题界面布局（stepperLayout / camBtns / titleBtns / CAM_LEVELS） | 58 | 2343 |
| 35 | 35-gameover.js | 结束（game over 界面）；v48 回放 / alt 模式结算分派、tag 与新纪录附加；**v49** `drawOver` 条件加 `\|\| S.kind==='custom'` → `v48DrawOverAlt()` | 56 | 3957 |
| 36 | 36-pause-settings.js | 暂停 / 设置；v48 `showJump` 仅 normal、home 调 `v48ExitAlt()`（布局 19 行不变）；**v49.1** `optVal('yaw')` 归一 360°、`optSet('yaw', d)` ±6°、yaw 拖动 `t*360−180`；**v49.1.1 R3** yaw 行不变；**`optVal('tilt') = camNormTilt(tilt) / V491_TILT_MAX`（0–85°：点 50% → 42.5°、25% → 21.25°）、`optSet('tilt', d)` 箭头 ±3° 夹住（`clamp(round(tilt + d*3), 0, V491_TILT_MAX)`：2−3→0、85+3→85、0−3→0）、拖动 `t × V491_TILT_MAX` → `v491CamSetTarget('tilt', …)`（带回退分支）、显示 `round(clamp(tilt, 0, 85))°`**；19 行总数 / 行序不变 | 327 | 18791 |
| 37 | 37-tutorial.js | 新手引导与 HINT_DEFS | 338 | 14431 |

### D. v46 / v47 / v48 / v48.1 / v49 内容线与 QA 钩子（12 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 03 | 03-boss-variants.js | v47 主题 BOSS 变体（五主题）与 bossZones、EN_V47B；**v49.1** 椭圆半径改 `COS_TA`（底面视角防负半径） | 774 | 42549 |
| 31 | 31-v46-progress.js | v46 每日挑战/成就/战绩与面板；v48 回放分支、`v48Daily2OnCommit`、`v48ShareText`、三 tab、mode 列 5 种；**v49** `v46OnRunOver` 条件加 `\|\| S.kind==='custom'` → `v48OnRunOverAlt()` | 478 | 24960 |
| 32 | 32-v47-events.js | v47 波间事件（补给箱/祭坛）与 EN_V47E；v48 `altar_plus`、`bounty_rush`、bossrush 事件关闭 | 322 | 18165 |
| 33 | 33-v47-meta-heat-armory.js | v47 Heat 1–10、钢铁徽章、军械库（V47_TXT/EN_V47）；v48 `v47PanelTabRects` 3 等分、`v47CardCount`、`v47MetaOnBoss` gate、`v47OnBossKilled`（`brDown` / `weekly:<wk>` / Heat 解锁仅 normal） | 560 | 34522 |
| 34 | 34-qa-hooks.js | QA/调试钩子（v47Probe、window.__v46/__v47/__v48）与标题界面绘制/点击（viewToggleRect / drawTitle / clickTitle）；v48 模式 chip 绘制、`clickTitle` modal 分派、chip 点击；**v49.2.0** `padInfo()` 增 `camMod / camX / camY / camZoom` 字段（附加，不改旧字段） | 210 | 12535 |
| 55 | 55-v48-daily2.js | **v48 每日挑战 2.0**：挑战码（`v48CodeHash/Chk/Make/Parse/NormCode`）、回放、每日词缀（`v48DailyAffix`）、`tincan.daily2` 连续/周目标/轻幽灵、每日 tab、挑战码 HTML 输入浮层、`v48ShareText`、`V48D_TXT`/`EN_V48D`；**v49** `codeHint` / `codeSub` 文案 + EN、`v48CodeModalLayout` 加高（h 186→340，新增精选 / 随机区）、`v48PositionCodeOverlay` 摆 4 个新 DOM 按钮、`v48OpenCodeInput` 创建 `v49Feat0/1/2` + `v49CodeRandom`、`v48SubmitCodeInput` 路由 `TINCAN-C-…`（失败 `v48CodeErr = v49cErrText` 不关浮层）、`v48DrawCodeModal` 画「本周精选 {wk}」区 | 785 | 42121 |
| 56 | 56-v48-modes.js | **v48 模式与词缀**：`V48_MODS`（11 条）、`v48Mod/v48ApplyStartMods/v48AnnotateSpawnQ`、周常（`v48WeekSeed/Mods`、`tincan.weekly`）、Boss Rush（`BR_WAVES`、`v48RushFinish`、`tincan.rush`）、无尽（`v48EndlessL` 系列、`v48FmtScore`、`tincan.endless`）、空降波型、模式 chip / 面板、`V48M_TXT`/`EN_V48M`；**v48.1** `v48DrawModal` 在 5 行 rows 之后追加 1 行 `v481DrawModesFooter(L)`；**v49** `v48StartAlt` 支持 `kind==='custom'`（码内难度 / Heat 0 / 种子 / 词缀 / `S.customCode` / `grndSeed`）、`v48ExitAlt` 也 `grndRestore()`、`v48NoRunSave` 含 custom、`v48OnRunOverAlt` custom 提前返回（`_runRecorded` + `v49cRecordRun()`，不写历史 / 总最佳 / 元进度）、`v48DrawOverAlt` / `v48OverClick` custom 分支（再战本码 / 复制成绩 / 返回标题）、`codeSub` 副标题改「每日回放 · 自定义挑战 · 本周精选」 | 725 | 39222 |
| 57 | 57-v481-gamepad.js | **v48.1 手柄菜单焦点**：`v481PadCtx / v481FocusList / v481PadPick / v481PadStickStep / v481PadTick / v481PadStateReset / v481PadNav / v481PadFocusSet / v481PadFocusState / v481DrawPadFocus`、`EN_V481P`（1 条）；焦点覆盖 `title / modes / panel / cards / between / over / pause / garage` 八上下文（`over` 含 `card` 成绩卡 chip）；`window.__v46` 增 `padNav / padFocusSet / padReset / padFocusState / clickOver`；**v49** `v481FocusList('over')` 条件加 custom、`weekly \|\| custom` → `mk('home', OL.home)`（ids `reset,copy,home,card`，默认 `reset`） | 437 | 19854 |
| 58 | 58-v481-share.js | **v48.1 成绩分享卡 / 解锁进度 / 首用引导**：`v481RunSummary / v481BuildShareCard / v481ShareCardDataURL / v481SaveShareCard / v481CardRect / v481DrawOverCardBtn / v481CardClick / v481ModeProgress / v481ModesFooterLines / v481DrawModesFooter / v481GuideTick`、`V481_TXT` / `EN_V481`（47 条）；`window.__v481 = {summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`；新存档键 `tincan.guide`；**v49** `v481RunSummary()` 新增 `mode='custom'` 分支（`modeTag` 自定义挑战 / `fileTag='custom'` / subtitle + 5 行：挑战码、到达波次、本码最佳、击杀、难度·词缀）；**v49.1** `v481GuideTick` 写 `tincan.guide` 改为合并对象（`o.v=1; o.modesTip=1`，保留 `camTip` 等已有字段） | 673 | 32343 |
| 59 | 59-v48-themes.js | **v48 预留占位（v48.1 D0 由 57 让位改名，内容不变）**：v49 主题 6 霜港（1 行，无逻辑；v49.0.0 本版未动） | 1 | 127 |
| 60 | 60-v49-evolve.js | **v49 进化/合成（C 线）**：`V49_EVOS`（8 条 `{id,n,d,a,la,b,lb,f}`）、`V49E_TXT` / `EN_V49E`（18 条）、`v49eTxt / v49EvoName / v49EvoHeader / v49EvoList / v49EvoCheck`；`window.__v49Evo = {list, check, state}`；`S.evos` 已触发 id（按获得顺序）；触发：`f(); clampStats()` → 两线 `taken = UPGS.max` 封存 → `evos.push` → 去 pins + `savePins()` → toast「进化！{n}」→ 金色 ring；不写 `flashA` | 146 | 8132 |
| 61 | 61-v49-custom.js | **v49 自定义挑战码 UGC（A 线）**：`V49C_KEY='tincan.custom'`、`V49C_MOD_IDS`（11，= `V48_MODS` 键序）、`V49C_TXT` / `EN_V49C`、`v49cMake / Parse / NormSpec / ErrText / Fmt / Week / Featured / RandomSpec / Load / Save / Best / RecordRun / ShareText / Start / StartFeatured / StartRandom / Restart`、`v49cFeatLabel / RandomLabel / ModsLabel / ModName / DiffName / CloseOverlays`；码制 `TINCAN-C-<seed7>-<meta3>-<chk4>`（Crockford Base32，meta = diff 2bit \| mask 11bit << 2，chk = FNV-1a32('TINCAN-CUSTOM\|'+payload) 低 20 bit）；`window.__v49Custom = {modIds, make, parse, normSpec, errText, fmt, week, featured, randomSpec, load, best, shareText, start, startFeatured, startRandom, restart, state}`（另附 `save / record / featLabel / modsLabel / texts / key`） | 421 | 17898 |

### E. 3D / GL 渲染（13 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 38 | 38-webgl-core.js | WebGL 3D 渲染器核心；**v49.1** 地板材质 `side: THREE.DoubleSide`（底视可见；底衬 baseMesh 保持单面，不遮底面）；**v49.2.0** 新增 `boardRim`（北/南/西/东四条 `BoxGeometry` 边框，`thick=16`、向外扩 `edge=5`、y∈[−16.05,−0.05]，`v492BoardLayout()` 在初始化与 `floorSig` 变化时按 W/H 重排）、`underMesh`（朝下底面，`underMat` MeshStandardMaterial + 512² 程序化金属面板贴图：4×4 面板 + 接缝 + 铆钉 + 斜向加强筋，repeat W/240×H/240）、`baseMat` 256² tile 贴图（浅灰底 + 淡碎点/网格，随主题 `th.base` tint，repeat 随 W+700/H+700 重算）、`scene.fog = new THREE.Fog(色, 1900, 5600)`（随主题 base 色更新；只作用于内置材质，不影响自定义 ShaderMaterial FX）；**`floorMat.side` `DoubleSide` → `FrontSide`**（底面 180° 展示与水面镜像相机由 underMesh 接管；顶面视角被地板遮住）；新增仅 5 个 Mesh（4 rim + 1 underMesh） | 676 | 42711 |
| 39 | 39-gl-surface-forge.js | v44 程序化地表烘焙（forge 面工 lane）与地面缓存 | 704 | 51014 |
| 40 | 40-gl-textures-deco.js | 主题缓存预热、坦克贴图集、细节/锈带贴图、deco 几何与 glBuildDeco | 413 | 28524 |
| 41 | 41-gl-scene-update.js | glEnsureTextures、相机/投影、贴花、墙体更新；**v49.1** GL 真·轨道相机：`cam.position = (cx+sinY·sinT·D, cosT·D, cz+cosY·sinT·D)`（D=1800）、`cam.up = (−cosT·sinY, sinT, −cosT·cosY)`（过 0°/180° 极点无 lookAt 退化、无翻滚）；**v49.1.1** `glToWorld()` 近地平线保护：`|COS_T| < 0.08 \|\| !(dir.y < −0.06)` → 返回 `GL.lastAim`（初值 `{x:W/2, y:H/2}`；有效交点 `isFinite` 后写回）；`glUpdateWalls()` 墙根锈带**四向实例**（南 +Z / 北 −Z / 东 +X / 西 −X 各向外偏 0.35；东 / 西向位置用 hash 的 `rz0`；`for(side 0..3)`、`nr < 4096` 截断，实例上限 4096 不变）；**v49.2.0** `v492BoardLayout()`：初始化与主题 / 尺寸变化（`floorSig` 变化）时按 W/H 重排 `boardRim` 与 `underMesh`（underMesh 位于地板下方，底面展示 / 水面镜像相机可见） | 289 | 18751 |
| 42 | 42-gl-tank-geometry.js | 坦克 3D 几何 | 179 | 10931 |
| 43 | 43-gl-colossus-art.js | 巨像 BOSS 3D 造型；**v49.2.0** BOSS 烟 camera-facing billboard：`glBossArtInit / glBossFxPose` 几何不旋转，实例矩阵 `camera.quaternion × qz(自转角)`，`scale=(sz*1.28, sz*0.92, 1)` | 201 | 11970 |
| 44 | 44-gl-landmarks.js | 主题地标 3D | 715 | 47636 |
| 45 | 45-gl-bloom-water.js | Bloom 后处理与水面反射；**v49.1** `glRenderWaterReflection`：`strength = (COS_T < 0) ? 0.0 : …`（底面关水面反射，省一遍镜像渲染） | 175 | 8935 |
| 46 | 46-gl-hdr-pipeline.js | HDR 管线（HalfFloat / 降采样 Bloom / FXAA / ACES）；**v49.1** `uf = (COS_T < 0) ? −1 : 1`：底面主光 / 补光 / 轮廓光自下而上（`y = uf·|y|`）、半球光天/地色对调且强度 ×1.35 | 255 | 16003 |
| 47 | 47-gl-fx-pools.js | 3D 特效层（炮口焰 / 爆炸 / GPU 粒子 / 履带尘）；**v49.2.0** `quadGeo` 几何不旋转（冲击环 / 火球改由 `50` 每帧对相机四元数） | 509 | 180802 |
| 48 | 48-gl-fx-casings.js | 3D 黄铜弹壳池 | 216 | 11326 |
| 49 | 49-gl-fx-trail-pools.js | 车尾细烟 / 受损烟 / 枪口池 / 冲刺尾迹 / 履带压纹池；**v49.2.0** 炮口焰 billboard（实例几何不再 `rotateX(−π/2)`，每实例 `quaternion = camera.quaternion × qz(roll)`，roll 由炮管世界方向在相机 right/up 上的投影 `atan2(sy,sx)`）；`glFxOnExplode` 两处 `rnd` 改走视觉私有流 `rndV` | 626 | 45804 |
| 50 | 50-gl-fx-update.js | glFxUpdate 逐帧更新与同步缓冲；**v49.2.0** billboard 写入：炮口焰 `camera.quaternion × qz(roll)` + `scale=(len,wid,1)`；冲击环 / 火球 `r.mesh.quaternion.copy(camera.quaternion)` + `scale=(2rad,2rad,1)`、火球 `rotateZ((fx*0.13+fy*0.07)%6.28)` 保留屏幕内自转；履带尘 `grnd/rnd` 改走视觉私有流 `grndVis / rndV` | 339 | 22547 |

### F. 2D 叠加层、主绘制、主题环境与主循环（6 个）

| 序号 | 文件（src/js/） | 职责 | 行数 | 字节 |
|---:|---|---|---:|---:|
| 51 | 51-overlay2d.js | 2D 叠加层（粒子/灯光/血条/预警投影）；**v49.1** 椭圆半径 / `drawImage` 高度改 `COS_TA`；**v49.2.0** 点光光晕在 GL FX 启用时改画正圆 `drawImage(img, p.x−r*Z, p.y−r*Z, 2rZ, 2rZ)`（不再乘 `COS_TA` 压成椭圆；非 GL FX 路径保持原椭圆） | 261 | 15188 |
| 52 | 52-main-draw.js | 主绘制 draw()；v48 title 分支追加 `if(v48Modal) v48DrawModal();`；**v48.1** title 前 1 行 `v481GuideTick()`、title / garage / 通用三处 `v481DrawPadFocus()`、over 之后 1 行 `v481DrawOverCardBtn()`；**v49.1** `drawV46Toasts()` 之后 `v491DrawCamHud()`（在 `v481DrawPadFocus` 之前，1 行）；**`dl.sort` 在 `COS_T<0` 时反向**（近大远小画家顺序反转）；椭圆半径改 `COS_TA` | 207 | 8682 |
| 53 | 53-theme-weather.js | 主题环境天气 | 119 | 5504 |
| 54 | 54-theme-ambient-events.js | 主题周期性环境事件 | 139 | 6963 |
| 62 | 62-v491-freelook.js | **v49.1.1 自由视角 R3（纯视觉选项）：yaw 360° + 可玩俯仰 0–85° + `X` 看板底面展示（180°）**：`V491_TXT` / `EN_V491`（五条整串 + 三标签；`hud` / `hudHint`（含 `0–85°` 与 `X 看板底面`）/ `hudShow` / `hudShowHint` / 新 `tip`；`tincan.guide.camTip = 2`）；`v491NormYaw / v491YawDelta / v491ClampTilt（[0, V491_TILT_MAX]）/ v491NormTilt / v491TiltNow / v491ShowcaseActive / v491ShowcaseSavedTilt / v491ShowcaseEnter / v491ShowcaseExit / v491CamSync / v491KeyBusy / v491CamSetTarget（tilt 夹 0–85）/ v491CamReset（展示中先退出）/ v491CamDown（双击 → reset）/ v491CamMove（垂直 `dy_UI × 0.22°/px` 夹 0–85；展示中忽略）/ v491CamUp / v491Wheel / v491Guide（`camTip >= 2` 跳过，写 2）/ v491CamTick（R/T ±42°/s 夹 0–85；展示中忽略 R/T）/ v491DrawCamHud（按 `v491Showcase` 两套文案）/ v491CamState（加 `showcase / showcasePrev`）`；状态 `v491Showcase` / `v491ShowPrev`；`window.__v491 = {normYaw, yawDelta, normTilt, clampTilt, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, hud, showcaseEnter, showcaseExit, showcaseActive, tiltMax: 85}`；中键拖动 / 双击复位 0·33·1.4 / 滚轮缩放 / Q·E·R·T / HUD / 首用提示 / dirty → 收尾 `refreshView()` 一次；**v49.2.0** 手柄相机：`v491CamTick` 调 `pollGamepad()` 并消费 `PAD.camX / camY / camZoom`，展示模式中补轮询（展示中 Start / Back / B 退出、不弹暂停、不触发其它手柄动作；LB + 右摇杆仍转 yaw，tilt 固定 180°；其余手柄动作屏蔽）；`v491CamState` 反映 `PAD.camMod / camX / camY / camZoom` | 320 | 17822 |
| 63 | 63-main-loop.js | 主循环 frame()、启动与 Service Worker 注册（原 `55-main-loop.js` → v48 `58-main-loop.js` → v48.1 `60-main-loop.js` → v49 D0 `62-main-loop.js` → v49.1 D0 `63-main-loop.js`，仅改名）；**v49.1** `frame()` 在 `updateCamDamping(dt)` 之前 1 行 `v491CamTick(dt)`；**v49.1.1** `frame()` 改为 `if(!(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive())) update(dt)`（看板底面展示冻结对局：S.t / 敌我 / 弹幕 / 分数 / 波次不推进；`v491CamTick` / `updateCamDamping` / `musicUpdate` / `draw()` 继续）；`?tilt=度` 经 `camNormTilt(tq)` **夹 0–85°**（`?yaw=` 同前归一）；**v49.2.0** 在 `fit(); rebuildFilters();` 之后置 `v492BootCompat = false`（启动期保留旧消耗，boot 后视觉走私有无状态流） | 114 | 4683 |

### 4.1 常见改动 → 去哪改

| 想改什么 | 首选文件（src/js/） | 说明 |
|---|---|---|
| 版本号 / 页面标题 | `00-core.js`（`VER`）+ `src/template.html`（`<title>`） | 两处同改后 rebuild；完整清单见 5.1 |
| 英文词典、语言切换 | `01-i18n.js` | 基础词典 `EN`、`tr()`、`syncDocLang()`、`setLanguage()`。**v47 三条线的词典不在 01**：`EN_V47B` 在 03、`EN_V47E` 在 32、`V47_TXT`/`EN_V47` 在 33，加载时各自并入共享 `EN`；v46 文案 `V46_TXT` 在 31 |
| 3D 视图参数、设置存取、布局适配 | `02-config.js` | `saveOpt` / `computeView` / `chooseLayout` / `fit`；`applyYaw(deg)` 在 **v49.1** 改为任意角归一到 `(-180,180]`（360° 环绕；旧 ±60° clamp 移除）；**`applyTilt(deg)` 在 v49.1 改为任意角归一到 `[0,360)`（`TILT_DEG`、`cos` 夹 ±0.05、`COS_TA = |COS_T|`、`TAN_T`）**——旧 0–55° 硬夹移除 |
| 主题 BOSS 变体（熔渣暴君 / 残垣炮垒）、`bossZones` | `03-boss-variants.js` | `v47Boss*` 系列、`BOSS_BY_THEME`；普通 BOSS / 敌人 AI 仍在 13；巨像 3D 造型在 43 |
| 音效 / 背景音乐 | `04-audio.js` | |
| 地图网格 / 瓦片类型 | `05-map.js` | |
| 画风 token / 取色工具 | `06-art-tokens.js` | |
| 实体、装备数据、残影/受击特效状态 | `07-fx-entities-gear.js` | `PARTS` / `PAL` / `SLOT_*` 等 |
| 输入（键鼠、触屏、手势、手柄） | `08-input.js` | 各界面「点了谁」的分发（`clickTitle` / `clickPause` / `clickGarage` 的调用点）也在这里；`pollGamepad()` 在 `keysPanel` 分支之后调 `v481PadTick()`（v48.1，1 行）；`clickOver(p)`（v48.1 抽出）是鼠标 `pointerdown` 与手柄 A 共用的结算分派，段首调 `v481CardClick(p)`；手柄菜单焦点的实现全部在 57；**v49.1** 新增 `camNormYaw` / `camYawDelta` / **`camNormTilt`**、触屏 yaw / tilt 放开 360°、`updateCamDamping` yaw 与 **tilt 都按最短角差** + 近目标吸附 + 去取整 + settle 阈值 0.03 / 0.03 / 0.003、`pointerdown` 中键分支（`e.button===1` → `v491CamDown`）、`pointermove` 非触屏 `v491CamMove(u)`、`endPointer` / `blur` 调 `v491CamUp()`、`wheel` 监听（`passive:false`）调 `v491Wheel` 并 `preventDefault()`；中键拖动 / 滚轮 / Q·E·R·T 的实现全部在 62 |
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
| 暂停 / 设置 | `36-pause-settings.js` | `drawPause` / `clickPause`；设置值存取在 02，点击分发在 08；**v49.1** 「视角旋转」滑条 −180°..+180°（`optVal` / `optSet` 归一 360°）、**「视角倾斜」滑条 0–360°（`optVal = tilt/360`、拖动 `t*360`、箭头 ±3° 环绕）**、`tilt` / `yaw` 拖动改走 `v491CamSetTarget`（阻尼平滑，收尾 `refreshView()` + `saveOpt()`；带回退旧代码） |
| 新手引导 / 提示定义 | `37-tutorial.js` | `TUT_STEPS` / `HINT_DEFS` |
| GL 核心 / 地表 / 贴图 / 场景更新 / 坦克几何 / 巨像 / 地标 | `38` / `39` / `40` / `41` / `42` / `43` / `44` | WebGL 3D 渲染器主链 |
| Bloom 与水面 / HDR 管线 / FX 池 / 弹壳 / 烟与尾迹池 / FX 更新 | `45` / `46` / `47` / `48` / `49` / `50` | GL 特效与后处理 |
| 2D 叠加层 / 主绘制 `draw()` / 主题天气 / 环境事件 | `51` / `52` / `53` / `54` | |
| 主循环 `frame()`、启动、Service Worker 注册 | `63-main-loop.js` | 文件的最后一段（原 `55-main-loop.js` → v48 `58-main-loop.js` → v48.1 `60-main-loop.js` → v49 `62-main-loop.js` → v49.1 `63-main-loop.js`，仅改名）；**v49.1** 在 `updateCamDamping(dt)` 之前加 1 行 `v491CamTick(dt)`，`?tilt=` 归一 [0,360) |
| **进化/合成**（v49，C 线） | `60-v49-evolve.js` | `V49_EVOS`（8 条配方：`barrage / phasewall / fortress / railgun / ricostorm / apex / scattercore / cryocore`）、`v49EvoCheck / v49EvoName / v49EvoHeader / v49EvoList / v49eTxt`；`V49E_TXT` / `EN_V49E`；钩子 `window.__v49Evo = {list, check, state}`；host 调用：`17` 的 `clickCard` → `v49EvoCheck()`、`27` 的 `drawCards` → `v49EvoHeader(r0)`、`18` `reset` 清 `S.evos`、`19` 存取 `evos`、`07` `S.evos: []`。改配方 / 效果改 60 的 `V49_EVOS`；改触发点只在 17（契约要求仅选卡路径） |
| **自定义挑战码 UGC**（v49，A 线） | `61-v49-custom.js` | 码制 `TINCAN-C-<seed7>-<meta3>-<chk4>`：`v49cMake / Parse / NormSpec / ErrText / Fmt`；本周精选 `v49cWeek / v49cFeatured`；随机 `v49cRandomSpec`；本码最佳键 `tincan.custom`：`v49cLoad / Save / Best / RecordRun`；分享 / 成绩卡 `v49cShareText`、`58` 的 `v481RunSummary()` custom 分支；开局 `v49cStart / StartFeatured / StartRandom / Restart` → `56` 的 `v48StartAlt('custom', {seed,mods,diff,code})`；浮层（`55`）加高 340 + DOM `v49Feat0/1/2` / `v49CodeRandom` + 提交路由；文案 `V49C_TXT` / `EN_V49C`；钩子 `window.__v49Custom = {modIds, make, parse, normSpec, errText, fmt, week, featured, randomSpec, load, best, shareText, start, startFeatured, startRandom, restart, state}`；host 调用：`55`（浮层 / 路由）、`56`（custom 分支）、`31` / `35`（custom 条件）、`08` `clickOver`、`57` over 焦点、`58` summary |
| **自由视角：yaw + 俯仰双轴 360°**（v49.1，纯视觉） | `62-v491-freelook.js` | **中键拖动**：水平 `yaw += dx_UI × 0.38°/px`（无上限，归一到 −180..180）、垂直 `tilt += dy_UI × 0.22°/px`（**不封顶，归一 [0,360) 环绕**：向下拖增大 → 更斜 → 90° → 底面 → 270° → 360=0）；**双击中键**（< 360 ms）复位 `0 / 33 / 1.4`（底面视角下同样有效）；滚轮 `±0.1×/格`（play / cards / between，累积阈值 90，`deltaMode` 行 ×32 页 ×240，向上滚 = 放大，clamp 1.0–2.0）；`Q/E` `±110°/s`、`R/T` `±42°/s`（**环绕不封顶**；`v491KeyBusy` 让位）；`v491CamSetTarget` / `v491CamReset` 写 `camT` + `camDampActive=true` + `v491DirtyView=true` + HUD 1.2 s；`v491Guide` 首用提示写 `tincan.guide.camTip=1`（保留已有字段；文案含「超过 90° 翻到看板底面」）；`v491CamTick` 由 63 的 `frame()` 在 `updateCamDamping(dt)` **之前**调用（Q·E·R·T、guide、HUD 计时、dirty 且阻尼结束后 `refreshView()` 一次）；`v491DrawCamHud` 由 52 的 `draw()` 在 `drawV46Toasts()` 之后调用（底部居中两行 pill，`h=46`、`w=min(W−24,470)`、倾斜显示 0..359、最后 0.35 s 淡出，仅 `v491HudT>0 && S.mode==='play' && !paused && tutorialStep<0`）；钩子 `window.__v491 = {normYaw, yawDelta, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, hud}`；文案 `V491_TXT` / `EN_V491`。host 调用：`02` `applyYaw` / `applyTilt` 归一、`08` 输入 / `camNormTilt` / 阻尼 / `wheel`、`36` yaw 与 tilt 滑条、`52` HUD / 反序排序 / `COS_TA`、`58` guide 合并写、`63` tick / `?tilt=`；俯仰 360° 另改 GL（`38 / 41 / 45 / 46`）与 2D（`03 / 07 / 21 / 23 / 24 / 29 / 51 / 52`）；`tincan.guide` 增 `camTip` 字段（无新键），`OPT.tilt` 存归一值 0..360 |
| **每日挑战 2.0**（挑战码 / 回放 / 每日词缀 / 连续与周目标 / 轻幽灵 / 每日 tab / 输入浮层 / 分享文案） | `55-v48-daily2.js` | 键 `tincan.daily2`；入口 `v48OpenCodeInput / v48CloseCodeInput / v48SubmitCodeInput`，文案 `V48D_TXT` / `EN_V48D`；`__v48` 导出 `codeHash / codeMake / codeParse / dayDiff / dailyAffix / daily2 / dailyCurve / shareText / isoWeek / setDate` |
| **模式层**（词缀 / 周常 / Boss Rush / 无尽 / 空降波型 / 模式 chip 与面板） | `56-v48-modes.js` | 键 `tincan.weekly / tincan.rush / tincan.endless`；`V48_MODS`（11 条）、`v48Mod / v48ApplyStartMods / v48AnnotateSpawnQ`、`v48StartWeekly / v48StartBossRush / v48StartEndless / v48ExitAlt`、`v48WeekSeed / v48WeekMods`、`v48RushFinish / v48RushRank`、`v48EndlessL / v48EndlessHpMul / v48EndlessCntAdd / v48EndlessSpdMul / v48EndlessRateMul / v48EndlessFinish / v48FmtScore`、`v48WaveTypeFor / v48DropSpot`、`v48DrawModal / v48ClickModal / v48ModeChipRect`、`v48DrawOverAlt / v48OverClick / v48OnRunOverAlt`、`v48NoRunSave`；文案 `V48M_TXT` / `EN_V48M`；`__v48` 导出 `mods / modOf / weekSeed / weekMods / weekly / rush / endless / startWeekly / startBossRush / startEndless / endlessMods / devJump` |
| **手柄全菜单焦点**（v48.1） | `57-v481-gamepad.js` | `v481PadCtx / v481FocusList / v481PadPick / v481PadStickStep / v481PadTick / v481PadStateReset / v481DrawPadFocus / v481PadNav / v481PadFocusSet / v481PadFocusState`；八上下文 `title / modes / panel / cards / between / over / pause / garage`（`over` 含 `card`）；钩子 `__v46.padNav / padFocusSet / padReset / padFocusState / clickOver`；`EN_V481P`。不覆盖教程 / 引导遮罩、`keysPanel`、挑战码输入浮层 |
| **成绩分享卡 / 解锁进度 / 首用引导**（v48.1） | `58-v481-share.js` | `v481RunSummary / v481BuildShareCard / v481ShareCardDataURL / v481SaveShareCard / v481CardRect / v481DrawOverCardBtn / v481CardClick`、`v481ModeProgress / v481ModesFooterLines / v481DrawModesFooter`、`v481GuideTick`；文案 `V481_TXT` / `EN_V481`；钩子 `window.__v481 = {summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`；新存档键 `tincan.guide`。host 调用：`52` 的 `v481GuideTick / v481DrawPadFocus / v481DrawOverCardBtn`、`56` 的 `v481DrawModesFooter`、`08` 的 `v481CardClick` |
| 待做：主题 6 霜港 | `59-v48-themes.js` | 占位 1 行（v49.0.0 仍未做，留待后续）；v48 / v48.1 / v49 不要往这里写逻辑（编号在 v48.1 由 57 让位为 59；v49 未动） |
| 词缀实际生效点（host 钩子） | `10` `tryDash`（no_dash）、`12` `hurtPlayer`（glass_cannon）、`16` `nextWave / checkWave`（`v48WaveTypeFor`、`v48AnnotateSpawnQ`、`q.drop`、`no_boss_tide`、`iron_skin`、`brReward`、深潜、`tight_draft`、封顶）、`17` `clickCard`（`tight_draft`、bossrush 结尾）、`20` `update`（`S.brT`、`v48DropSpot`、分数硬顶）、`26` `drawHUD`（词缀行 / 计时 / `v48FmtScore`）、`32` `evtOfferType / evtOnEnterBetween / evtResolveShrine`、`33` `v47CardCount / v47MetaOnBoss / v47OnBossKilled / v47PanelTabRects`、`36` `showJump`、`28` chips | 见 §4 各组表内「v48」标注 |

存档键速查：`tincan.run` → 19（v48 增 `kind / mods / v48Reroll`；**v49 增可选 `S.evos`**，`v:2` 不变；custom 局不写）；`tincan.ach` / `tincan.history` / `tincan.daily` → 31（`history` 增 `mode` 值 `weekly / endless / rush` 与可选 `replay:1`；custom 不写 `history`）；`tincan.daily2` → 55；`tincan.weekly` / `tincan.rush` / `tincan.endless` → 56；`tincan.asc` / `tincan.meta` → 33；`tincan.best` → 12 / 35；`tincan.lang` → 01；`tincan.opt` → 02；`tincan.guide` → 58（v48.1 新增，一次性引导标记 `{v:1, modesTip:1}`；**v49.1 并入 `camTip:1`**——`62` 首用提示写、`58` 的 `v481GuideTick` 改为合并写保留已有字段）；`tincan.opt` 的 `yaw`（v49.1 起 −180..180，阻尼期间为浮点数）/ `tilt`（**v49.1 起 0..360，存归一值，阻尼期间为浮点数**）/ `zoom`（1.0..2.0）→ 读写在 02 / 08 / 36，界面在 62；**`tincan.custom` → 61（v49 新增，唯一新键：`{v:1, best:{[code]:{score,wave,ts}}, recent:[≤8]}`，best ≤32、只在 custom 结算写、`v49cSanitize` 清洗；`S.customCode / S.customDiff` 为运行期字段，不落盘）**。

QA 钩子速查：`window.__v48`（55 + 56 各自 `Object.assign(window.__v48||{}, …)` 合并）：`__v48.codeMake / codeParse / dailyAffix / dailyCurve / daily2.{load,save,commit,replay,defaults,key} / shareText / isoWeek / setDate`，`__v48.mods / modOf / weekSeed / weekMods / weekly / rush / endless / startWeekly / startBossRush / startEndless / endlessMods(w) / devJump(w)`，另有测试便利键（`openCode / closeCode / submitCode / modal / inputOpen / codeErr / chipRect / rows / rowInfo / overLayout / rushRank / fmtScore / weeklyShare / exitAlt / overClick / clickModal / applyMods / annotateSpawnQ / waveTypeFor / dropSpot / rushFinish / endlessFinish / state` 等）。`__v47.tab` 允许 `'daily'`（成就面板第三 tab）。`window.__v481 = {summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`（58）；`window.__v46.padNav() → {ctx, id, ids, on, rect}`、`padFocusSet(id)`、`padReset()`、`padFocusState()`、`clickOver(p)`（57 / 08，`__v46` 由 34 与 57 各自 `Object.assign`）；`v481CardClick / v481CardRect` 为 58 顶层函数（非 `__` 钩子）。**v49 新增**：`window.__v49Evo = {list, check, state}`（60；`list()` 8 条、`check()` 返回本次新触发 id 数组、`state()` = `{evos, taken, stats(18 项)}`）；`window.__v49Custom = {modIds, make, parse, normSpec, errText, fmt, week, featured, randomSpec, load, best, shareText, start, startFeatured, startRandom, restart, state}`（61；另附测试便利键 `save / record / featLabel / modsLabel / texts / key`）；`v49Feat0/1/2`、`v49CodeRandom` 为浮层 DOM 按钮 id（55 创建）。**v49.1 新增**：`window.__v491 = {normYaw, yawDelta, camState, setTarget, reset, camDown, camMove, camUp, wheel, keyBusy, hud}`（62；`camState()` 返回 `{yaw, tilt, zoom, tYaw, tTilt, tZoom, damp, dragging, hudT, dirty, yawRad}`）；`v491CamDown / v491CamMove / v491CamUp / v491Wheel / v491CamTick / v491DrawCamHud / v491Guide` 为 62 顶层函数（非 `__` 钩子，由 08 / 63 / 52 调用）。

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
| 序号 = 文件名前两位数字，必须 `00…63` **连续递增**（v49.1.0：64 个模块；v49.0.0 为 `00…62` / 63 个；v48.1.0 为 `00…60` / 61 个；v48.0.0 为 `00…58` / 59 个），manifest 顺序与之一致 | T3（`parseInt(file.slice(0,2))` 逐项 +1） |
| 文件名数字前缀固定两位（`00`–`99`），后接小写 slug 与 `.js` | 约定（T3 只读前两位） |
| 模块内不得出现 `</script` 字面量（大小写不敏感） | `build.mjs` + T3 |
| 模块非空；**每个文件以 LF 结尾** | T3 查非空；结尾换行由构建的拼接方式决定——`parts.join('')` 不补分隔符，缺了结尾换行会和下一模块首行粘在一起 |
| 模块清单（file / title / lines / bytes）准确登记 | `build.mjs` 校验 file 的存在、唯一、序号；`lines` / `bytes` 是展示字段，**构建与测试不校验其与磁盘一致**，请改完顺手同步（`--list` 打印的是实时字节数） |

### 5.3 新增模块

1. 新建 `src/js/NN-slug.js`，`NN` 取下一个未用序号（当前 64 个 → 下一个是 `64-…`；v48 追加 55/56/57 时把原 `55-main-loop.js` 改名为 `58-main-loop.js`；v48.1 追加 57/58 时把 `57-v48-themes.js` → `59-v48-themes.js`、`58-main-loop.js` → `60-main-loop.js`；v49 追加 `60-v49-evolve.js` / `61-v49-custom.js` 时把原 `60-main-loop.js` → `62-main-loop.js`；v49.1 追加 `62-v491-freelook.js` 时把原 `62-main-loop.js` → `63-main-loop.js`，均以保持序号连续）；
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
npm.cmd run qa                                                     # 仓库内 QA：daily2 112 + modes 122（本地）
node "C:\DSH Game\v49\qa-new\evolve\qa_v49_evolve.mjs" "C:\DSH Game\github-publish\index.html" "C:\DSH Game\github-publish"   # v49 进化 QA（88 项）
node "C:\DSH Game\v49\qa-new\custom\qa_v49_custom.mjs" "C:\DSH Game\github-publish\index.html" "C:\DSH Game\github-publish"   # v49 自定义挑战码 QA（126 项）
node "C:\DSH Game\v491\qa\freelook-smoke.mjs"                                                                                      # v49.1 自由视角冒烟（49 项；需本机 Chrome/Edge）
```

1. `build.mjs`：重建 `index.html` 并刷新 `snapshot.json`；
2. `build.test.mjs`：T1–T5 自检（见第 6 节）；
3. `npm.cmd run qa`（或 `npm run qa`，PowerShell 执行策略拦截 `npm.ps1` 时用 `.cmd`）：仓库内两套 QA——`tools/qa/qa-daily2.mjs`（**112 项**）、`tools/qa/qa-modes.mjs`（**122 项**），见 §6.4；
4. **v49 新 QA（仓库外 `v49/qa-new/`，本地验收）**：`qa_v49_evolve.mjs`（88 项，A–H 组：数据自洽 / 8 配方 check 直驱 / 真实选卡 / 封存幂等 / 持久化 / 选卡屏文本 / 无进化回归与红线 / EN）与 `qa_v49_custom.mjs`（126 项，A–Z 组：码制往返与独立参考编码器、拒因、精选确定性、开局与随机流还原、本码最佳、浮层 DOM / 路由、结算 / 分享卡、EN、手柄与红线）；默认候选指向各自 worktree，验收 `github-publish/index.html` 时传候选与静态根（见上）。合并候选 r3 实测：**88/88 与 126/126**（实现线提交上为 88/88 对 `19b0e0f`、126/126 对 `9c73dd3`；日志 `v49/logs-r3/`）。**v49.1 新 QA（仓库外 `v491/qa/`，本地验收，需本机 Chrome/Edge + Node ≥ 22）**：`freelook-smoke.mjs`（49 项，A–M 组：`applyYaw` 任意角归一 / 最短角差 / `setTarget` 阻尼平滑落盘 90·50·1.8 / 真实 CDP 中键拖动 200·80 px / dirty 与收尾 `refreshView()` / **底面视角（yaw 90、tilt 135）下双击中键复位 0·33·1.4** / 滚轮 / Q·E·R·T 与键位让位 / yaw 滑条 360° / **tilt 滑条 50%→180°、25%→90°、箭头 ±3° 环绕、`applyTilt(180)` → `COS_T<0`、`SIN_T≈0`、`optVal=0.5`** / HUD（M5 显示「倾斜 135°」）/ 首用提示一次写 `tincan.guide.camTip=1`（含「中键拖动」「翻到看板底面」）/ 红线（9 / 19 / 11 / 11+295 / 11 / 22，V 仍 0↔40，EN 无汉字）/ 2D 与 GL yaw 四象限（tilt 46）+ 真实拖动收尾 / **M1–M7：`setTarget('tilt', −30°)`→330°、390°→30°、350°→10° 经 0/360 最短、真实中键向下拖 380 px 越过 55° 直到 >90° 进底面、按住 T 进底面 / R 回 <90°、2D 与 GL 各 19 个俯仰角 `[0,30,55,70,89,90,91,110,135,160,180,200,225,250,270,289,300,330,359]`（yaw 30）渲染无异常、全程 0 异常**），实测 **49/49**（`v491/qa/freelook-smoke-results.json` 49 项全 ok；截图 `v491/qa/shots/` 含 yaw 四象限、drag-settle、`tilt{90,135,180,225,270}` 与 `freelook-2d-tilt-underside.png`）。
5. 既有回归入口（v48.1.0 时）：`v481/eng/verify-v481.mjs`（qa_daily 89 + qa_i18n 132 + ci-smoke 13，v48.1.0 候选 ALL PASS，日志 `v481/logs-r4/verify-v481.log`）、`test-pad481`（112）、`test-ux481`（58），以及 integration 64 / extra 26 / pad 98 / access 47 / boss3 94 / elite 58 / armory2 99（`v481/logs-r4/`、`v481/logs-r5/`）。**v49.1.0 候选（`92331ac`）全套回归 r2（`v491/logs-r2/`）：ALL PASS —— 15 个运行步骤 / 17 个套件 / 1,387 条全部通过，产品缺陷 0**：`verify-v491` ALL PASS（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；freelook 49/49；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126。适配：仅 v49 harness 副本版本锚（v49.0.0→v49.1.0，含转义正则）与 `test-access.mjs` S5 模块数 63→64（文案列出 `62-v491-freelook` / `63-main-loop`）；俯仰 360° 未导致旧断言失效；副本备份 `v491/qa-backup-v49.0.0/`；r1 曾因未先建 `v491/release` 目录 7 步未启动（环境问题），r2 为完整有效一轮。性能官方两轮（环境空载）见 `v491/perf/raw/` 与 `docs/perf/PERF_SUMMARY_v49.1.0.md`：`v49.1-final-e` avgFps 232.72 / p99.9 37.5 ms / work mean 1.59 ms / heap max 28.25 MB / pageErrors 0；`v49.1-final-f` avgFps 237.05 / p99.9 25.0 ms / work mean 1.38 ms / heap max 29.87 MB / pageErrors 0 → 与 v49.0.0 基线 235.73 / 235.65 持平、无可见回归；俯仰 360 前对照 234.90 / 236.00 fps；争用尝试 156.07 / 127.17 / 128.63 / 197.02 仅备注；性能只测默认俯仰 33°。
6. 全部通过后再提交 `src/` 与 `index.html` 一起（发布提交只动 PWA 清单 / `sw.js` / `package.json` / `index.vX.Y.Z.html` / 文档 / 打包，不再改 `src/` 与 `index.html`）。

### 5.6 版本 bump

版本号不是单一来源，bump 时按下面顺序一次改齐：

1. `src/template.html` 的 `<title>`（`TINCAN · 铁罐 vX.Y.Z`）；
2. `src/js/00-core.js` 的 `const VER = 'vX.Y.Z'`；
3. `src/manifest.json` 的 `version`（构建时写入 `snapshot.version`）；
4. `tools/build.test.mjs` T4 会断言 `snapshot.version === manifest.version` 且 `index.html` 的 `<title>` 与 `const VER` 均等于该版本（无硬编码，三处改齐即可通过）；
5. 运行 `node tools/build.mjs`（自动重写 `snapshot.json`）与 `node --test tools/build.test.mjs`；
6. 发布流程照旧同步其余常量：根 `manifest.json`（PWA 清单）、`sw.js` 缓存名、`tools/ci-smoke.mjs` 的 `EXPECTED_VERSION` / `EXPECTED_INDEX_SHA256` / `EXPECTED_INDEX_BYTES`，并复制一份 `index.vX.Y.Z.html` 入口副本；然后再提交、推送、等 Actions 与 Pages。

- **v49.0.0 实例**（候选 `f160f03`）：第 1–5 步已在 `f160f03` 完成——`src/template.html` `<title>`、`00-core.js` `VER`、`src/manifest.json` `version` → `v49.0.0`；`node tools/build.mjs` 重建（`snapshot.json`：`bytes=1163215`、`sha256=92A62861…3605`、`scriptInnerBytes=1161653`、`modules=63`）；`tools/ci-smoke.mjs` 锚点 → `EXPECTED_VERSION='v49.0.0'` / `EXPECTED_INDEX_SHA256=92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605` / `EXPECTED_INDEX_BYTES=1163215`。第 6 步当时未执行（由后续发布提交处理）；**v49.0.0 内容包候选从未单独发布**，其内容随 v49.1.0 的发布提交 `decef21` 一并交付，`docs/RELEASE_NOTES_v49.0.0.md` 为候选时点记录。
- **v49.1.0 实例**（候选 `92331ac`）：第 1–5 步已在 `c19410c` / `404ef76` / `92331ac` 完成——`src/template.html` `<title>` → `TINCAN · 铁罐 v49.1.0`、`00-core.js` `VER` → `'v49.1.0'`、`src/manifest.json` `version` → `v49.1.0`；`node tools/build.mjs` 重建（`snapshot.json`：`bytes=1180252`、`sha256=09CC96E8…9C8674`、`scriptInnerBytes=1178690`、`modules=64`）；`tools/ci-smoke.mjs` 锚点 → `EXPECTED_VERSION='v49.1.0'` / `EXPECTED_INDEX_SHA256=09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674` / `EXPECTED_INDEX_BYTES=1180252`。模块编号让位（`8948ee8`）：新增 `62-v491-freelook.js` 占位、原 `62-main-loop.js` → `63-main-loop.js`；`45e3cc4` 为俯仰 360°（tilt 归一 [0,360)、看板底面转台视角；GL 轨道相机 + 底面光照 + 地板 DoubleSide；2D 带符号投影 + 绝对半径 + 反序排序 + 绝对墙贴图；设置 tilt 滑条 0..360；19 files +207/−175）；`92331ac` 更新首用提示文案与 ci-smoke 锚点。**第 6 步已由发布提交 `decef21` 完成**（2027-01-01 23:04，push `f051594..decef21 main -> main`）：根 `manifest.json` → `TINCAN 铁罐 v49.1.0`、`sw.js` → `CACHE='tincan-v49.1.0'` / `CORE` 含 `./index.v49.1.0.html`、`package.json.version` → `49.1.0`，新增 `index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）与 `dist/TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`；5 files changed +19,243/−7）；文档修订 `93c7e07`。线上数据（Actions `53156106581` success、Pages `built@decef21`、Release `v49.1.0`、itch 两包 / 描述 v8 / Devlog `1951468`、线上冒烟含 tilt 180°）已回填到 `docs/RELEASE_NOTES_v49.1.0.md`、`docs/project/RELEASE_RECORD_v49.1.0.md` 与 `docs/ITCH_PAGE.md` §23。

## 6. 快照与回归测试

### 6.1 `src/snapshot.json`

最近一次**正常构建**（不带 `--out`）自动写入的产物指纹：

| 字段 | 当前值（v49.2.0 已发布） | 含义 |
|---|---|---|
| `version` | `v49.2.0` | 构建时 `src/manifest.json` 的 `version` |
| `file` | `index.html` | 产物文件名 |
| `bytes` | `1199241` | 产物字节数 |
| `sha256` | `9B163F80…D8BB` | 产物 SHA-256（大写 hex） |
| `scriptInnerBytes` | `1197679` | 64 个模块 UTF-8 字节总和（= 内联脚本字节；19,430 行） |
| `modules` | `64` | 模块数 |
| `generatedBy` | `tools/build.mjs` | 生成者 |

> v49.1.1 已发布快照（`54d1e53`；候选同）为 `v49.1.1` / `1189091` / `74886648…F8EC4` / `1187529` / `64`；v49.1.0 已发布快照（`decef21`；候选 `93c7e07` 同）为 `v49.1.0` / `1180252` / `09CC96E8…9C8674` / `1178690` / `64`；v49.0.0 候选快照（`f160f03`，未单独发布）为 `v49.0.0` / `1163215` / `92A62861…3605` / `1161653` / `63`；v48.1.0 已发布快照为 `v48.1.0` / `1128095` / `4D47D53E…44EE` / `1126533` / `61`；v48.0.0 为 `1076294` / `5B3E3754…C9486` / 59 模块。

**用途**：防「改了 src 忘了重建」和「版本 bump 后产物漂移」——T3 拿模块字节总和 / 模块数对照 snapshot，T4 拿 snapshot 对照当前 `index.html`。它是**产物指纹**，不是源码哈希；改 src 后只要做过一次正常构建，snapshot 就随之更新，不需要手改。

### 6.2 构建自检 T1–T5（`tools/build.test.mjs`，`node:test`）

| 用例 | 断言 | 失败意味着 |
|---|---|---|
| **T1** | `node tools/build.mjs --check` exit 0 且输出 `CHECK PASS`（等价于 index.html 与 src 构建结果逐字节一致） | `index.html` 不是 `src/` 的产物（忘重建 / 手改 / 合并残留） |
| **T2** | 两次独立 `--out` 构建产物字节与 SHA-256 相同，且与 `index.html` 相同（确定性 / 可复现） | 构建结果不确定，或 `index.html` 与 `--out` 输出不一致 |
| **T3** | manifest ↔ `src/js` 文件集合完全一致（无缺漏、无孤儿、无重复）、序号连续递增、模块非空、首行顶层、无 `</script`、模块字节总和 = `snapshot.scriptInnerBytes`、模块数 = `snapshot.modules` | 清单登记错 / 切点不在顶层 / 新增模块没登记 / 快照过期 |
| **T4** | `snapshot.bytes` = `index.html` 字节数、`snapshot.sha256` = `index.html` 的 SHA-256、`snapshot.version === 'v49.2.0'`（由 `src/manifest.json` 的 `version` 推出，不硬编码；版本期望随 `manifest.version` 走；v49.2.0 已发布） | 忘重建、手改产物，或 bump 后未更新版本三处 |
| **T5** | 按 manifest 拼出的脚本单独跑 `node --check` 通过 | 拼接后的脚本有语法错误（含跨模块边界的问题） |

实测（v49.2.0 已发布 `1,199,241 B / 9B163F80…D8BB`）：`tests 5 / pass 5 / fail 0`；v49.1.1 已发布（`1,189,091 B / 74886648…F8EC4`）同样 5/5；v49.1.0 已发布（`1,180,252 B / 09CC96E8…9C8674`，`92331ac` / `decef21`）同样 5/5；v49.0.0 候选（`1,163,215 B / 92A62861…3605`，`f160f03`）同样 5/5。v48.1.0（`1,128,095 B / 4D47D53E…44EE`）、v48.0.0（`1,076,294 B / 5B3E3754…C9486`）与 E 落地时（v47.0.0 / 56 模块）同样 5/5。

### 6.3 回归测试体系（仓库外本地）

E 本身是纯结构重构，行为回归由既有 QA 体系兜底。这些脚本在 `C:\DSH Game\v481\`（v48.1.0）、`C:\DSH Game\v49\`（v49.0.0）与 `C:\DSH Game\v491\`（v49.1.0 / v49.1.1）工作区（v49.1.1 的 r1 / r2 日志在 `v4911\run-qa-r1.log`、`v4911\run-qa-r2.log`、`v491\logs-r1\`、`v491\logs-r2\`；v49.2.0 的 r1 日志在 `v492\run-qa-r1.log`、`v492\logs-r1\`；更早的 v48.0.0 在 `v48\v480\`），不在发布仓库内，也不进 CI；其中 daily2 / modes 两套已收编进仓库 `tools/qa/`（见 §6.4）。下表「v48.1.0 候选实测」与「v49.0.0 候选」列是历史数字；**v49.1.0 候选（`92331ac`）的 r2 全套回归与性能数字已补全在表末与下方 bullet；v49.1.1 已发布（发布提交 `54d1e53`）的验证见下方 v49.1.1 bullet（r2 全过 1,406 条；r1 仅 armory2 T44 失败已修）；v49.2.0 已发布的验证见下方 v49.2.0 bullet 与 §6.8（v492 smoke 15/15、freelook 68/68；r1 16 步 / 18 套件 / 1,421 条全过；perf 60 s 单轮 avgFps 235.5）**：

| 工具（v48.1.0 候选实测，Lead r4 / r5） | 覆盖 | 规模 |
|---|---|---|
| `v481/eng/verify-v481.mjs <candidate>` | 一键跑 `qa_daily.mjs` + `qa_i18n.mjs` + `ci-smoke.mjs` | **89 + 132 项 + 冒烟 13 项 → ALL PASS**（57.6 + 58.3 + 8.6 s；`v481/logs-r4/verify-v481.log`） |
| `v481/qa-run/qa_daily.mjs` | 每日挑战 / 成就 / 战绩 / 普通回归（v48 适配 T5/T6/T7 分享模板；**v48.1 T7 允许结算屏新增绘制文本「成绩卡」**） | **89 项** |
| `v481/qa-run/qa_i18n.mjs` | 双语 i18n（v48 适配 A12 标题「模式」、E1 新文案；v48.1 未新增适配点） | **132 项** |
| `v481/qa-new/daily2`（同源 `tools/qa/qa-daily2.mjs`） | 每日 2.0（挑战码、词缀、回放、连续 / 周目标、每日 tab、输入浮层、EN、跨线） | **112 项** |
| `v481/qa-new/modes`（同源 `tools/qa/qa-modes.mjs`） | 模式层（11 词缀、周常、Boss Rush 状态机、无尽深潜 / 封顶、模式面板三视口、EN、回归） | **122 项** |
| `v481/qa-run/qa_v47_integration.mjs`、`v481/qa-run/qa_v471_extra.mjs` | 联合回归（1.3–1.5 普通 Heat 0 对 v46.0.0 基线逐字节 ===、4.9 旧续玩档、5.1 成就 11、5.3 军械库 11 件 295）与 v47 专属集成断言 | **64 项 / 26 项**（r4 的 extra 1 项候选身份失配已在 r5 重跑转绿） |
| `v481/qa-merged/{access,armory2,boss3,elite,pad}/test-*.mjs` | 既有特性回归（**v48.1 适配：access S5 模块数 59→61、版本锚点 v48.1.0；armory2 S1 版本号；pad 零断言改动**；elite / boss3 不变） | **47 / 99 / 94 / 58 / 98 项**（r4 的 armory2 1 项候选快照失配已在 r5 重跑转绿） |
| **新** `v481/pad/tests/test-pad481.mjs` | 手柄菜单焦点（标题 / 模式面板 / 面板 / 选卡 / 整备 / 结算 / 暂停设置 / 车库 + 红线 + 提示 / 摇杆；`over` 焦点含 `card` 与 F3b） | **112 项**（`v481/logs-r4/qa481pad.log`） |
| **新** `v481/ux/tests/test-ux481.mjs` | 成绩卡六态摘要 / PNG 1200×630 / chip 真实点击 / 模式面板底部进度三视口 / 首用引导 / EN / 红线（G1 版本断言 → v48.1.0） | **58 项**（`v481/logs-r4/qa481ux.log`） |
| `v481/perf/raw/v48.1-release-r1.summary.json`、`v48.1-release-b-r1.summary.json` | 60s live 性能：两轮 avgFps **234.37 / 235.53**、p99.9 **50.0 / 41.7 ms**、work mean 1.83 / 1.53 ms、heap max 29.39 / 28.77 MB、pageErrors 0 / 0 → 与 v48.0.0（236.22 / 37.4 / 1.82 / 29.29 / 0）持平、无可见回归 | 2 轮（r1 + r-b） |
| **新** `v49/qa-new/evolve/qa_v49_evolve.mjs` | **v49 进化/合成**（A 数据自洽 / B 8 配方 check 直驱 / B-R 真实选卡点击 / C 封存幂等 / D 持久化 / E 提示与绘制 / F 红线（无进化文本 === 基线、540 帧签名 === D0、9/19/11/11+295/22）/ G EN / H 异常） | **88 项**（对 `19b0e0f` **88/88**；合并候选 r3 复跑 **88/88**） |
| **新** `v49/qa-new/custom/qa_v49_custom.mjs` | **v49 自定义挑战码 UGC**（A 编解码往返 + 独立参考编码器 / B 拒因 / C 精选确定性（12 周）/ D 开局确定性与随机流还原 / E 本码最佳 / F 浮层 DOM 与路由 / G 结算与分享卡 / G-EN / H 手柄红线 / Z） | **126 项**（对 `9c73dd3` r6 **126/126**；合并候选 r3 复跑 **126/126**） |
| `v49/perf/raw/v49-release-r1.summary.json`、`v49-release-b-r1.summary.json` | v49.0.0 60 s live 两轮性能 | avgFps **235.73 / 235.65**、p99.9 **37.5 / 37.5 ms**、max 204.1 / 191.7 ms、work mean 1.68 / 1.63 ms、heap max 29.13 / 28.05 MB、pageErrors 0 / 0 → 与 v48.1.0 持平（`docs/perf/PERF_SUMMARY_v49.0.0.md`） |
| **新** `v491/qa/freelook-smoke.mjs` | **v49.1 自由视角（yaw + 俯仰双轴 360°）**（A–M 组，49 项：`applyYaw` 任意角归一 / 最短角差 / `setTarget` 阻尼平滑 → 收尾 90·50·1.8 落盘 / 真实 CDP 中键拖动 200·80 px / dirty 与收尾 `refreshView()` / **底面视角（yaw 90、tilt 135）双击中键复位 0·33·1.4** / 滚轮 1.4→1.5→1.6→1.5 / Q·E·R·T 与键位让位 / yaw 滑条 360° / **tilt 滑条 50%→180°、25%→90°、箭头 ±3° 环绕、`applyTilt(180)` → `COS_T<0` / `SIN_T≈0` / `optVal=0.5`** / HUD 文本与消失（M5「倾斜 135°」）/ 首用提示一次并写 `tincan.guide.camTip=1`（含「中键拖动」「翻到看板底面」）/ 红线 9·19·11·11+295·11·22、V 0↔40、EN 无汉字 / 2D 与 GL yaw 四象限（tilt 46）渲染 + 真实拖动收尾 / **M1–M7：tilt −30→330、390→30、350→10 经 0/360 最短、真实中键向下拖 380 px 越过 55° 直到 >90° 进底面、按住 T 进底面 / R 回 <90°、2D 与 GL 各 19 个俯仰角渲染无异常、全程 0 异常**） | **49 项**（`92331ac`：**49/49**；结果 `v491/qa/freelook-smoke-results.json` 49 项全 ok；截图 `v491/qa/shots/` 含 yaw 四象限、drag-settle、`tilt{90,135,180,225,270}`、`freelook-2d-tilt-underside.png`） |
| **新** v49.1.0 全套回归 r2（`v491/logs-r2/`） | v49.1.0 全套回归与适配说明 | **ALL PASS —— 15 个运行步骤 / 17 个套件 / 1,387 条全部通过，产品缺陷 0**：`verify-v491` ALL PASS（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；freelook 49/49；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64（1.3–1.5 普通 Heat0 逐字节 === v46.0.0）；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126。适配仅 v49 harness 副本版本锚（v49.0.0→v49.1.0，含转义正则）与 `test-access.mjs` S5 模块数 63→64（文案列出 `62-v491-freelook` / `63-main-loop`）；俯仰 360° 未导致旧断言失效；副本备份 `v491/qa-backup-v49.0.0/`；r1 曾因未先建 `v491/release` 目录 7 步未启动（环境问题），r2 为完整有效一轮 |
| `v491/perf/raw/`（含 `v491/release/` 同字节副本） | v49.1.0 60 s live 性能（默认 tilt 33°） | **官方两轮（环境空载）**：`v49.1-final-e` avgFps **232.72**、dt p50/p95/p99/p99.9/max 4.2 / 4.3 / 8.3 / 37.5 / 183.3 ms、work mean/p99/max 1.59 / 2.7 / 183.2 ms、gap mean 2.7 ms、heap max 28.25 MB（12.73）、longtasks 6、13,989 帧、pageErrors 0；`v49.1-final-f` avgFps **237.05**、4.2 / 4.3 / 4.3 / 25.0 / 179.1 ms、work 1.38 / 2.3 / 179.7 ms、gap mean 2.83 ms、heap max 29.87 MB（13.02）、longtasks 2、14,244 帧、pageErrors 0 → 与 v49.0.0 基线 235.73 / 235.65 持平、无可见回归。俯仰 360° 前对照（`v49.1-release` / `v49.1-release-b`）：234.90 / 236.00 fps、p99.9 33.5 / 37.5 ms、work mean 1.42 / 1.41 ms、pageErrors 0 / 0。环境争用备注：`v49.1-final` 156.07、`-b` 127.17、`-c` 128.63、`-d` 197.02（不进主表）。见 `docs/perf/PERF_SUMMARY_v49.1.0.md` |

- v48.1.0 汇总：`build --check` PASS、`build.test` 5/5、`verify-v481` ALL PASS（89 + 132 + 13）；`daily2` 112/112、`modes` 122/122；既有回归 **486/486**（integration 64 + extra 26 + pad 98 + access 47 + boss3 94 + elite 58 + armory2 99）；**新** pad481 **112/112**、ux481 **58/58**；`npm run qa` = `pass=112` + `pass=122`；**真实产品缺陷 0**（r4 的 2 项失败为测试副本对 `release/src/snapshot.json` 的过期身份断言，r5 重跑转绿；未为过测改游戏行为）。日志在 `v481/logs-r4/`、`v481/logs-r5/`；性能摘要 v48.1.0 为 `docs/perf/PERF_SUMMARY_v48.1.0.md`（两轮实数已写入），基线为 `docs/perf/PERF_SUMMARY_v48.0.0.md`。
- **v49.0.0 候选（`f160f03`）**：`node tools/build.mjs --check` PASS、`node --test tools/build.test.mjs` 5/5、`node tools/ci-smoke.mjs` **13/13**（锚点已在 `f160f03` 刷新为 `v49.0.0` / `92A62861…3605` / `1163215`）；**新 QA** `qa_v49_evolve` **88/88**（对 `19b0e0f`）、`qa_v49_custom` **126/126**（对 `9c73dd3` r6）；实现线自测：evolve 自写冒烟 **118/118**、`qa_v47_integration` **64/64**（含 1.3–1.5 Heat 0 逐字节 === v46.0.0）、custom 自写冒烟 **81/81**、`qa_v48_daily2` **112/112**、`qa_v48_modes` **122/122**、`test-pad481` **112/112**（断言零改动；custom 侧 `qa_i18n` 125/132 与 `qa_daily` 87/89 的 7 / 2 项在 v48.1.0 基线产物上同样出现，属版本锚 / 既有 v48.1 文本差异，非 v49 回归）。**合并候选 r3 全套回归 ALL PASS（14 套件 / 1,338 条，日志 `v49/logs-r3/`）+ 性能两轮 235.73 / 235.65 fps 持平（`docs/perf/PERF_SUMMARY_v49.0.0.md`）**；适配点见 `docs/CHANGELOG_v49.0.0.md`「测试适配」。日志：`v49/evolve/logs/`、`v49/custom/logs/`、`v49/qa/logs/`。
- **v49.1.0 候选（`92331ac`）**：`node tools/build.mjs --check` PASS（bytes 1,180,252 / SHA `09CC96E8…9C8674` / modules 64）、`node --test tools/build.test.mjs` 5/5、`node tools/ci-smoke.mjs` **13/13 PASS**（锚点已在 `c19410c` / `404ef76` / `92331ac` 刷新为 `v49.1.0` / `09CC96E8…9C8674` / `1180252`）；`v491/qa/freelook-smoke.mjs` **49/49**（A–M 组，含底面视角复位、tilt 滑条 180°/90°/±3° 环绕、`applyTilt(180)` → `COS_T<0`、tilt 目标归一与 350→10 最短角差、真实中键拖动越过 55° 进底面、T/R 双向过 90°、HUD 135°、2D 与 GL 各 19 个俯仰角渲染无异常；截图 `v491/qa/shots/` 含 tilt 90/135/180/225/270 与 `freelook-2d-tilt-underside.png`，Lead 已目检）；**全套回归 r2（`v491/logs-r2/`）ALL PASS：15 个运行步骤 / 17 个套件 / 1,387 条全部通过，产品缺陷 0**——`verify-v491`（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）、freelook 49/49、pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99、integration 64/64（1.3–1.5 普通 Heat0 逐字节 === v46.0.0）、extra 26/26、qa_v48_daily2 112/112、qa_v48_modes 122/122、test-pad481 112/112、test-ux481 58/58、qa_v49_evolve 88/88、qa_v49_custom 126/126；适配仅 v49 harness 副本版本锚（v49.0.0→v49.1.0，含转义正则）与 `test-access.mjs` S5 模块数 63→64（文案列出 `62-v491-freelook` / `63-main-loop`），俯仰 360° 未导致旧断言失效，副本备份 `v491/qa-backup-v49.0.0/`；r1 曾因未先建 `v491/release` 目录 7 步未启动（环境问题），r2 为完整有效一轮。**性能（60 s live demo，默认 tilt 33°）官方两轮（环境空载，最终候选 1,180,252 B / `09CC96E8…9C8674`）**：`v49.1-final-e` avgFps **232.72**、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 8.3 / 37.5 / 183.3 ms**、work mean/p99/max **1.59 / 2.7 / 183.2 ms**、gap mean 2.7 ms、heap max **28.25 MB**（min 12.73）、longtasks **6**、13,989 帧、1–6 波、pageErrors 0；`v49.1-final-f` avgFps **237.05**、**4.2 / 4.3 / 4.3 / 25.0 / 179.1 ms**、work **1.38 / 2.3 / 179.7 ms**、gap mean 2.83 ms、heap max **29.87 MB**（min 13.02）、longtasks **2**、14,244 帧、1–6 波、pageErrors 0；loadMs 5,238 / 5,241（`v49.1-final-e-r1.*`、`v49.1-final-f-r1.*`）→ 对比基线 v49.0.0 候选 235.73 / 235.65（p99.9 37.5 / 37.5、max 204.1 / 191.7、work mean 1.68 / 1.63、heap max 29.13 / 28.05）、v48.1.0 234.37 / 235.53 → **持平、无可见回归**（avgFps 落在 235.7±2；p99.9 37.5 / 25.0 不劣于基线；work mean 1.59 / 1.38 低于基线；heap max 28.25 / 29.87 同量级；pageErrors 0 / 0）。俯仰 360° 前对照（`v49.1-release` / `v49.1-release-b`，1,177,626 B / `DEA63297…`）：avgFps 234.90 / 236.00、p99.9 33.5 / 37.5 ms、work mean 1.42 / 1.41 ms、heap max 29.16 / 29.48 MB、pageErrors 0 / 0。环境争用备注（不进主表）：`v49.1-final` 156.07、`-b` 127.17、`-c` 128.63、`-d` 197.02（dt p50 4.2–8.3 ms 外部 rAF 限速；work mean 1.65–1.89 ms）（`docs/perf/PERF_SUMMARY_v49.1.0.md`）。v49.1 未改 `V49_EVOS` / `V49C_*` / `UPGS` / `V48_MODS`。
- **v49.1.1 已发布（体验补丁「视角止血」：R3 相机语义 + 附带修复；发布提交 `54d1e53`）**：`node tools/build.mjs --check` **PASS**（bytes 1,189,091 / SHA `74886648…F8EC4` / modules 64）、`node --test tools/build.test.mjs` **5/5**、`node tools/ci-smoke.mjs` **13/13 PASS**（锚点已刷到 `v49.1.1` / `74886648…F8EC4` / `1189091`）；`v491/qa/freelook-smoke.mjs` **重写为 68 条（A–O 组）68/68 PASS**（结果 `v491/qa/freelook-smoke-results.json`：`at 2027-01-01T16:34:23.435Z`、`pass 68, fail 0`；旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`；截图 `v491/qa/shots/freelook-{2d,gl}-tilt85.png`、`freelook-{2d,gl}-showcase180.png`、`freelook-gl-tilt0.png`、`freelook-2d-tilt0.png` 等）；**全套回归 r2（最终候选 1,189,091 B / `74886648…F8EC4`；`v491/run-qa.mjs r2`，15 步 / 17 套件；日志 `v4911/run-qa-r2.log`、`v491/logs-r2/`）：ALL PASS —— 15 步 / 17 套件 / 1,406 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 Heat0 逐字节 === v46.0.0）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**（合计 89+132+13+68+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,406）。**r1（修复前候选 1,188,929 B / `88D1AD9B…C489`）**：15 步 / 17 套件中 armory2 **98/99**，唯一失败 T44（加载期 `saveOpt()` 命中 `v491Showcase` TDZ → 旧档清洗未落盘）→ 已修（`02-config.js` `saveOpt()` 内层 `try/catch`，重建后为最终候选 1,189,091 B / `74886648…F8EC4`）；r2 为修复后最终候选的完整有效一轮。**测试适配**：v49 harness 副本版本锚 `v49.1.0` → `v49.1.1`（12 个 `.mjs`，备份 `v4911/qa-backup-v49.1.0/`）；`v491/release` 刷新为最终候选；`v491/qa/freelook-smoke.mjs` 重写为 68 条（旧 49 条版留档 `v491/qa/freelook-smoke-v49.1.0.mjs`）；qa_daily 89/89、qa_i18n 132/132 等旧断言未受 R3 影响。性能**未重采样**——沿用 v49.1.0 官方两轮 `v49.1-final-e` 232.72 / `v49.1-final-f` 237.05 fps（RTX 4060 Laptop 2560×1600 QHD、默认 tilt 33°、60 s demo wave 1–6、不进行相机交互；`docs/perf/PERF_SUMMARY_v49.1.0.md`），v49.1.1 只减不增每帧渲染负担、不改渲染对象 / 管线（`docs/KNOWN_LIMITATIONS_v49.1.1.md` §三）。
- **v49.2.0 已发布（体验补丁「2.5D 打磨」，2027-01-02，GitHub 上线；发布提交 `4d5a3ab`；仅 GitHub，itch 未动）**：`node tools/build.mjs --check` **PASS**（bytes 1,199,241 / SHA `9B163F80…D8BB` / modules 64）、`node --test tools/build.test.mjs` **5/5**、`node tools/ci-smoke.mjs` **13/13 PASS**（锚点已刷到 `v49.2.0` / `9B163F80…D8BB` / `1199241`）；新 `v492/qa/v492-smoke.mjs` **15/15 PASS**（A1 / B1 / B2 / C1–C4 / D1–D5 / E1 / E2 / Z；日志 `v492/v492-smoke-r3.log`，`SUMMARY: pass=15 fail=0 total=15`）；`v491/qa/freelook-smoke.mjs` **68/68 PASS**（`v492/freelook-v492.log`）；**全套回归 r1（`v492/run-qa.mjs r1`，16 步 / 18 套件；日志 `v492/run-qa-r1.log`、`v492/logs-r1/`）：ALL PASS —— 16 步 / 18 套件 / 1,421 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；**v492 15/15**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 Heat 0 逐字节 === v46.0.0 仍过）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**（合计 89+132+13+68+15+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,421）；r1 无失败、无代码改动。**测试适配**：v49 harness 副本版本锚 `v49.1.1` → `v49.2.0`（12 个 `.mjs`，备份 `v492/qa-backup-v49.1.1/`）；`v491/release` 刷新为 v49.2.0；旧断言零改动。**性能（1 轮 60 s，`v49.2-final-a-r1`；`v46.1/perf/perf-spike.mjs`，日志 `v492/perf/perf-a.log`、`v492/perf/raw/v49.2-final-a-r1.{raw,summary}.json` + `.cpuprofile`）**：avgFps **235.5**、frames 14,151 / sampledMs 60,090.1、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 4.3 / 33.4 / 175.1 ms**、work mean **1.57**（p50 1.3 / p99 3.2 / p99.9 36.6 / max 176.1）、gap mean 2.66、calls 均 **85.1**（p50 75 / p95 171 / max 200）、tris 均 **10,487.3**（p50 9,584 / p95 22,314 / max 25,190）、longtasks **3**、longFrames>50ms 5（totalMs 521.2）、heap min 13.22 / first 15.64 / last 24.12 / max **29.01 MB**、pageErrors 0 / probeErrors 0 / ltErr null、loadMs 4,990、elapsed 67.74 s、wave 1–6（finalState mode play / wave 6 / kills 32 / score 695 / simT 62.41 / title「TINCAN · 铁罐 v49.2.0」/ perfOpt 2 / art A / gl hdrEnabled true / programs 34 / geometries 77 / textures 38）、modeMs play 54,958.5 / cards 122.2 / between 4,948.8 → 对比 v49.1.0 官方两轮 avgFps 232.72 / 237.05、p99.9 37.5 / 25.0、max 183.3 / 179.1、work mean 1.59 / 1.38、calls 均 82.9 / 73.5（p95 171 / 115；max 218 / 126）、tris 均 10,961 / 9,465（max 30,810 / 16,506）、heap max 28.25 / 29.87、longtasks 6 / 2：**持平、无明显回归**（calls 均 +2.2 属同量级）；仅 1 轮、仅默认 tilt 33°、不移动相机（85° / 180° / 手柄相机未采样）；v49.1.1 未重采样（`docs/perf/PERF_SUMMARY_v49.2.0.md`）。
- 注意：QA 断言里写死了部分文案与版本号；改文案 / bump 版本时要同步更新对应 QA。旧 harness（`v48/v472` 及更早）对模块数 / 分享模板 / 版本断言已过期，以 `v481/qa-merged`、`v481/qa-new`、`v481/qa-run` 与 v49 的 `v49/qa-new/{evolve,custom}` 为准。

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

### 6.5 v49 新增：进化/合成与自定义挑战码（`60-v49-evolve.js` / `61-v49-custom.js`）

两条线互不重叠（C 线只碰 `07 / 17 / 18 / 19 / 27 / 60`；A 线只碰 `08 / 31 / 35 / 55 / 56 / 57 / 58 / 61`），由 Lead 合并、bump `v49.0.0`（`f160f03`）；新逻辑全部在新模块，host 只做最小接线。

**C 线（进化/合成）数据流**：`clickCard()` 选卡结算并写 pins → `v49EvoCheck()` 遍历 `V49_EVOS`（8 条，顺序即判定序）→ 对每条未触发且两线 `taken >= l` 的配方：`e.f(); clampStats()` → `taken[a] = UPGS.max; taken[b] = UPGS.max`（满级封存，`pickCards` 自然挡在池外）→ `S.evos.push(id)` → 从 `S.pins` 去掉 a/b（有变化才 `savePins()`）→ `v46Toast('进化！'+名)` → `ring(P.x, P.y, '#ffe9a8', 4, 52, 0.4)`；返回本次新触发 id 数组；空态立即返回 `[]`、不写 `P` / `taken`；不写 `flashA`、不新增 SFX。选卡屏 `drawCards()` 在 `S.evos` 非空时调 `v49EvoHeader(r0)` 画「已进化 ✦ …」一行（`r0.y - 12`，13 px 粗体，`cnFit`，`ART.tok.primaryHi`）；无进化时调用序列与 v48.1.0 一致。`S.evos` 在 `S` 字面量初始为 `[]`（`07`）、`reset()` 清 `[]`（`18`）、`saveRun()` 写 `evos` / `restoreRun()` 恢复并清洗（非数组 → `[]`；只保留 `V49_EVOS` 已知 id；去重；保持顺序；`19`）。16 条源线 `spread / pierce / shield / phase / hp / regen / bspd / rail / bounce / ricochet / vamp / scav / shot / muzzle / freeze / splash` 互不重复；未用 `rate / dmg / crit / spd / life / glass`。含军械库卡（`phase / rail / scav`）的配方只在拥有该卡时可达成（自然门控）。

**A 线（自定义挑战码）数据流**：`v48OpenCodeInput()`（`55`）→ 浮层（`h=340`）含 `v48CodeInputEl / v48CodeOk / v48CodeCancel` + 新增 DOM `v49Feat0/1/2`（`v49cFeatLabel(i)` → `v49cStartFeatured(i)`）与 `v49CodeRandom`（`v49cRandomLabel()` → `v49cStartRandom()`）→ `v48SubmitCodeInput()` 归一后首字符 `C` 且 `v49cParse` 存在 → 自定义解析：失败 `v48CodeErr = v49cErrText(rc)`、`return false`（不关浮层）；成功 `v48CloseCodeInput(); v46Panel=null; v49cStart(rc.spec)`；其余走原每日 / 回放。`v49cStart(spec)` = `normSpec → make → parse` 校验（非法 spec 不开局）→ `v48StartAlt('custom', {seed, mods, diff, code})`（`56`：`OPT.diff = 码内难度`、`S.heat = 0`、`S.runSeed = seed`、`S.mods`、`S.customCode`、`S.customDiff`、`grndSeed(runSeed)`、第 1 波；`_altPrevDiff` 记住开局前难度）→ `v48ExitAlt()` 也 `grndRestore()`；`v48NoRunSave()` 含 custom（不写 `tincan.run`）；`v48OnRunOverAlt()` custom 分支提前 return（`S._runRecorded = true; v49cRecordRun(); S.mode = 'over'; return;`——不写 `v46HistPut`、不更新 `tincan.best`、不调 `v47MetaOnRunOver`）；`31` / `35` / `08` / `57` 的 kind 条件加 `custom` 进入 alt 结算 / `v48OverClick` / 手柄焦点；`58` 的 `v481RunSummary()` 加 `mode='custom'` 分支。码制编解码、精选、随机、本码最佳、分享文本全部在 `61`（`tincan.custom` 唯一新键）。

**改哪里**：改 8 条配方 / 效果 / 名称描述 → `60` 的 `V49_EVOS`（并同步 `EN_V49E` 键）；改触发时机 → 只改 `17` 的调用点（契约要求仅选卡路径）；改读档清洗 → `19`；改码制 / 字段宽度 / 校验 → `61` 的 `v49cMake / Parse`（改格式必须同步 `EN_V49C` 错误文案、`GAMEPLAY_zh.md` 与 `qa_v49_custom`）；改精选规则 → `v49cFeatured`（纯函数，依赖 `wk` 字符串）；改浮层布局 → `55` 的 `v48CodeModalLayout / PositionCodeOverlay / OpenCodeInput / DrawCodeModal`；改结算屏文案 → `V49C_TXT.overTag / overHint` + `EN_V49C`；改成绩卡明细 → `58` 的 custom 分支。

**红线（v49 未改）**：`UPGS` 22 条 `max` / `f()`、`pickCards` 选择逻辑、`clickCard` 其它分支、`V48_MODS` 11 条、`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、深潜 / Boss Rush 阈值与时间奖励公式、周常 105 周逻辑；无新全屏闪白（`flashA`）、无新外部资源 / 网络。

**存档与 i18n**：`tincan.run` 仍 `v:2`，`S.evos` 可选；新键仅 `tincan.custom`（`v49cSanitize` 只认规范码键、脏数值归 0、坏 JSON 回默认、写失败静默）；`EN_V49E`（18 条）+ `EN_V49C`（整串）并入共享 `EN`，`tr()` 整串查表；`V48M_TXT.codeSub` / `V48D_TXT.codeSub` / `V48D_TXT.codeHint` 同步为新副标题 / 提示。

**QA 与边界**：`qa_v49_evolve.mjs` 88 条、`qa_v49_custom.mjs` 126 条（`v49/qa-new/{evolve,custom}/`，只读候选，独立静态服务器 + 本机 Chrome/Edge CDP；**不在 CI，也不在 `npm run qa`**）；已知边界见 `docs/KNOWN_LIMITATIONS_v49.0.0.md`。`src/manifest.json` 的 60 / 61 标题字段仍写「占位」、60 的 `lines` 记 146（换行符计数）——构建与测试均不校验 title / lines，仅影响 `--list` 显示。

### 6.6 v49.1 新增：自由视角——yaw + 俯仰双轴 360°（`62-v491-freelook.js` 243 行 / 12,311 B + `45e3cc4` 渲染层）〔v49.1.0 历史；俯仰 360° 语义已被 v49.1.1 R3 取代〕

> **历史记录（v49.1.0 已发布时）**：本节描述的「tilt 归一到 [0,360) 环绕、90–270° 可玩底面、270–360° 倒挂区」自 v49.1.1（2027-01-02）起**已被 R3 取代**——可玩俯仰改为 **0–85° 夹住**、底面观感改由按 `X` 的 **180° 看板底面展示**提供（冻结对局、不记成绩）。现行实现与契约见 §6.7；本节保留作 v49.1.0 历史。

纯视觉选项；新逻辑在 62，host 只做最小接线（`02 / 08 / 36 / 52 / 58 / 63`）；俯仰 360°（`45e3cc4`，19 files +207/−175）另触及 GL（`38 / 41 / 45 / 46`）与 2D（`03 / 07 / 21 / 23 / 24 / 29 / 51 / 52`）渲染层；对局玩法状态（`P` / `S` / 随机流 / 存档键）零写入。

**双轴 360° 契约**：**yaw** 归一到 `(-180, 180]`（`applyYaw` / `v491NormYaw` / `camNormYaw`），360° 无限环绕；**tilt** 归一到 `[0, 360)`（`applyTilt` / `v491NormTilt` / `camNormTilt` / `TILT_DEG`）：0°=正俯视，0→90° 越来越斜（纵深 ×cos、高度沿屏幕向上 ×sin），**90°=贴地平线**（地面压成一条线），**90°–180°–270° 翻转看板底面 / 背面**（180°=正底视，地图上下镜像、高度仍朝上；>180° 高度朝屏幕下方生长），270°=另一侧地平线，270→360° 回正；跨 0/360 无缝、跨 90/270 连续。双击中键复位仍 `0 / 33 / 1.4`（底面视角下也复位到 0 / 33 / 1.4）。

**输入（`08-input` / `62`）**：`pointerdown` 中键 → `v491CamDown`（仅 `S.mode==='play'`、未暂停、非教程 / `TUT.active`；`< 360 ms` 双击 = `v491CamReset`）；`pointermove` 非触屏 → `v491CamMove`（`yaw += dx_UI × 0.38°` 无上限；**`tilt += dy_UI × 0.22°` 不封顶、`v491NormTilt` 归一环绕**；dy≠0 置 dirty）；`endPointer` / `blur` → `v491CamUp`；`wheel` 监听（`passive:false`）→ `v491Wheel`（play / cards / between；±0.1×/格、向上滚放大、clamp 1.0–2.0、`deltaMode` 行 ×32 页 ×240、累积阈值 90、反向清累积 → dirty）；`keys` → `v491CamTick` 的 `Q/E` ±110°/s、`R/T` ±42°/s（**环绕不封顶**；`v491KeyBusy` 查 `OPT.keys` 让位）；触屏双指：yaw 360°、`tilt = camNormTilt(g.tilt0 + (midY − g.midY0) × 0.12)`、zoom 1.0–2.0；`?tilt=度` → `camNormTilt`（`63`）。

**设置（`36`）**：`optVal('yaw') = (yaw+180)/360`、`optSet('yaw', d) = clamp(yaw + d*6, −180, 180)`、拖动 `t*360−180`；**`optVal('tilt') = camNormTilt(tilt)/360`（50% → 180°、25% → 90°）、`optSet('tilt', d)` 箭头 ±3° 环绕（`camNormTilt(round(tilt + d*3))`：2−3→359；358+3→1）、拖动 `t*360` → `v491CamSetTarget('tilt', …)`**（回退旧代码 `Math.round(t*360)%360`）；显示 `Math.round(tilt)%360 + '°'`；19 行 / 行序不变。

**`applyTilt` 归一 / `COS_TA` / `TAN_T`（`02-config.js`）**：`let d = ((+deg||0) % 360 + 360) % 360; if(d>=360) d -= 360; TILT_DEG = d; TILT = d·π/180; let c = cos(TILT); if(|c| < 0.05) c = (c<0 ? −0.05 : 0.05); COS_T = c; SIN_T = sin(TILT); TAN_T = SIN_T / c; COS_TA = |COS_T|;`——`COS_T` 带符号（`cos<0` 即从底面看）、`SIN_T<0` 时高度朝屏幕下方、`cos` 夹 **±0.05**（±2.9° 内近似投影，避免 `tan` 无穷 / 地面零厚度）、`COS_TA` 专供椭圆半径 / `drawImage` 高度等不可为负处；旧 0–55° clamp 移除。`applyYaw(deg)`：`let d = ((+deg + 180) % 360 + 360) % 360 − 180; if (d <= −180) d = 180;` 再转弧度（`(-180,180]`；旧 ±60° clamp 移除）。

**`camNormYaw` / `camYawDelta` / `camNormTilt`（`08-input.js`，与 62 同式）**：`camNormTilt(d) = (+d||0) % 360; if(d<0) d += 360; if(d>=360) d = 0;`（`[0,360)`）；`camYawDelta(from,to) = ((to − from + 540) % 360) − 180` ∈ `(-180,180]`——**yaw 与 tilt 共用最短角差**：yaw 178→−178 走 4° 近路；tilt **350→10 经 0/360 走 20° 近路，不绕 180°**（冒烟 M2）；`-30→330`、`390→30`（M1 / M1b）。

**阻尼、吸附与收尾（`08-input.js`）**：`updateCamDamping(dt)`：yaw `ny = camNormYaw(yawNow + camYawDelta(yawNow, camT.yaw) * ky)`（`ky = 1 − e^(−18dt)`）；**tilt `nt = camNormTilt(tiltNow + camYawDelta(tiltNow, camT.tilt) * kt)`（`kt = 1 − e^(−14dt)`）**；zoom `kz = 1 − e^(−16dt)`；近目标吸附 `|camYawDelta(ny, camT.yaw)| < 0.03` → `ny = camNormYaw(camT.yaw)`、`|camYawDelta(nt, camT.tilt)| < 0.03` → `nt = camNormTilt(camT.tilt)`、`|camT.zoom − nz| < 0.003` → `nz = camT.zoom`；阻尼期间直接应用原值（`OPT.yaw = ny; applyYaw(OPT.yaw)`、`OPT.tilt = camNormTilt(nt); applyTilt(OPT.tilt)`（旧 `clamp(nt, 0, 55)` 已改为归一）、`OPT.zoom = nz; computeView(0)`；不再每帧两位小数取整——修复高帧率 / 小步长下停在距目标 0.01° 处、settle 永不触发的旧缺陷）；`!camGesture` 且三轴均在 0.03 / 0.03 / 0.003 内 → `OPT.yaw = camNormYaw(camT.yaw); applyYaw`、`OPT.tilt = camNormTilt(camT.tilt); applyTilt`、`OPT.zoom = camT.zoom`，`tiltChanged / zoomChanged`（阈值 0.00005）时 `applyTilt + buildWallFaceSprites()` / `computeView(0)`，`camDampActive = false`，`saveOpt()`。**`OPT.tilt` 存归一值 0..360**，旧存档 0..55 原值有效。

**dirty → settle → `refreshView()` 一次**（`404ef76`）：`v491DirtyView` 置位点——`v491CamMove`（仅 `dy ≠ 0`，倾斜变化）、`v491Wheel`（有 steps，缩放变化）、`v491CamTick`（R/T 按下，`td ≠ 0`）、`v491CamSetTarget`、`v491CamReset`。`v491CamTick` 末尾 `if(v491DirtyView && !camDampActive){ v491DirtyView = false; try{ refreshView(); }catch(e){} }`；`frame()`（`63`）中 `v491CamTick(dt)` 在 `updateCamDamping(dt)` **之前**（顺序是契约，交换会漂移 dirty 判定与 settle 时机）。纯水平旋转（dy=0、无缩放 / 无滑条）不标 dirty。`v491CamSetTarget` 写 `camT` 前若 `!camDampActive` 先 `v491CamSync()`。

**GL 俯仰 360°（默认 WebGL，`45e3cc4`）**：`41-gl-scene-update.js` 真·轨道相机——`cam.position = (cx + sinY·sinT·D, cosT·D, cz + cosY·sinT·D)`（D = 1800）、`cam.up = (−cosT·sinY, sinT, −cosT·cosY)`（`CS = cos(tilt)`、`SN = sin(tilt)` 随俯仰连续变化，过 0° / 180° 极点无 lookAt 退化、无翻滚；替代固定 up / 旧轨道公式，投影矩阵与 `matrixWorldInverse` 照旧）；**底面（`COS_T < 0`）**：`38-webgl-core.js` 地板材质 `side: THREE.DoubleSide`（底衬 baseMesh 保持单面，不遮底面）；`46-gl-hdr-pipeline.js` `uf = (COS_T < 0) ? −1 : 1` → 主光 / 补光 / 轮廓光 `y = uf·|y|` 自下而上、半球光 `color / groundColor` 对调且 `intensity × 1.35`；`45-gl-bloom-water.js` `glRenderWaterReflection` 的 `strength = (COS_T < 0) ? 0.0 : …`（底面关水面反射，**并提前返回——省一遍镜像渲染**）；墙盒（`BoxGeometry`）本身有底面与侧面、坦克盒同理可见；投影仍走 GL 相机矩阵，2D 叠加层正确跟随。**底面是真实的 3D 底视**——单面贴花 / 阴影 / 水面等平面在底面不绘制。默认视角（tilt 33°、`COS_T > 0`）下这些改动退化为与原实现相同的取值（`uf = 1`、反射照旧）。

**2D 回退（`45e3cc4`）**：带符号 `COS_T`（`cos < 0` 纵深镜像；`ctx.scale(1, COS_T)` 4 处保留带符号）与 `TAN_T`（`sin < 0` 高度朝下）；**`COS_TA = |COS_T|`** 用于椭圆半径 / `drawImage` 高度（`03 / 07 / 21 / 23 / 24 / 29 / 51 / 52`；旧代码在 `COS_T < 0` 时传负半径 → `IndexSizeError`，已修）；`52-main-draw.js` `dl.sort((a,b) => (COS_T >= 0 ? (a.d − b.d) : (b.d − a.d)))`（`COS_T < 0` 时近大远小画家顺序反转）；`21-pseudo3d-draw.js` `buildWallFaceSprites` 贴图高度取 `|lift|`。**2D 底面为风格化近似**（地面镜像 + 高度方向翻转的 2.5D；坦克 / 墙体仍按原精灵画法，只是投影翻面），无异常、可玩、好认；不是物理精确的底面遮挡 / 背面剔除。冒烟 M6：2D 与 GL 各 19 个俯仰角 `[0,30,55,70,89,90,91,110,135,160,180,200,225,250,270,289,300,330,359]`（yaw 30）渲染无异常。

**HUD / 首用提示 / 文案**：HUD 第一行 `视角 {y}° · 倾斜 {t}° · 缩放 {z}×`（倾斜显示 `Math.round(tilt)%360` 即 0..359；M5 底面下显示「倾斜 135°」），第二行操作提示不变；`v491Guide` 首用提示文案于 `92331ac` 更新为「新：中键拖动可 360° 旋转与俯仰（超过 90° 翻到看板底面）· 滚轮缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键复位」（EN `New: middle-drag for 360° orbit and 360° tilt (past 90° flips to the underside) · wheel zoom · Q/E rotate · R/T tilt · double-click middle reset`），写 `tincan.guide.camTip=1`（合并写保留已有字段），`?auto=1` / `?demo=1` / `?perf=1`、demo、教学关不弹。`EN_V491` 6 条并入共享 `EN`。

**bump 清单（v49.1.0 实例）**：`src/template.html` `<title>` → `TINCAN · 铁罐 v49.1.0`；`src/js/00-core.js` `VER` → `'v49.1.0'`；`src/manifest.json` `version` → `v49.1.0` + 62 / 63 标题；`node tools/build.mjs` 重建（`index.html` 1,180,252 B / `09CC96E8…9C8674`；`snapshot.json` `scriptInnerBytes=1178690`、`modules=64`）；`tools/ci-smoke.mjs` 锚点（`EXPECTED_VERSION='v49.1.0'` / `EXPECTED_INDEX_SHA256=09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674` / `EXPECTED_INDEX_BYTES=1180252`）。根 `manifest.json` / `sw.js` / `package.json` 候选期不动（仍 v48.1.0），发布提交才切 `v49.1.0` / `tincan-v49.1.0` / `index.v49.1.0.html`。

**红线（v49.1 未改）**：`OPT.keys` 9 动作、设置 19 行（行序不变）、成就 11、军械库 11 件 295、`V48_MODS` 11、`V49_EVOS` 8、`UPGS` 22、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑；`V`（0↔40）与手柄右摇杆 / Back 行为；无新全屏闪白（`flashA`）；无新外部资源 / 网络。

**存储**：唯一新增字段 `tincan.guide.camTip=1`（并入既有 `tincan.guide`；`62` 写、`58` 合并写保留已有字段）；`tincan.opt` 的 `yaw / tilt / zoom` 原字段（默认 0 / 33 / 1.4；`OPT.tilt` 存归一值 0..360，阻尼期间为浮点数，settle 精确吸附）；v48.1.0 回读时 `applyTilt` 把 >55° 的 tilt 夹回 0..55（显示为 55°，不崩）。

**改哪里**：改灵敏度 / 角度上限 → `62` 的 `v491CamMove`（0.38 / 0.22）、`v491CamTick`（110 / 42）；改滚轮步长 / 阈值 / 方向 → `v491Wheel`；改复位值 → `v491CamReset`（0 / 33 / 1.4）；改 HUD 文案 / 位置 → `V491_TXT` + `EN_V491` + `v491DrawCamHud`；改首用提示 → `v491Guide` + `V491_TXT.tip`；改阻尼速度 / 吸附阈值 → `08` 的 `updateCamDamping`（`ky/kt/kz` 与 0.03 / 0.003）；改 dirty 触发点 → `v491DirtyView = true` 各处 + `v491CamTick` 收尾判定；改归一边界 → `02` 的 `applyYaw` / `applyTilt` 与 `08` 的 `camNormYaw / camNormTilt`；改 tilt 滑条 → `36` 的 `optVal / optSet` / 拖动行 / 箭头；改 GL 相机 → `41` 的 `position / up`；改底面光照 → `46` 的 `uf`；改水面反射 → `45` 的 `strength`；改 2D 投影 → `21 / 23 / 24 / 03 / 07 / 29 / 51 / 52` 的 `COS_T ↔ COS_TA` 与 `52` 的 `dl.sort`、`21` 的 `|lift|`。

**测试与性能**：自由视角专项只读 harness `v491/qa/freelook-smoke.mjs` **49/49**（A–M 组；结果 `v491/qa/freelook-smoke-results.json` 49 项全 ok；截图 `v491/qa/shots/` 含 `freelook-{2d,gl}-yaw{45,135,225,315}.png`、`freelook-{2d,gl}-drag-settle.png`、`freelook-{2d,gl}-tilt{90,135,180,225,270}.png`、`freelook-2d-tilt-underside.png`；不在 CI、不在 `npm run qa`）。**全套回归 r2（`v491/logs-r2/`）：ALL PASS —— 15 个运行步骤 / 17 个套件 / 1,387 条全部通过，产品缺陷 0**（`verify-v491` = qa_daily 89/89 + qa_i18n 132/132 + ci-smoke 13/13；freelook 49/49；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126）。**测试适配**：只改 v49 harness 副本的版本锚（`v49.0.0` → `v49.1.0`，含转义正则）与 `test-access.mjs` S5 模块数 63 → 64（并改文案列出 `62-v491-freelook` / `63-main-loop`）；**俯仰 360° 改动没有导致任何旧断言失效，无需放宽或改功能断言**；被改副本原文件备份在 `v491/qa-backup-v49.0.0/`；r1 曾因 Lead 未先建 `v491/release` 目录导致 7 步未启动（环境问题，非产品失败），r2 为完整有效一轮。**性能（60 s live demo，默认 tilt 33°；`v491/perf/raw/`；`docs/perf/PERF_SUMMARY_v49.1.0.md`）**：与 v49.0.0 基线（235.73 / 235.65）持平、无可见回归。官方两轮（环境空载，最终候选 1,180,252 B / `09CC96E8…9C8674`）：`v49.1-final-e` avgFps **232.72**、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 8.3 / 37.5 / 183.3 ms**、work mean/p99/max **1.59 / 2.7 / 183.2 ms**、gap mean 2.7 ms、heap max **28.25 MB**（12.73）、longtasks **6**、13,989 帧、1–6 波、pageErrors 0；`v49.1-final-f` avgFps **237.05**、**4.2 / 4.3 / 4.3 / 25.0 / 179.1 ms**、work **1.38 / 2.3 / 179.7 ms**、gap mean 2.83 ms、heap max **29.87 MB**（13.02）、longtasks **2**、14,244 帧、1–6 波、pageErrors 0；loadMs 5,238 / 5,241。俯仰 360° 前对照（`v49.1-release` / `v49.1-release-b`，1,177,626 B / `DEA63297…`）：234.90 / 236.00 fps、p99.9 33.5 / 37.5 ms、work mean 1.42 / 1.41 ms、heap max 29.16 / 29.48 MB、pageErrors 0 / 0。环境争用备注（不进主表）：4 次受限尝试 `v49.1-final` 156.07、`-b` 127.17、`-c` 128.63、`-d` 197.02（dt p50 4.2–8.3 ms 外部 rAF 限速；work mean 1.65–1.89）。性能只测默认俯仰 33°，未覆盖底面 / 翻面视角与持续相机交互。

**已知边界**：见 `docs/KNOWN_LIMITATIONS_v49.1.0.md` §一（含「俯仰 > 90° 的底面视图是翻面玩具视角、不是可玩的常规作战视角；2D 底面为风格化近似；90° / 270° 地图收成一条线；±2.9° 内 cos 夹持为近似」）。

### 6.7 v49.1.1 新增：视角止血——R3 相机语义（`62-v491-freelook.js` 309 行 / 16,823 B；`02 / 08 / 22 / 36 / 41 / 63`）

v49.1.0 发布后用户反馈：向上拖中键越过 0°（HUD 287° / 292° 一带）时画面上下倒挂（v49.1.0 把 tilt 归一到 [0,360) 环绕）。v49.1.1 采用 **R3 相机语义**：**不再有连续 360° 俯仰**——可玩俯仰夹在 **0–85°**（`const V491_TILT_MAX = 85`，`02-config.js`），底面观感改由按 **`X`** 的 **180°「看板底面展示」**提供（固定 180°、冻结对局、屏蔽玩法输入、不记成绩）；并附带四修复（`chooseLayout / OYW / refreshView` 取 `COS_TA`、`glToWorld` 近地平线保护、`glUpdateWalls` 墙根锈带四向实例、GL 下 `refreshView` 不重建 2D 缓存）。纯视觉补丁：不改玩法逻辑 / 分数 / 成就 / 续玩档；无新 localStorage 键；`tincan.guide.camTip` 1 → 2。

**R3 契约（角度）**：可玩入口全部经 `v491ClampTilt` / `camNormTilt(d)` 夹在 **[0, V491_TILT_MAX=85]**（`if(!(d>0)) return 0; return d > 85 ? 85 : d`；不再 `% 360` 环绕）；**180° 仅由展示模式内部经 `camT.tilt = 180` 设置**（`v491CamSetTarget` 在展示中忽略 tilt，`v491CamMove` 展示中忽略垂直拖动，`v491CamTick` 展示中忽略 R/T）。`applyTilt(deg)` 底层仍归一到 [0,360) 并接受任意角（180 展示与进出 90° 的阻尼过渡需要）：`TILT_DEG`、`COS_T` 带符号、`SIN_T`、`TAN_T = SIN_T/c`、`cos` 夹 ±0.05、`COS_TA = |COS_T|` 均保持 v49.1.0 实现。yaw 仍 `(-180,180]` 归一 + 最短角差（`v491YawDelta` / `camYawDelta`）。

**入口夹持（`02 / 08 / 36 / 62 / 63`）**：
- **中键拖动**（`62` `v491CamMove`）：`camT.yaw = v491NormYaw(camT.yaw + dx * 0.38)`；`if(!v491Showcase) camT.tilt = v491ClampTilt(camT.tilt + dy * 0.22)`（向上拖到 0 停、向下拖到 85 停；dy≠0 置 dirty）。
- **R / T**（`62` `v491CamTick`）：`if(!v491Showcase)` 才生效；`camT.tilt = v491ClampTilt(camT.tilt + td * 42 * dt)`（R：`td=-1`，到 0 停；T：`td=+1`，到 85 停）。
- **设置滑条**（`36`）：`optVal('tilt') = camNormTilt(OPT.tilt === undefined ? 33 : OPT.tilt) / V491_TILT_MAX`（50% → 42.5°、25% → 21.25°）；`optSet('tilt', d)`：`OPT.tilt = clamp(Math.round(tilt + d*3), 0, V491_TILT_MAX); applyTilt(OPT.tilt); refreshView()`（2−3→0、85+3→85、0−3→0，不环绕）；拖动：`v491CamSetTarget('tilt', t * V491_TILT_MAX)`；显示 `Math.round(clamp(OPT.tilt, 0, V491_TILT_MAX)) + '°'`；yaw 行不变（`(yaw+180)/360`、±6°、`t*360−180`）。
- **触屏双指**（`08` `updateCamGesture`）：`camT.tilt = camNormTilt(g.tilt0 + (midY − g.midY0) * 0.12)`（夹 0–85）；展示中忽略触屏俯仰（`if(!v491ShowcaseActive())`）；yaw 仍 360°。
- **`?tilt=`**（`63`）：`OPT.tilt = camNormTilt(tq); applyTilt(OPT.tilt); fit();` → 夹 0–85（不会由 URL 打开展示）。
- **阻尼**（`08` `updateCamDamping` / `camTiltCur`）：`camTiltCur()`：`OPT.tilt > 85` 时返回 `min(180, tilt)`（展示 / 退出过渡），展示中允许 0–180，否则 `camNormTilt`（0–85）；tilt 仍按最短角差插值、近目标吸附 0.03° / 0.03° / 0.003×、settle 精确吸附 + `saveOpt()`；yaw / zoom 同 v49.1.0。

**看板底面展示模式（`62` + `08` + `63` + `02`）**：
- **状态**：`let v491Showcase = false; let v491ShowPrev = null;`；`v491ShowcaseActive()` 返回 `v491Showcase`；`v491ShowcaseSavedTilt()` 返回 `v491ShowPrev ? v491ShowPrev.tilt : 33`；`v491TiltNow()`：展示中返回 `clamp(OPT.tilt, 0, 180)`，否则 `OPT.tilt > 85` 时 `min(180, tilt)`、再否则 `v491ClampTilt(t)`。
- **进入** `v491ShowcaseEnter()`：已展示 → false；要求 `S.mode === 'play'`、`!paused`、`tutorialStep < 0`、`!(TUT && TUT.active)`、`!v48CodeInputOpen`、`!demo`；`if(!camDampActive) v491CamSync()`；`v491ShowPrev = { yaw: v491YawNow(), tilt: v491ClampTilt(OPT.tilt ?? 33), zoom: v491ZoomNow() }`；`v491Showcase = true`；`v491Drag = null`；清空 `keys`、`mouse.down = false`、`stick.left / right = null`、`activeTouch.clear()`、`camGesture = null`；`camT.yaw = prev.yaw; camT.tilt = 180; camT.zoom = prev.zoom; camDampActive = true; v491DirtyView = true; v491HudT = 2.2`；`SFX.ui()`。
- **`X` 键入口**（`08-input.js` keydown，在 `keysPanel` / 教程 / `v46Panel` / `v48Modal` / `M` 之后）：`if(e.code === 'KeyX' && !e.repeat && typeof v491ShowcaseEnter === 'function' && !v491KeyBusy('KeyX') && v491ShowcaseEnter()){ e.preventDefault(); return; }`。
- **展示中的输入屏蔽**（`08-input.js` keydown 顶部，`v48CodeInputOpen` 之后）：`if(v491ShowcaseActive()){ if(e.code === 'Escape' || e.code === 'KeyX'){ if(!e.repeat){ e.preventDefault(); v491ShowcaseExit(); } return; } if(e.code === 'KeyQ' || 'KeyE' || 'KeyR' || 'KeyT'){ keys[e.code] = true; e.preventDefault(); return; } if(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault(); return; }`（其余键吞掉：不触发开火 / 冲刺 / 暂停 / 模式面板）。`pointerdown`：`if(v491ShowcaseActive()){ if(e.button === 1){ v491CamDown(p, e); return; } return; }`（只放行中键：可旋转 yaw / 双击退出并复位；左 / 右键忽略）。
- **冻结**（`63` `frame()`）：`v491CamTick(dt)` → `updateCamDamping(dt)` → `musicUpdate(dt)` → `if(!(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive())) update(dt);` → `draw();`。
- **退出** `v491ShowcaseExit()`：`if(!v491Showcase) return false;` 取 `prev = v491ShowPrev || {yaw, tilt:33, zoom}`；`v491Showcase = false; v491ShowPrev = null; v491Drag = null;` 清空 `keys`；`camT.yaw = v491NormYaw(prev.yaw); camT.tilt = v491ClampTilt(prev.tilt); camT.zoom = clamp(prev.zoom, 1.0, 2.0); camDampActive = true; v491DirtyView = true; v491HudT = 1.8;` 恢复光标、`SFX.ui()`。**双击中键**：`v491CamDown` 双击分支 → `v491CamReset()` → `if(v491Showcase) v491ShowcaseExit(); camT.yaw = 0; camT.tilt = 33; camT.zoom = 1.4; camDampActive = true; v491DirtyView = true; v491HudT = 1.4`（退出并复位 0 / 33 / 1.4）。展示**独立于 `paused`**：不设 / 不改 `paused`，`Esc` 只走展示退出分支、不弹暂停菜单。
- **存档**：`02` `saveOpt()`：`try{ if(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive()){ const pt = (typeof v491ShowcaseSavedTilt === 'function') ? v491ShowcaseSavedTilt() : 33; o = Object.assign({}, OPT, { tilt: Math.max(0, Math.min(V491_TILT_MAX, +pt || 33)) }); } }catch(e2){} store('tincan.opt', JSON.stringify(o));`——**展示模式判断包内层 `try/catch`**：加载期旧档清洗（`33-v47` 模块 IIFE 调 `saveOpt()`）早于 `62` 模块执行，`let v491Showcase` 尚在 TDZ、`v491ShowcaseActive()` 抛 `ReferenceError` 时，内层捕获后按**非展示模式**落盘（`o = OPT` 原样 `store`），不再因外层 `catch` 吞错而漏写（展示中 `OPT.tilt` 为 180 只在内存，落盘写回进入前可玩俯仰）；读档：`if(typeof o.tilt !== 'number') o.tilt = 33; if(!isFinite(o.tilt)) o.tilt = 33; o.tilt = Math.max(0, Math.min(V491_TILT_MAX, o.tilt));`（旧 v49.1.0 存档 >85 夹 85）。
- **HUD**：`v491DrawCamHud()` 按 `v491Showcase` 选 `hudShow`（`看板底面展示 · 已暂停 · 视角 {y}° · 缩放 {z}×`）/ `hudShowHint`（`按 X / Esc / 双击中键 返回对局 · Q/E 旋转 · 滚轮 缩放`）或 `hud` / `hudHint`；CN 源 + `EN_V491` 五条整串（+ 3 标签词）`Object.assign(EN, EN_V491)`；Canvas2D `fillText`。
- **首用提示**：`v491Guide()`：`if(g && typeof g === 'object' && g.camTip >= 2) return;` → 写 `o.v = 1; o.camTip = 2`；新 tip 文案含「0–85°」「按 X 进入看板底面展示（暂停对局、不记成绩）」。

**附带修复**：
- **`chooseLayout` / `OYW` / `refreshView` 用 `COS_TA`**（`02` / `22`）：`gh = Math.floor(devH/(T*k*COS_TA))`、`fill = Math.min(gw*T*k/devW, gh*T*k*COS_TA/devH)`、`OYW = Math.floor((devH - H*K*COS_TA)/2)`；`22` `refreshView()`：`OX / OY / OYW` 重算（`OYW` 用 `COS_TA`）→ `computeView()` → `if(!(typeof RENDER_GL !== 'undefined' && RENDER_GL && typeof GL !== 'undefined' && GL)) rebuildFilters();`。
- **`glToWorld` 近地平线保护**（`41`）：`const last = GL.lastAim || (GL.lastAim = { x:W/2, y:H/2 }); if(Math.abs(COS_T) < 0.08 || !(dir.y < -0.06)) return { x:last.x, y:last.y };` 交点 `isFinite` 后写回 `last.x / last.y`。
- **墙根锈带四向实例**（`41` `glUpdateWalls`）：`for(let side = 0; side < 4 && nr < 4096; side++)`：0 南 `(rx0, rh2*0.5, pz + T*0.5 + 0.35)` 旋转 0；1 北 `(rx0, rh2*0.5, pz − T*0.5 − 0.35)` 旋转 π；2 东 `(px + T*0.5 + 0.35, rh2*0.5, rz0)` 旋转 π/2；3 西 `(px − T*0.5 − 0.35, rh2*0.5, rz0)` 旋转 −π/2；`rz0 = pz + (_ar(gx*7.13 + gy*3.91 + 1.7) − 0.5) * (T − rw2)`；不计 per-instance 颜色；上限 4096 不变。
- **`saveOpt()` 展示判断内层 `try/catch`**（`02`）：`saveOpt()` 的 `v491ShowcaseActive()` 判断再包一层 `try{…}catch(e2){}`——`33-v47` 模块加载期 IIFE 会调 `saveOpt()`（早于 `62` 模块执行），`let v491Showcase` 尚在 TDZ、`v491ShowcaseActive()` 抛 `ReferenceError`；内层捕获后按**非展示模式**落盘（`o = OPT` 原样 `store`）。
- **已知保留**：`grnd()` 共享流泄漏仍在（v49.2 计划修）；「不动相机」路径的玩法逻辑 / RNG 与 v49.1.0 逐字节一致（`qa_v47_integration` 1.3–1.5 Heat0 === v46.0.0 已通过：r2 integration 64/64）；**唯一差异**：GL 且拖过相机收尾时 v49.1.1 的 `refreshView()` 不再重建 2D 缓存 → 不再消耗那部分 `grnd` 随机数。

**改哪里（v49.1.1 相对 v49.1.0 的增量）**：可玩俯仰上限 → `02` 的 `V491_TILT_MAX`（85）；夹持函数 → `62` 的 `v491ClampTilt` 与 `08` 的 `camNormTilt`；展示进入 / 退出 → `62` 的 `v491ShowcaseEnter / v491ShowcaseExit`；展示输入屏蔽 → `08` 的 keydown / pointerdown 顶部展示分支；冻结 → `63` 的 `frame()`；展示 HUD 文案 → `V491_TXT.hudShow / hudShowHint` + `EN_V491`；`X` 键 → `08` 的 `KeyX` 分支（`v491KeyBusy('KeyX')`）；滑条 0–85 → `36` 的 `optVal / optSet / 拖动`；存档写回 → `02` 的 `saveOpt()` / 读档夹持；近地平线保护 → `41` 的 `glToWorld`；锈带四向 → `41` 的 `glUpdateWalls`；GL 不重建 2D 缓存 → `22` 的 `refreshView`。

**测试与性能**：`v491/qa/freelook-smoke.mjs` 重写为 **68 条（A–O 组）68/68 PASS**（旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`；结果 `v491/qa/freelook-smoke-results.json`；截图 `v491/qa/shots/freelook-{2d,gl}-tilt85.png`、`freelook-{2d,gl}-showcase180.png`、`freelook-gl-tilt0.png`、`freelook-2d-tilt0.png` 等；不在 CI）；**全套回归 r2（最终候选 1,189,091 B / `74886648…F8EC4`；`v491/run-qa.mjs r2`，15 步 / 17 套件；日志 `v4911/run-qa-r2.log`、`v491/logs-r2/`）：ALL PASS —— 15 步 / 17 套件 / 1,406 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 Heat0 逐字节 === v46.0.0）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**（合计 89+132+13+68+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,406）。**r1（修复前候选 1,188,929 B / `88D1AD9B…C489`）**：15 步 / 17 套件中 armory2 **98/99**，唯一失败 T44（加载期 `saveOpt()` 命中 `v491Showcase` TDZ → 旧档清洗未落盘）→ 已修（`02-config.js` `saveOpt()` 内层 `try/catch`，重建后为最终候选 1,189,091 B / `74886648…F8EC4`）；r2 为修复后最终候选的完整有效一轮。**测试适配**：v49 harness 副本版本锚 `v49.1.0` → `v49.1.1`（12 个 `.mjs`，备份 `v4911/qa-backup-v49.1.0/`）；`v491/release` 刷新为最终候选；`v491/qa/freelook-smoke.mjs` 重写为 68 条（旧 49 条版留档 `v491/qa/freelook-smoke-v49.1.0.mjs`）；qa_daily 89/89、qa_i18n 132/132 等旧断言未受 R3 影响。性能**未重采样** 60 s live perf，沿用 v49.1.0 官方两轮 `v49.1-final-e` 232.72 / `v49.1-final-f` 237.05 fps（RTX 4060 Laptop 2560×1600 QHD，默认 tilt 33°、60 s demo wave 1–6，不进行相机交互；`docs/perf/PERF_SUMMARY_v49.1.0.md`），v49.1.1 只减不增每帧渲染负担、不改渲染对象 / 管线。

**bump 清单（v49.1.1 实例）**：`src/template.html` `<title>` → `TINCAN · 铁罐 v49.1.1`；`src/js/00-core.js` `VER` → `'v49.1.1'`；`src/manifest.json` `version` → `v49.1.1`、`scriptBytes` 1,187,529（模块数不变 64）；`node tools/build.mjs` 重建（`index.html` 1,189,091 B / `74886648…F8EC4`；`snapshot.json` `scriptInnerBytes=1187529`、`modules=64`、`bytes=1189091`）；`tools/ci-smoke.mjs` 锚点（`EXPECTED_VERSION='v49.1.1'` / `EXPECTED_INDEX_SHA256=74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4` / `EXPECTED_INDEX_BYTES=1189091`）。**发布提交 `54d1e53`（2027-01-02 上线）已把根 `manifest.json`（`TINCAN 铁罐 v49.1.1`，1,156 B）/ `sw.js`（`CACHE='tincan-v49.1.1'`、`CORE` 含 `./index.v49.1.1.html`，1,063 B）/ `package.json`（`49.1.1`，448 B）切到 v49.1.1，并生成 `index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）与 `dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）；线上 `manifest.json` 200 / 1,156 B、`sw.js` 200 / 1,063 B、`package.json` 200 / 448 B。自 v49.1.1 起只发 GitHub；itch 同步暂停（v49.1.0 为 itch 最后同步版本；本次上线 itch 未动）。**

**已知边界**：见 `docs/KNOWN_LIMITATIONS_v49.1.1.md` §一（不再有 360° 俯仰 / 270–360° 倒挂区；可玩 0–85°；180° 展示固定、仅键鼠 `X` / `Esc` / 双击中键、冻结对局不记成绩；旧档 tilt>85 夹 85；随机流泄漏仍在；2D 只 0–85 + 180；GL 下拖过相机收尾的 `grnd` 消耗与 v49.1.0 不同）。

### 6.8 v49.2.0 新增：2.5D 打磨（GL 定向补齐 + FX billboard + 随机流私有流 + 手柄相机 + 触屏 yaw 修正）

v49.2.0（2027-01-02，体验补丁「2.5D 打磨」，已发布 GitHub，发布提交 `4d5a3ab`；仅 GitHub；itch 同步暂停、停留 v49.1.0 未动）在 v49.1.1 的 R3 相机语义（可玩俯仰 0–85° + `X` 180° 看板底面展示）与 v49.1.0 功能集之上做五组改动：**A GL 定向补齐（看板 / 环境）**、**B FX camera-facing billboard**、**C 随机流泄漏修复（`grnd` 视觉私有流）**、**D 手柄相机绑定（`LB` 修饰键）**、**E 触屏右摇杆瞄准过 YAW 修正**。**纯视觉 / 输入打磨**：不改玩法数值 / AI / 波次 / 卡牌 / 进化 / 自定义码 / 存档结构；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11、`UPGS` 22、`V49_EVOS` 8 不变；无新 localStorage 键（`camTip` 仍 2）、无新外部资源；模块 64 不变（改 15 个模块 + `00-core` VER）；2D 回退视觉不变；R3 相机语义不变。发布指纹（与候选相同）：`index.html` 1,199,241 B / `9B163F80…D8BB` / 64 模块 / scriptBytes 1,197,679 / 19,430 行；`VER='v49.2.0'`、`<title>TINCAN · 铁罐 v49.2.0</title>`。

**A. GL 定向补齐（档位 1 第一段：看板 / 环境——仅 GL 路径）**

- **看板底板厚度**（`38-webgl-core.js`）：新增 `boardRim`——北/南/西/东四条 `BoxGeometry` 边框，`thick=16` 世界 px、向外扩 `edge=5`，位于 y∈[−16.05, −0.05]；`v492BoardLayout()` 在初始化与主题/尺寸变化（`floorSig` 变化）时按 W/H 重排。
- **底面材质**（`38`）：新增朝下的 `underMesh`（`underMat` MeshStandardMaterial + 512² 程序化金属面板贴图：4×4 面板 + 接缝 + 铆钉 + 斜向加强筋，repeat W/240×H/240）；**`floorMat.side` 由 `DoubleSide` 改为 `FrontSide`**——底面展示（180°）与水面镜像相机由 `underMesh` 接管（原先把顶面烘焙贴图直接透出）；顶面视角被地板遮住。
- **板外远景**（`38`）：`baseMat` 增加 256² 程序化 tile 贴图（浅灰底 + 淡碎点/网格，随主题 `th.base` tint，repeat 随 W+700/H+700 重算），看板外不再是纯色平面。
- **轻雾**（`38`）：`scene.fog = new THREE.Fog(色, 1900, 5600)`（随主题 base 色更新；只作用于内置标准 / 基础材质，不影响自定义 ShaderMaterial FX）；纵深更自然、近景不变。
- 新增对象仅 **5 个 Mesh**（4 rim + 1 underMesh）；`41-gl-scene-update.js` 新增 `v492BoardLayout()`（主题 / 尺寸变化重排）。只在 GL 路径，`?gl=0` / 2D 回退不绘制这些对象。

**B. FX camera-facing billboard（档位 1 第二段：5 类）**

| 特效 | 落点 | 做法 |
|---|---|---|
| 炮口焰 | `49-gl-fx-trail-pools.js` `glFxBuildMuzzlePool` + `50-gl-fx-update.js` | 实例几何不再 `rotateX(−π/2)`；每实例 `quaternion = camera.quaternion × qz(roll)`，roll 由炮管世界方向在相机 right / up 上的投影 `atan2(sy,sx)` 得到（屏幕平面内沿炮管方向对齐）；`scale=(len,wid,1)` |
| 冲击环 / 火球 | `47-gl-fx-pools.js` `quadGeo` + `50` | 几何不旋转；`r.mesh.quaternion.copy(camera.quaternion)`，`scale=(2rad,2rad,1)`；火球在相机四元数基础上 `rotateZ((fx*0.13+fy*0.07)%6.28)` 保留屏幕内自转 |
| BOSS 烟 | `43-gl-colossus-art.js` `glBossArtInit / glBossFxPose` | 几何不旋转；实例矩阵 `camera.quaternion × qz(自转角)`，`scale=(sz*1.28, sz*0.92, 1)` |
| 点光光晕 | `51-overlay2d.js` | GL FX 启用时 `ctx.drawImage(img, p.x−r*Z, p.y−r*Z, 2rZ, 2rZ)` 正圆（不再乘 `COS_TA` 压成椭圆）；非 GL FX 路径保持原椭圆 |

**未纳入本档（仍贴地 / 2D）**：烟/尘/余烬/闪光粒子池（`pAlp / pAdd` InstancedMesh）、弹壳（`48` 已自有确定性序列）、履带印、焦痕、水面 / 墙根；2D 回退不变。

**C. 随机流泄漏修复（`grnd` 共享流）**

- `06-art-tokens.js` 新增视觉私有流：`_grndVis = grndMake(0x51ED5EED)`、`let v492BootCompat = true`、`grndVis()`（boot 期仍返回 `_grnd()`；boot 后返回 `_grndVis()`）、`rndV / rndiV`。
- 视觉消费改走 `grndVis / rndV / rndiV`：`02-config.js` `fit()` 的 shade 填充；`22-draw-cache-tiles.js` 的 shade 填充与 `buildFloorCells`（每格 4 次）；`49` 的 `glFxOnExplode` 两处 `rnd`；`50` 履带尘的 `grnd / rnd`。`39 / 43 / 48` 原本就是自有确定性序列（未用 `grnd`）。
- `63-main-loop.js` 在 `fit(); rebuildFilters();` 之后置 `v492BootCompat = false`——**启动阶段保持旧消耗以维持 v46.0.0 集成基线逐字节**（探针实测 load 28,141 次、+120 帧 28,426、+540 帧 29,817，与 v49.1.1 完全一致）；启动后视觉全部走私有无状态流。
- 效果：拖相机 / 缩放 / 重排触发的 `refreshView()` / `rebuildFilters()` / `buildFloorCells()` 不再消耗玩法随机数（GL 与 2D 都是；旧版 2D 每次 `refreshView` +1,576、每次 `rebuildFilters` +1,576 次 `grnd`）；GL 尘 / 爆炸视觉随机不再扰动玩法流；**同种子 `gl=1` vs `gl=0` 初始与 +90 帧签名逐字节一致**（v492 smoke C4）。对局中移动 / 开火不再因 GL / 画质档不同而改变玩法随机序列 →「同码同局」更稳。
- **兼容性契约**：boot 兼容只保 Heat 0 集成基线（auto 静止）路径；与 v49.1.1 的具体某局相比，因旧版泄漏已被移除，结果可能不同（**属修复**）；普通 Heat 0 集成基线（`qa_v47_integration` 1.3–1.5）仍逐字节 === v46.0.0；`grnd()` 仍在（boot / 非视觉用途）。

**D. 手柄相机绑定（`LB` 修饰键）**

- `08-input.js`（`pollGamepad / padReset / PAD`）：`LB`（button 4）按住 = 相机修饰键 `PAD.camMod`——**右摇杆** 环绕 110°/s / 俯仰 55°/s（死区 0.22，受 R3 夹持 0–85°）；**D-pad 上 / 下** 缩放 0.55/s 连续累积（1.0–2.0×，`PAD.camZoom`）；**`LB + B`** 相机复位（`v491CamReset`：yaw 0° / tilt 33° / zoom 1.4×）；`LB` 按住时右摇杆不再瞄准（`PAD.aim=false`）、D-pad 不再移动而改为缩放、`A` 不冲刺。
- 不按 `LB` 时：右摇杆仍瞄准（`PAD.ang` 世界角，原逻辑）、D-pad / 左摇杆移动照旧。
- `62-v491-freelook.js` `v491CamTick`：调 `pollGamepad()` 并消费 `PAD.camX / camY / camZoom`；展示模式（`X` 进入的 180°）中补调 `pollGamepad()`——**`Start / Back / B` 退出展示**（不弹暂停、不触发其它手柄动作）；`LB + 右摇杆` 仍可转 yaw（tilt 固定 180°）；其余手柄动作屏蔽。
- `34-qa-hooks.js` `padInfo()` 增 `camMod / camX / camY / camZoom` 字段（附加，不改旧字段）。
- `LB` 不进 `OPT.keys`（仍 9 动作）；无独立提示（沿用 HUD）；手柄不能进入展示（展示仍键鼠 `X` 进入）。

**E. 触屏右摇杆瞄准过 YAW 修正（`12-player.js`）**

`want = atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)`（与手柄 `PAD.ang` 同式；原实现漏了 yaw 变换，`yaw ≠ 0` 时触屏瞄准方向偏离；v492 smoke E1：yaw=30° 屏幕向右推 → `P.tang≈−30°`（旧实现 0））。**顺手修复的已知小缺陷**：仅触屏右半屏瞄准方向；不改触屏移动 / 冲刺 / 双指视角手势。

**测试与性能**

- 新 `v492/qa/v492-smoke.mjs` **15 条 15/15 PASS**（`v492/v492-smoke-r3.log`，`SUMMARY: pass=15 fail=0 total=15`）：A1 GL 结构（underMesh / boardRim / floor FrontSide / fog / base map）；B1 billboard 几何 y 跨度≈1（ring / fire / muzzle / boss）；B2 倾斜 70° + yaw30° 环 `|quat·camQuat|≈1` 且 `scale=(2rad,2rad,1)`；C1 `refreshView + rebuildFilters + buildFloorCells` 同步 `grnd` 增量 0；C2 `glFxOnExplode + glFxOnMuzzle + glFxUpdate` 一帧 → parts / rings / fires / muzzleActive 产生且 `grnd` 增量 0；C3 `grndVis` 增量 0 / `grnd()` +1；C4 gl1 vs gl0 初始与 +90 帧签名一致；D1 LB+右摇杆 yaw>30° tilt<20° 且 `aim=false`；D2 LB+D-pad 上 zoom 1.4→1.73；D3 LB+B 复位 0/33/1.4；D4 无 LB 右摇杆仍瞄准、相机不动；D5 展示中 Start 退出、`paused=false`；E1 触屏 yaw=30° → `P.tang≈−30°`；E2 2D RNG 增量 0；Z 无异常。截图：`v492/probe/shots/v492-gl-{default33,fx,tilt70,tilt85,showcase180}.png`、`v492-2d-default33.png`、`v492/qa/shots/v492-gl-tilt70-fx.png`、`v492-2d-default33.png`。不在 CI。
- 旧 `v491/qa/freelook-smoke.mjs` **68/68 PASS**（v49.2.0；`v492/freelook-v492.log`）。
- **全套回归 `v492/run-qa.mjs r1`（16 步 / 18 套件；日志 `v492/run-qa-r1.log`、`v492/logs-r1/`）：ALL PASS —— 16 步 / 18 套件 / 1,421 条全过，`allOk=true`**：verify-v491 ALL PASS（qa_daily **89/89**、qa_i18n **132/132**、ci-smoke **13/13**）；freelook **68/68**；**v492 15/15**；pad **98/98**；access **47/47**；boss3 **94/94**；elite **58/58**；armory2 **99/99**；integration **64/64**（1.3–1.5 Heat 0 逐字节 === v46.0.0 仍过）；extra **26/26**；qa_v48_daily2 **112/112**；qa_v48_modes **122/122**；test-pad481 **112/112**；test-ux481 **58/58**；qa_v49_evolve **88/88**；qa_v49_custom **126/126**（合计 89+132+13+68+15+98+47+94+58+99+64+26+112+122+112+58+88+126 = 1,421）；r1 无失败、无代码改动。适配：v49 harness 副本版本锚 `v49.1.1` → `v49.2.0`（12 个 `.mjs`，备份 `v492/qa-backup-v49.1.1/`）；`v491/release` 刷新为 v49.2.0；旧断言零改动。
- **性能（1 轮 60 s，`v49.2-final-a-r1`；`v46.1/perf/perf-spike.mjs`；日志 `v492/perf/perf-a.log`、`v492/perf/raw/v49.2-final-a-r1.{raw,summary}.json` + `.cpuprofile`；`docs/perf/PERF_SUMMARY_v49.2.0.md`）**：avgFps **235.5**、frames 14,151 / sampledMs 60,090.1、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 4.3 / 33.4 / 175.1 ms**、work mean **1.57**（p99 3.2 / max 176.1）、gap mean 2.66、calls 均 **85.1**（p50 75 / p95 171 / max 200）、tris 均 **10,487.3**（p50 9,584 / p95 22,314 / max 25,190）、longtasks **3**、longFrames>50ms 5、heap max **29.01 MB**（min 13.22）、pageErrors 0 / probeErrors 0 / ltErr null、loadMs 4,990、elapsed 67.74 s、wave 1–6 → 对比 v49.1.0 官方两轮 232.72 / 237.05 fps、p99.9 37.5 / 25.0、max 183.3 / 179.1、work mean 1.59 / 1.38、calls 均 82.9 / 73.5、tris 均 10,961 / 9,465、heap max 28.25 / 29.87、longtasks 6 / 2：**持平、无明显回归**（calls 均 +2.2 属同量级）；仅默认 tilt 33°、不移动相机（85° / 180° / 手柄相机未采样）；v49.1.1 未重采样。

**改哪里（v49.2.0 相对 v49.1.1 的增量）**：看板 rim / underMesh / 底面贴图 / base tile / fog → `38`（`v492BoardLayout` 在 `41`）；炮口焰 / 冲击环 / 火球 / BOSS 烟 / 点光光晕 → `49 / 47 / 43 / 51`（逐帧写入在 `50`）；视觉私有流 → `06`（`grndVis / rndV / rndiV`）+ 消费点 `02 / 22 / 49 / 50` + boot 开关 `63`（`v492BootCompat`）；手柄相机 → `08`（`PAD.camMod / camX / camY / camZoom`，`pollGamepad / padReset`）+ `62`（`v491CamTick` 消费与展示中 `pollGamepad`）+ `34`（`padInfo` 新字段）；触屏瞄准 yaw → `12`。

**bump 清单（v49.2.0 实例）**：`src/template.html` `<title>` → `TINCAN · 铁罐 v49.2.0`；`src/js/00-core.js` `VER` → `'v49.2.0'`；`src/manifest.json` `version` → `v49.2.0`、`scriptBytes` 1,197,679（模块数不变 64）；`node tools/build.mjs` 重建（`index.html` 1,199,241 B / `9B163F80…D8BB`；`snapshot.json` `scriptInnerBytes=1197679`、`modules=64`、`bytes=1199241`）；`tools/ci-smoke.mjs` 锚点（`EXPECTED_VERSION='v49.2.0'` / `EXPECTED_INDEX_SHA256=9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB` / `EXPECTED_INDEX_BYTES=1199241`）。**发布提交 `4d5a3ab` 已把根 `manifest.json`（`TINCAN 铁罐 v49.2.0`，1,406 B）/ `sw.js`（`CACHE='tincan-v49.2.0'`、`CORE` 含 `./index.v49.2.0.html`，1,063 B）/ `package.json`（`49.2.0`，448 B）切到 v49.2.0，并新增 `index.v49.2.0.html`（1,199,241 B / `9B163F80…D8BB`）与 `dist/TINCAN-v49.2.0.zip`（1,355,170 B / `89B3EFE8…FA65`，17 条目 / 3,606,872 B）；线上 `manifest.json` 200 / 1,406 B、`sw.js` 200 / 1,063 B、`package.json` 200 / 448 B。** 自 v49.1.1 起只发 GitHub；itch 同步暂停（v49.1.0 为 itch 最后同步版本，本次上线 itch 未动）。

**已知边界**：见 `docs/KNOWN_LIMITATIONS_v49.2.0.md` §一（GL 补齐只在 GL、2D 回退不变；billboard 仅 5 类；随机流与 v49.1.1 某局可能不同属修复；手柄相机仅 LB 修饰键、展示中仅 Start/Back/B 退出、无实体手柄实测；触屏仅 yaw 修正；继承 v49.1.1 R3 边界）。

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
5. **CI 只做「构建一致性 + 无头冒烟」**：T1–T5 与 `ci-smoke.mjs` 在 GitHub Actions 里跑；v48.1 起仓库内另有 `tools/qa/` 两套 QA（`npm run qa`，112 + 122 条），但仍是**本地验收**（需本机 Chrome/Edge + Node ≥ 22，未接入 CI）；功能 / 双语 / 手柄 / 性能 QA 的其余部分仍是仓库外本地脚本（路径写死本机），未进 CI——v49.0.0 的 `qa_v49_evolve.mjs`（88）与 `qa_v49_custom.mjs`（126）同样只在 `v49/qa-new/` 本地运行，**未收编进 `tools/qa/` 也不进 CI**；v49.1.0 的 `v491/qa/freelook-smoke.mjs`（49 项，A–M 组，49/49）只在 `v491/qa/` 本地运行，同样**不进 CI / 不进 `npm run qa`**；**v49.1.1 把它重写为 68 条（A–O 组，68/68），旧 49 条留档 `v491/qa/freelook-smoke-v49.1.0.mjs`**，仍只在 `v491/qa/` 本地运行；v49.2.0 的 `v492/qa/v492-smoke.mjs`（15 条，15/15）也在 `v492/qa/` 本地运行、不进 CI；`v491/qa/freelook-smoke.mjs` 对 v49.2.0 仍 68/68。
6. **`manifest.lines` / `manifest.bytes` 是展示字段**：构建和测试都不校验它们与磁盘文件一致（`snapshot.scriptInnerBytes` 由实时读取的模块字节算出）。改模块后请手动同步，避免模块地图漂移。
7. **PWA 的 `manifest.json` / `sw.js` 不参与构建**：`src/template.html` 里保留了对 `vendor/three.min.js`、`manifest.json`、`icons/` 的引用；Service Worker 注册仍在 `63-main-loop.js`（原 `55-main-loop.js` → v48 `58-main-loop.js` → v48.1 `60-main-loop.js` → v49 `62-main-loop.js` → v49.1 `63-main-loop.js`，仅改名）。发布时 `index.vX.Y.Z.html` 副本与 `dist/` 打包仍需按发布流程重新生成；v48.1.0 发布提交 `27e17d1` 已把根 `manifest.json` / `sw.js` 更新为 v48.1.0 / `tincan-v48.1.0`；**v49.1.0 已由发布提交 `decef21` 把根 `manifest.json`（`TINCAN 铁罐 v49.1.0`）/ `sw.js`（`CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`）/ `package.json.version`（`49.1.0`）切到 v49.1.0，并生成 `index.v49.1.0.html` 与 `dist/TINCAN-v49.1.0.zip`；线上 `sw.js` 200 / 1,063 B、`manifest.json` 200 / 1,174 B、`package.json` 200 / 448 B**；**v49.1.1 已由发布提交 `54d1e53` 切换为 `TINCAN 铁罐 v49.1.1` / `CACHE='tincan-v49.1.1'`（`CORE=['./index.html','./index.v49.1.1.html','./vendor/three.min.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png']`，1,063 B）/ `package.json` `49.1.1`（448 B）并生成 `index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）与 `dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023`）；线上 `sw.js` 200 / 1,063 B、`manifest.json` 200 / 1,156 B、`package.json` 200 / 448 B**；**自 v49.1.1 起只发 GitHub（Release / Pages / 文档），itch 同步暂停（v49.1.0 为 itch 最后同步版本，本次上线 itch 未动）**；**v49.2.0 已由发布提交 `4d5a3ab` 把根 `manifest.json`（`TINCAN 铁罐 v49.2.0`，1,406 B）/ `sw.js`（`CACHE='tincan-v49.2.0'`、`CORE=['./index.html','./index.v49.2.0.html','./vendor/three.min.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png']`，1,063 B）/ `package.json`（`49.2.0`，448 B）切到 v49.2.0，并生成 `index.v49.2.0.html`（1,199,241 B / `9B163F80…D8BB`）与 `dist/TINCAN-v49.2.0.zip`（1,355,170 B / `89B3EFE8…FA65`）；线上三者均 200（1,406 B / 1,063 B / 448 B）；v49.2.0 仍只发 GitHub，itch 停留 v49.1.0 未动**。
