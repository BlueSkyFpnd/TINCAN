# ROLLBACK v49.2.0

> v49.2.0（体验补丁「2.5D 打磨」——档位 1 GL 定向补齐 + FX billboard + 随机流泄漏修复 + 手柄相机绑定 + 触屏瞄准 yaw 修正）**已于 2027-01-02 在 GitHub 上线**（GitHub Pages / GitHub Release `v49.2.0`；**itch 未动**）。发布提交 **`4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`**（`4d5a3ab`，`Release TINCAN v49.2.0: 2.5D polish (GL board/sky polish, billboards, RNG isolation, gamepad camera, touch aim yaw), PWA v49.2.0, GitHub-only (itch stays v49.1.0)`；**5 files changed +19,471/−7**：`manifest.json` / `sw.js` / `package.json` / `index.v49.2.0.html`（新增）/ `dist/TINCAN-v49.2.0.zip`（新增）；**不改 `src/` 与 `index.html`**；**不更新 itch**），push `65e73b6..4d5a3ab main -> main`。线上 `index.html` = `index.v49.2.0.html` = **1,199,241 字节** / SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`；Actions `smoke` run `53175213124` success、`pages build and deployment` run `53175211707` success、Pages `built@4d5a3ab`（updated_at 2027-01-01T17:45:13Z）；GitHub Release `v49.2.0` Latest（published 2027-01-01T17:45:37Z，target `4d5a3ab`，body 18,070 字符）；`dist/TINCAN-v49.2.0.zip` **1,355,170 字节** / `89B3EFE8522EBF3C10588CD26F0766D09C7DB66A95C3A2C1A49C43071D68FA65`（17 条目 / 3,606,872 B / builtAt 2027-01-01T17:43:03.610Z）；根 PWA 已切 `TINCAN 铁罐 v49.2.0`（1,406 B）/ `CACHE='tincan-v49.2.0'`（1,063 B，`CORE` 含 `./index.v49.2.0.html`）/ `49.2.0`（448 B）。**回填提交 = `docs: record v49.2.0 release`（`eb261fe`，已 push）。**
> 基线 / 回退目标 **v49.1.1**：发布提交 **`54d1e536746fa99c118b292ea941a5d7e3948c1a`**（`54d1e53`，`Release TINCAN v49.1.1: perspective first-aid (R3 camera: playable tilt 0-85 deg, X 180-deg underside showcase), layout/aim/rust-band/GL-refresh fixes, PWA v49.1.1, GitHub-only (itch stays v49.1.0)`；5 files changed +19,360/−7）→ 文档回填 **`5f2b0fa`**（`docs: record v49.1.1 release …`）→ 补记 **`65e73b6`**（`docs: note v49.1.1 docs-backfill verification in release record`，= 发布前 `origin/main`）。回退入口 `index.v49.1.1.html` = **1,189,091 字节** / SHA-256 `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`（64 模块 / scriptBytes 1,187,529 / 19,319 行）；发布包 `dist/TINCAN-v49.1.1.zip` **1,332,122 字节** / `B2ECF697B36DCEDD17563F92E2F92B70ED7570AD7A4BD2EB9048881A69C40023`（16 条目 / 未压缩 3,545,601 B）；`index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）与 `index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`）继续保留。详情见 `docs/project/RELEASE_RECORD_v49.1.1.md` 与 `docs/ITCH_PAGE.md` §23。
> **itch.io 同步仍暂停**（用户规则）：**itch 停留 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch）；**回退 / 发布过程均不触碰 itch**——itch 页面、描述 v8、安装说明、Devlog `1951468`、18 张截图、两包均保持 v49.1.0。见 `docs/ITCH_PAGE.md` §25 与 §24。
> 回退到更早的 v49.1.0（1,180,252 B / `09CC96E8…9C8674`）或 v48.1.0 见 `docs/ROLLBACK_v49.1.1.md` 与 `docs/ROLLBACK_v49.1.0.md`。

## 1. 上线前候选阶段（历史）与回退提交链

