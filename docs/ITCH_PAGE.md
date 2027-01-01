# TINCAN — itch.io 页面文案包（v46 发布用）

> **已上线（2026-12-30）**：https://cest.itch.io/tincan （免费下载 TINCAN-v46.1.0.zip；最终素材与文案见 v46.1/itch_assets/ITCH_PAGE_FINAL.md）。

> 使用说明（内部）：本文件是 **itch.io 草稿文案**，不是已发布页面。英文为主，末尾附中文速览。
> 现状（v46.0.0 已发布，2026-12-30）：英文化、每日挑战、成就、战绩、性能修复均已上线（GitHub Release v46.0.0 / Pages / `dist/TINCAN-v46.0.0.zip`）；`[PENDING]` 仅剩 itch.io 账号上传、页面 URL、封面与 GIF 制作等需用户本人完成的事项。
> 所有事实基于 v44.1.0 公开仓库文档与 v46.0.0 候选代码核对（`README.md`、`docs/GAMEPLAY_zh.md`、`docs/RELEASE_NOTES_v44.1.0.md`、`v46/release/index.html`）；不包含任何评价、销量、媒体引用或未验证数据。

---

## 1. Title / Tagline

- **Title**: `TINCAN`
- **Subtitle (optional)**: `铁罐` · Top-down tank roguelite
- **Tagline (short, 1 line)**: `Refit. Roll out. Survive the next wave.`
- **Tagline (alt)**: `One hull. Five battlefields. No finish line.`

---

## 2. Short description (itch "Short description" / social meta)

> A single-file, offline-friendly top-down tank roguelite. Build your hull in the Workshop, clear rotating waves, draft upgrade cards, and break the Fortress BOSS every tenth wave.

（≈ 170 chars；可作为 itch 项目页的项目简介。）

---

## 3. Long description (main page body — English)

**TINCAN is a top-down tank roguelite about one hull, a workshop bench, and the next wave.**

There is no story mode and no finish line. You pick a starting wave, roll out in a tank you assembled yourself, clear the wave, choose one of five upgrade cards, refit, and go again. Every fifth wave the battlefield changes. Every tenth wave, a Fortress BOSS rolls in. Survive as long as you can and leave a score worth beating.

It runs as a single HTML file: no install, no account, no launcher. WebGL 3D (Three.js) is used by default, with an automatic Canvas2D fallback. Serve it over HTTP(S) and it becomes an installable offline PWA.

### The loop

1. **Pick a starting wave** on the title screen (`« ‹ › »`). If a run is saved, a `Resume · Wave N` button appears.
2. **Fight.** Move, aim, fire; clear every enemy in the wave. Dash gives a brief window of invulnerability — and lets you pass through bullets.
3. **Draft an upgrade card** — one of five, every cleared wave. Reroll as often as you like for free. Pin the cards you want.
4. **Refit** on the between-wave screen: check your stats, then hit `Next Wave`. Jump ahead using the wave chips if you want a different starting point.
5. **Every 10th wave is a Fortress wave.** Break the BOSS, then draft three upgrade cards in a row. The next wave is waiting.

On the title screen you can also jump into the **Daily Challenge** (fixed Normal difficulty, one seeded run per day) and open **Achievements** and **Records** — or switch the interface between **中文 and English** in Settings → Language.

### New in v46

**Two languages, one switch**
The whole interface — title, Workshop, tutorial, cards, BOSS banners, results, Daily Challenge, Achievements, Records — is available in **Simplified Chinese and English**. Settings → **Language** toggles 中文 ⇄ English instantly and remembers the choice; Chinese stays the default. For testing or direct links, `?lang=en` or `?lang=zh` overrides the language for that page load.

**Daily Challenge**
A separate run every day: always Wave 1, fixed **Normal** difficulty, seeded by the local date so the same day gives the same battlefield. The game tracks **Today's Best**, runs and last score locally (no leaderboard, no account). A daily run never touches your normal resume save or your all-time best. When you fall, the result screen shows Today's Best, a **New Daily Record** badge if you beat it, and **Restart Today's Challenge / Back to Title**. The daily record resets when your local date changes.

**Achievements (9)**
Unlock badges as you play; each unlock shows a small toast in the top-left and is kept permanently in this browser.
*First Victory* — clear a full wave for the first time · *Iron Wall Recruit* — reach Wave 5 without using a revive · *Ten-Wave Veteran* — reach Wave 10 · *Fortress Breaker* — defeat a BOSS for the first time · *Century Slayer* — defeat 100 enemies in total · *Full Firepower* — score 5000 in a single run · *Refit Master* — collect 5 upgrade cards in a single run · *Daily Routine* — complete a Daily Challenge · *Twenty-Wave Ace* — reach Wave 20.

**Records (Battle Log)**
The title-screen Records panel lists your last **10** completed runs (normal and daily) with date, mode, wave, score, kills and difficulty.

### What's in the game

**Five battlefields, one rotation**
Every five waves the theatre changes: **Wilds → Forge → Mire → Ruins → Sandstone**, then back to Wilds. Each theme has its own palette, atmosphere, terrain layout and hazards. Water slows regular tracks; hover tracks don't care.

**Five wave archetypes — plus the Fortress**
Normal, **Rush**, **Siege**, **Sniper**, and **Heavy** waves rotate in a five-wave cycle, changing enemy mix and how they enter the field (one-sided rushes, corner spawns, long-range snipers, armoured pushes). Every tenth wave a **Fortress BOSS** joins the field.

**Fortress BOSS, two phases**
The Fortress BOSS charges before every volley — red charge lines and ground telegraphs give you time to move. When its core drops below the difficulty's threshold, it pauses for a **Core Overload**, then alternates ring barrages with fan volleys while its side turrets keep firing independently.
Core Overload threshold: **Easy 40% / Normal 50% / Hard 60%** HP.

**Upgrade cards: five at a time, pick one**
- **18 upgrade lines**, each stackable up to **Lv 13** — extra projectiles, fire rate, bullet speed, damage, crits, pierce, bounces, ricochet, muzzle blast, tighter spread, speed, max HP, phase shield, field repair, scavenging, spare tanks, shockwave, slowing rounds.
- **Reroll ("Reroll")** the five cards for free, as many times as you like — it doesn't use up your pick.
- **Lock (pin)** up to **5** cards with the small square in a card's top-right corner. Locked cards are guaranteed to appear in your future drafts until you unpin them or they reach max level.
- When the pool can't fill five slots, filler cards appear: **Loot** (+150 score) and **Repair Kit** (restore HP to full).
- After a Fortress BOSS wave you draft **three times** in a row.

**The Workshop: eight slots, your tank**
Before a run (and between runs), open the **Workshop** and build your tank from 8 slots — **Hull, Turret, Ammo, Armor, Tracks, Engine, Gadget, Decal**. Slots include stock/no-part choices; there are **69 options** in total plus **10 paint colours** for the colour-capable slots. Every part changes real stats: HP, move speed, fire rate, projectile patterns, water handling, ramming, side guns, drones, shields, radar, wing revives and more. The live preview shows exactly what will roll out.

**Revives & continuing**
You start with **3 spare tanks** (revives). Parts and upgrades such as *Wings of Freedom* can add more. When HP hits zero with a spare tank left, you revive in place at full HP with a brief invulnerability window. Run out and the run ends — the game-over screen offers:
- **Resume Wave N** — resets the current wave, restores HP, keeps your upgrades and score, and grants 2 revives.
- **Back to Title**.
The pause menu's **Restart Wave** resets the current wave's enemies and refills your HP while keeping your revives and upgrades.

**Three difficulties, three performance tiers**
- **Easy / Normal / Hard** change enemy count, speed, fire rate, HP, bullet speed, how early affixed enemies appear, charge timings, and the BOSS's Core Overload threshold.
- **Low / Medium / High** performance tiers scale effects, lighting, shadows and post-processing. 3D rendering (WebGL) can be toggled at any time and the game remembers your choice. If WebGL is unavailable, it falls back to **Canvas2D 2D** automatically — full gameplay and hit logic, simpler visuals.

**Autosave & resume**
Progress is saved in your browser (`localStorage`, key `tincan.run`) at the start of each wave, when you draft or finish drafting, when you enter the refit screen, and roughly every two seconds during a fight. Close the tab and come back: the title screen will offer **Resume · Wave N**, restoring the wave, draft and refit state you left. Starting a new run or getting a game over clears the run save. Old-version saves are read automatically.

**Play it your way**
- Desktop: keyboard + mouse.
- Touch: landscape mode, dual-zone controls, two-finger camera gestures.
- Settings: SFX/music volume, screen shake, scanline filter, joystick visibility, aim assist, UI scale, camera zoom, camera tilt/rotation, tint (cool↔warm), theme colour strength, performance tier, 3D toggle, difficulty.
- Pause menu: resume, restart wave, back to menu, and a **wave jump** (1–99) for practice.

**Offline & single-file**
Download the ZIP, extract it, double-click the HTML: it plays from `file://` with no server and no network. For offline installation as a PWA, serve the folder over HTTP(S) (GitHub Pages or a local static server), open it once so the service worker can cache the app shell, then install it from the browser menu.

**All procedural, no asset packs**
Terrain, sprites, lighting, tanks, boss, UI and audio are generated at runtime: geometries and procedural textures on WebGL, pre-baked canvas sprites on 2D; sound effects and the adaptive music are synthesised with WebAudio. The only vendored library is Three.js (r147).

---

## 4. Controls (itch "Controls" / page section)

| Action | Keyboard + mouse | Touch (landscape) |
|---|---|---|
| Move | `W A S D` or arrow keys | Drag on the left half |
| Aim / fire | Mouse aim, hold **left button** | Hold and drag on the right half |
| Dash (brief invulnerability, passes through bullets) | `Shift` or **right mouse button** (≈1.15s cooldown) | Double-tap the left half |
| Toggle view (top-down ↔ isometric) | `V` | On-screen Top-Down / Isometric button on the title screen; view toggle available in-game via camera controls |
| Pause / Settings | `P` or `Esc` (or the pause button at the top of the HUD) | Pause button at the top of the HUD |
| Scanline filter | `C` | Settings |
| Fullscreen | `F` | — (use browser/PWA fullscreen) |
| Camera | — | Two fingers in the upper gesture zone: twist = rotate, drag up/down = tilt, pinch = zoom; HUD `−/+` zoom |
| Start / confirm on title | `Space` / `Enter` | On-screen buttons |

*Technical details for the picky*: dash has a 0.18s duration and a 1.15s cooldown; the internal logic resolution is 960×540 with 30px tiles.

---

## 5. Features (compact bullet list for itch sidebar / highlights)

- Single-player, endless **top-down tank roguelite** in one HTML file
- **5 themes** on a 5-wave rotation: Wilds, Forge, Mire, Ruins, Sandstone
- **5 wave archetypes**: Normal, Rush, Siege, Sniper, Heavy
- **Fortress BOSS every 10 waves**, with a **two-phase Core Overload** fight (40% / 50% / 60% by difficulty)
- **3 difficulties**: Easy, Normal, Hard
- **Simplified Chinese + English UI**, switchable live in Settings → Language (v46; default Chinese)
- **Daily Challenge**: fixed Normal, Wave 1, date-seeded, local Today's Best (v46)
- **9 achievements** with unlock toasts and a title-screen panel (v46)
- **Records (Battle Log)**: last 10 runs, normal and daily (v46)
- **5-card draft, pick 1**; free unlimited **Reroll**; **lock up to 5** cards to force them into future drafts; 18 upgrade lines up to Lv 13
- **8-slot Workshop**: Hull, Turret, Ammo, Armor, Tracks, Engine, Gadget, Decal — 69 options, 10 paint colours, live preview
- **Spare tanks** (revives), continue-wave option, practice wave jump
- **Autosave & resume** in the browser (`localStorage`), old saves compatible
- **PWA offline** install when served over HTTP(S); plays directly from `file://`
- **WebGL 3D (Three.js)** by default, automatic **Canvas2D fallback**, 3 performance tiers
- **Keyboard + mouse** and **touch (landscape)**
- Fully procedural art & synthesised audio; **no runtime network, accounts or telemetry**
- **Free and open source (MIT)** — full source on GitHub

---

## 6. Technical notes

