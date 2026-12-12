---
name: house-of-loom-testing
description: How Liana's House of Loom's specs run and are written, and what to do when one that holds the game to its pinned baselines fails: its Vitest projects, looks, rooms and taps written short, the judge's goldens, the report of every visit, the moments', art's and sounds' specs, and mutants. Triggers on: frontend/games/house-of-loom spec, golden, judged.json, report_tables.json, report:visits, lookOf.
---

# Testing Liana's House of Loom

How the game's specs run, the helpers they share, and what to do when one
that holds the game to its pinned baselines fails. The patterns of every
Angular workspace's specs are the `angular-testing` skill's, and the
headless Phaser harness is `phaser-core`'s. Paths are relative to
`frontend/games/house-of-loom/`, where the commands run.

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

## Pinned Baselines and Generated Files

- **Keep pinned baselines independent of the code under test.**
  `src/rules/visits/golden/judged.json`,
  `src/rules/visits/golden/report_tables.json` and
  `src/testing/fixtures/` (`catalogs.json`, `solver.json`, `surprise.json`,
  `room_motion.json`, `art_marks.json`, `art_views.json`) hold pinned judge,
  report, catalog, solver, surprise, room-motion and art baselines;
  `start.spec.ts` and `visit_files.spec.ts` hold `src/rules/catalog/start.json`,
  the sets' JSON and `guests.json` to `catalogs.json`. Update one only
  when a rule, a visit or a drawing changes on purpose, never by pasting
  in what the game now answers.
- **Check each new or moved value against something the game didn't
  make** before it is pinned: a judgment against its wishes worked by
  hand, a report row against its visit played by hand, a mark against the
  drawing's numbers worked by hand (a disc's middle and radius, a dye's
  ink) and the drawing looked at. Where one change moves many values, as a
  dye retuned moves every drawing in it, hand-work one case of each kind
  it moves, and show by the digests' values, read as below, that the rest
  differ only where the change reaches. The commit's body says what each
  was checked against.
- **Read a moved digest through the values it stands for.** A digest of
  `canonicalDigest()` (`src/testing/digest.ts`), as `art_marks.json`,
  `art_views.json`'s `furOf` and the digests in `catalogs.json`,
  `room_motion.json` and `surprise.json` are, says in a diff only that
  something moved. Where `MARKS_OUT` names a folder, each digest a spec
  takes is written there as `<digest>.txt`: each value the spec passed,
  in its order, as indented JSON, a blank line between. A drawing through
  `portMarks()` gives a mark a value; a thing worn or a room thing gives
  its 12 dyes' `{ behind, over }` marks, in `DYE_IDS` order. With the
  change committed, run the `pure` specs so on the commit before it
  (`git switch --detach HEAD~`), then on the change (`git switch -`), both
  into the same absolute folder:
  `MARKS_OUT=<folder> yarn vitest run --project pure` (some 20 s), or one
  spec's path after it. Then `diff <folder>/<old>.txt <folder>/<new>.txt`
  for each digest the fixture's diff moves.
- **Never edit a file a script writes, or one a player's game wrote.**
  Change what the script reads, and run it:
  - the sound sprite in `src/scene/sounds/`, which `yarn build:sounds`
    writes;
  - the games the live builds kept, `src/testing/kept/`, which the saved
    game's spec loads back whole: one that no longer loads is a player's
    game lost.

## Looks, Rooms, Taps and Visits

- **Write a look or a room short:** `lookOf()` (`src/testing/looks.ts`), a
  thing by its id; `decorOf()` (`src/testing/rooms.ts`), with
  `ANSWERING_THINGS` and `answerOf()` for the room things that answer a tap.
- **The stage as a tap lands,** for `momentOf()`: `tapOn()` in the dressing
  room, `tapIn()` in a room and `dressedUpIn()` for Dress up
  (`src/testing/taps.ts`).
- **A visit:** `visitNamed()` by its key, and `playing()` for a game with
  one in play (`src/testing/visits.ts`), where `BEACH_DAY`, `GAME_DAY` and
  `FIRST_GUEST` are the visits the storyboards play.

## The Judge's Goldens

`src/rules/visits/golden/judged.json` holds pinned golden judgments: 300
looks drawn for each request from what a player owns on reaching it, 300
rooms for each guest, and a look or a room just inside and just outside each
wish. `src/rules/visits/golden/golden.spec.ts` judges each line's look or
room by the game's judge, for the game's own visits, and holds the line,
with the game's answer in place of the pinned one, to the file's.

- **A line** is a digit a wish, 1 where it is granted, and the stars, then
  after a bar what was judged:
  `101 2 | curly pink tips/violet 3 | hat partyHat, face freckles/gold | bow, bow | beach`,
  a look's fur, things worn, clingers and backdrop, or
  `011 2 | walls paint/blue, floor boards, rug braided`, a room's things.
  `lookIn()` and `roomIn()` (`src/testing/golden.ts`) read one.
- **A kind of wish** has inside and outside edge lines in `judged.json`
  before a golden holds it.

## The Report of Every Visit

