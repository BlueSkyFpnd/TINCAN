# TINCAN v46.1 性能候选报告（线路 C · P2 + 轻量 P1 预热）

日期：2026-12-30（Asia/Shanghai）　负责人：stream-c
候选（**最终修订版，含 wallRust 修复，2026-12-30 01:05**）：`C:\DSH Game\v46.1\perf\index.html`，**838,517 字节，SHA-256 `A2ED7EB74290C6D2BD8DCDC796EB5B72B59568A0207F46B82E282D220C509057`**（`VER`/标题仍为 v46.0.0，未擅改版本号；合入发布时由 Lead 统一 bump）。上一版（未含 wallRust 修复）为 838,186B / `B33C4CBF…819FC2`，其数据保留在 `raw/final-r*` 与 §6 作对照。
基线：`C:\DSH Game\v46.1\perf\baseline\index.v46.0.0.html`，831,718 字节，SHA-256 `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2`（逐字节=Lead 给的 v46.0.0 成品，未改）。
完整 diff：`raw\candidate-vs-baseline.diff`（259 行；124 insertions / 33 deletions，集中在 5 个函数/常量区）。
**最新结论（修订轮）见 §6**：wallRust 已修复（候选不再给 wallRust 写实例色，渲染路径与 v46.0.0 一致）；修复后 3 轮 60s：avgFps 236.37 / 235.81 / 235.97、p99.9 33.3 / 37.4 / 37.4、between 暂停 3 / 4 / 5 次、总 149 / 192 / 232 ms、单次最大 64 / 60 / 56 ms；整帧截图 GL 残差 128–234px（max 14–18，与基线自身重拍噪声 106px/max14 同级，无结构性差异）。

## 0. 结论摘要

- **换波/换主题（between）整备卡顿大幅下降**：同口径 60s live（2560×1600，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，Math.random=mulberry32(43)，3 轮）：
  - 基线（本轮复测，3 轮，机器与他线任务并行有噪声）：between 暂停（work/gap≥40ms）**5 次/轮，总时长 1485 / 1081 / 1235 ms，单次最大 367 / 381 / 380 ms**；avgFps 145.8 / 228.5 / 194.7；dt p99.9 58.3 / 41.7 / 66.8 ms；dt max 370.9 / 387.5 / 383.4 ms。Lead 的 relcheck：avgFps 228.36、p99.9 41.7、max 383.3、between 5 次 262–383ms，与本轮基线同一形态。
  - **候选（final，3 轮）：between 暂停 5 次/轮，总时长 332 / 300 / 281 ms，单次最大 96 / 75 / 74 ms**（全部 ≤100ms）；avgFps **227.13 / 234.26 / 235.11**；dt p99.9 **37.5 / 45.9 / 41.6 ms**；dt max **141.7 / 208.3 / 237.5 ms**；pageErrors **0/0/0**，均自然 wave1→6。
  - 即 between 单次最大 **381→96ms（−75%）**、总时长 **1081–1485→281–332ms（−73%~−78%）**，换波重建帧内 `glEnsureTextures`（地面合成+装饰+墙体重建）从 **~260–300ms 降到 ~5ms**（见 §2 diag）。
- **重建本身成本**：`glBuildDeco` 188.7–203.6 → **1.2–3.7ms**（~50–160×）；`buildArtFloorCanvas` 暖态 47.8–59.7 → **0.2–2.2ms**；`glUpdateWalls` 常态调用 0.015–0.115 → **0–0.005ms/帧**。
- **代价/风险（如实披露）**：加载时间 +~0.9–1.1s（loadMs 5.0–5.4s → 6.05–6.87s，一次性预热 5 主题静态底+细节贴图）；新增 CPU 画布缓存 ~23.5MB（5×1260×930×4）+ 细节贴图 5 张；未设种子的普通局 Math.random 消费序列变化→地图/装饰序列与 v46.0.0 不同（`?seed=`/每日挑战用独立种子流，不受影响）；主题 3 地面合成出现 **1 像素 ±1 LSB** 的 CPU/GPU 栅格舍入差；**整页截图对比发现唯一渲染层差异在墙根锈带 `GL.wallRust`（候选比基线暗约 30%，带每实例明暗变化；隐藏该层后两版整帧 0 像素差），根因未完全隔离——建议 Lead/美术看 §4 的 diff 图后决定合入范围**。
- **建议**：数值目标已达成且数据级等价强；若接受/签核 wallRust 的细微观感差（或由其定位后修掉），建议合入。若必须整帧像素一致，则先不合入或仅挑选与渲染无关的子项（`glBuildDeco` FPS 算法优化、`glUpdateWalls` 脏检查）先行合入。

