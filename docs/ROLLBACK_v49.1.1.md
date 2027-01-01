# ROLLBACK v49.1.1

> v49.1.1（体验补丁「视角止血」——R3 相机语义 + 附带修复）**已于 2027-01-02 在 GitHub 上线**（GitHub Actions / GitHub Pages / GitHub Release `v49.1.1`；**itch 未动**）。发布提交 **`54d1e536746fa99c118b292ea941a5d7e3948c1a`**（`54d1e53`，`Release TINCAN v49.1.1: perspective first-aid (R3 camera: playable tilt 0-85 deg, X 180-deg underside showcase), layout/aim/rust-band/GL-refresh fixes, PWA v49.1.1, GitHub-only (itch stays v49.1.0)`；**5 files changed +19,360 / −7**：`manifest.json` / `sw.js` / `package.json` / `index.v49.1.1.html`（新增）/ `dist/TINCAN-v49.1.1.zip`（新增）；**不改 `src/` 与 `index.html`**；**不更新 itch**），push `f490181..54d1e53 main -> main`。线上 `index.html` = `index.v49.1.1.html` = **1,189,091 字节** / SHA-256 `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`；Actions `smoke` run `53170322093` success、`pages build and deployment` run `53170320422` success、Pages `built@54d1e53`（updated_at 2027-01-01T17:05:13Z）；Release `v49.1.1` Latest（published 2027-01-01T17:06:09Z）；`dist/TINCAN-v49.1.1.zip` **1,332,122 字节** / `B2ECF697B36DCEDD17563F92E2F92B70ED7570AD7A4BD2EB9048881A69C40023`（16 条目 / 3,545,601 B）。线上上一正式版为 v49.1.0（`index.v49.1.0.html` 1,180,252 B / `09CC96E8…9C8674`，保留回退）；**itch 停留在 v49.1.0**。
> 基线（回退目标）**v49.1.0**：发布提交 **`decef219e4ce14fc3c94bff516926c5998f1c6e0`**（`decef21`，`Release TINCAN v49.1.0: 360-degree free-look camera (yaw + pitch, underside view), evolutions & custom challenge codes, daily 2.0, weekly, Boss Rush, endless, gamepad menus`；5 files changed +19,243/−7：`manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html` / `dist/TINCAN-v49.1.0.zip`）→ 文档回填 **`dcaaf3fd902a4417824dee27ae74e828a0d25b2b`**（`dcaaf3f`，`docs: record v49.1.0 release`）→ 补记 **`f490181`**（`docs: note v49.1.0 docs-backfill verification in release record`）。入口 `index.v49.1.0.html` = **1,180,252 字节**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`（64 模块 / scriptBytes 1,178,690 / 19,202 行）；`dist/TINCAN-v49.1.0.zip` **1,317,599 字节** / `18FEA621EE2FAD4E11372FCF216F7944D3B961B75D0040387CA9BEC2BB591007`；详情见 `docs/project/RELEASE_RECORD_v49.1.0.md` 与 `docs/ITCH_PAGE.md` §23。
> **itch.io 同步自 v49.1.1 起暂停**（用户 2027-01-02 决定「itch.io 的同步版本更新就到这里吧…之后一段时间的版本我们同步到 GitHub 上就行了。itch.io 的话，等我再说明。」）：v49.1.0 是 itch 上最后一个同步版本。**本次上线与回退过程均不触碰 itch**——itch 页面、描述 v8、安装说明、Devlog `1951468`、18 张截图、两包均保持 v49.1.0。见 `docs/ITCH_PAGE.md` §24。
> 回退到更早的 v48.1.0（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，`index.v48.1.0.html` 仍保留且线上 200）或 v49.0.0（从未单独发布）见 `docs/ROLLBACK_v49.1.0.md`。

## 1. 回退提交链（当前 `main` 线性）

`f490181`（v49.1.0 补记 = 发布前 `origin/main`）→ **`97dd30f`**（v49.1.1 实现：R3 相机语义 + 附带修复；13 files +398/−164：`src/js/{00-core,02-config,08-input,22-draw-cache-tiles,36-pause-settings,41-gl-scene-update,62-v491-freelook,63-main-loop}.js`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`、`tools/ci-smoke.mjs`、`index.html`）→ **`e342fe5`**（`docs: v49.1.1 release candidate docs …`；10 files +812/−71，只动文档与 README）→ **`54d1e53`**（Release；5 files changed +19,360/−7）→ `5f2b0fa`（`5f2b0faf67ce7cbc0a5926fb672db4a1f1e921bd`，`docs: record v49.1.1 release`，回填提交）→ 补记提交（`docs: note v49.1.1 docs-backfill verification in release record`）。已 push `f490181..54d1e53` 与 `54d1e53..5f2b0fa main -> main`。

