# TINCAN v48.0.0 发布记录

> 发布日期：2026-12-31（Asia/Shanghai，凌晨 02:04–02:20 上线）｜ 类型：内容/留存大版本（每日挑战 2.0 + 周常词缀 + Boss Rush + 无尽 + 模式面板公共层）
> 在线试玩：https://blueskyfpnd.github.io/TINCAN/ · 仓库：https://github.com/BlueSkyFpnd/TINCAN · itch：https://cest.itch.io/tincan · Release：https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v48.0.0
> 授权：用户 2026-12-31 00:42「接下来到早高峰这段时间就完全交给你了，由你来把控并推进我们的项目，确认无误之后发布」。

## 发布物

| 项 | 值 |
|---|---|
| 发布提交 | **`6a5d02e22aa92a034cd677c35b99916dd57a6345`**（`6a5d02e`）`Release TINCAN v48.0.0: Daily Challenge 2.0 (challenge codes, replay, daily affixes, streak), Weekly modifiers, Boss Rush, Endless + 11-affix mode panel`（14 files changed，+18,126/−140） |
| 提交链（main 线性） | `161f628`（v48 D0 编号让位：55-v48-daily2 / 56-v48-modes / 57-v48-themes 占位 + 55-main-loop→58-main-loop）→ `e5aed1e`（daily2 线）→ `4e1b588`（modes 线）→ `00b54ce`（merge daily2）→ `3d0e01b`（merge modes；仅 index.html / snapshot.json 冲突，重建即解）→ `57c5fc1`（bump v48.0.0 + ci-smoke 锚点）→ `6a5d02e`（Release）→ 文档回填提交 `docs: record v48.0.0 release` |
| 基线 | v47.2.0（`34fd126`；入口 989,736 B / `FB69B8D5…D157`） |
| 入口 `index.html` / `index.v48.0.0.html` | **1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`（单文件、离线；`<title>TINCAN · 铁罐 v48.0.0</title>`，`VER='v48.0.0'`；59 个 src 模块，scriptBytes 1,074,732） |
| `dist/TINCAN-v48.0.0.zip`（离线包 / Release 资产） | **1,167,399 字节**，SHA-256 `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`，17 条目，未压缩 3,070,656 B；Release digest `sha256:8d9c3f30a8014268cfb33d1098ea0f59c506b8a5fd13dad51d8ccf2b5be2e98d`（与本地一致） |
| `tincan-html5-v48.0.0.zip`（itch 页内试玩包） | **1,099,796 字节**，SHA-256 `CE0D4991A8962CC4071499A1DB9FF9D9A95B5AC4B610D99E819543433B70DA7E`，11 条目，未压缩 2,933,469 B（根 index.html、index.v48.0.0.html、vendor、manifest、sw、icons、LICENSE、README×2） |
| 包清单 | `v48/v480/publish/dist-manifest.json`、`v48/v480/launch/itch-html5-build/build-manifest.json` |

## 内容（相对 v47.2.0）

1. **每日挑战 2.0**（`55-v48-daily2.js`，723 行）
   - 挑战码 `TINCAN-YYYYMMDD-XXXX`（20 字符；Crockford Base32 4 位校验 = FNV-1a 32bit over `"TINCAN-DAILY2|"+date8` 低 20 bit，每 5 bit 一字符）；`v48CodeHash/Chk/Make/Parse/DayDiff`；6 关防呆（归一化 O→0、I/L→1、去分隔符/前缀、格式、日历、校验、未来、过期 7 天）与对应中英文案（设计稿「21 字符」为笔误，实为 20）。
   - HTML `<input>` 挑战码浮层（`#stage` 内绝对定位，确认/取消/Enter/Esc/焦点与关闭复位；`v48CodeInputOpen` 时 08-input keydown 首行直接 return）；不依赖剪贴板读。
   - 同码同局：今日码 = 今日局（写 `tincan.daily/.hist`、`daily_done`、`daily:<date>`、新 `daily2`）；最近 7 天 = **回放局**（只写 `tincan.daily2.replay/prev/bestWave` + `tincan.history` 条目 `replay:1`，不写 daily/.hist/连续/徽章/成就；回放结算页 `v48DrawOverReplay` 复用 `v46OverDailyLayout` 几何：重试本日回放/复制成绩/返回标题）。
   - 每日词缀 6 条 D 级（`elite_watch / altar_plus / heavy_shells / light_treads / iron_skin / no_dash`）：`v48DailyAffix(date8)=V48_DAILY_MODS[FNV('TINCAN-DAILY2|'+date8+'|affix')%6]`，纯函数零 `grnd`，整局只读；HUD 词缀短名。
   - `tincan.daily2`（唯一新键）：`streak{cur,best,last}`、`week{k,days,runs,best}`（ISO 周，惰性重置）、`prev/bestWave/replay`（≤7 天）、`seen`；连续 3/7/14 天徽章 +10/+25/+50（`streak:3/7/14`），本周 3 天 `weekgoal:<YYYY-Www>` +15（周幂等），`v47MetaGrant` 幂等台账；不新增成就（11 条）。
   - 成就面板第三 tab「每日」（`v47PanelTabRects` 3 等分 ach/armory/daily）：今日挑战码+复制、词缀卡、今日最佳/次数/连续/本周 x/3、7 日柱状曲线 `v48DailyCurve()`（长度 7、末位今日、缺日补 0）、该日回放最佳、输入挑战码…按钮、底部小字；三视口不溢出。
   - `v48ShareText()` 新模板（今日 zh/en、回放 zh 含「词缀 … · 挑战码 …」）；`v46ShareText()` 旧模板保留；结算 tag 行追加词缀与挑战码；轻幽灵「上次 {score}（±N）」「该日最佳到达 第 {W} 波」；战绩 `mode:'daily'`（回放带 `replay:1`）。
   - `__v48` 导出：`codeHash, codeMake, codeParse, dayDiff, dailyAffix, daily2, dailyCurve, shareText, isoWeek, setDate`。
