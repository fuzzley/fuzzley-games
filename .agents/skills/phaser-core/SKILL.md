---
name: phaser-core
description: How a game here is drawn with Phaser 4 on @fz/phaser — which piece of the library to reach for, where Phaser may be imported, how the shell and a scene talk, input, a scene's end, headless specs, and where Phaser's own skills are. Triggers on: Phaser, scene, canvas, fz-phaser-canvas, @fz/phaser, bakeAtlas, shapes, SpritePlayer, runScene, headless, WebGL.
---

# Phaser games here

A game drawn with Phaser 4 keeps Phaser to the code that draws, and builds on
`@fz/phaser` (`frontend/lib/phaser/`), which holds what every such game shares.
The library's own rules are in
[its AGENTS.md](../../../frontend/lib/phaser/AGENTS.md).

Snake (`frontend/games/snake/`) is the small game to read first. Its board
(`frontend/games/snake/src/app/board/board.component.ts`, with its template)
shows a scene, and its scene (`frontend/games/snake/src/scene/snake_scene.ts`)
does most of what this skill asks of one. Brick Breaker, Asteroid Breaker,
Brick Fuzz Pop, Rickashay and Fuzz Flux are laid out as Snake is, and bake
their art into one atlas at run time
(`frontend/games/brick-breaker/src/scene/atlas.ts`).
The Solitaire Collection is laid out its own way, which its
`solitaire-add-game` skill covers.

## The library

The `@fz/phaser` entry reference (`canvas`, `host`, `scene`, `sound`,
`shapes`, `paint`, `fuzzball`, `bricks`, `color`, `layout`, `measure` and
`testing`) is in [references/library.md](references/library.md).

## Where Phaser may be imported

Only in the folders that draw.

- **In a game, only `src/scene/` imports Phaser.** The rules (`src/rules/`)
  and the view (`src/view/`) are plain TypeScript, so their specs run in
  Node. Of `@fz/phaser`, the view takes only the entries with no Phaser and
  no framework in them: `bricks`, `color`, `fuzzball`, `insets`, `layout` and
  `shapes`.
- **The shell (`src/app/`) never imports Phaser.** It imports
  `@fz/phaser/canvas`, takes the scene and `@fz/phaser/host`, `scene` and
  `sound` by type alone, and loads the scene with `import()` in its
  `SceneSource`, which keeps Phaser out of the first download.
- **`phaserGameLayers()` holds both,** from `@fz/dev/eslint`
  (`frontend/lib/dev/src/eslint.ts`). The Solitaire Collection's fences are
  its own.
- **A folder that draws is named in `phaser({ files })`,** in its workspace's
  `eslint.config.js`, which turns `no-unnecessary-condition` off there.
  Phaser types a scene's systems as always there, though they aren't before
  it boots or after it ends, so the guards on them stay.
- **Import Phaser from `phaser`, never the global `Phaser`.** Only the build
  the specs load sets the global, so code that reads it passes its specs and
  throws in the game. Lint refuses it.
- **In `@fz/phaser`,** the `host`, `scene` and `sound` folders import Phaser.
  The `canvas` and `testing` folders take it by type, or with `import()`
  where they need a class.

## How the shell and a scene talk

- **A scene is built with what it needs.** Its factory is handed its
  `SceneSurroundings`, `insets()` and `ready()`, and takes the game's own
  ports beside them as plain functions over the game, as
  `makeSnakeScene(options)` does, so its specs hand it a fake shell.
- **A game that runs in time takes the scene's.** The scene hands the game
  each frame's time in `update()`, and the game steps the run and hands back
  the frame to draw, so the run never steps without being drawn, and stops
  when Phaser does. A game of fixed steps keeps them with `@fz/core/clock`,
  and its scene reads what each step did from an `@fz/core/event_log`, as
  Brick Breaker's does.
- **A scene says when it has drawn,** with `ready()`, once its first frame is
  up: `onFirstFrame()` calls it at the right time. The canvas uncovers the
  scene then.
- **The canvas's state is read once the canvas has its scene:** in the
  board's template after `<fz-phaser-canvas>`, or in an `afterRenderEffect()`,
  never in a host binding. `canvasCardOf()` reads it too.
- **The chrome over the canvas is declared on the board's element,** as
  `--fz-canvas-inset-top`, `-right`, `-bottom` and `-left`. A scene reads it
  with `insets()`, a board's placeholder with `canvasRoom()`. Chrome that
  moves without the canvas changing size calls the canvas's
  `refreshInsets()`.