- v49.2.0 的实现、文档与发布提交链（main 线性，均已 push）：`65e73b6`（v49.1.1 补记 = 发布前 `origin/main`）→ **`b536aa6`**（v49.2.0 实现：21 files changed **+337/−115**）→ **`39f5bd7`**（`docs: v49.2.0 release candidate docs`；11 files +837/−67，含 r1 / 性能回填）→ **`4d5a3ab`**（发布提交；5 files +19,471/−7）→ `eb261fe`（`docs: record v49.2.0 release`，文档回填，11 files +139/−139）→ 补记提交（`docs: note v49.2.0 docs-backfill verification in release record`）。已 push `65e73b6..4d5a3ab` 与 `4d5a3ab..eb261fe main -> main`。上线前候选阶段根 `manifest.json` / `sw.js` / `package.json` 仍为 v49.1.1、`index.v49.2.0.html` / `dist/TINCAN-v49.2.0.zip` 未建，**候选阶段无需任何回退动作**。
- 若要在本地回到 v49.1.1 树（离线、不产生提交）：`git checkout 65e73b6 -- .`（先备份未提交的文档改动）——恢复后 `index.html` 为 1,189,091 B / `74886648…F8EC4`，`src/manifest.json` `version` 为 `v49.1.1`、64 模块、`scriptBytes` 1,187,529，`tools/ci-smoke.mjs` 锚点 `v49.1.1` / `74886648…F8EC4` / `1189091`。
- 若 v49.2.0 只在本地提交、尚未发布（历史情形）：`git revert` 该实现提交即可回到 v49.1.1 代码；不要用 `reset --hard` 改写已推送的历史（`main` 已含 `54d1e53` / `5f2b0fa` / `65e73b6` / `b536aa6` / `39f5bd7` / `4d5a3ab`）。

## 2. 发布后回退到 v49.1.1（线上回退）

- **玩家（在线）**：v49.2.0 上线后 GitHub Pages 的 `index.html` 已指向 v49.2.0；回退时改回 v49.1.1 的入口副本或从 GitHub Release `v49.1.1` 取包。v49.1.1 的 `index.v49.1.1.html`（**1,189,091 字节** / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`）与 `dist/TINCAN-v49.1.1.zip`（**1,332,122 字节** / `B2ECF697…0023`）**保留在仓库与线上**（2027-01-02 01:45–01:46 local curl 均 200）；`index.v49.1.1.html` / `index.v49.1.0.html` / `index.v48.1.0.html` 回退入口均由发布提交保留（发布提交不改动它们）。
- **PWA 缓存名**：v49.2.0 上线后缓存名为 `tincan-v49.2.0`（`CORE` 含 `./index.v49.2.0.html`，`sw.js` 1,063 B）；回退到 v49.1.1 后刷新一两次让 Service Worker 切回 **`tincan-v49.1.1`**（`CORE` 含 `./index.v49.1.1.html`），旧缓存 `tincan-v49.2.0` 在 activate 时清除；若版本号仍显示 v49.2.0，再刷新一次或在 DevTools → Application → Service Workers 里 Unregister 后重载。缓存名不同、不会互相复用。
- **方式 A（推荐，可追溯）**：在 `C:\DSH Game\github-publish` 的 `main` 上做一次「回退到 v49.1.1 树」的提交并 push。
  - **推荐 revert 集**：`git revert --no-edit 4d5a3ab b536aa6`（新→旧；撤 v49.2.0 发布提交 + v49.2.0 实现提交；等价于 `65e73b6` 的代码 / 产物 / PWA 三件 = v49.1.1 树）。v49.2.0 的文档提交（`39f5bd7`）与本次回填提交只动文档，是否一并 revert 可按文档口径决定（保留则文档仍描述 v49.2.0，可作历史）。
  - 或手工恢复：`git checkout 65e73b6 -- src index.html tools/ci-smoke.mjs manifest.json sw.js package.json` 并新增回退提交；删除 / 归档 `index.v49.2.0.html`、`dist/TINCAN-v49.2.0.zip`（可保留作历史；根 `sw.js` 的 `CORE` 不应再列 `./index.v49.2.0.html`——`git checkout 65e73b6 -- sw.js` 即回到 v49.1.1 的 `CORE`）。
  - **`index.v49.1.1.html` 与 `dist/TINCAN-v49.1.1.zip` 不得删除**；`index.v49.1.0.html`、`index.v48.1.0.html` 与更早版本入口 / 包保留不动。
  - **`src/` 必须整体回退**：v49.2.0 把 15 个模块 + `00-core` 改为 A–E（GL 底板 / billboard / 私有流 / 手柄相机 / 触屏 yaw）；只回退 `index.html` 而不把 `src/` 一起退回，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）。
  - **CI 锚点必须一起回退**：`tools/ci-smoke.mjs` 在 v49.2.0 已改为 `EXPECTED_VERSION='v49.2.0'` / `EXPECTED_INDEX_SHA256=9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB` / `EXPECTED_INDEX_BYTES=1199241`；回退到 v49.1.1 须回到 `v49.1.1` / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4` / `1189091`。
