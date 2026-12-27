---
name: fuzzley-ui
description: Which piece of the shared libraries under frontend/lib/ to reach for (a token, mixin, component, service or helper), how an app adopts them, and what a change to one keeps. Triggers on: @fz/style, @fz/ui, @fz/game-ui, @fz/core, @fz/brick-wall, @fz/dev, fz-dialog, fz-icon, design tokens, palette, game bar, settings drawer, RunLifecycle, storedSignal, FieldPlay, shared component.
---

# The shared UI libraries

The site and the games share how they look and much of how they behave
through the libraries under `frontend/lib/`. This skill routes to each
library's pieces, says how an app takes them up, and sets out what a change
to a library keeps. A library's own `AGENTS.md` adds the few rules that are
its own.

## References

| Library              | Read                                                                                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`@fz/style`**      | [references/style.md](references/style.md) — Every app: palettes, tokens, global CSS, `.fz-button`, mixins, `theme.js`, fuzzball, page icons, stylelint, testing                   |
| **`@fz/ui`**         | [references/ui.md](references/ui.md) — Every Angular app: dialogs, confirm, announcer, theme, icons, radio group, storage, fuzzball, capture, picture, `onDemand()`, testing       |
| **`@fz/game-ui`**    | [references/game-ui.md](references/game-ui.md) — Only Angular games: bar/menus, viewport, frame, settings, Less motion, help, Levels, `RunLifecycle`, reports, debug, testing      |
| **`@fz/core`**       | [references/core.md](references/core.md) — Framework-free rules/view: random, JSON readers, clock, event log, `FieldPlay`, run/keys, sweeps, sound mix, undo, motion, testing      |
| **`@fz/brick-wall`** | [`brick-wall-pieces`](../../../frontend/lib/brick-wall/.agents/skills/brick-wall-pieces/SKILL.md) — Wall games' layered library (`rules`, `view`, `scene`, `app`, `testing`)       |
| **`@fz/phaser`**     | [`phaser-core`](../phaser-core/SKILL.md) — Phaser games: canvas, host, scene helpers, shapes, paint, fuzzball, bricks, inks, layout, headless Phaser testing                       |
| **`@fz/dev`**        | [references/dev.md](references/dev.md) — Checks, builds and `tools/` (never bundled): ESLint/Vitest/Vite/tsconfig presets, Chrome, layout, screenshots, sounds/synth, spec helpers |

Before writing a style, component, service or helper, open the library's
reference above: an app writes its own only for what is its alone. Each
library's own rules live in `frontend/lib/<name>/AGENTS.md`, and each
reference lists its library's spec helpers. An entry maps into its library's
`src/`, as the `exports` of its `package.json` say: `@fz/ui/dialog` is
`frontend/lib/ui/src/dialog/`, and `@fz/core/clock` is
`frontend/lib/core/src/clock.ts`.

## Palettes and their modes

- **The palette in use is `data-theme` on `<html>`,** which `theme.js` sets
  before anything paints and `ThemeService` changes. Each palette sets every
  role, and its `color-scheme`, in
  `frontend/lib/style/src/tokens/_palettes.scss`, and
  `frontend/lib/style/src/themes.ts` lists the palettes with their modes.
- **A tint of `--fz-text` turns with the mode:** dark in a light palette,
  light in a dark one. What lies on a game's table rather than on its chrome
  takes `--fz-on-felt`, the felt's own ink, instead.
- **An element can carry a palette of its own** (`data-theme` on it, as a
  swatch does). The tints and surfaces follow it there too.

## Adopting the libraries in an app

A new game starts as a copy of one, as `frontend/games/AGENTS.md` says, with
these steps done. The site and the Solitaire Collection are the worked
examples, and Minesweeper (`frontend/games/minesweeper/`) shows the steps
with nothing else around them.