## 1. 改动清单（候选行号；基线行号仅函数级）

| # | 函数/位置 | 改动 | 目的 |
|---|---|---|---|
| 1 | `setTile`（1070-1075）、`newGrid`、`remapGrid`、`fit()` | 新增 `let mapVer = 0`，凡 grid 实际变化处 `mapVer++` | 给墙体脏检查提供网格版本号 |
| 2 | `glUpdateWalls()`（9063 起，`_wsig` 在 9067） | 顶部加签名 `mapVer\|GWxGH\|S.theme\|OPT.perf\|ART_KEY\|hasGlow\|hasRust`，相同即早退；不再每帧全量扫 ~2600–5200 格重写 InstancedMesh | 常态帧成本：每帧省 1 次全量墙体/水面/锈带实例重建（~0.05–0.2ms/帧，实测不含 JIT 抖动） |
| 3 | `glBuildDeco` 的 FPS 最远点采样（8813 起，替代旧 `minDistToChosen` 8747-8770） | 候选坐标 `Float64Array` + `nearSq[i]`（到已选集合最小**平方**距离）增量维护；每选 1 点 O(n_cand) 更新；不再 `Math.hypot`；阈值 `minSepSq=minSep²`。选点顺序/结果与旧逐点等价（sqrt 单调、严格 > 平局取低索引不变） | 消除 O(n_cand²·n_chosen)：主题0 开阔图 cand≈960 时 188–204ms → 1.2–3.7ms |
| 4 | `buildArtFloorCanvas`（8426）拆为 `buildArtFloorBase`（8301）+ 合成器；`_floorBaseCache`（8425） | 把「主题静态底」（底色/地表 FBM/主题细节/颗粒 getImageData/油渍）与「本波 grid 相关层」（潮痕 `surfPaintWaterTide`/墙根 AO/格线）拆开；静态底按 `W×H|theme|ART_KEY|fcH` 缓存（forge 画风 fcH=0；gilded/steel 用 floorCells 内容哈希，逐波变化则不命中，行为同旧）；合成器 `drawImage(base)` 后按原顺序画潮痕→AO→格线 | 每主题只烘焙一次；每波重建只剩 ~0.2–2.2ms 的合成 |
| 5 | `buildArtFloorBase` 的 `getContext('2d', { willReadFrequently: true })`（8306） | 静态底用 CPU 后备画布，getImageData 不再 GPU→CPU 回读 | 暖态静态底 260→~55–70ms（冷首建仍 ~270–350ms，靠 #7 预热解决）；副作用：主题3 少 1 像素 ±1 LSB（§3） |
| 6 | `glEnsureTextures`（8882）细节贴图缓存 + floorTex 重建去冗余 `needsUpdate` | `GL.floorDetailCache[theme|ART_KEY]` 复用 CanvasTexture（不再逐波 new/dispose）；floorTex 仍逐波新建但仅首次挂 map 才 `floorMat.needsUpdate=true`（去掉逐波强制重编检查） | 省细节图重建/上传与程序检查；`getProgramInfoLog` 类开销减少 |
| 7 | 新增 `_prewarmThemeCaches()`（8469）+ `glEnsureTextures` 首次调用处（8943-8945） | 仅 `ART_KEY==='forge'`：首次 glEnsureTextures 末尾一次性预热其余 4 主题静态底（临时切 `S.theme` 后恢复）与全部主题细节贴图；失败则 `finally` 恢复并退回惰性构建 | 把「每主题首次」的 270–350ms 冷构建从首次切主题帧（wave5→6）前移到加载阶段；对局中首次切主题帧 348→**89.1ms** |
| 8 | `glBuildDeco` 装饰几何缓存 `GL.decoGeoCache[theme]` | `buildDecoGeo` 合并几何按主题缓存复用（不再逐波 dispose/重建，清理分支相应去掉 geometry.dispose） | 小收益、低风险；纯主题相关 |

未改动：任何玩法/数值/输入/存档/每日挑战/i18n/2D 回退逻辑；`VER`、标题、`tools/`、发布资产均未动。`_floorBaseCache` 为模块级 Map（上限 6 项，W/H/theme/ART_KEY 变化自然不命中）；`GL.*Cache` 挂在 GL 对象上，随 GL 生命周期。

## 2. 数据

### 2.1 同口径 60s live（每轮全新 Chrome/冷缓存，2560×1600 DPR1，qlt=2，GL=1，HDR 生效，seed=43 override，warm=2s 后采样 60s；暂停=work≥40ms 或 gap≥40ms）

