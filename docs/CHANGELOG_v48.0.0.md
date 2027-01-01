# TINCAN v48.0.0 CHANGELOG

> 发布日期：2026-12-31（凌晨） · 基线：v47.2.0（`34fd126`；保留 `index.v47.2.0.html` 与 `dist/TINCAN-v47.2.0.zip` 可回退）
> 入口：`index.html` = `index.v48.0.0.html`（**1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`）
> 构建：**59 个 src 模块**，scriptBytes 1,074,732（17,136 行）；`<title>TINCAN · 铁罐 v48.0.0</title>`、`VER='v48.0.0'`

## 提交摘要

| 分支 / 步骤 | 提交 | 说明 |
|---|---|---|
| 基线 | `34fd126` | v47.2.0 发布记录（文档回填）；D0 之前的 `main` 基线 |
| 编号让位 | `161f628` | `v48: module numbering - 55-v48-daily2 / 56-v48-modes / 57-v48-themes placeholders, main-loop -> 58`：原 `55-main-loop.js` 改名 `58-main-loop.js`，新增两个占位模块；manifest 序号保持 00…58 连续 |
| daily2 | `e5aed1e` | `v48 daily2: daily challenge 2.0 - challenge code, daily affix injection, streak/week badges, replay flow, daily tab, code input overlay, share text`：`55-v48-daily2.js` 由占位 1 行（156 B）实现为 **723 行 / 37,900 B**；daily2 线自测 `qa_v48_daily2_self` 83/83 |
| modes | `4e1b588` | `v48 modes: V48_MODS(11) + weekly/Boss Rush/Endless + mode panel + host wiring`：`56-v48-modes.js` 由占位 1 行实现为 **693 行 / 36,406 B**；modes 线自测 `qa_v48_modes_self` 122/122；19 个 host 文件最小接线 |
| merge | `00b54ce` | `v48: merge daily2 (daily challenge 2.0: challenge code, replay, daily affixes, streak/week goals, daily tab)` |
| merge | `3d0e01b` | `v48: merge modes (modes/weekly/boss rush/endless, V48_MODS, mode panel)` |
| bump | `57c5fc1` | `v48.0.0: bump version + ci-smoke anchors (daily 2.0, weekly, boss rush, endless)`：`src/template.html` `<title>`、`src/js/00-core.js` `VER`、`src/manifest.json` `version` → v48.0.0；`tools/ci-smoke.mjs` 锚点改 `v48.0.0` / `5B3E3754…C9486` / `1076294` |

- 源码相对 `34fd126`：`git diff --stat 34fd126..57c5fc1` = **30 files changed，+3,197 / −135**（含 `index.html`、`src/manifest.json`、`src/snapshot.json`、`src/template.html`、`tools/ci-smoke.mjs`、`src/js/58-main-loop.js` 改名）；模块总数 56 → **59**（既有 55 + `55-v48-daily2.js` + `56-v48-modes.js` + `57-v48-themes.js` 占位；`55-main-loop.js` → `58-main-loop.js` 仅改名，无内容变化）。
- 最终快照 `src/snapshot.json`：`version=v48.0.0`、`bytes=1076294`、`sha256=5B3E3754…C9486`、`scriptInnerBytes=1074732`、`modules=59`。
- 发布提交哈希与线上核验见 `docs/project/RELEASE_RECORD_v48.0.0.md`（发布后由发布负责人写入）。

## Added

### A. 每日挑战 2.0（`src/js/55-v48-daily2.js`，723 行 / 37,900 B；`e5aed1e`）

- **挑战码**：`V48_CODE_ALPHABET`（Crockford Base32 `0123456789ABCDEFGHJKMNPQRSTVWXYZ`，无 I / L / O / U）、`V48_CODE_MAX_AGE_DAYS=7`、`v48CodeHash(date8)`（FNV-1a 32bit over `'TINCAN-DAILY2|' + date8`）、`v48CodeChk(date8)`（低 20 bit，每 5 bit 一字符）、`v48CodeMake(date8)` → `'TINCAN-' + date8 + '-' + chk`（**20 字符**；设计稿写「21」为笔误）、`v48CodeParse(str)` → `{ok,date,code,reason,replay,detail}`（`reason ∈ format|checksum|future|expired`，`detail:'bad_date'` 供 UI 区分日期不存在）、`v48DayDiff(a,b)`、`v48NormCode`（去空白 / `-` / `TINCAN` 前缀、大写、`O→0`、`I/L→1`）。
- **6 关防呆**：归一化 → 格式 → 日历日期（2025–2099 且真实存在）→ 校验 → 未来 → 过期 7 天；空输入与 5 类错误的文案 `codeEmpty / codeErrFormat / codeErrDate / codeErrChecksum / codeErrFuture / codeErrExpired`，画布红字「✕ …」。
- **每日词缀**：`V48_DAILY_MODS = ['elite_watch','altar_plus','heavy_shells','light_treads','iron_skin','no_dash']`；`v48DailyAffix(date8) = V48_DAILY_MODS[v48CodeHash(date8+'|affix') % 6]`（纯日期哈希、零 `grnd`）；`v48HudAffixLine()`（仅 `S.isDaily && S.mods[0]` 时返回「词缀 {名}」）；`v48AffixName/v48AffixDesc` 优先 `V48_MODS[id].n/.d`，缺失走 55 内兜底。
- **`tincan.daily2`**：`v48Daily2Defaults/Load/Save/Trim`（坏档→默认、`parseInt||0`≥0、`last` 非 `^\d{8}$`→''、`map` 只留最近 7 个日期、写失败静默）；`v48Daily2OnCommit(date,score,wave)`（新的一天判定 → `streak.cur/best/last`、ISO 周懒重置 + `week.days/runs/best`、`prev[date]={wave,score}`、`bestWave[date]`、`v47MetaGrant('streak:3/7/14', 10/25/50)`、`weekgoal:<YYYY-Www>` +15、写 `S._v48Ghost`）；`v48Daily2OnReplay(date,score,wave)`（只写 `replay / prev / bestWave`，不碰 streak / week / 徽章 / 每日档）；`v48ReplayBest`、`v48DailyCurve()`（7 项 `{date,best,runs,today}`）。
- **徽章扩展**：连续 3 / 7 / 14 天 → `streak:3/7/14` **+10 / +25 / +50**；本周完成 3 天 → `weekgoal:<YYYY-Www>` **+15**（周幂等）；均在每日结算 `daily:<date>` +5 之外新增；**不新增成就**（`V46_ACH` 仍 11 条）。
- **分享文案**：`v48ShareText()`（今日 / 回放，中英各一套；今日含「词缀 {affix} · 挑战码 {code}」，回放为「TINCAN 每日回放 …」）；`v46ShareText()` 旧模板保持不动；`v48CopyCode()` 复制今日挑战码。
- **结算附加**：`v48OverTagExtra()`（追加 ` · 词缀 {affix} · 挑战码 TINCAN-…` 与有上次时 ` · 上次 {score}（{±N}）`）、`v48OverNewExtra()`（` · 该日最佳到达 第 {W} 波`）、`v48DrawOverReplay(L)`（回放结算：`每日回放 {date} · 本机该日最佳 {best}` + 三按钮「重试本日回放 / 复制成绩 / 返回标题」+ 提示）。
- **每日 tab（成就面板第三 tab）**：`v48DailyTabLayout(L)`（compact 阈值 lh<300）、`v48TabFit`（越界置 `v46PanelOverflow`）、`v48DrawCurve`、`v48DrawDailyTab(L)`、`v48ClickDailyTab(p)`（复制 → toast；输入按钮 → 关面板并 `v48OpenCodeInput()`）；`v33` 的 `v47PanelTabRects` 改 3 等分 `min(96,(pw-52-16)/3)`。
- **挑战码 HTML 输入浮层**：`v48OpenCodeInput / v48CloseCodeInput / v48SubmitCodeInput / v48PositionCodeOverlay / v48CodeDocDown / v48DrawCodeModal`；`#stage` 内绝对定位 `#v48CodeWrap` + `<input id="v48CodeInputEl" maxlength=32 autocomplete=off autocapitalize=characters spellcheck=false>` + 确认 / 取消按钮；`Enter` 提交、`Esc` 关闭、blur 延迟 40ms 且非浮层内 pointerdown 时关闭、点浮层外关闭并吞掉该次点击；失败内联红字且不关浮层不启动；成功 → 关浮层、`v46Panel=null`、`startGame(1,true,{date})`。
- **文案**：`V48D_TXT`（中文原文）+ `EN_V48D`（48 条英文整串）`Object.assign(EN, EN_V48D)`。
- **导出**：`window.__v48 = Object.assign(window.__v48||{}, { codeHash, codeMake, codeParse, dayDiff, dailyAffix, daily2:{load,save,commit,replay,defaults,key}, dailyCurve, shareText, isoWeek, setDate } + 测试便利键 codeChk/affixName/affixDesc/replayBest/openCode/closeCode/submitCode/modal/inputOpen/codeErr/codeModalLayout/dailyTabLayout/texts/alphabet/modsPool/maxAgeDays)`。

