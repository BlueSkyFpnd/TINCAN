# ROLLBACK v49.1.0

> 若 v49.1.0 出现回归，可回退到 **v48.1.0**（线上仍为 v48.1.0）。v48.1.0 的入口（`index.v48.1.0.html`）、发布包（`dist/TINCAN-v48.1.0.zip`）与 GitHub Release `v48.1.0` 均保留。
> v48.1.0 的发布提交为 `27e17d1`（`27e17d18798b34025449b295c8a84bae8c2e3a3b`），记录在 `docs/project/RELEASE_RECORD_v48.1.0.md` 与 `docs/ITCH_PAGE.md` §21；也可在 `git log --oneline` 找 `Release TINCAN v48.1.0 …`。
> v49.1.0 当前为**发布候选（local-ready）**：候选内容基线 `92331ac`（HEAD `92331ac6811dab9d10b9e247690b4fc5c9f9f0bd`，未 push，ahead 16；`origin/main` = `f051594`，线上 v48.1.0）；**发布提交哈希待回填**（发布提交只动根 `manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html` / `dist/TINCAN-v49.1.0.zip` / `docs/project/RELEASE_RECORD_v49.1.0.md`，不改 `src/` 与 `index.html`）。
> 提交链：`f051594`（线上 v48.1.0 收尾）→ `fadf2b5` → `a5a0303` → `19b0e0f` → `9c73dd3` → `b3f6d04` → `a97e0d2` → `1dbb11e` → `f160f03`（v49.0.0 内容包候选，**从未单独发布**）→ `39848a8`（v49.0.0 文档）→ `8948ee8`（v49.1 D0 编号让位：新增 `62-v491-freelook.js` 占位，原 `62-main-loop.js` → `63-main-loop.js`，63→64 模块）→ `7e6145c`（自由视角实现：yaw 360°、中键拖动、滚轮、Q/E/R/T、双击复位、HUD、首用提示、yaw 滑条 360°；10 files，+554 / −36）→ `c19410c`（bump v49.1.0 + ci-smoke 锚点）→ `404ef76`（dirty / `refreshView()` 收尾修正；冒烟 37/37）→ **`45e3cc4`（俯仰 360°：tilt 归一 [0,360) 环绕、看板底面转台视角；GL 轨道相机 + 底面光照 + 地板 DoubleSide；2D 带符号投影 + 绝对半径 + 反序排序 + 绝对墙贴图；设置 tilt 滑条 0..360；19 files，+207 / −175）** → **`92331ac`（俯仰 360° 首用提示文案 + ci-smoke 锚点 + 全部文档初稿；20 files，+789 / −132）** → 发布提交（待回填）。
> **关于「回退到 v49.0.0」**：v49.0.0 只是本地内容包候选（`f160f03`，1,163,215 B / 63 模块 / SHA-256 `92A62861…3605`），**从未发布**——GitHub Pages、Release、itch 上都不存在 v49.0.0；回退到它没有线上意义（既没有入口副本，也没有发布包）。要把「自由视角」单独撤掉而保留 v49.0.0 内容，只需在本地做第 6 节的 `git revert`（结果等价于 `39848a8` 的树），无需发布。

## 1. 玩家侧（回退到 v48.1.0）

