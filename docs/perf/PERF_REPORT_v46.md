# TINCAN v44.1.0 live 60s 性能尖峰剖析（线路 C · v46）

> 被测对象：已发布 `C:\DSH Game\github-publish\index.html`（790,615 B，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`，只读，未改一字）。
> 结论状态：**根因已定位（代码路径 + CPU 采样 + 针对性诊断 + A/B 验证四重证据）**。

## 0. 结论（TL;DR）

- **尖峰不是 GC、不是 CSS filter、不是 shader 首次编译为主，也不是「浏览器在 rAF 回调之外卡住」**。它发生在**游戏自己的 rAF 回调内部**（`update/draw` 同步执行），98%+ 的尖峰时长由 `work`（回调内耗时）构成。
- **触发链**：玩家/演示 AI 的子弹打碎一块砖 → `simBullets` 调用 `setTile(gx,gy,0)`（index.html:1808）→ 下一帧 `glRenderWorld()` 开头 `glEnsureTextures()`（index.html:9714）→ `floorSig` 里含**整张 grid 的哈希 `gridH`**（index.html:8029-8031）→ `floorSig` 变化 → **当帧同步整图重做**：
  1. `buildArtFloorCanvas(th)`（index.html:7485；内部在 7603-7612 把每块 BRICK/STEEL 周围 5px 的「墙根接触暗带 AO」烘进地面贴图，所以它依赖当前 grid）；
  2. `buildFloorDetailCanvas(theme)`（index.html:7712；含 `getImageData` 颗粒处理，7623-7625/7579）；
  3. **`glBuildDeco(theme)`（index.html:7829）**——最远点采样装饰布局，`minDistToChosen`（7938-7946）对每个候选遍历全部已选点做 `Math.hypot`，`while(filled<n)` 每一步再全量扫候选 → **O(n_cand² · n_chosen)**，单次约 **90–110ms**，两项合计约 **125–210ms/次**（视机器状态/是否有 profiler）；
  4. 新建 `CanvasTexture` 上传（`getProgramInfoLog` 等 GL 调用也在暂停采样里出现）。
- **实测**（3 轮干净 60s live，无 profiler）：`avgFps 206.83 / 183.63 / 194.36`，`dt p99.9 = 141.7 / 237.5 / 216.6 ms`，`max = 354.1 / 333.2 / 358.4 ms`；**暂停（work 或 gap ≥40ms）56 / 67 / 55 次，合计 7.59 / 13.20 / 11.46 s（占 60s 窗口 12.7% / 22.0% / 19.1%）**；其中 **`play` 态暂停 51 / 62 / 50 次（6.65 / 11.85 / 10.22 s），`between` 态（换波）固定 5 次（约 0.94–1.23 s）**。
- **A/B 验证（仅实验副本）**：把 `floorSig` 的 `gridH` 换成 `S.wave`（每波 `genMap()` 才变）后，同一 60s 口径：`avgFps 215.11`，`p99.9 45.8ms`，**`play` 态暂停从 50–62 次/6.65–11.85s 降到 10 次/595ms（-80%~-84% 次数，-91%~-95% 时长，max 101ms）**；`between` 态仍为 5 次/~1.4s（换波/换主题重建未动，最大 382ms）。
- **根因一句话**：**砖块可破坏 + 地面烘焙/装饰布局以「整图 grid 哈希」为签名 → 每碎一砖就同步重算整张地图的地面美术与装饰布局（其中 `glBuildDeco` 的 FPS 最远点采样是 O(n²·k)），把一次普通战斗事件变成 100–210ms 的主线程长帧。** 演示 AI 约每 0.8–1.2s 打碎一块砖，于是 60s 内出现 50–70 次尖峰，直接决定了 p99.9 与 max。

## 1. 环境

| 项 | 值 |
|---|---|
| OS / Node | Windows（win32），Node v25.9.0（脚本零第三方依赖） |
| 浏览器 | Chrome **159.0.8154.113**，headless=new，`--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11 --enable-webgl`，`--enable-precise-memory-info`（cua 探针内存采样用） |
| GPU renderer | `ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028A0) Direct3D11 vs_5_0 ps_5_0, D3D11)`（硬件 D3D11，非 SwiftShader） |
| 视口 | 2560×1600，DPR=1（`cv` 2560×1600，游戏逻辑 W=1260 H=930，`OPT.perf=2` 高画质） |
| 渲染管线终态（prof 轮实测） | `GL.hdr.enabled=true`、`GL._glFilter='none'`、`GL.canvas.style.filter='none'`、programs 34–35、geometries 71、textures 35、shadowMap on、`renderer.info.autoReset` 由探针接管 |
| 页面 URL | `http://127.0.0.1:<随机端口>/index.html?demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`（document-start 用 `mulberry32(43)` 覆盖 `Math.random`） |
| 每轮 | 全新 Chrome 进程 + 全新 profile（冷缓存/冷 shader 缓存）；`loadMs` 4.7–5.4s；等 `S.mode==='play'` 后静置 warm=2s 再 `begin()`；采样 60s |

