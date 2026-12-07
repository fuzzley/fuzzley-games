---
name: fuzz-flux-content
description: What redrawing a level, adding a set of levels, or bringing in an element takes in Fuzz Flux: the files each edits in the game, the order they land in, and the scripts and checks that hold each. Triggers on: frontend/games/fuzz-flux level, level set, redraw a level, element, ELEMENT_IDS, ELEMENT_RULES, LEVEL_SETS, CERTIFICATES, LEGEND, STAND_INS.
---

# Adding to Fuzz Flux

What each addition to the game takes. How the specs run, and what to do when
the golden games, the certificates or the floors fail, are the
[`fuzz-flux-testing`](../fuzz-flux-testing/SKILL.md) skill's. Level-shape
invariants live in `src/rules/levels/level_rules.ts`, element behaviors in
`src/rules/elements/`, and all paths below are relative to
`frontend/games/fuzz-flux/`, where the commands run.

## Where the Levels Live

The game's levels live as committed JSON files in `src/rules/levels/` (nine
levels to a set):

- **`src/rules/levels/<set>.json`** defines each set's levels, each board a
  picture in `LEGEND` (`src/rules/board/legend.ts`), with its `moves`,
  `deals`, and `stars`. `src/rules/levels/levels.ts` loads them into
  `LEVEL_SETS` and `LEVELS`.
- **`src/rules/levels/levels.spec.ts`** holds every level to the rules a
  level keeps (`levelProblem()` and `arrivalProblem()`,
  `src/rules/levels/level_rules.ts`, whose docs state each rule), and
  `src/rules/levels/level.spec.ts` checks `levelSetOf()` parses each set
  file whole.
- **`yarn report:levels [--set <id>]`** plays each level across 40 deals
  with the casual and careful players against `CLEARS_ASKED`
  (`src/testing/report_api.ts`, pinned in `src/testing/report_api.spec.ts`)
  and verifies each level's `moves`, `deals`, and `stars` match what its
  games set.
- **`yarn certify:deals [--set <id>]`** writes each deal's clearing line
  (in screen coordinates) to `src/rules/levels/certificates/<set>.json`,
  which `src/rules/levels/every_level/certificates.spec.ts` replays to clear
  on the last move.

Then:

- **A level's `id` is its permanent number in play order.** Saved games and
  records keep a level by it, so a new level goes in after the last, never
  between two.
- **Its `name`, and its set's,** are player text, which the bar and Choose
  a level show: the `player-text` skill's catalogs give a level's name its
  shape. Its `idea` and its set's `about` are internal notes, which no page
  shows.

## Redrawing a Level

A redraw runs alone, beside no other change to the levels. Never lower
`CLEARS_ASKED` or widen the 4-point `LEEWAY` in
`src/rules/levels/every_floor/casual.spec.ts` to let a level pass.

1. **Redraw the level in `src/rules/levels/<set>.json`.** Keep what it is
   for: its `id`, its `idea`, what it brings in, and how its board opens.
   Change as little as passes the check.
2. **Measure it** with `yarn report:levels --set <set id>`, which plays
   every level in the set across 40 deals and reports any mismatch in
   `moves`, `deals`, or `stars` (it joins the machine queue used by
   `yarn verify:changed`). Update the level's `moves`, `deals`, and `stars`
   in `src/rules/levels/<set>.json`, update `PINNED_LEVEL_TARGETS` in
   `src/testing/report_api.spec.ts`, and format the JSON
   (`node_modules/.bin/prettier --write games/fuzz-flux/src/rules/levels/<set>.json`,
   from `frontend/`).
3. **Certify the set again** with `yarn certify:deals --set <set id>` (or
   with no `--set` if a rules change touched multiple sets), whose lines
   `src/rules/levels/every_level/certificates.spec.ts` replays to clear each
   deal on its last move.
4. **Update pinned golden games** in `src/rules/golden/<set>.json` (and
   `src/testing/fixtures/golden_samples.json` if a sample position moved) for the
   redrawn level's deals and certified lines. No workspace script writes
   golden files yet; compute updated lines in the `GOLDEN_GAME` format
   using `writtenOut()` and `digestOf()` (`src/testing/golden.ts`) and
   `randomGame()` (`src/testing/random_games.ts`) after verifying the move
   traces.
