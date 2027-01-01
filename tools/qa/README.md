# 仓库内 QA：`tools/qa/`

v48.0.0 的两套特性验收 harness 已从工作区收编进仓库：**零 npm 依赖**，只用 Node 内置模块 + 仓库既有的 `tools/cdp-lite.mjs`，对构建产物 `index.html` 跑真实无头浏览器验收。

| 文件 | 说明 |
|---|---|
| `qa-daily2.mjs` | 每日挑战 2.0 harness：12 组、**112 条**断言（挑战码格式/解析、同码同局、回放、连续/周目标、词缀、7 日曲线、每日 tab 与输入浮层、EN、零异常） |
| `qa-modes.mjs` | 模式层 harness：12 组、**122 条**断言（ISO 周、周常选词/开局/词缀/结算、Boss Rush、无尽、模式面板三视口、普通局回归签名、EN） |
| `../cdp-lite.mjs` | 仓库既有零依赖 CDP 封装（与 v48 工作区 `qa-run/cdp-lite.mjs` 同源，16,808 B，SHA-256 `60DD5533387F85DEC7B683B91A02D92D5DE288FF746E2B02A62A0E579EA33F45`）。两份脚本直接 `import` 它，**不再另存副本** |

收编只做了路径/参数/输出位置的必要适配：断言、判定与文案**原样保留**（112 / 122 条不变）。

## 环境要求

- **Node.js ≥ 22**（实测 v25.9.0；使用内置 `fetch` / `WebSocket` 等）。
- 本机 **Chrome 或 Edge**。`tools/cdp-lite.mjs` 按 Windows 默认安装路径探测，可用环境变量 `CHROME` 指定浏览器可执行文件。
- **无 npm 依赖**：没有 `dependencies` / `devDependencies`，不需要 `npm install`。

## 运行

在仓库根执行：

```powershell
node tools/qa/qa-daily2.mjs              # 默认候选：仓库根 index.html → 期望 SUMMARY: pass=112 fail=0
node tools/qa/qa-modes.mjs               # 默认候选：仓库根 index.html → 期望 SUMMARY: pass=122 fail=0
npm run qa                               # 依次跑上面两条（package.json 的 qa 脚本）
```

> Windows PowerShell 若因执行策略拦截 `npm.ps1`，直接运行上面的 `node` 命令，或改用 `npm.cmd run qa`。

每条断言一行 `PASS/FAIL | <编号/说明> | <detail>`；最后一行固定 `SUMMARY: pass=N fail=M`；全部通过 exit 0，否则 exit 1。`FAIL` 行可直接 grep。端口随机（`listen(0)`），浏览器用独立临时 profile，不占用/不触碰其它会话；每次 `fresh()` 先清 `localStorage` 再导航。

### 参数

```text
node tools/qa/qa-daily2.mjs [candidateIndex.html] [--out=DIR] [--no-shots]
node tools/qa/qa-modes.mjs  [candidateIndex.html] [--out=DIR] [--no-shots] [--baseline=FILE] [--root=DIR]
```

| 参数 | 适用 | 默认 | 说明 |
|---|---|---|---|
| `[candidateIndex.html]` | 两者 | 仓库根 `index.html` | 待测单文件入口；路径由 CLI 位置参数传入（相对路径按当前目录解析），默认值由 `import.meta.url` 推算仓库根，不写死任何本机绝对路径 |
| `--out=DIR` | 两者 | `<os.tmpdir()>/tincan-qa/daily2` / `<os.tmpdir()>/tincan-qa/modes` | 结果 JSON 与 `shots/` 的输出目录；**默认不向仓库写任何文件** |
| `--no-shots` | 两者 | 关（写截图） | 跳过 `Page.captureScreenshot`，只写结果 JSON |
| `--baseline=FILE` | 仅 modes | 仓库根 `index.v47.2.0.html` | 12.4–12.7 普通局签名对照的 v47.2 基线；文件缺失时该组记 `SKIP`（不计 fail） |
| `--root=DIR` | 仅 modes | 候选所在目录 | 静态资源根（`vendor/`、`icons/`、`manifest.json`、`sw.js` 等） |
| `--help` / `-h` | 两者 | — | 打印用法后 exit 0 |

- 内置静态服务器只读提供文件：`/index.html` → 候选；`/sw.js` 为注销桩（避免 Service Worker 缓存干扰）；其余静态资源从「候选所在目录」补齐（daily2 固定为候选目录；modes 由 `--root` 控制，默认同为候选目录）。默认候选即仓库根，`vendor/three.min.js`、`icons/`、`manifest.json` 都在这里，无需任何外部发布树。
- modes 的 `/baseline472.html` → `--baseline` 指定的 v47.2 副本（默认仓库根的 `index.v47.2.0.html`，989,736 B；其静态依赖同样从 `--root` 提供，仓库内 `vendor/` 与 v47.2 发布树逐字节一致）。
- 退出码：`SUMMARY` 的 `fail=0` 且无 harness 自身异常 → 0；否则 1；参数错误 → 2。

