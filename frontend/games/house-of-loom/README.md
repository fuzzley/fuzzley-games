# Liana's House of Loom

Dress a fuzzball, decorate its house, and grant every visitor's 3 wishes.
Play it at https://fuzzley.games/play/house-of-loom/. It is still being
built, so it may change.

It is an [Angular](https://angular.dev/) app on the Fuzzley Games shared
libraries (`frontend/lib/`). [Phaser](https://phaser.io/) draws its stage,
through `@fz/phaser`. It is built with [Vite](https://vite.dev/) and tested
with [Vitest](https://vitest.dev/). Its rules, look and sound are designed
in `docs/archive/fuzz-dress-up/`.

## Development

Liana's House of Loom is a Yarn workspace of the Fuzzley Games frontend. Run
these from `frontend/`:

```sh
yarn install                        # install dependencies, once per clone
yarn workspace house-of-loom dev    # dev server on http://localhost:9009
yarn workspace house-of-loom test   # unit tests
yarn workspace house-of-loom build  # production build in dist/
yarn workspace house-of-loom build:sounds  # write the sounds again
```

## License

This project source code is licensed under the [GNU General Public License v3.0 or later](LICENSE).
