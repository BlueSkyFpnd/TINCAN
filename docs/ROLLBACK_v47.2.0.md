# ROLLBACK v47.2.0

> 若 v47.2.0 出现回归，可回退到 v47.1.0。v47.1.0 的入口（`index.v47.1.0.html`）、发布包（`dist/TINCAN-v47.1.0.zip`）与 GitHub Release `v47.1.0` 均保留。
> v47.1.0 的发布提交与核验记录见仓库 `docs/project/RELEASE_RECORD_v47.1.0.md` 与 `docs/ITCH_PAGE.md` §18（Release `v47.1.0` 的 target 为 `56a4c87`，Pages built@`56a4c87`；其后文档记录提交 `be1c4ab` 为 v47.2.0 的开发基线）；也可在本地 `git log --oneline` 找到标题为 `Release TINCAN v47.1.0 …` 的提交。
> v47.2.0 的发布提交哈希记录在 `docs/project/RELEASE_RECORD_v47.2.0.md`（不随 zip 分发）与 GitHub 提交历史；本版**内容基线提交**为 `afff482`（bump v47.2.0 + `ci-smoke` 锚点），发布提交在其之上（仅 PWA 清单 / `sw.js` / `index.v47.2.0.html` / 文档 / 打包，不再改 `src/` 与 `index.html`）。

## 1. 玩家侧

