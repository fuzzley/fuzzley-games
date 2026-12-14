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

## License

This project source code is licensed under the [GNU General Public License v3.0 or later](LICENSE).