### B. 模式公共层与 11 条词缀（`src/js/56-v48-modes.js`，693 行 / 36,406 B；`4e1b588`）

- **状态**：`S.kind ∈ normal|daily|weekly|endless|bossrush`、`S.mods: string[]`、`S.dailyReplay`、`S.brStage/brT/brReward/brDown`、`S.v48Reroll`、`S.endlessClear`、`S.rushRank/rushClear`、`S._v48Cleared/_rushDone`；`07-fx-entities-gear.js` 的 `S` 字面量补默认值；`18-run-start.js` `reset()` 末尾统一清 v48 字段。
- **`V48_MODS`（11 条，固定顺序，`{n:'中文名', d:'中文规则一句话'}`）**：`elite_watch, altar_plus, heavy_shells, light_treads, iron_skin, no_dash, bounty_rush, no_boss_tide, tight_draft, glass_cannon, drop_ops`；`V48M_TXT` + `EN_V48M` 整串中英。
- **词缀公共层**：`v48Mod(id)`、`v48ApplyStartMods()`（`heavy_shells` ×0.78 / ×0.83 / +1；`light_treads` ×1.15 / ×0.60 / 无敌 −0.3s；`iron_skin` `maxhp≤2`、`hp` 回满、`lives+1`；`no_dash` ×1.25 / 无敌 +0.4s；`glass_cannon` `dmg=round(dmg×1.5×10)/10`；空词缀直接 return）、`v48AnnotateSpawnQ(list, baseN)`（`elite_watch`：i=6/12/18/24… → `swift / shield / burst / split` 轮换；不耗 `grnd`；不覆盖已有 affix；跳过 boss）、`v48WaveTypeFor(w)`（`rush` + `drop_ops` → `drop`）、`v48DropSpot()`（`rndi(3,GW-3)`/`rndi(3,GH-4)` 取可站格、离玩家 ≥170px，48 次失败回落 `freeSpot(170,false)`）。
- **词缀接入（host）**：`10-movement-dash.js` `tryDash()` 首行 `no_dash` 返回；`12-player.js` `hurtPlayer` `glass_cannon` 受伤 ×2、`gameOver` 写 best 条件 `S.kind==='normal' && !S.isDaily`；`16-waves.js` `no_boss_tide`（无 BOSS、`n=round(n*1.5)`、`maxN+=4`、仍 3 次选卡）、`checkWave` `iron_skin` +150、`brReward=2`、`brReward===1` 草稿；`17-upgrade-cards.js` `tight_draft`（`S.v48Reroll` 每波最多 2 次，超限 toast「每波最多换 2 次」不改卡不保存）、bossrush 结尾分支；`26-hud.js` 词缀 / 计时 / `v48FmtScore`；`32-v47-events.js` `evtOfferType` `bounty_rush`→`elite`、`evtOnEnterBetween` bossrush return、`evtResolveShrine` `altar_plus` → `runPicks=2`；`33-v47-meta-heat-armory.js` `v47CardCount`（bossrush / tight_draft → 3）、`v47MetaOnBoss`（weekly / bossrush return）、`v47OnBossKilled`（`brDown=1`；weekly 第 10 波 BOSS → `weekly:<wk>` +10；Heat 解锁仅 `S.kind==='normal'`）。
- **模式入口**：标题左下「模式」chip（`v48ModeChipRect()` 基准 `{x:8,y:H-32,w:96,h:24}`，窄屏按第二行按钮左界收窄保证不相交、`v48DrawModeChip()`）；`M` 键（`08-input.js`：标题态且无浮层时开 / 关 `v48Modal='modes'`；面板打开时 `Esc/P` 关闭、`M` 仅 modes↔''；不进 `OPT.keys`）；点击 chip（`34-qa-hooks.js` `clickTitle`）/ 面板点击（`v48ClickModal`）。
- **模式面板**：`v48mModesLayout()`（`v46PanelLayout()` 基础，5 行 `daily/weekly/rush/endless/code`，行高 44 / 间距 8 / `y0=py+70`）、`v48mRowInfo(id)`（副标题与锁定态）、`v48DrawModal()`、`v48ClickModal(p)`；锁定行点击 → toast 条件原文且不启动（`lockWeekly / lockRush / lockEndless`）；关闭按钮 / 点面板外 / `Esc` 关闭；第 5 行 `typeof v48OpenCodeInput==='function'` 防护（缺失 toast「挑战码功能未加载」）。
- **模式名称**：`modeWeekly 周常 / modeEndless 无尽 / modeRush 连战`，`drawV46Panel` 的 mode 列 5 种映射（daily / normal / weekly / endless / rush）；`v46HistPut` 写入 `entry.mode`。

