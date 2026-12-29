## What & why

<!-- One or two sentences: what changes, and what problem it solves. Link an issue with "Fixes #123" if there is one. -->

## How to test it

<!-- Commands or steps a reviewer can run. For gameplay/UI changes, give a URL with debug params, e.g.
`index.html?auto=1&gl=1&wave=1&seed=43&lang=en`, and say what should be different. -->

- [ ] `node tools/ci-smoke.mjs` passes (if you changed `index.html`, update the version/SHA/bytes anchor constants at the top of `ci-smoke.mjs` only when the change is intended for release).
- [ ] Desktop 3D (`?auto=1&gl=1&wave=1&seed=43&lang=en`) reaches `S.mode === 'play'` with no page exceptions or console errors.
- [ ] 2D fallback (`?auto=1&gl=0&wave=1&seed=43&lang=zh`) still reaches play with no errors.
- [ ] Daily Challenge was opened once and behaves the same as before (or the change is described below).
- [ ] Both languages checked if any user-facing text was added or changed.

## Scope / notes

<!-- Keep the diff focused. Call out: new or changed localStorage keys (old saves must still load), changes to daily-run rules, new text in both the Chinese source strings and the inline EN dictionary, screenshots/GIFs if visuals changed. -->

## Screenshots (optional)

<!-- Before/after for UI or visual changes. -->
