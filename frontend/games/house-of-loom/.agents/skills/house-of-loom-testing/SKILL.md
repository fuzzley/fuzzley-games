---
name: house-of-loom-testing
description: How Liana's House of Loom's specs run and are written, and what to do when one that holds the game to its design fails: its Vitest projects, looks, rooms and taps written short, the judge's goldens, the report of every visit, the moments', art's and sounds' specs, and mutants. Triggers on: frontend/games/house-of-loom spec, golden, judged.json, results.md, report:visits, art:parity, lookOf.
---

# Testing Liana's House of Loom

How the game's specs run, the helpers they share, and what to do when one
that holds the game to its design fails. The patterns of every Angular
workspace's specs are the `angular-testing` skill's, and the headless
Phaser harness is `phaser-core`'s. Paths are relative to
`frontend/games/house-of-loom/`, where the commands run, but for the
design's, under `docs/archive/fuzz-dress-up/`, whose scripts run from the
repository's root.

## Projects and Coverage

`vitest.config.ts` sets a spec's project by its folder:

- **`pure`, in Node:** `src/rules/`, `src/view/`, `src/testing/` and
  `tools/`, but for `sim`'s folders.
- **`sim`, in Node, never with coverage:** the judge's goldens
  (`src/rules/visits/golden/`), every visit played by the solver
  (`src/rules/visits/every_visit/`), and the benchmarks, in a `benchmarks/`
  folder of any layer, which print their times and hold none.
- **`dom`, in jsdom:** every other spec under `src/`, the scene's and the
  shell's.

Then:

- **A line only `sim` reaches counts as untested.** The rules and the view
  are held to a floor near 100%, so a rule the goldens play still wants a
  spec in `pure`.
- **A helper a script loads is held as the rules are.** It goes on
  `HELD_AS_RULES` in `eslint.config.js`, which holds it to the rules'
  fence, and `vitest.config.ts` to their floor.
- **A helper in `src/testing/` whose answer a spec trusts has a spec of its
  own beside it,** so one that answers wrongly can't let a spec pass that
  tests nothing.

## The Design's Files

- **A spec reads the design through `src/testing/design_files.ts`:** a
  file's text or JSON, a part of it between two lines (`designPart()`), an
  export of one of its modules or a call of one (`designExport()`,
  `designCall()`), a function to call many times, imported once
  (`designFunction()`), its visits, a table of `results.md` (`designTable()`),
  its seeded numbers (`designSeeded()`), its sounds' order and its colors.
  A spec that needs more of the design adds it there.
- **Never edit a file a script writes, or one a player's game wrote.**
  Change what the script reads, and run it:
  - `src/rules/visits/golden/judged.json`, which
    `docs/archive/fuzz-dress-up/sketch/golden.mjs` writes, and
    `docs/archive/fuzz-dress-up/sketch/results.md`, which `report.mjs` beside it
    writes;
  - `src/rules/catalog/start.json`, and the sets' JSON and `guests.json` in
    `src/rules/visits/`, each the design's file in
    `docs/archive/fuzz-dress-up/requests/`, which `build.mjs` there writes,
    copied as it is, and held equal to it by `start.spec.ts` and
    `visit_files.spec.ts`;
  - the sound sprite in `src/scene/sounds/`, which `yarn build:sounds`
    writes;
  - the games the live builds kept, `src/testing/kept/`, which the saved
    game's spec loads back whole: one that no longer loads is a player's
    game lost.

## Looks, Rooms, Taps and Visits

- **Write a look or a room short, as the design does:** `lookOf()`
  (`src/testing/looks.ts`), a thing by its id; `decorOf()`
  (`src/testing/rooms.ts`), with `ANSWERING_THINGS` and `answerOf()` for
  the room things that answer a tap.
- **The stage as a tap lands,** for `momentOf()`: `tapOn()` in the dressing
  room, `tapIn()` in a room and `dressedUpIn()` for Dress up
  (`src/testing/taps.ts`).
- **A visit:** `visitNamed()` by its key, and `playing()` for a game with
  one in play (`src/testing/visits.ts`), where `BEACH_DAY`, `GAME_DAY` and
  `FIRST_GUEST` are the visits the design's storyboards play.