- 使用 `index.v48.1.0.html`（**1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`），或下载 Release `v48.1.0` 的 `TINCAN-v48.1.0.zip`（**1,215,716 字节**，SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`）。
- 离线玩家解压 v48.1.0 包打开 `index.html`（或 `index.v48.1.0.html`）；itch 上 v48.1.0 的 HTML5 包为 `tincan-html5-v48.1.0.zip`（**1,143,697 字节**，SHA-256 `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`），可回传该包；itch 离线包即 `dist/TINCAN-v48.1.0.zip`（同上）。
- **PWA 缓存名变化注意点**：若 v49.1.0 已发布（缓存名 `tincan-v49.1.0`），回到 v48.1.0 页面后刷新一两次完成 Service Worker 切换——**缓存名从 `tincan-v49.1.0` 回到 `tincan-v48.1.0`**（`sw.js` 的 `CORE` 回到 v48.1.0 入口列表 `./index.v48.1.0.html`），旧缓存 `tincan-v49.1.0` 在 activate 时被清除。若单次刷新后版本号仍显示 v49.1.0，再刷新一次，或在 DevTools → Application → Service Workers 里 Unregister 后重载。两个缓存名不同、不会互相复用。
- **候选阶段注意**：当前仓库根 `manifest.json` / `sw.js` / `package.json` 仍是 v48.1.0（发布提交前），候选期线上本来就没有 `tincan-v49.1.0` 缓存；若 v49.1.0 发布后再回退，按上面的缓存名切换说明操作。

## 2. 仓库 / Pages 回退（发布后）

