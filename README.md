# TINCAN · 铁罐

> 正交俯视坦克 Roguelite：改装一辆坦克，清波、选卡、打要塞，尽量活得久。  
> 当前发布版本：**v46.1.0（2026-12-30）** · 单人、离线可玩、单文件 HTML 游戏 · **简体中文 / English**

TINCAN 是一个以“装一辆自己的坦克、在随机波次里活下去”为核心的俯视坦克 Roguelite。游戏包含五种主题、五类波型、每 10 波一次的要塞 BOSS（二阶段）、三档难度、五选一升级卡、8 槽改装车间、自动存档与 2D 回退。**v46.1.0 新增：每日挑战、9 个成就、最近 10 局战绩、中英双语界面（设置内即时切换）、战斗内长帧性能修复。v46.1.0 进一步加固每日挑战（禁跳波、复活标记持久化、7 日历史、复制成绩）并消除换波整备阶段的主题重建卡顿。**

## 立即游玩

- **在线试玩（GitHub Pages）**：<https://blueskyfpnd.github.io/TINCAN/>（根 `index.html`，支持中文 / English）。
- **itch.io 页面**：<https://cest.itch.io/tincan>（可免费下载 TINCAN-v46.1.0.zip，附封面、2 张 GIF 与 9 张截图）。
- **下载正式包**：`dist/TINCAN-v46.1.0.zip`（字节数与 SHA-256 见 [docs/project/RELEASE_RECORD_v46.1.0.md](docs/project/RELEASE_RECORD_v46.1.0.md) 与 GitHub Release `v46.1.0`）。解压后打开 `index.v46.1.0.html` 即可。
- **仓库内直接打开**：`index.v46.1.0.html`（与 `index.html` 相同字节；**846,193 字节**，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`）。
- **本地 HTTP 服务（推荐，支持 PWA/离线缓存）**：

```powershell
python -m http.server 8080
# 然后访问 http://127.0.0.1:8080/index.html
```

- 旧版本入口 `index.v44.1.0.html`（790,615 字节，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`）与 `dist/TINCAN-v44.1.0.zip` 保留，可回退（[docs/ROLLBACK_v46.1.0.md](docs/ROLLBACK_v46.1.0.md)）。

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

## v46.1.0 更新内容（在 v46.0.0 基础上）

| 类别 | 内容 |
|---|---|
| **每日挑战加固** | 每日局禁用暂停菜单跳波与整备界面波次芯片；"不复活"标记（`usedRevive`）随普通续玩档持久化；`tincan.daily.hist` 保留最近 7 天每日记录（跨日归档，不再直接丢失）；每日结算新增「复制成绩 / Copy Result」按钮（剪贴板+兜底）与「近 7 日最佳 / 7-Day Best」副标题。 |
| **性能 P1/P2** | 主题静态底与细节贴图按主题缓存、`glBuildDeco` 平方距离优化、`glUpdateWalls` 签名脏检查、deco 几何缓存等：换波整备阶段单次最大帧 **367–381ms → 56–64ms**（3 轮 between 总 149/192/232ms），avgFps **236**、p99.9 **33–37ms**，画面与 v46.0.0 等价（整帧差与基线自拍噪声同级；10/11 波逐字节相等，1 波 1 像素 ±1 LSB）。 |

## v46.0.0 新增内容（v46.1.0 继承）

| 功能 | 说明 |
|---|---|
| **每日挑战** | 标题「每日挑战」按钮：以本地日期 `YYYYMMDD` 为种子，固定普通难度、从第 1 波开始（当天每次相同随机流）。`tincan.daily` 记录今日最佳/次数/最近分数，跨日重置；结算页显示今日最佳并可重开。**不污染普通最高分 `tincan.best` 与续玩档 `tincan.run`**。 |
| **成就（9 个）** | 首战告捷、铁壁新兵、十波老兵、要塞克星、百人斩、火力全开、改装大师、每日一练、二十连捷。解锁时左上轻量提示；标题「成就」面板查看 n/9 与解锁时间。存于 `tincan.ach`。 |
| **战绩** | 标题「战绩」面板查看最近 10 局（日期、模式、波次、分数、击杀、难度）。存于 `tincan.history`；同一局续玩后再次结束原地更新、不重复。 |
| **中英双语** | 全站可见文本 364 条可译文案 + 运行时语言切换；英文版面适配（`cnFit` 无溢出，修复设置面板/教程/车库/提示条等 6 项版面问题）。 |
| **性能 P0 修复** | 碎砖不再触发整图地面重烘焙与 O(n²) 装饰重排：60s 实测 p99.9 141.7–237.5ms → **41.7ms**，avgFps 183.6–206.8 → **228.4**。换波整备阶段的主题重建（约 260–383ms）仍存在，见已知限制。 |

