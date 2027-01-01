# ROLLBACK v48.1.0

> 若 v48.1.0 出现回归，可回退到 v48.0.0。v48.0.0 的入口（`index.v48.0.0.html`）、发布包（`dist/TINCAN-v48.0.0.zip`）与 GitHub Release `v48.0.0` 均保留。
> v48.0.0 的发布提交与核验记录见仓库 `docs/project/RELEASE_RECORD_v48.0.0.md` 与 `docs/ITCH_PAGE.md` §20（Release `v48.0.0` 已创建，发布提交 `6a5d02e`）；也可在本地 `git log --oneline` 找到标题为 `Release TINCAN v48.0.0 …` 的提交。
> v48.1.0 的发布提交为 **`27e17d1`**（`27e17d18798b34025449b295c8a84bae8c2e3a3b`，`Release TINCAN v48.1.0: …`），记录在 `docs/project/RELEASE_RECORD_v48.1.0.md` 与 GitHub 提交历史；其前为内容提交 `4a56df1`（docs）/ `3b0dd52`（成绩卡 chip 焦点）/ `947ea3b`（bump）/ 三次合并（`8af0f18` / `9b61d4c` / `a16dc62`）/ tools 线（`3b4cfcc` / `961c2a1` / `b7edfcb`）/ pad 线 `b7f8efb` / ux 线 `69fba5b` / 编号让位 `4932e83`；基线 `5720e72` = v48.0.0。发布提交只动 PWA 清单 / `sw.js` / `package.json` / `index.v48.1.0.html` / `dist/TINCAN-v48.1.0.zip`，未改 `src/` 与 `index.html`。

## 1. 玩家侧

- 使用 `index.v48.0.0.html`（**1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`），或下载 Release `v48.0.0` 的 `TINCAN-v48.0.0.zip`（**1,167,399 字节**，SHA-256 `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`）。
- 离线玩家直接解压 v48.0.0 包打开 `index.v48.0.0.html`（或包内 `index.html`）；itch 上 v48.0.0 的 HTML5 包为 `tincan-html5-v48.0.0.zip`（**1,099,796 字节**，SHA-256 `CE0D4991A8962CC4071499A1DB9FF9D9A95B5AC4B610D99E819543433B70DA7E`），可回传该包；itch 离线包即 `dist/TINCAN-v48.0.0.zip`（同上 1,167,399 字节 / `8D9C3F30…5BE2E98D`）。
- **PWA 缓存名变化注意点**：浏览器已安装 v48.1.0 PWA 的，回到 v48.0.0 页面（或旧入口）后刷新一两次完成 Service Worker 切换——**缓存名从 `tincan-v48.1.0` 回到 `tincan-v48.0.0`**（`sw.js` 的 `CORE` 回到 v48.0.0 入口列表 `./index.v48.0.0.html`），旧缓存 `tincan-v48.1.0` 在 activate 时被清除。若单次刷新后仍读到 v48.1.0 的 `index.html`（版本号仍显示 v48.1.0），再刷新一次，或在 DevTools → Application → Service Workers 里 Unregister 后重载。注意：v48.1.0 与 v48.0.0 的缓存名不同，二者不会互相复用；回退后再次升级到 v48.1.0 同理（`tincan-v48.0.0` → `tincan-v48.1.0`）。
- **发布状态**：v48.1.0 已发布（2027-01-01；GitHub Release `v48.1.0`、Pages、itch 两包 / 描述 v7 / Devlog 1950436）。本节标题「本版尚未发布时」为候选期留档说明，不再适用。

## 2. 仓库 / Pages 回退

- **方式 A（推荐，可追溯）**：`git -C "C:\DSH Game\github-publish" revert --no-edit <v48.1.0 发布提交>`（即 `27e17d1`，见 `docs/project/RELEASE_RECORD_v48.1.0.md`）后 `git push origin main`；或把以下文件恢复到 v48.0.0 发布提交（`6a5d02e`）或其后的文档回填提交 `5720e72` 再提交：
  - 必要：`index.html`、`index.v48.1.0.html`（删除或保持旧版内容）、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`、`README.md`、`README.en.md`。
  - 文档（可选，仅影响说明口径）：`docs/RELEASE_NOTES_v48.1.0.md`、`docs/CHANGELOG_v48.1.0.md`、`docs/KNOWN_LIMITATIONS_v48.1.0.md`、`docs/ROLLBACK_v48.1.0.md`、`docs/perf/PERF_SUMMARY_v48.1.0.md`、`docs/GAMEPLAY_zh.md`、`docs/ENGINEERING_zh.md`、`docs/ITCH_PAGE.md`、`docs/project/RELEASE_RECORD_v48.1.0.md`；以及 tools 线对旧文档的 105 周修正（`docs/CHANGELOG_v48.0.0.md`、`docs/GAMEPLAY_zh.md`、`docs/KNOWN_LIMITATIONS_v48.0.0.md`、`docs/RELEASE_NOTES_v48.0.0.md` 中的对应行，属事实修正，可保留）。
  - `index.v48.0.0.html` 与 `dist/TINCAN-v48.0.0.zip` **不得删除**；`index.v48.1.0.html`、`docs/*_v48.1.0.md`、`dist/` 中的 v48.1 包可保留作历史（v48.0.0 的 `index.html` 不引用它们，保留无害）。
  - 注意：`src/` 在 v48.1 已变为 61 模块（`57-v481-gamepad.js` / `58-v481-share.js` 为全文、`59-v48-themes.js` 占位、`60-main-loop.js` 为主循环；原 `57-v48-themes.js` / `58-main-loop.js` 已改名）。只回退 `index.html` 而不把 `src/` 一起退回 v48.0.0，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）；若要走「删文件」式回退请整体 `git revert` 或恢复到 v48.0.0 的树。
  - `tools/qa/`、`package.json`、`CONTRIBUTING.md` 与本版文档属工程收口，可保留（不影响 v48.0.0 `index.html`）；若要完全回到 v48.0.0 的树则一并 revert。