> 为什么 URL 用 `demo=1` 而不是 `auto=1`：阅读 index.html:12184-12214 可知 `?auto=1` 只调 `startGame(wave)`，**不开启** `demo` 自动 AI；只有 `?demo=1` 才会 `demo=true` 让 AI 真实游玩到 wave6。这与 QA 基线 `36run_v441_live60.json`（`perf-v43.mjs --mode=live --wave=1 --qlt=2 --gl=1 --sec=60 --warm=2 --seed=43 --art=rustforge --raw`）完全同口径。CI 冒烟脚本按 Lead 指定的 `?auto=1&gl=1&wave=1&seed=43` 只验证就绪/渲染，不受此影响。

## 2. 统计口径纠正（关键）

`tools/perf-v43.mjs` 的 `dt` = 相邻两次 rAF 回调**时间戳**之差；`work` = 回调内 `performance.now()` 耗时。当回调被卡住时：
- 卡顿发生在**回调内部** → 该帧 `work≈130–210ms`，而它的 `dt` 仍是正常的 ~4.2ms；**下一帧**的 `dt` 才变成大值（rAF 时间戳推进了一大截）但下一帧自身 `work` 很小。
- 所以旧报告的「`work max 311.8ms`」与「`dt` 长帧时 `work≈1.5ms`」并不矛盾：**大 dt 帧的 `work` 小，是因为 `work` 记在了前一帧上**。按 `dt>50` 数列长帧会把一次 130ms 卡顿记成「只是主线程外/等待」，并且 p99.9 因量化到 240Hz vsync（4.1667ms 的整数倍：125=30×4.167、133.3=32×、208.3=50×、312.4=75×）而出现看似离散的 133.42ms。
- 本报告统一口径：**暂停 = 帧 `work ≥ 40ms`（回调内）或 `gap ≥ 40ms`（上一回调结束→本回调开始）**；`dt` 仍照常给出 p50/p95/p99/p99.9/max 以对齐旧报告。

**对 QA 原始 raw 的重算**（`reports/v441/qa/36run_v441_live60.json`，12779 帧）：`work≥40ms` 的暂停 **48 次，合计 6626ms（占 60.14s 窗口 11.0%）**，`work` 的 p99.9=136.9ms / max=311.8ms（帧 i=10949）；`dt p99.9=133.5`（QA 报告写 133.42，分位数取法略异）、`dt max=312.4`。即**原始 QA 数据里已经存在同样的「回调内 48 次、约 125–160ms」尖峰**，只是当时按 dt/work 分列未能归因。

## 3. 采样数据

### 3.1 各轮总表（采样窗口 60s）

