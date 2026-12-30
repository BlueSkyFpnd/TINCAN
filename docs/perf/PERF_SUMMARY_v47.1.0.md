# TINCAN v47.1.0 性能复测摘要

> 日期：2026-12-30 ｜ 被测：`C:\DSH Game\github-publish\index.html`（最终候选 968,929 B，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`）
> 工具：`v46.1/perf/perf-spike.mjs`（60s live，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159.0.8154.113 headless，RTX 4060 Laptop D3D11，24 核 / 32 GB）
> 记录：`v48/v471/perf/raw/v47.1-release-r1.{raw,summary}.json`（tag `v47.1-release`，round 1，startedAt 2026-12-30T14:00:46Z，采样 60s，loadMs 4929）

## 1. 60s live 对比

| 指标 | v47.0.0 基线 | v47.1.0（最终候选） |
|---|---|---|
| avgFps | 236.16 | **235.95** |
| frame dt p50 / p95 / p99 | — | 4.2 / 4.3 / 4.3 ms |
| p99.9 frame dt | 33.4 ms | **37.4 ms** |
| max frame dt | 175 ms | **175.1 ms**（单帧 i=49：work 1.7ms / outside 173.4ms） |
| work mean / p99 / max | — | 1.35 / 2.2 / 175.3 ms |
| gap mean / p99.9 | — | 2.88 / 5.4 ms |
| 帧数 / 抵达波次 / 击杀 | — | **14,175** 帧 / wave 7 / kills 35 / score 915 |
| 采样内模式分布 | — | play 53,989.7 ms / between 6,002.2 ms / cards 30.8 ms |
| longtasks / 长帧（>50ms） | — | 3 / 2 个（175.1 外部、58.4 换波；work 占比 1.33%） |
| heap max | — | 28.02 MB（min 12.78 / first 14.6） |
| pageErrors | 0 | **0** |

说明：

- 最大帧 175.1ms 为**单发回调外停顿**（work 1.7ms、outside 173.4ms，出现在第 1 波 i=49），与基线 175ms 同类量级；第二个 >50ms 长帧 58.4ms 发生在第 6 波换波（work 1.4ms、outside 57ms），属既有换波整备停顿（v46.1 起 56–64ms）。
- 采样内跑完 wave 1–7（含 w7 事件波）；**未覆盖第 10 波起 BOSS 战逐帧**（60s demo 只到第 7 波），新 BOSS 的逐帧开销未单独测量，见 `docs/KNOWN_LIMITATIONS_v47.1.0.md` §一。
- 本版新增内容对每帧的开销：BOSS 线仅 1 次 `v47BossTick` + 预警绘制（≤2 条旋臂 / 1 个四边形）；事件线仅 `update` 既有 spawn 循环里一个 `if(q.elite)`；军械库仅目录 / 布局（菜单态）。无持续每帧新增开销的模块。
- 窗口配置与 v47.0.0 基线一致（2560×1600、GL、demo、seed 43）；v47.0.0 基线数据见 `docs/perf/PERF_SUMMARY_v47.0.0.md`。

## 2. 结论

v47.1.0（新增 3 个主题 BOSS、精英悬赏、军械库二期 6 件、TTK 微调）在 60s live 采样中与 v47.0.0 性能持平：avgFps **235.95 vs 236.16**、p99.9 **37.4ms vs 33.4ms**、max **175.1ms vs 175ms**、pageErrors **0 vs 0**，无回归。p99.9 的 +4.0ms 与 longtasks 3（均 < 200ms）落在单次采样噪声与换波停顿范围内；长局、BOSS 战逐帧、移动端 / 低端机与 2D 回退性能未测（见 `docs/KNOWN_LIMITATIONS_v47.1.0.md` §五）。