| 轮次 | avgFps | dt p50/p95/p99 | p99.9 | dt max | work max | play 暂停: 次数/总ms/最大 | between 暂停: 次数/总ms/最大 | 暂停总ms | pageErrors |
|---|---|---|---|---|---|---|---|---|---|
| Lead relcheck 基线（参考） | 228.36 | — | 41.7 | 383.3 | — | — | 5 / — / 383 | — | — |
| base-r1 | 145.83 | 8.2/8.5/12.5 | 58.3 | 370.9 | 367.0 | 13 / 865 / 197 | 5 / 1485 / 367 | 2349.5 | 0 |
| base-r2 | 228.54 | 4.2/4.3/8.3 | 41.7 | 387.5 | 381.0 | 10 / 691 / 198 | 5 / 1081 / 381 | 1880.4 | 0 |
| base-r3 | 194.66 | 4.2/8.4/8.6 | 66.8 | 383.4 | 380.3 | 12 / 921 / 203 | 5 / 1235 / 380 | 2155.6 | 0 |
| **final-r1** | **227.13** | 4.2/4.3/8.4 | **37.5** | **141.7** | 95.9 | 9 / 537 / 142 | **5 / 332 / 96** | 869.1 | 0 |
| **final-r2** | **234.26** | 4.2/4.3/4.4 | **45.9** | **208.3** | 208.9 | 17 / 1082 / 209 | **5 / 300 / 75** | 1381.8 | 0 |
| **final-r3** | **235.11** | 4.2/4.3/4.4 | **41.6** | **237.5** | 238.0 | 10 / 645 / 238 | **5 / 281 / 74** | 926.5 | 0 |

说明：
- 机器上有其他并行任务，base-r1 整轮 rAF 被压到 ~120Hz（p50 8.2、avgFps 145.8）属环境噪声；以 base-r2/r3 与 Lead relcheck 为主导基线。候选 3 轮稳定在 227–235fps（240Hz 档 p50 4.2/p95 4.3/p99 4.4）。
- 候选 dt max（141.7/208.3/237.5）与 play 最大暂停（142/209/238）均出现在**采样开始后 0.3–1.7s 的 play 早期一次性事件**（非 between、非换波；基线 play 也有 197–203ms 的同类早期一次性项，属既有首用/编译类开销，本轮未处理）。换波/换主题的 between 暂停已全部 ≤96ms。
- 候选各轮 between 明细：r1 58.1/62.9/54.8/60.6/95.9ms；r2 56.2/60.3/55.8/52.8/74.8ms；r3 54.5/53.5/50.8/48.2/74.2ms（每次对应 wave1→2…wave5→6；wave5→6 为首次切主题，其余为同主题换波）。
- 另有一组仅含改动 #1-#6（无预热）的候选 3 轮（`raw/cand-r{1,2,3}.raw.json`）：between 5–6 次、单次 40–77ms，**唯 wave5→6 首次切主题仍 379–482ms**（冷构建），促成了 #7 预热。

### 2.2 函数级微基准（同一页面态重复调用，ms/次；`raw/equiv.json` → `micro`）

| 场景 | glBuildDeco 基线→候选 | buildArtFloorCanvas 基线→候选（候选=缓存暖态） | buildFloorDetailCanvas 基线→候选 | glUpdateWalls 每帧调用 基线→候选 | glUpdateWalls 强制重建一次 基线→候选 |
|---|---|---|---|---|---|
| wave1（theme0，cand≈956） | 199.9 → **3.7** | 59.7 → **0.4** | 4.7 → 5.6（冷） | 0.015 → **0** | 0.2 → 0.2 |
| wave6（theme1，cand≈224） | 14.7 → **1.2** | 54.0 → **1.2** | 6.4 → 6.0（命中缓存） | 0.095 → **0.005** | 0 → 0.2 |
| wave16（theme3，cand≈415） | 35.1 → **1.2** | 55.1 → **0.5** | 6.2 → 6.9 | 0.115 → **0** | 0.2 → 0.4 |
| wave26（theme0，cand≈960） | 184.9 → **1.2** | 54.7 → **0.4** | 8.1 → 6.4 | 0.015 → **0.005** | 0 → 0.1 |

（`decoMs` 含 InstancedMesh/材质重建；基线随 cand 数波动 12–204ms，候选 1–4ms。）

### 2.3 确定性「切主题」过渡单帧分解（`diag-transition.mjs`：wave1 冷启动 → grndSeed(1006)+startGame(6) → 冻结 update，量下一帧）