| 轮次 | 配置 | frames | avgFps | dt p50 | dt p95 | dt p99 | dt p99.9 | dt max | work p99 | work max | gap p99 | gap max |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| QA 基线（2026-12-20 raw 重算） | perf-v43 live60 | 12779 | 212.47 | 4.2 | 4.3 | 4.4 | 133.42 | 312.4 | 2.5 | 311.8 | — | — |
| clean-r1 | 本脚本，无 profiler | 12410 | 206.83 | 4.2 | 4.3 | 8.4 | 141.7 | 354.1 | 3.6 | 353.8 | 4.5 | 140.6 |
| clean-r2 | 本脚本，无 profiler | 11020 | 183.63 | 4.2 | 4.3 | 8.4 | 237.5 | 333.2 | 3.2 | 333.3 | 5.1 | 126.9 |
| clean-r3 | 本脚本，无 profiler | 11663 | 194.36 | 4.2 | 4.3 | 4.4 | 216.6 | 358.4 | 2.5 | 356.5 | 3.4 | 127.3 |
| pilot-r1 | 本脚本，profiler 1ms | 11115 | 184.87 | 4.2 | 4.3 | 5.0 | 220.8 | 337.4 | 3.3 | 337.0 | 3.3 | 116.8 |
| prof-r1 | 本脚本，profiler 1ms | 10746 | 178.81 | 4.2 | 4.3 | 8.3 | 225.0 | 350.0 | 3.2 | 351.1 | 3.4 | 115.2 |
| exp-wavekey-r1（实验副本） | 无 profiler，`floorSig` 用 `S.wave` | 12907 | 215.11 | 4.2 | 8.3 | 8.4 | 45.8 | 383.3 | 3.0 | 382.4 | 5.7 | 101.4 |

（ms；`dt` 为 rAF 时间戳差分布，`work`/`gap` 为回调内/回调间真实耗时。profiler 1ms 采样两轮比无 profiler 略慢，作归因用，不当作性能基线。）

### 3.2 暂停（≥40ms，按 work/gap 真实归因）

| 轮次 | 暂停总数 | work 暂停 | gap 暂停 | 暂停总时长 | 占窗口 | 回调内占比 | play 态：次数 / 总时长 / 最大 | between 态：次数 / 总时长 / 最大 |
|---|---|---|---|---|---|---|---|---|
| clean-r1 | 56 | 55 | 1 | 7,591 ms | 12.7% | 98.2% | 51 / 6,653 ms / 173 ms | 5 / 938 ms / 354 ms |
| clean-r2 | 67 | 67 | 1 | 13,196 ms | 22.0% | 99.0% | 62 / 11,851 ms / 273 ms | 5 / 1,219 ms / 333 ms |
| clean-r3 | 55 | 54 | 1 | 11,456 ms | 19.1% | 98.9% | 50 / 10,222 ms / 245 ms | 5 / 1,234 ms / 357 ms |
| pilot-r1（prof） | 71 | 69 | 2 | 13,853 ms | 23.0% | 98.8% | 66 / 12,650 ms / 256 ms | 5 / 1,203 ms / 337 ms |
| prof-r1（prof） | 74 | 72 | 2 | 15,313 ms | 25.5% | 98.9% | 69 / 14,102 ms / 250 ms | 5 / 1,211 ms / 351 ms |
| **exp-wavekey-r1（实验副本）** | **15** | 13 | 2 | **2,010 ms** | **3.4%** | 90.1% | **10 / 595 ms / 101 ms** | 5 / 1,416 ms / 382 ms |

- 每轮都自然从 **wave1 推进到 wave6**（`wavesSeen=1,2,3,4,5,6`；`play ≈54–55s`、`between ≈4.7–6.0s`、`cards ≈0.03–0.16s`），与基线一致。
- clean 三轮 `play` 态暂停每次约 125–270ms（pause 时长直方图：r1 集中在 ~150ms、r3 集中在 ~200ms、r2 在 100–270ms 混合；轮间差异来自机器/演示 AI 节奏），约每 0.8–1.2s 一次；`between` 态每轮 5 次（每次 180–380ms）对应换波/换主题的 `genMap` + 整图重建，最大的一次固定出现在 wave5→6（主题 0→1）。
- `longtasks`（PerformanceObserver，>50ms 主线程任务）数：clean-r1/r2/r3 = 52/65/55，pilot=68，prof=73，exp=9 —— 与 work 暂停计数同量级，独立佐证「主线程长任务」而非合成器/GPU 等待。

