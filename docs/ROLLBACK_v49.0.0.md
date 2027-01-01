# ROLLBACK v49.0.0

> 注：v49.0.0 内容/玩法包候选**未单独发布**，其全部内容已包含在 v49.1.0 中；本页记录的候选指纹（1,163,215 B / 92A62861…3605 / 63 模块）对应 v49.0.0 候选时点，不再等于当前 HEAD；v49.1.0 的最终说明、验证与发布记录以 v49.1.0 系列文档为准。

> 若 v49.0.0 出现回归，可回退到 v48.1.0。v48.1.0 的入口（`index.v48.1.0.html`）、发布包（`dist/TINCAN-v48.1.0.zip`）与 GitHub Release `v48.1.0` 均保留。
> v48.1.0 的发布提交为 `27e17d1`（`27e17d18798b34025449b295c8a84bae8c2e3a3b`），记录在 `docs/project/RELEASE_RECORD_v48.1.0.md` 与 `docs/ITCH_PAGE.md` §21；也可在 `git log --oneline` 找 `Release TINCAN v48.1.0 …`。
> v49.0.0 当前为**发布候选（local-ready）**：候选内容基线 `f160f03`（未 push）；**发布提交哈希待回填**（发布提交只动根 `manifest.json` / `sw.js` / `package.json` / `index.v49.0.0.html` / `dist/TINCAN-v49.0.0.zip` / `docs/project/RELEASE_RECORD_v49.0.0.md`，不改 `src/` 与 `index.html`）。提交链：`f051594`（v48.1.0 收尾）→ `fadf2b5`（v49 D0）→ `a5a0303` → `19b0e0f`（evolve）→ `9c73dd3`（custom）→ `b3f6d04`（merge evolve）→ `a97e0d2`（merge custom）→ `1dbb11e` → `f160f03`（bump v49.0.0 + ci-smoke 锚点）→ 发布提交（待回填）。

## 1. 玩家侧

- 使用 `index.v48.1.0.html`（**1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`），或下载 Release `v48.1.0` 的 `TINCAN-v48.1.0.zip`（**1,215,716 字节**，SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`）。
- 离线玩家解压 v48.1.0 包打开 `index.html`（或 `index.v48.1.0.html`）；itch 上 v48.1.0 的 HTML5 包为 `tincan-html5-v48.1.0.zip`（**1,143,697 字节**，SHA-256 `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`），可回传该包；itch 离线包即 `dist/TINCAN-v48.1.0.zip`（同上）。
- **PWA 缓存名变化注意点**：浏览器已装 v49.0.0 PWA 的，回到 v48.1.0 页面（或旧入口）后刷新一两次完成 Service Worker 切换——**缓存名从 `tincan-v49.0.0` 回到 `tincan-v48.1.0`**（`sw.js` 的 `CORE` 回到 v48.1.0 入口列表 `./index.v48.1.0.html`），旧缓存 `tincan-v49.0.0` 在 activate 时被清除。若单次刷新后版本号仍显示 v49.0.0，再刷新一次，或在 DevTools → Application → Service Workers 里 Unregister 后重载。两个缓存名不同、不会互相复用；回退后再升级到 v49.0.0 同理。
- **候选阶段注意**：当前仓库根 `manifest.json` / `sw.js` 仍是 v48.1.0（发布提交前），所以候选期没有 `tincan-v49.0.0` 缓存；若 v49.0.0 发布后再回退，按上面的缓存名切换说明操作。

## 2. 仓库 / Pages 回退

