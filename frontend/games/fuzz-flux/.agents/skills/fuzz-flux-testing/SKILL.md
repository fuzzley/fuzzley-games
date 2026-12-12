---
name: fuzz-flux-testing
description: How Fuzz Flux's specs run and are written, and what to do when a pinned check fails: its Vitest projects, boards drawn as pictures, pinned moves, golden games, certificates, floors, feel, and timeline. Triggers on: frontend/games/fuzz-flux spec, golden game, certify:deals, report:levels, MOVE_FIXTURES, boardFrom, PINNED_FEEL, FakeShell.
---

# Testing Fuzz Flux

How Fuzz Flux's specs run, the helpers they share, and what to do when a
pinned check fails. The patterns of every Angular workspace's specs are the
`angular-testing` skill's, the headless Phaser harness is `phaser-core`'s,
and the rules every spec follows are in `.agents/AGENTS.md`, under "Writing
Unit Tests". Paths are relative to `frontend/games/fuzz-flux/`, where the
commands run.

## Commands and Coverage

`vitest.config.ts` sets a spec's project by its folder:

- **`pure`, in Node:** `src/rules/`, `src/view/`, `src/testing/` and
  `tools/`, but for `sim`'s folders. A spec there that sets jsdom in its
  first line (`// @vitest-environment jsdom`) runs in jsdom.
- **`sim`, in Node, never with coverage:** the golden games and the random
  moves in `src/rules/golden/`, the certificates replayed in
  `src/rules/levels/every_level/`, the floors in
  `src/rules/levels/every_floor/`, and the benchmarks, in a `benchmarks/`
  folder of any layer, which print their times and hold none.
- **`dom`, in jsdom:** every other spec under `src/`, the scene's and the
  shell's.

Then:

- **Run one spec, or a folder's,** with
  `yarn vitest run --project <project> <path>`. `yarn test:coverage` runs
  `dom` and `pure` with coverage, then `sim` without.
- **A line only `sim` reaches counts as untested.** `vitest.config.ts`
  holds the rules, the view, the scene and the shell each to a floor of
  its own, and the helpers held as the rules are to the rules'.
- **A helper that the certificates or the floors are found with, or that a
  script loads, is held as the rules are.** It goes on `HELD_AS_RULES` in
  `eslint.config.js`, which holds it to the rules' fence and their exact
  arithmetic, so a line proven in Node clears its deal in every browser,
  and `vitest.config.ts` to the rules' floor from the same list.
- **A helper in `src/testing/` whose answer a spec trusts has a spec of its
  own beside it,** so one that answers wrongly can't let a spec pass that
  tests nothing. A change to one that has none yet adds its spec first.
- **The specs anchor on committed local fixtures,** never external archive
  files: the level JSONs in `src/rules/levels/`, golden sets in
  `src/rules/golden/`, certificates in `src/rules/levels/certificates/`,
  pinned feel/ladder/timeline/sound constants in their specs, and pinned
  sound measures in `tools/sounds/measures.mjs`.
- **Never hand-edit generated artifacts:** the certificates in
  `src/rules/levels/certificates/` (`yarn certify:deals`) and the encoded
  sounds in `src/scene/sounds/` (`yarn build:sounds`) are written by scripts;
  change what the script reads and rerun it. Committed golden fixtures
  (`src/rules/golden/<set>.json` and `src/testing/fixtures/golden_samples.json`) are
  never regenerated to hide a regression.

## Boards and Moves

- **Draw a board rather than play to it.** `boardFrom()` and `gameFrom()`
  (`src/testing/board_picture.ts`) lay one out from a picture, a row a
  string, in the levels' `LEGEND` (`src/rules/board/legend.ts`), with `f`
  for the frizzball, beside a picture of what each fuzzball wears and one of
  its dust; `pictureOf()` draws a board back for a spec to read.
  `GameOptions` sets the rest of the game, each option left out where its
  default will do.
- **Hand the rules in by name.** Each rule is handed the elements' rules,
  and `play()` the wind's too: the game's own, `ELEMENT_RULES` and
  `WIND_RULE` (`src/rules/elements/element_rules.ts`), or, for a spec that
  keeps the elements out of what it tries, `NO_PART`, `HOLDS_ONLY` or
  `HOLDS_AND_GOALS` (`src/testing/partial_rules.ts`).
- **Mind the frame.** `play()` takes a move, and hands back its record, in
  the screen's frame; `legalMoves()`, the bunches and the blasts work in the
  board's own, which a turning wind turns. `onScreen()` and `fromScreen()`
  (`src/rules/board/orientation.ts`) take a square from one to the other.
  On a game whose frame is unturned the two agree, so a spec that mixes
  them passes until the wind turns.
