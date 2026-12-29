# TINCAN v47.0.0 发布记录

- 生成日期：2026-12-30
- 状态：**已发布（2026-12-30）**
- 基线：v46.1.0（`index.html` 846,193B `F0C5FD1A…B2FE`；线上 main = `577f2cbf58493c5ece3485cb6406834708d12950`）
  - v46.1.0 入口 SHA-256：`F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`

## 发布物

| 项 | 路径 | 字节 | SHA-256 |
|---|---|---:|---|
| 入口（根） | `index.html` | 935,186 | `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE` |
| 版本入口 | `index.v47.0.0.html` | 935,186 | `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE` |
| 发布包 | `dist/TINCAN-v47.0.0.zip` | `1006478` | `DEB20B0FA9094B34A7D3B5C7B4E833C984391D91C15D2D7F93526845EC4A3244` |
| itch HTML5 包 | `tincan-html5-v47.0.0.zip`（`github-publish` 之外的构建产物：`v47/launch/itch-html5-build-v47/`） | 975395 | `CDAB49059938D4FD8F6930B09645359C450929EC56FFE3F0C91AB007734B4911` |

- `index.html` 为单文件、离线可玩、无新增外部资源；`<title>TINCAN · 铁罐 v47.0.0</title>`，`const VER='v47.0.0'`。
- `manifest.json`：name `TINCAN 铁罐 v47.0.0`；`sw.js`：缓存名 `tincan-v47.0.0`，CORE 含 `./index.v47.0.0.html`；`tools/ci-smoke.mjs`：`EXPECTED_VERSION='v47.0.0'`、`EXPECTED_INDEX_SHA256=77F1F78F…E6FE`、`EXPECTED_INDEX_BYTES=935186`。
- 保留的旧版本：`index.v46.1.0.html`（846,193B / `F0C5FD1A…B2FE`）、`index.v46.0.0.html`、`index.v44.1.0.html` 与 `dist/TINCAN-v46.1.0.zip`（930,036B / `F26A541F…0BDF`）、`dist/TINCAN-v46.0.0.zip`、`dist/TINCAN-v44.1.0.zip`；Release v46.1.0 / v46.0.0 / v44.1.0 保持不动。

## 版本构成