2. **模式公共层 / 11 条词缀**（`56-v48-modes.js`，693 行）
   - `S.kind ∈ normal|daily|weekly|endless|bossrush`、`S.mods`、`S.dailyReplay`、`S.brStage/brT/brReward/brDown`、`S.v48Reroll`；`reset()` 统一清零；`tincan.run` 白名单 `kind/mods/v48Reroll`（旧档缺省 normal/[]/null）；`v48NoRunSave()`（weekly/bossrush 不写续玩档）。
   - `V48_MODS` 11 条（上 6 + `bounty_rush / no_boss_tide / tight_draft / glass_cannon / drop_ops`，中英名与规则整串进 EN）；`v48Mod`、`v48ApplyStartMods`（heavy_shells/light_treads/iron_skin/no_dash/glass_cannon）、`v48AnnotateSpawnQ`（elite_watch：每 6 个常规敌人 1 个带词缀轮换）。
   - 词缀效果：`altar_plus`（32 `evtResolveShrine`：`S.runPicks=v48Mod('altar_plus')?2:1`，daily 线提交）、`no_dash`（10 `tryDash` 首行守卫，daily 线提交）、`iron_skin` 清波 +150（16 `checkWave`）、`bounty_rush`（32 `evtOfferType`）、`no_boss_tide`（16 `nextWave`：无 BOSS，常规 ×1.5、上限 +4、清波仍 3 抽）、`tight_draft`（`v47CardCount` 3、重抽每波上限 2）、`glass_cannon`（12 `hurtPlayer` ×2 + P.dmg ×1.5）、`drop_ops`（`WAVE_TYPES.drop` + `v48WaveTypeFor` + 20 spawn `v48DropSpot()`，只由周常触发、不进标准循环）。
   - 标题左下「模式」chip（`{x:8,y:H-32,w:96,h:24}`，窄屏按 row2 左边界收窄）+ 固定快捷键 `M`（不进 `OPT.keys`）；模式面板 5 行（每日挑战 / 周常挑战 WEEK {ISO} / Boss Rush / 无尽模式 / 输入挑战码…；解锁 `daily_done` / `boss_first` / `wave_20`，未解锁点击只 toast 条件原文；`Esc` 关闭；`v48DrawModal`→`code` 时调 55 的 `v48DrawCodeModal`）。
   - 战绩面板 mode 列 5 种（daily 每日 / normal 普通 / weekly 周常 / endless 无尽 / rush 连战）；`v47MetaOnBoss` / `v47MetaOnRunOver` / Heat 解锁按 `S.kind` gate。
