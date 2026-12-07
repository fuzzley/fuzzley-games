# `@fz/game-ui`

Only Angular games take `@fz/game-ui` (`frontend/lib/game-ui/`). Its own rules
are in `frontend/lib/game-ui/AGENTS.md`.
`frontend/games/snake/src/app/bar/bar.component.html` wires a bar with a
choice, Pause, Sound and the overflow menu.

## A game's chrome

- **A game's bar:** `<fz-game-bar>` from `@fz/game-ui/game_bar`, filled through `fzBarTitle`, `fzBarStatus` and `fzBarActions`, its `placement`, `compact` and `home` bound to `GameViewportService`
- **What the bar has no room for:** `<fz-bar-overflow>` from `@fz/game-ui/bar_overflow`, its items given through `withHomeLink(items, barHome)`: `HELP_MENU_ACTION` and `SETTINGS_MENU_ACTION` beside the game's own, and `soundMenuAction()` from `@fz/game-ui/bar_sound`
- **A choice in a game's bar, such as its level:** `<fz-bar-choice>` from `@fz/game-ui/bar_choice`, in `fzBarTitle` in place of a `.fz-badge`; `choose` emits any choice but the one checked, for the app to start a game with, asking first through `ConfirmService`
- **Pause and Sound in a game's bar:** `button[fzBarPause]` from `@fz/game-ui/bar_pause`, given the run's `outcome` and `fitsLabel`, the app handing the board back the focus on `resumeRun`; `button[fzBarSound]` from `@fz/game-ui/bar_sound`, given `soundOn`
- **The title, figures and actions in a game's bar:** The bar's mixins, in the game's toolkit (`@use "../styles" as *;`): `bar-title`, `bar-figures` and `bar-actions`; then, in the host's state that calls for them, `bar-figures-inline`, `bar-figures-paired` and `bar-figures-stacked`
- **A game's page around its bar:** `game-ui.game-frame` at the top of the app's own stylesheet, as in `frontend/games/minesweeper/src/app/app.component.scss`, with the host's `compact` class and `data-bar` bound to `GameViewportService`
- **A game's shape: compact, upright, what fits its bar:** `GameViewportService` from `@fz/game-ui/viewport` in code; `below()`, `from()`, `compact`, `phone-portrait`, `phone-landscape` and `short-rail` in a stylesheet; `@fz/game-ui/breakpoints` without Angular
- **A game that pauses when the player looks away:** `[fzPlayRoom]` from `@fz/game-ui/play_room` on the element holding the board and the controls whose keys steer it: `away` emits `"focus"`, `"hidden"` or `"turned"`, for the app to pause
- **A sheet a game raises over its room by itself:** `[fzRoomSheet]` from `@fz/game-ui/play_room` on the sheet, such as a result rising after the last move: the focus it takes isn't the player looking away
- **A game's board taking the keys again after a dialog:** `refocusWhenUncovered(board, runs)` from `@fz/game-ui/play_room`, called in the app's constructor, with no list of the game's dialogs
- **A game's settings drawer:** `<fz-settings-drawer>` from `@fz/game-ui/settings_drawer`, given `open` and asking through `closed`; the stylesheet of the game's settings component styles what it projects with `setting-fields` (through the game's toolkit, forwarding `@fz/style`); it holds the live region `AnnouncerService` speaks through while it is open, so a game's settings add none
- **Less motion: as the player chose, else the system:** `lessMotionOf(chosen, allowsMotion)` from `@fz/game-ui/motion`, the player's choice or, until they make one, what `GameViewportService` says; `<fz-less-motion-setting>` in the drawer, given `on` and emitting `changed`, with the line under it projected in the game's own words
- **CSS motion keeping to a game's Less motion:** `followLessMotion(lessMotion)` from `@fz/game-ui/motion`, in the app's constructor: the root wears `data-fz-less-motion`, under which `@fz/game-ui/global` stills motion
- **Which version of a game is running:** `<fz-build-info>` from `@fz/game-ui/build_info`, which the settings drawer shows at its bottom, from `BUILD_INFO`: null in a spec, which provides a `BuildInfo` of its own to see the line
- **A game's debug menu, in development and at `?debug`:** `DEBUG_MENU` from `@fz/game-ui/debug_menu` for whether to offer it, `onDemandDebugMenu()` (with `MENU_FAILED_WORDS`) to load the drawer's debug menu chunk on demand with its bindings, `createTuning(tuned)` for the numbers it tunes, `TuningSlider` (re-exported from `@fz/core/tuning`), and `<fz-debug-tuning>` below the settings in the drawer, as in `frontend/games/brick-fuzz-pop/src/app/debug/`
- **Loading a card the bar opens on demand:** `barCardOpening()` (returning a `BarCardOpening` for a `BarCard`, with optional `bindings`) and `goBackWhileLoading()` (with `PASSING_KEYS`) from `@fz/game-ui/bar_card`, dropping the pending opening on Escape or leaving the bar while the chunk loads
- **A game's How to play:** `<fz-help-dialog>` and `HELP_FAILED_WORDS` from `@fz/game-ui/help_dialog`, given `open` and asking through `closed`; `<fz-help-catalog>` and `helpEntries()` from `@fz/game-ui/help_catalog` for its lists of what a field holds
- **A game's Levels dialog: each set's levels and stars:** `<fz-levels>` from `@fz/game-ui/levels`, given its `intro`, the paragraphs under its heading, its `levels` (`ListedLevel`s), each one's `LevelMark` by id, the `current` level, `mostStars` and the `figure` a tile's best is called; it emits `chosen` and `closed`
- **A level's tile, drawn by the game itself:** `<ng-template fzLevelTile let-level>` inside `<fz-levels>` (`LevelTileDirective`), drawn in each level's button, which stays the dialog's, handed the level as an `OfferedLevel`, `id` and all; what it draws names the button, in the game's styles
- **A note at the end of a set's heading:** `<ng-template fzLevelSetNote let-set>` inside `<fz-levels>` (`LevelSetNoteDirective`), read after the set's name, beside its heading, so it says in words what an icon shows; handed the set as an `OfferedSet`, in the game's styles
- **How far each level is played, as the dialog shows it:** `levelMarksOf(levels, cleared, records, markOf, everyOpen?)` from `@fz/game-ui/levels`, from the progress and the game's records, each read by its `markOf()`, every level open while `everyOpen` is set
- **A game's progress through its levels, kept by key:** `StoredProgress` from `@fz/game-ui/levels`, which a game's service extends, handing it a `StoredAt` (its key and version, from `@fz/ui/storage`) and its levels: `cleared`, `isOpen(level)`, `recordCleared(id)` and `clear()`
- **A game's clock:** `StopwatchService` from `@fz/game-ui/stopwatch`: whole seconds, counted only while the page is in view; `formatClock()` from the same entry writes them as "2:13"
- **Where a game's seeds are drawn from:** `GAME_RANDOM` from `@fz/game-ui/random`: `Math.random` unless a spec provides a source of its own, as one that plays to a known end does
- **A game's run paused, gone on and started at its keys:** `RunLifecycle` from `@fz/game-ui/run_lifecycle`, which a game's `GameService` extends, as in `frontend/games/snake/src/app/play/game.service.ts`, calling `began()` as each run begins and `mayLoseRun()` before one in progress is lost, with `speedQuestion(name)` for a run at another speed
- **A game's Report a bug, with its state and a picture:** A `BugReportSource`, its `title` and `tag` (`bb1`), provided as `BUG_REPORT_SOURCE` from `@fz/game-ui/bug_report` in `main.ts`, and one `<fz-bug-report-dialog [touch]>` in the root template, or beside `<fz-settings-drawer>` where a game loads its settings on demand; the drawer shows Report a bug, and `REPORT_PICTURE` takes the picture, with `PageCaptureService`
- **A game's Clear history, which asks first:** `provideGameHistory(lost, ...stores)` from `@fz/game-ui/history` in `main.ts`, `lost` the sentence the question says is lost in, each store a `HistoryStore` whose `clear()` forgets it, emptied in the order given; or `GAME_HISTORY` provided as a `GameHistory` of the game's own; the drawer then shows `<fz-clear-history-button>` above the version
- **A reported state loaded back into the game:** `<fz-bug-report-loader (loaded)>` from `@fz/game-ui/bug_report`, in the game's debug menu, shown only at `DEBUG_MENU`, with a line of the game's own projected under its field
- **A game's state packed into text, or read back:** `packState()` and `unpackState()` from `@fz/game-ui/bug_report`; a Node script imports `frontend/lib/game-ui/src/bug_report/packed.ts` itself, which imports nothing, as `frontend/tools/read-report.mjs` does

## For specs (`testing`)

Helpers live in `@fz/game-ui/testing` (`frontend/lib/game-ui/src/testing/`).
The `angular-testing` skill says how Angular specs use them.

- **Fake viewport for a game's specs:** `installFakeViewport()` (re-exported from `@fz/ui/testing`) from `@fz/game-ui/testing`, beside the viewport service it answers
- **Driving the game bar's menus in a spec:** `barChoice()`, `chooseInBar()` and `openBarMenu()` from `@fz/game-ui/testing`
- **Packing and awaiting a bug report's state in jsdom:** `installCompressionStreams()` from `@fz/game-ui/testing`, called at a spec file's top or in a describe, since jsdom has no compression streams (it takes off every stubbed global after each test, so such a spec stubs its own in a test or a `beforeEach`); `REPORT_WAIT` gives a `vi.waitFor()` on such a report 3 s, since `vi.waitFor()` gives up after 1 s (which a busy runner's gzip can take) and reads none of Testing Library's settings
- **Skipping snapdom capture in a game's specs:** `provideReportPicture()` from `@fz/game-ui/testing`, given to each test in the setup file of a game that takes reports, since snapdom can't draw a page in jsdom and fails slowly enough to time a spec out
