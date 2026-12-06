# Liana's House of Loom

These rules are Liana's House of Loom's own. Every game's, in
[frontend/games/AGENTS.md](../AGENTS.md), the frontend's, in
[frontend/AGENTS.md](../../AGENTS.md), and the repository's apply too.

- **Pinned baselines are the oracle.** The rules, art, visits, feel and
  sounds are held to committed pinned baselines in
  `src/rules/visits/golden/`, `src/testing/fixtures/` and
  `tools/sounds/measures.json`. Where code and a baseline disagree, treat
  the code as at fault until shown otherwise. A rule changes only at the
  owner's word; update the affected baselines deliberately in the same
  commit, review their diffs, and name the rule change and moved baselines
  in the commit's body.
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
