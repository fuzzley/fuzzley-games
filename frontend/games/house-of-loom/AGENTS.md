# Liana's House of Loom

These rules are Liana's House of Loom's own. Every game's, in
[frontend/games/AGENTS.md](../AGENTS.md), the frontend's, in
[frontend/AGENTS.md](../../AGENTS.md), and the repository's apply too.

- **The design is the oracle.** The rules, the art, the visits, the feel
  and the sounds are a port of the design's sketch, art, requests and
  sound in `docs/archive/fuzz-dress-up/`, and where the game and the design
  differ, the port is at fault until shown otherwise. A rule changes only
  at the owner's word, and a rule so changed, or a fault shown in the
  design, is changed there in the same commit as in the game, the
  design's scripts run again for what they write, and named in the
  commit's body.
- **A failed golden judgment or report row is the port's bug, never a file
  to write again.** `src/rules/visits/golden/judged.json` and
  `docs/archive/fuzz-dress-up/sketch/results.md` are the sketch's own answers.
  Neither is edited by hand, nor the sketch changed to match the game so
  that its scripts write them again: find the fault in the port, as the
  `house-of-loom-testing` skill's "When One Fails" says.
- **No bound is raised to let the port pass.** The art's parity bound
  (`BOUND` in `tools/art-parity.mjs`) may be lowered, never raised, and
  the sounds' leeway on the design's measures in
  `tools/build-sounds.spec.ts` stays as it is: a drawing or a sound past
  either is ported again.
- **Before adding or changing a thing worn, a room thing, a request, a
  guest or a kind of wish, read the `house-of-loom-content` skill.** Run
  `yarn art:parity` on each drawing such a change adds or changes: beside
  the specs of its marks, parity alone checks its pixels, and no check
  runs it.
- **Before writing or changing a spec, read the `house-of-loom-testing`
  skill.** It has the three Vitest projects, the helpers that write a
  look, a room and a tap short, what the goldens, the report and the
  moments' specs hold, and the mutation pass a change to the rules or the
  view ends with.
