# TINCAN · 铁罐

> 正交俯视坦克 Roguelite：改装一辆坦克，清波、选卡、打要塞，尽量活得久。  
> 当前发布版本：**v47.0.0（2026-12-30）** · 单人、离线可玩、单文件 HTML 游戏 · **简体中文 / English**

TINCAN 是一个以“装一辆自己的坦克、在随机波次里活下去”为核心的俯视坦克 Roguelite。游戏包含五种主题、五类波型、每 10 波一次的要塞 BOSS（二阶段）、三档难度、五选一升级卡、8 槽改装车间、自动存档与 2D 回退。**v47.0.0 新增：主题专属 BOSS（熔炉·熔渣暴君、废墟·残垣炮垒）、波间事件（补给箱、祭坛）、Heat 1–10 进阶难度、钢铁徽章与军械库（5 件 MVP）、成就 9→11。** v46 系列带来的每日挑战、中英双语界面（设置内即时切换）、战绩、长帧性能修复与换波整备优化继续保留。

## 立即游玩

- **在线试玩（GitHub Pages）**：<https://blueskyfpnd.github.io/TINCAN/>（根 `index.html`，支持中文 / English）。
- **itch.io 页面**：<https://cest.itch.io/tincan>（可免费下载 TINCAN-v47.0.0.zip，并可在页内直接试玩 HTML5 版）。
- **下载正式包**：`dist/TINCAN-v47.0.0.zip`（字节数与 SHA-256 见 [docs/project/RELEASE_RECORD_v47.0.0.md](docs/project/RELEASE_RECORD_v47.0.0.md) 与 GitHub Release `v47.0.0`）。解压后打开 `index.html`（或 `index.v47.0.0.html`）即可。
- **仓库内直接打开**：`index.v47.0.0.html`（与 `index.html` 相同字节；**935,186 字节**，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`）。
- **本地 HTTP 服务（推荐，支持 PWA/离线缓存）**：

```powershell
python -m http.server 8080
# 然后访问 http://127.0.0.1:8080/index.html
```

- **旧版本入口**（保留回退）：`index.v46.1.0.html`（846,193 字节，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`）与 `index.v44.1.0.html`（790,615 字节，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`）；对应 `dist/TINCAN-v46.1.0.zip`、`dist/TINCAN-v44.1.0.zip` 亦保留（[docs/ROLLBACK_v47.0.0.md](docs/ROLLBACK_v47.0.0.md)）。

![TINCAN 标题界面（English）](docs/screenshots/title-en.png)

## 语言 / Language

- **设置 → Language** 一行可切换 **中文 / English**，立即生效并记住选择（`localStorage['tincan.lang']`，默认中文）。
- 标题、设置、改装车间、升级卡、整备/结算、每日挑战、成就、战绩、提示与 BOSS 横幅等全部界面文案已中英双语；`<html lang>` 与 `document.title` 同步。
- 调试/截图可用 `?lang=en` 或 `?lang=zh` 仅覆盖当前加载语言（不写盘）。

## 操作

| 操作 | 按键 |
|---|---|
| 移动 | `W A S D` 或方向键 |
| 瞄准 / 开火 | 鼠标瞄准，按住左键 |
| 冲刺（短暂无敌、可穿弹幕） | `Shift` / 鼠标右键 |
| 切换视角（俯视 ↔ 等距） | `V` |
| 暂停 / 设置 | `P` / `Esc` |
| 扫描线滤镜 | `C` |
| 全屏 | `F` |
| 切换语言 | 设置 → Language（中文 / English） |

触屏横屏：左半屏拖动移动、左半屏双击冲刺；右半屏拖动瞄准开火；双指旋转/倾斜/缩放视角。详见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)。

## v47.0.0 更新内容（在 v46.1.0 基础上）

| 类别 | 内容 |
|---|---|
| **主题专属 BOSS（首批 2 个）** | **熔炉·熔渣暴君**（第 10、60、110… 波）：9 发宽慢扇面、炉口喷发地面区（白环收缩后爆炸并射出环弹，P1 3 落点 / P2 3 落点，爆后 6 / 8 发）、二阶段环形与扇面交替、侧舱点射。**废墟·残垣炮垒**（第 20、70、120… 波）：正面重甲 ×0.65 / 背面 ×1.25（P2 装甲剥落）、绕后打核心、重炮线 P1 2 条 / P2 3 条、落石地面区（P1 3 / P2 4 个）、keepRange 走位。其余 3 主题（Wilds / Mire / Sandstone）仍为现行要塞巨像（回退）。 |
| **波间事件** | 第 7 波起每 5 波一次（10 的倍数不触发），纯哈希确定性、不耗主随机流、读档不重摇；内嵌整备界面。**补给箱**：抢修 +2 HP（满血 +100 分）/ 整备强化（下一波移速 +12%、射速 +10%、无敌 +0.4s，仅生效一波）/ 拆解换分 +200。**祭坛（简化版）**：血祭 `maxhp−1`（下限 2 禁用）/ 财祭扣 `clamp(floor(score×0.12),150,500)`（分不足禁用）/ 离开；血 / 财均给额外 1 次常规五选一。精英悬赏（P1）与精工三选一（P2）未实装。 |
| **Heat 进阶难度 1–10** | 任意基础难度非每日局击败第 30 波要塞 BOSS 解锁（旧战绩 wave≥31 回溯）；H1–H10 累计词缀（敌弹 / 敌移速 / 精英保底 / 敌血 / 选卡收缩 / 预警缩减 / 取消回血 / BOSS 阈值 / 护盾重装护卫 / 要塞随从 0.60→0.80，完整表见玩法文档）；每日挑战固定 Heat 0；Heat≥1 最高分写 `tincan.asc.best[h]`，`tincan.best` 语义不变；标题 HEAT 选择器 + HUD / 结算 / 战绩展示；战绩难度列如「困难 · H7」。 |
| **钢铁徽章 / 军械库（MVP）** | 钢铁徽章：一次性来源（成就、BOSS 20/30、到达 30/50 波、Heat 相关成就等）+ 每日首局 +5。军械库并入成就面板 tab（成就 / 军械库），5 件合计 95 徽章：涂装·锈金 10、涂装·极光 10、玻璃大炮 20（伤害 +2 · 生命上限 −1，上限 3 级）、车体·炉心 25（生命 +2 · 移速 −10% · 余温：每波开始生命为 1 时回 1 点）、磁轨加速 30（弹速 +35% · 穿透 +1 · 射速 −10%，上限 3 级）；不锁任何现有 69 部件 / 18 升级线 / 10 配色。 |
| **成就 9 → 11** | 新增 `asc_first` 初燃（Heat≥1 击败任意要塞 BOSS）、`asc_melt` 熔毁行者（Heat 10 击败第 20 波要塞 BOSS）。 |
| **存档兼容** | 新键 `tincan.asc`、`tincan.meta`；`tincan.run.S` 追加可选字段 `runSeed / evt / pickMode / buff / bounty / bonusPicks / heat` 与顶层 `bossZones`（≤6 条）；旧档缺省安全，v46.1.0 读新档忽略未知字段。 |

完整说明见 [docs/RELEASE_NOTES_v47.0.0.md](docs/RELEASE_NOTES_v47.0.0.md) 与 [docs/CHANGELOG_v47.0.0.md](docs/CHANGELOG_v47.0.0.md)。

## v46.1.0 更新内容（历史）

| 类别 | 内容 |
|---|---|
| **每日挑战加固** | 每日局禁用暂停菜单跳波与整备界面波次芯片；"不复活"标记（`usedRevive`）随普通续玩档持久化；`tincan.daily.hist` 保留最近 7 天每日记录（跨日归档，不再直接丢失）；每日结算新增「复制成绩 / Copy Result」按钮（剪贴板+兜底）与「近 7 日最佳 / 7-Day Best」副标题。 |
| **性能 P1/P2** | 主题静态底与细节贴图按主题缓存、`glBuildDeco` 平方距离优化、`glUpdateWalls` 签名脏检查、deco 几何缓存等：换波整备阶段单次最大帧 **367–381ms → 56–64ms**（3 轮 between 总 149/192/232ms），avgFps **236**、p99.9 **33–37ms**，画面与 v46.0.0 等价（整帧差与基线自拍噪声同级；10/11 波逐字节相等，1 波 1 像素 ±1 LSB）。 |

## v46.0.0 新增内容（历史；成就数现为 11）

| 功能 | 说明 |
|---|---|
| **每日挑战** | 标题「每日挑战」按钮：以本地日期 `YYYYMMDD` 为种子，固定普通难度、从第 1 波开始（当天每次相同随机流）。`tincan.daily` 记录今日最佳/次数/最近分数，跨日重置；结算页显示今日最佳并可重开。**不污染普通最高分 `tincan.best` 与续玩档 `tincan.run`**。 |
| **成就（v46.0.0 时为 9 个，v47.0.0 起为 11 个）** | 首战告捷、铁壁新兵、十波老兵、要塞克星、百人斩、火力全开、改装大师、每日一练、二十连捷；v47 追加初燃、熔毁行者。解锁时左上轻量提示；标题「成就」面板查看 n/11 与解锁时间。存于 `tincan.ach`。 |
| **战绩** | 标题「战绩」面板查看最近 10 局（日期、模式、波次、分数、击杀、难度）。存于 `tincan.history`；同一局续玩后再次结束原地更新、不重复。 |
| **中英双语** | 全站可见文本 364 条可译文案 + 运行时语言切换；英文版面适配（`cnFit` 无溢出，修复设置面板/教程/车库/提示条等 6 项版面问题）。 |
| **性能 P0 修复** | 碎砖不再触发整图地面重烘焙与 O(n²) 装饰重排：60s 实测 p99.9 141.7–237.5ms → **41.7ms**，avgFps 183.6–206.8 → **228.4**。换波整备阶段的主题重建（约 260–383ms）已由 v46.1.0 的 P1/P2 优化降到 56–64ms。 |

更多截图见 [docs/screenshots/](docs/screenshots/)（标题中文/English、每日挑战、结算、成就、战绩、设置、车库、升级卡、BOSS、教程）。v46 性能剖析见 [docs/perf/PERF_REPORT_v46.md](docs/perf/PERF_REPORT_v46.md)，itch.io 文案包见 [docs/ITCH_PAGE.md](docs/ITCH_PAGE.md)，英文完整 README 见 [README.en.md](README.en.md)。

## v44.1.0 内容（继承）

在 v44.0.1 稳态 3D 底、BOSS、地标与引导基础上，并入四件 FX stretch：

| 项 | 说明 | 固定件 SHA-256（前 12 位） |
|---|---|---|
| muzzle v1 | 玩家炮口短促暖桃热芯；带既有 muzzleSmoke 暖光/2D 事件 | `3B00E81357C4` |
| damage_smoke v1art2b | heavy/BOSS 受损短羽烟，只受真实 HP 下降驱动 | `F422EE2924A7` |
| dash_tail v1 | fast 敌兵高速移动时的冷灰蓝短尘线（只在玩家基础 trail 已绘制时附加） | `FA565971C845` |
| tread v1e | 仅玩家坦克在可通行地面上留下的低对比暖灰褐双轨压纹 | `65D841202EB2` |

主要特性：
- 五主题轮换（荒野、熔炉、泥沼、废墟、砂岩）、五类普通波型、每 10 波要塞 BOSS（二阶段过载）；v47 起熔炉与废墟的 BOSS 为专属变体。
- 简单/普通/困难三档（v47 起可叠加 Heat 1–10）；低/中/高画质三档；默认 WebGL 3D，失败时回退 Canvas2D。
- 五选一升级卡、锁定卡牌、改装车间、备用坦克复活、自动存档 `tincan.run` 与旧档兼容。
- 桌面键盘鼠标与横屏触屏操作；PWA 离线缓存。

> 更完整的玩法说明见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)；版本说明：[v47.0.0](docs/RELEASE_NOTES_v47.0.0.md)、[v46.1.0](docs/RELEASE_NOTES_v46.1.0.md)、[v44.1.0](docs/RELEASE_NOTES_v44.1.0.md)；变更记录：[CHANGELOG_v47.0.0.md](docs/CHANGELOG_v47.0.0.md)、[CHANGELOG_v46.1.0.md](docs/CHANGELOG_v46.1.0.md)。

## 仓库结构

```text
index.v47.0.0.html / index.html   可直接运行的 v47.0.0 正式入口（中/英）
index.v46.1.0.html                上一版入口（保留回退）
index.v44.1.0.html                更早版本入口（保留回退）
src/                              模块化源码（E 路线）：template.html + manifest.json + snapshot.json + js/ 56 个有序模块
tools/build.mjs                   src/ → 单文件 index.html 构建器（--check / --out / --list / --no-syntax）
tools/build.test.mjs              构建快照/一致性自检（node --test，T1–T5）
manifest.json / sw.js / icons/    PWA 清单（v47.0.0）、Service Worker（缓存 tincan-v47.0.0）、图标
vendor/                           本地 Three.js 与许可证
dist/TINCAN-v47.0.0.zip           正式发布包（v47.0.0）
dist/TINCAN-v46.1.0.zip           上一版发布包（回退用）
dist/TINCAN-v44.1.0.zip           更早版本发布包（回退用）
docs/                             发布文档、玩法说明、限制与回退、性能报告、截图
  RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK（v47.0.0、v46.1.0 与 v44.1.0）
  GAMEPLAY_zh.md                  玩法说明（含 v47 新内容：主题 BOSS / 波间事件 / Heat / 军械库）
  perf/PERF_REPORT_v46.md         60s live 性能尖峰剖析与修复验证
  screenshots/                    中英界面截图
  ITCH_PAGE.md                    itch.io 页面文案与发布记录（已上线 https://cest.itch.io/tincan）
  ENGINEERING_zh.md               工程结构、构建校验、模块地图与开发约定（E 路线）
  project/                        发布记录、路线图、历史 QA/审阅
  qa/                             历史 QA 摘要（v44.1.0）
