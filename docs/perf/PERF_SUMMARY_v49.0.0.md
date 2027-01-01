# TINCAN v49.0.0 性能复测摘要

> 注：v49.0.0 内容/玩法包候选**未单独发布**，其全部内容已包含在 v49.1.0 中；本页记录的候选指纹（1,163,215 B / 92A62861…3605 / 63 模块）对应 v49.0.0 候选时点，不再等于当前 HEAD；v49.1.0 的最终说明、验证与发布记录以 v49.1.0 系列文档为准。

> 日期：2027-01-01 ｜ 版本：**v49.0.0（发布候选 / local-ready）** ｜ 被测：`C:\DSH Game\v49\release\index.html`（= `github-publish/index.html`，**1,163,215 B**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`，63 模块）
> 状态：**两轮 60 s live 采样已完成**（r1 = `v49-release`，r2 = `v49-release-b`，背靠背两轮）。结论：**与 v48.1.0 基线持平、无可见回归**（见 §3）。
> 工具（沿用）：`v46.1/perf/perf-spike.mjs`（60 s live，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159.0.8154.113 headless，头显 GPU = NVIDIA GeForce RTX 4060 Laptop D3D11，24 核 / 32 GB，profile 开）
> 记录：`v49/perf/raw/v49-release-r1.{raw,summary,cpuprofile}`（startedAt 2027-01-01T12:50:17.724Z，elapsed 68.30 s）与 `v49-release-b-r1.{raw,summary,cpuprofile}`（12:51:31.475Z，68.47 s）。
> 说明：本文件首版由文档线写于候选阶段（全部「待回填」），现由 Lead 按两轮 `*.summary.json` 的实测实数回填。

## 1. 60 s live 对比

| 指标 | v48.1.0 round 1 | v48.1.0 round 2 | v49.0.0 round 1（`v49-release`） | v49.0.0 round 2（`v49-release-b`） |
|---|---|---|---|---|
| avgFps（采样期） | 234.37 | 235.53 | **235.73** | **235.65** |
| frame dt p50 / p95 / p99 | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms |
| p99.9 frame dt | 50.0 ms | 41.7 ms | **37.5 ms** | **37.5 ms** |
| max frame dt | 166.7 ms | 170.7 ms | 204.1 ms | 191.7 ms |
| work mean / p50 / p99 / max | 1.83 / 1.7 / 3.2 / 168.2 ms | 1.53 / 1.4 / 3.0 / 171.7 ms | 1.68 / 1.5 / 3.0 / 205.2 ms | 1.63 / 1.5 / 3.1 / 192.0 ms |
| gap mean / p50 / p99 / max | 2.43 / 2.4 / 3.5 / 16.6 ms | 2.7 / 2.8 / 3.5 / 36.8 ms | 2.55 / 2.6 / 3.4 / 12.9 ms | 2.60 / 2.7 / 3.4 / 48.6 ms |
| 帧数（sampledMs） | 14,085（60,098.3 ms） | 14,154（60,094.1 ms） | 14,166（60,094.1 ms） | 14,161（60,094.0 ms） |
| 抵达波次 / 击杀 / 分数（60 s 末） | wave 7 / 40 / 1,077 | wave 6 / 31 / 749 | wave 6 / 30 / 765 | wave 6 / 30 / 752 |
| 采样内模式分布（play / between / cards） | 53,940.9 / 6,063.0 / 35.7 ms | 54,971.4 / 5,040.5 / 27.6 ms | 54,972.4 / 5,032.3 / 27.0 ms | 54,970.3 / 5,037.3 / 24.4 ms |
| 长帧（>50 ms） | 14 个 | 7 个 | 5 个（58.4 / 204.1 / 58.4 / 50.1 / 54.2 ms） | 6 个（58.3 / 191.7 / 50.3 / 50.1 / 50.1 / 79.1 ms） |
| longtasks（>50 ms） | 14 | 8 | 6（205 / 52 / 62 / 53 / 50 / 57 ms） | 4（192 / 51 / 50 / 79 ms） |
| heap max（min） | 29.39 MB（13.97） | 28.77 MB（13.78） | 29.13 MB（12.69） | 28.05 MB（13.67） |
| pageErrors / probeErrors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| loadMs | 5,026 | 4,725 | 5,526 | 5,753 |

说明：
- 两轮 v49.0.0 均为空载背靠背采样（r1 12:50:17Z、r2 12:51:31Z 启动），采样期均停留在 `play`（wave 1→6，`modeMs.play ≈ 54.97 s`），未进入浮层 / 结算 / 成绩卡路径。
- `max frame dt` 两个数（204.1 / 191.7 ms）对应 longtasks 列表里的首帧 205 / 192 ms（加载后次轮尖峰，`i≈0` 处）；v48.1.0 基线同样有 166.7 / 170.7 ms 的单帧 outlier。p99.9 由 37.5 ms（= 60Hz 两帧间隔量级）封顶，长帧计数 5 / 6 个（含首帧尖峰与 50–58 ms 稀疏帧），无连续劣化。

## 2. v49.0.0 新增内容的每帧开销（静态审阅；两轮采样未见对局内回归）

- **进化（`v49EvoCheck`）**：只在 `clickCard()` 选卡结算后调用一次，遍历 8 条 `V49_EVOS`（已含 `S.evos` 即跳过；空态立即返回 `[]`，不写 `P` / `taken`）；未触发时对局每帧零新增开销。触发时一次 `clampStats()`、两次 `taken` 赋值、一次 `v46Toast`、一次 `ring()`；不写 `flashA`、不新增 SFX。
- **选卡表头（`v49EvoHeader`）**：仅在 `S.evos` 非空且 `drawCards()` 绘制选卡屏时多画一行 `cnFit`；无进化时 draw 调用序列与 v48.1.0 完全一致（`qa_v49_evolve` F2：fillText 文本序列 === D0 基线；F3：普通 Heat0 载入 / +120 帧 / 累计 +540 帧状态签名逐字节 === D0 基线）。
- **自定义挑战码（`61-v49-custom.js`）**：编解码 / 精选 / 随机 / 本码最佳为纯函数，只在浮层、开局、结算、摘要 / 分享卡路径调用；浮层 DOM 按钮只在 `v48Modal==='code'` 时存在。对局内 play 每帧路径无新增调用（`v48Mod()` 等既有函数未改）。
- 采样期两轮均停留在 `play`，未进入浮层 / 结算；因此本轮实测证明的是「对局内不回归」，v49 新增 UI 路径的开销按静态审阅评估为一次性 / 非每帧。

## 3. 结论

**与 v48.1.0 持平、无可见回归。**
- avgFps **235.73 / 235.65**（v48.1.0 234.37 / 235.53；+0.58% / +0.05%）；两轮彼此差 0.03%。
- frame dt p50 / p95 / p99 与基线相同（4.2 / 4.3 / 4.3 ms）；**p99.9 37.5 / 37.5 ms**（v48.1.0 为 50.0 / 41.7 ms，回到 v48.0.0 的 37.4 ms 水平）。
- max frame dt 204.1 / 191.7 ms（基线 166.7 / 170.7 ms）：单帧 outlier，对应 longtasks 6 / 4（首帧 205 / 192 ms 属加载后首轮尖峰，其余为 50–79 ms 稀疏帧），两轮间同量级，非连续劣化。
- work mean **1.68 / 1.63 ms**（基线 1.83 / 1.53 ms）、work p99 3.0 / 3.1 ms（基线 3.2 / 3.0）、gap mean 2.55 / 2.60 ms（基线 2.43 / 2.7）。
- heap max **29.13 / 28.05 MB**（基线 29.39 / 28.77 MB）；**pageErrors 0 / 0、probeErrors 0 / 0**；loadMs 5,526 / 5,753 ms（基线 5,026 / 4,725 ms；属冷启动加载时序波动，不影响采样期帧率）。
- 判定：**接受**——v49 不引入对局内每帧开销，观测差异均在既有轮间波动范围内（p99.9 甚至优于 v48.1.0 两轮）。

## 4. 复现

- 命令：`node "C:\DSH Game\v46.1\perf\perf-spike.mjs" --rounds=1 --sec=60 --warm=2 --tag=v49-release --out-dir="C:/DSH Game/v49/perf/raw" --index-override="C:/DSH Game/v49/release/index.html" --url-query="demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge"`（第二轮 tag 改 `v49-release-b`）。
- 原始数据：`v49/perf/raw/v49-release-r1.{raw.json,summary.json,cpuprofile}`（2,490,358 B / 7,041 B / 665,969 B）与 `v49-release-b-r1.{raw.json,summary.json,cpuprofile}`（2,490,661 B / 6,932 B / 650,573 B）；被测 `v49/release/index.html` 与 `github-publish/index.html` 同字节（1,163,215 B / `92A62861…3605`）。
- 说明：本文件写于发布候选阶段；发布提交 / Release 资产 / Pages / itch 数据见 `docs/project/RELEASE_RECORD_v49.0.0.md` 与 `docs/ITCH_PAGE.md` §22（发布时回填）。
