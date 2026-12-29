# TINCAN v46.0.0 发布说明

> 发布日期：2026-12-30 · 类型：功能迭代（玩法/记录层）+ 性能修复 + 工程化
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN

## 这一版带来什么

### 1. 每日挑战
标题界面新增「每日挑战」：以本地日期作种子，固定普通难度、第 1 波，当天每次进入都是同一随机流。记录今日最佳/次数/最近分数（`tincan.daily`），跨日自动重置；结算页显示今日最佳并可一键重开。**不触碰普通模式的最高分与续玩档。**

### 2. 成就（9 个）与战绩面板
- 成就：首战告捷、铁壁新兵、十波老兵、要塞克星、百人斩、火力全开、改装大师、每日一练、二十连捷。解锁时左上轻量提示，标题「成就」面板可查看 n/9 与解锁时间。
- 战绩：最近 10 局（普通/每日、波次、分数、击杀、难度），标题「战绩」面板查看；「继续第 N 波」不重复记同一局。

### 3. 中英双语
设置 → **Language / 语言** 一行切换中文/English，立即生效并记住（`tincan.lang`，默认中文）；`?lang=en|zh` 可临时覆盖。标题、设置、车库、卡牌、教程、结算、每日挑战、成就、战绩、Boss 横幅、提示等全部界面文案已英文化（364 条可译文案）。

### 4. 性能：战斗内长帧尖峰修复
- 根因：碎砖触发整张地面贴图重烘焙 + O(n²) 装饰重排（同帧同步，125–270ms）。
- 修复：烘焙签名改用波次代次，碎砖不再重烘焙。
- 实测（60s live，2560×1600，RTX 4060 Laptop）：**p99.9 141.7–237.5ms → 41.7ms；avgFps 183.6–206.8 → 228.4**；换波整备阶段的主题重建（260–383ms）仍存在（下一步 P1）。

### 5. 工程
- GitHub Actions 无头冒烟（`smoke.yml`）守护入口哈希、标题、无报错、进入 play、渲染存活。
- `v44.1.0` 已建立 GitHub Release；本版 `v46.0.0` 同步发布 Release 与 zip 包。
- PWA 升级：`sw.js` 缓存 `tincan-v46.0.0`，`manifest.json` 版本与 `start_url` 更新为 `./index.html`。

## 验证摘要

| 验证 | 结果 |
|---|---|
| 线路 A QA（真实鼠标/键盘/触屏事件，1280×720 与 844×390） | **68/68 PASS**（Lead 独立复跑 30.4s 通过） |
| 线路 B 双语 QA（英文无中文残留、切语言持久化、无溢出/报错） | **132/132 PASS**（合入 perf 补丁后复跑仍 132/132） |
| 普通模式回归（`?auto=1&gl=1&wave=1&seed=43`） | 进入 play、零异常；RNG/数值签名与 v44.1.0 逐字节一致 |
| 性能复测（修复后，60s live，2560×1600） | avgFps 228.36、p99.9 41.7ms、max 383.3ms、pageErrors=0 |
| CI 无头冒烟（本地） | 修复后待 Lead 跑最终常量版本并记录（见 Release 记录） |
| `github-publish/index.html` | 831,718 字节，SHA-256 `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2` |

## 兼容性与回退
- 旧入口 `index.v44.1.0.html`、旧包 `dist/TINCAN-v44.1.0.zip`（SHA-256 `EB446D7A…ADEF42`）保留；回退步骤见 `docs/ROLLBACK_v46.0.0.md`。
- 已知限制与残余问题见 `docs/KNOWN_LIMITATIONS_v46.0.0.md`；性能剖析全文见 `docs/perf/PERF_REPORT_v46.md`。
- 许可证：MIT（Copyright (c) 2026 BlueSkyFpnd）；Three.js MIT（`vendor/THREE-LICENSE.txt`）。
