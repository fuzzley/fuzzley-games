# Fuzz Dump

Fit falling clumps of fuzzballs into rows, and shake the pile flat. When the
rows you clear fill the static meter, press Shake, and every fuzzball tumbles
down into the holes. Play it at https://fuzzley.games/play/fuzz-dump/.

Fuzz Dump is still being built. It is an [Angular](https://angular.dev/) app
on the Fuzzley Games shared libraries (`frontend/lib/`), built with
[Vite](https://vite.dev/) and tested with [Vitest](https://vitest.dev/).
[Phaser](https://phaser.io/) draws its board, through `@fz/phaser`.

## Development

Fuzz Dump is a Yarn workspace of the Fuzzley Games frontend. Run these from
`frontend/`:

```sh
yarn install                                  # install dependencies, once per clone
yarn workspace fuzz-dump dev                  # dev server on http://localhost:9010
yarn workspace fuzz-dump test                 # unit tests
yarn workspace fuzz-dump build                # production build in dist/
yarn workspace fuzz-dump check:layout         # the build's layout, in headless Chrome
yarn workspace fuzz-dump capture:screenshots  # the site's images, from yarn dev
yarn workspace fuzz-dump build:sounds         # write the sounds again
yarn workspace fuzz-dump check:words          # look for the words the game keeps out
```

The game is never named after the classic falling-block game it calls to
mind, and its pieces are clumps. `check:words` searches the workspace, the
rest of `frontend/`, `.agents/` and `.github/` for what of that name they
must not hold, and with `--commits fuzz-dump..HEAD`, each commit message
too. The unit tests run it over the files.

## Pieces a library may take later

These are Fuzz Dump's own for now. The first are pieces only it needs
yet, each of which may move into a library once a second app wants it, as
`frontend/AGENTS.md` says. The second are small, and each would sit beside
a piece a library holds already, or one another app writes alike.

- **Pieces only Fuzz Dump needs yet:**
  - the clumps (`src/rules/clumps/`) and the crowd they come from
    (`src/rules/crowd/`);
  - groups cut loose that fall after a clear, and the shake
    (`src/rules/tray/falls.ts`, `src/rules/game/shake.ts`): no other game
    drops a group cut loose, and Fuzz Flux's settling refills from lanes
    and rolls;
  - the clock's machine (`src/rules/play/`), and a held key repeated on
    the game's own clock (`src/rules/play/held.ts`);
  - the gesture reader (`src/view/input/`);
  - the count back into play at Resume (`src/app/play/countdown.ts`);
  - the relaxed best, kept apart from the best (`src/app/stats/`);
  - the line under the board (`lineOf()`, `src/rules/run/describe.ts`);
  - Waiting (`src/app/waiting/`), and the Pocket and Shake buttons
    (`src/app/controls/`);
  - the static's bolt (`src/view/art/static.ts`,
    `src/scene/painters/static_painter.ts`);
  - the landing tell, the fuzzballs a clump will land on looking up at it
    (`src/rules/tray/landing.ts`, `src/view/life/`).
- **Smaller pieces:**
  - the bodies, fur drawn and then a disc over it
    (`src/view/art/bodies.ts`), as Fuzz Flux's are
    (`frontend/games/fuzz-flux/src/view/art/piece/bodies.ts`), and the
    sparks' bright core, the static mixed toward the text in a light
    palette and white in a dark one (`sparkCore`,
    `src/view/colors/art_palette.ts`), for `@fz/phaser/fuzzball`;
  - the tremolo of the sounds' voices (`tools/sounds/voices.mjs`), for
    `@fz/dev/synth`;
  - the ladder of notes a key's sounds climb (`KEY_CENTS`,
    `src/view/sounds/plays.ts`), for `@fz/core/note_ladder`, beside the
    chain's;
  - points placed by an angle and a distance from a middle, in the rail's
    round top (`src/view/art/tray.ts`) and the tufts' flight
    (`src/view/timeline/parts.ts`), as `@fz/phaser/fuzzball`'s `polar()`
    places them, which would sit in `@fz/phaser/shapes`;
  - the menu's New game item (`src/app/bar/bar.component.ts`), which
    Asteroid Breaker, Brick Fuzz Pop and Rickashay write alike, for
    `@fz/game-ui/bar_overflow`;
  - `countOr()` (`src/app/stats/records.service.ts`), a count read from
    storage or a fallback, for `@fz/core/json`, beside `booleanOr()`;
  - `onOrOff()` (`src/app/bug_report/fuzz_dump_bug_reports.ts`), a setting
    as a bug report lists it, which most games' bug reports write alike,
    for `@fz/game-ui/bug_report`;
  - the space kept under How to play's tables (`margin-bottom`, in
    `src/app/help/help.component.scss`), which most games' How to play
    keep alike, for `@fz/style`'s `help-controls`;
  - the check that a card lies in the room around the board
    (`tools/check-layout.mjs`), for `@fz/dev/layout`;
  - the cue cursor and the loudest gain kept beside `FrameSounds`
    (`src/scene/board_sounds.ts`), for `@fz/core/frame_sounds`;
  - the question before a reported game is loaded (`LOAD_QUESTION`,
    `src/app/play/game.service.ts`), which most games and `@fz/brick-wall`
    ask in the same words, for `@fz/game-ui/run_lifecycle`, beside its
    question before a new game;
  - the font family a canvas takes from the page, and a `Text` written
    again once the page has loaded the face (`familyOf()` and
    `whenFaceLoads()`, `src/scene/painters/score_line_painter.ts`), which
    Brick Breaker's streak painter writes alike, for `@fz/phaser/scene`;
  - `numberOf()`, a color's channels as one number, which only
    `src/view/colors/contrast.spec.ts` uses, for `@fz/style/testing`,
    beside `paint()`.

## The three timelines

Fuzz Flux's timeline, Liana's House of Loom's moments and Fuzz Dump's
timeline share their bones: tracks of numbers keyed over time on
`@fz/core/keyframes`, faces, effects held to a limit, sound cues, a version
for Less motion, and a sample at each frame's time, so a frame is a time.
Each keeps its own shape of a moment, its channels and its effects, so none
is lifted: a shared timeline would reshape two finished games' views for a
third's sake. A plan that lifts one starts from them side by side:

|                 | Fuzz Flux                                     | Liana's House of Loom                           | Fuzz Dump                                                                                   |
| --------------- | --------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Where           | `frontend/games/fuzz-flux/src/view/timeline/` | `frontend/games/house-of-loom/src/view/moment/` | `src/view/timeline/`                                                                        |
| Built from      | a move's record, by `timelineOf()`            | a tap's change, by `momentOf()`                 | a rest's or a shake's record and its beats, by `timelineOf()`, or an end, `endTimelineOf()` |
| A track for     | each piece and loose sprite, in squares       | each part of the stage, in the design's units   | each fuzzball it moves, by its id, in squares                                               |
| Effects held to | `POOLS`                                       | `POOLS`                                         | the most tufts at once, `PINNED_FEEL`'s `mostTufts`                                         |
| Less motion     | each event's own version, as it is built      | each moment's own version, `lessMomentOf()`     | one feel with Less motion, `feelFor()`, every moment built in it                            |

## License

This project source code is licensed under the [GNU General Public License v3.0 or later](LICENSE).
