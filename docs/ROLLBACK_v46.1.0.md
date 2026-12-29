# ROLLBACK v46.1.0

> 若 v46.1.0 出现回归，可回退到 v46.0.0。v46.0.0 的入口（`index.v46.0.0.html`）、发布包（`dist/TINCAN-v46.0.0.zip`）与 GitHub Release `v46.0.0` 均保留。
> v46.0.0 对应的最后提交：`0ec5a80`（main）。

## 1. 玩家侧
- 使用 `index.v46.0.0.html`（831,718 字节，SHA-256 `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2`），或下载 Release v46.0.0 的 `TINCAN-v46.0.0.zip`（917,010 字节，SHA-256 `0E3A62A441CD42E535CE6C490759A2094DB389A545EDF326A8EF5E81B9D5B359`）。

## 2. 仓库/Pages 回退
- 方式 A（推荐，可追溯）：`git -C "C:\DSH Game\github-publish" revert --no-edit <v46.1发布提交>` 后 `git push origin main`（或把 `index.html`、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`、`README*.md` 恢复到 `0ec5a80` 再提交）。
- 方式 B（硬回退）：`git reset --hard 0ec5a80 && git push --force-with-lease origin main`（会丢弃 v46.1 提交历史，谨慎）。
- 推送后 Pages 约 40–90 秒重建；`sw.js` 回到缓存名 `tincan-v46.0.0`，旧客户端首次需刷新一次完成 SW 更新。

## 3. 存档
- v46.0.0 会忽略 v46.1 新增的 `tincan.daily.hist` 与 `tincan.run.S.usedRevive`（不读取、不报错）；其余键格式未变。
- 如需清除 v46.1 新数据：`localStorage.removeItem('tincan.daily.hist')`；`tincan.run` 中的 `usedRevive` 字段可留在旧档里无害。

## 4. Release / tag
- v46.0.0 Release 与资产保持不动。
- 下线 v46.1.0 Release：`gh release delete v46.1.0 --yes`；tag：`git push origin :refs/tags/v46.1.0` 或删除对应 ref。

## 5. 回退后核验
```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2
```