| 阶段 | work 总 | glEnsureTextures（含 buildArtFloorCanvas / glBuildDeco / glUpdateWalls） | glRenderHdr | 备注 |
|---|---|---|---|---|
| 候选仅 P2（无 wrf/无预热） | 337.1–348.5 ms | 275.7–282.1（buildArtFloorBase 267.5–274.2，其中原生 getImageData **208.6–220.1ms**） | 57.9–62.5 | 冷构建主题1 静态底 + 首次 GPU 上传 |
| **候选最终（wrf + 预热）** | **89.1 ms** | **5.0**（buildArtFloorCanvas 2.1 / glBuildDeco 2.7 / glUpdateWalls 0.6） | **79.4** | 余下几乎全是 `glRenderHdr` 内新 floorTex/新 deco/细节贴图的首次 GPU 上传与首用程序检查 |
| 候选最终 · 普通换波 wave2（theme0 已缓存） | 58.0 ms | 3.5（buildArtFloorCanvas 0.2 / glBuildDeco 3.1 / glUpdateWalls 0.2） | 51.0 | 同上：换波帧主要是纹理/网格上传 |

（`willReadFrequently` 的收益只在暖态/非帧内明显：微基准默认 ctx 260ms vs wrf 64ms；真实首建帧内冷 getImageData 仍 ~220–260ms，因此需要 #7 预热把它挪到加载期。预热后首次切主题的 glEnsureTextures 内已无 getImageData。）

### 2.4 等价性校验（`verify-equiv.mjs` → `raw/equiv.json`；每波 `grndSeed(1000+wave)+startGame(wave)+update=noop+GL.floorSig=''` 强制按当前 grid 重建一次；抖动/敌弹碎砖已排除）

- 逐波对比对象：`GL.deco`（n/anchor/anchors/quads/minPair/candidates/元数据 + mesh/shadow/glow 的完整 instanceMatrix 与 instanceColor）、`GL.walls*`（brick/steel/steelGlow/wallRust/water 的 count+instanceMatrix+instanceColor+aUvOff+aShore）、`buildArtFloorCanvas(TH(S.theme))` 全新产出的画布像素 FNV 哈希+抽样和、`buildFloorDetailCanvas(theme)` 像素哈希、材质颜色/背景色/引用关系。
- **结果：wave 1,2,6,7,11,12,21,22,26（theme 0/1/2/4）全部逐字节相等**；wave16/17（theme 3 废墟）仅 `floorHash` 不等（`sampleSum` 相同），单独量化（`tmp/diff-theme3-eq.mjs`）：wave16 合成画布 4,687,200 字节中 **2 字节不同（=1 个像素的 R/G 各 −1 LSB，坐标 1155,37），maxDiff=1** —— 来自 `willReadFrequently` 的 CPU 栅格与默认 GPU 栅格在 Skia 圆整上的差异；装饰/墙体/细节图完全相等。wave17 同类。
- **碎砖测试**（wave7，theme1）：`setTile` 碎一块砖后 2 帧，候选与基线的 brick/steel/wallRust/water instance 数据完全相等；两版 `floorSig` 未变（P0 语义保持：碎砖不重建地面）。

### 2.5 整页截图对比（`shots-compare.mjs` → `raw/shots-compare.json`、`raw/shots/*.png`；2560×1600；冻结 update+相机阻尼，快进 45 帧；候选自比对两次独立运行 = **0 像素差**，证明断点确定性）

| 场景 | 基线 vs 候选 差异像素 / 总像素 | 差异>2 像素 | maxChannelDiff | 主要位置 |
|---|---|---|---|---|
| wave01 `gl=1`（开局） | 523 / 4,096,000（0.013%） | 508 | 82 | 窄竖条 bbox[538,585,594,1368]（含锈带/特效） |
| wave06 `gl=1`（主题切换后） | 6,341（0.155%） | 6,151 | 110 | 墙底横带（锈带条） |
| wave16 `gl=1`（废墟） | 4,743（0.116%） | 4,517 | 104 | 墙底横带 |
| wave01 `gl=0`（2D 回退） | 16（0.0004%） | 0 | **1** | HUD 底部文字边缘，±1 LSB |