### C. 周常挑战（`56-v48-modes.js`）

- `v48mIsoWeek / v48mWeekMonday / v48mNextWeek`（私有，ISO 周四规则）；`v48WeekSeed(wk) = v48mFnv('TINCAN-WEEKLY|'+wk) || 1`；`v48WeekMods(wk)` 纯函数：`v48mFnv('TINCAN-DAILY2|WEEK|'+wk)` → i / j（11 取 2 不重复），禁配 `iron_skin+glass_cannon`、`no_dash+light_treads`，与上一周最终组合相同则 j 顺移；自锚点 `2026-W01` 逐周累积；105 个 ISO 周（2026-W01…2027-W52）实测长度 2 / 互异 / 无禁配 / 各词缀 ≥8（min 17）/ 相邻周相同 0，扩展 300 周相邻相同 0。
- `v48StartWeekly()` → `v48StartAlt('weekly')`：`OPT.diff=1`（退出恢复）、`S.heat=0`、`S.runSeed=weekSeed`、`S.mods=weekMods`、`grndSeed(weekSeed)`；`S.kind` 先预置让 `reset()` 里的 `clearRunSave()` 守卫（`v48NoRunSave()`）保留普通续玩档；`v48ExitAlt()` 归还 `grndRestore()`、恢复 `OPT.diff`、`S.kind='normal'`（`28-between-refit.js` / `36-pause-settings.js` home 分支调用）。
- **记录**：`v48mWeeklyLoad/Save/Record`，`tincan.weekly.weeks[wk] = {best,runs,lastScore,lastWave,cleared,mods,ts}`，只留最近 8 周；`v48mWeeklyRecentBest()`（近 7 周最佳）。
- **徽章**：`33` `v47OnBossKilled` 在 weekly 且 `wave>=10` → `S._v48Cleared=1; v47MetaGrant('weekly:'+wk, 10, V48M_TXT.weeklyBadge)`（周幂等）；`v47MetaOnBoss` 对 weekly / bossrush return；`v47MetaOnRunOver` 仅 `normal|daily|endless` 调用。
- **结算**：`v48DrawOverAlt()`（复用 `v46OverDailyLayout` 几何）+ `v48OverClick`：`overWeeklyTitle`、`overWeeklyTag`、按钮 `重开本周挑战 / 复制成绩 / 返回标题`、提示 `每周一刷新 · 固定普通难度 · Heat 0`；`v48WeeklyShareText()`；HUD 词缀行 `周常 {wk} · {a} + {b}`。

