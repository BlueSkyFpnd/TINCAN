# ROLLBACK v46.0.0

> 如果 v46.0.0 出现回归，可按以下任一方式回退到 v44.1.0。v44.1.0 的入口、发布包与 Release 资产都保留。

## 1. 玩家侧（离线/本地）
- 直接使用保留的旧入口 `index.v44.1.0.html`（790,615 字节，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`）。
- 或下载旧发布包 `dist/TINCAN-v44.1.0.zip`（541,510 字节，SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`；GitHub Release v44.1.0 同资产）。

## 2. 仓库/Pages 回退
- 本地发布目录 `github-publish` 提交历史保留 v44.1.0 的最后提交 `0d62772`（docs: add MIT license）。
- 方式 A（git revert，可追溯）：
  ```powershell
  git -C "C:\DSH Game\github-publish" revert --no-edit <v46发布提交>
  # 或恢复旧入口/sw/manifest：
  git -C "C:\DSH Game\github-publish" checkout 0d62772 -- index.html manifest.json sw.js
  git -C "C:\DSH Game\github-publish" commit -m "rollback: restore v44.1.0 web entry"
  git -C "C:\DSH Game\github-publish" push origin main
  ```
- 方式 B（直接切回旧提交再推）：
  ```powershell
  git -C "C:\DSH Game\github-publish" reset --hard 0d62772
  git -C "C:\DSH Game\github-publish" push --force-with-lease origin main
  ```
  注意：reset/force 会丢弃 v46 之后的提交历史；优先用方式 A。
- 推送后 GitHub Pages 约 40–90 秒完成重建；`sw.js` 恢复为 `tincan-v44.1.0` 缓存名，Service Worker 更新后旧客户端会重新缓存 v44.1.0（首次可能需要再刷新一次）。

## 3. 存档与数据
- v44.1.0 不读取 v46 新键（`tincan.daily / tincan.ach / tincan.history / tincan.lang`），会忽略它们；旧键 `tincan.opt / tincan.run / tincan.pins / tincan.best` 的格式 v46 未改动，降级后仍可用（v46 期间写入的 `tincan.run` 结构与 v44 兼容）。
- 如需彻底清除 v46 新数据，可在浏览器控制台执行：
  ```js
  ['tincan.daily','tincan.ach','tincan.history','tincan.lang'].forEach(k => localStorage.removeItem(k));
  ```

## 4. GitHub Release / tag
- `v44.1.0` Release 与资产保持不变（https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v44.1.0）。
- 如需下线 v46.0.0 Release：`gh release delete v46.0.0 --yes`（tag 另需 `git push origin :refs/tags/v46.0.0` 或 `gh api -X DELETE repos/BlueSkyFpnd/TINCAN/git/refs/tags/v46.0.0`）。

## 5. 回退后核验
```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望 v44.1.0：90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F
curl.exe -s -L https://blueskyfpnd.github.io/TINCAN/index.html | Select-Object -First 1
# 期望页面标题含 v44.1.0（或服务端返回的 index.html 哈希与上面一致）
```