README.en.md                      English README
LICENSE                           MIT License
source/                           最终关闭的 FX 固定件与集成构建输入（只读参考）
tools/                            构建、集成与 QA 工具（含 ci-smoke.mjs 无头冒烟）
reports/v441/release/             包内 EVIDENCE 摘要
.github/workflows/smoke.yml       GitHub Actions 无头冒烟
```

## 源码结构与构建（E 路线）

v47.0.0 的内联脚本（933,624 B / 14,761 行）已从 `index.html` 拆出为 `src/` 下的 56 个有序片段模块（`src/js/00-core.js … 55-main-loop.js`）+ 整页骨架 `src/template.html` + 模块清单 `src/manifest.json`。`tools/build.mjs` 按 manifest 顺序拼接片段、替换模板中的唯一标记 `@@TINCAN_SCRIPT_INNER@@`，产出仍是**单文件** `index.html`，且与拆分前的发布文件逐字节一致（纯结构重构，行为/数值/文案零变化）。这样多路并行时可以各改各的模块文件，不必对同一份 14.7k 行内联脚本反复做 3-way merge。

```powershell
cd github-publish
node tools/build.mjs                    # 重建 index.html 并刷新 src/snapshot.json
node tools/build.mjs --check            # 校验 index.html == src 构建结果（逐字节）
node tools/build.mjs --list             # 打印 56 个模块的职责与字节
node tools/build.mjs --out=tmp/x.html   # 写到指定文件（不覆盖 index.html，不写 snapshot）
node --test tools/build.test.mjs        # T1–T5 构建快照/一致性自检
```

- **改代码改 `src/`，不要手改 `index.html`**（它只是构建产物，`--check` 与 CI 会拦截不一致）；提交时把 `src/` 与重建出的 `index.html` 一起提交。
- 新增模块要登记到 `src/manifest.json`（序号连续递增；推荐追加到末尾）；模块首行必须落在顶层边界、模块内不得出现 `</script` 字面量、文件以 LF 结尾。
- 版本 bump：`src/template.html` 的 `<title>` 与 `src/js/00-core.js` 的 `VER` 同改后 rebuild（`snapshot.json` 自动更新）；另需同步 `src/manifest.json` 的 `version` 与 `tools/build.test.mjs` 中 T4 的版本期望值，其余发布常量（根 `manifest.json`、`sw.js`、`tools/ci-smoke.mjs`）照旧。
- 模块地图（56 行表）、「常见改动 → 去哪改」、失败排查与完整约定见 [docs/ENGINEERING_zh.md](docs/ENGINEERING_zh.md)。

## 验证与哈希

- **正式入口** `index.html` = `index.v47.0.0.html`：**935,186 字节**，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`。
- **正式包** `dist/TINCAN-v47.0.0.zip`：字节数与 SHA-256 见 [docs/project/RELEASE_RECORD_v47.0.0.md](docs/project/RELEASE_RECORD_v47.0.0.md) 与 GitHub Release `v47.0.0`。
- 自动化测试（v47.0.0，对最终 release `77F1F78F…`）：一键回归 `v47/eng/verify-v47.mjs` **ALL PASS** —— 每日挑战 QA **87/87**、双语 i18n QA **132/132**、CI 冒烟 **PASS=13 WARN=0 FAIL=0**；特性 / 集成 QA **408/409**（boss 56/56、meta 199/199、联合回归 64/64、events 89/90；唯一 FAIL 为测试夹具 `tincan.pins` 跨页残留的假阳性，非产品缺陷）。
- 性能（60s live，2560×1600，Chrome，RTX 4060 Laptop D3D11，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43）：avgFps **236.16**、p99.9 **33.4ms**、max **175ms**（单帧回调外停顿，work 1.5ms）、pageErrors **0**，跑到第 7 波（含 w7 事件波）；v46.1 基线 avgFps 236.08、p99.9 37.5ms、max 200.2ms。整备阶段事件面板单帧最大 **4.1ms**、BOSS 整备 **3.6ms**；Heat10 / Heat0 纯逻辑 **×1.16**。
- GitHub Actions 无头冒烟：`tools/ci-smoke.mjs`（校验 index.html 哈希/大小、标题含版本、无异常、进入 play、wave=1、GL 与 rAF）；`.github/workflows/smoke.yml` 在 push main 时运行。
- **源码/构建一致性（E 路线）**：CI 在无头冒烟之前先跑 `node tools/build.mjs --check` 与 `node --test tools/build.test.mjs`（T1–T5：index.html 与 src 构建逐字节一致、构建确定性、manifest↔src/js 对应、snapshot 无漂移、拼装脚本语法），即 CI 现在同时校验 `src/` ↔ `index.html` 一致性；重建产物与拆分前发布文件逐字节相同（935,186 B，`77F1F78F…E6FE`）。
- CI 锚点常量随本版更新为 `EXPECTED_VERSION='v47.0.0'`、`EXPECTED_INDEX_SHA256=77F1F78F…E6FE`、`EXPECTED_INDEX_BYTES=935186`。

