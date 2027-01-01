# 贡献指南 · Contributing to TINCAN

感谢愿意帮 TINCAN 变好。这是一个 **MIT 许可、纯前端、单文件离线** 的 HTML5 坦克 Roguelite：没有后端、没有账号系统、没有构建依赖。下面的流程保证你的改动可复现、可验收。

- Bug 反馈：[.github/ISSUE_TEMPLATE/bug_report.yml](.github/ISSUE_TEMPLATE/bug_report.yml)
- 功能建议：[.github/ISSUE_TEMPLATE/feature_request.yml](.github/ISSUE_TEMPLATE/feature_request.yml)
- 提交 PR：[.github/PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md)（说明 What & why、How to test it、影响范围）

## 1. 项目结构

```text
index.html                   构建产物：单文件、可离线直接运行（不要手改）
index.v48.0.0.html           当前正式版入口副本（回退副本 index.v47.2.0.html 等保留）
src/template.html            整页骨架（唯一标记 @@TINCAN_SCRIPT_INNER@@）
src/js/00-core.js … 60-main-loop.js   61 个有序 JS 片段（共享同一脚本作用域，非 ES Module）
src/manifest.json            有序模块清单（模块顺序的权威来源）
src/snapshot.json            产物指纹（正常构建自动重写）
tools/build.mjs              src → index.html 构建器（--check / --out / --list / --no-syntax）
tools/build.test.mjs         构建自检 T1–T5（node:test）
tools/cdp-lite.mjs           零依赖 CDP 封装（QA 共用）
tools/qa/                    仓库内 QA harness：qa-daily2.mjs / qa-modes.mjs / README.md
tools/ci-smoke.mjs           CI 无头冒烟（校验版本/SHA/字节锚点、进入 play、零异常）
vendor/                      Three.js r147（three.min.js）+ THREE-LICENSE.txt
docs/ENGINEERING_zh.md       维护者手册：结构、构建、模块地图、开发约定
docs/GAMEPLAY_zh.md          玩法说明；docs/*_v48.0.0.md 发布文档；docs/project/ 发布记录
.github/                     Issue/PR 模板与 CI（workflows/smoke.yml）
```

- v48.1 D0 后模块序号为 `00…60`：`57-v481-gamepad.js` / `58-v481-share.js` 为占位，`59-v48-themes.js`、`60-main-loop.js` 为原 themes / main-loop 让位后的新编号。**权威清单始终是 `src/manifest.json` 或 `node tools/build.mjs --list`**。
- `docs/ENGINEERING_zh.md` 正文基于 v48.0.0（59 模块）写成，模块编号以当前 `src/manifest.json` 为准。

## 2. 本地运行

- **最简单**：浏览器直接打开仓库根的 `index.html`（单文件、离线可玩）。
- **静态服务**（推荐；PWA/Service Worker 与 `vendor/` 资源需要 HTTP(S)）：

  ```powershell
  python -m http.server 8080
  # 然后访问 http://127.0.0.1:8080/index.html
  ```

- 常用调试参数：`?lang=en` / `?lang=zh`、`?gl=1`（WebGL）或 `?gl=0`（2D 回退）、`?auto=1&gl=1&wave=1&seed=43&lang=en`（自动开局，PR 模板里的默认复现 URL）。

## 3. 改代码流程

```powershell
# 1) 改源码：src/js/*.js（新模块要登记到 src/manifest.json；不要手改 index.html）
# 2) 重建产物 + 刷新 src/snapshot.json
node tools/build.mjs
# 3) 构建自检（等价 npm test）
node --test tools/build.test.mjs      # T1–T5，期望 5/5
# 4) 特性验收（需要 Node ≥ 22 + 本机 Chrome/Edge；详见 tools/qa/README.md）
npm run qa                            # qa-daily2（112 条）→ qa-modes（122 条）
# 5) 提交 src/ + index.html + src/snapshot.json 一起
```

| npm 脚本 | 命令 | 用途 |
|---|---|---|
| `npm run build` | `node tools/build.mjs` | 重建 `index.html` 并刷新快照 |
| `npm run check` | `node tools/build.mjs --check` | 校验 `index.html` 与 `src/` 构建结果逐字节一致 |
| `npm test` | `node --test tools/build.test.mjs` | 构建自检 T1–T5 |
| `npm run qa` | `node tools/qa/qa-daily2.mjs && node tools/qa/qa-modes.mjs` | 两套特性验收 QA |

- **唯一真源是 `src/`**：`index.html` 只是构建产物，手改会被 `--check` / CI 拦截。
- 改了 `index.html` 相关的发布内容后，本地还应跑 `node tools/ci-smoke.mjs`（若改动不是发布版本，不必改它的锚点常量）。
- 新模块规则（顶层切点、不得含 `</script`、LF 结尾等）见 `docs/ENGINEERING_zh.md` §5.2–5.4。

