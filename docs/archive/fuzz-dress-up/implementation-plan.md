# Liana's House of Loom: the implementation plan

**Built** from 2026-12-01 to 03 and merged into `main`, as "As built"
below says. The game is live in the catalog, marked "In development" until
you take the mark off (§11). **Archived** with the design on 2026-12-04, at
your word: "Since the build", at the end of "As built", says what moved.

Written 2026-12-01, as a companion to
[`design.md`](design.md). The design says what the game is: its 52
decisions, its wardrobe and rooms, its requests and guests, its numbers,
its look, its sounds and Liana. This file says how to build it:

- the rules you set for this build, and where each is kept (Your rules);
- the plan's own calls, which fill what the design leaves open or meet the
  house's code where the design couldn't see it (§2);
- what the game takes from the house's libraries as they are, what it adds
  to them, and the new library it starts, `@fz/dress-up` (§3);
- the game's architecture and the contracts its parts share (§4);
- five phases, each ending pushed to `main` as a demo, and the packages of
  work in each, with what each owns and when it is done (§5);
- how the packages run side by side, how each phase is merged and pushed,
  and how the build stops and starts again (§6, §7);
- the practices each layer keeps (§8), the checks and budgets (§9), the
  risks (§10), and the finish (§11).

Revised the same day after another engineer's review of it: §12 lists
each finding, what it changed, and why the few not taken weren't.

Where this file and the design disagree, this file is the newer, and §2
says why at each point. The build runs by the `multi-agent-build` skill,
every commit is reviewed by the `commit-review-process` skill, and each
phase reaches `main` by the `merge-to-main` skill, at the gates §6.8 lists.

Paths are relative to `frontend/` unless they start with `docs/`,
`.agents/` or `.github/`.

**What it was written from:**

- `design.md`, read whole, and its mocks' screens. The sketch's code read
  for its shape: `sketch/rules.mjs` (the look's 31 kinds of wish and the
  judge), `sketch/house.mjs` (the room's 8 kinds of wish and the house's
  search), `sketch/room/game.mjs` (what each tap does), `motion.mjs` (the
  feel as functions of time), `screen.mjs` and `trim.mjs` (the layout and
  the decoration), the art's modules (`kit.mjs`, `doll.mjs`, `look.mjs`,
  `wardrobe.mjs`, `palette.mjs`, `room.mjs`, `room-plan.mjs`,
  `decor-shell.mjs`, `decor-floor.mjs`, `backdrops.mjs`, `liana.mjs`), the
  requests' and guests' JSON with `start.json`, `requests/liana.mjs`,
  `sketch/results.md`, and `sound/sprite.json`. The design was written
  without reading the house's code, as its brief asked. This plan is a
  separate ask and reads the code throughout.
- The house's libraries, through the `fuzzley-ui` and `phaser-core` skills
  and their code where a call hangs on it: `@fz/phaser/shapes` (its
  commands, `svgOf()`, curves and `dashes()`), `@fz/phaser/scene` (the
  bakes, `paintCommands()`, the canvas textures), `@fz/style/fuzzball`
  (the faces), `@fz/phaser/sound` (`SpritePlayer`), `@fz/game-ui/levels`
  and `@fz/core/levels`, `@fz/dev/eslint` (`phaserGameLayers()`' `layered`
  libraries), `@fz/dev`'s synth, `@fz/ui`'s icons, and `@fz/brick-wall`'s
  package, the one library laid out in a game's layers.
- Fuzz Flux, the newest game, as built: its workspace, configs, floors and
  CI part, its timeline (`src/view/timeline/`), its settings' Less motion,
  and its plan's "Part 2, as built"
  ([`implementation-plan.md`](../fuzz-flux/implementation-plan.md)),
  whose layout this plan keeps, and whose lessons it takes (§10).
- The site's catalog (`site/src/app/provider/games.ts`, `categories.ts`,
  `site/games.json`), and `.github/workflows/verify.yml`'s test parts.
- The skills that run a build: `multi-agent-build`,
  `commit-review-process`, `merge-to-main`, `player-text`,
  `web-game-accessibility`, `angular-developer`, `angular-testing`,
  `phaser-canvas-performance` and `github-actions-ci-cd`.
- The week, read with `/measure limits` on 2026-12-01: 95% used,
  resetting Wed Dec 02, 02:00 UTC, a week's allowance about $2,531 by the
  account's readings. The ledger's last build, Fuzz Flux's game, cost
  $1,037 for 179 commits, $5.79 a commit.

## As built (2026-12-03)

Built from 2026-12-01 to 03 by the `multi-agent-build` skill, five phases
each pushed to `main` as this plan's §6.8 has it, every commit reviewed.
It came to 276 commits from `main`'s 94c5cf0d, the gates' own fixes and
passes among them, against §1's "about 200 commits in 40 packages" besides
the gates' own, and the game is live at https://fuzzley.games, still "In
development". A package named for a gate (G0F, G1F, G1G, G2F, G3F, G3G,
G4F) answered that gate's whole-phase review, and Za to Zc and Z1 were
§6's health passes. The work log (§7) stayed on its branch,
`house-of-loom-log`, until you said it could go, on 2026-12-04.

| Gate | Pushed                                   | Commits | What it carried                                                                                                                                                                                                                             |
| ---- | ---------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G0   | 12-02 03:22 UTC, 1ccbde2f                | 14      | Phase 1: the libraries' new pieces (LS, LM, LU) and G0F's answers to the phase's review; every game's main chunk about 2% larger, as Q1 measured it (8,271 bytes, the 31 new icons), kept at your word of 12-02 ("just keep the 2% growth") |
| G1   | 12-02 15:22 UTC, 75d4052ec               | 155     | Demo 1, the dressing room: K1, K2 and Phase 2's 14 other packages, and R1F, the 10 packages landed ahead for Phases 3 to 5, Za's health pass, G1F and G1G                                                                                   |
| G2   | 12-02 19:31 UTC, c9eb5d4d1               | 36      | Demo 2, the house and its 6 rooms: N2, S2, U3, Zb, G2F, a retaken preview                                                                                                                                                                   |
| G3   | 12-03 02:14 UTC, e5e6e5a83               | 34      | Demo 3, requests and guests: S3, U4, U5, Zc, G3F, G3G                                                                                                                                                                                       |
| G4   | 12-03, the commit that adds this section | 37      | The finish: U6, U7, Z1, D4, F1, G4F, a wait in `check-report` for a debug menu that loads with the settings, and this section                                                                                                               |

G3's own Verify run was cancelled, not failed: 50e5cef85, a change to the
site's list from outside the build, reached `main` two minutes later, and
its run passed and deployed G3 with it. G4 was rebased onto it.

**At the tip, measured there:**

- The game runs 8,524 specs and `@fz/dress-up` 320, every coverage floor
  holding; every golden judgment matches the sketch's;
  `yarn report:visits` prints all 42 rows of the sketch's `results.md` as
  it has them; `yarn art:parity` holds all 151 drawings within §9's bound,
  the most apart the hanging mirror at 0.07%; the games kept under Demos 1
  to 3 load back whole.
- The main chunk with its preloads is 466.2 kB against §9's 403.5 kB.
  F1 moved the settings and the bug report out of it (488.1 to 463.5 kB,
  b2377f845). It is yours to weigh.
- The textures: at most 48, and a device-pixel peak under 16 million
  (15.998M, 387e9b5db), from 23.9M before F1 cut a backdrop's texture to
  the stage.
- `sim` on one worker: 10.6 s (Z1), under §9's 60 s.
- Layout shift on load 0; every control named in Chrome's accessibility
  tree; `check:layout` at every shape for the dressing room, a room, the
  house card, a request and its result, the front door, a guest, Looks
  with 24 kept and the picture's card, the stage's corners and the panel.

**From F1's report,** measured before G4F, on the log's branch and not
taken again at the tip:

- A frame at six times CPU throttle: medians within §9's 4 ms at rest, a
  room's Surprise me and a guest arriving; 4.1 to 4.3 ms at Surprise me,
  4.5 to 4.8 at a hold, 5.1 to 5.4 with every room thing tapped in turn,
  4.5 to 5.1 at Done. The fur is painted in 8 of a hold's 180 frames but
  takes 45 to 89% of each of those, over §9's half; baking its in-between
  frames is the lever.
- Of the main chunk, Angular Aria's tabs and menus are about 28 kB, the
  visits' records about 25 kB and the catalogs about 21 kB.

**What the build did that the plan doesn't say:**

- **`@fz/phaser`'s host batches one texture at a time on every game**
  (G3F, G3G): Phaser 4's shader for a batch of many textures left strips
  of a turned quad undrawn on a software renderer. The host calls
  `renderNodes.setMaxParallelTextureUnits(1)` at `READY`, as Phaser does
  on a phone; a first fix, `render.maxTextures: 1`, left the stage's mask
  unbound, which the screenshots caught before G3's push. Fuzz Flux at its
  busiest draws about 4 calls a frame where it drew 3, at the same speed.
- **`@fz/game-ui/motion`'s `followLessMotion()`** (G3F): a game's Less
  motion reaches the page's CSS motion, under `data-fz-less-motion`, as
  the system's does. Only House of Loom calls it; Fuzz Flux could.
- **`[fzRoomSheet]` in `@fz/game-ui`'s play room** (G3F): a sheet the game
  raises over the room isn't the player looking away.
- **Z1's lifts:** `svgImageOf()`/`svgCssImageOf()` in `@fz/phaser/shapes`,
  the sketches' xorshift and `drawFrom()` in `@fz/core/random` (eleven
  copies, `@fz/dress-up`'s own, four games' and `@fz/brick-wall`'s, onto
  it, each drawing the same), `installObjectUrls()` in `@fz/ui/testing`, `dyeShown()` and
  `NO_TURN` in `@fz/dress-up`. What it left, and why, is in its report in
  the log.
- **One fuzzball on the stage at a time:** a visitor takes the place of
  the one before, as the sketch's `hopIn()` has it (decision 21), where
  §5.4's S3 spoke of two at once.
- **The picture's flash** is a flat white over the stage, rounded by its
  clip, as the design draws it, not §5.2's soft disc.
- **The Plain backdrop's floor and seam** are worked out from the palette,
  at most 15 levels from the design's colors.
- **The front door's tiles** are 24 px across on a phone 320 wide, as the
  mock's 9 in a row needs, under §9's 44 for a button and 72 for a shelf's
  tile.
- **Choices left open, made by the packages:** New game empties the album
  too and its question says so; a kept look can't be worn while a request
  is in play; Picture is the main button on a desk too; a dressing-room
  tile lifts after 16 px, never a worn, locked, kept or Nothing tile, and
  rooms have no drag; Stargazer's walls and rug are blue, since a violet
  rug matched the fur. U7 lifted a tile after 8 px, and G4F took it to 16:
  Chromium on a touch screen makes a click of a touch that moves up to
  15 px.
- **No mutation pass over Phase 5's rules and view.** §6.6 asked for none
  there, and the build kept to it; D4's `house-of-loom-testing` skill now
  asks for one after any change to the rules or the view, so U6's album
  rules, F1's stage layout and the drag's `drop.ts` are first in line for
  one.

**What Z2 leaves for you** is §11's list as it stands, with these from the
build: the owner's list on the demo page (contrast pairs written down,
not held; words past their budgets; layout against the mocks), the main
chunk and the frame budget above, the 6 pools against §9's 7 (crackle
and sparks are one pool, `bolts`, since Frizzy's sparks are one drawing
turned), and which of `@fz/dress-up`'s parts are
this game's own and might move into it.

**Since the build:** at your word of 2026-12-04, the whole of `@fz/dress-up`
moved into the game and the library is gone. Its rules are in
`src/rules/slots/` (slots, spots and their rolls), `judge/judged.ts`,
`look/kept_looks.ts`, `visits/owned.ts` and `visits/visit_result.ts`; its
pages in `src/view/tiles/pages.ts`; its shell's pieces in `src/app/`, as
`app-` components; and its made-up cake in `src/testing/made_up/`. A path
under `lib/dress-up/` in this plan is where a piece was built, not where
it is.

The same day, at your word, the work log's branch and its worktree were
deleted, and this folder moved from `docs/fuzz-dress-up/` to
`docs/archive/fuzz-dress-up/`, every path that names it following it,
among them the game's specs, tools, skills, `AGENTS.md` and README, its
Vite config, the two designs that came after it, and the design's own
scripts, whose paths to `frontend/` climb one folder more. Run from here,
the design's scripts write the goldens, the report, the requests and the
page byte for byte as they were. This plan's own text keeps the paths it
was written with.

## Your rules for this build

You set these on 2026-12-01, asking for this plan. Each is written into
the plan where it acts, and a brief quotes the ones its package touches.

| You asked                                                                                                  | What the plan does                                                                                                                                                                                                                                                                                                                                                                                                           | Where        |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| "well scoped and easy to stop/start phases"                                                                | Five phases. Each ends with its work merged into `main` and pushed, so a stop between phases leaves nothing half-built that a player would see, only later phases' unseen packages, which §7.3 picks up. Within a phase, packages of 3 to 9 commits, and a work log on its own branch that a new session resumes from at any point                                                                                           | §5, §6.8, §7 |
| "The work will be parallelized where possible"                                                             | Four workers at once, five where five are ready. The rules, the art, the motion and the sound run as streams side by side, and a later phase's packages that no player sees run ahead of their phase                                                                                                                                                                                                                         | §6.2         |
| "maximize code readability and code quality and code health"                                               | The house's rules quoted in every brief; every commit reviewed; at each gate a health pass by the `simplify` skill and a review of the whole phase by the `code-review` skill; floors near 100% for the rules and the view; mutants on the rules; the design held as an oracle by goldens, figures and pictures; a dedupe pass before the finish                                                                             | §6, §8, §9   |
| "Utilize the existing libs … don't be afraid to extend existing or creating new libs"                      | §3.2 takes what the libraries have. Part 1 extends them: SVG paths and groups in `@fz/phaser/shapes`, painting with no Phaser, a sound held, keyed tracks and Less motion lifted out of Fuzz Flux, an undo stack, pictures saved and shared, the icons. A new library, `@fz/dress-up`, holds what any dress-up game would mean alike: slots and dyes, wishes judged, gifts, the shelf, the swatches, the chips and the cards | §3           |
| "place the game in the classic section of the gallery as in development"                                   | The catalog's entry is `category: "classics"` with `inDevelopment: true` from K1, and first goes live at G1                                                                                                                                                                                                                                                                                                                  | C22, §5.2    |
| "Merge to main and push the game at reasonable touch points as a demo but don't stop to wait for feedback" | Five gates, G0 to G4, each merged and pushed through `merge-to-main` on your standing word, the next phase starting as soon as it is pushed. What you send back later becomes numbers or a package, never a wait                                                                                                                                                                                                             | §6.8         |
| "Use available skills for code writing, review, and commit/push management"                                | Each brief names its skills (§6.5). Commits by `commit-review-process` with a `commit-reviewer`; packages by `multi-agent-build`; pushes by `merge-to-main`; CI by `github-actions-ci-cd`; the player's words by `player-text`; the gates' passes by `simplify` and `code-review`; the cost by `measure`                                                                                                                     | §6.5, §6.8   |

And the rules you gave for earlier builds, which hold here too: a build
keeps going through the weekly limit and, if the allowance runs out,
pauses and resumes after the reset; the work log never reaches `main`;
commits and pull requests carry no attribution lines; heavy checks run
one at a time on the devbox; and what you are to read from a phone is
published as a private page.

---

## 1. Summary

- **Five phases, each ending on `main`.**
  - **Phase 1, Foundations** (§3.3): about 10 commits in three packages,
    on `house-of-loom-lift`. Pieces any game could use, added to the
    libraries that hold their kind, and two lifted out of Fuzz Flux, which
    adopts them. No game of the house changes how it looks or plays. **G0**
    merges and pushes it alone.
  - **Phase 2, The dressing room** (§5.2): the first toy, whole. Dress a
    fuzzball in the 53 things a game starts with, the rest shown as gifts
    to come, dye anything, hold to charge the fur, Undo, Surprise me,
    Restart, the sounds, the settings and the bug report.
    **G1, Demo 1** puts the game in the Classics, marked "In development".
  - **Phase 3, The house and its rooms** (§5.3): the second toy. The house
    card, the 6 rooms, 60 room things that answer a tap, lights, and
    dressing up in a room. **G2, Demo 2.**
  - **Phase 4, Requests, guests and Liana** (§5.4): the goals. 36
    requests, 6 guests, stars, gifts off the loom, the front door and
    Liana's lines. **G3, Demo 3** is the whole game.
  - **Phase 5, Finishing** (§5.5): the album of looks, the picture, How to
    play in full, the drag, a dedupe pass, the game's rules for agents and
    a last pass over speed, input, the bundle and the words. **G4** pushes
    the game as built. "In development" stays until you take it off (§11).
- **The design is the oracle,** as the sketch was for Fuzz Flux (C1). The
  judge is held to the sketch's own judgments of thousands of looks and
  rooms; the solver to `sketch/results.md`, figure for figure; the art to
  the design's SVG files, picture by picture; the feel to `motion.mjs`'s
  numbers; the sounds to `sound/measures.md`.
- **The stage is drawn with Phaser and touched through the page** (C2).
  The rules and the view are plain TypeScript. The scene only draws. Every
  place a tap lands, the fuzzball, a room's 8 spots, the stage's corners,
  every tile, tab and swatch, is a real button laid out by the view's one
  layout function, so the shell and the scene can't disagree on where
  anything is.
- **The design's art is ported, not redrawn** (C3). It is written as SVG
  paths and groups. Part 1 gives `@fz/phaser/shapes` a path in SVG's own
  words and a group moved, faded or clipped as one, which the canvas
  paints with its own `Path2D`, so each drawing ports as a list of
  commands that the scene paints into textures and the page shows as an
  SVG image on a tile, from one drawing, drawn as the design's files are.
- **A move is a moment built in advance** (C9), as Fuzz Flux's timeline
  is: a pure function turns a change into every track, effect and sound
  cue at the design's numbers, and the scene samples it. The feel is data,
  tuned at `?debug`.
- **A new library, `@fz/dress-up`** (§3.4), laid out in a game's layers as
  `@fz/brick-wall` is, holds what knows no fuzzball and no room: slots
  filled, cleared and dyed; a seeded Surprise me; things owned and gifts;
  wishes judged and stars; the shelf, the swatches, the wish chips and the
  visit's cards. The dressing room and the rooms are its two users from
  the start, which is what keeps the controls one set (design decision
  24).
- **A contracts package (K2) fixes the types every stream shares,** with
  stand-ins for every drawing, so the scene and the shell are built before
  the art is whole, and each art package replaces its own stand-ins.
- **No two packages at work at once own one file** (§6.4), and a package
  a player would see in a pushed game, the scene's included, starts only
  once the gate before its phase is pushed (C26).
