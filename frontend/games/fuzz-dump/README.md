# Fuzz Dump

Fit falling clumps of fuzzballs into rows, and shake the pile flat. Play it
at https://fuzzley.games/play/fuzz-dump/.

Fuzz Dump is still being built. It is an [Angular](https://angular.dev/) app
on the Fuzzley Games shared libraries (`frontend/lib/`), built with
[Vite](https://vite.dev/) and tested with [Vitest](https://vitest.dev/).
[Phaser](https://phaser.io/) draws its board, through `@fz/phaser`.

## Development

Fuzz Dump is a Yarn workspace of the Fuzzley Games frontend. Run these from
`frontend/`:

```sh
yarn install                    # install dependencies, once per clone
yarn workspace fuzz-dump dev    # dev server on http://localhost:9010
yarn workspace fuzz-dump test   # unit tests
yarn workspace fuzz-dump build  # production build in dist/
```

## License

This project source code is licensed under the [GNU General Public License v3.0 or later](LICENSE).
