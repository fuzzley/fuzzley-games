# Fuzz Dump: the implementation plan

**Built** on 2026-12-13 and 14, and live on the site since G1, marked "In
development" until 12-15. **Archived** with the design on 2026-12-16, at your
word, once the game's mentions of them were mended, as "Left for later" says.
[As built](#as-built-2026-12-14), below, says what each phase landed, where the
build departed from this file, the budgets as measured, and what is left for
you.

Written 2026-12-13, as a companion to [`design.md`](design.md). The design says
what the game is: the tray, the 9 clumps, the waiting crowd, the pile that
watches, static and the shake, the numbers, the look, the sounds and the words.
This file says how to build it:

- the rules you set, for this game and for this plan, and where each is kept
  (Your rules);
- the plan's own calls, which fill what the design leaves open or meet the
  house's code where the design couldn't see it (§2);
- what the game takes from the house's libraries as they are, and the five
  pieces another game already holds that move into a library first (§3);
- the game's architecture and the contracts its parts share (§4);
- three phases, each ending merged into `main` and pushed, and the packages of
  work in each, with what each owns and when it is done (§5);
- how the packages run side by side, how each gate is merged and pushed, and how
  the build stops and starts again (§6, §7);
- the practices each layer keeps (§8), the checks and budgets (§9), the risks
  (§10), and the finish (§11).

Where this file and the design disagree, this file is the newer, and §2 says why
at each point. The build runs by the `multi-agent-build` skill, every commit is
reviewed by the `commit-review-process` skill, and each gate reaches `main` by
the `merge-to-main` skill.

Paths are relative to `frontend/` unless they start with `docs/`, `.agents/` or
`.github/`. The game's own paths are relative to `frontend/games/fuzz-dump/`
where a section says so.

**What it was written from:**

- `design.md`, read whole, and the sketch's code: `sketch/engine.mjs` (the
  rules), `sketch/bots.mjs` and `sketch/report.mjs` (the players and the
  figures), `mocks/page/play.mjs` (the clock: falling, settling, the busy pile,
  held keys, touch), `mocks/page/view.mjs` and `mocks/page/feel.mjs` (the motion
  and its numbers), `mocks/scenes.mjs` (13 boards), `art/fuzz.mjs` and
  `art/sight.md`, and `sound/synth.mjs`, `sound/sounds.mjs` and
  `sound/make-sounds.mjs`. The design was written without reading the house's
  code, at your word. This plan is a separate ask, to share what the house
  already has, so it reads the house's code throughout. It reads no other game's
  code outside the house.
- The house's libraries, through the `fuzzley-ui` and `phaser-core` skills and
  their code where a call hangs on it: `@fz/core` (`random`, `clock`,
  `event_log`, `field_play`, `keys`, `keyframes`, `motion`, `note_ladder`),
  `@fz/phaser` (`fuzzball`, `shapes`, `scene`, `sound`, `color`, `layout`),
  `@fz/style/fuzzball` and `themes`, `@fz/game-ui`, `@fz/ui`, and `@fz/dev`
  (`eslint`'s `phaserGameLayers()` and its exact arithmetic, `synth`, `sounds`,
  `layout`, `screenshots`).
- Fuzz Flux as built (the closest game: six kinds of fuzzball on a grid, drawn
  with Phaser), Snake (the copy a Phaser game starts from), House of Loom, Brick
  Breaker, Asteroid Breaker and `@fz/brick-wall` where they hold something Fuzz
  Dump needs, the site's catalog, and `.github/workflows/verify.yml`.
- The skills that run a build: `multi-agent-build`, `commit-review-process`,
  `merge-to-main`, `player-text`, `web-game-accessibility`, `angular-developer`,
  `angular-testing`, `phaser-core`, `phaser-canvas-performance` and
  `github-actions-ci-cd`.
- The week, read with `/measure limits` on 2026-12-13: 22% used, resetting Wed
  Dec 16, 02:00 UTC. The ledger's last two game builds: Fuzz Flux's game, $5.79
  and 0.205% of a week a commit; House of Loom, $5.46 and 0.193%.

## As built (2026-12-14)

Built on 2026-12-13 and 14 by the `multi-agent-build` skill, in the three phases
of §5, each ending merged into `main` and pushed as §6.8 has it. Every commit
was reviewed as `commit-review-process` says, each finding taken or left with
its reason in the commit's message. All three phases are on `main`, and the game
has been live at https://fuzzley.games since G1. It was marked "In development"
until 12-15, when you took the mark off. The packages came to 31 against §5's
30, as R3 joined Phase 2 during the build (below). A 32nd, SL, drew the score
and chain lines after G2, on 12-15. On 12-16, at your word, this folder moved
from `docs/fuzz-dump/` to `docs/archive/fuzz-dump/`, as the last item of "Left
for later" says.

Each package's commits are counted on its integration branch, from its landing
back to the one before it. The figures below are from the commits' bodies, each
named by its commit. A Phase 3 commit is named by its package instead, since a
rebase before G2 could have given it a new name. A figure no body has is from a
package's report to the orchestrator, and says so.

| Gate | Pushed                         | Commits                       | The packages, as they landed, with their commits                                                                                                    |
| ---- | ------------------------------ | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| G0   | 12-14 04:11 UTC, 3b425db98     | 26, against §5.1's 23 or so   | LG 4, LS 3, LD 3, LM 5, LK 4 and Q0 7                                                                                                               |
| G1   | 12-14 14:12 UTC, 8e04c5554     | 151, against §5.2's 168 or so | K1 6, K2 6, V4 8, N1 6, U1 6, A1 9, R1 11, U3 5, V1 6, V3 7, R2 10, V2 11, B1 6, U4 7, U2 8, S1 10, U4's second round 2, R3 5, S2 6, T1 10 and Za 6 |
| G2   | 12-14 18:26 UTC, e837ab5ba     | 39, against §5.3's 22 or so   | F1 8, F3's first part 4, F2 12, F3's `simplify` pass 6, F4 3 and Zb 6                                                                               |
| SL   | 12-15, the push this row is in | 6, after §5's phases          | SL 6, at your word                                                                                                                                  |

K1 landed on `fuzz-dump` before G0, and was rebased onto `main` once G0 was in.
Phase 1's five lifts ran side by side, K1 taking the first slot that freed.
After K2 five ran at once, as §6.2 has it: R1, A1, U1, N1 and V4, then V2, R2,
V1 and V3 beside U3, B1 taking the next slot that freed. U4's second round wired
the bug report's game and Clear history once U2 had landed. T1 started beside S2
and took the pictures once S2 had landed. F1 and F2 ran side by side, and F3
wrote its docs beside F2's second round. F3's `simplify` pass waited for F2 to
land, and F4 began beside it.

### What each phase landed

**Phase 1, the lifts (G0).** Each moved a piece another game held into the
library of its kind, and that game took it from there, held as C21 says:

- **LG:** Fuzz Flux's squares, in `@fz/core/grid`; Fuzz Flux's rules keep 100%
  of lines and 99.89% of branches (09a8e2321).
- **LS:** `runSoundBuild()` in `@fz/dev/sounds`, which Fuzz Flux's and House of
  Loom's sound builds now call, their sprites the same bytes; and a sound's
  share of energy under and over a frequency, `energyShares()` in
  `@fz/dev/synth`. Fuzz Flux's `shaped()` stays its own, as it isn't the
  design's envelope (LS's report).
- **LD:** a debug menu's words for a tuned number, in `@fz/core/tuning`. Fuzz
  Flux and House of Loom take them whole, and Rickashay takes `roundedTo()`.
  Asteroid Breaker and Brick Fuzz Pop keep their own, since taking them grew
  their main chunks.
- **LM:** `isMidBlink()` in `@fz/core/motion`; `CameraShake` in
  `@fz/phaser/scene`, which Fuzz Flux's board and `@fz/brick-wall`'s field shake
  by; and `SHARED_EASE`, `linear` and `out`, in a new `@fz/core/easing`.