1. **BOSS 线**（`v47/candidates/boss`，设计 `v47/design/V47_THEME_BOSSES_EVENTS.md` Part A，Batch 0+1+2）：公共脚手架（`BOSS_BY_THEME` / `e.variant` / `BOSS_IRON` / `bossZones` ≤6 入档 / `bossEmit` 弹幕闸门 / 变体 HUD·横幅·规则行 / `EN_V47B`）+ **熔炉·熔渣暴君**（第 10、60、110… 波：9 发扇面、炉口喷发地面区、P2 环形与扇面交替）与 **废墟·残垣炮垒**（第 20、70、120… 波：正面重甲 ×0.65 / 背面 ×1.25、绕后打核心、重炮线 P1 2 条 / P2 3 条、落石地面区、`keepRange` 走位）；其余 3 主题仍回退现行巨像（`e.variant=-1`，数值 / RNG 与 v46.1.0 逐位一致）。开发自测 `test-boss.mjs` 56/56 PASS。
2. **事件线**（`v47/candidates/events`，设计 Part B，P0-a+b+c）：确定性排期 `evtHash / evtWave / evtTypeFor`（纯哈希、不耗 `grnd`；第 7 波起每 5 波一次、10 的倍数不触发）；`S.evt` 内嵌 between（`evtOnEnterBetween()` 单入口、`evtResolve()` 单结算）；**补给箱**（抢修 +2 HP / 满血改 +100 分；整备强化下一波移速 +12%、射速 +10%、无敌 +0.4s，仅生效一波；拆解换分 +200）；**祭坛（简化版）**（血祭 `maxhp−1`、下限 2 禁用；财祭扣 `clamp(floor(score×0.12),150,500)`、分不足禁用；离开；血 / 财均给额外 1 次常规五选一，独立随机流）；`evtOfferType` 把未实装的精英悬赏确定性降级为 cache / shrine；`S.bounty / S.bonusPicks` 仅存档管道预留。开发自测 `test-events.mjs` 90/90 PASS。
3. **元进度线**（`v47/candidates/meta`，设计 `v47/design/V47_META_PROGRESSION.md` Part A 全量 + Part B MVP）：**Heat 1–10**（解锁 = 任意基础难度非每日局击败第 30 波要塞 BOSS、旧战绩 `wave≥31` 回溯；`tincan.asc`；累计词缀 H1–H10；每日固定 Heat 0；Heat≥1 最高分写 `tincan.asc.best[h]`、`tincan.best` 语义不变；战绩 `heat` 字段 / `困难 · H7` 展示；HEAT 选择器与锁定态「未解锁」）；**钢铁徽章**（表 B-1 全部一次性来源 + 每日首局 +5）；**军械库**并入成就面板 tab（成就 / 军械库），MVP 5 件：涂装·锈金 10、涂装·极光 10、玻璃大炮 20、车体·炉心 25（余温：每波开始生命为 1 时回 1 点）、磁轨加速 30（合计 95 徽章），不锁现有 69 部件 / 18 升级线 / 10 配色；`tincan.meta`；新成就 2 个（`asc_first` 初燃、`asc_melt` 熔毁行者，成就 9→11）。开发自测 `test-meta.mjs` 199/199 PASS。
4. **Lead 合并**（`v47/merge/`）：`boss` + `events` → `git merge-file` 0 冲突（894,155B，ci-smoke 13/13）；再合 `meta` → 4 处冲突由 `v47/merge/resolve.mjs` 解决（`killEnemy` boss 分支并集、`saveRun()` S 字段并集、`restoreRun()` key 表并集、`window.__v46` 之后两段插入块并存）；合并后检查 `nextWave()` 顺序与 `makeEnemy(q.type,p.x,p.y,q.affix)` 透传；版本 bump `<title>` 与 `VER` → v47.0.0。
5. **合并后修补 R-01**：`v47BDiffIdx()` 由反推 `diffNow().bossCharge` 改为 `clamp(OPT.diff | 0, 0, 2)`（按基础难度分档），修复 Heat H6/H10 下普通档变体预警下限 0.85s → 0.70s 的误降；release 935,130B `C4993EB3…` → 935,186B `77F1F78F…`。
6. **未做全量模块化**（轻量 E 约定）；新文案为独立字典 `EN_V47B` / `EN_V47E` / `V47_TXT` + `EN_V47`（`V46_ACH` 仅追加 2 个新成就）。

## Lead 独立回归

命令：

```powershell
node "C:\DSH Game\v47\eng\verify-v47.mjs" "C:\DSH Game\v47\release\index.html"
```

| 验证 | 结果 |
|---|---|
| `verify-v47.mjs`（对最终 release `77F1F78F…`） | **ALL PASS** |
| qa_daily（adapter：版本 v47.0.0、成就 11） | **87/87 PASS**，55.8s |
| qa_i18n（adapter：版本 v47.0.0、Achievements n/11、A12 允许 `['未解锁']`） | **132/132 PASS**，56.9s |
| ci-smoke（v47.0.0 常量，本地） | **PASS=13 WARN=0 FAIL=0**，8.7s，exit 0 |
| 特性 QA · boss（适配：仅改副本 DIR 路径） | **56/56 PASS** |
| 特性 QA · meta（适配 5 处：版本、v47 块、S8、wave30 基线） | **199/199 PASS** |
| 特性 QA · events（适配 3 处：A1/H6 版本、E4 诊断） | **89/90**（唯一 FAIL = E4 夹具 `tincan.pins` 跨页残留的假阳性，非产品缺陷） |
| 联合回归 `v47/qa-run/qa_v47_integration.mjs`（patched） | **64/64 PASS** |
| 特性 / 集成合计 | **408/409** |
| 性能 60s live（2560×1600 GL，RTX 4060 Laptop，`demo=1&wave=1…`，seed 43；`v47/perf/raw/v47-release-patch-r1.summary.json`） | avgFps **236.16**、p99.9 **33.4ms**、max **175ms**（单帧回调外停顿，work 1.5ms）、pageErrors **0**，跑到第 7 波（含 w7 事件波）；v46.1 基线 236.08 / 37.5ms / 200.2ms |
| between 单帧（集成 QA） | 事件面板最大 **4.1ms**、BOSS 整备 **3.6ms**（目标 ≤70ms） |
| Heat10 / Heat0 纯逻辑 | **×1.16**（< 1.8） |
| 冒烟 | `?auto=1&gl=1&wave=1&seed=43`、`?gl=0`、wave10（forge）、wave20（ruins）、heat10 各 10s 静置：0 page error / console error / unhandled rejection，rAF ≈122–124/500ms |

