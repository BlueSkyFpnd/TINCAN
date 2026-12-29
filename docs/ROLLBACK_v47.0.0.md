# ROLLBACK v47.0.0

> 若 v47.0.0 出现回归，可回退到 v46.1.0。v46.1.0 的入口（`index.v46.1.0.html`）、发布包（`dist/TINCAN-v46.1.0.zip`）与 GitHub Release `v46.1.0` 均保留。
> v46.1.0 对应的最后提交：`577f2cbf58493c5ece3485cb6406834708d12950`（main，Release TINCAN v46.1.0: daily hardening + P1/P2 performance）。
> v47.0.0 的发布提交哈希记录在仓库 `docs/project/RELEASE_RECORD_v47.0.0.md`（不随 zip 分发）与 GitHub 提交历史中；也可在本地用 `git log --oneline -n 5` 找到标题为 `Release TINCAN v47.0.0 …` 的提交。

## 1. 玩家侧

- 使用 `index.v46.1.0.html`（846,193 字节，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`），或下载 Release v46.1.0 的 `TINCAN-v46.1.0.zip`（930,036 字节，SHA-256 `F26A541FDEA6BB7354442F25C99F36A42F3173347C649F735E6E402ADE680BDF`）。
- 离线玩家直接解压 v46.1.0 包打开 `index.v46.1.0.html`；浏览器已安装 v47.0.0 PWA 的，回到 v46.1.0 页面（或旧入口）后刷新一两次完成 Service Worker 切换（缓存名从 `tincan-v47.0.0` 回到 `tincan-v46.1.0`）。

## 2. 仓库 / Pages 回退

- **方式 A（推荐，可追溯）**：`git -C "C:\DSH Game\github-publish" revert --no-edit <v47.0.0发布提交>`（提交哈希见 RELEASE_RECORD_v47.0.0.md）后 `git push origin main`；或把以下文件恢复到 `577f2cb` 再提交：
  - 必要：`index.html`、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`、`README.md`、`README.en.md`。
  - 文档（可选，仅影响说明口径）：`docs/GAMEPLAY_zh.md`、`docs/ITCH_PAGE.md`。
  - `index.v47.0.0.html`、`docs/*_v47.0.0.md`、`dist/` 中的 v47 包可保留作历史（v46.1.0 的 `index.html` 不引用它们，保留无害）；`index.v46.1.0.html` 与 `dist/TINCAN-v46.1.0.zip` 不得删除。
- **方式 B（硬回退）**：`git reset --hard 577f2cbf58493c5ece3485cb6406834708d12950 && git push --force-with-lease origin main`（会丢弃 v47 提交历史，谨慎）。
- 推送后 Pages 约 40–90 秒重建；`sw.js` 回到缓存名 `tincan-v46.1.0`（CORE 为 v46.1.0 入口列表），旧客户端首次需刷新一次完成 SW 更新。
- 回退时 `tools/ci-smoke.mjs` 的锚点必须回到 v46.1.0（`v46.1.0` / `F0C5FD1A…B2FE` / 846193），否则 Actions smoke 会按设计 FAIL。

## 3. 存档

- v46.1.0 会忽略 v47 新增的两个键 `tincan.asc` 与 `tincan.meta`（不读取、不报错、保留在 localStorage 中无害）；`tincan.best` 语义两版一致，不受影响。
- `tincan.run` / `tincan.run.S` 中 v47 追加的可选字段（`runSeed`、`evt`、`pickMode`、`buff`、`bounty`、`bonusPicks`、`heat` 与顶层 `bossZones`）被 v46.1.0 忽略；正在进行的 Heat 局回退后按基础难度继续（Heat 词缀消失），事件 / 整备强化不生效，活动中的地面区不再显示。
- 若 `tincan.opt` 的车间选择指向 v47 新内容：`hull` = 炉心（索引 8）→ v46.1.0 按标准车体兜底；新配色（索引 10/11）→ `% PAL.length` 兜底为已有配色；未拥有的新升级卡 id（`glass` / `rail`）在恢复或抽到时被过滤（少一张卡、不崩）。以上为设计兜底路径，实测回退无错。
- 如需彻底清掉 v47 进度（可选）：`localStorage.removeItem('tincan.asc'); localStorage.removeItem('tincan.meta')`；若车间选择异常，清 `tincan.opt` 里的车体 / 配色选择或整体重选。Heat 各档最高分在 `tincan.asc.best[h]`，回退期间不会被读取，再次升级到 v47 后仍在。

## 4. Release / tag / itch

- v46.1.0 的 Release 与资产保持不动；v46.0.0 / v44.1.0 资产同样不动。
- 下线 v47.0.0 Release：`gh release delete v47.0.0 --yes`；tag：`git push origin :refs/tags/v47.0.0`（或删除对应 ref）。
- itch：把 HTML5 试玩包与离线包回传为 v46.1.0（`tincan-html5-v46.1.0.zip` / `TINCAN-v46.1.0.zip`），页面描述回退到 v46.1.0 版（`v47/launch/ITCH_DESCRIPTION_v2.html`）；Devlog 可不删，但需在页面注明已回退。

## 5. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：846193
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v46.1.0'
```