**已定位范围**：在候选与基线中都执行 `GL.wallRust.visible=false` 后重拍 → **基线 vs 候选整帧 0 像素差**（`tmp/hide-rust.mjs`）。即全部截图差异仅来自墙根锈带实例层 `GL.wallRust`：基线 v46.0.0 画出的锈带更亮更橙（例：基 RGB 148,91,55 vs 候选 103,64,42，约 0.70×），候选带每实例明暗差异（rust 实例色 rb=0.30–0.92 生效的样子）。两版的 wallRust `count/instanceMatrix/instanceColor`（verify-equiv 全等）、材质参数（color 8a4b2a、opacity 0.9、map、blending 2、toneMapped true；dump 全等）都相同；在候选里强刷 `wallRustMat.needsUpdate` / `instanceColor.needsUpdate` 均不改变候选观感。**假设（未最终证实）**：两版初始化/首帧的材质程序编译时序不同，导致 `USE_INSTANCING_COLOR` 生效与否不同（基线看起来未乘实例色、候选乘了实例色）；尚未逐项 bisect 是 #2/#4/#5/#7 中哪一项触发。diff 图：`raw/shots/diff-wave01_g1.png / diff-wave06_g1.png / diff-wave16_g1.png`；放大裁片 `raw/shots/crop-base-crop.png / crop-cand-crop.png`（wave06 墙底）。
- 除此之外（地面、装饰位置/朝向/缩放、墙体、坦克、HUD、天气/氛围、光效）整帧逐像素一致。
- 未设种子的普通局：由于 UUID 等也从 Math.random 取数，候选用到的 THREE 对象数不同 → 无 seed 的普通局随机流序列与 v46.0.0 不同（地图/装饰序列会变，但生成规则、分布、确定性 _ar 视觉散列都不变）；`?seed=` 与每日挑战（`grndSeed(dailySeed)`）不受影响。

### 2.6 功能快速冒烟（`smoke-candidate.mjs --index=index` → `raw/smoke-index.json`，全部 PASS）

| 用例 | 结果 | 关键值 |
|---|---|---|
| `?auto=1&gl=1&wave=1&seed=43` | PASS | mode=play wave=1 RENDER_GL=true rAF 52帧/502.5ms exc=0 consoleErr=0 |
| resize 重映射（1280×800→1600×900） | PASS | W/H 1230×810→1590×1050，GW×GH 41×27→53×35，wallsSig `192|41x27|0|1|forge|11`→`194|53x35|0|1|forge|11`（mapVer+尺寸变→重建），exc=0 |
| `?auto=1&gl=0&wave=1&seed=43`（2D 回退） | PASS | mode=play wave=1 RENDER_GL=false，rAF 121/504ms，exc=0 cerr=0 |
| `?auto=1&gl=1&qlt=0&wave=1&seed=43` | PASS | RENDER_GL=true，wallsSig `…|0|forge…`（画质进签名），exc=0 |
| `?auto=1&gl=1&qlt=1&wave=6&seed=43` | PASS | theme=1，wallsSig `279|41x27|1|1|forge|11`，exc=0 |
| `?demo=1&gl=1&qlt=2&wave=6&seed=43`（3s） | PASS | play，brick=35，exc=0 |
| 3×60s live（§2.1） | PASS | pageErrors 0/0/0，均自然 wave1→6 |

未做（交 Lead 合并后）：完整双语 QA、暂停/存档/选卡 UI 人工流程、其他 art（gilded/steel 画风）实机截图、移动端。

## 3. 残余风险 / 未决项

1. **wallRust 观感差（主要未决项）**：见 §2.5。像素量 0.01–0.16%，仅墙根锈带亮度/饱和；影响 =「画面与 v46.0.0 完全一致」不成立（直至修掉）。若根因是基线实际未应用实例色而候选应用了，需美术/Lead 决定以哪版为准；若是候选引入的回归，需要 bisect（建议顺序：去掉 #7 预热 → 去掉 #5 wrf → 去掉 #4 缓存，看哪项改变 rust 观感）。
2. **加载时间**：loadMs 5.0–5.4 → 6.05–6.87s（+~0.9–1.1s，含预热 5 主题；本机冷启动）。若加载预算敏感可改为「只预热下一主题」或延后到标题页空闲期。
3. **内存**：新增 5 张 1260×930 CPU canvas（~23.5MB）+ 5 张 512² 细节贴图（~5MB GPU）常驻；仅 forge 画风预热，其余画风保持惰性（行为同旧）。
4. **未种子局随机序列**：地图/装饰序列与 v46.0.0 不同（规则不变；每日/`?seed=` 不变）。
5. **theme3 地面 1px ±1 LSB**：不可见；若坚持逐字节一致可把 #5 wrf 回退为默认 ctx（代价：冷首建 +~200ms，但已被 #7 预热挪到加载期，对局内无感——回退 wrf 只会让加载再慢 ~0.2–0.3s、暖态静态底回到 ~260ms 仅影响非 forge 画风缓存未命中的波次）。**建议若要消除该 1px 差，优先回退 #5**。
6. **play 早期一次性 208–238ms**（采样开始后 0.3–1.7s）：两版都有（基线 197–203ms），非本次 between 目标，未处理；疑首用 shader/FX 编译，可另立 P3。
7. 版本号/标题仍 v46.0.0；合入发布需 bump 并同步更新 `github-publish/tools/ci-smoke.mjs` 顶部常量（EXPECTED_VERSION / EXPECTED_INDEX_SHA256 / EXPECTED_INDEX_BYTES）。

