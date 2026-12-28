# Scene lifecycle, shell communication and input

Scene helpers below come from `@fz/phaser/scene`, `HostedScene` and
`SceneSurroundings` from `@fz/phaser/host`, and `<fz-phaser-canvas>`,
`boardFocus()`, `boardHostOptions()`, `canvasCardOf()`, `canvasRoom()`,
`fzKeepKeys` and `settledPictures()` from `@fz/phaser/canvas` (see
[library.md](library.md)).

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
- **Follow every finger a game is played by with `followFingers()`,** from
  `@fz/phaser/scene`. Phaser follows one, and hears nothing of a second put
  down beside it, until the game has a pointer for each.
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
  focuses itself on `pointerdown`: a board's tab stop with `boardFocus()`'s
  `take()`, as Snake's own element and the one inside Brick Breaker's do, and
  any other with a handler of its own.
- **In a play room, the canvas lies in an element that can take the focus,**
  if only by a `tabindex` of -1, as Fuzz Flux's board does. While the focus
  is in it, `fzPlayRoom` cancels the `pointerdown` of a press on what can't,
  and the browser then sends no `mousedown`, so Phaser's mouse hears
  nothing.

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
- **A `Text` in the page's font is written again once the face loads,**
  since a canvas writes in a fallback rather than wait for it.
  `whenFaceLoads(scene, face, then)` calls `then` once the page has loaded
  the face a CSS `font` names (`700 16px Figtree`), unless the scene has
  ended first, and `then` calls each text's `style.update(true)`.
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
  `@fz/phaser/paint`'s `paintCommands()`, and again after a lost context. `softDisc()`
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
- **A shake moves the camera by whole device pixels,** so what it shows
  stays sharp. `CameraShake`, made over a camera and the part a shake moves
  (a `CameraPart`: `CAMERA_SCROLL`, so what it shows shakes inside its
  viewport, or `CAMERA_VIEWPORT`, which shakes on the canvas with all it
  shows), puts that part a shift (`@fz/core/motion`'s `Shift`, in device
  pixels) against it from where it rests at each `shake(shift)`, and writes
  the camera only where the whole pixels moved. The part rests where it
  stands as the shake is made, until `rest()` puts it elsewhere; whatever
  else moves the part calls `rest()` again.
- **`strokeShareArc(graphics, x, y, radius, share)` strokes a share of a
  circle,** clockwise from its top: a ring that empties or fills.