- 上线前 v49.1.1 曾是本地发布候选（local-ready，候选入口 1,189,091 B / `74886648…F8EC4`）；**上线前修复过一处加载期 `saveOpt()` 漏写**：`33-v47` 模块加载期 IIFE 调 `saveOpt()` 早于 `62` 模块执行、`v491Showcase` 处于 TDZ → `02-config.js` `saveOpt()` 内层 `try/catch` 按非展示模式落盘（r1 armory2 98/99 唯一失败 T44 → 已修；r2 全过 1,406 条）。这些是历史过程，**当前发布树已是修复后的最终候选**（发布提交 `54d1e53` 不改 `src/` 与 `index.html`）。
- 如需在本地回到上线前状态：`git checkout f490181 -- index.html src tools/ci-smoke.mjs`（或整体 `git checkout f490181 -- .`，先备份文档改动）——恢复后 `index.html` 为 1,180,252 B / `09CC96E8…9C8674`、`src/manifest.json` `version` 为 `v49.1.0`、64 模块、`scriptBytes` 1,178,690、ci-smoke 锚点 `v49.1.0` / `09CC96E8…9C8674` / `1180252`。**已推送的 `main` 上不要用 `reset --hard` 改写历史**（线上回退见 §2）。

## 2. 回退到 v49.1.0（线上回退）

- **玩家（在线）**：2027-01-02 起 GitHub Pages 的 `index.html` 指向 v49.1.1；回退时改回 v49.1.0 的入口副本或从 GitHub Release `v49.1.0` 取包。v49.1.0 的入口 `index.v49.1.0.html`（**1,180,252 字节** / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`，线上 200）与 `dist/TINCAN-v49.1.0.zip`（**1,317,599 字节** / `18FEA621…1007`）**保留在仓库与线上**；`index.v49.1.0.html` 与 `index.v48.1.0.html` 回退入口均由发布提交保留（发布提交不改动它们）。
- **PWA 缓存名**：线上现行缓存名为 **`tincan-v49.1.1`**（`CORE` 含 `./index.v49.1.1.html`）；回退到 v49.1.0 后刷新一两次让 Service Worker 切回 `tincan-v49.1.0`（`CORE` 含 `./index.v49.1.0.html`），旧缓存 `tincan-v49.1.1` 在 activate 时清除；若版本号仍显示 v49.1.1，再刷新一次或在 DevTools → Application → Service Workers 里 Unregister 后重载。缓存名不同、不会互相复用。
- **方式 A（推荐，可追溯）**：在 `C:\DSH Game\github-publish` 的 `main` 上做一次「回退到 v49.1.0 树」的提交并 push。
  - **推荐 revert 集**：`git revert --no-edit 54d1e53 97dd30f`（新→旧；撤发布提交 + R3 实现提交；等价于 `f490181` 的代码 / 产物 / PWA 三件 = v49.1.0 树）。`e342fe5` 与本次回填提交只动文档，是否一并 revert 可按文档口径决定（保留则文档仍描述 v49.1.1 已发布版本，可作历史；若求全树一致可再 `git revert --no-edit e342fe5` 并处理文档冲突）。
  - 或手工恢复：`git checkout f490181 -- src index.html tools/ci-smoke.mjs manifest.json sw.js package.json` 并新增回退提交；删除 / 归档 `index.v49.1.1.html`、`dist/TINCAN-v49.1.1.zip`（可保留作历史；v49.1.0 的 `index.html` 不引用它们，但根 `sw.js` 的 `CORE` 不应再列 `./index.v49.1.1.html`——`git checkout f490181 -- sw.js` 即回到 v49.1.0 的 `CORE`）。
  - **`index.v49.1.0.html` 与 `dist/TINCAN-v49.1.0.zip` 不得删除**；`index.v48.1.0.html` 与更早版本入口 / 包保留不动。
  - **`src/` 必须整体回退**：v49.1.1 把 `02 / 08 / 22 / 36 / 41 / 62 / 63 / 00` 改为 R3 语义（`V491_TILT_MAX=85`、展示模式、夹持、`saveOpt()` 内层 `try/catch`、`glToWorld` 保护、锈带四向、GL `refreshView` 不重建）；只回退 `index.html` 而不把 `src/` 一起退回，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）。
  - **CI 锚点必须一起回退**：`tools/ci-smoke.mjs` 在 v49.1.1 已改为 `EXPECTED_VERSION='v49.1.1'` / `EXPECTED_INDEX_SHA256=74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4` / `EXPECTED_INDEX_BYTES=1189091`；回退到 v49.1.0 须回到 `v49.1.0` / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674` / `1180252`。