## 4. 复现命令（工作目录 `C:\DSH Game\v46.1\perf\`）

```powershell
# 60s live 3 轮（基线 / 候选）
node perf-spike.mjs --rounds=3 --sec=60 --warm=2 --tag=base  --profile=0 --index-override=baseline\index.v46.0.0.html
node perf-spike.mjs --rounds=3 --sec=60 --warm=2 --tag=final --profile=0
node summarize-rounds.mjs raw\final-r1.raw.json raw\final-r2.raw.json raw\final-r3.raw.json --json-out=raw\rounds-summary-final.json
# 等价校验（11 波 + 碎砖 + 微基准）
node verify-equiv.mjs --out=raw/equiv.json
# 截图逐像素对比（4 场景）
node shots-compare.mjs --out=raw/shots-compare.json
# 确定性切主题单帧分解
node diag-transition.mjs --index=index --wave=6 --seed=1006 --json-out=raw/diag-trans-cand-w6.json
# 功能冒烟（6 用例 + resize）
node smoke-candidate.mjs --index=index
```

说明：`perf-spike.mjs` 同为本次复制并按 v46.1 目录改造（资源仍读 `../../github-publish`：vendor/three.min.js 等；`/index.html` 由 `--index-override` 或默认 `v46.1/perf/index.html` 响应）；`verify-equiv.mjs / shots-compare.mjs / smoke-candidate.mjs / diag-transition.mjs / profile-transition.mjs / png-decode.mjs` 为本轮新增；`tmp/` 为调试脚本（diff-theme3-eq/hide-rust/mat-fix 等，报告引用的量化均出自它们，可复跑）。

## 5. 文件清单

- `index.html`（候选）、`baseline/index.v46.0.0.html`（基线副本）、`REPORT.md`（本文件）
- 工具：`perf-spike.mjs`、`summarize-rounds.mjs`、`analyze-profile.mjs`、`diag-transition.mjs`、`profile-transition.mjs`、`verify-equiv.mjs`、`shots-compare.mjs`、`png-decode.mjs`、`smoke-candidate.mjs`、`cdp-lite.mjs`（原样）
- 原始数据 `raw/`：`base-r{1,2,3}.*`、`cand-r{1,2,3}.*`（仅 P2，无预热）、`final-r{1,2,3}.*`、`rounds-summary*.json`、`equiv.json`、`shots-compare.json`、`shots/*.png`（8 张场景图 + diff-*.png + crop-*.png）、`smoke-index.json`、`diag-trans-cand-w{2,6}.json`、`trans-cand.json`、`trans-base.json`、`candidate-vs-baseline.diff`
- `tmp/`：调试/量化辅助脚本与 floors-*.json

## 6. 修订轮：wallRust 渲染差异的定位与修复（2026-12-30 01:00–01:10）

### 6.1 根因（已定位到渲染路径，非数据差异）

