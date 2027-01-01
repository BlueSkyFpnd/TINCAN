# TINCAN v49.0.0 CHANGELOG

> 注：v49.0.0 内容/玩法包候选**未单独发布**，其全部内容已包含在 v49.1.0 中；本页记录的候选指纹（1,163,215 B / 92A62861…3605 / 63 模块）对应 v49.0.0 候选时点，不再等于当前 HEAD；v49.1.0 的最终说明、验证与发布记录以 v49.1.0 系列文档为准。

> 发布日期：2027-01-01 · 状态：**发布候选（local-ready）**（本地 `main` 候选内容基线 `f160f03`，未 push；发布提交、Release `v49.0.0`、Actions / Pages / itch 均**待回填**）· 基线：v48.1.0（发布提交 `27e17d1`；保留 `index.v48.1.0.html` 与 `dist/TINCAN-v48.1.0.zip` 可回退）
> 候选入口：`index.html` ＝ **1,163,215 字节**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`（指纹以当前 HEAD `f160f03` 为准，若 QA 修复导致变化由 Lead 收尾回填）
> 构建：**63 个 src 模块**，scriptBytes 1,161,653（18,923 行）；`<title>TINCAN · 铁罐 v49.0.0</title>`、`VER='v49.0.0'`；`src/snapshot.json`：`version=v49.0.0`、`bytes=1163215`、`sha256=92A62861…3605`、`scriptInnerBytes=1161653`、`modules=63`

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| 基线 | `f051594` | v48.1.0 收尾（docs：记录 v48.1.0 文档回填验证；v48.1.0 发布提交为 `27e17d1`） |
| 编号让位（D0） | `fadf2b5` | `v49 D0: module numbering - 60-v49-evolve / 61-v49-custom placeholders, main-loop -> 62`：新增 `60-v49-evolve.js`、`61-v49-custom.js` 占位（各 1 行）；原 `60-main-loop.js` → `62-main-loop.js`（仅改名）；manifest 序号保持 00…62 连续，**63 模块**；`tools/ci-smoke.mjs` 锚点切到 D0 基线（1,128,298 B / `7D1F0568…7569`） |
| evolve 线 | `a5a0303` | `v49 evolve: implement V49_EVOS 8 recipes, v49EvoCheck/Header/List, EN table + minimal host wiring (07/17/18/19/27)`：`60-v49-evolve.js` 由占位实现为 147 行 / 8,132 B；host 接线 07 / 17 / 18 / 19 / 27 |
| evolve 线 | `19b0e0f` | `v49 evolve: place S.evos as pure one-line insertion in S literal; rebuild index/snapshot`：`07` 的 `evos: []` 改为 `S` 字面量内纯单行插入（+1 行）；重建 index / snapshot |
| custom 线 | `9c73dd3` | `v49 custom: 自定义挑战码 UGC（TINCAN-C 码制/本周精选/本码最佳/浮层 DOM/结算屏/成绩卡）`：`61-v49-custom.js` 由占位实现为 **421 行 / 17,898 B**；host 接线 08 / 31 / 35 / 55 / 56 / 57 / 58 |
| merge | `b3f6d04` | `v49: merge evolve (8 evolutions from 16 upgrade lines, host wiring 07/17/18/19/27)` |
| merge | `a97e0d2` | `v49: merge custom (TINCAN-C custom challenge codes, weekly picks, random challenge, per-code best, overlay/summary/gamepad wiring)` |
| 收尾 | `1dbb11e` | `v49: code modal subtitle mentions custom codes (55 V48D_TXT.codeSub + EN)`：`V48D_TXT.codeSub` 与 EN 键同步为「每日码回放最近 7 天 · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX」 |
| bump | `f160f03` | `v49.0.0: bump version + ci-smoke anchors`：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version`、`src/snapshot.json`、`index.html`、`tools/ci-smoke.mjs` 锚点（`v49.0.0` / `92A62861…3605` / `1163215`），6 files changed +37/−37 |
| 发布 | **待回填** | 发布提交（只动根 `manifest.json` / `sw.js` / `package.json` / `index.v49.0.0.html` / `dist/TINCAN-v49.0.0.zip` / `docs/project/RELEASE_RECORD_v49.0.0.md`；不改 `src/` 与 `index.html`） |

