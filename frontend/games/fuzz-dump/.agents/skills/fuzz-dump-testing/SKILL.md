---
name: fuzz-dump-testing
description: How Fuzz Dump's specs run and are written, and what to do when one that holds the game to its design fails: its Vitest projects, trays drawn as digits, the design's boards, replays, golden games, players' figures, long games, the four pinned feels, the scene's shell and scripts. Triggers on: frontend/games/fuzz-dump spec, golden game, gameOn, trayFrom, SCENES, replay, PINNED_TIMING, SceneShell.
---

# Testing Fuzz Dump

How Fuzz Dump's specs run, the helpers they share, and what to do when one
that holds the game to its design fails. The patterns of every Angular
workspace's specs are the `angular-testing` skill's, the headless Phaser
harness is `phaser-core`'s, and the rules every spec follows are in
`.agents/AGENTS.md`, under "Writing Unit Tests". Paths are relative to
`frontend/games/fuzz-dump/`, where the commands run.

## Commands and Coverage

`vitest.config.ts` sets a spec's project by its folder:

- **`pure`, in Node:** `src/rules/`, `src/view/`, `src/testing/` and
  `tools/`, but for `sim`'s folders. The golden games run here. A spec
  that sets jsdom in its first line (`// @vitest-environment jsdom`), as
  the layout check's does, runs in jsdom.
- **`sim`, in Node, never with coverage:** the long games and the players'
  figures in `src/testing/long_games/`, and the benchmarks, in a
  `benchmarks/` folder of any layer, which print their times and hold
  none.
- **`dom`, in jsdom:** every other spec under `src/`, the scene's and the
  shell's.

Then:

- **Run one spec, or a folder's,** with
  `yarn vitest run --project <project> <path>`. `yarn test:coverage` runs
  `dom` and `pure` with coverage, then `sim` without.
- **A line only `sim` reaches counts as untested.** `vitest.config.ts`
  holds each layer to a floor of its own. `src/testing/` and `tools/` are
  measured with none, and a helper in a layer's own `testing/` folder is
  held to the layer's floor.
- **A helper in `src/testing/` that works out an answer a spec trusts has
  a spec of its own beside it,** as `board_picture.ts`, `golden.ts`,
  `replay.ts` and `scenes.ts` do, so one that answers wrongly can't let a
  spec pass that tests nothing.
- **The specs read nothing under `docs/`.** What the design gave the game
  is copied into committed fixtures, the game's own: the golden games, the
  figures, the design's boards and the sounds' measures.

## Trays, Games and the Clock

- **Draw a tray rather than play to it.** `trayFrom()`
  (`src/testing/board_picture.ts`) lays one out from rows of digits, top
  first, the floor's row last, a digit a kind from 1 in `KIND_IDS`' order
  and `.` for none, as the design's mocks write boards; `pictureOf()` draws
  one back. `gameOn()` (`src/testing/game_on.ts`) is a new game of seed 1
  on such a tray, with a clump in play, as `entryOf()` brings one in, or
  none.
- **The design's 13 boards are `SCENES`** (`src/testing/scenes.ts`), each
  as the design's page set it up, with what its captions say happens on
  it (`says`); `gameOfScene()` is the game on one.
- **Play the clock with `replay()`** (`src/testing/replay.ts`): a game, the
  commands handed it at steps (`at()`), how many steps, and how long a
  frame is, so a timer or a rule of the busy pile holds at any frame rate.
  A step is a millisecond, and `stepsOf()` reads the steps an event of a
  type happened at. A replay's steps are worked out from the game's
  timings (`PINNED_TIMING`) by hand, as `src/rules/play/busy.spec.ts`'s
  are. `playRests()` plays a script's commands a rest at a time, and
  `goldenScript()` makes a golden game's moves into such a script.

## The Golden Games and the Players

