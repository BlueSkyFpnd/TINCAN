# TINCAN

> A top-down tank roguelite in a single HTML file: build one tank, clear waves, draft upgrade cards, break the Fortress BOSS, and see how long you can last.
> Current release: **v47.0.0** (2026-12-30; English + Simplified Chinese) · single-player · offline-friendly · single-file HTML.

TINCAN is a top-down tank roguelite about "building your own tank and surviving random waves". It ships with five themes, five wave archetypes, a Fortress BOSS every 10th wave, three difficulties, 5-card upgrade drafts, an 8-slot Workshop, autosave, and a Canvas2D fallback for WebGL-less devices.

## Play now

- **Play in your browser (GitHub Pages)**: <https://blueskyfpnd.github.io/TINCAN/> — serves `index.html` (v47.0.0, Chinese + English; switch via Settings → Language).
- **itch.io page**: <https://cest.itch.io/tincan> — free download of the same v47.0.0 build and an in-page HTML5 build (plus cover, gameplay GIFs and screenshots).
- **Download the release package**: [`dist/TINCAN-v47.0.0.zip`](dist/TINCAN-v47.0.0.zip) — size and SHA-256 are recorded in the GitHub Release `v47.0.0` and in `docs/project/RELEASE_RECORD_v47.0.0.md`. Extract and open `index.html` (or `index.v47.0.0.html`).
- **Kept for rollback**: `index.v46.1.0.html` (846,193 bytes, SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`), `dist/TINCAN-v46.1.0.zip`, `index.v44.1.0.html` and `dist/TINCAN-v44.1.0.zip` (541,510 bytes, SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`). See `docs/ROLLBACK_v47.0.0.md`.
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

## What's new in v47.0.0

### Themed bosses — first two

- **Forge · Slag Tyrant** (waves 10, 60, 110…): a 9-bolt wide, slow fan; **Vent Eruption** ground zones (a white ring closes for ~1.10 s, then the spot explodes for 1 damage and fires 6 slow ring bolts; in phase 2 the ring is 0.95 s and 8 bolts follow; 3 spots in both phases); phase 2 alternates the ring barrage with the 9-bolt fan while side turrets keep firing. Core Overload threshold is unchanged: 40% / 50% / 60% of HP on Easy / Normal / Hard.
- **Ruins · Ruin Bastion** (waves 20, 70, 120…): **frontal plating** takes ×0.65 damage from the front and ×1.25 from the rear (splash, thorns, muzzle blast and ramming are neutral); plating is stripped in phase 2. **Siege lances**: 420 px red/white dashed lines that track you in real time — 2 lines in phase 1, 3 in phase 2 — then fire fast heavy shells. **Falling rubble** ground zones: 3 in phase 1, 4 in phase 2. It keeps its distance (< 240 retreats, 240–360 sidesteps, ≥ 360 closes in). Rotate behind it in phase 1; phase 2 rings (8 / 12 / 16 bolts) alternate with triple lances.
- The other three themes (Wilds, Mire, Sandstone) still use the existing Fortress Colossus (fallback), with numbers and RNG identical to v46.1.0.
- New ground-zone system (`bossZones`, max 6, saved with the run); all new attacks telegraph at least 0.85 s on Normal and 0.70 s on Hard (based on the base difficulty).

### Between-wave events

- **Schedule**: waves 7, 12, 17, 22, 27… (every 5 waves from wave 7; never on multiples of 10). The type is a pure hash of `(run seed, wave)` — it does not consume the main random stream — and the same rule applies to the Daily Challenge. Events are embedded in the refit screen and do not re-roll on resume.
- **Supply Cache** (pick one): **Repair** — restore 2 HP (at full HP: +100 score); **Refit buff** — next wave only: move speed +12%, fire rate +10%, hit invulnerability +0.4 s (reverted exactly afterwards); **Salvage** — +200 score; or leave.
- **Shrine (simplified)** (pick one): **Blood** — max HP −1 (disabled at max HP ≤ 2; current HP is clamped to [1, max HP]); **Gold** — costs `clamp(floor(score × 0.12), 150, 500)` (disabled below 150 score); or leave. Either sacrifice grants one extra regular 5-card draft; its cards come from an isolated random stream, so the choice never shifts the main stream.
- **Not in this build**: Elite Bounty (deferred). `evtOfferType` deterministically downgrades it to Cache / Shrine; `S.bounty` / `S.bonusPicks` exist only as save-pipeline fields (always null / 0 in play).

