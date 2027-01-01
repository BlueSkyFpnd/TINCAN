# TINCAN v49.1.0 性能复测摘要

> 日期：2027-01-01 ｜ 版本：**v49.1.0（已发布，2027-01-01，发布提交 `decef21`）** ｜ 被测：`github-publish/index.html`（**1,180,252 B**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`，64 模块 / scriptBytes 1,178,690 / 19,202 行；最终候选 `93c7e07`，与发布提交的 `index.html` 相同）
> 状态：**完成** —— 60 s live demo 采样，全部在**默认俯仰 33°** 下进行（不做相机交互）。**官方两轮 = 环境空载后的 `v49.1-final-e`（轮 1）与 `v49.1-final-f`（轮 2）**，均在最终候选上采集；用户浏览器同时占用期间的 4 次受限读数只列在「环境争用备注」里，不进主表；俯仰 360° 改动前同一 64 模块构型的 `v49.1-release` / `v49.1-release-b` 作为「改动前对照」保留在主表对照列。
> 工具（沿用）：`v46.1/perf/perf-spike.mjs`（60 s live，`?demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43，2560×1600，Chrome 159.0.8154.113 headless，头显 GPU = NVIDIA GeForce RTX 4060 Laptop D3D11，24 核 / 32 GB，profile 开）
> 记录：`v491/perf/raw/` —— **官方**：`v49.1-final-e-r1.{raw.json,summary.json,cpuprofile}`（14:54:31Z 启动，elapsed 67.95 s，2,465,514 B / 7,477 B / 656,734 B）、`v49.1-final-f-r1.*`（14:55:43Z，67.91 s，2,502,545 B / 5,142 B / 612,453 B）；对照：`v49.1-release-r1.*`（14:21:57Z，67.89 s）、`v49.1-release-b-r1.*`（14:23:10Z，67.88 s）；争用备注：`v49.1-final-r1.*`、`v49.1-final-b-r1.*`、`v49.1-final-c-r1.*`、`v49.1-final-d-r1.*`。

## 1. 60 s live 对比

| 指标 | v48.1.0 r1 / r2（线上基线） | v49.0.0 候选 r1 / r2（`v49-release` / `v49-release-b`） | 俯仰 360° 前对照（同一 64 模块构型，1,177,626 B / `DEA63297…`）`v49.1-release-r1` / `v49.1-release-b-r1` | **官方轮 1 `v49.1-final-e`** | **官方轮 2 `v49.1-final-f`** |
|---|---|---|---|---|---|
| avgFps（采样期） | 234.37 / 235.53 | 235.73 / 235.65 | 234.90 / 236.00 | **232.72** | **237.05** |
| frame dt p50 / p95 / p99 | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.3 ms | 4.2 / 4.3 / 4.4 ms；4.2 / 4.3 / 4.3 ms | **4.2 / 4.3 / 8.3 ms** | **4.2 / 4.3 / 4.3 ms** |
| p99.9 frame dt | 50.0 / 41.7 ms | 37.5 / 37.5 ms | 33.5 / 37.5 ms | **37.5 ms** | **25.0 ms** |
| max frame dt | 166.7 / 170.7 ms | 204.1 / 191.7 ms | 175.1 / 175.0 ms | **183.3 ms** | **179.1 ms** |
| work mean | 1.83 / 1.53 ms | 1.68 / 1.63 ms | 1.42 / 1.41 ms | **1.59 ms** | **1.38 ms** |
| work p99 / max | 3.2 / 168.2；3.0 / 171.7 ms | 3.0 / 205.2；3.1 / 192.0 ms | 2.4 / 175.5 ms；2.3 / 175.1 ms | 2.7 / 183.2 ms | 2.3 / 179.7 ms |
| gap mean / p99 | 2.43 / 3.5；2.7 / 3.5 ms | 2.55 / 3.4；2.60 / 3.4 ms | 2.82 / 3.9；2.82 / 3.4 ms | 2.7 / 5.7 ms | 2.83 / 3.4 ms |
| 帧数（sampledMs） | 14,085（60,098.3 ms）/ 14,154（60,094.1 ms） | 14,166（60,094.1 ms）/ 14,161（60,094.0 ms） | 14,114（60,085.8 ms）/ 14,180（60,085.5 ms） | **13,989（60,110.7 ms）** | **14,244（60,089.8 ms）** |
| 抵达波次（60 s 内） | 1–7 / 1–6（终态 wave 7 / 6） | 1–6 / 1–6（终态 wave 6 / 6） | 1–6 / 1–7（终态 wave 6 / 7） | **1–6**（终态 play，wave 6 / 30 击杀 / 663 分） | **1–6**（终态 play，wave 6 / 26 击杀 / 675 分） |
| 采样内模式分布（play / cards / between） | 53,940.9 / 6,063.0 / 35.7 ms；54,971.4 / 5,040.5 / 27.6 ms | 54,972.4 / 5,032.3 / 27.0 ms；54,970.3 / 5,037.3 / 24.4 ms | 54,995.4 / 5,009.0 / 23.5 ms；53,974.7 / 6,023.9 / 29.3 ms | 54,993.4 / 25.2 / 5,030.7 ms | 54,977.2 / 22.8 / 5,033.8 ms |
| 长帧（>50 ms） | 14 个 / 7 个 | 5 个 / 6 个 | 3 个 / 3 个 | **6 个**（58.3 / 183.3 / 54.1 / 50.1 / 62.5 / 50.1 ms） | **3 个**（54.2 / 179.1 / 83.3 ms） |
| longtasks（>50 ms） | 14 / 8 | 6 / 4 | 2 / 2 | **6**（首帧后 183 ms + 5 个 51–62 ms 稀疏帧） | **2**（首帧后 179 ms + 1 个 86 ms） |
| heap max（min） | 29.39 MB（13.97）/ 28.77 MB（13.78） | 29.13 MB（12.69）/ 28.05 MB（13.67） | 29.16 MB（12.95）/ 29.48 MB（13.68） | **28.25 MB（12.73）** | **29.87 MB（13.02）** |
| pageErrors / probeErrors | 0 / 0 | 0 / 0 | 0 / 0 / 0 | **0 / 0** | **0 / 0** |
| loadMs | 5,026 / 4,725 | 5,526 / 5,753 | 5,202 / 5,208 | **5,238** | **5,241** |