## 4. 版本 bump 清单

版本号不是单一来源，发版时一次改齐：

1. **三处版本（源码）**：`src/template.html` 的 `<title>`（`TINCAN · 铁罐 vX.Y.Z`）、`src/js/00-core.js` 的 `const VER = 'vX.Y.Z'`、`src/manifest.json` 的 `version`。
2. **重建**：`node tools/build.mjs`（自动重写 `src/snapshot.json`）→ `node --test tools/build.test.mjs`。T4 拿 `snapshot.version` 对照 `manifest.version` 与产物里的 title/VER（不在测试里硬编码版本号）；若有其它脚本/断言写死版本字符串，一并更新。
3. **发布侧常量**（不参与构建，手动同步）：
   - 根 `manifest.json`：`name` / `description` 里的版本；
   - `sw.js`：注释、`const CACHE = 'tincan-vX.Y.Z'`、`CORE` 里的 `./index.vX.Y.Z.html`；
   - 入口副本：复制 `index.html` → `index.vX.Y.Z.html`；
   - `tools/ci-smoke.mjs` 顶部 `EXPECTED_VERSION` / `EXPECTED_INDEX_SHA256` / `EXPECTED_INDEX_BYTES`（临时可用环境变量 `CI_SMOKE_EXPECT_*` 覆盖）；
   - `package.json` 的 `version` 只是元数据（构建与测试不读取），发版时顺手同步为 `X.Y.Z`。
4. **文档**：`docs/RELEASE_NOTES_vX.Y.Z.md` / `CHANGELOG_vX.Y.Z.md` / `KNOWN_LIMITATIONS_vX.Y.Z.md` / `ROLLBACK_vX.Y.Z.md` 与 README 的版本说明按发布流程同步；`docs/ENGINEERING_zh.md` §5.6 为更详细的约定。

## 5. 常见改动 → 模块地图

完整表见 [docs/ENGINEERING_zh.md](docs/ENGINEERING_zh.md) 的 **§4 模块地图**、**§4.1 常见改动 → 去哪改** 与「QA 钩子速查」。常用入口：

| 想改什么 | 首选 `src/js/` |
|---|---|
| 版本号 / 页面标题 | `00-core.js`（`VER`）+ `src/template.html`（`<title>`） |
| 英文词典、语言切换 | `01-i18n.js`（v47/v48 词典分散在 03/32/33/55/56 并并入共享 `EN`） |
| 视图参数、设置存取、布局适配 | `02-config.js` |
| 音效 / 音乐 | `04-audio.js` |
| 地图网格 / 输入分发 | `05-map.js` / `08-input.js` |
| 玩家 / 敌人 / 子弹 | `12-player.js` / `13-enemies.js` / `11-bullets.js` |
| 波次生成与清波 | `16-waves.js`（`nextWave` / `checkWave`） |
| 升级卡（数据、抽取、点击） | `17-upgrade-cards.js`（绘制在 `27-card-draft.js`） |
| 开局 / 重来 / 续玩存档 | `18-run-start.js` / `19-run-save.js` |
| 主更新 `update()` | `20-main-update.js` |
| 标题界面（布局 / 绘制与点击） | 布局 `30-title.js`；绘制与点击、QA 钩子在 `34-qa-hooks.js` |
| 每日挑战 / 成就 / 战绩 | `31-v46-progress.js` |
| 波间事件（补给箱 / 祭坛） | `32-v47-events.js` |
| Heat / 徽章 / 军械库 | `33-v47-meta-heat-armory.js` |
| 结算 / 暂停与设置 | `35-gameover.js` / `36-pause-settings.js` |
| 每日挑战 2.0（挑战码、回放、每日词缀、连续与周目标） | `55-v48-daily2.js` |
| 模式层（11 词缀、周常、Boss Rush、无尽、模式面板） | `56-v48-modes.js`（词缀 host 接线见 §4.1 末行） |
| GL 3D 渲染 / 2D 叠加与主绘制 | `38`–`50` / `51`–`54` |
| 主循环 `frame()`、启动、SW 注册 | `60-main-loop.js` |

## 6. QA 断言维护原则