### Heat 1–10 (Ascension)

- **Unlock**: defeat the Wave 30 Fortress BOSS in a non-daily run on any base difficulty (Easy / Normal / Hard). Old records with `wave ≥ 31` are granted retroactively.
- Heat stacks on top of the base difficulty; after unlocking, tiers 1–10 are all selectable. **Daily Challenge is always Heat 0.**
- **Each tier adds** (cumulative):

| Heat | Name | Adds |
|---|---|---|
| 1 | Ember | Enemy bullet speed +6% · enemy fire interval −4% |
| 2 | Sear | Enemy move speed +5% · enemies per wave +5% · enemy cap +1 per 2 Heat |
| 3 | Quench | Elite guarantee: every 6th enemy carries an affix (rotating, no RNG) · affixes start 1 wave earlier · affix chance +10% |
| 4 | Overload | Enemy HP +8% · enemy bullet damage tiers arrive 4 waves earlier |
| 5 | Shortfall | Card picks 5→4 · BOSS rewards 3→2 |
| 6 | Chokehold | Enemy fire interval −5% more · sniper/BOSS charge telegraph −10% · affix chance +20% (cap 36%) |
| 7 | Scorched | No heal every 3 waves · start with 1 fewer spare tank |
| 8 | White Heat | BOSS Core Overload threshold +8% · BOSS HP +10% |
| 9 | Execution | Elite guarantee every 4th enemy · BOSS waves add 1 shielded Heavy |
| 10 | Meltdown | Enemy bullet speed +8% more · enemy count +8% more · enemy speed +4% more · affix cap 42% · Fortress escort multiplier 0.60→0.80 |

- **Records**: at Heat ≥ 1, best scores go to `tincan.asc.best[h]`; `tincan.best` keeps its meaning (Heat 0 / non-daily only). Record entries carry a `heat` field and show e.g. `Hard · H7`; HUD, result screen and records show Heat; the title screen gains a HEAT selector (locked state shows "未解锁" / locked).
- **Iron Badges & Armory (MVP)**: Iron Badges come from every one-time source in the design table (achievements, BOSS 20/30, reaching waves 30/50, Heat-related achievements, etc.) plus **+5** for the first Daily Challenge result of each day; existing saves migrate from achievements and records. The **Armory** is a tab inside the Achievements panel and has 5 items (95 badges total): Livery · Rust Gold (10), Livery · Aurora (10), Glass Cannon (20; +2 damage, −1 max HP, max level 3), Hull · Forgeheart (25; +2 max HP, −10% speed, "Afterheat": if you start a wave at 1 HP, heal 1), Rail Feed (30; +35% bullet speed, +1 pierce, −10% fire rate, max level 3). No existing 69 parts, 18 upgrade lines or 10 paint colours are locked.
- **Achievements 9 → 11**: `asc_first` "First Flame" (defeat any Fortress BOSS at Heat ≥ 1) and `asc_melt` "Meltdown Runner" (defeat the Wave 20 Fortress BOSS at Heat 10).
- **Saves**: new keys `tincan.asc` and `tincan.meta`; `tincan.run.S` gains optional fields `runSeed / evt / pickMode / buff / bounty / bonusPicks / heat` and top-level `bossZones` (≤ 6 entries). Old saves are safe (missing fields default cleanly); v46.1.0 ignores the unknown fields.

Full details: [docs/RELEASE_NOTES_v47.0.0.md](docs/RELEASE_NOTES_v47.0.0.md) and [docs/CHANGELOG_v47.0.0.md](docs/CHANGELOG_v47.0.0.md) (Chinese).

## What's in v46.1.0 and earlier (history)

### Core game (since v44.1.0)

