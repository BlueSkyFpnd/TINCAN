# ROLLBACK v49.2.0

> v49.2.0（体验补丁「2.5D 打磨」——档位 1 GL 定向补齐 + FX billboard + 随机流泄漏修复 + 手柄相机绑定 + 触屏瞄准 yaw 修正）为 **2027-01-02 发布候选（local-ready，仅 GitHub）**；截至本文撰写时**尚未发布**（线上仍为 **v49.1.1**：GitHub Pages、GitHub Release `v49.1.1`；**itch 停留 v49.1.0**）。发布提交 / Actions / Pages / Release `v49.2.0` / `dist/TINCAN-v49.2.0.zip` 等发布类字段**待回填**。
> 基线 / 回退目标 **v49.1.1**：发布提交 **`54d1e536746fa99c118b292ea941a5d7e3948c1a`**（`54d1e53`，`Release TINCAN v49.1.1: perspective first-aid (R3 camera: playable tilt 0-85 deg, X 180-deg underside showcase), layout/aim/rust-band/GL-refresh fixes, PWA v49.1.1, GitHub-only (itch stays v49.1.0)`；5 files changed +19,360/−7）→ 文档回填 **`5f2b0fa`**（`docs: record v49.1.1 release …`）→ 补记 **`65e73b6`**（`docs: note v49.1.1 docs-backfill verification in release record`，= 发布前 `origin/main`）。回退入口 `index.v49.1.1.html` = **1,189,091 字节** / SHA-256 `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`（64 模块 / scriptBytes 1,187,529 / 19,319 行）；发布包 `dist/TINCAN-v49.1.1.zip` **1,332,122 字节** / `B2ECF697B36DCEDD17563F92E2F92B70ED7570AD7A4BD2EB9048881A69C40023`（16 条目 / 未压缩 3,545,601 B）；`index.v49.1.0.html`（1,180,252 B / `09CC96E8…9C8674`）与 `index.v48.1.0.html`（1,128,095 B / `4D47D53E…44EE`）继续保留。详情见 `docs/project/RELEASE_RECORD_v49.1.1.md` 与 `docs/ITCH_PAGE.md` §23。
> **itch.io 同步仍暂停**（用户规则）：**itch 停留 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch）；**回退 / 发布过程均不触碰 itch**——itch 页面、描述 v8、安装说明、Devlog `1951468`、18 张截图、两包均保持 v49.1.0。见 `docs/ITCH_PAGE.md` §25 与 §24。
> 回退到更早的 v49.1.0（1,180,252 B / `09CC96E8…9C8674`）或 v48.1.0 见 `docs/ROLLBACK_v49.1.1.md` 与 `docs/ROLLBACK_v49.1.0.md`。

## 1. 候选阶段（尚未发布时）