- **两层 QA**：`tools/build.test.mjs`（构建一致性/确定性/清单/快照/语法，毫秒级）；`tools/qa/`（真实无头浏览器特性验收，`qa-daily2` 112 条 + `qa-modes` 122 条）。
- **断言按设计写**。产品行为确为设计变更时，可以修改断言副本，但必须在同一个 PR 里说明设计依据与影响面；**不得为了过测改游戏行为、放宽判定或删除断言**。失败先分辨「产品缺陷」还是「夹具过期 / 环境差异」。
- 时间/日期敏感断言用 `__v48.setDate('YYYYMMDD')` 固定，不依赖真实系统日期；每次导航前清 `localStorage` 的路径与需保留存档的路径要分清（`fresh()` vs `go()`）。
- 不写死本机绝对路径；结果 JSON 与截图默认写系统临时目录（`--out=DIR` 可改），**不要在仓库内留下 QA 产物**。
- 运行方式与环境要求见 [tools/qa/README.md](tools/qa/README.md)；`qa-modes` 的 12.4–12.7 以仓库内 `index.v47.2.0.html` 为回归基线（缺失时该组记 SKIP）。
- 新增/调整断言后同步更新 `tools/qa/README.md` 的条数与覆盖表。

## 7. Issue / PR 与 CI

- Issue 模板：`.github/ISSUE_TEMPLATE/bug_report.yml`、`.github/ISSUE_TEMPLATE/feature_request.yml`；PR 模板：`.github/PULL_REQUEST_TEMPLATE.md`。
- 提 PR 前至少跑：`npm run check`、`npm test`；改到玩法/UI/文本时再跑 `npm run qa`，并在 PR 里写明：预期行为、复现 URL、是否影响旧存档兼容（旧存档必须仍能读）、是否新增/修改中英文案、是否影响每日/周常/无尽规则。
- GitHub Actions（`.github/workflows/smoke.yml`，Windows + Node 22）在 push main 时跑 `build --check` + `build.test` + `tools/ci-smoke.mjs`；`tools/qa` 是本地验收工具，不在 CI 中运行。

## 8. 许可与素材

- 代码以 **MIT License** 发布（见 [LICENSE](LICENSE)，© 2026 BlueSkyFpnd）；提交贡献即表示同意以同一许可发布。
- **美术与音频**：全部为程序化生成 / 代码合成（Canvas/WebGL 程序化绘制、WebAudio 合成音效与音乐），不含第三方美术或音频素材；字体使用系统字体。
- **第三方代码**：`vendor/three.min.js` 为 Three.js r147（MIT，© 2010–2022 three.js authors），许可证见 [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)。
- 请勿提交来源不明或与 MIT 不兼容的美术、音频、字体、代码或数据。

## 9. AI 辅助披露

- 本项目在开发、文档与 QA 流程中使用 AI 编程助手 / 自动化代理作为辅助工具；所有提交均由维护者审核并对最终结果负责。项目一贯如实披露范围边界与已知残余（见 README「已知残余（如实披露）」与 `docs/KNOWN_LIMITATIONS_v48.0.0.md`）。
- 向本项目提交贡献时，如使用了 AI 辅助，请在 PR 描述中简要说明（工具与用途），并确认你有权以 MIT 许可提交该内容。

## English (short)

- **Layout**: `src/` holds the source of truth — `template.html`, `manifest.json`, `snapshot.json` and 61 ordered JS modules (`src/js/00-core.js … 60-main-loop.js`, shared script scope, no ES modules). `index.html` is a **build artifact**: never edit it by hand. `tools/build.mjs` builds; `tools/build.test.mjs` is the T1–T5 self-check; `tools/qa/` holds the in-repo QA harnesses; `docs/ENGINEERING_zh.md` is the maintainer handbook (Chinese).
- **Run locally**: open `index.html` directly, or serve the repo (`python -m http.server 8080`) and visit `http://127.0.0.1:8080/index.html`.
- **Dev loop**: edit `src/js/*.js` → `npm run build` → `npm test` → `npm run qa` (Node ≥ 22 + local Chrome/Edge) → commit `src/`, `index.html` and `src/snapshot.json` together.
- **QA**: `tools/qa/qa-daily2.mjs` (112 checks) and `tools/qa/qa-modes.mjs` (122 checks); `npm run qa` runs both and writes results to the system temp dir. Assertions describe the design: when the design changes, update the assertion copy and say why in the PR — never change game behaviour just to pass a test. See `tools/qa/README.md`.
- **Version bump**: change the three source copies (`src/template.html` title, `src/js/00-core.js` `VER`, `src/manifest.json` `version`), rebuild, then sync the release-side constants: root `manifest.json`, `sw.js`, the `index.vX.Y.Z.html` copy and the `EXPECTED_*` anchors in `tools/ci-smoke.mjs`.
- **Issues / PRs**: templates under `.github/`. **License**: MIT. Art and audio are procedurally generated / synthesised (no third-party assets); Three.js r147 is vendored under `vendor/` with its MIT licence. **AI assistance** is disclosed in PR descriptions; README lists known limitations honestly.
