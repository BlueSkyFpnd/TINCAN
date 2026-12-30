# ROLLBACK v47.1.0

> 若 v47.1.0 出现回归，可回退到 v47.0.0。v47.0.0 的入口（`index.v47.0.0.html`）、发布包（`dist/TINCAN-v47.0.0.zip`）与 GitHub Release `v47.0.0` 均保留。
> v47.0.0 的发布提交与核验记录见仓库 `docs/project/RELEASE_RECORD_v47.0.0.md` 与 `docs/ITCH_PAGE.md` §17（Release `v47.0.0` 的 target 为 `a848e20`，Pages built@`a848e20`）；也可在本地用 `git log --oneline` 找到标题为 `Release TINCAN v47.0.0 …` 的提交。
> v47.1.0 的发布提交哈希记录在 `docs/project/RELEASE_RECORD_v47.1.0.md`（不随 zip 分发）与 GitHub 提交历史；本版**内容基线提交**为 `3e11594`（bump + TTK 调参），发布提交在其之上（仅 PWA 清单 / `sw.js` / `index.v47.1.0.html` / 文档 / 打包，不再改 `src/` 与 `index.html`）。

## 1. 玩家侧

- 使用 `index.v47.0.0.html`（**935,186 字节**，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`），或下载 Release `v47.0.0` 的 `TINCAN-v47.0.0.zip`（**1,006,478 字节**，SHA-256 `DEB20B0FA9094B34A7D3B5C7B4E833C984391D91C15D2D7F93526845EC4A3244`）。
- 离线玩家直接解压 v47.0.0 包打开 `index.v47.0.0.html`（或包内 `index.html`）；itch 上旧 HTML5 包为 `tincan-html5-v47.0.0.zip`（**975,395 字节**，SHA-256 `CDAB49059938D4FD8F6930B09645359C450929EC56FFE3F0C91AB007734B4911`），可回传该包。
- 浏览器已安装 v47.1.0 PWA 的：回到 v47.0.0 页面（或旧入口）后刷新一两次完成 Service Worker 切换——**缓存名从 `tincan-v47.1.0` 回到 `tincan-v47.0.0`**（`sw.js` 的 `CORE` 回到 v47.0.0 入口列表），旧缓存 `tincan-v47.1.0` 在 activate 时被清除。若单次刷新后仍读到 v47.1.0 的 `index.html`，再刷新一次或在 DevTools → Application → Service Workers 里 Unregister 后重载。

## 2. 仓库 / Pages 回退

- **方式 A（推荐，可追溯）**：`git -C "C:\DSH Game\github-publish" revert --no-edit <v47.1.0 发布提交>`（哈希见 `docs/project/RELEASE_RECORD_v47.1.0.md`）后 `git push origin main`；或把以下文件恢复到 v47.0.0 发布提交（`a848e20`，或 Release `v47.0.0` tag）再提交：
  - 必要：`index.html`、`index.v47.1.0.html`（删除或保持旧版内容）、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`、`README.md`、`README.en.md`。
  - 文档（可选，仅影响说明口径）：`docs/RELEASE_NOTES_v47.1.0.md`、`docs/CHANGELOG_v47.1.0.md`、`docs/KNOWN_LIMITATIONS_v47.1.0.md`、`docs/ROLLBACK_v47.1.0.md`、`docs/perf/PERF_SUMMARY_v47.1.0.md`、`docs/GAMEPLAY_zh.md`、`docs/ITCH_PAGE.md`、`docs/project/RELEASE_RECORD_v47.1.0.md`。
  - `index.v47.0.0.html` 与 `dist/TINCAN-v47.0.0.zip` **不得删除**；`index.v47.1.0.html`、`docs/*_v47.1.0.md`、`dist/` 中的 v47.1 包可保留作历史（v47.0.0 的 `index.html` 不引用它们，保留无害）。