- **The longest chain** is the art's and the stage's: K1 → K2 → A0 → A1 → S1 →
  U1 → U2 → T1 → Za → G1, 18 commits from K2 to S1 against the look's rules'
  12 (D1 → R1), with the motion (V1) and the sound (N1) meeting it at S1. The
  house and the goals' pure packages run ahead in Phase 2's idle slots.
- **What it costs:** about 200 commits in 40 packages, besides the
  gates' own. At the last two builds' measured rates, Fuzz Flux's $5.79 a
  commit and Rickashay's $6.99, about $1,160 to $1,400; the last three
  plans ran from on their estimate to half again over, so $1,100 to
  $2,100, about half to four fifths of a week. The `multi-agent-build`
  skill's §1 puts a commit at about 0.6% of a week, which would make it
  120%; those two builds measured 0.23% and 0.28% a commit, and this plan
  goes by them. It can start at your word; after the week resets on Wed
  Dec 02 is best. §7.3 lets it stop and go on at any point.

```text
Phase 1, on house-of-loom-lift
  LS (paths, painting, a held sound), LM (tracks, Less motion, undo), LU (pictures, icons), side by side ── Q1 ── G0 pushed

Phase 2, on house-of-loom: the dressing room
  K1 ── K2 ──┬── D1 ── R1 ─────────────────────────────┐
             ├── A0 ── A1 ──┬── A2, A3, A4 (A4 after V1)┤
             ├── V1 ────────┤                          │
             ├── N1 ────────┴── S1 (after A1, V1, N1) ── U1 (also after R1) ── U2 (also after D2, A2 to A4) ── T1 ── Za ── G1 Demo 1
             └── D2
  ahead, as slots free (§6.2): H1 (after R1), A5 (after A1), V2, D3, D5, J1 (after H1), J2 (after J1), V3, A6, J3

Phase 3: the house and its rooms
  H1, A5 ── A6, V2; N2 (after G1, N1); S2 (after G1, A5, V2) ── U3 (after S2, H1, U2, A6) ── Zb ── G2 Demo 2

Phase 4: requests, guests and Liana
  J1 ── J2 ── J3; D3; D5; V3; S3 (after G2, S2, V3) ── U4 (after G2, S3, J1, J2, J3, D3, V3, N2) ── U5 ── Zc ── G3 Demo 3

Phase 5: finishing
  U6 (after G3, D5) ── U7 ── Z1 ──┬── F1 ──┬── Z2 ── G4
                                  └── D4 ──┘
```

---

## 2. Settled before code

### 2.1 What is yours already

- **The design's 52 decisions stand,** among them your 8 answers of
  2026-12-01 (decisions 36 to 43) and your last 7 (46, 48 to 52). This
  plan reopens none of them.
- **Your rules for this build,** above. No package waits on a question of
  yours, and no gate waits on your feedback. The one question the build
  may ask comes before it starts, and only if the reviewers' agent type
  is missing (§6.1).
- **§2.3 lists the calls you may want to overturn** before K1 lands. None
  blocks the start. A few, the game's address and its storage keys above
  all, can't change after G1 without losing what players kept.

The orchestrator's first commit on `house-of-loom-lift`, before any
package starts, adds a line under the design's title that points here and
says where this plan departs from it (C10, C21), so the design and the
game never read as disagreeing. It reaches `main` at G0. The faults this
plan found in the sketch (§2.4) are fixed in the sketch by the packages
that port them, each in the same commit as its port (C1).

### 2.2 The plan's calls

These fill what the design leaves open or meet the house's code where the
design couldn't see it. Each can be overturned without unpicking the rest.

**C1. The design is the oracle.** The game's rules are a port of the
sketch's, held to it four ways:

- **The judge:** a script beside the sketch, `sketch/golden.mjs` (J1),
  writes the sketch's own `judge()` and `judgeRoom()` over thousands of
  looks and rooms, and the game's judge must give the same answer to every
  one.
- **The solver:** the ported search finds the same fewest changes for every
  request and the same fewest things for every guest as
  `sketch/results.md`, and its random dresser, drawing from a port of the
  sketch's own seeded numbers, gives the same shares (J3).
- **The art:** each drawing, written as an SVG by `svgOf()`, is held to the
  design's own file in `art/svg/` by a script that draws both in Chrome and
  counts the pixels that differ (A1's `tools/art-parity.mjs`, §9).
- **The feel and the sound:** `FeelTuning` starts at `motion.mjs`'s `FEEL`,
  and every sound is held to `sound/measures.md`.

A rule the build changes on purpose is changed in the sketch in the same
commit, with its outputs written again (`report.mjs`, `golden.mjs`, the
JSON), so the sketch, the design's figures and the game never part. A
fault found in the sketch is fixed the same way, and named in the commit.

**C2. Four layers, and every tap on a button.** As in every game the house
draws with Phaser: the rules (`src/rules/`) and the view (`src/view/`) are
plain TypeScript, the scene (`src/scene/`) alone imports Phaser, and the
shell (`src/app/`) is Angular. Here the scene takes no input at all. Every
place a tap can land is a DOM button laid over the canvas: the fuzzball,
each of a room's 8 spots, the stage's 3 corners. Each is placed by the
view's `stageLayout()`, the same pure function the scene draws by. So
keys, a screen reader's names and the browser's own hit testing all come
with the button, there is no grid to keep in step with a drawing (Fuzz
Flux's C12), and `check:layout` measures the buttons themselves.

**C3. The art is the design's, read from its paths.** Every drawing in
`art/` is SVG elements written as text: paths in the full SVG vocabulary
(`M L H V C S Q T A Z`, absolute and relative), discs, ovals and boxes
turned about their middles, groups moved and turned, dashed stitches.
Part 1's LS gives `@fz/phaser/shapes` two commands for them, beside the
shapes it has: a path, kept in SVG's own words (its `d`, filled by the
non-zero or the even-odd rule, stroked with round ends and corners and a
dash where it has one, at an alpha), and a group (commands moved, turned
and scaled by an SVG transform, laid down as one at an alpha, inside a
clip). The canvas paints a path with its own `Path2D`, and `svgOf()`
writes both as SVG does, so each is drawn by the browser exactly as the
design's files are: no curve is flattened, the star glasses' even-odd
frames have no seam, a dot drawn as a stroke of no length is one dot, a
stroke at part alpha shows one alpha at its joints, the fur's patterns
are clipped to its disc, and a tile's SVG is about the size of the
design's own (about 1 KB on average, 9 KB at most). The ported art is then one
list of commands for two uses: the scene paints it into textures (C10),
and a tile shows `svgOf()` of it as an image (C15). Phaser draws the
stage as in every game; only what is painted into its textures changes.

**C4. The design's eyes.** The eyes are `art/doll.mjs`'s `eyes()`, ported
line for line (A1): `EYES`' place and size (each eye 22 units from the
middle, 6 above it, 13 by 17, on a body of radius 100), its 7 faces
(`rest`, `blink`, `happy`, `cross`, `sleepy`, `wide`, `wink`) and its
gaze. The house's own faces (`@fz/style/fuzzball`'s `eyesOf()`) were the
first call, and are not used: drawn on a body of this size they sit about
half as far apart again, are 1.7 times as large and rest looking right,
so the 7 glasses' lenses, the lashes, Liana's shut lashes and her parity
with `liana.svg` would all miss them, and placing them as the design's
would take an option in `@fz/style` that no other game wants. Liana's
eyes are the same at 120% and 12 units lower (`liana.mjs`).

**C5. Not played in runs.** A dress-up game has no run, no clock and no
loss, so its `GameService` doesn't extend `RunLifecycle`, and nothing
pauses. Looking away (`fzPlayRoom`'s `away`) lets go of a hold, which
springs the fur to its nearest level as a lifted finger does, and lands
any moment still playing at once.

**C6. Kept on every change.** The look, the house with every lamp, the
place the player is in, the visit in play, the album, the progress and
the settings are each kept as they change (§4.6), through `@fz/ui/storage`.
Undo's steps are not kept: a reload starts with none, as the sketch's
page did.

**C7. The 12 dyes are the design's, by mode.** A light palette takes the
design's Classic felt values, a dark one its Midnight blue values, as the
game's own inks in `src/view/colors/dyes.ts` (a game drawn on a canvas
keeps its colors in its view), with each dye's dark and light shades
mixed as `art/palette.mjs` mixes them, and Liana's berry beside them. The
house's `FUZZBALL_INKS` tell fuzzballs apart on a board and are not a set
of 12 to match across things, which a swatch must. `contrast.spec.ts`
holds every pair the design measured in all 4 of the house's palettes.

**C8. The stage's surfaces are the palette's roles,** read through
`ThemeService.roles()` as `@fz/brick-wall/view/palette` reads them. The
design's two rules for light palettes, deepen what is behind a pale thing
(decision 42) and rim mid-tone fur (decision 51), are computed from the
palette in use (`deeperFor()`, `rimmed()`), not from the design's two
sampled palettes, so they hold in Soft pastel and Casino night too.

**C9. A change plays as a moment built in advance.** The rules return what
a tap changed (a `Change`: what was worn and is, what was granted and
broken). A pure `momentOf(change, stage, feel, motion)` in the view turns
it into every part's track (its keys of place, scale, turn, squash and
fade, each with an easing), the effects it spawns, the eyes' faces and
gaze, and the sound cues, each at a time in milliseconds from the tap. The
scene samples the moment at its clock into records it keeps. The tracks
are `@fz/core/keyframes`' keys (LM), which Fuzz Flux's timeline already
plays. The design's numbers are `FeelTuning`, handed in, at `FEEL`'s
values, and tuned at `?debug` through `@fz/game-ui/debug_menu`'s
`createTuning()`. Less motion picks a moment's other version when it is
built, never a branch in the scene.