- **Every scene is a `HostedScene`,** a Phaser scene with a `key` no other
  shares, since Phaser throws on a key in use:
  `uniqueSceneKey("snake-scene")` numbers the scenes of a prefix as they are
  built.

## Input

- **The keyboard listens on the board's element.** `boardHostOptions()` sets
  it as Phaser's `input.keyboard.target`, so the keys reach the scene only
  while the board has the focus, and a dialog or the bar keeps its own.
- **Hear the keys through `onKeyDown()` and `onKeyUp()`,** from
  `@fz/phaser/scene`, not the keyboard's own key events. From the third key
  of a frame on, Phaser hands every key before it over again; the helpers
  hand over each once.
- **A captured key's default is cancelled only on the keyboard's target,**
  pressed there or on anything inside it. The captures are the game's, shared
  by every scene. Capture only the keys the game uses, and ignore a held
  key's repeats and a key pressed with Ctrl, Alt or Meta (`@fz/core/keys`'s
  `isShortcut()`), so the browser's shortcuts still work.
- **Hold the keys a scene steers by with `HeldKeys`,** from `@fz/core/keys`,
  made with what each `event.code` steers. Two keys held for one way hold it
  until both are let go, and `axis()` takes the way pressed last while both
  ways are held. The scene hands it each key pressed and let go, and reads it
  every frame. Its `letGo()` is safe to repeat.
- **Let go as the player looks away.** A scene that holds a key or a finger
  while it is down lets go of it through `onPlayerAway()`, since the release
  may never reach it. One look-away may call the listener more than once, so
  letting go must be safe to repeat.
- **A button over the board keeps its keys with `fzKeepKeys`.** Without it, a
  key pressed on the button reaches the scene too, which acts on Enter or
  Space besides the button, and Phaser cancels Space's keyup, at which a
  browser clicks a button.
- **Phaser's mouse prevents the default of `mousedown`,** which keeps the
  focus off the board. An element that should take the focus at a click
  focuses itself on `pointerdown`, as Snake's board does.
- **In a play room, the canvas lies in an element that can take the focus,**
  if only by a `tabindex` of -1, as Fuzz Flux's board does. While the focus
  is in it, `fzPlayRoom` cancels the `pointerdown` of a press on what can't,
  and the browser then sends no `mousedown`, so Phaser's mouse hears
  nothing.

## Phaser 4's surprises

- **A `Grid`'s `cellPadding` is 0.5 unless set,** which leaves a hairline
  between its cells. Its `setSize()` is missing from the typings, so set
  `width` and `height`. Its alternate cells are those where x + y is odd.
- **A sound's `play(marker, config)` writes the config into the marker's
  own,** so a later play of that marker without one keeps it. `SpritePlayer`
  puts the marker back before each play, so play a sprite through it.
- **A canvas that stops while the bar keeps counting is an error thrown in
  a frame.** Phaser asks for its next frame only once a frame's work
  returns, so one throw ends the loop for good, while the shell's signals
  move on. Look in the console for the error before reading the game's
  logic.
- **`tweens.killAll()` stops every tween a scene runs,** for a new run that
  must not inherit the last one's.
- **A WebGL `Graphics` drops points that lie close.** Before it fills or
  strokes a path, it drops each point within `render.pathDetailThreshold` of
  the last one it kept: a pixel unless the game's config sets it lower, since
  a `Graphics`' own `pathDetailThreshold` can only raise it, whatever
  Phaser's doc says. So `outlineRoundRect()`'s band drawn live, its line no
  wider than that, can lose the point where its two edges join, which cuts a
  wedge across it. A 2D canvas drops none, so such a shape is baked into an
  atlas.
- **Phaser's batch of many textures picks each by a float it compares
  exactly,** which a software renderer, such as the SwiftShader a headless
  Chrome without a GPU draws with, misses inside a turned or stretched quad,
  so strips of it go undrawn. The host has a batch choose from one texture,
  as Phaser has a phone's (`renderNodes.setMaxParallelTextureUnits(1)`), and
  leaves the renderer its units. Never set `render.maxTextures` to 1 for
  it: a mask binds a second unit, which that takes away, and the stage it
  clips is drawn square. A game that raises a batch's units brings the
  strips back.
- **A `Gradient` or a `Shader` throws as it is made on the Canvas
  renderer,** which Phaser falls back to in a browser without WebGL, so a
  scene that adds one stays on its loading card there. Such a scene adds
  something else where `scene.renderer` isn't a `WebGLRenderer`, as the
  Solitaire Collection's `TableLight` paints its gradient into a canvas
  texture, and a spec runs it on the Canvas renderer too.