- **方式 B（硬回退，需 force-push，不推荐）**：`git reset --hard 65e73b6 && git push --force-with-lease origin main`（会丢弃 v49.2.0 全部提交；`main` 已推送，协作者会受影响）。
- 推送后 Pages 约 40–90 秒重建；核对 `index.html`、`manifest.json`、`sw.js`、`index.v49.1.1.html` 与 Actions `smoke` / `pages build and deployment`（v49.2.0 发布时的 run 为 `smoke` `53175213124` / `pages build and deployment` `53175211707` / Pages `built@4d5a3ab`；v49.1.1 发布时的 run 为 `smoke` `53170322093` / `pages build and deployment` `53170320422` / Pages `built@54d1e53`）。
- **GitHub Release / tag**：v49.1.1 的 Release 与资产保持不动；v49.2.0 已发布（Latest，published 2027-01-01T17:45:37Z，target `4d5a3ab`），需要下线时 `gh release delete v49.2.0 --yes`，如打了 tag 再 `git push origin :refs/tags/v49.2.0`；仓库描述同步回 v49.1.1 文本（`TINCAN 铁罐 v49.1.1 — free-look camera (360° orbit + playable tilt 0–85°, X for 180° underside showcase), evolutions, custom challenge codes; daily 2.0, weekly, Boss Rush, endless, gamepad menus`）。
- **itch**：**无需任何动作**——itch 一直停留 v49.1.0（v49.1.1 与 v49.2.0 均未动 itch）；不要回传 / 删除 / 改动 itch 上的任何内容。

## 3. 存档与兼容（回退到 v49.1.1 时）

- **`tincan.run` / 随机流**：v49.2.0 移除了视觉对 `grnd()` 的泄漏（boot 期除外）→ v49.2.0 某局展开与 v49.1.1 可能不同（属修复）；回退到 v49.1.1 会**恢复旧泄漏**（拖相机 / 缩放 / 重排又消耗玩法随机数；GL 尘 / 爆炸视觉又扰动玩法流；同种子 gl1 vs gl0 又可能不一致）；读档后续展开与 v49.2.0 可能不同。存档结构两版一致（无新增 / 未改字段）。
- **`tincan.opt`**：`yaw / tilt / zoom` 字段不变（R3 语义 v49.1.1 已有）；`tincan.guide.camTip` 仍为 2（两版都 `>= 2` 跳过提示，不重弹）。
- **`tincan.opt` 其它 / `tincan.run`（`v:2`，含可选 `S.evos`）/ `tincan.custom` / `tincan.history` / `tincan.best` / `tincan.ach` / `tincan.meta` / `tincan.asc` / `tincan.daily2 / weekly / rush / endless / lang`**：结构与 v49.1.1 完全一致（本版未新增 / 未改结构）；v49.0.0 内容（进化 / 自定义挑战码）在 v49.1.1 同样存在，回退不丢。
- **旧版（v48.1.0）回读**：`applyTilt` 把 `OPT.tilt` 夹回 0..55（>55° 显示 55°，不崩）；yaw 超出 ±60° 夹回 ±60°。