### D. Boss Rush（`56-v48-modes.js`）

- `BR_WAVES = [10,20,30,40,50]`；`v48StartBossRush()` → `v48StartAlt('bossrush')`：`S.heat=0`、`OPT.diff` 保持、`S.wave=9 → nextWave()` 进第 10 波、`S.lives=1`、`S.brStage=0`、`S.brT=0`、开局草稿（`S.brReward=1; S.mode='cards'; S.runPicks=1; cards=pickCards()`，3 张）。
- `17-upgrade-cards.js` `clickCard`：`brReward===1` 选完 → `mode='play'` return；`brReward===2` 选完 → `brStage>=4 ? v48RushFinish() : { brStage++; P.hp=P.maxhp; S.lives=Math.min(3,lives+1); brReward=0; brDown=0; S.wave=BR_WAVES[brStage]-1; nextWave(); }`。
- `20-main-update.js`：`S.brT += dt`（hitstop 之前、仅 bossrush 且 play 态）；`16-waves.js` `checkWave` → `S.brReward=2`、`S.runPicks=1`；`33` `v47OnBossKilled` → `S.brDown=1`；`32` `evtOnEnterBetween` bossrush 直接 return。
- `v48RushFinish()`（`S._rushDone` 幂等）：`t=round(brT)`；`S.score = min(999999999, score + 1000 + max(0, 1200 − 4t))`；`S.rushRank = v48RushRank(t)`（≤180 S / ≤300 A / ≤450 B / 其余 C）；`S.rushClear=1`；`v48mRushStore(1, rank, t)`；`v47MetaGrant('rush:clear', 20, …)`；`v46HistPut`；`S.mode='over'`；`SFX.clear()`。
- **记录**：`tincan.rush.best[String(OPT.diff|0)] = {score,time,rank,stage,cleared,ts}`；更优 = `cleared` 优先、再 `score`；失败（`v48OnRunOverAlt`）`cleared:0, rank:'—'`。
- **结算**：`v48DrawOverAlt`：通关标题 `ALL CLEAR`、失败 `连战中断`；`overRushTag`（评级 / 用时 / 得分 / 最佳 / 到达 st/5）、按钮 `再来一次 / 返回标题`、提示 `5 关连战 · 计时评级 S/A/B/C`；HUD `mm:ss {brStage+1}/5`（暂停键右侧 8px，避免压血条与左右面板）。