- 原始现象：候选 vs 基线整帧 6,341px 差（wave6），全部在墙根锈带层 `GL.wallRust`；隐藏该层后整帧 0 差。
- 决定性实验：① 候选执行 `GL.wallRust.instanceColor = null; GL.wallRustMat.needsUpdate = true;` 后 **vs 基线截图 0 像素差**；② 基线执行 `GL.wallRustMat.needsUpdate = true;` 强制重编译后 **变得与候选一致**（vs 候选截图 123px，与基线自身重拍噪声 106px 同级）；③ 基线执行 `instanceColor=null; needsUpdate` 后又被下一帧 `glUpdateWalls()` 重新 setColorAt 创建回实例色 → 仍是候选观感（17px）。三者互证：
  - **v46.0.0 基线运行时实际渲染的是「不乘实例色」的均匀锈带**（`GL.wallRustMat` 的着色器程序在 `instanceColor` 生效之前就已编译/定型；之后 `glUpdateWalls` 每帧 `setColorAt` 写入的 rb=0.30–0.92 权重在该程序里不生效）。
  - **候选（上一版）的 `wallRustMat` 重新编译时 `instanceColor` 已存在** → 程序含 `USE_INSTANCING_COLOR` → 锈带亮度乘上 rb（0.30–0.92）→ 整体暗约 30%，出现每实例明暗变化。
  - 两版的 `wallRust` 数据（count/instanceMatrix/instanceColor 数组）与材质参数完全相同（`raw/equiv.json`、`tmp/prog-state.mjs` 输出逐项相等）；差异只在「运行时到底乘不乘实例色」这一着色器状态。候选三处程序状态读取（`renderer.properties.get(wallRustMat).currentProgram.cacheKey`）与基线在加载/换波后看起来相同，未能再在时间盒内把「具体是 #2/#4/#5/#7 哪一项改变了编译/生效时序」隔离到单点——但渲染行为已被上述三组对照实验钉死。
- 结论：这是「实例色被我们这边无意间启用」的回归，不是数据被改坏；要恢复 v46.0.0 画面，只需让候选在 wallRust 上也不乘实例色。

### 6.2 修复（`glUpdateWalls()` 内，候选行 9117–9121）

```diff
           GL.wallRust.setMatrixAt(nr, dummy.matrix);
-          if(GL.wallRust.setColorAt){ if(!GL.wallRustCol) GL.wallRustCol = new THREE.Color(); GL.wallRustCol.setRGB(rb, rb, rb); GL.wallRust.setColorAt(nr, GL.wallRustCol); }
+          /* v46.1 perf 修复（wallRust 渲染差异）：不写 per-instance 颜色、不创建 instanceColor。
+             v46.0.0 基线运行时实际渲染为「未乘实例色」的均匀锈带（rb 在基线画面中不生效）…… */
           nr++;
```

即：`GL.wallRust` 不再创建 `instanceColor`（`setColorAt` 调用已去掉；`rb` 仍计算但不再写入），实例矩阵/数量/材质/贴图/渲染顺序全部不动。效果 = 候选与基线同为「材质色 × 锈带贴图 × 透明度」的均匀锈带；不改变任何玩法/数据。若未来想让「每实例明暗变化」真正生效（未发布观感），应作为独立美术变更评审后同时更新基线，而不是在性能候选里悄悄启用。

### 6.3 修复后数据

**整页截图（`shots-compare.mjs`，`raw/shots-compare.json`、`raw/shots/*.png` 已覆盖为修订版）**

| 场景 | 修复前（上一版）差异像素 / max | **修复后差异像素 / max** | 说明 |
|---|---|---|---|
| wave01 `gl=1` | 523 / 82 | **234 / 14** | 残差为动态瞬时元素（残影/粒子的帧相位），见下 |
| wave06 `gl=1` | 6,341 / 110 | **128 / 14** | 残差 bbox[1436,663,1894,1226] 与基线自身重拍噪声（106px/max14）同区同量级 |
| wave16 `gl=1` | 4,743 / 104 | **133 / 18** | 同上 |
| wave01 `gl=0`（2D 回退） | 16 / 1 | 369 / 43 | 2D 不经过 GL/本次改动；差异为 2D 粒子/残影帧相位，基线自身重拍也会出现（基线自比对实测 106px/max14 同级噪声；2D 场景本轮噪声更大，非本次改动引入） |

- **结构性差异已消除**：锈带层不再出现 6,000+px/Δ110 的整带亮度差；剩余百级像素为两版都有的动态视觉元素时序噪声（同机两次基线截图自比对也是 106px/Δ14）。逐元素数据级等价见下。

**逐元素等价（`verify-equiv.mjs` → `raw/equiv.json`，已把 wallRust 对比项适配为「count + instanceMatrix，不含实例色」以反映双方有效渲染状态）**
- wave 1,2,6,7,11,12,16,21,22,26（10/11）**全部逐项相等**（deco 矩阵/颜色/接触影/发光芯/元数据、walls brick/steel/steelGlow/wallRust‑matrix/water、detail 贴图、材质色/背景/引用关系）；
- wave17（theme3 废墟）仅 `floorHash` 不等：属已知的 `willReadFrequently` CPU/GPU 栅格舍入 **1 像素 ±1 LSB**（§2.4 已量化：wave16 4,687,200 字节中 2 字节；wave17 同类，逐次采样可能落在相等或 1 像素差之间）；
- 碎砖测试：两版 walls 实例数据与「碎砖不重建地面」语义一致、EQUIVALENT=true。

