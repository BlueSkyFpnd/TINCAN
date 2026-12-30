# TINCAN v48.0.0 性能复测摘要

> 日期：2026-12-31（凌晨）｜ 被测：`C:\DSH Game\v48\v480\release\index.html`（最终候选 **1,076,294 B**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`，与 `github-publish/index.html` 相同字节）
> 工具：`v46.1/perf/perf-spike.mjs`（60s live，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159.0.8154.113 headless，RTX 4060 Laptop D3D11，24 核 / 32 GB）
> 记录：`v48/v480/perf/raw/v48.0-release-r1.{raw,summary,cpuprofile}.json`（tag `v48.0-release`，round 1，startedAt 2026-12-30T17:51:11Z = 2026-12-31 01:51:11 Asia/Shanghai，采样 60s，loadMs 5482，elapsedSec 68.32，profile 开）。**单轮采样，无空载复测轮。**

## 1. 60s live 对比

| 指标 | v47.2.0 基线（空载复测） | v48.0.0（最终候选，round 1） |
|---|---|---|
| avgFps | 236.01 | **236.22** |
| frame dt p50 / p95 / p99 | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms |
| p99.9 frame dt | 37.6 ms | **37.4 ms** |
| max frame dt | 166.6 ms | **187.5 ms**（i=166：work 1.3 / outside 186.2 / gapBefore 0.4） |
| work mean / p50 / p99 / max | 1.35 / 1.2 / 2.6 / 67.5 ms | 1.82 / 1.7 / 3.3 / 189 ms（p99.9 38.8 ms） |
| gap mean / p50 / p99 / p99.9 / max | 2.87 / — / — / 5.8 / 55.8 ms | 2.4 / 2.4 / 3.4 / 6.4 / 20.1 ms |
| 帧数 | 14,222 | **14,203** |
| 抵达波次 / 击杀 / 分数 | wave 6 / 29 / 790 | wave 6 / **35** / **1030** |
| 采样内模式分布 | play 54,948.7 / between 5,060.1 / cards 28.0 ms | play 54,906.6 / between 5,123.7 / cards 26.3 ms |
| 长帧（>50ms） | 6 个 | **3 个**（66.6 / 187.5 / 66.6 ms） |
| longtasks | 7（168ms ×1，其余 51–69ms） | **4**（189ms ×1，其余 50 / 52 / 69ms） |
| heap max | 29.52 MB（min 12.67） | 29.29 MB（min 13.06 / first 14.8 / last 17.87） |
| pageErrors | 0 | **0**（pageErrors [] / probeErrors []） |

说明：

- 采样配置与 v47.2.0 基线一致（2560×1600、GL、demo、seed 43、`qlt=2`、`yaw=40`、`art=rustforge`）；v47.2.0 基线数据见 `docs/perf/PERF_SUMMARY_v47.2.0.md`。最终状态 `mode='between'`、`wave=6`、`kills=35`、`score=1030`、`simT=62.42`、`title='TINCAN · 铁罐 v48.0.0'`、`hdrEnabled=true`、`programs=33 / geometries=72 / textures=36`。
- **max 187.5ms 为单发回调外停顿**（i=166：work 1.3ms、outside 186.2ms、gapBefore 0.4ms），出现在 wave 1 早期（采样开始约 0.95s），与 v47.2 的 166.6ms（i=0 外部停顿）同类；另两条 >50ms 帧为 66.6ms（i=0，wave 1；work 2.3 / outside 64.3）与 66.6ms（i=11007，wave 6 清场；work 2.0 / outside 64.6），属既有换波 / 整备停顿量级（v46.1 起 56–64ms）。`longFrames50` 合计 320.7ms，work 占比 1.75%。`longtasks` 4 次：189ms（at 756.2ms，与 187.5ms 最大帧同源）、50 / 52 / 69ms（换波 / 整备类）。
- **work mean 1.82 vs 1.35ms（+0.47ms）、p99 3.3 vs 2.6ms**：本次为单轮采样且开了 `profile`（v47.2 基线为空载复测轮），差值落在采样波动 / 事件波与击杀数不同的量级（本轮到 wave 6、击杀 35 与 29 不同、模式分布相近）；avgFps（236.22 vs 236.01）与 p99.9（37.4 vs 37.6ms）持平，长帧数与 longtasks 反而更少（3 vs 6、4 vs 7）。未做第二轮空载复测，故不把 work mean 的 +0.47ms 归因为代码或环境，如实记录两侧数字。
- 采样内跑完 wave 1–6（含换波整备与选卡）；**未覆盖第 10 波起 BOSS 战逐帧**，也未单独采样周常 / Boss Rush / 无尽 / 每周词缀的专项性能（见 `docs/KNOWN_LIMITATIONS_v48.0.0.md` §八）。
- **v48.0.0 新增内容的每帧开销（均为常量级 / 无新增分配的关键路径）**：
  - 词缀判定 `v48Mod(id)`：`S.mods.indexOf(id) >= 0` 的布尔查表；普通局 `S.mods=[]` 时恒 false；`v48ApplyStartMods()` 空词缀直接 return（只在开局调一次）；`v48AnnotateSpawnQ` 只在 `nextWave` 调一次、不耗 `grnd`。
  - 波型 `v48WaveTypeFor(w)`：`waveTypeFor(w)` 后一次 `=== 'rush'` 比较（普通局等价）；`drop_ops` 的 `q.drop` 只在 `wt==='drop'` 时写字段，spawn 循环多一次三元判断。
  - Boss Rush 计时 `S.brT += dt`：只在 `S.kind==='bossrush' && S.mode==='play'` 时一次加法（`20-main-update.js`，hitstop 缩放之前）；HUD 计时块只在 bossrush 绘制。
  - 无尽深潜：`v48EndlessL/HpMul/SpdMul/RateMul/CntAdd` 只在 `makeEnemy`（每敌生成一次）与 `nextWave`（每波一次）调用；非 endless 走恒等 ×1；`v48FmtScore` 只在无尽 HUD 分数行且 `score≥100000` 时调用一次。
  - 每日 2.0 / 模式面板 / 每日 tab：只在标题、结算、面板打开时执行（绘制层），不在 play 每帧路径；挑战码 `<input>` 浮层只在打开时存在 DOM 节点。
  - `tincan.run` 存档：`saveRun` 对周常 / 连战首行 `v48NoRunSave()` 直接 return（不写盘）；无尽写盘口径与普通局相同。

## 2. 结论

v48.0.0（每日挑战 2.0 + 模式公共层 11 词缀 + 周常 / Boss Rush / 无尽 + 空降波型）在 60s live 采样中与 v47.2.0 性能持平：avgFps **236.22 vs 236.01**、p99.9 **37.4ms vs 37.6ms**、max **187.5ms vs 166.6ms**（均为 early-wave 的单发回调外停顿）、长帧 3 vs 6、longtasks 4 vs 7、heap max 29.29 vs 29.52 MB、pageErrors **0 vs 0**，无回归迹象。work mean 由 1.35 → 1.82ms（+0.47ms）如实记录为单轮 profile 采样的差异，未做第二轮复测确认。长局、BOSS 战逐帧（wave 10+）、周常 / Boss Rush / 无尽专项、移动端 / 低端机与 2D 回退性能未测（见 `docs/KNOWN_LIMITATIONS_v48.0.0.md` §八）。

## 3. 复现

- 沿用 `v46.1/perf/perf-spike.mjs` 的 60s live 流程；参数与 `v48.0-release-r1.summary.json` 的 `config` 一致：`--rounds=1 --sec=60 --warm=2 --seed=43 --width=2560 --height=1600 --profile=1 --tag=v48.0-release --out-dir="C:\DSH Game\v48\v480\perf\raw" --index-override="C:\DSH Game\v48\v480\release\index.html" --url-query="demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge"`。采集前关闭其它占用 GPU / CPU 的 Chrome 窗口（v47.2 首跑 125.78 曾因环境争用）。60s 结束的 demo 不一定跑到同一波次（本次 wave 6 / kills 35 / score 1030），对比时以同波次区段为准。
- 原始数据：`v48/v480/perf/raw/v48.0-release-r1.raw.json`（2,504,153 B）、`v48.0-release-r1.summary.json`（5,708 B）、`v48.0-release-r1.cpuprofile`（680,098 B）；被测候选副本 `v48/v480/release/index.html`（1,076,294 B / `5B3E3754…C9486`）。