### 已知残余（如实披露）

- **v47 范围边界**：其余 3 个主题 BOSS（Wilds / Mire / Sandstone）仍回退为要塞巨像；精英悬赏（P1）与精工三选一（P2）未实装；军械库仅 5 件（二期 6 件未做）；数值平衡未做 TTK 校准；移动端 / 低端机未测，60s 性能未覆盖第 10 波 BOSS 战逐帧。
- **v47 验证说明**：特性 / 集成 QA 唯一 FAIL（events E4）为测试夹具 `tincan.pins` 跨页残留的假阳性，非产品缺陷；英文新增文案经自动化 QA，但整体仍未经英语母语审校。
- 性能（v46.1 起延续）：换波整备已降到单次 56–64ms；v46.1 增加约 23.5MB CPU 画布/纹理缓存，loadMs 约 +0.2–0.3s。
- 每日挑战为纯本地记录（无排行榜/云同步）；`tincan.daily.hist` 保留最近 7 天；每日局不写续玩档、刷新重开；每日固定 Heat 0。
- 继承 v46.1.0 / v44.1.0 的 FX 已知 WARN（muzzle 首用余量约 0.4ms、tread 冷启一次性约 +562.8ms 等）与未闭合的 36run/长局项：见 [docs/KNOWN_LIMITATIONS_v47.0.0.md](docs/KNOWN_LIMITATIONS_v47.0.0.md) 与 [docs/KNOWN_LIMITATIONS_v46.1.0.md](docs/KNOWN_LIMITATIONS_v46.1.0.md)。

## License / 许可证

- 本项目以 [MIT License](LICENSE) 开源：可自由使用、复制、修改、合并、发布、分发、再许可和/或销售，须在副本中保留版权声明与许可声明；软件按“现状”提供，不附带任何明示或暗示的担保。
- `vendor/three.min.js` 适用 [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)（MIT）。

## English quick start

See [README.en.md](README.en.md) for the full English README. **Play online**: <https://blueskyfpnd.github.io/TINCAN/> — switch language via **Settings → Language** (中文 / English). Download `dist/TINCAN-v47.0.0.zip`, extract it and open `index.html`, or serve the repository over HTTP and open `index.html`. Controls: `WASD` move, hold left mouse to fire, `Shift`/right-click dash, `V` toggle view, `P`/`Esc` pause, `F` fullscreen, `C` scanlines. Latest release: **v47.0.0** (2026-12-30). License: MIT.