## Added

### A. 进化/合成（`src/js/60-v49-evolve.js`，147 行 / 8,132 B；`a5a0303` + `19b0e0f`；合并 `b3f6d04`）

- **`V49_EVOS`（8 条，顺序即判定顺序）**：每条 `{id,n,d,a,la,b,lb,f}`；`a`/`b` 为 `UPGS` 卡 id，`la`/`lb` 为所需等级（`taken[id] >= lv`），`f()` 一次性写 `P` / `S` 后统一 `clampStats()`。
  - `barrage` 弹幕风暴 = `spread` Lv4 + `pierce` Lv3 → `P.shots+=2; P.spread*=0.5; P.pierce+=2; P.bspd*=1.15;`
  - `phasewall` 相位壁垒 = `shield` Lv3 + `phase` Lv2 → `P.shield+=1.2; P.crit+=0.10; P.regen+=1;`
  - `fortress` 钢铁堡垒 = `hp` Lv4 + `regen` Lv3 → `P.maxhp+=3; P.hp=P.maxhp; P.regen+=1; P.shield+=0.6;`
  - `railgun` 磁轨炮 = `bspd` Lv5 + `rail` Lv2 → `P.bspd*=1.25; P.pierce+=2; P.dmg+=2;`
  - `ricostorm` 弹射风暴 = `bounce` Lv4 + `ricochet` Lv2 → `P.bounces+=3; P.ricochet=1; P.shots+=1;`
  - `apex` 掠食者 = `vamp` Lv3 + `scav` Lv2 → `P.vamp=2; P.splash+=1; S.lives+=1;`
  - `scattercore` 霰射核心 = `shot` Lv5 + `muzzle` Lv3 → `P.shots+=2; P.muzzle+=1; P.rate*=0.90; P.spread*=0.75;`
  - `cryocore` 冰霜核心 = `freeze` Lv1 + `splash` Lv3 → `P.splash+=2; P.dmg+=1; P.crit+=0.10; P.freeze=1;`
- **16 条源线互不重复**：`spread/pierce/shield/phase/hp/regen/bspd/rail/bounce/ricochet/vamp/scav/shot/muzzle/freeze/splash`；未用 `rate/dmg/crit/spd/life/glass`；含军械库卡（`phase/rail/scav`）的配方受持有门控（自然门控）。
- **`v49EvoCheck()`**：遍历判定 → `e.f(); clampStats()` → 两线 `taken = UPGS.max`（满级封存，`pickCards` 不再给出源线）→ `S.evos.push(id)` → 去 `S.pins` 并 `savePins()` → `v46Toast('进化！' + 名)` → `ring(P.x, P.y, '#ffe9a8', 4, 52, 0.4)`。返回本次新触发 id 数组；已含跳过、幂等；不写 `flashA`、不新增 SFX；自然对局一次选卡至多 1 条。
- **`v49eTxt` / `v49EvoName` / `v49EvoHeader` / `v49EvoList`**：`v49EvoHeader(r0)` 在选卡屏画「已进化 ✦ {名} · {名}」一行（`cnFit`，13 px，`ART.tok.primaryHi`）；`v49EvoList()` 8 条 `{id,n,d,a,la,b,lb}`。
- **文案**：`V49E_TXT`（`evoToast:'进化！{n}'`、`evolved:'已进化'`）+ `EN_V49E` 18 条整串（2 条 toast/标签 + 8 名称 + 8 描述，零汉字），`Object.assign(EN, EN_V49E)`。
- **钩子**：`window.__v49Evo = {list, check, state}`；`state()` → `{evos, taken, stats}`（18 项数值，取整口径按契约）。
- **`S.evos`**：本局已触发进化 id 数组（按获得顺序；`S` 字面量初始 `evos: []`，`reset()` 清 `[]`）。

### B. 自定义挑战码 UGC（`src/js/61-v49-custom.js`，421 行 / 17,898 B；`9c73dd3`；合并 `a97e0d2`）

