# Fuzz Flux

These rules are Fuzz Flux's own. Every game's, in
[frontend/games/AGENTS.md](../AGENTS.md), the frontend's, in
[frontend/AGENTS.md](../../AGENTS.md), and the repository's apply too.

- **The committed pinned fixtures are the oracle.** The rules are held to
  pinned golden games (`src/rules/golden/`), golden digest samples
  (`src/testing/fixtures/golden_samples.json`), hand-written move fixtures
  (`src/testing/fixtures/move_fixtures/`), and certificates
  (`src/rules/levels/certificates/`). A failed golden game, certificate, or
  floor is a fault to find in the rules, as the `fuzz-flux-testing` skill's
  "When One Fails" says, never one to pass by regenerating fixtures to match
  broken code. A rule changes only at the owner's word, with affected
  fixtures updated deliberately in the same commit and explained in its body.
- **`PINNED_FEEL` (`src/view/timeline/config/feel.spec.ts`) and the sounds'
  measures in `tools/sounds/measures.mjs` change only at the owner's word,**
  like a sound's leeway. A number of the feel that fails its pin is put
  back, and neither file is edited to pass a check.
- **A move played by hand that fails is a rules bug.** Its record in
  `MOVE_FIXTURES` or `ENCORE_FIXTURE` is a pinned expected outcome, never
  rewritten blindly from what `play()` or `encore()` makes, or its spec
  holds the rules to themselves. (Timeline and pool fixtures in
  `TIMELINE_MOVES` follow the same hand-verified rule.)
- **Before writing or changing a spec, read the `fuzz-flux-testing`
  skill.** It has the three Vitest projects and what runs in each, the
  boards drawn as pictures and the pinned move fixtures, what the golden
  games, the certificates and the floors hold, and the feel's, the
  timeline's, the scene's and the shell's helpers.
- **Before redrawing a level, adding a set, or bringing in an element,
  read the `fuzz-flux-content` skill.** A level is redrawn only for a
  failed check or at the owner's word; the skill has the files each edits
  in the game, the order they land in, and the scripts and checks that
  hold each.
