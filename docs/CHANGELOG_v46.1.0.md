# TINCAN v46.1.0 CHANGELOG

> 发布日期：2026-12-30 · 基线：v46.0.0（保留 `index.v46.0.0.html` 与 `dist/TINCAN-v46.0.0.zip` 可回退）
> 入口：`index.html` = `index.v46.1.0.html`（**846,193 字节**，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`）

## 每日挑战加固
- **每日局禁用跳波**：每日局暂停菜单不显示跳波选择行且屏蔽其点击热区；整备界面隐藏并禁用波次芯片；`jumpTo()` 在每日局直接返回 `false` 兜底。普通模式布局/文本/行为与 v46.0.0 完全一致。
- **`_usedRevive` 持久化**：普通模式 `saveRun()` 写入 `tincan.run.S.usedRevive`，`restoreRun()` 恢复（旧档缺字段按 `false`）。复活后刷新再续玩，`no_revive_wave5`（铁壁新兵）不会误解锁。
- **每日历史保留 7 天**：新增 `tincan.daily.hist`（数组，最多 7 条 `{date,best,runs,lastScore}`，升序）：跨日时先把旧 `tincan.daily`（`runs>0 || best>0`）归档（同日去重、截断 7 条）再重置今日；旧档缺 `hist` 视为空。每日结算副标题新增「近 7 日最佳 / 7-Day Best」。
- **复制成绩按钮**：每日结算页新增独立按钮「复制成绩 / Copy Result」（三按钮布局：重开今日挑战 / 复制成绩 / 返回标题）；优先 `navigator.clipboard.writeText`，失败走隐藏 textarea + `execCommand('copy')`，最终失败弹双语提示；成功 toast「已复制成绩文案 / Result copied」。复制文案示例（中文）：`TINCAN 每日挑战 YYYYMMDD · 第 N 波 · 得分 S · 今日最佳 B · https://blueskyfpnd.github.io/TINCAN/`；英文：`TINCAN Daily Challenge YYYYMMDD · Wave N · Score S · Best B · <url>`。
- 新文案 5 条进入 `V46_TXT` + 内联 EN 词典（`?lang=en` 无中文残留）。

## 性能 P1/P2（换波整备阶段重建优化）
- `mapVer` 地图代次（`setTile` / `newGrid` / `remapGrid` / `fit`）：只标记真正的结构变化。
- `glUpdateWalls` 签名脏检查：实例矩阵仅在 grid/theme/质量变化时重建（常态 work 0.02–0.12 → ≈0ms/帧）。
- `glBuildDeco`：BFS 候选距离改用 `Float64Array` + `nearSq` 平方距离增量（函数耗时 188–204 → 1–4ms）；deco 几何缓存。
- `buildArtFloorCanvas` 拆出 `buildArtFloorBase`（主题静态底缓存）+ 合成器；静态底 `willReadFrequently`；细节贴图按主题缓存；首建预热 5 主题底与细节图（仅 forge 画风路径）。
- **实测（60s live，2560×1600，Chrome 159，RTX 4060 Laptop D3D11，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43）**：
  - 换波整备（between）暂停：基线 5 次/轮、总 1081–1485ms、单次最大 367–381ms → 优化后 **3 / 4 / 5 次，总 149 / 192 / 232ms，单次最大 64 / 60 / 56ms**。
  - avgFps **236.37 / 235.81 / 235.97**；p99.9 **33.3 / 37.4 / 37.4ms**；play 暂停 3/5/6 次（含采样早期一次性 184–203ms，与基线同类）；pageErrors 0/0/0。
  - Lead 合并 A+C 后复测 1 轮：avgFps **236.08**、p99.9 **37.5ms**、max 200.2ms、零 page error。
- **画面等价**：11 波中 10 波 deco/walls/detail/材质逐字节相等；theme3 wave17 仅地面合成 1 像素 ±1 LSB。整帧 GL 差 234/128/133px（max 14/14/18）与基线自拍噪声同级（106px/max14）。**说明**：v46.0.0 基线的 `wallRust` 实例色实际未生效（均匀锈带）；为与基线一致，候选去掉 `wallRust.setColorAt(...)` 写入（不再创建 instanceColor）；`instanceColor=null` 对照 vs 基线 0 像素差。
- 代价：首屏预热使 loadMs 净增约 0.2–0.3s；新增约 23.5MB CPU 画布/纹理缓存；未种子局随机序列有变化（每日/`?seed=` 不变）；2D 回退不走本项目。

## 验证
- `v46.1/daily/qa.mjs`：**87/87 PASS**（Lead 独立复跑 62.3s；合并候选复跑 57.0s 仍 87/87）。
- `v46/i18n/qa_i18n.mjs`（适配 v46.1 标题版本与 7-Day Best/Copy Result 断言）：合并候选 **132/132 PASS**（59.0s）。
- `tools/ci-smoke.mjs`（v46.1.0 锚点）：本地 **PASS=13 WARN=0 FAIL=0**（exit 0，9.3s）。
- 普通模式 RNG/数值/文本集合与 v46.0.0 基线逐字节一致；旧存档兼容。

## 兼容性
- 新增存储键：`tincan.daily.hist`；`tincan.run.S.usedRevive` 字段（旧档缺省 false）。其余键与 v46.0.0 一致。
- 回退：保留 `index.v46.0.0.html` 与 `dist/TINCAN-v46.0.0.zip`；见 [docs/ROLLBACK_v46.1.0.md](ROLLBACK_v46.1.0.md)。
- 已知限制见 [docs/KNOWN_LIMITATIONS_v46.1.0.md](KNOWN_LIMITATIONS_v46.1.0.md)。