- 使用 `index.v47.1.0.html`（**968,929 字节**，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`），或下载 Release `v47.1.0` 的 `TINCAN-v47.1.0.zip`（**1,050,528 字节**，SHA-256 `F87AB21E31DE4276A4F3958E5D8F92C6957425B3ED312DE484C689EEA6814483`）。
- 离线玩家直接解压 v47.1.0 包打开 `index.v47.1.0.html`（或包内 `index.html`）；itch 上旧 HTML5 包为 `tincan-html5-v47.1.0.zip`（**1,007,646 字节**，SHA-256 `A2FF072E090EA75F498F519AEEE22447B743531EDB541864C0DC1C70892969FA`），可回传该包；itch 离线包 `TINCAN-v47.1.0.zip` 即 `dist/TINCAN-v47.1.0.zip`（同上 1,050,528 字节 / `F87AB21E…4483`）。
- **PWA 缓存名变化注意点**：浏览器已安装 v47.2.0 PWA 的，回到 v47.1.0 页面（或旧入口）后刷新一两次完成 Service Worker 切换 —— **缓存名从 `tincan-v47.2.0` 回到 `tincan-v47.1.0`**（`sw.js` 的 `CORE` 回到 v47.1.0 入口列表 `./index.v47.1.0.html`），旧缓存 `tincan-v47.2.0` 在 activate 时被清除。若单次刷新后仍读到 v47.2.0 的 `index.html`（版本号仍显示 v47.2.0），再刷新一次，或在 DevTools → Application → Service Workers 里 Unregister 后重载。注意：v47.2.0 与 v47.1.0 的缓存名不同，二者不会互相复用；回退后再次升级到 v47.2.0 同理（`tincan-v47.1.0` → `tincan-v47.2.0`）。

## 2. 仓库 / Pages 回退

- **方式 A（推荐，可追溯）**：`git -C "C:\DSH Game\github-publish" revert --no-edit <v47.2.0 发布提交>`（哈希见 `docs/project/RELEASE_RECORD_v47.2.0.md`）后 `git push origin main`；或把以下文件恢复到 v47.1.0 发布提交（`56a4c87`，或 Release `v47.1.0` tag）再提交：
  - 必要：`index.html`、`index.v47.2.0.html`（删除或保持旧版内容）、`manifest.json`、`sw.js`、`tools/ci-smoke.mjs`、`README.md`、`README.en.md`。
  - 文档（可选，仅影响说明口径）：`docs/RELEASE_NOTES_v47.2.0.md`、`docs/CHANGELOG_v47.2.0.md`、`docs/KNOWN_LIMITATIONS_v47.2.0.md`、`docs/ROLLBACK_v47.2.0.md`、`docs/perf/PERF_SUMMARY_v47.2.0.md`、`docs/GAMEPLAY_zh.md`、`docs/ITCH_PAGE.md`、`docs/project/RELEASE_RECORD_v47.2.0.md`。
  - `index.v47.1.0.html` 与 `dist/TINCAN-v47.1.0.zip` **不得删除**；`index.v47.2.0.html`、`docs/*_v47.2.0.md`、`dist/` 中的 v47.2 包可保留作历史（v47.1.0 的 `index.html` 不引用它们，保留无害）。
- **方式 B（硬回退）**：`git reset --hard 56a4c87 && git push --force-with-lease origin main`（会丢弃 v47.2 提交历史，谨慎；`be1c4ab` 及之后的文档记录提交也会一并丢弃）。
- 推送后 Pages 约 40–90 秒重建（`index.html`、`manifest.json`、`sw.js`、`index.v47.1.0.html`）。
- `sw.js` 回到缓存名 `tincan-v47.1.0`、`CORE` 为 v47.1.0 入口列表（含 `./index.v47.1.0.html`）；旧客户端首次需刷新一次完成 SW 更新。
- 回退时 `tools/ci-smoke.mjs` 的锚点必须回到 v47.1.0（`EXPECTED_VERSION 'v47.1.0'` / `452159BC…A4B2` / `968929`），否则 Actions smoke 会按设计 FAIL；`node tools/build.mjs --check` 与 `tools/build.test.mjs` 只有在 `index.html` 与 `src/`（`src/snapshot.json`、`src/manifest.json`、`00-core.js` 的 `VER`、`template.html` 的 `<title>`）**一起**回到 v47.1.0 时才会通过 —— 若只回退 `index.html` 不换 `src/`，`--check` 会失败（这是构建一致性的设计行为）。

## 3. 存档

- **v47.1.0 读取 v47.2.0 的 `tincan.opt`**：v47.1.0 读档只把「自己认识的字段」从存储合并进 `OPT`，`keys` / `cb` / `reduceFlash` 三个新字段被忽略（不报错、不崩）：键位回到 v47.1.0 的固定默认（WASD / 方向键、Space 开火、ShiftLeft / ShiftRight 冲刺、V、C、F）、色弱配色与减少闪屏失效回到默认关、手柄输入不被识别（v47.1.0 无 `pollGamepad`）。
- **注意**：若回退期间在 v47.1.0 里保存过设置（`saveOpt()` 会把整包 `OPT` 写回 `tincan.opt`），被忽略的 `keys` / `cb` / `reduceFlash` 会从 `tincan.opt` 中消失；再次升级到 v47.2.0 后需重新设置一次键位 / 色弱 / 减闪（缺省即默认，不崩）。
- **`tincan.run` 仍 `v:2`，无新增键**：v47.1.0 读 v47.2.0 的续玩档照常恢复（本版未改存档结构）；`tincan.save` / `daily` / `daily.hist` / `ach` / `history` / `lang` / `asc` / `meta` 均未改格式，继续可用。
- 活动中的 Heat 局、事件、BOSS 变体、徽章台账在 v47.1.0 中按既有行为继续（v47.1.0 本身已支持全部内容）；BOSS 数值回到 v47.1.0 的 `wilds.lungeFirst 3.5`、`mire.subFirst 5.0 / subDur 1.15 / subDur2 0.95 / hpMul 1.00` 与转场重置 `sigCd` 的旧行为。
- 如需彻底清掉 v47.2 相关设置（可选）：无需专门清理；若车间选择或键位异常，重新在设置里选一次即可。不建议删 `tincan.meta`（会丢徽章台账与已购物品）。

## 4. Release / tag / itch

- v47.1.0 的 Release 与资产保持不动；v47.0.0 / v46.1.0 / v46.0.0 / v44.1.0 资产同样不动。
- 下线 v47.2.0 Release：`gh release delete v47.2.0 --yes`；tag：`git push origin :refs/tags/v47.2.0`（或删除对应 ref）。
- itch：把 HTML5 试玩包与离线包回传为 v47.1.0（`tincan-html5-v47.1.0.zip` 1,007,646 字节 / `A2FF072E…69FA`；`TINCAN-v47.1.0.zip` 1,050,528 字节 / `F87AB21E…4483`），页面描述回退到 v47.1.0 版（`v48/v471/launch/ITCH_DESCRIPTION_v4.html`）；Devlog 可不删，但需在页面注明已回退。
- v47.2.0 的 zip 字节数与 SHA-256 见 GitHub Release `v47.2.0` 与 `docs/project/RELEASE_RECORD_v47.2.0.md`（发布时构建并记录）；回退时以 v47.1.0 的上述固定值为准。

## 5. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：968929
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v47.1.0'
Select-String -Path "C:\DSH Game\github-publish\manifest.json" -Pattern '"name"|"version"'
# 期望：TINCAN 铁罐 v47.1.0 / v47.1.0
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v47.1.0 / 452159BC…A4B2 / 968929
```