- **码制** `TINCAN-C-<seed7>-<meta3>-<chk4>`（规范码 25 字符；归一后 15 字符）：Crockford Base32；`seed7` = 32-bit 非 0（little-endian 5-bit 组，末字符仅低 2 bit）；`meta3` = `diff 2bit | mask 11bit << 2`，位序固定 `V49C_MOD_IDS`（= `V48_MODS` 键序 11 条）；`chk4` = `FNV-1a32('TINCAN-CUSTOM|' + payload)` 低 20 bit。归一化复用 `v48NormCode`（小写 / 空格 / 横线 / 省略 `TINCAN` / `O→0` / `I·L→1`）。
- **函数**：`V49C_MOD_IDS`、`v49cMake / Parse / NormSpec / ErrText / Fmt / Week / Featured / RandomSpec / Load / Save / Best / RecordRun / ShareText / Start / StartFeatured / StartRandom / Restart`、`v49cFeatLabel / RandomLabel / ModsLabel / ModName / DiffName / CloseOverlays`；`v49cParse` 拒因 `format / checksum / seed / diff / mods`，失败 `{ok:false, spec:null, code:''}`；`v49cErrText` 中英 5 类错误文案。
- **本周精选** `v49cFeatured(wk)`：3 条纯函数确定性（`i=0/1/2` → 简单/普通/困难、1/2/3 词缀；`seed = FNV('TINCAN-CUSTOM-FEATURED|'+wk+'|'+i)`，0 → `0x9E3779B9`；词缀 `FNV('…|i|m'+k) % 11` 冲突 +1，按规范序）；`v49cWeek()` = `v48mIsoWeek(v46DateStr())`，每周一轮换。
- **随机挑战** `v49cRandomSpec()`：seed `1..0xFFFFFFFE`、词缀 1–3 条随机不重复、`diff = clamp(OPT.diff,0,2)`。
- **存档 `tincan.custom`**（唯一新键）：`{v:1, best:{[code]:{score,wave,ts}}, recent:[≤8]}`；best ≤32（ts 最旧淘汰）；score 大者优、同分 wave 大者优；`recent` 去重、最近在前、≤8；`v49cSanitize` 只认规范码键、脏数值归 0、坏 JSON → 默认值、不抛错；`v49cRecordRun()` 只在 custom 结算调用、幂等。
- **运行**：`v49cStart(spec)` → `v48StartAlt('custom', {seed,mods,diff,code})`；`S.kind='custom'`、`OPT.diff=spec.diff`、`S.heat=0`、`S.runSeed=seed`、`S.mods`、`S.customCode`、`S.customDiff`、`grndSeed(runSeed)`、第 1 波；同码两次开局 stat 签名一致；`v48NoRunSave` 含 custom；`v48ExitAlt` 恢复 `OPT.diff` 与 `grndRestore`。
- **浮层**：`v48CodeModalLayout()` `h 186 → 340`（`input/ok/cancel/errY/hintY` 语义保留，`ok/cancel` 居中对齐 `y+114`，`picksTitleY y+168`、`feat[3]` `y+180` 起 `h30 gap5`、`random y+290 h30`）；`v48OpenCodeInput()` 追加 DOM `v49Feat0/1/2`（透明底，文本 `v49cFeatLabel(i)` → `v49cStartFeatured(i)`）与 `v49CodeRandom`（primary 实底 → `v49cStartRandom()`）；`v48PositionCodeOverlay()` `place` 四个新按钮；`v48DrawCodeModal()` 画底板 + 区标题「本周精选 {wk}」+ 3 行词缀名；`v48SubmitCodeInput()` 归一后首字符 `C` → 自定义解析（失败 `v48CodeErr = v49cErrText(rc)` 不关浮层；成功关浮层并 `v49cStart`），其余走原每日 / 回放。
- **结算 / 分享**：`v48DrawOverAlt()` custom 分支（`GAME OVER` / 分数 / `overTag` / 三按钮「再战本码、复制成绩、返回标题」/ `overHint`）；`v48OverClick` custom 分支；`v481RunSummary()` `mode='custom'`（`modeTag` 自定义挑战、`fileTag='custom'`、`lines` 挑战码 / 到达波次 / 本码最佳 / 击杀 / 难度·词缀）；`v49cShareText()`；手柄 over 焦点 `reset / copy / home / card`，默认 `reset`。
- **文案**：`V49C_TXT` + `EN_V49C`；`V48M_TXT.codeSub` / `EN_V48M` →「每日回放 · 自定义挑战 · 本周精选」/ `Daily replays · Custom challenges · Weekly picks`；`V48D_TXT.codeSub` / EN 同步；`V48D_TXT.codeHint` / EN 改为「每日码 TINCAN-YYYYMMDD-XXXX · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX」。
- **钩子**：`window.__v49Custom = {modIds, make, parse, normSpec, errText, fmt, week, featured, randomSpec, load, best, shareText, start, startFeatured, startRandom, restart, state}`（另附测试便利键 `save / record / featLabel / modsLabel / texts / key`）。