- **方式 B（硬回退）**：`git reset --hard a848e20 && git push --force-with-lease origin main`（会丢弃 v47.1 提交历史，谨慎）。
- 推送后 Pages 约 40–90 秒重建（`index.html`、`manifest.json`、`sw.js`、`index.v47.0.0.html`）。
- `sw.js` 回到缓存名 `tincan-v47.0.0`、`CORE` 为 v47.0.0 入口列表；旧客户端首次需刷新一次完成 SW 更新。
- 回退时 `tools/ci-smoke.mjs` 的锚点必须回到 v47.0.0（`EXPECTED_VERSION 'v47.0.0'` / `77F1F78F…E6FE` / `935186`），否则 Actions smoke 会按设计 FAIL；`node tools/build.mjs --check` 与 `tools/build.test.mjs` 只有在 `index.html` 与 `src/`（`src/snapshot.json`、`src/manifest.json`、`00-core.js` 的 `VER`、`template.html` 的 `<title>`）**一起**回到 v47.0.0 时才会通过——若只回退 `index.html` 不换 `src/`，`--check` 会失败（这是构建一致性的设计行为）。

## 3. 存档

- **v47.0.0 会忽略 v47.1 新增的实体标记与活动悬赏**：`e.elite` 被当作普通重装（HP / 得分不再减半），`S.bounty` 在 v47.0.0 无消费逻辑（不结算、不发放奖励、不报错）；`S.bonusPicks` 同理；`tincan.run` 仍 `v:2`，无新增存储键。
- **v47.0.0 读 v47.1 的车间选择**：`tincan.opt` 若指向 v47.1 新底盘（`hull_shade` 索引 9 / `hull_prism` 索引 10）或新附件（`gadget_twin` 索引 11）/ 新装甲（`armor_ember` 索引 8），v47.0.0 的部件表里没有这些索引，走既有越界 / 未拥有兜底（回落到标准车体或已有部件，不崩）；未知升级卡 id（`scav` / `phase`）在恢复或抽到时被过滤（少一张卡、不崩，属预期）。
- **v47.0.0 读 v47.1 的 `tincan.meta.owned`**：新 6 件 id 被忽略、保留在 localStorage 中无害；徽章余额与已购 MVP 5 件照常读取。再次升级到 v47.1.0 后已购物品与余额仍在（未被旧版写坏）。
- 活动中的 Heat 局、事件、BOSS 变体、`tincan.asc`、`tincan.meta` 在 v47.0.0 中按既有行为继续（v47.0.0 本身已支持 Heat / 事件 / 2 个变体 / 5 件 MVP）。
- 如需彻底清掉 v47.1 进度（可选）：无需专门清理；若车间选择异常，重新在车间选一次车体 / 附件 / 装甲或整体重选即可。不建议删 `tincan.meta`（会丢徽章台账与已购物品）。

## 4. Release / tag / itch

- v47.0.0 的 Release 与资产保持不动；v46.1.0 / v46.0.0 / v44.1.0 资产同样不动。
- 下线 v47.1.0 Release：`gh release delete v47.1.0 --yes`；tag：`git push origin :refs/tags/v47.1.0`（或删除对应 ref）。
- itch：把 HTML5 试玩包与离线包回传为 v47.0.0（`tincan-html5-v47.0.0.zip` 975,395 字节 / `CDAB4905…4911`；`TINCAN-v47.0.0.zip` 1,006,478 字节 / `DEB20B0F…A3244`），页面描述回退到 v47.0.0 版（`v47/launch/ITCH_DESCRIPTION_v3.html`）；Devlog 可不删，但需在页面注明已回退。
- v47.1.0 的 zip 字节数与 SHA-256 见 GitHub Release `v47.1.0` 与 `docs/project/RELEASE_RECORD_v47.1.0.md`（发布时构建并记录）；回退时以 v47.0.0 的上述固定值为准。

## 5. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：935186
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v47.0.0'
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v47.0.0 / 77F1F78F…E6FE / 935186
```