- **The moves played by hand are committed pinned fixtures.**
  `MOVE_FIXTURES` and `ENCORE_FIXTURE` (`src/testing/fixtures/move_fixtures/`,
  split by domain into `BASIC_MOVES` in `basic.ts`, `SPECIAL_MOVES` in
  `specials.ts`, `ELEMENT_MOVES` in `elements.ts`, `STORYBOARD_MOVES` in
  `storyboards.ts`, and `ENCORE_FIXTURE` in `encore.ts`, composed into
  `MOVE_FIXTURES` in `index.ts`), a move for each kind of event, and
  `TIMELINE_MOVES` (`src/testing/timeline_moves.ts`), the storyboards' and the
  busiest, each hold a board and the expected `MoveRecord` (or encore
  record) for playing its swap. Specs import only the domain file(s) they
  need, leaving `index.ts` (`MOVE_FIXTURES`) for full-suite specs. `src/rules/move/play.spec.ts` and `encore.spec.ts` beside it
  hold the rules to the first two, and the view and the scene are specced on
  them. A new fixture's expected record is written from the rules
  specification and verified by hand—never blindly copied from `play()`'s
  output, or its spec holds the rules to themselves.
- **Random play** is `randomGame()` (`src/testing/random_games.ts`);
  `src/rules/golden/whole_boards.spec.ts` holds every board it leaves
  whole, and `src/rules/move/settle_properties.spec.ts` settles random
  boards of every size the level rules allow.

## The Golden Games

`src/rules/golden/<set>.json` holds committed pinned golden games for every
level of every set—each deal along its certified line and games of random
moves, with each move and the pinned digest of the game as dealt and after
each move. `src/rules/golden/golden.spec.ts` deals each and replays it through
`play()` (`replayGolden()`, `src/testing/golden.ts`), over every level of
`PLAYABLE_LEVELS` (`src/testing/playable_levels.ts`), which keeps out a level
holding an element still on `STAND_INS`. No golden game plays the encore,
which `encore.spec.ts` holds.

- **The digest format is pinned by samples and planted mutations:**
  `src/testing/golden.ts` writes a deterministic text of `Game` and
  `MoveRecord` (with its own frame mapping, never leaning on the rules' own
  `onScreen()`/`fromScreen()`). `src/testing/golden_samples.spec.ts` holds
  `writtenOut()` and `digestOf()` to the pinned sample positions in
  `src/testing/fixtures/golden_samples.json`, and `src/testing/golden.spec.ts` holds
  that a change to every field shows in the text (`PLANTED`). A field added
  to the game or the record joins `writtenOut()`, `src/testing/fixtures/golden_samples.json`, and
  `PLANTED`, or no golden game checks it.
- **Golden games written anew are checked against what the game's code
  didn't write.** No workspace script writes golden games: each line is
  written as `goldenGamesOf()` reads one, its digests made by `writtenOut()`
  and `digestOf()` (`src/testing/golden.ts`) of what `play()` makes along a
  certified line or a game of `randomGame()`
  (`src/testing/random_games.ts`). Alone, such lines hold the rules only to
  themselves, so before they are committed:
  - **Each that replaces a golden game a rule change moved** keeps the old
    one's digests up to the first move the change reaches, which the old
    line's replay names.
  - **Moves of them are worked out by hand and pinned as samples** in
    `src/testing/fixtures/golden_samples.json`: for a rule change, the first
    move it reaches in one of the golden games it moved, or, where it
    reaches the deal, that game as dealt (a sample at move 0, its `record`
    null) and its first move; and for each level added or redrawn, the
    earliest move in one of its golden games that plays what the level
    brings in or crosses the rows the redraw changed.
  - **A sample is worked from the game before its move,** dealt and played
    to as `src/rules/golden/golden.spec.ts` does (`deal()`, then `play()` of
    the moves before it), with `pictureOf()` (`src/testing/board_picture.ts`)
    of its board to read it by. The board is in its own frame, and the
    line's moves and the record in the screen's, but for a fall's lane, as
    `src/rules/move/record.ts` says. From that game and the doc comments of
    `src/rules/`, write every field of the sample's `record` (a `MoveRecord`)
    and the `game`, `board`, `dust` and `beds` the move leaves, by hand.
    Only the draws come from the code, read where each is drawn:
    `kindsDealt()` for the deal's, `refillKind()`, `wispTarget()`,
    `spreadAt()` and `shuffle()`, each `hashOf()` (`@fz/core/random`) of
    what `SALTS` (`src/rules/draws.ts`) says it takes; the moves played, in
    those that take them, count the move but in a wisp's. A sample's
    `writtenOut` lines are what `writtenOut()` makes of the rest, and
    `src/testing/golden_samples.spec.ts` holds the golden game's digest at
    that move to them.
  - **A sample a change moves** is worked out again by hand, or dropped for
    one the change asks for so long as every field the samples wrote is
    still written by one, and is never rewritten from what the code makes.
  - **Where a golden game and its sample disagree,** trace the move as
    "When One Fails" says, to find which is wrong, the rules or the
    hand-work.

