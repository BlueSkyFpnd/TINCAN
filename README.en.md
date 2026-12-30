# TINCAN

> A top-down tank roguelite in a single HTML file: build one tank, clear waves, draft upgrade cards, break the Fortress BOSS, and see how long you can last.
> Current release: **v47.2.0** (2026-12-30; English + Simplified Chinese) · single-player · offline-friendly · single-file HTML.

TINCAN is a top-down tank roguelite about "building your own tank and surviving random waves". It ships with five themes, five wave archetypes, a Fortress BOSS every 10th wave, three difficulties, 5-card upgrade drafts, an 8-slot Workshop, autosave, and a Canvas2D fallback for WebGL-less devices.

**New in v47.2.0**: **gamepad support** (Gamepad API, standard mapping), **keyboard key rebinding** (9 actions), a **colour-blind palette** (red-green / blue-yellow remaps of the enemy alert colour) and **Reduce Flashing** (full-screen white flash, Mire lightning wash and 8 pulsing telegraph cores), plus the **v47.1.1 boss visibility pass** (Prairie Alpha lunges earlier, Mire Lurker's first dive lands before phase 2, the phase-2 transition no longer swallows the signature timer). Everything from v47.1.0 — all five themed bosses (Prairie Alpha, Mire Lurker, Sirocco Vortex, Slag Tyrant, Ruin Bastion), the Elite Bounty event, the 11-item Armory, the themed-boss TTK balance — plus v47's Heat 1–10, Supply Cache and Shrine events, v46's Daily Challenge, Chinese/English runtime switching, Records and performance work carries over.

## Play now

- **Play in your browser (GitHub Pages)**: <https://blueskyfpnd.github.io/TINCAN/> — serves `index.html` (v47.2.0, Chinese + English; switch via Settings → Language).
- **itch.io page**: <https://cest.itch.io/tincan> — free download of the same v47.2.0 build and an in-page HTML5 build (plus cover, gameplay GIFs and screenshots).
- **Download the release package**: [`dist/TINCAN-v47.2.0.zip`](dist/TINCAN-v47.2.0.zip) — size and SHA-256 are recorded in the GitHub Release `v47.2.0` and in `docs/project/RELEASE_RECORD_v47.2.0.md`. Extract and open `index.html` (or `index.v47.2.0.html`).
- **Kept for rollback**: `index.v47.1.0.html` (968,929 bytes, SHA-256 `452159BCA0F05D20EB97DB8EC45CEB4EA8A23044DCCE14400A064D6DE9DBA4B2`), `dist/TINCAN-v47.1.0.zip`, `index.v47.0.0.html` (935,186 bytes, SHA-256 `77F1F78F6713B2DAC79F78B14283B2261821847D11ED5E3FC446BEACA991E6FE`), `dist/TINCAN-v47.0.0.zip`, `index.v46.1.0.html` (846,193 bytes, SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`), `dist/TINCAN-v46.1.0.zip`, `index.v44.1.0.html` and `dist/TINCAN-v44.1.0.zip`. See `docs/ROLLBACK_v47.2.0.md`.
- **Run from the repository**: open `index.html` directly (same bytes as `index.v47.2.0.html`: **989,736 bytes**, SHA-256 `FB69B8D50C581D7C89C78980E9EE787F5C40B5ECCB4A1A9F1CB8BD22A36BD157`), or serve the repository over HTTP for PWA/offline caching:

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
| Colour-blind Palette / Reduce Flashing / Controls | Settings rows 7, 8 and 19 (apply immediately, saved in `tincan.opt`) |
| Language | Settings → **Language** (中文 / English; applies immediately and is remembered) |

**Touch (landscape):** drag the left half to move; double-tap the left half to dash; hold and drag the right half to aim and fire; two fingers in the upper gesture zone to rotate / tilt / zoom the camera. On-screen buttons handle pause, view toggle and menus.

**Gamepad (new in v47.2.0, Gamepad API standard mapping):** left stick + D-pad move (0.2 dead zone, yaw-transformed like WASD), right stick aims (falls back to the mouse on release), RT or RB fires, A dashes, Start pauses / resumes, Back / Select toggles the view; on the title screen D-pad left / right picks the starting wave and A starts. Covers in-run and title only — card draft, refit, Workshop and panels still need mouse / touch / keyboard (no gamepad card picking). No physical-gamepad test (only `simPad` injection + the standard-mapping code path).

**Key rebinding (new in v47.2.0):** Settings → **Controls** (last row) opens a sub-panel with 9 actions — move up / down / left / right, fire, dash, toggle view, scanlines, fullscreen (defaults `W/S/A/D`, `Space`, `ShiftLeft`, `KeyV`, `KeyC`, `KeyF`). Click an action, press the new key; `Esc` cancels; conflicts swap automatically; Restore Defaults and Back. Fixed: pause `P` / `Esc`, confirm `Space` / `Enter`; fixed aliases: arrow keys = move, `ShiftRight` = dash, left mouse button = fire. Stored in `tincan.opt` (`keys`); old saves default to the standard layout. Tutorial text still says WASD / Shift.

**Colour-blind Palette / Reduce Flashing (new in v47.2.0):** Settings → **Colour-blind Palette** cycles OFF / Red-green (`enemyAlert` → `#FF4DA6` magenta) / Blue-yellow (`enemyAlert` → `#FF2E63` rose); only the enemy alert colour family is remapped (not the whole theme / map / UI), applied instantly in 2D and GL. **Reduce Flashing** stops the full-screen white flash and the Mire lightning wash (game state unchanged) and turns 8 sin-pulsing telegraph / warning cores into constants (mostly 0.95; spawn warning rings 0.93; invulnerability shield sheen 0.5). Screen shake and scanlines stay independent settings.

## What's new in v47.2.0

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
- Scope: in-run + title only; card draft, refit, Workshop and panels still need mouse / touch / keyboard (**no gamepad card picking**). No physical gamepad was tested — only `simPad` injection plus the standard-mapping code path. Hot-plug is discovered by the per-frame poll (no `gamepadconnected` handler); no rumble, no response curve outside the dead zone, no hold-to-repeat.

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

Full detail: `docs/RELEASE_NOTES_v47.2.0.md`, `docs/CHANGELOG_v47.2.0.md`, `docs/KNOWN_LIMITATIONS_v47.2.0.md`, `docs/ROLLBACK_v47.2.0.md` (Chinese).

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
index.v47.2.0.html / index.html   playable entry, v47.2.0 (Chinese + English)
index.v47.1.0.html          previous release entry (kept for rollback)
index.v47.0.0.html          earlier release entry (kept for rollback)
index.v46.1.0.html          earlier release entry (kept for rollback)
index.v44.1.0.html          earlier release entry (kept for rollback)
src/                        modular source (E): template.html + manifest.json + snapshot.json + 56 ordered modules in js/
tools/build.mjs             src/ → single-file index.html builder (--check / --out / --list / --no-syntax)
tools/build.test.mjs        build snapshot / consistency tests (node --test, T1–T5)
manifest.json / sw.js / icons/   PWA manifest (v47.2.0), service worker (cache tincan-v47.2.0), icons
vendor/                     vendored Three.js + license (THREE-LICENSE.txt)
dist/                       release ZIPs: TINCAN-v47.2.0.zip (current; size/SHA in the Release and docs/project/RELEASE_RECORD_v47.2.0.md), TINCAN-v47.1.0.zip, TINCAN-v47.0.0.zip, TINCAN-v46.1.0.zip and TINCAN-v44.1.0.zip (rollback)
docs/                       release notes, changelog, known limitations, rollback, gameplay (zh),
                            perf/PERF_SUMMARY_v47.2.0.md, perf/PERF_SUMMARY_v47.1.0.md, perf/PERF_SUMMARY_v47.0.0.md, perf/PERF_REPORT_v46.md,
                            screenshots/, ITCH_PAGE.md, project records, QA summaries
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

When the split landed in v47.0.0, the inline script (933,624 B, 14,761 lines) moved into `src/` as 56 ordered fragment modules (`src/js/00-core.js … 55-main-loop.js`) plus the page shell `src/template.html` and the ordered module list `src/manifest.json`. `tools/build.mjs` concatenates the fragments in manifest order and substitutes the single `@@TINCAN_SCRIPT_INNER@@` marker, so the build still produces one single-file `index.html` — byte-for-byte identical to the pre-split release (structure only: no behaviour, number or copy changes). Parallel work can edit separate module files instead of running 3-way merges over one 14.7k-line inline script. v47.2.0 added no modules; the built script is 988,174 B (scriptBytes).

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

**v47.2.0 release (2026-12-30)**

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

- **v47.2 scope boundaries**: gamepad covers in-run + title only (card draft, refit, Workshop and all panels still need mouse / touch / keyboard; no gamepad card picking), **no physical gamepad was tested** (only `simPad` injection + the standard-mapping code path), hot-plug relies on the per-frame poll (no `gamepadconnected` handler), no rumble / response curve / hold-to-repeat; pause `P` / `Esc` and confirm `Space` / `Enter` are fixed, arrow keys / `ShiftRight` / left mouse button are fixed aliases; tutorial text still says WASD / Shift (does not follow rebinds); the colour-blind palette only remaps the `enemyAlert` family (not the whole theme / map / UI; e.g. the `14-flow-field` `#ff9ed0` overload ring is not covered); Reduce Flashing covers the full-screen white flash, the Mire lightning wash and 8 sin-pulsing telegraph / warning cores (mostly 0.95; spawn warning rings 0.93; invulnerability sheen 0.5) — other low-frequency pulses and local transient feedback are not converted; 19 settings rows at 640×360 are dense (≈15.4 px row height; no overlap, clickable, tested); Wilds can still miss the lunge against the greedy extreme build (~2.3 combat seconds — an observation item), mire Easy model deviation +13.3% sits near the upper edge, balance remains estimate model + bot, not human play; music expansion and Daily Challenge 2.0 are not done; mobile / low-end devices were not tested and the 60 s run did not cover frame-by-frame BOSS combat from wave 10 (this sample reached wave 6).
- **v47.2 verification note**: every failure in feature/integration QA was a stale test assumption or a fixture issue, not a product defect (qa_daily T7 no longer requires the pause layout to equal the v46 baseline byte-for-byte — 16→19 settings rows is a design change; it now checks the refit buttons / chips against the baseline plus the pause action ids / jump keys; qa_i18n A7 / A7b moved from 16 to 19 rows with the new EN labels). New English text passed automated checks (no leftover Chinese in the EN settings / Controls sub-panel / capture state), but the English UI as a whole has not been reviewed by a native speaker. Old harnesses (`v48/v471` and earlier) are stale for v47.2 — `v48/v472` is the reference.
- **Public repo tests**: still only `tools/build.test.mjs` + CI `ci-smoke` (the feature QA harness lives in the local workspace).
- **English line lengths**: the UI auto-shrinks text to fit; a few long English sentences render at small font sizes. No overflow was detected in QA at the tested viewports (1230×720, 840×450, 390×844 logical; 1.0× DPR).
- **Settings headers** `SETTINGS` / `PAUSED` on the pause panel remain English in both languages (existing game style).
- **Daily Challenge is local-only**: no leaderboard, no cloud sync; `tincan.daily.hist` keeps the last 7 days; daily runs do not write `tincan.run` and restart on refresh; the Daily Challenge is always Heat 0.
- **PWA**: offline install requires HTTP(S) (or localhost); the installed service worker cache name moves with each release (`tincan-v46.1.0` → `tincan-v47.0.0` → `tincan-v47.1.0` → `tincan-v47.2.0`; old caches are cleared on activate) — a reload may be needed after an update, and another one after a rollback.
- **Performance (v46.1+ / v47)**: between-wave refits still pause for 56–64 ms per occurrence (v46.1 measurements; the 58.4–62.7 ms frames in this sample match); a ~23.5 MB CPU canvas/texture cache and a +0.2–0.3 s first load remain; this run: longtasks 7, heap max 29.52 MB. Tests cover the default art with a limited wave range; long sessions, low-end devices and mobile were not re-measured. Inherited v44.1.0 FX WARNs remain (muzzle first-use compile margin ≈0.4 ms, tread warm-up ≈+562.8 ms once, damage/dash visual boundaries); full 36-run/long-session/VRAM coverage is not closed.
- **Full v47.2 disclosures**: `docs/KNOWN_LIMITATIONS_v47.2.0.md`; previous: `docs/KNOWN_LIMITATIONS_v47.1.0.md`, `docs/KNOWN_LIMITATIONS_v47.0.0.md`, `docs/KNOWN_LIMITATIONS_v46.1.0.md`.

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

## Links

- Play: <https://blueskyfpnd.github.io/TINCAN/>
- Source: <https://github.com/BlueSkyFpnd/TINCAN>
- Releases: <https://github.com/BlueSkyFpnd/TINCAN/releases>
- Issues: <https://github.com/BlueSkyFpnd/TINCAN/issues>
- itch.io: <https://cest.itch.io/tincan>