### 输出位置

| 脚本 | 结果 JSON（`<out>/` 下） | 截图（`<out>/shots/` 下） |
|---|---|---|
| `qa-daily2.mjs` | `qa-v48-daily2-results.json`（`candidate / passed / failed / skipped / fails / results / data`） | 每日 tab、挑战码浮层、回放/EN 结算、错误文案等 |
| `qa-modes.mjs` | `qa-v48-modes-results.json`（`candidate / ver / sha / total / pass / fail / skip / fails / results`） | `modes-<vw>x<vh>.png`、`rush-*.png`、`endless-*.png`、`en-*.png` 等 |

- 启动时打印 `QA output: <dir>`（daily2）或 `qa-v48-modes: ... out=<dir>` 行；结尾打印 `RESULT_JSON: <path>`。每次运行覆盖同名结果文件。
- Windows 下默认位于 `%TEMP%\tincan-qa\daily2` / `%TEMP%\tincan-qa\modes`；想要留存可把 `--out=C:\DSH Game\v481\tools\logs\...` 指到仓库外的日志目录。仓库 `.gitignore` 已忽略 `shots/`、`*.log`、`tmp/`、`node_modules/`，但请不要把产物写进受版本控制的目录。
- 建议先 `node tools/build.mjs` 再跑 QA：被测的是 `index.html` 产物，不是 `src/`。

## 覆盖组概述

**`qa-daily2.mjs`（每日挑战 2.0，12 组 112 条；组号沿用设计稿，运行顺序以输出为准，G9 分两次出现在 G3 之后与 G10 之后）**

| 组 | 内容 |
|---|---|
| G0 钩子 | `window.__v48` 存在、契约函数齐全；全流程零 uncaught exception / `console.error` |
| G1 挑战码格式 | `TINCAN-YYYYMMDD-XXXX`（20 字符）、Crockford 字母表、FNV-1a 校验段与设计算法逐字符一致 |
| G2 解析防呆 | 小写/去连字符/空格换行/O→0/I,L→1/裸码归一化；checksum、format 各类拒绝 |
| G3 窗口 | 明天 → future；today−7 回放 ok；today−8 → expired；`dayDiff` 边界 |
| G4 同码同局 | `startGame(1,true)` 固定日期/种子/词缀/难度；两次开局状态签名逐字节一致；`tincan.run` 不写 |
| G5 回放开局 | `{date:'20261229'}` 回放字段与签名一致；今日码走今日局 |
| G6 回放结算 | 回放优先（不写 daily/.hist/连续/徽章/成就）；runs/best 累进；有档回放对照 |
| G7 连续 | 4 天连续结算的 streak 递增、徽章增量、授予键与幂等、跳日重置 |
| G8 周目标 | `isoWeek`；同周 3 天发放 `weekgoal:<YYYY-Www>` +15、第 4 天不重复、跨周重置 |
| G9 词缀（纯函数） | `dailyAffix` 恒等且 ∈ 6 条；1000 天覆盖；公式变体命中；普通局零副作用 |
| G9 词缀副作用/冒烟 | 6 条词缀各自生效点（`heavy_shells` / `light_treads` / `iron_skin` / `no_dash` / `altar_plus` / `elite_watch`） |
| G10 7 日曲线 | `dailyCurve()` 长度 7、日期连续、末位今日、与 hist/今日档交叉一致 |
| G11 面板/输入 | 真实点击进入成就面板每日 tab；三视口不溢出；`M`/Esc；真实点击打开挑战码浮层；input 键盘行为；提交回放码/今日码 |
| G12 EN | `?lang=en` 每日 tab / 回放结算 / 浮层零汉字；5 种错误文案；`?lang=zh` 错误文案为中文 |

**`qa-modes.mjs`（模式层，12 组 122 条）**