### 3.3 堆内存（伴随现象，不是根因）

每 200ms 采 `performance.memory`：clean 轮 `usedJSHeapSize` 在 11.6–60.0MB 间锯齿波动，>2MB 的下降 88–96 次/60s，单次最大下降 35–46MB —— 说明 JS 堆有持续分配/回收，但 **CPU profile 中 `(garbage collector)` 在暂停窗口内仅 79–90ms/60s（0.1–0.2%）**，总 GC 采样约 170–200ms/60s；GC 不是尖峰来源（可另行治理分配速率，但优先级低）。

## 4. 根因定位证据链

### 4.1 CPU Profiler 对齐（prof-r1，72 个 work 暂停 / 15.1s 窗口采样 15.5s）

| 暂停窗口内 self time 函数 | 采样耗时 | 说明 |
|---|---|---|
| `minDistToChosen`（index.html:7938） | **6,482.7 ms** | `glBuildDeco` 内最远点采样内层循环（`Math.hypot` 全量候选遍历） |
| `(idle)` | 1,993.3 ms | profiler 采样到的主线程等待/非 JS 空档（非根因） |
| `_surfFbm`（6970） | 779.3 ms | `buildArtFloorCanvas→surfFloorForgeBase`（7013）地表 FBM 噪声 |
| `_ar`（6692） | 749.2 ms | 全图逐像素/逐格调用的哈希函数 |
| `buildArtFloorCanvas`（7485） | 747.4 ms | 地面烘焙主函数 |
| `getProgramInfoLog`（native） | 621.9 ms | GL 程序/着色器状态查询（重建后新材质/上传相关） |
| `glBuildDeco`（7829） | 614.9 ms | 装饰布局 FPS 外层 |
| `getImageData`（native） | 601.8 ms | 纹理生成中的画布读回（颗粒/高度图等） |
| `glEnsureTextures`（8002） | 397.3 ms | 重建入口自身 |
| `(program)` | 343.6 ms | 原生/未归类 |
| `surfFloorForgeBase`（7013） | 218.2 ms | 熔炉/荒野连续地表基底 |
| `_surfPNoise`（6980） | 195.0 ms | 地表噪声 |
| `bufferSubData` / `surfBuildDetailCanvas` / `putImageData` | 169 / 103 / 52 ms | 细节点图/上传 |
| `(garbage collector)` | **79.2 ms** | 仅 0.5% |

pilot-r1 同样形态：`minDistToChosen` 5,602ms、`_surfFbm` 681ms、`buildArtFloorCanvas` 689ms、`glBuildDeco` 626ms、`getImageData` 582ms、`getProgramInfoLog` 449ms，GC 仅 89.5ms。

### 4.2 针对性诊断：`diag-sig.mjs`（30s，每 100ms 轮询 `floorSig` 分量）