3. **周常**：`v48mIsoWeek` / `v48WeekSeed(wk)=FNV('TINCAN-WEEKLY|'+wk)` / `v48WeekMods(wk)`（11 取 2；禁配 `iron_skin+glass_cannon`、`no_dash+light_treads`；相邻周不同组合）；固定普通 `OPT.diff=1`（退出恢复）+ Heat 0、第 1 波、无跳波/无芯片（`showJump=!S.isDaily&&S.kind==='normal'`；`jumpTo` 非 normal 拒绝；`chips` 仅 normal）；`grndSeed(weekSeed)` 接管与 `v48ExitAlt` 归还；`tincan.weekly.weeks[wk]{best,runs,lastScore,lastWave,cleared,mods,ts}` 留 8 周；周常局 `v47OnBossKilled` 且 `S.wave>=10` → `weekly:<wk>` +10 一次；结算/复制/重开本周；不发 `boss:20/30`、`wave:30/50`、`heat5:*`、不解锁 Heat。
4. **Boss Rush**：`BR_WAVES=[10,20,30,40,50]`；`v48StartBossRush`（`lives=1`、`brStage=0`、`brT=0`、`brReward=1` 开局草稿 3 张）；`clickCard` 收尾分支（`brReward===1` 回 play；`brReward===2` → `brStage>=4` `v48RushFinish()` 否则 `brStage++`、回满血、`lives=min(3,lives+1)`、`S.wave=BR_WAVES[stage]-1`、`nextWave()`）；`checkWave` → `brReward=2` 进 cards；`v47OnBossKilled` 置 `brDown=1`；`update` 顶部 `brT+=dt`（hitstop 前）；事件关闭（`evtOnEnterBetween` 首行 bossrush return）；`v47CardCount` bossrush→3；通关 `S.score += 1000 + max(0,1200-4*round(brT))`；评级 S≤180 / A≤300 / B≤450 / C；`tincan.rush.best[String(OPT.diff|0)]{score,time,rank,stage,cleared,ts}`；`rush:clear` +20 一次；结算 `ALL CLEAR`/「连战中断」+ [再来一次][返回标题]；HUD 顶部计时 `mm:ss {stage+1}/5`；`OPT.diff` 保持当前档、`S.heat=0`；不写 `tincan.run/best/asc.best`。
5. **无尽**：`__v48.startEndless()`（`OPT.diff` + `ASC.sel`→`S.heat`；`?seed` 或随机；写 `tincan.run` 可续玩）；禁跳波/无芯片/结算无「继续」；`v48EndlessL(w)=clamp(floor((w-1)/10)-4,0,15)`；`v48EndlessHpMul=1.06^L`（含 BOSS，上限 1e7）、`v48EndlessCntAdd=ceil(L/4)`（maxN≤30）、`v48EndlessSpdMul=1.01^L`、`v48EndlessRateMul=1-0.01*L`（`13-enemies makeEnemy` 3 处）+ `nextWave` n/maxN；`tincan.endless.best['d-h']{wave,score,kills,ts}` 33 槽（更优 wave 大者、同波 score）；200 波封顶 `v48EndlessFinish()`（`S.endlessClear=1`、`S.mode='over'`）；`v48FmtScore` 仅无尽且 ≥100000；`S.score` clamp 999,999,999；结算 [重新开始][返回标题]；`__v48.devJump(w)/endlessMods(w)`。
6. **兼容/无障碍**：`OPT.keys` 9 动作、设置 19 行、军械库 11 件 295、成就 11 条不变；新文案全部中英整串表（`V48D_TXT/EN_V48D`、`V48M_TXT/EN_V48M`）；无新增全屏 `flashA`/频闪，信息带文字/字形；手柄沿用 v47.2（模式面板/每日 tab 仍鼠标/键盘/触屏；M 为固定键）。
7. **模块**：`src/manifest.json` 59 模块（`55-v48-daily2.js`、`56-v48-modes.js`、`57-v48-themes.js` 占位、`58-main-loop.js`＝原 55 改名）；`tools/ci-smoke.mjs` 锚点 v48.0.0 / 1,076,294 / `5B3E…C9486`；`src/template.html` title、`src/js/00-core.js` VER、`src/manifest.json` version 均 v48.0.0。

## 实施过程（夜间，Asia/Shanghai）

