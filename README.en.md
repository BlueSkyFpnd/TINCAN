# TINCAN

> A top-down tank roguelite in a single HTML file: build one tank, clear waves, draft upgrade cards, break the Fortress BOSS, and see how long you can last.
> Current version: **v48.1.0** (2027-01-01; **released 2027-01-01**; English + Simplified Chinese) · single-player · offline-friendly · single-file HTML.

TINCAN is a top-down tank roguelite about "building your own tank and surviving random waves". It ships with five themes, five wave archetypes, a Fortress BOSS every 10th wave, three difficulties, 5-card upgrade drafts, an 8-slot Workshop, autosave, and a Canvas2D fallback for WebGL-less devices.

**New in v48.1.0 (experience polish; released 2027-01-01 — no gameplay values changed, no new content)**: **full gamepad menu focus** — the focus engine now covers eight contexts (title / mode panel / Achievements·Armory·Records panel / card draft / refit / result screen / pause & settings / Workshop): D-pad edges or the left stick (0.55 threshold, first step immediate, then every ~130 ms after a ~250 ms delay) move a focus ring, **A** confirms, **B** backs out / closes, Back closes the mode / Achievements panels (view toggle elsewhere), Start keeps its old meaning; a bottom hint reads `A Select · B Back · D-pad Move`; the title default focus is the starting-wave stepper (left/right picks the wave, A starts — identical to v47.2). Not covered: tutorial / guide overlays, the key-rebinding sub-panel and the challenge-code HTML input. **Score Card** — every result screen gains a **Score Card** chip (top-right): one click (or gamepad A) renders a **1200×630 PNG** locally and downloads `tincan-<mode>-<date>-<score>.png` (normal / daily / replay / weekly / bossrush / endless), with mode pill, gold `TINCAN`, score, up to five detail lines and the footer `Share your score in the itch comments · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN`; zh/en; system fonts, no network, no external assets; it never changes `S.mode`, the score or your save. **Unlock progress + first-run hint** — the mode panel footer lists only locked modes' progress (Weekly 0/1, Boss Rush 0/1, Endless best wave N/20; `All modes unlocked` when done) plus a one-line mode summary; the first time you sit on the title screen for 0.6 s a one-time toast points to the Modes chip / `M` (stored in the new `tincan.guide` key). **Balance measurement only** — 32 built-in `?demo=1` bot Boss Rush runs: 0 clears; 32 stronger injected-input AIM bot runs: 4 clears, all on Easy (4/8), S×2 / A×2; thresholds S≤180 s / A≤300 s / B≤450 s and the time bonus are kept unchanged; deep-dive multipliers match 21/21 and a wave-120 soak is clean; weekly modifiers over 105 ISO weeks show no banned pair and 48 pairs. **Repo polish** — `tools/qa/qa-daily2.mjs` (112 checks) and `tools/qa/qa-modes.mjs` (122 checks) now live in the repo with `tools/qa/README.md`, `package.json` (private, MIT, zero-dependency `build` / `check` / `test` / `qa`) and `CONTRIBUTING.md`; the weekly sampling span is corrected to 105 ISO weeks. **New in v48.0.0 (previous)**: **Daily Challenge 2.0** — challenge codes `TINCAN-YYYYMMDD-XXXX` (20 chars; encodes the date only, not anti-cheat) that replay any of the last 7 days, a daily modifier (6-tier pool), streak badges (3 / 7 / 14 days → +10 / +25 / +50 badges), a weekly 3-day goal (`weekgoal:<YYYY-Www>` +15), a 7-day curve, a third **Daily** tab in the Achievements panel, a new share template and "last time / best wave" ghosts; **the mode layer** — `S.kind ∈ normal|daily|weekly|endless|bossrush`, 11 modifiers (`V48_MODS`), a **Mode** chip on the title screen (fixed hotkey `M`) opening a 5-row mode panel; **Weekly Challenge** — two modifiers per ISO week (no repeats, no banned pairs, different from last week), Normal difficulty + Heat 0, Weekly first-clear badge +10 for killing the wave-10 BOSS; **Boss Rush** — a 5-bout gauntlet (Slag Tyrant → Ruin Bastion → Prairie Alpha → Mire Lurker → Sirocco Vortex), 1 spare tank + opening 3-card draft, refill + `lives+1` per clear, timed S/A/B/C ranks, time bonus and `ALL CLEAR`; **Endless** — 200-wave cap, no wave-jump / no chips / no Continue on the result screen, a **deep dive** after wave 50 (enemy HP ×1.06^L capped at 1e7 incl. BOSS, count +ceil(L/4) with cap 30, speed ×1.01^L, fire interval ×(1−0.01L)), 33 local best slots (difficulty × Heat); and the **Drop** wave type (only via the `drop_ops` weekly modifier; never in the standard loop). Everything from v47.2.0 (gamepad, key rebinding, colour-blind palettes, Reduce Flashing, 19 settings rows), v47.1.0 (all five themed bosses, Elite Bounty, 11-item Armory, TTK balance), v47.0.0 (events, Heat 1–10, badges, 11 achievements) and v46 (Daily Challenge, zh/en switch, Records, performance work) carries over. Unchanged: 11 achievements, 19 settings rows, 9 rebindable actions, armory 11 items / 295 badges.

## Play now