- **方式 B（硬回退，需 force-push，不推荐）**：`git reset --hard f490181 && git push --force-with-lease origin main`（会丢弃 `97dd30f`、`e342fe5`、`54d1e53`、回填提交与补记；`main` 已推送，协作者会受影响）。
- 推送后 Pages 约 40–90 秒重建；核对 `index.html`、`manifest.json`、`sw.js`、`index.v49.1.0.html` 与 Actions `smoke` / `pages build and deployment`。**发布提交 `54d1e53` 的既有 run 为 `smoke` `53170322093` / `pages build and deployment` `53170320422`**；回退提交之后需等新的 run 跑完并核对 `Pages built@<回退提交>`。
- **GitHub Release / tag**：v49.1.0 的 Release 与资产保持不动；v49.1.1 已发布，需要下线时 `gh release delete v49.1.1 --yes`，tag `git push origin :refs/tags/v49.1.1`（若打了 tag）；仓库描述同步回 v49.1.0 文本（`TINCAN 铁罐 v49.1.0 — 360° free-look camera (orbit + pitch, flip to the underside), evolutions, custom challenge codes; daily 2.0, weekly, Boss Rush, endless, gamepad menus`）。
- **itch**：**无需任何动作**——自 v49.1.1 起 itch 同步暂停，itch 停留在 v49.1.0（两包、描述 v8、安装说明、Devlog `1951468`、18 张截图 + 封面均为 v49.1.0）；本次上线 itch 完全未动，不要回传 / 删除 / 改动 itch 上的任何内容。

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
- **回退资产（v49.1.0，保留不动）**：`index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`，2027-01-02 核验仍 200）、`dist/TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`）、GitHub Release `v49.1.0`（published 2027-01-01T15:06:53Z）；更早的 `index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`，2027-01-02 核验仍 200）与 `dist/TINCAN-v48.1.0.zip`（1,215,716 B / `5D177FB5…508C`）照旧保留。
- **v49.1.1 已发布实数（供下线 / 核对）**：发布提交 **`54d1e536746fa99c118b292ea941a5d7e3948c1a`**（`54d1e53`，5 files changed +19,360/−7；push `f490181..54d1e53 main -> main`）；`index.v49.1.1.html` **1,189,091 B / `74886648…F8EC4`**（与 `index.html` 逐字节相等）；`dist/TINCAN-v49.1.1.zip` **1,332,122 B / `B2ECF697…0023` / 16 条目 / 未压缩 3,545,601 B / builtAt 2027-01-01T17:03:14.227Z**；Actions `smoke` run **53170322093** success、`pages build and deployment` run **53170320422** success、Pages `built@54d1e53`（updated_at 2027-01-01T17:05:13Z）；GitHub Release `v49.1.1` **Latest** published **2027-01-01T17:06:09Z**（target `54d1e53`，body 25,603 字符，资产 digest `sha256:b2ecf697…0023`）；线上 curl（2027-01-02 01:05–01:06 local）：`index.html` / `index.v49.1.1.html` 200 / 1,189,091 B / `74886648…F8EC4`、`index.v49.1.0.html` 200（1,180,252 / `09CC96E8…`）、`index.v48.1.0.html` 200（1,128,095 / `4D47D53E…`）、`manifest.json` 200 / 1,156 B（`TINCAN 铁罐 v49.1.1`）、`sw.js` 200 / 1,063 B（`CACHE='tincan-v49.1.1'`、`CORE` 含 `./index.v49.1.1.html`）、`package.json` 200 / 448 B（`49.1.1`）、`dist/TINCAN-v49.1.1.zip` 200 / 1,332,122 B / `B2ECF697…0023`；线上真机冒烟 `ver=v49.1.1` / `title="TINCAN v49.1.1"` / `renderGL=true` / `sw=true` / `tiltMax=85` / 0 异常、`setTarget('tilt',120)` → 85、`showcaseEnter()` → 180（`COS_T=−1`、`SIN_T=0`、GL `camY=−1800`、`up.y=0`）、`showcaseExit()` → 85 / 0 异常；仓库描述已更新为 `TINCAN 铁罐 v49.1.1 — …`；**itch 未动**（停留 v49.1.0）。

## 5. 回退的副作用（如实披露）

- 回退到 v49.1.0 会**带回** v49.1.0 的俯仰 360° 环绕（含向上拖过 0° 后的上下倒挂问题、90–270° 可玩底面、270–360° 倒挂区）以及 `chooseLayout/OYW` 的 `COS_T` 反号退化、GL `glToWorld` 近地平线漂移、锈带仅 +Z 可见、GL `refreshView` 重建 2D 缓存等 v49.1.1 修掉的问题；这是回退的预期代价。
- 回退到 v49.1.0 后 `tincan.guide.camTip=2` 仍在：v49.1.0 不会重弹旧提示（`>= 1` 即跳过）；再次升级到 v49.1.1 时 `camTip >= 2` 同样跳过——若想重看 v49.1.1 新提示，清除 `tincan.guide.camTip` 或站点数据。
- itch 不受影响（停留 v49.1.0）；回退后 v49.1.0 仍是 itch 最后同步版本这一事实不变。