- v49.2.0 候选当前只在本地工作树（`index.html` **1,199,241 B** / `9B163F80…D8BB`；`src/js/{00-core,02-config,06-art-tokens,08-input,12-player,22-draw-cache-tiles,34-qa-hooks,38-webgl-core,41-gl-scene-update,43-gl-colossus-art,47-gl-fx-pools,49-gl-fx-trail-pools,50-gl-fx-update,51-overlay2d,62-v491-freelook,63-main-loop}.js`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`、`tools/ci-smoke.mjs` 已改）；**根 `manifest.json` / `sw.js` / `package.json` 仍为 v49.1.1**，`index.v49.2.0.html` / `dist/TINCAN-v49.2.0.zip` 未建，线上仍是 v49.1.1、itch 仍是 v49.1.0——**候选阶段无需任何回退动作**。
- 若要在本地放弃 v49.2.0 候选：把上述文件恢复到 `65e73b6`（v49.1.1 补记）的版本（`git checkout 65e73b6 -- index.html src tools/ci-smoke.mjs` 或整体 `git checkout 65e73b6 -- .`，先备份文档改动）——恢复后 `index.html` 为 1,189,091 B / `74886648…F8EC4`，`src/manifest.json` `version` 为 `v49.1.1`、64 模块、`scriptBytes` 1,187,529，`tools/ci-smoke.mjs` 锚点 `v49.1.1` / `74886648…F8EC4` / `1189091`。
- 若 v49.2.0 已提交但未发布（本地 ahead）：`git revert` 该实现提交即可回到 v49.1.1 代码；不要用 `reset --hard` 改写已推送的历史（`main` 含 `54d1e53` / `5f2b0fa` / `65e73b6`）。

## 2. 发布后回退到 v49.1.1（线上回退）

- **玩家（在线）**：v49.2.0 发布后 GitHub Pages 的 `index.html` 会指向 v49.2.0；回退时改回 v49.1.1 的入口副本或从 GitHub Release `v49.1.1` 取包。v49.1.1 的 `index.v49.1.1.html`（**1,189,091 字节** / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`）与 `dist/TINCAN-v49.1.1.zip`（**1,332,122 字节** / `B2ECF697…0023`）**保留在仓库与线上**；`index.v49.1.1.html` / `index.v49.1.0.html` / `index.v48.1.0.html` 回退入口均由发布提交保留（发布提交不改动它们）。
- **PWA 缓存名**：v49.2.0 发布后缓存名为 `tincan-v49.2.0`（`CORE` 含 `./index.v49.2.0.html`）；回退到 v49.1.1 后刷新一两次让 Service Worker 切回 **`tincan-v49.1.1`**（`CORE` 含 `./index.v49.1.1.html`），旧缓存 `tincan-v49.2.0` 在 activate 时清除；若版本号仍显示 v49.2.0，再刷新一次或在 DevTools → Application → Service Workers 里 Unregister 后重载。缓存名不同、不会互相复用。
- **方式 A（推荐，可追溯）**：在 `C:\DSH Game\github-publish` 的 `main` 上做一次「回退到 v49.1.1 树」的提交并 push。
  - **推荐 revert 集**：`git revert --no-edit <v49.2.0 发布提交> <v49.2.0 实现提交>`（新→旧；撤发布提交 + v49.2.0 实现；哈希**待回填**；等价于 `65e73b6` 的代码 / 产物 / PWA 三件 = v49.1.1 树）。v49.2.0 的文档提交只动文档，是否一并 revert 可按文档口径决定（保留则文档仍描述 v49.2.0，可作历史）。
  - 或手工恢复：`git checkout 65e73b6 -- src index.html tools/ci-smoke.mjs manifest.json sw.js package.json` 并新增回退提交；删除 / 归档 `index.v49.2.0.html`、`dist/TINCAN-v49.2.0.zip`（可保留作历史；根 `sw.js` 的 `CORE` 不应再列 `./index.v49.2.0.html`——`git checkout 65e73b6 -- sw.js` 即回到 v49.1.1 的 `CORE`）。
  - **`index.v49.1.1.html` 与 `dist/TINCAN-v49.1.1.zip` 不得删除**；`index.v49.1.0.html`、`index.v48.1.0.html` 与更早版本入口 / 包保留不动。
  - **`src/` 必须整体回退**：v49.2.0 把 15 个模块 + `00-core` 改为 A–E（GL 底板 / billboard / 私有流 / 手柄相机 / 触屏 yaw）；只回退 `index.html` 而不把 `src/` 一起退回，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）。
  - **CI 锚点必须一起回退**：`tools/ci-smoke.mjs` 在 v49.2.0 已改为 `EXPECTED_VERSION='v49.2.0'` / `EXPECTED_INDEX_SHA256=9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB` / `EXPECTED_INDEX_BYTES=1199241`；回退到 v49.1.1 须回到 `v49.1.1` / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4` / `1189091`。
- **方式 B（硬回退，需 force-push，不推荐）**：`git reset --hard 65e73b6 && git push --force-with-lease origin main`（会丢弃 v49.2.0 全部提交；`main` 已推送，协作者会受影响）。
- 推送后 Pages 约 40–90 秒重建；核对 `index.html`、`manifest.json`、`sw.js`、`index.v49.1.1.html` 与 Actions `smoke` / `pages build and deployment`（**v49.2.0 发布后的 run 编号待回填**；v49.1.1 发布时的 run 为 `smoke` `53170322093` / `pages build and deployment` `53170320422` / Pages `built@54d1e53`）。
- **GitHub Release / tag**：v49.1.1 的 Release 与资产保持不动；v49.2.0 若已发布、需要下线时 `gh release delete v49.2.0 --yes`，tag `git push origin :refs/tags/v49.2.0`（若打了 tag）；仓库描述同步回 v49.1.1 文本（`TINCAN 铁罐 v49.1.1 — free-look camera (360° orbit + playable tilt 0–85°, X for 180° underside showcase), evolutions, custom challenge codes; daily 2.0, weekly, Boss Rush, endless, gamepad menus`）。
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
- **v49.2.0 已发布实数（供下线 / 回填核对，发布后回填）**：发布提交 **待回填**；`index.v49.2.0.html` **待回填**；`dist/TINCAN-v49.2.0.zip` **待回填**（字节 / SHA-256 / 条目数）；Actions `smoke` run **待回填**、`pages build and deployment` run **待回填**；GitHub Release `v49.2.0` published **待回填**；线上 curl **待回填**；线上冒烟 **待回填**；性能 / r1 **已填**：性能 1 轮 60 s（`v49.2-final-a-r1`）avgFps 235.5、calls 均 85.1、tris 均 10,487.3、pageErrors 0（与基线持平）；r1 16 步 / 18 套件 / 1,421 条全过（`allOk=true`）——见 `docs/perf/PERF_SUMMARY_v49.2.0.md` 与 `docs/RELEASE_NOTES_v49.2.0.md`。

## 5. 回退的副作用（如实披露）

- 回退到 v49.1.1 会**带回**：视觉对 `grnd()` 的泄漏（拖相机 / 缩放 / 重排消耗玩法随机数；GL 尘 / 爆炸扰动玩法流；同种子 gl1 vs gl0 可能不一致）、触屏右摇杆瞄准漏 YAW 变换、无手柄相机绑定（LB 修饰键）、GL 看板零厚 / 底面透出顶面贴图 / 板外纯色 / 无雾、5 类 FX 贴地变形 —— 即 v49.2.0 修掉 / 补齐的全部项。
- 回退到 v49.1.1 后 `tincan.guide.camTip=2` 仍在：不重弹提示；再次升级到 v49.2.0 时同样跳过。
- itch 不受影响（停留 v49.1.0）；回退后 v49.1.0 仍是 itch 最后同步版本这一事实不变。
