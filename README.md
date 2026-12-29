# TINCAN · 铁罐

> 正交俯视坦克 Roguelite：改装一辆坦克，清波、选卡、打要塞，尽量活得久。  
> 当前发布版本：**v44.1.0（RELEASED · 2026-12-20）** · 单人、离线可玩、单文件 HTML 游戏。

TINCAN 是一个以“装一辆自己的坦克、在随机波次里活下去”为核心的俯视坦克 Roguelite。游戏包含五种主题、五类波型、每 10 波一次的要塞 BOSS、三档难度、五选一升级卡、装备改装车间、自动存档与 2D 回退。

## 直接游玩

- **下载正式包**：[dist/TINCAN-v44.1.0.zip](dist/TINCAN-v44.1.0.zip)（541,510 字节，SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`）。解压后打开 `index.v44.1.0.html` 即可。
- **仓库内直接打开**：[index.v44.1.0.html](index.v44.1.0.html)（与 `index.html` 相同字节；发布入口 790,615 字节，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`）。
- **本地 HTTP 服务（推荐，支持 PWA/离线缓存）**：

```powershell
python -m http.server 8080
# 然后访问 http://127.0.0.1:8080/index.v44.1.0.html
```

- 启用 GitHub Pages 后，可直接访问 `https://<owner>.github.io/<repo>/`（根 `index.html` 为同一入口）。在线地址以仓库 Pages 设置为准。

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

触屏横屏：左半屏拖动移动、左半屏双击冲刺；右半屏拖动瞄准开火；双指旋转/倾斜/缩放视角。详见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)。

## v44.1.0 内容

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

> 更完整的玩法说明见 [docs/GAMEPLAY_zh.md](docs/GAMEPLAY_zh.md)；版本说明见 [docs/RELEASE_NOTES_v44.1.0.md](docs/RELEASE_NOTES_v44.1.0.md)。

## 仓库结构

```text
index.v44.1.0.html / index.html   可直接运行的 v44.1.0 正式入口
manifest.json / sw.js / icons/    PWA 清单、Service Worker、图标
vendor/                           本地 Three.js 与许可证
dist/TINCAN-v44.1.0.zip           正式发布包（14 entries）
docs/                             正式发布文档、项目台账、QA 报告、玩法说明
  README / RELEASE_NOTES / CHANGELOG / KNOWN_LIMITATIONS / ROLLBACK / ACCEPTANCE
  project/                        发布记录、路线图、v45 探索决定等
  qa/                             最终包/集成/36run/UI 独立 QA 摘要
source/                           最终关闭的 FX 固定件与集成构建输入（只读参考）
tools/                            构建、集成与 QA 工具脚本（开发/QA 环境使用）
reports/v441/release/             包内 EVIDENCE 摘要
```

## 验证与哈希

- 正式包 `dist/TINCAN-v44.1.0.zip`：541,510 字节，SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`，14 entries。
- 正式入口：790,615 字节，SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`（包内 `index.v44.1.0.html` 与 `source/v441/release_v44.1.0_v1.html` 逐字节相同）。
- 最终包独立 QA：PASS WITH NOTES，详见 [docs/qa/rc_v441_final_staging_independent.md](docs/qa/rc_v441_final_staging_independent.md)。
- 集成美术审阅：PASS WITH NOTES，详见 [docs/project/V441_INTEGRATION_ART_REVIEW_01.md](docs/project/V441_INTEGRATION_ART_REVIEW_01.md)。
- 发布记录：[docs/project/RELEASE_RECORD_v44.1.0.md](docs/project/RELEASE_RECORD_v44.1.0.md)。
- 更完整的验证说明与残余项见 `docs/`。

### 验证结论摘要

- v44.1.0 已通过最终包独立复检（入口/资源/文档/哈希同源；解压入口独立 runtime 21/21、`VER=v44.1.0`、GLerr0/errors[]；同字节入口继承已注明）。
- 最终预算口径：**hard `T0+2240/C0+4`**；common 不普遍主张。独立持续重活动同屏样 Δcalls −2（≤+1）、Δtri 244→302（峰302≤512），资源相对基线 +2 program / +2 geometry / texture0。
- 继承已知限制：muzzle 首用编译余量小；damage/dash 各有视觉边界；tread warm 一帧 dummy 预热、一次性启动约 +562.8ms（单次样本）/切档约 +100ms 不写无代价。完整列表见 [docs/KNOWN_LIMITATIONS_v44.1.0.md](docs/KNOWN_LIMITATIONS_v44.1.0.md)。

### 已知残余（如实披露）

- 阶段A：安静窗口硬件复测接近全 240，但 60 秒真实 live demo（wave1→6）存在 p99.9 133.42ms / max312.4ms 性能尖峰（原因未定位）；完整 36run、长局显存、continue 读档逐字段、胜负边界、自然非熔炉 BOSS 混战与四底定量 ROI 未全闭合，详见 [docs/qa/36run_v441_bounded.md](docs/qa/36run_v441_bounded.md) 与 [docs/qa/ui_regression_v441_bounded.md](docs/qa/ui_regression_v441_bounded.md)。
- v45 小范围探索评估：方向A/B 均 **NOT PROMOTED / DEFERRED**，未写候选、未占用预算；详见 [docs/project/V45_EXPLORATION_DECISION_v1.md](docs/project/V45_EXPLORATION_DECISION_v1.md)。
- 本仓库为干净的发布仓库：不包含开发期间约 15GB 的 `reports/`、`tmp/`、`shots/` 原始证据与历史候选；保留正式发布包、最终 QA/审阅摘要与可复现来源固定件。需要原始证据请回到开发工作区。

## License / 许可证

- 项目代码目前**未声明项目级开源许可证**（默认保留所有权利）；`vendor/three.min.js` 适用 [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)（MIT）。  
- 若计划以开源许可证发布，请先在仓库加入 `LICENSE`（如 MIT / Apache-2.0）再公开；这属于项目所有者的选择。

## English quick start

TINCAN is a single-file, offline-friendly top-down tank roguelite built with HTML/Canvas/WebGL (Three.js vendored). Download `dist/TINCAN-v44.1.0.zip`, extract it, and open `index.v44.1.0.html`; or serve this repository over HTTP and open the same file. Controls: `WASD` move, hold left mouse to fire, `Shift`/right-click dash, `V` toggle view, `P`/`Esc` pause. Latest release: **v44.1.0** (2026-12-20), package SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`.