- **方式 A（推荐，可追溯）**：`git -C "C:\DSH Game\github-publish" revert --no-edit <v49.1.0 发布提交>`（**待回填**）后 `git push origin main`；或把以下文件恢复到 v48.1.0 发布提交（`27e17d1`）或其后的文档回填提交（`47bd2e3` / `f051594`）再提交：
  - 必要：`index.html`、`manifest.json`、`sw.js`、`package.json`、`tools/ci-smoke.mjs`、`src/`（整棵，含 `src/js/`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`）、`README.md`、`README.en.md`。
  - 删除 / 归档：`index.v49.1.0.html`（可保留作历史，v48.1.0 的 `index.html` 不引用它）、`dist/TINCAN-v49.1.0.zip`（可保留）、`docs/*_v49.1.0.md` 与 `docs/*_v49.0.0.md`（可保留，仅影响说明口径）。
  - 文档（可选）：`docs/RELEASE_NOTES_v49.1.0.md`、`docs/CHANGELOG_v49.1.0.md`、`docs/KNOWN_LIMITATIONS_v49.1.0.md`、`docs/ROLLBACK_v49.1.0.md`、`docs/perf/PERF_SUMMARY_v49.1.0.md`、以及 v49.0.0 的五份同名文档、`docs/GAMEPLAY_zh.md`、`docs/ENGINEERING_zh.md`、`docs/ITCH_PAGE.md`、`docs/project/RELEASE_RECORD_v49.1.0.md`。
  - **`index.v48.1.0.html` 与 `dist/TINCAN-v48.1.0.zip` 不得删除**；更早版本入口 / 包（`index.v48.0.0.html` 等）保留不动。
  - **`src/` 必须整体回退**：v49.1.0 的 `src/` 是 **64 模块**——`60-v49-evolve.js`（147 行 / 8,132 B）、`61-v49-custom.js`（421 行 / 17,898 B）、`62-v491-freelook.js`（243 行 / 12,311 B）为全文实现，`63-main-loop.js`（112 行 / 4,357 B）为主循环；v48.1.0 是 **61 模块**（`57-v481-gamepad` / `58-v481-share` / `59-v48-themes` 占位 / `60-main-loop`，无 60–62 v49 模块）。只回退 `index.html` 而不把 `src/` 一起退回，`node tools/build.mjs --check` 与 `tools/build.test.mjs` 会失败（构建一致性的设计行为）；若走「删文件」式回退请整体 `git revert` 或恢复到 v48.1.0 的树。
  - host 改动随之消退：`07`（`evos: []`）、`08`（custom 条件 + v49.1 的 `camNormYaw / camYawDelta / camNormTilt / updateCamDamping` 新逻辑 / 中键 / 滚轮）、`17`（`v49EvoCheck`）、`18`、`19`、`27`、`31` / `35`（custom 条件）、`02`（`applyYaw` 回到 ±60° clamp、`applyTilt` 回到 0–55° clamp、去 `TILT_DEG / COS_TA`）、`36`（yaw / tilt 滑条回到旧范围与直接写入）、`52`（去 `v491DrawCamHud`、`dl.sort` 回单向、半径回 `COS_T`）、`21 / 23 / 24 / 03 / 07 / 29 / 51`（回 `COS_T` 半径、墙贴图回旧高度）、`38 / 41 / 45 / 46`（地板单面、固定相机 up、水面反射、固定自上而下光照）、`55` / `56` / `57` / `58`（含 `tincan.guide` 写回旧口径）、`63-main-loop.js` 回到 `60-main-loop.js`（v48.1.0 的 `frame()` 无 `v491CamTick` 一行，无 `?tilt=` 归一）。
- **方式 B（硬回退）**：`git reset --hard f051594 && git push --force-with-lease origin main`（会丢弃 v49 全部提交历史，谨慎；`fadf2b5`…`f160f03`、`39848a8`、`8948ee8`、`7e6145c`、`c19410c`、`404ef76`、`45e3cc4`、`92331ac` 及 v49.0.0 / v49.1.0 文档提交也会一并丢弃）。
- 推送后 Pages 约 40–90 秒重建（`index.html`、`manifest.json`、`sw.js`、`index.v48.1.0.html`）。
- **CI 锚点必须一起回退**：`tools/ci-smoke.mjs` 在候选 `92331ac` 已改为 `EXPECTED_VERSION='v49.1.0'` / `EXPECTED_INDEX_SHA256=09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674` / `EXPECTED_INDEX_BYTES=1180252`；回退到 v48.1.0 时须回到 `v48.1.0` / `4D47D53E…44EE` / `1128095`，否则 Actions smoke 会按设计 FAIL。`node tools/build.mjs --check` 与 `tools/build.test.mjs` 只有在 `index.html` 与 `src/`（`snapshot.json`、`src/manifest.json`、`00-core.js` 的 `VER`、`template.html` 的 `<title>`）**一起**回到 v48.1.0 时才会通过。
- 回退前先 `git fetch origin` 并核对 `git log --oneline origin/main -20`：确认远端 `main` 是否已含 v49.1.0 发布提交（**待回填**）及随后的文档回填提交。

## 3. 存档

- **v48.1.0 读取 v49.1.0 的存档**：
  - `tincan.guide.camTip`（v49.1 新增字段，并入既有 `tincan.guide` 对象）：v48.1.0 的 `tincan.guide` 只用于 `modesTip` 判断，多一个 `camTip` 字段**无害可留**（不报错、不崩、无副作用）；重新升级到 v49.1.0 时若 `camTip=1` 仍在，首用提示不再弹（要再看到提示可清除该字段或站点数据）。
  - `tincan.opt.tilt`：**v49.1.0 存归一值 0..360；v48.1.0 的 `applyTilt` 会把 `OPT.tilt` 夹回 0..55——存档里 >55° 的 tilt 回退后显示为 55°（不崩）**；旧存档 0..55 的原值在 v49.1.0 与 v48.1.0 中都是合法值（默认 33°）。
  - `tincan.opt.yaw`：仍是原字段名与默认值；阻尼期间可能为浮点数，settle 后精确值。**若 yaw 已设到 ±60° 之外，v48.1.0 的 `applyYaw` 会按旧规则 `Math.max(-60, Math.min(60, deg))` 夹回 ±60°**（不崩；回退后视角角度会变，属预期）。`tincan.opt.zoom` 1.0–2.0 旧版即支持。
  - v49.0.0 的 `tincan.custom`（本码最佳）与 `tincan.run.S.evos` 同样被 v48.1.0 忽略（不报错、不崩、无副作用）；回退后进化与自定义挑战在 v48.1.0 中不存在（自然消失）。
- **v49.1.0 未改其它存档**：`tincan.opt / ach / meta / asc / daily / daily.hist / daily2 / weekly / rush / endless / history / lang / guide` 结构与 v48.1.0 一致（仅 `tincan.guide` 多一个 `camTip` 字段、`tincan.opt` 的 yaw / tilt 取值域放开：yaw −180..180、tilt 0..360）；`tincan.run` 仍 `v:2`（只多一个可选 `S.evos`，属 v49.0.0）；custom 局不写 `tincan.run` / `tincan.history`。
- **回退后**：每日 / 周常 / 连战 / 无尽记录、连续 / 周目标、徽章台账照旧由 v48.1.0 读取；`tincan.custom`、`tincan.guide.camTip` 留在 localStorage 中（v48.1.0 不会碰 `tincan.custom`）；再次升级到 v49.1.0 时本码最佳仍在（若键未被清理）；回退期间若在 v48.1.0 里调过视角，`tincan.opt` 会被写回 v48.1.0 的 0..55 / ±60 范围（升级后即为该范围内的值）。
- **不建议删** `tincan.meta`（会丢徽章台账与已购物品）、`tincan.daily`（会丢每日记录）或 `tincan.custom`（会丢本码最佳）；如需彻底回到 v48.1.0 的「干净」状态，可只删 `tincan.custom` 与 `tincan.guide.camTip`（无副作用）。

## 4. Release / tag / itch（发布后回退）

- v48.1.0 的 Release 与资产保持不动；v49.1.0 若已发布，下线：`gh release delete v49.1.0 --yes`；tag：`git push origin :refs/tags/v49.1.0`（或删除对应 ref）。
- itch：把 HTML5 试玩包与离线包回传为 v48.1.0（`tincan-html5-v48.1.0.zip` 1,143,697 字节 / `FB0F4479…DEDAD0`；`TINCAN-v48.1.0.zip` 1,215,716 字节 / `5D177FB5…508C`），页面描述回退到 v48.1.0 版 v7（`v481/launch/ITCH_DESCRIPTION_v7.html`，30,875 字符）；Devlog 可不删，但需在页面注明已回退。
- v49.1.0 的发布数据（**待回填**，发布后写在这里与 `docs/project/RELEASE_RECORD_v49.1.0.md` / `docs/ITCH_PAGE.md` §23）：发布提交、`dist/TINCAN-v49.1.0.zip` 字节 / SHA-256、`tincan-html5-v49.1.0.zip` 字节 / SHA-256、页面描述 v8 字符数、Devlog id / URL、Release digest。回退时以 v48.1.0 的固定值（上文）为准。

## 5. 回退后核验

```powershell
(Get-FileHash "C:\DSH Game\github-publish\index.html" -Algorithm SHA256).Hash
# 期望：4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE
(Get-Item "C:\DSH Game\github-publish\index.html").Length
# 期望：1128095
Select-String -Path "C:\DSH Game\github-publish\sw.js" -Pattern "tincan-v"
# 期望：const CACHE = 'tincan-v48.1.0'
Select-String -Path "C:\DSH Game\github-publish\manifest.json" -Pattern '"name"|"version"'
# 期望：TINCAN 铁罐 v48.1.0 / 48.1.0
Select-String -Path "C:\DSH Game\github-publish\tools\ci-smoke.mjs" -Pattern "EXPECTED_VERSION|EXPECTED_INDEX_SHA256|EXPECTED_INDEX_BYTES"
# 期望：v48.1.0 / 4D47D53E…44EE / 1128095
Select-String -Path "C:\DSH Game\github-publish\src\manifest.json" -Pattern '"version"'
# 期望：v48.1.0（src 一并回退时）；模块数应为 61（node tools/build.mjs --list）
```

- 若只回退 `index.html` / `manifest.json` / `sw.js` / `index.v48.1.0.html` 而保留 `src/`（64 模块）与 `tools/ci-smoke.mjs`（v49.1.0 锚点），`build.mjs --check` 与 `build.test.mjs` 会按设计 FAIL——这是构建一致性的保护，不是运行故障；线上页面（`index.html`）本身可用。
- **根 `manifest.json` / `sw.js` / `package.json` 只在发布时切换**：候选阶段三者仍是 v48.1.0，所以「候选期回退」不需要动它们；**若 v49.1.0 已发布后回退**，须把 `sw.js` 的 `CACHE` 同步切回 `'tincan-v48.1.0'`、`CORE` 回到 `./index.v48.1.0.html`，`manifest.json` name 与 description 回到 v48.1.0、`package.json.version` 回到 `48.1.0`（即恢复到 v48.1.0 发布提交 `27e17d1` 的取值）。
- `docs/project/RELEASE_RECORD_v49.1.0.md` 发布后才存在（**待回填**）；`git revert` 的目标即该发布提交，`git reset --hard` 目标为线上 v48.1.0 收尾提交 `f051594`。

## 6. 本地候选期回退（仅未推送时；撤销「自由视角」，保留 v49.0.0 内容）

- **只撤 v49.1（回到 v49.0.0 候选树）**：`git -C "C:\DSH Game\github-publish" revert --no-edit 92331ac 45e3cc4 404ef76 c19410c 7e6145c 8948ee8`（按新→旧顺序逐个反向应用；结果内容等价于 `39848a8` 的树，HEAD 保留历史）。注意：`revert 92331ac` 会同时撤销该提交里的俯仰 360° 首用提示文案、ci-smoke 锚点与 v49.1.0 文档初稿（`docs/*_v49.1.0.md` 五份新增、README / GAMEPLAY / ENGINEERING / ITCH_PAGE §23 的 v49.1 改动、v49.0.0 文档顶注）——当前工作区若还有未提交的文档修订，请先提交或 `git stash` 再 revert。撤销后应复核：`src/js/62-v491-freelook.js` 不存在、`src/js/62-main-loop.js` 回到原名、`src/manifest.json` 63 模块 / `version` 回到 `v49.0.0`、`tools/ci-smoke.mjs` 锚点回到 `v49.0.0` / `92A62861…3605` / `1163215`、`index.html` 回到 1,163,215 B / `92A62861…3605`；`node tools/build.mjs --check` 与 `node --test tools/build.test.mjs` 应 PASS / 5/5。
- **硬重置**：`git -C "C:\DSH Game\github-publish" reset --hard 39848a8` —— **会丢弃 v49.1 的 6 个提交（`8948ee8` / `7e6145c` / `c19410c` / `404ef76` / `45e3cc4` / `92331ac`）**（`39848a8` 自身是 v49.0.0 文档提交）；**仅限本地未推送的场景**，已推送的 `main` 上不要用（会改写公共历史，须 `push --force-with-lease` 并通知协作者）。若 v49.1.0 文档已作为提交落库，`reset --hard` 会连同这些提交一起丢弃——重置后的工作区回到 v49.0.0 文档状态，v49.1.0 系列文档文件不再存在（如需保留请先另存副本）。
- 本地候选期回退**不需要**改根 `manifest.json` / `sw.js` / `package.json`（三者本来就仍为 v48.1.0）。
- 回退后若要重新带回 v49.1：`git revert` 的逆操作或从 reflog / 备份恢复 `92331ac`；重跑 `node tools/build.mjs --check`、`node --test tools/build.test.mjs`、`node tools/ci-smoke.mjs` 与 `v491/qa/freelook-smoke.mjs`。
- **只撤俯仰 360°、保留 yaw 自由视角**（可选）：`git revert --no-edit 92331ac 45e3cc4` 后再把 `92331ac` 里的提示文案 / 锚点 / 文档按需重新落回（`45e3cc4` 依赖 `404ef76` 的相机通道，反向应用顺序必须先 `92331ac` 再 `45e3cc4`）；回退后的 `applyTilt` 会把 `OPT.tilt` 夹回 0..55（存档里 >55 的 tilt 显示为 55，不崩）。
