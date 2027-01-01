# TINCAN v49.1.0 性能复测摘要

> 日期：2027-01-01 ｜ 版本：**v49.1.0（发布候选 / local-ready）** ｜ 被测：`github-publish/index.html`（**1,177,626 B**，SHA-256 `DEA63297964E29F5B0778B87CDDAFD18F1D1155A9885675FCB76EAC97C2344F5`，64 模块 / scriptBytes 1,176,064 / 19,186 行）
> 状态：**待回填** —— 两轮 60 s live 采样（60 s demo，wave 1–6）由 Lead 执行并把实数写入 §1 表格与 §3 结论；本文件由文档线写于候选阶段，所有「（待回填）」保持原样等 Lead 收尾。
> 工具（沿用）：`v46.1/perf/perf-spike.mjs`（60 s live，`?demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159.0.8154.113 headless，头显 GPU = NVIDIA GeForce RTX 4060 Laptop D3D11，24 核 / 32 GB，profile 开）
> 记录：`v491/perf/raw/`（两轮 `*.summary.json` / `*.raw.json` / `*.cpuprofile`，文件名与 startedAt / elapsed **待回填**）。

## 1. 60 s live 对比

| 指标 | v48.1.0 round 1 | v48.1.0 round 2 | v49.0.0 候选 r1（`v49-release`） | v49.0.0 候选 r2（`v49-release-b`） | v49.1.0 round 1 | v49.1.0 round 2 |
|---|---|---|---|---|---|---|
| avgFps（采样期） | 234.37 | 235.53 | 235.73 | 235.65 | **（待回填）** | **（待回填）** |
| frame dt p50 / p95 / p99 | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms | **（待回填）** | **（待回填）** |
| p99.9 frame dt | 50.0 ms | 41.7 ms | 37.5 ms | 37.5 ms | **（待回填）** | **（待回填）** |
| max frame dt | 166.7 ms | 170.7 ms | 204.1 ms | 191.7 ms | **（待回填）** | **（待回填）** |
| work mean / p50 / p99 / max | 1.83 / 1.7 / 3.2 / 168.2 ms | 1.53 / 1.4 / 3.0 / 171.7 ms | 1.68 / 1.5 / 3.0 / 205.2 ms | 1.63 / 1.5 / 3.1 / 192.0 ms | **（待回填）** | **（待回填）** |
| gap mean / p50 / p99 / max | 2.43 / 2.4 / 3.5 / 16.6 ms | 2.7 / 2.8 / 3.5 / 36.8 ms | 2.55 / 2.6 / 3.4 / 12.9 ms | 2.60 / 2.7 / 3.4 / 48.6 ms | **（待回填）** | **（待回填）** |
| 帧数（sampledMs） | 14,085（60,098.3 ms） | 14,154（60,094.1 ms） | 14,166（60,094.1 ms） | 14,161（60,094.0 ms） | **（待回填）** | **（待回填）** |
| 抵达波次 / 击杀 / 分数（60 s 末） | wave 7 / 40 / 1,077 | wave 6 / 31 / 749 | wave 6 / 30 / 765 | wave 6 / 30 / 752 | **（待回填）** | **（待回填）** |
| 采样内模式分布（play / between / cards） | 53,940.9 / 6,063.0 / 35.7 ms | 54,971.4 / 5,040.5 / 27.6 ms | 54,972.4 / 5,032.3 / 27.0 ms | 54,970.3 / 5,037.3 / 24.4 ms | **（待回填）** | **（待回填）** |
| 长帧（>50 ms） | 14 个 | 7 个 | 5 个 | 6 个 | **（待回填）** | **（待回填）** |
| longtasks（>50 ms） | 14 | 8 | 6 | 4 | **（待回填）** | **（待回填）** |
| heap max（min） | 29.39 MB（13.97） | 28.77 MB（13.78） | 29.13 MB（12.69） | 28.05 MB（13.67） | **（待回填）** | **（待回填）** |
| pageErrors / probeErrors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | **（待回填）** | **（待回填）** |
| loadMs | 5,026 | 4,725 | 5,526 | 5,753 | **（待回填）** | **（待回填）** |

说明：
- 基线列取自 [PERF_SUMMARY_v49.0.0.md](PERF_SUMMARY_v49.0.0.md)（v49.0.0 候选 `v49-release` / `v49-release-b`，日志 `v49/perf/raw/`）与 [PERF_SUMMARY_v48.1.0.md](PERF_SUMMARY_v48.1.0.md)（v48.1.0 线上两轮，日志 `v481/perf/raw/`）。v49.0.0 候选从未单独发布，其两轮数值作为 v49.1.0 的直接前基线。
- v49.1.0 两轮均为空载背靠背采样（同 v49.0.0 口径）；采样期停留在 `play`（wave 1→6），**不进行相机交互**（无鼠标中键拖动 / 滚轮 / Q·E·R·T / 设置滑条操作），未进入浮层 / 结算 / 成绩卡 / 自定义挑战码路径。
- 两轮 v49.1.0 的具体文件名、startedAt、elapsed、长帧列表与 heap min 由 Lead 回填。

## 2. v49.1.0 新增内容的每帧开销（静态审阅；两轮采样未见对局内回归的结论待回填）

- **`v491CamTick(dt)`（`62-v491-freelook.js`，由 `63-main-loop.js` 的 `frame()` 在 `updateCamDamping(dt)` 之前调用一次/帧）**：`v491Guide()`（`v491TipDone` 后立即返回；未完成时只做若干字符串 / 模式守卫，至多触发一次 toast 与一次 `tincan.guide` 写盘）；对局内 4 个 `keys['KeyQ'/'KeyE'/'KeyR'/'KeyT']` 检查（仅当 `S.mode==='play' && !paused && tutorialStep<0 && !TUT.active && !v491Drag`）；`v491HudT` 递减；`v491DirtyView && !camDampActive` 判定（未置位时零调用）。无新增对象分配、无 DOM 操作、无随机数调用、无 `localStorage` 读（`tincan.guide` 只在首用提示检查路径读一次，之后 `v491TipDone` 短路）。
- **`v491DrawCamHud()`（`52-main-draw.js` 在 `drawV46Toasts()` 之后调用）**：`v491HudT <= 0` 时立即返回（对局常态零成本）；仅在拖动 / 按键 / 滚轮 / 滑条（1.2 s）或复位（1.4 s）后绘制底部居中两行 pill（`uiPanel` + 两次 `cnFit`），最后 0.35 s 淡出。属 2D HUD 文本，无新纹理 / 着色器 / `.fillText` 新路径；与 toast、提示条不重叠。
- **`updateCamDamping(dt)`（`08-input.js` 既有路径修改）**：`camDampActive` 为 false 时首行返回（常态零成本）；仅在中键拖动 / 滚轮 / Q·E·R·T / 触屏双指 / 设置滑条 / 复位后的阻尼期间运行。改动为：yaw 按最短角差插值（多 1 次 `camYawDelta` 与 `camNormYaw`）、近目标吸附 3 次比较、去掉每帧 `Math.round`、settle 阈值比较；均为常数级算术。`refreshView()` 不再每步 / 每帧调用，而是在 dirty 且阻尼结束后**一次**（`404ef76`），拖动 / 滚轮 / 按键路径的整表重建次数由「每 pointermove 一次」降为「每次收尾一次」。
- **`applyYaw`（`02-config.js`）**：由旧 `Math.max(−60, Math.min(60, deg))` 改为两条取模 / 归一（`((+deg+180)%360+360)%360−180`，`d<=−180 → 180`），常数级；比旧 clamp 多 2 次浮点运算，可忽略。
- **事件监听（`08-input.js`）**：新增 1 个 `wheel` 监听（`passive:false`，仅在页面内滚轮事件到达时调用 `v491Wheel`；非对局 / 选卡 / 整备 / 暂停 / 教程 / 挑战码浮层时立即返回 false，不 `preventDefault`）；`pointerdown` 仅在 `e.button===1` 时多一次分支；`pointermove` 仅在非触屏时多一次 `v491CamMove(u)` 调用（无拖动时首行 `if(!v491Drag) return false`）；`endPointer` / `blur` 各多一次 `v491CamUp()`（无拖动时 no-op）。
- **无新增渲染路径 / 资源**：无新图片 / 字体 / 着色器 / 纹理 / 网络请求；无新全屏闪白（无新 `flashA`）；对局内随机流、分数、成就、续玩档不受影响。
- **采样范围提醒**：两轮 demo 采样不进行相机交互，证明的是「待机 + demo 对局不回归」；持续拖动 / 滚轮 / Q·E·R·T 下的帧率、长局、移动端 / 低端机、2D 回退未单独测量（见 `docs/KNOWN_LIMITATIONS_v49.1.0.md` §三 / §四）。

## 3. 结论

**（待回填）** —— 由 Lead 按两轮 `v491/perf/raw/*.summary.json` 的实测实数填写：与 v49.0.0 候选基线（avgFps 235.73 / 235.65、p99.9 37.5 / 37.5 ms、work mean 1.68 / 1.63 ms、heap max 29.13 / 28.05 MB、pageErrors 0 / 0）与 v48.1.0（234.37 / 235.53）的对比结论（持平 / 回归 / 接受与否），以及 pageErrors / probeErrors、wave 等异常项说明。文档线不预判结果。

## 4. 复现

- 命令（沿用 v49.0.0 口径，tag / 输出目录按 Lead 执行时为准）：
  `node "C:\DSH Game\v46.1\perf\perf-spike.mjs" --rounds=1 --sec=60 --warm=2 --tag=v491-release --out-dir="C:/DSH Game/v491/perf/raw" --index-override="C:/DSH Game/github-publish/index.html" --url-query="demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge"`（第二轮 tag 如 `v491-release-b`）。
- 原始数据：`v491/perf/raw/`（文件名 / 字节数**待回填**）；被测 `index.html` 1,177,626 B / `DEA63297964E29F5B0778B87CDDAFD18F1D1155A9885675FCB76EAC97C2344F5`。
- 说明：本文件写于发布候选阶段；发布提交 / Release 资产 / Pages / itch 数据见 `docs/project/RELEASE_RECORD_v49.1.0.md` 与 `docs/ITCH_PAGE.md` §23（发布时回填）。