- **方式 A（推荐，可追溯）**：`git -C "C:\DSH Game\github-publish" revert --no-edit <v49.0.0 发布提交>`（**待回填**）后 `git push origin main`；或把以下文件恢复到 v48.1.0 发布提交（`27e17d1`）或其后的文档回填提交 `47bd2e3` / `f051594` 再提交：
  - 必要：`index.html`、`manifest.json`、`sw.js`、`package.json`、`tools/ci-smoke.mjs`、`src/`（整棵，含 `src/js/`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`）、`README.md`、`README.en.md`。
  - 删除 / 归档：`index.v49.0.0.html`（可保留作历史，v48.1.0 的 `index.html` 不引用它）、`dist/TINCAN-v49.0.0.zip`（可保留）、`docs/*_v49.0.0.md`（可保留，仅影响说明口径）。
  - 文档（可选）：`docs/RELEASE_NOTES_v49.0.0.md`、`docs/CHANGELOG_v49.0.0.md`、`docs/KNOWN_LIMITATIONS_v49.0.0.md`、`docs/ROLLBACK_v49.0.0.md`、`docs/perf/PERF_SUMMARY_v49.0.0.md`、`docs/GAMEPLAY_zh.md`、`docs/ENGINEERING_zh.md`、`docs/ITCH_PAGE.md`、`docs/project/RELEASE_RECORD_v49.0.0.md`。
  - **`index.v48.1.0.html` 与 `dist/TINCAN-v48.1.0.zip` 不得删除**；更早版本入口 / 包（`index.v48.0.0.html` 等）保留不动。
  - **`src/` 必须整体回退**：v49.0.0 的 `src/` 是 **63 模块**——`60-v49-evolve.js`（147 行 / 8,132 B）、`61-v49-custom.js`（421 行 / 17,898 B）为全文实现，原 `60-main-loop.js` 已改名为 **`62-main-loop.js`**（111 行 / 4,193 B，内容不变）；v48.1.0 是 **61 模块**（`57-v481-gamepad` / `58-v481-share` / `59-v48-themes` 占位 / `60-main-loop`，无 60/61 v49 模块）。只回退 `index.html` 而不把 `src/` 一起退回，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）；若走「删文件」式回退请整体 `git revert` 或恢复到 v48.1.0 的树。
  - host 改动也随之消退：`07`（`evos: []`）、`08`（`clickOver` custom 条件）、`17`（`v49EvoCheck`）、`18`（`reset` 清 `S.evos`）、`19`（`evos` 存取）、`27`（`v49EvoHeader`）、`31` / `35`（custom 条件）、`55`（浮层 / 路由 / 文案）、`56`（custom 分支）、`57`（over 焦点 custom）、`58`（`v481RunSummary` custom）全部回到 v48.1.0 版本。
- **方式 B（硬回退）**：`git reset --hard f051594 && git push --force-with-lease origin main`（会丢弃 v49 全部提交历史，谨慎；`fadf2b5`…`f160f03` 及 v49 文档提交也会一并丢弃）。
- 推送后 Pages 约 40–90 秒重建（`index.html`、`manifest.json`、`sw.js`、`index.v48.1.0.html`）。
- **CI 锚点必须一起回退**：`tools/ci-smoke.mjs` 在候选 `f160f03` 已改为 `EXPECTED_VERSION='v49.0.0'` / `EXPECTED_INDEX_SHA256=92A62861…3605` / `EXPECTED_INDEX_BYTES=1163215`；回退到 v48.1.0 时须回到 `v48.1.0` / `4D47D53E…44EE` / `1128095`，否则 Actions smoke 会按设计 FAIL。`node tools/build.mjs --check` 与 `tools/build.test.mjs` 只有在 `index.html` 与 `src/`（`snapshot.json`、`src/manifest.json`、`00-core.js` 的 `VER`、`template.html` 的 `<title>`）**一起**回到 v48.1.0 时才会通过。
- 回退前先 `git fetch origin` 并核对 `git log --oneline origin/main -12`：确认远端 `main` 是否已含 v49.0.0 发布提交（**待回填**）及随后的文档回填提交。

## 3. 存档

- **v48.1.0 读取 v49.0.0 的存档**：v48.1.0 读档只取自己认识的字段——**新增键 `tincan.custom`（`{v:1, best:{[code]:{score,wave,ts}}, recent:[…≤8]}`）被忽略（不报错、不崩、无副作用）**；`tincan.run.S.evos` 被 v48.1.0 的 `restoreRun()` 字段循环忽略（旧版不认识该字段，不报错）；回退后进化与自定义挑战在 v48.1.0 中不存在（自然消失）。
- **v49.0.0 未改其它存档**：`tincan.opt / ach / meta / asc / daily / daily.hist / daily2 / weekly / rush / endless / history / lang / guide` 结构与 v48.1.0 完全一致；`tincan.run` 仍 `v:2`（只多一个可选 `S.evos`）；custom 局本来就不写 `tincan.run` / `tincan.history` / `tincan.best`；本码最佳只在 `tincan.custom` 里。
- **回退后**：每日 / 周常 / 连战 / 无尽记录、连续 / 周目标、徽章台账照旧由 v48.1.0 读取；`tincan.custom` 留在 localStorage 中（v48.1.0 不会碰它）；再次升级到 v49.0.0 时本码最佳仍在（若键未被清理）。
- **不建议删** `tincan.meta`（会丢徽章台账与已购物品）、`tincan.daily`（会丢每日记录）或 `tincan.custom`（会丢本码最佳）；如需彻底回到 v48.1.0 的「干净」状态，可只删 `tincan.custom`（无副作用）。

## 4. Release / tag / itch

- v48.1.0 的 Release 与资产保持不动；v49.0.0 若已发布，下线：`gh release delete v49.0.0 --yes`；tag：`git push origin :refs/tags/v49.0.0`（或删除对应 ref）。
- itch：把 HTML5 试玩包与离线包回传为 v48.1.0（`tincan-html5-v48.1.0.zip` 1,143,697 字节 / `FB0F4479…DEDAD0`；`TINCAN-v48.1.0.zip` 1,215,716 字节 / `5D177FB5…508C`），页面描述回退到 v48.1.0 版 v7（`v481/launch/ITCH_DESCRIPTION_v7.html`，30,875 字符）；Devlog 可不删，但需在页面注明已回退。
- v49.0.0 的发布数据（**待回填**，发布后写在这里与 `docs/project/RELEASE_RECORD_v49.0.0.md` / `docs/ITCH_PAGE.md` §22）：发布提交、`dist/TINCAN-v49.0.0.zip` 字节 / SHA-256、`tincan-html5-v49.0.0.zip` 字节 / SHA-256、页面描述 v8 字符数、Devlog id / URL、Release digest。回退时以 v48.1.0 的固定值（上文）为准。

## 5. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：1128095
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v48.1.0'
Select-String -Path "C:\DSH Game\github-publish\manifest.json" -Pattern '"name"|"version"'
# 期望：TINCAN 铁罐 v48.1.0 / 48.1.0
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v48.1.0 / 4D47D53E…44EE / 1128095
Select-String -Path "C:\DSH Game\github-publish\src\manifest.json" -Pattern '"version"'
# 期望：v48.1.0（src 一并回退时）；模块数应为 61（node tools/build.mjs --list）
```

- 若只回退 `index.html` / `manifest.json` / `sw.js` / `index.v48.1.0.html` 而保留 `src/`（63 模块）与 `tools/ci-smoke.mjs`（v49.0.0 锚点），`build.mjs --check` 与 `build.test.mjs` 会按设计 FAIL——这是构建一致性的保护，不是运行故障；线上页面（`index.html`）本身可用。
- `docs/project/RELEASE_RECORD_v49.0.0.md` 发布后才存在（**待回填**）；`git revert` 的目标即该发布提交，`git reset --hard` 目标为 v48.1.0 收尾提交 `f051594`。