5. **Check it** with the specs that read what changed:
   `yarn vitest run --project pure src/rules/levels src/testing tools`,
   then `--project sim src/rules`, and `yarn report:levels --set <set id>`,
   which exits with 0 once each level's file keeps what its games set. The
   change's check, `yarn verify:changed`, runs them all again.

Say in the change's body why the level was redrawn, the check that failed or
the owner's word, what changed, row by row, and its row of
`yarn report:levels` before and after.

A redraw reaches past the level's own files:

- **The scripts' runs:** `tools/check-layout.mjs` ends a level along its
  certificate, and another along a casual player's game, and
  `tools/capture-screenshots.mjs` holds a move of one along its
  certificate. Each names its level and deal, and its spec fails once
  their moves stop playing as it says. Choose the run again, and retake
  the screenshots.
- **The players' games on it:** a saved or reported game is its moves,
  replayed on the level as it now is, so one that no longer replays is
  dropped (`src/rules/run/saved_game.ts`).

## A Set

Nine levels go in a new `src/rules/levels/<set>.json`, tuned via
`yarn report:levels --set <set id>` (run with the set temporarily added to
`LEVEL_SETS` and `CLEARS_ASKED`, then both reverted until step 3 so step 1
does not fail `src/testing/report_api.spec.ts`) where the set's first level
asks more than the last of the set before by more than twice the 4-point
leeway. Then, in order:

1. **Its file** in `src/rules/levels/`, and its JSON added to `SET_FILES`
   in `src/rules/levels/level.spec.ts`.
2. **Its certificates.** `yarn certify:deals --set <set id>` certifies the
   levels of `LEVELS`, so it runs with the set in `LEVEL_SETS` for that run
   alone, and the commit takes only the certificates' file, with its name
   in `src/app/debug/certificate_line.spec.ts`.
3. **Its join,** a commit of its own: its file imported in
   `src/rules/levels/levels.ts` and placed last in `LEVEL_SETS` (with its
   ids and names in `levels.spec.ts`), its asks in `CLEARS_ASKED`
   (`src/testing/report_api.ts`) and `PINNED_ASKS` alongside each level's
   moves, deals, and stars in `PINNED_LEVEL_TARGETS`
   (`src/testing/report_api.spec.ts`), its golden games committed in
   `src/rules/golden/<set>.json` (computed via `writtenOut()`, `digestOf()`,
   and `randomGame()` after verifying the move traces, since no workspace
   script generates them yet), and its certificates imported in
   `src/testing/certificates.ts` and placed in `CERTIFICATES`, which
   `src/testing/certificates.spec.ts` holds to every level the game plays.
   The golden games and random-play checks (via `PLAYABLE_LEVELS`), the
   replays, the floors, the report and the layout check go through
   `LEVEL_SETS`/`LEVELS`, so they turn on with the join.

- **Its time:** each set adds to `sim`, which CI's test job runs within its
  time limit. Time the set's `sim` specs on one worker (`--maxWorkers 1`)
  and the report with it, and say both in the join's body.
- **The layout check's endings** are held by its spec to the levels of the
  widest and tallest board and of the most goals, with a turning wind among
  them, so a set that brings a larger board or more goals moves an ending.

## An Element

An element is added only at the owner's word, in this order, each step a
whole commit or two:

1. **Its place, as a stand-in.** Its id in `ELEMENT_IDS`
   (`src/rules/catalog/elements.ts`), where the levels bring it in; what it
   is on a board, a piece of `Piece` (`src/rules/catalog/pieces.ts`) or
   something a fuzzball wears, and its letter in `LEGEND`
   (`src/rules/board/legend.ts`); its goal in `GOAL_IDS`
   (`src/rules/catalog/goals.ts`) where it has one; and what its first
   level brings, a `NewThing` (`src/rules/levels/level.ts`), with what that
   puts on the board in `level_rules.ts`. Its id goes on `STAND_INS`, its
   rule `{}` in `ELEMENT_RULES` (`src/rules/elements/element_rules.ts`),
   which keeps its levels out of `PLAYABLE_LEVELS`, and so out of the
   golden games, and its entry out of How to play. The compiler asks for
   its place in each record over the elements, the goals and the new
   things, and lint for its case in each `switch`.
