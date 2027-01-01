# ROLLBACK v49.1.1

> v49.1.1（体验补丁「视角止血」——R3 相机语义 + 附带修复）为 **2027-01-02 发布候选（local-ready，仅 GitHub）**；截至本文撰写时**尚未发布**，发布提交 / Actions / Pages / Release `v49.1.1` / `dist/TINCAN-v49.1.1.zip` 等发布类字段**待回填**。线上正式版仍为 **v49.1.0**（GitHub Pages、GitHub Release `v49.1.0`；**itch 也停留在 v49.1.0**）。
> 基线（回退目标）**v49.1.0**：发布提交 **`decef219e4ce14fc3c94bff516926c5998f1c6e0`**（`decef21`，`Release TINCAN v49.1.0: 360-degree free-look camera (yaw + pitch, underside view), evolutions & custom challenge codes, daily 2.0, weekly, Boss Rush, endless, gamepad menus`；5 files changed +19,243/−7：`manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html` / `dist/TINCAN-v49.1.0.zip`）→ 文档回填 **`dcaaf3fd902a4417824dee27ae74e828a0d25b2b`**（`dcaaf3f`，`docs: record v49.1.0 release`）→ 补记 **`f490181`**（`docs: note v49.1.0 docs-backfill verification in release record`，`origin/main`）。入口 `index.html` = `index.v49.1.0.html` = **1,180,252 字节**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`（64 模块 / scriptBytes 1,178,690 / 19,202 行）；`dist/TINCAN-v49.1.0.zip` **1,317,599 字节** / `18FEA621EE2FAD4E11372FCF216F7944D3B961B75D0040387CA9BEC2BB591007`；详情见 `docs/project/RELEASE_RECORD_v49.1.0.md` 与 `docs/ITCH_PAGE.md` §23。
> **itch.io 同步自 v49.1.1 起暂停**（用户 2027-01-02 决定「itch.io 的同步版本更新就到这里吧…之后一段时间的版本我们同步到 GitHub 上就行了。itch.io 的话，等我再说明。」）：v49.1.0 是 itch 上最后一个同步版本。**回退 / 发布过程均不触碰 itch**——itch 页面、描述 v8、安装说明、Devlog `1951468`、18 张截图、两包均保持 v49.1.0。见 `docs/ITCH_PAGE.md` §24。
> 回退到更早的 v48.1.0（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，`index.v48.1.0.html` 仍保留）或 v49.0.0（从未单独发布）见 `docs/ROLLBACK_v49.1.0.md`。

## 1. 候选阶段（尚未发布时）

- v49.1.1 候选当前只在本地工作树（`index.html` 1,189,091 B / `74886648…F8EC4`；`src/js/{00,02,08,22,36,41,62,63}-*`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`、`tools/ci-smoke.mjs` 已改）；**根 `manifest.json` / `sw.js` / `package.json` 仍为 v49.1.0**，`index.v49.1.1.html` / `dist/TINCAN-v49.1.1.zip` 未建，线上仍是 v49.1.0、itch 仍是 v49.1.0——**候选阶段无需任何回退动作**。
- 若要在本地放弃 v49.1.1 候选：把上述文件恢复到 `f490181`（v49.1.0 补记）的版本（`git checkout f490181 -- index.html src tools/ci-smoke.mjs` 或整体 `git checkout f490181 -- .`；先备份未提交的文档改动）——恢复后 `index.html` 应为 1,180,252 B / `09CC96E8…9C8674`，`src/manifest.json` `version` 为 `v49.1.0`、64 模块、`scriptBytes` 1,178,690，`tools/ci-smoke.mjs` 锚点 `v49.1.0` / `09CC96E8…9C8674` / `1180252`。
- 若 v49.1.1 已提交但未发布（本地 ahead，尚未 push / 未建 Release）：`git revert` 该实现提交即可回到 v49.1.0 代码（发布提交尚未发生）；不要用 `reset --hard` 改写已推送的历史。

## 2. 发布后回退到 v49.1.0（线上回退）

