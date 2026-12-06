# Agent efficiency: the plan

Written on 2026-11-21, after [the audit](report.md) and its re-run. The audit recommends seven changes to how a multi-agent build runs here, and none of the first six is built. This plan builds them in seven stages, each small enough to check on its own, and measures each with the `measure` plugin the audit ends with.

The stage that prunes the `AGENTS.md` files comes last. It is the largest and the least mechanical: a review, with you, of every `AGENTS.md` file, every skill and every plugin, to decide what is cut and what rules govern adding to them from here on.

## In short

| Stage | What                                              | The audit's | Touches                                  |
| ----- | ------------------------------------------------- | ----------- | ---------------------------------------- |
| 1     | One `yarn verify:changed` a commit, in turn       | 5           | `commit-review-process`, `@fz/dev`       |
| 2     | Reviews in the background                         | 1           | The two process skills, the plugin       |
| 3     | A `commit-reviewer` agent type, and its effort    | 2, 6        | `.agents/`, the replay set               |
| 4     | A skill for how a build runs                      | 3 to 7      | a new skill                              |
| 5     | A build's state, to check by hand                 | 7           | the plugin, outside the repository       |
| 6     | The first measured build: bug reports, Nov 22     | all         | that feature's plan                      |
| 7     | The standing docs, skills and plugins: the review | 3           | every `AGENTS.md`, every skill, settings |

- **Stages 1 to 5 change no game code.** They edit three skills, the scripts under `.agents/`, one agent definition and the plugin. Each is a branch of one to four commits, reviewed by `commit-review-process` and merged when you ask.
- **Stage 6 was the test,** and it ran on Nov 22: the bug-reports build, measured against the Brick Breaker uplift. A worker's commit cost under half and took half the minutes, and a review cost a fifth. Three figures did not move. [Stage 6](#stage-6-the-first-measured-build) has what the build showed and what it cannot.
- **Stage 7 was to run after that build,** so the build would give a before-figure for what the pruning buys. On Nov 21 you skipped stage 6 for now, so stage 7 began first and takes its before-figure from the Brick Breaker uplift. Its cut of the `AGENTS.md` files is made, 560.5 KB to 38.3 KB, by your rule that one holds instructions alone, and the lint now holds each file to a budget. The skills followed, by your rule for what earns one: 48 became 18, and their bodies went from 817 KB to 237. With the rules those skills left behind and two changes since, the `AGENTS.md` files hold 42.5 KB. The build of Nov 22 ran with both in place.

The figures to beat, from the Brick Breaker uplift, which is the plugin's baseline run, and what the bug-reports build measured on Nov 22:

| Per commit, or per review            | Baseline | Hoped for (est.) | Measured   | Stage |
| ------------------------------------ | -------- | ---------------- | ---------- | ----- |
| Cost a commit, all told              | $11.30   | about $9         | $5.37      | all   |
| A worker's elapsed minutes a commit  | 26.5     | about 21         | 13.3       | 1, 2  |
| A worker's context rewrites a commit | 0.70     | under 0.3        | 0.09       | 1, 2  |
| Check commands a commit              | 13.8     | 4 or fewer       | 7.6        | 1     |
| A review's cost                      | $2.47    | about $1.50      | $0.53      | 1, 3  |
| A review's minutes                   | 6.1      | under 5          | 2.0        | 1     |
| Requests that carry one tool call    | 92%      | under 80%        | 93%        | 3, 4  |
| A worker's context at its first edit | 265k     | under 200k       | 204k       | 4, 7  |
| A subagent's first request           | 53k      | about 40k        | 67k and 7k | 7     |
| Every `AGENTS.md` together           | 557 KB   | under 300 KB     | 42.5 KB    | 7     |

One build is one data point. A figure that moves by a tenth on one build has not moved. And stage 6 turns stages 1 to 5 on together, so the last column says which stage should move a figure, not which one a single build can prove did.

The measured column is the build's [scorecard](data/bug-reports-and-aimed-serve/scorecard.md), read as [stage 6](#stage-6-the-first-measured-build) sets out. Four rows need a word here. The cost a commit is the build's $338 over the 63 commits it landed; the scorecard prints $3.80, over 89 that count a work log's 26, and reads the baseline at $10.99 by its own count of that build's commits. The first request is a worker's 67k beside a `commit-reviewer`'s 7k. The baseline's 92% and 53k are the audit's seven efforts together: the Brick Breaker uplift alone, which the scorecard and the stages below compare with, gives 94% and 52k. The `AGENTS.md` row's 557 KB is the files on Nov 21, before the cut; the uplift itself ran with 411 to 453 KB of them, by the report. [`landed.txt`](data/bug-reports-and-aimed-serve/landed.txt) counts them at the build's start and end.

## Decisions

Settled with you on Nov 21:

