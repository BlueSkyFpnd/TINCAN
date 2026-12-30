# ROLLBACK v48.0.0

> 若 v48.0.0 出现回归，可回退到 v47.2.0。v47.2.0 的入口（`index.v47.2.0.html`）、发布包（`dist/TINCAN-v47.2.0.zip`）与 GitHub Release `v47.2.0` 均保留。
> v47.2.0 的发布提交与核验记录见仓库 `docs/project/RELEASE_RECORD_v47.2.0.md` 与 `docs/ITCH_PAGE.md` §19（Release `v47.2.0` 已创建）；也可在本地 `git log --oneline` 找到标题为 `Release TINCAN v47.2.0 …` 的提交。
> v48.0.0 的发布提交哈希记录在 `docs/project/RELEASE_RECORD_v48.0.0.md`（不随 zip 分发）与 GitHub 提交历史；本版**内容基线提交**为 `57c5fc1`（bump v48.0.0 + `ci-smoke` 锚点；其前为 `161f628` 编号让位、`e5aed1e` daily2、`4e1b588` modes、`00b54ce` / `3d0e01b` 两次合并），发布提交在其之上（仅 PWA 清单 / `sw.js` / `index.v48.0.0.html` / 文档 / 打包，不再改 `src/` 与 `index.html`）。

## 1. 玩家侧

- 使用 `index.v47.2.0.html`（**989,736 字节**，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`），或下载 Release `v47.2.0` 的 `TINCAN-v47.2.0.zip`（**1,085,320 字节**，SHA-256 `A30FB61126A18361149FF7D7AE961157C4D71AEA653508A0A24F19BB76702898`）。
- 离线玩家直接解压 v47.2.0 包打开 `index.v47.2.0.html`（或包内 `index.html`）；itch 上 v47.2.0 的 HTML5 包为 `tincan-html5-v47.2.0.zip`（**1,030,981 字节**，SHA-256 `929A558D1EB1ED84926700895BDA137DF28015EAA04E5D3271493D181CB52BDD`），可回传该包；itch 离线包即 `dist/TINCAN-v47.2.0.zip`（同上 1,085,320 字节 / `A30FB611…802898`）。
- **PWA 缓存名变化注意点**：浏览器已安装 v48.0.0 PWA 的，回到 v47.2.0 页面（或旧入口）后刷新一两次完成 Service Worker 切换 —— **缓存名从 `tincan-v48.0.0` 回到 `tincan-v47.2.0`**（`sw.js` 的 `CORE` 回到 v47.2.0 入口列表 `./index.v47.2.0.html`），旧缓存 `tincan-v48.0.0` 在 activate 时被清除。若单次刷新后仍读到 v48.0.0 的 `index.html`（版本号仍显示 v48.0.0），再刷新一次，或在 DevTools → Application → Service Workers 里 Unregister 后重载。注意：v48.0.0 与 v47.2.0 的缓存名不同，二者不会互相复用；回退后再次升级到 v48.0.0 同理（`tincan-v47.2.0` → `tincan-v48.0.0`）。

## 2. 仓库 / Pages 回退

- **方式 A（推荐，可追溯）**：`git -C "C:\DSH Game\github-publish" revert --no-edit <v48.0.0 发布提交>`（哈希见 `docs/project/RELEASE_RECORD_v48.0.0.md`）后 `git push origin main`；或把以下文件恢复到 v47.2.0 发布提交（Release `v47.2.0` 的 target，或其后的文档记录提交 `34fd126`）再提交：
  - 必要：`index.html`、`index.v48.0.0.html`（删除或保持旧版内容）、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`、`README.md`、`README.en.md`。
  - 文档（可选，仅影响说明口径）：`docs/RELEASE_NOTES_v48.0.0.md`、`docs/CHANGELOG_v48.0.0.md`、`docs/KNOWN_LIMITATIONS_v48.0.0.md`、`docs/ROLLBACK_v48.0.0.md`、`docs/perf/PERF_SUMMARY_v48.0.0.md`、`docs/GAMEPLAY_zh.md`、`docs/ENGINEERING_zh.md`、`docs/ITCH_PAGE.md`、`docs/project/RELEASE_RECORD_v48.0.0.md`。
  - `index.v47.2.0.html` 与 `dist/TINCAN-v47.2.0.zip` **不得删除**；`index.v48.0.0.html`、`docs/*_v48.0.0.md`、`dist/` 中的 v48 包可保留作历史（v47.2.0 的 `index.html` 不引用它们，保留无害）。
  - 注意：`src/` 在 v48 已变为 59 模块（`55-v48-daily2.js` / `56-v48-modes.js` 为全文、`57-v48-themes.js` 占位、`55-main-loop.js` 改名 `58-main-loop.js`）。只回退 `index.html` 而不把 `src/` 一起退回 v47.2.0，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）；若要走「删文件」式回退请整体 `git revert` 或恢复到 v47.2.0 的树。