- 30s 内 `floorSig` 变化 **29 次**（约每秒 1 次），`stored==sig` 每次均为 true（即每次变化后下一帧确实走了重建分支）。
- 唯一变化分量是 `gridH`；`W=1260, H=930, theme=0, ART_KEY='forge', floorCells.length=521` 全程不变。
- 每次 `gridH` 变化的同时 `counts[1]`（BRICK 格数）恰好减 1（32→31→30→…），`counts[0]` 加 1；`counts[2]=142`（STEEL）、`counts[3]`（GRASS）不变 —— **每一块砖被打碎 = 一次 floorSig 变化 = 一次整图重建**。
- 代码路径：`simBullets` 内子弹撞砖 `if(tt===BRICK){ setTile(gx,gy,0); debris(); smoke(); spark(); shake(); SFX.brick(); b.dead=true; break; }`（index.html:1807-1813）→ `setTile` 写入 `grid[gy*GW+gx]=0`（675-677）→ 下一帧 `glRenderWorld()` 首行 `glEnsureTextures()`（9714）→ `floorSig` 比对（8029-8031）→ 重建（8033-8052、8048 `glBuildDeco`）。
- `buildArtFloorCanvas` 依赖 grid 的原因：7603-7612 把每块墙周围 5px 的「墙根接触暗带（Cheap AO）」烘进地面贴图；`glBuildDeco` 依赖 grid 的原因：7880/7901 只在不等于 0 的格之外选装饰候选、7892 按相邻 STEEL 计 `steel` 评分。**语义上每碎一砖更新是正确的，错在实现方式：整图重烘焙 + O(n²·k) 的装饰重排，且同步发生在战斗帧内。**
- `glUpdateWalls()`（8170-8244）本身每帧全量重建所有墙实例（约 2,600 格），是常态 ~1.4ms/帧 `work` 的主要组成部分，但**不是**尖峰（它每帧都一样，不产生 100ms 级卡顿）。

### 4.3 A/B 验证（仅工作区内实验副本，非发布补丁）

`make-exp-wavekey.mjs` 把发布 `index.html` 复制到 `v46/C/perf/exp/index.wavekey.html`，只改一行：

```
- const floorSig = W + 'x' + H + '|' + S.theme + '|' + ART_KEY + '|' + (floorCells ? floorCells.length : 0) + '|' + gridH;
+ const floorSig = W + 'x' + H + '|' + S.theme + '|' + ART_KEY + '|' + (floorCells ? floorCells.length : 0) + '|' + 'wave' + S.wave;
```

`perf-spike.mjs --index-override=exp\index.wavekey.html` 仅让 `/index.html` 由实验副本响应，vendor/等其余资源仍来自发布仓库（只读）。单轮同口径 60s 结果见 3.1/3.2 表最后一行：
- `play` 态暂停（≥40ms）**50–62 次 → 10 次**，时长 **6.65–11.85s → 0.595s**，最大 **245–273ms → 101ms**；
- `avgFps` 183.6–206.8 → **215.11**；`dt p99.9` 141.7–237.5 → **45.8ms**；
- `between` 态 5 次暂停仍在（938–1,234ms → 1,416ms，最大 333–357 → 382ms），且 wave5→6 主题切换仍是单次最大尖峰（383ms）：说明「换波/换主题重建」是另一条独立尖峰来源，未包含在本次一行补丁里。
- 残余 `play` 暂停 10 次中 8 次为 40–62ms 的小停顿（来源未细分，见 §6）；2 次为开局 gap（101/97ms，冷启动后）。
- 局限：A/B 为先后单轮对照（非交错多次），轮间本身有方差；但次数/时长的下降幅度与机制完全一致，仍属强证据。

## 5. 修复建议（按性价比排序；均只改 index.html，未在本次执行）

### P0（立即，预期消除 80%+ 战斗内尖峰）：砖块破坏不再触发整图烘焙/装饰重建

思路：把「静态底图（每波/每主题才变）」与「动态贴花（墙根 AO、砖块残骸、装饰）」解耦。