### E. 无尽模式（`56-v48-modes.js`）

- `v48StartEndless()` → `v48StartAlt('endless')`：`S.heat = ASC.unlocked ? clamp(ASC.sel,0,V47_HEATMAX) : 0`；`S.mods=[]`；`S.runSeed` 随机或 `?seed`；`nextWave` 写 `tincan.run`（`kind:'endless'`，**可续玩**），`restoreRun` 保留 `kind / mods / heat`。
- **深潜**：`V48_ENDLESS_WAVE_MAX=200`；`v48EndlessL(w)=clamp(floor((w-1)/10)-4,0,15)`；`v48EndlessHpMul` ×1.06^L、`v48EndlessSpdMul` ×1.01^L、`v48EndlessRateMul` 1−0.01L、`v48EndlessCntAdd` ceil(L/4)；无参版本仅 `S.kind==='endless'` 生效，否则恒等 ×1（普通局逐位不变）。`13-enemies.js` `makeEnemy` 乘 hp（含 BOSS）、spd、rateMul；`16-waves.js` `nextWave` `maxN=min(30,maxN+4)`、`n+=cntAdd`（L>0 时）；`v48FmtScore`（≥1e6 → `1.23M`；≥1e5 → `123.4K`；`26-hud.js` 仅无尽且 ≥100000 用之）。
- **封顶 / 守卫**：`v48EndlessFinish()`（`S.endlessClear=1`、记录、`v46HistPut`、`S.mode='over'`、`clearRunSave()`）；`checkWave` 清场 `S.wave>=200` → finish；`nextWave` 越界（>200）直接 finish return；`jumpTo` 首行 `if(S.kind!=='normal') return false;`；`36` `showJump = !S.isDaily && S.kind==='normal'`；`28` chips 仅 normal。
- **记录**：`tincan.endless.best['d-h'] = {wave,score,kills,ts}`（33 槽 `d 0..2 × h 0..10`，读档正则 `^[0-2]-(10|[0-9])$`，`wave≤200`、`score≤999999999`）；更优 = `wave` 大者、同波 `score`；`S.score` 在 `killEnemy` 与 `update` 硬顶 999,999,999。
- **结算**：`v48DrawOverAlt` 无尽分支：`overEndlessTag` / `overEndlessClearTag`（通关时），标题 `ENDLESS CLEAR`（封顶）；按钮 `重新开始 / 返回标题`；提示 `200 波封顶 · 死亡后不可继续 · 50 波后开启深潜`。
- **`__v48` 导出**：`mods: V48_MODS, modOf: v48Mod, weekSeed, weekMods, weekly, rush, endless, startWeekly, startBossRush, startEndless, endlessMods(w) → {L,hp,cntAdd,spd,rateMul}, devJump(w)`；另有测试便利键 `isoWeek, chipRect, rows, rowInfo, overLayout, rushRank, fmtScore, weeklyShare, exitAlt, overClick, clickModal, applyMods, annotateSpawnQ, waveTypeFor, dropSpot, rushFinish, endlessFinish, state`（`setDate` 由 55 导出）。

### F. 空降波型 `drop`（`06-art-tokens.js` 1 行 + `16-waves.js` / `20-main-update.js`）

