# Testing Phaser scenes and boards

The headless harness and fake canvas come from `@fz/phaser/testing` (and
Node-only view helpers from `@fz/phaser/testing/pure`). Specs assert on a
scene's game objects, never on pixels. Pixels are for a browser, through a
game's screenshots and its `check:layout`. A game's own testing skill has its
fixtures.

- **The test setup calls `installHeadlessPhaser()` before anything imports
  Phaser,** which tests for WebGL as it loads, as
  `frontend/games/snake/src/test-setup.ts` does.
- **A shell's specs take `provideFakePhaserCanvas()` among their
  providers,** which loads no Phaser. `TestBed.inject(FakePhaserCanvas)`
  keeps the hosts the canvases made: `host` is the latest, with the `options`
  it was made with, and `host.latest` the scene it was last shown. A scene is
  ready as soon as it is shown, but only after the `show()` that asked has
  returned, as a real host's is, so a spec that needs the board drawn awaits
  `fixture.whenStable()` after rendering it. Under
  `provideFakePhaserCanvas({ readyAtOnce: false })`, a scene waits for the
  spec: `host.latest.ready()` readies it, and
  `host.latest.fail()` fails it. `host.drawn` is the frame the host hands
  over, none unless the spec sets one.
- **A spec that fails a scene calls `collectErrors()` before it renders.** It
  returns what the canvas hands Angular's `ErrorHandler`, kept rather than
  printed, for the spec to assert on.
- **A board that watches its size is specced inside a describe that calls
  `watchResizes()`,** re-exported here with `FakeResizeObserver` from
  `@fz/ui/testing` since jsdom has no `ResizeObserver`.
  `resize(element, width, height)` lays the board out at a size in CSS px
  and tells it, with the device pixels the browser counted where the spec
  gives them as a fourth argument. A change of zoom reaches the board through
  `@fz/game-ui/testing`'s fake viewport (`setPixelRatio()`).
- **A scene's specs run real Phaser in jsdom,** its WebGL renderer included,
  on a context that draws nothing. `runScene(make, options)` runs the scene
  a factory makes in a game of 400 × 400 pixels, or the `width` and `height`
  given, under the `insets` given, and resolves to a run: its `scene`, its
  `game`, whether the scene has said it is `ready`, and `destroy()`, which
  the spec calls when it is done. The run draws no frame until the spec
  steps one: `advance(ms)` steps the game on, a frame of 16 ms at a time or
  of the `frameMs` given, and moves the clock Phaser's tweens read, so a spec
  needs to fake no `Date`. The game's clock starts at 1,000 ms whatever the real
  time, and moves, Phaser's loop with it, only as the spec steps it, so a
  run is the same each time and frames of whole milliseconds add up
  exactly. Every event the run sends is stamped from it, so a press held
  across `advance(ms)` is held `ms` long. Filters, dynamic textures and gradients work as in a
  browser, and a 2D context measures text as a font whose every character is
  alike. A `config` of `{ type: CANVAS }` runs the scene on Phaser's Canvas
  renderer instead, as a browser without WebGL does. jsdom has no `Path2D`:
  the harness's keeps the path data it was made from, so a spec compares
  what a context was handed with a `new Path2D(d)`.
- **A scene run as a board shows it takes `runKeyedScene(make, options)`,**
  which resolves to `{ run, keys }`: `keys` is the element of the page
  Phaser's keyboard listens on, which takes the focus. It destroys the run
  and removes the element once the test finishes, so a spec needs no
  `afterEach`. A board's own spec runs the scene its fake canvas was shown
  through `runShownScene(fake, board)`, its keyboard on the board's element,
  the run destroyed as the test finishes too. Code that only needs a scene,
  such as a factory of sprites, runs in `runBareScene()`.
- **Input is a browser's,** sent through the run, and Phaser hit-tests and
  raises its own events. `key("keydown", code)`, or `"keyup"`, sends a key
  to the keyboard's target with the `keyCode` a browser gives it, and the
  keys sent before one `advance()` are one frame's.
  `pointer("down", x, y)`, `"move"` or `"up"`, sends the mouse at a point in
  the canvas's pixels, with its main button or, given `{ button }`, another.
  Given `{ on }`, it goes to an element of the page over the canvas, and
  reaches Phaser through the window, which Phaser raises as
  `pointerdownoutside`, not `pointerdown`.
  `wheel(deltaY, x, y)` turns the wheel over the canvas.
  `touch("start", x, y)`, `"move"` or `"end"`, sends a finger, and
  `"cancel"` takes it away, which Phaser raises as a `pointerup` whose
  `wasCanceled` is true.
- **`advance()` a frame before the first press.** An object made interactive
  answers only from the next frame, when Phaser takes it in. Phaser's drag
  thresholds are 0, so a press on a draggable object starts its drag at once.
- **user-event's keys carry no `keyCode`,** which Phaser's capture reads, so
  Phaser cancels nothing user-event presses. A spec of a capture, such as
  Space kept from the board by a button's `fzKeepKeys`, sends the key with
  `fireEvent` and `browserKey("Space", " ")`. Phaser also drops a key event
  whose key code, type and time match those of the one before it, so two
  keydowns in a row from user-event in one millisecond, as under fake timers,
  reach the scene as one.
