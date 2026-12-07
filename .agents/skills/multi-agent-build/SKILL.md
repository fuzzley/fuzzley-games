---
name: multi-agent-build
description: How a plan is built here by several agents at once: packages of three to fifteen commits, each one area's work, four workers at a time in their own worktrees, each landed on an integration branch by a rebase, a check and a fast-forward. Triggers on: multi-agent build, parallel build, orchestrator, integration branch, work package, worker agent, worktree.
---

# A build by several agents

> An orchestrator builds a plan through worker agents and lands their work
> on one integration branch.

## 1. Before it starts

- **Measure it,** where the `measure` plugin is installed:
  `/measure start <name> --trying <what is on trial>`, and `/measure stop`
  once the last package lands. The start prints the share of the week
  used. A commit takes 0.2 to 0.3% of a week, so 60 commits need 12 to 18%
  free. With less, run fewer workers or wait.
- **Look for `build-worker` and `commit-reviewer`** among the agent types
  offered. Where `commit-reviewer` is missing, ask once and write the
  answer into every brief, as step 2 of `commit-review-process` has it.
  Where `build-worker` is missing, say so once, with the way out that step
  gives, and start `general-purpose` agents in its place.
- **Read the plan's order before following it.** A package that waits on
  another takes something from it, which section 8 has the plan name. Where
  packages stand in single file with no such reason given, ask the user
  whether they can run side by side before building them one at a time.
- **Cut the integration branch** from `origin/main`, in its own worktree
  under `.claude/worktrees/`, installed as section 2 says. Only the
  orchestrator moves it.

## 2. Packages, and how many at once

- **A package is one area's work, in three to fifteen commits.** Fold one
  of one or two into its neighbour. Where later work edits what earlier
  work wrote, or two parts must edit one file, they are one package, not a
  chain of small ones: every worker reads for about nine minutes before
  its first edit, and reviews find no more to fix late in a long run than
  early. Otherwise each part owns its files and only adds to what it
  shares, and the parts are packages of their own, built side by side once
  anything new they share has landed. Only a package that would pass
  fifteen commits is split into a chain.
- **Each is a fresh `build-worker` agent,** in the background, its
  description opening `[worker pkg=<id>]`, or `[helper]` for one that
  builds nothing, for the plugin. None is kept for a second package: the
  next's brief holds the last's report.
- **Four run at once.** Five only when five are ready and none waits on
  another.
- **Each has its own worktree and branch,** cut from the integration tip
  and installed before its agent starts: `yarn install --immutable` from
  `frontend/`, then `node .agents/link-claude-skills.mjs`.

## 3. The brief

A brief carries its package's part of the plan:

```text
Build package <id> of <the build>, in the worktree <path>, on the branch
<branch>, cut from <the integration branch>. Work as section 4 of the
`multi-agent-build` skill says.

The package, from the plan:
<its section, quoted whole, with each decision and contract it cites>

Before it: <the report of each package it follows, in a few lines>

Rules first: <the `AGENTS.md` nearest each folder the package edits>
Read first: <file>:<lines>, <what is there>; …
Skills: <the few it needs, by name>
Rules that bear:
From <a file>: <its sentences that state a rule for what the package
touches, quoted>

You own <files>. You may add to <files>, and only add.
Your port is <n>.
Reviews: <a `commit-reviewer` is offered, or what to do without one>.
```

- **"Rules first" names the `AGENTS.md` nearest each folder the package
  edits,** in it or above it: a workspace's own, `frontend/games/AGENTS.md`
  for a game that has none yet, `frontend/AGENTS.md` for `frontend/tools/`.
  The harness gives a worker a folder's rules, and those of every layer
  above it, only once its own Read, Edit or Write reaches a file there, and
  never for what it reads through the shell. Left to its first edit, a
  worker has read and planned without them.
- **Quote rules as a review's brief does,** but none from those files or
  the layers above them.

## 4. How a worker works

- **Its first calls, made together, read the brief's "Rules first" files
  with the Read tool.**
- **It reads what else the brief names in one command, or in parallel
  calls,** and whatever else it already knows it needs the same way. It
  doesn't read the plan, another package's work, or an `AGENTS.md` or a
  skill that neither its brief nor a rule it was given names.
- **It works only in its worktree.** It never pushes, never touches `main`,
  the integration branch or another package's branch, and never uses
  `git stash`, whose stack every worktree shares.
- **It changes the files it owns freely, and only adds to another's:** an
  entry, a field, a function of its own, a line of docs. It renames, moves
  and restyles nothing there.
- **It builds in small commits, each whole:** its code, its specs, its
  docs. It adds to an `AGENTS.md` only a rule or a major caveat, as
  `.agents/AGENTS.md` says under Agent Configuration, and to a skill only
  what a later agent can't see in the code.
- **Each commit is checked, as section 5 says, and reviewed** as
  `commit-review-process` says, each reviewer's description opening
  `[review pkg=<id>]`.
- **It lets no more than four minutes pass between its requests,** except
  while a review is all it waits on, for the reason step 1 of
  `commit-review-process` gives a subagent. A call that may run longer
  takes a `timeout` of 240000, or goes to the background
  (`run_in_background`) with its output in a file, and the worker looks in
  on it as that step shows for a check. It doesn't end its turn to wait on
  a check or a script.
