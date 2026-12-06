# Phaser 4's surprises

Render-loop, renderer, sound, tween and texture pitfalls in Phaser 4 — some
worked around by `@fz/phaser` (see [library.md](library.md)), and others a
scene must handle itself.

- **A `Grid`'s `cellPadding` is 0.5 unless set,** which leaves a hairline
  between its cells. Its `setSize()` is missing from the typings, so set
  `width` and `height`. Its alternate cells are those where x + y is odd.
- **A sound's `play(marker, config)` writes the config into the marker's
  own,** so a later play of that marker without one keeps it. `SpritePlayer`
  (from `@fz/phaser/sound`) puts the marker back before each play, so play a
  sprite through it.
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
  Phaser's doc says. So `@fz/phaser/shapes`' `outlineRoundRect()` band drawn live, its line no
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
