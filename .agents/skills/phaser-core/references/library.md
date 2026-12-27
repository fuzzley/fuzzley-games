# `@fz/phaser` library entries

An entry is `@fz/phaser/<folder>`. Its `index.ts`, in
`frontend/lib/phaser/src/<folder>/`, lists all it holds, and each piece's doc
comment says how to call it. This list names what to reach for before
writing a piece, not all an entry holds: its `index.ts` has the rest. A piece
named here that is renamed, or one added that a game would write for itself
without knowing of it, changes its line in the same change, as
`frontend/AGENTS.md` asks.

- **`canvas` shows a scene in a page.** `<fz-phaser-canvas>` takes a `scene`
  (a `SceneSource`: a function returning the scene's factory, or a promise of
  it), `options`, read once, which a board takes from
  `boardHostOptions(title, element)`, and a `label` where the canvas is to be
  named as an image. Each new `scene` swaps into the same game. What the app
  projects as `[fzCanvasPlaceholder]` lies over the canvas until the scene is
  ready. Its `state` is `loading`, `ready` or `failed`, and `slow` says a load
  is taking long. `<fz-canvas-cards [canvas]="canvas">`, in the board's own
  card layer, tells the player the board is still loading or couldn't be
  drawn, and `canvasCardOf(canvas)` names the card it shows, so the board
  shows none of its own meanwhile. `canvasRoom()` gives a board the canvas's
  size and pixel ratio as signals, so its placeholder lays the board out as
  the scene will. `boardFocus()` hands the focus to a board's tab stop, its
  own element or the one inside it whose view query it is given: its `focus()`
  as a run begins, and its `take()` for a press on it, which leaves a button
  inside that tab stop the focus it has.
  `fzKeepKeys` keeps a button's keys from the board.
  `settledPictures(hand)` hands on the pictures of each bake of the scene's
  atlas, a later one only once a resize has stopped.
- **`host` holds types alone:** `HostedScene`, `SceneSurroundings` and
  `HostOptions`. Only the canvas makes a host, which keeps one Phaser game,
  and so one WebGL context, for the canvas's whole life.
- **A canvas is in the page's pictures,** `@fz/ui/capture`'s, drawn from
  its host's `frame()`: a copy of the canvas taken at the next
  `POST_RENDER`, since a WebGL canvas keeps its pixels only in the frame
  that drew them. The canvas registers itself as its host starts, so a game
  adds nothing for its board.
- **`scene` holds a scene's helpers,** which
  [scene-lifecycle.md](scene-lifecycle.md) and
  [phaser4-surprises.md](phaser4-surprises.md) name. For what a painter draws
  each frame, `showFrame(image, frame)` sets an image's frame only where it
  shows another, and `DrawnPool` hands out game objects made once, as many
  as the frame draws, and hides the rest. `FuzzballSprite` draws a fuzzball
  from a baked frame of its body and one of its eyes, placed, stretched,
  turned and faded as one, the eyes off its middle as it looks.