- **It formats the files it changed, by name:**
  `node_modules/.bin/prettier --write <paths>` from `frontend/`, never
  `yarn prettier`, which rewrites the repository.
- **A package that changes what a player sees looks at it** before its
  last commit: the game on its own port
  (`yarn dev --port <n> --strictPort` from the game's folder), through
  `frontend/lib/dev/src/browser/chrome.ts`'s headless Chrome, from a script it
  doesn't commit, never a Chrome MCP server, which sessions share. It
  stops the server, and says in its report what it saw.
- **Where the plan leaves a point unsettled,** it takes the choice the
  plan's spirit gives, and says so in its report.
- **It ends, once every review is in and answered,** with the squash of
  `commit-review-process` step 5, then its report: what each commit made
  and how its review was answered, what it added to whose files, what it
  chose, what it measured and what it left, in 300 words. It writes no log.

## 5. The checks

- **`yarn verify:changed --base <the integration branch>`** is a commit's
  whole check, from `frontend/` in the worktree, after the last edit, with
  nothing there edited while it runs. Add `--coverage` at a package's last
  commit that touches code a floor holds.
- **Nothing else that takes the machine.** `yarn verify`, `yarn verify:full`
  and the whole `yarn test` join no queue, so one beside a queued run can
  run the machine out of memory. A worker runs single spec files as it
  goes.
- **The queue.** A run that reaches a workspace waits for those that
  started before it in the repository's worktrees, and says how many. A worker looks in on one that
  outlasts its four minutes, as section 4 has it. Whoever runs one that is
  still going after twenty minutes stops it (`TaskStop`, with the id the
  call's result gave), and reports how many runs it waited for.
- **Mutants** run only where the plan asks, from the one script it gives,
  inside that script's time limit.

## 6. Landing a package

The orchestrator, when a package reports:

1. **Reads the report,** and checks that
   `git log --oneline <the integration branch>..<branch>` shows no `amend!`,
   and that its report says how the review of each commit in that log was
   answered, or names it as still running or not reviewed. A package handed
   back with a review still running goes back to its worker, sent a message
   that resumes it in its own run (`SendMessage`), to wait for it, answer it
   and squash.
2. **Notes the branch's tip, rebases it onto the integration tip** in the
   package's worktree, and settles what collides.
   `git range-diff <the integration branch> <the old tip> HEAD` shows what
   that changed. It has each commit changed beyond a list or a paragraph
   reviewed again, answers in an `amend!` and squashes, as
   `commit-review-process` says, before step 3.
3. **Runs the check** there, with `--base`, in the background.
4. **Fast-forwards** the integration branch
   (`git merge --ff-only <branch>` in its worktree), removes the package's
   worktree and branch, and starts what waited.

- **A check that fails, or a collision it can't settle,** goes to a fresh
  worker in the package's worktree, its brief holding what failed.
- **After every few landings, and when `origin/main` moves,** it notes the
  tip, rebases the integration branch onto `origin/main`, treats what
  `git range-diff origin/main <the old tip> HEAD` shows as step 2 does, and
  runs `yarn verify:changed` there with no `--base`. What fails there it
  settles itself, or gives to a fresh worker as a package. A package cut
  from the old tip then lands by
  `git rebase --onto <the integration branch> <the old tip>`.
- **History stays linear:** no merge commits, and no squash but an
  `amend!`'s.
- **Merging into `main`** follows `merge-to-main`, once the user asks.

## 7. The orchestrator's own calls

- **It never waits in the foreground,** on an agent or a check.
- **A hung agent is its to catch.** A worker that waits on a review has
  ended its turn, so it can't see its reviewer hang. Where the build is
  measured, the plugin's watchdog wakes the orchestrator with a line that
  opens `measure watchdog:` and names the agent, and
  `/measure watch <name>` shows each one's state. A reviewer's worker is
  sent a message (`SendMessage`) to look at its reviews, as step 3 of
  `commit-review-process` has it. A worker or a helper is stopped
  (`TaskStop`), and a fresh one takes up its worktree, its brief holding
  where the last one stood. Where the build isn't measured, the
  orchestrator starts one timer as it ends a turn with workers out
  (`sleep 2700` in the background, its `timeout` 2760000, inside its own
  cache's hour), stops it when a report wakes it first, and where it runs
  out sends that message to each worker whose branch has gained no commit
  since.
- **It makes no connector call the build can do without.** An MCP tool's
  call takes no time limit from the agent, and one that hangs holds the
  build until a person looks.
- **It keeps one log,** `.claude/build-log.md` in the integration worktree,
  which git ignores: a line for each package started and landed, each
  collision and how it was settled, each decision, and each tip before a
  rebase. The plan's "As built" takes its figures
  from the commits' bodies, not from this log.

## 8. What a plan still holds

What is that build's alone: its packages, their order, what waits on what
and why, who owns and who may add to which files, the ports, its budgets,
practices and risks, a script for mutants, and its finish.

- **Each wait names what it is for:** the contract, the file or the
  decision the later package takes from the earlier one. Packages that
  section 2 builds side by side wait only on the early package that
  lands what they share, such as the shell, the routes or a service's
  interface.