- `WAVE_TYPES.drop = { n:'空降', mult:1.05, mix:[0.28,0.60,0.02,0.10] }`（EN：Drop）。
- `v48WaveTypeFor(w)` 仅 `rush` + `drop_ops` → `drop`；`nextWave` `if(wt==='drop') for(const q of spawnQ) q.drop=true;`；`update` spawn 循环 `q.drop ? v48DropSpot() : spawnPoint(q.side, q.far)`；入场环 0.85s（沿用既有入场机制）。**不进标准循环**：无 `drop_ops` 时 `waveTypeFor` 结果不变，标准 / 每日签名不变。

## Changed

- **标题界面**（`34-qa-hooks.js`）：`drawTitle` 末尾调 `v48DrawModeChip()`；`clickTitle` 顶部 `if(v48Modal){ v48ClickModal(p); return; }`，随后 chip 命中 → `v48Modal='modes'`；`52-main-draw.js` title 分支追加 `if(v48Modal) v48DrawModal();`。
- **输入**（`08-input.js`）：`keydown` 首行 `if(v48CodeInputOpen) return;`；`v46Panel` 分支之后新增 `v48Modal` 处理（`Esc/P` 关、`M` 仅 modes↔''、`return`）与标题态 `M` 打开；over 点击新增 `S.dailyReplay` 分支（重试回放 / 复制 / 返回标题）与 alt 模式 `v48OverClick(p)` 分派。
- **存档**（`19-run-save.js`）：`saveRun / clearRunSave` 首行 `if(v48NoRunSave()) return;`（周常 / 连战不碰 `tincan.run`）；存档 S 增 `kind / mods / v48Reroll`；`restoreRun` 键表追加并缺省 `kind:'normal'`、`mods:[]`（仅 `endless` 保留原 kind）。
- **结算 / 面板**（`31-v46-progress.js`）：`v46OnRunOver` 顶部 `weekly|endless|bossrush → v48OnRunOverAlt(); return;`；`v46HistPut` 写 `entry.mode` 并支持 `replay:1`；每日回放分支（不调 `v46DailyCommit` / `daily_done` / `v47MetaOnDaily`）；今日分支追加 `v48Daily2OnCommit`；`v46CopyResult` 改用 `v48ShareText()`；`drawV46Panel` 三 tab（ach / armory / daily）；`v46ExitDaily` 清 `dailyReplay / mods`。
- **每日结算**（`35-gameover.js`）：`drawOver` 在 `if(S.isDaily)` 之前分派 alt 模式、在 `isDaily` 内首行分派 `S.dailyReplay`；今日每日 tag 行追加 `v48OverTagExtra()`，新纪录行追加 `v48OverNewExtra()`。
- **开局**（`18-run-start.js`）：`startGame(wave,daily,opts)` 支持第 3 参 `opts.date`（`/^\d{8}$/` 校验后使用）；设 `dailyDate / dailySeed / kind / dailyReplay / mods`；`clampStats()` 后、`nextWave()` 前调 `v48ApplyStartMods()`；`reset()` 清 v48 字段；`jumpTo` 首行守卫。
- **HUD / 设置**（`26-hud.js`、`36-pause-settings.js`、`28-between-refit.js`）：每日词缀行、周常词缀行、连战计时块、无尽格式化分数；暂停 `showJump` 仅 normal；整备 chips 仅 normal。
- **i18n 命名**：daily 线用私有 `V48D_TXT` / `EN_V48D`，modes 线用 `V48M_TXT` / `EN_V48M`，避免同名 `const` 合并冲突；均 `Object.assign(EN, …)` 并入共享词典（整串查表）。
- **设计稿口径修正（以最终实现为准）**：挑战码 20 字符（非 21）；`v48CodeHash` 对传入串拼 `'TINCAN-DAILY2|'`（挑战码与每日词缀均如此）；`v48WeekMods` 自 `2026-W01` 锚点逐周累积；深潜 `cntAdd=ceil(L/4)`（w=61 → +1、w=120 → +2）；Boss Rush HUD 计时块位于暂停键右侧（`W/2+30`）而非顶部正中。

## Fixed