- **方式 B（硬回退）**：`git reset --hard 5720e72 && git push --force-with-lease origin main`（会丢弃 v48.1 全部提交历史，谨慎；`4932e83`…`3b0dd52` 及文档提交也会一并丢弃）。
- 推送后 Pages 约 40–90 秒重建（`index.html`、`manifest.json`、`sw.js`、`index.v48.0.0.html`）。
- `sw.js` 回到缓存名 `tincan-v48.0.0`、`CORE` 为 v48.0.0 入口列表（含 `./index.v48.0.0.html`）；旧客户端首次需刷新一次完成 SW 更新。
- 回退时 `tools/ci-smoke.mjs` 的锚点必须回到 v48.0.0（`EXPECTED_VERSION 'v48.0.0'` / `5B3E3754…C9486` / `1076294`），否则 Actions smoke 会按设计 FAIL；`node tools/build.mjs --check` 与 `tools/build.test.mjs` 只有在 `index.html` 与 `src/`（`src/snapshot.json`、`src/manifest.json`、`00-core.js` 的 `VER`、`template.html` 的 `<title>`）**一起**回到 v48.0.0 时才会通过。
- 回退前先 `git fetch origin` 并核对 `git log --oneline origin/main -8`：远端 `main` 已含发布提交 `27e17d1` 及随后的文档回填提交。

## 3. 存档

- **v48.0.0 读取 v48.1.0 的存档**：v48.0.0 读档只取自己认识的字段，**新增键 `tincan.guide`（`{v:1, modesTip:1}`）被忽略（不报错、不崩、无副作用）**。回退后 v48.1 的引导标记不再生效；再次升级到 v48.1.0 后若 `tincan.guide.modesTip` 仍在，不再提示（如需重看引导：DevTools → Application → Local Storage 删除 `tincan.guide` 再刷新）。
- **v48.1.0 未改任何其它存档**：`tincan.run / opt / ach / meta / asc / daily / daily.hist / daily2 / weekly / rush / endless / history / lang` 的结构与 v48.0.0 完全一致；成绩卡**不写存档**、不改 `S.mode` / 分数；手柄焦点不写存档（只改原本的设置值，如 `OPT.zoom` / `OPT.yaw` / `OPT.bgm` 等经 `optSet` / `saveOpt` 照旧落盘到 `tincan.opt`）。
- **回退后**：v48 的周常 / 连战 / 无尽记录、每日 2.0 连续 / 周目标等照旧由 v48.0.0 读取（v48.0.0 本身已支持）；v48.1 的「成绩卡 / 手柄菜单焦点 / 解锁进度 / 首用引导」在 v48.0.0 中不存在（自然消失）。无需清理任何 localStorage 键。
- **不建议删** `tincan.meta`（会丢徽章台账与已购物品）或 `tincan.daily`（会丢每日记录）。

## 4. Release / tag / itch

- v48.0.0 的 Release 与资产保持不动；v48.1.0 若已发布，下线：`gh release delete v48.1.0 --yes`；tag：`git push origin :refs/tags/v48.1.0`（或删除对应 ref）。
- itch：把 HTML5 试玩包与离线包回传为 v48.0.0（`tincan-html5-v48.0.0.zip` 1,099,796 字节 / `CE0D4991…DA7E`；`TINCAN-v48.0.0.zip` 1,167,399 字节 / `8D9C3F30…5BE2E98D`），页面描述回退到 v48.0.0 版（`v48/v480/launch/ITCH_DESCRIPTION_v6.html`，27,912 字符）；Devlog 可不删，但需在页面注明已回退。
- v48.1.0 的发布数据已记录：`dist/TINCAN-v48.1.0.zip` 1,215,716 B / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`；itch `tincan-html5-v48.1.0.zip` 1,143,697 B / `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0` 与 `TINCAN-v48.1.0.zip`（同上 dist）；描述 v7（30,875 字符）；Devlog 1950436 `https://cest.itch.io/tincan/devlog/1950436/tincan-v4810-is-out-full-gamepad-menus-shareable-score-cards-and-unlock-progress`（见 GitHub Release `v48.1.0` 与 `docs/project/RELEASE_RECORD_v48.1.0.md`）；回退时以 v48.0.0 的上述固定值为准。

## 5. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：1076294
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v48.0.0'
Select-String -Path "C:\DSH Game\github-publish\manifest.json" -Pattern '"name"|"version"'
# 期望：TINCAN 铁罐 v48.0.0 / v48.0.0
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v48.0.0 / 5B3E3754…C9486 / 1076294
Select-String -Path "C:\DSH Game\github-publish\src\manifest.json" -Pattern '"version"'
# 期望：v48.0.0（src 一并回退时）
```

- 若只回退 `index.html` / `manifest.json` / `sw.js` / `index.v48.1.0.html` 而保留 `src/` 与 `tools/ci-smoke.mjs`（v48.1.0），`build.mjs --check` 与 `build.test.mjs` 会按设计 FAIL——这是构建一致性的保护，不是运行故障；线上页面（`index.html`）本身可用。
- `docs/project/RELEASE_RECORD_v48.1.0.md` 已写入发布提交 `27e17d1` 与资产 digest；`git revert` 的目标提交即 `27e17d18798b34025449b295c8a84bae8c2e3a3b`（或按其步骤手工回退文件）。