1. **Depend on them.** List `"@fz/style": "workspace:*"` in the app's
   `package.json`, and for an Angular app `@fz/ui` and, for a game,
   `@fz/game-ui`, with their peers `@angular/aria` and `@angular/cdk`. Run
   `yarn install` from `frontend/`. Nothing in `lib/` is built: the app
   compiles each library from its source.
2. **Add the Vite plugin,** `fuzzleyStyle()` from `@fz/style/vite`, as
   `frontend/site/vite.config.ts` does. A game gets it from `@fz/dev/vite`'s
   `gameConfig()`. It writes `theme.js` and the page's icons, and the tags
   that load them at the top of `<head>`, so the page writes none of them.
   The page keeps its own `theme-color`.
3. **Load the global stylesheet first.** `@use "@fz/style/global";` at the
   top of the app's own, as in
   `frontend/games/solitaire/src/ui/app/styles/global.scss`, or
   `@use "@fz/style/tokens";` alone for a page that keeps its own reset and
   element styles. A game on `@fz/game-ui` uses `@fz/game-ui/global`
   instead, which loads it and publishes the bar's size as
   `--fz-bar-height` and `--fz-rail-width`. Every library rule sits in a
   cascade layer and the app's rules in none, so the app's always win:
   adjust a shared style by writing your own, never by out-specifying the
   library's.
4. **Lint with the preset.** `extends: ["@fz/style/stylelint"]`, as in
   `frontend/games/solitaire/stylelint.config.js`, listing in its
   `overrides` only a file that must write a color, such as a drawing's.
5. **Wire the Angular pieces.** Put one `<fz-announcer />` and one
   `<fz-confirm-dialog />` in the root template. Provide `THEME_COLOR_ROLE`
   where the browser's toolbar should take another role than `bar`, or
   `null` where the app sets `theme-color` itself, as
   `frontend/games/solitaire/src/ui/app/main.ts` does. Have the specs' setup
   call `setupAngularTests()` from `@fz/ui/testing`, which installs the
   dialog polyfill, and hand each test `provideMemoryStorage()` through its
   `providers`: in a game, by `@fz/game-ui/testing`'s `shellSpecProviders()`,
   which holds it, as `frontend/games/solitaire/src/test-setup.ts` does.
6. **Check text on the table.** Text on glass over the app's own table
   depends on the table too: hold it to 4.5:1 over every table color, as
   `frontend/games/solitaire/src/ui/app/styles/contrast.spec.ts` does. A
   game that draws on the palette's own roles checks what it draws in every
   palette instead, as
   `frontend/games/minesweeper/src/app/board/contrast.spec.ts` does. Each
   compiles the app's global stylesheet and measures it with
   `@fz/style/testing`.

## Changing a library

- **A piece added, renamed or given other inputs updates its own library's
  reference in the same change:** `references/<lib>.md` here,
  `frontend/lib/brick-wall/.agents/skills/brick-wall-pieces/SKILL.md` for
  `@fz/brick-wall`, or the matching file under
  `.agents/skills/phaser-core/references/` (`library.md`,
  `scene-lifecycle.md`, `phaser4-surprises.md` or `testing.md`) for
  `@fz/phaser`. Edit this `SKILL.md` only when a library's summary or adoption
  steps change. No `AGENTS.md` lists what a library holds.
- **Everything shared carries `fz`:** tokens, classes, layers, selectors.
  An app's own names carry none.
- **A component reads no viewport.** What changes with the layout is an
  input the app binds, such as the bar's `compact`, to what a game's
  `GameViewportService` says or the site's own breakpoints.
- **A palette role goes into every palette at once,** and into
  `PALETTE_ROLES` in `frontend/lib/style/src/themes.ts`. The build fails
  without the first and a spec without the second. Nothing fails a role
  that carries text, or sits behind it, with no pair in
  `frontend/lib/style/src/tokens/contrast.spec.ts`, so add it.
- **Accessibility is the component's job,** by the `web-game-accessibility`
  skill's rules, so an app can't forget them.
- **No library is built.** Every app compiles it from its source, so
  `yarn verify:changed` checks each app that depends on the one changed.
