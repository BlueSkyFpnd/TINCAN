# TINCAN v48.1.0 性能复测摘要

> 日期：2027-01-01 ｜ 版本：**v48.1.0（已发布 2027-01-01）** ｜ 被测：`C:\DSH Game\github-publish\index.html`（**1,128,095 B**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，61 模块）
> 状态：**两轮 60 s live 采样已完成**（r1 = `v48.1-release`，r2 = `v48.1-release-b`，紧接着背靠背两轮）。结论：**与 v48.0.0 持平、无可见回归**（见 §3）。
> 工具（沿用）：`v46.1/perf/perf-spike.mjs`（60 s live，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159.0.8154.113 headless，头显 GPU = NVIDIA GeForce RTX 4060 Laptop D3D11，24 核 / 32 GB，profile 开）
> 记录：`v481/perf/raw/v48.1-release-r1.{raw,summary,cpuprofile}`（startedAt 2027-01-01T11:30:01Z，elapsed 67.73 s）与 `v481/perf/raw/v48.1-release-b-r1.{raw,summary,cpuprofile}`（startedAt 11:31:16Z，elapsed 67.70 s）。

## 1. 60 s live 对比

| 指标 | v48.0.0（最终候选 round 1，已发布） | v48.1.0 round 1（`v48.1-release`） | v48.1.0 round 2（`v48.1-release-b`） |
|---|---|---|---|
| avgFps（采样期） | 236.22 | **234.37** | **235.53** |
| frame dt p50 / p95 / p99 | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms |
| p99.9 frame dt | 37.4 ms | 50.0 ms | 41.7 ms |
| max frame dt | 187.5 ms（i=166：work 1.3 / outside 186.2 / gapBefore 0.4） | 166.7 ms（i=2：wave 1 早期，work 1.2 / outside 165.5 / gapBefore 0.5） | 170.7 ms（i=100：wave 1 早期，work 53.1 / outside 117.6 / gapBefore 0.3） |
| work mean / p50 / p99 / max | 1.82 / 1.7 / 3.3 / 189 ms（p99.9 38.8 ms） | 1.83 / 1.7 / 3.2 / 168.2 ms（p99.9 49.4 ms） | 1.53 / 1.4 / 3.0 / 171.7 ms（p99.9 44.1 ms） |
| gap mean / p50 / p99 / p99.9 / max | 2.4 / 2.4 / 3.4 / 6.4 / 20.1 ms | 2.43 / 2.4 / 3.5 / 6.9 / 16.6 ms | 2.7 / 2.8 / 3.5 / 5.8 / 36.8 ms |
| 帧数（sampledMs） | 14,203 | 14,085（60,098.3 ms） | 14,154（60,094.1 ms） |
| 抵达波次 / 击杀 / 分数（60 s 末） | wave 6 / 35 / 1,030 | wave 7 / 40 / 1,077 | wave 6 / 31 / 749 |
| 采样内模式分布 | play 54,906.6 / between 5,123.7 / cards 26.3 ms | play 53,940.9 / between 6,063.0 / cards 35.7 ms | play 54,971.4 / between 5,040.5 / cards 27.6 ms |
| 长帧（>50 ms） | 3 个（66.6 / 187.5 / 66.6 ms） | **14 个**（58.3 / 166.7 / 50.1 / 58.3 / 62.5 / 54.2 / 54.2 / 54.1 / 58.4 / 62.5 / 62.5 / 66.6 / 50.1 / 70.8 ms） | **7 个**（54.2 / 170.7 / 54.3 / 62.5 / 54.2 / 54.1 / 其余见 raw） |
| longtasks（>50 ms） | 4（189 ms ×1，其余 50 / 52 / 69 ms） | 14（169 ms ×1，其余 50–70 ms 量级） | 8（171 ms ×1，其余 50–70 ms 量级） |
| heap max（min） | 29.29 MB（13.06） | 29.39 MB（13.97） | 28.77 MB（13.78） |
| pageErrors / probeErrors | 0 / 0 | **0 / 0** | **0 / 0** |
| loadMs | 5,482 | 5,026 | 4,725 |

说明：

- 对比基线取 `docs/perf/PERF_SUMMARY_v48.0.0.md` 的最终候选 round 1（`v48/v480/perf/raw/v48.0-release-r1.summary.json`）；v47.2.0 空载复测基线为 avgFps 236.01、p99.9 37.6 ms、max 166.6 ms、frames 14,222、长帧 6、longtasks 7、work mean 1.35 ms、heap max 29.52 MB、pageErrors 0。
- **差值**：v48.1.0 两轮 avgFps 234.37 / 235.53，较 v48.0.0 的 236.22 为 −0.8% / −0.3%（帧 dt 中位/ p95 / p99 完全相同，4.2 / 4.3 / 4.3 ms；work mean 1.83 / 1.53 vs 1.82，持平）；p99.9 50.0 / 41.7 ms vs 37.4 ms —— 差值由长帧计数（14 / 7 vs 3）驱动：两轮长帧多为 50–70 ms 的稀疏帧（分布在整个采样里、各波次都有，work 仅 1.1–3.0 ms，主要是回调外停顿/GC 类），且**同一候选背靠背两轮之间也从 14 个降到 7 个**，属于环境噪声量级，未见与 v48.1 改动相关的聚集。两轮各有一次 ~170 ms 的大停顿在 wave 1 早期（v48.0.0 也有同类：187.5 ms 在 i=166）。**结论：持平，无可见回归。**
- 采样配置沿用 v48.0.0：2560×1600、GL（`gl=1`）、demo、`seed=43`、`qlt=2`、`yaw=40`、`art=rustforge`；60 s 结束的 demo 不一定跑到同一波次（v48.0.0 wave 6；v48.1 r1 wave 7、r2 wave 6），对比时以同波次区段为准。
- **未覆盖**（与 v48.0.0 相同边界）：wave 1–7 以外的 BOSS 战逐帧（wave 10+）、长局、周常 / Boss Rush / 无尽专项、移动端 / 低端机 / 2D 回退；v48.1 新增的手柄焦点、成绩卡、模式面板底部、引导 toast 未做专项采样（均为菜单路径，见 §2）。