说明：

- events E4 夹具问题：Phase D 留下 `tincan.pins` 在 `fresh()` 清 localStorage 后被旧页 rAF 写回 → leave 页 setup 抽到锁定卡 `spread`，与其它页 P 不同 → 480 帧击杀顺序不同（blood=gold）；独立无 pin 复现与注入 `S.pins=['spread']` 反证均已做，playout 行为无缺陷。合并 QA 中该用例仍标 FAIL。
- 双语 QA 首跑 2 项失败均为旧断言（版本 token、成就数 9→11、新增 `未解锁` 文案），已在 QA 副本更新期望后 132/132（非产品回归）。
- R-01 由集成 QA 3.5c 暴露（pre-patch 63/64），Lead 修补（`77F1F78F`）后 patched 复测 64/64。

## 变更文件清单（发布包 / 仓库）

- 入口与 PWA（Lead 同步）：`index.html`、`index.v47.0.0.html`、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`。
- 发布包：`dist/TINCAN-v47.0.0.zip`（zip 内 docs / README / 入口 / manifest / sw / LICENSE / icons / vendor 与仓库对应文件逐字节一致，由 Lead 的构建脚本自校验）。
- 文档（本次）：`docs/RELEASE_NOTES_v47.0.0.md`、`docs/CHANGELOG_v47.0.0.md`、`docs/KNOWN_LIMITATIONS_v47.0.0.md`、`docs/ROLLBACK_v47.0.0.md`、`docs/project/RELEASE_RECORD_v47.0.0.md`、`docs/GAMEPLAY_zh.md`（追加 v47 章节）、`docs/ITCH_PAGE.md`（追加 v47.0.0 上线记录）、`README.md`、`README.en.md`；另有其他线产出的 `docs/perf/PERF_SUMMARY_v47.0.0.md`（性能复测摘要，与本文数据一致）。
- 上线材料（`v47/launch/`）：`DEVLOG_v47.0.0.md`、`ITCH_DESCRIPTION_v3.html`、`build-itch-description-v3.mjs`（以及 Lead 构建的 HTML5 包 `tincan-html5-v47.0.0.zip` / 离线包 `TINCAN-v47.0.0.zip`）。
- 未改动：`v47/design/*`、v46.1 的旧 QA 资产、`v47/candidates/*`（候选原件保留）。

## 发布步骤（用户已批准发布 v47.0.0；由 Lead 执行）

1. `github-publish` 覆盖入口与 PWA 文件（`index.html`、`index.v47.0.0.html`、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`、README、docs、`dist/TINCAN-v47.0.0.zip`）→ `git add` / `commit` / `push origin main`。
2. 等 GitHub Actions `smoke` 成功、Pages `built@<commit>`；核验线上 `index.html` 哈希 / 字节 / `sw.js` 缓存名 / `manifest.json` name。
3. 线上真实浏览器冒烟（`?auto=1&gl=1&wave=1&seed=43&lang=en`）：mode=play、ver=v47.0.0、Page 无异常。
4. `gh release create v47.0.0 dist/TINCAN-v47.0.0.zip --notes-file github-publish/docs/RELEASE_NOTES_v47.0.0.md`（draft=false / prerelease=false），核对资产 digest。
5. itch：上传 `tincan-html5-v47.0.0.zip`（HTML5 试玩，勾选 browser play）与 `TINCAN-v47.0.0.zip`（离线下载），更新页面描述（`ITCH_DESCRIPTION_v3.html`）并发布 Devlog（`DEVLOG_v47.0.0.md`）。
6. 把线上核验结果补记在本文件末尾 `<!-- LEAD-APPEND-VERIFY -->
### 发布后核验（2026-12-30，Lead）
- **发布提交**：848e20ea460b247e646287b35cc0e850904d61b（标题 Release TINCAN v47.0.0: themed bosses + between-wave events + Ascension & Armory；父提交 1a5ecbb）。推送经 Clash 代理 127.0.0.1:7890（第一次推送因 GitHub 凭证刷新超时失败，重试成功）。
- **GitHub Actions smoke**：run 52631931530 → **success**（head 848e20）。
- **GitHub Pages**：uilt@a848e20；线上 https://blueskyfpnd.github.io/TINCAN/index.html 返回 200，**935,186 字节**，SHA-256 77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE（与本地一致）；线上 index.v47.0.0.html 200；manifest.json 含 47.0.0；sw.js 缓存名 	incan-v47.0.0、CORE 含 ./index.v47.0.0.html。
- **线上真实浏览器冒烟**（47/shared/live-check-v47.mjs，https://blueskyfpnd.github.io/TINCAN/?auto=1&gl=1&wave=1&seed=43&lang=en）：mode=play、wave=1、er=v47.0.0、lang=en、	itle=TINCAN v47.0.0、docLang=en、enderGL=true、sw=true、exceptions=[]、consoleErrors=[]；截图 47/shared/live-v47-en.png（822,379 B）。
- **GitHub Release**：<https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v47.0.0>（tag 47.0.0，target 848e20ea460b247e646287b35cc0e850904d61b，draft=false，prerelease=false）；asset TINCAN-v47.0.0.zip：**1,006,478 字节**，digest sha256:deb20b0fa9094b34a7d3b5c7b4e833c984391d91c15d2d7f93526845ec4a3244（与本地一致）。
- **仓库描述**已更新为 v47.0.0 口径。
- **itch**（https://cest.itch.io/tincan，账号 Aurora）：上传 	incan-html5-v47.0.0.zip（953kb Success，勾选「该文件将在浏览器中运行」）与 TINCAN-v47.0.0.zip（983kb Success，Executable for Windows/Linux/macOS，未勾 browser-play）；删除旧 TINCAN-v46.1.0.zip 与 	incan-html5-v46.1.0.zip；刷新编辑页确认标记持久正确。公开页 200（约 44.9 KB）：含 html_embed_widget、描述 New in v47.0.0、TINCAN-v47.0.0.zip 下载区（982 kB，Win/Linux/macOS 图标）、Install instructions 已更新为 v47.0.0。页内实测：点 Run game → 加载出 v47 标题界面（可见 HEAT「未解锁」chip、继续·第1波、开始战斗、每日挑战、改装车间/设置/成就/战绩）→ 确认嵌入包为 v47.0.0。
- **itch 描述 v3**：通过 Redactor HTML 源模式粘贴 47/launch/ITCH_DESCRIPTION_v3.html（16,784 字符）；安装说明更新为 v47.0.0 口径。
- **itch Devlog**：已发布 <https://cest.itch.io/tincan/devlog/1935039/tincan-v4700-is-out-two-themed-bosses-between-wave-events-and-ascension>（Post type General Update or Announcement，标题 TINCAN v47.0.0 is out — two themed bosses, between-wave events, and Ascension，cover cover-1200x630.png，评论开启，Published）；匿名 curl 200，<title> 含标题，正文含 Slag Tyrant/Ruin Bastion/Iron Badges/First Flame。itch 无 sticky 选项，未置顶。
- **回退锚点**：v46.1.0 的最后提交 577f2cb（见 docs/ROLLBACK_v47.0.0.md）；旧入口 index.v46.1.0.html、dist/TINCAN-v46.1.0.zip、Release v46.1.0 均保留。` 之后，（已填实际值：1006478 / DEB20B0FA9094B34A7D3B5C7B4E833C984391D91C15D2D7F93526845EC4A3244。）

## 已知残余

见 `docs/KNOWN_LIMITATIONS_v47.0.0.md`：精英悬赏（P1）未实装、精工三选一（P2）未做、其余 3 主题 BOSS 仍回退巨像、军械库仅 5 件（二期 6 件未做）、TTK 平衡未校准、移动端 / 低端机未测、60s perf 未覆盖 w10 BOSS 逐帧、events E4 夹具说明、英文未经母语审校、继承 v46.1.0 的残余（`docs/KNOWN_LIMITATIONS_v46.1.0.md`）。

## 发布后核验（待 Lead 补记）

<!-- LEAD-APPEND-VERIFY -->
### 发布后核验（2026-12-30，Lead）
- **发布提交**：848e20ea460b247e646287b35cc0e850904d61b（标题 Release TINCAN v47.0.0: themed bosses + between-wave events + Ascension & Armory；父提交 1a5ecbb）。推送经 Clash 代理 127.0.0.1:7890（第一次推送因 GitHub 凭证刷新超时失败，重试成功）。
- **GitHub Actions smoke**：run 52631931530 → **success**（head 848e20）。
- **GitHub Pages**：uilt@a848e20；线上 https://blueskyfpnd.github.io/TINCAN/index.html 返回 200，**935,186 字节**，SHA-256 77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE（与本地一致）；线上 index.v47.0.0.html 200；manifest.json 含 47.0.0；sw.js 缓存名 	incan-v47.0.0、CORE 含 ./index.v47.0.0.html。
- **线上真实浏览器冒烟**（47/shared/live-check-v47.mjs，https://blueskyfpnd.github.io/TINCAN/?auto=1&gl=1&wave=1&seed=43&lang=en）：mode=play、wave=1、er=v47.0.0、lang=en、	itle=TINCAN v47.0.0、docLang=en、enderGL=true、sw=true、exceptions=[]、consoleErrors=[]；截图 47/shared/live-v47-en.png（822,379 B）。
- **GitHub Release**：<https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v47.0.0>（tag 47.0.0，target 848e20ea460b247e646287b35cc0e850904d61b，draft=false，prerelease=false）；asset TINCAN-v47.0.0.zip：**1,006,478 字节**，digest sha256:deb20b0fa9094b34a7d3b5c7b4e833c984391d91c15d2d7f93526845ec4a3244（与本地一致）。
- **仓库描述**已更新为 v47.0.0 口径。
- **itch**（https://cest.itch.io/tincan，账号 Aurora）：上传 	incan-html5-v47.0.0.zip（953kb Success，勾选「该文件将在浏览器中运行」）与 TINCAN-v47.0.0.zip（983kb Success，Executable for Windows/Linux/macOS，未勾 browser-play）；删除旧 TINCAN-v46.1.0.zip 与 	incan-html5-v46.1.0.zip；刷新编辑页确认标记持久正确。公开页 200（约 44.9 KB）：含 html_embed_widget、描述 New in v47.0.0、TINCAN-v47.0.0.zip 下载区（982 kB，Win/Linux/macOS 图标）、Install instructions 已更新为 v47.0.0。页内实测：点 Run game → 加载出 v47 标题界面（可见 HEAT「未解锁」chip、继续·第1波、开始战斗、每日挑战、改装车间/设置/成就/战绩）→ 确认嵌入包为 v47.0.0。
- **itch 描述 v3**：通过 Redactor HTML 源模式粘贴 47/launch/ITCH_DESCRIPTION_v3.html（16,784 字符）；安装说明更新为 v47.0.0 口径。
- **itch Devlog**：已发布 <https://cest.itch.io/tincan/devlog/1935039/tincan-v4700-is-out-two-themed-bosses-between-wave-events-and-ascension>（Post type General Update or Announcement，标题 TINCAN v47.0.0 is out — two themed bosses, between-wave events, and Ascension，cover cover-1200x630.png，评论开启，Published）；匿名 curl 200，<title> 含标题，正文含 Slag Tyrant/Ruin Bastion/Iron Badges/First Flame。itch 无 sticky 选项，未置顶。
- **回退锚点**：v46.1.0 的最后提交 577f2cb（见 docs/ROLLBACK_v47.0.0.md）；旧入口 index.v46.1.0.html、dist/TINCAN-v46.1.0.zip、Release v46.1.0 均保留。