- 00:42 用户授权；00:43–00:55 Lead 读设计稿、建 goal/timeline、D0（`161f628`）、写接口契约 `v48/v480/CONTRACT.md`、切 worktree `wt-daily`（v48/daily2）与 `wt-modes`（v48/modes）、搭回归环境 `v48/v480/{qa-run,qa-merged,eng/verify-v48.mjs}`。
- 00:55 派 4 个子代理：`daily2-line`、`modes-line`（实现）；`qa-daily2`、`qa-modes`（验收脚本）。00:50–01:15 两线交付：`e5aed1e`（55 模块 723 行；qa_daily 89/89、i18n 132/132、integration 64/64、自测 83/83）、`4e1b588`（56 模块 693 行；integration 64/64、extra 26/26、自测 122/122）；QA 脚本 `qa_v48_daily2.mjs`（12 组 112 条）`qa_v48_modes.mjs`（12 组 122 条）交付并预跑（只读 wt 构建：98/112 与 120/122，余为对线依赖）。
- 裁定：无尽深潜以公式为准（w=120→L=7；§6 列表「11」为笔误）；`showJump` 仅 normal；`altar_plus` 归 daily、`no_dash` 归 daily；ISO 周 105 个（2026 有 53 周）。
- 01:15–01:25 合并：daily2 自动合并（`00b54ce`）；modes 仅 `index.html` / `src/snapshot.json` 冲突（重建即解，`3d0e01b`）；bump v48.0.0（`57c5fc1`）。
- 01:25–02:00 回归：复制 `release` 暂存目录需补 `vendor/icons/src/manifest/sw`（否则旧 harness 404）。适配点（均只改 harness 副本）：qa_daily T5/T6/T7 分享文案改 `v48ShareText` 新模板（`v46.shareText()` 旧模板保留断言）；qa_i18n A12 标题新增「模式」、E1 新增 `Modifier … · Code …` 与 `New Daily Record · Best this day: Wave 1`；access S5 模块 56→59、S1 VER 正则 v48；armory2 S1 正则 v48；elite H2 因 20261230 每日词缀 `iron_skin` 清波 +150 → 押金后 500。`qa_v48_modes` 6.7 因奖励草稿随机可翻出「备用坦克」卡（lives 2 或 3）放宽为 `2|3` 后连过两次。
- 02:00–02:04 文档 `docs-v480` 完成；打包；`6a5d02e` 发布提交推送；Actions `52809189547` success、Pages `built@6a5d02e`；线上核验；Release v48.0.0；itch 上传/删除旧包/描述 v6/安装说明/Devlog；页内试玩核验。

## 验证数据（最终候选 1,076,294 B / `5B3E…C9486`）

| 套件 | 结果 |
|---|---|
| `node tools/build.mjs --check` / `node --test tools/build.test.mjs` | PASS / 5/5 |
| `verify-v48`（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13） | **ALL PASS** |
| `qa_v48_daily2`（新） | **112/112** |
| `qa_v48_modes`（新） | **122/122**（r4 一次 6.7 为夹具随机卡问题，修断言后连过 2 次） |
| `qa_v47_integration` | **64/64**（1.3–1.5 普通 Heat0 逐字节 === v46.0.0、4.6、4.9、5.1 成就 11、5.3 军械库 11 件 295） |
| `qa_v471_extra` | 26/26 |
| `test-pad` / `test-access` / `test-boss3` / `test-elite` / `test-armory2` | 98/98 / 47/47 / 94/94 / 58/58 / 99/99 |
| perf 60s live demo（2560×1600，`demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`，RTX 4060 Laptop） | frames 14,203、**avgFps 236.22**、p50 4.2ms、p99 4.3ms、**p99.9 37.4ms**、max 187.5ms、longtasks 4、heap max 29.29MB、wave 6、pageErrors 0（v47.2 基线 236.01 / 37.6 / 166.6 / 0） |
| 无尽 w=120 抽查 15s（`__v48.devJump(120)`，2560×1600） | avgFps 227.08（相对 demo 基线 −3.8%）、p99.9 45.8ms、单帧 max 412.5ms（跳波后批量生成瞬间）、enemies 峰值 21、0 error |
| 线上真机冒烟 `live-check-v48.mjs` | mode=play、wave=1、ver=v48.0.0、lang=en、title「TINCAN v48.0.0」、renderGL=true、sw=true、exceptions=[]、consoleErrors=[]，截图 `v48/v480/shared/live-v48-en.png` 830,625 B |
| 日志 | `v48/v480/logs-r4/`（最终全套）、`logs-r2/`、`logs-r3/`、`logs/`（r0/r1）、`perf/raw/v48.0-release-r1.*` |

## 发布后核验

