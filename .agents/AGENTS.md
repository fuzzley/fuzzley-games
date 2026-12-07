# Fuzzley Games

The Fuzzley Games site (https://fuzzley.games) and the games it serves. All
client code is under `frontend/`, a Yarn workspace root: the site, the games
and the libraries they share. `docs/operations.md` says how it is built,
served, deployed and configured.

## Checking and Shipping

- **Run every `yarn` command from `frontend/`,** with Yarn 4, never NPM.
- **Check with `yarn verify:changed` while working.** It lints, type-checks,
  tests and builds only the workspaces a branch's changes reach.
  `yarn verify` does so for every workspace, and `yarn verify:full` is what
  CI runs, with each workspace's coverage held to its floor.
- **A commit follows the `commit-review-process` skill, a merge into `main`
  the `merge-to-main` skill, and a plan built by several agents at once the
  `multi-agent-build` skill.**
- **A commit that lands has a subject of the form
  `type(scope): a lower-case sentence`,** such as
  `fix(snake): keep the head on the board when it turns at a wall`. Its
  message carries no attribution line: no `Co-Authored-By`, no "Generated
  with".
- **A push to `main` deploys, so push there only when the user asks for the
  merge.** When `.github/workflows/verify.yml` passes, its `promote` job
  moves `live` to that commit, and Cloud Run builds from `live`. Never push
  to `live` yourself, except to roll back. The `github-actions-ci-cd` skill
  covers the workflow.
- **`docs/archive/` holds plans as they were built.** They describe the
  code as it was, so check a path against the tree before following one.
  Once a plan is archived there, nothing live under `frontend/` or
  `.agents/` imports, reads, runs or cites it as authority; `yarn lint`
  fails on any `docs/archive` path there.
- **A raster picture kept with a plan under `docs/` is WebP,** lossless
  only where it must be exact, since every version stays in history for
  good. A "before" picture of what a game's committed `preview.webp` or
  `thumb.webp` shows copies it rather than taking a new capture.

## Content Security Policy

nginx sends the site's own pages, not the games under `/play/`, a Content
Security Policy from `nginx/content-security-policy.conf`.

- **A new origin goes into the policy in the same change.** Anything the
  site starts loading from another origin (a script, stylesheet, font,
  image, API call, iframe or embed) is added there with it. Otherwise
  browsers block it in production, and only there: `yarn start` and
  `yarn preview` send no policy, so it works locally.
- **No inline scripts.** The policy doesn't allow them. Don't add a
  `<script>` with a body to `index.html`, or an `on…=` attribute anywhere.
- **Check it in the image.** Build and serve the image as
  `docs/operations.md` shows, open the page, and look for "Refused to load"
  in the console. `.github/scripts/check-image.sh` checks the policy is
  there, not that what the page loads fits it.

## Agent Configuration

- **An `AGENTS.md` holds instructions, and nothing else:** specific
  strategies that keep the code's quality and health; instructions for the
  development and CI process, to speed development and keep that quality;
  and the rare major caveat. It does not list files, describe features or
  how the code works, tell history, or repeat a doc comment, a skill, a
  check or another `AGENTS.md`: what a change built or taught goes in doc
  comments, its commit's message or a doc under `docs/`. An `AGENTS.md`
  file with no rule of its own is removed.
- **Add to one only what an agent would get wrong without it.** A line
  belongs when it tells an agent what to do or never do, or warns of a
  major caveat, and when it bears on changes still to come, not only on the
  one that adds it. Where a lint rule, a type or a spec can hold the rule,
  write that instead. Good grounds are a rule the owner gives, a mistake a
  review caught that the code gave no warning of, and a caveat that cost
  real work to find.
- **An `AGENTS.md` keeps to its budget,** which `yarn lint` holds: 20,000
  bytes for this file and `frontend/AGENTS.md`, 12,000 for
  `frontend/games/AGENTS.md`, and 8,000 for any other. A file near its
  budget gains a line only as it loses one. Only the owner raises a budget.
- **A rule is written once, in the highest layer it holds for:** this file
  for the whole repository, `frontend/AGENTS.md` for every workspace,
  `frontend/games/AGENTS.md` for every game, and a workspace's own in its
  folder.
- **A rule goes in this file, not the root's `AGENTS.md` or `CLAUDE.md`.**
  The root's `AGENTS.md` says only which of these files and skills to
  read, and when, and its `CLAUDE.md` imports it and this file. Every other
  `AGENTS.md` has a `CLAUDE.md` beside it that imports it (`@AGENTS.md`),
  since Claude Code reads no `AGENTS.md`. `yarn lint` holds every
  `CLAUDE.md` to its imports.
- **How to do one kind of task is a skill, where it earns one.** A skill
  sets out a development process used here, or says how a library, a tool,
  a framework or a platform is used, where that applies widely or can't
  easily be found in its documentation, a readme or its interface. One that
  adds too little to those is deleted, and a rule it held goes into the
  `AGENTS.md` of its layer.
- **A skill every workspace can use is `.agents/skills/<name>/SKILL.md`.**
  One about a single workspace is in that workspace's own
  `.agents/skills/`, and its name starts with the workspace's
  (`brick-breaker-testing`). Name a skill in the `AGENTS.md` of the layer
  its task belongs to: agents come to a skill by a name they were given far
  more often than by its description.
- **A skill's description is 400 characters at most,** which `yarn lint`
  holds. It says the task, then `Triggers on:` and the words that call for
  it.
- **Run `node .agents/link-claude-skills.mjs` after adding, deleting or
  moving a skill or an agent definition, or a fresh clone.** Claude Code finds the
  skills, and the agent types in `.agents/agents/`, only through the links
  it makes in the gitignored `.claude/` folders, and a dangling link drops
  a skill without a word. A session started in a folder above the clone is
  offered the agent types only once `--also-in <folder>` has linked them
  there.
- **A skill, an agent definition and an `AGENTS.md` describe code that
  exists.** They are read as authoritative, so an agent follows an invented
  path into a compile error rather than looking. A design for something not
  yet built belongs in a doc under `docs/`. A change that renames or
  removes what one of them names, or changes what it does, mends each
  mention in the same change, which
  `git grep -n <name> -- '*AGENTS.md' '*.agents/*'` finds.
  `node .agents/check-skill-references.mjs`, part of `yarn lint`, fails a
  relative link that does not resolve, and a backticked path, `@fz/…` entry
  or `name()` that no longer exists. It can't tell a name that moved, that
  a comment still mentions or that now does something else, so the search
  is still the author's.
- **`.agents/agents/commit-reviewer.md` changes in the same commit as a
  rule it condenses,** which `yarn lint` holds it to.
- **Don't hand-edit a vendored skill, or copy one in.** `angular-developer`
  is hash-locked in `skills-lock.json`. Phaser's own skills are read where
  its package ships them, as `phaser-core` says.

## Coding Best Practices

- **Dependency Injection:** Avoid hardcoded dependencies. Prefer taking dependencies in the constructor or function parameters.
- **TypeScript Style:** Follow Google's TypeScript style guide (https://google.github.io/styleguide/tsguide.html).
- **No `as any`.** Use generics, or `unknown` plus a type guard. `instance as unknown as Target` is a last resort worth a comment explaining why.
- **Explicit return types** on exported functions and public methods.
- **An optional property is left out, not set to `undefined`.** `@fz/dev`'s
  presets check `exactOptionalPropertyTypes`, so a record that may lack a
  key leaves it out (`...(x === undefined ? {} : { x })`); a field always
  written, but maybe empty, is `x: T | undefined`; and only an option a
  caller hands on, given or not, is typed `x?: T | undefined`.
- **`readonly` collections** for data that is not meant to change, such as the game catalog.
- **A union of ids is derived from its list** (`as const satisfies`), so the two can't disagree.

## Writing Documentation

These rules cover every doc comment: classes, interfaces, functions, HTML, CSS, workflows and scripts.

- **Open with one sentence.** The first paragraph is a single sentence that briefly says what the thing does or what it is for.
- **Classes and interfaces:** Write the sentence as if "This class", "This interface", or "An instance of this class" came before it, e.g. `Remembers the palette the player chose.`, not `This class remembers…` or `A class that remembers…`.
- **Functions and methods:** Write in the third person, always starting with a verb phrase, as if "This function" came before it, e.g. `Returns the game a slug names.` or `Applies a palette to the page.`
- **Further paragraphs are rare.** Add additional paragraphs only when it stops a caller from misusing the code, or when it answers a "why" that a reader is very likely to ask and cannot answer from the name or the code itself. Don't use one to restate the implementation, list alternatives you rejected, or tell the history of the code.
- **`@param` and `@returns` only when they add something.** In TypeScript, leave them out when they only repeat the name and type or when they are already described sufficiently in the description.
- **A `.mjs` script writes down every type in JSDoc,** having nowhere else to put one: an `@param {Type} name` for every parameter and an `@returns {Type}` for every value returned, which `yarn lint` requires, described only when the description adds something. A shape used more than once is a `@typedef`, which another script takes with `@import`.
- **Inline comments follow the same rules:** Only write implementation comments for what the code cannot say for itself (e.g. disambiguate a "why" that a user is very likely to ask after reading the code).
- **A comment is true to the code under it.** A change rereads the comments on what it touches, and mends one that says what the code no longer does.

```ts
// Too much
/**
 * Subscribes a listener to a specific event.
 *
 * Subscriptions are managed using a registry that maps event names to arrays of
 * listener functions. This allows for efficient registration and unregistration
 * of listeners without the need for manual cleanup.
 *
 * @param event The name of the event to listen for.
 * @param listener The callback function to invoke when the event is emitted.
 * @returns Unsubscribes the listener. Handing back a disposer means a caller
 *   that subscribes an inline closure can still let go of it, without having
 *   to keep a reference around to pass to {@link off}.
 */

// Enough
/** Subscribes a listener to an event and returns a function that unsubscribes it. */
```

## Writing for Players

These rules cover every word a player or visitor reads or hears: labels,
help, messages, announcements, blurbs and page descriptions.

- **Load the `player-text` skill first,** even for one label inside a larger
  change. It has a shape, a word budget and examples for each kind of text.
- **Talk to the player.** Write "If the ball gets past your paddle, you lose
  a life", not "A ball that falls past the paddle costs a life".
- **Use the word on the button, and the ordinary word.** Resume, Cancel,
  Close, Settings. Name a key: P, Space, Esc.
- **One idea in a sentence.** Digits for numbers. American spelling.
  Sentence case for labels.
- **Keep to the budget.** A button is 1 to 3 words. The line under a setting
  is one or two short sentences. A catalog line is about 12 words, never over 20.
- **Say less.** Leave out what the player will see for themselves.

## Writing Unit Tests

These rules hold for every workspace's specs. Before writing one in an
Angular workspace, read the `angular-testing` skill. An app's own
`AGENTS.md` names its testing skill, where it has one.

- **Test Coverage:** Cover new and changed code with specs.
- **Each spec can fail.** Ask of each new one what broken code it would catch. Where the answer isn't plain, break that code, watch the spec fail and put the code back: a spec that still passes holds nothing.
- **Arrange, Act, Assert:** Structure each test case cleanly: arrange block, act block, assert block. Avoid multiple AAA cycles per test case; create focused test cases instead.
- **Simple Test Logic:** Avoid complex conditional logic in unit tests. Keep tests readable and explicit.
- **Test Helpers:** Abstract verbose setup into helper functions, ensuring test intent remains clear.
- **Test via Public API:** Avoid accessing private fields or methods (and avoid using `as any` or bracket property accessors to bypass visibility).
- **Verifying State > Verifying Interaction:** Prefer asserting resulting state over checking call counts/interactions, reserving interaction mocks only for when state cannot be inspected directly.
- **Real Objects > Mocks:** Use real object instances instead of mocks whenever feasible.
- **No code bends to its specs.** Where a spec can't run something, change the harness or the fake. Never give the code a branch for it.
