# @fz/core

These rules hold for `@fz/core`, the small helpers the games share, with no
framework and no platform, so a game's rules may import them. The
frontend's, in [frontend/AGENTS.md](../../AGENTS.md), and the repository's
apply too.

- **`src/math.ts`, `src/sweep.ts` and `src/grid.ts` keep to arithmetic
  every engine rounds alike:** `+`, `-`, `*`, `/` and the functions of
  `Math` whose every digit the standard fixes, which `EXACT_MATH` lists in
  `../dev/src/presets/eslint/exact_math.ts`.
  Never `**`, `Math.hypot()` or another. Brick Fuzz Pop's rules call the
  first two, and Rickashay's `src/math.ts`, Fuzz Flux's rules the third,
  and their replays must meet in one browser what they met in another. Lint
  holds those games' own files to this (`phaserGameLayers({ exact })`), and
  `exactMath()` in `eslint.config.js` holds these three. A helper their
  rules come to call owes the same, and joins that list.
- **A failing pin in `src/random.spec.ts` or `src/sweep.spec.ts` means the
  change is wrong, not the pin.** Saved games, screenshots and replays keep
  to the numbers a seed gives and the shares a sweep gives. What must give
  others is a new function, not an edit.