- **A `CanvasTexture` uploads its canvas more often than it looks.** Its
  `setSize()` uploads the canvas blank, its `clear()` reads it back and
  uploads it unless its last argument is `false`, and `createCanvas()`
  uploads a new one blank. So a canvas texture drawn again under its own key
  goes through `drawCanvasTexture()`, from `@fz/phaser/scene`, which uploads
  once: `bakeTexture()` and `paintTexture()` draw through it. A `Graphics`
  draws there with `generateTexture(context.canvas, width, height)`. Its
  `generateTexture()` of the key would upload again, and on a first drawing
  make a texture of its own, for which `drawCanvasTexture()` throws. A canvas
  drawn once, then added under a fresh key with `addCanvas()`, uploads once
  already.

## A scene ends; its game doesn't

The host swaps scenes into one game, so a scene lets go of everything it
follows when it ends, or the game keeps it alive. Phaser destroys a removed
scene without shutting it down first, so the end is whichever comes first.

- **`whenSceneEnds(scene, release)` runs `release` then.** `onScaleResize()`,
  `onContextRestored()`, `onFirstFrame()`, `onPlayerAway()`, `onKeyDown()` and
  `onKeyUp()` subscribe until the scene ends.
- **A texture drawn at run time goes through `bakeTexture()`,** or
  `bakeAtlas()` for many frames in one texture, so the objects showing them
  draw in one batch. Each draws it again after a lost WebGL context, which
  Phaser restores only for the textures it loaded. Anything else drawn at run
  time redraws itself through `onContextRestored()`.
- **A dynamic texture comes from `dynamicTexture(scene, key)`,** which
  hands back the one an earlier scene of the game made under the key, or
  makes it, in place of a texture of another kind there: the game outlives
  the scene, and Phaser makes no texture under a key in use.
- **After an atlas is baked again, every object on it sets its frame again.**
  `retakeFrames(scene, key)` has every image and sprite on the texture do
  it, in layers and containers too. An object takes a frame's new size and
  origin only then (`setFrame()`, or `setTexture()` for a `NineSlice`), and
  one left on a frame the new bake dropped throws as it draws. A particle
  emitter needs nothing. `BakedAtlas` keeps a game's one atlas so, made
  from an `AtlasBaking`: its `key`, its frames in a palette at a scale
  (`framesOf()`) and the scale a layout bakes at (`scaleOf()`). It bakes as
  it is made, and again at `bakeFor(palette, layout)` only for a new
  palette or scale, retaking every frame.
- **A gradient is painted once, never drawn each frame.** `paintTexture()`
  paints paint commands, washes among them, into a canvas texture with
  `paint`'s `paintCommands()`, and again after a lost context. `softDisc()`
  paints a white disc fading to nothing, which a scene shows as a halo: an
  image tinted, scaled and faded under plain alpha. An additive blend would
  show nothing on a white field.
- **A baked frame shown in the page,** as How to play shows one, comes from
  `picturesWhenAsked()`, which encodes the frames only once they are asked
  for. A scene hands its shell a new one at each bake. A board takes it as it
  comes or, where its panels show the pictures as they come, through
  `@fz/phaser/canvas`'s `settledPictures()`, so a resize under way encodes
  none.
- **A scene lays itself out in device pixels,** on
  `viewportOf(scene, insets)`, and again once `canvasChanged(scene, last)`
  says the canvas has a new size or pixel ratio. The chrome, and anything
  else it lays out by, are the scene's to compare. `pixelRatioOf()` is the
  ratio Phaser maps the pointer by.
- **`strokeShareArc(graphics, x, y, radius, share)` strokes a share of a
  circle,** clockwise from its top: a ring that empties or fills.

## Testing

Headless Phaser specs, the fake canvas, input helpers, drawing assertions
(`@fz/phaser/testing`), `@fz/phaser/testing/pure` and worked examples are in
[references/testing.md](references/testing.md).

## Phaser's own skills

Phaser's package ships a skill for each part of Phaser, with its API and its
pitfalls: `frontend/node_modules/phaser/skills/<name>/SKILL.md`, the installed
version's own, so none is copied here. List the folder, and read the one for
the part a task touches (`scenes`, `tweens`, `render-textures`,
`input-keyboard-mouse-touch`) before writing against that part from memory.
Where one has a `references/REFERENCE.md` beside it, that holds its tables.
`v4-new-features` and `v3-to-v4-migration` say where Phaser 4 differs from
Phaser 3.

They are written for a plain JavaScript game: their examples use the global
`Phaser` and Phaser's own key events. Where one differs from this skill,
this skill holds. Keeping a game here fast is the
`phaser-canvas-performance` skill's.
