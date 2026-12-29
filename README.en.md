# TINCAN

> A top-down tank roguelite in a single HTML file: build one tank, clear waves, draft upgrade cards, break the Fortress BOSS, and see how long you can last.
> Current release: **v46.1.0** (2026-12-30; English + Simplified Chinese) · single-player · offline-friendly · single-file HTML.

TINCAN is a top-down tank roguelite about "building your own tank and surviving random waves". It ships with five themes, five wave archetypes, a Fortress BOSS every 10th wave, three difficulties, 5-card upgrade drafts, an 8-slot Workshop, autosave, and a Canvas2D fallback for WebGL-less devices.

## Play now

- **Play in your browser (GitHub Pages)**: <https://blueskyfpnd.github.io/TINCAN/> — serves `index.html` (v46.1.0, Chinese + English; switch via Settings → Language).
- **itch.io page**: <https://cest.itch.io/tincan> — free download of the same v46.1.0 build (plus cover, gameplay GIFs and screenshots).
- **Download the release package**: [`dist/TINCAN-v46.1.0.zip`](dist/TINCAN-v46.1.0.zip) — size and SHA-256 are recorded in the GitHub Release `v46.1.0` and in `docs/project/RELEASE_RECORD_v46.1.0.md`. Extract and open `index.v46.1.0.html`. The previous package `dist/TINCAN-v44.1.0.zip` (541,510 bytes, SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`, 14 entries) is kept for rollback.
- **Run from the repository**: open `index.html` directly, or serve the repository over HTTP for PWA/offline caching:

```powershell
python -m http.server 8080
# then open http://127.0.0.1:8080/index.html
```

## Controls

| Action | Key / input |
|---|---|
| Move | `W A S D` or arrow keys |
| Aim / fire | Mouse aim, hold **left button** |
| Dash (brief invulnerability, passes through bullets) | `Shift` or **right mouse button** (≈1.15s cooldown) |
| Toggle view (top-down ↔ isometric) | `V` |
| Pause / Settings | `P` / `Esc` |
| Scanline filter | `C` |
| Fullscreen | `F` |
| Language | Settings → **Language** (中文 / English; applies immediately and is remembered) |

**Touch (landscape):** drag the left half to move; double-tap the left half to dash; hold and drag the right half to aim and fire; two fingers in the upper gesture zone to rotate / tilt / zoom the camera. On-screen buttons handle pause, view toggle and menus.

## What's in v46.1.0

### Core game (since v44.1.0)

- **Five themes** rotating every 5 waves: Wilds → Forge → Mire → Ruins → Sandstone.
- **Five wave archetypes** (Normal, Rush, Siege, Sniper, Heavy) plus the **Fortress** wave every 10th wave.
- **Fortress BOSS** with two phases: telegraphed charges and volleys, then **Core Overload** (Easy 40% / Normal 50% / Hard 60% HP) — pauses, then alternates ring barrages and fan volleys while side turrets fire independently. Clearing a BOSS wave grants 3 card drafts in a row.
- **Three difficulties** (Easy / Normal / Hard) and **three performance tiers** (Low / Medium / High); **WebGL 3D (Three.js)** by default with automatic **Canvas2D 2D** fallback (`?gl=0` forces 2D, `?gl=1` forces 3D).
- **Upgrade cards**: 18 upgrade lines stackable to Lv 13; draft 1 of 5 per cleared wave; free unlimited **Reroll**; **lock up to 5** cards so they always appear in future drafts; filler cards Loot (+150 score) and Repair Kit (full HP).
- **Workshop**: 8 slots — Hull, Turret, Ammo, Armor, Tracks, Engine, Gadget, Decal — 69 options and 10 paint colours for colour-capable slots, with a live preview.
- **Revives & continuing**: 3 spare tanks to start; revive in place at full HP with brief invulnerability; game over offers Resume Wave N (resets the wave, keeps upgrades and score, +2 revives) or Back to Title. Pause → Restart Wave resets the current wave and refills HP.
- **Autosave & resume** in `localStorage` (`tincan.run`); old-version saves stay compatible.
- **PWA offline**: installable when served over HTTP(S) after the first visit; `file://` play works fully but cannot install a service worker.
- **Keyboard + mouse** and **touch (landscape)**; settings include SFX/music volume, screen shake, scanline filter, joystick visibility, aim assist, UI scale, camera zoom/tilt/rotation, tint, theme colour strength, performance tier, 3D toggle and difficulty.
- **v44.1.0 visual polish**: warm short muzzle-flash core, heavy/BOSS damage smoke (driven by real HP loss), dash dust trail for fast enemies, low-contrast tread marks from the player's tank.

### New in v46.1.0

- **English + Simplified Chinese UI, switchable at runtime.**
  - Settings → **Language** toggles 中文 ⇄ English; the change applies on the next frame and is saved in `localStorage['tincan.lang']`.
  - Default language is **Chinese** (existing players see no change). `<html lang>` and `document.title` follow the selected language.
  - QA/URL override: append `?lang=en` or `?lang=zh` to the page URL (overrides the stored setting for that page load only).
  - All visible text is localised: title, settings, Workshop, tutorial and coach overlays, upgrade cards, BOSS banners, result screens, hints, toasts — including the v46 additions below. Technical strings (shader comments, debug hook names, save keys) stay as-is.
- **Daily Challenge** (title → Daily Challenge):
  - Always starts at Wave 1 with **Normal** difficulty, seeded by the local date (same day, same run).
  - Tracks **Today's Best**, runs and last score locally (`tincan.daily`); resets when the local date changes.
  - Daily runs do **not** touch the normal resume save (`tincan.run`) or the normal best score (`tincan.best`).
  - The daily game-over screen shows Daily Challenge · Today's Best, "New Daily Record" when beaten, and buttons **Restart Today's Challenge** / **Back to Title**.
- **Achievements** — 9 badges, unlocked permanently in `tincan.ach`, with a small top-left toast and an Achievements panel on the title screen:

  | Badge (EN) | 中文 | Requirement |
  |---|---|---|
  | First Victory | 首战告捷 | Clear a full wave for the first time |
  | Iron Wall Recruit | 铁壁新兵 | Reach Wave 5 without using a revive |
  | Ten-Wave Veteran | 十波老兵 | Reach Wave 10 |
  | Fortress Breaker | 要塞克星 | Defeat a BOSS for the first time |
  | Century Slayer | 百人斩 | Defeat 100 enemies in total |
  | Full Firepower | 火力全开 | Score 5000 in a single run |
  | Refit Master | 改装大师 | Collect 5 upgrade cards in a single run |
  | Daily Routine | 每日一练 | Complete a Daily Challenge |
  | Twenty-Wave Ace | 二十连捷 | Reach Wave 20 |

- **Records (Battle Log)** — the last 10 completed runs (normal and daily), with date, mode, wave, score, kills and difficulty, shown in a title-screen panel and stored in `tincan.history`.
- **Performance fix (P0)** — breaking a brick no longer triggers a full floor rebake and O(n²) decoration rebuild inside the combat frame (`floorSig` is now keyed by `S.wave`). In a 60 s live test (2560×1600, RTX 4060 Laptop D3D11) p99.9 dropped from 141.7–237.5 ms to **41.7 ms** and average FPS rose from 183.6–206.8 to **228.4**. Between-wave theme rebuilds (≈260–383 ms in the prep screen) remain; see `docs/perf/PERF_REPORT_v46.md`. The trade-off is a 5 px wall-root AO tint left until the wave ends (A/B pixel diff max 9/255, invisible in practice).
- Title screen now uses two button rows: Resume / Start Battle / Daily Challenge on the first, Workshop / Settings / Achievements / Records on the second.
- **v46.1.0 hardening & performance** — Daily runs hide wave-jump controls; the "no revive" flag persists across a resumed normal run; `tincan.daily.hist` keeps the last 7 daily records; the daily result screen adds a **Copy Result** button and a 7-Day Best line. Theme floor/detail caches, quadratic-free `glBuildDeco` selection, a dirty-checked `glUpdateWalls` and deco geometry caching cut the between-wave rebuild from 367–381 ms to **56–64 ms** max (avgFps ≈236, p99.9 33–37 ms) with visuals equivalent to v46.0.0.

## Repository structure

```text
index.v46.1.0.html / index.html   playable entry, v46.1.0 (Chinese + English)
index.v44.1.0.html          previous release entry (kept for rollback)
manifest.json / sw.js / icons/   PWA manifest (v46.1.0), service worker (cache tincan-v46.1.0), icons
vendor/                     vendored Three.js + license (THREE-LICENSE.txt)
dist/                       release ZIPs: TINCAN-v46.1.0.zip (current) and TINCAN-v44.1.0.zip (rollback)
docs/                       release notes, changelog, known limitations, rollback, gameplay (zh),
                            perf/PERF_REPORT_v46.md, screenshots/, ITCH_PAGE.md, project records, QA summaries
README.en.md                this file
LICENSE                     MIT License
source/                     frozen FX inputs and integration inputs (read-only reference)
tools/                      build / integration / QA scripts, ci-smoke.mjs (headless smoke)
reports/                    packaged evidence summaries
.github/workflows/smoke.yml GitHub Actions headless smoke on push
```

The English dictionary is inlined into `index.html` (no extra network asset). It is generated from a `zh → en` table and checked by a verification script; extraction and verification tools live with the localisation workflow (see the release's i18n folder if shipped).

## Verification & hashes

**v46.1.0 release (2026-12-30)**

- `index.html` / `index.v46.1.0.html`: **846,193 bytes**, SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`.
  Built from the accepted v46.1.0 candidate (Stream A daily challenge / achievements / records, 811,541 bytes, SHA-256 `6C256F15C604FEBDFBB0153946A787237AA3AAEBCA919F1BE05B425AA96FAC26`) plus the English/Chinese localisation layer and the one-line P0 performance fix (`floorSig` keyed by `S.wave` instead of the grid hash). The post-merge bilingual QA was re-run and stayed at 132/132 PASS; 60 s live perf re-check: avgFps 228.36, p99.9 41.7 ms, max 383.3 ms, zero page errors.
- Performance before/after (60 s live, 2560×1600, Chrome 159, RTX 4060 Laptop D3D11, `demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`, seed 43): baseline 3 clean rounds avgFps 183.6–206.8, p99.9 141.7–237.5 ms, max 333–358 ms; after fix avgFps 228.36, p99.9 41.7 ms, max 383.3 ms (remaining long frames are mostly the between-wave theme rebuild, ≈260–383 ms, 5 times per 60 s). Full report: `docs/perf/PERF_REPORT_v46.md`.
- Localisation checks: extraction found **383 unique Chinese literals** (410 occurrences) in the final file; **364 translatable** entries are all translated (19 internal strings — 14 GLSL shader comments, 3 internal art-direction names, 1 runtime document-title prefix, 1 language endonym — are intentionally not translated). `verify.mjs`: **ERROR 0 / WARN 37, RESULT: PASS** (warning classes: width estimates for long sentences, fragment whitespace, duplicate English words for distinct Chinese keys).
- Bilingual runtime QA (headless Chromium, 1280×720 desktop + 844×390 narrow + 390×844 portrait): **132/132 PASS**, including
  - English mode: every captured `fillText` text across title, Workshop (8 tabs), tutorial, coach, hints, pause, card draft, pins, between-wave screen, BOSS banners, daily/normal game-over, Achievements, Records, toasts, narrow/portrait — **no Chinese characters**, no `cnFit` overflow, no page exceptions or console errors;
  - language switch via a real click on the Settings row: immediate, persisted in `localStorage['tincan.lang']`, `document.title` and `<html lang>` updated; switching back to Chinese restores the Chinese UI;
  - Chinese mode title text set identical to the unmodified v46.1.0 candidate; normal mode `?auto=1&gl=1&wave=1&seed=43` enters `play` with zero errors in both Chinese and English, and the default (no stored language) is Chinese.
- Release-owner steps completed for v46.1.0: `manifest.json` / `sw.js` bumped to v46.1.0 (cache `tincan-v46.1.0`, start URL `./index.html`), `dist/TINCAN-v46.1.0.zip` assembled, GitHub Pages updated, GitHub Release `v46.1.0` published with the zip asset, and `tools/ci-smoke.mjs` expected version / SHA-256 / byte count updated to v46.1.0.
- The itch.io page is live: https://cest.itch.io/tincan (free download of TINCAN-v46.1.0.zip).

**v44.1.0 (previous public release, 2026-12-20)**

- `dist/TINCAN-v44.1.0.zip`: 541,510 bytes, SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`, 14 entries.
- Entry `index.v44.1.0.html` / `index.html`: 790,615 bytes, SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`.
- Final-package independent QA: PASS WITH NOTES (see `docs/qa/`); integration art review: PASS WITH NOTES (see `docs/project/`).

## Known limitations (disclosed honestly)

- **Localisation QA environment**: runtime QA was performed in Chromium-based headless browsers (WebGL on + fallback path compiled in). Other modern browsers are expected to work but were not exhaustively re-tested for text layout.
- **English line lengths**: the UI auto-shrinks text to fit; a few long English sentences (tutorial rows, hint bar) render at small font sizes, and the Workshop's English descriptions use a narrower thumbnail area than the Chinese layout. No overflow was detected in QA at the tested viewports (1230×720, 840×450, 390×844 logical; 1.0× DPR).
- **Settings headers** `SETTINGS` / `PAUSED` on the pause panel remain English in both languages (existing game style); in English mode the duplicate right-hand language label is hidden.
- **Daily Challenge is local-only**: no leaderboard, no cloud sync; the "today" record is overwritten when the local date changes; results and achievements are tied to this browser/origin. Wave-jump and between-wave wave chips remain usable inside a daily run (the run score is still recorded only as a local daily result).
- **Achievement edge case**: the "no revive" flag is per-run; resuming a run from a save after a refresh resets the flag (the Wave 5 condition still requires reaching Wave 5 in the resumed run).
- **Performance after v46 P0 fix**: the brick-break spikes are gone; between-wave theme rebuilds in the prep screen still take ≈260–383 ms (≈5 times per 60 s; the next suggested steps P1/P2 are in `docs/perf/PERF_REPORT_v46.md`). Tests cover the default art with waves 1→6 only; all five themes, long sessions, low-end devices and mobile were not re-measured after the fix. Inherited v44.1.0 FX WARNs remain (muzzle first-use compile margin ≈0.4 ms, tread warm-up ≈+562.8 ms once, damage/dash visual boundaries); full 36-run/long-session/VRAM coverage is not closed. See `docs/KNOWN_LIMITATIONS_v46.1.0.md`.
- **PWA**: offline install requires HTTP(S) (or localhost); `file://` play is fully functional but cannot register a service worker. Installed v44.1.0 PWAs fetch the new service worker (`tincan-v46.1.0`) on the next online visit; a reload may be needed to switch to v46.
- **Daily/achievement panels** are Canvas overlays without scrolling; they are sized for up to 9 achievements and 10 records.

## License

- **MIT License** — © 2026 BlueSkyFpnd. Free to use, copy, modify, merge, publish, distribute, sublicense and/or sell; keep the copyright and permission notice. Provided "as is", without warranty.
- `vendor/three.min.js` — Three.js r147, MIT © 2010–2022 three.js authors, see `vendor/THREE-LICENSE.txt`.

## Credits

- **TINCAN Team** — design, programming, art direction, procedural art and synthesised audio. GitHub: [BlueSkyFpnd](https://github.com/BlueSkyFpnd)
- **Three.js** — r147 (vendored), MIT.
- v46 contributions: Stream A (daily challenge, achievements, records), Stream B (English localisation, language switch, bilingual QA), Stream C (performance investigation & release verification), coordinated by the project lead.

## Links

- Play: <https://blueskyfpnd.github.io/TINCAN/>
- Source: <https://github.com/BlueSkyFpnd/TINCAN>
- Issues: <https://github.com/BlueSkyFpnd/TINCAN/issues>