- **玩家（在线）**：v49.1.1 发布后，GitHub Pages 的 `index.html` 会指向 v49.1.1；回退时改回 v49.1.0 的入口副本或从 GitHub Release `v49.1.0` 取包。v49.1.0 的入口 `index.v49.1.0.html`（**1,180,252 字节** / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`）与 `dist/TINCAN-v49.1.0.zip`（**1,317,599 字节** / `18FEA621…1007`）**保留在仓库与线上**（`index.v49.1.0.html` 与 `index.v48.1.0.html` 回退入口均由发布提交保留；发布提交不改动它们）。
- **PWA 缓存名**：v49.1.1 发布后缓存名为 `tincan-v49.1.1`（`CORE` 含 `./index.v49.1.1.html`）；回退到 v49.1.0 后刷新一两次让 Service Worker 切回 `tincan-v49.1.0`（`CORE` 含 `./index.v49.1.0.html`），旧缓存 `tincan-v49.1.1` 在 activate 时清除；若版本号仍显示 v49.1.1，再刷新一次或在 DevTools → Application → Service Workers 里 Unregister 后重载。缓存名不同、不会互相复用。
- **方式 A（推荐，可追溯）**：在 `C:\DSH Game\github-publish` 的 `main` 上做一次「回退到 v49.1.0 树」的提交并 push。
  - v49.1.1 的发布提交只动根 `manifest.json` / `sw.js` / `package.json` / 新增 `index.v49.1.1.html` / 新增 `dist/TINCAN-v49.1.1.zip`（**待回填确认**），不改 `src/` 与 `index.html`；因此要回到 v49.1.0 需把**代码 + 产物 + PWA 三件**一起退回：
    - `git revert --no-edit <v49.1.1 发布提交> <v49.1.1 代码提交>`（新→旧；撤发布提交 + R3 实现提交；哈希**待回填**；若 v49.1.1 的文档提交与实现提交在一起，按其提交边界处理，文档可保留为历史）；等价结果 = `f490181` 的 v49.1.0 树。
    - 或手工恢复：`git checkout f490181 -- src index.html tools/ci-smoke.mjs manifest.json sw.js package.json` 并新增回退提交；删除 / 归档 `index.v49.1.1.html`、`dist/TINCAN-v49.1.1.zip`（可保留作历史，v49.1.0 的 `index.html` 不引用它们；但根 `sw.js` 的 `CORE` 不应再列 `./index.v49.1.1.html`——`git checkout f490181 -- sw.js` 即回到 v49.1.0 的 `CORE`）。
  - **`index.v49.1.0.html` 与 `dist/TINCAN-v49.1.0.zip` 不得删除**；`index.v48.1.0.html` 与更早版本入口 / 包保留不动。
  - **`src/` 必须整体回退**：v49.1.1 把 `02 / 08 / 22 / 36 / 41 / 62 / 63 / 00` 改为 R3 语义（`V491_TILT_MAX=85`、展示模式、夹持、`glToWorld` 保护、锈带四向、GL `refreshView` 不重建）；只回退 `index.html` 而不把 `src/` 一起退回，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）。
  - **CI 锚点必须一起回退**：`tools/ci-smoke.mjs` 在 v49.1.1 已改为 `EXPECTED_VERSION='v49.1.1'` / `EXPECTED_INDEX_SHA256=74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4` / `EXPECTED_INDEX_BYTES=1189091`；回退到 v49.1.0 须回到 `v49.1.0` / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674` / `1180252`。
- **方式 B（硬回退，需 force-push，不推荐）**：`git reset --hard f490181 && git push --force-with-lease origin main`（会丢弃 v49.1.1 的全部提交；`main` 已推送，协作者会受影响）。
- 推送后 Pages 约 40–90 秒重建；核对 `index.html`、`manifest.json`、`sw.js`、`index.v49.1.0.html` 与 Actions `smoke` / `pages build and deployment`（**待回填发布后的 run 编号**）。
- **GitHub Release / tag**：v49.1.0 的 Release 与资产保持不动；v49.1.1 若已发布，需要下线时 `gh release delete v49.1.1 --yes`，tag `git push origin :refs/tags/v49.1.1`（若打了 tag）；仓库描述同步回 v49.1.0 文本（`TINCAN 铁罐 v49.1.0 — 360° free-look camera (orbit + pitch, flip to the underside), evolutions, custom challenge codes; daily 2.0, weekly, Boss Rush, endless, gamepad menus`）。
- **itch**：**无需任何动作**——自 v49.1.1 起 itch 同步暂停，itch 停留在 v49.1.0（两包、描述 v8、安装说明、Devlog `1951468`、18 张截图 + 封面均为 v49.1.0）；不要回传 / 删除 / 改动 itch 上的任何内容。

## 3. 存档与兼容（回退到 v49.1.0 时）