- **Five themes** rotating every 5 waves: Wilds → Forge → Mire → Ruins → Sandstone.
- **Five wave archetypes** (Normal, Rush, Siege, Sniper, Heavy) plus the **Fortress** wave every 10th wave.
- **Fortress BOSS** with two phases: telegraphed charges and volleys, then **Core Overload** (Easy 40% / Normal 50% / Hard 60% HP) — pauses, then alternates ring barrages and fan volleys while side turrets fire independently. Clearing a BOSS wave grants 3 card drafts in a row. Since v47.0.0 the Forge and Ruins Fortresses are themed variants (Slag Tyrant, Ruin Bastion).
- **Three difficulties** (Easy / Normal / Hard; v47 adds optional Heat 1–10 on top) and **three performance tiers** (Low / Medium / High); **WebGL 3D (Three.js)** by default with automatic **Canvas2D 2D** fallback (`?gl=0` forces 2D, `?gl=1` forces 3D).
- **Upgrade cards**: 18 base upgrade lines stackable to Lv 13 (2 more unlockable through the Armory in v47); draft 1 of 5 per cleared wave; free unlimited **Reroll**; **lock up to 5** cards so they always appear in future drafts; filler cards Loot (+150 score) and Repair Kit (full HP).
- **Workshop**: 8 slots — Hull, Turret, Ammo, Armor, Tracks, Engine, Gadget, Decal — 69 options and 10 paint colours for colour-capable slots (v47 Armory adds 1 hull and 2 liveries), with a live preview.
- **Revives & continuing**: 3 spare tanks to start; revive in place at full HP with brief invulnerability; game over offers Resume Wave N (resets the wave, keeps upgrades and score, +2 revives) or Back to Title. Pause → Restart Wave resets the current wave and refills HP.
- **Autosave & resume** in `localStorage` (`tincan.run`); old-version saves stay compatible.
- **PWA offline**: installable when served over HTTP(S) after the first visit; `file://` play works fully but cannot install a service worker.
- **Keyboard + mouse** and **touch (landscape)**; settings include SFX/music volume, screen shake, scanline filter, joystick visibility, aim assist, UI scale, camera zoom/tilt/rotation, tint, theme colour strength, performance tier, 3D toggle, difficulty and language.
- **v44.1.0 visual polish**: warm short muzzle-flash core, heavy/BOSS damage smoke (driven by real HP loss), dash dust trail for fast enemies, low-contrast tread marks from the player's tank.

### New in v46.1.0

- **English + Simplified Chinese UI, switchable at runtime.**
  - Settings → **Language** toggles 中文 ⇄ English; the change applies on the next frame and is saved in `localStorage['tincan.lang']`.
  - Default language is **Chinese** (existing players see no change). `<html lang>` and `document.title` follow the selected language.
  - QA/URL override: append `?lang=en` or `?lang=zh` to the page URL (overrides the stored setting for that page load only).
- **Daily Challenge** (title → Daily Challenge):
  - Always starts at Wave 1 with **Normal** difficulty, seeded by the local date (same day, same run).
  - Tracks **Today's Best**, runs and last score locally (`tincan.daily`); resets when the local date changes.
  - Daily runs do **not** touch the normal resume save (`tincan.run`) or the normal best score (`tincan.best`).
  - v46.1.0 hardening: wave-jumping is disabled inside a daily run; the "no revive" flag persists across a resumed normal run; `tincan.daily.hist` keeps the last 7 daily records; the daily result screen adds a **Copy Result** button and a **7-Day Best** line.
- **Achievements** — 11 badges (9 introduced in v46.0, 2 added in v47.0), unlocked permanently in `tincan.ach`, with a small top-left toast and an Achievements panel on the title screen:

  | Badge (EN) | 中文 | Requirement | Since |
  |---|---|---|---|
  | First Victory | 首战告捷 | Clear a full wave for the first time | v46 |
  | Iron Wall Recruit | 铁壁新兵 | Reach Wave 5 without using a revive | v46 |
  | Ten-Wave Veteran | 十波老兵 | Reach Wave 10 | v46 |
  | Fortress Breaker | 要塞克星 | Defeat a BOSS for the first time | v46 |
  | Century Slayer | 百人斩 | Defeat 100 enemies in total | v46 |
  | Full Firepower | 火力全开 | Score 5000 in a single run | v46 |
  | Refit Master | 改装大师 | Collect 5 upgrade cards in a single run | v46 |
  | Daily Routine | 每日一练 | Complete a Daily Challenge | v46 |
  | Twenty-Wave Ace | 二十连捷 | Reach Wave 20 | v46 |
  | First Flame | 初燃 | Defeat any Fortress BOSS at Heat ≥ 1 | v47 |
  | Meltdown Runner | 熔毁行者 | Defeat the Wave 20 Fortress BOSS at Heat 10 | v47 |