## Changed

| 文件（`src/js/`） | 行数 / 字节（v48.1.0 → v49.0.0） | 改动 |
|---|---|---|
| `07-fx-entities-gear.js` | 205/11,661 → **206/11,744** | `const S = {…}` 加 `evos: []`（+1 行） |
| `08-input.js` | 416/20,261 → **416/20,306** | `clickOver` 的 `S.mode==='over'` 分派条件加 `|| S.kind==='custom'` → `v48OverClick(p)` |
| `17-upgrade-cards.js` | 173/8,302 → **174/8,428** | `clickCard()` 选卡结算并写 pins 之后加 1 行 `if(typeof v49EvoCheck === 'function') v49EvoCheck();` |
| `18-run-start.js` | 129/7,363 → **130/7,430** | `reset()` 加 `S.evos = [];`（+1 行） |
| `19-run-save.js` | 126/7,032 → **130/7,431** | `saveRun()` 写 `evos:(S.evos||[]).slice()`；`restoreRun()` 字段循环加 `'evos'`、循环后归一 + 过滤未知 id + 去重 |
| `27-card-draft.js` | 79/4,219 → **80/4,383** | `drawCards()` 在有进化时调用 `v49EvoHeader(r0)`（无进化时调用序列不变） |
| `31-v46-progress.js` | 478/24,915 → **478/24,960** | `v46OnRunOver` 条件加 `|| S.kind==='custom'` → `v48OnRunOverAlt()` |
| `35-gameover.js` | 56/3,912 → **56/3,957** | `drawOver` 条件加 `|| S.kind==='custom'` → `v48DrawOverAlt()` |
| `55-v48-daily2.js` | 723/37,900 → **785/42,121** | `codeHint` / `codeSub` 文案 + EN；`v48CodeModalLayout` 加高到 340 并新增精选 / 随机区；`v48PositionCodeOverlay` 摆 4 个新按钮；`v48OpenCodeInput` 创建 `v49Feat0/1/2` + `v49CodeRandom`；`v48SubmitCodeInput` 路由 `TINCAN-C-…`；`v48DrawCodeModal` 画精选区 |
| `56-v48-modes.js` | 694/36,534 → **725/39,222** | `v48StartAlt` / `v48ExitAlt` / `v48NoRunSave` / `v48OnRunOverAlt`（custom 提前返回只记本码最佳）/ `v48DrawOverAlt` / `v48OverClick` 各加 custom 分支；`V48M_TXT.codeSub` + EN 新副标题；`v48mRowInfo('code')` 仍 5 行 |
| `57-v481-gamepad.js` | 437/19,763 → **437/19,854** | `v481FocusList('over')` 条件加 custom；`weekly || custom` → `mk('home', OL.home)`（ids `reset,copy,home,card`，默认 `reset`） |
| `58-v481-share.js` | 656/31,130 → **673/32,246** | `v481RunSummary()` 新增 `mode='custom'` 分支（modeTag / subtitle / lines / fileTag） |
| `60-v49-evolve.js` | 占位 1 行 → **147 行 / 8,132 B** | 进化 / 合成新模块（见 Added A） |
| `61-v49-custom.js` | 占位 1 行 → **421 行 / 17,898 B** | 自定义挑战码新模块（见 Added B） |
| `60-main-loop.js` → `62-main-loop.js` | 111/4,193 → **111/4,193** | 仅改名（内容不变） |
| 合计 | 61 模块 / 18,238 行 / 1,126,533 B → **63 模块 / 18,923 行 / 1,161,653 B** | `src/manifest.json` 同步（序号 00…62 连续） |