- **Format**: single self-contained HTML entry (`index.html`; v44.1.0 was `index.v44.1.0.html`). v46.0.0: **831,718 bytes**, SHA-256 `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2` (English dictionary inlined; no extra asset). The ZIP also carries `vendor/three.min.js` (Three.js r147, MIT), `manifest.json`, `sw.js`, icons and docs.
- **Rendering**: WebGL 3D via vendored Three.js r147 with procedural geometry, canvas textures, HDR/bloom/water reflection/FXAA post stack (tier-dependent); Canvas2D fallback shares the full gameplay and hit logic. `?gl=0` forces 2D, `?gl=1` forces 3D.
- **Audio**: WebAudio synthesis only (SFX + procedural music); no audio files.
- **Saves**: browser `localStorage` only — `tincan.opt` (settings/workshop loadout), `tincan.run` (normal resume save), `tincan.pins` (locked cards), `tincan.best` (best score), `tincan.lang` (language; default Chinese), `tincan.daily` (today's Daily Challenge best/runs/last score), `tincan.ach` (achievements + lifetime kills), `tincan.history` (last 10 runs). Daily runs do not touch `tincan.run` / `tincan.best`. Data is per browser and per origin (`http://127.0.0.1:port` and `file://` do not share data). No cloud sync.
- **PWA**: service worker caches the app shell after the first HTTP(S) visit; installable from the browser menu. `file://` play does not register the service worker (no PWA install), but the game is fully playable.
- **URL parameters**: `?lang=en|zh` forces the UI language for that page load (does not overwrite the saved preference), `?auto=1&wave=N` start immediately, `?gl=0/1`, `?tut=1` replay tutorial, `?seed=N` fixed RNG stream, `?art=forge|gilded|steel` switch visual art direction, `?perf=N` frame-time probe.
- **Browsers**: developed and QA'd primarily in Chromium-based browsers; Canvas2D fallback covers WebGL-less environments. Other modern desktop/mobile browsers are expected to work but have not been exhaustively tested.
- **Code & license**: MIT (© 2026 BlueSkyFpnd). Three.js: MIT (© 2010–2022 three.js authors, `vendor/THREE-LICENSE.txt`).

---

## 7. Run length, difficulty & accessibility

- **Length**: no fixed endpoint. Waves are short, the loop is bite-sized, and autosave means you can stop after any wave. The first Fortress BOSS arrives at wave 10; the themes rotate every 5 waves; the score is yours to chase.
- **Daily Challenge**: a separate local daily run (fixed Normal, Wave 1, date-seeded); Today's Best resets at local midnight; no leaderboard or accounts. Daily runs never overwrite the normal resume save or all-time best.
- **Difficulty**: Easy / Normal / Hard, switchable in Settings at any time (the choice applies to the current run's rules from then on). Shared rules: dash is always 0.18s / 1.15s cooldown; Core Overload thresholds are 40% / 50% / 60%. Hard adds affixed enemies earlier (wave 6 vs 9 on Easy, 7 on Normal).
- **Accessibility & comfort**: UI scale, aim assist, screen-shake toggle, scanline toggle, tint/theme-colour strength, camera tilt/rotation/zoom, joystick visibility, separate SFX/music volume, 3D toggle and performance tiers. No text-to-speech, no remappable keys beyond the listed controls, no colour-blind modes — if you need those, they are not in v44.1.0.
- **Content**: stylised tank combat with small geometric enemies and explosions; no blood or gore.

---

## 8. Changelog (as shown on itch)

**v44.1.0 — 2026-12-20 (previous build)**
- Built on the stable v44.0.1 3D base (Fortress BOSS, landmarks and onboarding).
- Four visual FX passes: a short warm muzzle-flash core for the player's gun; brief heavy/BOSS damage smoke driven only by real HP loss; a cool grey-blue dash dust trail for fast enemies; low-contrast warm tread marks left by the player's tank on passable ground.
- No gameplay-rule changes in this update.

**v44.0.1** — stable 3D base, Fortress BOSS, landmarks and onboarding. `[可补充：以仓库 RELEASE_NOTES 为准]`

**v46.0.0 — 2026-12-30 (current build)**
- **English + Simplified Chinese interface**, switchable instantly in Settings → Language and remembered between visits (Chinese remains the default). Every screen was localised, including tutorial/coach overlays, cards, Workshop, BOSS banners, results, hints, toasts and the new v46 panels.
- **Daily Challenge**: fixed Normal difficulty, starts at Wave 1, seeded by the local date; tracks Today's Best/runs/last score locally; separate result screen with Restart Today's Challenge / Back to Title; never touches normal resume save or best score.
- **Achievements**: 9 badges with unlock toasts and a title-screen panel.
- **Records (Battle Log)**: last 10 runs (normal & daily) with date, mode, wave, score, kills, difficulty.
- **Performance fix**: breaking bricks no longer triggers a full floor rebake + O(n²) decoration rebuild in the combat frame — 60 s live p99.9 141.7–237.5 ms → 41.7 ms, avgFps 183.6–206.8 → 228.4 (between-wave theme rebuilds of ≈260–383 ms remain).
- Layout accommodations for the longer English text (Workshop description area, tutorial footer, small-screen BEST label, settings row height, toast/hint stacking) — no gameplay or balance changes in the localisation pass.

---

## 9. Credits

- **TINCAN Team** — design, programming, art direction, procedural art and synthesised audio. GitHub: [BlueSkyFpnd](https://github.com/BlueSkyFpnd)
- **License**: MIT © 2026 BlueSkyFpnd. Free to use, copy, modify, merge, publish, distribute, sublicense and/or sell, provided the copyright and permission notice are kept.
- **Three.js** r147 — MIT © 2010–2022 three.js authors (see `vendor/THREE-LICENSE.txt`).
- No third-party art, audio or font assets.

---

## 10. Links

| Purpose | URL |
|---|---|
| Play in browser (GitHub Pages) | https://blueskyfpnd.github.io/TINCAN/ |
| Source code (GitHub) | https://github.com/BlueSkyFpnd/TINCAN |
| GitHub release package (v46.0.0) | https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v46.0.0 或仓库 `dist/TINCAN-v46.0.0.zip` |
| itch.io page | https://cest.itch.io/tincan |
| Download from itch | https://cest.itch.io/tincan （页面内「下载」按钮获取 TINCAN-v46.1.0.zip） |

> 注意：GitHub Pages 已部署 v46.1.0（在线试玩中/英双语）；itch 页面已上线 https://cest.itch.io/tincan （2026-12-30，免费下载 TINCAN-v46.1.0.zip）。

---

## 11. FAQ

**Q: Is TINCAN free?**
A: Yes. The game is free and the full source is open under the MIT license. The itch download is the same build as the public repository.

**Q: What platforms does it run on?**
A: Any modern browser on desktop or mobile. It is a single HTML file; desktop keyboard + mouse is the primary way to play, and touch screens are supported in landscape. On itch you can download the ZIP and open the HTML directly, or play in the browser via GitHub Pages.

**Q: Does it work offline?**
A: Yes. Extract the ZIP and open the HTML from disk — it runs entirely offline. For an installable PWA with offline caching, serve the folder over HTTP(S) or localhost, open it once, and install it from the browser menu.

**Q: Does the game collect data or need an account?**
A: No accounts, no ads, no analytics, no network calls at runtime. Settings, saves, locked cards and best score live only in your browser's `localStorage`. Clearing site data or switching browser/device loses them; there is no cloud sync.

**Q: I closed the tab mid-run — did I lose my run?**
A: Not usually. TINCAN autosaves to `tincan.run` at wave start, on card drafts, in the refit screen, and about every two seconds in combat. Reopen the game and choose `Resume · Wave N` on the title screen. Starting a new run or getting a game over clears the run save.

**Q: How long is a run? Is there an ending?**
A: There is no ending. The game is endless: keep clearing waves and improving your best score. The first Fortress BOSS appears at wave 10, and themes rotate every five waves.

**Q: Is the interface in English?**
A: Yes — from v46.0.0 the interface is available in **Simplified Chinese and English**. Switch in **Settings → Language** (instant, remembered); Chinese is the default. You can also force a language for one page load with `?lang=en` or `?lang=zh`.

**Q: What is the Daily Challenge?**
A: A separate run for each day: always Wave 1, fixed Normal difficulty, seeded by your local date. It keeps a local Today's Best (plus runs and last score) that resets when the date changes; there is no leaderboard. Daily runs do not overwrite your normal resume save or all-time best. On the daily game-over screen you can Restart Today's Challenge or go Back to Title.

**Q: What are Achievements and Records?**
A: Achievements are 9 local badges (first wave cleared, reaching waves 5/10/20, first BOSS kill, 100 total kills, 5000 score in a run, 5 cards in a run, first Daily Challenge). Unlocks show a toast and are listed in the Achievements panel on the title screen. Records (the BATTLE LOG panel) lists your last 10 finished runs — normal or daily — with date, mode, wave, score, kills and difficulty. Everything is stored in your browser only.

**Q: What is the difference between the Workshop and upgrade cards?**
A: The Workshop is your permanent-for-the-run loadout: 8 slots (Hull, Turret, Ammo, Armor, Tracks, Engine, Gadget, Decal) chosen before a run, with 69 options and 10 colours. Upgrade cards are drafted during a run (one of five per wave) and stack up to Lv 13.

**Q: Why does it fall back to 2D?**
A: The default renderer is WebGL 3D via Three.js. If WebGL is unavailable, TINCAN automatically uses the Canvas2D renderer, which keeps all gameplay and hit logic. You can also force 2D with `?gl=0` or toggle 3D in Settings.

**Q: I found a bug / have feedback.**
A: Open an issue on the GitHub repository (https://github.com/BlueSkyFpnd/TINCAN/issues). Please include your browser, OS and, if possible, the wave number and whether 3D or 2D was active.

**Q: How was it made? Is the source available?**
A: TINCAN is built as one HTML file with hand-written JavaScript, procedural canvas textures, Three.js for 3D, and WebAudio-synthesised sound. The full source (index, manifest, service worker, vendor Three.js, docs, QA tooling) is in the GitHub repository under MIT.

---

## 12. Social / short copy

**A. X / Bluesky (≈ 240 chars)**
> TINCAN is out: a top-down tank roguelite in a single HTML file. Build your hull in the Workshop, draft upgrade cards, and break a two-phase Fortress BOSS every 10 waves. 5 themes, 3 difficulties, now in English + 中文 with a Daily Challenge, achievements and run records. Offline PWA. Free & MIT. Play: https://blueskyfpnd.github.io/TINCAN/

**B. Reddit / community post (r/roguelites, r/WebGames, etc.)**
> **TINCAN – a free, open-source top-down tank roguelite that runs from one HTML file**
> I play a lot of twin-stick roguelites, so I built one around a simple hook: one tank, an 8-slot Workshop, and a run that never ends. Clear a wave → pick 1 of 5 upgrade cards (free rerolls, lock up to 5) → refit → next wave. Every 5 waves the theme rotates (Wilds, Forge, Mire, Ruins, Sandstone), and every 10th wave a Fortress BOSS drops in with a two-phase Core Overload fight.
> It's free and MIT-licensed, runs offline from a single HTML file (3D WebGL by default, 2D Canvas fallback), works on desktop with mouse+keyboard and on touch in landscape, and installs as a PWA when served over HTTP(S).
> Play in the browser: https://blueskyfpnd.github.io/TINCAN/ · Source: https://github.com/BlueSkyFpnd/TINCAN
> Feedback welcome — especially balance notes from wave 10 onward.

**C. itch announcement / devlog one-liner**
> TINCAN is live: a single-file tank roguelite with 8-slot tank building, 5-card drafts, five rotating battlefields, and a two-phase Fortress BOSS every tenth wave — now in English and 中文, with a Daily Challenge, 9 achievements and run records. Free, MIT, offline-ready.

**D. 中文一条（微博/群聊）**
> TINCAN《铁罐》是一个单文件 HTML 的俯视坦克 Roguelite：8 槽改装车间、五选一升级卡（可锁定/免费换一批）、5 个主题轮换、每 10 波要塞 BOSS 二阶段；v46 起支持简体中文/英文即时切换、每日挑战（固定普通难度、当日种子、本地今日最佳）、9 个成就与最近 10 局战绩；3D WebGL + 2D 回退，离线可玩，免费 MIT。在线试玩：https://blueskyfpnd.github.io/TINCAN/

---

## 13. Suggested itch tags / fields

- **Tags（建议挑 10–15 个）**: `Roguelite`, `Twin Stick Shooter`, `Top-down Shooter`, `Bullet Hell`, `Tank`, `Arcade`, `Score Attack`, `Procedural Generation`, `Singleplayer`, `3D`, `2D`, `WebGL`, `HTML5`, `Open Source`, `Offline`, `Short Sessions`, `Free`（如 itch 标签库有 `Achievements` / `Daily Challenge` 可加）
- **Genre**: Action / Roguelite (itch "Action" + "Shooter" clusters)
- **Made with**: HTML5, JavaScript, Three.js, WebAudio, Canvas
- **Input**: Keyboard + Mouse, Touch (landscape)
- **Average session**: a few minutes to a long run; wave-based, autosaves every wave
- **Languages**: English, Simplified Chinese（默认中文；`?lang=en|zh` 仅覆盖单次加载）
- **Price**: Free（MIT；若 Lead 想开 "pay what you want" 小费，可选但不影响下载；本包默认写 Free）
- **Mobile friendly**: Yes（landscape touch controls）
- **Accessibility notes**: 见 §7（可粘贴到 itch "Accessibility" 栏）

---

## 14. Required assets（素材清单，发布前准备）

| 素材 | itch 规格建议 | 内容建议 | 状态 |
|---|---|---|---|
| Cover image | **630 × 500** px（itch 封面标准尺寸；同图可做 1200×630 社交卡） | 主视觉：TINCAN 标题字 + 玩家坦克（琥珀）+ 要塞 BOSS 或弹幕剪影；深色钢灰底 + 余烬橙点光；避免小字 | `[PENDING — 需用真实游戏截图/渲染制作]` |
| Screenshots | 3–5 张，1280×720 或 1920×1080（16:9 PNG） | ① 标题界面（TINCAN 大标题 + 坦克）；② 升级卡五选一（含锁定方块与换一批）；③ 改装车间（8 页签 + 成品预览）；④ 要塞 BOSS 战（红色蓄力预警 / 核心过载横幅）；⑤ 整备界面或主题差异（熔炉/泥沼） | 英文版候选已就绪：仓库 `docs/screenshots/`（title-en / cards-en / garage-en / boss-en / settings-en / achievements-en / records-en / daily-over-en 等）；按 itch 要求裁剪尺寸后上传 |
| GIF | 单张 ≤ 5 MB（itch 上限 5MB 动图；建议 640–960 宽，8–12 秒，循环） | ① 清波 + 选卡（含换一批）8s；② 冲刺穿弹幕 + 坦克压轨痕迹 6s；③ 要塞 BOSS 二阶段环形弹幕 8s | `[PENDING — 用英文版录制]` |
| Icon / capsule | 512×512 图标（已有 `icons/icon-512.png` 可复用）；itch 可选 cover 变体 | 品牌统一 | 已有 192/512 图标可复用 |
| Upload package | ZIP（v46 最终入口 `index.html` + `vendor/` + `manifest.json` + `sw.js` + `icons/` + `LICENSE` + `README.md` + `docs/`） | 已组装：`dist/TINCAN-v46.0.0.zip`；入口 831,718 B，SHA-256 `F09DF158ECE168BA79AE896AAB99E2566DB84002FEF0851D300F030680428BD2`；ZIP 的 SHA-256 见 GitHub Release v46.0.0 / `docs/project/RELEASE_RECORD_v46.0.0.md` | 已完成（可直接上传） |

> 截图/GIF 必须来自实际游戏画面（不要合成假 UI、不要放未实现功能）；英文版截图在阶段二 QA 通过后截取。

---

## 15. Publishing checklist（itch.io）

- [ ] **itch.io 账号需要用户本人登录**（本线/代理不代为登录、不创建账号；账号、邮箱验证、二步验证由用户完成）。
- [x] v46.0.0 已发布（GitHub Release + Pages + `dist/TINCAN-v46.0.0.zip`）；本文件中剩余 `[PENDING]` 仅为 itch 账号/页面 URL/下载链接/封面与 GIF 等需用户本人处理的事项。
- [ ] 创建新项目：Kind of project = **Downloadable**（可加"HTML playable"嵌入，见下）；Title `TINCAN`；分类 Action / Roguelite（或 Shooter）；Price **Free**（或按 Lead 决策）。
- [ ] 粘贴 §2 短简介、§3 详细描述、§4 Controls、§5 Features、§8 Changelog、§9 Credits、§11 FAQ 到对应字段；Tags 用 §13。
- [ ] 上传 cover（630×500）、3–5 张截图、1–3 个 GIF、上传 v46 ZIP（填版本号与平台：Windows/macOS/Linux/Web 皆可，因为是 HTML）。
- [ ] 上传包内包含 `LICENSE` 与第三方许可（`vendor/THREE-LICENSE.txt`）；在页面注明 MIT 与源码链接。
- [ ] 若启用 **itch HTML5 embed**：需上传一个含 `index.html`（v46 入口）与 `vendor/`、`manifest.json`、`sw.js`、`icons/` 的 ZIP 到 HTML 项目；itch 的嵌入 iframe 行为与 PWA 注册可能受限——**上线前实测**；否则以"下载 ZIP + GitHub Pages 在线试玩"为主。
- [ ] 页面语言标注：Languages = English, Simplified Chinese（v46 上线后）；若 v46 未上线则写 Simplified Chinese 并在 FAQ 说明英文版计划。
- [ ] 预览页面（桌面 & 移动宽度），确认 FAQ/Controls 表格显示正常、无死链。
- [ ] 发布后把 itch URL 填回 §10、`REPORT.md` 与仓库 README（由发布负责人）。
- [ ] 不改 `github-publish` 历史；不打 git tag/push（本线）。

---

## 16. 中文速览（内部/可选附注）

**TINCAN《铁罐》** 是一个单文件 HTML 的俯视坦克 Roguelite。没有固定终点：选起点波 → 清波 → 五选一升级卡（免费换一批、最多锁定 5 张）→ 整备 → 下一波；每 5 波轮换主题（荒野/熔炉/泥沼/废墟/砂岩），每 10 波迎战二阶段「核心过载」的要塞 BOSS。8 槽改装车间（车体/炮塔/弹药/装甲/履带/引擎/附件/徽记，69 个选项、10 种配色）、简单/普通/困难三档、低/中/高画质、WebGL 3D + Canvas2D 回退、键鼠 + 横屏触屏、自动存档续玩、PWA 离线（HTTP(S) 下）、全程序化美术与 WebAudio 合成音频、免费且 MIT 开源。v46.0.0 候选新增：简体中文 / English 即时切换（设置→语言，默认中文）、每日挑战（固定普通难度、当日种子、本地今日最佳、独立于普通续玩档/最高分）、9 个成就（解锁 toast + 标题界面面板）、战绩面板（最近 10 局，普通/每日）。当前公开站点在 v46 部署前仍为 v44.1.0。

---

## 17. v47.0.0 上线记录（已上线）

> 状态：**已上线（2026-12-30）** · 版本 **v47.0.0**· 入口 `index.html` 935,186 字节，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`。
> 本小节记录 v47.0.0 的 itch 上线要点；线上核验结果已由发布负责人（Lead）补记于 §17.4。

### 17.1 这一版写进页面描述的要点

- **主题专属 BOSS（首批 2 个）**：熔炉·熔渣暴君（第 10、60、110… 波：9 发扇面、炉口喷发地面区、二阶段环形 / 扇面交替）；废墟·残垣炮垒（第 20、70、120… 波：正面重甲 ×0.65 / 背面 ×1.25、绕后打核心、重炮线 P1 2 条 / P2 3 条、落石地面区、keepRange 走位）；其余 3 主题仍为现行要塞巨像（回退）。
- **波间事件**：第 7 波起每 5 波一次（10 的倍数不触发），纯哈希确定性、不耗主随机流；**补给箱**（抢修 +2 HP / 满血 +100 分；整备强化下一波移速 +12% / 射速 +10% / 无敌 +0.4s；拆解换分 +200）；**祭坛（简化版）**（血祭 maxhp−1 下限 2；财祭扣 clamp(floor(score×0.12),150,500)；血 / 财均给额外 1 次五选一）；精英悬赏（P1）未实装。
- **Heat 1–10**：任意基础难度非每日局击败第 30 波要塞 BOSS 解锁；H1–H10 累计词缀；每日挑战固定 Heat 0；Heat≥1 最高分写 `tincan.asc.best[h]`，`tincan.best` 语义不变；标题 HEAT 选择器 / HUD / 结算 / 战绩显示。
- **钢铁徽章 / 军械库（MVP 5 件）**：涂装·锈金 10、涂装·极光 10、玻璃大炮 20、车体·炉心 25（余温：每波开始生命为 1 时回 1 点）、磁轨加速 30（合计 95 徽章）；每日首局 +5；不锁任何现有内容。
- **成就 9 → 11**：初燃（Heat≥1 击败任意要塞 BOSS）、熔毁行者（Heat 10 击败第 20 波要塞 BOSS）。
- **存档**：新键 `tincan.asc`、`tincan.meta`；`tincan.run.S` 追加可选字段与顶层 `bossZones`（≤6 条）；旧档兼容、v46.1.0 读新档忽略未知字段。

### 17.2 发布物命名

| 项 | 文件名 / 位置 | 用途 |
|---|---|---|
| HTML5 试玩包（itch 页内试玩） | `tincan-html5-v47.0.0.zip`（`v47/launch/itch-html5-build-v47/`，根目录即游戏根） | itch HTML5 embed；上传后勾选 browser play，先在 itch 页内亲自试玩 |
| 离线下载包 | `TINCAN-v47.0.0.zip`（`github-publish/dist/`，即 GitHub Release v47.0.0 资产） | itch 离线下载 + GitHub Release 资产 |
| 页面描述 | `v47/launch/ITCH_DESCRIPTION_v3.html`（由 `build-itch-description-v3.mjs` 从 v2 派生） | 粘贴到 itch 项目描述（HTML 源模式） |
| Devlog | `v47/launch/DEVLOG_v47.0.0.md` | itch 公告草稿（英文 + 中文版） |

- 入口：`index.html` = `index.v47.0.0.html`，**935,186 字节**，SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`；`dist/TINCAN-v47.0.0.zip` 字节与 SHA 见 `docs/project/RELEASE_RECORD_v47.0.0.md`（`dist/TINCAN-v47.0.0.zip` 1,006,478 字节 / `DEB20B0F…A3244`）与 GitHub Release `v47.0.0`。
- 保留 v46.1.0 / v46.0.0 / v44.1.0 的旧资产；回退见 `docs/ROLLBACK_v47.0.0.md`。
- 玩家侧存档按 origin 隔离：itch 页内试玩、离线 ZIP、GitHub Pages 三处记录互不相通；itch 页内试玩为 v47.0.0 后，旧 v46.1.0 的本地记录仍在（同 origin 下键名兼容，旧档可读）。

### 17.3 上线步骤（Lead / 用户执行）

1. 上传 `tincan-html5-v47.0.0.zip` 到 itch HTML5 项目并勾选 browser play，亲自在 itch 页内试玩并通过（标题 `v47.0.0`、HEAT 选择器可见、事件 / 军械库面板可开）。
2. 上传 `TINCAN-v47.0.0.zip` 作为离线下载，版本号填 `v47.0.0`。
3. 用 `v47/launch/ITCH_DESCRIPTION_v3.html` 更新页面描述（首行试玩 / 离线 ZIP 提示、New in v47.0.0 段、成就 11、FAQ 同步）。
4. 发布 Devlog（`v47/launch/DEVLOG_v47.0.0.md` 英文版，中文版可同篇附后或另发），置顶；可选更新短简介。
5. 核对 GitHub Release v47.0.0 已创建、Pages 线上 `index.html` 哈希与本地一致（见 `docs/project/RELEASE_RECORD_v47.0.0.md` 末尾 `<!-- LEAD-APPEND-VERIFY -->`）。

### 17.4 线上核验（待 Lead 填）

- [x] itch HTML5 包已上传并页内试玩通过（2026-12-30 06:59–07:05，Run game→v47 标题界面可见 HEAT 未解锁 chip；上传标记经刷新确认）：`tincan-html5-v47.0.0.zip`（975,395 字节，SHA-256 `CDAB49059938D4FD8F6930B09645359C450929EC56FFE3F0C91AB007734B4911`）。
- [x] itch 离线包已上传（2026-12-30 06:59，Win/Linux/macOS 已勾）：`TINCAN-v47.0.0.zip`（1,006,478 字节，SHA-256 `DEB20B0FA9094B34A7D3B5C7B4E833C984391D91C15D2D7F93526845EC4A3244`）。
- [x] 页面描述已更新为 `ITCH_DESCRIPTION_v3.html`（16,784 字符，含 New in v47.0.0；成就 11），安装说明同步 v47.0.0。
- [x] Devlog 已发布（2026-12-30 07:0x）：<https://cest.itch.io/tincan/devlog/1935039/tincan-v4700-is-out-two-themed-bosses-between-wave-events-and-ascension>（匿名 200；itch 无 sticky 未置顶）。
- [x] GitHub Release `v47.0.0` 已创建（2026-12-30，target `a848e20`）：<https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v47.0.0>（asset digest 与本地一致）。
- [x] GitHub Pages 线上入口哈希与本地一致（`77F1F78F…E6FE` / 935,186 字节；2026-12-30 06:57 核验，Pages built@a848e20）。
- [x] 线上真实浏览器冒烟通过（2026-12-30 06:58：`mode=play / wave=1 / ver=v47.0.0 / lang=en / renderGL=true / sw=true / exceptions=0 / consoleErrors=0`；截图 `v47/shared/live-v47-en.png`）。

---

## 18. v47.1.0 上线记录（已上线）

> 状态：**已上线（2026-12-30）** —— GitHub Release v47.1.0、Pages、Actions 与 itch 上传 / 描述 / 安装说明 / Devlog 均已完成并核验（结果见 18.2–18.4；完整记录见 `docs/project/RELEASE_RECORD_v47.1.0.md`）。
> 版本 **v47.1.0** · 入口 `index.html` = `index.v47.1.0.html`，**968,929 字节**，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`。

### 18.1 这一版写进页面描述的要点

- **5/5 主题 BOSS 齐备**：荒野·荒原头狼（第 30、80、130… 波：绕圈游斗 + 红色通道预警后直线扑击 + 唤群跟班上限 4）、泥沼·泥沼潜鳄（第 40、90、140… 波：下潜不可选中 / 不可见 → 白环收完后从出水点冒出发射）、砂岩·沙暴旋涡（第 50、100、150… 波：双联旋臂螺旋扫射，实时旋转扇区预警，每轮 6 发、间隔 0.28s，P1 3 轮 / P2 5 轮）；熔炉·熔渣暴君与废墟·残垣炮垒回归。
- **精英悬赏（事件 P1）**：事件池约 30% 权重；接单押 150 分 → 下一波（8+5k，永不落 BOSS 波）多 1 台护盾精英重装（HP×1.6、得分×2）→ 击杀 +350 分（返还 150 + 奖励 200）+ 下波多抽 1 张卡、横幅「悬赏达成」；未击杀押金不退；超时 / 卡关强制清场不算击杀；普通模式跳波清空悬赏；每日无跳波。
- **军械库二期 6 件（共 11 件 / 295 徽章）**：车体·掠影 35（生命−1 · 移速+18% · 冲刺冷却−25%）、附件·双联炮座 35（弹丸+1 · 射速−10%）、装甲·余烬镀层 30（生命+1 · 受伤无敌+0.3s · 受击反弹 1）、以战养战 30（每 5 次击杀回复 1 生命）、相位校准 25（受伤无敌+0.8s · 暴击+10%）、车体·棱镜 45（生命+1 · 移速−4% · 受伤后无敌+0.5s）；卡池 18→22。
- **TTK 平衡校准**：`wilds.hpMul 0.90→0.85`、`ruins.armorFront 0.65→0.70`、`ruins.armorRear 1.25→1.10`（v47.1 校准后残垣炮垒 P1 正面受伤 70%、背面 110%，P2 全 1.0）；forge / mire / sand 不调；估算模型 + 自动机，非人类实战。
- **兼容性**：无新增存储键；`tincan.run` 仍 v:2；v47.0.0 旧档照常读取；PWA 缓存名 `tincan-v47.1.0`。
- **成就仍为 11 个**、Heat 1–10、波间事件（补给箱 / 祭坛）、每日挑战规则均不变。

### 18.2 发布物命名

| 项 | 文件名 / 位置 | 用途 | 状态 |
|---|---|---|---|
| HTML5 试玩包（itch 页内试玩） | `tincan-html5-v47.1.0.zip`（`v48/v471/launch/itch-html5-build/`） | itch HTML5 embed；上传后勾选 browser play，先在 itch 页内亲自试玩 | **1,007,646 字节 / SHA-256 `A2FF072E090EA75F498F519AEEE22447B743531EDB541864C0DC1C70892969FA`**；已上传并勾选 browser play（页面显示 984kb）；旧 v47.0.0 包已删除 |
| 离线下载包 | `TINCAN-v47.1.0.zip`（`github-publish/dist/`，即 GitHub Release v47.1.0 资产） | itch 离线下载 + GitHub Release 资产 | **1,050,528 字节 / SHA-256 `F87AB21E31DE4276A4F3958E5D8F92C6957425B3ED312DE484C689EEA6814483`**；已上传（页面显示 1mb，Executable：Win/Linux/macOS）；旧 v47.0.0 包已删除 |
| 页面描述 | `v48/v471/launch/ITCH_DESCRIPTION_v4.html`（19,889 字符） | 粘贴到 itch 项目描述（HTML 源模式） | 已更新并刷新核对（含「同一份 v47.1.0」「New in v47.1.0」，无旧句残留） |
| Devlog | https://cest.itch.io/tincan/devlog/1938949/tincan-v4710-is-out-all-five-themed-bosses-elite-bounty-and-armory-phase-2 | itch 公告 | 已发布（General Update；封面 cover-1200x630.png；Comments 开；Visibility Published；无 sticky 未置顶） |

- 入口：`index.html` = `index.v47.1.0.html`，**968,929 字节**，SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`。
- `dist/TINCAN-v47.1.0.zip` 字节与 SHA 见 `docs/project/RELEASE_RECORD_v47.1.0.md` 与 GitHub Release `v47.1.0`。
- 回退资产：v47.0.0 的 `tincan-html5-v47.0.0.zip`（975,395 字节 / `CDAB4905…4911`）与 `TINCAN-v47.0.0.zip`（1,006,478 字节 / `DEB20B0F…A3244`）仍保留在本机 `v47/` 与 GitHub Release `v47.0.0`；itch 项目页上的旧包已按惯例删除（页上只保留最新版）。回退见 `docs/ROLLBACK_v47.1.0.md`。
- 玩家侧存档按 origin 隔离（itch 页内试玩、离线 ZIP、GitHub Pages 三处互不相通）；同 origin 下存档键兼容，v47.0.0 旧档可直接读取。

### 18.3 上线步骤（Lead / 用户执行）

1. 上传 `tincan-html5-v47.1.0.zip` 到 itch HTML5 项目并勾选 browser play，亲自在 itch 页内试玩并通过（标题 `v47.1.0`、5 主题 BOSS、精英悬赏面板与 11 件军械库可见）。
2. 上传 `TINCAN-v47.1.0.zip` 作为离线下载，版本号填 `v47.1.0`。
3. 更新 itch 页面描述（5/5 主题 BOSS、精英悬赏、军械库 11 件、TTK 校准、兼容性说明）。
4. 发布 Devlog 并置顶；可选更新短简介。
5. 核对 GitHub Release `v47.1.0` 已创建、Pages 线上 `index.html` 哈希与本地一致（结果由 Lead 记入 `docs/project/RELEASE_RECORD_v47.1.0.md`）。

### 18.4 线上核验（待 Lead 填）

- [x] itch HTML5 包已上传并页内试玩通过：2026-12-30 22:22（Asia/Shanghai）；`tincan-html5-v47.1.0.zip` 1,007,646 B / SHA-256 `A2FF072E090EA75F498F519AEEE22447B743531EDB541864C0DC1C70892969FA`；公开页点 Run game 实测加载标题界面
- [x] itch 离线包已上传：2026-12-30 22:22；`TINCAN-v47.1.0.zip` 1,050,528 B / SHA-256 `F87AB21E31DE4276A4F3958E5D8F92C6957425B3ED312DE484C689EEA6814483`；Executable（Win/Linux/macOS）
- [x] 页面描述已更新：`ITCH_DESCRIPTION_v4.html` / 19,889 字符；保存后刷新核对并公开页匿名 curl（200，47,306 B）核对含 `New in v47.1.0`、`TINCAN-v47.1.0.zip`、`html_embed_widget`，不含旧 `TINCAN-v47.0.0.zip`
- [x] Devlog 已发布：https://cest.itch.io/tincan/devlog/1938949/tincan-v4710-is-out-all-five-themed-bosses-elite-bounty-and-armory-phase-2 （匿名 curl 200，29,795 B，`<title>` 含标题）
- [x] GitHub Release `v47.1.0` 已创建：target `56a4c875fc0b8bfbd860dfbe212b95953164fd58`；资产 `TINCAN-v47.1.0.zip` 1,050,528 B，digest `sha256:f87ab21e31de4276a4f3958e5d8f92c6957425b3ed312de484c689eea6814483`（与本地一致）；Latest，非 draft/prerelease
- [x] GitHub Pages 线上入口哈希与本地一致：2026-12-30 22:16–22:17 核验；`index.html` / `index.v47.1.0.html` = 200 / 968,929 B / `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`；`manifest.json` v47.1.0；`sw.js` `tincan-v47.1.0`；`index.v47.0.0.html` 200；`dist/TINCAN-v47.1.0.zip` 200
- [x] 线上真实浏览器冒烟通过（`v48/v471/shared/live-check-v471.mjs`）：`mode=play wave=1 ver=v47.1.0 lang=en renderGL=true sw=true`；`exceptions=[]`、`consoleErrors=[]`；截图 `v48/v471/shared/live-v47.1-en.png`（821,544 B）

---

## 19. v47.2.0 上线记录（已上线）

> 状态：**已上线（2026-12-30 深夜；itch/GitHub 操作跨至 12-31 00:0x）** —— GitHub Release v47.2.0、Pages、Actions 与 itch 上传 / 描述 / 安装说明 / Devlog 均已完成并核验（结果见 19.2–19.4；完整记录见 `docs/project/RELEASE_RECORD_v47.2.0.md`）。
> 版本 **v47.2.0** · 入口 `index.html` = `index.v47.2.0.html`，**989,736 字节**，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`（56 个 src 模块，scriptBytes 988,174）。

### 19.1 这一版写进页面描述的要点

- **BOSS 手感可见性（v47.1.1）**：荒原头狼首轮扑击提前（`lungeFirst 3.5→2.0`）；泥沼潜鳄首轮下潜在二阶段之前落地（`subFirst 5.0→1.2`、`subDur 1.15→0.90`、`subDur2 0.95→0.75`、`hpMul 1.00→0.86`）；二阶段转场不再重置已累计的签名计时（`sigCd = min(剩余冷却, P2 间隔)`）。TTK 复跑 15 行全在 ±15%（max 14.9%），bot mire 下潜占比 8.06% / 7.44% / 6.05%（v47.1.0：0% / 0% / 6.37%）。
- **手柄（Gamepad API 标准映射）**：左摇杆 + D-pad 移动（死区 0.2）、右摇杆瞄准（松手回落鼠标）、RT / RB 开火、A 冲刺、Start 暂停 / 恢复、Back / Select 切视角；标题界面 D-pad 左右选起始波、A 开始。覆盖局内 + 标题，菜单与选卡仍需鼠标 / 触屏 / 键盘。
- **键盘按键重绑定**：设置面板末行「按键设置」→ 子面板 9 个动作（上 / 下 / 左 / 右移动、开火、冲刺、切换视角、扫描线、全屏）；点击动作 → 按新键；Esc 取消；冲突自动交换；恢复默认；存 `tincan.opt`。固定不可改：暂停 P / Esc、确认 Space / Enter；固定别名：方向键 = 移动、ShiftRight = 冲刺、鼠标左键 = 开火。
- **色弱配色**：三态 关 / 红绿色弱（敌方危险主色 `enemyAlert` → `#FF4DA6` 品红）/ 蓝黄色弱（→ `#FF2E63` 玫瑰红）；只重映射敌方危险主色，2D 与 GL 即时生效。
- **减少闪屏**：全屏白闪与泥沼雷光洗屏不再绘制（状态不变），telegraph / 预警亮芯 8 处 sin 闪烁改常量（0.95 为主；出生预警环 0.93；无敌护盾 sheen 0.5）；屏幕震动与扫描线仍是独立设置。
- **设置面板 16 → 19 行**（新增 色弱配色、减少闪屏、按键设置）；面板高度上限 520→600、行高自适应，5 视口不溢出可点。
- **兼容性**：无新增存储键；`tincan.run` 仍 `v:2`；旧 `tincan.opt` 缺 `keys/cb/reduceFlash` → 默认（默认键位、`cb='off'`、`reduceFlash=false`），不改键位 / 无手柄 / 默认关时行为与 v47.1.0 一致；PWA 缓存名 `tincan-v47.2.0`（旧缓存 activate 时清）。成就仍 11 个、Heat 1–10、波间事件、军械库 11 件、5 主题 BOSS 均不变。

### 19.2 发布物命名（待 Lead 回填）

| 项 | 文件名 / 位置 | 用途 | 状态 |
|---|---|---|---|
| HTML5 试玩包（itch 页内试玩） | `tincan-html5-v47.2.0.zip`（`v48/v472/launch/itch-html5-build/`） | itch HTML5 embed；上传后勾选 browser play，先在 itch 页内亲自试玩 | **1,030,981 字节 / SHA-256 `929A558D1EB1ED84926700895BDA137DF28015EAA04E5D3271493D181CB52BDD`**；已上传（页面显示 1,007kb）并勾选 browser play；旧 v47.1.0 包已删除 |
| 离线下载包 | `TINCAN-v47.2.0.zip`（`github-publish/dist/`，即 GitHub Release v47.2.0 资产） | itch 离线下载 + GitHub Release 资产 | **1,085,320 字节 / SHA-256 `A30FB61126A18361149FF7D7AE961157C4D71AEA653508A0A24F19BB76702898`**；已上传（页面显示 1mb，Executable：Win/Linux/macOS）；旧 v47.1.0 包已删除 |
| 页面描述 | `v48/v472/launch/ITCH_DESCRIPTION_v5.html`（23,920 字符） | 粘贴到 itch 项目描述（HTML 源模式） | 已更新并刷新核对（含 `New in v47.2.0`、「同一份 v47.2.0」，无旧句/旧包名残留） |
| Devlog | https://cest.itch.io/tincan/devlog/1939498/tincan-v4720-is-out-gamepad-support-key-rebinding-colour-blind-palettes-and-reduce-flashing | itch 公告 | 已发布（General Update；封面 cover-1200x630.png；Comments 开；Visibility Published；无 sticky 未置顶） |

- 入口：`index.html` = `index.v47.2.0.html`，**989,736 字节**，SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`。
- 回退资产：v47.1.0 的 `index.v47.1.0.html`（968,929 字节 / `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`）、`dist/TINCAN-v47.1.0.zip`（1,050,528 字节 / `F87AB21E31DE4276A4F3958E5D8F92C6957425B3ED312DE484C689EEA6814483`）与 GitHub Release `v47.1.0` 保留；itch 上的 v47.1.0 HTML5 包为 `tincan-html5-v47.1.0.zip`（1,007,646 字节 / `A2FF072E090EA75F498F519AEEE22447B743531EDB541864C0DC1C70892969FA`）。回退见 `docs/ROLLBACK_v47.2.0.md`。
- 玩家侧存档按 origin 隔离（itch 页内试玩、离线 ZIP、GitHub Pages 三处互不相通）；同 origin 下存档键兼容，v47.1.0 旧档可直接读取。

### 19.3 上线步骤（Lead / 用户执行）

1. 上传 `tincan-html5-v47.2.0.zip` 到 itch HTML5 项目并勾选 browser play，亲自在 itch 页内试玩并通过（标题 `v47.2.0`、设置 19 行、色弱配色 / 减少闪屏 / 按键设置可见）。
2. 上传 `TINCAN-v47.2.0.zip` 作为离线下载，版本号填 `v47.2.0`。
3. 更新 itch 页面描述（手柄、按键重绑定、色弱配色、减少闪屏、v47.1.1 BOSS 可见性校准、兼容性说明）。
4. 发布 Devlog 并置顶；可选更新短简介。
5. 核对 GitHub Release `v47.2.0` 已创建、Pages 线上 `index.html` 哈希与本地一致（结果由 Lead 记入 `docs/project/RELEASE_RECORD_v47.2.0.md`）。

### 19.4 线上核验（待 Lead 填）

- [x] itch HTML5 包已上传并页内试玩通过：2026-12-31 00:07（Asia/Shanghai）；`tincan-html5-v47.2.0.zip` 1,030,981 B / SHA-256 `929A558D1EB1ED84926700895BDA137DF28015EAA04E5D3271493D181CB52BDD`；公开页点 Run game 加载标题界面，设置面板 19 行（含 色弱配色 / 减少闪屏 / 按键设置）可见
- [x] itch 离线包已上传：2026-12-31 00:07；`TINCAN-v47.2.0.zip` 1,085,320 B / SHA-256 `A30FB61126A18361149FF7D7AE961157C4D71AEA653508A0A24F19BB76702898`；Executable（Win/Linux/macOS）
- [x] 页面描述已更新：`v48/v472/launch/ITCH_DESCRIPTION_v5.html` / 23,920 字符；保存后刷新核对 + 公开页匿名 curl（200，51,505 B）含 `TINCAN-v47.2.0.zip`、`New in v47.2.0`、`Gamepad support` 等，不含旧包名
- [x] Devlog 已发布：https://cest.itch.io/tincan/devlog/1939498/tincan-v4720-is-out-gamepad-support-key-rebinding-colour-blind-palettes-and-reduce-flashing （匿名 curl 200，30,136 B，`<title>` 含标题）
- [x] GitHub Release `v47.2.0` 已创建：target `25dc1944db8ed7b5d8a5b1ec1a6ce6edf5c65223`；资产 `TINCAN-v47.2.0.zip` 1,085,320 B，digest `sha256:a30fb61126a18361149ff7d7ae961157c4d71aea653508a0a24f19bb76702898`（与本地一致）；Latest，非 draft/prerelease
- [x] GitHub Pages 线上入口哈希与本地一致：2026-12-31 00:05–00:06 核验；`index.html` / `index.v47.2.0.html` = 200 / 989,736 B / `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`；`manifest.json`「TINCAN 铁罐 v47.2.0」；`sw.js` `tincan-v47.2.0` / `./index.v47.2.0.html`；`index.v47.1.0.html` 200；`dist/TINCAN-v47.2.0.zip` 200
- [x] 线上真实浏览器冒烟通过（`v48/v472/shared/live-check-v472.mjs`）：`mode=play wave=1 ver=v47.2.0 lang=en renderGL=true sw=true`；`exceptions=[]`、`consoleErrors=[]`；截图 `v48/v472/shared/live-v47.2-en.png`（824,338 B）

---

## 20. v48.0.0 上线记录（已上线）

> 状态：**已上线（2026-12-31 凌晨）** —— GitHub Release v48.0.0、Pages、Actions 与 itch 上传 / 描述 / 安装说明 / Devlog 均已完成并核验（结果见 20.2–20.4；完整记录见 `docs/project/RELEASE_RECORD_v48.0.0.md`）。
> 版本 **v48.0.0** · 发布日 2026-12-31 · 入口 `index.html` = `index.v48.0.0.html`，**1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`（59 个 src 模块，scriptBytes 1,074,732；`<title>TINCAN · 铁罐 v48.0.0</title>`、`VER='v48.0.0'`）。
> 提交链：`161f628`（编号让位）→ `e5aed1e`（daily2 线）→ `4e1b588`（modes 线）→ `00b54ce` / `3d0e01b`（两次合并）→ `57c5fc1`（bump v48.0.0 + ci-smoke 锚点）→ **`6a5d02e`（Release TINCAN v48.0.0，14 files，+18,126/−140）** → 文档回填提交（`docs: record v48.0.0 release`）。

### 20.1 这一版写进页面描述的要点

- **每日挑战 2.0**：挑战码 `TINCAN-YYYYMMDD-XXXX`（20 字符；Crockford Base32 4 位校验 = FNV-1a 32bit over `"TINCAN-DAILY2|"+date8` 低 20 bit；**只编码日期，不是防作弊**，无周榜 / 无联网 / 纯本地）。6 关防呆（归一化 `O→0`、`I/L→1`、格式、日历、校验、未来、过期 7 天），HTML `<input>` 浮层（`Enter` 确认 / `Esc` 取消 / 打开时键盘隔离 / 剪贴板兜底不依赖）。今日码 = 今日局（写 `tincan.daily/.hist`、`daily_done`、`daily:<date>`）；过去 7 天 = 回放局（只写 `tincan.daily2.replay/prev/bestWave` + 战绩条目 `replay:1`，不写每日记录 / 连续 / 徽章 / 成就）。每日带 1 条 D 级词缀（6 条池，日期哈希纯函数零 `grnd`，整局只读）。连续 3/7/14 天徽章 +10/+25/+50，本周完成 3 天 `weekgoal:<YYYY-Www>` +15（周幂等），均与 `daily:<date>` +5 并存；不新增成就（仍 11 条）。成就面板第三 tab「每日」（今日挑战码 + 复制、词缀卡、今日最佳/次数/连续/本周 x/3、7 日柱状曲线、该日回放最佳、输入挑战码按钮、底部小字），640×360 / 844×390 / 2560×1600 不溢出。复制成绩新模板含「词缀 … · 挑战码 …」（旧 `v46ShareText` 保留）；结算轻幽灵「上次 {score}（±N）」「该日最佳到达 第 {W} 波」。
- **模式入口**：标题左下「模式」chip（`{x:8,y:H-32,w:96,h:24}`；窄屏自动收窄）+ 固定快捷键 **`M`**（不进 `OPT.keys` 重绑定）。模式面板 5 行：每日挑战 / 周常挑战 WEEK {ISO}（解锁 `daily_done`）/ Boss Rush（解锁 `boss_first`）/ 无尽模式（解锁 `wave_20`）/ 输入挑战码…；未解锁点击只 toast 条件原文、不启动；`Esc` 关闭。战绩面板模式列 5 种（每日 / 普通 / 周常 / 无尽 / 连战）。
- **11 条词缀**（`V48_MODS`）：每日池 6 条 `elite_watch 精英值守 / altar_plus 祭坛加码 / heavy_shells 重弹 / light_treads 轻履 / iron_skin 薄甲 / no_dash 重履`；周常池另 5 条 `bounty_rush 悬赏潮 / no_boss_tide 无主之潮 / tight_draft 紧缩草案 / glass_cannon 玻璃大炮 / drop_ops 空降潮`。空降波型 `drop` 只由 `drop_ops` 触发，不进标准循环。
- **周常挑战**：每周一两词缀（11 取 2 不重复、禁配 `iron_skin+glass_cannon`、`no_dash+light_treads`、相邻周不同组合；2026-W01…2027-W52 共 105 个 ISO 周实测各词缀 ≥8 次、相邻同组合 0、无禁配）；固定普通难度 + Heat 0、第 1 波、无跳波 / 无芯片、不写 `tincan.run`；`tincan.weekly.weeks[wk]{best,runs,lastScore,lastWave,cleared,mods,ts}` 留 8 周；击杀第 10 波 BOSS → `weekly:<wk>` 徽章 +10（周幂等）；不发 `boss:20/30`、`wave:30/50`、`heat5:*`，不解锁 Heat；`no_boss_tide` 周无 BOSS 自然拿不到首通。
- **Boss Rush**：5 关连战（熔渣暴君 → 残垣炮垒 → 荒原头狼 → 泥沼潜鳄 → 沙暴旋涡）；开局 `lives=1` + 3 张草稿；每关清场三选一 → 回满血、`lives=min(3,lives+1)`、下一关；计时 `S.brT`（hitstop 前真实 dt）；通关 `S.score += 1000 + max(0, 1200 − 4*round(T))`；评级 S ≤180s / A ≤300s / B ≤450s / C 其余；`tincan.rush.best[难度档]{score,time,rank,stage,cleared,ts}`；`rush:clear` 徽章 +20 一次；结算 `ALL CLEAR` / 「连战中断」+ 评级 / 用时 / 得分 / 最佳 / 到达 x/5 + [再来一次][返回标题]；不写 `tincan.run/best/asc.best`；HUD `mm:ss {stage+1}/5`；不参与 Heat 解锁与 `boss:20/30` 徽章。
- **无尽模式**：200 波封顶；禁跳波 / 无芯片 / 结算无「继续」；50 波后深潜 `L(w)=clamp(floor((w-1)/10)-4,0,15)`（敌 HP ×1.06^L 上限 1e7 含 BOSS、每波数量 +ceil(L/4)（maxN≤30）、移速 ×1.01^L、开火间隔 ×(1−0.01L)）；`tincan.endless.best['d-h']{wave,score,kills,ts}` 33 槽；写 `tincan.run`（`kind:'endless'` 可续玩）但不写 `tincan.best/asc.best`；不发 Heat 解锁与 `asc_*`，`boss:20/30`、`wave:30/50` 照发。
- **兼容性**：新存储键 `tincan.daily2 / tincan.weekly / tincan.rush / tincan.endless`（旧版忽略不崩）；`tincan.history` 条目新增 `mode` 值（weekly / endless / rush）与可选 `replay:1`；`tincan.run` 增 `kind/mods/v48Reroll`（旧档缺省 normal/[]/null）；`tincan.daily/.hist` 结构未变；`OPT.keys` 9 动作、设置 19 行、军械库 11 件 295、成就 11 条均不变。**v48 起每日带词缀：同一日期的每日成绩 / 体验与 v47.x 不再逐位相同。** 普通 Heat 0 局与 v47.2.0 行为一致（integration 1.3–1.5 对 v46.0.0 基线逐字节 ===）。PWA 缓存名 `tincan-v48.0.0`（旧缓存 activate 时清）。手柄仍不能操作模式面板 / 每日 tab / 输入浮层；主题 6 霜港未做（`57-v48-themes.js` 占位，v49 计划）。

### 20.2 发布物

| 项 | 值 |
|---|---|
| 发布提交 | **`6a5d02e22aa92a034cd677c35b99916dd57a6345`**（`6a5d02e`）`Release TINCAN v48.0.0: Daily Challenge 2.0 (challenge codes, replay, daily affixes, streak), Weekly modifiers, Boss Rush, Endless + 11-affix mode panel`（14 files changed，+18,126/−140）；其前 `57c5fc1`（bump v48.0.0 + ci-smoke 锚点，6 files） |
| 入口 `index.html` / `index.v48.0.0.html` | **1,076,294 字节**，SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`（59 个 src 模块，scriptBytes 1,074,732） |
| `dist/TINCAN-v48.0.0.zip`（离线包 / Release 资产） | **1,167,399 字节**，SHA-256 `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`，17 条目，未压缩 3,070,656 B；Release digest `sha256:8d9c3f30…5be2e98d` 与本地一致 |
| `tincan-html5-v48.0.0.zip`（itch 页内试玩包） | **1,099,796 字节**，SHA-256 `CE0D4991A8962CC4071499A1DB9FF9D9A95B5AC4B610D99E819543433B70DA7E`，11 条目，未压缩 2,933,469 B；itch 页显示 `1mb`，已勾「该文件将在浏览器中运行」 |
| 页面描述 | `v48/v480/launch/ITCH_DESCRIPTION_v6.html`（27,912 字符，129 行；含 `New in v48.0.0` 段与 `Play it your way` 更新；公开页匿名 curl 200 / 56,138 B，含 `TINCAN-v48.0.0.zip` / `New in v48.0.0` / `Weekly Challenge` / `Boss Rush` / `Endless mode` / `html_embed_widget` / `Run game`，不含 `TINCAN-v47.2.0.zip`） |
| 下载与安装说明 | 已更新为 v48.0.0（`v48.0.0 browser build loads in-page`、`TINCAN-v48.0.0.zip`、`index.v48.0.0.html`；编辑页刷新后核对持久） |
| Devlog | https://cest.itch.io/tincan/devlog/1940183/tincan-v4800-is-out-daily-challenge-20-weekly-modifiers-boss-rush-and-endless-mode （General Update；封面 `cover-1200x630.png`；Comments 开；Published；无 sticky/pin 选项未置顶）；公开页匿名 curl 200 / 30,279 B，标题 =「TINCAN v48.0.0 is out — Daily Challenge 2.0, Weekly modifiers, Boss Rush and Endless mode - TINCAN by Aurora」 |
| 包清单 | `v48/v480/publish/dist-manifest.json`、`v48/v480/launch/itch-html5-build/build-manifest.json` |

- 回退资产保留：v47.2.0 的 `index.v47.2.0.html`（989,736 字节 / `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`，线上 200）、Release `v47.2.0`（资产 `TINCAN-v47.2.0.zip` 1,085,320 B / `A30FB61126A18361149FF7D7AE961157C4D71AEA653508A0A24F19BB76702898`）；itch 上 v47.2.0 两包已删除（沿用只保留最新两包的前例），旧版可从 GitHub Release / Pages 回退入口取得。回退步骤见 `docs/ROLLBACK_v48.0.0.md`。
- 玩家侧存档按 origin 隔离（itch 页内试玩、离线 ZIP、GitHub Pages 三处互不相通）；同 origin 下存档键兼容，v47.2.0 旧档可直接读取；v48 新键在 v47.2.0 下被忽略但保留。
- 验证（最终候选 `1,076,294 B / 5B3E3754…C9486`）：`build --check` PASS、`build.test` 5/5、`ci-smoke` 13/13；`verify-v48` ALL PASS（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；`qa_v48_daily2` 112/112、`qa_v48_modes` 122/122；既有回归 486/486（integration 64、extra 26、pad 98、access 47、boss3 94、elite 58、armory2 99）；性能 60s live round 1：avgFps 236.22、p99.9 37.4ms、max 187.5ms、frames 14,203、wave 6、pageErrors 0；无尽 w=120 抽查 15s：avgFps 227.08、p99.9 45.8ms、max 412.5ms（跳波后批量生成瞬间）、0 error。

### 20.3 线上核验（已执行，2026-12-31 02:04–02:20）

- **GitHub Actions**：run `52809189547`（`smoke.yml`，headSha `6a5d02e`）→ `completed / success`；**Pages `built@6a5d02e22aa92a034cd677c35b99916dd57a6345`**。
- **GitHub Pages 线上**：`index.html` 200 / 1,076,294 B / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`；`index.v48.0.0.html` 200 / 同字节同哈希；`index.v47.2.0.html` 200 / 989,736 B；`manifest.json` name「TINCAN 铁罐 v48.0.0」；`sw.js` `CACHE='tincan-v48.0.0'`、`CORE` 含 `./index.v48.0.0.html`、无 v47.2.0 残留；`dist/TINCAN-v48.0.0.zip` 200 / 1,167,399 B；`docs/RELEASE_NOTES_v48.0.0.md` 200 / 25,257 B。
- **GitHub Release**：`v48.0.0`（Latest，非 draft / 非 prerelease，target `6a5d02e22aa92a034cd677c35b99916dd57a6345`，说明 = `docs/RELEASE_NOTES_v48.0.0.md` 16,027 字符）；资产 `TINCAN-v48.0.0.zip` 1,167,399 B，digest `sha256:8d9c3f30a8014268cfb33d1098ea0f59c506b8a5fd13dad51d8ccf2b5be2e98d`（与本地一致）。仓库描述已更新 v48.0.0。
- **线上真机冒烟**（`v48/v480/shared/live-check-v48.mjs`，`https://blueskyfpnd.github.io/TINCAN/?auto=1&gl=1&wave=1&seed=43&lang=en`）：`mode=play`、`wave=1`、`ver=v48.0.0`、`lang=en`、`title=TINCAN v48.0.0`、`renderGL=true`、`sw=true`、`exceptions=[]`、`consoleErrors=[]`；截图 `v48/v480/shared/live-v48-en.png`（830,625 B）。
- **itch 编辑页**（`itch.io/game/edit/5827200`）：上传 `tincan-html5-v48.0.0.zip`（Success，已勾「该文件将在浏览器中运行」）与 `TINCAN-v48.0.0.zip`（Success，Executable，Win/Linux/macOS 三平台已勾）；旧 `tincan-html5-v47.2.0.zip` 与 `TINCAN-v47.2.0.zip` 已删除（弹窗勾确认后 Delete）；描述 v6 与安装说明已保存；F5 刷新后核对：新描述 / 新包名 / 新安装说明均在，旧包名 / 旧安装说明 / `index.v47.2.0.html` 引用均已消失。
- **itch 页内试玩**：公开页点「跑动游戏 / Run game」加载出标题界面（中文，含「继续 · 第 65 波」「每日挑战」等）；点「成就」→ 面板出现三个 tab「成就 / 军械库 / 每日」；点「每日」→ `DAILY`、今日挑战码 `TINCAN-20261231-NX42` +「复制」、「词缀 · 祭坛加码」「今日最佳 0 · 次数 0 · 连续 0 天（最佳 0）· 本周 0/3 天」、7 日柱状曲线（12-25…12-31）、「该日回放最佳：暂无回放记录」「输入挑战码…」 → 确认 itch 页内是 v48.0.0。
- **文档回填**：本 §20 与 `docs/project/RELEASE_RECORD_v48.0.0.md` 经 `docs: record v48.0.0 release` 提交推送（不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`）；线上 `index.html` 哈希应保持不变（发布后二次核对见 `RELEASE_RECORD_v48.0.0.md`）。

---

## 21. v48.1.0 上线记录（已上线 2027-01-01）

> 状态：**已上线（2027-01-01 19:47–20:05 Asia/Shanghai）**。发布提交 `27e17d1`（`27e17d18798b34025449b295c8a84bae8c2e3a3b`）已 push；Actions 成功、Pages 已部署；Release `v48.1.0` 已创建（Latest）；itch 两包 / 描述 v7 / 安装说明 / 5 张新截图 / Devlog 1950436 已就位。本节的线上数据已回填，完整记录见 `docs/project/RELEASE_RECORD_v48.1.0.md`。
> 版本 **v48.1.0** · 发布日 2027-01-01 · 候选入口 `index.html`（发布时另存 `index.v48.1.0.html`），**1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`（61 个 src 模块，scriptBytes 1,126,533，18,238 行；`<title>TINCAN · 铁罐 v48.1.0</title>`、`VER='v48.1.0'`）。
> 提交链：`4932e83`（D0 编号让位）→ `b7f8efb`（pad 线）→ `69fba5b`（ux 线）→ `3b4cfcc` / `961c2a1` / `b7edfcb`（tools 线）→ `8af0f18`（merge pad）→ `9b61d4c`（merge ux）→ `a16dc62`（merge tools）→ `947ea3b`（bump v48.1.0 + ci-smoke 锚点）→ `3b0dd52`（结算「成绩卡」chip 纳入手柄焦点 + manifest / ci-smoke 刷新）→ **发布提交：`27e17d1`**（`27e17d18798b34025449b295c8a84bae8c2e3a3b`）。基线 v48.0.0（发布提交 `6a5d02e`，入口 `index.v48.0.0.html` 1,076,294 字节 / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`）。

### 21.1 这一版写进页面描述的要点

- **手柄全菜单焦点**（`src/js/57-v481-gamepad.js`，437 行）：焦点引擎覆盖 **8 个上下文**——标题 / 模式面板 / 成就·军械库·战绩面板 / 选卡 / 整备 / 结算 / 暂停与设置 / 改装车间。D-pad 四向边沿或左摇杆（阈值 0.55、首步立即、250 ms 后每 130 ms 连发、按 60 fps 帧步进计时）移动焦点环（圆角描边 + 外发光 + 左上小三角），**A 确认**、**B 返回 / 关闭**、Back 关模式 / 面板（其余仍是切视角）、Start 沿用旧语义；底部提示「A 选择 · B 返回 · 方向键移动」/ EN `A Select · B Back · D-pad Move`。标题默认焦点「选择起点」（左右改起点、A 开局，与 v47.2 一致）；模式面板 5 行 + 关闭（锁定行 A 仍 toast 条件原文）；成就面板三 tab + 每日 tab 的复制 / 输入挑战码 + 军械库 11 格 + 关闭；选卡卡牌 / 锁定 pin / 换一批；整备下一波 / 事件 take·skip / 返回标题 / 波次芯片（事件 offer 默认落可用事件按钮；分数不足 take 禁用 → 默认 skip）；结算六态按钮（普通 reset+home；每日 / 回放 / 周常 reset+copy+home；连战 / 无尽 reset+copy）**加 v48.1 新增的「成绩卡」chip（焦点 id `card`，A 触发保存且不离开结算）**；暂停按钮 + 普通局跳波控件（`S.jumpSel` 左右 ±1、跳转）+ 19 行设置（slider 左右 ±1、A = +1；toggle / cycle 左右 / A 切换；改的是原 `optSet`）+「按键设置」行 A 打开 `keysPanel`（子面板内仍由旧逻辑 Start / Back 关闭，手柄不改键）；车库 `go` / 页签 / 格子 / 色块 / 返回。**不覆盖**：教程 / 引导遮罩（`tutorialStep>=0`、`TUT.active`）、`keysPanel` 改键、挑战码 HTML 输入浮层（吞掉手柄输入，仍需键盘 / 触屏）。对局内（play）仍是 v47.2 旧逻辑，一字未动。`08-input.js` 抽出 `clickOver(p)` 供鼠标与手柄 A 共用（`window.__v46.clickOver`）。
- **成绩分享卡**（`src/js/58-v481-share.js`，656 行）：所有结算屏右上角新增「成绩卡」chip（`{x: W-120, y: 12, w: 108, h: 28}`，hover 高亮；鼠标点击或手柄 A）→ 本机离屏 canvas 生成 **1200×630 PNG** → 下载 `tincan-<mode>-<date>-<score>.png`（`mode` ∈ `normal / daily / replay / weekly / bossrush / endless`）→ toast「成绩卡已保存」；失败（`<a download>` 被拦截 / `toDataURL` 失败）降级为失败 toast「成绩卡生成失败，请截屏保存」。六种结算态摘要（普通 / 每日 / 每日回放 / 周常 / Boss Rush / 无尽）：模式标签、日期、大号分数、副标题、≤5 行明细（到达波次、今日最佳 / 近 7 日最佳 / 本周最佳 / 近 7 周最佳 / 该日回放最佳 / 本档最佳、词缀、挑战码、评级、用时、到达关数、击杀、难度 · H，按模式取用）；卡片版式：深底 `#0a0c10` 系渐变 + 斜纹 / 金框 / 四角标 + 矢量铁罐插画 + 金色 `TINCAN` / `铁罐`（EN `TIN CAN`）+ 模式胶囊 + 分数 + 明细 + 页脚「贴到 itch 评论区晒成绩 · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN」；中英按 `LANG`（`V481_TXT` + `EN_V481` 47 条）；系统字体、**无外部资源 / 无网络**；**不改 `S.mode` / 分数 / 存档**；`scoreText` ≥100000 用 `v48FmtScore` 简写，文件名用原始分数。
- **解锁进度、玩法一句话与首用引导**：模式面板底部新增两块文字（`v481DrawModesFooter`，`56-v48-modes.js` 1 行调用）——解锁进度只列未解锁项：`解锁进度 · 周常 0/1（完成一次每日） · Boss Rush 0/1（击败任意 BOSS） · 无尽 最佳 第 N/20 波`（全解锁显示「全部模式已解锁」）+ 玩法一句话 `每日=今日词缀+挑战码 · 周常=每周两词缀 · Boss Rush=5 连战评级 · 无尽=50 波后深潜`；640×360 / 844×390 / 2560×1600 不溢出。首用引导：首次进标题 ≥0.6 s 弹一次 toast「新内容：左下「模式」或按 M → 每日挑战 · 周常 · Boss Rush · 无尽」，写新存档键 `tincan.guide={v:1,modesTip:1}`（只一次）。测试钩子 `__v481.{summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`、`__v46.{padNav, padFocusSet, padReset, padFocusState, clickOver}`。
- **平衡测量（只量未改数值）**：内置 `?demo=1` bot Boss Rush 32 局 **0 通关**（最多 3/5 关）；AIM 对照 bot（注入输入、非内置）32 局 **4 通关，全部简单难度（4/8）**，用时 144.48 / 178.48 / 189.02 / 209.12 s（中位 183.75、均值 180.28）→ S×2 / A×2；普通 0/16、困难 0/8。结论：**维持** S≤180 s / A≤300 s / B≤450 s 与时间奖励 `max(0, 1200−4×round(T))` 现阈值；无尽深潜倍率 21/21 一致、w=120 无异常；周常 105 周无禁配、48 组合。**v48.1 未改任何平衡数值**，真人校准仍待玩家试玩反馈。
- **工程 / 开源收口**：仓库新增 `tools/qa/qa-daily2.mjs`（12 组 112 条）、`tools/qa/qa-modes.mjs`（12 组 122 条）、`tools/qa/README.md`；`package.json`（`private`、MIT、`build`/`check`/`test`/`qa` 零依赖脚本）；`CONTRIBUTING.md`（142 行）；文档「104 周」→ **105 个 ISO 周**修正（6 文件 7 行，词缀最少 16→17 次）；`docs/ENGINEERING_zh.md` 增 §6.4「仓库内 QA（tools/qa）」。`npm run qa` = `pass=112` + `pass=122`。
- **兼容性**：**零玩法改动**（`src/js/00–56` 仅 08 / 52 / 56 三个 host 文件 7 行接线）；成就 11、设置 19 行、`OPT.keys` 9 动作、军械库 11 件 295 不变；普通 Heat 0 对 v46.0.0 基线逐字节 ===；新增 localStorage 键仅 `tincan.guide`（v48.0.0 忽略、无副作用）；模块 59 → **61**（`57-v481-gamepad.js`、`58-v481-share.js`；`57-v48-themes.js` → `59-v48-themes.js` 占位；`58-main-loop.js` → `60-main-loop.js`）；PWA 缓存名 `tincan-v48.1.0`（发布提交已更新根 `manifest.json` / `sw.js`）。
- **未做**：任何玩法数值 / 阈值 / 公式调整；新成就 / 设置行 / 按键动作 / 主题（`59-v48-themes.js` 仍占位，v49 主题 6「霜港」）；周榜 / 联网 / 云同步；手柄对教程 / 改键 / 挑战码输入的操作；成绩卡的 Web Share / 剪贴板贴图；真人平衡校准。**已知限制**：成绩卡系统字体、`<a download>` 被拦截时降级失败 toast；640×360 下底部焦点提示与结算 / 暂停底部文字可能轻微重叠（不挡操作）；平衡未人类校准。完整清单见 `docs/KNOWN_LIMITATIONS_v48.1.0.md`。

### 21.2 发布物命名

| 项 | 值 |
|---|---|
| 发布提交 | **`27e17d1`**（`27e17d18798b34025449b295c8a84bae8c2e3a3b`，`Release TINCAN v48.1.0: full gamepad menu focus, shareable score cards, unlock progress and first-use guide, in-repo QA + CONTRIBUTING`，5 files changed，+18,279/−7；候选内容基线 `4a56df1`；只动 PWA 清单 / `sw.js` / `package.json` / `index.v48.1.0.html` / `dist/TINCAN-v48.1.0.zip`，不改 `src/` 与 `index.html`） |
| 入口 `index.html` / `index.v48.1.0.html` | **1,128,095 字节**，SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`（61 个 src 模块，scriptBytes 1,126,533） |
| `dist/TINCAN-v48.1.0.zip`（离线包 / Release 资产） | **1,215,716 字节**；SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`；17 条目 / 未压缩 3,220,266 B；Release digest `sha256:5d177fb52216413e0273cd62bd8a8e9b6c67ca96874319ebb50e0338156b508c`（与本地一致） |
| `tincan-html5-v48.1.0.zip`（itch 页内试玩包） | **1,143,697 字节**；SHA-256 `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`；11 条目 / 未压缩 3,071,081 B；已勾「该文件将在浏览器中运行」**是**（2027-01-01 11:49:00 UTC 上传 Success） |
| 页面描述 | v7：`v481/launch/ITCH_DESCRIPTION_v7.html`（30,875 字符 / 31,244 B / 139 行；已保存；公开页匿名 curl 200：`TINCAN-v48.1.0.zip` ×3、`New in v48.1.0` ×1、`Gamepad everywhere` ×1、`Share card` ×2、`html_embed_widget` ×1、`Run game` ×3，旧包名 0 次；要点见 21.1） |
| 下载与安装说明 | v48.1.0（`v48.1.0 browser build loads in-page`、`TINCAN-v48.1.0.zip`、`index.v48.1.0.html`）**已保存**；F5 后 `v48.1.0 browser build` 在、`v48.0.0 browser build` 0 次 |
| Devlog | https://cest.itch.io/tincan/devlog/1950436/tincan-v4810-is-out-full-gamepad-menus-shareable-score-cards-and-unlock-progress （id 1950436，General Update，封面 `cover-1200x630.png`，Comments 开，Published；公开页 curl 200 / 30,916 B，含标题与 `Gamepad everywhere` / `Share card` / `Unlock progress` / `v48.1.0 is live`；`og:image` 为 itch 封面；项目公开页已链接） |
| 包清单 | `v481/publish/dist-manifest.json`（builtAt 2027-01-01T11:47:11.700Z）、`v481/launch/itch-html5-build/build-manifest.json`（11:47:11.830Z）**已生成** |

- 回退资产保留（不动）：v48.0.0 的 `index.v48.0.0.html`（1,076,294 字节 / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`）、`dist/TINCAN-v48.0.0.zip`（1,167,399 字节 / `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`）、Release `v48.0.0`；itch 上 v48.0.0 两包（`tincan-html5-v48.0.0.zip` 1,099,796 字节 / `CE0D4991A8962CC4071499A1DB9FF9D9A95B5AC4B610D99E819543433B70DA7E`；`TINCAN-v48.0.0.zip` 同上）在 v48.1.0 上传后按前例删除（只保留最新两包），旧版可从 GitHub Release / Pages 回退入口取得。回退步骤见 `docs/ROLLBACK_v48.1.0.md`。

### 21.3 上线步骤（已执行，留档）

1. **发布提交（只动非 `src/` 文件）**：根 `manifest.json` name → `TINCAN 铁罐 v48.1.0`（description 同步）；`sw.js` `CACHE='tincan-v48.1.0'`、`CORE` 含 `./index.v48.1.0.html`；`index.html` 复制为 `index.v48.1.0.html`；写 `docs/project/RELEASE_RECORD_v48.1.0.md`；构建 `dist/TINCAN-v48.1.0.zip`；`git add` + `git commit`（标题 `Release TINCAN v48.1.0: full gamepad menu focus, Score Card, unlock progress & first-run hint, repo QA` 之类）并 `git push origin main`。**推送前复核** `node tools/build.mjs --check`、`node --test tools/build.test.mjs` 仍 PASS（发布提交不改 `src/` 与 `index.html`，哈希应保持 `4D47D53E…44EE` / 1,128,095 B）。
2. **等 Actions / Pages**：`smoke.yml`（`build --check` + `build.test` + `ci-smoke`，锚点已是 `v48.1.0` / `4D47D53E…44EE` / `1128095`）应为 success；Pages `built@<发布提交>`。
3. **GitHub Release**：`gh release create v48.1.0 dist/TINCAN-v48.1.0.zip --title "TINCAN v48.1.0" --notes-file docs/RELEASE_NOTES_v48.1.0.md`（Latest，非 draft / 非 prerelease）；记录资产字节数与 digest（`sha256:…`）。
4. **itch**：打包 `tincan-html5-v48.1.0.zip`（`index.html` 重命名/内容即候选 + `vendor/three.min.js` + `manifest.json` + `icons/` 等，沿用 v48.0.0 的打包口径）；编辑页上传 HTML5 包（勾「该文件将在浏览器中运行」）与 `TINCAN-v48.1.0.zip`（Executable，Win/Linux/macOS）；删除 `tincan-html5-v48.0.0.zip` 与 `TINCAN-v48.0.0.zip`；粘贴页面描述 v7（按 21.1 要点改写 `New in v48.1.0` 段与 `Play it your way` 的手柄段）、更新下载与安装说明；发 Devlog（General Update，封面 `cover-1200x630.png`）；刷新 itch 截图（可选：手柄焦点环、成绩卡、模式面板底部进度）。F5 刷新核对持久。
5. **线上核验**：Pages `index.html` / `index.v48.1.0.html` 200 且为 1,128,095 B / `4D47D53E…44EE`；`index.v48.0.0.html` 仍 200；`manifest.json` name 为 v48.1.0；`sw.js` `CACHE='tincan-v48.1.0'`、`CORE` 含 `./index.v48.1.0.html`；Release 资产 digest 与本地一致；线上真机冒烟（`?auto=1&gl=1&wave=1&seed=43&lang=en` 等）零异常；itch 公开页 curl 含 `TINCAN-v48.1.0.zip` / `New in v48.1.0` 等、不含 v48.0.0 包名；itch 页内试玩点「Run game」可见 v48.1.0 特征（标题 / 结算屏「成绩卡」chip / 模式面板底部进度）。
6. **回填**：把 21.2 / 21.4 的「待回填」逐项写入本文件与 `docs/project/RELEASE_RECORD_v48.1.0.md`，`docs: record v48.1.0 release` 提交推送（不改 `index.html` / `src/` / `dist/`）；如发布被用户取消，保持本节「发布进行中」并注明取消原因。

### 21.4 线上核验

- **GitHub Actions**：run `53134158660`（`smoke.yml`，headSha `27e17d18798b34025449b295c8a84bae8c2e3a3b`）→ **completed / success**；Pages **built@27e17d18798b34025449b295c8a84bae8c2e3a3b**。
- **GitHub Pages 线上**（curl 走 Clash 代理）：`index.html` **200 / 1,128,095 B / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`**；`index.v48.1.0.html` **200 / 同字节同哈希**；`index.v48.0.0.html` **200 / 1,076,294 B / `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`**（回退入口仍可用）；`manifest.json` name **「TINCAN 铁罐 v48.1.0」**；`sw.js` **`CACHE='tincan-v48.1.0'`、`CORE` 含 `./index.v48.1.0.html`**；`dist/TINCAN-v48.1.0.zip` **200 / 1,215,716 B / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`**；`docs/RELEASE_NOTES_v48.1.0.md` **200**；`package.json` 200 / `48.1.0`。
- **GitHub Release**：`v48.1.0`（**Latest** / 非 draft / 非 prerelease，target **`27e17d18798b34025449b295c8a84bae8c2e3a3b`**，published 2027-01-01T11:53:00Z；说明 = `docs/RELEASE_NOTES_v48.1.0.md` 18,342 字符，回填前版本）；资产 `TINCAN-v48.1.0.zip` **1,215,716 字节**、digest **`sha256:5d177fb52216413e0273cd62bd8a8e9b6c67ca96874319ebb50e0338156b508c`**（与本地一致）；仓库描述 **已更新 v48.1.0**（full gamepad menus, 1200×630 shareable score cards, unlock progress; Daily Challenge 2.0, Weekly, Boss Rush, Endless）。
- **线上真机冒烟**（`v481/shared/live-check-v481.mjs`，`https://blueskyfpnd.github.io/TINCAN/?auto=1&gl=1&wave=1&seed=43&lang=en`）：**`mode=play`、`wave=1`、`ver=v48.1.0`、`lang=en`、`title=TINCAN v48.1.0`、`renderGL=true`、`sw=true`、`exceptions=[]`、`consoleErrors=[]`**；截图 `v481/shared/live-v48.1-en.png`（821,479 B）。
- **itch 编辑页**：`tincan-html5-v48.1.0.zip` 上传 Success（2027-01-01 11:49:00 UTC，已勾「该文件将在浏览器中运行」）；`TINCAN-v48.1.0.zip` 上传 Success（11:49:44 UTC，Executable，Win/Linux/macOS 三平台已勾、未勾 browser play）；旧 `tincan-html5-v48.0.0.zip`、`TINCAN-v48.0.0.zip` 已删除（弹窗勾确认后 Delete）；描述 v7 与安装说明已保存；截图追加 5 张（`ux-06-modes-unlocked.png` 38,223 B / `ux-07-modes-en.png` 42,853 B / `ux-01-over-daily-chip.png` 111,844 B / `over-normal-focus-reset.png` 93,201 B / `ux-card-daily.png` 843,820 B，均 < 3 MB），保存后 F5 为 15 张（原 10 张保留）；F5 核对：新描述 / 新包名 / 新安装说明 / 新 Devlog 均在，`tincan-html5-v48.0.0.zip` / `TINCAN-v48.0.0.zip` / `同一份 v48.0.0` / `v48.0.0 browser build` 均 0 次；公开页 curl 200 含 `TINCAN-v48.1.0.zip` / `New in v48.1.0` / `Gamepad everywhere` / `Share card` / `html_embed_widget` / `Run game`，顶部提示「新增5张图片」。
- **itch 页内试玩**：公开页点「Run game」→ 加载出标题界面（TINCAN 铁罐、继续 · 第 65 波 / 开始战斗 / 每日挑战 / 改装车间 / 设置 / 成就 / 战绩 / HEAT 0 / 镜头档 / 选择起点）；iframe 即本次上传的 `tincan-html5-v48.1.0.zip`（其 `index.html` 与已校验的 1,128,095 B / `4D47D53E…44EE` 逐字节相同，同一入口在 Pages 真机冒烟读出 `ver=v48.1.0`）。**未在 itch iframe 内交互走到结算屏 / 模式面板**（以包字节 + Pages 同入口冒烟代替）。
- **文档回填**：本 §21、`docs/project/RELEASE_RECORD_v48.1.0.md` 与各 v48.1.0 文档的发布数据经 `docs: record v48.1.0 release` 提交推送（不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`）；线上 `index.html` 二次核对仍为 1,128,095 B / `4D47D53E…44EE`（见 `RELEASE_RECORD_v48.1.0.md` 文末补记）。

---

## 22. v49.0.0 上线记录（发布进行中）

> 状态：**发布候选（local-ready），尚未上线**。本地 `main` 已含 v49.0.0 全部候选内容，候选内容基线 `f160f03`（未 push）；**用户尚未说「发布」**——Release `v49.0.0`、GitHub Pages、itch 两包 / 描述 v8 / 安装说明 / Devlog 一律**待回填**。发布方收到明确「发布」后按 §22.3 执行，并把本节的「待回填」逐项写入。
> 版本 **v49.0.0** · 发布日 2027-01-01 · 类型：内容/玩法包（a 自定义挑战码 UGC + c 进化/合成）。候选入口 `index.html`（发布时另存 `index.v49.0.0.html`），**1,163,215 字节**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`（**63 个 src 模块**，scriptBytes 1,161,653，18,923 行；`<title>TINCAN · 铁罐 v49.0.0</title>`、`VER='v49.0.0'`；指纹以 HEAD `f160f03` 为准，若 QA 修复导致变化由发布方收尾同步）。
> 提交链：`f051594`（v48.1.0 收尾）→ `fadf2b5`（v49 D0：`60-v49-evolve` / `61-v49-custom` 占位，`60-main-loop` → `62-main-loop`）→ `a5a0303` + `19b0e0f`（evolve 线）→ `9c73dd3`（custom 线）→ `b3f6d04`（merge evolve）→ `a97e0d2`（merge custom）→ `1dbb11e`（浮层副标题同步 custom）→ `f160f03`（bump v49.0.0 + ci-smoke 锚点）→ **发布提交：待回填**。基线 v48.1.0（发布提交 `27e17d1`，入口 `index.v48.1.0.html` 1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，61 模块）。

### 22.1 这一版写进页面描述的要点（页面描述 v7 → v8）

- **进化/合成（Evolution / Fusion）**（`src/js/60-v49-evolve.js`，147 行 / 8,132 B）：22 条升级线中取 16 条组成 **8 条进化配方**——两条源线都达到配方等级时，**选卡（`clickCard`）后自动判定**并触发：一次性把效果写进 `P` / `S` → `clampStats()` → 两条源线**满级封存**（不再进抽卡池、从 pins 移除）→ 记录 `S.evos` → toast「进化！{名}」→ 金色 ring（不写 `flashA`）；每局每条只一次、幂等；自然对局一次选卡至多 1 条。8 条：弹幕风暴 `barrage`（束流 Lv4 + 穿甲弹 Lv3 → 弹丸 +2 · 穿透 +2 · 散射再减半 · 弹速 +15%）、相位壁垒 `phasewall`（相位护盾 Lv3 + 相位校准 Lv2 → 无敌 +1.2 s · 暴击 +10% · 每波回复 +1）、钢铁堡垒 `fortress`（附加装甲 Lv4 + 战地维修 Lv3 → 生命上限 +3 并回满 · 每波回复 +1 · 无敌 +0.6 s）、磁轨炮 `railgun`（长管炮 Lv5 + 磁轨加速 Lv2 → 弹速 ×1.25 · 穿透 +2 · 伤害 +2）、弹射风暴 `ricostorm`（跳弹 Lv4 + 弹射强化 Lv2 → 反弹 +3 · 弹射强化生效 · 弹丸 +1）、掠食者 `apex`（掠夺 Lv3 + 以战养战 Lv2 → 每 2 次击杀回复 1 生命 · 冲击波 +1 · 备用坦克 +1）、霰射核心 `scattercore`（双联装 Lv5 + 枪口爆破 Lv3 → 弹丸 +2 · 枪口爆破 +1 · 射击间隔 ×0.90 · 散射 ×0.75）、冰霜核心 `cryocore`（减速弹 Lv1 + 冲击波 Lv3 → 冲击波 +2 · 伤害 +1 · 暴击 +10% · 减速弹生效）。选卡屏标题下新增「**已进化 ✦ {名} · {名}**」一行；EN `Barrage Storm / Phase Bulwark / Iron Citadel / Railgun / Ricochet Storm / Apex Predator / Scatter Core / Cryo Core`；**不改** 22 张卡定义与既有数值，未触发时普通 Heat 0 与 v48.1.0 逐位一致。`S.evos` 随 `tincan.run` 存档 / 恢复并清洗（旧档缺省 `[]`）。
- **自定义挑战码 UGC（Custom Challenge Codes）**（`src/js/61-v49-custom.js`，421 行 / 17,898 B）：新码制 **`TINCAN-C-<seed7>-<meta3>-<chk4>`**（25 字符；Crockford Base32；seed 32-bit 非 0；meta 15 bit = 难度 2 bit + 词缀位图 11 bit；chk4 = `FNV-1a32('TINCAN-CUSTOM|'+payload)` 低 20 bit；手抄容忍：小写 / 空格 / 省横线 / 省 `TINCAN` 前缀 / `O→0`、`I·L→1`）。编码**种子 + 1–3 条词缀 + 难度（简单 / 普通 / 困难）**，**同码同局**（同种子、同词缀、同难度、同地图与生成队列）；固定 Heat 0、第 1 波；**不写 `tincan.run` / `tincan.history`、不动 `tincan.best`、不发徽章 / Heat 解锁 / 成就**，退出恢复难度与随机流。模式面板「输入挑战码…」浮层加高（h 186→340）：保留输入框 / 确认 / 取消 / 内联错误，新增 **本周精选 3 档**（`精选 1 · 简单 · 1 词缀` / `精选 2 · 普通 · 2 词缀` / `精选 3 · 困难 · 3 词缀`，每周一随 ISO 周轮换，纯函数确定性、离线可用）与 **随机挑战**（随机种子、1–3 词缀、当前难度）。**本码最佳**：唯一新存档键 **`tincan.custom = {v:1, best:{[code]:{score,wave,ts}}, recent:[≤8]}`**（best ≤32 码、score 大者优、同分 wave 大者优；只在 custom 结算写入一次）。结算屏：`GAME OVER` + 分数 + tag「自定义 · {code} · {难度} · 词缀 {names} · 本码最佳 {best}」+ 三按钮「再战本码 / 复制成绩 / 返回标题」+ hint「同一挑战码同一局 · 把码发给朋友比分数」；分享文本 `v49cShareText()`；成绩卡 `mode='custom'`（modeTag「自定义挑战」/ EN `Custom Challenge`，lines 含挑战码、本码最佳、到达波次、击杀、难度·词缀；PNG 仍 1200×630，文件名 `tincan-custom-<日期>-<分数>.png`）；手柄结算焦点 `reset / copy / home / card`（默认 `reset`）。
- **入口与文案**：模式面板仍 5 行，「输入挑战码…」行副标题改为「**每日回放 · 自定义挑战 · 本周精选**」（EN `Daily replays · Custom challenges · Weekly picks`）；`V48D_TXT.codeSub` 同步为「每日码回放最近 7 天 · 自定义码 TINCAN-C-XXXXXXX-XXX-XXXX」（EN 对应）；`V48D_TXT.codeHint` 同步；输入 `TINCAN-YYYYMMDD-XXXX` 仍走每日 / 回放，输入 `TINCAN-C-…` 走自定义。文案 `V49C_TXT` / `EN_V49C` + `EN_V49E`（18 条）整串并入 `EN`；EN 下无汉字。
- **兼容性**：既有数值零改动（22 卡 / 词缀 11 / 深潜 / Boss Rush 阈值 / 时间奖励 / 周常 105 周逻辑 / `OPT.keys` 9 / 设置 19 / 成就 11 / 军械库 11 件 295 均不变）；新增 localStorage 键仅 `tincan.custom`；`tincan.run` 增可选 `S.evos`（`v:2` 不变）；旧版忽略新键与新字段；无新全屏闪白、无新外部资源、不联网；模块 61 → **63**（新增 `60-v49-evolve.js` / `61-v49-custom.js`，原 `60-main-loop.js` → `62-main-loop.js`）；PWA 缓存名发布时 `tincan-v48.1.0` → **`tincan-v49.0.0`**（候选仓库根 `manifest.json` / `sw.js` / `package.json` 仍为 v48.1.0，发布提交切换）。
- **未做 / 已知限制（写入页面描述的边界）**：进化只在选卡路径触发（开局保底 / 起步补发不触发）；源线满级封存后不可再抽；含军械库卡的配方受持有门控；无独立「进化图鉴 / 说明屏」；平衡为设计值未真人校准；自定义码只编码 seed + 词缀 + 难度（不是防伪 / 防作弊），无昵称 / 无后端 / 无排行榜，好友互发靠复制文本 / 成绩卡；本周精选按本地日期 ISO 周轮换；自定义局不写续玩档（刷新重开）、不写战绩 / 不发成就徽章；挑战码浮层仍是 HTML DOM、手柄不覆盖输入与精选行点击；浮层高度 340，极小视口（高度约 <364）可能溢出（以合并后 r1 实测为准）；`qa_v49_*` 不在 CI；v48.1 / v48 既有边界继承。完整清单见 `docs/KNOWN_LIMITATIONS_v49.0.0.md`。

### 22.2 发布物命名（全部待回填，由发布方在「发布」后写入）

| 项 | 值 |
|---|---|
| 发布提交 | **待回填**（候选内容基线 `f160f03`；只动根 `manifest.json`（name → `TINCAN 铁罐 v49.0.0`）/ `sw.js`（`CACHE='tincan-v49.0.0'`、`CORE` 含 `./index.v49.0.0.html`）/ `package.json.version`（`49.0.0`）/ `index.v49.0.0.html` / `dist/TINCAN-v49.0.0.zip` / `docs/project/RELEASE_RECORD_v49.0.0.md`，不改 `src/` 与 `index.html`） |
| 入口 `index.html` / `index.v49.0.0.html` | 候选 **1,163,215 字节**，SHA-256 `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`（63 模块，scriptBytes 1,161,653）；副本字节 / 哈希**待回填** |
| `dist/TINCAN-v49.0.0.zip`（离线包 / Release 资产） | **待回填**（字节数 / SHA-256 / 条目数 / 未压缩字节 / Release digest） |
| `tincan-html5-v49.0.0.zip`（itch 页内试玩包） | **待回填**（字节数 / SHA-256 / 条目数 / 未压缩字节 / 上传时间 / 已勾「该文件将在浏览器中运行」） |
| 页面描述 | v8：**待回填**（`v49/launch/ITCH_DESCRIPTION_v8.html` 字符数 / 字节数 / 行数；公开页 curl 核对 `TINCAN-v49.0.0.zip`、`New in v49.0.0`、旧包名 0 次） |
| 下载与安装说明 | v49.0.0：**待回填**（`TINCAN-v49.0.0.zip`、`index.v49.0.0.html`） |
| Devlog | **待回填**（标题 / id / URL / 封面 / 公开页 curl 结果） |
| 包清单 | **待回填**（`v49/publish/dist-manifest.json`、`v49/launch/itch-html5-build/build-manifest.json` builtAt） |

- 回退资产保留（不动）：v48.1.0 的 `index.v48.1.0.html`（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`）、itch `tincan-html5-v48.1.0.zip`（1,143,697 字节 / `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`）、GitHub Release `v48.1.0`；itch 上更早包按前例只保留最新两包（以实际执行为准）；完整回退步骤见 `docs/ROLLBACK_v49.0.0.md`。

### 22.3 上线步骤（Lead / 用户执行；当前未执行）

1. **确认**：用户明确说「发布」后才开始；在此之前保持「发布候选（local-ready）」，不 push、不建 Release、不动 itch。
2. **发布提交（只动非 `src/` 文件）**：根 `manifest.json` name → `TINCAN 铁罐 v49.0.0`（description 同步）；`sw.js` `CACHE='tincan-v49.0.0'`、`CORE` 含 `./index.v49.0.0.html`；`package.json.version` → `49.0.0`；`index.html` 复制为 `index.v49.0.0.html`；写 `docs/project/RELEASE_RECORD_v49.0.0.md`；构建 `dist/TINCAN-v49.0.0.zip`（沿用 v48.1.0 打包口径，17 条目）；`git add` + `git commit`（标题 `Release TINCAN v49.0.0: evolutions & custom challenge codes …` 之类）并 `git push origin main`。**推送前复核** `node tools/build.mjs --check`、`node --test tools/build.test.mjs` 仍 PASS（发布提交不改 `src/` 与 `index.html`，哈希应保持 `92A62861…3605` / 1,163,215 B）。
3. **等 Actions / Pages**：`smoke.yml`（`build --check` + `build.test` + `ci-smoke`，锚点已是 `v49.0.0` / `92A62861…3605` / `1163215`）应为 success；Pages `built@<发布提交>`。
4. **GitHub Release**：`gh release create v49.0.0 dist/TINCAN-v49.0.0.zip --title "TINCAN v49.0.0" --notes-file docs/RELEASE_NOTES_v49.0.0.md`（Latest，非 draft / 非 prerelease）；记录资产字节数与 digest（`sha256:…`）。
5. **itch**：打包 `tincan-html5-v49.0.0.zip`（`index.html` 即候选 + `vendor/three.min.js` + `manifest.json` + `icons/` 等，沿用 v48.1.0 打包口径）；编辑页上传 HTML5 包（勾「该文件将在浏览器中运行」）与 `TINCAN-v49.0.0.zip`（Executable，Win/Linux/macOS）；按前例删除上一版两包（以实际为准）；粘贴页面描述 v8（按 22.1 要点改写 `New in v49.0.0` 段：进化/合成、自定义挑战码、本周精选、本码最佳、成绩卡 custom、浮层 / 结算 / 手柄）；更新下载与安装说明；发 Devlog（General Update，封面 `cover-1200x630.png`）；刷新 itch 截图（可选：选卡屏「已进化」行、自定义挑战浮层、custom 结算屏、成绩卡 custom）。
6. **线上核验 + 回填**：按 22.4 逐项核验，把 22.2 / 22.4 的「待回填」写入本文件、`docs/project/RELEASE_RECORD_v49.0.0.md`、`docs/RELEASE_NOTES_v49.0.0.md`、`docs/CHANGELOG_v49.0.0.md`、`docs/ROLLBACK_v49.0.0.md`、`docs/perf/PERF_SUMMARY_v49.0.0.md`、`README.md` / `README.en.md` 的 v49 段，`docs: record v49.0.0 release` 提交推送（不改 `index.html` / `src/` / `dist/`）。

### 22.4 线上核验（全部待回填）

- **GitHub Actions**：run id / 状态 / headSha —— **待回填**；Pages built@ —— **待回填**。
- **GitHub Pages 线上**：`index.html` / `index.v49.0.0.html` 的 HTTP 状态 / 字节 / SHA-256（期望 200 / 1,163,215 B / `92A6286107874791B3D6A44FB4B3096B766FF437AA56E44334216C4B9A5B3605`）；`index.v48.1.0.html` 仍 200（回退入口）；`manifest.json` name「TINCAN 铁罐 v49.0.0」；`sw.js` `CACHE='tincan-v49.0.0'`、`CORE` 含 `./index.v49.0.0.html`；`dist/TINCAN-v49.0.0.zip` 200 / 字节 / SHA；`docs/RELEASE_NOTES_v49.0.0.md` 200；`package.json` 200 / `49.0.0` —— **待回填**。
- **GitHub Release**：`v49.0.0`（Latest / 非 draft / 非 prerelease / target 发布提交 / published 时间 / 说明字符数）；资产 `TINCAN-v49.0.0.zip` 字节数与 digest —— **待回填**。
- **线上真机冒烟**（`?auto=1&gl=1&wave=1&seed=43&lang=en` 等）：`mode=play`、`wave=1`、`ver=v49.0.0`、`lang=en`、`title=TINCAN v49.0.0`、`renderGL=true`、`sw=true`、`exceptions=[]`、`consoleErrors=[]`；截图路径与字节 —— **待回填**。
- **itch 编辑页 / 公开页 / 页内试玩**：两包上传结果与时间、旧包删除、描述 v8 与安装说明保存后的 F5 核对、公开页 curl（含 `TINCAN-v49.0.0.zip` / `New in v49.0.0` 等）、页内试玩可见 v49 特征（标题 `v49.0.0` / 选卡屏「已进化」行 / 浮层「本周精选」与「随机挑战」/ custom 结算与成绩卡）—— **待回填**。
- **文档回填**：本节与各 v49.0.0 文档的发布数据经 `docs: record v49.0.0 release` 提交推送后，线上 `index.html` 二次核对字节与哈希不变 —— **待回填**。

---

## 23. v49.1.0 上线记录（已上线）

> 状态：**已上线（2027-01-01）**。用户 23:03「可以，先发布」→ 23:04 发布提交 `decef21` 并 push（`f051594..decef21 main -> main`）；GitHub Pages、GitHub Release `v49.1.0`、itch 均已上线 v49.1.0。Actions `smoke` run **53156106581**（headSha `decef219e4ce14fc3c94bff516926c5998f1c6e0`，created 2027-01-01T15:05:31Z）completed / success；`pages build and deployment` run **53156105198** success；Pages `built@decef21`（created_at 15:05:30Z、updated_at 15:06:20Z、build_type legacy）；Release `v49.1.0` Latest（published 2027-01-01T15:06:53Z）；itch 两包上传 Success、描述 v8 / 安装说明 / Devlog `1951468` / 截图 3 张 / 页内 Run game 均已核验。
> 版本 **v49.1.0** · 发布日 2027-01-01 · 类型：体验补丁「自由视角：yaw + 俯仰双轴 360°」（纯视觉）+ 全部 v49.0.0 内容（进化/合成 8 条 + 自定义挑战码 UGC）。
> 发布提交：**`decef219e4ce14fc3c94bff516926c5998f1c6e0`**（`decef21`）`Release TINCAN v49.1.0: 360-degree free-look camera (yaw + pitch, underside view), evolutions & custom challenge codes, daily 2.0, weekly, Boss Rush, endless, gamepad menus` —— 5 files changed +19,243/−7：`manifest.json` / `sw.js` / `package.json` / `index.v49.1.0.html`（新增）/ `dist/TINCAN-v49.1.0.zip`（新增）；**不改 `src/` 与 `index.html`**；已 push `f051594..decef21 main -> main`。候选内容基线 `93c7e07`。
> 入口 `index.html` = `index.v49.1.0.html`：**1,180,252 字节**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`（**64 个 src 模块**，scriptBytes 1,178,690，19,202 行；`<title>TINCAN · 铁罐 v49.1.0</title>`、`VER='v49.1.0'`；两文件逐字节相等）。
> 提交链：`f051594`（v48.1.0 收尾）→ v49.0.0 内容包（未单独发布）：`fadf2b5` → `a5a0303` → `19b0e0f` → `9c73dd3` → `b3f6d04` → `a97e0d2` → `1dbb11e` → `f160f03`（bump v49.0.0）→ `39848a8`（v49.0.0 文档）→ v49.1 自由视角：`8948ee8`（D0 编号让位：`62-v491-freelook.js` 占位，原 `62-main-loop.js` → `63-main-loop.js`）→ `7e6145c`（自由视角实现：yaw 360° / 中键拖动 / 滚轮 / Q·E·R·T / 双击复位 / HUD / 首用提示 / yaw 滑条 360°；10 files，+554/−36）→ `c19410c`（bump v49.1.0 + ci-smoke 锚点）→ `404ef76`（dirty / `refreshView()` 收尾修正；冒烟 37/37）→ `45e3cc4`（俯仰 360°：tilt 归一 [0,360) 环绕、看板底面转台视角；GL 轨道相机 + 底面光照 + 地板 DoubleSide；2D 带符号投影 + 绝对半径 + 反序排序 + 绝对墙贴图；设置 tilt 滑条 0..360；19 files，+207/−175）→ `92331ac`（俯仰 360° 首用提示文案 + ci-smoke 锚点 + 全部文档初稿；20 files，+789/−132；freelook 冒烟 49/49）→ `93c7e07`（文档修订）→ **`decef21`（Release）** → 文档回填提交（`docs: record v49.1.0 release`）。
> 说明：**v49.0.0 从未单独发布**——§22 记录的 v49.0.0 候选指纹（1,163,215 B / `92A62861…3605` / 63 模块）只对应那个时点；其全部内容包含在本 v49.1.0 中，最终发布记录以本节为准。§22 保持其候选时点原文不动。

### 23.1 这一版写进页面描述的要点（页面描述 v7 → v8，已写入并保存上线；在 §22.1 的 v49.0.0 要点上追加「双轴 360° 自由视角」）

- **双轴 360° 自由视角（Free-Look Camera：水平 yaw 360° + 俯仰 tilt 0–360°，可翻到看板底面；纯视觉选项）**（`src/js/62-v491-freelook.js`，243 行 / 12,311 B）：对局内**鼠标中键拖动**旋转 / 俯仰（水平 1 UI px ≈ 0.38°、无角度上限、归一到 −180..+180；垂直 1 px ≈ 0.22°、**不封顶、0–360° 环绕**：0° 正俯视 → 越来越斜 → **90° 贴地平线**（侧面剪影：地面压成一条线、墙体 / 坦克立在一条水平线上）→ **90°–270° 翻到看板底面 / 背面**（180° 正底视、地图上下镜像；>180° 后高度朝屏幕下方生长）→ 270° 另一侧地平线 → 360° 回正）；**双击中键**（< 360 ms）复位到 `yaw 0° / tilt 33° / zoom 1.4×`（阻尼过渡；底面视角下也有效）；**滚轮**缩放（对局 / 选卡 / 整备，±0.1×/格，向上滚 = 放大，1.0–2.0×，触控板小步累积到 90 才跳一格）；**Q / E** 旋转（±110°/s）、**R / T** 俯仰（更俯视 / 更斜，±42°/s、360° 环绕）为固定键，仅当未被 `OPT.keys` 9 个动作占用时生效；设置「视角旋转」**−180°..+180° 全 360°**、「视角倾斜」**0–360°**（点 50% = 180°、25% = 90°；箭头 ±3° 环绕；拖动阻尼平滑）；**HUD** 底部居中两行 pill（`视角 {y}° · 倾斜 {t}° · 缩放 {z}×`，倾斜显示 0..359 取整 + 操作提示）交互后 1.2 s（复位 1.4 s）淡出；**首次进真实对局** toast 一次操作提示「新：中键拖动可 360° 旋转与俯仰（超过 90° 翻到看板底面）· 滚轮缩放 · Q/E 旋转 · R/T 俯仰 · 双击中键复位」并写 `tincan.guide.camTip=1`（`?auto=1` / `?demo=1` / `?perf=1`、demo、教学关不弹）；触屏双指手势 yaw 与 tilt 都放开到 360°；`?tilt=度` 归一 [0,360)；**保留** `V`（俯视 ↔ 等距 0↔40）与手柄右摇杆 / Back 行为；**阻尼收尾后统一 `refreshView()` 一次**（拖动 / 滚轮 / 按键过程中不整表重建）；`applyYaw` 任意角归一（`(-180,180]`）、`applyTilt` 任意角归一 `[0,360)`（接近地平线 `cos` 夹 ±0.05、`COS_TA = |COS_T|`）、yaw 与 tilt 都按最短角差插值、近目标吸附修复取整停住。**GL 底面是真实 3D 底视**（轨道相机 `up` 向量连续、地板 DoubleSide、底面光照自下而上、半球光对调 ×1.35、底面关水面反射；单面贴花 / 阴影 / 水面等平面在底面不绘制）；**2D 底面为风格化近似**（带符号投影 + 绝对半径 + 反序排序 + 墙贴图 `|lift|`）。EN `Orbit {y}° · Tilt {t}° · Zoom {z}×` / `Middle-drag orbit/tilt · Wheel zoom · Q/E rotate · R/T tilt · Double-click middle reset` / `New: middle-drag for 360° orbit and 360° tilt (past 90° flips to the underside) · wheel zoom · Q/E rotate · R/T tilt · double-click middle reset`。
- **叠加的 v49.0.0 内容（沿用 §22.1 全文）**：进化/合成 8 条（`60-v49-evolve.js`，147 行 / 8,132 B）+ 自定义挑战码 UGC（`61-v49-custom.js`，421 行 / 17,898 B；`TINCAN-C-<seed7>-<meta3>-<chk4>`、本周精选 3 档、随机挑战、`tincan.custom` 本码最佳、custom 结算 / 分享 / 成绩卡、手柄结算焦点 `reset / copy / home / card`）。
- **兼容性**：纯视觉，不改变玩法 / 随机流 / 分数 / 成就 / 续玩档；`OPT.keys` 9 动作、设置 19 行、成就 11、军械库 11 件 295、`V48_MODS` 11、`V49_EVOS` 8、`UPGS` 22 全部不变；无新全屏闪白、无新外部资源、不联网；**无新增 localStorage 键**——唯一新增字段 `tincan.guide.camTip=1`（并入既有 `tincan.guide`），`tincan.opt` 的 `yaw / tilt / zoom` 仍为原字段（默认 0 / 33 / 1.4；**`OPT.tilt` 存归一值 0..360**，旧存档 0..55 原值有效）；模块 63 → **64**（新增 `62-v491-freelook.js` 243 行 / 12,311 B，原 `62-main-loop.js` → `63-main-loop.js` 112 行 / 4,357 B；俯仰 360° 另改 GL / 2D 渲染层 `03/07/21/23/24/29/38/41/45/46/51/52`）；PWA 缓存名已由发布提交 `decef21` 由 `tincan-v48.1.0` 切到 **`tincan-v49.1.0`**（`CORE` 含 `./index.v49.1.0.html`）；根 `manifest.json`（`TINCAN 铁罐 v49.1.0`）/ `sw.js` / `package.json`（`49.1.0`）已切 v49.1.0。
- **未做 / 已知限制（写入页面描述的边界）**：中键拖动只在「对局进行中」（未暂停、非教程 / 教学浮层）生效，选卡 / 整备 / 标题 / 结算界面中键无效；滚轮缩放对局 / 选卡 / 整备生效，标题 / 结算界面无效；Q / E / R / T 固定键在 `OPT.keys` 占用时让位；**yaw 360° 无限环绕（−180..+180 归一）、tilt 0–360° 环绕**（0° 正俯视 → 90° 贴地平线 → 90°–270° 看板底面 / 背面，180° 正底视 → 270° 另一侧地平线 → 360° 回正）；**俯仰 > 90° 的底面视图是「翻面」玩具视角，不是可玩的常规作战视角**（地面压扁 / 镜像，地图在 90° / 270° 收成一条线；接近地平线 ±2.9° 内 `cos` 夹 ±0.05 为近似投影）；**2D 底面为风格化近似**（非物理精确底面遮挡 / 背面剔除），GL 底面为真实 3D 底视；缩放仍 1.0–2.0×；手柄未绑定相机操作；首次提示每浏览器一次；HUD 仅交互后短暂显示；纯视觉不改玩法；性能只在默认俯仰 33° 下测 60 s demo（wave 1–6，且不进行相机交互），未覆盖底面 / 翻面视角。v49.0.0 的已知限制（进化无独立图鉴、含军械库卡的配方受持有门控、开局保底不触发进化、自定义码无后端排行榜不防伪、custom 不写续玩 / 战绩 / 成就 / 徽章、浮层为 DOM 不被手柄覆盖、balanced 未真人校准）全部沿用。完整清单见 `docs/KNOWN_LIMITATIONS_v49.1.0.md`。

### 23.2 发布物（已回填）

| 项 | 值 |
|---|---|
| 发布提交 | **`decef219e4ce14fc3c94bff516926c5998f1c6e0`**（`decef21`）`Release TINCAN v49.1.0: 360-degree free-look camera (yaw + pitch, underside view), evolutions & custom challenge codes, daily 2.0, weekly, Boss Rush, endless, gamepad menus` —— 5 files changed +19,243/−7：`manifest.json`（name → `TINCAN 铁罐 v49.1.0`）/ `sw.js`（`CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`）/ `package.json.version`（`49.1.0`）/ `index.v49.1.0.html`（新增）/ `dist/TINCAN-v49.1.0.zip`（新增）；不改 `src/` 与 `index.html`；已 push `f051594..decef21 main -> main` |
| 入口 `index.html` / `index.v49.1.0.html` | **1,180,252 字节**，SHA-256 `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`（64 模块，scriptBytes 1,178,690，19,202 行；两文件逐字节相等；线上均 200 同字节同哈希） |
| 提交链 | `8948ee8`（v49.1 D0）→ `7e6145c`（自由视角实现，10 files，+554/−36）→ `c19410c`（bump v49.1.0 + ci-smoke 锚点）→ `404ef76`（dirty / `refreshView()` 收尾修正；冒烟 37/37）→ `45e3cc4`（俯仰 360°：tilt 归一 [0,360)、看板底面转台视角；GL 轨道相机 + 底面光照 + 地板 DoubleSide；2D 带符号投影 + 绝对半径 + 反序排序 + 绝对墙贴图；设置 tilt 滑条 0..360；19 files，+207/−175）→ `92331ac`（俯仰 360° 首用提示文案 + ci-smoke 锚点 + 全部文档初稿；20 files，+789/−132；freelook 冒烟 49/49）→ `93c7e07`（文档修订）→ **`decef21`（Release）** → 回填提交（本次 `docs: record v49.1.0 release`）；此前 v49.0.0 内容包 `fadf2b5` … `f160f03` → `39848a8` 未单独发布 |
| `dist/TINCAN-v49.1.0.zip`（离线包 / Release 资产） | **1,317,599 字节**，SHA-256 `18FEA621EE2FAD4E11372FCF216F7944D3B961B75D0040387CA9BEC2BB591007`，**17 条目**，未压缩 **3,486,836 B**；Release digest `sha256:18fea621ee2fad4e11372fcf216f7944d3b961b75d0040387ca9bec2bb591007`（与本地一致）；下载 https://github.com/BlueSkyFpnd/TINCAN/releases/download/v49.1.0/TINCAN-v49.1.0.zip ；manifest builtAt `2027-01-01T15:04:18.666Z` |
| `tincan-html5-v49.1.0.zip`（itch 页内试玩包） | **1,220,935 字节**，SHA-256 `B608E3C5725DE626211126227B995AA063337965C9E6812396C3DC5728875A7D`，**11 条目**，未压缩 **3,275,114 B**；builtAt `2027-01-01T15:04:18.804Z`；上传 **Success** `2027-01-01T15:11:35Z`（已勾「该文件将在浏览器中运行」） |
| 页面描述 | v8 已保存：`v491/launch/ITCH_DESCRIPTION_v8.html`，**35,700 字符 / 36,230 B / 156 行**；公开页 `https://cest.itch.io/tincan` curl **200 / 70,551 B**（`v491/launch/itch-public.html`）核对：`New in v49.1.0` ×1、`Free-look camera` ×2、`360° free-look` ×1、`v49.1.0` ×11、`TINCAN-v49.1.0.zip` ×3、`index.v49.1.0.html` ×2、`同一份 v49.1.0` ×1、`Evolutions` ×1、`Custom challenge codes` ×1、`TINCAN-C-` ×1、`Middle-button drag` ×2、`0–360° tilt slider` ×1、`html_embed_widget` ×1、`Run game` ×3；`TINCAN-v48.1.0.zip` ×0、`tincan-html5-v48.1.0.zip` ×0、`v48.1.0 browser build` ×0（`New in v48.1.0` ×1 为保留的旧版历史段，合法） |
| 下载与安装说明 | v49.1.0 文本已保存生效：`Play right here: click Run game at the top of this page — the v49.1.0 browser build loads in-page (no download, no account). Offline: download TINCAN-v49.1.0.zip, extract it, and open index.html (or index.v49.1.0.html) in any modern browser. No install and no account needed. … served over HTTP(S) it can also be installed as an offline PWA. … GitHub Pages: blueskyfpnd.github.io/TINCAN. What's new: the free-look camera (middle-drag to orbit and tilt a full 360°, tilt past 90° flips to the underside), 8 evolutions and custom challenge codes. Full notes in the Devlog and docs/RELEASE_NOTES_v49.1.0.md inside the ZIP.`；公开页旧 `TINCAN-v48.1.0.zip` / `index.v48.1.0.html` / `v48.1.0 browser build` 均 0 次 |
| Devlog | id **1951468**；URL https://cest.itch.io/tincan/devlog/1951468/tincan-v4910-is-out-360-free-look-camera-orbit-pitch-flip-the-board-8-evolutions-and-custom-challenge-codes ；标题 `TINCAN v49.1.0 is out — 360° free-look camera (orbit + pitch, flip the board), 8 evolutions and custom challenge codes`；类型 General Update / Announcement；封面 `cover-1200x630.png`（上传自 `v46.1/itch_assets/cover-1200x630.png`）；Comments 开；Visibility Published；公开页 curl **200 / 34,384 B**（`v491/launch/itch-devlog-1951468.html`），title `… - TINCAN by Aurora`，正文含 `TINCAN v49.1.0 is live` ×4、`What is new in v49.1.0`、`360° orbit AND 360° tilt`、`8 evolutions`、`custom challenge codes` 等；草稿 `v491/launch/DEVLOG_v49.1.0.md`、正文 HTML `v491/launch/DEVLOG_BODY_v49.1.0_EN.html`（5,024 字符 / 5,086 字节 / 19 行） |
| 包清单 | `v491/publish/dist-manifest.json` builtAt `2027-01-01T15:04:18.666Z`；`v491/launch/itch-html5-build/build-manifest.json` builtAt `2027-01-01T15:04:18.804Z` |
| 验证数字（已完成） | `build --check` PASS（bytes 1,180,252 / SHA `09CC96E8…9C8674` / modules 64）；`build.test` 5/5；`ci-smoke` **13/13**；`v491/qa/freelook-smoke.mjs` **49/49**（A–M 组）；**全套回归 r2（`v491/logs-r2/`）ALL PASS：15 个运行步骤 / 17 个套件 / 1,387 条全部通过，产品缺陷 0**——`verify-v491`（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；freelook 49/49；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64（1.3–1.5 普通 Heat0 逐字节 === v46.0.0）；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126；适配仅版本锚（v49.0.0→v49.1.0，含转义正则）与 access S5 模块数 63→64（文案列出 `62-v491-freelook` / `63-main-loop`），俯仰 360° 未导致旧断言失效，副本备份 `v491/qa-backup-v49.0.0/`；**性能官方两轮（环境空载，默认 tilt 33°，`v491/perf/raw/`）**：`v49.1-final-e` avgFps **232.72**、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 8.3 / 37.5 / 183.3 ms**、work mean/p99/max **1.59 / 2.7 / 183.2 ms**、gap mean 2.7 ms、heap max **28.25 MB**（12.73）、longtasks **6**、13,989 帧、1–6 波、pageErrors 0；`v49.1-final-f` avgFps **237.05**、**4.2 / 4.3 / 4.3 / 25.0 / 179.1 ms**、work **1.38 / 2.3 / 179.7 ms**、gap mean 2.83 ms、heap max **29.87 MB**（13.02）、longtasks **2**、14,244 帧、1–6 波、pageErrors 0；loadMs 5,238 / 5,241 → 对比基线 v49.0.0 候选 235.73 / 235.65（p99.9 37.5 / 37.5、max 204.1 / 191.7、work mean 1.68 / 1.63、heap max 29.13 / 28.05）、v48.1.0 234.37 / 235.53 → **持平、无可见回归**；俯仰 360° 前对照（`v49.1-release` / `v49.1-release-b`，1,177,626 B / `DEA63297…`）234.90 / 236.00 fps、p99.9 33.5 / 37.5 ms、work mean 1.42 / 1.41 ms、pageErrors 0 / 0；环境争用备注（不进主表）：`v49.1-final` 156.07、`-b` 127.17、`-c` 128.63、`-d` 197.02（dt p50 4.2–8.3 ms 外部 rAF 限速；work mean 1.65–1.89）。详见 `docs/perf/PERF_SUMMARY_v49.1.0.md` |

- 回退资产保留（不动）：v48.1.0 的 `index.v48.1.0.html`（1,128,095 字节 / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`，线上仍 200）、`dist/TINCAN-v48.1.0.zip`（1,215,716 字节 / `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`）、GitHub Release `v48.1.0`；**itch 上的 v48.1.0 两包（`tincan-html5-v48.1.0.zip` 1,143,697 B / `FB0F4479…DEDAD0`、`TINCAN-v48.1.0.zip`）已在 v49.1.0 发布时删除**，回退需重新回传（见 `docs/ROLLBACK_v49.1.0.md` §4）。v49.0.0 无发布资产（未发布）。

### 23.3 上线步骤（已执行，留档）

1. **确认**：2027-01-01 23:03 用户「可以，先发布」。
2. **发布提交**（已执行）：根 `manifest.json` name → `TINCAN 铁罐 v49.1.0`（description 同步）；`sw.js` `CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`；`package.json.version` → `49.1.0`；`index.html` 复制为 `index.v49.1.0.html`（1,180,252 B，逐字节相等）；构建 `dist/TINCAN-v49.1.0.zip`（17 条目）；提交 **`decef21`** 并 push（`f051594..decef21 main -> main`）。发布提交不改 `src/` 与 `index.html`，`index.html` 保持 `09CC96E8…9C8674` / 1,180,252 B。
3. **Actions / Pages**（已执行）：`smoke.yml` run **53156106581**（headSha `decef219e4ce14fc3c94bff516926c5998f1c6e0`，created 2027-01-01T15:05:31Z）completed / success；`pages build and deployment` run **53156105198** success；Pages `built@decef21`（created_at 15:05:30Z、updated_at 15:06:20Z、build_type legacy）。
4. **GitHub Release**（已执行）：`v49.1.0` **Latest**（非 draft / 非 prerelease，published `2027-01-01T15:06:53Z`，target `decef21`，name `TINCAN v49.1.0`，说明 = `docs/RELEASE_NOTES_v49.1.0.md`，`gh` body 25,548 字符）；资产 `TINCAN-v49.1.0.zip` **1,317,599 B** / digest `sha256:18fea621ee2fad4e11372fcf216f7944d3b961b75d0040387ca9bec2bb591007`（与本地一致）；仓库描述已更新为 `TINCAN 铁罐 v49.1.0 — 360° free-look camera (orbit + pitch, flip to the underside), evolutions, custom challenge codes; daily 2.0, weekly, Boss Rush, endless, gamepad menus`。
5. **itch**（已执行，编辑页 5827200）：打包 `tincan-html5-v49.1.0.zip`（11 条目）与 `TINCAN-v49.1.0.zip`（17 条目）；上传 `tincan-html5-v49.1.0.zip` **Success** `2027-01-01T15:11:35Z`（已勾「该文件将在浏览器中运行」）、`TINCAN-v49.1.0.zip` **Success** 约 `15:12Z`（Executable，Windows / Linux / Mac OS X 已勾、Android 未勾、browser play 未勾）；删除旧 `tincan-html5-v48.1.0.zip` 与 `TINCAN-v48.1.0.zip`（弹窗勾确认后 Delete），文件列表只剩 v49.1.0 两包；粘贴并保存页面描述 v8 与安装说明；发 Devlog `1951468`（General Update / Announcement，封面 `cover-1200x630.png`，Comments 开，Published）；追加 3 张截图并保存：`freelook-gl-tilt90.png`（63,847 B，GL 俯仰 90° 地平线剪影）、`freelook-gl-tilt180.png`（807,516 B，GL 俯仰 180° 看板底面）、`freelook-gl-yaw135.png`（923,425 B，GL yaw 135° 自由环绕 3D 视角），均 1258×622、<3 MB，取自 `v491/qa/shots/`；公开页新媒体 id `35696467` / `35696531` / `35696561` 均在，现共 18 张截图 + 封面。
6. **线上核验 + 回填**（已执行）：按 23.4 逐项核验；本次回填提交 **`docs: record v49.1.0 release`** 只改文档与 README（`README.md` / `README.en.md` / `docs/*_v49.1.0.md` / `docs/ENGINEERING_zh.md` / `docs/GAMEPLAY_zh.md` / `docs/ITCH_PAGE.md` §23 / `docs/project/RELEASE_RECORD_v49.1.0.md`），不改 `index.html` / `src/` / `manifest.json` / `sw.js` / `dist/`；线上 `index.html` 字节与哈希不变（1,180,252 B / `09CC96E8…9C8674`）。

### 23.4 线上核验（已完成）

- **GitHub Actions**：`smoke` run **53156106581**（headSha `decef219e4ce14fc3c94bff516926c5998f1c6e0`，created 2027-01-01T15:05:31Z）**completed / success**；`pages build and deployment` run **53156105198** **success**；Pages latest build：`status built`、commit `decef219e4ce14fc3c94bff516926c5998f1c6e0`、created_at 2027-01-01T15:05:30Z、updated_at 15:06:20Z、build_type legacy。
- **GitHub Pages 线上**（curl 2027-01-01 23:06–23:15 local，经代理）：`index.html` **200 / 1,180,252 B / `09CC96E838794DCAD49ED629952045FFCADFC97792A348852C8CE6E6CF9C8674`**；`index.v49.1.0.html` **200 / 同字节同哈希**；`index.v48.1.0.html` **200 / 1,128,095 B / `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`**（回退入口）；`manifest.json` 200 / 1,174 B，name「TINCAN 铁罐 v49.1.0」；`sw.js` 200 / 1,063 B，`CACHE='tincan-v49.1.0'`、`CORE` 含 `./index.v49.1.0.html`；`package.json` 200 / 448 B / `"version": "49.1.0"`；`dist/TINCAN-v49.1.0.zip` 200 / **1,317,599 B / `18FEA621…1007`**；`docs/RELEASE_NOTES_v49.1.0.md` 200 / 38,997 B。
- **GitHub Release**：`v49.1.0`（https://github.com/BlueSkyFpnd/TINCAN/releases/tag/v49.1.0 ）—— 列表显示 **Latest**（非 draft / 非 prerelease，published `2027-01-01T15:06:53Z`），target `decef219e4ce14fc3c94bff516926c5998f1c6e0`；name `TINCAN v49.1.0`；说明 = `docs/RELEASE_NOTES_v49.1.0.md`（body 25,548 字符）；资产 `TINCAN-v49.1.0.zip` 1,317,599 B / digest `sha256:18fea621ee2fad4e11372fcf216f7944d3b961b75d0040387ca9bec2bb591007`（与本地一致）。
- **线上真机冒烟**（`v491/shared/live-check-v491.mjs`，`https://blueskyfpnd.github.io/TINCAN/?auto=1&gl=1&wave=1&seed=43&lang=en`）：`mode=play`、`wave=1`、`score=0`、`ver=v49.1.0`、`lang=en`、`title="TINCAN v49.1.0"`、`docLang=en`、`renderGL=true`、`isDaily=false`、`heat=0`、`sw=true`、`tilt=33`、`yaw=0`、`__v491=true`；`exceptions=[]`、`consoleErrors=[]`；截图 `v491/shared/live-v49.1-en.png` 821,437 B。随后线上直接 `OPT.tilt=180; applyTilt(180); refreshView()`（俯仰 180° 看板底面）：返回 `COS_T=-1`、`SIN_T=0`、`renderGL=true`、`tilt=180`、`ver=v49.1.0`、`newExceptions=[]`、`newConsoleErrors=[]`；截图 `v491/shared/live-v49.1-tilt180.png` 801,321 B（Lead 已目检：GL 底面俯视正常，HUD 正常）。
- **itch 编辑页 / 公开页 / 页内试玩**：编辑页（5827200）上传 `tincan-html5-v49.1.0.zip` Success `2027-01-01 15:11:35 UTC`（页面显示 Today at 11:11 PM），已勾「该文件将在浏览器中运行」；`TINCAN-v49.1.0.zip` Success（Today at 11:12 PM，约 15:12 UTC），Executable，Windows / Linux / Mac OS X 已勾，Android 未勾，browser play 未勾；旧 `tincan-html5-v48.1.0.zip` / `TINCAN-v48.1.0.zip` 已删除，F5 与公开页核对旧包名 0 次；描述 v8 与安装说明已保存并 F5 核对生效；公开页 curl 200 / 70,551 B（核对项见 23.2）；页内点 **Run game** → 加载 TINCAN 标题界面（继续 · 第 65 波 / 开始战斗 / 每日挑战 / 改装车间 / 设置 / 成就 / 战绩 / 镜头按钮 / HEAT 0 等），唯一勾选「该文件将在浏览器中运行」的包为 `tincan-html5-v49.1.0.zip`（确认页内即 v49.1.0 新包；**未在 iframe 内读取 VER 文本**，记录为「页内加载标题界面可见；浏览器播放包唯一且为 v49.1.0」）。
- **文档回填**：本节与各 v49.1.0 文档的发布数据经本次回填提交 **`docs: record v49.1.0 release`** 写入并推送（只动文档与 README）；回填提交 **`dcaaf3f`**（`dcaaf3fd902a4417824dee27ae74e828a0d25b2b`）已推送（`decef21..dcaaf3f`）；其 Actions `smoke` run **53158727470** success、`pages build and deployment` run **53158726236** success、Pages `built@dcaaf3f`（updated_at 2027-01-01T15:28:35Z）；回填后线上 `index.html` / `index.v49.1.0.html` 仍为 200 / 1,180,252 B / `09CC96E8…9C8674`（二次核对不变）。

## 24. v49.1.1 起仅 GitHub：itch 同步暂停（itch 侧无动作）

> 状态：**自 v49.1.1 起 itch.io 同步暂停**——**v49.1.0 是 itch 上最后一个同步版本**；v49.1.1（2027-01-02，体验补丁「视角止血」：R3 相机语义 + 附带修复）**已发布，且只发 GitHub**（GitHub Release / GitHub Pages / 文档；**本次上线 itch 完全未动**——无上传、无描述 / 安装说明 / Devlog / 截图改动）。v49.1.1 上线实数：发布提交 `54d1e53`（`54d1e536746fa99c118b292ea941a5d7e3948c1a`，5 files changed +19,360/−7，push `f490181..54d1e53 main -> main`）；Actions `smoke` run `53170322093` success、`pages build and deployment` run `53170320422` success、Pages `built@54d1e53`（updated_at 2027-01-01T17:05:13Z）；GitHub Release `v49.1.1` **Latest**（published 2027-01-01T17:06:09Z，body 25,603 字符，资产 `TINCAN-v49.1.1.zip` 1,332,122 B / digest `sha256:b2ecf697b36dcedd17563f92e2f92b70ed7570ad7a4bd2eb9048881a69c40023`）；线上 `index.html` / `index.v49.1.1.html` 200 / 1,189,091 B / `74886648D043DA62D4B491765F593F49C23C8939390318F7C33B7129A67F8EC4`，`dist/TINCAN-v49.1.1.zip` 200 / 1,332,122 B / `B2ECF697…0023`；线上真机冒烟 `ver=v49.1.1` / `tiltMax=85` / 0 异常（`setTarget('tilt',120)` → 85、`showcaseEnter()` → 180 / `COS_T=−1` / GL `camY=−1800` / `up.y=0`、`showcaseExit()` → 85）。逐项实数与核验见 `docs/project/RELEASE_RECORD_v49.1.1.md`「发布后核验」与 `docs/RELEASE_NOTES_v49.1.1.md`「发布物（已回填）」。文档回填提交 `5f2b0fa`（`5f2b0faf67ce7cbc0a5926fb672db4a1f1e921bd`，Actions smoke `53171184473` / pages `53171181901`，Pages `built@5f2b0fa` updated_at 2027-01-01T17:12:14Z）推送后线上二次核对不变（`index.html` / `index.v49.1.1.html` 仍 200 / 1,189,091 B / `74886648…F8EC4`）。**本节无 itch 上线动作、无 itch 侧遗留占位**（§22 旧的 20 处占位为历史候选时点原文，保持不动）。

### 24.1 用户决定（2027-01-02）

- 用户原话：「**itch.io 的同步版本更新就到这里吧…之后一段时间的版本我们同步到 GitHub 上就行了。itch.io 的话，等我再说明。**」
- 结论：**itch.io 的同步版本更新到 v49.1.0 为止**（v49.1.0 是 itch 上最后一个同步版本）；**自 v49.1.1 起后续版本只发 GitHub**；**itch.io 何时恢复同步、恢复后从哪个版本开始，待用户另行说明**（在用户另行说明前，任何后续版本都不更新 itch）。

### 24.2 v49.1.1 的 itch 处理（一律不动作）

- 不上传 / 不新建 / 不删除任何 itch 文件；**不更新页面描述**（保持 v8：`v491/launch/ITCH_DESCRIPTION_v8.html`，35,700 字符 / 36,230 B / 156 行）；**不更新下载与安装说明**；**不发 Devlog**（最新仍为 `1951468`）；**不追加 / 不删除截图**（保持 18 张 + 封面）；不改 itch 编辑页（5827200）的任何字段。
- itch 现状保持 v49.1.0：页内 Run game 加载 `tincan-html5-v49.1.0.zip`（1,220,935 B / `B608E3C5…5A7D`，11 条目）；离线包 `TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621…1007`，17 条目）；Devlog `1951468`（Published）；公开页 <https://cest.itch.io/tincan> 。详见 §23（**§23 及以前保持原文不动**）。
- **itch 上的版本落后于 GitHub Pages**（itch 为 v49.1.0；GitHub Pages 现为 v49.1.1，2027-01-02 上线）——这是用户决定后的预期状态，itch 页面的描述 / 安装说明不再声明新版本号，不会添加「已停止同步」之类的 itch 侧改动（除非用户另行说明）。

### 24.3 回退 / 恢复口径

- **回退 v49.1.1（GitHub）时 itch 无需任何动作**：itch 停留 v49.1.0；`docs/ROLLBACK_v49.1.1.md` 的 §2 已注明「不触碰 itch」。
- **若将来用户说明恢复 itch 同步**：由发布负责人按届时最新版本重新打包 `tincan-html5-<ver>.zip`（浏览器播放包）与 `TINCAN-<ver>.zip`（Executable）、上传（勾「将在浏览器中运行」）、删除旧的 v49.1.0 两包、更新页面描述 / 安装说明 / Devlog / 截图，并把记录追加为新的一节；具体以用户届时的说明为准。
- 更早的 itch 上线记录：§23（v49.1.0，最后一个同步版本，已上线）、§22（v49.0.0 未单独发布，候选时点原文）、§21（v48.1.0 已上线）……均不改写。

## 25. v49.2.0 仍仅 GitHub（itch 停留 v49.1.0，无动作）

> 状态：**v49.2.0（体验补丁「2.5D 打磨」，2027-01-02）已发布 GitHub（发布提交 `4d5a3ab`；GitHub Pages / GitHub Release `v49.2.0` 已上线），且只发 GitHub**；按用户规则（2027-01-02：「itch.io 的同步版本更新就到这里吧…之后一段时间的版本我们同步到 GitHub 上就行了。itch.io 的话，等我再说明。」），**v49.2.0 只发 GitHub（GitHub Release / GitHub Pages / 文档），itch 仍暂停同步、无任何动作**——**itch 停留 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch）。v49.2.0 发布实数（发布提交 `4d5a3ab` / Actions `53175213124`、`53175211707` / Pages `built@4d5a3ab` / GitHub Release `v49.2.0` Latest published 2027-01-01T17:45:37Z / 线上冒烟 `ver=v49.2.0` 0 异常 / `index.v49.2.0.html` = 1,199,241 B / `dist/TINCAN-v49.2.0.zip` 1,355,170 B / `89B3EFE8…FA65` / 回填提交 `docs: record v49.2.0 release` 已由 Lead commit/push（`eb261fe`））已回填到 `docs/RELEASE_NOTES_v49.2.0.md`、`docs/project/RELEASE_RECORD_v49.2.0.md` 与 `README.md`。**§24 及以前保持原文不动。**

### 25.1 口径（继承 §24 用户决定）

- 用户 2027-01-02 决定（原文见 §24.1）：**itch.io 的同步版本更新到 v49.1.0 为止**，v49.1.0 是 itch 上最后一个同步版本；**自 v49.1.1 起后续版本只发 GitHub**；itch.io 何时恢复同步、恢复后从哪个版本开始，**待用户另行说明**。
- 在用户另行说明前，**v49.2.0 不更新 itch**：不上传 / 不新建 / 不删除任何 itch 文件；**不更新页面描述**（保持 v8：`v491/launch/ITCH_DESCRIPTION_v8.html`，35,700 字符 / 36,230 B / 156 行）；不更新下载与安装说明；不发 Devlog（最新仍为 `1951468`）；不追加 / 不删除截图（保持 18 张 + 封面）；不改 itch 编辑页（5827200）的任何字段。
- v49.2.0 的 GitHub 发布类字段已回填到 `docs/RELEASE_NOTES_v49.2.0.md`、`docs/CHANGELOG_v49.2.0.md`、`docs/KNOWN_LIMITATIONS_v49.2.0.md`、`docs/ROLLBACK_v49.2.0.md`、`docs/project/RELEASE_RECORD_v49.2.0.md`、`docs/perf/PERF_SUMMARY_v49.2.0.md` 与 `README.md` / `README.en.md`；**itch 侧无任何遗留占位**。

### 25.2 itch 现状（保持 v49.1.0，未动）

- 页内 Run game 加载 `tincan-html5-v49.1.0.zip`（1,220,935 B / `B608E3C5725DE626211126227B995AA063337965C9E6812396C3DC5728875A7D`，11 条目）；离线包 `TINCAN-v49.1.0.zip`（1,317,599 B / `18FEA621EE2FAD4E11372FCF216F7944D3B961B75D0040387CA9BEC2BB591007`，17 条目）；页面描述 v8；Devlog `1951468`（Published）；18 张截图 + 封面；公开页 <https://cest.itch.io/tincan> 。详见 §23（**§23 及以前保持原文不动**）。
- **itch 上的版本落后于 GitHub Pages 是预期状态**（itch 为 v49.1.0；GitHub Pages 现为 v49.2.0，2027-01-02 上线）——用户决定后 itch 页面的描述 / 安装说明不再声明新版本号，也不添加「已停止同步」之类的 itch 侧改动（除非用户另行说明）。
- **v49.2.0 明确没有 itch 包 / itch 包名 / itch 上传动作**；也不存在 `tincan-html5-v49.2.0.zip`。

### 25.3 回退 / 恢复口径

- **回退 v49.2.0（GitHub）时 itch 无需任何动作**：itch 停留 v49.1.0；`docs/ROLLBACK_v49.2.0.md` 已注明「不触碰 itch」。回退目标为 v49.1.1（GitHub）或更早时，itch 仍是 v49.1.0，不变。
- **若将来用户说明恢复 itch 同步**：由发布负责人按届时最新版本重新打包 `tincan-html5-<ver>.zip`（浏览器播放包）与 `TINCAN-<ver>.zip`（Executable）、上传（勾「将在浏览器中运行」）、删除旧的 v49.1.0 两包、更新页面描述 / 安装说明 / Devlog / 截图，并把记录追加为新的一节；具体以用户届时的说明为准。
- 更早的 itch 记录：§24（v49.1.1 起仅 GitHub，itch 同步暂停）、§23（v49.1.0，最后一个同步版本，已上线）、§22（v49.0.0 未单独发布，候选时点原文）、§21（v48.1.0 已上线）……均不改写。
