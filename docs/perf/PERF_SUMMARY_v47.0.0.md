# TINCAN v47.0.0 性能复测摘要

> 日期：2026-12-30 ｜ 被测：`v47/release/index.html`（= 发布 `index.html`，935,186 B，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`）
> 工具：`v46.1/perf/perf-spike.mjs`（60s live，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159，RTX 4060 Laptop D3D11）
> 记录：`v47/perf/raw/v47-release-patch-r1.{raw,summary}.json`（最终 SHA）；`v47-release-r1.*`（修补前预跑，avgFps 236.78 / p99.9 33.3 / max 66.7）

## 1. 60s live 对比

| 指标 | v46.1.0 基线 | v47.0.0（patch 后最终） |
|---|---|---|
| avgFps | 236.08 | **236.16** |
| frame dt p50 / p95 / p99 | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms |
| p99.9 frame dt | 37.5 ms | **33.4 ms** |
| max frame dt | 200.2 ms | **175 ms**（单帧 i=177：work 1.5ms / outside 173.5ms） |
| longtasks | — | 2（长帧 work 占比 1.22%） |
| pageErrors | 0 | **0** |
| 采样内波次 | 1–6 | 1–7（进入 w7 事件波） |

说明：本次 60s demo 跑到第 7 波、未覆盖 w10 主题 BOSS 逐帧；事件面板与 BOSS 整备的帧内耗时由联合回归（`v47/qa-run/qa_v47_integration.mjs`）测量：

- between 单帧最大（update+draw，40 帧）：事件面板（祭坛 offer）**4.1 ms**（p95 4.6 / avg 2.73）；BOSS 战整备（heat10 wave10，boss 在场）**3.6 ms**（p95 4.5 / avg 2.61）——目标 ≤70ms。
- `?heat=10` vs `heat=0` play 纯逻辑 update（wave 10，240 帧×3 中位）：0.0425 vs 0.045 ms/帧，比值 **0.944–1.16**（<1.8 目标）。
- 冒烟：5 组 URL（wave1 GL、gl=0、wave10 forge、wave20 ruins、heat10）各 10s：0 page error / console error / unhandled rejection，rAF 约 122–124 次/500ms。

## 2. 结论

v47.0.0（含主题 BOSS 熔炉/废墟、波间事件、Heat 1–10、徽章/军械库 MVP、2 新成就）在 60s live 采样中与 v46.1.0 性能同级：avgFps 236.16 vs 236.08、p99.9 33.4ms vs 37.5ms；最大帧 175ms 为单发回调外停顿（与基线 200.2ms 同类量级）。`between` 目标与小屏/移动端/长局未全量复测（见 KNOWN_LIMITATIONS_v47.0.0.md）。