- **版本 bump**（`f160f03`）：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version` → `v49.0.0`；`src/snapshot.json` 刷新为 `bytes=1163215 / sha256=92A62861…3605 / scriptInnerBytes=1161653 / modules=63`；`index.html` 重建；`tools/ci-smoke.mjs` 锚点 → `EXPECTED_VERSION='v49.0.0'`、`EXPECTED_INDEX_SHA256=92A62861…3605`、`EXPECTED_INDEX_BYTES=1163215`。
- **文档**：新增 `docs/RELEASE_NOTES_v49.0.0.md`、`docs/CHANGELOG_v49.0.0.md`、`docs/KNOWN_LIMITATIONS_v49.0.0.md`、`docs/ROLLBACK_v49.0.0.md`、`docs/perf/PERF_SUMMARY_v49.0.0.md`；`README.md` / `README.en.md` 当前版本 → v49.0.0（发布候选）、模块 63；`GAMEPLAY_zh.md` 追加「v49.0.0 新增」章节；`ENGINEERING_zh.md` 模块地图 61 → 63、新符号 / 钩子 / 存档字段、测试体系、§6.5；`ITCH_PAGE.md` 追加 §22（不碰 §21 及以前）。
- **根清单未动**：候选仓库的根 `manifest.json`（name `TINCAN 铁罐 v48.1.0`）、`sw.js`（`CACHE='tincan-v48.1.0'`）、`package.json.version`（`48.1.0`）仍为 v48.1.0，由**发布提交**切换为 v49.0.0 / `tincan-v49.0.0` / `index.v49.0.0.html`（**待回填**）。

## Fixed

- **无产品缺陷修复**（本版是内容/玩法包，候选链中无 bugfix 提交；`1dbb11e` 为浮层副标题文案同步：自定义码入口开启后，`V48D_TXT.codeSub` 与 EN 从「仅可回放最近 7 天」改为同时说明自定义码）。
- 记录性观察（已处理）：`src/manifest.json` 中 `60-v49-evolve.js` / `61-v49-custom.js` 的 `title` 展示字段初版写「……占位」，已在 `5f7cb86` 刷新为实际标题（构建与测试不校验 title；不改 `index.html`）；`60-v49-evolve.js` 的 `lines` 记 146（换行符计数）而实现报告与本文按 147 行称——两者相差仅末尾换行，`bytes` 8132 一致。
- **测试 / 夹具侧（非产品缺陷）**：合并候选全套回归的适配点见下「测试适配」——仅路径 / 版本锚 / access S5 模块数 61→63 / 两处副本钩子名误替换修正；**零功能断言放宽，产品缺陷 0**，r3 全套 ALL PASS。实现线自测已确认 `qa_v48_daily2` 112/112、`qa_v48_modes` 122/122、`test-pad481` 112/112 零断言改动通过；`qa_i18n` / `qa_daily` 的既有版本锚失败在 v48.1.0 基线产物上同样出现（非 v49 回归），合并副本改锚后全过。

## Compatibility

- **既有玩法零改动**：`UPGS` 22 条 `max` / `f()` 与 `pickCards` 逻辑未改；`V48_MODS` 11 条、深潜 / Boss Rush 阈值 / 时间奖励公式、周常 105 周逻辑、`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295 全部不变；无新全屏闪白（无新 `flashA`）；无新外部资源 / 不联网。
- **新增存档**：仅 `tincan.custom = {v:1, best:{[code]:{score,wave,ts}}, recent:[…≤8]}`；`tincan.run` 增可选 `S.evos`（`v:2` 不变）；custom 局不写 `tincan.run` / `tincan.history` / `tincan.best` / 日常记录 / 徽章 / 成就，不改 `OPT.diff`（退出恢复）、不消耗默认 `grnd` 流。
- **旧版读新档**：v48.1.0 忽略 `tincan.custom` 与 `S.evos`（不崩、无副作用）；进化在旧版中不存在（自然消失）。
- **EN**：`EN_V49E` 18 条 + `EN_V49C` 整串并入共享 `EN`，`tr()` 整串查表；EN 下名称 / 描述 / toast / 选卡表头 / 浮层按钮 / 结算 / 摘要 / 分享文本 / 错误文案均无汉字（`qa_v49_evolve` G 组、`qa_v49_custom` G-EN 组）。
- **PWA**：缓存名在发布提交由 `tincan-v48.1.0` 切到 `tincan-v49.0.0`（`CORE` 含 `./index.v49.0.0.html`）；候选阶段仓库内 `sw.js` 仍为 v48.1.0。