`src/rules/visits/every_visit/every_visit.spec.ts` plays every visit with
the searches and random players of `src/testing/`, all on `HELD_AS_RULES`:
for a request, the search for the fewest changes from the look it arrives
in (`src/testing/look_solver.ts`), and 4,000 looks of the random dresser
(`src/testing/solver.ts`); for a guest, 4,000 rooms of the random
decorator (`solver.ts`) and the search for the fewest things
(`src/testing/room_solver.ts`). Each plays with what a player owns on
reaching the visit (`tilesAt()` and `roomThingsAt()`, in
`src/testing/owned_at.ts`), and draws from `@fz/core/random`'s xorshift. It holds every visit granted in
full with what is owned, what a request keeps left as it arrived, and the
report's tables to `src/rules/visits/golden/report_tables.json`, byte for
byte. `yarn report:visits` prints the same tables. Their specs hold their
parts to pinned baselines in `src/testing/fixtures/solver.json`.

## When One Fails

Each of these holds the game to an independent pinned baseline, so treat a
failure as a bug in the code until the owner deliberately changes a rule or
content.

1. **A golden line.** The spec's diff shows the line with the game's answer.
   The digit that differs names the wish, its visit's file gives the wish's
   kind, and the line after the bar what was judged. Inspect the rule in
   `lookGrants()` (`src/rules/judge/look_wishes.ts`) or `roomGrants()`
   (`src/rules/judge/room_wishes.ts`), add a focused case in `pure` that
   reproduces the mismatch, and fix the rule.
2. **A report row, or a visit not granted in full.** With the goldens
   passing, the judge is right, and the fault is a player's or in what is
   owned. Print the row with `yarn report:visits` and read it beside
   `src/rules/visits/golden/report_tables.json`. A request's changes are the
   search's (`fewestChanges()` and `oneChangeFrom()`), its shares the random
   dresser's (`randomDresser()`, drawing through the rules'
   `surpriseLook()`), and either may come of what is owned (`tilesAt()`). A
   guest's are `playGuest()`'s, drawing through `surpriseRoom()`. The part
   at fault gains a case in its spec.
3. **A drawing, a feel number, a room moment trajectory, or a sound's
   measure.** The pinned baseline (`src/testing/fixtures/art_marks.json`,
   `art_views.json`, `feel.spec.ts`, `room_motion.json`, or
   `tools/sounds/measures.json`) stands, and the code moves to it unless
   retuned deliberately.
4. **Where the owner deliberately changes a rule, drawing, feel or visit,**
   update the affected pinned baselines in the same commit, each checked
   as "Pinned Baselines and Generated Files" says, and name the reason,
   the moved files and what each was checked against in the commit's body.

## The Moments

- **A moment** is `momentOf(change, stage, feel, motion)`
  (`src/view/moment/moment_of.ts`), and a spec reads it at a time with
  `sampleAt()` into a frame from `frameFor()`, and its effects with
  `sampleEffects()`. A time a spec reads at is written from `FEEL`'s
  numbers, so the spec holds once they are retuned.
- **Each kind of moment is specced beside it,** in
  `src/view/moment/dressing/`, `room/` and `visits/`, and Less motion is a
  version of it (`motion: "less"`), which its spec plays too.
- **The moments are held to pinned baselines four ways:**
  `src/view/moment/feel.spec.ts` holds every number of `FeelTuning` to its
  pinned baseline and derived invariants; `storyboards_dressing.spec.ts`,
  `storyboards_visits.spec.ts` and `storyboards_room.spec.ts` (sharing
  `src/view/moment/testing/storyboard.ts`) play each storyboard's taps and
  read each frame its caption tells of;
  `room/trajectories.spec.ts` holds every room moment's sampled trajectory
  and flying marks to `src/testing/fixtures/room_motion.json`; and the
  measures specs (`measures.spec.ts`, `room/measures.spec.ts`) hold the
  timing and pool limits, among them a thing on within 330 ms of its tap
  and no more effects at once than `POOLS` hold.

## The Art and the Sounds

- **A drawing's spec holds it to pinned mark baselines,** through
  `src/testing/svg_marks.ts` (`portMarks()`, `thingMarks()`) and
  `src/testing/digest.ts` (`canonicalDigest()`): every thing worn and room
  thing in all 12 dyes on both reference palettes (`referencePalette()` in
  `src/testing/reference_palette.ts`), plus the fuzzball's parts, Liana,
  backdrops, house card, lights and stage drawings against
  `src/testing/fixtures/art_marks.json` and `art_views.json`.
- **The sounds:** `tools/build-sounds.spec.ts` holds each recipe to the pinned
  baseline measures in `tools/sounds/measures.json`, and the shipped sprite to
  what the recipes make now, so a recipe changed is built again with
  `yarn build:sounds`, which needs ffmpeg.

## The Scene and the Shell

- **The scene's specs run it headless for a fake shell:** `FakeShell`,
  `startStage()` and `playTo()` (`src/testing/scene_shell.ts`), the stage
  written short by `lookOn()`, `roomOn()` and `momentFrom()`, on `CANVAS`
  with `PICTURES`; `imagesShown()` (`src/testing/images_shown.ts`) reads
  what a layer shows. A spec that measures where a part lands reads it
  through the image's transform from `fitted()` (`src/scene/textures/textures.ts`),
  not the image's middle, since a texture is fitted to its drawing's
  painted area, not its view, a backdrop's inside the stage's square
  (`WHOLE_AREA`).
- **The shell's keys:** `src/app/keys.spec.ts` holds every key and Tab
  stop through the page.
- **A spec that renders the whole page lays the shelves out:**
  `layShelvesOut()` (`src/testing/shelves_laid.ts`) gives them phone-sized
  room, since they measure it as the page first renders and jsdom gives
  them none, which shows a single tile.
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