2. **Its art.** Its frames named in `FRAMES` and `FRAME_NAMES`
   (`src/view/art/frame_names.ts`), drawn in a file of its own in
   `src/view/art/elements/`, specced beside it, and listed by
   `atlasFrames()` (`src/view/art/frames.ts`), whose spec holds the atlas
   to its room. What it wears on a fuzzball, behind it or over it, is
   named by `behindFrameOf()` or `overFrameOf()`
   (`src/view/art/piece/piece_frames.ts`). Its inks are in
   `src/view/colors/inks.ts`, or the board's palette
   (`src/view/colors/palette.ts`), each a pair in
   `src/view/colors/contrast.spec.ts` with what it lies on, and its picture
   for the bar and How to play is in `PICTURE_FRAMES`
   (`src/view/art/pictures.ts`).
3. **Its rule,** an `ElementRule` (`src/rules/elements/element_rule.ts`),
   whose hooks' docs give the moments it acts at, in a file of its own in
   `src/rules/elements/`, specced beside it on boards drawn as pictures,
   set in `ELEMENT_RULES` as its id comes off `STAND_INS`. Its place in a
   wisp's order, `WISP_RANKS`, and what it is worth there are in
   `src/rules/tuning.ts`.
   - **A moment no hook covers** is a new hook of `ElementRule`, called
     where the move plays that moment, and a new kind of hit joins `Hit`
     (`src/rules/move/record.ts`), formatted in `src/testing/golden.ts`,
     covered in `src/testing/fixtures/golden_samples.json`, and mutated in
     `src/testing/golden.spec.ts`' `PLANTED`.
   - **The players** weigh it in the casual player's `LOOK`
     (`src/testing/casual.ts`) and the careful player's `worthOf()`
     (`src/rules/move/hint.ts`).
   - **Its words** are player text: each square's name (`describeSquare()`)
     and the line under the bar on the level that brings it in
     (`NEW_THING_LINES`) in `src/rules/run/describe.ts`, what its hits say
     (`HITS_SAID`) in `src/rules/run/describe_move.ts`, and its How to play
     entry, a file of its own in `src/app/help/entries/`, placed in
     `HELP_THINGS` (`src/app/help/things.ts`).
   - **A move played by hand** that shows each of its hits joins
     `ELEMENT_MOVES` (`src/testing/fixtures/move_fixtures/elements.ts`,
     composed into `MOVE_FIXTURES`), its expected record written from the
     rule and verified by hand (never blindly copied from `play()`).
4. **Its feel,** each number it adds to `ElementsFeel`
   (`src/view/timeline/config/feel/elements.ts`, composed into `FeelTuning`
   in `src/view/timeline/config/feel.ts`), pinned in `PINNED_FEEL` in
   `feel.spec.ts` and named in `SLIDER_NAMES`, as the `fuzz-flux-testing`
   skill's "The Feel and the Timeline" says.
5. **Its events,** a file of its own in `src/view/timeline/events/elements/` that
   plays each of its hits as `src/view/timeline/phases/hits.ts` hands them on, in
   full and with Less motion, its look at rest in
   `src/view/timeline/board/looks.ts`, and its sounds cued by name from `SOUNDS`
   (`src/view/effects/sounds.ts`), pinned in `BASE_SOUNDS`
   (`src/view/effects/sounds.spec.ts`). Each sound is a recipe in
   `tools/sounds/`, which `yarn build:sounds` makes and its spec holds to
   the pinned measures in `tools/sounds/measures.mjs`.

Some specs list every element by hand, to edit with a new one:
`src/rules/catalog/elements.spec.ts`, `src/app/help/help.component.spec.ts`
and `src/testing/golden.spec.ts`' `PLANTED`.