| 组 | 内容 |
|---|---|
| G0 组装预检 | `__v48` 12 个契约导出；`V48_MODS` 11 条固定顺序；`__v46/__v47` 存在 |
| G1 ISO 周 | 20261228/20270103 → 2026-W53；20270104 → 2027-W01；20260101 → 2026-W01 |
| G2 选词/种子 | **105 个 ISO 周（2026-W01…2027-W52；2026 有 53 个 ISO 周）**：每周 2 条互异、无禁配、各词缀 ≥8 次、相邻周不同组合、同周恒等、种子非 0 |
| G3 周常开局 | kind=weekly、难度/Heat/波次、`S.mods===weekMods`、`runSeed===weekSeed`、不写 run、无跳波/无 chips |
| G4 词缀效果逐条 | 7 条模式词缀（`tight_draft` / `glass_cannon` / `no_boss_tide` / `bounty_rush` / `drop_ops` / `elite_watch` / `altar_plus`）的实际效果 |
| G5 周常结算 | weekly 记录、hist、best/asc 不变；首通 BOSS 徽章 +10 与幂等；`cleared` 标记 |
| G6 Boss Rush | 开局、选卡、5 关 BOSS 变体与推进、计时奖励公式、评级 S/A/B/C 阈值（6.17×6、6.18）、rush 记录与徽章幂等 |
| G7 Boss Rush 失败 | lives=0 结算、评级 '—'、无 ALL CLEAR |
| G8 无尽曲线 | `endlessMods` 的 L/hp/cntAdd/spd/rateMul 与深潜/非深潜比值（1e-9） |
| G9 无尽交互 | `startEndless`、事件波、`jumpTo` 拒绝、`showJump=false`、续玩档、真实点击「继续」、无尽死亡结算 |
| G10 无尽封顶 | wave 200 清波即 over、`endlessClear=1`、记录写入、不再 nextWave、结算文本 |
| G11 模式面板 | 三视口 640×360 / 844×390 / 2560×1600：`M`/Esc/chip 打开关闭、5 行 rect 几何、五类标题、锁定行 toast；解锁后进入周常/Boss Rush/无尽/挑战码 |
| G12 回归 / EN | 普通局 kind/mods/run/best 回归；**12.4–12.7 与 `index.v47.2.0.html` 基线在 0/+120/+540 帧的状态签名逐字节比较**；EN 词缀、面板、锁定 toast、三模式结算无汉字；全程零异常 |

## 如何加断言

- **daily2**：组内用 `check(id, desc, ok, detail)`（`id` 形如 `G<组>.<序>`，如 `G8.9`）；需要从页面取值再判定的用 `await q(id, desc, expr, judge)`，`judge(v)` 返回 `[ok, detail]`。断言追加到对应组的小节里；组内异常会被外层 `catch` 记为该组 FAIL（`Gx.99`），不会静默吞掉。改完同步本 README 的条数说明。
- **modes**：用 `check(name, ok, detail)`（`name` 以组号开头，如 `'12.14 …'`），条件不满足时调 `skip(name, why)`；新组用 `section('G13 …')` 起标题。页面内求值用 `ev(expr)`，导航用 `fresh(url, waitExpr)`（清 storage）/ `go(url, waitExpr)`（保留 storage），真实交互用 `clickExpr(...)` / `pressKey(...)` / `clickAt(...)`，截图用 `shot('name.png')`。每条断言放在组的 `try/catch` 内，异常记 FAIL。
- **取值口径**：`window.__v48.*`（55/56 导出）、`window.__v46` / `window.__v47`、页内注入的 `window.__qa`（daily2）或 `window.__qa.modal/ls`（modes）、`S / P / OPT / META / localStorage` 见两脚本顶部注入块与 `docs/ENGINEERING_zh.md` §4.1「QA 钩子速查」。
- **原则**：
  1. 断言必须描述**设计意图**，不是实现的当前输出；产品行为确为设计变更时，改断言并在 PR 说明设计依据；**不得为过测改游戏行为**。
  2. 时间/日期敏感项用 `__v48.setDate('YYYYMMDD')` 固定（默认今日 = 20261230），不依赖真实系统日期。
  3. 不写死本机绝对路径、不把产物写进仓库：默认候选靠 `import.meta.url` 推仓库根，输出走 `os.tmpdir()` 或 `--out`。
  4. 断言失败先区分「产品缺陷」与「夹具过期 / 环境差异」；后者对照仓库内 v47.2 基线或原版脚本复跑确认，不得删断言。
  5. 新增/调整断言后同步更新本 README 的条数与覆盖表，并跑一遍 `node tools/build.mjs --check` / `node --test tools/build.test.mjs`。

## 已知边界

- 浏览器探测按 Windows 默认路径（Chrome → Edge），非 Windows 或自定义安装位置请设 `CHROME` 环境变量（`tools/cdp-lite.mjs` 的 `findBrowser()`）。
- `qa-modes.mjs` 的 12.4–12.7 共 4 条依赖基线文件：默认仓库根 `index.v47.2.0.html` 存在时正常参与（122 条）；若被删除或 `--baseline` 指向不存在的文件，该 4 条记 `SKIP` 而非 FAIL，此时 `pass` 会相应减少。
- 只测 `index.html` 产物：改了 `src/` 先 `node tools/build.mjs`；`node tools/build.mjs --check` 保证产物与 `src/` 一致。
- 这些 harness 是**本地验收**工具，不在 GitHub Actions CI 中运行（CI 仍只跑构建自检 + `tools/ci-smoke.mjs`）。