1. **最小改动（即实验验证的一行）**：`floorSig` 去掉 `gridH`，改用 `S.wave`（每波 `genMap()` 递增）作为地图代次。效果：碎砖不再重建；但被碎砖的 5px 墙根 AO 会残留到本波结束（视觉瑕疵可接受度需美术确认；波内 `water`/`GRASS` 不变，故只有 AO/deco 残留问题）。
2. **更正确的增量方案**（推荐）：`setTile(gx,gy,v)` 时置 `floorDirtyCells`（只记 `{gx,gy}`）与 `decoDirty` 标记；`glEnsureTextures()` 不再因 `gridH` 整体重建，而是：
   - 地面贴图：在 `buildArtFloorCanvas` 产出的 2D 画布上**只重绘受影响砖块周围 ±5px 区域**（把该小块 canvas 源区域重画为「无 AO 底色」——由于 AO 是 alpha 叠加，可预先保存不含 AO 的底图副本，或对脏区用 `texSubImage2D` 补丁），零整图成本；
   - 装饰：`glBuildDeco` 仅在 `S.wave`/`theme` 变化时重算；碎砖只需即时移除/隐藏位于该格的装饰实例（或在 `glBuildDeco` 阶段记录每个实例所属格，碎砖时把对应实例缩为 0）——AO 与 deco 都不再全图重排。
3. 合批：若一格内多块砖同帧被毁，收集脏格在帧末一次性处理；必要时把地面烘焙/装饰重建挪到 `between/cards` 过渡或 `requestIdleCallback`/Worker（`OffscreenCanvas`）。

### P1（换波尖峰）：wave 过渡的整图重建（每轮 5 次、单次 180–382ms，wave5→6 最大）

- 在 `nextWave()→genMap()` 后的 `between` 卡片阶段一次性完成重烘焙（已经在 between 发生，但仍是单帧同步 200–380ms）：拆成多帧分片（按主题底图/细节/装饰/纹理上传分片）或用 `OffscreenCanvas` 后台生成后再 `transferToImageBitmap`/`texImage2D`；`getImageData` 颗粒处理（单次约 200ms，wave6 首次出现）按主题缓存结果，五主题各只算一次。
- 过渡阶段可先显示纯色/旧图 + 选卡 UI，待新图就绪再替换，避免玩家可感知卡顿。

### P2（算法/缓存，降低重建本身成本）

- `glBuildDeco` 的 `minDistToChosen` 内层用平方距离 + 类型化数组/预取候选坐标，去掉每对点的 `Math.hypot` 与对象属性访问（可快 3–10 倍）；或把候选/已选做空间网格，把 O(n²·k) 降到近线性；FPS 选点本身可保留但要向量化。
- `glBuildDeco` 结果只依赖 `theme` + grid（`_ar` 为纯函数，未见 `grnd/rnd`），可在同波内缓存；`buildArtFloorCanvas` 的「主题静态底」与「墙根 AO 层」分离并各自缓存（底图按主题缓存，AO 按脏区更新）。
- `glUpdateWalls()` 每帧全量重建 ~2,600 格实例矩阵（常态 work 的主要部分）：改为仅在 grid/theme/画质变化时重建（`setTile` 置 `wallsDirty`），可进一步降低常态帧耗时并让 240Hz 更稳。
- 减少每帧临时对象/数组分配（GC 约 170–200ms/60s，非尖峰主因但可减压）。
- 另：`cards` 界面第一帧 `measureText` 约 75ms（一次性）、`getImageData` 约 203ms（wave 过渡主题切换）已在 profiler 中看到，对应 P1 的缓存/预热可顺带消除（可预量一次字体/预建主题纹理）。

### 验收建议（回归门禁）

- 在 CI 或 nightly 加一条 60s live perf 门禁（复用 `v46/C/perf/perf-spike.mjs`）：`play` 态暂停（≥40ms）次数 **= 0（或 ≤1）**、`dt p99.9 < 16.7ms`（修复 P0+P1 后）；并保留 `between` 态单独预算（≤1 次/波，每次 ≤50ms）防止把重建挪到过渡后变成新尖峰。

## 6. 残余与未解