**C10. Textures painted once, and the fur painted while it moves.** Each
part the stage shows (a thing in its dye, a backdrop, a room's walls, a
room thing) is painted into a canvas texture of its own the first time it
is shown at a palette and a scale, through `@fz/phaser/scene`'s
`paintTexture()`, which paints with `paintCommands()` (from
`@fz/phaser/paint` after LS2) and uploads once, and kept
in a cache of the most recent (§9's budget). The fur is the exception,
since its outline is a function of the charge, which springs between
levels, and of a cut being trimmed: while its shape moves it is painted
again each frame into one texture, and held still at rest. The design's
`body(coat, motion)` is what draws it. A dye or a pattern soaking up from
the bottom is the new fur painted over the old inside a group clipped
below a line that rises, as `look.mjs`'s wipe is. F1's trace holds this
to the frame budget; baking the in-betweens is the fallback (§10).

**C11. The sounds are rebuilt on the house's synth.** The design's 74
recipes (`sound/sounds.mjs` on its `synth.mjs`) are written again in
`tools/build-sounds.mjs` on `@fz/dev/synth` and `@fz/dev/sounds`, held to
`sound/measures.md` (length within 10%, peak within 1 dB, energy where the
design puts it, under 3% above 6 kHz, no peak above -3 dBFS, and each
room's answer under `place` by its loudest 200 ms), and shipped as AAC
and Ogg through `encodeSprite()`. They play through `@fz/phaser/sound`'s
`SpritePlayer` and `@fz/core/frame_sounds`' `FrameSounds`, the hum of a
held charge (`charging`, a rise of 1.4 s with no ending of its own) once
from its start while the finger stays and faded out when it lifts
(`playWhileHeld()`, LS3), never looped. The sound lab plays each beside
the design's own take. No music (decision 41).

**C12. The requests and guests are the design's files.** `start.json`, what a
game starts with (53 things and 54 room things), is copied into
`src/rules/catalog/` (R1), since the dressing room locks the rest from Demo 1;
the four sets' JSON and `guests.json` into `src/rules/visits/` (J2). Each is
copied as it is, laid out by Prettier, and a spec holds each equal in content
to the design's, which it reads through `src/testing/design_files.ts`, as Fuzz
Flux's levels are held. The types that read them follow the files' own shape
(§4.3). A change to a request is made in the design's `requests/` code first
and its JSON written again (C1).

**C13. Visits open as the house's levels do.** A request opens when the one
before has a star (decision 12), a guest when the guest before has one,
and the first of each is open from the start: `@fz/core/levels`'
`isOpen()` over each kind's own list, with "cleared" read as "has a star".
A visit's record is its most stars. The front door is `@fz/dress-up`'s
`<fz-visits-card>` (D3), on `<fz-dialog>` and `@fz/style`'s card and tile
mixins, not `@fz/game-ui/levels`' `<fz-levels>`: the design's card
(`requests-phone-light`) has a line over its title, numbers the requests
1 to 36 through their 4 sets and the guests 1 to 6 after them, shows a
tile's stars and no best, and ends in two buttons (Dressing room, Close)
where `<fz-levels>` has its own title, one list numbered through, a best
under each tile and a close button at the top. Bending it would take
four options no other game uses, against §3.1's bar. The card takes its
title, its line and its buttons' words, and a row for each set (its
name, its note, "23 of 27 stars", and each visit's number as the game
hands it in, its stars and whether it is open), and hands on the chosen
visit's id.

**C14. One page, its places in its state.** The house card, the dressing
room, a room and the front door are places in the game's state, kept with
it, not routes. The bar's House button opens the house card from
anywhere (decision 40), and the browser's Back leaves the game as it does
every game's.

**C15. A tile is a picture of its thing.** The shell shows each thing on
its tile as `svgOf()` of the view's drawing of it, in the dye the tile
offers, as an `<img alt="">` inside the tile's button, whose name says
the thing and its state. A picture is made the first time its shelf page
shows and kept by its thing, dye and mode. The plate behind a white thing
deepens in a light palette (decision 42).

**C16. The picture is painted on the device.** Your picture, 600 by 600,
is the stage at rest painted onto a canvas in the shell with
`@fz/phaser/paint`'s `paintCommands()`, from the view's drawing of the
stage, then saved or shared through `@fz/ui/picture` (LU). Nothing is
uploaded (decision 19).

**C17. The decoration is the game's toolkit.** Decision 48's felt patch,
at Some: a running stitch, a scalloped trim, a soft wave, a padded edge
under what can be pressed, and a faint weave on the page, as Sass mixins
in the game's own toolkit (`src/app/styles/_felt.scss`), each flat. The
thread's color is a custom property, `--thread`, which the shell sets
from the fuzzball's dye (Liana's berry on the house card and a gift, the
door's teal at the front door). The trim and the wave are CSS masks made
by `svgOf()` of shapes the view draws (`view/art/felt.ts`, A0), so they
are exact and need no image file. U1 writes the mixins; each shell
package after it uses them.

**C18. The stage's layout is one function.** `stageLayout(room, place)`
in `src/view/stage/` gives, in CSS pixels and the design's units both,
where the stage is, where the fuzzball stands (at 80% on the stage, 42%
in a room), each spot's box from the room plan, and each corner button.
The scene draws by it at device pixels, the shell places its buttons by
it, and `check:layout` reads the buttons.

**C19. Keys, as the design lists them.** Tab moves between the bar, the
top panel, the stage's buttons, the tabs, the shelf and the swatches. Each
row of tabs, tiles and swatches is one stop, with the arrows inside it,
as Angular Aria's patterns give: the tabs a tab list, the tiles a grid,
the swatches a radio group (`@fz/ui/radio_group`). Enter or Space wears
what is focused. Z is Undo, S Surprise me, D Done, C charges the fur a
level, Esc closes a card, each read by `event.code` and let by when
`isShortcut()` says so. Enter on the fuzzball steps the static up a level,
and a request that keeps the fur refuses it as it refuses a hold.

**C20. The words.** A wish's chip reads the words its JSON gives. The
announcer says what the design writes ("Beanie on. A hat: granted. 1 of
3."), the stage's line is `lookWords()` ("A violet fuzzball, wearing:
crown, round glasses, bow tie."), a spot's button `decorWords()` ("Rug:
Braided rug, Coral"), and Liana's line `lianaSays()`. Every string a
player reads goes through the `player-text` skill.

**C21. Drag is built last.** A tile dragged onto the fuzzball is the same
as a tap (decision 4), never the only way. It is built in Phase 5 (U7),
once every tap is in place, so no package before it waits on it. A buzz
on landing, which the design leaves to the build, is not built: no game
in the house buzzes but Asteroid Breaker, and it is one more thing to
switch off.

**C22. Names and numbers.** The game is "Liana's House of Loom", and "House
of Loom" where the bar is compact. Its address, folder and keys are
`house-of-loom` (`/play/house-of-loom/`, `games/house-of-loom/`), which
keeps a person's name out of every address. Port 9009, the next after
Fuzz Flux's 9008. Storage keys `house-of-loom-settings`,
`house-of-loom-progress`, `house-of-loom-game` and `house-of-loom-album`,
each at version 1. The bug report's tag `hl1`. The catalog's entry:
`category: "classics"`, `inDevelopment: true`, `players: SOLO`, `minutes:
10`, and the design's line, "Dress a fuzzball, decorate its house, and
grant every visitor's 3 wishes."

**C23. The fences.** `phaserGameLayers({ layered: ["@fz/dress-up"] })`, with
`exact` off: nothing here is certified in one engine and replayed in another,
so the rules may use ordinary arithmetic. The view needs no `viewAllows`, its
eyes being the design's (C4). `tools/eslint_config.spec.ts` holds the config,
as Fuzz Flux's does.

**C24. Liana is a picture in 3 places,** the bar's mark, the house card and
a gift's corner (decision 49), each `svgOf()` of `src/view/art/liana.ts`
as an image, with no name of its own: her line beside it says who she is.
She is never drawn by the scene.

**C25. The Guest room is stripped for each guest,** to painted walls and
floorboards, and keeps the last guest's look until the next rings
(decision 39). It is otherwise a room like the rest: the player may
decorate it between guests.

**C26. What a demo shows waits for its phase.** A package that changes
what a player of the pushed game can see or do starts only once the gate
before its phase is pushed: U3 after G1, U4 and U5 after G2, U6 and U7
after G3. So does a package that changes the scene, which every demo
plays (S2 after G1, S3 after G2), and one whose sounds join the one
sprite every demo downloads (N2 after G1). Packages no player sees (the
rules, the view's art and moments, the library's pieces not yet wired)
run ahead in free slots, land on `house-of-loom`, and reach `main` with the next
gate, reviewed, specced and covered like the rest. The log keeps a list
of what landed ahead and which package will call it, which each gate's
health pass and review are handed (§6.8), so nothing waiting for its
caller is read as dead, and the phase that wires it reviews it again
beside its caller. The house's art is a chunk of its own (`ROOM_ART`),
loaded when the house card or a room first shows, so what lands ahead
doesn't grow what a demo downloads.

### 2.3 Calls worth a look before K1

None blocks the start. Each is a call the plan makes with its reason, and
can be overturned at your word before the package named starts; the first
can't be after G1.

1. **The address and keys, `house-of-loom`** (C22). Changed after G1, a
   player's kept house and stars would be lost.
2. **A library of its own, `@fz/dress-up`** (§3.4), rather than the game
   keeping it all and lifting later. You asked for general pieces in
   libraries; the bar in §3.1 keeps it to what knows no fuzzball and no
   room.
3. **The design's eyes** (C4), not the house's. The first draft took the
   house's, as the site's character; measured on this body they are too
   large and too far apart for the design's glasses, lashes and Liana.
4. **The drag built last, and no buzz** (C21).
5. **Undo not kept across a reload** (C6).
6. **Lashes take their dye** (§2.4), drawn in its dark shade.

### 2.4 Faults in the sketch, fixed as they are ported

The sketch is the oracle (C1), so a fault in it would be ported as faithfully
as the rest. These were found reading it beside the code; each is fixed in
the game and in the sketch in one commit, its outputs written again, and
named in the commit's body.

- **A swatch dyes a kept slot.** `sketch/room/game.mjs`'s `swatch()` checks
  no `keeps`, so requests 20, 24, 26 and 35 let a player dye the hat, the
  fur or the glasses they keep, which the solver (`solve.mjs`) never does
  and decision 15 ("Its shelf is locked") rules out. R1's `keeps.ts`
  refuses a dye on a kept slot, and a pattern's second color on kept fur.
- **Lashes ignore their dye.** `art/wardrobe.mjs` draws `lashes` in the
  eyes' color, while the rules let them be dyed and count the dye for a
  wish. Every thing is dyed in 12 colors (the design's own promise), so A2
  draws them in their dye's dark shade, and `face-lashes.svg` is written
  again with it.

---

## 3. What it reuses, and what it adds

### 3.1 The bar for a piece in a library

As `docs/archive/shared-lib-plan.md` set it, and as the last three builds
kept it, a piece is **lifted** into a library when:

- its users mean the same by it;
- its API is small, with no mode flags: what differs is data or a
  function handed in, never a boolean that picks a code path;
- every adopter gets shorter, or stays as it is and loses a copy;
- it keeps the layers' fences;
- it is lifted from the code that has it, and adopted there in the same
  commit.

You asked, for this build, for the general parts of a dress-up game to go
into libraries rather than wait for a second game. So a piece is also
**added** to a library for its first user when it:

- is written over what it is handed (ids, catalogs, words, pictures, a
  function that judges), and knows no fuzzball, no room, no Liana and no
  word of this game's own;
- is used by both of the game's toys (the dressing room and the rooms) or
  both of its kinds of visit (requests and guests), or is a piece any game
  could use, such as a picture saved or an undo stack;
- meets the lift's bar's other points: small, no mode flags, the fences
  kept.

A piece that fails it once written stays in the game, its package says so
in its report, and Z1 looks at it again. A piece added to a library
changes its row in the `fuzzley-ui` or `phaser-core` skill in the same
commit, as `frontend/AGENTS.md` asks.

### 3.2 Taken as it is

| Library       | Entries                                                                                                                                                                                                                                                                                                   | For                                                                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@fz/dev`     | `vite`'s `gameConfig()`; `eslint`'s presets and `phaserGameLayers({ layered, viewAllows })`; `vitest`'s `angularTests()`; `layout`, `chrome`, `screenshots`, `script`, `queue`, `mutants`, `report`; `synth`, `sounds`, `sound-lab`                                                                       | The workspaces, their fences and floors; `check:layout`; the screenshots; the tools and their arguments; the report's tables; the sounds and the lab                                    |
| `@fz/game-ui` | `game_bar`, `bar_overflow`, `bar_sound`, `settings_drawer`, `build_info`, `help_dialog`, `help_catalog`, `play_room`, `viewport`, `breakpoints`, `bug_report`, `debug_menu`, `random`; the `game-frame`, `bar-*` and breakpoint mixins                                                                    | The bar with Sound, House, How to play and Settings; the drawer, with Report a bug and the build's line; How to play; away and refocus; the shapes a page takes; the report; the tuning |
| `@fz/ui`      | `storage` (`storedSignal()`, `keepSaved()`, `StoredAt`), `announcer`, `dialog`, `confirm`, `on_demand`, `icon`, `theme`, `radio_group`, `capture`                                                                                                                                                         | What is kept; what changed, said; the cards; New game's question; what loads on demand; the icons; the palette's roles; the swatches; the bug report's picture                          |
| `@fz/phaser`  | `canvas` (`<fz-phaser-canvas>`, `<fz-canvas-cards>`, `boardHostOptions()`, `canvasRoom()`); `scene` (`whenSceneEnds()`, `onContextRestored()`, `onFirstFrame()`, `viewportOf()`, `canvasChanged()`, `bakeTexture()`, `drawCanvasTexture()`, `dynamicTexture()`, `softDisc()`); `shapes`; `color`; `sound` | The stage's canvas and its cards; the scene's life; textures painted and kept; the light's discs; the art; colors as numbers; the sprite                                                |
| `@fz/core`    | `random`, `levels`, `turns`, `frame_sounds`, `sound_mix`, `keys`, `json`, `records`, `format`, `math`, `motion`                                                                                                                                                                                           | Surprise me's draws; visits opened by stars; the effects' pools; sounds once a frame; the mix; shortcuts let by; stored data read back; lists in words; the curves                      |
| `@fz/style`   | tokens; `dialog-card`, `result-card`, `board-card-layer`, `board-card`, `choice-tile`, `help-text`, `setting-fields`, `visually-hidden`, `tap-target`, `canvas-board-host`; `themes`; `testing` and `testing/contrast`                                                                                    | The page, the cards and sheets over the stage, the tiles, How to play, Settings, the palettes, the contrast spec                                                                        |

Patterns copied, not imported:

- **Fuzz Flux's workspace,** its configs, its three Vitest projects and
  their floors, `tools/eslint_config.spec.ts`, and its own part in CI's
  tests, if the suite earns one (§9).
- **Fuzz Flux's board and settings,** a `<fz-phaser-canvas>` whose scene
  is a lazy `import()`, handed plain functions; its settings service on
  `storedSignal()`.
- **Fuzz Flux's tools:** `check-layout.mjs` over a stored game,
  `capture-screenshots.mjs`, `report-levels.mjs` as the model for
  `report-visits.mjs`, `build-sounds.mjs` and the sound lab, and the typed
  `*_api.ts` entries the scripts load through Vite, each with a spec.
- **`@fz/brick-wall`'s layout,** for `@fz/dress-up`: a library whose
  entries are `<layer>/<entry>`, taken by the same layer of a game or one
  above it.

### 3.3 Phase 1: the packages

Each lift is adopted by the code that had it, in the commit that makes
it, and that copy is deleted there. No game of the house changes how it
looks or plays: each package's last commit retakes the screenshots of the
games it touched, without `--force`, and none moves.

**LS. SVG paths in `@fz/phaser/shapes`, painting with no Phaser, and a
sound held** (after nothing; 3 commits, in `@fz/phaser`):

1. _`shapes/paths.ts`'s `path()` and `group()`:_ two `PaintCommand`s,
   beside `wash`, so `DrawCommand` and every game's `switch` over it are
   untouched. A path keeps its `d` as the design writes it, every command
   absolute and relative, filled by the non-zero or the even-odd rule,
   stroked with round ends and corners and a dash where it has one, at an
   alpha. A group holds commands under an SVG transform (`translate`,
   `rotate`, `scale`, as a matrix), laid down as one at an alpha, inside a
   clip path where it has one, as SVG's `<g>` with `opacity` and
   `clip-path` is. `svgOf()` writes each as SVG writes it, a clip as a
   `<clipPath>` of its own. A path whose `d` holds a command SVG lacks
   throws with it. Specs of each, and of what `svgOf()` writes.
2. _`@fz/phaser/paint`,_ a new entry with no Phaser: `paintCommands()` and
   what it paints with, moved out of `scene/paint_canvas.ts`, whose
   `paintTexture()` imports it from there; a path painted through the
   canvas's own `Path2D`, a group through the context's transform and
   clip, and a group at part alpha painted on a scratch canvas and laid
   down at its alpha, so a stroke's joints, or a shape both filled and
   stroked, show one alpha as SVG's do; and
   `paintedCanvas(painting, width, height)`, which paints a picture onto a
   new canvas for a shell to save (U6). Making a canvas reads the page,
   so it is no pure entry (`lib/phaser/AGENTS.md`): `src/paint/` gets a
   fence of its own in `lib/phaser/eslint.config.js`, as `src/measure/`
   has, keeping Phaser and every framework out, and
   `PURE_PHASER_ENTRIES` doesn't change. The scene and the shell import
   it; a game's view, which paints nothing, never needs to. Its spec
   moved, with a `Path2D` in the specs' harness that records what it is
   handed, since jsdom has none; a sheet of paths, groups and clips, each
   painted on a canvas and written by `svgOf()`, both drawn in headless
   Chrome through `@fz/dev/chrome` and their pixels compared, by a script
   kept on the log's branch (`checks/`) that Q1 runs again, its table in
   the commit's body; and `phaser-core`'s lines for `shapes`, `scene` and
   the new entry.
3. _`SpritePlayer`'s `playWhileHeld(name, held)`,_ in `@fz/phaser/sound`:
   a sound played once from its start while it is held, called each frame
   as `hold()` is, and faded out over a few milliseconds when let go
   before its end, for a sound that rises with no ending of its own (the
   fur's `charging`, C11). `hold()`, which loops, stays as it is, so no
   game sounds different. Its spec beside `hold()`'s, and `phaser-core`'s
   line for `sound`.

**LM. Keyed tracks, Less motion and an undo stack** (after nothing; 4
commits):

1. _`@fz/core/keyframes`,_ from Fuzz Flux's `src/view/timeline/`: a
   number's key (`Key<E>`: when it starts, how long it takes, where to,
   and by which easing, named by the game, from `timeline.ts`),
   `byStart()` (from `by_start.ts`), and `valueAt(from, keys, ms, ease)`,
   a number moved by its keys at a time, from the part of `sample.ts`
   that does it, with the game's easings handed in as
   `ease(easing, done)`. The easings stay each game's: Fuzz Flux's
   `EASINGS` and `Easing` (in `timeline.ts`) and `eased()` (in
   `easing.ts`) are its sketch's, with quadratic `in` and `in-out`, and
   this game's (V1, `view/moment/easing.ts`) are `motion.mjs`'s, cubic,
   with `bump`. Fuzz Flux's timeline imports the keys in place of its
   own, handing in `eased()`, its channels, looks and tracks staying its
   own, and its every timeline spec passes unchanged. `@fz/core`'s rule of
   exact arithmetic is `math.ts`'s and `sweep.ts`'s; a view may import any
   of `@fz/core`, so no fence changes.
2. _The design's damped swings,_ `wobbleAt(done, swings)` and
   `settleAt(done, swings)` from `sketch/room/motion.mjs`, beside
   `@fz/core/motion`'s `shakeOf()`, each a share of its time to a share of
   its swing, pinned against the sketch's numbers at a dozen points. Their
   first user is this game; they are curves any game could take (§3.1).
3. _`@fz/game-ui/motion`'s Less motion,_ from Fuzz Flux's settings:
   `lessMotionOf(chosen, allowsMotion)`, a player's choice or, until they
   make one, the system's (Fuzz Flux's C7), and
   `<fz-less-motion-setting>`, the switch with its label, taking `on` and
   emitting `changed`, the line under it projected in the game's own
   words. Fuzz Flux adopts both; its stored settings keep their key and
   shape, and its drawer is the same pixel for pixel at 390 and 1280 CSS
   px in a light and a dark palette (the package's check, as Fuzz Flux's
   LB had).
4. _`@fz/core/undo`:_ `UndoSteps<T>`, a value's earlier states, at most a
   depth handed in (the design's 40), as plain functions on a frozen list
   (`withStep()`, `stepBack()`, `stepsOf()`), so the rules can keep it in
   their state. First used here; Z1 looks at Sudoku's own (§3.5).

**LU. Pictures and icons, in `@fz/ui`** (after nothing; 3 commits):

1. _`@fz/ui/picture`:_ `PictureService`, a picture handed to the player:
   `canShare(file)`, `save(blob, name)` through a link's download, and
   `share(blob, name, title)` through the browser's share sheet, each
   resolving to what happened (`saved`, `shared`, `cancelled`, `failed`),
   with its object URL let go. Specs with the browser's share and
   download faked through a token, as `@fz/game-ui/random` hands specs
   their own source.
2. _The icons for the bar, the stage and the shelves,_ drawn as the
   house's icons are, in `@fz/ui/icon`, after `sketch/room/icons.mjs`'s
   shapes: `house`, `dice`, `camera`, `album`, `gift`, `lock`, `share`,
   `save`, `shake-off`, and the tabs' `fur`, `face`, `hat`, `glasses`,
   `neck`, `clinger`, `scene`, `walls`, `rug`, `window`, `wall-hanging`,
   `furniture`, `corner`, `above`. Each a name in `ICON_NAMES` and a
   `@case` in its template; `icon.component.spec.ts` takes them in, and
   each is looked at, at 24 and 48 CSS px in a light and a dark palette,
   on a sheet a script kept on the log's branch (`checks/`) draws from the
   template with `@fz/dev/chrome`, which Q1 runs again at the tip. `home`,
   `undo`, `restart`, `help`, `settings`, `sound`, `star`, `tick`,
   `close` and `more` are the house's already.
3. _The 8 styles' marks,_ `style-sunny` to `style-garden`, drawn the same
   way, each shown beside its word (decision 8), never alone.

**Q1. Phase 1's gate** (the orchestrator; after LS, LM and LU): Fuzz
Flux's timeline and settings specs pass unchanged; its screenshots
retaken without `--force` move no image; LM3's drawer check, copied from
the log's branch and run again at the tip, finds the drawer the same;
LU2's sheet, run again, shows every new icon; LS2's sheet, run again,
finds each path painted as `svgOf()` writes it; the main and scene chunks
of every game are within 1% of `main`'s. Then **G0** (§6.8).

### 3.4 `@fz/dress-up`, the new library

Started by K1 and filled by the game's packages, each piece in the library
from its first commit, never written in the game and lifted after. Its
first users are the dressing room and the rooms, which share one set of
controls (decision 24), and requests and guests, which share one way of
being judged (decision 31).

```text
lib/dress-up/src/
  rules/     slots.ts       a dressable's slots: placed, cleared, tapped again, dyed; slots that must hold something
             spots.ts       a slot of many: up to N things, each kind once, in fixed places in the order they fill
             owned.ts       what a player has: what they start with and each gift of a visit with a star
             surprise.ts    every loose slot rolled from what is owned, by a seeded random, inside what a visit keeps
             wishes.ts      wishes judged by a function handed in: granted, stars, what a change ticked and unticked,
                            and which broken wishes a visitor minds
             visits.ts      a visit's result: its stars, its record raised, its gift new or already given
             album.ts       looks kept, at most N, newest first
  view/      pages.ts       a shelf's things laid out a page at a time, a page's room handed in
  app/       shelf/         <fz-shelf>: the tabs, the parts, the paged tiles with Nothing, worn, locked and style marks
             swatches/      <fz-swatches>: the dyes as a radio group, each named, the one in use marked
             wishes/        <fz-wish-chips>: 3 chips, each granted or not, a secret one hinted
             visit/         <fz-visit-arrival> and <fz-visit-result>: the sheets a visit opens and ends with;
                            <fz-visits-card>: the visits by kind, each open by its stars, chosen by id
             album/         <fz-album>: the looks kept, worn, deleted
             picture/       <fz-picture-card>: a picture shown, saved and shared
  testing/   the specs' helpers: a catalog of made-up things, slots and wishes
```

- **Its package is `@fz/brick-wall`'s, laid out the same:** `exports` by
  layer (`./rules/*`, `./view/*`, `./app/*`, `./testing/*`), its own
  `eslint.config.js` with the layers' fences, `pure` and `dom` Vitest
  projects with floors near 100% for the rules, and a section of the
  `fuzzley-ui` skill listing its entries, as the skill lists
  `@fz/brick-wall`'s.
- **It knows no fuzzball and no room.** Each piece is generic over the
  game's slot ids, thing ids, dye ids and wishes, handed a catalog (each
  thing's slot, styles and own dye), and its words for what a player reads
  are its own only where they are the controls' ("Nothing", "Keep this
  look", "Save picture"), else handed in.
- **Its cards are the house's:** each is a `<fz-dialog>` or a sheet in the
  board's card layer, on `@fz/style`'s card mixins, saying what changed
  through the announcer.
- **It gains an `AGENTS.md` only once it has a rule of its own** (D4).

### 3.5 Not lifted, and why

- **`RunLifecycle`, `RoundDriver`, `RunRecords`, `StoredStats`:** no run
  (C5).
- **Fuzz Flux's timeline beyond its keys:** its tracks, channels, flights
  and limits are a board of pieces'. LM takes the keys, the easings and
  `byStart()`, which mean the same in both games.
- **`@fz/style/fuzzball`'s fur:** the house's one cut, combed by static.
  The design's 12 cuts at 4 levels are this game's (A1).
- **`@fz/style/fuzzball`'s eyes:** sized and placed for the house's own
  fuzzball, not this body; the design's are this game's (C4).
- **The decoration's mixins** (C17): the felt patch is this game's look.
  Z1 asks whether any of it reads as the house's.
- **Sudoku's undo,** kept in its own rules: Z1 asks whether it moves onto
  `@fz/core/undo` (LM4) at no cost to Sudoku.
- **New here, with one user:** the moment builder, the fur painted while
  it moves, the stage's layout, and the art.

---

## 4. The game's architecture and contracts

### 4.1 Folders

```text
games/house-of-loom/src/
  rules/
    catalog/      dyes.ts, styles.ts, slots.ts, cuts.ts, patterns.ts, charges.ts, wardrobe.ts (89 things),
                  start.json and start.ts (what a game starts with), spots.ts, room_things.ts (60), rooms.ts (6)
    look/         look.ts, restyled.ts, wear.ts, fur.ts, backdrop.ts, keeps.ts, restart.ts, undo.ts, look_words.ts,
                  saved_look.ts
    house/        decor.ts, decorate.ts, lights.ts, guest_room.ts, decor_words.ts, saved_house.ts
    judge/        look_wishes.ts, room_wishes.ts, minds.ts
    visits/       sets.ts, requests.ts, guests.ts, <set>.json, guests.json, progress.ts, gifts.ts,
                  liana_says.ts, saved_progress.ts, golden/ (judged.json, golden.spec.ts), every_visit/ (the solver's specs)
    game/         game.ts (the whole state), change.ts (what a tap changed), act.ts (each tap's rules)
  view/
    colors/       palette.ts, dyes.ts, deepen.ts, rim.ts, contrast.spec.ts
    art/          kit.ts, doll.ts (cuts, charge, patterns, rim), eyes.ts, sparks.ts, liana.ts,
                  wardrobe/<slot>.ts, backdrops.ts, room/ (plan.ts, walls.ts, floors.ts, windows.ts, wall.ts,
                  above.ts, rugs.ts, furniture.ts, corner.ts, lights.ts, room_art.ts), house_card.ts, plates.ts,
                  things.ts (the wardrobe's drawings by id; room_art.ts the house's, a chunk of its own; stand-ins
                  listed in STAND_INS), felt.ts (the trim's and the wave's shapes)
    stage/        stage_layout.ts, stage_drawing.ts (a stage at rest, for the picture and a tile)
    moment/       feel.ts (FeelTuning), moment.ts (the types), easing.ts, build.ts (momentOf), sample.ts, tracks/, effects/,
                  less_motion.ts, dressing/, room/, visits/, idle.ts, benchmarks/
    sounds/       sounds.ts (SOUND_NAMES), cues.ts, slot_notes.ts
    words/        announce.ts
    debug/        tuning_menu.ts
  scene/          house_of_loom_scene.ts, layers.ts, textures.ts, fur_texture.ts, eyes.ts, painters/, effects/,
                  sounds/
  app/            play/ (game.service.ts, saved_game.service.ts), bar/, stage/, panel/, shelves/, pictures/,
                  house/, room/, front_door/, visit/, album/, picture/, settings/, help/ (entries/), bug_report/,
                  debug/, styles/ (_felt.scss), tokens.ts, app.component.*
  testing/        looks.ts, rooms.ts, design_files.ts, dice.ts, solver.ts, report_api.ts, script_api.ts,
                  kept_game.ts, screenshot_api.ts, kept/ (a game each gate's build kept, G1 to G3)
tools/            design_folder.mjs, build-sounds.mjs, sound-lab.ts, art-parity.mjs, report-visits.mjs, check-layout.mjs,
                  capture-screenshots.mjs, stored_game.mjs, eslint_config.spec.ts
docs/fuzz-dress-up/sketch/golden.mjs   the judge's goldens, written by the sketch's own judge (J1)
```

- **The fences** are C23's. No folder inside a layer is named `view`,
  `scene`, `app` or `testing`, which the fences match anywhere in a path.
- **One file a slot's things, a spot's things and a kind of moment,** so
  the art and motion packages each own files and add a line to a list.
- **What a script loads** from `src/testing/` is held as the rules are
  (`HELD_AS_RULES` in `eslint.config.js`), each named by the package that
  writes it, in the same commit.

### 4.2 Units and places

- **A fuzzball is drawn in the design's units:** its body a disc of radius
  100 about its middle, y down (`RADIUS` in `art/doll.mjs`). The stage
  stands it at 80% (`ON_STAGE`), on its ground or its seat; a room at 42%
  (`IN_ROOM`), in the middle of the floor.
- **A room is a square of 400 units** (`art/room-plan.mjs`), each of its 8
  spots a box in it, its floor line at 90 units from the foot, drawn back
  to front in the spots' order.
- **`stageLayout()`** (C18) fits the stage into the room the page leaves
  it and gives every place in CSS pixels and in device pixels, whole
  device pixels at the stage's edge. The scene places a drawing in the
  design's units by a group's transform (LS1), its scale in device pixels
  to a unit; the shell places its buttons in CSS pixels; nothing else
  converts.
- **A clinger sticks at one of 8 places** (`CLING_SPOTS`: an angle, a
  distance as a share of the radius, a turn), filled in order, each kind
  once.

### 4.3 The rules' contracts (K2 writes them)

- **The catalogs,** each a list with its union derived from it (`as const
satisfies`): `DYE_IDS` (12), `STYLE_IDS` (8), `SLOT_IDS` (`fur`, `face`,
  `hat`, `glasses`, `neck`, `clingers`, `seat`, `backdrop`), `CUT_IDS`
  (12), `PATTERN_IDS` (6), `CHARGES` (Sleek, Soft, Fluffy, Frizzy),
  `THING_IDS` (the 62 worn things), `BACKDROP_IDS` (9), `SPOT_IDS` (8),
  `ROOM_THING_IDS` (60), `ROOM_IDS` (6). Each thing's record (its slot or
  spot, its styles, its own dye, for a hat whether it presses the fur, for
  a hat whether it is `fitted`, drawn at its size rather than grown as
  `wardrobe.mjs`'s `grown()` grows the rest, and for a room thing its
  answer) is data the catalog packages fill, typed here.
- **`Look`:** cut, dye, pattern and its second dye, charge (0 to 3), one
  `Worn` (`{ id, dye? }`) for each of hat, glasses, neck, face and seat,
  the clingers in their places, and the backdrop: one of the 9, or a room
  of the house (decision 30). An optional field is left out, never
  `undefined`.
- **`Decor`:** a `Placed` (`{ id, dye?, lit? }`) for each spot, walls and
  floor always. **`House`:** a `Decor` a room.
- **The wishes, in the JSON's own shape:** a visit's wish is its words and
  its wish (`{ words, wish }`), and a secret one adds `secret: true` and
  its `hint`; `LookWish` is the sketch's 31 kinds, a union by `kind`, and
  `RoomWish` its 8, by `ask`. A gift is `{ kind, id, name }`, its `kind` a
  thing (`item`) or a room thing (`room`).
- **`Visit`:** a request or a guest, its number, id, name, what it says,
  the look it arrives in, what it keeps, its photo, its 3 wishes, its gift
  and its thanks, read from the sets' JSON and `guests.json` as they are.
- **`Game`:** the place (the house card, the dressing room, a room, the
  front door), the look, the house, the visit in play and what it arrived
  in, the open shelf and part, Undo's steps for the look and for each
  room, the progress (each visit's most stars, the gift woven since the
  house card last opened), the album. Nothing but the rules' own functions
  makes a new one.
- **`Change`:** what one tap did, beside the next `Game`: the slot or spot
  and what was there and is now, a dye, a charge, a cut; the wishes it
  ticked and unticked and whether the visitor minds; a refusal (a locked
  tile, a kept slot); a room thing's answer and whether a light changed;
  a visit begun or judged. It is what the view builds a moment from and
  the announcer words.
- **`@fz/dress-up`'s generic types,** written by K2 in the library:
  `Placed<T, D>`, `SlotRules<S>` (which slots must hold something), a
  catalog's `ThingOf<T, S, D>`, `Judged` (granted flags and stars), and
  `WishTurn` (ticked, unticked, minded).

### 4.4 The view's contracts (K2 writes them)

- **`FeelTuning`:** every number of the design's "The feel in numbers", by
  `FEEL`'s names, and each room answer's (`ANSWERS_FOR`), one record of
  numbers, handed in. Nothing in the view reads one from a module.
- **`Moment`:** each part's track (the fuzzball's body, its fur, each slot,
  each clinger, each room spot, a thing in the air), each a set of keys of
  `@fz/core/keyframes` over x, y, scale, squash, turn and fade, and the
  eyes' faces and gaze over time; the effects it spawns (fluff, a ring,
  crackle, sparks, a flash, stars, drops, steam, a light), each a union
  member with its time; the fur's charge and trim over time; the sound
  cues; and when it is over. `sampleAt(moment, ms, into)` writes a frame
  into records the scene keeps.
- **`StageView`:** what the scene draws at rest, replaced whole: the look,
  or the room and the fuzzball in it, the palette's stage colors, Less
  motion, the layout.
- **`SOUND_NAMES`:** the design's 74, an `as const` list, so the art, the
  moments, the scene and the sound script can't disagree. Until N2 lands,
  the sound script lists the 33 not yet made in `UNMADE`, as the art's
  stand-ins are listed, and its spec holds the sprite to every name but
  those; N2 empties the list and deletes it.
- **`THING_ART` and `ROOM_ART`:** every drawing by id, the wardrobe's and
  the house's, each a record over its catalog's ids, whole from K2: a
  drawing whose package hasn't landed is a stand-in (a labelled felt
  square at the thing's view box), listed in `STAND_INS`, which each art
  package takes its ids off. `ROOM_ART` is a module of its own, which the
  shell and the scene load by `import()` when the house card or a room
  first shows (C26).
- **`src/testing/looks.ts` and `rooms.ts`:** a look or a room from short
  text, as the sketch's `lookOf(short)`, so a spec reads as the design
  does.

### 4.5 A tap, end to end

1. **The player taps** a tile, a swatch, the fuzzball, a spot, a corner
   button or a card's button: each a DOM button. Its handler calls the
   game service with what it is (`wear("crown")`, `dye("gold")`,
   `charge()`, `answer("rug")`).
2. **The rules play it once,** returning the next `Game` and its `Change`.
   A refused tap (a locked tile, a kept slot) changes nothing and says why.
3. **The game is kept** (C6), and the announcer says the change (C20).
4. **The view builds the moment** from the `Change`, at the player's Less
   motion, from the place the tapped tile lies (a thing flies from its
   tile), and the scene plays it, its cues heard as their times pass.
5. **The shell's state shows at once:** the tile's tick, the wish's chip
   and the stage's line don't wait for the moment (the design: "The tile's
   tick and the wish's chip do not wait for it").
6. **A tap during a moment** plays at once: the new moment starts from
   where the parts stand, as the sketch's do.

### 4.6 State and storage

| Key                      | Holds                                                                                                         | How                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `house-of-loom-settings` | Less motion as chosen, Sound                                                                                  | `storedSignal()`                                         |
| `house-of-loom-progress` | Each request's and guest's most stars; the gift woven since the house card last opened                        | `storedSignal()`, read back by `saved_progress.ts`       |
| `house-of-loom-game`     | The place; the look; the house with every lamp; the visit in play with the look it arrived in; the open shelf | `keepSaved()`, read back by `saved_look.ts` and the rest |
| `house-of-loom-album`    | Up to 24 looks kept                                                                                           | `storedSignal()`                                         |

- **Each reader drops what it can't trust,** an id the catalog lacks
  above all, rather than failing, as `frontend/games/AGENTS.md` asks. A
  field added later is read as optional with a default; any other change
  of shape takes a new version.
- **What is owned is worked out, never kept:** `start.json` (R1) and each gift
  of a visit with a star (`@fz/dress-up/rules/owned`).
- **The bug report keeps `house-of-loom-game` and the progress,** so a
  reported game loads back exactly at `?debug`.

---

## 5. The phases and their packages

Each package is a fresh worker's run, ending with its commits made, every
review in and answered, its checks passing and its report written (§6).
"After" lists what must have landed first. A package that changes what a
skill or an `AGENTS.md` describes changes it in the same commit. The
commit counts are a guide: a package keeps to three to nine.

Each phase says what a player has at its end, its packages, and its gate.
A gate is the orchestrator's (§6.8): the phase's health pass, its
checks, the merge into `main` and the push, and the demo's page for you.
After a gate is pushed, nothing is in flight but packages of later phases
no player sees, so it is the place to stop.

### 5.1 Phase 1: Foundations

§3.3 has them: **LS, LM, LU** side by side, then **Q1** and **G0**. At
its end `main` has the pieces and no game. Nothing a player sees changes.

### 5.2 Phase 2: The dressing room

**At its end,** a player finds "Liana's House of Loom" in the Classics,
marked "In development". It opens in the dressing room, "Anything goes":
a fuzzball to dress in every one of the 53 things a game starts with,
the other 36 shown as gifts to come; every thing dyed in 12 colors; the
fur's cut, color, pattern and second color; static held or tapped up
through 4 levels; clingers that stick and Shake off; a seat and a
backdrop; Undo, Surprise me and Restart; the sounds; Less motion, the
palettes, How to play's first two lines, New game and Report a bug. The
bar has no House button yet.

**K1. The workspaces and the catalog's entry** (after G0; 4 commits):

1. `games/house-of-loom/`, a copy of Fuzz Flux's workspace. Here the plan
   departs from `frontend/games/AGENTS.md`, which starts a game as a copy of
   Minesweeper, or of Snake for a board drawn with Phaser: Fuzz Flux is the
   newest game on Phaser, with the layers, the `sim` project and Less motion
   this game needs, and its timeline and settings are what LM lifts and this
   game builds on, so it is the closer copy. The commit's body says so, and
   the rule's search for the copied game's name, every list of the games among
   them, still holds. Its configs, the fences of C23, three Vitest projects
   (`pure` for the rules, the view, the helpers and the tools; `sim` for the
   judge's goldens, the solver and the benchmarks, its folders named now,
   before anything is in them: `src/rules/visits/golden`,
   `src/rules/visits/every_visit` and `src/**/benchmarks`; `dom` for the scene
   and the shell) with §9's floors, `tools/eslint_config.spec.ts`,
   `gameConfig({ port: 9009, name: "Liana's House of Loom" })`, and a page
   that names the game.
2. `lib/dress-up/`, laid out as `@fz/brick-wall` is (§3.4): its
   `package.json` with `exports` by layer, `eslint.config.js`,
   `vitest.config.ts`, tsconfigs, an empty `src/` per layer, and its
   section in the `fuzzley-ui` skill. `yarn install` links it.
3. The site: `site/games.json`'s build, the catalog's entry of C22 in
   `site/src/app/provider/games.ts`, and the lists of games in `README.md`
   and `docs/operations.md`.
4. `src/main.ts`'s providers, the bug report's source tagged `hl1`, and a
   shell with its announcer and confirm dialog, on `@fz/game-ui`'s
   `game-frame`.

**K2. The contracts** (after K1; 5 commits): §4.3 and §4.4.

1. `rules/catalog/`: the ids and the thing's record of §4.3, the 12 dyes'
   names and the 8 styles' (data from `art/palette.mjs` and
   `art/wardrobe.mjs`); the dress-up library's generic types in
   `lib/dress-up/src/rules/` (§4.3's last item).
2. `rules/look/look.ts`, `rules/house/decor.ts`, the wishes' unions in
   `rules/judge/`, `Visit`, `Game` and `Change`.
3. The view's: `FeelTuning` at `FEEL`'s numbers, `Moment` and its sampled
   records, `StageView`, `SOUND_NAMES`, and `STAGE_LAYERS`
   (`view/stage/stage_layers.ts`), the stage back to front as
   `look.mjs`'s `dollSvg()` and `stageSvg()` order it, written once for
   the picture's drawing (A4) and the scene's layers (S1), with a spec
   that holds it to the design's order.
4. `view/art/things.ts` and `room/room_art.ts`: `THING_ART` and `ROOM_ART`
   with every drawing a stand-in, and the room plan's boxes
   (`view/art/room/plan.ts`, from `art/room-plan.mjs`), since the layout, the
   art and the moments all place by them.
5. `src/testing/looks.ts` and `rooms.ts`, each with a spec.

**D1. Slots, spots, owned and Surprise me, in `@fz/dress-up`** (after K2;
5 commits), each generic over what it is handed, each specced with
`lib/dress-up/src/testing/`'s made-up catalog:

1. `rules/slots.ts`: a thing placed in its slot in place of what was
   there, cleared, tapped again to clear, dyed; a slot that must hold
   something refuses to clear.
2. `rules/spots.ts`: a slot of many, filled in its places' order, each
   kind once, at most N, a thing tapped again taken out, all shaken off.
3. `rules/owned.ts`: what a player has, from what they start with and the
   gift of each visit with a star.
4. `rules/surprise.ts`: every slot that is free rolled from what is owned,
   by a seeded random (`@fz/core/random`), each kept slot left as it is,
   each thing dyed its own color or, by the design's share, another.
5. `rules/album.ts`: looks kept, at most N, newest first; one deleted.
   Mutants over the package (§6.6).

**R1. The look's rules** (after D1; 7 commits):

1. `catalog/wardrobe.ts`, `cuts.ts`, `patterns.ts`, `charges.ts`: the 89
   things as data, each the design's slot, styles, own dye and, for a hat,
   whether it presses the fur and whether it is `fitted` (from
   `art/wardrobe.mjs`, `art/doll.mjs`, `art/backdrops.mjs`), and a spec
   that the counts are the design's (16 hats, 15 clingers and the rest; 10
   to 14 things a style).
2. `catalog/start.json`, the design's `requests/start.json` copied (C12),
   and `start.ts`, which reads it; `src/testing/design_files.ts`, which
   reads a file of `docs/fuzz-dress-up/` for a spec and is the one place
   the game's specs name that folder, with its own spec; and the spec that
   holds the copy equal to the design's. The dressing room locks what it
   doesn't hold from Demo 1 (U2).
3. `look/wear.ts` on D1: a tile tapped puts a thing on or, worn, takes it
   off; Nothing empties a slot; a swatch dyes what the open shelf has on,
   or the pattern's second color; a clinger sticks in the next place and
   Shake off sends every one away.
4. `look/fur.ts`: a cut, a color, a pattern and its second color; the
   charge stepped a level (by a tile, by Enter or C, by a hold's level),
   with a hold's let-go springing to the nearest level.
5. `look/keeps.ts` and `restart.ts`: what a request keeps refuses a change
   (decision 15), a swatch's dye on it included, and a pattern's second
   color on kept fur, which the sketch's `swatch()` lets by: fixed there
   in the same commit (§2.4); Restart takes off what is worn and what
   clings and leaves the fur and the backdrop, or in a request puts the
   fuzzball back as it arrived (decision 16); Undo's steps through
   `@fz/core/undo`, 40 deep, covering Surprise me and Restart.
6. `look/look_words.ts`: the stage's line ("A violet fuzzball, wearing:
   crown, round glasses, bow tie.", decision and the design's
   Accessibility), and `saved_look.ts`, which drops an id the catalog
   lacks.
7. `game/`'s dressing-room half: `Game` begun, a tap played to a `Change`,
   kept as it changes. Mutants over `look/` (§6.6).

**A0. The colors and the felt** (after K2; 4 commits):

1. `view/colors/palette.ts`: the stage's colors from the palette's roles
   (C8); `dyes.ts`: the 12 dyes and Liana's berry, by mode, with their dark
   and light shades (C7).
2. `deepen.ts` and `rim.ts`: what is behind a pale thing deepens, in steps
   of 5% toward the text, until it stands out (`FUR_STANDS_OUT` 3,
   `THING_STANDS_OUT` 2); a dye whose main color is under 3:1 against the
   palette's Plain backdrop gives its fur a rim in its dark shade (C8,
   decisions 42 and 51), each worked out from the palette in use.
3. `contrast.spec.ts`, on `@fz/style/testing/contrast`'s `holdContrast()`,
   every pair the design's Accessibility measures, in all 4 palettes: the
   eyes against every dye, every dye against the stage, a rimmed or
   deepened fur against the Plain backdrop, white against the walls and
   floors deepened, Liana's berry against the cards and bar she is drawn
   on.
4. `view/art/felt.ts`: the felt patch's shapes (C17), the scalloped
   trim's and the soft wave's edges, from `trim.mjs`, as commands, which
   the shell turns into CSS masks through `svgOf()`.

**A1. The kit, the fuzzball and Liana** (after A0, LS; 7 commits):

1. `tools/art-parity.mjs`: each drawing the port makes, written by
   `svgOf()`, beside the design's file in `docs/fuzz-dress-up/art/svg/`
   (the folder named once for the scripts, in `tools/design_folder.mjs`),
   both drawn in headless Chrome (`@fz/dev/chrome`) at 256 px on the
   design's dark palette, with the share of their pixels that differ by
   more than §9's threshold; a table to the console and a contact sheet
   to a folder outside the repository, waiting its turn in the queue
   (`waitForTurn()`). Its spec runs its logic on two made-up SVGs.
2. `view/art/kit.ts`: the design's kit on LS's `path()` and `group()`,
   each a function of the same name and arguments, so a drawing ports
   line for line: `shape`, `stroke`, `stitch`, `disc`, `oval`, `box`,
   `group`, `star`, `pom`, `button`, `flower`, `bow`, `polar`, `mix`;
   an `opacity` the design writes on an element is a group's alpha, so
   a stroke or a shape filled and stroked shows it once (LS2).
3. `doll.ts`: the body and the 12 cuts at the 4 charges and any charge
   between two (`furOf()`), a cut pressed under a hat.
4. The 6 patterns in a second dye, `stripes`, `patch` and `dipped`
   inside a group clipped to the disc as `doll.mjs` clips them, and the
   rim, following the dye at the fur's edge, `dipped`'s lower rim clipped
   as the design's is (decision 51's last paragraph).
5. `eyes.ts`, the design's eyes and their 7 faces (C4), and `sparks.ts`,
   static's sparks about Frizzy fur.
6. `liana.ts`: Liana whole and as her mark (decision 49), drawn once in
   each mode.
7. The parity table for the 12 cuts and Liana, each within §9's bound, in
   the commit's body; `STAND_INS` loses the cuts.

**A2. Faces, hats and glasses** (after A1; 4 commits): `wardrobe/face.ts`
(7, the lashes in their dye's dark shade, with the sketch's
`wardrobe.mjs` and `face-lashes.svg` changed in the same commit, §2.4),
`hats.ts` (16, each with the box it covers and how far it presses the
fur), `glasses.ts` (7, the star glasses' frames filled even-odd and
stroked, C3), and `wardrobe.mjs`'s `grown()`: every hat not `fitted`
drawn 1.2 times its size about (0, -70), and every pair of glasses 1.12
times about (0, -6), its view box grown with it. Their parity tables,
and off `STAND_INS`.

**A3. Necks, clingers and seats** (after A1; 4 commits): `wardrobe/neck.ts`
(9, a cape's part behind the fur apart from its front), `clingers.ts`
(15), `seats.ts` (8, the fuzzball sitting in or on each, each seat's part
behind the fuzzball apart from its part in front, as `look.mjs` draws
them: the cloud, the flowerpot, the swim ring and the cauldron hold it
inside them), with their parity tables, and off `STAND_INS`.

**A4. Backdrops, the plates and the stage at rest** (after A1, V1; 4 commits):
`backdrops.ts`, the 9 at dusk in a dark palette and by day in a light one,
Party's confetti, and the Plain backdrop deepened behind white fur;
`plates.ts`, a tile's plate deepened behind a white thing shown alone
(decision 42); parity, and off `STAND_INS`. Then
`view/stage/stage_drawing.ts`: a stage at rest as one list of commands, the
backdrop or a room, the fuzzball and what it wears in `STAGE_LAYERS`' order
(K2), placed by `stageLayout()` and clipped to the stage's round corners as
`look.mjs` clips it, for the picture (U6) and a room's tile on the house card
(U3); drawn through `THING_ART` and `ROOM_ART`, so it shows stand-ins until A5
and A6 land.

**V1. The stage's layout and the dressing room's moments** (after K2, LM;
8 commits), each moment at `FeelTuning`'s numbers, built by `momentOf()`
from a `Change`:

1. `view/stage/stage_layout.ts`: `stageLayout()` (C18, §4.2) at every
   shape the layout check takes, from the room plan's boxes (K2); its
   spec places the fuzzball, each corner button and each spot as the
   design's mocks do, in whole device pixels at the stage's edge.
2. `moment/easing.ts`, `motion.mjs`'s easings (cubic `out`, `in` and
   `in-out`, and `bump`); `moment/build.ts` and `sample.ts`: a moment's
   tracks on `@fz/core/keyframes`' keys, sampled into reused records; `idle.ts`,
   the breath every 3,200 ms, a blink every 4,600, a glance now and then.
3. A thing worn: its flight from its tile on an arc 46 units high over
   240 ms, growing from 55%, the eyes following it; its landing (the fur
   squashing 7% and settling over 300, a hat sinking 9 units, a blink of
   140); a thing taken off, lifting over 110 and flying home over 200.
4. A clinger flying 210 spinning, sticking with a crackle, wobbling 320;
   Shake off; a thing swapped for another.
5. The fur: a charge stepped (a spring over 280 past the level and back),
   a hold (a level every 420, trembling above Fluffy, sparks), a new cut
   (pulled in over 120, sprung out over 320, 12 trimmings falling), a dye
   or a pattern soaking up from the bottom over 340.
6. Surprise me (everything puffing away in 140, the new look landing a
   thing every 55), Restart, Undo, a hop at a tap, a refusal's shake of
   the head, and the fluff, ring, crackle, sparks and flash of the
   design's Effects.
7. Less motion's version of each (decision: things appear without flying,
   the breath stops, no fluff and no flash, the tick stays), and the
   sound cues of each, a slot's note rising as a thing goes on and
   falling as it comes off.
8. The specs that hold the design's measures: no tap waits more than 330
   ms for its thing to be on, and each storyboard of the dressing room
   (`mocks/storyboards/`) shows what its frames show at their times,
   within a frame. Mutants over `moment/dressing/` (§6.6).

**N1. The dressing room's sounds** (after K2; 5 commits), on
`@fz/dev/synth` (C11):

1. `tools/build-sounds.mjs`: what the recipes share (a bell, a felt pat,
   a small room) and the interface's 7.
2. Wearing's 13, each slot on its note (hat C5, neck D5, glasses E5, seat
   G4, face A5).
3. The fur's 9, and `hop`: `charging` as the design makes it, a rise of
   1.4 s with no ending of its own, played once while held and faded at
   let-go (C11), never looped.
4. The picture's and the looks' 5, and the wish ladder's 6 (`wish-1` to
   `wish-3`, `wish-off`, `dislike`, `perfect`), which the goals use in
   Phase 4 but whose tune is the dressing room's.
5. The sprite written and encoded by `encodeSprite()` into
   `src/scene/sounds/`, with its WAV's digest (`sprite.wav.sha256`), as
   Fuzz Flux's is, so CI holds the committed sprite to its recipes with no
   `ffmpeg`; `tools/build-sounds.spec.ts`, which holds the sprite to every
   name of `SOUND_NAMES` but the 33 in `UNMADE` (§4.4) and each sound to
   `sound/measures.md`; and `tools/sound-lab.ts`, every sound beside the
   design's take. The
   design's reels stay in `docs/fuzz-dress-up/sound/reels/`.

**D2. The shelf and the swatches, in `@fz/dress-up`** (after K2, LU; 5
commits), each in `dom`, by role:

1. `app/shelf/`: `<fz-shelf>`'s tabs, a tab list of icons with words, the
   open one `aria-selected`, a tab that opens in silence.
2. Its parts (Cut, Color, Pattern, Static under Fur) and its tiles, a page
   at a time (`view/pages.ts`: 8 on a phone, 12 at desk size, as the room
   allows), with the page's dots and arrows; a tile's picture handed in as
   a URL.
3. A tile's states: Nothing; worn, with a ring, a check and
   `aria-pressed`; locked, a gift box and its name dimmed, a tap on it
   answered with a small shake and the words "A gift to come"; the
   styles' marks beside their words (LU3).
4. `app/swatches/`: `<fz-swatches>`, the 12 dyes as a radio group
   (`@fz/ui/radio_group`), each named, the one in use marked, in 2 rows on
   a phone so each is 44 CSS px (the design's Accessibility).
5. The `fuzzley-ui` skill's rows, and the keys of C19 through each.

**S1. The stage, drawn** (after A1, V1, N1; 7 commits):

1. `house_of_loom_scene.ts`: made once, handed plain functions by the
   shell (the stage's view, each moment, the palette, the layout, Less
   motion, sound, pictures), letting go of all it holds in
   `whenSceneEnds()`, ready at its first frame.
2. `layers.ts`: the scene's layers in `STAGE_LAYERS`' order (K2), as
   `art/look.mjs` draws them: the backdrop, the shadow on the ground, the
   seat's back, a cape's back, the body and its fur with its pattern, the
   neck, the eyes, the face, the glasses, the hat, the clingers, static's
   sparks, the seat's front (so the fuzzball sits inside a cloud, a pot, a
   swim ring or a cauldron), then the effects and the flash.
3. `textures.ts`: each part painted into a texture of its own at its
   palette and scale, kept in a cache of the most recent and let go past
   §9's budget, painted again after a lost context (C10).
4. `fur_texture.ts`: the fur painted again each frame its shape moves and
   held still at rest; a dye or a pattern soaking up, the new fur painted
   over the old inside a group clipped below its rising line (C10).
5. `eyes.ts` and the moment's sampling: each part placed, scaled, turned,
   squashed and faded from the moment's records; the eyes' faces and gaze.
6. `effects/`: fluff, rings, crackle and sparks in `@fz/core/turns`'
   pools; the flash's disc (`softDisc()`), once and never in a series.
7. `sounds/`: the cues through `SpritePlayer` and `FrameSounds`, as their
   times pass, following Sound; a hold's `charging` through
   `playWhileHeld()` (LS3).

**U1. The game, the bar and the stage in the page** (after S1, R1, LM; 6
commits):

1. `play/game.service.ts`: the `Game` held as a signal, each tap played
   through the rules once, its `Change` handed to the stage as a moment
   and to the announcer as words (§4.5); `saved_game.service.ts` on
   `keepSaved()` (C6); the settings on `storedSignal()` with
   `@fz/game-ui/motion`'s Less motion (LM3).
2. `bar/`: `<fz-game-bar>` with Liana's mark (C24) and the title, Sound,
   How to play and the overflow's Settings, by `@fz/game-ui`'s pieces.
3. `stage/stage.component.*`: the canvas with its scene loaded by
   `import()`, its placeholder, its cards (`<fz-canvas-cards>`), and the
   buttons over it (C2, C18): the fuzzball (a tap hops it, a hold charges
   its fur, Enter steps it, a cancelled touch leaves it as it was), Undo
   top left, Surprise me top right, Restart bottom left.
4. `panel/`: the top panel, "Dressing room" and "Anything goes", the
   stage's line; the felt mixins of C17 (`styles/_felt.scss`) with the
   thread following the fur, used here first.
5. The keys of C19 that are the stage's (Z, S, C, Enter), the focus kept
   on what had it across a moment, and `refocusWhenUncovered()`.
6. `view/words/announce.ts`: the announcer's words for each `Change`
   U1 wires, by the `player-text` skill, each a spec's case; U3, U4 and U5
   add theirs to it. Looking away (C5) lets go of a hold and lands any
   moment at once.

**U2. The dressing room's shelves** (after U1, D2, A2, A3, A4; 6 commits),
waiting on the wardrobe's art so its plates (A4), its look against the
mocks and its tiles' budget (§9) are of the real drawings, not stand-ins:

1. `shelves/`: the 7 tabs and their parts (Fur: Cut, Color, Pattern,
   Static; Face; Hats; Glasses; Neck; Clingers, with Shake off; Scene:
   Seat, Backdrop) on `<fz-shelf>`, what is owned open and the rest
   locked (`start.json`, R1).
2. `pictures/`: each tile's picture (C15), made when its page shows and
   kept, on a plate deepened behind a white thing (`plates.ts`, A4); the
   art's module loaded by `import()`, so it is a chunk of its own the
   shelf and the scene share (§9's bundle); the spec that holds a tile to
   §9's 16 KB and a page of 12 to its 8 ms.
3. The swatches (`<fz-swatches>`) dyeing what the open shelf has on, the
   pattern's second color under Pattern; the Static shelf's 4 tiles.
4. `settings/`, as Fuzz Flux's: in `<fz-settings-drawer>` (which brings
   Report a bug and the build's line itself), its own `<fz-announcer />`
   for the drawer's live region, Less motion (LM3), Sound, and the
   palettes (`<fz-theme-picker />`); New game, which asks first
   (`ConfirmService.ask()`) and keeps nothing.
5. `help/`: How to play, loaded on demand, with the design's first two
   lines; `bug_report/`, the game as kept, checked end to end by
   `node tools/check-report.mjs house-of-loom`, its figures in the
   commit's body; `debug/` at `?debug`, with `<fz-bug-report-loader>`,
   the tuning panel of every `FeelTuning` number
   (`view/debug/tuning_menu.ts`, each number's name, step and range, on
   `createTuning()`, with its spec, as Fuzz Flux's
   `tuning_menu.spec.ts`), and every thing owned.
6. Each shelf, tile and swatch looked at in Chrome at 390 × 844 and 1280
   × 800 in a light and a dark palette, against the design's mocks
   (`room-phone-dark`, `fur-cut-phone-light`, `fur-color-phone-dark`,
   `fur-static-phone-dark`, `scene-phone-dark`, `room-wide-dark`), what it
   saw in its report.

**T1. Checks in a browser, and the screenshots** (after U2; 4 commits):

1. `tools/check-layout.mjs` on `@fz/dev/layout`, over a stored game
   (`tools/stored_game.mjs`, `src/testing/kept_game.ts`), at every shape:
   no scroll; the stage whole on screen; every button 44 CSS px or more,
   a tile 84 on a phone 390 wide and 72 on one 320 wide, a tab 52, a
   swatch 44; the fuzzball's button over the fuzzball.
2. `tools/capture-screenshots.mjs`: `preview.webp` and `thumb.webp`, a
   fuzzball dressed in the dressing room.
3. The scripts in `package.json`, each tool's spec, and the testing entries
   they load held as the rules are.
4. The art's parity over all 89 things in one run, its table in the
   commit's body.

**Za. Phase 2's health pass, then G1** (§6.8).

### 5.3 Phase 3: The house and its rooms

**At its end,** House is in the bar. It opens the house card, a cutaway
with Liana and her greeting at the top, the Loom room and the Guest room
under the roof, the Bedroom, the Dressing room and the Bath below, and
the Parlor and the Kitchen on the ground, each tile a picture of the room
as it is now. A room opens with its name and its line, the fuzzball
standing in it, and a tab for each of its 8 spots. A thing tapped in the
room answers, lamps light and stay lit, Dress up makes the room the
backdrop, and the 6 rooms join the Backdrop shelf. The front door is not
on the card yet.

**H1. The house's rules** (after R1; 5 commits; may run in Phase 2):

1. `catalog/spots.ts`, `room_things.ts`, `rooms.ts`: the 8 spots (walls
   and floor always filled), the 60 room things (each its spot, styles,
   own dye and answer: how it moves, its sound, whether it lights, pops
   stars, splashes or steams, from `ANSWERS` in `art/room-plan.mjs`), and
   the 6 rooms as they start (`ROOMS` in `art/room.mjs`).
2. `house/decorate.ts` on D1: a thing placed in its spot, tapped again to
   clear, dyed, a lamp turned on and off and kept so (decision 45).
3. Restart in a room (everything but the walls and the floor), Surprise
   me in a room, and the room's own Undo steps.
4. `decor_words.ts` ("Rug: Braided rug, Coral", "Above: Hanging lamp,
   Gold, lit", "Corner: nothing"); `saved_house.ts`; a room as a look's
   backdrop (decision 30); `guest_room.ts`, stripped for a guest (C25).
5. `game/`'s rooms half: a room entered, a tap on a spot answered and its
   shelf opened (decision 44), Dress up. Mutants over `house/` (§6.6).

**A5. Walls, floors, windows, the wall and above** (after A1; 6 commits):
from `art/decor-shell.mjs`: `room/walls.ts` (7) and `floors.ts` (4), each
a quiet pattern, deepened behind a white thing or fuzzball; `windows.ts`
(6), the Moon window at night in both modes; `wall.ts` (9); `above.ts`
(7); with their parity tables, and off `STAND_INS`.

**A6. Rugs, furniture, corners, lights and the house card** (after A5;
5 commits): from `art/decor-floor.mjs`: `rugs.ts` (7), `furniture.ts`
(11), `corner.ts` (9); `lights.ts`, a lit lamp's 2 flat discs; and
`house_card.ts`, the cutaway's walls, roof, chimney and door, from the
sketch's `sketch/room/screen.mjs` (`doorSvg()` and the card's roof), which
has no file in `art/svg/`, so U3's look against `house-phone-dark` holds
it. Parity for the rest, and off `STAND_INS`; then the 6 rooms as they
start, each drawn whole, held to the design's `house-<room>.svg`, which
are those rooms, not the card.

**V2. The rooms' moments** (after K2, V1; 6 commits):

1. Furniture landing (dropping 34 units over 190, squashing 7% and
   settling over 380, the fuzzball bumped up 7); a thing hung (sliding
   down 34 over 190, then swinging 5 degrees on a wall, 9 from the
   ceiling); a rug spreading from 55% over 570; walls or a floor washing
   in over 330.
2. A room thing dyed (swelling 10% and settling over 300; walls, floors
   and rugs blinking instead); Surprise me in a room (a thing landing in
   each spot back to front, 70 apart); Restart and Undo in a room.
3. The answers: a swing (9 degrees from its top, dying over 1,300), a rock
   (6 degrees on its base, over 1,000), a bounce (squashing 16% and
   widening 8%, twice, over 620), a flutter (3.5 degrees over 560), a
   swell (8% and back over 460).
4. What some do more: a light on or off at the tap, stars popping from 6
   things, the bath's 5 drops, the kettle's 3 puffs; the fuzzball looking
   toward what answered.
5. The fuzzball in a room (hopping at a tap, static charged in the
   dressing room only), and Dress up's change of place.
6. Less motion's version of each (an answer is its sound alone, a lamp
   still lights), the cues, and the specs that hold the room storyboards'
   frames at their times. Mutants over `moment/room/` (§6.6).

**N2. The house's sounds** (after N1 and G1, since its sounds join the one
sprite every demo downloads, C26; 4 commits): the house's 12 (`house`,
`door`, `paint`, `floor-on`, `rug-on`, `rug-off`, `window-on`, `hang`,
`above-on`, `place`, `place-off`, `loom`); the 12 answers, each held under
`place` by its loudest 200 ms (C11); the requests' 9 (`bell`, `hello`,
`ta-da`, `star-1` to `star-3`, `no-star`, `gift`, `goodbye`); the sprite
written again, the spec and the lab taking them in, and `UNMADE` emptied
and deleted. With N1's, all 74.

**S2. A room on the stage** (after G1, A5, V2; 5 commits), not run ahead,
since Demo 1 plays the scene it changes (C26):

1. A room drawn in its spots' order, each thing a texture of its own
   (C10), the fuzzball standing at 42%.
2. A room's moments sampled: each spot's track, the answers' effects.
3. Lights: a lit lamp's discs drawn behind it, kept as the room keeps
   them.
4. A room as the backdrop behind a dressed fuzzball, as decorated.
5. The scene's specs of each, and a room's textures let go as it is left.

**U3. The house, the rooms and Dress up in the page** (after G1, S2, H1,
U2, A6; 8 commits):

1. House in the bar; `house/`: the house card (decision 23), its tiles
   pictures of each room as decorated with its lamps (C15), the Dressing
   room's tile your fuzzball as dressed; Liana and her greeting at its top
   (C24), her line said as the card opens; sewn in her berry (C17).
2. `room/`: a room's place, its top panel ("The house", its name and its
   line, Dress up), the fuzzball in it, its tabs (Walls: Walls, Floor;
   Window; Wall; Above; Rug; Furniture; Corner) on `<fz-shelf>`.
3. The spots' buttons over the stage (C2), each named by `decorWords()`,
   a tap on a thing answering and opening its shelf, a tap on a bare spot
   opening its shelf, a tab opening one in silence (decision 44).
4. The room's tiles and swatches, a tap again clearing a spot (walls and
   floor refuse), the room's Undo, Surprise me and Restart.
5. Dress up: the room as the backdrop and the wardrobe back (decision
   30); the 6 rooms on the Backdrop shelf, as decorated.
6. The announcer's words for a room ("Bed in.", "Hanging lamp: lit.") by
   the `player-text` skill; the house kept on every change; and the game
   G1's build kept (`kept-G1.json` from the log's `checks/`, §6.8) added
   to the saved-game spec as `src/testing/kept/G1.json`, loaded back
   whole.
7. `check:layout` gains the house card and a room: every spot's button 44
   CSS px or more, the house card's tiles whole on a phone 320 wide.
8. A look in Chrome at 390 × 844 and 1280 × 800 against `house-phone-dark`,
   `house-wide-light`, `decorating-phone-dark`,
   `decorating-walls-phone-light`, `lamps-lit-phone-light` and
   `dressing-in-a-room-phone-dark`, what it saw in its report.

**Zb. Phase 3's health pass, then G2** (§6.8).

### 5.4 Phase 4: Requests, guests and Liana

**At its end,** the whole game plays. The front door is on the house
card, its mat counting your stars. At the front door, 36 requests in 4
sets and 6 house guests, each opening once the one before has a star. A
visitor arrives with its sentence and 3 wishes, which tick and untick as
you dress it or decorate the Guest room around it; Done shows its stars,
Liana's gift off the loom, and its thanks. Liana's line on the house card
follows how far you have come.

**J1. The judge, held to the sketch's** (after R1, H1; 6 commits; may run
in Phase 2):

1. `docs/fuzz-dress-up/sketch/golden.mjs`, beside the judge it plays: for
   each request, 300 looks drawn by the sketch's random dresser from the
   wardrobe a player has on reaching it, and for each wish a look made to
   sit just inside it and one just outside (a hat and none, 2 sunny things
   and 1); for each guest, 300 rooms drawn by its random decorator and its
   wishes' edges the same way; each written with the sketch's own `judge()`
   or `judgeRoom()` answer, to
   `games/house-of-loom/src/rules/visits/golden/judged.json`, the same
   bytes every run, laid out by Prettier.
2. `judge/look_wishes.ts`: the 31 kinds and `secret`, each a function of
   the look, what the visitor arrived in, and its photo.
3. `judge/room_wishes.ts`: the 8 kinds.
4. `@fz/dress-up/rules/wishes.ts`: judged (granted flags and stars), a
   change's turn (ticked, unticked), and which unticked wishes a visitor
   minds, from kinds the game hands in (`minds.ts`: the sketch's `MINDS`
   and `ROOM_MINDS`).
5. `golden.spec.ts` in `sim`: every golden judgment the game's own.
6. Mutants over `judge/` and the library's `wishes.ts` (§6.6).

**J2. The visits and the progress** (after J1; 5 commits; may run in
Phase 2):

1. The four sets' JSON and `guests.json` copied (C12), with their readers,
   typed in the files' own shape (§4.3), and the spec that holds each
   equal to the design's, through R1's `src/testing/design_files.ts`.
2. `visits/sets.ts`, `requests.ts`, `guests.ts`: numbered through
   `@fz/core/levels`' `levelsOf()`, opened by stars (C13); what a request
   keeps and its photo.
3. `progress.ts` and `gifts.ts`: each visit's most stars, raised; what is
   owned (D1's `owned()` over `start.json` and the gifts); the gift woven
   since the house card was last open; `@fz/dress-up/rules/visits.ts`, a
   visit's result: its stars, its gift new or already given.
4. `liana_says.ts`: her 5 lines and which a game's progress calls for
   (`requests/liana.mjs`).
5. `saved_progress.ts`, and `game/`'s visits half: a visit begun, Done
   judged, Next, Keep and Choose. Mutants over `visits/` (§6.6).

**J3. The solver and the report** (after J1, J2; 4 commits):

1. `src/testing/dice.ts`: the sketch's seeded numbers (`seeded()` in
   `art/kit.mjs`), ported exactly, so a draw is the sketch's draw.
2. `src/testing/solver.ts`: the sketch's search for the fewest changes
   from a visitor's arrival to 3 stars (`sketch/solve.mjs`), the house's
   search for the fewest things (`playGuest()`), and their random dresser
   and decorator, drawing as the sketch's do.
3. `tools/report-visits.mjs` and `report_api.ts`: the sketch's table of
   `sketch/results.md`, row for row.
4. `sim`'s specs: every request and guest can be granted in full with
   what a player has on reaching it (decision 33), and the report's rows
   are `results.md`'s byte for byte.

**D3. The wishes' chips and the visit's cards, in `@fz/dress-up`** (after
K2, D2; 5 commits):

1. `app/wishes/`: `<fz-wish-chips>`, 3 chips, a granted one with a check
   and a filled mark, a secret one reading "A secret wish" until granted,
   each change said by the announcer, never by color alone.
2. `app/visit/`: `<fz-visit-arrival>`, the sheet a visit arrives with
   (its number, name, sentence, wishes, what it keeps, a photo handed in
   as a picture, Start), rising from the bottom and leaving the stage in
   view.
3. `<fz-visit-result>`: its title by stars ("3 wishes granted!" to "No
   wishes granted"), the stars lit one every 300 ms as the moment's cues
   pass, the gift's picture with a mark in its corner handed in, "New:"
   or "Yours:", the thanks, and its buttons' words handed in.
4. `<fz-visits-card>` (C13): a `<fz-dialog>` with its title, the line
   over it and its buttons' words handed in, and a row for each set (its
   name, its note, and each visit's number as handed in, its stars and
   whether it is open, worked out by the game with `isOpen()`), as rows
   of tiles on `@fz/style`'s `choice-tile` mixin, a locked one marked
   `aria-disabled` with a lock and still read, the one in play
   `aria-current`; choosing an open one hands on its id. Specced with
   made-up sets, one numbered on from the set before it (10 to 18) and
   one from 1 again.
5. The `fuzzley-ui` skill's rows.

**D5. Looks and the picture card, in `@fz/dress-up`** (after D1, LU; 3
commits; may run in Phase 2), each in `dom`, by role:

1. `app/album/`: `<fz-album>`, the looks kept (D1's `album.ts`) as
   pictures handed in, "5 of 24 kept", Keep this look, a look chosen to
   wear, one deleted after `ConfirmService.ask()`, each said by the
   announcer.
2. `app/picture/`: `<fz-picture-card>`, a picture handed in with its alt,
   its line ("600 by 600, made on this device") and its buttons' words,
   Save picture always and Share where `@fz/ui/picture`'s `canShare()`
   says so, what happened said by the announcer.
3. The `fuzzley-ui` skill's rows.

**V3. The visits' moments** (after V1; 4 commits): a wish granted (200 ms
after the thing lands, a hop 20 units over 300, happy eyes for 560, a
ring); a thing it won't wear (eyes crossed for 700, a shake dying over
360); Done (a crouch of 300, a jump 48 units over 420, fluff, the card
after 900 rising in 260, the stars every 300); a visitor arriving in 3
hops of 260, 220 and 180, and the one before hopping off (440); the loom's
clack before a gift shows; a guest hopping into the Guest room. Less
motion's versions, and the cues.

**S3. A visit on the stage** (after G2, S2, V3; 3 commits), held to G2
since every demo plays the scene (C26):

1. Two fuzzballs at once: the visitor before hopping off while the next
   hops in (V3), the second drawn from the same layers and textures as
   the first, its textures let go when it leaves.
2. A guest hopping into the Guest room, and Done's crouch, jump and
   fluff in a room as on the stage; the loom's clack and the stars' cues
   as their times pass.
3. The scene's specs of each, and the pools held to §9 with two
   fuzzballs on the stage.

**U4. Requests in the page** (after G2, S3, J1, J2, J3, D3, V3, N2; 8
commits):

1. The front door's tile on the house card, its mat counting your stars;
   `front_door/`: `<fz-visits-card>` (C13), "At the front door" under "36
   requests and 6 guests", the 4 sets as its rows, numbered 1 to 36 through
   them (`levelsOf()`, J2), each set's note its stars, sewn in the door's
   teal, and its buttons, Dressing room and Close.
2. `visit/`: a request chosen, the visitor arriving (`<fz-visit-arrival>`),
   its look on the stage, its photo; Start.
3. The top panel's chips (`<fz-wish-chips>`), Done (D) in the panel, the
   tick at once as a wish is granted (decision 9).
4. A kept slot's shelf locked, its tiles shaking their heads, "Keeps its
   hat." (decision 15); a thing it won't wear staying on, the visitor
   frowning, the wish unticking (decision 38).
5. Done: `<fz-visit-result>`, its stars and the gift off the loom with
   Liana's face in its corner, "New: Monocle" the first time and "Yours:
   Monocle" after, its thanks whenever all 3 are granted, else "Thank you!
   Liana wove you this." (decisions 46 and 50); Next request, Keep
   dressing, Choose a request; no stars keeps you in the room.
6. The gifts given: what is owned grows, the shelf's tile unlocks, the
   house card's Liana says what was woven.
7. Liana's line on the house card from the progress (`lianaSays()`), and
   the announcer's words for a visit ("Beanie on. A hat: granted. 1 of
   3.", "Mustache on. Nothing silly: no longer granted.") by the
   `player-text` skill.
8. A look in Chrome against `arrives-phone-dark`, `request-phone-dark`,
   `requests-phone-light`, `done-phone-dark`, `done-one-star-phone-light`
   and `done-again-phone-light`; `check:layout` over a request in play,
   its result, and the front door's card at a phone's height and a
   desktop's, the card scrolling inside itself and never the page; and
   the game G2's build kept (`kept-G2.json`, §6.8), a house decorated
   with its lamps lit, added to the saved-game spec and loaded back
   whole.

**U5. Guests in the page** (after U4; 6 commits):

1. "House guests" at the front door; a guest chosen, the Guest room
   stripped (C25), the guest hopping in.
2. The guest's chips over the room, ticking and unticking as the room
   changes; a thing a guest minds unticking its wish with a frown.
3. Done in a room: the guest's result, its room thing off the loom, Next
   guest, Keep decorating, Choose a guest.
4. The announcer's words for a guest ("Bed in. A bed: granted. 1 of 3.").
5. A look in Chrome against `guest-arrives-phone-dark`,
   `guest-phone-light`, `guest-done-phone-dark` and `guest-wide-dark`,
   and `check:layout` over a guest's room.
6. The screenshots taken again (T1's script): `preview.webp` with a request
   in play.

**Zc. Phase 4's health pass, then G3** (§6.8).

### 5.5 Phase 5: Finishing

**At its end,** the game is as the design draws it: the album of 24 looks,
the picture saved or shared, How to play in full, every key of C19 and
the drag, and the last pass over speed, input, the bundle and the words.

**U6. Looks and pictures** (after G3, D5; 5 commits), wiring D5's pieces:

1. `album/`: Looks (`<fz-album>`), "5 of 24 kept", Keep this look, a look
   worn again by a tap, one deleted, kept in `house-of-loom-album`; the
   game G3's build kept (`kept-G3.json`, §6.8), a request in play, added
   to the saved-game spec and loaded back whole.
2. `picture/`: the picture's moment (a flash of 110, the print rising over
   320), the stage at rest painted 600 by 600 (C16), its alt the stage's
   line.
3. `<fz-picture-card>` with the game's words: "600 by 600, made on this
   device", Save picture, Share where the browser can, through
   `@fz/ui/picture`.
4. A room's picture, with the fuzzball in it, and Picture in a room's
   panel.
5. A look in Chrome against `looks-phone-dark` and `picture-phone-light`;
   `check:layout` over Looks with 24 kept and over the picture's card, at
   a phone's height and a desktop's, each card scrolling inside itself;
   and the picture saved in Chrome, opened, and measured 600 by 600.

**U7. How to play, the keys and the drag** (after U6, since both add to
the shell's shared files; 5 commits):

1. How to play in full: the design's 4 paragraphs, the 8 styles with
   their marks, by the `player-text` skill.
2. Every key of C19 checked through the page, the tabs, tiles and
   swatches each one stop with its arrows, Esc closing every card.
3. The drag (C21): a tile pressed and moved past a few pixels lifts a
   picture of its thing, dropped on the fuzzball it wears it as a tap
   does, dropped anywhere else it flies home; a tap still a tap.
4. The drag's specs and a look in Chrome by touch and by mouse.
5. What the How to play and the keys found, fixed.

**Z1. The dedupe pass** (after U6, U7; 4 commits): §3.5's list, lifting
only what meets §3.1's bar: the felt mixins against `@fz/style`'s;
Sudoku's undo against `@fz/core/undo`; the pictures made for tiles beside
the scene's; and anything a review found written twice.

**D4. The rules for agents** (after Z1, beside F1; 3 commits):
`games/house-of-loom/AGENTS.md` and its `CLAUDE.md`, holding only rules
the code can't hold: the design is the oracle (C1), a failed golden
judgment or report row is the bug, never a file to write again; a thing
is added through the content skill. `lib/dress-up/AGENTS.md`, if it has a
rule of its own. The skills `house-of-loom-content` (a new thing, room
thing, request or guest: its data, its art from the design's kit with its
parity, its words, its sound) and `house-of-loom-testing` (the goldens,
the report, the moments' specs), linked with
`node .agents/link-claude-skills.mjs`.

**F1. The last pass** (after Z1; 6 commits): a trace of the busiest
moments (Surprise me with 8 clingers; a hold at Frizzy; a room's Surprise
me; every thing in a room tapped in turn) at six times CPU throttle,
against §9; the textures' cache and the pools; Lighthouse's layout shift;
an input pass (keys, mouse, touch, every button's name in Chrome's
accessibility tree); the bundle; coverage, every row of every file read
and each line not run either run or dropped, with why; and the player's
words read again by the `player-text` skill, starting from what
`node docs/text-style/inventory/report.mjs games/house-of-loom
lib/dress-up` flags.

**Z2. The finish, then G4** (§11).

---

## 6. Running it

### 6.1 Before it starts

- **Your word to start.** This plan asks nothing more of you first; §2.3's
  calls stand unless you overturn one.
- **The week.** On 2026-12-01 it read 95% used, resetting Wed Dec 02,
  02:00 UTC. The build is about half to four fifths of a week (§1), so it
  starts best after the reset. Following your word of 2026-11-23, it keeps
  starting packages whatever the week reads, and if the allowance runs out
  it stops and goes on after the reset (§7.3), telling you once when a
  limit cuts work off. It reads the week at each gate and writes in the
  log what a commit is costing.
- **Measure it,** with `/measure stop` after G4:

  ```text
  /measure start house-of-loom --trying phase-demos,dress-up-library,art-parity
  ```

- **Reviews:** every commit is reviewed as `commit-review-process` says,
  by a `commit-reviewer` at `high`, each reviewer's description opening
  `[review pkg=<id>]`. Before LS starts, the orchestrator looks for the
  type among its own agent types, as `multi-agent-build`'s §1 asks. It
  is offered to a session started in `~/Projects/personal` or in the
  repository once `node .agents/link-claude-skills.mjs` has run. Where it
  is missing, it asks you once, with that skill's ways out, before any
  worker starts, and writes your answer into every brief; this is the
  one question the build may ask, and only then. A worker whose session
  still isn't offered the type hands its commits back named as not
  reviewed, and nothing of them lands until they are.
- **`ffmpeg` and Chrome** are on the devbox, which N1, N2, A1's parity and
  the layout checks need. CI never runs `ffmpeg`: the sprite is committed.
  Chrome is driven through `@fz/dev/chrome` from scripts, never through a
  Chrome MCP server, which sessions share; any Chrome a package starts is
  closed before its report.
- **The branches,** each in its own worktree under `.claude/worktrees/`,
  moved only by the orchestrator, each installed before an agent starts in
  it (`yarn install --immutable` from `frontend/`, then
  `node .agents/link-claude-skills.mjs`):
  - `house-of-loom-lift`, cut from `origin/main`, where Phase 1 lands,
    deleted once G0 has pushed it;
  - `house-of-loom`, cut from `origin/main` after G0, where Phases 2 to 5
    land, and from which each gate pushes (§6.8);
  - `house-of-loom-log`, which holds the work log, the briefs and the
    checks a later step runs again, and nothing else (§7), an orphan
    branch made from the main checkout with
    `git worktree add --orphan -b house-of-loom-log .claude/worktrees/house-of-loom-log`.

### 6.2 Slots and order

Four at once, five only when five are ready and none waits on another.
When a slot frees, the orchestrator lands what finished and starts the
first ready package in this order: the phase in hand's packages, what most
packages wait on first and the longest chains next; then a later phase's
packages that no player sees (C26), in their phase's order.

1. **Phase 1:** LS, LM and LU at once; Q1 and G0 once all three land.
2. **Phase 2:** K1, then K2; then, in this order, A0, V1, D1, N1, A1, R1,
   D2, S1, A2, A3, A4, U1, U2, T1; Za once every other has landed. A1
   starts as soon as A0 lands, ahead of anything else ready.
   Ahead, as slots free: H1, A5, V2, D3, D5, J1, J2, V3, A6, J3.
3. **Phase 3:** what is left of H1, A5, A6 and V2, and S2 and N2 once G1
   is pushed, then U3; Zb.
4. **Phase 4:** what is left of J1, J2, J3, D3, D5 and V3, and S3 once G2
   is pushed, then U4, then U5; Zc.
5. **Phase 5:** U6 once G3 is pushed, then U7, Z1, then F1 and D4 side by
   side; Z2.

- **Three slots are idle at the start of Phase 2,** since everything waits
  on K2; K1 and K2 are small for it.
- **After K2, five streams run side by side:** the look's rules (D1 → R1),
  the art (A0 → A1 → A2 to A4), the motion (V1), the sound (N1) and the
  library's controls (D2). They meet at S1 and U1. Started later, A1 →
  S1 would hold U1 back past R1, so A0, A1 and V1 go early.
- **Phase 2's idle slots build Phases 3 and 4's pure work,** so a later
  phase's shell packages start on landed rules, art, moments and sounds.
- **A gate doesn't stop the build.** It is pushed, and the next phase's
  shell packages start (§6.8).

### 6.3 Ports

Each package that opens a page serves the game on its own port
(`yarn dev --port <n> --strictPort --host 127.0.0.1` from the game's
folder, since a Vite server without `--host` listens on `[::1]` alone on
the devbox) and stops it before its report.

- **Phase 1:** LM 9302 (Fuzz Flux's drawer). LU's sheet is a file and
  needs no server.
- **Phase 2:** K1 9310, S1 9311, U1 9312, U2 9314, T1 9315, Za 9324.
- **Phase 3:** S2 9317, U3 9318, Zb 9325.
- **Phase 4:** S3 9316, U4 9319, U5 9320, Zc 9326.
- **Phase 5:** U6 9321, U7 9322, Z1 9327, F1 9323.
- **The orchestrator's own looks** (each gate) use the game's port, 9009.

### 6.4 Who owns what

A package changes what it owns freely and only adds to the rest: an entry,
a field, a line, an import of a new module in place of a deleted one. It
renames, moves and restyles nothing it doesn't own.

- **LS** owns `lib/phaser/src/shapes/paths.ts` and `lib/phaser/src/paint/`,
  and adds to `shapes/`' commands and `svgOf()`, `scene/`'s imports,
  `sound/sprite_player.ts`, `lib/phaser/eslint.config.js`'s fences and
  the `phaser-core` skill's lines (the package's `./*` export takes the
  new entry as it is).
- **LM** owns `lib/core/src/{keyframes,undo}.ts`, the curves it adds to
  `lib/core/src/motion.ts`, and `lib/game-ui/src/motion/`; it deletes Fuzz
  Flux's copies and adds to the imports of Fuzz Flux's timeline and
  settings, and to the `fuzzley-ui` skill's rows.
- **LU** owns `lib/ui/src/picture/` and adds to `lib/ui/src/icon/`, its
  spec and the `fuzzley-ui` skill's rows.
- **K1** owns `games/house-of-loom/`'s configs, `index.html` and
  `main.ts`, and `lib/dress-up/`'s package and configs; it adds to
  `site/games.json`, the catalog, `README.md`, `docs/operations.md` and the
  `fuzzley-ui` skill.
- **K2** owns `src/rules/catalog/`'s ids, `rules/look/look.ts`,
  `rules/house/decor.ts`, the wishes' unions, `rules/game/{game,change}.ts`,
  `view/moment/{feel,moment}.ts`, `view/sounds/sounds.ts`,
  `view/stage/stage_layers.ts`,
  `view/art/{things,room/plan,room/room_art}.ts`,
  `src/testing/{looks,rooms}.ts`, and `lib/dress-up/src/rules/`'s types.
- **D1** owns `lib/dress-up/src/rules/{slots,spots,owned,surprise,album}.ts`
  and `lib/dress-up/src/testing/`. **D2** owns
  `lib/dress-up/src/{view,app/shelf,app/swatches}/`. **D3** owns
  `lib/dress-up/src/app/{wishes,visit}/`, **D5** its `app/{album,picture}/`.
  **J1** owns `lib/dress-up/src/rules/wishes.ts`, **J2** its `visits.ts`. Each
  adds to the skill's rows.
- **R1** owns `src/rules/catalog/{wardrobe,cuts,patterns,charges,start}.*`,
  `src/testing/design_files.ts`, `src/rules/look/` but `look.ts`, and
  `rules/game/act.ts` until H1 adds to it. **H1** owns
  `rules/catalog/{spots,room_things,rooms}.ts` and `src/rules/house/` but
  `decor.ts`, and adds to `act.ts`. **J1** owns `src/rules/judge/`, **J2**
  `src/rules/visits/` but its golden data, which J1 owns, and adds to `act.ts`
  and `game.ts`. **J3** owns `src/testing/{dice,solver,report_api}.ts` and
  `tools/report-visits.mjs`, and `src/rules/visits/every_visit/`, and adds
  them to `HELD_AS_RULES`.
- **A0** owns `src/view/colors/` and `view/art/felt.ts`. **A1** owns
  `view/art/{kit,doll,eyes,sparks,liana}.ts` and
  `tools/{art-parity,design_folder}.mjs`; **A2**, **A3**, **A4**, **A5** and
  **A6** own the files of `view/art/` §5 names for each. Each takes its ids
  off `STAND_INS` and adds to `contrast.spec.ts`.
- **V1** owns `src/view/{moment,sounds}/` but K2's files and
  `moment/{room,visits}/`, and `view/stage/stage_layout.ts`; **V2** owns
  `moment/room/`; **V3** `moment/visits/`. **A4** owns
  `view/stage/stage_drawing.ts`.
- **N1** owns `tools/{build-sounds.mjs,sound-lab.ts}`, its spec and
  `src/scene/sounds/`, and adds the lab to `vite.config.ts`; **N2** adds to
  them.
- **S1** owns `src/scene/` but `sounds/`; **S2** adds a room's files to it
  and a line to each list, and **S3** a visit's.
- **U1** owns `src/app/` and `view/words/` until it lands, and
  `src/app/styles/_felt.scss` after. Then **U2** owns
  `src/app/{shelves,pictures,settings,help,bug_report,debug}/` and
  `view/debug/`;
  **U3** `src/app/{house,room}/`; **U4** `src/app/{front_door,visit}/`;
  **U5** adds to U4's; **U6** `src/app/{album,picture}/`; **U7** adds to
  `help/` and owns the drag. Each adds to `app.component.*`, the game
  service, the panel and `view/words/announce.ts`. They run one after
  another, U6 before U7, so no two own one file of `src/app/` at once.
- **T1** owns `tools/{check-layout,stored_game,capture-screenshots}.mjs`
  and `src/testing/{kept_game,script_api,screenshot_api}.ts`, and adds them
  to `HELD_AS_RULES`; U3, U4, U5 and U6 add their shapes to the layout
  check, and U3, U4 and U6 each a game the last gate's build kept to
  `src/testing/kept/`.
- **Za, Zb, Zc and Z1** may change any file of their phase's work, each
  change a reviewed commit of its own, with no other package of that
  phase running.
- **D4** owns `games/house-of-loom/AGENTS.md`, `lib/dress-up/AGENTS.md`,
  their `CLAUDE.md` files and the game's `.agents/skills/`. **F1** runs
  alone in the game but for D4, once every other package has landed, and
  may change any of its files but D4's.

### 6.5 The briefs

Each brief follows the `multi-agent-build` skill's §3: its package's
section of this plan quoted whole, with the parts of `design.md` and of
§2 and §4 it cites; the reports of the packages before it, rebuilt from
what landed; the files to read first, by line; the skills it needs; and
the rules that bear, quoted. A brief for a port (R1, H1, J1 to J3, the A
packages, V1 to V3, N1, N2) names the lines of the sketch it ports
(`rules.mjs`, `house.mjs`, `solve.mjs`, `game.mjs`, `motion.mjs`, the
art's modules, `sounds.mjs`), and the worker reads those and not the whole
file. Each brief is kept on the log's branch (§7), so a package can be
started again from it.

The skills, by package:

- `fuzzley-ui` ("Changing a library") for LM, LU, K1, every D, and J1
  and J2, which each add an entry to `@fz/dress-up`; and `phaser-core`
  for LS, S1, S2, S3 and U1.
- `angular-developer` and `angular-testing` for LM, LU, D2, D3, D5, U1 to
  U7.
- `phaser-canvas-performance` for S1, S2, S3 and F1.
- `web-game-accessibility` for D2, D3, D5, U1 to U7 and F1.
- `player-text` for R1, H1, J2, D2, D3, D5, U1 to U7 and D4.
- `github-actions-ci-cd` for K1 and any gate that changes CI (§9).
- `simplify` for Za, Zb, Zc and Z1, each brief listing what landed ahead
  of its phase and the package that will call it (C26); `code-review`
  for the orchestrator at each gate (§6.8).

The rules a brief quotes, beside the `AGENTS.md` of a workspace it edits,
which the harness loads:

- From `frontend/games/AGENTS.md`: "In a game drawn with Phaser, work goes
  in the lowest layer that can hold it" (whole), for every package in the
  game; "Saved games outlive the code" (whole), for R1, H1, J2, U1, U3,
  U4 and U6; "A color the player must tell from what it lies on joins the game's
  `contrast.spec.ts`", for A0 to A6; "A change to a game's layout is
  checked in a browser", for U1 to U7 and T1; "Before writing or changing
  a scene, read the `phaser-core` skill", for S1, S2 and S3; "A new game
  starts as a copy of one", for K1.
- From `frontend/AGENTS.md`: "The libraries' pieces first", "Visible state is
  announced state" and "An icon-only button has one name", for D2, D3, D5 and
  U1 to U7; "What a browser stores outlives the code", for R1, H1, J2, U1, U3,
  U4 and U6; "Before changing a library, read the `fuzzley-ui` skill's
  'Changing a library'", for every package in `lib/`; "Imports go one way",
  for K1 and every D.
- From `.agents/AGENTS.md`: "Writing for Players" (whole), for every
  package `player-text` is named for; "A union of ids is derived from its
  list" and "An optional property is left out, not set to `undefined`",
  for K2, R1, H1 and J2; "Agent Configuration" (whole), for D4; "A raster
  picture kept with a plan under `docs/` is WebP", for any package that
  keeps a picture under `docs/`.
- From this plan: §3.1's bar, for every package that adds to `lib/`; C1,
  for every port; C26, for every package of Phases 3 to 5.

### 6.6 Mutants

The `multi-agent-build` skill runs mutants only where the plan asks, from
the one script it gives: `yarn mutants` (`frontend/tools/mutants.mjs`, on
`@fz/dev/mutants`). This plan asks for a pass at the last commit of D1,
R1, H1, J1 and J2, over their rules, and of V1 and V2, over their moments.
Each survivor gets a spec that kills it or is named as equivalent, and the
table goes in the commit's body. The script stops a mutant at two minutes
and a pass at twenty, and waits its turn in the queue.

### 6.7 Landing

As the `multi-agent-build` skill's §6 has it. These are this build's own:

- **Written files are written again, never merged by hand.** A collision
  in `frontend/yarn.lock` is settled by `yarn install`; one in the
  goldens, the sprite or the report by running the script that writes
  them on the rebased tip. The rebase's `range-diff` is reviewed as the
  skill's step 2 says.
- **Two packages that each add to one list** (`STAND_INS`, the sounds, the
  layout check's shapes) are run against the merged list before
  `rebase --continue`, in a command of its own, and read: a spec that
  counts a list is written against the list.
- **A contract changes only in a commit of its own,** by the orchestrator
  or a package started for it, and every package in flight that reads it
  is told before it lands.
- **A landing check's background task exits with the check's own code,**
  and its output is read before any `merge --ff-only`.

### 6.8 The gates: merged, pushed, and on to the next

You asked for the game on `main` at reasonable points as a demo, without
waiting for feedback. These five gates are those points, and this is your
standing word for each push `merge-to-main` asks a word for; it covers no
push between them, and no deletion but the build's own branches.

| Gate | After | What reaches `main`                                               | What a player sees                                                        |
| ---- | ----- | ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| G0   | Q1    | Phase 1: the libraries' new pieces, Fuzz Flux on them             | Nothing changed                                                           |
| G1   | Za    | Phase 2, and whatever of Phases 3 and 4 no player sees has landed | **Demo 1.** The game in the Classics, "In development": the dressing room |
| G2   | Zb    | Phase 3, and the like                                             | **Demo 2.** The house and its 6 rooms                                     |
| G3   | Zc    | Phase 4                                                           | **Demo 3.** Requests, guests and Liana: the whole game                    |
| G4   | Z2    | Phase 5                                                           | The game as built, still "In development"                                 |

At each, the orchestrator:

1. **Runs the phase's health pass** (Za, Zb, Zc; for G4, Z1 and F1; G0
   has none, since Phase 1's 10 commits are few enough for step 2's
   review to take whole): a worker that runs the `simplify` skill over
   the phase's change to the game and `@fz/dress-up`
   (`git diff <the last gate's tip>..HEAD`), takes what holds by the
   house's rules, and commits each fix reviewed, as any package does. Its
   brief lists, from the log, what landed ahead of its phase and the
   package that will call it, which it leaves be (C26).
2. **Has the phase's whole change reviewed** by the `code-review` skill at
   `high`, in the background, over the same range and, from G2 on, the
   files the phase's packages landed ahead, before the last gate, so the
   code a phase wires is read beside what wires it: the reviews of single
   commits can't see what two of them do together. Its findings go to a
   fresh worker as a package, landed before the push; what it leaves, with
   why, goes in the log.
3. **Rebases `house-of-loom` onto `origin/main`,** treats the `range-diff`
   as the skill's §6 does, and runs `yarn verify:changed` there with no
   `--base`.
4. **Merges by `merge-to-main`:** `yarn verify:full`, every floor holding
   and the phase's own lines covered; `yarn check:layout`;
   `node tools/check-report.mjs house-of-loom` from G1, since each phase
   adds to what a report carries; the screenshots retaken where the phase
   changed what the preview shows; the image built and served, and the
   console read for "Refused to load" on the site's pages that show the
   game, the gallery and `/games/house-of-loom`, since nginx sends the
   policy there and not under `/play/` (the game loads nothing from
   another origin, so the policy doesn't change); the work log's branch
   never in it. Then `git push origin HEAD:main` from
   `house-of-loom`'s worktree.
5. **Watches the Verify run** on the pushed commit. A failure the
   repository's notes name as a known flake (a Chrome that didn't start, a
   download that failed, a spec of another game timing out) is re-run once
   (`gh run rerun <id> --failed`); a failure that holds is a package,
   pushed as soon as it lands, and a CI-only one is first run again
   locally with `CI=true`.
6. **Tells you, and doesn't wait:** a line in the log, and the demo's
   page, a private page republished at each gate to one address, saying
   what is new, where to play it (https://fuzzley.games/play/house-of-loom/
   once live), what to try, and what is still to come. It saves a game
   played on the pushed build, as that build keeps it, to the log's
   `checks/kept-<gate>.json` (G1 to G3), for the next phase's saved-game
   spec, and starts the next phase's shell packages at once (C26).
7. **Takes what you send back, whenever it comes,** as a package queued
   in §6.2's order: numbers for the feel go into `FeelTuning` in a commit
   of their own; anything more is a package with its own brief. A gate
   already pushed is never held for it.

After G4, `house-of-loom` is deleted with the packages' branches; the
log's branch stays until you say it can go.

---

## 7. The work log

As the last two builds': a detailed log kept from the build's start, so
the build can stop and start again at any point, deleted at your word once
the build is done, and never in `main`. It replaces the log the
`multi-agent-build` skill's §7 keeps (`.claude/build-log.md`, which git
ignores), so the orchestrator keeps this one and not both: on a branch
of its own it is committed, survives the session and can be read from
any worktree.

### 7.1 Where it is, and how it is committed

- **On `house-of-loom-log`,** an orphan branch in its own worktree,
  `.claude/worktrees/house-of-loom-log`: `work-log.md`, `briefs/<id>.md`
  and `checks/` (the scripts a later step runs again, LS2's sheet, LM3's
  drawer check and LU2's icon sheet among them, and the games each gate's
  build kept), and nothing else. It shares no history with the code, so it
  is never rebased, never merged, and writing it never touches a worktree
  where a check runs.
- **Each entry is its own commit,** `docs(work-log): <what happened>`, not
  reviewed, since it never lands.
- **It is written at every event:** a package started (its brief saved),
  landed, handed back or failed; a review that changed a package's course;
  a collision and how it was settled; each rebase, with the tips before
  and after; each gate, its checks and its push; each decision; each
  reading of the week; each pause and resume; each answer of yours.
- **It stays local** until you ask for it on GitHub.

### 7.2 What it holds

The top is rewritten at every entry, so it always says where things stand;
the entries below only grow.

```markdown
# Liana's House of Loom: the work log

On its own branch; never merged (implementation-plan.md §7).

## Now

- Phase: 2, the dressing room. Last gate: G0 at <sha>, pushed <time> UTC.
- Tips: house-of-loom <sha> (on origin/main <sha>); origin/main <sha> (fetched <time> UTC)
- Landed: K1, K2, A0, D1 (4 of Phase 2's 16 packages; 18 of about 85 commits)
- In flight:

  | Package | Worktree                | Branch | Cut from              | Agent      | Since       | Commits | Reviews out |
  | ------- | ----------------------- | ------ | --------------------- | ---------- | ----------- | ------- | ----------- |
  | A1      | .claude/worktrees/hl-a1 | hl-a1  | house-of-loom @ <sha> | <agent id> | 12-02 09:12 | 2 of 7  | 1 (<sha>)   |

- Ready next, in order: R1, D2, …
- Waiting on you: —
- The week: 12% used at 12-02 12:00 UTC
- To resume: §7.3, then <the one next step>

## Entries

### 2026-12-02 09:12 UTC: A1 started

Brief: briefs/A1.md. Worktree .claude/worktrees/hl-a1, branch hl-a1, cut from house-of-loom @ <sha>.
```

### 7.3 Starting again

A session that picks the build up, the same one resumed or a new one, does
this before anything else:

1. **Reads `Now`,** in the log's worktree or with
   `git show house-of-loom-log:work-log.md` from any.
2. **Compares it with the repository:** `git worktree list`, the tip of
   `house-of-loom` against the one logged, `origin/main` against the last
   gate's push, and for each package in flight
   `git log --oneline <its base>..<its branch>` and `git status` in its
   worktree.
3. **Takes a gate half done as it finds it:** pushed but its Verify run
   unread, it reads the run; checked but not pushed, it checks again from
   step 3 of §6.8, since `main` may have moved.
4. **Takes each package in flight as it finds it:** its report arrived and
   wasn't landed, it lands it (§6.7); its agent ended without a report, it
   starts a fresh worker in the same worktree with the saved brief and a
   paragraph on which commits are made and reviewed, which reviews to start
   again and what is left; its worktree holds changes no commit has, the
   fresh worker's brief says so, and it keeps or discards them by reading
   them, and says which.
5. **Starts every review that was out again,** as `commit-review-process`
   says for one that never reported.
6. **Checks the queue,** `<git common dir>/fz-verify-queue/`: a place left
   by a run that died is unmarked and leaves by itself within a minute.
7. **Reads the week** (`/measure limits`) and `/measure status`, writes a
   "resumed" entry, and goes on in §6.2's order.

**Between phases there is less to do:** after a gate is pushed, only
packages no player sees may be in flight, and a session that finds none
starts the next phase from `origin/main`.

---

## 8. Practices, layer by layer

The repository's rules (`.agents/AGENTS.md`, `frontend/AGENTS.md`,
`frontend/games/AGENTS.md`, each workspace's) and the skills hold most of
what follows. This section is what they mean for this build, and what is
its own.

### TypeScript, everywhere

- Strict, with `exactOptionalPropertyTypes`: an optional field is left out.
- Google's TypeScript style; an explicit return type on every exported
  function and public method; no `as any`; doc comments of one sentence, a
  function's in the third person.
- A discriminated union for every kind of thing (wishes, changes, effects,
  tracks, places, cards), each `switch` ending in `never`.
- `as const satisfies` for every catalog, list of names and record over an
  id (`THING_ART`, the sounds, the shelves, the help entries), so a
  missing entry fails to compile; each union of ids derived from its list.
- `readonly` on what a function is handed; what comes from storage or JSON
  read with `@fz/core/json`'s readers and a type guard.

### The rules

- A port that reads as the house's code, not as the sketch's: small
  modules, the house's words, the sketch's line numbers in a commit's body,
  never in the code.
- Pure functions over values nothing may change, each returning the next
  `Game` and its `Change`; specs that show an input unchanged.
- The catalogs are data, the rules functions over them: a new hat is a
  line of data and a drawing, never a branch in a rule.
- Specs read looks and rooms from short text (`looks.ts`, `rooms.ts`) and
  assert the state they lead to. The goldens hold the whole against the
  sketch (C1); a spec holds each rule on a case small enough to read.

### The view

- The art ports line for line on the kit's same names (A1), so a drawing
  reads beside the design's and its parity can be checked; each drawing is
  a function of its dye and the palette's mode, returning commands, and
  draws nothing itself.
- Moments are built from a `Change`, never from a clock: a spec asks where
  the hat is at 180 ms.
- Nothing allocated a frame: `sampleAt()` writes into records the scene
  keeps.
- Every number from `FeelTuning`, handed in. A constant with no name in the
  design's tables is a review finding.
- Less motion is a version of each moment, chosen when it is built.

### Phaser 4 (the `phaser-core` and `phaser-canvas-performance` skills)

- Every game object made once in `create()` or the first time its part
  shows, in pools sized for the worst moment (§9).
- Textures painted once at a palette and a scale, through
  `paintTexture()`, and painted again after a lost context; only the
  fur's while it moves (C10).
- No `Text`, no input, no keys: words and buttons live in the DOM (C2).
  What a scene holds is let go in `whenSceneEnds()`.
- The scene knows nothing of Angular; it is handed plain functions.

### Angular and Sass

- Standalone, zoneless and signal-driven: `input()`, `output()`,
  `computed()`, `inject()`. Templates bind and never compute; a `@switch`
  over a union ends in `@default never;`.
- The libraries' pieces first: `<fz-game-bar>`, `<fz-dialog>`,
  `ConfirmService.ask()`, `<fz-icon>`, `.fz-button`, the announcer,
  `<fz-settings-drawer>`, and `@fz/dress-up`'s.
- What looks selected says so: `aria-pressed` on a worn tile, a radio's
  `aria-checked` on the dye in use, `aria-selected` on the open tab,
  `aria-current` on the room you are in; an icon-only button has one name.
- A piece a player may never open (How to play, the debug menu, Looks,
  Your picture) loads with `onDemand()`. The shell takes nothing by value
  from the art, whose module only the shelf's pictures and the scene load,
  by `import()`.
- Sass modules, `@fz/style`'s tokens by name, breakpoints by name, three
  levels of nesting at most, `//` comments. The felt patch's mixins (C17)
  are the only decoration, and a color set at run time is a custom
  property.

### The library

- `@fz/dress-up` keeps §3.1's bar: generic over what it is handed, no
  mode flags, no word of the game's. Its specs use made-up catalogs of its
  own, never the game's, so it is tried as another game would use it.
- Its rules may import `@fz/core` alone; its app, `@fz/ui`, `@fz/game-ui`
  and `@fz/style`; never Phaser.

### Specs (Vitest, Testing Library)

- Arrange, act, assert; one behavior a case; by role; real objects over
  fakes; the public API only; no code bending to its specs.
- `pure` for the rules, the view, the helpers and the tools; `sim` for the
  goldens, the solver and the benchmarks, in the folders K1 names, never
  with coverage; `dom` for the scene and the
  shell. A line only `sim` reaches counts as untested.
- A helper in `src/testing/` whose answer a spec trusts has a spec of its
  own.

### Scripts (Node 26)

- `.mjs` with every type in JSDoc; logic exported as functions and run
  only as the file Node started (`import.meta.main`); arguments read with
  `readArgs()`, exiting with 2 on a misuse; output the same bytes every
  run; a script that takes the whole machine waits its turn
  (`waitForTurn()`).
- `docs/fuzz-dress-up/sketch/golden.mjs` keeps to the same, though only
  Prettier checks it there.

---

## 9. Checks and budgets

- **A commit's check** is `yarn verify:changed --base <branch>`, the
  package's integration branch, from `frontend/` in its worktree, after
  its last edit, with `--coverage` at a package's last commit that touches
  code a floor holds. Nothing else that takes the machine runs beside it:
  `yarn verify`, `yarn verify:full` and the whole `yarn test` join no
  queue, while the parity script, the report and the mutants do.

| What                                                     | Budget                                                                                                                                                                                                | Held by                                    |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Coverage floors                                          | the game's rules and view, and `@fz/dress-up`'s rules, 100/97/100/100; the scene 99.5/99/100/99.5; the shells 99/97.5/99/99.5; each a little under its figures                                        | each `vitest.config.ts`                    |
| The games Phase 1 touches                                | Fuzz Flux's specs unchanged; no screenshot moves; its drawer the same pixel for pixel; every game's main and scene chunks within 1% of `main`'s                                                       | LM's check, Q1                             |
| The judge against the sketch                             | every golden judgment the same                                                                                                                                                                        | J1's `golden.spec.ts`                      |
| The solver against the sketch                            | `report-visits.mjs`'s rows `results.md`'s byte for byte                                                                                                                                               | J3                                         |
| The art against the design                               | at 256 px on the dark palette, at most 2% of a drawing's pixels differ by more than 24 levels in any channel from the design's SVG; A1 may lower the bound once the cuts are measured, never raise it | `art-parity.mjs`, each A package and T1    |
| A tap to its thing on                                    | at most 330 ms (the design's longest wait)                                                                                                                                                            | V1's specs                                 |
| `momentOf()` for the busiest moment                      | at most 2 ms (Surprise me into 8 clingers)                                                                                                                                                            | V1's benchmark                             |
| A frame of the busiest moment, at six times CPU throttle | median at most 4 ms, as the house holds the wall games; the fur's painting at most half of it                                                                                                         | F1's trace                                 |
| The textures                                             | at most 48 at once, and at most 16 million device pixels in all, at a pixel ratio of 3                                                                                                                | S1's spec, F1                              |
| Pools                                                    | fluff 120, rings 6, crackle 24, sparks 24, stars 24, drops 10, steam 6; sized from the worst moment and capped                                                                                        | V1's and S1's specs, F1                    |
| A tile's picture                                         | at most 16 KB of SVG; a page of 12 made in at most 8 ms                                                                                                                                               | U2's spec                                  |
| The sound sprite                                         | at most 420 KB a format (the design's AAC: 360 KB for 74 sounds)                                                                                                                                      | N1's and N2's spec                         |
| A reload                                                 | the look and the house back in at most 50 ms                                                                                                                                                          | U1's spec                                  |
| `sim` on one worker                                      | under 60 s on CI's runner                                                                                                                                                                             | J3, each gate; if over, fewer golden looks |
| The game's whole suite in CI                             | no more than Asteroid Breaker's 195 s, or a part of its own in `verify.yml`, as Fuzz Flux's has, every `run:` block checked with `bash -n` first                                                      | each gate, `github-actions-ci-cd`          |
| Sizes a finger meets                                     | a button 44 CSS px or more; a tile 84 on a phone 390 wide, 72 on one 320 wide; a tab 52; a swatch 44; a room's spot 44 or more                                                                        | `check:layout`                             |
| Contrast                                                 | 3:1 for every graphic pair, 4.5:1 for text, including a panel's dim text on its wave for every fur color, in every palette                                                                            | `contrast.spec.ts`                         |
| Flashes                                                  | one of 110 ms at a picture, never in a series; none with Less motion                                                                                                                                  | V1's spec                                  |
| Layout shift on load                                     | 0                                                                                                                                                                                                     | F1                                         |
| The bundle                                               | the main chunk with its preloads no larger than Fuzz Flux's 403.5 kB; the art in a chunk of its own, loaded by the shelf and the scene; the scene in its own                                          | F1, from the build's report                |

---

## 10. Risks to the build, and what answers them

| Risk                                                                                  | What answers it                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The art's port drifts from the design, thing by thing                                 | The kit's same names, so a drawing ports line for line (A1); the parity script on every drawing (§9); the stand-ins list, so nothing is left undrawn                                                |
| A drawing painted on the stage differs from its tile, or from the design's            | Both are the browser's own drawing of the same path, `Path2D` on a canvas and `svgOf()` in an image (C3); LS2's sheet; the parity script on every drawing (§9); a look on a phone at each gate      |
| The fur painted each frame is too slow on a phone (Fuzz Flux missed its frame budget) | Painted only while its shape moves (C10); F1's trace; the levers: bake each charge's in-betweens, paint at a lower scale during a spring, or step the hold's tremble                                |
| Too many textures, or too large, for a phone's memory                                 | The cache's budget (§9), let go as places change; S1's spec; F1                                                                                                                                     |
| The judge's port differs from the sketch on a case no spec drew                       | The sketch's own judgments of 300 looks a request and 300 rooms a guest, with each wish's edges (J1); mutants over the judge (§6.6)                                                                 |
| The library grows into the game's own code, or bends to one toy                       | §3.1's bar; its specs on made-up catalogs, never the game's; the health passes and Z1; a review of each D package against the bar                                                                   |
| Two toys sharing one set of controls fight over a detail                              | The controls are `@fz/dress-up`'s, specced with a catalog of each shape; a toy's own difference is data handed in (a slot that must hold something), never a flag                                   |
| A demo pushed with a fault a player finds                                             | Every gate runs `verify:full`, the layout check, the screenshots and a whole-phase review before the push; "In development" says what it is; a fault found is a package, pushed as soon as it lands |
| A later phase's half-built screen reaches a demo                                      | C26: a package a player would see, or one that changes the scene, starts only after the gate before its phase                                                                                       |
| The feel, which nobody has played, feels wrong                                        | Every number is `FeelTuning`, tuned at `?debug`; the moments' specs hold the design's frames; your word after any demo becomes numbers in a commit of their own                                     |
| The sounds, which nobody has heard, sound wrong                                       | Held to the design's measures (C11); the lab plays each beside the design's take; the reels stay to listen to; a sound changed is a recipe changed and the sprite written again                     |
| A rebuilt sound loses what the design's had                                           | N1's and N2's spec against `measures.md`; the lab                                                                                                                                                   |
| CI's time grows past the parts                                                        | `sim` without coverage; the goldens' count a knob; a CI part of its own if the suite earns one (§9)                                                                                                 |
| The devbox runs out of memory                                                         | One queued check at a time; the parity script, the report and the mutants queued too; workers run single spec files as they go                                                                      |
| The week runs short, or the build stops for days                                      | The work log on its own branch, and §7.3; each phase ends on `main`, so a stop between phases loses nothing                                                                                         |
| `main` moves under the build                                                          | Phase 1 merged first; a rebase onto `origin/main` at each gate and every few landings, reviewed by `range-diff`                                                                                     |
| A saved game from Demo 1 breaks after Demo 2                                          | Readers that drop what they can't trust and read a new field as optional (§4.6); the keys fixed from K1 (§2.3); each gate's kept game loaded back by the next phase's saved-game spec (U3, U4, U6)  |
| What only hands, eyes, ears and devices can judge                                     | Each demo, for you to play as you like; and §11's list                                                                                                                                              |

---

## 11. Finishing

**Z2, the orchestrator's finish,** once F1 and D4 have landed:

1. The screenshots, `games/house-of-loom/public/docs/screenshots/house-of-loom/preview.webp`
   and `thumb.webp`, by T1's script.
2. `house-of-loom` rebased onto `origin/main`; `yarn verify:changed` with
   no `--base`, then `yarn check:layout`; the image built and served as
   `docs/operations.md` shows, and its console read for "Refused to load".
3. "As built" written at the top of this file, its figures taken from the
   commits' bodies and measured at the tip, not from the work log.
4. The work log's last entry, its branch kept until you say it can go.
5. **G4** (§6.8): `merge-to-main`, the push, the build's branches deleted.
   This folder moves to `docs/archive/fuzz-dress-up/` at your word, in
   one commit with the two places the code names it
   (`src/testing/design_files.ts` and `tools/design_folder.mjs`) and the
   game's skills and `AGENTS.md`, `yarn lint` failing any path left.

**What Z2 leaves for you:**

- The game on a phone and a desktop: the feel's numbers, how hard set 4
  is, whether 4 to 11 things a spot is enough, whether Liana reads as a
  little girl and as one of the family, the fuzzball's size in a room, a
  thread that follows the fur.
- The sounds by ear, on a phone's speaker, the 6 answers the design names
  as maybe not reading as meant above all.
- A screen reader through a request and a room; Safari; a screen at 120
  Hz.
- A trademark and app store search for the name, then the catalog's entry
  out of "In development".
- The catalog's line and How to play, read as a player.

---

## 12. The review of 2026-12-01

Another engineer read this plan against the design, its sketch and art,
and the house's code, the same day it was written. Each finding was
checked against the files it names before anything changed. The numbers
are the review's own.

**Taken as given:**

- **1.2, `start.json` needed before Phase 4.** The dressing room locks
  what a game doesn't start with from Demo 1, so R1 copies `start.json`
  and writes `design_files.ts` (C12, R1.2).
- **1.2, U2 before the art it shows.** U2 waits on A2 to A4, so its plates,
  its look against the mocks and its tiles' budget are of real drawings;
  T1 then waits on U2 alone.
- **1.2, U6 and U7 at once.** U7 follows U6, as §6.4 had it; the album and
  the picture card are D5's, in `@fz/dress-up`, and may run ahead; J1, J2
  and D5 are briefed with `fuzzley-ui`.
- **1.3, the stage's order and the seats.** The order is `look.mjs`'s,
  written once by K2 (`STAGE_LAYERS`) for the picture and the scene, the
  seat's front drawn over the fuzzball, and A3 splits each seat as the
  cape is split.
- **1.3, `grown()`.** K2's record has `fitted`, and A2 grows hats and
  glasses as `wardrobe.mjs` does.
- **1.3, the house card's source.** A6 draws it from `screen.mjs`, held by
  U3's look; the 6 `house-*.svg` files are the starter rooms, and A6 holds
  those rooms to them.
- **1.5, the eyes.** Measured, the house's eyes on this body are 1.7 times
  the design's and further apart, so C4 now ports the design's own.
- **2, the sketch's faults.** A swatch on a kept slot and lashes that
  ignore their dye are fixed in the game and the sketch together (§2.4).
- **2, the JSON's shape.** The wishes' and gifts' types follow the files
  (§4.3).
- **2, `charging`.** It plays once while held and fades at let-go through
  a new `playWhileHeld()` (LS3); `hold()`, which other games loop, is
  unchanged.
- **3.2:** `check-report.mjs` in U2 and at each gate from G1; the console
  read on the site's own pages, where the policy is sent; `sim`'s folders
  named in K1; each gate's kept game loaded back by the next phase (U3,
  U4, U6); the front door's card and Looks in the layout check; the words'
  inventory report in F1; the design's folder named once for specs and
  once for scripts; and the reviewers' agent type looked for before any
  worker starts (§6.1).

**Taken another way:**

- **1.1, `<fz-levels>` for the front door.** Its words are fixed to
  "Levels", it has no place for the card's two buttons, it numbers one
  list through and shows a best. (Guest 1 would not have been locked
  behind request 36: the dialog takes whether each level is open from the
  game.) Rather than four options on a dialog three games use, the door is
  `@fz/dress-up`'s `<fz-visits-card>` (C13, D3), still opened by
  `@fz/core/levels`' `isOpen()`.
- **1.2, N1's spec against 74 names.** Rather than splitting the names by
  phase for good, the sound script lists the 33 not yet made in `UNMADE`,
  as the art lists its stand-ins, and N2 deletes it (§4.4). Fuzz Flux's
  digest of the sprite is taken (N1.5).
- **1.4, clips, part alpha, the star glasses and the size of the SVG.**
  Each was a cost of flattening the design's paths into the house's
  polygons. Rather than four fixes to it, LS keeps a path as SVG writes it
  and adds a group with a transform, an alpha and a clip, painted by the
  canvas's own `Path2D` and written by `svgOf()` as SVG (C3, LS). The
  canvas then draws each the way the design's files are drawn, with no
  seam, no doubled joint and no flattened curve, and a tile's SVG is about
  the size of the design's file. The coarser tolerance for tiles is moot.
- **3.1, packages ahead of their phase.** S2 changes the scene Demo 1 plays,
  so it now waits for G1, and N2's sounds would join the sprite Demo 1
  downloads, so it waits too (C26); each gate's health pass is handed the list
  of what landed ahead, and its review reads those files beside the code that
  wires them; the house's art is a chunk of its own; and the rules table no
  longer says a stop leaves nothing in flight.

**Not taken:**

- **3.1, a second integration branch for work ahead.** Every landing would
  be rebased onto one of two moving branches, and each gate would merge
  one into the other, for what the list of work ahead and the wider review
  already give. The goldens and the solver's specs adding to CI's time
  from the day they land is what they are there for.
- **3.2, `.github/scripts/check-image.sh` at each gate.** Verify runs it on
  the image of every push to `main` before `promote` moves `live`, so no
  gate can reach players past it. The gate's own look is the one the
  script can't make: the console on the site's pages.
- **3.2, `<fz-build-info>` named in the settings.**
  `<fz-settings-drawer>` already holds it and Report a bug, so U2 names
  only what the game adds.
- **4, a Canvas 2D stage in place of Phaser.** Phaser is the house's
  framework for a game drawn on a canvas, as you confirmed on 2026-12-01,
  and the stage keeps it: its scene's life, its handling of a lost
  context, `SpritePlayer` and `FrameSounds`, and `<fz-phaser-canvas>` are
  the house's, and every part moves on its GPU each frame. What the review
  weighed against it, the flattening of the design's paths, LS now
  avoids in the textures Phaser draws.

**The revision's own review.** A `commit-reviewer` read this revision
against the plan and the tree. It found the front door's numbering open
to a wrong reading (C13 and D3 now say the requests run 1 to 36 through
their sets), the visits on the stage owned by no package (now S3, after
G2), the stage's order written in two places (now K2's `STAGE_LAYERS`),
N2's sounds in Demo 1's sprite (N2 now after G1), and a few stale figures
(C10's LS2, §1's 53 things, §7.2's 16 packages, the size of the design's
SVGs, the kept games of G2 and G3). Each is fixed above.