## The Judge's Goldens

`node docs/archive/fuzz-dress-up/sketch/golden.mjs` judges, with the sketch's
own `judge()` and `judgeRoom()`, 300 looks drawn for each request from what a
player owns on reaching it, 300 rooms for each guest, and a look or a room just
inside and just outside each wish (`lookEdges()`, `roomEdges()`), and writes
each as a line after its answer to `judged.json`.
`src/rules/visits/golden/golden.spec.ts` judges each line's look or room by the
game's judge, for the game's own visits, and holds the line, the game's answer
in place of the sketch's, to the file's.

- **A line** is a digit a wish, 1 where it is granted, and the stars, then
  after a bar what was judged:
  `101 2 | curly pink tips/violet 3 | hat partyHat, face freckles/gold | bow, bow | beach`,
  a look's fur, things worn, clingers and backdrop, or
  `011 2 | walls paint/blue, floor boards, rug braided`, a room's things.
  `lookIn()` and `roomIn()` (`src/testing/golden.ts`) read one.
- **A kind of wish** has its edges in `golden.mjs` before a golden holds
  it.

## The Report of Every Visit

`src/rules/visits/every_visit/every_visit.spec.ts` plays every visit with
the sketch's players, ported in `src/testing/solver.ts`: for a request,
the search for the fewest changes from the look it arrives in, and 4,000
looks of the random dresser; for a guest, 4,000 rooms of the random
decorator and the search for the fewest things. Each plays with what a
player owns on reaching the visit (`tilesAt()`, `roomThingsAt()`), and
draws from `@fz/core/random`'s xorshift, seeded as the sketch's. It holds
every visit granted in full with what is owned, and what a request keeps
left as it arrived (decision 33), and the report's tables to `results.md`,
byte for byte. `yarn report:visits` prints the same tables. `solver.ts`'s
spec holds its parts to the sketch's own `solve.mjs`.

## When One Fails

Each of these holds the game to the sketch's own answers, so a failure is
the port's fault until the sketch is shown wrong.

1. **A golden line.** The spec's diff shows the line with the game's answer. The
   digit that differs names the wish, its visit's file gives the wish's kind,
   and the line after the bar what was judged. Read the game's grant of that
   kind (`lookGrants()`, `src/rules/judge/look_wishes.ts`, or `roomGrants()`,
   `src/rules/judge/room_wishes.ts`) beside the sketch's (`grants()` in
   `docs/archive/fuzz-dress-up/sketch/rules.mjs`, `roomGrants()` in
   `docs/archive/fuzz-dress-up/sketch/house.mjs`). Give the wish's spec in
   `pure` a case of that look or room that fails as the line did, then fix the
   rule.
2. **A report row, or a visit not granted in full.** With the goldens
   passing, the judge is right, and the fault is a player's or in what is
   owned. Print the row with `yarn report:visits` and read it beside
   `results.md`'s. A request's changes are the search's (`fewestChanges()`
   and `oneChangeFrom()`, against `solve.mjs`'s), its shares the random
   dresser's (`randomDresser()`, drawing through the rules'
   `surpriseLook()`, against the sketch's `randomLook()`), and either may
   come of what is owned (`tilesAt()`, against `wardrobeAt()`). A guest's
   are `playGuest()`'s, drawing through `surpriseRoom()`, against
   `house.mjs`' `playGuest()` and `randomDecor()`. The part at fault gains
   a case in its spec.
3. **A drawing, a number of the feel, a moment held to the sketch, or a
   sound's measure.** The design's stands, and the port moves to it.
4. **Where the sketch is shown at fault,** or the owner changes a rule,
   change the sketch beside the port, in one commit. Run the design's
   scripts that read what changed, in the order of design.md's
   "Regenerating", read their diffs, and name in the commit's body the
   fault, the sketch's lines it changed and the files that moved.

## The Moments

- **A moment** is `momentOf(change, stage, feel, motion)`
  (`src/view/moment/moment_of.ts`), and a spec reads it at a time with
  `sampleAt()` into a frame from `frameFor()`, and its effects with
  `sampleEffects()`. A time a spec reads at is written from `FEEL`'s
  numbers, so the spec holds once they are retuned.
