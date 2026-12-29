# TINCAN v46.0.0 正式发布记录

- 发布日期：2026-12-30（Asia/Shanghai）
- 状态：**RELEASED**
- 在线试玩：https://blueskyfpnd.github.io/TINCAN/
- 仓库：https://github.com/BlueSkyFpnd/TINCAN
- GitHub Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v46.0.0

## 最终发布物

| 项 | 路径 | 字节 | SHA-256 |
|---|---|---:|---|
| 正式入口（根） | `index.html` | 831,718 | `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2` |
| 版本入口 | `index.v46.0.0.html` | 831,718 | `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2` |
| 正式发布包 | `dist/TINCAN-v46.0.0.zip` | 917,010 | `0E3A62A441CD42E535CE6C490759A2094DB389A545EDF326A8EF5E81B9D5B359` |
| 发布包条目数 | 17 entries | — | 见下 |

发布包条目：`index.html`、`index.v46.0.0.html`、`manifest.json`、`sw.js`、`LICENSE`、`README.md`、`README.en.md`、`docs/GAMEPLAY_zh.md`、`docs/CHANGELOG_v46.0.0.md`、`docs/KNOWN_LIMITATIONS_v46.0.0.md`、`docs/RELEASE_NOTES_v46.0.0.md`、`docs/ROLLBACK_v46.0.0.md`、`docs/perf/PERF_REPORT_v46.md`、`icons/icon-192.png`、`icons/icon-512.png`、`vendor/THREE-LICENSE.txt`、`vendor/three.min.js`。

保留的上一版资产（只读，不随 v46 改动）：`index.v44.1.0.html` = 790,615 字节 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`；`dist/TINCAN-v44.1.0.zip` = 541,510 字节 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`。

## 版本构成

1. **线路 A（v46 玩法/记录层）**：每日挑战（`tincan.daily`，本地日期种子、固定普通难度/第 1 波、不污染 `tincan.best`/`tincan.run`）、9 个成就（`tincan.ach`，解锁提示 + 面板）、战绩（`tincan.history`，最近 10 局）；`VER='v46.0.0'`。输入候选 `v46/A/index.html`：811,541 字节 `6C256F15C604FEBDFBB0153946A787237AA3AAEBCA919F1BE05B425AA96FAC26`，自测 68/68 PASS。
2. **线路 B（中英双语）**：提取 413 处中文、去重 383 条（364 条可译文案全部翻译）；`txt/cn/cnFit` 入口统一 `tr()`；设置新增 Language/语言（`tincan.lang`，默认中文，`?lang=en|zh` 仅本次覆盖）；修复 6 项英文版面问题。双语 QA 132/132 PASS。输入成品 `v46/release/index.html`（B 完成后 831,438 字节 `1806547F…3305ED`）。
3. **Lead 集成 + 性能 P0**：在 B 成品上合入一行性能修复——`glEnsureTextures()` 的 `floorSig` 改用 `'wave'+S.wave` 取代 `gridH`（碎砖不再触发整帧内整图重烘焙与 O(n²) 装饰重排）。合入后：双语 QA 复跑 **132/132 PASS**；60s live 复测 **avgFps 228.36、p99.9 41.7ms、max 383.3ms、pageErrors=0**（修复前 clean 3 轮 avgFps 183.6–206.8、p99.9 141.7–237.5ms、play 暂停 50–62 次共 6.65–11.85s）。AO 残留 A/B：515 像素差≥3/255、最大 9/255。最终 `release/index.html` = 831,718 字节 `F09DF158…428BD2`。
4. **线路 C（工程/发布/性能）**：`tools/ci-smoke.mjs` + `.github/workflows/smoke.yml`（windows-latest，Node 22）；GitHub Release `v44.1.0`（资产 541,510B，digest 与本地一致）；性能根因报告 `docs/perf/PERF_REPORT_v46.md`。
5. **Lead 发布物**：更新 `manifest.json`（v46.0.0、`start_url=./index.html`）与 `sw.js`（缓存 `tincan-v46.0.0`、CORE 含 index.html 与 index.v46.0.0.html）；README / README.en / GAMEPLAY_zh / CHANGELOG / RELEASE_NOTES / KNOWN_LIMITATIONS / ROLLBACK / ITCH_PAGE / docs/screenshots / docs/perf；组装 `dist/TINCAN-v46.0.0.zip`；更新 `tools/ci-smoke.mjs` 锚点为 v46.0.0。

## 发布前验证（本轮实际执行）

