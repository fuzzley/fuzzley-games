# Fuzz Snooze

Wake the sleepyheads before they land on your rug. You slide along it and
send up sparks of static, and a spark wakes the first sleepyhead it hits.
Play it at https://fuzzley.games/play/fuzz-snooze/.

Fuzz Snooze is still being built. It is an [Angular](https://angular.dev/)
app on the Fuzzley Games shared libraries (`frontend/lib/`), built with
[Vite](https://vite.dev/) and tested with [Vitest](https://vitest.dev/).
[Phaser](https://phaser.io/) draws its board, through `@fz/phaser`.

## Development

Fuzz Snooze is a Yarn workspace of the Fuzzley Games frontend. Run these from
`frontend/`:

```sh
yarn install                             # install dependencies, once per clone
yarn workspace fuzz-snooze dev           # dev server on http://localhost:9011
yarn workspace fuzz-snooze test          # unit tests
yarn workspace fuzz-snooze build         # production build in dist/
yarn workspace fuzz-snooze check:layout  # the build's layout, in headless Chrome
yarn workspace fuzz-snooze build:sounds  # write the sounds again
```

## License

This project source code is licensed under the [GNU General Public License v3.0 or later](LICENSE).