- **Records (Battle Log)** — the last 10 completed runs (normal and daily), with date, mode, wave, score, kills and difficulty, shown in a title-screen panel and stored in `tincan.history`. v47 adds the Heat field and shows e.g. `Hard · H7`.
- **Performance P0** — breaking a brick no longer triggers a full floor rebake and O(n²) decoration rebuild inside the combat frame (`floorSig` is now keyed by `S.wave`). In a 60 s live test (2560×1600, RTX 4060 Laptop D3D11) p99.9 dropped from 141.7–237.5 ms to **41.7 ms** and average FPS rose from 183.6–206.8 to **228.4**.
- **v46.1.0 performance P1/P2** — theme floor/detail caches, quadratic-free `glBuildDeco`, dirty-checked `glUpdateWalls`, deco geometry caching cut the between-wave rebuild from 367–381 ms to **56–64 ms** max (avgFps ≈236, p99.9 33–37 ms) with visuals equivalent to v46.0.0. The cost was a slightly longer first load (+0.2–0.3 s) and ~23.5 MB of CPU canvas/texture cache.
- Title screen uses two button rows: Resume / Start Battle / Daily Challenge on the first, Workshop / Settings / Achievements / Records on the second; v47 adds the HEAT selector.

## Repository structure

```text
index.v47.0.0.html / index.html   playable entry, v47.0.0 (Chinese + English)
index.v46.1.0.html          previous release entry (kept for rollback)
index.v44.1.0.html          earlier release entry (kept for rollback)
src/                        modular source (E): template.html + manifest.json + snapshot.json + 56 ordered modules in js/
tools/build.mjs             src/ → single-file index.html builder (--check / --out / --list / --no-syntax)
tools/build.test.mjs        build snapshot / consistency tests (node --test, T1–T5)
manifest.json / sw.js / icons/   PWA manifest (v47.0.0), service worker (cache tincan-v47.0.0), icons
vendor/                     vendored Three.js + license (THREE-LICENSE.txt)
dist/                       release ZIPs: TINCAN-v47.0.0.zip (current), TINCAN-v46.1.0.zip and TINCAN-v44.1.0.zip (rollback)
docs/                       release notes, changelog, known limitations, rollback, gameplay (zh),
                            perf/PERF_REPORT_v46.md, screenshots/, ITCH_PAGE.md, project records, QA summaries
                            ENGINEERING_zh.md (engineering structure, build checks, module map, conventions; Chinese)
README.en.md                this file
LICENSE                     MIT License
source/                     frozen FX inputs and integration inputs (read-only reference)
tools/                      build / integration / QA scripts, ci-smoke.mjs (headless smoke)
reports/                    packaged evidence summaries
.github/workflows/smoke.yml GitHub Actions headless smoke on push
```

The English dictionary is inlined into `index.html` (no extra network asset); v47 additions use separate dictionaries (`EN_V47B`, `EN_V47E`, `V47_TXT` + `EN_V47`) merged into the same lookup.

## Source layout & build (E)

The v47.0.0 inline script (933,624 B, 14,761 lines) now lives in `src/` as 56 ordered fragment modules (`src/js/00-core.js … 55-main-loop.js`) plus the page shell `src/template.html` and the ordered module list `src/manifest.json`. `tools/build.mjs` concatenates the fragments in manifest order and substitutes the single `@@TINCAN_SCRIPT_INNER@@` marker, so the build still produces one single-file `index.html` — byte-for-byte identical to the pre-split release (structure only: no behaviour, number or copy changes). Parallel work can edit separate module files instead of running 3-way merges over one 14.7k-line inline script.