- **Each kind of moment is specced beside it,** in
  `src/view/moment/dressing/`, `room/` and `visits/`, and Less motion is a
  version of it (`motion: "less"`), which its spec plays too.
- **The moments are held to the design four ways:**
  `src/view/moment/feel.spec.ts` holds every number of `FeelTuning` to the row
  of design.md's "The feel in numbers" that sets it (`WRITTEN`), or to the
  sketch's `docs/archive/fuzz-dress-up/sketch/room/motion.mjs` (`FROM_FEEL`,
  `FROM_ANSWERS`, `PLAYED`), so a number with words in neither has no place;
  `storyboards.spec.ts` plays each storyboard's taps from
  `docs/archive/fuzz-dress-up/mocks/stories.mjs` and reads each frame its
  caption tells of; `room/sketch.spec.ts` calls the sketch's own motion for each
  of a room's moments; and the measures specs (`measures.spec.ts`,
  `room/measures.spec.ts`) hold the design's limits, among them a thing on
  within 330 ms of its tap and no more effects at once than `POOLS` hold.

## The Art and the Sounds

- **A drawing's spec holds it to the design's, mark for mark,** through
  `src/testing/design_svg.ts`: a thing worn or a room thing in every dye
  on both of the design's palettes, with `thingMarks()` and
  `designThingMarks()`, and the fuzzball's own parts, Liana and the rest
  with `portMarks()` against `designMarks()`, dyed by
  `src/testing/design_palette.ts`' `designPalette()`, `dyeForDesign()` or
  `furForDesign()`.
- **`yarn art:parity [<drawing> ...]`** draws the port's drawing and the
  design's file of it in headless Chrome and fails one past `BOUND`. No
  check runs it, so run it on each drawing a change touches, named as its
  file in `docs/archive/fuzz-dress-up/art/svg/` is, and give the rows in the
  commit's body. `tools/art-parity.spec.ts` holds that it draws every
  file there.
- **The sounds:** `tools/build-sounds.spec.ts` holds each recipe to the design's
  `docs/archive/fuzz-dress-up/sound/measures.md`, and the shipped sprite to what
  the recipes make now, so a recipe changed is built again with
  `yarn build:sounds`, which needs ffmpeg.

## The Scene and the Shell

- **The scene's specs run it headless for a fake shell:** `FakeShell`,
  `startStage()` and `playTo()` (`src/testing/scene_shell.ts`), the stage
  written short by `lookOn()`, `roomOn()` and `momentFrom()`, on `CANVAS`
  with `PICTURES`; `imagesShown()` (`src/testing/images_shown.ts`) reads
  what a layer shows. A spec that measures where a part lands reads it
  through the image's transform from `fitted()` (`src/scene/textures.ts`),
  not the image's middle, since a texture is fitted to its drawing's
  painted area, not its view, a backdrop's inside the stage's square
  (`WHOLE_AREA`).
- **The shell's keys:** `src/app/keys.spec.ts` holds every key and Tab
  stop through the page.
- **A spec that renders the whole page lays the shelves out:**
  `layShelvesOut()` (`src/testing/shelves_laid.ts`) gives them the
  design's phone's room, since they measure it as the page first renders
  and jsdom gives them none, which shows a single tile.
- **The scripts take up games the rules keep:** `check:layout` and
  `capture:screenshots` store the games of `tools/stored_game.mjs` through
  `keptGame()` (`src/testing/kept_game.ts`), and
  `tools/stored_game.spec.ts` plays each through the rules' taps, so a
  change to a tap or a visit they play moves them.

## The Mutation Pass

A change to the rules or the view ends with a mutation pass, as the
[`brick-wall-testing`](../../../../../lib/brick-wall/.agents/skills/brick-wall-testing/SKILL.md)
skill's "The Mutation Pass" says: from `frontend/`,
`yarn mutants games/house-of-loom <list>`, the list a file kept outside
the repository. The goldens and the report in `sim` say only that a
judgment or a row moved, so a mutant only they kill still wants a spec in
`pure` that names what broke.