更多截图见 [docs/screenshots/](docs/screenshots/)（标题中文/English、每日挑战、结算、成就、战绩、设置、车库、升级卡、BOSS、教程）。完整剖析见 [docs/perf/PERF_REPORT_v46.md](docs/perf/PERF_REPORT_v46.md)， itch.io 文案包见 [docs/ITCH_PAGE.md](docs/ITCH_PAGE.md)，英文完整 README 见 [README.en.md](README.en.md)。

## v44.1.0 内容（继承）

在 v44.0.1 稳态 3D 底、BOSS、地标与引导基础上，并入四件 FX stretch：

| 项 | 说明 | 固定件 SHA-256（前 12 位） |
|---|---|---|
| muzzle v1 | 玩家炮口短促暖桃热芯；带既有 muzzleSmoke 暖光/2D 事件 | `3B00E81357C4` |
| damage_smoke v1art2b | heavy/BOSS 受损短羽烟，只受真实 HP 下降驱动 | `F422EE2924A7` |
| dash_tail v1 | fast 敌兵高速移动时的冷灰蓝短尘线（只在玩家基础 trail 已绘制时附加） | `FA565971C845` |
| tread v1e | 仅玩家坦克在可通行地面上留下的低对比暖灰褐双轨压纹 | `65D841202EB2` |

主要特性：
- 五主题轮换（荒野、熔炉、泥沼、废墟、砂岩）、五类普通波型、每 10 波要塞 BOSS（二阶段过载）。
- 简单/普通/困难三档；低/中/高画质三档；默认 WebGL 3D，失败时回退 Canvas2D。
- 五选一升级卡、锁定卡牌、改装车间、备用坦克复活、自动存档 `tincan.run` 与旧档兼容。
- 桌面键盘鼠标与横屏触屏操作；PWA 离线缓存。

> 更完整的玩法说明见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)；v44.1.0 版本说明见 [docs/RELEASE_NOTES_v44.1.0.md](docs/RELEASE_NOTES_v44.1.0.md)；v46.1.0 见 [docs/RELEASE_NOTES_v46.1.0.md](docs/RELEASE_NOTES_v46.1.0.md) 与 [docs/CHANGELOG_v46.1.0.md](docs/CHANGELOG_v46.1.0.md)。

## 仓库结构

```text
index.v46.1.0.html / index.html   可直接运行的 v46.1.0 正式入口（中/英）
index.v44.1.0.html                上一版入口（保留回退）
manifest.json / sw.js / icons/    PWA 清单（v46.1.0）、Service Worker（缓存 tincan-v46.1.0）、图标
vendor/                           本地 Three.js 与许可证
dist/TINCAN-v46.1.0.zip           正式发布包（v46.1.0）
dist/TINCAN-v44.1.0.zip           上一版发布包（回退用）
docs/                             发布文档、玩法说明、限制与回退、性能报告、截图
  README / RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK（v46.1.0 与 v44.1.0）
  GAMEPLAY_zh.md                  玩法说明（含 v46 新功能）
  perf/PERF_REPORT_v46.md         60s live 性能尖峰剖析与修复验证
  screenshots/                    中英界面截图
  ITCH_PAGE.md                    itch.io 页面文案与发布记录（已上线 https://cest.itch.io/tincan）
  project/                        发布记录、路线图、历史 QA/审阅
  qa/                             历史 QA 摘要（v44.1.0）
README.en.md                      English README
LICENSE                           MIT License
source/                           最终关闭的 FX 固定件与集成构建输入（只读参考）
tools/                            构建、集成与 QA 工具（含 ci-smoke.mjs 无头冒烟）
reports/v441/release/             包内 EVIDENCE 摘要
.github/workflows/smoke.yml       GitHub Actions 无头冒烟
```