| 验证 | 结果 |
|---|---|
| 线路 A `v46/A/qa.mjs`（Lead 复跑） | 68/68 PASS，30.4s，exit 0 |
| 线路 B `v46/i18n/qa_i18n.mjs`（Lead 复跑） | 132/132 PASS，57.7s → 合入 perf 后复跑仍 132/132 PASS（57.0s） |
| 普通模式回归（`?auto=1&gl=1&wave=1&seed=43`，中/英/默认） | 进入 play、零异常；RNG/数值序列与 v44.1.0 逐字节一致 |
| 性能复测（合入后 60s live，`relcheck`） | frames 13,728；avgFps 228.36；p99.9 41.7ms；max 383.3ms；pageErrors=0；剩余长帧主要为换波整备重建（约 260–383ms ×5） |
| `tools/ci-smoke.mjs`（v46 常量，本地 `C:\DSH Game\github-publish`） | **PASS=13 WARN=0 FAIL=0 → PASS**，exit 0，8.9s；索引哈希/大小/标题/v46/无异常/play/wave1/RENDER_GL=true/rAF 121 帧·501.7ms 均 PASS |
| 发布包 | 17 entries；entry 名使用正斜杠；与仓库对应文件逐字节一致 |
| 发布包解压核验 | 见下方「打包后核验」小节 |

## 打包后核验

- `dist/TINCAN-v46.0.0.zip` 917,010 字节，SHA-256 `0E3A62A441CD42E535CE6C490759A2094DB389A545EDF326A8EF5E81B9D5B359`；解压后 `index.v46.0.0.html` / `index.html` 的 SHA-256 = `F09DF158…428BD2`。
- GitHub Release `v46.0.0` 资产 `TINCAN-v46.0.0.zip` 上传后，`gh release view --json assets` 的 digest 应与上面的 SHA-256 一致（本文件在推送后由 Release 校验补记，若不一致以 Release 页面为准）。

## 已知残余（如实）
见 `docs/KNOWN_LIMITATIONS_v46.0.0.md`：换波整备阶段主题重建约 260–383ms；每日挑战为本地记录（无排行榜/跨日覆写/刷新重开/可跳波）；英文未经母语审校；英文 toast 切换语言瞬间保留旧语言；继承 v44.1.0 的 FX WARN 与未闭合的 36run/长局项；`window.__v46` 测试钩子保留。

## 发布后核验（2026-12-30 00:11 CST）

- 推送提交：`ec28a54`（Release TINCAN v46.0.0: daily challenge, achievements, records, bilingual UI, perf P0, CI），`main` 本地/远端一致。
- **GitHub Actions**：`smoke` 运行 https://github.com/BlueSkyFpnd/TINCAN/actions/runs/52560421978 → **success**；日志：`PASS index.html sha256 matches release anchor — v46.0.0`、`PASS index.html size — 831718`、`PASS S.mode reaches play — 2491ms`、`PASS title contains v46.0.0`、`PASS no page exceptions/console errors`、`PASS WebGL renderer active — GL=true`、`summary: PASS=13 WARN=0 FAIL=0 -> PASS`（runner 的 rAF 3 帧/768.5ms 通过；本机为 121 帧/501.7ms）。
- **GitHub Pages**：构建状态 `built@ec28a54`；`https://blueskyfpnd.github.io/TINCAN/index.html` 返回 200、831,718 字节、SHA-256 `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2`（与本地一致）；线上 `sw.js` 含 `const CACHE = 'tincan-v46.0.0'`；线上 `manifest.json` name 为 `TINCAN · 铁罐 v46.0.0`。
- **线上真实浏览器冒烟**（headless Chrome 159，`https://blueskyfpnd.github.io/TINCAN/?auto=1&gl=1&wave=1&seed=43&lang=en`）：`mode=play`、`wave=1`、`ver=v46.0.0`、`lang=en`、`docLang=en`、`renderGL=true`、Service Worker controller=true、exceptions=0、consoleErrors=0；截图 `v46/shared/live-v46-en.png`。
- **GitHub Release v46.0.0**：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v46.0.0 （draft=false、prerelease=false，targetCommitish=ec28a54）；资产 `TINCAN-v46.0.0.zip` size=917,010、state=uploaded、digest `sha256:0e3a62a441cd42e535ce6c490759a2094db389a545edf326a8ef5e81b9d5b359`（与本地 zip 一致）。
- 仓库描述已更新为 v46.0.0 简介；v44.1.0 的 Release 与资产未动。