## The Certificates

`yarn certify:deals [--set <id>]` finds the proof's line (`proofOf()`,
`src/testing/proof.ts`) on each deal of each level, dealt the level's own
moves, and writes each set's lines, in the screen's frame, to
`src/rules/levels/certificates/<set>.json`. It waits its turn in the queue
`yarn verify:changed` keeps.

- **Every line is replayed:** `every_level/certificates.spec.ts` holds each
  committed line to clearing its deal at its last move
  (`certificateProblem()`, `src/testing/certificates.ts`), and
  `src/testing/certificates.spec.ts` holds `CERTIFICATES` to covering every
  deal of every level in `LEVELS`, including static and turning wind replays.
- **Lines are read elsewhere:** the debug menu plays them, and
  `tools/check-layout.mjs` and `tools/capture-screenshots.mjs` keep a run
  along one, which their specs hold to its file.

## The Floors and the Report

- **`every_floor/casual.spec.ts`** holds the casual player
  (`src/testing/casual.ts`) to each level's ask, within 4 percentage points,
  on the level's own 8 deals, in the 16 deterministic games per deal that
  `yarn report:levels` plays. It also holds each set's first level to ask
  more of the casual player than the last of the set before by more than
  twice that leeway.
- **The asks, moves, deals and stars are pinned in `report_api.spec.ts`.**
  `CLEARS_ASKED` (`src/testing/report_api.ts`) is held to `PINNED_ASKS`, and
  each level's moves, deals and stars to `PINNED_LEVEL_TARGETS`, by
  `src/testing/report_api.spec.ts`.
- **The players are deterministic bots:** the casual player, the careful one
  (`playCarefully()`, `src/testing/careful.ts`, on `carefulMove()` in
  `src/rules/move/hint.ts`) and the proof (`proofOf()`,
  `src/testing/proof.ts`). Each adds its decimal terms in fixed order so
  ties break identically in every engine, and `report_api.spec.ts` holds
  pinned games of each and a proof line.
- **`yarn report:levels [--set <id>]`** plays every level on 40 deals each,
  prints its Markdown report table (including the wind-turn column), and
  flags any level whose file keeps other moves, stars or deals than its games
  set, exiting with 1 then. `tools/report-levels.spec.ts` pins the table
  headers and levels 1–2's end-to-end rows. It takes every core, so it waits
  its turn in the queue `yarn verify:changed` keeps; all 36 levels take about
  40 seconds.

## When One Fails

Each of these replays committed pinned play. Finding the fault:

1. **A golden game** says which set, game, level, deal and move, the two
   digests side by side, and the game's state written out. Trace the failing
   move to the first field that diverges from the pinned expectation—a hit,
   a fall or a piece—give that rule's spec a small-board case that fails as
   the golden game did, then fix the rule.
2. **A move played by hand** that `play.spec.ts` no longer plays as pinned
   is the same fault, found on a smaller board.
3. **A certificate.** The golden games play every certificate's line, so
   with them passing a replay fails only where a certificates file or a
   level file moved: `every_level/certificates.spec.ts` names the failing
   move or outcome, `src/testing/certificates.spec.ts` flags missing or
   extra deal seeds, and `src/testing/report_api.spec.ts`
   (`PINNED_LEVEL_TARGETS`) flags moved moves, deals, or stars (while
   golden and certificate replays catch moved boards or goals). Put back
   what moved it, or recertify with `yarn certify:deals --set <set id>` if
   the change was intended.
4. **A floor.** Inspect the level's failing games from `playCasually()`
   (`src/testing/casual.ts`), `seededDice()` (`src/testing/dice.ts`), or
   `play()` to find which move diverged from the level's pinned behavior,
   and add a targeted `pure` spec case for that fault before fixing it.
5. **When a rule changes intentionally** at the owner's word, update the
   rules and hand-written move fixtures (`MOVE_FIXTURES`, `ENCORE_FIXTURE`,
   `TIMELINE_MOVES`), then run `yarn report:levels` to see whether any
   level's moves, deals, or stars shifted. Carry any shifted levels through
   as `fuzz-flux-content`'s "Redrawing a Level" says (updating the level
   JSONs, `PINNED_LEVEL_TARGETS`, and `yarn certify:deals`). Finally,
   update `src/rules/golden/<set>.json` and
   `src/testing/fixtures/golden_samples.json`, the golden games written anew
   checked against moves worked out by hand, as "The Golden Games" says.
   Name the rule change and every moved fixture in the commit's body.

A change to how a move plays reaches past the specs: a saved game and a
reported game are their moves, replayed (`src/rules/run/saved_game.ts`),
so one the change no longer replays is dropped.