- **方式 B（硬回退）**：`git reset --hard <v47.2.0 发布提交> && git push --force-with-lease origin main`（会丢弃 v48 全部提交历史，谨慎；`34fd126` 等文档记录提交也会一并丢弃）。
- 推送后 Pages 约 40–90 秒重建（`index.html`、`manifest.json`、`sw.js`、`index.v47.2.0.html`）。
- `sw.js` 回到缓存名 `tincan-v47.2.0`、`CORE` 为 v47.2.0 入口列表（含 `./index.v47.2.0.html`）；旧客户端首次需刷新一次完成 SW 更新。
- 回退时 `tools/ci-smoke.mjs` 的锚点必须回到 v47.2.0（`EXPECTED_VERSION 'v47.2.0'` / `FB69B8D5…D157` / `989736`），否则 Actions smoke 会按设计 FAIL；`node tools/build.mjs --check` 与 `tools/build.test.mjs` 只有在 `index.html` 与 `src/`（`src/snapshot.json`、`src/manifest.json`、`00-core.js` 的 `VER`、`template.html` 的 `<title>`）**一起**回到 v47.2.0 时才会通过。
- 本地 `main` 在 v48 之前已 ahead（v48 开发期间）；发布提交后以远端为准，回退前先 `git fetch origin` 并核对 `git log --oneline origin/main -5`。

## 3. 存档

- **v47.2.0 读取 v48.0.0 的存档**：v47.2.0 读档只取自己认识的字段，**新增键 `tincan.daily2` / `tincan.weekly` / `tincan.rush` / `tincan.endless` 被忽略（不报错、不崩）**。回退后 v48 产生的每日 2.0 连续 / 周目标 / 周常 / 连战 / 无尽记录**不再显示但保留在本地**；再次升级到 v48.0.0 后恢复可见。
- **`tincan.daily` / `tincan.daily.hist` 结构未变**：v47.2.0 照常读取今日最佳 / 次数 / 7 日历史；但注意 v48 的**每日挑战带词缀**，同一日期的每日分数与体验在 v47.2.0 下不再一致（v47.2.0 的每日无词缀）；回退后今日的 `tincan.daily.best` 仍是同一记录，只是对手分数口径不同。
- **`tincan.meta.granted`**：新徽章 key（`streak:3/7/14`、`weekgoal:<YYYY-Www>`、`weekly:<wk>`、`rush:clear`）留在 `granted` 中，v47.2.0 忽略它们、**不重复发放**；徽章余额（`tincan.meta.badges` 等）照常可用。`tincan.meta` 的其他字段（已购军械库、Heat 解锁）未变。
- **`tincan.history`**：条目多出 `mode` 值 `weekly / endless / rush` 与可选 `replay:1`；v47.2.0 的战绩面板会把它们按普通模式显示（仅列文案差异），`run` 键不变。
- **`tincan.run`**：v48 的 `tincan.run` 增 `kind / mods / v48Reroll` 三个可选字段。v47.2.0 读 v48 的普通续玩档照常恢复（忽略未知字段，`kind` 缺省按普通处理）；**v48 的无尽续玩档**（`kind:'endless'`）在 v47.2.0 下会按普通局恢复（`mods / kind` 被忽略，`v48Reroll` 被忽略），可能表现为普通局继续；周常 / 连战不写 `tincan.run`，故无此问题。`tincan.run` 仍 `v:2`。
- **`tincan.opt` / `tincan.ach` / `tincan.asc` / `tincan.lang`**：未改格式，继续可用；成就仍 11 条，`ach.unlocked` 不受 v48 新徽章影响（v48 未新增成就）。
- **活动中的 Heat 局、事件、BOSS 变体、徽章台账**在 v47.2.0 中按既有行为继续（v47.2.0 本身已支持全部 v47 内容）；v48 的模式（周常 / 连战 / 无尽）、每日词缀、挑战码、每日 tab、模式面板在 v47.2.0 中不存在（自然消失）。
- 如需彻底清掉 v48 相关记录（可选）：无需专门清理；若希望重置每日 2.0 连续 / 周目标，可在 DevTools → Application → Local Storage 删除 `tincan.daily2`；周常 / 连战 / 无尽分别删 `tincan.weekly` / `tincan.rush` / `tincan.endless`。**不建议删 `tincan.meta`**（会丢徽章台账与已购物品）或 `tincan.daily`（会丢每日记录）。

## 4. Release / tag / itch

- v47.2.0 的 Release 与资产保持不动；v47.1.0 / v47.0.0 / v46.1.0 / v46.0.0 / v44.1.0 资产同样不动。
- 下线 v48.0.0 Release：`gh release delete v48.0.0 --yes`；tag：`git push origin :refs/tags/v48.0.0`（或删除对应 ref）。
- itch：把 HTML5 试玩包与离线包回传为 v47.2.0（`tincan-html5-v47.2.0.zip` 1,030,981 字节 / `929A558D…2BDD`；`TINCAN-v47.2.0.zip` 1,085,320 字节 / `A30FB611…802898`），页面描述回退到 v47.2.0 版（`v48/v472/launch/ITCH_DESCRIPTION_v5.html`）；Devlog 可不删，但需在页面注明已回退。
- v48.0.0 的 zip 字节数与 SHA-256、itch 新包、Devlog URL **待回填**（发布时记录在 GitHub Release `v48.0.0` 与 `docs/project/RELEASE_RECORD_v48.0.0.md`）；回退时以 v47.2.0 的上述固定值为准。

## 5. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：989736
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v47.2.0'
Select-String -Path "C:\DSH Game\github-publish\manifest.json" -Pattern '"name"|"version"'
# 期望：TINCAN 铁罐 v47.2.0 / v47.2.0
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v47.2.0 / FB69B8D5…D157 / 989736
Select-String -Path "C:\DSH Game\github-publish\src\manifest.json" -Pattern '"version"'
# 期望：v47.2.0（src 一并回退时）
```