- **`sound` plays a sound sprite.** `SpritePlayer`, made in a scene's
  `create()` so the scene never waits for its sprite, plays the sprite's
  sounds by name (`play()`), mutes the game while the player wants no sound
  (`follow()`), sums the two ears into one while they want mono
  (`followMono()`), loops a sound while a scene holds it (`hold()`), and
  plays one once from its start while a scene holds it, faded out as it is
  let go before its end (`playWhileHeld()`), for a sound that rises with no
  ending of its own. Its `playRisen()` and `playAt()` are functions made
  once, for a scene to hand `@fz/core/frame_sounds`'s
  `FrameSounds.playEach()` each frame. Handed a mix
  (`@fz/core/sound_mix`'s `SoundMix`), it varies, pans, limits and ducks its
  sounds by it. `LayerPlayer` loops layers of sound on one bar line, such as
  a bed and the layers over it. A game's `tools/build-sounds.mjs` makes its
  sprite with `@fz/dev/sounds`, and ships it, and its beds, as Ogg and AAC
  with its `encodeSprite()`, which runs ffmpeg, or in a spec its
  `fakeFfmpeg` or `missingFfmpeg`; a sprite may give its own `encoding`,
  and `endedByGap()` ends it with the gap an encoder needs.
- **`shapes` is what a game's art is drawn in:** each shape of a frame as
  plain data (`DrawCommand`, `ArtFrame`), so the art and its specs need no
  Phaser, and `scene`'s `atlasFrameOf()` plays a frame into `bakeAtlas()`,
  which packs its frames as `pack()` does, `ATLAS_GUTTER` apart, so
  `atlasSize()` tells a game's spec how big an atlas comes out.
  `Pictured` types the nested records and lists of picture URLs `scene`'s
  `picturesWhenAsked()` returns, kept here so a game's view can declare its
  picture frames without importing Phaser. A
  builder takes the geometry first and the style last:
  `ring(ORIGIN, radius, { color, width })` strokes, `{ color }` fills, and an
  `alpha` draws one shape at part strength. A drawing at part strength as a
  whole is baked at full strength, and its image shown with `setAlpha()`.
  Look here before writing a helper: the art's line (`lineWidth()`,
  `stroke()`), the points of curves (`arcPoints()` and the rest), what moves,
  scales and frames a drawing (`shifted()`, `scaledBy()`, `centered()`,
  `bounded()`, `turned()`, `turnedIn()`, `turnedAreaIn()`), what lays a frame
  out in an area (`within()`, `pointAt()`, `share()`, `inset()`,
  `middleSquare()`, `frameAround()`, `gapEdge()`, `cutAt()`),
  outlines (`outlineRoundRect()`, `crispOutline()`), `star()`, `diamond()`,
  `dashes()`, the area a command covers (`extentOf()`), a line as a band
  (`bandAlong()`), a brick's pips (`diePips()`, `pipRow()`) and a symbol's
  dots and rims (`dotIn()`, `discIn()`, `rimIn()`). `svgOf()` writes a
  drawing as an SVG document, so a page shows what a scene bakes, as an image
  or a CSS mask: `svgImageOf()` writes it as an image's address,
  `svgCssImageOf()` as a CSS image. A wash (`wash()`), an ellipse filled with
  a radial gradient, is a `PaintCommand` and no `DrawCommand`, since a
  `Graphics` draws no gradient: only `svgOf()`, `paint` and `scene`'s
  `paintTexture()` take one. So are a path (`path()`), kept in SVG's own
  words, its `d`, filled by either rule and stroked round, and a group
  (`group()`), commands under an SVG transform, clipped and laid down at one
  alpha, for art drawn as SVG, which the canvas and `svgOf()` each draw as
  the browser draws SVG.
- **`paint` paints `shapes`' paint commands on a canvas,** with no Phaser:
  `paintCommands()` on a 2D context, a path through the canvas's own
  `Path2D` and a group at part alpha on a canvas apart, one a call keeps
  for each depth, laid down at its alpha, and
  `paintedCanvas(painting, width, height)` a picture on a new canvas, as
  large as fits, as an image of its `svgOf()` shows it, for a shell to
  save. It makes canvases, so a game's view can't import it.