- **`src/rules/golden/<player>.json` holds 10 golden games** of each of
  the design's four players (`GOLDEN_PLAYERS`): a seed, each clump's move,
  and the pinned digest of the game as dealt and after each move.
  `src/rules/golden/golden.spec.ts` replays each through the rules
  (`replayGolden()`, `src/testing/golden.ts`), and holds every state they
  pass through to keeping each fuzzball's id, kind and column, to 2 shapes
  waiting or more, and to nothing filled once a game is over.
- **A digest is a text, hashed:** `writtenOut()` writes a move's records
  and the game it leaves a line each, and `digestOf()` hashes it, as the
  design's sketch did. It writes only what the sketch's game has, so a
  field the game adds is held by a spec of its own, never by the golden
  games.
- **`src/rules/golden/figures.json` holds the rows, clumps and shakes** each
  player's games came to for seeds 1 to 20, which the players' port
  (`playGame()`, `PLAYERS` and `seededDice()`, in `src/testing/players/`)
  matches game for game in `src/testing/long_games/figures.spec.ts`.
- **The design's sketch wrote both,** on its own rules and players, and is
  run no more. They are pinned fixtures, the game's own, as the design's
  boards are: no script writes them, and only a rule changed at the
  owner's word changes them, by hand, as "When One Fails" says, with
  `goldenTextsOf()` (`src/testing/golden.ts`) to write out a golden game's
  moves on the rules as they stand.
- **The long games** (`playLongGames()`, `src/testing/long_games/`) play 256
  seeded games of each player, to `LONG_GAME_LIMIT` clumps or their end,
  and watch every state for each of `CHECKS`: among them that the crowd
  shows the same whichever shape comes next (`twinsOf()`). A breach names
  the game and the state.

## When One Fails

1. **A golden game** names the player, the game and its seed, the move,
   the two digests and the game written out. `goldenTextsOf()`
   (`src/testing/golden.ts`) writes out each step of its moves. The step
   before that move matched its pinned digest: work out by hand, from it
   and the rules' doc comments, what the move should write, or, for a
   game that differs as dealt, what `newGame()` should deal. The code the
   change grew from, where the golden game passes, writes the text the
   digest pins, to set beside it as well. Trace the first line that
   differs to the rule that wrote it, give that rule's spec a small case
   on `gameOn()` that fails as the golden game did, then fix the rule.
2. **A figure, with the golden games passing,** is the players' port: no
   golden game keeps a player's choices or its dice. Play the seed's game
   as `src/testing/long_games/figures.spec.ts` does (`newGame(seed)`,
   `seededDice(seed * figures.dice)`, to `figures.limit` clumps), with
   `playGame()`'s `onAction`, on the code the change grew from, where the
   figure holds, and on the change. Find the first clump, by the game's
   `clumps`, where `playClump()` does otherwise, pin what the player's doc
   comments ask of it there in `src/testing/players/play.spec.ts`, then
   fix the port.
3. **A long game's check** is a promise of the rules broken. Play the seed
   its breach names to that state, give the rule a small case that fails
   alike, then fix the rule. A seed, the limit and a check stay as they
   are.
4. **A rule changed at the owner's word,** a fault in the sketch's rules
   included, changes its fixtures by hand, in the same commit as the rule,
   since nothing writes them. Each golden game the change moves keeps its
   seed, and its moves and digests up to the first move the change
   reaches, which its failure names: none before it moves. Its moves from
   there stay, up to the move its game now ends on, and short of the first
   whose game before it is written out otherwise than the code the change
   grew from wrote it, in its `clump`, `next` or `pocket` line, so that the
   move would set a clump its player never chose it for. Its digests from
   there are `digestOf()` of `goldenTextsOf()`'s texts on the changed
   rules. Each game's first move the change reaches is worked out by hand
   first, from the game before it, the change and the rules' doc comments,
   and set beside `goldenTextsOf()`'s text; at least one is pinned as a
   case on `gameOn()` in the changed rule's spec, which the rules must
   pass. A change that moves the game as dealt, or leaves a line no move,
   leaves nothing to keep by hand: ask the owner how those golden games
   are written again. Each figure the change moves is what `playGame()` now
   comes to, played as step 2 says. The commit's body names the change,
   each player whose games moved and each figure that did. A `says` the
   change moves is worked out again by hand, from the changed rule.

