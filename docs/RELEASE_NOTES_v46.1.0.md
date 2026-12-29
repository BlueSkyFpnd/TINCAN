# TINCAN v46.1.0 发布说明

> 发布日期：2026-12-30 · 类型：每日挑战加固 + 性能 P1/P2 + 发布维护
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN

## 这一版带来什么

### 1. 每日挑战加固
- 每日局**禁用跳波**（暂停菜单与整备界面）；普通模式不变。
- 「不复活」标记随**普通续玩档持久化**——复活后刷新续玩不会误解锁「铁壁新兵」。
- **每日历史保留最近 7 天**（`tincan.daily.hist`）；每日结算副标题新增「近 7 日最佳」。
- 每日结算新增 **「复制成绩」** 按钮（中/英；剪贴板 API + 兜底 + 失败提示），一键分享成绩文案。

### 2. 性能 P1/P2：换波整备阶段卡顿大降
- 主题静态底/细节贴图缓存、`glBuildDeco` 平方距离优化、`glUpdateWalls` 脏检查、deco 几何缓存等。
- 60s live 实测（2560×1600，RTX 4060 Laptop）：换波整备单次最大帧 **367–381ms → 56–64ms**（每轮 3–5 次，总 149/232ms）；avgFps **236**、p99.9 **33–37ms**；画面与 v46.0.0 等价（整帧差与基线自拍噪声同级；10/11 波逐字节相等）。
- 代价：loadMs +0.2–0.3s；新增约 23.5MB CPU 画布/纹理缓存；2D 回退不受影响。

### 3. 验证摘要

| 验证 | 结果 |
|---|---|
| 每日挑战加固 QA（`v46.1/daily/qa.mjs`） | **87/87 PASS**（Lead 复跑；合并候选复跑 87/87） |
| 双语 i18n QA（合并候选，更新 2 处过时断言后） | **132/132 PASS** |
| CI 无头冒烟（v46.1.0 锚点） | **PASS=13 WARN=0 FAIL=0** |
| 性能（合并候选 60s live 复测） | avgFps 236.08、p99.9 37.5ms、max 200.2ms、零 page error |
| 画面等价（C 候选 vs v46.0.0） | GL 差 234/128/133px（基线自噪 106px）；逐元素 10/11 波全等 |

### 4. 发布物
- `index.html` = `index.v46.1.0.html`：**846,193 字节**，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`
- `dist/TINCAN-v46.1.0.zip`：字节数与 SHA-256 见 GitHub Release `v46.1.0` 与 `docs/project/RELEASE_RECORD_v46.1.0.md`
- 保留 v46.0.0 的 `index.v46.0.0.html`、zip 与 Release；`manifest.json` / `sw.js` 缓存名升级到 `tincan-v46.1.0`；`tools/ci-smoke.mjs` 锚点更新到 v46.1.0。

## 兼容性与回退
- 旧存档键格式不变；新增 `tincan.daily.hist` 与 `tincan.run.S.usedRevive`（旧档缺省兼容）。
- 回退见 `docs/ROLLBACK_v46.1.0.md`；限制见 `docs/KNOWN_LIMITATIONS_v46.1.0.md`。
- 许可证：MIT（Copyright (c) 2026 BlueSkyFpnd）；Three.js MIT（`vendor/THREE-LICENSE.txt`）。