- **每日结算英文漏中文**：`35-gameover.js` 今日每日的「新纪录」行原本 `V46_TXT.overDailyNew` 未包 `tr()`，拼接 `v48OverNewExtra()` 后缀后 EN 会漏中文；已改为 `cnFit(tr(V46_TXT.overDailyNew) + v48OverNewExtra(), …)`，EN 用例验证无汉字。
- **标题态 `S.kind` 缺省导致设置面板漂移**：`07-fx-entities-gear.js` 的 `S` 字面量补 `kind:'normal', mods:[], dailyReplay:false, brStage:0, brT:0, brReward:0, brDown:0, v48Reroll:null, endlessClear:0, rushRank:'', rushClear:0, _v48Cleared:0, _rushDone:0`，使 `showJump` / chips 等判定在标题态与 v47.2 基线一致（qa_i18n A7b/A8 恢复通过）。
- **`v48RushFinish` 幂等**：加 `S._rushDone`（`reset()` 清零），同一局只结算一次，防重复加分与重复发徽章；重开再通关 `rush:clear` 不叠加。
- **既有小瑕疵清理**：26 / 33 / 35 三个文件末尾多余空行删除（无行为影响）。
- **测试 / 夹具侧（非产品缺陷）**：见下节「测试适配」。

## Compatibility

- **普通 Heat 0 局**：`S.kind==='normal'`、`S.mods=[]` 时全部 v48 钩子短路（`v48Mod` 恒 false、无参深潜 helper 恒等 ×1、`waveTypeFor` 等价）；integration 1.3–1.5 对 v46.0.0 基线逐字节确定性签名通过。
- **旧档**：`tincan.run` 旧档缺 `kind / mods / v48Reroll` → `normal / [] / null`；`tincan.opt` 无新增字段；`tincan.daily / daily.hist / ach / history / meta / asc` 格式未变；`tincan.daily2 / weekly / rush / endless` 不存在即默认，坏档回落默认不崩。
- **v47.2.0 读 v48 存档**：未知键（`tincan.daily2 / weekly / rush / endless`）被忽略不崩；`tincan.daily / daily.hist` 结构未变；新徽章 key（`streak:* / weekgoal:* / weekly:* / rush:clear`）留在 `tincan.meta.granted` 中被旧版忽略、不重复发；`tincan.history` 新 `mode` 值在旧版按普通显示；v48 产生的记录在旧版中不显示但保留在本地。
- **不变项**：成就 11 条（`V46_ACH`）、设置面板 19 行、`OPT.keys` 9 动作、军械库 11 件 295 徽章、每日 Heat 0、Heat 1–10 解锁口径（仅 `S.kind==='normal'` 且非每日、wave≥30 击败第 30 波 BOSS）。
- **PWA**：缓存名由发布方改为 `tincan-v48.0.0`（`CORE` 含 `./index.v48.0.0.html`），旧缓存 `tincan-v47.2.0` activate 时清除。

## 测试适配（只改 QA 副本断言，不为过测改游戏行为）

| harness | 适配内容 |
|---|---|
| `qa_daily` T5 / T6 / T7 | 复制文案改为 v48 新模板（含「词缀 … · 挑战码 TINCAN-…」）；保留旧模板 `__v46.shareText()` 的断言；剪贴板断言比对新模板（成功 / 兜底 / T7 99999 三处） |
| `qa_i18n` A12 | 标题新增「模式」（`V47_TITLE_EXTRA` 加 `'模式'`） |
| `qa_i18n` E1 | tag 行 / 新纪录行改为动态匹配：`Daily Challenge · Today's Best 777 · 7-Day Best 777 · Modifier {affix} · Code TINCAN-…` 与 `New Daily Record · Best this day: Wave N` |
| `access` S5 | 模块数 56 → 59；版本断言 `v47.2.0 → v48.0.0` |
| `elite` H2 | 20261230 的每日词缀为 `iron_skin`（清波 +150）→ 押金后分数 500（原 350）；`bounty.take.score` 与 `jump.score` 同步改 500 |
| `armory2` S1 | 适配候选版本断言 `v48.0.0` |
| `extra` / `pad` / `boss3` / `integration` | 仅路径 / 版本锚点适配，断言未动（integration 64/64 全绿，含 1.3–1.5 逐字节 === 基线） |

- 自测线内新增（仓库外）：`qa_v48_daily2_self` 83/83（daily 独立分支）、`qa_v48_modes_self` 122/122（modes 独立分支）；Lead 侧统一 harness `qa_v48_daily2` **112/112**、`qa_v48_modes` **122/122**；最终 `verify-v48` = qa_daily **89/89** + qa_i18n **132/132** + ci-smoke **13/13** → **ALL PASS**。
