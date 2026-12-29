# TINCAN v46.1.0 发布记录

- 生成日期：2026-12-30（夜间并行迭代）
- 状态：**RELEASED（2026-12-30 01:25 CST，用户确认“发布 v46.1”后发布）**
- 基线：v46.0.0（`index.html` 831,718B `F09DF158…428BD2`，线上 main = `0ec5a80`）

## 发布物

| 项 | 路径 | 字节 | SHA-256 |
|---|---|---:|---|
| 入口（根） | `index.html` | 846,193 | `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE` |
| 版本入口 | `index.v46.1.0.html` | 846,193 | `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE` |
| 发布包 | `dist/TINCAN-v46.1.0.zip` | 930,036 | `F26A541FDEA6BB7354442F25C99F36A42F3173347C649F735E6E402ADE680BDF` |
| 条目数 | 17 entries | — | 正斜杠条目名，解压逐字节 0 不一致 |

zip 条目：index.html、index.v46.1.0.html、manifest.json、sw.js、LICENSE、README.md、README.en.md、docs/GAMEPLAY_zh.md、docs/CHANGELOG_v46.1.0.md、docs/KNOWN_LIMITATIONS_v46.1.0.md、docs/RELEASE_NOTES_v46.1.0.md、docs/ROLLBACK_v46.1.0.md、docs/perf/P1_REPORT_v46.1.md、icons/icon-192.png、icons/icon-512.png、vendor/THREE-LICENSE.txt、vendor/three.min.js。

## 版本构成
1. **A 线每日挑战加固**（`v46.1/daily/index.html`，839,394B `7C64D7C1…441A6D`，QA 87/87）：每日局禁跳波（暂停/整备/jumpTo 三处）、`_usedRevive` 随 `tincan.run` 持久化、`tincan.daily.hist` 保留 7 天、每日结算「复制成绩 / Copy Result」按钮与「近 7 日最佳」。
2. **C 线性能 P1/P2**（`v46.1/perf/index.html`，838,517B `A2ED7EB7…C509057`，3 轮 60s）：`mapVer`、`glUpdateWalls` 签名脏检查、`glBuildDeco` Float64Array+nearSq、`buildArtFloorBase` 主题静态底缓存+合成器、静态底 `willReadFrequently`、细节贴图按主题缓存、deco 几何缓存、预热 5 主题。between 5 次 367–381ms/1081–1485ms → 3/4/5 次 **56–64ms/149–232ms**；avgFps 236.37/235.81/235.97；p99.9 33.3/37.4/37.4；pageErrors 0。为与 v46.0.0 画面一致，去掉 `wallRust.setColorAt(...)`（基线该实例色未生效）；整帧差 234/128/133px 与基线自拍噪声同级；10/11 波逐字节相等，1 波 1px ±1 LSB。代价：loadMs +0.2–0.3s，~23.5MB CPU 缓存。
3. **Lead 合并**：3-way merge（A daily + C perf on base v46.0.0）零冲突 → `v46.1/release/index.html` 846,193B，bump `VER='v46.1.0'`/`<title>`；生成 publish bundle（manifest v46.1.0 / sw 缓存 `tincan-v46.1.0` / ci-smoke 常量 / README 中英 / CHANGELOG 等 / zip）。

## Lead 独立回归
| 验证 | 结果 |
|---|---|
| `v46.1/qa-run/qa_daily.mjs`（合并候选） | **87/87 PASS**，exit 0，57.0s |
| `v46.1/qa-run/qa_i18n.mjs`（合并候选，v46.1 期望更新：版本号剔除+7-Day Best/Copy Result） | **132/132 PASS**，exit 0，59.0s |
| CI 冒烟（合并候选 + v46.1.0 常量，本地 staging） | **PASS=13 WARN=0 FAIL=0**，exit 0，9.3s |
| 性能 60s 复测（合并候选，`perf-spike --tag=v461-merged`） | avgFps **236.08**、p99.9 **37.5ms**、max 200.2ms、long>50ms 3 次、pageErrors 0 |
| 说明 | 双语 QA 首跑 2 项失败均为旧断言：标题版本 token（v46.1.0）与新增的 7-Day Best/Copy Result 文案；已在 QA 副本更新断言后 132/132（非产品回归）。 |

## 发布步骤（用户确认后由 Lead/用户执行）
见 `v46.1/PUBLISH_PLAN.md`。摘要：把 `publish/` 文件覆盖进 github-publish（index.html、index.v46.1.0.html、manifest.json、sw.js、tools/ci-smoke.mjs、README*.md、docs/*、dist/TINCAN-v46.1.0.zip）→ commit & push → 等 Actions smoke 与 Pages → 线上哈希/冒烟 → `gh release create v46.1.0`（资产 zip，notes=RELEASE_NOTES_v46.1.0.md）→ 更新仓库描述 → 在此记录补充发布后核验。

## 已知残余
见 `docs/KNOWN_LIMITATIONS_v46.1.0.md`：between 仍 3–5 次 56–64ms、play 早期一次性 ~184–203ms、loadMs +0.2–0.3s、~23.5MB CPU 缓存、性能仅默认画风+wave1→6 复测；每日挑战纯本地/7 日历史/刷新重开/0 分计次；英文未经母语审校；继承 v44.1.0 FX WARN 与未闭合 36run/长局项。
