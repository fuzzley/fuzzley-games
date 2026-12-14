# Fuzz Dump

These rules are Fuzz Dump's own. Every game's, in
[frontend/games/AGENTS.md](../AGENTS.md), the frontend's, in
[frontend/AGENTS.md](../../AGENTS.md), and the repository's apply too.

- **The golden games are the oracle.** The rules and the players are held
  to what the design's sketch wrote into `src/rules/golden/`: its golden
  games and its players' figures. A golden game or a figure that fails is
  a fault in the game, found as the `fuzz-dump-testing` skill's "When One
  Fails" says, never a file to write again until it passes. The same holds
  for the design's boards in `src/testing/scenes.ts`: what each `says` is
  written by hand from the design's captions, never from what the code
  does. A rule changes only at the owner's word, and its fixtures with it
  as that section says.
- **`PINNED_TIMING`, `PINNED_FEEL`, `PINNED_LIFE_FEEL` and `TOUCH_FEEL` are
  each the game's pinned feel,** which `frontend/games/AGENTS.md` keeps to
  the owner's word.
- **The six things the owner kept out stay out, and nothing that keeps
  them out is eased:** a 20 by 10 field, fuzzballs that no clump brought,
  a mark where a clump will land, a display of the clump to come, a
  fuzzball that changes its look as it comes to rest, and squares filling
  the board at the end. A change that brings one back fails a spec in the
  layer it broke, or a check of the long games: put the change right,
  never the spec, the check or its seeds.
- **The classic falling-block game this one calls to mind is never named,
  nor any game whose name is built on it, and its pieces are clumps,**
  never the genre's word for them: in no file, name, word a player reads,
  doc or commit message. `tools/check-words.mjs` holds the files; check
  your commit messages with
  `yarn workspace fuzz-dump check:words --commits <base>..HEAD` before your
  work lands, and ease nothing it looks for, or where it looks.
- **Before writing or changing a spec, read the `fuzz-dump-testing`
  skill.** It has the three Vitest projects, the helpers that draw a tray
  and play the clock, the golden games, the players' figures and the long
  games, what to do when one fails, the four pinned feels, and the scene's,
  the view's and the shell's helpers.
