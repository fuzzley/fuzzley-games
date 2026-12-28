# Fuzz Snooze: the implementation plan

Written 2026-12-27, as a companion to [`design.md`](design.md). The design says
what the game is: the flock, the spark, static and the jolt, yawns, tumblers,
the rug, the 20 waves, the look, the sounds and the words. This file says how to
build it:

- the rules you set, for the game and for this plan (Your rules);
- the plan's own calls, which fill what the design leaves open, and the faults
  found in the sketch (§2);
- what moves into the shared libraries first, what the game takes from them as
  it is, and what stays in the game (§3);
- the game's architecture, and the contracts its parts share (§4);
- three phases and their packages of work, with what each owns, what it waits
  for and when it is done (§5);
- how the packages run side by side (§6), how a build stops and starts again
  (§7), the practices (§8), the budgets (§9), the risks (§10) and the finish
  (§11).

**Built** on 2026-12-27, and live on the site since that evening, marked "In
development" until 12-28. [As built](#as-built-2026-12-27), below, says what
each gate landed, where the build left this file, the budgets as measured, what
it cost, and what is left for you. This folder moved to `docs/archive/` on
2026-12-28, and the paths to it below are those it was written with.

Where this file and the design disagree, this file is the newer, and §2 says why
at each point. Paths are relative to `frontend/` unless they start with `docs/`,
`.agents/` or `.github/`. In §4 and in Phases 2 and 3, the game's own paths are
relative to `frontend/games/fuzz-snooze/`.

**What it was written from:**

- The design, read whole, with its sketch (`sketch/`), flocks (`levels/`), page
  to play and its drawing (`mocks/play.mjs`, `mocks/view.mjs`), art, sound
  recipes and words. The design was written without reading the house's code, at
  your word. This plan was asked to reuse that code, so it reads it throughout.
  It reads no game's code from outside the house.
- The house's libraries, and the games that hold something Fuzz Snooze needs:
  Fuzz Dump and Fuzz Flux (the six kinds of fuzzball, drawn with Phaser), Brick
  Breaker and Asteroid Breaker (a field in fixed steps), Snake, House of Loom,
  Rickashay and Brick Fuzz Pop. Three read-only surveys compared their art,
  their shells and tools, and their sounds, piece by piece. §3 is what they
  found.
- The skills a build here runs by: `multi-agent-build`, `commit-review-process`
  and `merge-to-main`, and the last game's plan with its "As built".
- **Three things tried in a scratch copy,** none of it committed:
  - The sketch's rules rewritten in the exact arithmetic a game's rules are held
    to, with timers in whole steps, the house's counted dice and §2.4's faults
    mended. The three bots end where they did (§2.4 has the figures).
  - Recorded games, to size the fixtures: 28 to 37 KB for a full game (C2).
  - The house's kinds drawn with their fur raised by steps, to see whether
    static reads on the pink one (C6).

## As built (2026-12-27)

Built in the three phases of §5, by the `multi-agent-build` skill. The game has
been live since G1. It was marked "In development" until 2026-12-28, when you
took the mark off. Every commit was reviewed as `commit-review-process` says,
and its message gives each finding, taken or left, with why. A message that
names no review had no findings.

| Gate | Commit on `main`        | Commits | The packages, in the order they landed, with their commits                                                                             |
| ---- | ----------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| G0   | 748ab6007               | 34      | This plan 1, LK 3, LP 3, LG 8, LS 4, LC 4, Q0a 6, Q0b 3, and 2 at the gate                                                             |
| G1   | 741fc33f4               | 129     | O1 4, K1 5, K2 5, I1 4, V1 8, N1 6, A1 8, R1 12, U1 9, B1 4, S1 10, R2 5, U2 8, F2 1, U3 6, T1 8, F1 6, Z1 9, Z2 10, and 1 at the gate |
| G2   | the push this row is in | 21      | F5 3, F3 13, F4 4, and this section. Zb found nothing to mend                                                                          |

### Where the build left this file, and why

- **Words, access and speed came before G1,** not after it (F1, F2). Nothing
  else touched what they own, and Za then read their changes with the rest. F1
  also mended quick taps, more than half of which sent up no spark on a 120 Hz
  screen, and that had to be right before anyone played.
- **S1 started before R1 was in,** on the contracts alone, and **T1 before U3
  was,** as its first half needed only the board.
- **Za was four read-only passes,** for faults and for simplicity, over the
  rules with the drawing and over the page with the libraries. Two workers, Z1
  and Z2, then made the changes. The passes found no serious fault in the game.
- **Zb was one read-only pass,** over phase 3's changes in every live game they
  reach. It found nothing to mend.
- **F3 split in two.** F3 kept the lifts. F4 took the game's own health and what
  an agent is told.
- **F5 is new.** You asked for it on 2026-12-27: the result card no longer opens
  over Settings in Snake, Brick Breaker, Asteroid Breaker, Fuzz Dump, Brick Fuzz
  Pop and Rickaashay. Its wait stands still while any dialog is open.
- **The game has no `AGENTS.md` and no testing skill.** Its specs, their
  comments and its README already say what either would. When a recorded game may
  be written again, and how, is in `src/testing/replay.ts`.
- **The lift §3.5 left open was weighed and refused** (F3): the on-screen buttons
  that hand back the focus. So were two found since, the test for a finger or the
  main button and the library's polygon fill. Each is a few lines, and sharing the first
  would have changed what a held Enter does in Fuzz Dump. The README lists seven
  pieces a library may still take.
- **A slide button pressed with no hold sends up a spark too** (F1), where C13
  has it only slide you. A key or a button let go before a frame sees it still
  counts.
- **No spec holds the recorded games to §9's 240 KB.** The 6 games come to
  225 kB, 233 with the bots' figures.
- **A drawn number was added:** `landingMs`, 150. A tumbler that lands on you or
  a napper with no room now glides to its place, where it used to jump there.

### Faults found in code that was already live

- **Esc twice closed a dialog that must stay open** (`@fz/ui`): the result card
  in Fuzz Dump and Solitaire, and Solitaire's list of games on a phone, which then
  never came back. Mended for every game at G1.
- **The image that runs CI moved to Chrome 159,** which draws no WebGL without a
  graphics card unless asked. Mended in `@fz/dev/chrome` at G0.
- **House of Loom's wide Looks button** said it was busy to a screen reader, but
  showed nothing. It shows the arc the round buttons do, from G2.
- **The result card opened over Settings** in the six games F5 names above, until
  G2, and in Sudoku and Minesweeper, until 2026-12-28.

### The budgets of §9, as measured

| What                            | Bound                                                                       | Measured                                                                                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The rules, against the sketch   | Every event of 6 games                                                      | All 6 match, to the bit                                                                                                                                                       |
| The bots, against the sketch    | Every figure of 120 games                                                   | All match                                                                                                                                                                     |
| Mutants on the rules            | None alive without a reason                                                 | 4 alive of 401, each with its reason in R1's or R2's commits                                                                                                                  |
| Coverage floors                 | Rules 100% and 99.5% of branches; view 99 and 96; scene and shell 98 and 94 | Set at rules 100 and 99.5; view 99.5 and 97.5; scene 99 and 97; shell 99.5 and 98.5                                                                                           |
| The sprite                      | 250 KB in each format                                                       | 102 kB as Ogg, 162 kB as AAC                                                                                                                                                  |
| The main chunk, gzipped         | 135 kB                                                                      | 114.7 kB at G1, 114.6 at G2                                                                                                                                                   |
| The scene's chunk, gzipped      | 25 kB                                                                       | 18.2 kB at G1 and G2                                                                                                                                                          |
| A steady frame, update and draw | 4 ms, and no garbage but numbers the engine boxes                           | 0.38 ms at the median. It makes 36 kB of garbage, 20 of it as Phaser draws, mostly the numbers it boxes                                                                       |
| A jolt, update and draw         | 4 ms                                                                        | 0.54 ms at the median and 0.95 at the 95th percentile. **Over once:** the first jolt after a page loads takes about 5.5 ms in its first frame                                 |
| Other games after a lift        | Chunks within 1%                                                            | Each game within 0.03% in all. In phase 3 the debug menus' chunks came to between 1.5% less and 0.7% more, and each game's stylesheet grew 43 bytes, **1.4%, over the bound** |

### What it cost

184 commits, against the 170 to 200 this file expected, in 11 hours from this
file's commit to the last package. By `/measure`, 228 agents used $561 at list
prices, or $3.05 a commit. The account's own weekly figure rose 12 points while
it ran, and `/measure` puts the share of a week at 27%. This file expected 24%
to 41%.

### Left for you

1. **Listen to the 29 sounds.** Nobody has heard them. They were only measured.
2. **Say which way to slide feels right on a phone:** Drag, Tap or Buttons. A
   new player gets Drag.
3. **Search the name in a trademark register.** The mark came off with no search
   recorded, so it is still yours to make (§10).
4. **Say whether a game is too long,** above all on a phone, and whether Bookends,
   waves 18 and 30, is too hard. The design left the length to be decided after
   playing. Both are numbers, or rows of a flock.
5. **A jolt's points stay as they are for now,** as you said on 2026-12-27.
   Without jolts the bots score within 5% of the same.
6. **Flocks 4 and 20** bring 8 sleepers of a kind into a jolt's reach in the
   middle of a sway, where the design says 4 to 7. The sketch does the same. It
   happens in about 1% of jolts.
7. **Small things other games here do too:** a screen reader says "Press Enter to
   resume." on a touch screen too; on a Mac, a key let go while Cmd is held may
   stay held; two open tabs can write over each other's best score; and a bug
   report begun in the moment before a game's result card can have the card open
   under it.
8. **On Android,** the back gesture over a result card should now leave the
   page. It wasn't tried on a phone.

## Your rules

### For the game, from the design (2026-12-20)

| You said                                                             | What the build does                                                                                                                                                                                                                             | Where   |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| "Don't look at any code and don't copy any assets, must be original" | Every picture is drawn from numbers and every sound is made from this design's recipes. The fuzzballs are the house's own six kinds (C5). Nothing comes from a game outside the house. Reading the house's code is this ask's, not the design's | C5, C10 |
| "Go with recommendations", on the 7 choices                          | All stand: the name, 1 spark in the air, a yawn takes all static, rug sleepers wake when the flock is done, no lives, a game's length to be decided after playing, and Slow in the first build with its own best                                | §2.1    |
| What the design keeps out: one landmark game's particular choices    | The ones a later change could bring back are held by specs in the rules, and by the long games                                                                                                                                                  | C18     |