## 验证与哈希

- **正式入口** `index.html` = `index.v46.1.0.html`：**846,193 字节**，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`。
- **正式包** `dist/TINCAN-v46.1.0.zip`：SHA-256 与条目见 [docs/project/RELEASE_RECORD_v46.1.0.md](docs/project/RELEASE_RECORD_v46.1.0.md)。
- 功能/双语自动化测试（v46.1.0）：每日挑战加固 QA **87/87 PASS**、双语 i18n QA **132/132 PASS**（合并候选复跑）、CI 冒烟 **PASS=13 WARN=0 FAIL=0**（本地，v46.1.0 常量）；普通模式 RNG/数值/文本集合与 v46.0.0 基线逐字节一致。
- 性能（60s live，2560×1600，Chrome 159，RTX 4060 Laptop D3D11，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，seed 43）：v46.0.0（P0 后）avgFps 228.36、p99.9 41.7ms；v46.1.0 进一步：换波整备单次最大帧 367–381ms → **56–64ms**（3 轮：3/4/5 次，总 149/192/232ms），avgFps **236.37/235.81/235.97**、p99.9 **33.3/37.4/37.4ms**；Lead 合并候选复测 avgFps **236.08**、p99.9 **37.5ms**、max 200.2ms、零 page error。
- GitHub Actions 无头冒烟：`tools/ci-smoke.mjs`（校验 index.html 哈希/大小、标题含版本、无异常、进入 play、wave=1、GL 与 rAF）；`.github/workflows/smoke.yml` 在 push main 时运行。
- CI 锚点常量随本版更新为 `EXPECTED_VERSION='v46.1.0'`、`EXPECTED_INDEX_SHA256=F0C5FD1A…B2FE`、`EXPECTED_INDEX_BYTES=846193`。

### 已知残余（如实披露）

- 性能残余：换波整备阶段仍有 3–5 次、单次 56–64ms 的暂停（已从 367–381ms 降约 84%）；性能测试为默认画风 + wave1→6，五主题/长局/移动端未全量重测。v46.1.0 增加约 23.5MB CPU 画布/纹理缓存，loadMs 约 +0.2–0.3s。
- 每日挑战为纯本地记录（无排行榜/云同步）；跨日把旧记录归档到 `tincan.daily.hist`（保留最近 7 天）；每日局不写续玩档、刷新重开；每日局已禁用暂停/整备跳波。
- 英文界面经过 132 项自动化 QA 与人工抽检，但未经英语母语者审校。
- 继承 v44.1.0 的 FX 已知 WARN（muzzle 首用余量约 0.4ms、tread 冷启一次性约 +562.8ms 等）与未闭合的 36run/长局项见 [docs/KNOWN_LIMITATIONS_v46.1.0.md](docs/KNOWN_LIMITATIONS_v46.1.0.md)。

## License / 许可证

- 本项目以 [MIT License](LICENSE) 开源：可自由使用、复制、修改、合并、发布、分发、再许可和/或销售，须在副本中保留版权声明与许可声明；软件按“现状”提供，不附带任何明示或暗示的担保。
- `vendor/three.min.js` 适用 [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)（MIT）。

## English quick start

See [README.en.md](README.en.md) for the full English README. **Play online**: <https://blueskyfpnd.github.io/TINCAN/> — switch language via **Settings → Language** (中文 / English). Download `dist/TINCAN-v46.1.0.zip`, extract it and open `index.v46.1.0.html`, or serve the repository over HTTP and open `index.html`. Controls: `WASD` move, hold left mouse to fire, `Shift`/right-click dash, `V` toggle view, `P`/`Esc` pause, `F` fullscreen, `C` scanlines. Latest release: **v46.1.0** (2026-12-30). License: MIT.