- **LK:** the six kinds, their square, their coat, their inks by place and the
  tuft of fluff, in `@fz/phaser/fuzzball`, which takes the random source and the
  inks as arguments. Fuzz Flux's atlas bakes from the same inputs, byte for
  byte, in 4 palettes at 3 scales (LK's report). The tuft's frames stay Fuzz
  Flux's.
- **Q0:** the phase's review found 5 things. Q0 fixed 3: `roundedTo()` refuses a
  step that is no power of ten, a very quiet sound's shares are read by its true
  total, and House of Loom's mid band is measured directly. A doc answers the
  fourth, which was wrong, and the fifth, pieces with one user until Fuzz Dump,
  is the plan's design. Q0 also read the centroid from `energyShares()` and
  corrected this file where the lifts proved it wrong.

**Phase 2, the game (G1).** All of §5.2, and R3:

- **The rules (R1, R2):** the sketch's rules, ported and held to its 40 golden
  games record for record (117,316 bytes of fixtures, a046b7d5a), to the
  design's 13 boards and to the beats' five figures; the clock on 1 ms steps,
  the busy pile with Drop and Shake kept for it, Relaxed, the saved and reported
  games and the words said for each event. A mutation pass over each left no
  mutant without a spec or a reason (below).
- **The players and the long games (B1):** the sketch's four players, held to
  its figures in all 80 games (c4a8f026c); 1,024 long games watching what C18
  and C19 promise (fa40e6e0c); and a benchmark, where a rest takes a median of
  6 µs and 182 µs at the 99th percentile (288447897).
- **The look (A1, V1, V2, V3):** the house's kinds at the game's size, every
  face and worry, the tray, bolts, sparks and tufts, in all four palettes; the
  layout and the frame, C19's third point held over the 13 boards, every golden
  step and 400 random states (V1's report); the timelines, held to the design's
  storyboards; and the pile's life, held to the faces those storyboards show.
- **Input and sound (V4, N1):** the keys, the swipe, column taps and the
  buttons; the 29 sounds ported onto the house's synth, their measures pinned,
  the sprite in Ogg and AAC, and a sound lab that plays the design's 4 reels.
- **The scene (S1, S2):** one atlas, painters from pools, each rest's and
  shake's moment, the keys and touch, the sounds from the sprite, the life
  drawn, and a whole game played on its keys in a headless spec.
- **The shell (U1 to U4):** the bar, the board and its cards, the count of 3, 2,
  1, the line under the board, the result card, Pocket, Shake, the touch
  buttons, Waiting, Settings, How to play, Clear history, the bug report and the
  debug menu at `?debug`.
- **R3:** the timing the debug menu tunes reaches the play and the motion
  (below).
- **T1:** the layout check in each way to play by touch, the scripts' APIs, the
  pictures, each layer's coverage floor raised, and the README.
- **Za:** the phase's review found 5 things, and Za fixed them all: a reported
  game kept out of the records, a pocket's end nodding off, the clump's motions
  started at their event's step, the board's description naming Turn back's
  keys and Shift, and one list of the touch ways. Za's `simplify` pass kept each
  list and helper in one place, and it mended this file and the design where the
  build had made them false.

**Phase 3, finishing (G2).**

- **F1:** every word checked by the `player-text` skill, and the game played
  with keys alone, by Tap a column and by Buttons, its announcements read back.
  It moved the words said into `describe.ts`, with "Game over" in one place; it
  dims Turn, Turn back and Drop during the count; it hands a reported game the
  Relaxed its report had; it refreshes the shell only for what it shows; and it
  holds Shake's meter edge and Waiting's fuzzballs at 3:1, and gave Pocket's
  clump its slot (below).
- **F2:** each bolt starts inside the left rail; the rails' static is dimmed
  until the meter is full; a wider shake carries on from where the board was;
  the storyboards picture the cut-loose square mid-fall; the clump breathes
  while it settles; and a steady frame makes far less garbage, the clock's step
  nothing.
- **F3:** the `fuzz-dump-testing` skill, the game's `AGENTS.md` and `CLAUDE.md`,
  the game named in `phaser-core` and `player-text`, and the README's list of
  the pieces a library may take later and of the three timelines. Its `simplify`
  pass put two things in their layers: whether a moment is over is the view's
  `isMomentOver()`, and which events change a saved game is the rules'
  `isSavePoint()`. Every reckoning now takes its timing, with no pinned default,
  and a rest's, a shake's and an end's event always carry theirs. `ResumeCount`
  holds the count back into play as a signal. The layout carries the tray's
  look, by which the painter places the rails and the rim. What the view kept
  but nothing ever set is gone. The shell and the view share `clumpSpanOf()`,
  the golden games take `PLAYER_NAMES`, and lint holds the players as it holds
  the rules, so their games and figures come out the same wherever they are
  played.
- **F4:** the catalog's pictures retaken, the line under the design's title,
  and this section.
- **Zb:** the phase's review found 4 things. Zb fixed 3: the clump a pocket
  ended the game on nods off by the end's own timing, as the end's motion and
  the card do, tuned or not; the shell shows Relaxed turned on at once, though
  no event tells of it, so the best a game counts toward is the relaxed one from
  then (`changedWithoutEvent()`); and the game's `AGENTS.md` names its testing
  skill without listing what it holds. The fourth, a step between the settle the
  scene is shown and the one the field counts, isn't there: read at a step,
  `isSettling()` says whether the step from there counts the settle. The life
  now starts with no timing, rather than the pinned one, so in a game taken up
  over, as a reported game is loaded, the clump the game ended on dozes at once
  with the tray. Zb's `simplify` pass gave the tray one list of each place's
  neighbors, `neighborsAt()`, which the falls and the doze read, and kept the
  count's number, the board's frame and the landing's shape once each.

**After G2, the lines (SL, 6 commits).** At your word of 12-15, SL drew the
score and chain lines, which the game timed but didn't draw: each clear's points
("+1,200") and, over a chain's later waves, its mark ("×2"). They are written
as pooled `Text`, bold at 0.62 of a square, in the page's font, in the page's
text and outlined in the board's ground. The text keeps 4.5:1 or more against
the board in all four palettes. The words and the look's numbers are the view's
(`src/view/art/score_lines.ts`), and `ScoreLinePainter` writes them in the
`lines` layer, in front of static. S1's stand-in is gone, and
`src/testing/stand_ins.spec.ts` lists G1 and G2 as passed, so its spec that
none is left now runs. The catalog's preview and thumb were retaken, as both
now show the drop's "+2,000". At the code review's word, SL lifted what the
painter wrote as Brick Breaker's streak painter does into `@fz/phaser`: the
font family the page gives the canvas (`fontFamilyOf()`, in `measure`, where
the library reads a computed style), the texts written again once the page
has loaded the face (`whenFaceLoads()`, in `scene`), and a stand-in for the
page's font loading in specs (`holdFaceLoads()`, in `testing`), which Brick
Breaker's streak painter's spec takes in place of its own. Brick Breaker's
specs pass as they did, their assertions unchanged.

### Where the build departed from this file, and why

- **R3 was added.** U4 had the debug menu tune `PINNED_TIMING`, but the rules'
  beats and the view's timelines read it as a constant, so nothing could take a
  tuned one, and C9's promise, that a beat tuned at `?debug` moves the busy pile
  and the motion together, couldn't hold. R3, added once U4's report showed it,
  has the play carry a `Timing` (`startPlay(seed, timing)`, and `play.tune()`
  from the next step), and each rest's or shake's event carry the timing its
  beats were reckoned by, which the moments and the life read (5120d7dac). F3's
  `simplify` pass made that field required, as the rules had always written
  it, and took the pinned default out of every reckoning, so a caller that
  forgets the timing in play no longer reads the pinned one without a word.
- **The square's floor is set by shape** (T1). A board 16 squares tall, with the
  bar and the controls, can't keep §9's 26 px on the smaller shapes. So
  `check:layout` holds each shape to the largest whole floor its pages keep, as
  Brick Breaker's does: 26 px roomy and on a phone upright, 21 on a phone on its
  side, 16 on a small phone on its side, and for Swipe, Tap a column and
  Buttons, 18, 14 and 14 on a small phone upright and 14, 10 and 10 on the
  smallest (f45dfd068).
- **`FILL` is 0.985** (A1), where C3 first said 0.96: the largest one scale at
  which no kind with its fur on end spans more than its square, red the tallest.
  The house's kinds stand further out on end than the design's, so blue at rest
  spans 0.77 of its square where the design's spans 0.87 (ebfc39bf1). The
  design's fuller look would take a scale of 1.111, and the fur on end would
  spill up to an eighth of a square as rows clear (A1's report). It's yours to
  choose, in the list below.
- **The ready times are rounded up to 10 ms** (R1). The beats give 90, 785, 875,
  1,464 and 1,558 ms, where the design gives 90, 790, 880, 1,470 and 1,560: the
  design's figures are the sketch page's measures, rounded. The specs hold the
  beats to the sketch's arithmetic exactly, and, rounded up to 10 ms, to the
  design's figures. `PINNED_TIMING` rounds nothing (96abc7978).
- **`PINNED_LIFE_FEEL` stays apart from `PINNED_FEEL`.** V3 built the life
  beside V2's motion, so it kept its numbers in a record of its own,
  `life_feel.ts`, to be joined to `PINNED_FEEL` once both had landed. The two
  stayed apart: the scene hands the life its own record, and the debug menu
  tunes it as a group of its own, as C9 now says.
- **No `report_api.ts`, and no CI part of the game's own** (T1, F3). No script
  of the game reports anything, so T1 wrote no API for one. With the game in it,
  CI's test part "the rest" took 267 s, against 214 s for Asteroid Breaker's and
  Brick Breaker's part. But "the rest" is bound by House of Loom's 266 s, and
  the game's own suite takes 73 s beside it, so a part of its own would save
  about a second (T1's report). F3 added none.
- **The cards take the room around the board** (T1). With Tap a column or
  Buttons on the smallest phone, the board is about 100 CSS px wide, and the
  Start card, held to the board's width, stood 252 px tall and ran off it. A
  card now takes the room around the board, as Brick Breaker's do, its middle
  over the board's (058762d53).
- **Pocket's clump has a slot of its own** (F1), a change to the design's look,
  for contrast. On the quiet button lit by a hover, green kept 2.65:1 in Soft
  pastel, and every kind kept under 3:1 there. The slot is edged and filled as
  Shake's meter's track is, and its fuzzballs keep 4.37:1 or more on it, its
  edge 3.5:1 or more on the button.
- **A reported game is kept out of the records** (Za). A game loaded from a bug
  report and played to its end went into the best and the games played. It is
  now marked as a report's, saved with `reported: true`, read back as optional,
  and its end records nothing (5c0d3e884).
- **The pocket's end nods off** (Za). Where the clump out of the pocket has no
  room, the game ends with no rest, so no moment played the end, and the pile
  fell asleep in one frame. `over` now carries its step, whether a rest ended
  the game, and its timing, and such an end has a moment of its own
  (0e9a85e5d).
- **The breath** (F2). A settling clump breathes 3%, but nothing the scene was
  shown said whether the clump's settle was counting down. `ShownGame` gains
  `settling`, which only the play's clock knows (`gameShown()`, and
  `changedWithoutEvent()` as Zb named it), and the shell shows the scene that
  game.
- **The score and chain lines were built after G2,** at your word of 12-15, by
  SL (above, after Phase 3's landings). S1 was to draw a clear's points and a
  chain's mark as text in the page's font, but its edit to add their look to
  `src/view/` and a text color to the art's palette was refused by the session's
  permission check, as its brief didn't cover those files. S1's stand-in stayed
  until SL replaced it.
- **The rules refuse a move once the game is over** (R1). The sketch's rules let
  a clump left in play at the end move, turn and come to rest below the sky,
  which only its page prevented. A fault in the sketch, settled in the port as
  §2.4's are (a046b7d5a).
- **The contracts, as K2 read §4.** A `LoggedEvent` holds each `PlayEvent` as a
  field, since the log writes its records over in place, where §4.3 makes the
  two one type (f544da7c0). `layoutOf()` takes the viewport alone, which holds
  the insets (6777c1571).
- **A swipe counts a column for each square the finger travels**, on from each
  edge and back from the furthest point since the last move, so a fast sweep
  gives every column and turning back takes a whole square (V4, 8793db33c). Za
  mended the design's Swipe line to say so.
- **Two of the design's storyboards were retimed** (F2). Cut-loose and a-chain
  caught their third picture at 430 and 460 ms, before the square they cut
  loose starts to fall at 480. It is now at 580 ms, mid-fall, in the design's
  `mocks/scenes.mjs`, and the two storyboards were made again.
- **Waiting takes 3 rows in the column beside the board** on a phone on its
  side, where C11 says 1 or 2, so the crowd keeps the design's 12 px. On the
  smallest phone on its side, 568 by 320, its fuzzballs are 7.9 px (U3,
  5b68eb697).
- **The game names this folder.** C1 kept the arrow one way, so that archiving
  the folder would move nothing, and nothing in `frontend/` reads it. But the
  game's comments cite this file's calls by their C-numbers, some of its specs
  name the design's files, and its `fuzz-dump-testing` skill tells an agent to
  run `golden.mjs` here (F3's report). §11's line on archiving is mended to say
  so, and "Left for later" lists what to mend first.

**Choices the packages made where this file left a point open:**

- The touch buttons show by the setting alone, on a touch screen or not (U3,
  163a2e64c).
- A crowd too wide for 2 rows at 12 px shrinks its fuzzballs below the design's
  size, rather than spill out of the bar (U3, f0998ceaa).
- The rails' empty part is thinner than their static, since no color keeps 3:1
  against both the board and the static (A1, 272e7e4db).
- The busy pile ends 1 ms later than `play.mjs`'s; Relaxed turned off goes on
  with the timers where they stood; a pocket that ends the game ends it at once;
  a shake logs the level and the rim as a rest does; and a tap on a column
  slides the clump until that column is under its middle, the left of the two
  for an even width (R2's report).
- A key held through a pause is pressed again to move (S1's report).

### The budgets, as measured

| What (§9)                         | Bound                                                                                                            | As measured                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The rules against the sketch      | Every record of every golden game                                                                                | All 40 games, record for record (a046b7d5a)                                                                                                                                                                                                                                                                                                                                                                                |
| The players against the sketch    | Every figure of every seed                                                                                       | All 80 games (c4a8f026c)                                                                                                                                                                                                                                                                                                                                                                                                   |
| The design's ready times          | 90, 790, 880, 1,470 and 1,560 ms, each rounded up to 10 ms                                                       | 90, 785, 875, 1,464 and 1,558 ms, each the design's figure once rounded up (96abc7978)                                                                                                                                                                                                                                                                                                                                     |
| The six things kept out           | Never eased                                                                                                      | C19's specs in each layer, and 1,024 long games (fa40e6e0c)                                                                                                                                                                                                                                                                                                                                                                |
| The kept-out words                | None found                                                                                                       | None, by `check-words.mjs` over the workspace and every landing's commit messages, and by hand over `docs/fuzz-dump/` at G0, G1 and G2 (the orchestrator's searches) and over F4's text                                                                                                                                                                                                                                    |
| Colors                            | 3:1 in all four palettes                                                                                         | Every pair `contrast.spec.ts` lists, the least Waiting's green on its card in Soft pastel, 3.58:1 (F1); the lanes kept 1.07:1 off the board on purpose, as the design's are (272e7e4db)                                                                                                                                                                                                                                    |
| Sounds                            | Pinned measures; under 3% of energy below 200 Hz and 0.1% above 6 kHz                                            | Every sound to its pins; the most below 200 Hz the shake's 2.2%, above 6 kHz the drop's 0.06%; every length, peak and centroid the design's own, every level within 0.05 dB (cb18be91a)                                                                                                                                                                                                                                    |
| Coverage                          | Rules and view 100% of lines and functions, branches 99.5% and 97%; scene and shell a little under their figures | Statements, branches, functions and lines: rules 100 across; view 99.90, 97.01, 100 and 99.89, its lines 0.11 under the bound; scene 99.43, 96.43, 100 and 99.38; shell 99.40, 96.98, 99.43 and 99.49 (4f47683b2, at T1)                                                                                                                                                                                                   |
| Mutants on the rules              | None survive without a spec or a reason                                                                          | R1: 87, of which 81 died, 4 more to new specs, and 2 that no spec can tell from the code (9363f5418). R2: 119, of which 104 died, and the other 15 to new specs, with dead code, or named (7034daf19)                                                                                                                                                                                                                      |
| The main chunk                    | No more than 135 kB gzipped                                                                                      | 119.90 kB (F2's report)                                                                                                                                                                                                                                                                                                                                                                                                    |
| The scene's and the view's chunks | No more than 25 kB and 15 kB gzipped                                                                             | 20.44 kB, the view 9.4 kB of it (F2's report)                                                                                                                                                                                                                                                                                                                                                                              |
| Other games' chunks after a lift  | Within 1%                                                                                                        | Main chunks the same to the byte where LD's words were taken, and the debug menus' chunks 0.29% to 0.92% larger (b2df1d088, 207e2fe39, 2d544ef5b), 1.8% to 1.95% gzipped (LD's report); Fuzz Flux's brick chunk 1.53% and House of Loom's moment chunk 1.25% larger, 374 and 13 bytes (LM's report); Rickashay's debug menu 1.40% gzipped (Q0's report). Kept, as you accept about 2% where the fix would contort the code |
| The atlas                         | No side over 2,048 px at the largest scale                                                                       | 850 by 476 at the largest square, 99 device px (c97c784b7)                                                                                                                                                                                                                                                                                                                                                                 |
| The sprite                        | No more than 250 kB in each format                                                                               | 112 KB Ogg, 172 KB M4A (dfe8e564a)                                                                                                                                                                                                                                                                                                                                                                                         |
| A frame                           | Update and draw under 4 ms in a full-board chain and a full shake; no garbage in a steady frame                  | Met once warm: a chain or a shake played again takes 2.4 to 3.2 ms. Over on first use: the first of its kind after one earlier clear 4.1 to 4.6 ms, and a page's first chain or shake 7.4 to 9.4 ms, first use and the JIT (F2's report). A steady frame makes nothing on the clock's step; what it still makes is numbers the engine boxes, and the game shown at each event (F2)                                         |
| The layout                        | Every shape; squares at least its floor, 26 px down to 10; Pocket and Shake at least 56 px tall                  | Passes at every shape and turn, in each way to play by touch, floors set by shape as above (f45dfd068, 058762d53)                                                                                                                                                                                                                                                                                                          |
| The long games                    | Under two minutes on the devbox                                                                                  | The `sim` project's 132 tests in 27 s (F3's report); 29 s at F2 (F2's report), and 35 s at B1 (fa40e6e0c)                                                                                                                                                                                                                                                                                                                  |

**What the `measure` run cost:** $819 at list prices (`/measure stop`), an
estimated 31% of a week, over 20 hours from 12-13 22:42 to 12-14 18:42 UTC,
against §1's estimate of $1,200 to $1,280 and 42% to 46% of a week, or $1,200 to
$1,900 and 42% to 68% with the last plans' overrun. Its 217 commits, this plan's
own among them, came to $3.77 each, against $5.46 and $5.79 for the last two
builds, and 50,417 lines of source and specs to $1.62 a hundred. The workers
took $560 of it, the 245 reviews $159, the median one $0.47, and the
orchestrator and its helpers $99. The weekly limit read 30 points higher at the
stop than at the start.

### Left for later

- **Pieces the packages named for a library, not lifted:** House of Loom's
  tremolo into `@fz/dev/synth`, and the key ladder Fuzz Flux and Rickashay copy,
  as the game's `KEY_CENTS` does, into `@fz/core` (N1, F3); the cue cursor, and
  a gain beside `FrameSounds`, into `@fz/core` (S2, 868e4aecd); the
  fur-then-disc body, and a spark's core as Asteroid Breaker's `sparkCore()`
  mixes it, into `@fz/phaser/fuzzball` (A1, ebfc39bf1); the bug report's words
  for a setting on or off, `onOrOff()`, into `@fz/game-ui` (U4); a card's room
  in `@fz/dev/layout`'s check (T1, 058762d53); `namedLayoutProblems()` moved
  from `@fz/dev/wall-layout` to `@fz/dev/layout`, so that the copies of it
  called `namedFor()` in this game's, Fuzz Flux's and House of Loom's layout
  checks can go (F3); and Fuzz Flux's `isWithinEdges()`, which repeats
  `isOnGrid()` (LG). The game's own candidates are in its README (§3.4).
- **What a steady frame still makes:** small numbers the browser must clean up
  later, from the library's helpers that time each fuzzball's blinks. A blink
  state in `@fz/core/motion`, kept by the game, could stop it, but it must give
  the same answers to the bit, for Fuzz Flux's certificates and this game's
  storyboards. Without copying the library's private parts, the game alone
  could save about half (F3's report).
- **What F3's `simplify` pass left, and why** (F3's report):
  - `Beats.tumble`, a shake's timing kept beside its waves, which a spec of
    the view checks the fuzzballs' landings against; without it, that spec
    would copy the rules' sum.
  - The key and button readers each start their own record of the arrows held
    when none is handed in. Requiring one would change 30 spec calls for a
    harmless default.
  - `moodsOf()` where it is, as the life's documented way in.
  - A view of the board, the clump's look in the frame, the bolts' geometry
    and the cue cursor, as too large for the pass.
  - Caches of the moments' samples, of the tufts and of the moods, and the tray
    the scene is shown kept and used again rather than made anew. Each would
    save work only on a moment's or an event's frame, not on a steady one.
  - Several smaller tidy-ups, each more churn or risk than it gains: one way
    in for the swipe and the column taps (about 54 spec calls for 3 branches);
    a rest's, a shake's and an end's event without the step the log already
    gives it (about 40 events written out in specs); the layout check taking
    the game's constants from the game, not copies a spec holds equal; one
    helper in place of 3 loops that hand each command on; one list of which
    tuned numbers make which of the debug menu's tables, rather than two kept
    in step by hand; and the timing the shell keeps for the end's nod off
    (`endTiming`) kept elsewhere.
- **What Zb's `simplify` pass left, and why:**
  - Which timing the end nods off by, which the shell keeps as F3 left it
    (`endTiming`, above), and which the life now decides too, rather than
    once, in the rules' `over` event. That changes the event and the field,
    and a change to the rules ends with a mutation pass.
  - The shell's list of the events it shows, and its own check for Relaxed,
    rather than a signal that compares only what the shell shows: a rework of
    F1's refresh, too large for the pass.
  - `shownGame()`'s `settling`, false unless given: requiring it would change
    about 54 spec calls for its one live caller, which gives it.
  - The landing tell's bob, kept in the moods, so the frame is worked out anew
    on each frame a clump hangs over the pile. Drawing it as the clump's own
    motions are reaches the moods, the frame, the painter and the storyboards.
  - The scene drawing each frame, and the rails' static set each frame, though
    nothing moved: skipping them risks a stale board after the art is baked
    again, to save a few thousand cheap calls on a still frame.
  - Smaller tidy-ups, each more churn than it gains: when each fuzzball dozes,
    worked out once per event rather than each frame; the eyes kept by id
    rather than by place; pools for a moment's effects; one table for the
    swipe's moves; "Resumed." as a constant beside `GAME_OVER`; the clump's
    picture finding its shape's left and top beside `clumpSpanOf()`; and the
    frame's eyes kept in a list beside its draws.
- **A first clear's frame:** warming the sound pool's voices would save about
  0.4 ms of it, but a `prepare()` in `@fz/phaser/sound` would ride in every
  Phaser game's scene chunk, so F2 left it (F2's report).
- **Before this folder was archived,** what in the game named it was mended,
  since nothing live may cite or run an archived plan, and on 12-16, at your
  word, the folder moved to `docs/archive/fuzz-dump/`. The game's comments,
  specs, `fuzz-dump-testing` skill and `AGENTS.md` no longer cite this file's
  C-numbers or name the design's own files or folder: a comment says in its own
  words what the code keeps, or "the design's sketch" or "the design's mocks"
  where it says where a number or a fixture came from. The golden games, the
  players' figures and the design's boards are the game's own pinned fixtures.
  The skill traces a failing one with the game's own tools, among them a new
  `goldenTextsOf()` in `src/testing/golden.ts`, and the sketch is never run
  again, as C1 says: a rule changed from now on changes its fixtures by hand, in
  the same commit. To check the move, `sketch/golden.mjs` was run once from its
  new place before the move landed, and wrote the game's golden games and
  figures byte for byte as they were; the art, sound and mock scripts, which
  redraw images, were not run. This file's own text keeps the paths it was
  written with.

### For you

- **Play it on your phone.** Watch for the landing tell: the fuzzballs under the
  clump look up, stand a little taller and bob, and smile if the clump would fit
  with no gap. Try each way to play by touch in Settings: Swipe, Tap a column
  and Buttons. Try Flick to drop too. The touch numbers are first guesses. You
  can tune them at `?debug` while you play.
- **Listen to the 29 sounds.** You hear them as you play. The sound lab plays
  the design's 4 reels. To open it, run `yarn dev` in the game's folder and go
  to `/sound-lab/`. If you dislike a sound, say so, and it will be retuned.
- **Look over the calls in §2.3.** The address and the keys can't change now
  without losing what players have kept. The others can.
  - The address and the storage keys (C16).
  - The new Falling blocks tag, and the game in both rows (C17).
  - The house's six kinds, with worry drawn over their wide eyes (C3).
  - Static in the warning color, dark amber in the light palettes (C8).
  - Shake kept while the pile is busy (C4).
  - The question before Relaxed turns on (C14).
  - Gates that push without waiting for you (§6.8).
- **Choose how big a fuzzball looks.** Now a blue fuzzball at rest is about
  0.77 of its square across, where the design's is 0.87. Fur standing on end
  stays inside the square. If you want the design's size, fur on end will spill
  up to an eighth of a square when rows clear.
- **Say whether the touch buttons should grow to 44 px.** Every control on the
  site is meant to be at least 44 px each way (`--fz-tap-target`). If you play
  by Buttons on the smallest phone, 320 by 480, the touch buttons are 43 by 57
  px. On a phone 568 by 320 on its side, they are 31 by 56. Bigger buttons there
  would leave the board less room, and its squares are 10 px already (F1's
  report).
- **Look over the changes to the design's look, and the choices the packages
  made,** above. Pocket shows its clump in a slot of its own. The touch buttons
  show whenever Settings picks them, on a touch screen or not. If the crowd is
  too long for Waiting, its fuzzballs shrink. On a phone on its side, Waiting
  takes 3 rows beside the board, where the design has 1 or 2. On the smallest
  such phone, its fuzzballs are 7.9 px.
- **Read the catalog's line again.** "Fit falling clumps of fuzzballs into rows,
  and shake the pile flat." It gives two things to do and no catch. If you want
  one, the page's description and the README's opening change with it (K1).
- **Say whether the rule on the classic game's name should hold for every
  game.** Today only this game's `AGENTS.md` has it (F3's report).
- **Search the name.** The mark came off with no trademark search recorded for
  "Fuzz Dump", and "dump" has a rude slang sense (§10). The search is still
  yours to make.
- **Say when to archive.** Done: at your word, the design and this plan moved
  to `docs/archive/` on 12-16, the game's mentions of them mended first, as
  "Left for later" says.

## Your rules

### For the game, from the design (2026-12-13)

| You said                                                                                                                                         | What the build does                                                                                                                                                                                                                                                                                                                                                  | Where   |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| "do not copy any assets. This must all be original"                                                                                              | Every picture is drawn from numbers and every sound synthesized, as in the design. The fuzzballs are the house's own six kinds, which Fuzz Flux draws and the design describes by the same names (C3). Nothing is taken from any game outside the house. Reading the house's code is this ask's, not the design's                                                    | C3, C7  |
| The classic game's name appears in nothing generated                                                                                             | Not in code, identifiers, file names, words a player reads, docs, commit messages or briefs. A script in the game checks every file of the workspace and the build's commit messages, and every tracked file under `frontend/`, `.agents/` and `.github/` for the name's first 5 letters; every gate runs it, and `docs/fuzz-dump/` is searched by hand at each gate | C20, §9 |
| Games whose names are built on it are described, never named                                                                                     | The same script checks for the word's first 4 letters and its last 4, over the game's workspace and the build's commit messages, and `docs/fuzz-dump/` is searched by hand for them too                                                                                                                                                                              | C20     |
| Six things kept out: a 20 by 10 field, junk rows, a landing shadow, a next display, a color change at rest, squares filling the board at the end | Each is held by a spec in the layer that could break it, so no change can bring one back unseen                                                                                                                                                                                                                                                                      | C19, §9 |
| The 7 choices of 2026-12-13                                                                                                                      | All stand: cut-loose falls, the crowd, zigzags at level 3, a shake at 12, Relaxed as a switch, touch on swipe, and the name                                                                                                                                                                                                                                          | §2.1    |

### For this plan (2026-12-13)

| You asked                                                                                                                     | What the plan does                                                                                                                                                                                                                                                                                                                                 | Where      |
| ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| "Write a detailed implementation design for Fuzz Dump game"                                                                   | This file. Each package's section is written to be quoted whole in its worker's brief                                                                                                                                                                                                                                                              | §5         |
| "Parallelize work"                                                                                                            | Four workers at once, five where five are ready. A contracts package fixes the types every stream shares, so the rules, the art, the motion, the input, the sound and the shell are built side by side                                                                                                                                             | §5, §6.2   |
| "keep engineering and language/framework/library best practices in mind"                                                      | §8 sets out each layer's practices, from the house's rules, the libraries' skills and Phaser's and Angular's own. Every commit is reviewed, every gate has a health pass and a review of the whole phase, the rules are held by the sketch's own games and by mutants                                                                              | §6, §8, §9 |
| "If existing or new elements can be shared with existing libs or games, share them where reasonable via existing or new libs" | §3.2 lists what the game takes from the libraries. Phase 1 moves five pieces another game already holds, some in two to five copies, into the library that holds their kind, and has those games adopt them: the six kinds, the grid, the sound build, the debug menu's words, and blinks, board shakes and easings. No new library: §3.1 says why | §3         |
| "When done writing, merge to main then proceed to implement"                                                                  | This file reaches `main` once its review is answered. The build starts straight after, by §6, and each gate merges and pushes by `merge-to-main`, as the last three builds did. Say so if you'd rather a gate wait for you before its push                                                                                                         | §6.8       |

And the rules you gave for earlier builds, which hold here too: a build keeps
going through the weekly limit and, if the allowance runs out, pauses and
resumes after the reset; commits and pull requests carry no attribution lines;
heavy checks run one at a time on the devbox; a game goes live marked "In
development" until you take the mark off; and what you are to read from a phone
is published as a private page.

---

## 1. Summary

- **Three phases, each ending on `main`.**
  - **Phase 1, Lifts** (§3.3): about 30 commits in five packages, on
    `fuzz-dump-lift`. Each moves a piece that another game already holds into
    the library of its kind, and has that game take it from there. No game
    changes how it looks, sounds or plays: each lift is held to the same
    pictures, sprites and golden games as before. **G0** merges and pushes it
    alone.
  - **Phase 2, The game** (§5.2): the whole game, on `fuzz-dump`. The rules
    ported from the sketch, the clock, the art, the motion, the life of the
    pile, the sounds, keys and the three ways to touch, the shell, the settings,
    How to play, the bug report and the debug menu. **G1, Demo 1** puts it in
    the Originals and Arcade rows, marked "In development".
  - **Phase 3, Finishing** (§5.3): the words and access pass, speed and the
    bundle, health and the game's own rules for agents, the catalog's pictures
    and "As built". **G2** pushes the game as built.
- **The sketch is the oracle, and its oracle moves into the game** (C1).
  `createRandom` is the sketch's random source bit for bit, so a script beside
  the sketch plays the sketch's own games, with its own players, and writes
  every move and every record into the game's committed fixtures. The port must
  give the same record at every move. Nothing in `frontend/` reads `docs/`, so
  the folder can be archived later with nothing to move.
- **The clock is the rules'** (C4). The clump in play runs on 1 ms steps of
  `@fz/core/clock` in a `FieldPlay`, with the design's timings held as pinned
  numbers. How long the pile is busy after a clump comes to rest is worked out
  by the rules, from the record, by the same arithmetic the motion is built on,
  so the clump never falls before the pile is still. The beats give 90, 785,
  875, 1,464 and 1,558 ms, which the specs hold to the design's figures (90,
  790, 880, 1,470 and 1,560 ms), each rounded up to 10 ms.
- **A clear is a moment built in advance** (C5), as Fuzz Flux's moves are: a
  pure function turns a record into tracks for every fuzzball, effects and sound
  cues, keyed on `@fz/core/keyframes`, and the scene samples it. The pile's life
  (looks, blinks, dozing, worry, the landing tell) is a pure function of the
  game and the time. The feel is data, tuned at `?debug`.
- **The fuzzballs are the house's six kinds** (C3), lifted out of Fuzz Flux into
  `@fz/phaser/fuzzball` with their inks, baked into one atlas. The design's
  faces map onto the house's; worry, which has none, is the game's own, brows
  drawn over the house's wide eyes.
- **No two packages at work at once own one file** (§6.4). A contracts package
  (K2) fixes the shared types and stand-ins first, so the streams never wait on
  each other's drawings.
- **The longest chain** runs through the kinds, the rules, the motion and the
  scene: LK → Q0 → G0 → K2 → R1 → V2 → S1 → S2 → T1 → Za → G1, about 72 commits,
  with R2 two commits shorter than V2 beside it. Everything else runs beside it.
- **What it costs:** about 220 commits in 30 packages, the gate passes among
  them. At the last two builds' measured rates, $5.46 and $5.79 a commit, about
  $1,200 to $1,280, and 0.19% to 0.21% of a week a commit, 42% to 46% of a week.
  The last plans ran from on their estimate to half again over, so $1,200 to
  $1,900, 42% to 68% of a week. The week stands at 22% used and resets Wed Dec
  16, 02:00 UTC, so the build may cross the reset; it keeps going through the
  limit as you've asked, and §7.3 lets it stop and go on at any point.

```text
Phase 1, on fuzz-dump-lift
  LK, LG, LS, LD, LM, side by side ── Q0 ── G0 pushed

Phase 2, on fuzz-dump (K1 from the start, beside Phase 1)
  after G0 and K1           K2
  after K2                  R1, A1, U1, N1, V4
  after R1                  V2, R2, V1, V3, B1
  after R2                  U2
  after R2, V1, V2          S1
  after R2, V2, V3          R3, added during the build
  after S1, V3, V4, N1      S2
  after U1, A1              U3
  after U1, R2, V2, V4      U4
  after S2, U2, U3          T1
  after every package       Za ── G1, Demo 1, pushed

Phase 3, on fuzz-dump
  after G1                  F1, F2 ── F3 ── F4 ── Zb ── G2 pushed
```

---

## 2. Settled before code

### 2.1 What is yours already

- **The design's 17 decisions and your 7 choices stand.** This plan reopens none
  of them. Where the house's code meets a decision in another way, §2.2 says
  how, and keeps the decision.
- **The six things kept out stay out,** each held by a spec (C19).
- **No package waits on a question of yours,** and no gate waits on your
  feedback. §2.3 lists the calls you may want to overturn; none blocks the
  start, but the game's address and its storage keys can't change after G1
  without losing what players kept.

The commit that adds this file also adds a line under the design's title that
points here, so the design and the game never read as disagreeing.

### 2.2 The plan's calls

These fill what the design leaves open or meet the house's code where the design
couldn't see it. Each can be overturned without unpicking the rest.

**C1. The sketch is the oracle, and the oracle is committed in the game.** The
game's rules are a port of `sketch/engine.mjs`, held to it three ways:

- **Golden games.** R1 adds `docs/fuzz-dump/sketch/golden.mjs`, beside the
  sketch. It plays the sketch's own rules with the sketch's own players
  (`bots.mjs`, their dice included) on fixed seeds, and writes, for each game,
  every move the player made (the shape, its turn and column, each use of the
  pocket and each shake) and every record the rules handed back (what was
  placed, each wave's rows, what cleared and what fell, the score, the static,
  the level, the crowd) into `src/rules/golden/*.json` in the game. The game's
  spec replays the moves through the port and compares every record. Since
  `createRandom` is the sketch's source bit for bit (C2), the deals match
  without a seam.
- **The players' figures.** B1 ports the players to `src/testing/`, and
  `golden.mjs` also writes, for 20 seeds a player, the rows, clumps and shakes
  each game came to. The port's players must come to the same numbers, game for
  game. The figures in `sketch/results.md` are medians over hundreds of games
  and stay the design's; the fixtures are what the game is held to.
- **The boards by hand.** The 13 boards of `mocks/scenes.mjs` become pictures in
  the game's specs (`src/testing/board_picture.ts`, rows of digits as the sketch
  writes them), each with what the design says happens on it, written by hand,
  never taken from what the port does.

Nothing under `frontend/` reads `docs/`: the arrow goes one way, from the sketch
into committed fixtures, so archiving the folder later moves nothing (the
owner's rule of 2026-12-06). A rule the build changes on purpose, or a fault
found in the sketch, is changed in the sketch in the same commit, `golden.mjs`
run again, and the fixtures written again, with the change named in the commit's
body. A golden game that fails for any other reason is a fault in the port. Once
the folder is archived, the sketch is never run again: a rule changed after that
changes its fixtures by hand, in the same commit, as Fuzz Flux's are.

**C2. The random source.** The sketch's `seeded()` is `@fz/core/random`'s
`createRandom()`, number for number: a check over 1.1 million draws, seeds 0 and
negative among them, found no difference. The rules import it, since the rules'
fence refuses `Math.imul`. A game keeps its seed and how many numbers it has
drawn. A game taken up from a save draws again to that count, a few thousand
numbers at most, well under a millisecond, so no generator state is stored. A
new game's seed comes from `RunNumbers` with `GAME_RANDOM`, as in every game, so
a spec can fix it.

**C3. The house's six kinds, not a second drawing of them.** The design's six
kinds (blue and round, red and spiky, yellow with a top-knot, green and curly,
purple and fringed, pink with two tufts) are Fuzz Flux's six, by name and
outline: the design took the house's look from the prose of earlier designs.
`art/fuzz.mjs` draws them again, with filled bumps where Fuzz Flux strokes
strands and a few more or fewer of each. One creature should look one way across
the site, so LK lifts Fuzz Flux's kind art into `@fz/phaser/fuzzball` and the
game draws with it, at its own size. What the game keeps from the design's
drawing:

- A fuzzball fills 0.985 of its square with its fur, so a clump reads as one
  body. It is the bake's scale, not a new drawing.
- The eyes are the house's (`eyesCommands()`), centered on the body as Fuzz Flux
  centers them. The glint stays on the house's side.
- The design's moods are the house's faces: at rest `rest`, a blink `blink`,
  wide eyes `eep`, the smile `happy` (the eyes become ∩ arcs, as the design's
  are), dozing and nodding off `sleepy`. Worry has no house face, so the game
  draws it in `src/view/art/`: `eep`'s eyes under two short brows slanting up to
  the middle, as `art/fuzz.mjs` draws worry (its lines 375 to 383). It doesn't
  join `FUZZBALL_FACES`: Fuzz Flux and Asteroid Breaker bake eyes for every face
  there, so a new one would grow both atlases, for a face only this game uses.
- Fur on end is the kinds' own on-end coat, which Fuzz Flux already bakes.

If you would rather the game drew the design's own fuzzballs, A1 ports
`art/fuzz.mjs` into `src/view/art/` as paths instead, and LK is dropped; nothing
else changes.

**C4. The clock is the rules', on 1 ms steps.** The clump in play is a game in
time, as Brick Breaker's ball is, so it runs on the house's kit for that: a
`FieldPlay` (`@fz/core/field_play`) moves the field on by each frame's time, in
steps of 1 ms made by `@fz/core/clock`'s stepper, and an `EventLog`
(`@fz/core/event_log`) hands the scene and the shell what each step did. Every
timer the design and `play.mjs` give (the fall, Move down every 45 ms, the 500
ms settle and its 12 restarts, the 167 ms and 33 ms of a held key, the 90 ms
wait before a clump falls, the busy pile) counts whole steps, so a game replayed
from the same commands at the same steps ends the same on any frame rate. A
frame longer than 100 steps plays the rest more slowly rather than skipping.

- **The busy pile.** In `play.mjs` the page asks the view how long a clear will
  take. Here the rules work it out from the record, with `beatsOf()` in
  `src/rules/beats/`, ported from the arithmetic of `view.mjs`'s `lock()`,
  `clear()`, `fallAll()`, `shake()` and `nodOff()` and `feel.mjs`'s timings, and
  the view's timeline places each wave by the same beats. So the motion can't
  outlast the wait, and the design's five figures are the beats' specs: 90 ms to
  ready with no row, 790 with 1, 880 with 4, 1,470 for a chain of 2, 1,560 for a
  shake that clears 3.
- **While the pile is busy** the next clump is already in the sky. Moves, turns
  and the pocket work. Move down waits. Drop is kept and done once the pile is
  at rest, as the design says. **Shake is kept the same way,** where `play.mjs`
  ignored it: the design lets you shake "at any time a clump is in play", and a
  press that does nothing would read as a fault.
- **Relaxed,** as `play.mjs` has it: no fall and no settle. A clump comes to
  rest when you drop it, or press Move down when it can go no lower.
- **Two powers become tables,** since the rules keep to exact arithmetic
  (`phaserGameLayers({ exact: true })` refuses `Math.pow`): a row's fall time by
  level, 1,000, 840, 706, 593, 498, 418, 351, 295, 248, 208, 175, 147, 123, 104
  and 87 ms from level 1 to 15, and a group's fall time by rows fallen,
  `70 + 55 × rows^0.7` rounded, 125 ms for 1 and 215 for 4. A spec holds each
  table to its formula.

**C5. A clear is a moment built in advance.** When a clump comes to rest, or a
shake goes off, the view's `timelineOf()` turns the record and its beats into a
`Timeline`: a track for each fuzzball that moves, keyed on `@fz/core/keyframes`'
`Key`s, with its faces over time, the effects (the static's bolt along a row,
sparks, tufts, the board's shake, a score's line) and the sound cues, each at
its time. The scene samples it each frame. The clump in play is not a timeline:
its glide, its turn's spring and its squash are short motions of their own, from
the events. Fuzz Flux's and House of Loom's timelines are each their own game's;
this one is too, on the easings and blinks LM lifts (§3.5 says why the timelines
themselves aren't lifted).

**C6. The pile's life is a pure function.** `src/view/life/` works out each
fuzzball's face, gaze and lift from the game and the time: looking down and
glancing the way the clump moves while it falls; looking up, standing 12% taller
and bobbing on the fuzzballs the clump will land on, smiling when it will fit
with no gap; looking at the gap of a row 1 short; waking beside a landing; the
top 2 rows worried within 3 rows of the rim; dozing after 18 s under 2 others,
and not for 4 s after a shake; blinking 120 ms every 3 to 8 s. A timeline's
face, while it plays, comes first. `view.mjs`'s `chance()` hashes with
`Math.sin` and the frame's time, so a replay looks different; here every such
draw is `hashShareOf()` over the fuzzball's id, so the same moment always looks
the same. The eyes follow the game, never the pointer, as the design says. Where
`view.mjs` has the settling clump smile, the design has it look down; the design
holds.

**C7. The sounds are ported onto the house's synth.** `sound/synth.mjs` is an
instrument of the design's own. N1 rewrites the 29 recipes on `@fz/dev/synth`,
with the few shapes it lacks (the design's envelope, a glide through several
notes, an exponential ramp, a Hann window, one-pole filters, a small room) as
helpers in the game's `tools/sounds/voices.mjs`, unless LS finds one an existing
game holds already. The port won't be bit-identical, so every sound is measured
again and its measures pinned from the port. Each must keep design.md's bounds:
no more than 3% of its energy under 200 Hz and 0.1% above 6 kHz, peaks as the
design gives them (a move at −22 dBFS, a clear of 4 rows at −4).
`make-sounds.mjs` checked looser bounds than design.md states; the design's
sounds meet the stricter ones, and so must the port's. The sprite ships as Ogg
and AAC by `encodeSprite()`. A chain's rise uses the house's `CHAIN_CENTS`,
which agrees with the design's ladder for the first four steps, the only ones a
chain on this board reaches in the sketch's games.

**C8. The palettes are the house's four.** The design drew two palettes and a
Light switch. The house has four (Classic felt and Soft pastel, light; Casino
night and Midnight blue, dark) and a palette picker every game offers, so the
Light switch becomes `<fz-theme-picker>` in the settings. The game reads the
palette's roles and never its id:

- the kinds' inks are `FUZZBALL_INKS[mode]` by place, as Fuzz Flux takes them,
  lifted with the kinds (LK);
- the board, the lanes, the rails, the rim and the lit lanes are mixed from
  roles (`field`, `line`, `muted`, `accent`);
- **static is the `warning` role,** not a fixed yellow: the design's light
  yellow keeps 2.45:1 on white, under the 3:1 a thing to see must keep, and the
  warning role is the house's dark amber in a light palette and a yellow in a
  dark one.

Every color the player must tell from what it lies on joins the game's
`contrast.spec.ts`, at 3:1 in all four palettes. `art/sight.md`'s distances
between the kinds are measured again for the house's inks, and pinned.

**C9. The feel is data, pinned.** `feel.mjs`'s `FEEL`, the numbers `view.mjs`
keeps in its code (the bob's 0.04 of a square, waves 50 ms
after a landing, the bolt's 140 ms fade and 45 ms flicker, the score line's 800
ms, the fall's 6% stretch, a tumble's 90° a row, the landing spring's turn at
27%, a blink 40 ms after landing, a new clump gliding in from 0.6 of a square, a
squeeze's 14% for 160 ms, a glance's 220 ms, a settling clump's 3% breath, the
shake's 260 ms rattle, no doze for 4 s after a shake, nodding off's 500 ms tail,
fluff living 420 to 680 ms) and the design's table become three records: the
rules' timings (`src/rules/timing.ts`, `PINNED_TIMING`), the view's feel
(`src/view/timeline/feel.ts`, `PINNED_FEEL`) and the fuzzballs' life, its
glance, tell, worry, doze and blinks (`src/view/life/life_feel.ts`,
`PINNED_LIFE_FEEL`). The fuzzball's fill, 0.985 of its square, is the art's
(`FILL`), in no record. Every number `beatsOf()` reads, those inside a wave
among them, is a `Timing`'s, with the clock's; `feel.ts` holds only numbers no
beat reads. The rules and the view never read `PINNED_TIMING` themselves: every
reckoning is handed a `Timing`, the play carries one (`startPlay(seed, timing)`,
tuned with `play.tune()`), and each rest's and shake's event carries the timing
its beats were reckoned by, which the view's timelines and the life read, so
the motion and the busy pile can't disagree (R3, added during the build). The
touch numbers, a swipe up of 1.5 squares for the pocket among them, are a fourth
record, `TOUCH_FEEL` (C10). Each is pinned by its spec, which changes only at
your word, as `frontend/games/AGENTS.md` asks. The debug menu tunes all four
while you play, at `?debug`, the life's as a group of its own; a beat's number
tuned there moves the busy pile and the motion together.

**C10. Input: keys and the three ways to touch.** The design's table holds.

- **Keys** are heard through `@fz/phaser/scene`'s `onKeyDown()` and `onKeyUp()`,
  mapped by the view to commands. A held Left, Right or Down is a hold and a
  let-go for the rules, whose clock repeats it (167 ms, then every 33 ms), so a
  replay holds keys exactly. `HeldKeys` keeps which of Left and Right wins while
  both are down. Ctrl pressed alone turns back, as the design says, so the scene
  reads the Ctrl key itself before `isShortcut()`; any other key with Ctrl, Alt
  or Meta goes to the browser.
- **Swipe**, the default: a drag anywhere on the board moves the clump a column
  for each square the finger travels; the first 10 px decide whether it is
  sideways, down or up; a tap (under 10 px and 250 ms) turns; a flick down (2
  squares in 160 ms) drops when Flick to drop is on; a swipe up of 1.5 squares
  pockets. A pure reader in `src/view/input/` takes the pointer's samples and
  gives commands, so its specs need no page.
- **Tap a column:** a tap sends the clump to that column, as far as it has room;
  a tap on the clump's own columns drops it.
- **Buttons:** ← → ↓ repeat while held, as keys do; ↻ Turn, ↺, Drop. They are
  the shell's buttons, under the board, 56 px tall, and they hand the focus back
  to the board as Snake's arrows do.

The house holds no gesture reader the game can share: Snake's, Fuzz Flux's and
Brick Breaker's each read their own game's moves, with their own thresholds
(§3.5).

**C11. Pocket, Shake and Waiting are the shell's.** They are real buttons and
text, for screen readers and keys alike, drawn round pictures of the same art
the scene bakes: `svgImageOf()` of a clump's commands, as House of Loom shows
its tiles.

- **Under the board:** Pocket, with the clump in it, dim (`aria-disabled`) until
  it can be used again; Shake, with its meter, which says "Shake ready" once the
  meter is full. Both 56 px tall at least.
- **In the bar:** Score, Level and Rows as figures, and Waiting: the crowd,
  small, in the design's fixed order of shapes, in 1 row when it fits and 2 when
  it doesn't. It is drawn from the crowd's counts alone, and its accessible name
  says them ("Waiting: 2 sticks of 3, 1 elbow, 1 square"). Where the bar has no
  room, as on a small phone, Waiting moves under the board beside Pocket and
  Shake.
- **The rails** in the canvas fill with static as the meter does, and their tops
  spark when it is full, as the design draws them.

**C12. The line under the board** is a visible line of the shell's, under the
floor, so it never covers a clump: "Shake ready", "Level 2, new shapes", "Level
4". Each line is also said through `AnnouncerService`, with what a screen reader
needs and the canvas can't say: each clump as it comes in ("Tee"), and what each
clear did ("2 rows, 600 points"). The words follow the `player-text` skill.

**C13. Resume counts 3, 2, 1** before the clump moves again, as the design asks
and the sketch doesn't yet do. No game has this, so it is the game's own
(`src/app/play/countdown.ts`, on `@fz/core/clock`'s `Countdown`), a card over
the board with the `count` sound on each number. With Less motion on, the
numbers change without moving. Escape or P during the count pauses again. If a
second game wants one, it moves to `@fz/game-ui` then.

**C14. Records.** Best is kept on the device through `storedSignal()`, and the
relaxed best apart from it. A game relaxed for any part of it is a relaxed game:
the run keeps a flag that turning Relaxed on sets and that nothing clears before
the game ends. Turning Relaxed on during a game asks first, through
`ConfirmService.ask()`, since it can't be undone for that game. Records also
keep how many games were played, for Clear history.

**C15. Saved games.** A game under way is kept with `keepSaved()` each time a
clump comes to rest, the pocket is used or a shake goes off, and taken up paused
after a reload, as Snake's is. It keeps the tray (each fuzzball's kind and id),
the clump in play and its place, the crowd, the hidden next shape, the pocket
and whether it was used, the score, rows, level, static and counts, the seed and
the draws, and the relaxed flag. A game a bug report carried is kept marked as
one, so its end stays out of the records (C14). Nothing of the busy pile is
kept: a game taken up shows the pile at rest. It is version 1 under
`fuzz-dump-game`, and its reader drops an entry it can't trust rather than
failing.

**C16. The address, keys and tags.** The slug is `fuzz-dump`; the game is served
at `/play/fuzz-dump/`; its storage keys are `fuzz-dump-game`,
`fuzz-dump-settings` and `fuzz-dump-records`; its bug reports' tag is `fd1`; its
dev server's port is 9010, the next after House of Loom's. None can change after
G1 without losing what players kept.

**C17. Its place in the catalog.** Tags `originals`, `arcade` and a new
`falling-blocks` ("Falling blocks"), so it sits in the Originals row and the
Arcade row, and its page names its genre as Fuzz Flux's says "Match-3".
`minutes: 7`, the design's casual game. Its line is the design's: "Fit falling
clumps of fuzzballs into rows, and shake the pile flat." `inDevelopment: true`
from K1, first seen at G1.

**C18. Fuzzballs carry ids.** The sketch's cells hold only a kind. Here each
fuzzball gets an id as its clump comes to rest, kept in the tray and in every
record (`placed`, `cleared`, `falls`), so the view can follow one fuzzball
through a fall, a chain and a shake, and its blinks and dozing stay its own. Ids
change no outcome; the golden games compare kinds and places, and check that ids
are kept through every fall.

**C19. The six things kept out, each held by a spec.**

1. **The field:** the tray is 8 by 14 with 2 rows of sky, from `RULES` (a rules
   spec), and the layout lays out 8 by 16 squares (a view spec and
   `check:layout`).
2. **No junk rows:** a new game's tray is empty, at every seed; no function of
   the rules puts a fuzzball on the tray but a clump coming to rest, a fall and
   a shake (a rules spec over every export, by the golden games).
3. **No mark where a clump will land:** for any state, the view's frame holds
   nothing drawn in an empty square but the falling clump's own fuzzballs and
   the effects that follow a fuzzball; the lit lanes are whole columns from the
   rim to the floor (a view spec over the sketch's boards and random states).
4. **No display of the next clump:** the view and the shell are handed the
   crowd's counts, never the next shape; the type they read (`ShownGame`) has no
   field for it; the crowd shows 2 shapes or more in every state of every golden
   and random game; and two games that differ only in which shape comes next
   render the same bar and the same frame (rules, view and shell specs).
5. **No change of color at rest:** a fuzzball's frame, tint, alpha and scale at
   rest are those it fell with, aside from the timeline's squash (a view spec,
   V2's).
6. **Nothing fills the board at the end:** the tray at game over is the tray
   before it, and the nod-off timeline changes faces only (rules and view
   specs).

**C20. The kept-out words, checked by a script.** `tools/check-words.mjs` in the
game builds the classic game's name's first 5 letters, first 4 and last 4 from
character codes, so no file holds them as text, and searches for each, in any
case:

- every tracked file of the game's workspace, binaries included, for all three;
- every tracked file under `frontend/`, `.agents/` and `.github/`, for the first
  5, which none holds today (a few research notes under `docs/` hold it, which
  the rule doesn't reach, and the 4-letter ones are in a few ordinary words in
  other games);
- with `--commits <range>`, each commit message in the range, for all three.

A spec imports its search and runs it over the workspace on every test run. It
reads nothing under `docs/` (C1): at each gate the orchestrator searches
`docs/fuzz-dump/` for all three by hand, the fragments built as the script
builds them. It runs the script with `--commits` before each landing and each
gate (§6.7). A brief never holds the words; it says "the classic game's name"
where it must.

**C21. Lifts are held to what they lift.** A piece moved into a library changes
no game's behavior: each lifting package proves it by the adopting game's own
checks (its golden games, pinned feel, sound digests, screenshots retaken
without `--force` and found unchanged, and atlas pictures compared pixel for
pixel), and by chunk sizes within 1% of what they were. A lift that can't keep
that stops at what it can, and its report says what it left.

### 2.3 Calls worth a look before G1

None blocks the start; each can be turned round later at small cost, but the
first two can't change after G1 without losing what players kept.

- **C16, the address and keys** (`fuzz-dump`, `fuzz-dump-*`, `fd1`).
- **C17, the new tag** "Falling blocks", and both rows.
- **C3, the house's kinds** in place of a port of `art/fuzz.mjs`, and worry
  drawn by the game over the house's wide eyes.
- **C8, static in the warning role,** dark amber in the light palettes.
- **C4, Shake kept while the pile is busy,** where the mock page dropped the
  press.
- **C14, a question before Relaxed** is turned on during a game.
- **The gates push without waiting** for your feedback (§6.8).

### 2.4 Faults and gaps in the sketch, settled as they are ported

- **A wave of more than 4 rows** scores as 4 rows and gives 4 rows' static
  (`engine.mjs` takes `min(rows, 4)`). A clump can't fill more than 4, but a
  group falling in a chain can. It is rare, it stays, and How to play doesn't
  mention it.
- **The crowd compares shapes by identity** (`engine.mjs`'s `new Set` of shape
  objects). The port compares ids, which is the same here, since each shape is
  one object.
- **The generator can't be saved** (a closure): C2.
- **The busy time comes from the view,** in `play.mjs`: C4.
- **`chance()` draws from the frame's time:** C6.
- **The settling clump smiles** in `view.mjs` and looks down in the design: C6.
- **`make-sounds.mjs` checks looser bounds** than design.md states: C7.

---

## 3. What it reuses, and what it adds

### 3.1 The bar for a piece in a library

`frontend/AGENTS.md` sets it: a library holds only what several apps share and
mean the same by, grouped by what it does; what one app alone uses stays in it
until a second needs it. So:

- **A lift moves a piece another app already holds,** and that app adopts it in
  the same package, held as C21 says. A piece only Fuzz Dump needs starts in
  Fuzz Dump, however general it looks, and moves once a second app needs it.
- **It goes into the library of its kind:** art into `@fz/phaser`, rules and
  math into `@fz/core`, a game's chrome into `@fz/game-ui`, scripts into
  `@fz/dev`. No new library: every piece below has a library of its kind
  already, and a library for falling-block games would be one game's code under
  a shared name (the owner's rule of 2026-12-04).
- **It updates its library's reference in the skill that lists it,** in the same
  commit, as `frontend/AGENTS.md` asks.

### 3.2 Taken as it is

| Need                                                 | Taken from                                                                                                                                                                                                                               |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A seeded deal, the sketch's numbers                  | `@fz/core/random`'s `createRandom()`; `hashShareOf()` for the look of each fuzzball                                                                                                                                                      |
| A new run's id and seed                              | `@fz/core/run_numbers`' `RunNumbers` with `@fz/game-ui/random`'s `GAME_RANDOM`                                                                                                                                                           |
| The clock, its steps, what each step did             | `@fz/core/clock` (`createStepper`, `Countdown`), `@fz/core/field_play`'s `FieldPlay`, `@fz/core/event_log`'s `EventLog`                                                                                                                  |
| The run's stages and shared keys                     | `@fz/core/run`'s `RunStage`, `RunCommand`, `RUN_KEYS`                                                                                                                                                                                    |
| Held keys                                            | `@fz/core/keys`' `HeldKeys`, `isShortcut()`; `@fz/phaser/scene`'s `onKeyDown()`, `onKeyUp()`, `onPlayerAway()`                                                                                                                           |
| Motion over time                                     | `@fz/core/keyframes` (`Key`, `valueAt`, `byStart`), `@fz/core/motion` (`shakeOf`, `wobbleAt`, `settleAt`, `swellScale`), `@fz/core/math`                                                                                                 |
| Sounds at their loudest once a frame; a chain's rise | `@fz/core/frame_sounds`' `FrameSounds`; `@fz/core/note_ladder`'s `ladderCentsOf()` over `CHAIN_CENTS`                                                                                                                                    |
| Points and counts as a player reads them             | `@fz/core/format` (`formatPoints`, `count`, `listed`)                                                                                                                                                                                    |
| Storage readers                                      | `@fz/core/json`, `@fz/core/records`                                                                                                                                                                                                      |
| The canvas, the host, the scene's helpers            | `@fz/phaser/canvas` (`<fz-phaser-canvas>`, `boardHostOptions`, `canvasRoom`, `fzKeepKeys`), `@fz/phaser/scene` (`BakedAtlas`, `onFirstFrame`, `whenSceneEnds`, `viewportOf`, `canvasChanged`, `retakeFrames`)                            |
| Drawing as data, pictures in the page                | `@fz/phaser/shapes` (commands, `svgOf()`, `svgImageOf()`), `@fz/phaser/fuzzball` (eyes, on-end fur, static's sparks)                                                                                                                     |
| Laying out the tray                                  | `@fz/phaser/layout` (`fitCells`, `rectAttribute`, `cssRectStyle`), `@fz/phaser/insets`                                                                                                                                                   |
| Inks and the palette's roles                         | `@fz/phaser/color` (`FUZZBALL_INKS`, `colorNumber`, `mixColors`), `@fz/ui/theme`'s `ThemeService`                                                                                                                                        |
| The sound sprite at run time                         | `@fz/phaser/sound`'s `SpritePlayer`                                                                                                                                                                                                      |
| The chrome                                           | `@fz/game-ui`: the bar and its overflow, Pause, Sound, the viewport, `fzPlayRoom`, `refocusWhenUncovered`, the settings drawer, Less motion, the result card, How to play, `RunLifecycle`, the bug report, Clear history, the debug menu |
| Dialogs, questions, the announcer, icons, storage    | `@fz/ui` (`<fz-dialog>`, `ConfirmService`, `AnnouncerService`, `<fz-icon>`, `<fz-choice-list>`, `storedSignal`, `keepSaved`, `onDemand`)                                                                                                 |
| Styles                                               | `@fz/style` and `@fz/game-ui/global`                                                                                                                                                                                                     |
| Builds, checks, scripts, sounds                      | `@fz/dev` (`gameConfig()`, the presets, `phaserGameLayers({ exact: true })`, `synth`, `sounds`, `layout`, `screenshots`, `script`, `mutants`, `queue`)                                                                                   |
| Specs                                                | `@fz/core/testing`, `@fz/ui/testing`, `@fz/game-ui/testing`, `@fz/phaser/testing`, `@fz/style/testing`                                                                                                                                   |

### 3.3 Phase 1: the lifts

Five packages, side by side, on `fuzz-dump-lift`, each a piece another game
already holds. Each package's section is in §5.1.

| Package | Moves                                                                                                                                      | From                                                                                                                | Into                                                     | Adopted by                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| LK      | The six kinds' fur, their design square, their inks by place, tufts of fluff                                                               | Fuzz Flux's `src/view/art/kinds/`, `design_square.ts`, `effects/fluff.ts`, `colors/inks.ts`                         | `@fz/phaser/fuzzball`                                    | Fuzz Flux                                                    |
| LG      | A grid's squares: `Square`, `indexOf`, `squareOf`, `neighborsOf`, `rowsOf`, `columnsOf`, `isOnGrid` (its `isOnBoard`)                      | Fuzz Flux's `src/rules/board/cells.ts`                                                                              | `@fz/core/grid`, new                                     | Fuzz Flux                                                    |
| LS      | The sound build's script steps: `spriteOf()`, `digestOf()`, `run()`, `SPRITE_DIGEST`; a sound's share of energy under and over a frequency | Fuzz Flux's and House of Loom's `tools/build-sounds.mjs` (the same code twice); House of Loom's band shares         | `@fz/dev/sounds`, `@fz/dev/synth`                        | Fuzz Flux, House of Loom                                     |
| LD      | The debug menu's words for a tuned number (`tuningLines()` and its steps)                                                                  | Five games' tuning menus                                                                                            | `@fz/core/tuning`                                        | Fuzz Flux, House of Loom and Rickashay (`roundedTo()` alone) |
| LM      | A blink's timing by id; a camera shaken in whole device pixels; named easings                                                              | Fuzz Flux's blinks; Fuzz Flux's `BoardShake` and `@fz/brick-wall`'s camera; Fuzz Flux's and House of Loom's easings | `@fz/core/motion`, `@fz/phaser/scene`, `@fz/core/easing` | Fuzz Flux, House of Loom, `@fz/brick-wall`                   |

### 3.4 What the game writes for itself

Only Fuzz Dump needs these now, so they start in the game: the clumps, the
crowd, cut-loose falls and the shake (no game drops a group cut loose; Fuzz
Flux's settling refills from lanes and rolls, so its straight fall is copied and
cut down, not shared), the clock's machine, key repeat (no game repeats a held
key on its own clock), the gesture reader, the resume countdown, the relaxed
records, the line under the board, the Waiting crowd, the Pocket and Shake
buttons, the static's bolt, and the landing tell. Each is a candidate for a
library once a second app wants it, and F3 lists them in the game's README.

### 3.5 Not lifted, and why

- **The timelines.** Fuzz Flux's timeline and House of Loom's moments are two
  systems with the same bones (channels keyed over time, faces, effects, limits,
  Less motion), and Fuzz Dump's would be a third. Their bones are already shared
  where they are plain math (`@fz/core/keyframes`, and the easings LM lifts);
  what is left is each game's own shape of a moment, its channels and effects.
  Lifting a shared `Timeline` would reshape two finished games' views for a
  third's sake, at more cost than this build's whole view. F3 records the three
  side by side for a later plan.
- **The gesture readers** (Snake's `SwipeReader`, Fuzz Flux's `PressReader`,
  Brick Breaker's steering): each reads its own game's moves with its own
  thresholds. What they share is that a tap is short and still, two numbers each
  game keeps.
- **Minesweeper's neighbors and flood, `@fz/brick-wall`'s grid:** eight
  neighbors and a wall's rows mean something else than LG's four; each stays.
- **The tuning menus of Rickashay, Asteroid Breaker and Brick Fuzz Pop** move to
  LD's words only where they mean the same; LD's report says which stayed and
  why.
- **The debug menu's loader.** Fuzz Flux's and House of Loom's
  `load_debug_menu.ts` are the same lines, but each makes a token whose factory
  imports its own game's menu component, which a library can't import. Each game
  keeps its few lines, Fuzz Dump's among them.
- **House of Loom's blinks.** Its idle blink comes at a fixed period, and its
  `blinkAt` is a blink as a thing lands; neither is drawn by id, so LM lifts
  Fuzz Flux's alone, with Fuzz Dump its second user.
- **The design's synth** as a whole: the house's synth covers it but for a few
  shapes (C7), which start in the game.
- **Snake's on-screen arrows:** Fuzz Dump's buttons repeat while held and take
  three more commands; they share only the press-and-hand-back-the- focus
  pattern, which is a few lines.

---

## 4. The game's architecture and contracts

### 4.1 Folders

The game is laid out as Snake and Fuzz Flux are, in the four layers
`phaserGameLayers()` fences, with `{ exact: true }` from its first commit. Paths
here are relative to `frontend/games/fuzz-dump/`.

```text
src/rules/          plain TypeScript; imports @fz/core alone; exact arithmetic
  clumps/           the 9 shapes, their turns, a turn's squeezes
  tray/             the tray's squares; fits; full rows; groups; falls; holes; heights; the landing
  crowd/            the waiting crowd: the deal, what joins it, its counts
  game/             a game: start, move, turn, fall, drop, rest, pocket, shake; points, static, levels
  timing.ts         PINNED_TIMING: every number the beats and the clock read (C9)
  beats/            how long the pile is busy after a record
  play/             the clock: the field, its 1 ms steps, commands, timers, events, Relaxed
  run/              saved and reported games, records, the words said for each event
  golden/           the sketch's games, written by docs/fuzz-dump/sketch/golden.mjs
src/view/           plain TypeScript; imports the rules and @fz/phaser's view entries
  art/              frames: the kinds at the game's size, faces, the tray, rails, bolt, sparks, tufts; clump pictures
  colors/           inks and the board's colors in each palette; contrast.spec.ts
  board/            the layout in device pixels; the frame the scene draws
  timeline/         a record's moment and the clump's own motion; feel.ts (PINNED_FEEL); sampling
  life/             each fuzzball's face, gaze and lift from the game and the time; life_feel.ts (PINNED_LIFE_FEEL)
  input/            keys, the swipe reader, column taps, buttons, as commands; touch.ts (TOUCH_FEEL)
  sounds/           the sprite's names; which event and cue plays which
  debug/            the debug menu's sliders and their words
src/scene/          Phaser: the scene, its atlas, painters, input and sounds
src/app/            Angular: play, board, bar, controls, result, help, settings, stats, bug_report, debug, styles
src/testing/        board pictures, golden replays, the players and their dice, replays, a fake shell, script APIs
tools/              check-words, build-sounds and sounds/, sound-lab, check-layout, capture-screenshots
```

### 4.2 Units and places

- **Squares.** The tray is 8 columns by 16 rows: rows 0 and 1 are the sky, rows
  2 to 15 the tray, row 15 on the floor. A place is a `Square` (`@fz/core/grid`,
  `{ x, y }`), `x` from the left wall, `y` from the top, as the sketch counts.
  The tray is one flat list of 128 places, by `indexOf()`.
- **Time.** The rules count 1 ms steps; the view and the scene count
  milliseconds of play since the game began, which pause stops. One step is one
  millisecond, so the two never need converting, but the types keep them apart
  (`Step`, `PlayMs`).
- **Ids.** Each fuzzball's id is a whole number, from 1 in each game, given as
  its clump comes to rest (C18).
- **Pixels.** The view lays out in device pixels, rounded as every board is, by
  `@fz/phaser/layout`.

### 4.3 The rules' contracts (K2 writes them)

```ts
export const SHAPE_IDS = [
  "stick-3",
  "stick-4",
  "elbow",
  "square",
  "tee",
  "hook-right",
  "hook-left",
  "zigzag-right",
  "zigzag-left",
] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];
export const KIND_IDS = [
  "blue",
  "red",
  "amber",
  "green",
  "violet",
  "pink",
] as const;
export type KindId = (typeof KIND_IDS)[number];

/** A shape: its kind, the box it turns in, its fuzzballs in the box before any turn. */
export interface Shape {
  readonly id: ShapeId;
  readonly kind: KindId;
  readonly box: 2 | 3 | 4;
  readonly cells: readonly Square[];
}
/** A fuzzball at rest. */
export interface Cell {
  readonly kind: KindId;
  readonly id: number;
}
export type Tray = readonly (Cell | null)[];
/** The clump in play: its shape, quarter turns clockwise, and its box's top left. */
export interface Clump {
  readonly shape: ShapeId;
  readonly turn: 0 | 1 | 2 | 3;
  readonly at: Square;
}
export interface Placed {
  readonly at: Square;
  readonly cell: Cell;
}
export interface Fall {
  readonly cells: readonly Placed[];
  readonly by: number;
}
export interface Wave {
  readonly rows: readonly number[];
  readonly cleared: readonly Placed[];
  readonly falls: readonly Fall[];
  readonly score: number;
  readonly static: number;
}
export interface RestRecord {
  readonly placed: readonly Placed[];
  readonly dropped: number;
  readonly waves: readonly Wave[];
  readonly levelBefore: number;
  readonly levelAfter: number;
  readonly over: boolean;
}
export interface ShakeRecord {
  readonly falls: readonly Fall[];
  readonly rows: readonly number[];
  readonly cleared: readonly Placed[];
  readonly settle: readonly Fall[];
  readonly score: number;
  readonly holesBefore: number;
}

/** What the view and the shell may read of a game: never the next shape (C19). */
export interface ShownGame {
  readonly tray: Tray;
  readonly clump: Clump | null;
  readonly waiting: WaitingCounts;
  readonly pocket: ShapeId | null;
  readonly pocketUsed: boolean;
  readonly score: number;
  readonly rows: number;
  readonly level: number;
  readonly static: number;
  readonly meterFull: boolean;
  readonly relaxed: boolean;
  readonly over: boolean;
}
/** How many of each shape wait, in SHAPE_IDS' order. */
export type WaitingCounts = Readonly<Record<ShapeId, number>>;

export type Command =
  | { readonly type: "hold" | "letGo"; readonly way: "left" | "right" | "down" }
  | { readonly type: "move"; readonly by: -1 | 1 }
  | { readonly type: "moveTo"; readonly column: number }
  | { readonly type: "turn"; readonly way: 1 | -1 }
  | { readonly type: "drop" | "pocket" | "shake" }
  | { readonly type: "relax"; readonly on: boolean };

/** What a step did, for the scene and the shell, each once (EventLog). */
export type PlayEvent = NumberedEvent &
  (
    | {
        readonly type: "arrived";
        readonly shape: ShapeId;
        readonly fromPocket: boolean;
      }
    | { readonly type: "moved"; readonly by: -1 | 1 }
    | { readonly type: "turned"; readonly nudge: Square }
    | { readonly type: "refused" }
    | { readonly type: "stepped" }
    | {
        readonly type: "rested";
        readonly record: RestRecord;
        readonly at: Step;
        readonly busyUntil: Step;
        readonly timing: Timing;
      }
    | {
        readonly type: "shook";
        readonly record: ShakeRecord;
        readonly at: Step;
        readonly busyUntil: Step;
        readonly timing: Timing;
      }
    | { readonly type: "pocketed"; readonly swapped: boolean }
    | { readonly type: "meterFull" }
    | {
        readonly type: "level";
        readonly level: number;
        readonly newShapes: boolean;
      }
    | { readonly type: "nearRim"; readonly near: boolean }
    | {
        readonly type: "over";
        readonly at: Step;
        readonly byRest: boolean;
        readonly timing: Timing;
      }
  );

/** When each part of a record's moment happens, from its start; the view places its tracks by it. */
export interface Beats {
  readonly waves: readonly WaveBeats[];
  readonly readyAfterMs: number;
}
```

K2 settles the rest of each shape (the `Game` record the rules change in place,
`WaveBeats`, the field `FieldPlay` steps, the saved and reported games' shapes,
the records') in the same files, so no later package changes a shared type's
meaning; a package may add a field, never rename one.

### 4.4 The view's contracts (K2 writes them)

- **`layoutOf(viewport, insets): BoardLayout`**: the square's size in device
  pixels, the tray's rect, the sky's, the rails', the floor's, and the lanes',
  in whole pixels.
- **`frameOf(input): Frame`**, from `ShownGame`, the layout, the timelines'
  samples and the life's moods: the board's shift (its shake), which lanes are
  lit, the rails' fill and whether they spark, every fuzzball to draw (`id`, its
  body frame, its eyes' frame and look, place, scale on each axis, turn, alpha,
  depth), and the effects to draw (bolts, sparks, tufts, score lines). The scene
  draws a frame and nothing else.
- **`timelineOf(record, timing, tray, layout, feel): Timeline`**: tracks by
  fuzzball id, each channel keyed on `@fz/core/keyframes`, faces over time,
  effects and sound cues, each at its millisecond; `sampleAt()` reads it at a
  time.
- **`moodsOf(game, memory, now, feel, life): Moods`**: each fuzzball's face,
  gaze and lift; `remember(memory, event, now)` keeps what the life needs of the
  past (when each fuzzball last woke, when the last shake was).
- **Input readers:** `KeyReader` (`press`, `release`, `interrupt`, `letGo`:
  keys in, commands out, Ctrl alone as Turn back), `SwipeReader` (pointer
  samples in CSS pixels and the square's size in, commands out),
  `ColumnTapReader` and `ButtonReader`.
- **`SOUNDS`**: the 29 names, `as const`, which the sprite's map must hold every
  one of.
- **Stand-ins.** For each function above, K2 writes a stand-in in the file its
  owner will fill (plain discs for the kinds, an empty timeline, every fuzzball
  at rest with the `rest` face, no commands), so the scene and the shell run
  before the art, the motion and the input are whole. Each owner replaces its
  own stand-ins, and a spec fails while any is left once G1 is listed as passed
  in it (`src/testing/stand_ins.spec.ts`, which K2 writes). S1's stand-in for
  the score lines and the chain's mark stays past Za, while those wait on your
  word.

### 4.5 A drop, end to end

1. Space reaches the scene through `onKeyDown()`. The view's `KeyReader`
   makes it `{ type: "drop" }`, which the scene hands the field for the next
   step.
2. The rules drop the clump, bring it to rest, clear what it filled and let what
   was cut loose fall (`rest()`), bring the next clump into the sky, work out
   the beats (`beatsOf()`), and log `rested` with the record and the step the
   pile is busy until, then `arrived`, and `level` or `meterFull` or `nearRim`
   where they apply.
3. The scene reads the new events. On `rested` it asks the view for the record's
   timeline and keeps it; on `arrived` the view's clump motion glides the new
   clump in. Each frame it hands the view the game, the layout, the time and the
   timelines' samples, and draws the `Frame`.
4. The shell reads the same events through its session: the bar's figures and
   Waiting follow `ShownGame`; the line under the board and the announcer say
   what the record did; the game is saved; at `over`, once the nod-off has
   played, the result card opens.
5. Until `busyUntil`, the next clump moves and turns but doesn't fall; a Drop or
   a Shake pressed meanwhile waits for it.

### 4.6 State and storage

| Key                  | Version | Holds                                                                             | Written                                            |
| -------------------- | ------- | --------------------------------------------------------------------------------- | -------------------------------------------------- |
| `fuzz-dump-game`     | 1       | The game under way (C15)                                                          | At each rest, pocket and shake; cleared at the end |
| `fuzz-dump-settings` | 1       | Sound, Less motion (or none, to follow the device), Relaxed, Touch, Flick to drop | As each changes                                    |
| `fuzz-dump-records`  | 1       | Best, relaxed best, games played                                                  | At each game's end                                 |

The palette is the house's, kept by `ThemeService`. A field added to an entry
later is read as optional with a default; any other change of shape takes a new
version, as `frontend/games/AGENTS.md` says.

---

## 5. The phases and their packages

Each package below is written to be quoted whole in its worker's brief. "Owns"
is the files it creates and changes freely; "Adds to" the files it may only add
to. A package's commit count is an estimate, three to fifteen as the skill asks.
Every package keeps the rules in §8, and every commit passes
`yarn verify:changed --base <its integration branch>`.

### 5.1 Phase 1: the lifts (on `fuzz-dump-lift`)

Every lift keeps C21: the adopting games' golden games, pinned feel, sound
digests and screenshots unchanged, their baked pictures the same pixel for
pixel, their chunks within 1%. Each updates its library's reference in the same
commit as the piece (`.agents/skills/fuzzley-ui/references/*.md` or
`.agents/skills/phaser-core/references/*.md`). The five run side by side; none
waits on another.

#### LK. The six kinds, into `@fz/phaser/fuzzball` (4 commits)

- **Builds:**
  - The six kinds' fur (Fuzz Flux's `src/view/art/kinds/*.ts` and
    `kind_art.ts`), the design square they are drawn in
    (`src/view/art/design_square.ts`, what the kinds use of it), and their inks
    by place (`colors/inks.ts`' `KIND_INK_PLACES` and the lookup over
    `FUZZBALL_INKS`) move into `@fz/phaser/fuzzball`, which stays free of
    Phaser, so a game's view may import it. The kinds take the random source and
    the inks as arguments (`kindArts(createRandom)`,
    `kindInks(FUZZBALL_INKS[mode])`), since the entry's fence lets it import
    only the shapes and `@fz/style/fuzzball`.
  - The tuft of fluff (`src/view/art/effects/fluff.ts`' `tuftOf()`) moves beside
    them, since a fuzzball's fluff is its fur's; its frames stay Fuzz Flux's.
  - Fuzz Flux takes all of it from the library. Its kind ids and its frame names
    stay its own; where its ids differ from the library's, it maps them in its
    own view.
- **Owns:** `lib/phaser/src/fuzzball/`, Fuzz Flux's `src/view/art/kinds/`,
  `src/view/art/design_square.ts`, `src/view/art/effects/fluff.ts`,
  `src/view/colors/inks.ts`.
- **Adds to:** `lib/phaser/package.json`'s `exports`,
  `.agents/skills/phaser-core/references/library.md`, Fuzz Flux's files that
  import what moved (their imports only).
- **Done when:** Fuzz Flux's atlas bakes to the same pixels in every palette at
  three scales (a script the worker doesn't commit compares them), its specs and
  screenshots pass unchanged.

#### LG. A grid's squares, into `@fz/core/grid` (4 commits)

- **Builds:** `@fz/core/grid`, new: `Square`, `GridSize` (`{ width, height }`),
  `indexOf()`, `squareOf()`, `neighborsOf()` (the four that touch, in Fuzz
  Flux's order: right, left, down, up), `rowsOf()`, `columnsOf()` and
  `isOnGrid()` (Fuzz Flux's `isOnBoard()`, named for a grid), moved from Fuzz
  Flux's `src/rules/board/cells.ts` with their specs. Fuzz Flux's file keeps
  what is its own (`BoardSize` as a pick of its `Board`), and its importers take
  the rest from the library.
- **Owns:** `lib/core/src/grid.ts` and its spec, Fuzz Flux's
  `src/rules/board/cells.ts`.
- **Adds to:** `lib/core/package.json`'s `exports`,
  `.agents/skills/fuzzley-ui/references/core.md`, Fuzz Flux's importers of
  `cells.ts` (their imports only).
- **Done when:** Fuzz Flux's golden games, certificates and floors pass
  unchanged, and its rules' coverage holds.

#### LS. The sound build, into `@fz/dev/sounds` and `@fz/dev/synth` (5 commits)

- **Builds:**
  - The steps Fuzz Flux's and House of Loom's `tools/build-sounds.mjs` write
    alike (`spriteOf()`, `digestOf()`, `run()`, `SPRITE_DIGEST`), as one
    function of `@fz/dev/sounds` that takes a game's recipes, its folder and its
    encoding, which both scripts call.
  - A sound's share of energy under a frequency and over one, in
    `@fz/dev/synth`, by `spectrum()` as House of Loom's
    `tools/build-sounds.spec.ts` works out its shares now, which House of Loom
    then takes from the library. Fuzz Dump will hold its sounds to 3% under 200
    Hz and 0.1% over 6 kHz with it.
  - Fuzz Flux's `tools/sounds/voices.mjs` `shaped()` is set beside the design's
    envelope (`docs/fuzz-dump/sound/synth.mjs`, line 240): if they are the same
    shape, it moves into `@fz/dev/synth`; if not, it stays, and the report says
    how they differ.
- **Owns:** `lib/dev/src/sounds/`, `lib/dev/src/synth*` (what the shares add),
  Fuzz Flux's and House of Loom's `tools/build-sounds.mjs`, and the shares in
  House of Loom's `tools/build-sounds.spec.ts`.
- **Adds to:** `lib/dev/package.json`'s `exports`,
  `.agents/skills/fuzzley-ui/references/dev.md`.
- **Done when:** both games' sprites build to the same bytes
  (`sprite.wav.sha256` unchanged), their `build-sounds` specs and pinned
  measures pass unchanged.

#### LD. The debug menu's words, into `@fz/core/tuning` (3 commits)

- **Builds:** the words a debug menu shows for a tuned number (`tuningLines()`
  with its `stepOf()`, `writtenOf()` and `roundedTo()`), written near alike in
  Fuzz Flux's and House of Loom's `src/view/debug/tuning_menu.ts`, Rickashay's,
  Asteroid Breaker's `src/view/debug_tuning.ts` and Brick Fuzz Pop's
  `src/view/debug/debug_tuning.ts`, move into `@fz/core/tuning`. They go there
  rather than into `@fz/game-ui`, since every copy lives in a game's view, and
  `phaserGameLayers()`' fence keeps `@fz/game-ui` out of a view. Fuzz Flux and
  House of Loom adopt them; the menu's loader stays in each game (§3.5); each of
  the other three adopts the words where its copy means the same, and keeps its
  own where it doesn't, which the report lists: Rickashay takes only
  `roundedTo()`, and Asteroid Breaker and Brick Fuzz Pop keep their own words,
  since adopting them grew their main chunks.
- **Owns:** `lib/core/src/tuning.ts` and its spec, and each adopting game's
  tuning-menu file.
- **Adds to:** `.agents/skills/fuzzley-ui/references/core.md`.
- **Done when:** each adopting game's debug menu shows the same lines (its specs
  unchanged), and its main chunk is no larger, since the menu loads on demand.

#### LM. Blinks, board shakes and easings (5 commits)

- **Builds:**
  - A blink's timing by id: whether a fuzzball with an id is mid-blink at a
    time, given a blink's length and the shortest and longest wait between
    blinks, drawn with `hashShareOf()`, in `@fz/core/motion`, from Fuzz Flux's
    `src/view/idle/blinks.ts`, which adopts it, its blinks falling at the same
    moments as before. Fuzz Dump is its second user; House of Loom's blinks
    aren't drawn by id, and stay its own (§3.5).
  - A camera shaken by a `Shift`, in whole device pixels, in `@fz/phaser/scene`,
    from Fuzz Flux's `src/scene/painters/board_shake.ts` and `@fz/brick-wall`'s
    `src/scene/camera.ts`. Both adopt.
  - The named easings Fuzz Flux's `src/view/timeline/math/easing.ts` and House
    of Loom's `src/view/moment/easing.ts` both define and compute alike,
    `linear` and `out`, as `SHARED_EASE` in a new `@fz/core/easing`, beside
    `@fz/core/keyframes`. Each keeps any easing only it has.
- **Owns:** `lib/core/src/motion.ts`, `lib/core/src/keyframes.ts`, a new
  `lib/core/src/easing.ts`, and their specs, `lib/phaser/src/scene/` (the
  shake's file), and the adopting files named above.
- **Adds to:** `lib/core/package.json`, `lib/phaser/package.json`,
  `.agents/skills/fuzzley-ui/references/core.md`,
  `.agents/skills/phaser-core/references/library.md` and `scene-lifecycle.md`.
- **Done when:** the adopting games' pinned feel, timelines' specs and
  screenshots pass unchanged.

#### Q0. The lifts' gate pass (about 2 commits)

The orchestrator runs the `simplify` skill and the `code-review` skill (at
`high`) over `origin/main..fuzz-dump-lift`, and gives what they find to a fresh
worker as one package. Then **G0**: merged into `main` and pushed by
`merge-to-main` (§6.8).

### 5.2 Phase 2: the game (on `fuzz-dump`)

Paths in this phase are the game's, relative to `frontend/games/fuzz-dump/`,
unless they start with `frontend/`, `docs/`, `.agents/` or `.github/`.

#### K1. The workspace (6 commits)

- **Waits on:** nothing. It runs beside Phase 1, from `origin/main`.
- **Builds:**
  - The workspace, copied from Snake (`frontend/games/snake/`) as
    `frontend/games/AGENTS.md` says: name `fuzz-dump`,
    `gameConfig({ port: 9010, name: "Fuzz Dump" })`, the page's title, meta and
    JSON-LD, the storage keys of §4.6, the bug report's tag `fd1`, the README.
    Snake's rules, view, scene and shell are cut down to an empty tray on the
    board, a bar with the game's name, and the cards, so every check passes.
    Snake's `AGENTS.md` and `CLAUDE.md` are not copied: the game has no rule of
    its own yet.
  - `eslint.config.js` with `phaserGameLayers({ exact: true })` and the view's
    allowance for `@fz/style/fuzzball`, as Fuzz Flux's has; the Vitest projects
    `pure`, `sim` and `dom`, as Fuzz Flux's; floors for each layer set low until
    G1 (T1 raises them).
  - `tools/check-words.mjs` and its spec (C20). From this commit on, every
    commit of the build passes it.
  - The catalog: `frontend/site/games.json` (after `brick-fuzz-pop`, as its keys
    are in order), the entry in `frontend/site/src/app/provider/games.ts` (C17,
    after Fuzz Flux's), the `falling-blocks` tag in `provider/tags.ts`, and the
    lines in the repository's `README.md` and `docs/operations.md` that list the
    games. `games.json`'s order gives `yarn dev:all`'s ports, so the games after
    Fuzz Dump each move up one; the README's dev lines say so.
  - `tools/check-layout.mjs` cut down to the empty tray's board, so the build's
    layout check passes; T1 writes the real one.
- **Owns:** `frontend/games/fuzz-dump/` (passing each folder to its owner as it
  lands), the catalog lines named above.
- **Adds to:** `frontend/site/games.json`,
  `frontend/site/src/app/provider/games.ts` and `tags.ts`, `README.md`,
  `docs/operations.md`.
- **Done when:** `yarn verify:changed` passes, the site lists the game as "In
  development" with an empty tray behind its link, and `check-words.mjs` finds
  nothing.

#### K2. The contracts (6 commits)

- **Waits on:** K1 (the workspace), G0 (`@fz/core/grid`, the kinds).
- **Builds:** the types of §4.3 and §4.4, each in the file of the folder that
  will own it, with the stand-ins §4.4 lists, and
  `src/testing/stand_ins.spec.ts`. The shapes' data in full
  (`src/rules/clumps/shapes.ts`: the 9 shapes, their kinds, boxes and cells as
  `engine.mjs` has them, and the levels they arrive at). The records' shape
  (C14). The shell's `GameService` with its public face (its signals: the
  `ShownGame`, the card, the line, `canPocket`, `canShake`, the outcome; its
  methods: `newGame()`, `pause()`, `resume()`, `command()`) on a stand-in game
  that shows the empty tray, and the scene's options (`FuzzDumpSceneOptions`).
  It decides no rule and no look.
- **Owns:** every file it creates, each passing to the package that owns its
  folder once K2 lands.
- **Done when:** every layer builds against the contracts, the stand-ins run in
  the page, and each contract has a doc comment that says what it is for.

#### R1. The rules, ported (13 commits)

- **Waits on:** K2 (the rules' types).
- **Builds:**
  - `clumps/`: `turned()`, `distinctTurns()`, `nudges()` (1 left, 1 right, 1 up,
    up and left, up and right, and for a stick 2 left, 2 right and 2 up), from
    `engine.mjs`.
  - `tray/`: `fits()`, `fullRows()`, `groups()`, `looseFall()`, `rowFall()`,
    `clearFull()`, `holes()`, `heights()`, and `landingOf()`: how far the clump
    would fall, the fuzzballs it would come to rest on, and whether it would
    leave no empty square under itself, for the landing tell. `groups()` finds
    groups in the sketch's order (from the floor up, left to right), since
    `looseFall()` lets them fall in that order.
  - `crowd/`: the crowd's deal (a new set joins when those left are all one
    shape; new shapes join as their level comes), the hidden next shape, and
    `waitingOf()`'s counts.
  - `game/`: `newGame()`, `move()`, `turn()`, `fall()`, `fallRoom()`, `drop()`,
    `rest()`, `usePocket()`, `canShake()`, `shake()`, `levelFor()`, the points
    and static of a wave and of a shake, the fall times as a table (C4), the
    fuzzballs' ids (C18), `shownGame()`. The `Game` record is changed only by
    these functions; everything else reads `ShownGame` or `Readonly` types.
  - `beats/`: `beatsOf(record, timing)`, every number it reads a `Timing`'s
    (`src/rules/timing.ts`, pinned as `PINNED_TIMING`, C9), ported from
    `view.mjs`'s `lock()`, `clear()`, `fallAll()`, `shake()` and `nodOff()`
    arithmetic and `feel.mjs` (C4), with the design's five figures as specs,
    and the group fall times as a table.
  - `docs/fuzz-dump/sketch/golden.mjs` (C1), and `golden/` with what it writes:
    40 games (10 seeds for each of the sketch's 4 players), each with every move
    and every record; and for 20 seeds a player, the rows, clumps and shakes
    each game came to. `src/testing/golden.ts` replays them;
    `golden/golden.spec.ts` holds the port to them.
  - `src/testing/board_picture.ts`: a tray from rows of digits, as
    `mocks/scenes.mjs` writes boards, and back; the 13 boards of `scenes.mjs` as
    fixtures, each with what the design says happens on it, written by hand.
  - A mutation pass over what it owns in `src/rules/`, as Fuzz Flux runs its
    own, and specs for what survives (§6.6).
- **Owns:** `src/rules/timing.ts`, `src/rules/clumps/`, `tray/`, `crowd/`,
  `game/`, `beats/`, `golden/`; `src/testing/golden.ts`, `board_picture.ts` and
  the scenes' fixtures; `docs/fuzz-dump/sketch/golden.mjs`.
- **Done when:** every golden game replays record for record; the five figures
  hold; the rules' coverage is 100% of lines and functions and 99.5% of
  branches; no mutant survives without a spec or a reason.

#### R2. The clock (11 commits)

- **Waits on:** R1 (the game's functions and the beats).
- **Builds:**
  - `play/`: the field `FieldPlay` steps (C4): the game, its timers and its
    `EventLog`. Each frame's commands are taken at its first step. The timers,
    in steps: the fall by level (C4's table), Move down every 45 ms while held,
    the settle of 500 ms, started again by a move or a turn up to 12 times, and
    only by one made while the clump was on the pile, as `play.mjs`'s
    `stirred()` has it; a held move after 167 ms and then every 33 ms, as
    `play.mjs`'s `keys()` counts them; the wait of 90 ms before a clump falls;
    the pile busy until the beats say. Drop and Shake kept while the pile is
    busy. Relaxed (C4). The pile near the rim, said once going in and once
    coming out. Levels and new shapes. The end: no room to come in, or a clump
    at rest reaching above the sky.
  - The clock's numbers, added to `src/rules/timing.ts` (C9).
  - `src/testing/replay.ts`: a game played from commands at steps, and replays
    written by hand for each timer and each rule of the busy pile, each with the
    outcome the design gives.
  - `run/`: the saved game (C15) and its reader, which drops what it can't
    trust; the reported game for a bug report; and the words said for each event
    (`describe.ts`: "Tee", "2 rows, 600 points", "Chain, 2 rows, 1,200 points",
    "Shake ready", "Level 2, new shapes", "Level 4", "Game over"), by the
    `player-text` skill.
- **Owns:** `src/rules/play/`, `src/rules/run/`, `src/testing/replay.ts`.
- **Adds to:** `src/rules/timing.ts` (the clock's numbers).
- **Done when:** every replay ends as written; a game saved at any rest and
  taken up plays on to the same end as one never saved; coverage as R1's; its
  mutation pass done as R1's (§6.6).

#### B1. The players and long games (6 commits)

- **Waits on:** R1 (the rules; the players' figures in `golden/`).
- **Builds:** the sketch's players (`bots.mjs`: their cost, the places they
  weigh, their choice, their shakes, their dice) in `src/testing/players/`, held
  to `golden/`'s figures game for game; and the `sim` project's long games: over
  1,000 games of seeded players, the crowd always shows 2 shapes or more, no row
  is full at rest, ids are never reused, the tray at game over is the tray
  before it, and Waiting's counts never depend on the next shape (C19). A
  benchmark of how long a step and a rest take, in `src/testing/benchmarks/`,
  without coverage.
- **Owns:** `src/testing/players/`, `src/testing/benchmarks/`, the long games'
  specs.
- **Done when:** the players' figures match the sketch's for every seed, and the
  long games pass in under two minutes on the devbox.

#### A1. The art (10 commits)

- **Waits on:** K2 (the frames' names and stand-ins), G0 (the kinds, the tufts).
- **Builds:**
  - `art/`: every frame the scene bakes: each kind at rest and with fur on end,
    filling 0.985 of the square, from `@fz/phaser/fuzzball`; the eyes in each
    face the game uses (`rest`, `blink`, `eep`, `happy`, `sleepy`), and worry,
    `eep`'s eyes under the game's own brows (C3), and each look, baked apart so
    the scene moves them, as Fuzz Flux bakes its eyes; the tray's floor, rails,
    rim dashes and lanes; the rails' sparks from `staticSparkCommands()`; the
    static's bolt along a row with its spark at the head, jagged by `hashOf()`
    over the wave, as the design draws it; the tufts. Each frame's name from one
    list, and the atlas's size held by a spec at the largest scale a layout asks
    for (no wider or taller than 2,048 px).
  - Each clump's picture for the shell, from the same commands (`svgImageOf()`),
    in the palette in use (C11).
  - `colors/`: the kinds' inks from `@fz/phaser/fuzzball` by place; the board,
    lanes, lit lanes, rails, rim and static from the palette's roles (C8);
    `contrast.spec.ts`, every color the player must tell from what it lies on at
    3:1 in all four palettes; and the kinds' distances from each other in each
    palette, measured as `docs/fuzz-dump/art/sight.md` measures them, pinned.
- **Owns:** `src/view/art/`, `src/view/colors/`.
- **Done when:** no art stand-in is left; the contrast spec passes in all four
  palettes; a sheet of every frame in each palette, which the worker draws and
  doesn't commit, has been looked at, and its report says what it saw.

#### V1. The layout and the frame (6 commits)

- **Waits on:** K2, R1 (the 13 boards' pictures, and the rules that make random
  states).
- **Builds:** `board/`: `layoutOf()` (§4.4), by `fitCells()` for 8 by 16 squares
  inside the rails and above the floor; `frameOf()`, which joins the game, the
  layout, the timelines' samples and the life's moods into the `Frame` (§4.4);
  the lit lanes (whole columns, rim to floor, under the clump); the rails' fill
  from the static; and the specs of C19's first and third points.
- **Owns:** `src/view/board/`.
- **Done when:** the frame of each of the 13 boards matches what the design's
  pictures show (its places and lanes, by spec), and those specs pass.

#### V2. The motion (13 commits)

- **Waits on:** K2, R1 (the records and the beats), G0 (the easings).
- **Builds:** `timeline/`: `timelineOf()` (C5) for a rest with no clear, a
  clear, a chain, what falls, a shake and the end; the clump's own motions (a
  move glides 63% of the way in 32 ms, a turn shrinks to 88% and springs back in
  110 ms, a landing squashes 20% and springs back in 220 ms, a squeeze squashes
  14% for 160 ms, a new clump glides in from 0.6 of a square above, a settling
  clump breathes 3%); every number of C9 that no beat reads, but the life's, in
  `feel.ts`, pinned by `PINNED_FEEL`, and every one a beat reads taken from the
  timing its rest or shake carries;
  the spec of C19's fifth point; the board's shake (2.5, 5 and 7 px for 3 rows,
  4 rows and a shake, halving every 80 ms, none for 1 or 2 rows); the end (eyes
  close from where clumps come in, 45 ms a square, then 500 ms); Less motion (no
  board shake, no bobbing or tumbling spins, a quarter of the fluff); sound cues
  at their times; a limit on how many tufts play at once; `sampleAt()`. Each
  wave starts where R1's beats say, and a spec holds every timeline to end by
  `readyAfterMs`.
- **Owns:** `src/view/timeline/`.
- **Done when:** the timelines of the design's storyboards (`a-row`,
  `four-rows`, `cut-loose`, `a-chain`, `the-shake`, `game-over`) hold the times
  their pictures are captioned with, by spec; coverage is 100% of lines.

#### V3. The pile's life (8 commits)

- **Waits on:** K2, R1 (`landingOf()`, the tray), G0 (the blink).
- **Builds:** `life/`: `moodsOf()` and `remember()` (C6), each mood of the
  design's table, with the timeline's faces first; the landing tell (look up,
  12% taller, bob, smile at a snug fit; with Less motion, look up and smile
  only); worry in the top 2 rows within 3 rows of the rim; dozing after 18 s
  under 2 others, none for 4 s after a shake; blinks by LM's timing, 120 ms
  every 3 to 8 s.
- **Owns:** `src/view/life/`.
- **Done when:** the design's `where-it-lands`, `looking` and `near-the-rim`
  storyboards' moments give the faces they show, by spec.

#### V4. The input (7 commits)

- **Waits on:** K2 (the commands).
- **Builds:** `input/`: the keys of the design's table and `RUN_KEYS`, a held
  move as hold and let-go, Ctrl pressed alone as Turn back (C10); `SwipeReader`
  (C10's numbers in `touch.ts`, pinned by `TOUCH_FEEL`); `ColumnTapReader`; the
  buttons' commands; Flick to drop as a switch it is handed.
- **Owns:** `src/view/input/`.
- **Done when:** a spec for each row of the design's controls table, and for
  each threshold just under and just over.

#### N1. The sounds (10 commits)

- **Waits on:** K2 (the `SOUNDS` stand-in, the events and the cues), G0 (the
  sound build's steps, the shares).
- **Builds:** the 29 recipes of `docs/fuzz-dump/sound/sounds.mjs` on
  `@fz/dev/synth`, in `tools/sounds/`, with `voices.mjs` for the shapes it lacks
  (C7); `tools/build-sounds.mjs` on LS's steps, writing the sprite as Ogg and
  AAC into `src/scene/sounds/`; `tools/sounds/measures.json` pinned from the
  port, with `tools/build-sounds.spec.ts` holding each sound to it and to the
  design's bounds; the sound lab (`gameConfig({ soundLab: true })`,
  `tools/sound-lab.ts`) with the design's 4 reels as its scenes;
  `src/view/sounds/`: `SOUNDS` and which event or cue plays which, the chain's
  rise by `ladderCentsOf()`.
- **Owns:** `tools/sounds/`, `tools/build-sounds.mjs` and its spec,
  `tools/sound-lab*`, `src/scene/sounds/`, `src/view/sounds/`.
- **Adds to:** `vite.config.ts` (the sound lab).
- **Done when:** every sound keeps its bounds; the sprite is no larger than 250
  KB in each format; the reels play in the lab; the report says how each sound
  compares with the design's own (`docs/fuzz-dump/sound/measures.md`).

#### S1. The scene (13 commits)

- **Waits on:** R2 (the field), V1 (the layout and the frame), V2 (the
  timelines).
- **Builds:** `src/scene/`: `makeFuzzDumpScene(options)`, a `HostedScene` under
  `uniqueSceneKey()`; the atlas, a `BakedAtlas` over A1's frames, baked again
  for a new palette or scale; the layers; painters for the tray, the pile and
  the clump (a body image and an eyes image for each fuzzball, from a pool), and
  the effects (bolts, sparks, tufts, score lines as pooled `Text` in the page's
  font, the score lines left a stand-in that waits on your word, §4.4); the
  `FieldPlay` stepped each frame; each `rested` and `shook` turned into a
  timeline; the frame drawn; `onFirstFrame()`, the insets,
  `canvasChanged()`, `onContextRestored()`, `rectAttribute()` for the layout
  check; the keys through `onKeyDown()` and `onKeyUp()` to V4's commands, let go
  through `onPlayerAway()`; `src/testing/scene_shell.ts`, a fake shell for
  headless specs (`@fz/phaser/testing`).
- **Owns:** `src/scene/` but `sounds/`, `src/testing/scene_shell.ts`.
- **Done when:** a game plays on keys in the page from its first clump to its
  end; the scene's specs run it headless; the worker has played it on its port
  and says what it saw.

#### S2. The scene's life, touch and sound (8 commits)

- **Waits on:** S1, V3 (the life), V4 (the readers), N1 (the sprite).
- **Builds:** the life drawn (faces, gaze, lift, bob); the pointer through V4's
  readers in the mode the settings hand it; the board's shake by LM's camera
  shake; the sprite through `SpritePlayer`, with `FrameSounds` for many sounds
  in a frame, following Sound on and off; the end handed to the shell once the
  nod-off has played; Less motion and palette changes taken while the game runs.
- **Owns:** what it adds to `src/scene/` (S1's files pass to it).
- **Done when:** the game plays on swipe, on column taps and on keys, with
  sound, in the page; its frame holds under budget (§9) in a full-board chain,
  by the worker's measure.

#### U1. The page (13 commits)

- **Waits on:** K2 (the `GameService`'s face).
- **Builds:** the app component (`fzPlayRoom`, `refocusWhenUncovered()`, one
  announcer, one confirm dialog); the bar (the name, Pause, and the menu with
  How to play, Settings, New game and Sound; Score, Level and Rows as figures,
  with a place for Waiting); the board component (`<fz-phaser-canvas>`, its
  placeholder laid out by `canvasRoom()`, the cards: Start with "Fill a row from
  wall to wall to clear it.", Play and How to play; Paused with Resume and New
  game; the 3, 2, 1 of C13); the line under the board (C12); the result card
  (`<fz-result-dialog>`: "Game over" or "New best", the score, rows, level and
  best, New game); the settings' service (every switch of §4.6, Less motion by
  `lessMotionOf()` and `followLessMotion()`); the page's layout in every shape a
  game takes; the styles.
- **Owns:** `src/app/app.component.*`, `src/app/bar/`, `src/app/board/`,
  `src/app/result/`, `src/app/settings/settings.service.ts`,
  `src/app/play/countdown.ts`, `src/app/styles/`.
- **Done when:** with the stand-in game, every card, the bar and the line show
  and are spoken as the design says, in every shape, by spec and by the worker's
  look.

#### U2. The run (9 commits)

- **Waits on:** R2 (the clock, the saved game, the words).
- **Builds:** `src/app/play/game.service.ts` on `RunLifecycle`: a new game asks
  first through `mayLoseRun()`; pause and resume, resume through the countdown;
  the commands of the shell's buttons; the outcome; the session that gives the
  scene its options and reads its events into the shell (`board_session.ts`);
  the saved game's service (`keepSaved()`, taken up paused); what the announcer
  says for each event (R2's `describe.ts`); the records' service (C14), on K2's
  shape, written at the end; Relaxed turned on in a game, asked first (C14).
- **Owns:** `src/app/play/` but `countdown.ts`,
  `src/app/stats/records.service.ts`.
- **Adds to:** `src/main.ts` (providers).
- **Done when:** a game saved, reloaded, taken up and played on ends as one
  never saved (a spec over the replays); every event's words are said once.

#### U3. The controls (9 commits)

- **Waits on:** U1 (the board and the bar), A1 (the clumps' pictures).
- **Builds:** `src/app/controls/`: Pocket and Shake under the board (C11), 56 px
  tall, Pocket dim until it can be used, Shake with its meter and its words; the
  touch buttons of the Buttons mode (← → ↓ repeating while held, ↻ Turn, ↺,
  Drop), keeping their keys with `fzKeepKeys` and handing the focus back;
  Waiting (C11), in the bar where it fits and under the board where it doesn't,
  drawn from the counts alone.
- **Owns:** `src/app/controls/`, `src/app/waiting/`.
- **Adds to:** `src/app/app.component.html` and `src/app/bar/bar.component.html`
  (a place each).
- **Done when:** every control is reached and worked by keys and by a screen
  reader, and laid out in every shape, by spec and by the worker's look.

#### U4. Settings, How to play, history, the bug report, the debug menu (10 commits)

- **Waits on:** U1 (the drawer's place, the settings' service), R2 (the reported
  game), V2 and V4 (the feel's and the touch's numbers its sliders tune).
- **Builds:** the settings component (Sound, Less motion, the palette picker,
  Relaxed with its line, Touch as Swipe, Tap a column or Buttons, Flick to
  drop); How to play (`<fz-help-dialog>`: the design's three paragraphs, then
  the controls' table, two columns on a phone, the keys and the touch chosen,
  then Pocket, Score and Chains), by the `player-text` skill; Clear history
  (`provideGameHistory()`); the bug report's source (`fd1`); the debug menu
  (LD's words, and a loader of its own as Fuzz Flux's), its sliders over
  `PINNED_TIMING`, `PINNED_FEEL`, `TOUCH_FEEL` and, as a group of its own,
  `PINNED_LIFE_FEEL`, and the report loader.
- **Owns:** `src/app/settings/settings.component.*`, `src/app/help/`,
  `src/app/stats/history.ts`, `src/app/bug_report/`, `src/app/debug/`,
  `src/view/debug/`.
- **Done when:** each setting changes the game while it runs; How to play
  matches the design's words; a report loads back into the game.

#### T1. The checks and the scripts (7 commits)

- **Waits on:** S2, U2, U3.
- **Builds:** `tools/check-layout.mjs` for this board, at every shape: the
  tray's squares inside the canvas, at least the floor of each shape (26 px
  roomy and on a phone upright, 21 on a phone on its side, 18, 14 and 14 on a
  small phone upright for Swipe, Tap a column and Buttons, 16 on a small phone
  on its side, 14, 10 and 10 on the smallest phone); Pocket and
  Shake at least 56 px tall and in view; Waiting inside the bar or under the
  board; nothing over the line under the board. `tools/capture-screenshots.mjs`
  (the catalog's `thumb.webp` and `preview.webp` from one of the 13 boards, set
  up through the game's script API, in a palette chosen against its row's
  neighbours); `src/testing/script_api.ts`, `screenshot_api.ts` and
  `kept_run.ts`, with no `report_api.ts`, as no script reports anything;
  `check-report` passing for the game; the floors raised to a little under the
  suite's figures; the game's README.
- **Owns:** `tools/check-layout*`, `tools/capture-screenshots*`,
  `src/testing/*_api.ts`, `src/testing/kept_run.ts`, `vitest.config.ts`'s
  floors, the game's `README.md`.
- **Done when:** `check:layout` and `check-report` pass, the screenshots are
  taken, and the test part "the rest" in CI takes no longer than the slowest
  part (else T1 says by how much, for F3).

#### Za. The game's gate pass (about 3 commits)

Once every Phase 2 package has landed, B1 and U4 among them: as Q0, over
`origin/main..fuzz-dump`, with `stand_ins.spec.ts` keeping S1's stand-in for
the score lines and the chain's mark, which wait on your word, and
`check-words.mjs --commits origin/main..fuzz-dump` clean. Then **G1, Demo 1**:
merged and pushed (§6.8). The game is live, marked "In development".

### 5.3 Phase 3: finishing (on `fuzz-dump`, after G1)

#### F1. Words and access (5 commits)

- **Waits on:** G1.
- **Builds:** every word a player reads or hears, checked against the
  `player-text` skill; the game played through with keys alone, with no dragging
  (Tap a column, then Buttons), and with a screen reader's announcements read
  back; focus after every card and dialog; Less motion everywhere; what it
  finds, fixed.
- **Owns:** `src/app/` and `src/rules/run/describe.ts`; it may add to
  `src/view/` and `src/scene/` (an announcement, a key) for an access fault,
  saying which in its report, and changes nothing else there.

#### F2. Speed and the bundle (5 commits)

- **Waits on:** G1.
- **Builds:** by the `phaser-canvas-performance` skill: the frame's time in a
  full-board chain, a shake of a full tray and the end, at the budgets of §9; no
  garbage in a steady frame; the chunks, the atlas and the sprite against their
  budgets; what it finds, fixed.
- **Owns:** `src/scene/` and `src/view/`, for speed, saying what it changed in
  its report; it changes nothing in `src/app/`.

#### F3. Health, and the game's rules for agents (5 commits)

- **Waits on:** F1, F2.
- **Builds:** the `simplify` skill over the whole game, and what it finds; the
  game's `AGENTS.md` (with a `CLAUDE.md` beside it) holding only rules an agent
  would get wrong without them: the golden games are the oracle and are never
  written again to pass; `PINNED_TIMING`, `PINNED_FEEL`, `PINNED_LIFE_FEEL` and
  `TOUCH_FEEL` change only at your word; the six kept-out specs and
  `check-words.mjs` are never eased; a `fuzz-dump-testing` skill if one earns
  its place; the game's name in the skills that list games (`phaser-core`'s
  games laid out as Snake is, `player-text`'s word lists); its own CI part if T1
  found the need, by the `github-actions-ci-cd` skill, with every `run:` block
  passing `bash -n`; the README's list of the game's own pieces that a library
  may take later (§3.4) and the three timelines (§3.5).
- **Owns:** the game's `AGENTS.md`, `CLAUDE.md`, `.agents/skills/`, `README.md`;
  adds to `.agents/skills/phaser-core/SKILL.md`, `.agents/skills/player-text/`,
  `.github/workflows/verify.yml`.

#### F4. Pictures and "As built" (4 commits)

- **Waits on:** F3.
- **Builds:** the catalog's pictures retaken; "As built" at the top of this
  plan, its figures from the commits' bodies (§11); the line under the design's
  title brought up to date.
- **Owns:** `public/docs/screenshots/fuzz-dump/`, this file.

#### Zb. The last gate pass (about 3 commits)

As Za, over `origin/main..fuzz-dump`. Then **G2**: merged and pushed. The game
stays "In development" until you take the mark off.

---

## 6. Running it

### 6.1 Before it starts

- **This file is on `main`,** reviewed and pushed, as you asked.
- **Measure it:** `/measure start fuzz-dump`, and `/measure stop` once G2 is
  pushed. The start prints the share of the week used. The build's 220 commits
  want 42% to 68% of a week (§1), more than this week has left, so it runs on
  through the reset (§7.3), as the last builds did.
- **The agent types** `build-worker` and `commit-reviewer` are offered in this
  repository's sessions. If either is missing, the skill's way out is taken and
  written into every brief.
- **Two integration branches, from `origin/main`,** each in its own worktree,
  installed (`yarn install --immutable` from `frontend/`, then
  `node .agents/link-claude-skills.mjs`): `fuzz-dump-lift` in
  `.claude/worktrees/fd-lift`, and `fuzz-dump` in `.claude/worktrees/fd-game`.
  Only the orchestrator moves them.
- **The log** is `.claude/build-log.md` in `fd-game`, as the skill keeps it
  (§7).

### 6.2 Slots and order

Four workers at once, five where five are ready and none waits on another. Each
package starts the moment its waits have landed and a slot is free, in this
order of priority where several are ready: the longest chain first (K2, R1, V2,
S1, S2, T1), then whatever unblocks most.

1. **At the start,** five ready: LK, LG, LS, LD, LM. K1 takes the first slot
   that frees.
2. **When all five lifts have landed:** Q0, then G0 pushed. The orchestrator
   rebases `fuzz-dump` (K1) onto the new `origin/main`.
3. **After G0 and K1:** K2.
4. **After K2:** R1 first, then A1, U1, N1 and V4 as slots free.
5. **After R1:** V2 and R2 first, then V1, V3 and B1.
6. **After R2:** U2; and S1, once V1 and V2 have landed too.
7. **After U1:** U3 (once A1 has landed) and U4 (once R2, V2 and V4 have).
8. **After S1:** S2, once V3, V4 and N1 have landed.
9. **After S2, U2 and U3:** T1. Once T1 and every other Phase 2 package have
   landed: Za, then G1.
10. **After G1:** F1 and F2 side by side, then F3, F4, Zb, G2.

A slot with nothing ready stays empty: no package starts before what it takes
from another has landed.

### 6.3 Ports

The game's own dev server is 9010 (K1). A worker that looks at the page runs it
on its slot's port with `--strictPort`: 9121, 9122, 9123, 9124 or 9125. None is
check-report's 9113 or another game's.

### 6.4 Who owns what

Each package's section in §5 names what it owns and what it may add to. Overlaps
are settled so:

- **K2's files pass to their folder's owner** as K2 lands. **S1's pass to S2:**
  the two are a chain, not one package, since together they pass the skill's 15
  commits.
- **`src/rules/timing.ts`** is R1's; R2 only adds the clock's numbers.
- **Skill references** (`.agents/skills/*/references/*.md`) are added to by
  several lifts at once, each a line or a paragraph of its own; a collision
  there is settled at the rebase (§6.7) by keeping both.
- **Library `package.json` exports** are added to, one entry each.
- **Fuzz Flux** is touched by all five lifts, and House of Loom by three (LS,
  LD, LM), each in files of its own (LK the art and inks, LG the grid's squares,
  LS the sound build, LD the debug menu, LM the blinks, the board shake and the
  easings). Their importers' import lines are the only lines two lifts may both
  change, settled at the rebase.
- **The game's `src/main.ts`** is K1's, then U2's, which adds providers; no
  other package edits it.
- **`vite.config.ts`** is K1's; N1 adds the sound lab.

### 6.5 The briefs

Each brief is the skill's template (its §3), filled from this file:

- **The package's section,** quoted whole, with each call of §2 it cites quoted
  too, and the contracts of §4 it touches.
- **Rules first:** for a lift, the `AGENTS.md` of each library and game it edits
  (`frontend/lib/<name>/AGENTS.md`, `frontend/games/fuzz-flux/AGENTS.md` and so
  on); for a game package, `frontend/games/AGENTS.md`, and the game's own once
  F3 writes it; `frontend/AGENTS.md` for the site's lines.
- **Skills,** by package: `fuzzley-ui` for every lift and shell package,
  `phaser-core` for LK, LM, A1, S1 and S2, `phaser-canvas-performance` for S1,
  S2 and F2, `angular-developer` and `angular-testing` for U1 to U4,
  `web-game-accessibility` for U1, U3, U4 and F1, `player-text` for R2, U1, U3,
  U4 and F1, `github-actions-ci-cd` for F3.
- **Rules that bear,** quoted from `.agents/AGENTS.md` and the layers' files
  where the package touches what they govern, as the skill asks.
- **The kept-out words:** every brief says the classic game's name, its first 4
  letters and its last 4 appear in nothing it writes, commit messages included,
  and that `node tools/check-words.mjs` in the game checks it. No brief holds
  the words.

### 6.6 Mutants

R1 and R2 each end with a mutation pass over the files they own in `src/rules/`,
as the `brick-wall-testing` skill's "The Mutation Pass" says: from `frontend/`,
`yarn mutants games/fuzz-dump <list>`, the list a file kept outside the
repository. A mutant that survives gets a spec that kills it, or is named in the
report as one no spec can tell apart, with why. No other package runs mutants.

### 6.7 Landing

By the skill's §6, with one step more: before the fast-forward, the orchestrator
runs
`node tools/check-words.mjs --commits <integration branch>..<package branch>`
from the game's folder, and sends back a package whose messages hold one of the
words. On `fuzz-dump-lift`, where the script doesn't exist yet, it searches the
messages by hand for the same three fragments, built from character codes as the
script builds them.

### 6.8 The gates: merged, pushed, and on to the next

Each gate:

1. **Its gate pass** (Q0, Za, Zb) has landed: `simplify` and `code-review` at
   `high` over the phase, what they found fixed, the commits' messages checked
   for the kept-out words, and `docs/fuzz-dump/` searched for them by hand
   (C20).
2. **Merged and pushed by `merge-to-main`:** rebased onto `origin/main`,
   `yarn verify:full` (which takes the machine, so it waits its turn in the
   queue), pushed as a fast-forward, the Verify run watched to its end (a job
   that fails as the known flakes do is run again once), and the live site
   looked at once `promote` has moved `live`.
3. **The phone page** (a private Claude Doc) gains what the gate brought, what
   to try, and the calls still open.
4. **The next phase starts** as soon as the push is in. After G0, `fuzz-dump` is
   rebased onto `main`. No gate waits for your feedback; what you send back
   later becomes numbers or a package.

You said to merge this plan and go on to build it. The plan reads that as your
word for its three pushes as well, as for the last three builds. If you'd rather
a gate wait for you, say so, and each push will stop and ask.

---

## 7. Stopping and starting

### 7.1 The log

`.claude/build-log.md` in `fd-game`, which git ignores, as the skill keeps it: a
line for each package started and landed, each collision and how it was settled,
each decision a worker took where this file left a point open, each tip noted
before a rebase, each gate, and the week's reading at each gate. "As built"
takes its figures from the commits' bodies, not from the log.

### 7.2 What a stop leaves

A stop at any point leaves the integration branches, each package's branch and
worktree with its commits, and the log. Nothing is lost but a worker's work
since its last commit. A stop between gates leaves `main` as the last gate
pushed it.

### 7.3 Starting again

1. Read the log's last lines, and `git log --oneline` of `fuzz-dump-lift` and
   `fuzz-dump` past `origin/main`.
2. `git worktree list`: each package worktree is a package started and not
   landed. Its branch's commits past its integration branch are what it did.
3. For each: a fresh worker takes up the worktree, its brief the package's own
   with where the last one stood (its commits, any `amend!` waiting, any review
   not answered).
4. `/measure start fuzz-dump` again in the new session, as a run of its own.
5. If the weekly allowance ran out, wait for the reset (Wednesdays, 02:00 UTC),
   then go on as above.

---

## 8. Practices, layer by layer

The house's rules hold everywhere; these are the ones each layer leans on, and
the briefs quote them.

### TypeScript, everywhere

- Google's TypeScript style; no `as any`; explicit return types on what is
  exported; `readonly` for data not meant to change; a union of ids from its
  list (`as const satisfies`); an optional property left out, never set to
  `undefined` (`exactOptionalPropertyTypes`).
- Names say what a thing is in the game's words: clump, tray, row, pile, rim,
  pocket, shake, crowd, static, beats. No genre jargon, and none of the kept-out
  words.
- A doc comment opens with one sentence, as `.agents/AGENTS.md` says, and says
  no more than a caller needs.

### The rules

- Plain functions over plain records, importing `@fz/core` alone, with exact
  arithmetic (no `Math.pow`, no `**`, no `Math.random`, no `Date.now`): what is
  played is the same on every engine and every replay.
- The `Game` record is changed in place, only by the rules' own functions, as
  the sketch does; everything outside the rules reads `ShownGame` or `Readonly`
  types. A function that can't do what it was asked returns `false` or `null`,
  as the sketch's do; a square off the tray, which no play reaches, throws a
  `RangeError`.
- A rule is written once: the shell, the view and the specs ask the rules
  (`fits()`, `landingOf()`, the waiting counts) rather than working it out
  again.
- The committed fixtures are the oracle (C1); a spec never holds the rules to
  themselves.

### The view

- Plain TypeScript, no Phaser, no Angular: what to draw, where and when, as
  data. Every number of the feel lives in `feel.ts`, `life_feel.ts`,
  `touch.ts`, the art's `FILL` or the rules' timings, never in a function's
  body.
- Every draw that looks random is `hashShareOf()` or `hashOf()` over a
  fuzzball's id and a salt named for what it draws, so the same moment looks the
  same in a replay, a screenshot and a spec.
- The view's timeline and the rules' beats agree by construction (C4, C9): a
  wave's start is read from the beats, and every duration a beat counts from
  the `Timing` its rest or shake carries, never worked out again.

### Phaser 4 (the `phaser-core` and `phaser-canvas-performance` skills)

- The scene only draws the view's frame: no rule and no look is decided there.
  It imports Phaser from `phaser`, never the global.
- One atlas, baked from the view's frames by `BakedAtlas`, baked again only for
  a new palette or scale, every image retaking its frame; images and texts from
  pools, made once, so a steady frame makes no garbage.
- Nothing in `update()` may throw: an error in a frame stops Phaser's loop and
  freezes the canvas, so a fault is caught where it can be reported, and a spec
  drives every path of a frame.
- Everything a scene follows is let go when it ends (`whenSceneEnds()`), and
  everything drawn at run time is drawn again after a lost context.
- The keys come through `onKeyDown()` and `onKeyUp()`, and held keys are let go
  through `onPlayerAway()`.

### Angular and Sass

- Signals and `computed()` view models; templates bind, they don't compute; a
  `@switch` over a union ends in `@default never;`.
- The libraries' pieces first: `<fz-dialog>`, `<fz-result-dialog>`,
  `<fz-help-dialog>`, `<fz-settings-drawer>`, `<fz-choice-list>`,
  `ConfirmService`, `AnnouncerService`, `<fz-icon>`, `.fz-button`.
- Colors and sizes from `@fz/style`'s tokens; breakpoints by name; Sass modules;
  nesting no deeper than three.
- Visible state is announced state: Pocket's dimness is `aria-disabled`, the
  touch mode's choice `aria-checked`, the meter's fullness in Shake's name.
- Nothing the bar is wrapped in takes a `transform`, `filter` or the like
  (`frontend/games/AGENTS.md`).

### The libraries

- The `fuzzley-ui` skill's "Changing a library", or `phaser-core`'s for
  `@fz/phaser`, before any change; the reference updated in the same commit;
  everything shared carries `fz`.
- A lift keeps its adopters exactly as they were (C21).

### Specs (Vitest, Testing Library)

- Arrange, act, assert; one behavior a test; real objects before mocks; state
  before interactions; each spec can fail, and where that isn't plain, the code
  is broken to watch it fail.
- Three projects, as Fuzz Flux's: `pure` (rules, view, scripts), `sim` (long
  games, benchmarks, no coverage), `dom` (the shell, the scene headless).
- Boards as pictures (`board_picture.ts`), games as replays, the sketch's games
  as goldens; a helper shared by specs has a spec of its own.
- No code bends to its specs: where a spec can't run something, the harness
  changes.

### Scripts

- A `tools/` script that a spec imports exports its logic as functions and runs
  only as the file Node started (`import.meta.main`); every type written in
  JSDoc; a script that takes the whole machine waits its turn in the queue.

### Sounds

- Each sound's measures are pinned and its bounds never eased: a sound past its
  bound is retuned (`frontend/games/AGENTS.md`).

### Words

- Every word a player reads or hears follows the `player-text` skill: talk to
  the player, the word on the button, digits, sentence case, no praise words,
  and the design's plain words (clump, row, pile, rim, pocket, shake, waiting).

---

## 9. Checks and budgets

| What                                 | Held by                                                                                           | Bound                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The rules against the sketch         | `src/rules/golden/golden.spec.ts`                                                                 | Every record of every golden game                                                                                                 |
| The players against the sketch       | `src/testing/players/` specs                                                                      | Every figure of every seed                                                                                                        |
| The design's ready times             | `src/rules/beats/` specs                                                                          | 90, 790, 880, 1,470 and 1,560 ms, each rounded up to 10 ms                                                                        |
| The clock's timers and the busy pile | Replays by hand (`src/testing/replay.ts`)                                                         | Each as written                                                                                                                   |
| The feel                             | `PINNED_TIMING`, `PINNED_FEEL`, `PINNED_LIFE_FEEL`, `TOUCH_FEEL`                                  | Changed only at your word                                                                                                         |
| The six things kept out              | C19's specs, and the long games                                                                   | Never eased                                                                                                                       |
| The kept-out words                   | `tools/check-words.mjs`, its spec, each landing and gate; `docs/fuzz-dump/` searched at each gate | None found                                                                                                                        |
| Colors                               | `src/view/colors/contrast.spec.ts`                                                                | 3:1 in all four palettes                                                                                                          |
| Sounds                               | `tools/build-sounds.spec.ts` and `tools/sounds/measures.json`                                     | Pinned measures; under 3% of energy below 200 Hz, under 0.1% above 6 kHz                                                          |
| Coverage                             | `vitest.config.ts`                                                                                | Rules and view as Fuzz Flux's (100% of lines and functions; branches 99.5% and 97%); scene and shell a little under their figures |
| Mutants on the rules                 | `yarn mutants`, R1 and R2                                                                         | None survive without a spec or a reason                                                                                           |
| The main chunk                       | The build, read by F2 and at each gate                                                            | No more than 135 kB gzipped (Fuzz Flux's is 129 kB)                                                                               |
| The scene's and the view's chunks    | The same                                                                                          | No more than 25 kB and 15 kB gzipped                                                                                              |
| Other games' chunks after a lift     | Each lift's report                                                                                | Within 1%                                                                                                                         |
| The atlas                            | A1's spec                                                                                         | No side over 2,048 px at the largest scale                                                                                        |
| The sprite                           | N1's spec                                                                                         | No more than 250 kB in each format                                                                                                |
| A frame                              | F2's measure, by `phaser-canvas-performance`                                                      | Update and draw under 4 ms on the devbox's Chrome in a full-board chain and a full shake; no garbage in a steady frame            |
| The layout                           | `tools/check-layout.mjs`                                                                          | Every shape; squares at least its shape's floor, 26 px down to 10 px; Pocket and Shake at least 56 px tall                        |
| The long games                       | The `sim` project                                                                                 | Under two minutes on the devbox                                                                                                   |

---

## 10. Risks to the build, and what answers them

- **A lift changes another game.** Each is held to C21; one that can't keep it
  stops short, and G0 waits for nothing else.
- **The busy pile and the motion disagree.** They can't: one set of beats places
  both, every number a beat reads has one home (C4, C9), and V2's spec holds
  every timeline to end by its ready time.
- **The real-time rules drift on slow frames.** The 1 ms steps don't drift; a
  frame longer than 100 steps plays slower, which is what a frozen tab should
  do, and the game pauses itself when its page is hidden anyway.
- **The landing tell is too gentle at speed, on a small phone** (the design's
  own risk). The bob, the stretch, the smile and the lit lanes are tuned at
  `?debug` while you play; none draws anything where the clump will land.
- **The touch numbers are first guesses.** They are `TOUCH_FEEL`'s, tuned the
  same way, and you play on your phone from G1.
- **Nobody has heard the sounds.** They keep their measures; from G1 you hear
  them in the game, and a sound you dislike is retuned, its pin moved at your
  word.
- **A kept-out word slips into a message or a name.** The script checks every
  commit at landing and at each gate; a brief never holds the words.
- **The machine runs out of memory.** Heavy checks wait in the queue, as the
  skill says; workers run single specs as they go.
- **The weekly allowance runs out.** The build pauses and resumes after the
  reset (§7.3).
- **The session ends mid-build.** §7.3 picks it up from the branches and the
  log.
- **The name.** "Dump" has a rude slang sense, and no trademark register has
  been searched. Both are yours to weigh before the "In development" mark comes
  off (§11).

---

## 11. Finishing

- **"As built"** goes at the top of this file at F4: what each phase landed,
  with its commits counted from their bodies; where the build departed from this
  file, and why; the budgets as measured; what the `measure` run cost; and a
  list for you.
- **The list for you** holds at least: playing it on your phone (the landing
  tell, swipe, the 3 touch modes); hearing the 29 sounds; the calls of §2.3; a
  trademark search on the name before the mark comes off.
- **"In development"** stays until you take it off.
- **The design and this plan** move to `docs/archive/` at your word. Nothing in
  `frontend/` reads `docs/fuzz-dump/` (C1), but the game's comments, specs and
  testing skill name it, so "As built"'s "Left for later" says what to mend
  first.
- **The branches and worktrees** of the build are deleted once G2 is in, by
  `merge-to-main`'s last step.