## 2. v48.1.0 新增内容的每帧开销（静态审阅）

v48.1 是「体验收口包」：`src/js/00–56` 仅 3 个 host 文件接线（`08-input.js`：`v481PadTick()` 1 行钩子 + `clickOver(p)` 抽出（并与 `v481CardClick` 共用）、`52-main-draw.js`：`v481GuideTick()` + 焦点环（title / garage / 末尾）+ over 成绩卡 chip 共 5 处绘制调用、`56-v48-modes.js`：`v481DrawModesFooter` 1 行），无玩法逻辑改动。新增每帧工作按源码审阅：

- **`v481PadTick()`**（`08-input.js` 的 `pollGamepad()` 内，位于 `keysPanel` 分支之后）：先 `v481PadCtx()`，对局内返回 `''` → 立即清状态并 `return false`（走旧逻辑）；`!PAD.connected` 直接 `return false`。只有**接入手柄且在菜单上下文**时才构建焦点列表（每帧一次小数组）并处理边沿 / 摇杆状态机。无手柄时零额外分配；对局内只多一次函数调用 + 提前返回。
- **`v481PadStickStep()`**：左摇杆连发只做阈值比较与帧步进计数（`16.67 ms/tick`），不读时钟、不分配。
- **`v481DrawPadFocus()`**：仅在 `v481PadFocusOn && (PAD.connected || 强制)` 时绘制一次（描边 + 外发光 + 小三角 + 底部 pill 的文本测量）；不写 `flashA`、不做全屏闪；对局内不调用（`draw()` 的 title / garage 分支与末尾各 1 行调用，对局内无焦点时立即 return）。
- **`v481GuideTick()`**：每帧在 `draw()` 早期调用；非 title 屏立即 return；在 title 且满足条件时读一次 `load('tincan.guide')`（短串 `JSON.parse`），置位后每次仍解析一次短串后 return（开销可忽略，未缓存）。
- **`v481DrawOverCardBtn()`**：只在 `S.mode==='over'` 时绘制一个 `uiPanel` 切角 chip + `cnFit`（一个矩形 + 一段文本），hover 只做一次 `inRect`。
- **`v481DrawModesFooter()`**：只在模式面板打开时调用（`v48DrawModal` 1 行），画两块文字（`cnFit` ×2 + 9 px 溢出自检 `measureText`）；`v481ModeProgress()` 读成就 / `tincan.history` / `tincan.endless`，每次面板打开重算（无缓存，几条记录遍历）。
- **成绩卡**：`v481BuildShareCard()` 的 1200×630 离屏 canvas 绘制与 `toDataURL('image/png')` **只在点击「成绩卡」chip（或手柄 A）时执行一次**（`v481SaveShareCard`），不在任何帧路径上。
- **无新外部资源 / 无网络请求**：v48.1 未新增图片、字体、脚本或 fetch；`EN_V481P`（1 条）+ `EN_V481`（47 条）并入既有 `EN` 词典。

## 3. 结论

**与 v48.0.0 持平，无可见回归。** 两轮 60 s live：avgFps 234.37 / 235.53（基线 236.22；差值 −0.8% / −0.3%，在轮间波动范围内），frame dt p50/p95/p99 与基线完全一致（4.2/4.3/4.3 ms），work mean 1.83 / 1.53（基线 1.82），heap max 29.39 / 28.77 MB（基线 29.29），pageErrors 0。p99.9 50.0 / 41.7 ms 高于基线 37.4 ms，但由 14 / 7 个 50–70 ms 稀疏长帧驱动（两轮间自身波动即 14→7），未见与 v48.1 改动相关；v48.1 新增代码全部位于菜单 / 结算 / 点击路径或对局外，对局内（play）每帧路径仅多 `v481PadTick` 的 `PAD.connected` 早退与 `v481GuideTick` 的非 title 早退两处常量级调用。**建议：接受为持平；残余不确定度来自 2 轮采样的环境噪声。**

## 4. 复现

- 命令：`node v46.1/perf/perf-spike.mjs --rounds=1 --sec=60 --warm=2 --seed=43 --width=2560 --height=1600 --profile=1 --tag=v48.1-release --out-dir="C:/DSH Game/v481/perf/raw" --index-override="C:/DSH Game/v481/release/index.html" --url-query="demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge"`（第二轮 tag 改 `v48.1-release-b`）。
- 原始数据：`v481/perf/raw/v48.1-release-r1.{raw,summary,cpuprofile}`（raw 2,492,353 B；cpuprofile 698,825 B；summary 12,958 B）、`v48.1-release-b-r1.{raw,summary,cpuprofile}`（2,489,006 B / 656,553 B / 8,438 B）；被测候选 `C:\DSH Game\v481\release\index.html`（1,128,095 B / `4D47D53E…44EE`，与 `github-publish/index.html` 相同字节）。
- 说明：本文件写于发布候选阶段，性能数据在发布后核对未变；发布提交 `27e17d1`、Release 资产 / Pages / itch 数据见 `docs/project/RELEASE_RECORD_v48.1.0.md` 与 `docs/ITCH_PAGE.md` §21。