- **Play in your browser (GitHub Pages)**: <https://blueskyfpnd.github.io/TINCAN/> — serves `index.html` (v48.1.0 since 2027-01-01, Chinese + English; switch via Settings → Language).
- **itch.io page**: <https://cest.itch.io/tincan> — free download of `TINCAN-v48.1.0.zip` and an in-page HTML5 build of v48.1.0; Devlog: <https://cest.itch.io/tincan/devlog/1950436/tincan-v4810-is-out-full-gamepad-menus-shareable-score-cards-and-unlock-progress>.
- **Download the release package (v48.1.0)**: `dist/TINCAN-v48.1.0.zip` — **1,215,716 bytes**, SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C` (GitHub Release `v48.1.0` asset, same bytes; recorded in `docs/project/RELEASE_RECORD_v48.1.0.md`). Extract and open `index.html` (or `index.v48.1.0.html`). The previous `dist/TINCAN-v48.0.0.zip` (1,167,399 bytes, SHA-256 `8D9C3F30A8014268CFB33D1098EA0F59C506B8A5FD13DAD51D8CCF2B5BE2E98D`) is kept for rollback.
- **Kept for rollback**: `index.v48.0.0.html` (1,076,294 bytes, SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`), `dist/TINCAN-v48.0.0.zip`, `index.v47.2.0.html` (989,736 bytes, SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`), `dist/TINCAN-v47.2.0.zip`, `index.v47.1.0.html` (968,929 bytes, SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`), `dist/TINCAN-v47.1.0.zip`, `index.v47.0.0.html` (935,186 bytes, SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`), `dist/TINCAN-v47.0.0.zip`, `index.v46.1.0.html` (846,193 bytes, SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`), `dist/TINCAN-v46.1.0.zip`, `index.v44.1.0.html` and `dist/TINCAN-v44.1.0.zip`. See `docs/ROLLBACK_v48.1.0.md`.
- **Run from the repository**: open `index.html` directly (current **v48.1.0**: **1,128,095 bytes**, SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`; identical copy `index.v48.1.0.html`), or serve the repository over HTTP for PWA/offline caching:

```powershell
python -m http.server 8080
# then open http://127.0.0.1:8080/index.html
```

## Controls

| Action | Key / input |
|---|---|
| Move | `W A S D` or arrow keys (rebindable in Settings → Controls; gamepad: left stick + D-pad) |
| Aim / fire | Mouse aim, hold **left button** (gamepad: right stick aim, RT / RB fire) |
| Dash (brief invulnerability, passes through bullets) | `Shift` or **right mouse button** (≈1.15s cooldown); gamepad A |
| Toggle view (top-down ↔ isometric) | `V` (gamepad Back / Select) |
| Pause / Settings | `P` / `Esc` (gamepad Start) |
| Scanline filter | `C` |
| Fullscreen | `F` |
| Mode panel (Daily Challenge / Weekly Challenge / Boss Rush / Endless / Enter challenge code…) | **Mode** chip at the bottom-left of the title screen, or fixed hotkey **`M`** (`Esc` closes; not rebindable) |
| Colour-blind Palette / Reduce Flashing / Controls | Settings rows 7, 8 and 19 (apply immediately, saved in `tincan.opt`) |
| Language | Settings → **Language** (中文 / English; applies immediately and is remembered) |

**Touch (landscape):** drag the left half to move; double-tap the left half to dash; hold and drag the right half to aim and fire; two fingers in the upper gesture zone to rotate / tilt / zoom the camera. On-screen buttons handle pause, view toggle and menus.

**Gamepad (Gamepad API standard mapping; in-run since v47.2.0, menus since v48.1.0):** in-run — left stick + D-pad move (0.2 dead zone, yaw-transformed like WASD), right stick aims (falls back to the mouse on release), RT or RB fires, A dashes, Start pauses / resumes, Back / Select toggles the view. **Menus (v48.1.0)** — title / mode panel / Achievements·Armory·Records panel / card draft / refit / pause & settings / result screen / Workshop all show a focus ring: D-pad edges or the left stick (0.55 threshold, first step immediate, ~130 ms repeat after ~250 ms) move focus, **A confirms** (pick a card, pin, reroll, click a button, adjust a setting, save the Score Card…), **B goes back / closes**, Back closes the mode / Achievements panels (and still toggles the view elsewhere), Start keeps its old meaning; the bottom hint reads `A Select · B Back · D-pad Move`. Title default focus is the starting-wave stepper (left / right picks the wave, A starts — identical to v47.2). **Not covered**: tutorial / guide overlays (`tutorialStep>=0`, `TUT.active`), the key-rebinding sub-panel (`keysPanel`), and the challenge-code HTML input overlay (gamepad input is swallowed there; text entry still needs keyboard / touch). No physical-gamepad test (only `simPad` injection + the standard-mapping code path).

**Key rebinding (new in v47.2.0):** Settings → **Controls** (last row) opens a sub-panel with 9 actions — move up / down / left / right, fire, dash, toggle view, scanlines, fullscreen (defaults `W/S/A/D`, `Space`, `ShiftLeft`, `KeyV`, `KeyC`, `KeyF`). Click an action, press the new key; `Esc` cancels; conflicts swap automatically; Restore Defaults and Back. Fixed: pause `P` / `Esc`, confirm `Space` / `Enter`; fixed aliases: arrow keys = move, `ShiftRight` = dash, left mouse button = fire. Stored in `tincan.opt` (`keys`); old saves default to the standard layout. Tutorial text still says WASD / Shift.

**Colour-blind Palette / Reduce Flashing (v47.2.0):** Settings → **Colour-blind Palette** cycles OFF / Red-green (`enemyAlert` → `#FF4DA6` magenta) / Blue-yellow (`enemyAlert` → `#FF2E63` rose); only the enemy alert colour family is remapped (not the whole theme / map / UI), applied instantly in 2D and GL. **Reduce Flashing** stops the full-screen white flash and the Mire lightning wash (game state unchanged) and turns 8 sin-pulsing telegraph / warning cores into constants (most 0.95; spawn warning rings 0.93; invulnerability shield sheen 0.5). Screen shake and scanlines stay independent settings.

**Modes (new in v48.0.0):** the **Mode** chip at the bottom-left of the title screen (or `M`) opens a 5-row panel — Daily Challenge / Weekly Challenge WEEK {ISO} (unlocks with `daily_done`) / Boss Rush (unlocks with `boss_first`) / Endless (unlocks with `wave_20`) / Enter challenge code…. Locked rows show the unlock condition as a toast and do not start. The Achievements panel gains a third tab **Daily**: today's challenge code + Copy, the modifier card, today's best / runs / streak / week x/3 days, the 7-day curve, the best replay of that day and an **Enter challenge code…** button. The challenge-code overlay is an HTML `<input>`: `Enter` confirms, `Esc` cancels, the keyboard is isolated while it is open. A code encodes the date only (**not anti-cheat**): today's code starts today's daily (writes `tincan.daily` / `.hist` / `daily_done` / `daily:<date>`), codes from the last 7 days start a **replay** (writes only `tincan.daily2.replay / prev / bestWave` and a `tincan.history` entry with `replay:1`; never daily records, streaks, badges or achievements). Since v48 the daily carries **one modifier** — the same date no longer plays identically to v47.x. **Since v48.1.0 the gamepad reaches the Mode chip / panel and all three Achievements tabs** (only the code input overlay still needs keyboard / touch). The mode panel footer now shows unlock progress (locked modes only, `All modes unlocked` when done) and a one-line mode summary; the first time the title screen is shown for 0.6 s, a one-time toast points to the Mode chip / `M` (saved in `tincan.guide`).

## What's new in v48.1.0 (released 2027-01-01)

The v48.1.0 experience-polish release does **not** touch gameplay numbers and adds no new content: 11 achievements, 19 settings rows, 9 rebindable actions, the 11 modifiers, deep-dive multipliers and Boss Rush thresholds / time bonus are all unchanged.

### Gamepad menu focus (`src/js/57-v481-gamepad.js`, 437 lines; `b7f8efb`, `3b0dd52`)

- **Focus engine**: `v481PadCtx()` picks the context `''` (play / tutorial / code input) · `title` · `modes` · `panel` · `cards` · `between` · `over` · `pause` · `garage`; `v481FocusList(ctx)` lists the focusable items `{id, rect, act, lr?, back?}` (the first item is the default focus); `v481PadPick()` finds the nearest item in the pressed direction (same row / column first, then Euclidean distance). Every `act()` calls the existing click handler (`clickTitle` / `v48ClickModal` / `clickV46Panel` / `clickCard` / `clickBetween` / `clickOver` / `clickPause` / `clickGarage`).
- **Navigation**: D-pad edges first; otherwise the left stick (`PAD.mx/my ≥ 0.55`, new direction steps once immediately, then every 130 ms after a 250 ms delay, major axis only, timed in 60 fps frame steps of 16.67 ms); at most one move per tick. `lr` items (starting wave, HEAT, jump-wave number, settings rows) are adjusted left / right.
- **A / B / Back / Start**: A activates the focused item; B closes `modes` / `panel`, runs the `back` item in `pause` / `garage`, returns to `wave` on `title` when focus is elsewhere; Back closes `modes` / `panel` and otherwise keeps the old view toggle (`OPT.yaw` 0↔40); Start keeps its old meaning (toggles pause in play / cards / between, leaves Settings when opened from the title). `v481PadTick()` returns `true` when it consumed the frame and `false` in play / without a pad (old logic unchanged).
- **Per screen**: `title` = `wave` (default; left / right changes `S.sel`, A = `initAudio(); startGame(WAVES_TO[S.sel])`, identical to v47.2) · `modeChip` · `heat` · `cam0..3` (1.0× / 1.2× / 1.4× / 1.7×) · `view` · `resume` (if any) · `start` · `daily` · `garage` · `opt` · `ach` · `hist`. `modes` = 5 rows (`mode:daily / weekly / rush / endless / code`) + `close`; locked rows still toast the condition. `panel` = three tabs (`tab:ach|armory|daily`, current tab first) + `dailyCopy / dailyCode` on the Daily tab + 11 `arm:<id>` cells on the Armory tab + `close`; `hist` only `close`. `cards` = `card0..n-1` · `lock0..n-1` · `reroll`. `between` = `b:next|opt|home` · `e:evt*` · `w<n>` chips; with an event offer the default focus is the first usable event button (take disabled at low score → skip is default, no `b:next` shown). `over` = `reset / copy / home` per mode (Boss Rush and Endless have no `home`) **plus the `card` chip** (A saves the Score Card and stays on the result screen; `reset` stays the default). `pause` = `act:resume|retry|home|back|replay` · jump-wave controls (`j:d2|d1|num|u1|u2|go`, only for normal runs) · 19 settings rows (`row:<id>`: sliders ±1, toggles / cycles toggle once, `keys` opens the key sub-panel). `garage` = `go` · `gtab:<slot>` · `gcell:<i>` · `gsw:<i>` · `back`.
- **Focus ring**: rounded stroke + glow + a small top-left triangle + a bottom hint pill (`A 选择 · B 返回 · 方向键移动` / `A Select · B Back · D-pad Move`); drawn only while a pad is connected (or forced by `padFocusSet`); no `flashA`, no full-screen flash.
- **Not covered**: tutorial / guide overlays, the key-rebinding sub-panel (`keysPanel`; old Start / Back still closes it, the gamepad never rebinds keys), the challenge-code HTML input (the tick swallows gamepad input while it is open).
- **Hooks**: `__v46.padNav() → {ctx, id, ids, on, rect}`, `padFocusSet(id)`, `padReset()`, `padFocusState()`, `clickOver(p)` (extracted from `08-input.js` and shared by pointerdown and gamepad A); `__v481.{summary, cardDataURL, cardRect, saveCard, modeProgress, guide}`.

### Score Card (`src/js/58-v481-share.js`, 656 lines; `69fba5b`)

- Every result screen (normal / daily / daily replay / weekly / Boss Rush / Endless) shows a **Score Card** chip at top-right: `{x: W-120, y: 12, w: 108, h: 28}`, hover highlight, click or gamepad A → an off-screen canvas renders **1200×630**, `toDataURL('image/png')` → hidden `<a download>` → `tincan-<mode>-<date>-<score>.png` (`mode` ∈ `normal / daily / replay / weekly / bossrush / endless`, date `YYYYMMDD`, raw integer score) → toast `Score card saved` / on failure `Could not build the score card — take a screenshot instead`.
- Card art: dark `#0a0c10`-family gradient + diagonal stripes / gold frame / corner marks + vector tank illustration + gold `TINCAN` / `TIN CAN` + mode pill + date + subtitle + big score + up to 5 detail lines + footer `Share your score in the itch comments · cest.itch.io/tincan · blueskyfpnd.github.io/TINCAN`; every string auto-shrinks / ellipsizes via `measureText`; zh / en by `LANG` (`V481_TXT` + `EN_V481`, 47 strings); system fonts; **no network, no external assets**; **never changes `S.mode`, the score or the save**.
- Summary (`v481RunSummary()`): `normal` = wave, kills, difficulty · H, best score; `daily` = wave, today's best, 7-day best, modifier, challenge code; `replay` = wave, replay best, modifier, code, date; `weekly` = wave, modifier pair, weekly best, 7-week best; `bossrush` = rank, time, reached x/5, best (score / rank), difficulty; `endless` = wave, kills, tier best wave / score, difficulty · H. `scoreText` is shortened by `v48FmtScore` from 100000 up (`123.4K` / `1.23M`); the filename keeps the raw score.

### Unlock progress, mode summary, first-run hint

- The mode panel footer (one call line in `56-v48-modes.js`, drawing in 58) shows **unlock progress** — only locked modes: `Unlock progress · Weekly 0/1 (finish a Daily) · Boss Rush 0/1 (defeat any BOSS) · Endless Best Wave N/20`; `All modes unlocked` when everything is unlocked — and a one-line summary: `Daily = today's modifier + code · Weekly = two modifiers · Boss Rush = 5-bout rank · Endless = deep dive after Wave 50`. Measured without overflow at 640×360 / 844×390 / 2560×1600; the five rows are untouched.
- `v481GuideTick()` (one call line in `52-main-draw.js`): on `title`, with no panel / mode panel / pause / tutorial active, once `S.t > 0.6 s`, if `tincan.guide.modesTip` is not set → toast `New: bottom-left "Modes" or press M → Daily Challenge · Weekly · Boss Rush · Endless` and store `tincan.guide = {v:1, modesTip:1}` (once only; `tincan.guide` is the only new localStorage key; old versions ignore it).

### Balance study (measured only, nothing rebalanced)

- Built-in `?demo=1` bot, Boss Rush 32 runs (Easy 8 / Normal 16 / Hard 8): **0 clears** (best 3/5 bouts). Stronger injected-input AIM bot, 32 runs: **4 clears, all on Easy (4/8)**, times 144.48 / 178.48 / 189.02 / 209.12 s (median 183.75, mean 180.28) → **S×2, A×2**; Normal 0/16, Hard 0/8. Conclusion: keep **S ≤180 s / A ≤300 s / B ≤450 s** and `max(0, 1200 − 4×round(T))`; no bot clears with an easy S; A has ≥90.9 s headroom; no B / C samples; no human data.
- Endless deep dive: hp / speed / fire-rate multipliers at waves 50 / 51 / 60 / 100 / 120 / 150 / 200 match `__v48.endlessMods(w)` **21/21**; a wave-120 fast-forward and a 120 s invulnerable soak show 0 NaN / 0 errors / 0 stalls (soak reached wave 121). Weekly modifiers over 105 ISO weeks: no banned pair, 0 adjacent repeats, each modifier 17–23 times, 48 distinct pairs. **No balance value was changed in v48.1.0**; human calibration still waits for player feedback.

### Repo / open-source polish (`3b4cfcc`, `961c2a1`, `b7edfcb`, merged `a16dc62`)

- `tools/qa/qa-daily2.mjs` (905 lines, 12 groups, 112 checks) and `tools/qa/qa-modes.mjs` (965 lines, 12 groups, 122 checks), zero npm dependencies (Node ≥ 22 + local Chrome / Edge), default candidate = repo-root `index.html`, results / screenshots under `<os.tmpdir()>/tincan-qa/`; `tools/qa/README.md` (120 lines) documents parameters and how to add checks.
- `package.json` (13 lines): `private`, MIT, `build` / `check` / `test` / `qa` (`qa` runs the two harnesses; `npm.cmd run qa` on PowerShell where `npm.ps1` is blocked); `CONTRIBUTING.md` (142 lines): structure, build, tests, QA, bump checklist, common change → module, MIT / assets, AI-assistance disclosure. `npm run qa` → `pass=112` + `pass=122`.
- Docs correction: the weekly sampling span is **105 ISO weeks (2026-W01…2027-W52)** (6 files, 7 lines; minimum modifier count 16 → 17); `docs/ENGINEERING_zh.md` gains §6.4 “In-repo QA (tools/qa)”.
- Verification on the v48.1.0 candidate `1,128,095 B / 4D47D53E…44EE`: `build --check` PASS, `build.test` 5/5, `verify-v481` ALL PASS (qa_daily 89/89, qa_i18n 132/132, ci-smoke 13/13), integration 64/64, extra 26/26, daily2 112/112, modes 122/122, pad 98/98, access 47/47, boss3 94/94, elite 58/58, armory2 99/99, new pad481 112/112, new ux481 58/58; 0 real product defects. Performance for v48.1.0 is **TBD** (not sampled yet; baseline is v48.0.0).
- Full detail (Chinese): `docs/RELEASE_NOTES_v48.1.0.md`, `docs/CHANGELOG_v48.1.0.md`, `docs/KNOWN_LIMITATIONS_v48.1.0.md`, `docs/ROLLBACK_v48.1.0.md`, `docs/perf/PERF_SUMMARY_v48.1.0.md`.

## What's new in v48.0.0 (history)

### Daily Challenge 2.0 (`src/js/55-v48-daily2.js`, 723 lines)

- **Challenge code** `TINCAN-YYYYMMDD-XXXX` — always **20 characters** (the design draft's "21" was a typo): 8-digit date + 4 check characters over Crockford Base32 `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (no I / L / O / U); check = FNV-1a 32-bit over `"TINCAN-DAILY2|" + date8`, low 20 bits, 5 bits per character. It encodes the date only; same code = same seed, difficulty, modifier and rules. **Not an anti-cheat** (20-bit check, no server, no leaderboard).
- **Six gates**: normalise (strip spaces / `-` / `TINCAN` prefix, uppercase, `O→0`, `I/L→1`) → format → calendar date (2025–2099, must exist) → checksum → not in the future → not older than 7 days. Errors are shown inline in red with a `✕` prefix and never close the overlay or start a run: Enter a code / Invalid challenge code / No such date / Checksum mismatch / Future date / Expired (last 7 days only).
- **Same code, same run**: `dailySeed = parseInt(date8, 10)`; Normal difficulty, Heat 0, wave 1, no wave-jump, no chips, `S.mods = [dailyAffix(date)]` read-only for the whole run. Today's code = today's daily; the last 7 days = a **replay** (`S.dailyReplay`).
- **Today's daily**: writes `tincan.daily` / `tincan.daily.hist`, unlocks `daily_done`, grants `daily:<date>` (+5), calls `v47MetaOnDaily` and the new `v48Daily2OnCommit`.
- **Replay**: writes only `tincan.daily2.replay[date]`, `prev[date]`, `bestWave[date]` and a `tincan.history` entry (`mode:'daily'`, `replay:1`); does **not** write `tincan.daily` / `.hist`, does not advance streaks, grants no badges and does not unlock `daily_done` (wave-type achievements via `v46CheckAch` / `v47MetaOnRunOver` still apply). Result screen: `Daily Replay {date} · Local best {best}` with Retry Replay / Copy Result / Back to Title and the hint "Replays never touch daily records or streaks — only the replay best is saved".
- **Daily modifier**: `V48_DAILY_MODS = ['elite_watch','altar_plus','heavy_shells','light_treads','iron_skin','no_dash']`; `dailyAffix(date8) = pool[FNV('TINCAN-DAILY2|' + date8 + '|affix') % 6]` — pure date hash, no `grnd` consumption. HUD shows `Modifier {name}` under the theme line on the left panel.
- **`tincan.daily2`**: `{ v:1, streak:{cur,best,last}, week:{k,days,runs,best}, prev:{date:{wave,score}}, bestWave:{date}, replay:{date:{best,runs,lastScore,lastWave}}, seen:{guide} }`; maps keep the last 7 dates; bad saves fall back to defaults; write failures are silent.
- **Streaks & weekly goal** (on top of the existing `daily:<date>` +5): 3 / 7 / 14 consecutive days → `streak:3/7/14` badges **+10 / +25 / +50**; 3 days in the same ISO week (`YYYY-Www`, Thursday rule) → `weekgoal:<YYYY-Www>` **+15** (weekly idempotent). Several runs on the same day keep `cur` and increase `week.runs`; a missed day resets `cur` to 1 while `best` stays. **No new achievements** (still 11).
- **Third tab "Daily"** in the Achievements panel (three equal-width tabs): today's code + Copy, modifier card, today's best / runs / streak (best) / week x/3 days, 7-day bar curve (last bar = today), best replay of that day, Enter challenge code… button and the footnote "The code encodes only the date: same code = same seed, same rules". Tested without overflow at 640×360 / 844×390 / 2560×1600.
- **Share text** (`v48ShareText`, new template; the old `v46ShareText` stays): today `TINCAN 每日挑战 {date} · 第 {wave} 波 · 得分 {score} · 今日最佳 {best} · 词缀 {affix} · 挑战码 {code} · {url}`; replay `TINCAN 每日回放 …`. English equivalents are provided.
- **Ghosts**: result screen adds `上次 {score}（±N）` (+N / −N vs the previous run) and `该日最佳到达 第 {W} 波` from `prev` / `bestWave`.

### Mode layer, 11 modifiers, Weekly, Boss Rush, Endless, Drop (`src/js/56-v48-modes.js`, 693 lines)

- **State**: `S.kind ∈ normal|daily|weekly|endless|bossrush`, `S.mods: string[]`, `S.dailyReplay`, `S.brStage / brT / brReward / brDown`, `S.v48Reroll`, `S.endlessClear`, `S.rushRank / rushClear`; cleared in `reset()`; `S` literal gets `kind:'normal'` defaults so the title screen matches v47.2.
- **Entry**: Mode chip (`{x:8,y:H-32,w:96,h:24}`, auto-narrowed on small screens) and fixed hotkey `M`; `Esc` / `P` closes; 5-row panel; locked rows toast the condition and do nothing. Records panel mode column: 每日 / 普通 / 周常 / 无尽 / 连战 (Daily / Normal / Weekly / Endless / Rush).
- **`V48_MODS` (11, fixed order)**: `elite_watch` Elite Watch — every 6th regular enemy carries an affix (swift → shield → burst → split, no `grnd`); `altar_plus` Altar Plus — Shrine bonus picks 1→2; `heavy_shells` Heavy Shells — bullet speed ×0.78 · fire interval ×0.83 · damage +1; `light_treads` Light Treads — move ×1.15 · dash cooldown ×0.60 · i-frames −0.3 s; `iron_skin` Iron Skin — max HP fixed at 2 · +1 spare tank · +150 pts per wave cleared; `no_dash` No Dash — dash disabled · move ×1.25 · i-frames +0.4 s; `bounty_rush` Bounty Tide — every event wave is an Elite Bounty; `no_boss_tide` BOSS-less Tide — Fortress waves have no BOSS: regular count ×1.5, cap +4, still 3 picks on clear; `tight_draft` Tight Draft — clear picks 5→3 cards · at most 2 rerolls per wave; `glass_cannon` Glass Cannon — damage dealt ×1.5 · damage taken ×2; `drop_ops` Drop Ops — Rush waves become Drop waves.
- **Weekly Challenge**: `v48IsoWeek`; `weekSeed(wk) = FNV('TINCAN-WEEKLY|' + wk) || 1`; `weekMods(wk)` pure function — 2 distinct of 11, bans `iron_skin+glass_cannon` and `no_dash+light_treads`, never the same pair as the previous week (anchored at 2026-W01; 105-ISO-week test (2026-W01…2027-W52): every modifier ≥8 times, min 17; 0 adjacent repeats; 300-week extension: 0). Start: Normal difficulty (`OPT.diff=1`, restored on exit) + Heat 0, wave 1, no jump / no chips, `grndSeed(weekSeed)` and restore on exit, does **not** write `tincan.run` / `tincan.best` / `tincan.asc.best`. Record `tincan.weekly.weeks[wk] = {best,runs,lastScore,lastWave,cleared,mods,ts}` (last 8 weeks). Kill the wave-10 BOSS → `weekly:<wk>` badge **+10** (weekly idempotent). No `boss:20/30`, `wave:30/50`, `heat5:*` badges, no Heat unlock. A `no_boss_tide` week has no BOSS, so it naturally cannot earn the first-clear badge. Result: Replay This Week / Copy Result / Back to Title; share text includes week and both modifiers.
- **Boss Rush**: `BR_WAVES = [10,20,30,40,50]` — Slag Tyrant → Ruin Bastion → Prairie Alpha → Mire Lurker → Sirocco Vortex (reuses the v47 themed bosses). Start: `lives=1`, Heat 0, current `OPT.diff`, opening 3-card draft; after each clear a 3-card draft (`runPicks=1`, `v47CardCount()=3`), then next bout with `P.hp=P.maxhp`, `S.lives=min(3,lives+1)`, `brStage++`. `S.brT` accumulates real `dt` before hitstop; `S.brReward=2` on clear, `S.brDown` set when the BOSS dies. Clear bonus `S.score += 1000 + max(0, 1200 − 4*round(T))` (no time bonus from 300 s); ranks **S ≤180 s / A ≤300 s / B ≤450 s / C otherwise**. Record `tincan.rush.best[String(OPT.diff|0)] = {score,time,rank,stage,cleared,ts}` (better = `cleared` first, then `score`); `rush:clear` badge **+20** once; result `ALL CLEAR` or `Gauntlet Broken` with rank / time / score / best / reached x/5 and Retry / Back to Title; events disabled; never writes `tincan.run / best / asc.best`; HUD timer `mm:ss {stage+1}/5`; BOSS kills do not count toward Heat unlock or `boss:20/30` badges (general achievements still unlock naturally).
- **Endless**: `tincan.endless.best['d-h'] = {wave,score,kills,ts}` — 33 slots (difficulty 0..2 × Heat 0..10; better = higher wave, then score). Start: `S.heat` from `OPT.diff + ASC.sel` (0 until Heat is unlocked), no modifiers, random seed or `?seed`; **writes `tincan.run`** (`kind:'endless'`, resumable) but not `tincan.best / asc.best`. No wave-jump, no chips, result screen only Restart / Back to Title. **200-wave cap** → `v48EndlessFinish`, `S.endlessClear=1`, `ENDLESS CLEAR`. Deep dive `L(w) = clamp(floor((w-1)/10) - 4, 0, 15)` (0 up to w=50; 1 for 51–60; …; 15 for 191–200): enemy HP ×1.06^L (cap 1e7, BOSS included), count +ceil(L/4) (`maxN ≤ 30`), enemy speed ×1.01^L, enemy fire interval ×(1−0.01L). `S.score` clamped to 999,999,999; `v48FmtScore` formats HUD scores ≥100000 (`123.4K` / `1.23M`). No Heat unlock and no `asc_*`, but `boss:20/30` and `wave:30/50` still fire. QA hooks: `__v48.devJump(w)`, `__v48.endlessMods(w)`.
- **Drop wave type**: `WAVE_TYPES.drop = { n:'Drop', mult:1.05, mix:[0.28,0.60,0.02,0.10] }`; only `rush` + `drop_ops` → `drop`; interior standable drop points ≥170 px from the player, 0.85 s entry ring; **not in the standard loop** (standard / daily wave signatures unchanged).
- **Compatibility**: new localStorage keys `tincan.daily2 / tincan.weekly / tincan.rush / tincan.endless` (old versions ignore them); `tincan.history` entries gain `mode` values (weekly / endless / rush) and optional `replay:1`; `tincan.run` gains optional `kind / mods / v48Reroll` (old saves default to `normal / [] / null`); `tincan.daily / .hist` structure unchanged; `OPT.keys` 9 actions, 19 settings rows, armory 11 items / 295 badges, 11 achievements unchanged. Normal Heat 0 runs are byte-identical to the v46.0.0 baseline signatures (integration 1.3–1.5). PWA cache name `tincan-v48.0.0` (old cache cleared on activate).
- **Verification on the final candidate** (`1,076,294 B / 5B3E3754…C9486`): `build.mjs --check` PASS, `build.test.mjs` 5/5, `ci-smoke` 13/13, `verify-v48` ALL PASS (qa_daily 89/89, qa_i18n 132/132, ci-smoke 13/13), new `qa_v48_daily2` 112/112 and `qa_v48_modes` 122/122, existing regressions 486/486 (integration 64, extra 26, pad 98, access 47, boss3 94, elite 58, armory2 99), 0 real product defects. Performance 60 s live (round 1): avgFps 236.22, p99.9 37.4 ms, max 187.5 ms, 14,203 frames, 3 long frames, 4 longtasks, pageErrors 0 vs v47.2.0's 236.01 / 37.6 ms / 166.6 ms — on par; work mean 1.82 vs 1.35 ms recorded as-is (single profiled round, no idle retest).
- Full detail (Chinese): `docs/RELEASE_NOTES_v48.0.0.md`, `docs/CHANGELOG_v48.0.0.md`, `docs/KNOWN_LIMITATIONS_v48.0.0.md`, `docs/ROLLBACK_v48.0.0.md`, `docs/perf/PERF_SUMMARY_v48.0.0.md`.

## What's new in v47.2.0 (history)

### Boss feel / visibility pass (v47.1.1, shipped with v47.2.0)

| Constant / logic (`src/js/03-boss-variants.js`) | v47.1.0 | v47.2.0 | Effect |
|---|---|---|---|
| `wilds.lungeFirst` | 3.5 | **2.0** | Prairie Alpha's first lunge comes earlier (2.0 + 0.85 ≈ 2.85 s) |
| `mire.subFirst` | 5.0 | **1.2** | Mire Lurker's first dive lands before the phase-2 transition |
| `mire.subDur` / `subDur2` | 1.15 / 0.95 | **0.90 / 0.75** | Shorter untargetable windows (phase 2 still protected by the 0.85 s telegraph floor) |
| `mire.hpMul` | 1.00 | **0.86** | Compensates effective HP now that the dive really happens |
| `v47BossPhase2Init` transition | `sigCd = P2 interval` (reset) | **`sigCd = min(remaining cooldown, P2 interval)`**; same for ruins `sig2Cd` | The phase-2 transition no longer swallows the accumulated signature timer; `e.tele=null` interrupt semantics unchanged |

- **Effect**: Mire Lurker's first dive now actually happens before phase 2 (bot dive share **8.06% / 7.44% / 6.05%**; v47.1.0 was 0% / 0% / 6.37%), and Prairie Alpha's first lunge shows up earlier.
- **TTK re-run** (Heat 0, 3 difficulties × BOSS waves 10/20/30/40/50, estimate model + demo bot, **not human play**): all 15 rows inside ±15% — forge +8.0, ruins −10.0, wilds −14.9 / −14.5 / −14.5, mire **+13.3 / +8.1 / +6.2**, sand 0.0 (Easy / Normal / Hard), max |deviation| 14.9%; random builds 15/15 inside; bot wilds +11.9 / +8.5 / +13.6%, mire −1.5 / −2.1 / +0.4%.
- **Residual**: Wilds can still miss the lunge against the greedy extreme build (~2.3 combat seconds) — an observation item; random builds, the bot and real players do see it. Mire Easy model deviation +13.3% sits near the upper edge; balance remains estimate model + bot, not human play.
- Tuning history: `hpMul 0.88 + subFirst 2.5` (boss died before the mechanic; model effective HP ≈ HP) rejected; `subFirst 1.2 + hpMul 0.80` (bot Easy −18.4%) rejected; final `subFirst 1.2 + subDur 0.90 / 0.75 + hpMul 0.86`.

### Gamepad support (Gamepad API, standard mapping)

- First `connected` pad, polled once per frame (`pollGamepad()` at the top of `update(dt)`); edge actions fire once on the press edge; `blur` resets the state.
- **Left stick + D-pad** (up / down / left / right) → move: 0.2 dead zone, rescaled to 0..1, stick and D-pad summed and clamped to length 1, yaw-transformed like WASD.
- **Right stick** → aim: magnitude > 0.30 (`amag=(mag-0.30)/0.70`); releasing falls straight back to mouse / touch aim (no memory).
- **RT (button 7, value > 0.5) or RB (button 5)** → fire (hold); **A (0)** → dash (direction from the current stick / key vector); **Start (9)** → pause / resume (same as P / Esc; closes an open Controls sub-panel first); **Back / Select (8)** → toggle view (same as V); **B (1)** is tracked but unbound.
- **Title screen**: D-pad left / right changes the starting wave (`S.sel`); A starts the run.
- Safe fallback: missing / throwing `getGamepads` or no connected pad returns an empty state; with no gamepad nothing writes input state and no RNG is consumed (determinism tests byte-identical to baseline). `pollGamepad()` ≈ 0.0018 ms/call, `getGamepads()` ≈ 0.0014 ms/call.
- Scope (as of v47.2.0): in-run + title only; at the time card draft, refit, Workshop and panels still needed mouse / touch / keyboard (**no gamepad card picking**). **Since v48.1.0 all of those menus have gamepad focus** (see “What's new in v48.1.0”); the tutorial / guide overlays, the key-rebinding sub-panel and the code input overlay still do not. No physical gamepad was tested — only `simPad` injection plus the standard-mapping code path. Hot-plug is discovered by the per-frame poll (no `gamepadconnected` handler); no rumble, no response curve outside the dead zone, no hold-to-repeat; the menu focus adds a 0.55 stick threshold with a 250 ms delay and ~130 ms repeat (in-run movement is unchanged).

### Keyboard key rebinding

- Entry: Settings → last row **Controls** (Edit ›) opens a sub-panel with 9 actions + **Restore Defaults** / **Back**.
- Defaults (`OPT.keys`): `up:'KeyW'`, `down:'KeyS'`, `left:'KeyA'`, `right:'KeyD'`, `fire:'Space'`, `dash:'ShiftLeft'`, `view:'KeyV'`, `scan:'KeyC'`, `full:'KeyF'`.
- Click an action row → it shows "Press a key… (Esc cancels)" → press the new key. `Esc` cancels capture; pressing a key already bound to another action **swaps the two bindings**; Restore Defaults resets all 9. While capturing or with the sub-panel open, other keys do not trigger game actions; the sub-panel is a full replacement panel.
- **Fixed, not rebindable**: pause `P` / `Esc`, confirm `Space` / `Enter`. **Fixed aliases, always available**: arrow keys = move, `ShiftRight` = dash, left mouse button (and the right touch half) = fire. Rebinding `fire` off `Space` means `Space` no longer fires (title confirm stays); rebinding `dash` off `ShiftLeft` leaves `ShiftRight` working; rebinding `view` off `KeyV` disables `KeyV`.
- Persistence / validation (`normKeys`): stored in `tincan.opt` under `keys`; old saves without `keys` get the defaults; missing / unknown / non-string entries fall back to defaults; non-object `keys` → all defaults; corrupt JSON does not crash. `?auto=1` demo bots ignore key bindings.
- Known small blemish: tutorial / title / intro hint text still shows the default WASD / Shift names and does not follow rebinds (only the Settings row and the Controls sub-panel show the current bindings).

### Colour-blind palette (`OPT.cb`: off / rg / by)

- New Settings row **Colour-blind Palette**, three states: OFF → Red-green → Blue-yellow (EN: OFF / Red-green / Blue-yellow).
- Only the enemy alert colour `enemyAlert` is remapped: `rg` → **`#FF4DA6` magenta**, `by` → **`#FF2E63` rose**; OFF restores each art style's original value (forge `#FF4D5E` / gilded `#FF3B4A` / steel `#E04A52`). `enemyCore` / `alertHot` (bolt white cores) stay unchanged.
- Follows the token through boss telegraph lines / lanes / arms / charge rings / ground-zone outlines, bounty entry rings, 2D fallback sniper lines, spawn warning rings, GL overlay rings / sniper lines / boss rings, 2D enemy bolts (body + trail) and the boss 15% red fills / additive glow (`cbAlertFill`, `cbAlertGlowRGB`, `cbEnemyShot`).
- **Instant in 2D and GL**: `glApplyAlertColors()` recomputes the `GL.be` / `GL.bf` material colours and `FX.cEnergy/cCore/cEnemy` (no GL rebuild, no reload); loading a save with `cb=rg` and starting in GL uses the new colour directly.
- Not covered: `ART.tok.danger` (3 px hurt-edge line), the `14-flow-field` `#ff9ed0` overload ring, `21-pseudo3d-draw` boss-core decoration rings, enemy hull colours (`PAL` / `col2`), UI colour table, title shimmer, rubble / emerge inner dust. Palette chosen with a colour-vision simulation matrix (Machado 2009 severity 1.0, Lab CIE76 ΔE): the original alert red sits at ΔE 27.8–30.2 from the player amber under deutan (severe confusion); rg magenta rises to 60.6–72.4 (protan 83.9–98.5); by rose scores 47.1–58.0 under tritan. No real colour-blind user test; pixel / value checks were done on forge (gilded / steel share the same mechanism and were cycled / restored without errors).

### Reduce Flashing (`OPT.reduceFlash`, default off)

- **Full-screen white flash** (`flashA` overlay in `54-theme-ambient-events.js`) is not drawn when on — the `flashA` state and decay are untouched, only the draw is gated.
- **Mire lightning** (every 9.5 s, double pulse): the full-screen wash is removed, the in-place lightning polyline stays.
- **8 sin-pulsing telegraph / warning cores become constants**: `0.88+0.12*abs(sin(S.t*26))` and `0.86+0.14*…` → **0.95** (`v47BDrawLanes`, `v47BDrawLaneChannel`, `v47BDrawArms`, 2D fallback sniper line, GL overlay sniper line); invulnerability shield sheen `k1` → 0.5; spawn warning rings (`0.86+0.14*abs(sin(S.t*22))`) → 0.93.
- Game state, damage and timing are unchanged; `OPT.shake` (screen shake) and `OPT.crt` (scanlines) remain independent settings.
- Not converted: other low-frequency pulses (pick-up pulse, energy-shield breathing, boss core ring / turbine wake / reactor / shield, invulnerability ring, crosshair, tutorial pulse, GL landmark / attachment breathing at 4–16 rad/s, water / tile phases, weather, title shimmer) and local transient feedback (hurt hull flash, muzzle flash, particle bursts).

### Settings panel 16 → 19 rows

Order: SFX volume, music volume, screen shake, scanline filter, show joystick, aim assist, **Colour-blind Palette**, **Reduce Flashing**, UI scale, camera zoom, tint, theme colour strength, camera tilt, camera rotation, performance tier, 3D rendering, difficulty, language, **Controls**. Panel height cap `520 → 600`; adaptive row height (non-compact min 18, compact min 13). All rows stay inside the panel, do not overlap and are clickable at 1280×720 / 960×630 / 780×690 / 960×600 / 640×360 with complete zh / en labels (at 640×360 the row height is ≈15.4 px — dense but tested).

**Compatibility**: no new storage keys; `tincan.run` stays `v:2`; old `tincan.opt` missing `keys` / `cb` / `reduceFlash` → defaults (standard keys, `cb='off'`, `reduceFlash=false`); with no rebinding, no gamepad and both options off, behaviour is identical to v47.1.0 (integration 1.3–1.5 byte-identical deterministic signatures against the v46.0.0 baseline). PWA cache name `tincan-v47.2.0` (old cache cleared on activate).

v47.2.0 full detail (history): `docs/RELEASE_NOTES_v47.2.0.md`, `docs/CHANGELOG_v47.2.0.md`, `docs/KNOWN_LIMITATIONS_v47.2.0.md`, `docs/ROLLBACK_v47.2.0.md` (Chinese).

## What's new in v47.1.0 (history)

> Historical: what v47.1.0 shipped. v47.2.0 keeps all of it unchanged (except the v47.1.1 boss-timing constants above).

### All five themed bosses are in

- **Wilds · Prairie Alpha** (waves 30, 80, 130…): circles you while fighting — its orbit direction flips on a deterministic 3→4→5 s cycle — then paints a **red lane** and lunges straight down it (the lane starts where the lunge starts, and the boss holds still while charging). In phase 2 it calls a pack: 2 adds right at the overload transition, then more on a cooldown (3 at a time from wave 60), **up to 4 alive**. Adds are the existing fast suicide rushers and drop score.
- **Mire · Mire Lurker** (waves 40, 90, 140…): **dives** for about 1.15 s (phase 1) / 0.95 s (phase 2), scaled by difficulty (Easy ×1.10 / Hard ×0.88, with telegraph floors). While submerged it cannot be targeted or seen: no damage, friendly bullets pass straight through without being consumed, burn does not tick — the HUD boss bar stays up so you can read the rhythm. Before diving it draws a white ring on the ground (a marker only, `dmg:0`); the moment the ring closes, the boss surfaces at that spot and fires a ring of bolts (8 in phase 1, 10 in phase 2, double ring in phase 2), then sits in a ~0.25 s recovery — your damage window. It surfaces about 170 px from you on a non-solid tile.
- **Sand · Sirocco Vortex** (waves 50, 100, 150…): twin-arm **spiral sweep** — a real-time rotating sector telegraph (two opposite arms), then **6 bolts per volley, 0.28 s apart**, fanning out along the arms. Phase 1: 3 volleys, step 0.42 rad; phase 2: 5 volleys, step 0.36 rad. First sweep at 3.5 s, then every 6.0 s (phase 1) / 5.0 s (phase 2); in phase 2 the sweep is the third beat of the ring → fan → sweep loop. Sweep direction alternates. Its 7-bolt fan and the phase-2 ring (15 bolts) are unchanged.
- **Forge · Slag Tyrant** (waves 10, 60, 110…) and **Ruins · Ruin Bastion** (waves 20, 70, 120…) return unchanged in behaviour; Ruin Bastion's plating numbers were re-tuned (see "Balance" below).
- **Telegraph floors** for the new moves follow the v47 rule: Normal ≥ 0.85 s, Hard ≥ 0.70 s (by base difficulty, not reduced by Heat). Wilds, Sand and Mire show a one-line **mechanic hint** after the boss name on the HUD (12 px, same style as Ruins; delete `BOSS_BY_THEME[*].hint` if you don't want it).
- Determinism: the new signatures pick positions and timing without RNG and never touch the main `grnd` stream — same seed, same fight.

### Elite Bounty (event P1)

- **Event pool**: the Elite Bounty is no longer downgraded — it now shows up for real with about a **30% share** of event offers (event waves 7, 12, 17, 22…), pure hash of `(runSeed, wave)`, never consuming the main random stream; the Daily Challenge follows the same rule.
- **The panel** offers **Take the job (stake 150 pts)** or **Pass**; Take is disabled with a reason when `score < 150`.
- **Taking it**: the next wave (8+5k, **never a BOSS wave**) adds **one shielded elite Heavy** (`heavy` + `shield` + `elite`): HP ×1.6, score ×2, a shield from the `shield` affix, and an alert-coloured entry ring. Everything else in that wave is unchanged.
- **Kill it**: **+350 score** (150 stake back + 200 reward, on top of the normal kill score) and **+1 extra card next wave** (`bonusPicks+1`, merged into `runPicks` when the wave clears, then reset to 0; stacks with Heat 5's card cuts). Banner: "BOUNTY CLAIMED" (1.3 s).
- **Miss it**: when the wave clears without the kill, the banner reads "BOUNTY FAILED" — **stake is not refunded**, no extra card. If the wave is force-cleared by the 80 s timeout or the stall counter (≥ 3), the bounty is marked failed *before* the cleanup kills, so those never count as the kill.
- **Edges**: `retryWave` re-arms the elite for the same wave (consecutive retries don't stack); the normal-mode wave jump `jumpTo` clears the bounty and forfeits the stake; the Daily Challenge has no wave-jump; save round-trips work (`tincan.run` stays `v:2`, old saves without the fields simply have no bounty).

### Armory phase 2 — 6 new items (11 in total, 295 badges)

The 5 MVP items are untouched; the 6 new ones are appended after them:

| id | Name | Type | Effect | Price (badges) | Requirement |
|---|---|---|---|---:|---|
| `hull_shade` | Hull · Shade | New hull (passive 2) | HP −1 · speed +18% · Slipstream: dash cooldown −25% | 35 | own Hull · Forgeheart |
| `gadget_twin` | Gadget · Twin Mount | New gadget | Projectiles +1 · fire rate −10% | 35 | Heat unlocked |
| `armor_ember` | Armor · Ember Plating | New armour | HP +1 · hit invulnerability +0.3 s · thorns 1 | 30 | — |
| `card_scav` | Scavenger | New upgrade card (max Lv 4) | Heal 1 HP every 5 kills (higher levels trigger more easily) | 30 | — |
| `card_phase` | Phase Tune | New upgrade card (max Lv 3) | Hit invulnerability +0.8 s · crit +10% | 25 | — |
| `hull_prism` | Hull · Prism | New hull (passive 3) | HP +1 · speed −4% · Refraction: invulnerability after a hit +0.5 s | 45 | Heat ≥ 3, wave-10 BOSS defeated (`h3_boss10`) |

- Counts: `PARTS.hull` 11, `PARTS.gadget` 12, `PARTS.armor` 9, `PAL` 12, `UPGS` 22.
- **Card pool 18 → 22** once you buy `scav` / `phase`: your next run and the Daily seed sequence change — that is expected.
- Locked items cannot be bought and show their requirement. `?unlock=meta` (debug) ignores requirements and owns all 11 in memory only.
- New hulls got a few 2D decoration lines; 3D has no dedicated trim for the new parts yet.

### Balance — TTK calibration

- Method: Heat 0, 3 difficulties × BOSS waves 10/20/30/40/50; baseline = the unvariant Colossus at the same wave, difficulty and build. A 60 Hz state-machine estimate plus the in-page demo bot (480 duels), **not human play**.
- Before tuning: the neutral model was inside ±15% on all 15 rows (max 10.0%); the bot found **Wilds slow (+18.3 / +19.2 / +14.9%)** and **Ruin plating swinging −20.8% ~ +19.1%** with hit side.
- Applied: `wilds.hpMul 0.90 → 0.85`; `ruins.armorFront 0.65 → 0.70`, `ruins.armorRear 1.25 → 1.10` — i.e. **after the v47.1 calibration Ruin Bastion takes 70% from the front and 110% from the rear in phase 1** (all ×1.0 in phase 2, unchanged). Forge, Mire and Sand were not touched; no `sigCd` / `sigFirst` changed.
- Full detail: `docs/RELEASE_NOTES_v47.1.0.md` and `docs/perf/PERF_SUMMARY_v47.1.0.md`.

## What's new in v47.0.0 (history)

> Historical: this is what v47.0.0 shipped. The three themes that still fell back to the Fortress Colossus, the Elite Bounty, the six phase-2 Armory items and the TTK pass all landed in v47.1.0 — see above. Numbers below are the v47.0.0 values (e.g. Ruin Bastion plating ×0.65 / ×1.25; v47.1.0 calibrated it to ×0.70 / ×1.10).

### Themed bosses — first two

- **Forge · Slag Tyrant** (waves 10, 60, 110…): a 9-bolt wide, slow fan; **Vent Eruption** ground zones (a white ring closes for ~1.10 s, then the spot explodes for 1 damage and fires 6 slow ring bolts; in phase 2 the ring is 0.95 s and 8 bolts follow; 3 spots in both phases); phase 2 alternates the ring barrage with the 9-bolt fan while side turrets keep firing. Core Overload threshold is unchanged: 40% / 50% / 60% of HP on Easy / Normal / Hard.
- **Ruins · Ruin Bastion** (waves 20, 70, 120…): **frontal plating** takes ×0.65 damage from the front and ×1.25 from the rear (splash, thorns, muzzle blast and ramming are neutral); plating is stripped in phase 2. **Siege lances**: 420 px red/white dashed lines that track you in real time — 2 lines in phase 1, 3 in phase 2 — then fire fast heavy shells. **Falling rubble** ground zones: 3 in phase 1, 4 in phase 2. It keeps its distance (< 240 retreats, 240–360 sidesteps, ≥ 360 closes in). Rotate behind it in phase 1; phase 2 rings (8 / 12 / 16 bolts) alternate with triple lances.
- The other three themes (Wilds, Mire, Sandstone) still used the Fortress Colossus fallback in v47.0.0 (they have their own bosses since v47.1.0).
- New ground-zone system (`bossZones`, max 6, saved with the run); all new attacks telegraph at least 0.85 s on Normal and 0.70 s on Hard (based on the base difficulty).

### Between-wave events

- **Schedule**: waves 7, 12, 17, 22, 27… (every 5 waves from wave 7; never on multiples of 10). The type is a pure hash of `(run seed, wave)` — it does not consume the main random stream — and the same rule applies to the Daily Challenge. Events are embedded in the refit screen and do not re-roll on resume.
- **Supply Cache** (pick one): **Repair** — restore 2 HP (at full HP: +100 score); **Refit buff** — next wave only: move speed +12%, fire rate +10%, hit invulnerability +0.4 s (reverted exactly afterwards); **Salvage** — +200 score; or leave.
- **Shrine (simplified)** (pick one): **Blood** — max HP −1 (disabled at max HP ≤ 2; current HP is clamped to [1, max HP]); **Gold** — costs `clamp(floor(score × 0.12), 150, 500)` (disabled below 150 score); or leave. Either sacrifice grants one extra regular 5-card draft; its cards come from an isolated random stream, so the choice never shifts the main stream.
- **Not in v47.0.0** (now implemented in v47.1.0): Elite Bounty (P1) was deterministically downgraded to Cache / Shrine; the craft 3-pick (P2) is still not in the game.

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
- **Iron Badges & Armory**: Iron Badges come from every one-time source in the design table (achievements, BOSS 20/30, reaching waves 30/50, Heat-related achievements, etc.) plus **+5** for the first Daily Challenge result of each day; existing saves migrate from achievements and records. The **Armory** is a tab inside the Achievements panel: 5 items in v47.0.0 (95 badges total), 11 items in v47.1.0 (295 badges). No existing parts, upgrade lines or paint colours are locked.
- **Achievements 9 → 11**: `asc_first` "First Flame" (defeat any Fortress BOSS at Heat ≥ 1) and `asc_melt` "Meltdown Runner" (defeat the Wave 20 Fortress BOSS at Heat 10).
- **Saves**: new keys `tincan.asc` and `tincan.meta`; `tincan.run.S` gains optional fields `runSeed / evt / pickMode / buff / bounty / bonusPicks / heat` and top-level `bossZones` (≤ 6 entries). Old saves are safe (missing fields default cleanly); v46.1.0 ignores the unknown fields.

Full details: [docs/RELEASE_NOTES_v47.0.0.md](docs/RELEASE_NOTES_v47.0.0.md) and [docs/CHANGELOG_v47.0.0.md](docs/CHANGELOG_v47.0.0.md) (Chinese).

## What's in v46.1.0 and earlier (history)

### Core game (since v44.1.0)

- **Five themes** rotating every 5 waves: Wilds → Forge → Mire → Ruins → Sandstone.
- **Five wave archetypes** (Normal, Rush, Siege, Sniper, Heavy) plus the **Fortress** wave every 10th wave.
- **Fortress BOSS** with two phases: telegraphed charges and volleys, then **Core Overload** (Easy 40% / Normal 50% / Hard 60% HP) — pauses, then alternates ring barrages and fan volleys while side turrets fire independently. Clearing a BOSS wave grants 3 card drafts in a row. Since v47.0.0 the Forge and Ruins Fortresses are themed variants (Slag Tyrant, Ruin Bastion); since v47.1.0 all five themes have their own boss.
- **Three difficulties** (Easy / Normal / Hard; v47 adds optional Heat 1–10 on top) and **three performance tiers** (Low / Medium / High); **WebGL 3D (Three.js)** by default with automatic **Canvas2D 2D** fallback (`?gl=0` forces 2D, `?gl=1` forces 3D).
- **Upgrade cards**: 18 base upgrade lines stackable to Lv 13, plus 4 Armory cards since v47.1 (Glass Cannon, Rail Feed, Scavenger, Phase Tune — card pool 18→22 once owned); draft 1 of 5 per cleared wave; free unlimited **Reroll**; **lock up to 5** cards so they always appear in future drafts; filler cards Loot (+150 score) and Repair Kit (full HP).
- **Workshop**: 8 slots — Hull, Turret, Ammo, Armor, Tracks, Engine, Gadget, Decal — 69 base options and 10 paint colours, plus what the Armory adds (v47.0.0: Hull · Forgeheart + 2 liveries; v47.1.0: 2 hulls, 1 gadget and 1 armour more → 74 options, 12 paint colours), with a live preview.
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
- **Daily Challenge** (title → Daily Challenge, or the Mode panel / a challenge code since v48):
  - Always starts at Wave 1 with **Normal** difficulty and **Heat 0**, seeded by the local date (same day, same run); since v48 it also carries one fixed daily modifier read from the date hash, and the same date's run differs from v47.x.
  - Since v48: challenge codes replay the last 7 days, streaks (3 / 7 / 14 days) and a weekly 3-day goal grant extra badges, and the Achievements panel's third tab shows today's code, modifier, streak / week progress and the 7-day curve (see "What's new in v48.0.0").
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

- **Records (Battle Log)** — the last 10 completed runs (normal, daily, weekly, endless and boss-rush bouts since v48), with date, mode, wave, score, kills and difficulty, shown in a title-screen panel and stored in `tincan.history`. v47 adds the Heat field and shows e.g. `Hard · H7`; v48 adds the mode values `weekly / endless / rush` and an optional `replay:1` flag on daily replays.
- **Performance P0** — breaking a brick no longer triggers a full floor rebake and O(n²) decoration rebuild inside the combat frame (`floorSig` is now keyed by `S.wave`). In a 60 s live test (2560×1600, RTX 4060 Laptop D3D11) p99.9 dropped from 141.7–237.5 ms to **41.7 ms** and average FPS rose from 183.6–206.8 to **228.4**.
- **v46.1.0 performance P1/P2** — theme floor/detail caches, quadratic-free `glBuildDeco`, dirty-checked `glUpdateWalls`, deco geometry caching cut the between-wave rebuild from 367–381 ms to **56–64 ms** max (avgFps ≈236, p99.9 33–37 ms) with visuals equivalent to v46.0.0. The cost was a slightly longer first load (+0.2–0.3 s) and ~23.5 MB of CPU canvas/texture cache.
- Title screen uses two button rows: Resume / Start Battle / Daily Challenge on the first, Workshop / Settings / Achievements / Records on the second; v47 adds the HEAT selector.

## Repository structure

```text
index.html                  current v48.1.0 (Chinese + English; identical copy index.v48.1.0.html)
index.v48.1.0.html          v48.1.0 release entry (1,128,095 bytes / 4D47D53E…44EE)
index.v48.0.0.html          previous release entry (kept for rollback)
index.v47.2.0.html          earlier release entry (kept for rollback)
index.v47.1.0.html          earlier release entry (kept for rollback)
index.v47.0.0.html          earlier release entry (kept for rollback)
index.v46.1.0.html          earlier release entry (kept for rollback)
index.v44.1.0.html          earlier release entry (kept for rollback)
src/                        modular source (E): template.html + manifest.json + snapshot.json + 61 ordered modules in js/
tools/build.mjs             src/ → single-file index.html builder (--check / --out / --list / --no-syntax)
tools/build.test.mjs        build snapshot / consistency tests (node --test, T1–T5)
tools/qa/                   in-repo QA: qa-daily2.mjs (112 checks), qa-modes.mjs (122 checks), README.md
package.json                npm metadata and scripts (private, MIT, zero dependencies: build / check / test / qa)
CONTRIBUTING.md             contributor guide (structure, build, tests, QA, bump checklist, license, AI disclosure)
manifest.json / sw.js / icons/   PWA manifest, service worker (v48.1.0: name "TINCAN 铁罐 v48.1.0", cache tincan-v48.1.0, CORE includes ./index.v48.1.0.html), icons
vendor/                     vendored Three.js + license (THREE-LICENSE.txt)
dist/                       release ZIPs: TINCAN-v48.1.0.zip (1,215,716 bytes / 5D177FB5…508C; 17 entries), TINCAN-v48.0.0.zip (rollback, 1,167,399 bytes / 8D9C3F30…5BE2E98D), TINCAN-v47.2.0.zip, TINCAN-v47.1.0.zip, TINCAN-v47.0.0.zip, TINCAN-v46.1.0.zip and TINCAN-v44.1.0.zip (rollback)
docs/                       release notes, changelog, known limitations, rollback, gameplay (zh),
                            perf/PERF_SUMMARY_v48.1.0.md (two live rounds: 234.37 / 235.53 fps, on par with v48.0.0), perf/PERF_SUMMARY_v48.0.0.md, perf/PERF_SUMMARY_v47.2.0.md, perf/PERF_SUMMARY_v47.1.0.md, perf/PERF_SUMMARY_v47.0.0.md, perf/PERF_REPORT_v46.md,
                            screenshots/, ITCH_PAGE.md, project records, QA summaries
                            ENGINEERING_zh.md (engineering structure, build checks, module map, conventions; Chinese)
README.en.md                this file
LICENSE                     MIT License
source/                     frozen FX inputs and integration inputs (read-only reference)
tools/                      build / integration / QA scripts, ci-smoke.mjs (headless smoke)
reports/                    packaged evidence summaries
.github/workflows/smoke.yml GitHub Actions headless smoke on push
```

The English dictionary is inlined into `index.html` (no extra network asset); v47 additions use separate dictionaries (`EN_V47B`, `EN_V47E`, `V47_TXT` + `EN_V47`), v48 adds `EN_V48D` (daily 2.0, in 55) and `EN_V48M` (modes, in 56), and v48.1 adds `EN_V481P` (bottom hint, in 57) and `EN_V481` (score card / progress / guide, in 58), all merged into the same lookup.

## Source layout & build (E)

When the split landed in v47.0.0, the inline script (933,624 B, 14,761 lines) moved into `src/` as ordered fragment modules (`src/js/00-core.js … 60-main-loop.js`) plus the page shell `src/template.html` and the ordered module list `src/manifest.json`. `tools/build.mjs` concatenates the fragments in manifest order and substitutes the single `@@TINCAN_SCRIPT_INNER@@` marker, so the build still produces one single-file `index.html`. v48.0.0 changed the module count 56 → 59 (`55-v48-daily2.js` 723 lines / 37,900 B, `56-v48-modes.js` 693 lines / 36,406 B, placeholder `57-v48-themes.js`, `55-main-loop.js` → `58-main-loop.js`). **v48.1.0: 59 → 61 modules** — new `57-v481-gamepad.js` (437 lines / 19,763 B, gamepad menu focus) and `58-v481-share.js` (656 lines / 31,130 B, Score Card / progress / guide); the old `57-v48-themes.js` → `59-v48-themes.js` (placeholder, 1 line / 127 B, content unchanged; theme 6 Frostport is planned for v49), the old `58-main-loop.js` → `60-main-loop.js` (111 lines / 4,193 B, rename only); manifest numbering stays 00…60. The built script is **1,126,533 B** (scriptBytes, 18,238 lines).

```powershell
cd github-publish
node tools/build.mjs                    # rebuild index.html and refresh src/snapshot.json
node tools/build.mjs --check            # verify index.html == build from src (byte-for-byte)
node tools/build.mjs --list             # print the 61 modules (duty + real byte size)
node tools/build.mjs --out=tmp/x.html   # write elsewhere (leaves index.html and snapshot untouched)
node --test tools/build.test.mjs        # T1–T5 build snapshot / consistency tests
npm run qa                              # in-repo QA: qa-daily2 (112 checks) + qa-modes (122 checks)
```

- **Edit `src/`, never hand-edit `index.html`** (it is a build artifact; `--check` and CI reject drift). Commit `src/` together with the rebuilt `index.html`.
- New modules must be registered in `src/manifest.json` (sequential two-digit prefixes; appending at the end is recommended) and must start on a top-level boundary, contain no `</script` literal and end with LF.
- Version bump: change `<title>` in `src/template.html` and `VER` in `src/js/00-core.js`, then rebuild (`src/snapshot.json` is rewritten); also sync `version` in `src/manifest.json` and the pinned version in T4 of `tools/build.test.mjs`, plus the usual release constants (root `manifest.json`, `sw.js`, `tools/ci-smoke.mjs`).
- Module map (61-row table), "common change → which file", troubleshooting and full conventions: `docs/ENGINEERING_zh.md` (Chinese); QA usage: `tools/qa/README.md`; contribution flow: `CONTRIBUTING.md`.

## Verification & hashes

**v48.1.0 (2027-01-01, released)**

- `index.html` = `index.v48.1.0.html`: **1,128,095 bytes**, SHA-256 `4D47D53E045AF8EA2107D38005062C951F04CD4F7F349DAAACD7E781573944EE`. **61 src modules**, scriptBytes 1,126,533 (18,238 lines); `VER='v48.1.0'`, `<title>TINCAN · 铁罐 v48.1.0</title>`. Adds full gamepad menu focus, the Score Card, unlock progress / first-run hint over v48.0.0; no gameplay values changed.
- `dist/TINCAN-v48.1.0.zip` (1,215,716 bytes, SHA-256 `5D177FB52216413E0273CD62BD8A8E9B6C67CA96874319EBB50E0338156B508C`, 17 entries; GitHub Release `v48.1.0` digest `sha256:5d177fb52216413e0273cd62bd8a8e9b6c67ca96874319ebb50e0338156b508c`); itch `tincan-html5-v48.1.0.zip` (1,143,697 bytes, SHA-256 `FB0F44796E8F1E1C2031927BFE178438597E4A4052415F639EC6C2448DEEDAD0`, browser-play checked) and `TINCAN-v48.1.0.zip`; release commit `27e17d1` (`27e17d18798b34025449b295c8a84bae8c2e3a3b`); Actions run `53134158660` success; Pages `built@27e17d1`; live smoke `ver=v48.1.0`, `renderGL=true`, `sw=true`, 0 errors. PWA `manifest.json` / `sw.js` / `package.json` updated to v48.1.0.
- Source/build consistency (E): `node tools/build.mjs --check` PASS, `node --test tools/build.test.mjs` **5/5** (T1–T5); in-repo `npm run qa` → `pass=112` + `pass=122`.
- Automated checks on the final candidate (`1,128,095 B / 4D47D53E…44EE`; logs `v481/logs-r4/`, `v481/logs-r5/`): `v481/eng/verify-v481.mjs` **ALL PASS** — qa_daily **89/89**, qa_i18n **132/132**, ci-smoke **13/13**; `qa_v48_daily2` **112/112**, `qa_v48_modes` **122/122**; existing regressions **486/486** (integration 64/64 incl. byte-identical Normal Heat 0 signatures vs the v46.0.0 baseline, extra 26/26, pad 98/98 with zero assertion changes, access 47/47, boss3 94/94, elite 58/58, armory2 99/99); **new** `test-pad481` **112/112**, `test-ux481` **58/58**; **0 real product defects** (r4's two failures were stale candidate-identity assertions in harness copies; both went green on the r5 rerun). Harness-copy adaptations only: qa_daily T7 allows the new `'成绩卡'` drawn text, access S5 module count 59→61, qa481ux G1 version → v48.1.0, qa481pad over focus ids gain `card` plus a new F3b (gamepad A on the Score Card chip saves and stays on the result screen), qa-merged / qa-run / qa-new path and version anchors. Full list: `docs/CHANGELOG_v48.1.0.md`.
- Compatibility hard line: zero gameplay change (`src/js/00–56` touched only in three host files with seven wiring lines: `08-input.js` tick hook / `clickOver` extraction / `v481CardClick`, `52-main-draw.js` five draw calls, `56-v48-modes.js` one footer call); Normal Heat 0 run signatures still `===` the v46.0.0 baseline; 11 achievements, 19 settings rows, armory 11 items / 295 badges, `OPT.keys` 9 actions unchanged; the only new localStorage key is `tincan.guide` (ignored by old versions).
- Performance: two 60 s live rounds on the final v48.1.0 — avgFps **234.37 / 235.53**, frame dt p50/p95/p99 4.2/4.3/4.3 ms (same as baseline), p99.9 **50.0 / 41.7 ms**, max 166.7 / 170.7 ms, work mean 1.83 / 1.53 ms, heap max 29.39 / 28.77 MB, pageErrors **0 / 0**, waves reached 7 / 6. Baseline v48.0.0: 236.22 / 37.4 / 187.5 / 1.82 / 29.29 / 0 → **on par, no visible regression** (p99.9 is driven by 14 / 7 sparse 50–70 ms frames; the two rounds differ by the same margin). See `docs/perf/PERF_SUMMARY_v48.1.0.md` and `docs/perf/PERF_SUMMARY_v48.0.0.md`.
- CI anchors are already updated to `EXPECTED_VERSION='v48.1.0'`, `EXPECTED_INDEX_SHA256=4D47D53E…44EE`, `EXPECTED_INDEX_BYTES=1128095` (`tools/ci-smoke.mjs`, commits `947ea3b` / `3b0dd52`).
- Release was executed on 2027-01-01 (see `docs/project/RELEASE_RECORD_v48.1.0.md`): `manifest.json` (name `TINCAN 铁罐 v48.1.0`), `sw.js` (cache `tincan-v48.1.0`, CORE includes `./index.v48.1.0.html`), `package.json` 48.1.0, `index.v48.1.0.html` copy, `dist/TINCAN-v48.1.0.zip`, GitHub Pages (Actions `53134158660` success), GitHub Release `v48.1.0`, itch HTML5 / offline packages, itch description v7 / install notes / Devlog 1950436 / five new screenshots; online smoke and records back-filled.

**v48.0.0 release (2026-12-31)**

- `index.html` / `index.v48.0.0.html`: **1,076,294 bytes**, SHA-256 `5B3E3754CAD5988059832AA67EB2819730BCB89961C0873BCCB01BC0AD7C9486`. **59 src modules**, scriptBytes 1,074,732; `VER='v48.0.0'`, `<title>TINCAN · 铁罐 v48.0.0</title>`. Adds Daily Challenge 2.0 (challenge codes, 7-day replays, daily modifier, streaks and weekly goal, Daily tab), the mode layer (11 modifiers, Mode chip / panel, fixed hotkey `M`), Weekly Challenge, Boss Rush, Endless with deep dive, and the Drop wave type over v47.2.0.
- `dist/TINCAN-v48.0.0.zip` and the itch HTML5 package: size and SHA-256 are recorded in `docs/project/RELEASE_RECORD_v48.0.0.md` and GitHub Release `v48.0.0` (built and recorded at release time).
- Source/build consistency (E): `node tools/build.mjs --check` PASS, `node --test tools/build.test.mjs` **5/5** (T1–T5); repo-root `node tools/ci-smoke.mjs` **13/13**.
- Automated checks on the final candidate: `v48/v480/eng/verify-v48.mjs` **ALL PASS** — daily-challenge QA **89/89**, bilingual i18n QA **132/132**, CI smoke **13/13**; new `qa_v48_daily2` **112/112** and `qa_v48_modes` **122/122**; existing feature/integration QA **486/486** (integration 64/64 incl. byte-identical Normal Heat 0 signatures vs the v46.0.0 baseline, extra 26/26, pad 98/98, access 47/47, boss3 94/94, elite 58/58, armory2 99/99); **0 real product defects** (failures were stale test assumptions / fixtures, adapted and recorded: qa_daily T5/T6/T7 use the v48 share template and keep the old `__v46.shareText()` assertions, qa_i18n A12 adds 模式 to the title and E1 adds `Modifier … · Code …` and `New Daily Record · Best this day: Wave 1`, access S5 module count 56→59, elite H2 expects 500 after the deposit because the 20261230 daily modifier `iron_skin` adds +150 on wave clear).
- Performance, 60 s live (2560×1600, Chrome 159.0.8154.113 headless, RTX 4060 Laptop D3D11, `demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`, seed 43, round 1 with profile): avgFps **236.22**, p99.9 **37.4 ms**, max **187.5 ms** (single outside-callback stall in wave 1: work 1.3 ms / outside 186.2 ms), **14,203 frames**, wave 6, kills 35, 3 long frames, 4 longtasks, work mean 1.82 ms, heap max 29.29 MB, pageErrors **0**. v47.2.0 baseline (idle retest): 236.01 / 37.6 ms / 166.6 ms / 14,222 frames / 6 long frames / 7 longtasks / work mean 1.35 ms / heap 29.52 MB / 0 — on par. Single profiled round, no second idle retest; the work-mean +0.47 ms is recorded as-is. Details: `docs/perf/PERF_SUMMARY_v48.0.0.md`.
- CI anchors updated to `EXPECTED_VERSION='v48.0.0'`, `EXPECTED_INDEX_SHA256=5B3E3754…C9486`, `EXPECTED_INDEX_BYTES=1076294`.
- Release-owner steps (Lead): `manifest.json` (name `TINCAN 铁罐 v48.0.0`), `sw.js` (cache `tincan-v48.0.0`, CORE includes `./index.v48.0.0.html`), `index.v48.0.0.html` copy, `dist/TINCAN-v48.0.0.zip`, GitHub Pages, GitHub Release `v48.0.0`, and the itch HTML5/offline packages (`tincan-html5-v48.0.0.zip` / `TINCAN-v48.0.0.zip`).

**v47.2.0 release (previous, 2026-12-30)**

- `index.html` / `index.v47.2.0.html`: **989,736 bytes**, SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`. 56 src modules, scriptBytes 988,174; `VER='v47.2.0'`, `<title>TINCAN · 铁罐 v47.2.0</title>`. Adds gamepad support, key rebinding, colour-blind palettes, Reduce Flashing and the v47.1.1 boss visibility pass (wilds `lungeFirst 2.0`, mire `subFirst 1.2` / `subDur 0.90` / `subDur2 0.75` / `hpMul 0.86`, phase-2 transition `sigCd = min(remaining, P2 interval)`) over v47.1.0.
- `dist/TINCAN-v47.2.0.zip` and the itch HTML5 package `tincan-html5-v47.2.0.zip`: size and SHA-256 in `docs/project/RELEASE_RECORD_v47.2.0.md` and GitHub Release `v47.2.0` (built and recorded at release time).
- Source/build consistency (E): `node tools/build.mjs --check` PASS, `node --test tools/build.test.mjs` **5/5** (T1–T5); repo-root `node tools/ci-smoke.mjs` **13/13**.
- Automated checks on the final candidate: `v48/v472/eng/verify-v472.mjs` **ALL PASS** — daily-challenge QA **87/87**, bilingual i18n QA **132/132**, CI smoke **13/13**. Feature/integration QA **486/486**: pad **98/98**, access **47/47**, boss3 **94/94**, elite **58/58**, armory2 **99/99**, integration **64/64**, extra **26/26**; **0 real product defects** (every failure was a stale test assumption or fixture, adapted and recorded: qa_daily T7 no longer compares the whole pause layout byte-for-byte with the v46 baseline since 16→19 settings rows is a design change; qa_i18n A7 / A7b moved from 16 to 19 rows and gained the new EN labels).
- TTK (Heat 0, 3 difficulties × 5 BOSS waves, estimate model + demo bot, **not human play**): all 15 rows inside ±15% (max 14.9%; forge +8.0, ruins −10.0, wilds −14.9 / −14.5 / −14.5, mire +13.3 / +8.1 / +6.2, sand 0.0); bot mire dive share 8.06% / 7.44% / 6.05% (v47.1.0: 0% / 0% / 6.37%), bot wilds +11.9 / +8.5 / +13.6%, mire −1.5 / −2.1 / +0.4%.
- Performance, 60 s live (2560×1600, Chrome 159, RTX 4060 Laptop D3D11, `demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`, seed 43, idle retest): avgFps **236.01**, p99.9 **37.6 ms**, max **166.6 ms** (a single outside-callback stall; work 3.2 ms, outside 163.4 ms), **14,222 frames**, wave 6, pageErrors **0**. v47.1.0 baseline: 235.95 / 37.4 ms / 175.1 ms / 0 — on par. The first run measured 125.78 / 70.9 ms / 333.4 ms under environment contention (user's Chrome windows / other activity) and recovered on the idle retest; both are recorded. Details: `docs/perf/PERF_SUMMARY_v47.2.0.md`.
- CI anchors updated to `EXPECTED_VERSION='v47.2.0'`, `EXPECTED_INDEX_SHA256=FB69B8D5…D157`, `EXPECTED_INDEX_BYTES=989736`.
- Release-owner steps (Lead): `manifest.json` (name `TINCAN 铁罐 v47.2.0`), `sw.js` (cache `tincan-v47.2.0`, CORE includes `./index.v47.2.0.html`), `index.v47.2.0.html` copy, `dist/TINCAN-v47.2.0.zip`, GitHub Pages, GitHub Release `v47.2.0`, and the itch HTML5/offline packages (`tincan-html5-v47.2.0.zip` / `TINCAN-v47.2.0.zip`).

**v47.1.0 release (previous, 2026-12-30)**

- `index.html` / `index.v47.1.0.html`: **968,929 bytes**, SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`. 56 src modules, scriptBytes 967,367. Adds the three missing themed bosses, Elite Bounty (P1), 6 Armory phase-2 items and the TTK tuning (`wilds.hpMul 0.85`, `ruins.armorFront 0.70`, `ruins.armorRear 1.10`) over v47.0.0.
- `dist/TINCAN-v47.1.0.zip`: size and SHA-256 in `docs/project/RELEASE_RECORD_v47.1.0.md` and GitHub Release `v47.1.0`.
- Source/build consistency (E): `node tools/build.mjs --check` PASS, `node --test tools/build.test.mjs` **5/5** (T1–T5).
- Automated checks on the final candidate: `v48/v471/eng/verify-v471.mjs` **ALL PASS** — daily-challenge QA **87/87**, bilingual i18n QA **132/132**, CI smoke **13/13**. Feature/integration QA **341/341**: boss3 **94/94**, elite **58/58**, armory2 **99/99**, integration **64/64**, extra **26/26**; **0 real product defects** (every failure was a stale test assumption or fixture, adapted and recorded).
- Performance, 60 s live (2560×1600, Chrome 159, RTX 4060 Laptop D3D11, `demo=1&wave=1&qlt=2&gl=1&yaw=40&art=rustforge`, seed 43): avgFps **235.95**, p99.9 **37.4 ms**, max **175.1 ms** (a single outside-callback stall; work 1.7 ms), 14,175 frames, reached wave 7 (including the wave-7 event wave), pageErrors **0**. v47.0.0 baseline: 236.16 / 33.4 ms / 175 ms / 0 — on par. Details: `docs/perf/PERF_SUMMARY_v47.1.0.md`.
- CI anchors updated to `EXPECTED_VERSION='v47.1.0'`, `EXPECTED_INDEX_SHA256=452159BC…A4B2`, `EXPECTED_INDEX_BYTES=968929`.
- Release-owner steps (Lead): `manifest.json` (name `TINCAN 铁罐 v47.1.0`), `sw.js` (cache `tincan-v47.1.0`, CORE includes `./index.v47.1.0.html`), `index.v47.1.0.html` copy, `dist/TINCAN-v47.1.0.zip`, GitHub Pages, GitHub Release `v47.1.0`, and the itch HTML5/offline packages (`tincan-html5-v47.1.0.zip` / `TINCAN-v47.1.0.zip`).

**v47.0.0 (previous release, 2026-12-30)**

- `index.v47.0.0.html`: 935,186 bytes, SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`; `dist/TINCAN-v47.0.0.zip`: 1,006,478 bytes, SHA-256 `DEB20B0FA9094B34A7D3B5C7B4E833C984391D91C15D2D7F93526845EC4A3244`.
- Daily QA 87/87, i18n QA 132/132, CI smoke PASS=13; feature/integration QA 408/409 (one fixture false positive); 60 s live avgFps 236.16, p99.9 33.4 ms. Details: `docs/project/RELEASE_RECORD_v47.0.0.md`.

**v46.1.0 (2026-12-30)**

- `index.v46.1.0.html`: 846,193 bytes, SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`; `dist/TINCAN-v46.1.0.zip`: 930,036 bytes, SHA-256 `F26A541FDEA6BB7354442F25C99F36A42F3173347C649F735E6E402ADE680BDF`.

**v44.1.0 (earlier public release, 2026-12-20)**

- `dist/TINCAN-v44.1.0.zip`: 541,510 bytes, SHA-256 `EB446D7A389408E7B1F072DDADCF9EDB181C8EA1D35E0E673DCB5D02A7ADEF42`, 14 entries.
- Entry `index.v44.1.0.html`: 790,615 bytes, SHA-256 `90D6815AE456EBB670482EDBEEF648FCF331CAF556AF98AAE7DD4419E7A9777F`.

## Known limitations (disclosed honestly)

- **v48.1 scope boundaries**: **no gameplay-value change**; gamepad does not cover tutorial / guide overlays, the key-rebinding sub-panel (`keysPanel`) or the challenge-code HTML input (keyboard / touch still needed there); the left-stick repeat is timed in 60 fps frame steps (slightly short first delay on high-refresh screens, slightly long at low frame rates; D-pad unaffected); at 640×360 the bottom focus-hint pill may slightly overlap the result-screen hint line / pause panel bottom edge (translucent, readable, non-blocking); focus is not cleared by mouse clicks; B does nothing on cards / between / over, and Back still toggles the view there; no physical-gamepad test. Score Card uses system fonts (slightly different glyphs on other OSes), falls back to the toast `Could not build the score card — take a screenshot instead` if `<a download>` is blocked, is generated locally only (no network), has no Web Share / clipboard image, never changes `S.mode` / score / save; the best values on the card come from the current local saves. `tincan.guide` is only a one-time hint flag (clearing site data / switching browsers shows it once more); the progress `bestWave` is a robust max over `tincan.history` (last 10), the current run and Endless bests, not an independent all-time record. Balance is not human-calibrated (bot data only, nothing rebalanced; the AIM bot is not built in and is seed-sensitive; no B / C samples). `tools/qa` stays a local acceptance harness (Windows + Chrome / Edge + Node ≥ 22, not in CI; `qa-modes` checks 12.4–12.7 need `index.v47.2.0.html` in the repo); `package.json.version` is metadata (still `48.0.0`); the **PWA cache name moves to `tincan-v48.1.0` at release** (root `manifest.json` / `sw.js` are still v48.0.0 in the candidate repo); the performance sample is **TBD**. Full list: `docs/KNOWN_LIMITATIONS_v48.1.0.md`.
- **v48 scope boundaries**: the challenge code proves the date only (20-bit check, **not anti-cheat**), no leaderboard / network / server, purely local; **since v48 the daily carries a modifier — the same date no longer plays identically to v47.x**; replay runs never write daily records / streaks / badges / bonuses (`daily_done` etc.); Weekly and Boss Rush grant no `boss:20/30`, `wave:30/50`, `heat5:*` badges and do not unlock Heat (a `no_boss_tide` week has no BOSS, so it cannot earn the weekly first-clear badge or BOSS achievements); Endless grants no Heat unlock and no `asc_*`, but `boss:20/30` and `wave:30/50` still fire; Endless resume follows the standard `tincan.run` convention (no grid stored) and existing load behaviour; `tight_draft`'s reroll limit only constrains regular wave-clear drafts, not event bonus picks; the former gamepad limitation on the Mode chip / mode panel / Daily tab was **fixed in v48.1.0** (the code input overlay still needs keyboard / touch), and `M` is a fixed hotkey outside key rebinding; theme 6 Frostport is not done (`59-v48-themes.js` placeholder, planned for v49); multi-tab read-modify-write last-writer-wins (as since v46); v47.2.0 reading a v48 save ignores unknown keys without crashing, `tincan.daily/.hist` structure is unchanged, and new badge keys stay in `granted` ignored by old versions without re-granting (see `docs/ROLLBACK_v48.0.0.md`).
- **v48 verification note**: every existing-harness failure was a stale assumption / fixture (adaptations listed under Verification), never a gameplay change made to pass; new QA (`v48/v480/qa-new/daily2`, `qa-new/modes`) and all regressions ran on the final candidate. Performance is a single 60 s round (wave 1–6; BOSS combat from wave 10 not covered frame-by-frame); weekly / Boss Rush / Endless / modifier-specific performance, long sessions, mobile / low-end devices and the 2D fallback were not re-measured; balance values (modifier pairs, deep-dive curve, Boss Rush ranks / time bonus) are design values with bot / shape checks only, not human-play calibration. The English UI passed automated QA but has not been reviewed by a native speaker.
- **v47.2 scope boundaries (inherited; the “menus need mouse / touch / keyboard” limit is superseded by v48.1.0 gamepad menu focus — tutorial / guide overlays, key rebinding and the code input still need them)**: **no physical gamepad was tested** (only `simPad` injection + the standard-mapping code path), hot-plug relies on the per-frame poll (no `gamepadconnected` handler), no rumble / response curve / hold-to-repeat; pause `P` / `Esc` and confirm `Space` / `Enter` are fixed, arrow keys / `ShiftRight` / left mouse button are fixed aliases; tutorial text still says WASD / Shift (does not follow rebinds); the colour-blind palette only remaps the `enemyAlert` family (not the whole theme / map / UI; e.g. the `14-flow-field` `#ff9ed0` overload ring is not covered); Reduce Flashing covers the full-screen white flash, the Mire lightning wash and 8 sin-pulsing telegraph / warning cores (mostly 0.95; spawn warning rings 0.93; invulnerability sheen 0.5) — other low-frequency pulses and local transient feedback are not converted; 19 settings rows at 640×360 are dense (≈15.4 px row height; no overlap, clickable, tested); Wilds can still miss the lunge against the greedy extreme build (~2.3 combat seconds — an observation item), mire Easy model deviation +13.3% sits near the upper edge, balance remains estimate model + bot, not human play; mobile / low-end devices were not tested and the 60 s run did not cover frame-by-frame BOSS combat from wave 10 (this sample reached wave 6).
- **Public repo tests**: `tools/build.test.mjs` + CI `ci-smoke`; since v48.1.0 also two in-repo QA harnesses (`tools/qa/qa-daily2.mjs` 112 checks, `tools/qa/qa-modes.mjs` 122 checks, `npm run qa`), run **locally only** and not in CI; the remaining feature / i18n / performance harnesses still live in the local workspace.
- **English line lengths**: the UI auto-shrinks text to fit; a few long English sentences render at small font sizes. No overflow was detected in QA at the tested viewports (1230×720, 840×450, 390×844 logical; 1.0× DPR).
- **Settings headers** `SETTINGS` / `PAUSED` on the pause panel remain English in both languages (existing game style).
- **Daily Challenge is local-only**: no leaderboard, no cloud sync; `tincan.daily.hist` and `tincan.daily2`'s date maps keep the last 7 days; daily runs do not write `tincan.run` and restart on refresh; the Daily Challenge is always Heat 0; v48's Weekly / Boss Rush / Endless records live in `tincan.weekly` / `tincan.rush` / `tincan.endless` (ignored by v47.2.0).
- **PWA**: offline install requires HTTP(S) (or localhost); the installed service worker cache name moves with each release (`tincan-v46.1.0` → `tincan-v47.0.0` → `tincan-v47.1.0` → `tincan-v47.2.0` → `tincan-v48.0.0` → `tincan-v48.1.0` at release; old caches are cleared on activate) — a reload may be needed after an update, and another one after a rollback.
- **Performance (v46.1+ / v47 / v48)**: between-wave refits still pause for 56–64 ms per occurrence (v46.1 measurements; the 66.6 ms frames in the v48 sample are of the same kind); a ~23.5 MB CPU canvas/texture cache and a +0.2–0.3 s first load remain; v48 sample: frames 14,203, avgFps 236.22, p99.9 37.4 ms, max 187.5 ms (single startup stall), longtasks 4, heap max 29.29 MB, pageErrors 0 (single profiled round; work mean 1.82 ms vs 1.35 ms recorded as-is). Tests cover the default art with a limited wave range; long sessions, low-end devices and mobile were not re-measured. Inherited v44.1.0 FX WARNs remain (muzzle first-use compile margin ≈0.4 ms, tread warm-up ≈+562.8 ms once, damage/dash visual boundaries); full 36-run/long-session/VRAM coverage is not closed.
- **Full v48.1 disclosures**: `docs/KNOWN_LIMITATIONS_v48.1.0.md`; **v48.0.0**: `docs/KNOWN_LIMITATIONS_v48.0.0.md`; previous: `docs/KNOWN_LIMITATIONS_v47.2.0.md`, `docs/KNOWN_LIMITATIONS_v47.1.0.md`, `docs/KNOWN_LIMITATIONS_v47.0.0.md`, `docs/KNOWN_LIMITATIONS_v46.1.0.md`.

## License

- **MIT License** — © 2026 BlueSkyFpnd. Free to use, copy, modify, merge, publish, distribute, sublicense and/or sell; keep the copyright and permission notice. Provided "as is", without warranty.
- `vendor/three.min.js` — Three.js r147, MIT © 2010–2022 three.js authors, see `vendor/THREE-LICENSE.txt`.

## Credits

- **TINCAN Team** — design, programming, art direction, procedural art and synthesised audio. GitHub: [BlueSkyFpnd](https://github.com/BlueSkyFpnd)
- **Three.js** — r147 (vendored), MIT.
- v46 contributions: Stream A (daily challenge, achievements, records), Stream B (English localisation, language switch, bilingual QA), Stream C (performance investigation & release verification), coordinated by the project lead.
- v47.0.0 contributions: Stream 1 (themed bosses: Slag Tyrant, Ruin Bastion), Stream 2 (between-wave events: Supply Cache, Shrine), Stream 3 (Heat 1–10, Iron Badges, Armory MVP, 2 achievements), coordinated and merged by the project lead; docs, QA adaptations and launch copy by the release team.
- v47.1.0 contributions: Stream 1 (Prairie Alpha, Sirocco Vortex, Mire Lurker — 5/5 themed bosses), Stream 2 (Elite Bounty P1), Stream 3 (Armory phase 2: 6 items), plus the TTK balance study and tuning, coordinated and merged by the project lead; docs, QA adaptations and launch copy by the release team.
- v47.2.0 contributions: the v47.1.1 boss visibility pass (Prairie Alpha / Mire Lurker timing, phase-2 transition timer carry-over), the pad line (gamepad support + keyboard key rebinding), the access line (colour-blind palettes + Reduce Flashing), merged and bumped by the project lead; docs, QA adaptations (pad 98/98, access 47/47) by the release team.
- v48.0.0 contributions: the daily2 line (Daily Challenge 2.0: challenge codes, daily modifier, replays, streak / weekly-goal badges, Daily tab, code input overlay, share text) and the modes line (V48_MODS 11 modifiers, Weekly Challenge, Boss Rush, Endless, mode panel / chip, drop wave type), merged and bumped by the project lead; docs, QA adaptations and launch copy by the release team.
- v48.1.0 contributions: the pad line (gamepad menu focus across eight contexts), the ux line (Score Card, unlock progress / modes footer, first-run hint), the tools line (in-repo QA harnesses, `package.json`, `CONTRIBUTING.md`, 105-week docs fix), a measurement-only balance study (Boss Rush / Endless deep dive / weekly modifiers), merged and bumped by the project lead; docs and QA adaptations by the release team.

## Links

- Play: <https://blueskyfpnd.github.io/TINCAN/>
- Source: <https://github.com/BlueSkyFpnd/TINCAN>
- Releases: <https://github.com/BlueSkyFpnd/TINCAN/releases>
- Issues: <https://github.com/BlueSkyFpnd/TINCAN/issues>
- itch.io: <https://cest.itch.io/tincan>
