# TINCAN v46.0.0 CHANGELOG

> 发布日期：2026-12-30 · 基线：v44.1.0（保留原入口 `index.v44.1.0.html` 与发布包）
> 入口：`index.v46.0.0.html` = `index.html`（831,718 字节，SHA-256 `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2`）

## 新增

### 每日挑战（Daily Challenge）
- 标题界面新增「每日挑战」主按钮（按钮下方显示「今日最佳 N」）；点击即以本地日期 `YYYYMMDD` 为种子开局，固定 **普通难度**、**第 1 波**，跳过新手引导，当天所有人/每次进入的随机流一致。
- 新存档键 `tincan.daily`：`{ date, best, runs, lastScore }`；结算页显示「每日挑战 · 今日最佳 N」/「今日新纪录」，按钮为「重开今日挑战」与「返回标题」。
- 每日挑战**不写入** `tincan.best`（不影响普通最高分）、**不写入也不清除** `tincan.run`（不影响普通续玩档）；刷新页面即重新开始当日挑战。

### 成就系统（9 个）
- 成就：首战告捷（首次清波）、铁壁新兵（不复活到达第 5 波）、十波老兵（到达第 10 波）、要塞克星（首次击败 BOSS）、百人斩（累计击杀 100）、火力全开（单局 5000 分）、改装大师（单局 5 张升级卡）、每日一练（完成一次每日挑战）、二十连捷（到达第 20 波）。
- 新存档键 `tincan.ach`：`{ unlocked: {id: 时间戳}, kills: 累计击杀 }`；首次解锁时在左上 HUD 下方弹出轻量 toast（不拦截输入、不遮挡中央横幅/预警），重复达成不重复提示。
- 标题界面「成就」按钮打开面板：显示 n/9、已解锁/未解锁、解锁时间；宽屏两列/窄屏单列；点击关闭按钮、面板外区域或按 Esc/P 可关闭。

### 战绩（对局记录）
- 新存档键 `tincan.history`：保留最近 10 局（新→旧），字段 `{ts, date, run, mode:'normal'|'daily', wave, score, kills, diff}`；普通模式「继续第 N 波」后再次结束只原地更新同一条，不重复追加。
- 标题界面「战绩」按钮打开面板：日期/模式/波次/分数/击杀/难度六列，无记录时显示空态。

### 中英双语（简体中文 / English）
- 设置面板新增 **Language / 语言** 一行：点击即时切换并保存到 `localStorage['tincan.lang']`（默认中文）；`<html lang>` 与 `document.title` 同步；`?lang=en` / `?lang=zh` 可仅对本次加载覆盖。
- 全站可见文本本地化：标题、设置（含全部设置项与说明）、改装车间、升级卡、整备/结算、每日挑战、成就、战绩、提示条、Boss 横幅、教练/教程提示、旋转提示等；共提取 413 处中文、去重 383 条（364 条可译文案 + 19 条内部内容）。
- 英文版面适配：`cnFit` 无溢出；修复了设置面板在紧凑小窗下的行高溢出、英文教程底部提示压按钮、小横屏 BEST 压按钮、toast 与提示条重叠、车库缩略图与文字区宽度等问题。

### 性能修复（P0）
- 根因：子弹打碎 BRICK 后 `floorSig` 因含整张 grid 的哈希而变化，下一帧在战斗帧内**同步整图重烘焙**地面贴图并执行 `glBuildDeco` 的 O(n²) `minDistToChosen` 采样（单次 125–270ms）。
- 修复：`glEnsureTextures()` 的地面烘焙签名改用波次代次 `S.wave`——碎砖不再触发整图重烘焙/装饰重排。
- 效果（同一口径 60s live，2560×1600，demo seed 43，RTX 4060 Laptop D3D11）：修复前 clean 3 轮 avgFps 183.6–206.8、p99.9 141.7–237.5ms、max 333–358ms，play 态暂停 50–62 次共 6.65–11.85s；修复后 1 轮 avgFps 228.4、p99.9 41.7ms、max 383.3ms，剩余长帧主要出现在换波/换主题的 between 整备阶段（约 260–383ms，5 次），战斗中的碎砖尖峰消失。
- 视觉代价：被毁砖块的 5px 墙根 AO 残留至本波结束；A/B 同帧对比 515 像素差 ≥3/255、最大 9/255，肉眼不可见。
- 完整剖析与后续 P1/P2 建议见 [docs/perf/PERF_REPORT_v46.md](perf/PERF_REPORT_v46.md)。

### 工程 / 发布
- 新增 GitHub Actions 无头冒烟（`.github/workflows/smoke.yml` + `tools/ci-smoke.mjs`）：windows-latest + Node 22 + headless Chrome；校验 index.html 哈希/大小、标题、无异常、`S.mode==='play'`、`S.wave===1`、GL 与 rAF 存活。
- GitHub Release `v44.1.0` 已上线（资产 zip 541,510 字节，digest 与本地一致）；v46.0.0 Release 随本次发布创建。
- `manifest.json` 与 `sw.js` 升级到 v46.0.0（缓存名 `tincan-v46.0.0`，`CORE` 含 `./index.html` 与 `./index.v46.0.0.html`，`start_url` 为 `./index.html`）。

## 兼容性
- 旧存档键 `tincan.opt / tincan.run / tincan.pins / tincan.best` 格式与读取逻辑不变；旧版本存档继续可用；新增键缺失/损坏时按空处理。
- 普通模式的玩法数值、RNG 序列与 v44.1.0 逐字节一致（A 线 QA D5 对比）；`?auto=1&gl=1&wave=N&seed=N&ff=N&demo=1&perf=N&tut=1` 等参数行为不变。
- `index.v44.1.0.html` 与 `dist/TINCAN-v44.1.0.zip` 保留，可回退（见 [docs/ROLLBACK_v46.0.0.md](ROLLBACK_v46.0.0.md)）。

## 已知限制
见 [docs/KNOWN_LIMITATIONS_v46.0.0.md](KNOWN_LIMITATIONS_v46.0.0.md)。
