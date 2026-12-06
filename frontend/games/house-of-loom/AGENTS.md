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
- **A failed golden judgment or report row is a bug, never a file to rewrite
  silently.** `src/rules/visits/golden/judged.json` and
  `src/rules/visits/golden/report_tables.json` are the pinned judgment and
  visit-report baselines. Neither is edited to mask a failing rule: find the
  fault in the game first, as the `house-of-loom-testing` skill's "When One
  Fails" says.
- **No bound is raised to let the port pass.** The sounds' leeway on the
  pinned measures in `tools/build-sounds.spec.ts` stays as it is: a sound
  past it is tuned again.
- **Before adding or changing a thing worn, a room thing, a request, a
  guest or a kind of wish, read the `house-of-loom-content` skill.**
- **Before writing or changing a spec, read the `house-of-loom-testing`
  skill.** It has the three Vitest projects, the helpers that write a
  look, a room and a tap short, what the goldens, the report and the
  moments' specs hold, and the mutation pass a change to the rules or the
  view ends with.
