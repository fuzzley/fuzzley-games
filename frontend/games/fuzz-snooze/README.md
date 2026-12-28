# Fuzz Snooze

Send up sparks to wake the sleepyheads before they land on your rug. Slide
along it to build static, and when your static is full, press Jolt to wake a
whole group of one kind above you. Play it at
https://fuzzley.games/play/fuzz-snooze/.

It is an [Angular](https://angular.dev/) app on the Fuzzley Games shared
libraries (`frontend/lib/`), built with [Vite](https://vite.dev/) and tested
with [Vitest](https://vitest.dev/). [Phaser](https://phaser.io/) draws its
board, through `@fz/phaser`.

## Development

Fuzz Snooze is a Yarn workspace of the Fuzzley Games frontend. Run these from
`frontend/`:

```sh
yarn install                                    # install dependencies, once per clone
yarn workspace fuzz-snooze dev                  # dev server on http://localhost:9011
yarn workspace fuzz-snooze test                 # unit tests
yarn workspace fuzz-snooze build                # production build in dist/
yarn workspace fuzz-snooze check:layout         # the build's layout, in headless Chrome
yarn workspace fuzz-snooze capture:screenshots  # the site's images, from yarn dev
yarn workspace fuzz-snooze build:sounds         # write the sounds again
```

`src/rules/golden/` holds 6 whole games, recorded from a sketch of the rules:
one by each of 3 bots at each speed. The unit tests play each again and compare
every event, so a change to the rules that alters one of them fails a test.
They are recorded again only when a rule or a number changes at the owner's
word, as `src/testing/replay.ts` says.

## Pieces a library may take later

These are Fuzz Snooze's own for now, and each has a library that could hold
it. The first are pieces only it needs yet, each of which may move there once
a second app wants it, as `frontend/AGENTS.md` says. The second are small, and
other games write them alike already.

- **Pieces only Fuzz Snooze needs yet:**
  - a sine and a whole power that come out alike in every engine, for rules
    whose games are played again (`sineOf()` and `powerOf()`,
    `src/rules/exact.ts`), for `@fz/core/math`;
  - a face with one eye open, made of two of the house's (`PEEK`,
    `src/view/art/eyes.ts`), for `@fz/style/fuzzball`;
  - a sound written down as its tones and its hisses (`blended()`,
    `tools/sounds/voices.mjs`), for `@fz/dev/synth`.
- **Smaller pieces other games write alike:**
  - the corners of a zigzag of static between two places (`addZigzag()`,
    `src/view/effects/bolts.ts`), which Asteroid Breaker cuts too
    (`zigzag()`, `src/view/art/fx/arc_lines.ts`), for `@fz/phaser/shapes`,
    beside `bandAlong()`, its numbers and its chance handed in;
  - the meter on a button, Jolt's (`src/app/controls/jolt.component.scss`)
    and Fuzz Dump's Shake's, for `@fz/style`;
  - `breaking()`, the names of the frames that break a rule, which six games'
    art specs hold, for `@fz/phaser/testing/pure`, beside `drawsWithin()`;
  - `key()`, a key pressed as a spec has it
    (`src/view/input/testing/presses.ts`), for `@fz/core/testing`.

## License

This project source code is licensed under the [GNU General Public License v3.0 or later](LICENSE).