## 4. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4（v49.1.1）
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：1189091
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v49.1.1'（CORE 含 ./index.v49.1.1.html）
Select-String -Path "C:\DSH Game\github-publish\manifest.json" -Pattern '"name"'
# 期望：TINCAN 铁罐 v49.1.1
Select-String -Path "C:\DSH Game\github-publish\package.json" -Pattern '"version"'
# 期望："version": "49.1.1"
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v49.1.1 / 74886648…F8EC4 / 1189091
Select-String -Path "C:\DSH Game\github-publish\src\manifest.json" -Pattern '"version"'
# 期望：v49.1.1（src 一并回退时）；模块数 64、scriptBytes 1,187,529
node tools/build.mjs --check     # 期望 CHECK PASS：bytes=1189091 / sha256=74886648… / modules=64
node --test tools/build.test.mjs # 期望 5/5
node tools/ci-smoke.mjs          # 期望 13/13（锚点为 v49.1.1）
```

- 若只回退 `index.html` / `manifest.json` / `sw.js` 而保留 `src/`（v49.2.0 代码）与 `tools/ci-smoke.mjs`（v49.2.0 锚点），`build.mjs --check` 与 `build.test.mjs` 会按设计 FAIL——这是构建一致性的保护，不是运行故障；线上页面（`index.html`）本身可用。
- **回退资产（v49.1.1，保留不动）**：`index.v49.1.1.html`（1,189,091 B / `74886648…F8EC4`）、`dist/TINCAN-v49.1.1.zip`（1,332,122 B / `B2ECF697…0023` / 16 条目）、GitHub Release `v49.1.1`；更早的 `index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）、`dist/TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`）、`index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`）与 `dist/TINCAN-v48.1.0.zip`（1,215,716 B / `5D177FB5…508C`）照旧保留。
- **v49.2.0 已发布实数（供下线 / 回填核对）**：发布提交 **`4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`**（`4d5a3ab`；5 files changed +19,471/−7；push `65e73b6..4d5a3ab main -> main`）；`index.v49.2.0.html` = `index.html` = **1,199,241 B** / `9B163F80…D8BB`；`dist/TINCAN-v49.2.0.zip` **1,355,170 B** / `89B3EFE8522EBF3C10588CD26F0766D09C7DB66A95C3A2C1A49C43071D68FA65` / **17 条目** / 未压缩 **3,606,872 B** / builtAt `2027-01-01T17:43:03.610Z`；Actions `smoke` run **53175213124** success（headSha `4d5a3abe…`）、`pages build and deployment` run **53175211707** success、Pages `built@4d5a3ab`（updated_at 2027-01-01T17:45:13Z）；GitHub Release `v49.2.0` **Latest**、published **2027-01-01T17:45:37Z**、target `4d5a3ab`、body 18,070 字符、资产 digest `sha256:89b3efe8522ebf3c10588cd26f0766d09c7db66a95c3a2c1a49c43071d68fa65`；线上 curl（2027-01-02 01:45–01:46 local，经代理）：`index.html` / `index.v49.2.0.html` 200 / 1,199,241 B / `9B163F80…D8BB`、`index.v49.1.1.html` 200 / 1,189,091 B / `74886648…F8EC4`、`index.v49.1.0.html` 200 / 1,180,252 B / `09CC96E8…9C8674`、`manifest.json` 200 / 1,406 B（`TINCAN 铁罐 v49.2.0`）、`sw.js` 200 / 1,063 B（`CACHE='tincan-v49.2.0'`、`CORE` 含 `./index.v49.2.0.html`）、`package.json` 200 / 448 B（`49.2.0`）、`dist/TINCAN-v49.2.0.zip` 200 / 1,355,170 B / `89B3EFE8…FA65`；线上真机冒烟 `ver=v49.2.0` / `title="TINCAN v49.2.0"` / `renderGL=true` / `sw=true` / `tiltMax=85` / `exceptions=[]` / `consoleErrors=[]`（结构探测 `{under:true, underMap:true, rim:true, floorSide:0, fog:true, fogNear:1900, baseMap:true, fx:true, geoRing:1, geoFire:1, geoMuzzle:1, geoBoss:1, rngDeltaOnRefresh:0}`；`setTarget('tilt',120)` → 85；`showcaseEnter()` → 180 / `COS_T=−1` / `camY=−1800` / `up.y=0`；`showcaseExit()` → 85，均 0 异常；截图 821,695 B / 197,675 B）。性能 / r1：性能 1 轮 60 s（`v49.2-final-a-r1`）avgFps 235.5、calls 均 85.1、tris 均 10,487.3、pageErrors 0（与基线持平）；r1 16 步 / 18 套件 / 1,421 条全过（`allOk=true`）——见 `docs/perf/PERF_SUMMARY_v49.2.0.md` 与 `docs/RELEASE_NOTES_v49.2.0.md`。

## 5. 回退的副作用（如实披露）

- 回退到 v49.1.1 会**带回**：视觉对 `grnd()` 的泄漏（拖相机 / 缩放 / 重排消耗玩法随机数；GL 尘 / 爆炸扰动玩法流；同种子 gl1 vs gl0 可能不一致）、触屏右摇杆瞄准漏 YAW 变换、无手柄相机绑定（LB 修饰键）、GL 看板零厚 / 底面透出顶面贴图 / 板外纯色 / 无雾、5 类 FX 贴地变形 —— 即 v49.2.0 修掉 / 补齐的全部项。
- 回退到 v49.1.1 后 `tincan.guide.camTip=2` 仍在：不重弹提示；再次升级到 v49.2.0 时同样跳过。
- itch 不受影响（停留 v49.1.0）；回退后 v49.1.0 仍是 itch 最后同步版本这一事实不变。
