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
Brick Fuzz Pop, Rickashay, Fuzz Flux, Fuzz Dump and Fuzz Snooze are laid out
as Snake is, and each that paints art of its own bakes it into one atlas at
run time (`frontend/games/brick-breaker/src/scene/atlas.ts`).
The Solitaire Collection is laid out its own way, which its
`solitaire-add-game` skill covers.

## References

| Topic                       | Read                                                                                                                                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **The library**             | [references/library.md](references/library.md) — `@fz/phaser` entries (`canvas`, `host`, `scene`, `sound`, `shapes`, `paint`, `fuzzball`, `bricks`, `color`, `layout`, `measure`, `testing`)                                                     |
| **Scene lifecycle & input** | [references/scene-lifecycle.md](references/scene-lifecycle.md) — shell–scene communication, keyboard/pointer/touch input, scene teardown, baked atlases and textures, device-pixel viewport/resize and baked-frame pictures                      |
| **Phaser 4's surprises**    | [references/phaser4-surprises.md](references/phaser4-surprises.md) — `Grid`, sound markers, uncaught frame errors stopping the render loop, `tweens.killAll()`, WebGL `Graphics`, SwiftShader batching, Canvas fallback, `CanvasTexture` uploads |
| **Testing**                 | [references/testing.md](references/testing.md) — headless Phaser specs (`@fz/phaser/testing`), fake canvas, input helpers, assertions, `@fz/phaser/testing/pure`, worked examples                                                                |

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
  (`frontend/lib/dev/src/presets/eslint/game_layers.ts`). The Solitaire Collection's fences are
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