- **`tincan.opt.tilt`**：v49.1.1 的可玩俯仰为 0–85（`V491_TILT_MAX=85`），展示期间 180 仅在内存、`saveOpt()` 写回进入前可玩俯仰——落盘的 `tilt` 恒为 0–85，**在 v49.1.0 中合法**（v49.1.0 的 `applyTilt` 接受 0–360）；回退后视角保持原值，不崩。v49.1.0 存档里 `tilt > 85`（如 287 / 292 / 180）在 v49.1.1 中读档夹到 85°；回退到 v49.1.0 后这些值若未被 v49.1.1 写回，仍是原值（v49.1.0 可显示 135° / 225° 等）。
- **`tincan.opt.yaw`**：仍为 −180..+180 原字段，两版兼容；阻尼期间可能为浮点数（settle 后精确）。
- **`tincan.guide.camTip`**：v49.1.1 写 2；v49.1.0 的 `v491Guide()` 判定 `camTip >= 1` 即视为已提示 → 回退后**不会**再弹旧提示（无害可留；要让 v49.1.0 再提示一次可清除该字段或站点数据）。`58-v481-share.js` 的合并写两版一致。
- **其它存档**：`tincan.run`（`v:2`，含可选 `S.evos`）、`tincan.custom`、`tincan.history`、`tincan.best`、`tincan.ach`、`tincan.meta`、`tincan.asc`、`tincan.daily2 / weekly / rush / endless / guide / lang` 结构与 v49.1.0 完全一致（本版未新增 / 未改结构）；v49.0.0 内容（进化 / 自定义挑战码）在 v49.1.0 中同样存在，回退不丢。
- **旧版（v48.1.0）回读**：`applyTilt` 把 `OPT.tilt` 夹回 0..55（>55° 显示 55°，不崩）；yaw 超出 ±60° 夹回 ±60°。
- **随机流**：回退后 v49.1.0 的 `refreshView()` 在 GL 下恢复重建 2D 缓存（会照旧消耗 `grnd`）；对局逻辑 / RNG 的 `grnd()` 泄漏两版都有。

## 4. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674（v49.1.0）
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：1180252
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v49.1.0'（CORE 含 ./index.v49.1.0.html）
Select-String -Path "C:\DSH Game\github-publish\manifest.json" -Pattern '"name"'
# 期望：TINCAN 铁罐 v49.1.0
Select-String -Path "C:\DSH Game\github-publish\package.json" -Pattern '"version"'
# 期望："version": "49.1.0"
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v49.1.0 / 09CC96E8…9C8674 / 1180252
Select-String -Path "C:\DSH Game\github-publish\src\manifest.json" -Pattern '"version"'
# 期望：v49.1.0（src 一并回退时）；模块数 64、scriptBytes 1,178,690
node tools/build.mjs --check     # 期望 CHECK PASS：bytes=1180252 / sha256=09CC96E8… / modules=64
node --test tools/build.test.mjs # 期望 5/5
node tools/ci-smoke.mjs          # 期望 13/13（锚点为 v49.1.0）
```

- 若只回退 `index.html` / `manifest.json` / `sw.js` 而保留 `src/`（v49.1.1 的 R3 代码）与 `tools/ci-smoke.mjs`（v49.1.1 锚点），`build.mjs --check` 与 `build.test.mjs` 会按设计 FAIL——这是构建一致性的保护，不是运行故障；线上页面（`index.html`）本身可用。
- **回退资产（v49.1.0，保留不动）**：`index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`，仍 200）、`dist/TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`）、GitHub Release `v49.1.0`（published 2027-01-01T15:06:53Z）；更早的 `index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`）与 `dist/TINCAN-v48.1.0.zip`（1,215,716 B / `5D177FB5…508C`）照旧保留。
- **v49.1.1 已发布实数（供下线 / 回填核对，发布后回填）**：发布提交 **待回填**；`index.v49.1.1.html` **待回填**；`dist/TINCAN-v49.1.1.zip` **待回填**（字节 / SHA-256 / 条目数）；Actions `smoke` run **待回填**、`pages build and deployment` run **待回填**；GitHub Release `v49.1.1` published **待回填**；线上 curl **待回填**；线上冒烟 **待回填**。

## 5. 回退的副作用（如实披露）

- 回退到 v49.1.0 会**带回** v49.1.0 的俯仰 360° 环绕（含向上拖过 0° 后的上下倒挂问题、90–270° 可玩底面、270–360° 倒挂区）以及 `chooseLayout/OYW` 的 `COS_T` 反号退化、GL `glToWorld` 近地平线漂移、锈带仅 +Z 可见、GL `refreshView` 重建 2D 缓存等 v49.1.1 修掉的问题；这是回退的预期代价。
- 回退到 v49.1.0 后 `tincan.guide.camTip=2` 仍在：v49.1.0 不会重弹旧提示（`>= 1` 即跳过）；再次升级到 v49.1.1 时 `camTip >= 2` 同样跳过——若想重看 v49.1.1 新提示，清除 `tincan.guide.camTip` 或站点数据。
- itch 不受影响（停留 v49.1.0）；回退后 v49.1.0 仍是 itch 最后同步版本这一事实不变。