## 测试与文件清单

| 项 | 结果 / 状态 |
|---|---|
| `v49/evolve/REPORT.md`、`v49/custom/REPORT.md` | 实现报告（host 改动点、自测实数）已交 |
| `v49/qa/REPORT-evolve.md`、`v49/qa/REPORT-custom.md` | 独立验收报告：**88/88**（对 `19b0e0f`）、**126/126**（对 `9c73dd3` r6） |
| `qa_v49_evolve.mjs`（`v49/qa-new/evolve/`）、`qa_v49_custom.mjs`（`v49/qa-new/custom/`） | 独立 harness，只读候选；需 Node + 本机 Chrome/Edge，**不在 CI**；合并候选 r3 复跑 **88/88 / 126/126**（`v49/logs-r3/`） |
| `node tools/build.mjs --check` / `build.test.mjs` / `ci-smoke.mjs` | **PASS / 5/5 / 13/13**（对候选 `f160f03`） |
| 实现线自测 | evolve：自写 118/118、`qa_v47_integration` 64/64（Heat 0 逐字节 === v46.0.0）；custom：自写 81/81、`qa_v48_daily2` 112/112、`qa_v48_modes` 122/122、`test-pad481` 112/112 |
| 合并候选全套回归（r3，`v49/logs-r3/`） | **ALL PASS（14 套件 / 1,338 条）**：qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13；pad 98/98、access 47/47、boss3 94/94、elite 58/58、armory2 99/99；integration 64/64、extra 26/26；qa_v48_daily2 112/112、qa_v48_modes 122/122；test-pad481 112/112、test-ux481 58/58；qa_v49_evolve 88/88、qa_v49_custom 126/126；`npm run qa`（tools/qa）= 112/112 + 122/122 |
| 性能两轮 60 s live（`v49/perf/raw/`） | **完成**：avgFps **235.73 / 235.65**、p99.9 **37.5 / 37.5 ms**、max 204.1 / 191.7 ms、work mean 1.68 / 1.63 ms、heap max 29.13 / 28.05 MB、pageErrors 0 / 0、wave 6；基线 v48.1.0 234.37 / 235.53、p99.9 50.0 / 41.7 ms → **持平、无可见回归**（`docs/perf/PERF_SUMMARY_v49.0.0.md`） |
| Actions / Pages / Release `v49.0.0` / itch 两包 / 描述 v8 / Devlog | **待回填** |
| 发布记录 `docs/project/RELEASE_RECORD_v49.0.0.md` | **待回填**（Lead 发布后写） |

## 未做（留待后续）

- 主题 6「霜港」（`59-v48-themes.js` 仍为 1 行占位）；独立「进化图鉴 / 说明屏」、进化图鉴文件或说明浮层；新成就 / 新设置行 / 新按键动作（保持 11 / 19 / 9）。
- 自定义挑战的排行榜 / 云端 / 昵称 / 签名防伪；手柄对挑战码输入与精选行点击的支持；服务端校验。
- 既有数值 / 阈值 / 公式的任何调整（22 张卡、词缀、深潜、Boss Rush、周常）；真人平衡校准（进化 8 条为设计值，未做人类数据验证）。
- 发布本身（Release / Pages / itch / 文档回填）——等用户明确说「发布」后由 Lead 执行。