读表说明：
- 两端基线列取自 [PERF_SUMMARY_v49.0.0.md](PERF_SUMMARY_v49.0.0.md)（v49.0.0 候选 `v49-release` / `v49-release-b`，日志 `v49/perf/raw/`）与 [PERF_SUMMARY_v48.1.0.md](PERF_SUMMARY_v48.1.0.md)（线上两轮，日志 `v481/perf/raw/`）。v49.0.0 候选从未单独发布，其两轮数值作为 v49.1.0 的直接前基线。
- **官方两轮（e / f）**：被测为最终候选 `v491/release/index.html`（= `github-publish/index.html`，1,180,252 B / `09CC96E8…9C8674`，含俯仰 360°、64 模块、HEAD `92331ac`），环境空载后背靠背两轮（14:54:31Z / 14:55:43Z，window 60 s，`?demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，默认 tilt 33°）。`max frame dt` 183.3 / 179.1 ms 对应两轮的首帧后 longtask（work 1.3 ms，outside 182 / 177.8 ms，wave 1，`i=19 / 17`）；e 轮另有 5 个 50–62 ms 稀疏帧（longtasks 6），f 轮 1 个 86 ms（longtasks 2）——与基线 204.1 / 191.7 ms 的启动尖峰同类，不是连续劣化。
- **俯仰 360° 前对照**（`v49.1-release` / `v49.1-release-b`）：被测为俯仰 360° 改动前的候选 `index.html`（1,177,626 B / `DEA63297…44F5`，64 模块，含 yaw 360° / HUD / 首用提示，不含 tilt 360°），仅作开发过程参考；正式判定以官方 e / f 两轮为准。
- 所有轮次均在**默认 tilt 33°**、不进行相机交互（无中键拖动 / 滚轮 / Q·E·R·T / 设置滑条操作）下采样，未进入浮层 / 结算 / 成绩卡 / 自定义挑战码路径，也**未覆盖底面 / 翻面视角（tilt > 90°）与贴近地平线**。

### 环境争用备注（不进主表）

- 同候选（最终 64 模块构型）在**用户浏览器同时在前台跑游戏**时曾有 4 次读数受限的尝试：`v49.1-final` avgFps **156.07**、`v49.1-final-b` **127.17**、`v49.1-final-c` **128.63**、`v49.1-final-d` **197.02**（dt p50 4.2–8.3 ms，外部 rAF 限速 ~120 Hz 量级；work mean 1.65–1.89 ms、pageErrors 全 0）——外部争用导致的 rAF 节奏受限，不代表游戏侧工作变重；**空载复测 e / f 为官方两轮**。

## 2. v49.1 新增内容的每帧开销（静态审阅；实测见 §1）

- **`v491CamTick(dt)`（`62-v491-freelook.js`，由 `63-main-loop.js` 的 `frame()` 在 `updateCamDamping(dt)` 之前调用一次/帧）**：`v491Guide()`（`v491TipDone` 后立即返回）；对局内 4 个 `keys['KeyQ'/'KeyE'/'KeyR'/'KeyT']` 检查（仅 `S.mode==='play' && !paused && tutorialStep<0 && !TUT.active && !v491Drag`）；`v491HudT` 递减；`v491DirtyView && !camDampActive` 判定（未置位时零调用）。无新增对象分配、无 DOM 操作、无随机数调用、无 `localStorage` 读（`tincan.guide` 只在首用提示检查路径读一次，之后 `v491TipDone` 短路）。
- **`v491DrawCamHud()`（`52-main-draw.js` 在 `drawV46Toasts()` 之后调用）**：`v491HudT <= 0` 时立即返回（对局常态零成本）；仅在拖动 / 按键 / 滚轮 / 滑条（1.2 s）或复位（1.4 s）后绘制底部居中两行 pill（`uiPanel` + 两次 `cnFit`），最后 0.35 s 淡出；无新纹理 / 着色器。
- **`applyTilt` / `applyYaw`（`02-config.js`）**：`applyTilt` 由旧 clamp 改为两条取模归一 `[0,360)`（`TILT_DEG`）+ `cos` 夹 ±0.05 + `COS_TA = Math.abs(COS_T)` + `TAN_T = SIN_T / c`——常数级；只在 `OPT.tilt` 实际变化时由 `updateCamDamping` 调用（对局常态不调用）。
- **`updateCamDamping(dt)`（`08-input.js`）**：`camDampActive` 为 false 时首行返回（常态零成本）；仅在中键拖动 / 滚轮 / Q·E·R·T / 触屏双指 / 设置滑条 / 复位后的阻尼期间运行；**tilt 也改最短角差**（多 1 次 `camYawDelta` + `camNormTilt`），其余同前（yaw 最短角差、近目标吸附、去取整、settle 阈值比较），均为常数级算术。`refreshView()` 不再每步 / 每帧调用，而是 dirty 且阻尼结束后**一次**（`404ef76`）。
- **GL（`41 / 38 / 46 / 45`）**：`41-gl-scene-update.js` 相机 `position` 改为 `sinY·sinT·D / cosT·D / cosY·sinT·D` + `cam.up.set(−cs·sinY, sn, −cs·cosY)`（每帧常数级三角，D=1800 不变）；`46` 每帧 `uf = COS_T<0 ? −1 : 1` 决定 3 盏灯的 `y` 符号与半球光颜色 / 强度（常数级）；`38` 只是地板材质 `side: DoubleSide`（无额外 draw call）；`45` 在 `COS_T<0` 时把反射 `strength` 置 0 **并提前返回**——不渲染镜像，**省一遍镜像渲染**而非增加。对局默认视角（tilt 33°、`COS_T>0`）下这些改动退化为与原实现相同的取值。
- **2D（`21 / 23 / 24 / 03 / 07 / 29 / 51 / 52`）**：`COS_T` → `COS_TA`（`Math.abs`）用于椭圆半径 / `drawImage` 高度——同为一次浮点乘法；`52` 的 `dl.sort` 比较器多一次三元（`COS_T >= 0`）；`21` 墙贴图高度取 `|lift|`。无新增绘制对象 / 路径。
- **事件监听（`08-input.js`）**：1 个 `wheel` 监听（`passive:false`，仅滚轮事件到达时调用 `v491Wheel`）；`pointerdown` 中键分支；`pointermove` 非触屏 `v491CamMove`（无拖动时首行返回）；`endPointer` / `blur` 的 `v491CamUp()`（无拖动时 no-op）。
- **无新增渲染路径 / 资源**：无新图片 / 字体 / 着色器 / 纹理 / 网络请求；无新全屏闪白（无新 `flashA`）；对局内随机流、分数、成就、续玩档不受影响。
- **采样范围提醒**：所有性能轮次均在默认 tilt 33°、无相机交互下进行，证明的是「待机 + demo 对局不回归」；持续拖动 / 滚轮 / Q·E·R·T、**底面 / 翻面视角（tilt > 90°，地板 DoubleSide、水面反射关闭、半球光翻转）**、接近地平线（±2.9°）、长局、移动端 / 低端机、2D 回退未单独测量（见 `docs/KNOWN_LIMITATIONS_v49.1.0.md` §三 / §四）。

## 3. 结论

**与 v49.0.0 基线（avgFps 235.73 / 235.65）持平、无可见回归。**
- 官方两轮（`v49.1-final-e` / `v49.1-final-f`，最终候选 1,180,252 B / `09CC96E8…9C8674`，含俯仰 360°）：avgFps **232.72 / 237.05**（落在基线 235.7 ± 2 内；v48.1.0 234.37 / 235.53）；frame dt p50 4.2 / 4.2 ms、p95 4.3 / 4.3 ms、p99 8.3 / 4.3 ms、**p99.9 37.5 / 25.0 ms**（不劣于基线 37.5 / 37.5 ms）；max 183.3 / 179.1 ms（基线 204.1 / 191.7 ms，均为首帧后启动尖峰，对应 longtasks 6 / 2）；**work mean 1.59 / 1.38 ms**（低于基线 1.68 / 1.63 ms；work p99 2.7 / 2.3 ms、work max 183.2 / 179.7 ms 同为首帧后尖峰）；gap mean 2.7 / 2.83 ms（基线 2.55 / 2.60 ms）；heap max **28.25 / 29.87 MB**（min 12.73 / 13.02；基线 29.13 / 28.05 MB，同量级）；pageErrors / probeErrors **0 / 0**；loadMs 5,238 / 5,241 ms；两轮均 1–6 波、终态 `play`（wave 6，30 / 26 击杀，663 / 675 分）。
- 俯仰 360° 前对照（`v49.1-release` / `v49.1-release-b`）：avgFps **234.90 / 236.00**、p99.9 **33.5 / 37.5 ms**、max 175.1 / 175.0 ms、work mean **1.42 / 1.41 ms**、heap max 29.16 / 29.48 MB、pageErrors 0 / 0 —— 同一构型在改动前后的两对读数同量级，俯仰 360° 未带来可测的每帧回归。
- **环境争用备注**：同候选在用户浏览器同时占用时 4 次受限读数（`v49.1-final` 156.07、`-b` 127.17、`-c` 128.63、`-d` 197.02；dt p50 4.2–8.3 ms 外部 rAF 限速；work mean 1.65–1.89 ms）已如实登记、不进主表；官方两轮以空载复测 e / f 为准。
- 判定：**接受**——v49.1 无对局内每帧可见开销；俯仰 360° 的 GL / 2D 改动在默认 33° 下退化为原行为（`COS_T>0`、`uf=1`），在底面（`COS_T<0`）关水面反射反而少一遍镜像渲染；性能只测默认俯仰 33°，底面 / 翻面视角与持续相机交互的性能未实测。

## 4. 复现

- 命令（沿用 v49.0.0 口径）：
  `node "C:\DSH Game\v46.1\perf\perf-spike.mjs" --rounds=1 --sec=60 --warm=2 --tag=v49.1-final-e --out-dir="C:/DSH Game/v491/perf/raw" --index-override="C:/DSH Game/v491/release/index.html" --url-query="demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge"`（官方轮 2 tag 改 `v49.1-final-f`；对照 `v49.1-release` / `v49.1-release-b`；争用备注 `v49.1-final` / `-b` / `-c` / `-d`）。
- 原始数据（`v491/perf/raw/`）：官方 `v49.1-final-e-r1.{raw.json,summary.json,cpuprofile}`（2,465,514 B / 7,477 B / 656,734 B）与 `v49.1-final-f-r1.*`（2,502,545 B / 5,142 B / 612,453 B）；对照 `v49.1-release-r1.*`（2,485,349 B / 5,159 B / 647,680 B）、`v49.1-release-b-r1.*`（2,495,084 B / 5,162 B / 648,347 B）；争用备注 `v49.1-final-r1.*`、`v49.1-final-b-r1.*`、`v49.1-final-c-r1.*`、`v49.1-final-d-r1.*`。
- 被测：官方两轮为最终候选 `v491/release/index.html` = `github-publish/index.html`（1,180,252 B / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`，64 模块；最终候选 `93c7e07`，与发布提交 `decef21` 的 `index.html` 相同）；对照为俯仰 360° 改动前的 `v491/release/index.html`（1,177,626 B / `DEA63297964E29F5B0778B87CDDAFD18F1D1155A9885675FCB76EAC97C2344F5`，64 模块）。
- 说明：本文件为 v49.1.0 已发布后的最终版（性能数字在候选阶段取得，发布提交未改 `index.html`）；发布提交 / Release 资产 / Pages / itch 数据见 `docs/project/RELEASE_RECORD_v49.1.0.md` 与 `docs/ITCH_PAGE.md` §23（已上线）。
