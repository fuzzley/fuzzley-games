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

## License

This project source code is licensed under the [GNU General Public License v3.0 or later](LICENSE).