```powershell
cd github-publish
node tools/build.mjs                    # rebuild index.html and refresh src/snapshot.json
node tools/build.mjs --check            # verify index.html == build from src (byte-for-byte)
node tools/build.mjs --list             # print the 56 modules (duty + real byte size)
node tools/build.mjs --out=tmp/x.html   # write elsewhere (leaves index.html and snapshot untouched)
node --test tools/build.test.mjs        # T1–T5 build snapshot / consistency tests
```

- **Edit `src/`, never hand-edit `index.html`** (it is a build artifact; `--check` and CI reject drift). Commit `src/` together with the rebuilt `index.html`.
- New modules must be registered in `src/manifest.json` (sequential two-digit prefixes; appending at the end is recommended) and must start on a top-level boundary, contain no `</script` literal and end with LF.
- Version bump: change `<title>` in `src/template.html` and `VER` in `src/js/00-core.js`, then rebuild (`src/snapshot.json` is rewritten); also sync `version` in `src/manifest.json` and the pinned version in T4 of `tools/build.test.mjs`, plus the usual release constants (root `manifest.json`, `sw.js`, `tools/ci-smoke.mjs`).
- Module map (56-row table), "common change → which file", troubleshooting and full conventions: `docs/ENGINEERING_zh.md` (Chinese).

## Verification & hashes

**v47.0.0 release (2026-12-30)**

- **Source/build consistency (E)**: CI now runs `node tools/build.mjs --check` and `node --test tools/build.test.mjs` (T1–T5: index.html == build from src, deterministic build, manifest ↔ src/js, snapshot drift, assembled-script syntax) before the headless smoke, so `src/` ↔ `index.html` consistency is checked on every push alongside the smoke anchors; the rebuilt file is byte-identical to the pre-split release (935,186 B, `77F1F78F…E6FE`).

- `index.html` / `index.v47.0.0.html`: **935,186 bytes**, SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`. Built from the merged v47.0.0 candidate (themed bosses + between-wave events + Heat/Armory, `v47/merge/`) plus the R-01 fix (`v47BDiffIdx()` now keys off the base difficulty, restoring the Normal-difficulty telegraph floor at Heat 6/10).
- `dist/TINCAN-v47.0.0.zip`: size and SHA-256 in `docs/project/RELEASE_RECORD_v47.0.0.md` and GitHub Release `v47.0.0`.
- Automated checks on the final release: `v47/eng/verify-v47.mjs` **ALL PASS** — daily-challenge QA **87/87**, bilingual i18n QA **132/132**, CI smoke **PASS=13 WARN=0 FAIL=0**. Feature/integration QA **408/409** (boss 56/56, meta 199/199, integration 64/64, events 89/90 — the single FAIL is a test-fixture false positive from a stale `tincan.pins` entry across pages, not a product defect).
- Performance, 60 s live (2560×1600, RTX 4060 Laptop, `demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`, seed 43): avgFps **236.16**, p99.9 **33.4 ms**, max **175 ms** (a single outside-callback stall; work 1.5 ms), pageErrors **0**, reached wave 7 (including the wave-7 event wave). v46.1.0 baseline: 236.08 / 37.5 ms / 200.2 ms. Between-wave event panel max frame **4.1 ms**, BOSS refit **3.6 ms**; Heat 10 / Heat 0 pure-logic cost ×1.16.
- Release-owner steps (Lead): `manifest.json` (name `TINCAN 铁罐 v47.0.0`), `sw.js` (cache `tincan-v47.0.0`, CORE includes `./index.v47.0.0.html`), `tools/ci-smoke.mjs` anchors (v47.0.0 / `77F1F78F…E6FE` / 935186), `dist/TINCAN-v47.0.0.zip`, GitHub Pages, GitHub Release `v47.0.0`, and the itch HTML5/offline packages (`tincan-html5-v47.0.0.zip` / `TINCAN-v47.0.0.zip`).

**v46.1.0 (previous release, 2026-12-30)**

- `index.v46.1.0.html`: 846,193 bytes, SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`; `dist/TINCAN-v46.1.0.zip`: 930,036 bytes, SHA-256 `F26A541FDEA6BB7354442F25C99F36A42F3173347C649F735E6E402ADE680BDF`.
- Daily QA 87/87, i18n QA 132/132, CI smoke PASS=13; 60 s live avgFps 236.08, p99.9 37.5 ms. Details: `docs/project/RELEASE_RECORD_v46.1.0.md`.