## The Feel

- **Four pinned records hold the numbers the game plays by:**
  `PINNED_TIMING` (`src/rules/timing.ts`), the clock's, in whole
  milliseconds; `PINNED_FEEL` (`src/view/timeline/feel.ts`), how the
  fuzzballs and the board move; `PINNED_LIFE_FEEL`
  (`src/view/life/life_feel.ts`), how the fuzzballs look about, worry, doze
  and blink; and `TOUCH_FEEL` (`src/view/input/touch.ts`), how a finger on
  the board is read. The spec beside each holds every key and value.
- **The debug menu tunes them as the game plays,** at `?debug`. Copy the
  numbers copies the lines of each record's file that the numbers tuned
  would replace, so the owner's choice goes back into its file and its
  pin together.
- **A new number joins its record and its pin,** and takes a name in
  `SLIDER_NAMES` (`src/view/debug/slider_names.ts`), which the type asks
  for. One that counts whole things, or is a share of a whole, joins
  `COUNT_ENDINGS`, `COUNTED` or `SHARES` (`src/view/debug/tuning_menu.ts`),
  for its slider to step as it should.
- **The life's specs play a feel of their own,** `SPEC_LIFE`, and blinks of
  their own timing, `UNBLINKING`, `BLINKING` or `SELDOM_BLINKING`
  (`src/view/life/testing/spec_life.ts`), so only `PINNED_LIFE_FEEL`'s own
  spec and the storyboards' hold its numbers.

## The Scene, the View and the Shell

- **The scene's specs run it headless for a shell that plays the game for
  real:** `SceneShell` (`src/testing/scene_shell.ts`) moves a play on by
  the scene's ticks, as the game service does, and keeps what the scene
  tells it, and `startBoard()` runs the scene for it, on a canvas 400
  pixels square, and draws its first frame.
- **The art's specs draw in `SPEC_PALETTE`,** whose roles each take a color
  no other does, at `SPEC_SCALE` or the smallest square, `SMALLEST_SCALE`
  (`src/view/art/testing/art_frames.ts`).
- **A timeline's spec starts on one of the design's boards:** `droppedOn()`
  or `pressedOn()` (`src/view/timeline/testing/moments.ts`) gives the
  record, `timelineFor()` its timeline, and `fuzzballAt()` one fuzzball of
  it at a time.
- **The shell's specs play whole games through the game service:**
  `playScripted()` (`src/app/play/testing/scripted.ts`) hands it a script's
  commands, such as `goldenScript()`'s, as the board's frames would, and
  keeps each frame's events and what the announcer said.
  `@fz/core/testing`'s `dealing()` deals a golden game's seed. `paintArt()`
  (`src/testing/art_roles.ts`) gives jsdom's page the art's colors, for the
  clumps' pictures.

## The Scripts

- **A script loads the game's code only through `SCREENSHOT_API`**
  (`src/testing/screenshot_api.ts`), through Vite.
  `src/testing/script_api.ts` types it for the scripts and imports
  nothing, so a name changed in the rules fails to compile there.
- **The layout check and the screenshots take up a game kept as the game
  keeps one:** `keptRun()` (`src/testing/kept_run.ts`) of one of the
  design's boards, stored by `tools/stored_game.mjs`.
- **`tools/build-sounds.spec.ts` holds each sound** to its pinned measures
  in `tools/sounds/measures.json`, and the sprite in `src/scene/sounds/` to
  the recipes: change a recipe, then run `yarn build:sounds`, never edit
  the sprite.

## The Mutation Pass

A change to the rules ends with a mutation pass, as the
[`brick-wall-testing`](../../../../../lib/brick-wall/.agents/skills/brick-wall-testing/SKILL.md)
skill's "The Mutation Pass" says: from `frontend/`,
`yarn mutants games/fuzz-dump <list>`, the list a file kept outside the
repository. The golden games and the long games say only that a game
moved, so a mutant only they kill still wants a small spec that names what
broke.