## The Feel and the Timeline

- **Every number of the feel is pinned in `feel.spec.ts`.**
  `src/view/timeline/config/feel.spec.ts` holds every key, order and value of
  `FeelTuning` (`src/view/timeline/config/feel.ts`, composed from domain
  slices in `src/view/timeline/config/feel/`) to `PINNED_FEEL`, alongside
  structural invariants (refused-swap total duration, hand keyframe order,
  and blink, quickening and chord bounds). A new number joins `PINNED_FEEL`
  and takes a name in `SLIDER_NAMES` (`src/view/debug/slider_names.ts`) for
  the debug menu's slider; a new slice also joins `FEEL_SLICES` in
  `src/view/debug/tuning_menu.spec.ts`.
- **An event's spec plays its parts on a wave of a move played by hand:**
  `firstWaveOf()` (`src/testing/played_parts.ts`) plays the fixture's first
  wave, the event's function writes its parts, `timelineOfParts()` makes
  the timeline a board plays of them, and `sampleAt()`
  (`src/view/timeline/sample.ts`) reads it at a moment, or `pieceAt()` and
  `spriteAt()` one piece or loose sprite of it, which read one gone too,
  as `sampleAt()` samples none. A moment it plays at is written from the
  feel's numbers (`FEEL.cageBitMs`), so the spec holds once they are
  retuned.
- **A whole move** is `timelineOf()` (`src/view/timeline/build.ts`) of a
  fixture's record from `moveStartOf()` (`src/testing/shown_board.ts`),
  in a `PlaySettings` of a speed and a motion. Less motion is a version of
  each event, which it plays by its wave's `motion` (`WavePlay`,
  `src/view/timeline/phases/wave_play.ts`) as the timeline is built, never in the
  scene, so an event's spec plays it once more with `motion: "less"`.
- **The storyboard timing measures and the pools:**
  `src/view/timeline/measures.spec.ts` holds the storyboard clips, at 30
  frames a second, to `TIMELINE_MOVES`' timelines, and
  `src/view/timeline/config/limits.spec.ts` holds `POOLS` to the most of each
  effect the busiest moves show at once (`mostAtOnce()`,
  `src/testing/at_once.ts`).
- **The art's specs** draw in `ART_PALETTE` at `ART_SCALE`, or at the
  smallest square, `SMALLEST_SCALE` (`src/testing/art_frames.ts`), and hold
  shapes apart by what they cover (`coverageOf()` and `shareApart()`,
  `src/testing/coverage.ts`). A color the player must tell from what it
  lies on is a pair in `src/view/colors/contrast.spec.ts`.

## The Scene and the Shell

- **The scene's specs run it headless for a fake shell:**
  `src/testing/scene_shell.ts`' `FakeShell` hands the scene a play and
  keeps what the scene tells it, `startBoard()` runs it, and `playTo()`
  draws frames into a play. A play is `playOf()` a move played by hand,
  `stillPlayOf()` a board at rest, or `drawnPlay()` of the parts a spec
  draws. The input's specs press on `src/testing/input_board.ts`' small
  board.
- **The shell's specs play the small levels:** `SMALL_LEVELS`,
  `GAPPED_LEVELS` and `SEEDED_LEVELS` (`src/testing/small_levels.ts`),
  handed `GAME_LEVELS`, on a board whose first move is known whatever the
  deal (`BLUE_LINE`, `REFUSED`). `BoardFrames`
  (`src/testing/board_frames.ts`) plays the scene's part, its frames, taps
  and keys, with nothing drawn, and `PICTURES` (`src/testing/pictures.ts`)
  stands in for the pictures the scene bakes.

## The Scripts

- **A script loads the game's code only through an entry in
  `src/testing/`,** through Vite: `certify_api.ts`, `report_api.ts` and
  `screenshot_api.ts`, the last typed for the scripts by `script_api.ts`.
  Each is held as the rules are, and the script's spec holds the entry to
  what the script reads of it.
- **The layout check and the screenshots take up a run the rules keep**
  (`keptRun()`, `src/testing/kept_run.ts`), stored as the game stores one
  by `tools/stored_run.mjs`. A line certified anew under one fails its
  spec until the run takes the new moves.

## The Mutation Pass

A change to the rules, the view or a helper held as the rules are ends with
a mutation pass, as the
[`brick-wall-testing`](../../../../../lib/brick-wall/.agents/skills/brick-wall-testing/SKILL.md)
skill's "The Mutation Pass" says: from `frontend/`,
`yarn mutants games/fuzz-flux <list>`, the list a file kept outside the
repository.
The golden games, the replays and the floors in `sim` say only that a game
moved, so a rules mutant only they kill still wants a spec in `pure` that
names what broke.