### For this plan (2026-12-27)

| You asked                                                                               | What the plan does                                                                                                                                                                                                | Where      |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| "Write a detailed implementation plan"                                                  | This file. Each package's section is written to be quoted whole in its worker's brief                                                                                                                             | §5         |
| "Bake in parallelization using the standard development skills"                         | Four workers at once by `multi-agent-build`, five where five are ready. One small package fixes the contracts, and then the rules, the art, the motion, the input, the sound and the shell are built side by side | §5, §6     |
| "we care highly for code quality and health"                                            | Every commit is reviewed by `commit-review-process`. The rules are held to recorded games and to mutants. Each phase ends in a health pass and a review of the whole phase. §8 has the practices, §9 the budgets  | §6, §8, §9 |
| "code reuse for parts that are feasible and make sense to share between multiple games" | Phase 1 moves 5 groups of pieces that other games already hold into the libraries, before Fuzz Snooze could copy any of them, and has those games take them from there                                            | §3.3, §5.1 |
| "keeping game specific code or code that is only used once in the game's own directory" | §3.4 lists what the game writes for itself, and §3.5 what looks shareable and isn't, each with its reason. No piece goes into a library for Fuzz Snooze alone                                                     | §3.4, §3.5 |

The rules you gave for earlier builds hold here too: a build keeps going through
the weekly limit and, if the allowance runs out, resumes after the reset;
commits carry no attribution lines; heavy checks run one at a time on the
devbox; and a game goes live marked "In development" until you take the mark
off.

---

## 1. Summary

- **Three phases, each ending in one push to `main`.**
  - **Phase 1, Lifts** (32 commits, in 5 packages and a gate pass): pieces
    the games already share by copying move into the libraries. No game changes
    how it looks, sounds or plays. Beside them, the sketch is made exact and
    writes its recorded games, and the new game's workspace is set up. **G0.**
  - **Phase 2, The game** (about 113 commits in 15 packages, of which O1, K1 and
    K2 run beside Phase 1, and V1 and I1 may, and a gate pass): the whole game,
    live and marked "In development". **G1.**
  - **Phase 3, Finishing** (about 23 commits in 3 packages and a gate pass):
    words and access, speed, health, pictures and "As built". **G2.**
- **The sketch is the oracle.** It is made exact first, and then writes recorded
  games into the game's own fixtures. The port must play each of them step for
  step (C1, C2).
- **The longest chain** is K1, K2, R1, U2, U3, T1, Za: about 51 of Phase 2's
  commits. Everything else runs beside it.
- **What it may cost:** about 170 commits, or 170 to 200 with the overrun of
  past plans. The last two game builds of this size, Fuzz Flux and Fuzz Dump,
  came to $5.79 and $3.77 a commit at list prices, and to 0.205% and 0.144% of a
  week each. That makes $640 to $1,160, or 24% to 41% of a week. At Fuzz Dump's
  pace, 217 commits in 20 hours, it takes about 15 to 18 hours of build time.
  The week stood at 0% used when this was written, and resets on Wednesday
  2026-12-30 at 02:00 UTC.

```text
Phase 1, side by side        Phase 2
LK kinds   --+
LP scene   --+               R1 rules  waits for K2, O1, G0
LS synth   --+-> Q0 -> G0    A1 art, N1 sounds, U1 shell  wait for K2, G0
LG shell   --+               V1 motion, I1 input  wait for K2
LC checks  --+
                             R1 --+-> R2 saves ----------------+
O1 exact sketch              |    +-> B1 players, long games   |
K1 workspace -> K2 contracts |    +-> U2 play (with U1) -------+-> U3 help, saves --+
                             |    |                            |                    |
                             |    |                    A1 art -+                    +-> T1 -> Za -> G1
                             |    +-> S1 scene (with A1, V1, I1, N1) ---------------+

Phase 3:  F1 words, access --+-> F3 health, pictures -> Zb -> G2
          F2 speed ----------+
```

---

## 2. Settled before code

### 2.1 What is yours already

The design's seven choices of 2026-12-20, its 17 decisions, its numbers and its
words. A package that finds one of them wrong says so in its report. It doesn't
change it.

### 2.2 The plan's calls

**C1. The sketch is made exact, then it is the oracle.** A game's rules here may
use only arithmetic every engine rounds alike, which `phaserGameLayers()` holds
with `exact: true`: `+ - * /` and a short list of `Math` functions. The sketch
uses `Math.sin`, `Math.hypot`, `Math.PI` and `**`. So O1 mends the sketch first,
and only then does it write recorded games:

- A sway is counted in turns, not radians. `sineOf(turns)` folds a turn to its
  first quarter and sums the odd powers up to the 17th, in `+ - * /` alone. In
  the trial it stayed within 5e-14 of `Math.sin`.
- A distance is compared squared. A power is repeated multiplication.
- Every timer counts whole steps, by `@fz/core/clock`'s `stepsIn()`, as the
  other stepped games count theirs.
- The dice are `@fz/core/random`'s `drawAt(seed, n)`: a game saves its seed and
  a count, as Asteroid Breaker's does, not a hidden state.

The rules port then holds itself to numbers that come out the same bit for bit
in Node and in every browser. The sketch runs only while the game is being
built. Once G2 is in, the fixtures are the game's own.

**C2. Recorded games.** `sketch/golden.mjs` writes `src/rules/golden/`:

- **6 whole games,** one for each bot at each speed, played with the keys alone
  (left, right, spark, jolt), so what was pressed packs into short runs. Each
  holds its seed, its speed, its presses, every event with its step, and at each
  new wave the step, the score, your place, your static and the count of draws.
  A full game came to 28 to 37 KB in the trial, so the folder is
  held to 240 KB.
- **The bots' figures** for 20 seeds each at each speed: the wave, the steps and
  the score a game ended with, and its counts. B1 holds the ported bots to them,
  which also covers sliding to a place, as a finger does.

**C3. A step is 1/60 of a second.** `createStepper(1000 / 60, 5)`: a frame takes
5 steps at most, so a stall slows the game instead of leaping it on. The field
plays through `@fz/core/field_play`'s `FieldPlay`, and the scene draws between
two steps by its `alpha`, from each thing's `lastX` and `lastY`, as the breakers
do.

**C4. Numbers are handed in, never read from a constant.** Every number of the
rules is in one record, `Tuning`, and every number of the motion in another,
`Feel`. `PINNED_TUNING` and `PINNED_FEEL` hold the design's. Each function that
reckons with one takes it as an argument, with no default. Fuzz Dump threaded
its timing through only halfway into its build, as a package of its own (its
R3). Here the debug menu can tune both from the first commit. A run played on
tuned numbers keeps no record, as in Asteroid Breaker.

**C5. The fuzzballs are the house's six kinds.** The design's six are the same
colors and the same outlines by name: blue and round (Light sleeper), violet and
fringed (Yawner), amber with a plume (Deep sleeper), red and spiky (Tumbler),
green and curly (Sinker), and pink with ears (you). `@fz/phaser/fuzzball`
already draws these for Fuzz Dump and Fuzz Flux, in inks held at 3:1. So the
game draws them from there, not from `art/fuzz.mjs`. It keeps the design's own
drawings for what only this game has: the spark, the yawn, the bolt, the rug and
the half-woken face. The design expected a build to "draw the fuzzballs its own
way from these shapes", so this call is yours to turn down (§2.3).

**C6. Fur stands further than on end.** Your fur is the static meter, and the
trial showed that the pink kind at the library's full lift, 1, changes little at
40 px. The same drawing takes a lift past 1 with no change to its code, and at
1.5 it reads plainly. So:

- You are baked at 8 steps of lift, from 0 with no static to 1.6 when it is
  full, and the nearest is shown.
- A sleeper is baked at rest, a little raised (0.45, for one that stirs) and
  woken (1.5).
- LK writes down, and specs, that a lift past 1 stands the fur further out.

The Jolt button fills as well, so fur is never the only sign.

