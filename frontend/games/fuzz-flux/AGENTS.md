# Fuzz Flux

These rules are Fuzz Flux's own. Every game's, in
[frontend/games/AGENTS.md](../AGENTS.md), the frontend's, in
[frontend/AGENTS.md](../../AGENTS.md), and the repository's apply too.

- **The committed pinned fixtures are the oracle.** The rules are held to
  pinned golden games (`src/rules/golden/`), golden digest samples
  (`src/testing/golden_samples.ts`), hand-written move fixtures
  (`src/testing/move_fixtures.ts`), and certificates
  (`src/rules/levels/certificates/`). A failed golden game, certificate, or
  floor is a fault to find in the rules, as the `fuzz-flux-testing` skill's
  "When One Fails" says, never one to pass by regenerating fixtures to match
  broken code. A rule changes only at the owner's word, with affected
  fixtures updated deliberately in the same commit and explained in its body.
- **A move played by hand that fails is a rules bug.** Its record in
  `MOVE_FIXTURES` or `ENCORE_FIXTURE` is a pinned expected outcome, never
  rewritten blindly from what `play()` or `encore()` makes, or its spec
  holds the rules to themselves. (Timeline and pool fixtures in
  `SKETCH_MOVES` follow the same hand-verified rule.)
- **No level is eased past its floor.** What each level asks of the casual
  player (`CLEARS_ASKED` in `src/testing/report_api.ts`, pinned in
  `src/testing/report_api.spec.ts`) and the 4-point floor leeway
  (`src/rules/levels/every_floor/casual.spec.ts`) are fixed: neither is
  lowered or widened to let a level pass. A level is redrawn only for a
  failed check or at the owner's word, as the `fuzz-flux-content` skill's
  "Redrawing a Level" says.
- **Before writing or changing a spec, read the `fuzz-flux-testing`
  skill.** It has the three Vitest projects and what runs in each, the
  boards drawn as pictures and the pinned move fixtures, what the golden
  games, the certificates and the floors hold, and the feel's, the
  timeline's, the scene's and the shell's helpers.
- **Before redrawing a level, adding a set, or bringing in an element,
  read the `fuzz-flux-content` skill.** It has the files each edits in the
  game, the order they land in, and the scripts and checks that hold each.