- **Actions**：run `52809189547`（smoke.yml，`6a5d02e`）completed/success；**Pages** `built@6a5d02e22aa92a034cd677c35b99916dd57a6345`（2026-12-31 02:06 +08）。
- **GitHub Pages 线上**（02:07 前后 curl）：`index.html` 200 / 1,076,294 B / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`；`index.v48.0.0.html` 200 / 同字节同哈希；`index.v47.2.0.html` 200 / 989,736 B；`manifest.json`「TINCAN 铁罐 v48.0.0」；`sw.js` `CACHE='tincan-v48.0.0'`、`CORE` 含 `./index.v48.0.0.html`、无 v47.2.0；`dist/TINCAN-v48.0.0.zip` 200 / 1,167,399 B；`docs/RELEASE_NOTES_v48.0.0.md` 200 / 25,257 B。
- **GitHub Release**：`v48.0.0` Latest，非 draft/非 prerelease，target `6a5d02e22aa92a034cd677c35b99916dd57a6345`；说明 16,027 字符（= RELEASE_NOTES_v48.0.0.md）；资产 `TINCAN-v48.0.0.zip` 1,167,399 B / digest `sha256:8d9c3f30…5be2e98d` 与本地一致；仓库描述更新 v48.0.0。
- **itch**：编辑页 `itch.io/game/edit/5827200` — `tincan-html5-v48.0.0.zip`（Success，browser play 勾选）、`TINCAN-v48.0.0.zip`（Success，Executable W/L/M 勾选）；旧 `tincan-html5-v47.2.0.zip`、`TINCAN-v47.2.0.zip` 已删除；描述 `ITCH_DESCRIPTION_v6.html`（27,912 字符）与安装说明（v48.0.0）已保存；F5 核对持久（新描述/新包名/新安装说明 present，旧包名/旧安装说明/`index.v47.2.0.html` absent）。公开页匿名 curl 200 / 56,138 B：`TINCAN-v48.0.0.zip` / `New in v48.0.0` / `Daily Challenge 2.0` / `Weekly Challenge` / `Boss Rush` / `Endless mode` / `html_embed_widget` / `Run game` 均在，`TINCAN-v47.2.0.zip` 不在。页内点「跑动游戏」加载出标题界面；成就面板三 tab（成就/军械库/每日）→「每日」显示 `DAILY`、`TINCAN-20261231-NX42`、词缀·祭坛加码、7 日曲线（12-25…12-31）、输入挑战码… → 确认 v48.0.0。
- **Devlog**：https://cest.itch.io/tincan/devlog/1940183/tincan-v4800-is-out-daily-challenge-20-weekly-modifiers-boss-rush-and-endless-mode （General Update，封面 cover-1200x630.png，Published，Comments 开，无 sticky）；公开页 200 / 30,279 B，标题正确。
- **文档回填**：`docs/ITCH_PAGE.md` §20、本记录由 `b414f24`（`docs: record v48.0.0 release (release record + itch record)`，2 files changed，+111/−35）提交推送 → Actions run `52811104157` **success**、Pages `built@b414f24`；线上 `index.html` 二次核对（2026-12-31 02:17）→ 200 / 1,076,294 B / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`（未变）；本记录线上 200（17,108 B）。随后补记提交 `docs: note v48.0.0 docs-backfill verification in release record`（仅改本记录）推送后同样核验线上入口未变。

## 已知限制（详见 `docs/KNOWN_LIMITATIONS_v48.0.0.md`）

挑战码只编码日期（20-bit 校验，不是防作弊）；无周榜/无联网；v48 起每日带词缀（同日成绩与 v47.x 不再逐位相同）；回放局不写每日记录/连续/徽章/成就；周常与 Boss Rush 不发 `boss:20/30`、`wave:30/50`、`heat5:*`、不解锁 Heat，`no_boss_tide` 周无 BOSS 自然拿不到首通徽章与 BOSS 成就；无尽可用续玩（沿用标准口径，不存 grid）；`tight_draft` 重抽限次不约束事件额外抽卡；手柄不能操作模式面板/每日 tab（沿用 v47.2），`M` 固定不进重绑定；主题 6 霜港未做（v49）；多标签页读改写后写覆盖（既有）。

## 回退

见 `docs/ROLLBACK_v48.0.0.md`：线上回退把 `index.html` 换回 `index.v47.2.0.html`（989,736 B / `FB69B8D5…D157`，仍在线 200），或从 Release v47.2.0 取 `TINCAN-v47.2.0.zip`；itch 旧包已删，可从 GitHub Release/Pages 取得旧入口。新键 `tincan.daily2/weekly/rush/endless` 被 v47.2.0 忽略但保留；`tincan.daily/.hist` 结构未变；回退后 v48 新徽章 key 在 `granted` 中被忽略不重复发。