- **An error a handler throws while Phaser hears a browser's event** reaches
  the window's `error` event, not the spec, so a spec that expects one
  listens for it there while it acts.
- **A spec of what a scene draws again** loses and restores the context as a
  browser may, with `await loseContext()` and `await restoreContext()`.
  jsdom loads no fonts, so a spec of a `Text` written again once its face
  loads takes `holdFaceLoads()`, which gives the page a font loading that
  holds each face it is asked for until the spec calls `load()` or
  `fail()`, and whose `check()` says a face is in once it has loaded.
- **What a scene drew is read through the harness,** never by hand.
  `objectsIn()` and `imagesIn()` count and find its game objects, in its
  layers too. A `Graphics` is read with `commandsOf()`, its commands by name,
  `strokesOf()`, the arcs it strokes, and `colorsOf()`, the colors it fills
  and strokes in: no spec reads its command buffer by Phaser's numbers
  itself. `canvasTexture()` finds a texture painted on a canvas.
- **A dynamic texture drawn on as the scene runs, a bake, is read from what
  it was handed,** since a headless game draws no pixels on it.
  `recordBakes(bakes)`, over one bake or `Textures.DynamicTexture.prototype`
  for every one, returns what reads, in order, the `BakeCommand`s a bake of
  a key was handed from then on; `stampsIn()`, `drawsIn()` and `fillsIn()`
  pick out each kind.
- **A spec of a sound played puts the sprite in the cache itself,** with
  `cacheSounds(scene, key)`, since the harness's game loads no audio, and
  watches `Sound.NoAudioSound.prototype.play`, since a sound's `play()` there
  returns false and plays nothing.
- **What a scene loads is served.** `runScene()`'s `serve` is a function from
  the URL to the file's text or bytes, or to nothing, which is a 404 that
  fails the load. `await loaded()` waits out a load the scene starts once it
  runs, and `prepare` readies the game before the scene is added, such as
  with textures loaded. An image decodes at the size its PNG or WebP header
  gives, so a spec serves a real one from disk. Nothing reaches the network.
  The harness waits, answers and loses the context on the real clock, so
  a spec may fake timers, `Date` among them, while it runs a scene: the
  scene's own time moves only with `advance()`, and a clock faked after
  the start is given back between steps.
- **A spec in Node, of a game's view, takes `@fz/phaser/testing/pure`,**
  which loads no Phaser: `viewport()` makes a canvas's `Viewport`,
  `frameNamed()` and `drawnIn()` read the frames of a game's atlas,
  `drawsWithin()` says whether a frame draws nothing past its edges,
  `reachOf()` how far a drawing reaches each way from its origin and
  `colorsIn()` which colors it takes, `billionths()`, `pointInBillionths()`,
  `commandInBillionths()` and `distanceToSegment()` round floating-point
  geometry and measure distance to a line segment, `coverageOf()` says which
  points of a `Grid` a drawing covers, whatever its colors, and
  `shareApart()` how far two such coverages differ.
- **In `@fz/phaser` itself, code that takes a game,** such as the host and
  the scaler, is checked on a real one, which its specs start with
  `src/testing/runner/start_game.ts`. The harness's own specs
  (`frontend/lib/phaser/src/testing/runner/run_scene.spec.ts` and
  `frontend/lib/phaser/src/testing/inspect/graphics_commands.spec.ts`) check
  what it relies on in Phaser, so an upgrade that breaks it fails there
  first.
- **The worked examples are the games' scene specs:** Snake's, played with
  keys (`frontend/games/snake/src/scene/snake_scene.spec.ts`); Brick
  Breaker's, its atlas baked at run time
  (`frontend/games/brick-breaker/src/scene/bricks_scene.spec.ts`), played
  with keys and the pointer
  (`frontend/games/brick-breaker/src/scene/bricks_scene_input.spec.ts`);
  Asteroid Breaker's, played with keys, the mouse and a deck drawn on the
  canvas (`frontend/games/asteroid-breaker/src/scene/belt_scene.spec.ts`);
  Brick Fuzz Pop's, aimed with keys, the mouse, the wheel and fingers
  (`frontend/games/brick-fuzz-pop/src/scene/wall_scene_steering.spec.ts`);
  Rickashay's, aimed with keys, the wheel and the pointer
  (`frontend/games/rickashay/src/scene/rickashay_scene_input.spec.ts`); Fuzz
  Flux's, its scene run for a fake shell
  (`frontend/games/fuzz-flux/src/scene/fuzz_flux_scene.spec.ts`, on
  `frontend/games/fuzz-flux/src/testing/scene_shell.ts`), swapped with
  presses, swipes and keys
  (`frontend/games/fuzz-flux/src/scene/board_input.spec.ts`), and drawn by
  painters each specced on its own
  (`frontend/games/fuzz-flux/src/scene/painters/`); and the
  Solitaire Collection's, its atlases served and loaded
  (`frontend/games/solitaire/src/engine/render/phaser/scene/board_scene.spec.ts`).
