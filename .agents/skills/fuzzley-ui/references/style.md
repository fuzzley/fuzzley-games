# `@fz/style`

Every app, Angular or not, takes `@fz/style` (`frontend/lib/style/`). Its own
rules are in `frontend/lib/style/AGENTS.md`.

`fz.` below is `@use "@fz/style" as fz;`. A game's component stylesheets take
the same mixins, and `@fz/game-ui`'s, through the game's own toolkit (a `@use`
of the game's `styles` as `*`, which forwards `@fz/game-ui/toolkit`), so there
they carry no prefix. Each mixin's doc comment, in
`frontend/lib/style/src/toolkit/`, says the markup it styles.

## Tokens, classes and mixins

- **A color:** A palette role, `var(--fz-<role>)`, one of `PALETTE_ROLES` in `frontend/lib/style/src/themes.ts`, or a tint of the text: `--fz-wash-1` to `-4` for a fill, `--fz-edge-1` to `-4` for a border; `--fz-accent-wash` and `--fz-danger-wash` for a chosen or a danger fill, and `--fz-focus-ring-color`
- **A label on a filled color:** Its pair: `--fz-on-accent`, `--fz-on-warning`, `--fz-on-danger`, and `--fz-on-felt` for what is drawn on a game's table
- **A bar, drawer, modal, card or well over a game:** A surface: `--fz-bar-glass`, `--fz-panel-glass`, `--fz-float`, `--fz-well`. Each is glass in a dark palette and solid in a light one
- **A part of a page in a hue of its own, such as a row of games:** A hue, `--fz-violet`, `--fz-green`, `--fz-blue` or `--fz-coral` (`HUES` in `frontend/lib/style/src/themes.ts`, and `fz.$hues`, from `@use "@fz/style" as fz;`, for a stylesheet that does something with each), for a drawing in it, and its tint, `--fz-<hue>-tint`, for a surface: the raised panel with a share of the hue mixed in, less in a dark palette, on which the text, the muted text and the accent stay readable
- **Space, type, radius, shadow, motion:** The scales: `--fz-space-*`, `--fz-font-*`, `--fz-leading-*`, `--fz-radius-*`, `--fz-shadow-*`, `--fz-ease-*`, `--fz-duration-*`, `--fz-tap-target`
- **A button:** `class="fz-button"`, with a tone (`fz-button-secondary`, `-warning`, `-danger`) or a shape (`fz-button-circle`, `-block`, `-large`) beside it. It dims itself while `disabled` or `aria-disabled="true"`
- **A small label:** `class="fz-badge"`, or `fz-badge fz-badge-accent`
- **Text only a screen reader reads:** `class="fz-visually-hidden"`, or the `fz.visually-hidden` mixin
- **A frosted surface, an icon button, a tap target:** `fz.glass($blur)`, `fz.glass-none` (to clear the blur), `fz.icon-button`, `fz.tap-target`, `fz.transition(…)`, `fz.flex-center`
- **A key the player presses, shown as its keycap:** `fz.keycap` on its `kbd`, which `fz.help-controls` includes for How to play's table
- **A dialog's card, its close button, its tiles:** `fz.dialog-card($width)`, `fz.close-button` (`fz.corner-close-button` in the card's corner), `fz.field-label` over a setting, `fz.choice-tile`, `fz.start-tile` for a level a run starts at, `fz.result-card`
- **How to play's words and keys, and a drawer's settings:** `fz.help-text`, `fz.help-controls`, `fz.setting-fields` (including `<select>` inside `.setting`) and `fz.segmented`, at the top level of the stylesheet of the component that projects them, which the dialog's own rules can't reach
- **A game's board drawn on a canvas, and its focus ring:** `fz.canvas-board-host` on the board's `:host`, and `fz.board-focus-ring($offset, $application)` on the element the ring is drawn on
- **A card over a game's board, such as Paused:** `fz.board-card-layer($bottom)` on the layer the cards show in, `fz.board-card($room)` on the card, and `fz.board-card-small` inside the game's own container query for a small board
- **A panel beside a game's board, as a wide room's:** `fz.board-panel` on the panel, which the board lays where `@fz/phaser/layout`'s `sidePanels()` puts it
- **The fuzzball with no Angular:** `FUZZBALL`, its shapes, `fuzzballShape()`, posed as plain geometry, and `fuzzballSvg()`, a file of it, at any of `FUZZBALL_FACES`, such as `happy` or `cross`, from `@fz/style/fuzzball`
- **The tab's icon:** Nothing of the page's own: `fuzzleyStyle()` writes the icons and the tags that link them (step 2 of "Adopting the libraries in an app" in [SKILL.md](../SKILL.md)), and `ThemeService` recolors the SVG to the palette in use

## For specs (`testing`)

- **Reading a compiled stylesheet's palettes and measuring contrast:** `stylesheetPalettes()`, `compileStylesheet()`, `paletteRoles()`, `paint()`, `rgb()`, `rgbOf()`, `over()`, `luminance()`, `contrast()` and `deltaE()` from `@fz/style/testing`
- **Painting palette roles on the page for a spec:** `paintRoles(names, colors)` from `@fz/style/testing` paints custom properties until the test finishes (in a test or `beforeEach`, throwing in `beforeAll`), and `paintRolesWhile(names, colors, work)` paints them around a sync or async callback and restores them when it settles, for a render outside a test (such as `beforeAll` or `renderOnceFirst()`)
- **Holding a game's contrast pairs across every palette:** `holdContrast(pairsIn)` from `@fz/style/testing/contrast`, a case for each `ContrastPair` a game lists for a palette, in every palette, made with `against(on, under, colors, least?)` at `GRAPHIC` or `TEXT`; `contrastOf()` and `expectContrast()` for one pair