- **`fuzzball` draws `@fz/style`'s fuzzball in `shapes`'s commands:**
  `fuzzballCommands()` its body and fur, `eyesCommands()` its eyes at any
  face, a face's lines no thinner than the `leastLine` its style gives,
  baked as a frame of their own where a scene moves them as the fuzzball
  looks, `combedStrands()` and `sparkCommands()` its fur on end and
  the sparks about it, `fuzzballWearing()` its outline as one with what it
  wears (`wornSparks()`, `wornFlames()` the hot shot's crown of flame),
  `flameTongue()` a tongue of that flame on its own, for a fire a game
  draws, from a `Flame` (its `turn`, its root's distance `from` the point
  it is drawn about and its tip's `to`, its `width` and its `lean`), and
  `staticSparkCommands()` static's sparks. It draws the six kinds of
  fuzzball too, each told from the others by its fur's outline:
  `FUZZBALL_KINDS` names them, each a `FuzzballKind`, and `kindArts()` gives
  each one's `KindArt` (its `seat` and its `fur(ink, lift)`, at rest at 0,
  on end at 1 and spread wider still past it), drawn on a square
  `KIND_SQUARE` units across with a body `KIND_BODY` in radius, which
  `onSquare()` sets in a game's own square, in device pixels, filling as
  much of it as the game says. `kindBody()` draws one of them whole, its fur
  and its body over it, for a game to scale or rim, then seat in its square.
  `kindEyes()` draws the house's eyes centered across it, looking straight
  out, for a frame of their own, which a game moves by `kindEyesShift()` as
  the fuzzball looks, and `kindMarks()` draws there a face of a game's own,
  such as an eye from each of two of the house's, or what lies about the
  eyes, such as brows, from marks as `@fz/style`'s `eyesOf()` gives them.
  `kindGrid()` is how many of a game's squares a unit of the house's grid is
  on a kind, for what else a game draws in it, such as sparks. `polar()` lays
  a point on the kinds' square, and `coat()`, `strand()` and `strokes()` draw
  short fur, `STRAND_WIDTH` wide. `kindArts()` and `coat()`, of a `Coat`,
  draw from the `SeededRandom` a game hands in, such as `@fz/core/random`'s
  `createRandom()`. `kindInks()` gives each kind's ink, the same in every
  palette of a mode, from the mode's `FUZZBALL_INKS`, which a game hands in,
  and `tuftOf()` a tuft of fluff, a curved strand of fur in any ink on the
  kinds' square, which a gathered fuzzball throws.
- **`bricks` draws a brick game's brick:** the slab it stands on
  (`slabCommands()`, with its `slabBody()`, `slabFace()` and `slabRadius()`,
  laid out by a `SlabShares`, whose `corner` rounds its corners and whose
  `cut` cuts them across at 45°: `TILE_SLAB` for a square tile, `BRICK_SLAB`
  for a brick twice as wide as tall), `bodyOutline()`, the body's edge as
  points, which a mark that follows it is cut from, `topCap()`,
  `showsDetail()`, and the marks over a slab, their inks handed in:
  `bombMark()`, `sproutMark()`, `sheen()`, `portalMark()`, `bumperMark()`,
  `scallopedCap()`, `mossCap()`, `rivets()`, `cagedFriend()`, `cageBars()`,
  `plateTeeth()` and `plateCommands()`.
- **`color` reads a palette's roles as the numbers Phaser takes**
  (`colorNumber()`, and `cssHex()` back), mixes them (`mixColors()`), and
  holds the inks the games share, for light palettes and for dark: the tiles'
  (`TILE_INKS[mode]`) and those that tell fuzzballs apart
  (`FUZZBALL_INKS[mode]`). A game takes them rather than its own copies, and
  holds them to 3:1 against its own field in its own contrast spec.
- **`layout` lays a field out on a canvas, in whole device pixels.**
  `fitCells()` fits a field of cells inside a canvas's insets, an `Insets`
  from `insets`. A field that isn't cells lays itself out with its steps,
  `roomInside()`, `framePixels()` and `cssRectOf()`, so its insets and frame
  round as every board's do. `sidePanels()` stands a panel either side of a
  field where the room spares one. `canvasPixelRatio()` is the ratio a canvas
  renders at on a display, for a placeholder drawn in CSS. `rectAttribute()`
  and `namedRectsAttribute()` write where the scene drew a board, or a deck's
  zones, into the board's attributes, where the layout check reads them, and
  `cssRectStyle()` lays the board's focus ring there.
- **`measure` reads the page for a canvas,** for the host and `canvasRoom()`,
  and for a scene's `Text`, which writes in a family of its own unless
  handed the page's, as `fontFamilyOf(scene.game.canvas)` reads it. A
  game's view can't import it.
- **`testing` holds the headless harness and the fake canvas,** covered in
  [testing.md](testing.md).