- exp 副本 `play` 态仍有 10 次 ≥40ms 暂停（8 次 40–62ms、2 次开局 gap ~100ms），未逐帧细分来源；候选为碎砖后其它按 grid 变化的按帧逻辑（如尘埃/碎片/墙体实例缓冲上传 `bufferSubData`）或 GC/机器抖动，需要对新副本再跑一次 1ms profiler 对齐确认。
- `between` 态 5 次/轮（0.94–1.42s 合计，最大 382ms）未修，属 P1。
- 轮间方差明显（同一版本 clean 轮 `avgFps` 183.6–206.8、`play` 暂停 50–62 次），与演示 AI 的碎砖节奏、本机后台负载/GPU 状态有关；所有数字均为本机本时段的单轮实测，不宣称跨机常量。基线 212.47fps 为 2026-12-20 QA 原始记录，与本次 clean 轮不同时段，对比以本轮 clean 与 exp 为主。
- 本次未修改 `github-publish/index.html` 及任何发布资产；实验补丁只在 `v46/C/perf/exp/`。

## 7. 文件与复现命令

工作目录 `C:\DSH Game\v46\C\perf\`：

| 文件 | 说明 |
|---|---|
| `perf-spike.mjs` | 采样主脚本（零依赖；同目录 `../cdp-lite.mjs` 的 `launchBrowser`；本地静态 HTTP 服务 + document-start 探针 + 可选 CDP Profiler + `--index-override` 实验副本）。参数：`--rounds --sec --warm --seed --tag --profile --sampling-us --index-override --out-dir --start-round` |
| `analyze-profile.mjs` | 把 `.cpuprofile` 与 raw 的暂停窗口（work/gap≥thr）对齐，输出暂停内 self-time top / 每窗口 top 归属 / 类别占比 |
| `diag-sig.mjs` | 诊断 `floorSig` 各分量（W/H/theme/ART_KEY/floorCells/gridH/墙格计数）变化时点 |
| `summarize-rounds.mjs` | 从 raw 计算正确口径统计并输出 `raw/rounds-summary.json` |
| `make-exp-wavekey.mjs` + `exp/index.wavekey.html` | 生成 A/B 实验副本（仅 `floorSig` 一行不同） |
| `analyze-baseline.mjs` | 对旧 perf-v43 raw 的初版分析（注意其「dt 长帧」口径，结论以本报告 §2 为准） |
| `raw/clean-r{1,2,3}.raw.json`（约 2.0–2.2MB/个）+ `.summary.json` | 3 轮干净 60s 原始数据（逐帧 dt/gap/work/ctx + 200ms heap + longtasks） |
| `raw/pilot-r1.*`、`raw/prof-r1.*`（raw + `.cpuprofile` 约 0.6MB） | 两轮带 1ms CPU Profiler 的归因数据 |
| `raw/exp-wavekey-r1.*` | A/B 实验副本 60s 数据 |
| `raw/rounds-summary.json` | 六轮汇总（机器可读） |
| `ci-smoke-local.png` | CI 冒烟脚本截图（1280×800 视口，另见 `v46/C/REPORT.md`） |

复现：

```powershell
cd "C:\DSH Game\v46\C\perf"
# 1) 3 轮干净采样（约 3×68s）
node perf-spike.mjs --rounds=3 --sec=60 --warm=2 --tag=clean --profile=0
# 2) 带 CPU Profiler 的归因轮
node perf-spike.mjs --rounds=1 --sec=60 --warm=2 --tag=prof --profile=1
node analyze-profile.mjs raw\prof-r1.raw.json raw\prof-r1.cpuprofile --thr=40
# 3) floorSig 诊断（约 35s）
node diag-sig.mjs --sec=30 --every=100
# 4) A/B 实验副本
node make-exp-wavekey.mjs
node perf-spike.mjs --rounds=1 --sec=60 --warm=2 --tag=exp-wavekey --profile=0 --index-override=exp\index.wavekey.html
# 5) 汇总
node summarize-rounds.mjs raw\clean-r1.raw.json raw\clean-r2.raw.json raw\clean-r3.raw.json raw\pilot-r1.raw.json raw\prof-r1.raw.json raw\exp-wavekey-r1.raw.json --json-out=raw\rounds-summary.json
```