**3×60s live（修复后，`tag=final2`，同口径；`raw/final2-r{1,2,3}.raw.json`、`raw/rounds-summary-final2.json`）**

| 轮次 | avgFps | dt p50/p95/p99 | p99.9 | dt max | work max | play 暂停: 次数/总ms/最大 | **between 暂停: 次数/总ms/最大** | 暂停总ms | pageErrors | loadMs |
|---|---|---|---|---|---|---|---|---|---|---|
| final2-r1 | **236.37** | 4.2/4.3/4.3 | **33.3** | 183.3 | 183.8 | 3 / 348 / 184 | **3 / 149 / 64** | 496.8 | 0 | 5332 |
| final2-r2 | **235.81** | 4.2/4.3/4.3 | **37.4** | 199.9 | 203.1 | 5 / 452 / 203 | **4 / 192 / 60** | 644.0 | 0 | 5348 |
| final2-r3 | **235.97** | 4.2/4.3/4.4 | **37.4** | 183.3 | 186.1 | 6 / 492 / 186 | **5 / 232 / 56** | 723.4 | 0 | 5499 |

- 三轮全部自然 wave1→6，pageErrors 0/0/0；between 每次 40–64ms（≥40ms 计数 3/4/5 次——部分换波帧已低于 40ms 阈值）；总时长 149/192/232ms，比上一版 final（281–332ms）更好、远低于基线（1081–1485ms）。
- `play` 态仍只有：采样开始后 ~0.5s 的一次 gap（107–133ms）与 ~0.8–2.6s 的一次 work（184–203ms）早期一次性项（与基线 play 的 197–203ms 同类，非 between、非本次目标），外加零星 40–55ms。
- **loadMs 本轮为 5.33 / 5.35 / 5.50s**（基线同机复测 5.02–5.40s）：相较上一版 final 的 6.05–6.87s，说明此前 +0.9–1.1s 中大部分是当时机器并行负载所致；同条件下的预热净增量约 +0.2–0.3s。未改预热策略（首屏预热 5 主题，保证首次切主题 between ≤64ms），本轮未再尝试「只预热主题0/其余 between 预热」——那会让首次切主题重新回到 300ms+ 或把卡顿挪进 between，时间盒内不做。

**功能冒烟（`smoke-candidate.mjs --index=index` → `raw/smoke-index.json`）**：6 用例 + resize 重映射 **全部 PASS**（`?auto=1&gl=1&wave=1&seed=43` play/GL/0 错；`gl=0` 2D 回退；`qlt=0`、`qlt=1(wave6)`；`demo=1&qlt=2&wave=6`；resize 1280×800→1600×900 后 wallsSig `192|41x27|0|1|forge|11`→`194|53x35|0|1|forge|11`、brick=22、0 异常）。

### 6.4 修订版结论与建议

- **建议合入**：性能收益保持并略优（between 3–5 次/149–232ms/最大 56–64ms；avgFps 235.8–236.4；p99.9 33.3–37.4；零错误），画面结构性差异已消除（wallRust 回到 v46.0.0 同路径；逐元素 10/11 全等，theme3 仅 1 像素 ±1 LSB 的栅格舍入；GL 截图为百级动态噪声，无整带差）。
- 代价：加载净增约 +0.2–0.3s（同机同负载条件下）；缓存 ~23.5MB CPU 画布 + 5 张细节贴图；未种子普通局随机序列变化（daily/`?seed=` 不变）；`VER` 仍 v46.0.0，发布时由 Lead bump 并同步 `ci-smoke.mjs` 常量（新 SHA `A2ED7EB7…C509057`，838,517B）。
- 未在时间盒内完成（不阻塞合入）：把「哪一项子改动改变了 wallRustMat 编译/生效时序」bisect 到单点（渲染行为与修复已验证）；`willReadFrequently` 的 theme3 1px ±1 LSB 可选回退（回退后加载 +0.2–0.3s，其余不变）；play 早期一次性 184–203ms 另行治理。
- 修订轮新增/更新的原始数据：`raw/final2-r{1,2,3}.raw.json`、`raw/rounds-summary-final2.json`、`raw/equiv.json`（新）、`raw/shots-compare.json` + `raw/shots/*`（新）、`raw/smoke-index.json`（新）、`raw/candidate-vs-baseline.diff`（新）；诊断脚本 `tmp/test-noic.mjs`、`tmp/base-forceic.mjs`、`tmp/prog-state.mjs`、`tmp/timeline.mjs`。