**v44.1.0 (earlier public release, 2026-12-20)**

- `dist/TINCAN-v44.1.0.zip`: 541,510 bytes, SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`, 14 entries.
- Entry `index.v44.1.0.html`: 790,615 bytes, SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`.

## Known limitations (disclosed honestly)

- **v47 scope boundaries**: only Forge and Ruins have themed bosses — Wilds, Mire and Sandstone still fall back to the Fortress Colossus. Elite Bounty (P1) and the craft 3-pick (P2) are not implemented; the Armory has 5 MVP items (6 phase-2 items are not in this build); no TTK balance pass was run; mobile / low-end devices were not tested; the 60 s performance run did not cover frame-by-frame Wave 10 BOSS combat.
- **v47 verification note**: the single FAIL in feature/integration QA (events E4) is a test-fixture false positive (`tincan.pins` leaking across pages), not a product defect. New English text passed automated checks with zero Chinese characters remaining, but the English UI as a whole has not been reviewed by a native speaker.
- **English line lengths**: the UI auto-shrinks text to fit; a few long English sentences render at small font sizes. No overflow was detected in QA at the tested viewports (1230×720, 840×450, 390×844 logical; 1.0× DPR).
- **Settings headers** `SETTINGS` / `PAUSED` on the pause panel remain English in both languages (existing game style).
- **Daily Challenge is local-only**: no leaderboard, no cloud sync; `tincan.daily.hist` keeps the last 7 days; daily runs do not write `tincan.run` and restart on refresh; the Daily Challenge is always Heat 0.
- **PWA**: offline install requires HTTP(S) (or localhost); the installed service worker cache moves from `tincan-v46.1.0` / `tincan-v47.0.0` as versions ship — a reload may be needed after an update.
- **Performance (v46.1+ / v47)**: between-wave refits still pause for 56–64 ms per occurrence in the v46.1 measurements; a ~23.5 MB CPU canvas/texture cache and a +0.2–0.3 s first load remain. Tests cover the default art with a limited wave range; all five themes, long sessions, low-end devices and mobile were not re-measured. Inherited v44.1.0 FX WARNs remain (muzzle first-use compile margin ≈0.4 ms, tread warm-up ≈+562.8 ms once, damage/dash visual boundaries); full 36-run/long-session/VRAM coverage is not closed.
- **Full v47 disclosures**: `docs/KNOWN_LIMITATIONS_v47.0.0.md`; inherited items: `docs/KNOWN_LIMITATIONS_v46.1.0.md`.

## License

- **MIT License** — © 2026 BlueSkyFpnd. Free to use, copy, modify, merge, publish, distribute, sublicense and/or sell; keep the copyright and permission notice. Provided "as is", without warranty.
- `vendor/three.min.js` — Three.js r147, MIT © 2010–2022 three.js authors, see `vendor/THREE-LICENSE.txt`.

## Credits

- **TINCAN Team** — design, programming, art direction, procedural art and synthesised audio. GitHub: [BlueSkyFpnd](https://github.com/BlueSkyFpnd)
- **Three.js** — r147 (vendored), MIT.
- v46 contributions: Stream A (daily challenge, achievements, records), Stream B (English localisation, language switch, bilingual QA), Stream C (performance investigation & release verification), coordinated by the project lead.
- v47 contributions: Stream 1 (themed bosses: Slag Tyrant, Ruin Bastion), Stream 2 (between-wave events: Supply Cache, Shrine), Stream 3 (Heat 1–10, Iron Badges, Armory MVP, 2 achievements), coordinated and merged by the project lead; docs, QA adaptations and launch copy by the release team.

## Links

- Play: <https://blueskyfpnd.github.io/TINCAN/>
- Source: <https://github.com/BlueSkyFpnd/TINCAN>
- Releases: <https://github.com/BlueSkyFpnd/TINCAN/releases>
- Issues: <https://github.com/BlueSkyFpnd/TINCAN/issues>
- itch.io: <https://cest.itch.io/tincan>
