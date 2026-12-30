# TINCAN v47.2.0 性能复测摘要

> 日期：2026-12-30 ｜ 被测：`C:\DSH Game\github-publish\index.html`（最终候选 989,736 B，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`）
> 工具：`v46.1/perf/perf-spike.mjs`（60s live，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159.0.8154.113 headless，RTX 4060 Laptop D3D11，24 核 / 32 GB）
> 记录：**空载复测** `v48/v472/perf/raw/v47.2-release-b-r1.{raw,summary}.json`（tag `v47.2-release-b`，round 1，startedAt 2026-12-30T15:39:59Z，采样 60s，loadMs 4671，elapsedSec 67.56）；**首跑** `v47.2-release-r1.*`（tag `v47.2-release`，startedAt 2026-12-30T15:37:48Z，loadMs 5731，elapsedSec 68.47）受环境争用，见 §3。

## 1. 60s live 对比

| 指标 | v47.1.0 基线 | v47.2.0（最终候选，空载复测） |
|---|---|---|
| avgFps | 235.95 | **236.01** |
| frame dt p50 / p95 / p99 | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms |
| p99.9 frame dt | 37.4 ms | **37.6 ms** |
| max frame dt | 175.1 ms | **166.6 ms**（单帧 i=0：work 3.2ms / outside 163.4ms / gapBefore 55.8ms） |
| work mean / p50 / p99 / max | 1.35 / — / 2.2 / 175.3 ms | 1.35 / 1.2 / 2.6 / 67.5 ms（p99.9 21.7 ms） |
| gap mean / p99.9 / max | 2.88 / 5.4 / — ms | 2.87 / 5.8 / 55.8 ms |
| 帧数 / 抵达波次 / 击杀 / 分数 | 14,175 帧 / wave 7 / kills 35 / score 915 | **14,222 帧** / wave 6 / kills 29 / score 790 |
| 采样内模式分布 | play 53,989.7 ms / between 6,002.2 ms / cards 30.8 ms | play 54,948.7 ms / between 5,060.1 ms / cards 28.0 ms |
| 长帧（>50ms） | 2 个（175.1 外部、58.4 换波） | 6 个（166.6 外部；58.4 / 58.4 / 62.7 / 54.3 / 62.6 换波与波内停顿） |
| longtasks | 3 | 7（168ms ×1，其余 51–69ms） |
| heap max | 28.02 MB（min 12.78 / first 14.6） | 29.52 MB（min 12.67 / first 13.2 / last 16.01） |
| pageErrors | 0 | **0** |

说明：

- 窗口配置与 v47.1.0 基线一致（2560×1600、GL、demo、seed 43、`qlt=2`、`yaw=40`、`art=rustforge`）；v47.1.0 基线数据见 `docs/perf/PERF_SUMMARY_v47.1.0.md`。
- 最大帧 166.6ms 为**单发回调外停顿**（work 3.2ms、outside 163.4ms、gapBefore 55.8ms，出现在第 1 波 i=0，采样最开头），与基线 175.1ms 同类量级；其余 >50ms 帧 54.3–62.7ms 出现在波次切换 / 波内（i=1/1830/3839/8387/12815），属既有换波整备停顿（v46.1 起 56–64ms），work 仅 1.0–2.9ms。
- longFrames50 合计 463ms、work 占比 2.66%；`longtasks` 7 次中 6 次为 51–69ms（换波 / 整备类），1 次为 168ms（与 166.6ms 最大帧同源的启动期停顿）。
- 采样内跑完 wave 1–6（含换波整备与选卡）；**未覆盖第 10 波起 BOSS 战逐帧**（60s demo 本次到第 6 波，v47.1.0 到第 7 波），BOSS 的逐帧开销未单独测量，见 `docs/KNOWN_LIMITATIONS_v47.2.0.md` §八。
- **v47.2.0 新增内容的每帧开销（均为常量级 / 无新增分配的关键路径）**：
  - 手柄：`update(dt)` 首行 `pollGamepad()` 每帧一次，工作区实测 `pollGamepad()` ≈ 0.0018ms/次、`navigator.getGamepads()` ≈ 0.0014ms/次；无手柄时返回空状态（`connected=false`），不写输入状态、不消耗随机数；有手柄时只读轴 / 按键并写 `PAD` 标量。
  - 按键重绑定：`keyFor(action)` 为 `OPT.keys` 查表（既有移动 / 开火 / 冲刺 / 视角 / 扫描线 / 全屏判断处各一次），不新增监听器、无每帧开销。
  - 色弱配色：只在设置切换 / 读档时 `applyCbMode()` 改 `ART.tok.enemyAlert` 并在 GL 下调 `glApplyAlertColors()` 重算 5 个颜色（不重建 GL）；每帧绘制路径只是读取 token 字符串，与 v47.1.0 相同。
  - 减少闪屏：10 处绘制点 `OPT.reduceFlash ? 常量 : (原表达式)` 门控，默认关时表达式逐字符等价；开时反而省去全屏叠层绘制。
  - v47.1.1 BOSS 补丁：只改常量与转场时 `sigCd = min(剩余, P2 间隔)` 一行逻辑，无新增每帧工作。

## 2. 结论

v47.2.0（v47.1.1 BOSS 可见性补丁 + 手柄 + 按键重绑定 + 色弱配色 + 减少闪屏，设置面板 16→19 行）在 60s live 采样中与 v47.1.0 性能持平：avgFps **236.01 vs 235.95**、p99.9 **37.6ms vs 37.4ms**、max **166.6ms vs 175.1ms**、pageErrors **0 vs 0**，无回归。p99.9 的 +0.2ms 与 longtasks 7 vs 3、max 166.6 vs 175.1 均落在单次采样噪声与既有换波停顿范围内（帧数多 47 帧、avgFps +0.06，差异不显著）。长局、BOSS 战逐帧、移动端 / 低端机与 2D 回退性能未测（见 `docs/KNOWN_LIMITATIONS_v47.2.0.md` §八）。

## 3. 首跑异常（环境争用，如实记录）

| 指标 | 首跑（`v47.2-release-r1`） | 空载复测（`v47.2-release-b-r1`） | v47.1.0 基线 |
|---|---|---|---|
| avgFps | 125.78 | 236.01 | 235.95 |
| frame dt p50 / p95 / p99 | 8.3 / 12.3 / 12.6 ms | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms |
| p99.9 frame dt | 70.9 ms | 37.6 ms | 37.4 ms |
| max frame dt | 333.4 ms（i=16：work 2.6 / outside 330.8 ms） | 166.6 ms（i=0：work 3.2 / outside 163.4 ms） | 175.1 ms |
| work mean / p99 / max | 2.11 / 3.3 / 335.7 ms | 1.35 / 2.6 / 67.5 ms | 1.35 / 2.2 / 175.3 ms |
| gap mean / p99.9 | 5.82 / 11 ms | 2.87 / 5.8 ms | 2.88 / 5.4 ms |
| 帧数 / 波次 / 击杀 / 分数 | 7,561 / wave 6 / 29 / 725 | 14,222 / wave 6 / 29 / 790 | 14,175 / wave 7 / 35 / 915 |
| >50ms 长帧 / longtasks | 15 / 14 | 6 / 7 | 2 / 3 |
| heap max | 28.37 MB | 29.52 MB | 28.02 MB |
| pageErrors | 0 | 0 | 0 |

- 判断：首跑是在用户 Chrome 窗口 / 其他活动并行时采集的，帧间隔整体拉长（p50 8.3ms、gap mean 5.82ms，work 本身没有量级变化），属**环境争用**，不是 v47.2.0 的代码回归；同一候选在空载条件下复测恢复到 236.01 / 37.6 / 166.6，与 v47.1.0 基线持平，两次 `pageErrors` 均为 0。原始记录两份都保留，正式结论引用空载复测（`-b-r1`）。

## 4. 复现

- 复测沿用 `v46.1/perf/perf-spike.mjs` 的 60s live 流程；参数与 `v47.2-release-b-r1.summary.json` 的 `config` 一致：`--rounds=1 --sec=60 --warm=2 --seed=43 --width=2560 --height=1600 --profile=1 --tag=v47.2-release-b --out-dir="C:\DSH Game\v48\v472\perf\raw" --index-override="C:\DSH Game\github-publish\index.html" --url-query="demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge"`。采集前关闭其它占用 GPU / CPU 的 Chrome 窗口，避免复现首跑的争用。
- 手柄轮询耗时由 `v48/v472/perf/measure-poll.mjs` 测得（play 态下 `pollGamepad()` 与 `navigator.getGamepads()` 各循环 500 次取均值）。
- 原始数据：`v48/v472/perf/raw/v47.2-release-b-r1.raw.json`、`v47.2-release-b-r1.summary.json`、`v47.2-release-b-r1.cpuprofile`（复测）；`v47.2-release-r1.*`（首跑）。
