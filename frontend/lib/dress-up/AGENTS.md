# @fz/dress-up

These rules hold for `@fz/dress-up`, what a dress-up game's parts share,
laid out in a game's own layers. The frontend's, in
[frontend/AGENTS.md](../../AGENTS.md), and the repository's apply too.

- **Nothing here reads a game's tuning or catalog.** A number a game
  tunes, such as how far a pressed tile dips or how long a card takes to
  rise, comes in as an input or a custom property, never written here
  from the game's feel or its design's sketch, which the library can't
  read; and a spec tries each piece on the made-up cake
  (`src/testing/made_up/cake.ts`), never on a game's catalog.