1. **A change is committed before its review.** Stage 2 has the author commit, start the review in the background, and fold the fixes in afterwards as `amend!` commits, the kind of `fixup!` that also rewrites the message, squashed before the package lands. So "reviewed before it is committed" becomes "reviewed and answered before it lands".
2. **Linking outside the repository is an option, off by default.** Run plainly, the link script links only inside the repository, for everyone. A probe showed that an agent definition in the repository's `.claude/agents/` is offered only to a session started inside the repository, and every build so far started one folder above it, in `~/Projects/personal`. So whoever starts sessions from another folder runs the script with a flag that names that folder (stage 3c). Nobody else's machine gets a link outside the clone.
3. **One skill for how a build runs,** `multi-agent-build`, in place of the sections on running in parallel and on checks that each plan has copied forward.
4. **No notification from outside the orchestrator.** You will look in on a build by hand now and then. So stage 5 makes that look quick and plain, and sends nothing anywhere.
5. **The reviewer runs at `high` effort.** On the first comparison ([stage 3a](#stage-3-a-commit-reviewer-agent-type-and-its-effort)) it found all 20 planted defects that `xhigh` found, at about half the cost and time. The set could not have shown a small loss, and that risk is taken with eyes open: stage 6 watches what the finishing audit and CI catch.
6. **The test build was the bug-reports build,** on Nov 22. Stage 6 is not work of its own; it is the first feature built the new way, measured. You started that build yourself with `/measure` on, and named it afterwards as the one to count.
7. **The budgets and the rules** wait for stage 7, which settles them with you file by file.

## How each stage is done

- **A branch off `main`** for each stage, named for it (`agent-efficiency-1-checks`).
- **`yarn verify:changed`** before each commit. A change to Markdown alone reaches no workspace, so it runs the root's checks: lint, which holds the skills' and `AGENTS.md` references, Prettier and the root's typecheck.
- **A review of each commit** by `commit-review-process`, as it stands at that stage.
- **Merged when you ask,** by `merge-to-main`.
- **This plan gains a "Where it stands" line** under each stage as it is built, and an "As built" section at the end, as the other plans have.

## Stage 1. One check a commit, each in its turn

The audit's recommendation 5. The smallest change, and it stands alone.

**What is so now.** `commit-review-process` step 1 lists each touched workspace's `lint`, `typecheck` and `test`, and then the root's `yarn lint`. A Brick Breaker worker ran 13.8 check commands a commit and spent 8.4 minutes in them. `yarn verify:changed` has since landed. It runs the root's checks beside each changed workspace's, sized to the cores and the free memory, in 38 to 41 s for one game changed. It compares a branch with `origin/main` unless told otherwise, so in the middle of a build, where a worker's branch already carries the packages before it and often a change to a shared library, it would check every workspace. The player-text rewrite used it and ran 3.7 check commands a commit, then lost the time to one lock shared by ten worktrees: 3.66 hours of waiting.

**Steps:**

1. **Time four at once, light and heavy.** Make four worktrees. In the light case each changes one file of a different game. In the heavy case each also changes a file under `frontend/lib/`, which reaches every workspace. Run `yarn verify:changed` in all four together, then in each alone, for both cases. Record each run's seconds and peak memory (`/usr/bin/time -v`). The machine has 24 cores and 23 GB. This costs no model usage.
2. **Decide the lock from that.** If four together finish within about a half more than one alone and nothing is killed for memory, a build uses no lock. If memory runs short in the heavy case, a lock that lets two through: two lock files, and a run takes whichever is free. A run that passes five minutes is a context rewrite again, so the heavy case decides.
3. **Rewrite step 1 of `commit-review-process`:** once `yarn verify:changed` passes, from `frontend/`, stage the change. No other check, and no run of the root's lint on its own. In a build the command takes `--base <the integration branch>`, so it checks what this package changed and not everything the build has landed.
4. **Change the brief's third sentence to match:** "The author has run `yarn verify:changed`, and it passes."
5. **Have the skill start its reviewer at `high` effort** (decision 5), by the Agent tool's `effort`. Until now a reviewer took the session's effort, which was `xhigh` in the seven builds.
6. **Leave `merge-to-main` alone.** Merging still takes `yarn verify:full`.

**What it does not cover.** A coverage floor at a package's last commit is still `yarn verify:changed --coverage`. Mutants are stage 4's.

**Measure.** Check commands and check minutes a commit, and the context rewrites that follow a check, on the stage 6 build's scorecard.

**Done when** the skill names one command, and step 1's timings are written here.

**Where it stands (Nov 21).** Built, on the branch `agent-efficiency-1-checks`. The timings ruled out running without a lock, and a lock for two as well, so `yarn verify:changed` now queues itself, one run at a time.

- **The timings.** Four worktrees on the 24 cores and 23 GB, about 20.5 GB of it free as each set began. The light change was a comment in one game's `src/main.ts`, a different game in each. It reaches that game alone, but builds every game and the site, since the site's build takes them all. The heavy change added a comment in `lib/core/src/math.ts`, which reaches every workspace. The memory column is the least the whole machine had free while the set ran, sampled twice a second, in place of each run's own peak.

  | At once | Change | Each took            | Passed     | Least free     |
  | ------- | ------ | -------------------- | ---------- | -------------- |
  | 1       | Light  | 38 to 92 s           | 4 of 4     | 3.4 to 9.1 GB  |
  | 2       | Light  | 38 to 105 s          | 6 of 6     | 2.8 to 8.2 GB  |
  | 4       | Light  | 75 to 139 s          | 4 of 8     | 1.1 GB         |
  | 1       | Heavy  | 152 and 195 s        | 2 of 2     | 8.6 and 9.1 GB |
  | 2       | Heavy  | Stopped at 28 s      | None ended | 1.9 GB         |
  | 4       | Heavy  | Unfinished at 13 min | None ended | 0, it ran out  |

- **What went wrong at four.** Each run sizes itself to every core and all the free memory as it starts, so four that start together claim the machine four times. In the light case the same two runs failed both times, on time limits and not on the code: a Brick Breaker spec passed its 5 s, and Asteroid Breaker's layout check waited out its 10 s for the canvas. The load reached 77 on the 24 cores. In the heavy case the load passed 240, the machine ran out of memory, and the session that started the runs went down with them.
- **Two at once.** Two light runs both passed, and the pair ended sooner than in turn: 105 s against 151 s for Brick Breaker's with Asteroid Breaker's. Two heavy runs had the machine under 2 GB free in 28 s, where a guard added after the outage stopped them. A run doesn't know what the one beside it will claim, so two at once is safe only when both are light.
- **The decision: a queue of one, inside the command.** `yarn verify:changed` joins a queue before its tasks and runs once every run that started before it has ended, in any worktree of the repository. It says how many it waits for, then how long it waited, and reads the free memory only once its turn comes. No brief carries a lock and no worker can leave one out. A run marks its place every 5 s, and a place a minute unmarked is passed over, so a run that was killed holds the queue for a minute at most. A look that finds the clock has jumped, as it does when the machine wakes, passes over nothing. `@fz/dev`'s `src/queue.ts` holds it, with its specs.
- **What a turn costs.** A worker at the baseline lands a commit every 26 minutes, and its one check takes one to three, so most runs find the queue empty. The worst case is four heavy runs joining together: the last waits about nine minutes, and its call passes the ten minutes a shell command may take. The skill's step 1 gives the command ten minutes. Stage 4's skill says what a worker does past that.
- **The skill.** Step 1 names the one command, `--base` for a branch that holds more than the change, and the ten minutes. The brief's third sentence says the author ran it. The reviewer starts at `high` effort.
- **Measured on Nov 22,** on [the stage 6 build](#stage-6-the-first-measured-build). A worker ran 7.6 check commands a commit, where the baseline's ran 13.8, and spent 5.0 minutes a commit in them against 8.4. Of the build's six context rewrites, two followed a check or script of over five minutes. The 7.6 are the workers' own 524 commands over their 69 commits. The scorecard's table of checks counts every agent's, some 900 runs: 173 of `verify`, of which the line under the table counts `yarn verify:changed` 172 times, a workspace's tests 304 and Prettier 233.
- **The queue cost more than "most runs find the queue empty" foresaw.** About 77 of the 172 runs waited their turn, 1.4 hours together and a minute of the five a commit, with 134 seconds at the 90th percentile and 261 at most. These are estimates. A run that waited prints `Waited <n> s for its turn.` before its tasks, and every one of the 172 calls kept only the end of its output, sent it to a file or ran on in the background. So the plugin works a wait out from the times of the calls that overlapped. [`queue-waits.txt`](data/bug-reports-and-aimed-serve/queue-waits.txt) checks that against the 65 calls whose kept output still showed the run's own table of tasks: their length less the table's span comes to 0.80 hours at most, since that also counts any other step of the command, and the working-out gives the same calls 0.73. The two differ on which calls waited five seconds or more: 45 by the first, 36 by the second.
- **What joins no queue.** `yarn verify` and `yarn verify:full`. Each runs its steps one after another, and merging runs one at a time already.
- **Timed again on Dec 6: the queue of one stays, and a run that reaches no workspace no longer waits in it.** The builds since had kept waiting, 2.2 to 3.2 hours each over the last four. The machine is the same 24 cores, with about 19 GB free when idle. Each figure is one run on `main` at 2b9c6d8e8, the first row's with the change that gave a run of the root's scripts its queue on top of it, the machine sampled every two seconds, while another session's build ran its own checks in the queue between them.

  | Run                                         | Took          | Cores busy, of 24 | Least free |
  | ------------------------------------------- | ------------- | ----------------- | ---------- |
  | Every workspace, alone                      | 337 s         | 19.0              | 3.3 GB     |
  | Asteroid Breaker alone                      | 83 s          | 14.0              | 8.5 GB     |
  | Fuzz Flux alone                             | 75 s          | 10.5              | 9.7 GB     |
  | Those two at once, each on half the budget  | 120 and 118 s | 16.0              | 8.1 GB     |
  | Asteroid Breaker alone, on half the budget  | 110 s         | 10.3              | 12.2 GB    |
  | The root's scripts alone, beside a full run | 7 to 11 s     | Not told          | Not told   |
  - **A run that reaches every workspace fills the machine by itself.** It had 20 cores or more busy for over half its length, the load up to 39, two Chromes going and four suites, five while the libraries' ran in its first 23 s, and it left 3.3 GB at its lowest, where it means to hold 3 back. Another build's full runs, sampled the same way, left 3.6 and 6.0 GB. Nothing is left for a second run, larger suites or a third Chrome.
  - **Two light runs fit only on half the machine each,** and gain nothing by it. As a run is sized now, one game's takes about 10 GB at its peak, so two would want 20 of the 19, with nothing held back. Sized to 12 cores, half the spare memory and one Chrome each, both passed, and the pair ended in 120 s where in turn it takes 158. But a result came no sooner on average: after 119 s, where in turn the first comes after 83 and the second after 158. And a run can't be resized once it has started, so every light run would be planned on half the machine whether or not a second came: Asteroid Breaker's then took 110 s alone, where it takes 83.
  - **A run of the root's scripts alone takes almost nothing:** 1.3 GB if its three scripts peak together, each measured alone, and 20 seconds of one core in all. Of the 345 runs whose first line the session logs still hold, 81 reached no workspace, 121 one, 35 two or three, and 108 four or more. So such a run now waits in a queue of its own, `rootQueueFolder()`'s, one at a time among the runs like it, beside whatever run holds the machine. It plans from the memory free less the same 3 GB, so beside a full run at its lowest it starts its scripts one at a time. Three such runs beside another build's full run each passed, in 7 to 11 s where one alone takes 5.
  - **Left as they are:** the 3 GB held back, two Chromes at once, and suites sized as if four ran at once. The full run above came to the first two, and ran four suites or five throughout.
  - **How it was measured.** [`queue-lanes.mjs`](scripts/queue-lanes.mjs) runs the tasks of a reach it is told under a budget it is told, with a guard that stops them at 2 GB free. It is a tidied copy of the scratch script that took the figures, which ordered each checkout's tasks by the main checkout's times, as its `--times` does. The pair ran in two checkouts with the queue held for them. [`queue-lanes-sample.sh`](scripts/queue-lanes-sample.sh) is the sampler: cores busy is the mean of its rows over a run's span, and least free the lowest. The root's scripts' memory is each one's process group's, summed by `Pss` ten times a second.

## Stage 2. Reviews in the background

The audit's recommendation 1. With the reviewer at `high` (decision 5) the gain is a worker's minutes, 3 to 4 a commit and up to 12% of its busy time. It is no longer the 5% of spend the audit gave: that was the rewrites below, and they go with the shorter review.

**What is so now.** The author stages a change, starts the reviewer and waits. Workers were blocked 30 agent-hours across the seven efforts. A review took 6 to 7 minutes and a subagent's cache lasts 5, so the worker then wrote its whole context again: 194 times, $247. At `high` no review in the replay passed five minutes, and in the player-text rewrite 2 of 19 rewrites followed a review. A worker there still stood blocked for 3.2 minutes a commit.

**The design.** A staged diff cannot hold still while its author works on, so the change is committed first:

1. **The author commits the change** once `yarn verify:changed` passes, with its message in final form.
2. **It starts the reviewer in the background** (`run_in_background`) on that commit. The reviewer reads `git show <sha>`, and a file as it was at that commit with `git show <sha>:<path>`.
3. **It goes on to the next change,** keeping it small until the report is in.
4. **When the report arrives, it answers every finding** in an `amend!` commit, which carries the fix and the commit's new message, its answers in the body. `git commit --fixup=amend:<sha>` would make one, but it opens an editor and refuses `-m`. So an agent writes it by hand: a message whose first line is `amend! <the commit's subject>` and whose rest is the whole new message, handed to `git commit -F -` with the fix's files named, or with `--allow-empty --only` where there is an answer and nothing to fix.
5. **Before it reports its package done,** it runs `git rebase --autosquash --keep-base <the branch it left>` on its own branch, in its own worktree, with `GIT_EDITOR=true`, then checks that the tree came out as it went in (`git diff` against the tip from before prints nothing). Only where it differs does `yarn verify:changed` run again. `--keep-base` squashes without also moving the branch. So the orchestrator lands whole, reviewed commits and no `amend!`. The recipe was tried on Nov 21 in a scratch repository, on git 2.47.

**The rules that keep it safe:**

- **At most two changes wait on a report at once.** With two out, the author waits.
- **A fix that reshapes a change** still earns a second review, as now.
- **A squash that conflicts** is settled by the author. One that changes the tree, by a conflict or without one, is checked again and the difference reviewed.
- **One change on its own,** such as a doc fix in a session with nothing else to do, keeps the present flow: stage, review, answer, commit.

**Steps:**

1. Rewrite steps 2 and 3 of `commit-review-process` to this, with the present flow kept as the short case. Its description, its opening line and step 1's heading say "before it is committed" and "staged", and change with them.
2. Change the brief's first lines: "Review the commit `<sha>`…", and "the author is working on in the same checkout, so read a file with `git show <sha>:<path>`".
3. Try it by hand in one session: two small real changes, the second begun while the first is in review. Check that the squashed history is what a foreground review would have left.
4. In the plugin, count the `amend!` commits a run's logs show being made. After the squash git no longer shows them, and they are this stage's measure of what a review changed.

**Measure.** A worker's elapsed minutes and context rewrites a commit. Not the minutes blocked on a reviewer, which fall to nothing by definition. For quality: `amend!` commits that carry a fix, for each report, against the 68% of reviews after which a Brick Breaker worker changed source.

**What it risks.** A worker building on a change its reviewer then faults. The limit of two and the small next change bound it.

**Done when** the skill is rewritten, the trial in step 3 is written up here, and the plugin counts `amend!` commits.

**Where it stands (Nov 21).** Built, on the branch `agent-efficiency-2-reviews`. The skill is rewritten. `merge-to-main` changed with it, which the steps above did not foresee: it now lands no `amend!` commit and pushes with no review out, since the specs it has written for coverage are committed and reviewed on the way. The plugin counts `amend!` commits and the waits in stage 1's queue.

- **The trial.** The stage's own two changes went through the new flow in one session: the skill's rewrite, then `merge-to-main`'s change, written once the first's review had started and committed 27 seconds after the first. All three reviews ran in the background at `high`, and the plugin's counting was written while the first two did. This write-up then went the same way: one review of 2.8 minutes, and six findings answered in an `amend!` commit.

  | Review of           | Took    | Findings | Answered in              |
  | ------------------- | ------- | -------- | ------------------------ |
  | The skill's rewrite | 3.4 min | 8        | An `amend!` with a fix   |
  | `merge-to-main`     | 1.7 min | 3        | An `amend!` with a fix   |
  | The first's fix     | 3.5 min | 5        | A second `amend!`, a fix |

- **The history it left.** Five commits before the trial's squash, three of them `amend!`. Two after it, each with its answers in its body and none `amend!`. The tree after the squash is the tree before it. That is what a review in the foreground would have left.
- **What the trial changed in the design.** The first review's findings rewrote the skill's steps 3 to 5:
  - **A report is answered between changes,** with the change in hand committed first. Otherwise the check and the `amend!` take what is half built.
  - **A fix is committed by its files' names,** and answers alone with `--only`, so nothing else that is staged goes into the reviewed commit.
  - **The `amend!` line comes from a command,** `git log -1 --format='amend! %s' <sha>`. A mistyped subject is left unfolded, and a cut one folds into the wrong commit.
  - **What a fix changes in a later commit goes in that commit's own `amend!`.** Folded into the first, it would come before the commit it mends. A scratch repository showed the conflict that follows.
  - **The squash is checked by a diff, not by a second run of the check.** A squash only folds, so the tree should come out as it went in. `yarn verify:changed` runs again only where it didn't. That saves a package one check of one to three minutes.
- **What it did not show.** Both changes were Markdown, in one session whose author was not a worker with its own worktree. The second change touched another file and built on nothing in the first, so the risk above, of building on a commit its reviewer then faults, was not met. No squash conflicted in the trial itself. The last review of a package is still waited on, since the squash needs every report in: here that was 3.5 minutes.
- **The plugin.** It counts an `amend!` commit from the `amend!` line in the command's message or in what git printed, as a fix-up and not as a commit, and counts apart those that carry a fix. It totals them across a run's authors and by arm, not worker by worker. Two past runs came out as before, but for the new figures. It also adds up `Waited <n> s for its turn.`, stage 1's measure.
- **Measured on Nov 22,** on [the stage 6 build](#stage-6-the-first-measured-build). A worker's elapsed minutes a commit were 13.3 against the baseline's 26.5, none of them blocked on a review where 3.8 were. Its rewrites a commit were 0.09 against 0.70: six in the build, two of them as a worker waited on a background task or subagent. Of the 72 reviews, 71 ran in the background. Workers answered theirs in 58 `amend!` commits, 55 with a fix. The audit's script counts another way, by what a worker changed between a review's report and its next commit: source after 51% of this build's 59 reviews of code in the background, where the baseline had 81% of its 31 in the background and 68% of the 40 a worker waited on. The 51% is lower than 55 fixes would give. The script's window closes at the worker's next commit, so it may miss an answer made after that, and may count an edit for the next change as one.
- **What the stage risked is not measured:** the figures do not show whether a worker built on a commit its reviewer then faulted. What did go wrong, by the build's work log, is that two workers handed their packages back with their last review still out. At your word the skill now has an author wait for that review like any other, with a half-hour timer on each review in the background. A third worker did the same after that, and was sent back to wait.

## Stage 3. A `commit-reviewer` agent type, and its effort

The audit's recommendation 2, with recommendation 6 for reviewers: 7 to 9% of spend.

**What is so now.** A review is a `general-purpose` agent told to "read first" a list of `AGENTS.md` files and skills. It starts at 53,000 tokens, reads 78,000 more over 43 calls one at a time, and a fifth of what it reads is `AGENTS.md` files. When it opens a file with the Read tool the harness loads that folder's whole `AGENTS.md` as well, so 265 of 604 reviewers held one twice.

**3a. The effort comparison, on the present review.** It needed nothing built, and its first run is in: the replay set's 20 staged changes through the present brief at `xhigh` and at `high`, one review a case.

| A review                            |  `xhigh` |   `high` |
| ----------------------------------- | -------: | -------: |
| Planted defects found               | 20 of 20 | 20 of 20 |
| Findings beyond the planted, in all |       56 |       48 |
| Cost (median)                       |    $1.25 |    $0.66 |
| Minutes (median)                    |      3.9 |      1.8 |
| Tool calls (median)                 |       26 |       12 |
| Reviews over five minutes           |  5 of 20 |  0 of 20 |

- **What it shows.** `high` lost nothing on these defects, cost half, and never outlasted the cache. The whole table is in [the report](report.md).
- **What it cannot show.** Both arms found all 20, the hardest five among them, so the set has no room to show a loss. The same goes for 3d: an agent type that scored 20 of 20 here would have proved little.
- **What differs** is the findings nobody planted: 56 against 48, six and four of them of behaviour, two the same in both. None was checked against the code.

**Decided on this:** the reviewer runs at `high` (decision 5), from stage 1 on. What the set still owes is a fair test of the agent type in 3d, and for that it needs a few defects of the one kind that type could miss:

1. **Plant five more defects that break a rule only a workspace's `AGENTS.md` states.** The new reviewer no longer reads that file whole, so these are where it would fall short.
2. **Run the present review at `high` over them,** for the figure 3d is set beside.

**3b. The agent definition.**

1. **Write `.agents/agents/commit-reviewer.md`.** Its frontmatter gives it the shell as its only tool, Opus, and `high` effort. Its body, in two to three thousand tokens, holds:
   - what a review is for, the four heads every review has now, and the report's form and its 900 words. The fifth head, a player's words, comes in the brief of a change that touches them;
   - the repository-wide rules for code, doc comments and specs, condensed from `.agents/AGENTS.md`;
   - how to read: the diff and the files it touches in one command, independent reads together, never one file a call;
   - what it must not do: run checks, change, stage or commit anything.
2. **Shrink the brief in `commit-review-process`** to what only the author knows: the path and the commit, the project and the change in two or three sentences, and the workspace's rules that bear on this change, quoted, in 300 words or fewer. The clause on a player's words goes into the brief only where a change touches them.
3. **Measure what it starts with** before going further. Run the definition once through the replay harness (`agent_file` copies it into a case's checkout) and read its first request from the log: the tokens it starts at, whether the skill list is still in it, whether `effort` in the frontmatter took, and whether any `AGENTS.md` was loaded for it. These four are guesses until then.

**3c. Loading it.** `.claude/` is not tracked, so the definition is linked in as the skills are.

1. **`link-claude-skills.mjs` links `.agents/agents/*.md` into the repository's `.claude/agents/`,** and prunes a link whose definition is gone, as it does for skills. That is all it does when run plainly: no link leaves the repository.
2. **An option links them into one more folder** (decision 2): `node .agents/link-claude-skills.mjs --also-in <folder>` adds the same links to `<folder>/.claude/agents/`, for a session started there.
   - It is a flag on the one script, run by hand by whoever wants it. No `package.json` entry and no install step runs it, so it is never on for everyone.
   - The folder is not written down in the repository. It is one machine's choice, like `.claude/` itself.
   - It links agent definitions only. Skills need no link there: a session started above the repository already finds its skills once it works on a file inside.
   - In that folder it touches only links that lead back into this repository, and leaves whatever else is there. `--also-in <folder> --remove` takes them out again.
3. **`check-skill-references.mjs` checks a definition's links and backticked paths,** and warns outside CI about a definition with no link inside the repository. It knows nothing of the option's folder.
4. **`.agents/AGENTS.md` gains one bullet** under Agent Configuration: where definitions live, that the link script loads them, and the option for a session started elsewhere.
5. **`commit-review-process` launches `commit-reviewer`.** Where that type is not offered, it says why and what to do: start the session inside the repository, or run the link script with `--also-in` and the folder the session starts in, and start again. It does not fall back in silence, or a build would run the old review unnoticed.

**3d. The side-by-side.** One new arm, `agent-high`, over the 20 cases and 3a's five more, beside the present review at `high`.

- **The quoted rules.** A replay case has no author to quote the workspace's rules. A helper that has not seen the planted defects writes each case's quote by one recipe: the bullets and paragraphs of the workspace's `AGENTS.md` that name a path the change touches, up to the brief's 300 words. So a quote cannot point at a defect. (As built, the helper was shown the change, and this no longer holds: see "Where it stands".) A heading will not do as the unit: the largest file's "Layout" section alone runs to 1,350 lines.
- **Adopt the agent type if** it finds as many of the first 20 planted defects as the present review, give or take one, misses none of 3a's five that the present review finds, each of those run twice, and a review costs a quarter less or better. Where it misses more, look at which: a missed defect of practice or docs most likely means a rule the rubric lacks, or one the author's quote should have carried. Mend that and run the arm again.
- **A cheaper model** is one more arm, `agent-sonnet`, if you want it tried while the set is warm. The audit set it aside until after this stage.

**What it costs.** The first two arms cost $41 at list prices, 2% of a week: $27 at `xhigh` and $14 at `high`. What is left, one new arm, five more cases on two arms and a second run where it is close, is 1 to 2% more.

**Measure.** The replay report for quality. On the stage 6 build: a review's cost, minutes, requests and peak context.

**What it risks.** A reviewer that no longer reads a workspace's whole `AGENTS.md` misses a rule nobody quoted. The side-by-side is the guard, and so is the rubric's upkeep: from this stage on, a change to the rules for code, doc comments or specs in `.agents/AGENTS.md` changes the rubric in the same commit.

**Done when** the definition, the scripts and the skill are merged, and the arms' report is in this file.

**Where it stands (Nov 21).** Built, on the branch `agent-efficiency-3-reviewer`, and the agent type meets the rule in 3d, counting a review's own cost. The set now has 25 cases. The new reviewer ran over all of them beside the present review at `high`, the five new cases twice each.

| A review                              | Present, `high` | `commit-reviewer` |
| ------------------------------------- | --------------: | ----------------: |
| The first 20 planted defects found    |        20 of 20 |          20 of 20 |
| The new cases' 6 defects, in two runs |        11 of 12 |          12 of 12 |
| Cost (median)                         |           $0.65 |             $0.31 |
| Minutes (median)                      |             1.7 |               1.2 |
| Tool calls (median)                   |              12 |                 8 |
| Context at the start (median)         |          31,300 |             7,500 |
| Context at its peak (median)          |          70,100 |            35,500 |
| Reviews over five minutes             |         0 of 30 |           0 of 30 |

- **The rule in 3d.** It found all of the first 20, missed none of the new cases' defects in either run, and a review costs half, where the rule asked for a quarter less. So `commit-review-process` starts a `commit-reviewer`. The cost is the review's own. With what the helper took to write a quote added, $0.23, the two come to $0.54 against $0.65, a sixth less. What a quote costs an author, who already holds the files, is not known.
- **What it starts with (3b.3).** 7,500 tokens, against 31,300 in a replay and 53,000 in a build. Its first request holds the definition as its system prompt, the shell and the tool that hands its report back, and the harness's snapshot of git's status. It holds no skill list, no `CLAUDE.md` and no `AGENTS.md`. The frontmatter's Opus and `high` both took. The MCP servers' own instructions, about 750 tokens, arrive after its first call.
- **How it read.** With no Read tool, nothing loaded a folder's `AGENTS.md` for it. It made 8 calls a review where the present review makes 12. Of its 30 reviews, 14 searched the `AGENTS.md` files and skills for a rule's words, and 12 printed a slice of one by line numbers. Seven read a skill whole: `player-text` six times, as the brief of a change to a player's words asks, and the CI skill once, unasked.
- **The five new cases** break rules that four `AGENTS.md` files state: an icon's color in `@fz/ui`, a containing block inside the bar in `@fz/game-ui`, a copied `@fz/core` helper and an unversioned stored entry in the games' shared file, and a stored entry's version raised in Asteroid Breaker's. The present review missed the containing block in one run of two. The relay changed one brief of the 30, by three words added at its end.
- **The quoted rules were written another way than 3d says.** The skill now asks for the sentences that state a rule for the kind of thing a change touches, which a recipe by paths can't pick. So a helper model, Sonnet, wrote each case's quote from the skill's own instruction. It was shown the staged change and the files an author would draw on, and told nothing of the defects. The harness kept only sentences found in a file word for word. A quote came to 145 words at the median and 206 at most, and cost $0.23 to write at the median, which the table leaves out.
- **What it did not show.**
  - **What a rule nobody quoted costs.** The helper left one case's rule out, a sentence of some 200 words on sharing `@fz/core`'s helpers. The reviewer found that defect anyway, from its own "a helper lives once" and a search for the helper, so that case tested no rule the definition lacks. The other four did, and each reached the reviewer quoted. The risk stands as written above.
  - **A quote chosen without the fault in view.** The helper read each change with its planted lines in it, and in all four of those cases it quoted the very sentence the defect breaks. It was not told a defect was there, and neither is an author who has just written one. But it read the rule files whole and fresh for each change, which an author deep in a build may not.
  - **More than a sample or two.** A new case was reviewed twice and an old one once. A replay review is lighter than a build's, so carry the ratio over, not the dollars.
- **What the reviews changed in the design.** Two reviews of the stage's commits made 21 findings, all taken but a spec for the link script, asked for twice:
  - **The definition reads three kinds of change,** a commit, a staged change and the difference between two commits, each by its own commands through `git -C <path>`, with a sha and a path written out, since a reviewer's shell may be zsh and start outside the repository.
  - **In the `--also-in` folder the script touches only links that lead into this repository's `.agents/agents/`.** A link of the same name to another clone stays, with a warning. A folder whose `.claude/agents` is the repository's own is refused.
  - **Where the type isn't offered, the author asks once,** and goes on with a `general-purpose` agent held to the shell only where told to. A session that starts workers asks before it starts them, and a worker with no answer hands its commits back as not reviewed.
  - **The quote is sentences, not bullets,** from a list of sources the skill names, and a rule the 300 words leave out is named for the reviewer to search for.
- **Left.** The link script has no spec: no test runner reaches `.agents/`, and its cases were tried by hand in a scratch folder. Its Windows path, where a file link needs Developer Mode, was read and not run. The `agent-sonnet` arm was not run.
- **What it cost.** $24 at list prices for this stage's runs: $6 for the quotes, $10 for the new reviewer's 30 reviews, $6 for the present review's 10, and $2 for the relays and the judge. With the first two arms that is $65, 3.3% of a week.
- **Measured on Nov 22,** on [the stage 6 build](#stage-6-the-first-measured-build), where every review was a `commit-reviewer`. A review cost $0.53 at the median against the baseline's $2.47 and took 2.0 minutes against 6.1, with one of the 72 past five. It made 10 requests against 41 and 11 tool calls against 44, started at 7k of context and peaked at 52k against 182k. Reviews were 12% of the build's cost, where they were 28%. The harness loaded an `AGENTS.md` for none of them, and 44% read from one by a command. Each report held a finding, four at the median.
- **What the quote adds to its author's cost** was not measured apart. A review's brief ran to 2,400 characters at the median.

## Stage 4. A skill for how a build runs

The audit's recommendations 4 and 6, the briefs and the commit-body answers of 3, and the parts of 5 and 7 that are rules for a build. A few percent of spend each, and it stops the dearest patterns.

**What is so now.** Each plan carries its own "Running it in parallel" and "Budgets and checks", copied from the last. They tell a worker to read the plan, the `AGENTS.md` files, the skills and the last packages' logs, which is 45% of the 146,000 tokens it reads before its first edit. They set per-workspace checks under a shared lock, and a work log for each stream.

**Steps:**

1. **Draft `multi-agent-build`** from what the three latest code plans share and the audit changes. In 8 KB or less:
   - **Before it starts.** `/measure start <name> --trying <numbers>`. The plugin prints the week's share used. A commit is about 0.6% of a week, so a plan of 60 commits needs about 35% free. Check that `commit-reviewer` is offered.
   - **Packages.** Three to nine commits each. One of one or two commits is folded into its neighbour, and one past nine is split. Each gets a fresh agent and the last agent's summary; no agent is kept alive across packages.
   - **Width.** Four workers at once. Five only when five packages are ready with nothing between them.
   - **The brief.** It quotes the plan's section for the package, names the files and line ranges to read, and quotes the workspace's rules that bear on it. It says not to read the plan, the other packages' work or an `AGENTS.md` whole. It carries one line on reading: what you already know you need, in one command or in parallel calls. A template is in the skill.
   - **Tags.** `[worker pkg=3]`, `[review pkg=3 arm=new]` and `[helper]` in each agent's description, which the plugin reads.
   - **Checks.** Stage 1's one command, which queues itself, and what a worker does when its turn is more than ten minutes away. Mutants, where a plan asks for them, come from one script that plan provides, with a time limit; the skill names none.
   - **Reviews.** Stage 2's flow. Answers go in the commit's body.
   - **No work logs.** Nothing a later package must read, and nothing to review. The orchestrator keeps one short log of what landed and what it decided. The plugin keeps every agent's raw log whole, so the log no longer needs each agent's token counts.
   - **Landing.** Rebase, settle, `yarn verify:changed` on the rebased branch, fast-forward. A commit the rebase changed beyond a list or a paragraph is reviewed again.
   - **The orchestrator's own calls.** It never waits in the foreground on an agent. A time limit on a connector's call is not the agent's to set, and the 7.7-hour hang was such a call, so stage 5 sets one in the settings.
   - **The docs.** A package adds to an `AGENTS.md` only what a later agent could not see from the code. Stage 7 puts the budget behind this.
2. **Point `commit-review-process` at it** for a build, and keep that skill to the review alone.
3. **Review the draft against one archived plan:** would the Brick Breaker uplift's sections 7 and 9 shrink to its streams, ports, owners and budgets? What stays in a plan is what is that build's alone.

**Measure.** On the stage 6 build: a worker's context at its first edit and what it is made of, cost by package size, requests with one tool call, the hours workers wait for the orchestrator.

**Done when** the skill is merged and linked, and step 3's review is written up here.

**Where it stands (Nov 21).** Built, on the branch `agent-efficiency-4-build-skill`: `.agents/skills/multi-agent-build/SKILL.md`, 7,998 bytes, linked by the link script, and one sentence in `commit-review-process` that points at it. No build has run by it, and no worker has been started from its brief.

- **What it holds.** Eight sections: before a build starts, packages and width, the brief and its template, how a worker works, the checks, landing a package, the orchestrator's own calls, and what a plan still holds. A brief sends its worker to the skill's section 4, so the standing rules are written once and a brief carries only its package.
- **What step 1 left open, and what the skill says:**
  - **Past the ten minutes.** A call in the foreground shows nothing of a queued run until it ends, so a worker can't choose by how many are ahead. Where the limit ends the check, it runs it once more. Where that ends too, it stops and reports how many runs each try waited for. It calls nothing hung: the queue also holds the orchestrator's checks, and a long queue can be a healthy one.
  - **The orchestrator's log** is `.claude/build-log.md` in the integration worktree, which git ignores. So it is never committed and needs no review.
  - **A commit a landing rebase changed** beyond a list or a paragraph is the orchestrator's to have reviewed, answer and squash, before the check. It finds such a commit with `git range-diff <the integration branch> <the old tip> HEAD`, tried in a scratch repository on a rebase that stopped for a conflict. A check that fails, or a collision it can't settle, goes to a fresh worker. The rebase of the integration branch onto `origin/main` follows the same rule, with `origin/main` as the first argument.
  - **The whole build's check** between landings is `yarn verify:changed` with no `--base`, which waits its turn. `yarn verify` and `yarn verify:full` join no queue, so the skill keeps both out of a build until the merge.
  - **A worktree for each package,** as the Asteroid Breaker uplift had, and not one for each stream.
  - **The time limit on a connector's call** is not named: the skill says to make no such call the build can do without, and stage 5 checks the setting's name before anything cites it.
- **Step 3: against the Brick Breaker uplift.** Its sections 7 and 9 run to 177 lines, 10.1 KB. By the skill, 58 lines would stay, 4.5 KB, nearly half of that the table of who owns what:

  | Its section               | Stays in the plan             | Goes                          |
  | ------------------------- | ----------------------------- | ----------------------------- |
  | 7.1 The dependencies      | All of it                     | Nothing                       |
  | 7.2 Streams and waves     | The waves' table              | The cap, a fresh agent each   |
  | 7.3 Who owns what         | The table, the add-only files | "Add, restyle nothing"        |
  | 7.4 How an agent works    | The ports                     | The rest, to the skill        |
  | 7.5 How it comes together | Nothing                       | All of it, to the skill       |
  | 7.6 The work logs         | Nothing                       | All of it, with the logs      |
  | 9 Each commit's checks    | Nothing                       | All of it, to the one command |
  | 9 Budgets                 | All of it                     | Nothing                       |

  So yes: what is left is its streams, their order, the owners, the ports and the budgets. One pair of packages that restyle the same file, ordered by the plan, stays too.

- **What the comparison added to the draft.** Two rules every plan carried that step 1's list left out: format the files changed by name and never with `yarn prettier`, and a package that changes what a player sees looks at it in a browser before its last commit and says what it saw. The second came from the plans' "Practices", outside the two sections.
- **What the old sections held that is gone on purpose.** A worker count for the specs (`--maxWorkers`) and the lock around the root's checks, which the queue replaces. `yarn verify` and `yarn check:layout` at each wave's end, which the unbased `yarn verify:changed` replaces, since it builds and runs the layout checks. Sending a large collision to the stream's next agent, since no stream has one.
- **What the reviews changed.** A `commit-reviewer` read the draft against the code and the three plans and found eight things, all taken. The largest: nothing said who has a rebased commit reviewed once its worker is gone, and the draft left open how a worker opens a browser, where `frontend/AGENTS.md` points at a Chrome connector that sessions share. A worker now scripts `@fz/dev`'s headless Chrome. A second review, of the fix, found five more, all taken. Two were rules the cut to 8 KB had dropped: the `[helper]` tag, and a worker's report of what it added to files it doesn't own.
- **What the 8 KB cost.** The draft with the first review's fixes in it ran to 8,559 bytes, as measured in the working tree before the cut. The cut took a longer description and opening, the queue's own words, reasons, and sentences that `commit-review-process` already holds. After the second review it took no rule.
- **Measured on Nov 22.** [The stage 6 build](#stage-6-the-first-measured-build) ran by the skill: sixteen workers in worktrees of their own, five busy at most and 2.2 on average, each from a brief of 9,100 characters at the median. A worker reached its first edit at 204k of context against the baseline's 265k, in 34 requests against 56. What it read on the way fell from 146k of tool results to 90k, and the plan, the `AGENTS.md` files and the skills were a quarter of that reading, where with the work logs they were 45%. Workers waited 0.1 hours for the orchestrator.
- **What did not move.** Requests with one tool call, 93% of a worker's. A worker's mean context, 266k a request against 269k, with 7 of the 16 compacting. And its first request grew, to 67k from 52k, which [stage 7](#stage-7-the-standing-docs-skills-and-plugins) takes up.
- **Cost by package size is not read from this build.** Seven workers made three or four commits, five made five to nine, one ten or more and three one or two, and the audit's script counts each `amend!` as a commit of its own.

## Stage 5. A build's state, to check by hand

The audit's recommendation 7, as far as decision 4 takes it. Outside the repository, in the plugin.

**What is so now.** The plugin's watchdog starts when a measured session's orchestrator ends its turn with agents running. It reads the agents' logs and wakes the orchestrator, which deals with a hung agent. It would have caught none of the audit's three outages: a session that had ended, an orchestrator hung inside its own call, and an orchestrator refused along with its agents. Nothing will be sent to the phone for those. What is left is to make them plain at a glance when you look.

**Steps:**

1. **`/measure watch <name>` from any session,** the phone's included, not only from the build's own. It answers in a few lines:
   - the orchestrator: working, waiting on agents, hung (no answer from the model for 15 minutes, or a tool call past its time limit), refused by a limit and until when, or ended;
   - each agent: what it is doing and for how long, with the hung ones first;
   - the last commit landed and how long ago;
   - the week's share used.
2. **It works the state out from the logs when asked,** not from a file a watcher keeps. A watcher dies with its session, which is the Brick Fuzz Pop outage, and its last word would then read as the truth. Each line says how long ago that log last moved.
3. **The two silent endings are recorded by their hooks,** since the logs alone do not show them: `StopFailure` with a usage limit, with the time the limit resets, and `SessionEnd` with the run still open and agents unfinished.
4. **A time limit on connector calls,** in the settings' `env`. I believe the name is `MCP_TOOL_TIMEOUT`; check it against the harness's docs, set it with your word, since it is your settings file, and test it with a planted call that hangs.
5. **Test each of the three outages** with a planted one: a session ended mid-build, an orchestrator process stopped with `kill -STOP`, and a `StopFailure` fed to the hook by hand. Each must show in step 1's answer from another session.
6. **Update the plugin's README and its page,** and the report's "Where it stands" for recommendation 7.

**What stays as it is.** The orchestrator is still woken for a hung agent while it can answer, and still warned as the week fills. `watch.notify_command` stays in the plugin, unset, should you want a channel later.

**Done when** all three planted outages read plainly from a second session.

**Where it stands (Nov 21).** Built, in the plugin and in your settings file, both outside the repository. All three planted outages read plainly from a second session.

- **`/measure watch <name>`** answers from any session on the machine. It gives a line for the orchestrator, a line for each unfinished agent with the hung ones first, the newest commit and the week's share used. The orchestrator's line and each agent's say how long ago that log last moved. The commit is the newest at any local branch's tip, a worker's included, where step 1 asked for the last one landed: the plugin does not know which branch a build lands on, and the newest tip shows work moving. It is worked out from the logs and the hooks' notes each time it is asked, and nothing keeps the state between askings.
- **The orchestrator's line** says working, waiting on its agents, idle, HUNG, refused, or ended. HUNG has a third cause the steps did not list: agents the orchestrator started itself finished 15 minutes ago, and its log has not moved since. That is how an orchestrator that stopped between turns shows.
- **The hooks' notes.** `StopFailure` is told only that a rate limit refused the turn, not which limit or when it lifts. So the hook reads both from the log's last refusal, and failing that from the last reading of the account, where a window stands at 95% or more. `SessionEnd` notes the reason and the agents left unfinished.
- **The three outages, planted:**

  | Outage                    | Planted by                   | Read as                   |
  | ------------------------- | ---------------------------- | ------------------------- |
  | A session ended mid-build | A real session, interrupted  | Ended, 1 agent unfinished |
  | Hung in its own call      | A real session, `kill -STOP` | HUNG, 7 min on Bash       |
  | A turn a limit refused    | A `StopFailure` fed by hand  | Refused, and the reset    |

  The refusal's reset came from the account's reading: the hook is told of no reset, the frozen session's log held no refusal, and the test's store had a full week planted in it. The two real sessions ran on the cheapest model with their own store, so the ledger holds none of it. The frozen one read HUNG at the usual thresholds, seven minutes in: its command's limit of 100 seconds and the five minutes' grace.

- **The time limit on a connector's call** is `MCP_TOOL_TIMEOUT`, in milliseconds, as the harness's docs have it. Unset, a call is given about 28 hours, which is how one could hang for 7.7. It is now 600000, ten minutes, in the `env` of your settings file, with the file as it was kept beside it. A planted connector whose one tool never answers was cut off at 20 seconds with the variable at 20000, and was still hanging at 80 seconds without it. A session started after the change sees the value. One already running does not until it restarts.
- **What `watch` cannot tell.** A process stopped from outside leaves its logs as they were. Inside a call that reads HUNG once the call is five minutes past its limit. Between turns, with no agent of its own finishing, it reads "waiting" or "idle", and only the time since the log moved says more.
- **Its checks.** The plugin gains `tests/test_watch.py`: thirty checks on logs made up for each state and on the hooks' notes. Fourteen rules broken on purpose, one at a time, each fail a check.
- **What a review changed.** The plugin is no repository, so `commit-review-process` has no commit to work on there. An agent that had not seen the change written reviewed it as a diff against a copy kept from before, and ran the new code over the real logs of past builds. It found eight things, all taken:
  - **A log's last move was read from its file's time,** which bookkeeping records and copying move hours after the last turn. A build that had ended cleanly read as HUNG, and an ending the hook had noted would have stopped counting. The time now comes from the last record of work.
  - **A record no model answers read as a wait for the model:** what a local command such as `/effort` leaves, and a headless session's last result. An idle orchestrator read HUNG after fifteen minutes.
  - **A run two sessions had joined** counted as two runs, so `watch` with no name fell back to the asking session's own agents.
  - **Agents left behind hours before** were counted as cut off by a session's end.
  - **A stopped run** read as "ended, with the run still open". It now says the run is over and points at its scorecard.
  - **The hook wrote its note after reading the logs,** so a slow read could lose the note. The read is now given five seconds.
  - **A wait on an agent hid a hung call made beside it,** and a refusal still counted for a minute after a retry began.
  - **The watchdog and `watch` gave a connector's call different limits.** Both now read the settings' one.
- **What was updated.** The plugin's README, its page and its skill. The `multi-agent-build` skill still names no setting: it tells an orchestrator to make no connector call the build can do without, which holds whatever the limit. Its reason, that a hung call holds the build until a person looks, is true where no limit is set. Here such a call now holds a build for ten minutes.
- **Not measured.** Nothing here moves a build's figures. What it buys is the hours an outage stands unseen, and the next outage will say.

## Stage 6. The first measured build

Not work of its own: a multi-agent build still to be chosen (decision 6), run by stage 4's skill. Until there is one, stages 1 to 5 stand unproven, and stage 7 waits for it only so that the pruning has a before-figure. If no build is near, stage 7 can go first and take its before-figure from the Brick Breaker uplift.

**How it runs:**

1. **`/measure start <name> --trying 1,2,4,5,6`** at the top of the session, with whichever numbers are in by then.
2. **Reviews by halves.** Odd packages take the old review and even ones the `commit-reviewer`, both on Opus at `high`, tagged `arm=old` and `arm=new`, so the scorecard splits them. The old review is a `general-purpose` agent with the brief as it stood before stage 3, which that build's plan quotes from the skill's history and hands to the odd packages' workers by name. That is an arm chosen in the open, not the silent fallback 3c forbids. The replay compares what each finds; this compares what each costs inside a real build, where a review starts at 53,000 tokens and not the replay's 31,000.
3. **`/measure stop`** at the end, and the scorecard beside the Brick Breaker uplift's.

**What to read from it:**

- **Cost and time:** the table under [In short](#in-short).
- **Quality:** findings for each review by arm, `amend!` commits that carry a fix for each report, what the finishing audit finds, and what CI catches after the merge.
- **The week:** the share it used, read from the account at both ends.

**What follows.** A recommendation whose figure did not move is looked at again before the next build, and this plan's table gains a column for what was measured.

**Where it stands (Nov 22).** Run, and measured. You started the bug-reports build yourself with `/measure` on, and named it afterwards as the build to count: a bug report that carries the page's picture and the game's state, for all seven games on shared pieces, and Brick Breaker's aimed serve. Sixteen workers built it in 6.9 hours, and it landed on `main` as 63 commits. [`data/bug-reports-and-aimed-serve/`](data/bug-reports-and-aimed-serve/) holds its scorecard, and what the audit's scripts printed for the same session.

- **How it ran, against the steps above.** By `multi-agent-build` and `commit-review-process` as merged, with stages 1 to 5 and 7 all in place. It carried no `--trying` label. Every review was a `commit-reviewer`, so step 2's reviews by halves were not run, and at your word they are dropped: the replay set the two reviews side by side, and a build would pay the old review's price on half its packages to learn that again.
- **Cost and time,** by a worker's own loop, which is 69 commits in both builds:

  | A worker's commit           | Baseline | This build |
  | --------------------------- | -------: | ---------: |
  | Cost                        |    $7.90 |      $3.42 |
  | Cost, with its reviews      |   $10.60 |      $3.96 |
  | Requests                    |       90 |         38 |
  | Elapsed minutes             |     26.5 |       13.3 |
  | Minutes with the model      |     10.9 |        6.6 |
  | Minutes in checks           |      8.4 |        5.0 |
  | Minutes blocked on a review |      3.8 |          0 |
  | Context rewrites            |     0.70 |       0.09 |

  The whole build cost $338 at list prices against $868, and $1.46 for 100 lines of source and specs against $2.96. A landed commit was the same size in both, about 370 such lines: 23,168 over 63, and 29,358 over 79. Workers cost $236 where they cost $545, and reviews $41 where they cost $248.

- **Where the saving came from.** Fewer requests, not cheaper ones. A worker made 38 requests a commit where it made 90, and each still carried 266k of context at the mean, against 269k. It reached its first edit in 34 requests against 56, checked with the one queued command where it ran a list of them, never stood blocked on a review, and wrote its context again six times in the build against 48. A review made 10 requests against 41, and started at 7k of context where it started at 52k.
- **What did not move, or fell short of what was hoped:**
  - **Requests with one tool call,** 93% of a worker's, where under 80% was hoped for. The brief's line on reading in one command or in parallel calls changed nothing that shows here.
  - **A worker's context.** It reaches its first edit at 204k, down from 265k, then grows as before: 266k a request at the mean, and 7 of the 16 workers compacted.
  - **Check commands a commit,** 7.6 where four or fewer were hoped for. Across every agent, `yarn verify:changed` ran 172 times in the build, a workspace's tests 304 and Prettier 233. The minutes fell, and the count was a stand-in for those.
  - **A worker's first request,** 67k where it was 52k. [Stage 7](#stage-7-the-standing-docs-skills-and-plugins) has what grew, which is most likely not the repository's.
  - **The hours checks stood waiting.** The queue's waits come to 1.4 hours, where the baseline's lock cost 1.26.
- **Quality:**
  - **Every review found something.** The 72 reports held four findings at the median, and none held zero. Workers answered theirs in 58 `amend!` commits, 55 with a fix.
  - **The finishing check found two faults in code that had landed reviewed.** Brick Fuzz Pop left its drawer open over a loaded report, and Asteroid Breaker refused a report filed before a first wave. Both came to light when a report was filed and loaded back in each game, end to end, which no review of a commit does. A package of two commits mended them.
  - **`yarn verify:full` passed at its first run,** in 3 minutes 11 seconds with every floor holding. The layout checks and the image held too. A coverage run then found 11 added lines no spec ran, and a last package wrote specs that reach eight of them.
  - **CI passed on `main`** after the merge, on both pushes.
  - **No landing collided.**
  - **One fault of process,** stage 2's: three workers handed back with a review still out, the third after the skill said to wait.
  - **On the reviewer's effort (decision 5),** nothing here says `high` missed what `xhigh` would have caught. Nothing could: the two faults the finish found showed only with the game running, which a reviewer at either effort never has.

  The second, third, fifth and sixth of these are from the build's work log. It was dropped before the merge, as you asked of it, so no file here holds them.

- **The week.** About 18.7% of a week's allowance (est.), and 12 points by the account's own reading, 50% to 62%, while this machine logged $339. The build's [plan](../archive/bug-reports-and-aimed-serve/implementation-plan.md) set aside 35% for 59 commits at the baseline's 0.6% each. It used 0.3% a commit over the 63 it landed.
- **What it cannot say:**
  - **Which stage did what.** Stages 1 to 5 and 7 were all on, in one build, of another feature than the baseline's. The models were the same: Opus at `xhigh` for workers in both, with reviewers at `high` here.
  - **How long a check waited, exactly.** The waits are worked out from the calls' times, as [stage 1](#stage-1-one-check-a-commit-each-in-its-turn) says.
  - **What the audit's scripts say of commits.** They read the whole session, which went on past the run to the merge, and count an `amend!` as a commit. So their totals are a little over the scorecard's, $345 and 73 reviews against $338 and 72, and their commit loop is not read here. They also take for a helper one agent the plugin takes for a worker: 15 workers and 7 helpers, where the scorecard has 16 and 6.
- **To look at again before the next build,** as "What follows" has it:
  - **One tool call a request** has stood at 92 to 96% in every build measured. Read a sample of a worker's requests for what kept each to one call, before another line goes into a brief.
  - **What a request carries.** The saving so far is in how many requests a commit takes. A worker's still carry 266k each, at 9 cents a request.
  - **The queue of one.** 77 of 172 runs waited. Stage 1's timings had two light runs pass together, so letting a second through when neither reaches a shared library is worth timing again. It was, on Dec 6, as [stage 1](#stage-1-one-check-a-commit-each-in-its-turn) has it.
  - **The wait's line.** `yarn verify:changed` could say how long it waited in its last line as well, where a call that keeps only the end of its output still holds it.
  - **The check count's target.** Four or fewer counted every command. If a test run and Prettier by name are how a change is written, the figure to hold is the minutes.
  - **The first request's shared part,** 12,700 tokens larger than in the baseline build. One trial with `first_request.py` on the model a build's workers use would show what it holds.
- **What the build showed wrong in the plugin,** since mended, outside the repository:
  - **The queue's waits read 0,** the line that names a wait having been cut from the output. They are now worked out, and the scorecard says how many were.
  - **"Instruction files loaded" read 0,** as one median over every agent, most of them reviewers. It is now given for each role.
  - **`/measure <name>` with no `start` opened a run** on a guess, and a bare `/measure stop` in a session with no run of its own closed another session's. Each now changes nothing and says what to type, and `/measure drop <name>` sets a run opened by mistake aside.
  - **A stopped run, derived again later, counted commits up to that day's `HEAD`.** A stop now keeps the commit each repository stands at.

  An agent that had not written the fixes reviewed them against a copy kept from before, round by round, and `tests/test_measure.py` holds 41 checks of them. Both are the plugin's own, which is in no repository, so no file here prints them. The build's scorecard here was derived again afterwards, and came out the same after the last round.

- **Seen on the way:**
  - **The history rewrite of Nov 22** left the replay set's 25 cases naming commits that are gone. Each was translated by the rewrite's commit map, once its change was shown to be the same in the old clone and the new, and `/measure replay check` finds all 25 sound.
  - **The link script left a dead link in a workspace that had lost its last skill,** as four did in stage 7. It now prunes there too, and the reference check warns of such a link.

## Stage 7. The standing docs, skills and plugins

The audit's recommendation 3, the budget and the pruning: 10 to 15% of what workers cost, and it stops the growth from compounding. This stage is a review first and an edit second.

### What there is

| What                                  | Files |          Size | When an agent pays for it                                       |
| ------------------------------------- | ----: | ------------: | --------------------------------------------------------------- |
| `AGENTS.md` files                     |    18 |        557 KB | Whole, on opening any file in the folder, then on every request |
| Skills' descriptions                  |    47 |         22 KB | In every request, once the skill's folder is in use             |
| Skills' bodies (`SKILL.md`)           |    47 |        802 KB | When the skill is loaded                                        |
| Skills' reference files               |    54 |        263 KB | When the skill sends the agent to one                           |
| The skill list a subagent starts with |    58 | 11,700 tokens | In every request. Most of it is plugins' skills                 |

- **Five `AGENTS.md` files are over 25 KB:** Asteroid Breaker's (130 KB), Brick Breaker's (83 KB), Brick Fuzz Pop's (64 KB), `frontend/lib/dev`'s (54 KB) and `frontend/lib/phaser`'s (34 KB). All 18 together were 243 KB on Nov 4.
- **22 of the 47 skills are Phaser's,** 470 KB, 20 of them copies from Phaser's package. The largest of the repository's own is `fuzzley-ui`, 54 KB with a description of 1,900 characters.
- **Seven plugins are synced from your claude.ai account:** `productivity`, `design`, `engineering`, `desktop-commander`, `security-guidance`, `cowork-plugin-management` and `modern-web-guidance`. `measure` and the harness's bundled skills are beside them.
- **The memory index** is 7 KB, in every agent's first request too. It is not the repository's, so it is in scope only if you say so.

### How the review runs

1. **Evidence first, from the logs.** A script over the eight efforts' transcripts counts, for each skill, how many agents loaded it, and for each `AGENTS.md`, how many agents read it by command and how many had it loaded for them. A skill no agent loaded in 800 transcripts, and a plugin none of whose skills was, are the first candidates. This costs no model usage.
2. **Plugins, the same day.** They are the quickest cut and are in every request. For each plugin: was it used here, and is it wanted in other projects? Those not wanted here are turned off for this project (`claude plugin disable <name> --scope project` or `local`). Whether a plugin synced from the account obeys that scope, and from which starting folder, is tried first on one. Then a subagent's first request is measured again.
3. **Every `AGENTS.md`, section by section,** largest first. A fresh agent reads one file against the code and gives each section a verdict from one list:
   - **keep:** a rule an agent would break without it, which the code does not show;
   - **move to a skill:** reference for one kind of task;
   - **move a layer:** it holds for more workspaces, or for fewer;
   - **merge:** said elsewhere;
   - **cut:** it restates the code, lists files, tells history, or is left over from a plan;
   - **make it a check:** a lint rule or a spec could hold it, with one line left to point there.
4. **You read each file's table before anything is cut.** Each comes as a page for the phone: section, size, verdict, reason, where it goes. You change any verdict.
5. **Every skill, the same way,** with three more questions: is its description as short as its triggers allow, does its trigger fire when it should and only then, and is each reference file one the skill sends an agent to? The Phaser copies are judged whole: keep, or drop the copy for a part of Phaser no game uses.
6. **The cuts,** one commit a file, each passing the reference check and reviewed. A section that moves lands in its new place in the same commit.
7. **The rules,** written into `.agents/AGENTS.md` and held by the check.

### The rules to settle

A draft, to be settled in step 4's reading:

- **A budget for each file.** For an `AGENTS.md`: 25 KB for a game, 20 KB for a library, the site or a shared layer. For a `SKILL.md`: 20 KB, with reference files beyond it. For a skill's description: 600 characters. A copy from upstream is not edited here, so it has no budget: it is kept whole or dropped, as the reference check already sets those skills apart. Eleven of the Phaser copies are over 20 KB. `check-skill-references.mjs` fails a file over its budget, and prints every file's size against it.
- **One in, one out.** A change that would take a file over its budget cuts or moves something in the same commit. No plan makes these files add-only.
- **Where a thing goes:**

  | What it is                                | Where it goes                                                |
  | ----------------------------------------- | ------------------------------------------------------------ |
  | A rule every change in a folder must keep | That folder's `AGENTS.md`, at the highest layer it holds for |
  | How to do one kind of task                | A skill                                                      |
  | What the code already says                | Nowhere                                                      |
  | Why a decision was made                   | The commit's message, or a doc under `docs/`                 |
  | Something a machine can check             | A lint rule or a spec                                        |

- **The test for a new rule:** would an agent that read the code get this wrong without it? A rule names what went wrong when it was missing.
- **A new skill** needs a task that triggers it and a workspace's name at its front where it is one workspace's. A copy from upstream is taken only for a part in use.
- **A plugin** is on for this project only when something here uses it.
- **Every build's finishing step** audits and prunes, and reports the sizes before and after.
- **The reviewer's rubric** changes in the same commit as the rules it condenses.

### What it costs, and how it is checked

- **The review** is about 25 reading agents: $60 to $100 at list prices, 3 to 5% of a week (est.).
- **Nothing found is lost.** The replay set runs again on the present review, which reads these files, after the cuts: it should find what it found before. On the next build: the finishing audit's findings, CI's failures, and reviews' findings of practice.
- **What it should buy:** a subagent's first request near 40,000 tokens, a worker's context at its first edit under 200,000, and every `AGENTS.md` together under 300 KB. The draft budgets alone allow about 305 KB, so the rest comes from the section-by-section cuts in files already inside their budget.

**Done when** no file of the repository's own is over its budget, the check holds the budgets, the rules are in `.agents/AGENTS.md`, and the figures above are measured.

**Where it stands (Nov 21).** You skipped stage 6 for now, so this stage began first, with the Brick Breaker uplift as its before-figure. Steps 1 and 2 are done. Steps 3, 4 and 6 are done for every `AGENTS.md`, by the rule you gave in place of a table to read for each file. Step 7 is done for the `AGENTS.md` files: the rules are written, and the check holds each file to a budget. Step 5 is done too, by a second rule of yours, for what earns a skill: 30 of the 48 are deleted and the 17 written here are pruned. A skill's description is capped at 400 characters, by your answer, and its body has no budget.

**Step 1, the evidence.** [`scripts/standing.py`](scripts/standing.py) counts what the agents of the eight efforts did with each file, 825 agents in all, and [`data/standing.txt`](data/standing.txt) holds what it printed. It reads the commands as the extraction kept them, so a command over 1,800 characters, one in 17, is counted by its head and tail alone. A file counts as read whole by a command that prints it, by `git show`, or by a Read call that returned half of it or more, and as read in lines where such a command is piped into `sed`, `head` or `tail`.

- **Agents do not load skills with the Skill tool.** The 825 agents called it twice, beside 59,168 shell commands, and the machine's 891 agents eight times. They read a `SKILL.md` by a shell command, because a brief, an `AGENTS.md` or another skill named it. So in a build a skill's description is not what brings an agent to it: its name in a brief is.
- **Ten skills carry the reading.** Agents that read each, whole or in lines:

  | Skill                      |  KB | Whole | Lines only |
  | -------------------------- | --: | ----: | ---------: |
  | `commit-review-process`    |  11 |   112 |         37 |
  | `asteroid-breaker-testing` |  28 |    34 |        115 |
  | `phaser-core`              |  36 |    18 |        124 |
  | `angular-testing`          |   9 |    59 |         55 |
  | `brick-breaker-testing`    |  18 |    47 |         65 |
  | `fuzzley-ui`               |  54 |    24 |         58 |
  | `web-game-accessibility`   |   9 |    23 |         45 |
  | `brick-fuzz-pop-testing`   |  28 |    32 |         36 |
  | `brick-breaker-content`    |  22 |    26 |         37 |
  | `player-text`              |  13 |    57 |          0 |

  The large ones are looked things up in, by line range, more than they are read. `player-text` dates from Nov 17, so it had one effort to be read in.

- **Thirteen skills no agent read, even in lines:** eleven of the twenty Phaser copies, `angular-new-app`, and `multi-agent-build`, which is newer than the efforts. The other nine Phaser copies were each read by one or two agents. A copy nobody loads costs only its line in the skill list, so dropping one tidies more than it saves.
- **Reference files.** `player-text`'s nine were each read by 15 to 50 agents. Of `angular-developer`'s 37, 136 KB, five were read, by one or two agents each. None of the Phaser copies' eight was.
- **Eight `AGENTS.md` files carry 94% of the cost,** taking a file's size when the harness loaded it, at the median, times its loads plus its whole reads:

  | File                       | KB then | KB now | Had it | Loaded | Read whole |
  | -------------------------- | ------: | -----: | -----: | -----: | ---------: |
  | `.agents/AGENTS.md`        |      15 |     18 |    781 |    391 |        390 |
  | `frontend/AGENTS.md`       |      16 |     19 |    628 |    301 |        353 |
  | Asteroid Breaker's         |      65 |    130 |    280 |     63 |         59 |
  | Brick Fuzz Pop's           |      50 |     64 |    200 |     42 |        111 |
  | Brick Breaker's            |      62 |     83 |    199 |     58 |         44 |
  | `frontend/games/AGENTS.md` |       8 |      8 |    538 |    229 |        309 |
  | `frontend/lib/dev`'s       |      38 |     55 |    122 |     41 |         30 |
  | `frontend/lib/phaser`'s    |      22 |     34 |    146 |     39 |         59 |

  "Had it" counts an agent that had the file loaded, read it whole or read lines of it. The other nine are each under 25 KB and were had by 13 to 85 agents. The five large ones have grown since: at today's sizes Asteroid Breaker's would lead the table.

- **The three shared layers reached most agents, and 14 to 24% of those that had each had it twice:** loaded by the harness, and read as well, whole or in lines. 640 of the 825 agents were reviews, by the audit's reading of their descriptions. A `commit-reviewer` now reads none of these files, and a worker reads none its brief does not name. So stages 3 and 4 should take the reviews' share and the second reading, once a build runs by them.
- **The games' files are looked things up in.** Of the 280 agents that had Asteroid Breaker's, 193 read only lines of it. That is how reference is used, not rules.
- **Nothing from outside the repository was used.** No agent on the machine loaded a plugin's skill or one of the account's, or called a plugin's connector. The connectors called were the two Chrome ones, by 67 agents, the harness's own, and the account's Docs connector, by two. Nor did any agent name a file of a plugin's skill: the script lists the skills' files named outside the repository's, and all are Phaser's own or names since changed.

**Step 2, the trial.** Eight small sessions on the cheapest model, started where a build's sessions start, each with one agent. [`scripts/first_request.py`](scripts/first_request.py) reads what each agent started with, and [`data/plugins-trial.txt`](data/plugins-trial.txt) holds the commands and what it printed. The settings were passed for one run each (`--settings`), so no file of yours changed.

- **A plugin synced from the account obeys the scope.** `claude plugin disable <name>@synced --scope local`, tried in a scratch folder on one plugin, wrote `enabledPlugins` into that folder's `.claude/settings.local.json`. The plugin was then off for a session started there or in a folder beneath it, and on everywhere else.
- **The account's own skills are a second setting,** `syncClaudeAiSkills`. They are thirteen (`docx`, `pptx`, `pdf` and the like), 9,500 characters, the largest group in the list, and no plugin holds them.
- **A skill list is capped near 29,900 characters,** and a skill that does not fit is listed by its name alone. So with the plugins on, a worker's list names 19 of the repository's 33 skills without their descriptions, and keeps every plugin's in full. "Most of it is plugins' skills", in the table above, was wrong: the plugins' are 12,900 characters, 43% of a list at its cap.
- **What an agent starts with, as a build's worker does:**

  | Setting                        | Skills | First request | After one file |
  | ------------------------------ | -----: | ------------: | -------------: |
  | As now                         |     92 |        27,034 |         56,397 |
  | Plugins off                    |     61 |        26,429 |         55,249 |
  | Plugins and account skills off |     48 |        24,790 |         53,610 |

  In tokens, with a brief of one line. The audit's 53,000 for a first request counted a real brief.

- **So the plugins cost a build's worker little:** 600 to 1,150 tokens, and 2,250 to 2,800 with the account's skills. That is a twelfth of the trial's first request, and 4 to 5% of the 53,000 the audit measured with a real brief. The cap is why: the room the plugins leave is taken by the repository's own descriptions. An agent in a session that has opened no file of the repository gains more, 26,471 tokens down to 18,124, since its list is then the plugins' and the account's alone.
- **The first file is what costs.** Opening one file of Snake loaded four `AGENTS.md` files, 64,700 characters, and the request went from 27,000 tokens to 56,000. The same step in Asteroid Breaker loads 175,000 characters, about 70,000 tokens. Steps 3 to 6 are where this stage's saving is.
- **`security-guidance` holds no skill and adds nothing to a request.** Its hooks run at each prompt, each edit and each shell command: three processes a command, 0.16 seconds each, off to the side. Its two model reviews, of each commit and at each turn's end, have never run here: its own log, `~/.claude/security/log.txt`, which this repository holds no copy of, says "no API credentials" for all 84 commits and 298 turn ends it has seen since Nov 15. So it spends no usage. Were a sign-in to reach it, each commit would start a review on Opus, outside the session's own log.

**Step 3, tried on one file.** One fresh agent read Asteroid Breaker's `AGENTS.md` against the code and gave each part a verdict. [`review/asteroid-breaker.md`](review/asteroid-breaker.md) holds its table, a draft for you to change, and nothing in it is applied.

- **It judged 105 parts, and they add up to the file's 130,093 bytes.**

  | Verdict         | Parts |   KB |
  | --------------- | ----: | ---: |
  | Cut             |    49 | 94.7 |
  | Merge           |    36 | 23.7 |
  | Move to a skill |     5 |  4.9 |
  | Keep            |    10 |  3.3 |
  | Make it a check |     3 |  3.0 |
  | Move a layer    |     2 |  0.5 |

- **About 7.5 KB would stay,** the ten kept parts and 37 lines kept out of parts that are otherwise cut, against a budget of 25 KB.
- **The file is mostly an index of the code.** Its Layout section is 94 KB, and walks the source folder by folder. The agent found nearly every sentence of it in a doc comment on the thing it names, and the Tests section and the long commands in `asteroid-breaker-testing` nearly word for word.
- **It cost $7.76 at list prices and 13 minutes,** in 47 requests. The other seven files of step 1's table are 281 KB together, so they would come to about $30 to $40 (est.), and all 17 files, the root's pointer aside, to less than the $60 to $100 this stage set aside for 25 agents.
- **It listed six rules the file does not state.** A second look found five of them written elsewhere, in a comment or a skill. Only one has no home: Phaser lights an image by ten lights at most, and seven are taken.
- **`asteroid-breaker-testing` is 27.5 KB,** already over the 20 KB drafted for a skill.
- **A reviewer then looked twelve of its rows up in the code,** eight cuts, the largest first, and four merges, and all twelve hold. The verdict to read hardest is "keep": six of the ten kept parts are not rules an agent would break, being signposts or said elsewhere, so less than 7.5 KB stays. The table also missed a pointer its cuts would leave stale, in `asteroid-breaker-content`. The table's last section says which rows.
- **So the brief for the other files gains three things:** a verdict for a signpost, with the test for "keep" in the plan's words; a search of the skills and the layers for pointers into the file, each a row; and, for each rule found in passing, where it is written already.

**Your answers (Nov 21).**

- **Plugins.** You removed two of the seven from your account, `desktop-commander` and `modern-web-guidance`, and kept the other five and the account's skills. The two held 8 of the plugins' 31 skills, 6,200 of their 12,900 characters, and a session's list went from 59 skills to 51.
- **What an `AGENTS.md` is for,** in your words: "AGENTS.md should exist to instruct agent on specific strategies to maintain high code quality and health, plus in rare cases where a major caveat or gotcha needs to be documented. Most other AGENTS entries should be cut. If an AGENTS file does not contain any useful instructions, it is okay to completely remove it. It is also okay to merge the more general AGENTS.md instructions into the root AGENTS.md, to avoid duplication." This took the place of step 3's list of verdicts and of step 4's table to read for each file: the rule is the verdict. It is written into `.agents/AGENTS.md`, under Agent Configuration.
- **The memory index is in scope.**
- **Later the same day, yes to five things:** merge the cut to `main`; a budget of 4 KB for a workspace's `AGENTS.md` and 12 KB for a shared layer, held by `yarn lint`; go on to the skills; drop the nine memory-index lines that only record finished work; and run the replay set again.
- **And one more rule:** `.agents/AGENTS.md` is to say when an addition to an `AGENTS.md` is right.
- **Two edits to the rule on what one holds.** It may also hold, in your words, "instructions for development/CI process to optimize development velocity and maintain high code quality/health". And its last sentence names the file: "An `AGENTS.md` file with no rule of its own is removed."
- **What earns a skill,** in your words: "Be more aggressive about just deleting skills.md files too if they are not adding enough value. The most important skills are those that dictate development processes used for this project or those that explain library/tool/framework/platform usage that applies generally or can't be easily found in documentation, readme, or interface." This took the place of step 5's questions for each skill, and is written into `.agents/AGENTS.md`, under Agent Configuration.
- **Then higher budgets, in three steps:** 20 KB for `.agents/AGENTS.md` and for `frontend/AGENTS.md`, where the first budget gave each 12, and 8 KB for a workspace's own, where it gave 4. You set that last one at 10 first and then at 8, so the sizes step up from a workspace's file through the games' layer, which keeps its 12, to the two main ones.
- **And five answers on what step 5 left open:** merge it; keep `angular-developer`; "just cap description", for a skill's budget; fix the two faults it found in the code; and, of the rules the skills held that no `AGENTS.md` stated, "move general rules that apply across most sessions to AGENTS.md, keep skills when they are clear instructions to perform a task a specific way in a specific situation".

**Steps 3, 4 and 6, the cut.**

- **How it ran.** The three shared layers were rewritten first. Then one fresh agent for each of the 14 workspaces rewrote its file against the code, with your rule quoted in its brief and four tests for a line: it instructs or warns; no doc comment, type, lint rule, spec or script's failure already says it; no layer above and no skill of the workspace says it; and it is the workspace's own. Each reported what it left out for a layer above, what pointed at its file from outside, and what it was unsure of. Every file was then read, what the agents proposed for the layers above was checked against the code, and those rules were written there once.
- **All 18 files went from 560.5 KB to 38.3 KB.** The table at the head of this stage counted 557 KB, and they had grown by 3 KB since.

  | File                       | KB before | KB now | Rules |
  | -------------------------- | --------: | -----: | ----: |
  | `.agents/AGENTS.md`        |      18.0 |   10.8 |       |
  | `frontend/AGENTS.md`       |      18.8 |    8.2 |       |
  | `frontend/games/AGENTS.md` |       8.4 |    4.0 |    10 |
  | Asteroid Breaker's         |     130.1 |    2.2 |     6 |
  | Brick Breaker's            |      83.3 |    0.8 |     2 |
  | Brick Fuzz Pop's           |      63.5 |    1.5 |     4 |
  | `@fz/dev`'s                |      55.5 |    1.5 |     4 |
  | `@fz/phaser`'s             |      34.1 |    0.9 |     2 |
  | The Solitaire Collection's |      23.8 |    1.4 |     7 |
  | `@fz/game-ui`'s            |      22.6 |    0.7 |     1 |
  | Snake's                    |      19.6 |    0.4 |     1 |
  | `@fz/style`'s              |      17.8 |    0.8 |     2 |
  | `@fz/core`'s               |      16.5 |    1.0 |     2 |
  | Sudoku's                   |      15.3 |    1.2 |     3 |
  | `@fz/ui`'s                 |      13.1 |    0.4 |     1 |
  | Minesweeper's              |      10.0 |    0.6 |     2 |
  | The site's                 |       9.2 |    1.0 |     3 |

  The root's pointer, 0.7 KB, was reworded, not cut. The two largest shared layers keep the rules for code, doc comments, players' text, specs, Angular and Sass, which were rules already.

- **No file was removed.** Each names a skill or holds a rule of its own. Brick Breaker's and Snake's hold only their skills' names, which step 1 showed is how an agent comes to a skill.
- **Most of what read as rules was already held by a check.** The four Phaser games' layers are lint's (`phaserGameLayers()`). Their Layout sections were in doc comments, and their Tests sections were their testing skills' nearly word for word, as the pilot found of Asteroid Breaker's.
- **Rules that moved up, each written once.** To `.agents/AGENTS.md`: a union of ids derived from its list, and no code bent to its specs. To `frontend/AGENTS.md`: what to read before changing a library, and the skill's table kept true; where a workspace's lint exception goes; a stored key renamed; a coverage floor; a menu on Angular Aria. To `frontend/games/AGENTS.md`: a containing block around the bar, which `@fz/game-ui`'s file states too, for whoever changes the bar itself; a feature's folder; work in the lowest layer; state a saved game must name, and a field added to a stored entry; a color's contrast pair.
- **Rules no file stated, found on the way:** Phaser lights an image by ten lights at most, and Asteroid Breaker's scene makes seven; Minesweeper and the Solitaire Collection have no layout check, so `yarn verify:changed` passes a broken layout there; a new entry of `@fz/phaser` is held by no lint fence until it is given one; a script that stores a game's entry by hand passes on the defaults once the entry's version moves; and `yarn prettier` formats the whole repository whatever follows it.
- **One proposal not taken.** "A spec sits beside the file it tests" does not hold for the Solitaire Collection, whose specs are under `test/`, so it stays in the testing skills.
- **Sixteen skills sent readers to these files for what they no longer hold,** and now name the code or another skill. `multi-agent-build` has a worker add only a rule or a major caveat to an `AGENTS.md`, which is where the growth came from.
- **What an agent has loaded,** measured as step 2 measured it ([`data/after-cut-trial.txt`](data/after-cut-trial.txt)):

  | A worker, as in a build            |        Before |    Now |
  | ---------------------------------- | ------------: | -----: |
  | First request                      |        27,034 | 24,745 |
  | After one file of Snake            |        56,397 | 37,847 |
  | After one file of Asteroid Breaker | 97,000 (est.) | 39,632 |

  In tokens, with a brief of one line, the tree at 6eec316c. Asteroid Breaker's "before" is step 2's estimate: the first request's 27,000, plus about 70,000 for the 175,000 characters that opening a file loaded. The first request is 2,300 tokens smaller for two reasons outside the repository. A run made after the memory index was trimmed and before the two plugins went gave 25,426, so the index is 1,600 of them and the plugins 700.

- **Seven commits, each reviewed.** The reviewers read each old file whole and looked for where every rule in it is still said. They found one kept line false, the arithmetic `@fz/core` owes, which the merge had worded wrongly, and three rules the cut had dropped that nothing else said: a script that runs Vitest twice hands each run its arguments, no workspace's step waits on another's, and a script a spec imports runs only as the file Node started. All four are put right. They also found the root's two pointer files promising what was gone, and an order of commits that left pointers stale for a commit or two.
- **It cost $55.28 at list prices,** by this session's logs, 14 agents in 461 requests, beside the pilot's $7.76. That is more than the $30 to $40 put to you for the seven costly files alone, and inside the $60 to $100 this stage set aside for 25 agents. The seven reviews came to $6.49.

**The memory index** went from 8.4 KB, which it had grown to from the 7 KB this stage first counted, to 4.6 KB. Each of its 33 lines kept its link and a shorter hook. Nine of the lines only recorded finished work: a timing baseline, a fixed timeout, a rename and six builds and audits whose plans and reports are in `docs/`. At your yes those nine left the index, which is now 24 lines and 3.4 KB. Their memory files stay on disk, where the memories that link to them still lead.

**The budgets and the rule for additions (step 7).**

- **A budget for each `AGENTS.md`:** 20,000 bytes for `.agents/AGENTS.md` and `frontend/AGENTS.md`, 12,000 for `frontend/games/AGENTS.md`, and 8,000 for any other, the root's pointer included. They began at 12,000 for the three shared layers and 4,000 for the rest, and you lifted all but the games' layer the same day, once the root stood at 11.4 KB. Together the 18 files may now hold 172 KB, where they hold 38.8, so the budgets stop a file growing back into an index of the code and no longer hold the cut where it is. `check-skill-references.mjs`, which `yarn lint` runs, fails a file over its budget and names it with its size.
- **Where each file stands against it.** The largest workspace file is Asteroid Breaker's, 2.2 KB of 8. `.agents/AGENTS.md` is 11.4 KB of 20 once it holds these two rules and your two edits to its first, `frontend/AGENTS.md` 8.2 KB of 20 and `frontend/games/AGENTS.md` 4.0 KB of 12. While the root's budget was 12, the edits' own 100 bytes displaced the unit tests' bullet on `as any`, which repeated the one under Coding Best Practices.
- **When a line may be added,** now in `.agents/AGENTS.md` under Agent Configuration: only what an agent would get wrong without it. It instructs or warns, it bears on changes still to come, and no check or doc comment can say it. A rule you give, a mistake a review caught that the code gave no warning of, and a caveat that cost real work to find are good grounds. What a change built or taught goes in doc comments, the commit's message or a doc under `docs/`.
- **One in, one out** is the budget bullet's: a file near its budget gains a line only as it loses one, and only you raise a budget.
- **Made room for.** The root's bullet on a script's JSDoc types lost what the lint's own failure says, 280 bytes.
- **A skill's description is capped at 400 characters,** which the same check holds, the vendored `angular-developer` aside. Step 5 had written each within that by hand. A `SKILL.md`'s size has no budget: you asked for the description alone.

**Step 5, the skills.**

- **How it ran.** Eight fresh agents each took one skill or one workspace's, with one brief. Keep the steps of the task, the choices and the traps. Cut the tours of the code, the lists the compiler holds complete, and what a doc comment, a type, a lint rule, a spec or an `AGENTS.md` already says. Check every claim that stays against the code. Write the description as one sentence and its trigger words, in 400 characters at most. Your rule for what earns a skill came while they worked, and the small skills and the copies were then judged whole by it.
- **48 skills became 18.** Their bodies went from 817 KB to 237 KB, their reference files from 54 (263 KB) to 46 (179 KB), and the descriptions sent with every request from 23,100 characters to 6,500.

  | Skill                       | KB before | KB now | Description before | Now |
  | --------------------------- | --------: | -----: | -----------------: | --: |
  | `fuzzley-ui`                |      54.2 |   36.7 |              1,874 | 355 |
  | `phaser-core`               |      35.9 |   25.0 |                980 | 356 |
  | `add-solitaire-game`        |      33.3 |   18.2 |                275 | 371 |
  | `brick-fuzz-pop-testing`    |      28.1 |   17.2 |              1,501 | 368 |
  | `asteroid-breaker-testing`  |      27.6 |   14.9 |              1,091 | 354 |
  | `brick-breaker-content`     |      22.1 |   15.0 |                714 | 330 |
  | `brick-breaker-testing`     |      17.7 |   10.5 |                815 | 311 |
  | `brick-fuzz-pop-content`    |      16.9 |   11.1 |                881 | 329 |
  | `asteroid-breaker-content`  |      15.2 |   11.2 |                674 | 365 |
  | `player-text`               |      12.8 |   12.1 |              1,121 | 394 |
  | `commit-review-process`     |      10.7 |   10.4 |                663 | 389 |
  | `github-actions-ci-cd`      |      10.1 |   10.0 |                472 | 390 |
  | `angular-developer`         |       9.7 |    9.7 |                331 | 331 |
  | `angular-testing`           |       8.7 |    7.1 |                563 | 395 |
  | `web-game-accessibility`    |       8.6 |    7.9 |                282 | 376 |
  | `multi-agent-build`         |       8.1 |    8.0 |                450 | 331 |
  | `merge-to-main`             |       8.0 |    7.9 |                491 | 370 |
  | `phaser-canvas-performance` |       5.1 |    4.7 |                386 | 341 |

  The four process skills and `player-text` kept their bodies and lost only description. The 17 written here are 30% smaller together, 323 KB to 228, most of it in the games' skills, `add-solitaire-game`, `fuzzley-ui` and `phaser-core`.

- **Thirty were deleted.**
  - **The 20 copies of Phaser's skills,** 513 KB with their reference files. Phaser's package ships the installed version's own, in `frontend/node_modules/phaser/skills/`, and `phaser-core` now sends an agent there. Step 1 had found eleven of the copies never read and the other nine read by one or two agents each.
  - **`angular-new-app`,** 4.3 KB. Nothing here runs `ng new`: a new game starts as a copy of one.
  - **Snake's, Sudoku's, Minesweeper's and the site's testing skills,** 19.7 KB, and **five of the Solitaire Collection's six,** 31.8 KB. Each toured code whose doc comments say the same. What an agent would get wrong without them is now 13 rules in those workspaces' own `AGENTS.md` files, in place of the nine bullets that sent it to a skill. The 18 `AGENTS.md` files hold 41.2 KB with them, where they held 38.8, and the largest workspace's is still Asteroid Breaker's, 2.2 KB of its 8.
- **`angular-developer` stays,** the one vendored skill left, 9.7 KB with 37 reference files of 136 KB. It says how a framework is used, which your rule keeps. Step 1 found it read whole by one agent of the 825 and in part by a few more, and you kept it.
- **Checking each claim against the code found about two dozen wrong.** An agent following the skill would have met each as a compile error, a failed command or a wrong belief. Among them: `fz.glass()` requires a `$blur`; `readVersioned()` and `writeVersioned()` are `LocalStorageService`'s methods, not exports; Asteroid Breaker's scene specs start with `startBoard()`, not `runScene()`; Minesweeper announces "Opened 12 squares.", not "Revealed"; no template uses `aria-live="assertive"`; and Chrome's DevTools MCP server is configured by nothing in the repository. Each commit's message lists its own.
- **The reviews caught what the pruning dropped.** Each reviewer read the old skill against the new and looked for a step, a trap or a name that nothing else says. Across the ten commits they made 40 findings: seven in Asteroid Breaker's two skills, the three places a round brick is taken by hand in Brick Breaker, five names in `fuzzley-ui`'s tables, the trigger words several descriptions had lost, and, of the rules written into the workspaces' files, three worded wider than the code. All but two were taken, which is why `fuzzley-ui` ends at 36.7 KB and not the 32.7 its agent left. `multi-agent-build`'s description stays as it was written, and the Solitaire Collection's Undo, below, is the code's to mend.
- **What an agent starts with,** measured as before ([`data/after-skills-trial.txt`](data/after-skills-trial.txt)):

  | A worker, as in a build            | After the `AGENTS.md` cut |    Now |
  | ---------------------------------- | ------------------------: | -----: |
  | First request                      |                    24,745 | 23,129 |
  | After one file of Snake            |                    37,847 | 36,859 |
  | After one file of Asteroid Breaker |                    39,632 | 37,855 |

  In tokens. The saving is small because the skill list was at its cap of 29,900 characters before and is at 28,900 now. The repository's skills take 5,200 characters of it where they took 15,100, and the room they gave up went to your account's 13 skills, 12 of which the cap had cut to their names and which are now listed in full, 9,500 characters. What the step buys is in the list's content: every skill of the repository's is listed with its description, where three were named only, and the skills an agent reads whole are smaller, by 30 to 46% for the games' and `add-solitaire-game`.

- **Rules the agents found in the skills that no `AGENTS.md` stated,** sorted by your answer:
  - **Two apply to most sessions that touch the UI, and moved to `frontend/AGENTS.md`,** each leaving its skill: an icon-only button has one name, its `title` or an `aria-label` and never both saying the same; and a palette's roles are read, and nothing branches on a palette's id. The reviewer's definition gained both.
  - **Five are how one task is done, and stay in their skills:** a scene lets go of whatever it follows as it ends, and hears keys through `onKeyDown()` and `onKeyUp()` (`phaser-core`); everything a library shares carries the `fz` prefix (`fuzzley-ui`'s "Changing a library"); a field added to Asteroid Breaker's `RunState` joins `ownOf()` and `BEGUN_OWN`; and a shipped Brick Breaker level keeps its `id`, with a redraw raising its `layout`. `frontend/games/AGENTS.md` now names `phaser-core` for whoever writes or changes a scene, since nothing in the games' layer sent an agent there once the games' own files were cut.
  - **One was an agent's own finding, in no skill,** and is left out: the Solitaire Collection stores a game in play with its piles' ids. `frontend/AGENTS.md` already says an id stored under a key outlives the code.
- **Two faults in the code, found on the way and since fixed.** Seventeen buttons and links, in seven templates, carried an `aria-label` and a `title` that said the same. Each keeps its `title`, which names the fifteen that are an icon alone; the Solitaire Collection's Undo and Restart are named by the word they show. And the Solitaire Collection's Undo was dimmed with `disabled`, where `web-game-accessibility` asks for `aria-disabled`, which it now has.
- **It cost $80.15 at list prices,** by this session's logs: the eight pruning agents $69.95 in 552 requests, where the 14 that cut the `AGENTS.md` files cost $55.28, and the ten reviews $10.20, where that cut's seven cost $6.49. So it cost more than the cut, for a smaller saving in every request.
- **The stage has cost about $166 so far,** which is over what this plan gave it: the pilot's $7.76, the cut's $61.77 with its reviews, this step's $80.15 and the replay's $16.36. That is 8.5% of a week's allowance, where the plan put the stage at 4 to 7%, and its review alone at $60 to $100.

**The replay, run again.** "Nothing found is lost" was this stage's check on the cut. The set's cases check out commits from before it, so a new way of reviewing, `agent-cut`, gives each case the rules as `main` had them after it, at d0a596dc: the `commit-reviewer` definition as merged, and a brief whose rules a helper quoted from the `AGENTS.md` files and skills of that commit. `/measure replay quote --rules-from` is new in the plugin for this, and the brief tells the reviewer its checkout is older than the rules and how to read one at the newer commit. It ran over the 25 cases once and the last five twice, as `agent-high` had.

| A review                            | Before the cut | After it |
| ----------------------------------- | -------------: | -------: |
| Planted defects found               |       32 of 32 | 32 of 32 |
| Findings (median)                   |              3 |        3 |
| Findings on a clean change (median) |              2 |        3 |
| Cost (median)                       |          $0.31 |    $0.33 |
| Minutes (median)                    |            1.2 |      1.4 |
| Tool calls (median)                 |              8 |        8 |
| Context at its peak (median)        |         35,500 |   35,200 |
| Output tokens (median)              |          7,100 |    8,100 |

- **Nothing found before was lost.** Every planted defect was found again, of every kind.
- **One case's rule was gone, and its defect was still found.** Case 21 colors an icon's bar with the accent, against "An icon takes the text's color.", which the cut took out of `@fz/ui`'s file because the icon component's own doc comment says it. Both reviews found the fault from the component.
- **What it cannot show.** One review of a case is one sample. The helper wrote each quote with the planted lines in front of it, though not told of them, as before. And the quotes were taken before step 5, so this is a check on the cut of the `AGENTS.md` files and says nothing of the skills' pruning. The next build's reviews and its finishing audit are what test that.
- **It cost $16.36 at list prices:** $11.28 for the 30 reviews and $5.08 for the 25 briefs' quotes, about 20 cents a case where a few cents had been expected.

**The after-figure (Nov 22),** from [the stage 6 build](#stage-6-the-first-measured-build), which ran with the cut and the pruned skills in place. [`data/bug-reports-and-aimed-serve/extras.txt`](data/bug-reports-and-aimed-serve/extras.txt) and [`standing.txt`](data/bug-reports-and-aimed-serve/standing.txt) hold it, with the baseline's own beside them in [`extras-baseline.txt`](data/bug-reports-and-aimed-serve/extras-baseline.txt).

- **What the harness loaded for a worker,** over its whole log, fell from 46k tokens of instruction files to 11k at the median. For a reviewer it loaded none.
- **Every `AGENTS.md` together** is 42.5 KB, at the build's start and at its end alike: it added to none. [`landed.txt`](data/bug-reports-and-aimed-serve/landed.txt) counts it, and 41.9 KB at this stage's last commit, before two changes of other work. The build's 96 agents' loads and whole reads of the files come to 0.2 million tokens, where the eight efforts' 825 agents' came to 22.6 million: some 2,000 an agent against 27,000.
- **A worker's context at its first edit** is 204k, against the 200k hoped for and the baseline's 265k. `AGENTS.md` files were 3% of what it read on the way, where they were 11%.
- **A subagent's first request did not shrink.** A worker's is 67k, where 40k was hoped for and the baseline had 52k. Two parts make it up:
  - **What it reads from the cache as it starts** went from 35,010 tokens to 47,691, the same figure for 11 of the 15 workers. That part is what the agents of a type share, so it is not a brief, and the lists the harness attaches, the skills' among them, are in the other part. The logs do not hold what is in it. It is most likely not the repository's: the file an agent of the repository starts with, the root `CLAUDE.md` with the `.agents/AGENTS.md` it takes in, is 12.3 KB, about 5k tokens at the audit's 2.5 characters a token, and was 15.4 KB during the uplift ([`landed.txt`](data/bug-reports-and-aimed-serve/landed.txt)), so it shrank while this part grew by 12.7k. Claude Code went from 2.1.325 to 2.1.330 between the two builds.
  - **Its own part** went from 17k to 20k, with a brief of 9,100 characters where the baseline's was 4,200, which stage 4's skill asks for.

  A `commit-reviewer` starts at 7k.

- **Skills are still reached by name.** `commit-review-process` was read whole by 15 agents, `multi-agent-build` whole by 5 and in lines by 15, and `player-text` whole by 34. The Skill tool was called 22 times, where the eight efforts called it twice.
- **The build gives no sign that the cut cost it.** Its reviews, its finishing check and CI are under [stage 6](#stage-6-the-first-measured-build). The two faults its finish found are in pieces the build itself made, which no rule from before could have named.

**What is left of this stage.** Nothing of its own. The first request's shared part is on stage 6's list to look at again.

**Seen on the way.** One spec failed twice in a full run on Nov 21, each time by the last digits of a number: Asteroid Breaker's `src/scene/flourishes.spec.ts`, once on "fans a held hit's sparks back the way the shot came, from where it struck" and once on "rests the field within 0.3 s of the blow", with every other suite running beside it. Run alone it passed, three times in three. This stage changed nothing under that game's scene or `@fz/phaser`.

## What this plan leaves out

The audit considered and set aside: fewer reviews of code, fast mode, a longer cache for subagents, a lower compaction threshold and more than five workers. This plan leaves them out too.

## What the stages use of a week

| Stage | Model usage (est.)                           |
| ----- | -------------------------------------------- |
| 1, 2  | Under 1% each                                |
| 3     | 3.3% spent, on the replay arms               |
| 4, 5  | About 1% each                                |
| 6     | 18.7% for the build, 0.3% a commit           |
| 7     | 3 to 5% for the review, 1 to 2% for the cuts |

A week's allowance comes to about $1,960 at list prices, good to a sixth either way.

## As built

- **Stage 1 (Nov 21).** `commit-review-process` names one check, `yarn verify:changed`, and starts its reviewer at `high` effort. The command queues itself, one run at a time across the repository's worktrees, after the timings showed that four at once fail on time limits or run the machine out of memory. Its figures are under [stage 1](#stage-1-one-check-a-commit-each-in-its-turn).
- **Stage 1, timed again (Dec 6).** The queue stays at one run, since a run that reaches a shared library fills the machine and two light runs gain nothing on half of it each. A run that reaches no workspace waits in a queue of its own, beside the run that holds the machine.
- **Stage 2 (Nov 21).** An author commits a checked change, starts its review in the background and keeps working, with two reports out at most. It answers each in an `amend!` commit and squashes those in before the work lands. `merge-to-main` lands no `amend!` and pushes with no review out. The plugin counts the `amend!` commits. The trial is under [stage 2](#stage-2-reviews-in-the-background).
- **Stage 3 (Nov 21).** A review is a `commit-reviewer`, an agent type defined in `.agents/agents/commit-reviewer.md` and linked into `.claude/agents/` by `link-claude-skills.mjs`, which links it into one more folder only when run with `--also-in <folder>`. It holds the repository's rules itself, reads with the shell alone, and runs on Opus at `high`. The author's brief gives what the change is for and the rules that bear on it, quoted in 300 words at most. On the replay set's 25 cases it found every planted defect at half the present review's cost. The figures are under [stage 3](#stage-3-a-commit-reviewer-agent-type-and-its-effort).
- **Stage 4 (Nov 21).** The `multi-agent-build` skill holds how a build by several agents runs: packages of three to nine commits, four fresh workers at once in worktrees of their own, a brief that quotes its package's part of the plan, one queued check a commit, no work logs, and a landing by a rebase, a check and a fast-forward. Against the Brick Breaker uplift's plan it leaves 58 of the 177 lines of the two sections every plan copied. What it decided is under [stage 4](#stage-4-a-skill-for-how-a-build-runs).
- **Stage 5 (Nov 21).** `/measure watch <name>` prints a build's state from any session: its orchestrator, each unfinished agent with the hung ones first, the newest commit and the week. It is worked out from the logs when asked, with the two endings a log does not show noted by their hooks. A connector's call now has ten minutes, by `MCP_TOOL_TIMEOUT` in the settings file. The three planted outages and what each read as are under [stage 5](#stage-5-a-builds-state-to-check-by-hand).
- **Stage 6 (Nov 22).** The bug-reports build was the first measured: sixteen workers, 63 commits landed in 6.9 hours, $338 at list prices and about 18.7% of a week. Against the Brick Breaker uplift, a worker's commit cost $3.42 where it cost $7.90 and took 13.3 minutes where it took 26.5, and a review cost $0.53 where it cost $2.47. Requests with one tool call, a worker's mean context and its first request did not move. The finishing check found two faults that reviews had passed, and CI passed. Reviews by halves were dropped. What it showed and what it cannot is under [stage 6](#stage-6-the-first-measured-build).
- **Stage 7 (Nov 21).** The 18 `AGENTS.md` files hold instructions alone, 42.5 KB where they held 560.5, each kept to a budget by `yarn lint`. The 48 skills became 18, each with a description of 400 characters at most. Two plugins left your account. In the build of Nov 22 the harness loaded a worker with 11k tokens of instruction files where it had loaded 46k. The cuts and what they cost are under [stage 7](#stage-7-the-standing-docs-skills-and-plugins).