**C7. Faces.** Six moods are the house's own eyes: open (`rest`), asleep
(`blink`, as Fuzz Flux's sleepyhead sleeps), squeezed shut (`squeeze`), woken
(`eep`), smiling (`happy`) and wide awake (`eep`). The seventh, one eye open,
for a sleeper that stirs and for you when drowsy, is drawn in the game from the
marks of `blink` and `sleepy`, as Fuzz Dump draws its worry. It isn't added to
`FUZZBALL_FACES`: Asteroid Breaker, Fuzz Flux and Fuzz Dump bake every face in
that list, so each would carry frames it never shows.

**C8. A fuzzball's size matches its reach.** A spark wakes a sleeper it comes
within 0.46 widths of. A1 picks the art's `FILL` so that a blue one's fur
reaches about that far, and a spark looks as if it touches what it wakes. No
kind at rest may overlap its neighbor by more than 0.04 widths. That puts `FILL`
between 1 and 1.18.

**C9. Four palettes, and static is the warning color.** The game takes the
house's palettes through `<fz-theme-picker>`, not the design's two alone. The
sky, the rug, the yawn and the spark are mixed from the palette's roles. Static
(the spark, the bolt, the Jolt button's fill) is the `warning` role, as in Fuzz
Dump. `contrast.spec.ts` holds every pair at 3:1, and you are held against the
rug as well as the sky, since you stand on it.

**C10. The sounds are the design's, made with the house's synth.** All 29, by
name and by recipe, through `@fz/dev/synth` and `runSoundBuild()`.

- The survey rendered all 29 both ways. Lengths are equal, and levels are within
  0.2 dB. The house's band-pass filter cuts hiss a little lower: the jolt
  centers at 1,533 Hz where the design's centers at 2,033. The game takes the
  house's filter, and its measures are pinned from the port. Nobody has heard
  the design's yet.
- **The 8 wake notes are 8 sounds,** not one played at 8 pitches. Raising a
  sound's pitch shortens it: the top note would last 95 ms, not 240. Fuzz Flux
  ships separate takes for the same reason. A run of wakes picks `wake-1` to
  `wake-8` by the design's rule of 1.5 seconds.
- The design's own 7 checks hold the port (§9). Fuzz Dump's bound on energy over
  6 kHz isn't copied, since the design's jolt has 6.9% there.

**C11. The bolt is a line drawn live.** Five games draw lightning, each its own
way, and the survey found nothing clean to share: a jolt here runs at any length
and angle, from 1 width to 14. The view works out a zigzag's points from its two
ends and a seed, and the scene strokes them on one `Graphics` for the 0.16
seconds a bolt shows. With Less motion it holds one shape.

**C12. Layout.** The sky is 9 by 14 widths, as large as its room allows, up to
48 px a width.

- **Upright:** the bar, a row of readouts, the sky, the line under it, then the
  thumb strip with Jolt at its right. The strip is 108 px tall, and gives way to
  72 where the window is short.
- **Wide:** `@fz/phaser/layout`'s `sidePanels()`: readouts at the left; Jolt and
  the keys at the right.
- **A phone on its side** has no strip. A finger works on the sky and in the
  room beside it, with Jolt at the right.
- The starting floors for a width are 40 px roomy, 38 on a phone upright, 24 on
  a small one, 20 on the smallest, 22 on a phone on its side and 17 on a small
  one on its side. T1 sets each to the largest whole number its pages keep. No
  floor is lowered after that.

**C13. One steering record.** Keys, a finger, a mouse and the on-screen buttons
all come to one `Steer` each frame: a way to slide, or a place to slide to,
whether sparks are held, whether they fly by themselves, and whether Jolt was
pressed.

- **Drag** sets the place as far from where you stood as the finger has traveled
  since it went down, times the drag speed. When the place runs into a wall or a
  sleeper, the finger's zero moves with it, so turning back answers at once.
- **Tap** slides you to where the finger is, and on to that place once it lifts.
- **Buttons** share one `HeldKeys` with the keyboard, so a key and a button held
  together act as two keys would.
- Any finger held on the sky, the strip or a slide button sends sparks.
- A slide button pressed from a keyboard or a screen reader comes as a click
  with no hold. It slides you 1 width.
- A jolt pressed in a frame with no step is kept in the field for the next step.

**C14. Starting, and going on after a pause.** No game here waits for a key
after Resume, so this is the game's own. The rules' field has a `waiting` flag:
set as a game is laid out, resumed or taken up after a reload, and cleared by a
fresh key or touch. While it waits, nothing lies between two steps, so nothing
is drawn sweeping across its last one. A key, or a finger, that was already down
doesn't count until it is let go and pressed again: I1's readers hand over
nothing for it, so any `Steer` that asks for something ends the wait. Always
spark asks for nothing: it is a flag of its own, and never ends one. While the
field waits after a pause, the run's stage is still `"playing"`, so Pause stays
lit and the start card doesn't come back.

**C15. Speed.** Normal and Slow, with a best for each, kept in a small service
of the game's own. Every game's record per speed has a different shape, so there
is nothing to share but what they already share (`storedSignal`, `recordOf`,
`isCount`). Changing the speed in a game asks first, through the library's
`speedQuestion()`: "Start a new Slow game?" The design wrote "Start a new
game?". The library's names the speed and is what other games say.

**C16. Names and addresses.**

| What             | Value                                                                                |
| ---------------- | ------------------------------------------------------------------------------------ |
| Folder, slug     | `fuzz-snooze`, at `/play/fuzz-snooze/`                                               |
| Dev server       | 9011, the next free port                                                             |
| Storage          | `fuzz-snooze-game`, `fuzz-snooze-settings`, `fuzz-snooze-records`, each at version 1 |
| Bug report's tag | `fz1` (`fs1` is the Solitaire Collection's)                                          |
| Catalog          | tags `originals` and `arcade`, `inDevelopment: true` until you say                   |

**C17. What loads when.** The scene, the debug menu and How to play load on
demand. Settings, the result card and the bug report stay in the first download,
as in Fuzz Flux.

**C18. What is kept out stays out.** The design lists one landmark game's
particular choices and what this game does instead. Six could creep back in with
a later change, so a spec in the rules holds each, and the long games watch
them:

1. A flock never touches a wall, and never steps down because of one.
2. A flock's speed never rises as it thins. Only a sleeping Sinker adds to it.
3. Every flock starts at the same height.
4. A Tumbler never fires and never goes back to its flock.
5. Only a Yawner sends anything down, and only yawns.
6. There are no lives: a yawn or a bump never ends a game.

**C19. Nothing in the game names this folder.** Fuzz Dump's comments cited its
plan's calls by number, and each had to be mended before the plan could be
archived. Here a comment, a spec, a skill or a commit message says in its own
words what it keeps, and never cites this file, its C-numbers or
`docs/fuzz-snooze/`. `sketch/golden.mjs` writes into the game. Nothing in the
game reads from the sketch.

### 2.3 Calls worth a look before the build

- **Play the sketch first, if you can:** `docs/fuzz-snooze/mocks/play.html`,
  about ten minutes. Nobody has played it yet. A change to a rule is cheapest
  before O1 writes the recorded games: how strong a jolt is, how long a game
  runs, or whether one spark feels slow. A change to a number stays cheap
  throughout.
- **C5:** the house's six kinds, not the design's own drawings of them.
- **C10:** the house's hiss filter, and its slightly softer jolt.
- **C16:** the address and the storage keys, which can't change later without
  losing what players have kept.
- **C15:** the wording of the Speed question.

### 2.4 Faults in the sketch, settled as it is made exact

| What the sketch does                                                                                              | What O1 makes it do                                             |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| A sleeper can roll out, or yawn, while a jolt's static is on its way to it, so the bolt reaches an empty place    | A sleeper that static is on its way to stays where it is        |
| A jolt passes through a flock that is still coming in, though a spark wakes it                                    | A jolt reaches it too, and the static runs on while it comes in |
| On Slow, the first Tumbler of a flock rocks after Normal's 3.6 seconds, though the design has it take 4/3 as long | It takes 4/3 as long                                            |
| Of two sleepers level with each other within a jolt's reach, it takes the first in its list                       | It takes the one nearest to straight above you                  |
| Points are worked out from the pinned landing height, not the tuned one                                           | From the tuning in play (C4)                                    |
| The first flock's event is dropped by the first step, which the page works around                                 | An event log keeps it                                           |

**The figures with C1's changes and the first four of these,** in the trial, 300
games each, against the sketch as it stands:

| Bot    | Wave, Normal | Score, Normal      | Minutes, Normal | Wave, Slow |
| ------ | ------------ | ------------------ | --------------- | ---------- |
| New    | 17, was 17   | 26,120, was 26,280 | 6.5, was 6.5    | 20, was 20 |
| Casual | 20, was 20   | 33,710, was 33,630 | 6.6, was 6.5    | 26, was 28 |
| Steady | 30, was 30   | 66,590, was 66,560 | 8.2, was 8.2    | 32, was 31 |

Each is the middle game's. O1 does this again, properly, and mends the design's
numbers.

---

## 3. What is shared, and what isn't

### 3.1 The bar for a library

`frontend/AGENTS.md` sets it: a library holds only what several apps share and
mean the same by, grouped by what it does. What one app uses stays in that app
until a second needs it. So here:

- **A lift moves a piece another game already holds,** and that game takes it
  from the library in the same package.
- **No game changes.** The same pixels, the same sprite bytes, the same pinned
  feel, and chunks within about 1%. You accept about 2% where the only fix would
  contort the code. A lift that can't keep this stops short, and its report says
  so.
- **The skill's reference changes in the same commit:**
  `.agents/skills/fuzzley-ui/references/*.md` or
  `.agents/skills/phaser-core/references/*.md`.
- **No new library.** Every piece below has a home of its kind already.
- **A README that offers a piece for lifting loses that line** in the lift's own
  commit. Fuzz Dump's "Smaller pieces" lists several of these.

### 3.2 Taken as it is

| Need                                  | From                                                                                                                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Steps, the field's play, its events   | `@fz/core/clock` (`createStepper`, `Countdown`), `@fz/core/field_play` (`FieldPlay`), `@fz/core/event_log` (`EventLog`)                                                               |
| Dice                                  | `@fz/core/random` (`drawAt`, `hashShareOf` for looks), `@fz/core/run_numbers`, `@fz/game-ui/random` (`GAME_RANDOM`)                                                                   |
| Motion                                | `@fz/core/motion` (`ringScale`, `shakeOf`, `isMidBlink`), `@fz/core/math` (`lerp`, `clamp`, `fadeAlpha`), `@fz/core/turns` (`Turns`, for what plays out in time)                      |
| Keys and the run                      | `@fz/core/keys` (`HeldKeys`, `isShortcut`), `@fz/core/run` (`RUN_KEYS`, `RunStage`), `@fz/game-ui/run_lifecycle` (`RunLifecycle`, `speedQuestion`)                                    |
| The six kinds, their inks, fluff      | `@fz/phaser/fuzzball` (`kindArts`, `kindInks`, `tuftOf`), `@fz/style/fuzzball` (`eyesOf`), `@fz/phaser/color`                                                                         |
| Canvas, scene, layout                 | `@fz/phaser/canvas`, `@fz/phaser/scene` (`BakedAtlas`, `CameraShake`, `picturesWhenAsked`, the lifetime helpers), `@fz/phaser/layout` (`fitCells`, `sidePanels`), `@fz/phaser/insets` |
| Sound in play                         | `@fz/phaser/sound` (`SpritePlayer`), `@fz/core/frame_sounds` (`FrameSounds`)                                                                                                          |
| The chrome                            | `@fz/game-ui`: bar, overflow menu, Pause, Sound, viewport, play room, settings drawer, Less motion, result card, How to play, bug report, Clear history, debug menu                   |
| Dialogs, announcer, storage, palettes | `@fz/ui`, `@fz/style`                                                                                                                                                                 |
| Tuning's sliders and words            | `@fz/core/tuning`                                                                                                                                                                     |
| Builds, checks, sounds, screenshots   | `@fz/dev`                                                                                                                                                                             |
| Specs                                 | The `testing` entries of `@fz/core`, `@fz/ui`, `@fz/game-ui`, `@fz/phaser` and `@fz/style`                                                                                            |

### 3.3 Lifted first

Each has at least one user today, and Fuzz Snooze is a true further one.

| Package | Piece                                                                                       | Held today by                                                                        | Goes to                             | Taken up by          |
| ------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------- | -------------------- |
| LK      | A kind's body and its centered eyes, in device pixels                                       | Fuzz Dump and Fuzz Flux, written twice                                               | `@fz/phaser/fuzzball`               | Both                 |
| LP      | A fuzzball of two images (body and eyes) that turn, squash and fade as one                  | Fuzz Dump                                                                            | `@fz/phaser/scene`                  | Fuzz Dump            |
| LP      | A pool that draws a frame's few and hides the rest; an image's frame set only as it changes | Fuzz Dump, 5 pools by hand; the frame's part in five more games and `@fz/brick-wall` | `@fz/phaser/scene`                  | All of them          |
| LS      | A one-pole low-pass filter                                                                  | Fuzz Dump; House of Loom's `lean()` is built on the same one                         | `@fz/dev/synth`                     | Both                 |
| LS      | A rise and a fall, each bowed by a power                                                    | Asteroid Breaker; Fuzz Flux inline                                                   | `@fz/dev/synth`                     | Both                 |
| LS      | The cases every sound build's spec repeats                                                  | Fuzz Dump, Fuzz Flux and House of Loom, about 98 lines alike                         | `runSoundBuild()`, `@fz/dev/sounds` | All three            |
| LG      | The question before a reported game loads                                                   | 8 copies                                                                             | `@fz/game-ui/bug_report`            | All eight            |
| LG      | A bug report's words for a setting on or off, and for Less motion                           | 9 copies, and 3                                                                      | `@fz/game-ui/bug_report`            | Those nine and three |
| LG      | The menu's New game item                                                                    | 4 copies                                                                             | `@fz/game-ui/bar_overflow`          | Those four           |
| LG      | A stored count read with a fallback                                                         | Fuzz Dump and Asteroid Breaker                                                       | `@fz/core/json`                     | Both                 |
| LG      | A field's next counted draw                                                                 | Asteroid Breaker; Brick Breaker, whose seed lies elsewhere                           | `@fz/core/random`                   | Asteroid Breaker     |
| LG      | A board taking the focus, and giving it                                                     | 5 boards, 2 of them by an element inside                                             | `@fz/phaser/canvas`                 | All five             |
| LG      | The providers every shell spec starts from                                                  | 10 copies                                                                            | `@fz/game-ui/testing`               | Those ten            |
| LC      | A layout check's problems named for their pass                                              | 3 copies and 5 inline; one shared, but for wall games                                | `@fz/dev/layout`                    | All but Solitaire's  |
| LC      | Every button at least 44 px each way                                                        | Fuzz Flux and House of Loom                                                          | `@fz/dev/layout`                    | Both                 |
| Q0      | A pitch that goes one way, then another                                                     | Asteroid Breaker, Fuzz Flux and House of Loom                                        | `@fz/dev/synth`                     | All three            |
| Q0      | A part of a report read as a record of known keys                                           | Brick Breaker, Fuzz Dump and Snake                                                   | `@fz/core/json`                     | All three            |

### 3.4 What the game writes for itself

Only Fuzz Snooze needs these, so they start and stay in the game: the flocks,
sways and sinking; sparks, yawns, tumblers, the rug and the jolt; `sineOf()`;
the bots; the half-woken face, the steps of fur, the spark, the yawn, the ring,
the rug and the sky; the bolt; the woken ones' float; the slide by drag, tap and
buttons; the wait after Resume; the best for each speed; the line under the sky;
the Jolt button that fills; and its sound recipes. F3 lists in the README the
ones a library might take once a second game wants them.

### 3.5 Looks shareable, and isn't

- **Brick Breaker's steering.** Its slide is about 25 lines inside a 512-line
  reader tangled with aiming the serve. It also means something else: the paddle
  goes as far as the finger, at once, and a tap launches. The keys' part is
  shared already (`HeldKeys.axis()`).
- **Lightning.** Asteroid Breaker, Fuzz Dump, Fuzz Flux, Brick Fuzz Pop and
  House of Loom each draw their own, for their own lengths and angles (C11).
- **Best per speed.** Four games, four shapes, and what is under them is shared.
- **Rings, halos and glowing sparks.** The design's are flat, and one baked ring
  on `ringScale()` does. Asteroid Breaker's, Fuzz Flux's and House of Loom's
  rings differ in where they start and how they thin.
- **A tremolo** (Fuzz Dump, House of Loom) and **the key ladder** (four games).
  Both are real copies, but Fuzz Snooze needs neither: its flutter is a square
  chop, and its wakes are separate sounds. They stay on the list for a tidy-up.
- **The cursor over a timeline's cues** (Fuzz Dump, House of Loom). This game's
  sounds come from events, not from timelines.
- **Each game's saved-game service, board wiring, and the few lines that load
  its debug menu.** They are thin over what is shared, and name their own game's
  files.
- **On-screen buttons that hand back the focus.** Fuzz Dump's and this game's
  may turn out alike. F3 sets the two side by side once both exist, and lifts
  one directive if they mean the same.

---

## 4. Architecture and contracts

### 4.1 Folders

Four layers, fenced by `phaserGameLayers()` with `exact: true` from the first
commit. Paths are relative to `frontend/games/fuzz-snooze/`.

```text
src/rules/          plain TypeScript; imports @fz/core alone; exact arithmetic
  tuning.ts         Tuning, PINNED_TUNING: every number of the rules (C4)
  speed.ts          Normal and Slow, and what each says
  stepper.ts        the field's steps, stepsIn()
  sine.ts           sineOf(turns) and within() (C1)
  flocks/           the 20 flocks, which one a wave brings, their faults()
  flock/            sway, sink, where a sleeper is, who touches whom
  you/              your slide, static, drowsiness, the push
  hazards/          yawns, tumblers, the rug
  jolt/             whom a jolt reaches, and its static running on
  field/            the field, its events, a step in its order, points
  run/              the run's stages, saved and reported games, words said
  golden/           the recorded games and figures (C2)
src/view/           plain TypeScript; the rules and @fz/phaser's view entries
  art/              frames: bodies at each lift, eyes, spark, yawn, ring, tuft, rug
  colors/           the palette from its roles; contrast.spec.ts
  board/            the layout; the frame the scene draws; layers' order
  life/             each fuzzball's mood, gaze, breath, lean and rock
  effects/          what plays out after an event: floats, tufts, rings, bolts, the shake
  feel.ts           Feel, PINNED_FEEL, and Less motion's
  input/            keys, the finger's slide, buttons, as one Steer
  sounds/           the sprite's names; which event plays which
  debug/            the debug menu's sliders
src/scene/          Phaser: the scene, its atlas, painters, input, sounds
src/app/            Angular: play, board, bar, readouts, controls, line, result, help,
                    settings, stats, bug_report, debug, styles
src/testing/        field pictures, replays, players/, long_games/, a fake shell, script APIs
tools/              build-sounds, sounds/, sound-lab/, check-layout, capture-screenshots
```

### 4.2 Units

Lengths are in widths: 1 is the distance between two neighbors. `x` runs from 0
at the left to 9, and `y` runs up from 0 at the rug's foot to 14, as in the
design. The view turns `y` over once, in `layout.ts`. Times in the rules are
whole steps. Times in the view are milliseconds of play, which a pause stops.

### 4.3 The rules' contracts (K2 writes them)

```ts
/** What the player does, as one frame hands it to the field. */
export interface Steer {
  /** Which way a key or a button slides you, or 0. */
  readonly way: -1 | 0 | 1;
  /** The place a finger slides you to, or null; a way held wins over it. */
  readonly to: number | null;
  /** Whether the player holds sparks. */
  readonly sparks: boolean;
  /** Whether sparks fly by themselves, as Always spark has it, which never ends a wait. */
  readonly alwaysSpark: boolean;
  /** Whether Jolt was pressed since the last frame. */
  readonly jolt: boolean;
}

export interface Field {
  readonly seed: number;
  /** How many numbers it has drawn, which seeds the next. */
  draws: number;
  readonly speed: Speed;
  /** The numbers it plays by, which the debug menu tunes in play. */
  tuning: Tuning;
  /** The frame's steering, which each step until the next frame follows. */
  readonly steer: MutableSteer;
  /** Whether a jolt was asked for that no step has taken yet. */
  joltAsked: boolean;
  /** The id the next thing on the field takes, by which its looks are drawn. */
  nextId: number;
  /** How many steps it has taken. */
  steps: number;
  /** Whether it holds still until a fresh key or touch (C14). */
  waiting: boolean;
  over: boolean;
  wave: number;
  score: number;
  readonly you: You;
  flock: Flock | null;
  /** Steps until the next flock comes, while there is none. */
  gap: number;
  readonly sparks: Spark[];
  readonly yawns: Yawn[];
  readonly tumblers: Tumbler[];
  readonly rug: Napper[];
  readonly tally: Tally;
  readonly events: EventLog<FieldEvent>;
}

export function layOut(seed: number, speed: Speed, tuning: Tuning): Field;
export function steerField(field: Field, steer: Readonly<Steer>): void;
export function stepField(field: Field): void;
/** Holds the field still until a fresh key or touch, each thing's last place its place now. */
export function holdField(field: Field): void;
```

- `You`, `Flock`, `Sleeper`, `Spark`, `Yawn`, `Tumbler` and `Napper` are the
  sketch's records in the house's style, each thing that moves with its `lastX`
  and `lastY`. A `Napper` is a sleeper on the rug.
- `steerField()` copies a frame's steering in, and only ever sets `joltAsked`,
  so a frame that follows before a step doesn't lose it. The step that takes it
  clears it, and so does `holdField()`, since a press before a pause doesn't
  count after it (C14). `MutableSteer` is `Steer` without its `readonly`s.
- **What a saved game leaves out** is `events`, `steer` and `joltAsked`, which
  start empty, and `tuning`, which is worked out again from the speed. All else
  is saved.
- `FieldEvent` is one flat record that extends `@fz/core/event_log`'s
  `NumberedEvent`, since the log fills its records in place: `kind`, `x`, `y`,
  `sleeper` (its kind, or null), `count` (points, or the wave), `by` (what
  brought it on, or null), and `fromX` and `fromY` (where static sets out from).
  A `wake` is by a `spark`, by `static` through the flock, by the `jolt` itself
  on the rug and among the tumblers, or by a `push`. A `drowsy` is by a `yawn`
  or a `tumbler`. Its writer sets every field. `kind` is one of the sketch's 15
  events: `wave`, `wake`, `stir`, `drowsy`, `wide`, `ready`, `jolt`, `spark`,
  `yawn`, `pop`, `rock`, `roll`, `land`, `cleared` and `over`, or of three more,
  which the sketch's page worked out for itself until O1: `low`, once a flock as
  it comes within 2 widths of landing; `push`, as you start on a sleeper on the
  rug; and `arc`, as static sets out for a sleeper of the flock.
- **Every bolt is drawn from an event alone.** An `arc` says where the sleeper
  is and where the static sets out from: you, for the first a jolt strikes,
  logged with the `jolt`; for each other, the sleeper that passes it on, logged
  in the step that one wakes, one jolt step before its own wake. A `jolt`'s
  `count` is how many of the flock it will wake, so 0 draws the bolt straight
  up.
- **What those events need is on the field,** so a saved game keeps it: a flock
  holds whether `low` was said, and a sleeper that static is on its way to holds
  the column and row it comes from, or null for you, beside its count of steps.
- **The order of a step** is the sketch's and is part of the contract: you, the
  flock's sway and sink, static running on, yawns, rocking and rolling, landing,
  the wave cleared, tumblers falling, yawns drifting, sparks climbing.
- `FieldView` is the field read-only, which the view and the shell see.

### 4.4 The view's and the scene's contracts (K2 writes them)

```ts
/** A fuzzball as a frame draws it, in the canvas's device pixels. */
export interface FuzzballDraw {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  turn: number;
  alpha: number;
  depth: number;
  body: BodyFrame;
  eyes: EyesFrame;
  lookX: number;
  lookY: number;
}

/** All a frame draws, written over in place, so a steady frame makes nothing. */
export interface Frame {
  readonly fuzzballs: Drawn<FuzzballDraw>;
  readonly sparks: Drawn<SpriteDraw>;
  readonly yawns: Drawn<SpriteDraw>;
  readonly tufts: Drawn<SpriteDraw>;
  readonly rings: Drawn<SpriteDraw>;
  readonly bolts: Drawn<BoltDraw>;
  /** How far the sky is shaken, in device pixels. */
  readonly shift: Shift;
}

/** What the scene asks of the shell, and tells it. */
export interface FuzzSnoozeSceneOptions {
  readonly tick: (
    deltaMs: number,
    steer: Readonly<Steer>,
    hear: (event: Readonly<FieldEvent>) => void,
  ) => void;
  readonly frame: () => FieldFrame; // the field, alpha, the play's milliseconds
  readonly run: () => number; // counts games, so the scene forgets the last one's effects
  readonly palette: () => ArtPalette;
  readonly feel: () => Feel;
  readonly motion: () => boolean;
  readonly sound: () => boolean;
  readonly shellSounds: () => readonly SoundName[];
  readonly touch: () => TouchSettings; // the way to slide, the drag speed, Always spark
  readonly held: HeldWays; // shared with the shell's buttons
  readonly command: (command: RunCommand) => void;
  readonly onLayout: (layout: CssLayout) => void;
  readonly onPictures: (pictures: () => Pictures) => void;
}
```

`Drawn<T>` is a list with a count, reused from frame to frame. Frame names
(`BodyFrame`, `EyesFrame`) and sound names (`SoundName`, the design's 29) are
unions derived from their lists, which K2 writes and A1 and N1 fill.

### 4.5 A jolt, end to end

1. X goes down on the board. The scene's key listener marks a jolt on the
   steering, and the next `tick()` hands it to `steerField()`.
2. In the step, static is full and you aren't drowsy, so the rules spend it, log
   `jolt`, wake the rug, pop the yawns and wake the tumblers above you, give
   each sleeper of the group its count of steps until the static reaches it, and
   log an `arc` from you to the first.
3. Steps later each one wakes, for double, logs `wake`, and logs an `arc` to
   each it passes the static on to.
4. `FieldPlay` hands each event on once. The view's effects start a bolt at each
   `arc`, and a ring, tufts and a float at each `wake`. The scene's sounds ask
   for `jolt`, then for the next note of the ladder at each wake.
5. The shell hears the same events, adds the score, empties the button and shows
   the line. The announcer says states only.

### 4.6 State and storage

| Key                    | Holds                                                                                               | Written                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `fuzz-snooze-game`     | The field but for what §4.3 leaves out, whether it was tuned, and whether a bug report brought it   | At each new wave, at a pause, and as the page is hidden |
| `fuzz-snooze-settings` | Sound, Speed, touch controls, Always spark, drag speed, Less motion (or none, to follow the device) | As each changes                                         |
| `fuzz-snooze-records`  | For each speed, the best score and the games played                                                 | At each game's end, but for a tuned or a reported game  |

A saved game that doesn't read back as a whole and possible field is dropped. A
game taken up is paused, and then waits for a fresh key or touch.

---

## 5. The phases and their packages

"Owns" is what a package creates and changes freely. "Adds to" is where it may
only add. Commit counts are estimates. **Every commit** passes
`yarn verify:changed --base <its integration branch>` and is reviewed by
`commit-review-process` before it lands, so no section repeats it.

### 5.1 Phase 1: the lifts, on `fuzz-snooze-lift`

All five run side by side, and none waits on another. Each keeps §3.1: no
adopting game changes.

#### LK. A kind's body and eyes, into `@fz/phaser/fuzzball` (5 commits)

- **Builds:** `onSquare()` (the kinds' 100-unit square into a frame's device
  pixels, at a fill), `kindBody()` (fur in an ink at a lift, then the disc),
  `kindGrid()` (how many of a game's squares a unit of the house's grid is),
  `kindEyes()` (the house's eyes centered across a kind's body), `kindMarks()`
  (a face of a game's own, placed the same way) and `kindEyesShift()` (how far
  they shift for a look). Fuzz Dump's
  `src/view/art/{bodies,eyes,fuzzball_square}.ts` and Fuzz Flux's
  `src/view/art/design_square.ts` and
  `src/view/art/piece/{bodies,eyes,piece_frames}.ts` take them. It also writes
  down, and specs, that `fur(ink, lift)` past 1 stands the fur further out.
- **Three conditions keep Fuzz Flux's pixels:** `kindBody()` hands back commands
  not yet seated, so Fuzz Flux can scale and rim them first; the sums keep their
  order, `(unit * fill) / KIND_SQUARE`; and the least line and the range of a
  look are arguments, since the two games' differ.
- **Stays in the games:** `FILL`, frame names, palettes, Fuzz Dump's worry, Fuzz
  Flux's special pieces and rims. The library's fence keeps `@fz/core` and
  `../color` out of this entry, so inks and dice are handed in, as now.
- **Owns:** `lib/phaser/src/fuzzball/`, and the named files of both games.
- **Adds to:** `.agents/skills/phaser-core/references/library.md`,
  `games/fuzz-dump/README.md`.
- **Done when:** both games' atlases bake to the same pixels in all four
  palettes at three scales, compared by a script the worker doesn't commit, and
  their specs pass unchanged.

#### LP. A fuzzball of two images, and a frame's pool, into `@fz/phaser/scene` (4 commits)

- **Builds:** `FuzzballSprite`, from Fuzz Dump's
  `src/scene/painters/fuzzball_sprite.ts`: its body and its eyes placed, turned,
  squashed and faded as one, the eyes riding the body. `DrawnPool`: `begin()`,
  `next()`, which makes one more past its count, and `end()`, which hides the
  rest. `showFrame(image, frame)`, which sets a frame only where it differs.
  Fuzz Dump's fuzzballs, tufts, bolts, sparks and the lines over its board take
  them, and `showFrame()` goes to every game that wrote it out.
- **Stays:** pools that mean something else. Asteroid Breaker's drops past its
  size, House of Loom's throws, Fuzz Flux's caps, and what plays by time is
  `Turns` already. Fuzz Flux's `PiecesPainter` would fit, and may follow later.
- **Owns:** `lib/phaser/src/scene/`'s new files, Fuzz Dump's
  `src/scene/painters/`.
- **Adds to:** `lib/phaser/src/scene/index.ts`,
  `.agents/skills/phaser-core/references/library.md`,
  `.agents/skills/phaser-canvas-performance/SKILL.md` (its section on pools).
- **Done when:** Fuzz Dump's painters' specs pass with their assertions
  unchanged, and a steady frame there makes no more garbage than before.

#### LS. Two shapes of sound, and a sound build's cases, into `@fz/dev` (4 commits)

- **Builds:**
  - `onePole(x, cutoff)` in `@fz/dev/synth`, from Fuzz Dump's
    `tools/sounds/voices.mjs`. House of Loom's `lean()` becomes
    `x - onePole(x, 90)`.
  - `riseAndFall(peak, seconds, rise, fall)` in `@fz/dev/synth`, from Asteroid
    Breaker's `swell()` in `tools/sounds/hazards.mjs`, which Fuzz Flux's
    `whoosh()` writes inline. It isn't named `swell`, since Fuzz Flux has
    another of that name.
  - What the three `tools/build-sounds.spec.ts` repeat. Each game's `SoundBuild`
    is data its `tools/build-sounds.mjs` exports, `SOUND_BUILD`, so the runs of
    the build with a stand-in for ffmpeg are the library's own spec's alone. A
    game's spec holds the shipped sprite to its recipes, by
    `changedBuiltFiles()`, and its pins: the peak and the level read by
    `loudness()`, and the center by `energyShares()`.
- **Owns:** `lib/dev/src/synth/`, `lib/dev/src/sounds/`, and those games'
  `tools/sounds/`, `tools/build-sounds.mjs` and `tools/build-sounds.spec.ts`.
- **Adds to:** `.agents/skills/fuzzley-ui/references/dev.md`.
- **Done when:** every adopting game's sprite builds to the same bytes. The
  survey checked this by swapping the code for Fuzz Dump, House of Loom and Fuzz
  Flux. Asteroid Breaker's was not run, so it is checked here first.

#### LG. The shells' shared words and wiring (8 commits)

- **Builds,** each with its adopters in the same commit:
  1. `LOAD_QUESTION` in `@fz/game-ui/bug_report`: Minesweeper, Sudoku, Snake,
     Asteroid Breaker, Brick Breaker, Fuzz Dump, the Solitaire Collection and
     `@fz/brick-wall`. Fuzz Flux's and House of Loom's say something else, and
     stay.
  2. `onOrOff(name, on)` and `lessMotionLine(chosen, on)` there too: the first
     in nine games, all but Minesweeper and the Solitaire Collection, and the
     second in Fuzz Flux, Fuzz Dump and House of Loom.
  3. `NEW_GAME_MENU_ACTION` in `@fz/game-ui/bar_overflow`: Fuzz Dump, Rickashay,
     Asteroid Breaker and Brick Fuzz Pop.
  4. `countOr(value, fallback)` in `@fz/core/json`, beside `booleanOr()`: Fuzz
     Dump and Asteroid Breaker.
  5. `Draws` and `nextDraw()` in `@fz/core/random`: Asteroid Breaker. Brick
     Breaker's seed lies in its field's `setup`, so it keeps its own unless it
     can take this with nothing it saves changing shape.
  6. A board's focus in `@fz/phaser/canvas`, `boardFocus()`, with `focus()` and
     `take()`: Snake, Fuzz Dump and Asteroid Breaker, and, given the element
     inside the board that takes the focus, Brick Breaker and `@fz/brick-wall`.
     Fuzz Flux's hides its ring, and stays.
  7. The shell specs' providers in `@fz/game-ui/testing`: the ten games whose
     bodies are the same, and `@fz/brick-wall`'s own test setup. Minesweeper's
     also seeds its dice, so it adds that to the shared ones.
- **Owns:** those pieces' new files, and the lines in each game that hold the
  copies. It touches no `src/view/`, `src/scene/` or `tools/`.
- **Adds to:** `games/fuzz-dump/README.md`, the libraries' `index.ts` and
  `testing` entries, `.agents/skills/fuzzley-ui/references/{core,game-ui}.md`,
  `.agents/skills/phaser-core/references/library.md`.
- **Done when:** no copy of the seven is left but those named, Fuzz Dump's
  README no longer offers what moved, and no game's main chunk grows by more
  than 1%.

#### LC. Two layout checks, into `@fz/dev/layout` (4 commits)

- **Builds:** `namedLayoutProblems()` moved from `@fz/dev/wall-layout` to
  `@fz/dev/layout`, and the copies of it, `namedFor()` in Fuzz Dump, Fuzz Flux
  and House of Loom, gone. Rickashay and Brick Fuzz Pop take it from its new
  home, and the games that write it inline take it, but for the
  Solitaire Collection: its copy is one of the few of its scripts' functions a
  spec covers, and without it they fall under their coverage floor.
  `inspectButtonSizes(least, except?)`, a check run in the page, from Fuzz
  Flux's and House of Loom's copies.
- **Owns:** `lib/dev/src/browser/{layout,wall_layout}.ts` and their specs, and
  the games' `tools/check-layout.mjs` and `tools/layout/`.
- **Adds to:** `.agents/skills/fuzzley-ui/references/dev.md`.
- **Done when:** every game's `check:layout` passes and, with a fault planted by
  hand, reports it in the words it used before.

#### Q0. The lifts' gate pass (about 10 commits)

`simplify`, then `code-review` at `high`, over `origin/main..fuzz-snooze-lift`.
What they found went to two fresh workers: Q0a, the drawing and the shells, and
Q0b, the sounds and the reports. They also lifted `arc()`, a pitch's way up and
down, into `@fz/dev/synth`, and `trustedRecord()`, a part of a report read as a
record of known keys, into `@fz/core/json`, where R2 and U3 take it; and took
`showFrame()` to the 18 other places that wrote it out. Then **G0**.

### 5.2 Phase 2: the game, on `fuzz-snooze`

#### O1. The sketch made exact, and its recorded games (4 commits)

- **Waits on:** nothing. It runs beside Phase 1.
- **Builds:** in `docs/fuzz-snooze/`:
  1. `sketch/exact.mjs`, and `engine.mjs` and `bots.mjs` on it: C1's arithmetic,
     whole steps and counted dice, and §2.4's six faults mended. Its log gains
     what §4.3's events hold and it doesn't: `low`, `push`, `arc`, what brought
     a `wake` or a `drowsy` on, and how many a `jolt` will wake.
     `mocks/view.mjs`, `mocks/play.mjs` and `mocks/make-mocks.mjs` read and set
     the new timers, `mocks/make-play.mjs` lists the new module, and
     `mocks/play.html`, the screens and the storyboards are made again. A
     picture that looks the same is not committed again.
  2. `report.mjs` plays its games in several processes at once, on at most half
     the machine's cores. It took 325 seconds in one. It writes `results.md` and
     `results.json` again.
  3. `design.md`'s figures mended where they moved, each with what it was.
  4. `sketch/golden.mjs`, which writes C2's fixtures into a folder it is given.
- **Owns:** `docs/fuzz-snooze/sketch/`, `docs/fuzz-snooze/mocks/`.
- **Adds to:** `docs/fuzz-snooze/design.md`.
- **Done when:** on Normal each bot's middle game ends within 1 wave of the
  design's, and on Slow within 2; the fixtures are no more than 240 KB; and
  writing them twice gives the same bytes. If a bot ends further off, it stops
  and says so before R1 starts.

#### K1. The workspace (5 commits)

- **Waits on:** nothing. It runs beside Phase 1.
- **Builds:** `games/fuzz-snooze/` started as a copy of Snake's, as
  `frontend/games/AGENTS.md` says, cut to an empty board: its configs (port
  9011, `soundLab: true`, `phaserGameLayers({ exact: true, heldAsRules })`, the
  three test projects), its page with the title, description and structured
  data, its README, an empty scene that draws the sky's ground, and a shell with
  the bar. Its place in every list of games: `site/games.json`,
  `site/src/app/provider/games.ts` (`inDevelopment: true`), the root
  `README.md`, `docs/operations.md`, and `phaser-core`'s list of the games laid
  out as Snake is. CI needs no change: a new game falls into the test part "the
  rest".
- **Owns:** `games/fuzz-snooze/`.
- **Adds to:** the lists above, `yarn.lock`.
- **Done when:** the site builds with the game at `/play/fuzz-snooze/`, and no
  word of Snake is left in its folder.

#### K2. The contracts, and stand-ins for what fills them (5 commits)

- **Waits on:** K1, for the workspace.
- **Builds:** §4.3's and §4.4's types, each with its doc comment; `tuning.ts`,
  `speed.ts`, `stepper.ts` and `feel.ts` with the design's numbers; the lists of
  frame, face and sound names; `run/run.ts`, the run's stages and what pause,
  resume and an end do, whose functions are final here, since U2 builds on them
  beside R2; and stand-ins behind the contracts: a field with one flock that
  doesn't move, one plain frame, a scene that draws discs, a silent sound map,
  and a thin `src/app/play/game.service.ts` that plays the field through
  `FieldPlay`, so that the page plays the real rules, and then the real scene,
  as each lands. It stays a stand-in until U2 fills it. A spec lists the
  stand-ins, and each package takes its own off the list as it lands.
- **Owns:** every file it creates, until the package that fills it starts.
- **Done when:** the page runs on stand-ins from the rules to the canvas, and
  each package below could start from these types alone.

After K2: V1 and I1. Once G0 is in too: A1, N1 and U1, and R1 with O1 as well.
All six run side by side as slots allow.

#### R1. The rules (13 commits)

- **Waits on:** K2, for `Field` and its events; O1, for the recorded games; G0,
  for `nextDraw()`.
- **Builds:** `src/rules/` but `run/`: `sineOf()`, the 20 flocks with their
  `faults()`, sway and sink, your slide with its room and push, static and
  drowsiness, sparks, yawns, tumblers, the rug, the jolt, points, waves, and the
  step in its order. Slow is a tuning worked out from the speed, once. Specs
  drive the public functions on small fields drawn as text
  (`src/testing/field_picture.ts`), hold each number the design states, hold
  C18's six, and play the recorded games step for step. Its first commit runs
  `sketch/golden.mjs` to write `src/rules/golden/`.
- **Owns:** `src/rules/` but `run/`, `src/testing/{field_picture,replay}.ts`.
- **Done when:** all 6 recorded games match, event for event and at each wave to
  the bit; the rules' coverage is at its floor; and a mutation pass over the
  files it owns leaves no mutant alive without a spec or a reason (§6.6).

#### R2. Saved and reported games (5 commits)

- **Waits on:** R1, for fields that have really been played.
- **Builds:** `src/rules/run/`: a field as storage keeps it, read back with
  nothing trusted; a reported game, each record of it read by `trustedRecord()`;
  and what K2's `run.ts` still lacks in specs, with no change to what it offers.
  A recorded game saved and read back at every wave ends exactly as it did
  unbroken.
- **Owns:** `src/rules/run/` but `describe.ts`.
- **Done when:** that holds for all six, every field of `Field` is in the saved
  game's spec or named there as left out, and a mutation pass is clean.

#### B1. The players, and the long games (4 commits)

- **Waits on:** R1, for rules to play.
- **Builds:** the sketch's three bots in `src/testing/players/`, held as rules
  are (`heldAsRules`) and to C2's figures; long games in
  `src/testing/long_games/` that watch C18's six and the promises of the rules
  (a tell always ends in a yawn, static reaches whom it set out for, nobody is
  stuck between two on the rug); and a benchmark of a step.
- **Owns:** `src/testing/{players,long_games,benchmarks}/`.
- **Done when:** every figure matches, and the `sim` project takes under a
  minute on the devbox. In the trial a step, with its bot thinking, took under 3
  µs, so 300 games are seconds of work.

#### A1. The art and its colors (8 commits)

- **Waits on:** K2, for the names of frames; G0, for `kindBody()`,
  `kindEyes()` and `kindMarks()`.
- **Builds:** `src/view/art/`: the five kinds at three lifts and you at eight
  (C6), the faces with the half-woken one (C7), `FILL` (C8), the spark, the
  yawn, the ring, the tuft, the rug and the sky's still specks, all as commands
  from `@fz/phaser/shapes`. `src/view/colors/`: the palette from its roles, and
  `contrast.spec.ts` (C9). The catalog's pictures of the kinds for How to play.
- **Owns:** `src/view/art/`, `src/view/colors/`.
- **Done when:** every pair holds 3:1 in all four palettes; the atlas is under
  2,048 px a side at the largest scale; and a sheet of every frame at 40, 24 and
  18 px, which the worker looks at and doesn't commit, shows each kind apart and
  static rising.

#### V1. The layout, the life and the motion (12 commits)

- **Waits on:** K2, for `Field`, `Frame` and `Feel`. Its specs build their
  fields by hand, through one helper in `src/testing/`, and S1's play real ones.
- **Builds:** the layout at every shape (C12); the frame, written in place, each
  thing between its last step and this one; the life: breath, moods and gaze, a
  Yawner's stretch, a Tumbler's rock, your lean, sag and push; the effects:
  floats, tufts, rings, bolts (C11), the shake, the flock settling at the end;
  and Less motion's feel. Everything that looks random is `hashShareOf()` over
  an id, so a replay looks the same.
- **Owns:** `src/view/{board,life,effects}/`, `src/view/feel.ts`,
  `src/testing/built_field.ts`.
- **Done when:** a spec holds each moment of the design's storyboards to its
  time; each number of "Feel in numbers" is in `PINNED_FEEL` and held; and a
  steady frame allocates nothing in the view's own code.

#### I1. Input (4 commits)

- **Waits on:** K2, for `Steer` and `HeldWays`.
- **Builds:** `src/view/input/`: keys by where they sit (`←` `→`, A D, Space, X
  `↑`), the finger's slide in each of the three ways, the drag speed, Always
  spark, and what counts as fresh after a wait (C13, C14). It reads plain
  numbers. It knows no Phaser event and no element.
- **Owns:** `src/view/input/`.
- **Done when:** its specs cover two fingers at once, a finger down while a key
  is held, a turn back after a wall, a finger or a key already down at Resume,
  Always spark on while the field waits, and the player looking away.

#### N1. The sounds (6 commits)

- **Waits on:** K2, for the names; G0, for `onePole()`, `riseAndFall()`,
  `arc()` and a `SoundBuild` as data.
- **Builds:** the 29 recipes in `tools/sounds/`, `tools/build-sounds.mjs` on
  `runSoundBuild()`, the pinned measures, the sprite in Ogg and AAC, which event
  plays which sound (`src/view/sounds/`, the wake's ladder among them), and the
  sound lab with four scenes: a run of 8 wakes, a jolt's chain, a wave cleared,
  and an end with a new best.
- **Owns:** `tools/build-sounds*`, `tools/sounds/`, `tools/sound-lab*`,
  `src/view/sounds/`, `src/scene/sounds/`.
- **Done when:** the design's 7 checks hold, each measure is pinned, and the
  sprite is no more than 250 KB in each format.

#### U1. The shell's frame (9 commits)

- **Waits on:** K2, for a run and a scene to show; G0, for LG's pieces.
- **Builds:** the bar and its menu; the board with its focus, its label and
  role; the readouts, above the sky or beside it; the line under the sky; the
  strip, with Jolt that fills and the left and right buttons; the keys' panel on
  a wide screen; and the cards that start, pause and fail. Every place a control
  can stand, at each shape. The words are the design's `words.mjs`, passed
  through the `player-text` skill.
- **Owns:** `src/app/{bar,board,readouts,controls,line,styles}/`,
  `src/app/app.component.*`.
- **Done when:** each control works by touch, mouse, keyboard and a click with
  no hold, a press on a button leaves the keys with the board, the page still
  plays through K2's `game.service.ts`, and the worker has looked at each shape
  in a browser.

#### U2. Playing (8 commits)

- **Waits on:** U1, for where things show; R1, for a game that plays to its end;
  K2, for `run.ts` and the events.
- **Builds:** `GameService`, which extends `RunLifecycle` and plays the field
  through `FieldPlay`; pausing by itself when the page is hidden or loses the
  focus, and the wait after (C14); the readouts, the line and what the announcer
  says (`src/rules/run/describe.ts`); settings, stored; Speed's question; the
  result card, 1.2 seconds after a landing, and New best!; and the records for
  each speed, which a tuned or a reported game stays out of.
- **Owns:** `src/app/{play,settings,result,stats}/`,
  `src/rules/run/describe.ts`.
- **Adds to:** `src/app/app.component.*`, `src/main.ts`.
- **Done when:** a whole game plays through the service in a spec, from the
  first key to Try again, at both speeds, and nothing that changes every frame
  is a signal.

#### U3. Help, saves, reports and the debug menu (8 commits)

- **Waits on:** U2, for the service and the records; R2, for saved and reported
  games; A1, for the catalog's pictures.
- **Builds:** How to play, loaded on demand, with the 5 kinds, the controls'
  table and Score's; the game taken up after a reload; the bug report, its tag
  `fz1`, its parts read by `trustedRecord()`, and a reported game loaded
  through `LOAD_QUESTION`; Clear history; and
  the debug menu at `?debug`, which tunes `Tuning` and `Feel` (C4).
- **Owns:** `src/app/{help,bug_report,debug}/`,
  `src/app/play/saved_game.service.ts`, `src/app/stats/history.ts`,
  `src/view/debug/`.
- **Adds to:** `src/app/settings/`, `src/app/play/game.service.ts`,
  `src/app/app.component.*`.
- **Done when:** a game reloaded in mid-wave goes on as it would have, a
  reported game keeps out of the records, and the word list of the `player-text`
  skill has the game's words.

#### S1. The scene (10 commits)

- **Waits on:** A1, for frames; V1, for the layout and `Frame`; I1, for its
  readers; N1, for the sprite; R1, for a game to play; G0, for `FuzzballSprite`
  and `DrawnPool`.
- **Builds:** the atlas on `BakedAtlas`; a painter each for the sky and rug, the
  fuzzballs, the sparks and yawns, the tufts and rings, and the bolts; the
  camera's shake; keys and pointer handed to I1's readers; the sounds, heard
  from events, once a frame each; the palette and the pixel ratio changed in
  play; and a lost context drawn again.
- **Owns:** `src/scene/` but `sounds/`'s files, `src/testing/fake_shell.ts`.
- **Done when:** a game plays from its first key to its end in a headless spec,
  the scene lets go of all it follows as it ends, and the worker has watched
  each of the design's 8 storyboards happen in a browser, in K2's thin shell or
  in U2's where that is in.

#### T1. The checks, the pictures and the README (8 commits)

- **Waits on:** S1 and U3, for the whole game.
- **Builds:** `tools/check-layout.mjs`, one pass for each way to slide by touch,
  its floors set (C12), with LC's two checks; `tools/capture-screenshots.mjs`
  and the catalog's `preview.webp` and `thumb.webp`; the APIs those scripts
  read; each layer's coverage floor raised to a little under its figures; the
  last stand-in gone; and the README.
- **Owns:** `tools/check-layout*`, `tools/capture-screenshots*`,
  `src/testing/*_api.ts`, `vitest.config.ts`, `README.md`.
- **Adds to:** the site's catalog entry and its images.
- **Done when:** `yarn workspace fuzz-snooze check:layout` passes at every
  shape, turn and way to slide, and no stand-in is left on K2's list.

#### Za. The game's gate pass (about 4 commits)

`simplify`, then `code-review` at `high`, over the whole phase. A fresh worker
fixes what they find. The orchestrator then plays one game with keys and one by
each way of touch in headless Chrome. Then **G1**: the game is live, marked "In
development".

### 5.3 Phase 3: finishing, on `fuzz-snooze` after G1

F1 and F2 ran before G1, F3 became F3 and F4, and F5 was added, as "As
built" says.

- **F1. Words and access (6 commits).** Waits on: G1. Every word a player reads
  or hears, by `player-text`; the game played with keys alone, by Buttons, by
  Tap, with Always spark, on Slow and with Less motion, by
  `web-game-accessibility`; what a screen reader hears, read back. Owns the
  words, wherever they are.
- **F2. Speed (6 commits).** Waits on: G1. A trace of the busiest moment, a jolt
  through 7 with 32 sleepers on wave 20, and of a steady frame, by
  `phaser-canvas-performance`; §9's budgets measured and met; the chunks
  weighed. Owns the scene and the view's hot paths.
- **F3. Health, the pictures and "As built" (7 commits).** Waits on: F1 and F2.
  A `simplify` pass over the game as it stands; Fuzz Dump's on-screen buttons
  and this game's set side by side, and lifted if they mean the same (§3.5); the
  game's `AGENTS.md` with `CLAUDE.md`, and a `fuzz-snooze-testing` skill, but
  only for the rules and steps an agent would get wrong without them (C18, the
  recorded games, the pinned numbers); the README's list of what a library may
  take later; the catalog's images retaken; and "As built" at the top of this
  file.
- **Zb. The last gate pass (about 4 commits),** as Za. Then **G2**.

---

## 6. Running it

### 6.1 Before it starts

1. **Your word to build,** and your answer to one question: may each gate push
   to `main` as it passes, as the last builds did, or should each wait for you?
   A push to `main` deploys. Your answer on 2026-12-27 was "yes", which the
   orchestrator read as: build, and push each gate as it passes. It told you so,
   and you can still have the pushes wait.
2. **Play the sketch,** if you want to change a rule first (§2.3).
3. **This file on `main`,** or on the integration branch if you'd rather hold
   it.
4. **Measure it:** `/measure start fuzz-snooze`, and `/measure stop` after G2.
5. **Two integration branches from `origin/main`,** each in its own worktree,
   installed as the skill says: `fuzz-snooze-lift` in
   `.claude/worktrees/fs-lift` and `fuzz-snooze` in `.claude/worktrees/fs-game`.
   Only the orchestrator moves them.
6. **The agent types** `build-worker` and `commit-reviewer` offered in the
   session. If one is missing, take the way out the skill gives, and write it
   into every brief.

### 6.2 Slots and order

Four workers at once, or five where five are ready and none waits on another. A
package starts as soon as what it waits for has landed and a slot is free.

| When                  | Ready                        | Start first                                                                                  |
| --------------------- | ---------------------------- | -------------------------------------------------------------------------------------------- |
| At the start          | LK, LP, LS, LG, LC, O1, K1   | LG, LK, O1 and K1: the longest lift, the art's, and what R1 and K2 wait for. Then LP, LS, LC |
| K1 in                 | K2                           | K2, ahead of any lift not yet started                                                        |
| K2 in                 | V1, I1                       | The lifts not yet started, since G0 holds more; then V1, then I1                             |
| All five lifts in     | Q0, then G0                  | The orchestrator then rebases `fuzz-snooze` onto `main`                                      |
| K2 and G0 in          | A1, N1, U1; R1 once O1 is in | R1 first, then U1, A1 and V1. N1 and I1 take the next slots                                  |
| R1 in                 | R2, B1; U2 once U1 is in     | U2, then R2                                                                                  |
| A1, V1, I1, N1, R1 in | S1                           | S1                                                                                           |
| R2, U2, A1 in         | U3                           | U3                                                                                           |
| S1, U3 in             | T1                           | T1                                                                                           |
| Every package in      | Za, then G1                  |                                                                                              |
| G1 in                 | F1, F2                       | Both, then F3, Zb, G2                                                                        |

A slot with nothing ready stays empty. A1, V1, I1, N1 and U1 take nothing from
the rules but their types, so none of them waits for R1.

### 6.3 Ports

The game's own server is 9011. A worker that looks at a page runs it on its
slot's port, with `--strictPort`: 9131, 9132, 9133, 9134 or 9135.

### 6.4 Files two packages touch

- **K2's stand-ins pass to the package that fills them** as that package starts.
  `src/app/play/game.service.ts` is U2's to fill. U1 keeps the page playing
  through it as it is.
- **`games/fuzz-dump/README.md`** loses lines to LK and LG both. The one that
  lands second settles it at its rebase.
- **`src/app/app.component.*`:** U1, then U2, then U3, each after the one before
  has landed. They are a chain for that reason, and one package would pass the
  skill's 15 commits.
- **The skills' references** gain lines from several lifts at once. A collision
  is settled at the rebase by keeping both.
- **Fuzz Dump** is touched by all five lifts, each in its own files: LK in
  `src/view/art/`, LP in `src/scene/painters/`, LS in `tools/sounds/` and the
  sound build's spec, LG in `src/app/` and `src/testing/`, LC in
  `tools/check-layout.mjs`.
- **`src/view/feel.ts`** is V1's. A1 and S1 ask for a number in their report
  instead of adding one.

### 6.5 The briefs

Each is the skill's template (its §3), filled from this file: the package's
section quoted whole, with the calls of §2 and the contracts of §4 it leans on,
its slot's port, and these:

| Packages   | Rules first                                                 | Skills                                                                                        |
| ---------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| LK, LP     | `lib/phaser/AGENTS.md`, each adopting game's                | `phaser-core`; for LP, `phaser-canvas-performance`                                            |
| LS, LC     | `lib/dev/AGENTS.md`, each adopting game's                   | `fuzzley-ui`                                                                                  |
| LG         | `lib/{core,game-ui,phaser}/AGENTS.md`, each adopting game's | `fuzzley-ui`, `angular-testing`                                                               |
| O1         | `.agents/AGENTS.md`                                         | none                                                                                          |
| K1, K2     | `frontend/games/AGENTS.md`                                  | `phaser-core`, `fuzzley-ui`                                                                   |
| R1, R2, B1 | `frontend/games/AGENTS.md`                                  | `fuzzley-ui`, for its core reference                                                          |
| A1, V1, I1 | `frontend/games/AGENTS.md`                                  | `phaser-core`                                                                                 |
| N1         | `frontend/games/AGENTS.md`                                  | `fuzzley-ui`, for its dev reference                                                           |
| U1, U2, U3 | `frontend/games/AGENTS.md`                                  | `fuzzley-ui`, `angular-developer`, `angular-testing`, `web-game-accessibility`, `player-text` |
| S1         | `frontend/games/AGENTS.md`                                  | `phaser-core`, `phaser-canvas-performance`                                                    |
| T1         | `frontend/games/AGENTS.md`, `site/AGENTS.md`                | `fuzzley-ui`, `github-actions-ci-cd` if a workflow changes                                    |
| F1, F2, F3 | the same                                                    | as each says in §5.3                                                                          |

Every brief also carries, in these words:

- C19: nothing in the game names the plan, its call numbers or its folder.
- C4: a number of the rules or the feel is an argument, with no default.
- No commit message carries an attribution line.
- Before a lift: check the target entry's fence in the library's
  `eslint.config.js`.

### 6.6 Mutants

R1 and R2 each end with one mutation pass over the rules they own, from
`frontend/`: `yarn mutants games/fuzz-snooze <list>`, the list a file kept
outside the repository. A mutant that lives gets a spec, or is named in the
report with why no spec can tell it apart. No other package runs mutants.

### 6.7 Landing and gates

A package lands by the skill's §6: its report read, its branch rebased and
compared, the check run, then a fast-forward. A gate is:

1. its gate pass landed;
2. rebased onto `origin/main`, then `yarn verify:full` in the queue;
3. with your word (§6.1), pushed by `merge-to-main`, CI watched to its end, and
   the live site looked at;
4. a private page for your phone with what the gate brought, what to try, and
   what is open.

---

## 7. Stopping and starting

- **The log** is `.claude/build-log.md` in `fs-game`, which git ignores: a line
  for each package started and landed, each collision, each decision, each tip
  before a rebase, and each gate.
- **A stop at any point** leaves the two integration branches, each package's
  branch and worktree, and the log. Only work since a worker's last commit is
  lost, and `main` stays as the last gate left it.
- **To start again:** read the log's end, then `git log` of both branches past
  `origin/main`, then `git worktree list`. Each package's worktree still there
  is a package under way: a fresh worker takes it up, its brief saying where the
  last one stood.
- **If the week's allowance runs out,** the build waits for the reset
  (Wednesdays, 02:00 UTC) and goes on the same way.

---

## 8. Practices, layer by layer

The house's rules hold everywhere. These are the ones each layer leans on.

- **TypeScript:** Google's style; no `as any`; explicit return types on what is
  exported; `readonly` for what isn't meant to change; a union derived from its
  list; an optional property left out, never set to `undefined`. Names in the
  game's own words: flock, sleeper, napper, rug, spark, static, jolt, yawn,
  drowsy.
- **The rules:** plain functions over plain records, on `@fz/core` alone. A
  field is changed only by the rules' own functions. A rule is written once, and
  everything else asks it. No `Math.random()`, no `Date.now()`, no arithmetic
  the fence refuses. Nothing is allocated in a step that wakes nobody.
- **The view:** what to draw, where and when, as data. No Phaser and no Angular.
  Frames written in place.
- **Phaser 4:** the scene decides nothing. One atlas, pooled images, and nothing
  allocated in `update()`. Nothing in a frame may throw, since one error stops
  Phaser's loop for good. All it follows is let go as it ends. The keyboard
  listens on the board, through `onKeyDown()` and `onKeyUp()`.
- **Angular:** signals and `computed()`; templates that bind and don't compute;
  the libraries' pieces before the game's own; what is shown is also said, by
  roles, names and states. Nothing the bar lies in takes a `transform`, `filter`
  or `contain`. Loaded on demand with `onDemand()`, not `@defer`.
- **Sass:** `@fz/style`'s tokens, named breakpoints, nesting no deeper than 3.
- **Libraries:** by the skill's "Changing a library". A lift keeps its adopters
  as they were, and changes the skill's reference in the same commit.
- **Specs:** arrange, act, assert, one behavior each. Real objects before mocks.
  Each can fail, and where that isn't plain, the code is broken to watch it
  fail. A helper only one folder's specs use goes in that folder's `testing/`.
  No code bends to its specs.
- **Oracles:** a recorded game or a figure that fails is a fault in the game,
  and is never written again to pass. A pinned number, sound measure or floor
  changes only at your word.
- **Words:** by `player-text`. Talk to the player, use the word on the button,
  digits, sentence case, no praise.

---

## 9. Checks and budgets

| What                          | Held by                                | Bound                                                                                                                                                                                                                                                                             |
| ----------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The rules, against the sketch | `src/rules/golden/`                    | Every event and every wave of 6 games, to the bit                                                                                                                                                                                                                                 |
| The bots, against the sketch  | `src/testing/players/`                 | Every figure of 20 seeds, for 3 bots at 2 speeds                                                                                                                                                                                                                                  |
| What is kept out (C18)        | Specs in the rules, and the long games | Never eased                                                                                                                                                                                                                                                                       |
| The recorded games' size      | A spec                                 | 240 KB                                                                                                                                                                                                                                                                            |
| Mutants on the rules          | `yarn mutants`, in R1 and R2           | None alive without a spec or a reason                                                                                                                                                                                                                                             |
| Coverage                      | `vitest.config.ts`                     | Rules: 100% of lines and functions, 99.5% of branches. View: 99% and 96%. Scene and shell: 98% and 94%, then raised to a little under their figures                                                                                                                               |
| Colors                        | `contrast.spec.ts`                     | 3:1 in all four palettes                                                                                                                                                                                                                                                          |
| Sounds                        | `tools/build-sounds.spec.ts`           | The design's 7 checks: no peak over -1 dB; the jolt loudest; a spark at least 6 dB under every wake; wakes within 2 dB of the first; at least half the energy from 300 to 5,000 Hz; none over 500 ms but the rare ones; the end longest, under 2 seconds. And the pinned measures |
| The sprite                    | The same                               | 250 KB in each format; by Fuzz Dump's rate, about 105 and 160                                                                                                                                                                                                                     |
| The main chunk                | Read at each gate                      | 135 kB gzipped; Fuzz Dump's is 120                                                                                                                                                                                                                                                |
| The scene's chunk             | The same                               | 25 kB gzipped, without Phaser                                                                                                                                                                                                                                                     |
| Other games after a lift      | Each lift's report                     | The same pixels and sprite bytes; chunks within 1%                                                                                                                                                                                                                                |
| The atlas                     | A1's spec                              | No side over 2,048 px at the largest scale                                                                                                                                                                                                                                        |
| A frame                       | F2's trace                             | Update and draw under 4 ms on the devbox at the busiest moment; no garbage in a steady frame but numbers the engine boxes                                                                                                                                                         |
| Layout                        | `check:layout`                         | Every shape and way to slide; C12's floors; every button at least 44 px each way                                                                                                                                                                                                  |
| The long games                | The `sim` project                      | Under a minute on the devbox                                                                                                                                                                                                                                                      |

---

## 10. Risks, and what answers them

- **Nobody has played it.** The bots say how one rule compares with another, not
  whether it is fun. Playing the sketch before O1 is the cheapest answer (§2.3).
  After that, every number is tunable at `?debug`. A changed rule goes into the
  sketch first, and the recorded games are written again from it, up to G2.
- **Bookends is a wall** (waves 18 and 30), and **a game may be too long for a
  phone.** Both are numbers or rows of a flock, not code. From G1 you can try
  them. The plan changes neither by itself.
- **A lift changes another game.** Each is held to the same pixels or bytes, and
  one that can't keep them stops short. G0 is pushed by itself, so a fault there
  is plain to see and to undo.
- **Static doesn't read on your fur.** C6 stands it further out, A1 looks at it
  at the smallest size, and the Jolt button fills as well.
- **The slide feels wrong under a thumb.** Drag, its speed and the strip have
  never been tried on a phone. They are numbers in `Feel`. Your phone at G1 is
  the test.
- **Sleepers are small on a phone on its side:** 17 to 22 px a width. The
  outline still tells the kinds apart at 16 px on the design's sheet, and A1
  checks the house's at 18.
- **R1 is the longest package, and four others wait on it.** It starts first,
  and A1, V1, I1, N1 and U1 need only its types.
- **The machine runs out of memory.** Heavy checks wait in the queue, one at a
  time. A worker runs single spec files as it goes.
- **The name** hasn't been searched in a trademark register. That is yours to do
  before the mark comes off.

---

## 11. Finishing

- **"As built"** goes at the top of this file: what each phase landed, where the
  build left the plan and why, the budgets as measured, what it cost, and a list
  for you.
- **"In development"** stays until you take it off.
- **The branches and worktrees** are removed once G2 is in, by `merge-to-main`'s
  last step.
- **This folder** moves to `docs/archive/` at your word. By C19 nothing in the
  game names it, so the move changes nothing else.
