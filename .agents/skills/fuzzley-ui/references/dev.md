# `@fz/dev`

Every workspace's checks, builds and `tools/` scripts share `@fz/dev`
(`frontend/lib/dev/`), and nothing here reaches an app's bundle. Its own rules
are in `frontend/lib/dev/AGENTS.md`. Each piece's doc comment says what it
takes and what it does.

## Presets and build tooling

- **ESLint presets and import fences:** `typescript()`, `angular()`, `templates()` (accepts optional `elementsContentAllowList` added to `fzBarPause`/`fzBarSound`), `tests()`, `phaser()`, `exactMath()`, `gameRules()`, `pureTestingHelpers()` (standalone `src/testing/**/*.ts` Angular-type-only fence, placed before `phaserGameLayers()`), `phaserGameLayers()` and `scripts()` from `@fz/dev/eslint`
- **Vitest presets and coverage floors:** `angularTests()` (accepts optional `define`, and `shared` folders beside `pure` and `sim` in its `projects`, where `pure`, `sim` and `shared` may also name single `.ts` files), `nodeTests()`, `angularSpecs()`, `nodeSpecs()`, `coverage()`, `jointFloor()`, `workers()`, `rootSettings()` and `phaserFromCommonJs()` from `@fz/dev/vitest`
- **Reporting tests that run near their time limit:** `SlowTests` from `@fz/dev/slow-tests`
- **Vite game config and Angular plugins:** `gameConfig()` (accepts optional `soundLab?: boolean | SoundLabOptions`), `angularPlugins()`, `componentStylesheets()`, `watchLibraries()` and `PHASER_CHUNK` from `@fz/dev/vite`
- **Stamping a build's commit and time into a page:** `buildStamp()`, `stampPage()`, `stampTags()`, `commitHash()` and `STAMP_META` from `@fz/dev/build-info`
- **Writing and checking a game's `game.json` manifest:** `gameManifest()`, `GAME_MANIFEST`, `isGameManifest()` and `isGameEntry()` from `@fz/dev/game-manifest`
- **Shared TypeScript configs and TypeScript 7 runner:** `@fz/dev/tsconfig/base.json`, `@fz/dev/tsconfig/angular.json` and `@fz/dev/tsconfig/scripts.json`, with the `tsc7` binary in `frontend/lib/dev/bin/tsc7.mjs`

## Headless Chrome, layout and screenshots

- **Driving headless Chrome over DevTools:** `withChrome()`, `withPage()`, `findChrome()`, `DevToolsConnection`, `Page`, `DevToolsLostError` and `COMMAND_TIMEOUT_MS` from `@fz/dev/chrome`
- **Checking a game's layout across viewports and rotations:** `runLayoutScript()`, `checkLayout()`, `checkPhaserLayout()`, `checkTurns()`, `whenAllSettle()`, `namedLayoutProblems()`, `inspectButtonSizes()`, `liesInside()`, `liesOver()`, `watchPage()`, `servePreview()`, `SHAPES`, `SMALLEST`, `TURNS`, `shapesAt()`, `PHASER_CHECKED_AT`, `PHASER_CANVAS_READY`, `sidePanelDeck()`, `SIDE_PANEL_LEAST_PX`, `SIDE_PANEL_GAP_PX`, `dispatchPhaserKey()`, `pressPhaserKey()` and `clickResumeButton()` from `@fz/dev/layout` (with optional `helpers` on `LayoutCheck` and `BeforeLoad`, and `act` on `LayoutCheck` for a real key press before a page is inspected)
- **Checking a game's bug report end to end in headless Chrome:** `runReportCheck()`, `checkGame()`, `gamesTakingReports()`, `issueFields()`, `linkProblems()`, `measuredLine()`, `reportProblems()`, `buildWithVite()`, `BUDGET_MS`, `BUDGET_BYTES`, `DEFAULT_REPORT_PORT`, `REPORT_VIEWPORTS` and `CHECK_REPORT_PAGE_HELPERS` from `@fz/dev/check-report`
- **Checking a wall game's field, bar title and Coming next panel:** `WALL_FIELD`, `WALL_LAYOUT_HELPERS`, `inspectBarTitle()`, `inspectComingNext()`, `inspectWallField()`, `keepWallState()`, `wallPassBefore()` and `wallLayoutCheck()` from `@fz/dev/wall-layout`
- **Inspecting a Phaser board in the page or reading its rects:** `inspectPhaserBoard()`, `inspectPhaserDeck()`, `describePhaserPage()`, `readRect()`, `readNamedRects()`, `sidePanelDeck()`, `SIDE_PANEL_LEAST_PX`, `SIDE_PANEL_GAP_PX`, `PHASER_CANVAS_READY`, `PHASER_CANVAS_FAILED` and `PHASER_CANVAS_SETTLED` from `@fz/dev/board-page`
- **Self-contained browser page helpers for steady frames, Phaser keys and Resume:** `steadyFrames()`, `holdSteadyFrames()`, `STEADY_FRAME_MS`, `dispatchPhaserKey()`, `pressPhaserKey()` and `clickResumeButton()` from `@fz/dev/page-helpers` (re-exported by `@fz/dev/screenshots`, with key/Resume helpers also on `@fz/dev/layout`)
- **Capturing site previews, thumbnails and game screenshots:** `runScreenshotScript()`, `keepShot()`, `writeImage()`, `writeSiteImages()`, `siteImagesFolder()`, `describeImage()`, `thumbRegionAround()`, `setUpPage()`, `settled()`, `takenUpBoard()`, `steadyFrames()`, `holdSteadyFrames()`, `STEADY_FRAME_MS`, `dispatchPhaserKey()`, `pressPhaserKey()`, `clickResumeButton()`, `SCREENSHOT_VIEWPORT`, `SITE_IMAGES` and `UNCHANGED_LEVELS` from `@fz/dev/screenshots`

## Scripts, sounds and verification

- **CLI parsing, output, storage seeding and Vite module loading for Node scripts:** `readArgs()`, `misread()`, `readCount()`, `setIdsOf()`, `levelsOfSet()`, `isStop()`, `stopWith()`, `wrapped()`, `onCi()`, `importThroughVite()`, `loadGameExport()`, `versionedJson()`, `storedRun()`, `storedEntries()` and `CONSOLE` from `@fz/dev/script`
- **Printing autopilot wave or level reports:** `printReport()`, `readSeeds()`, `timeOf()`, `middleAndMost()`, `SEED_STRIDE` and `SEEDS_OPTION` from `@fz/dev/report`
- **Building, packing and encoding a game's sound sprite:** `writeSoundSprite()`, `packSoundSprite()`, `renderSoundSprite()`, `encodeSprite()`, `endedByGap()`, `takeNames()`, `spritemapOf()`, `SAMPLE_RATE`, `glide()`, `envelope()`, `thud()`, `note()`, `withBurst()`, `looped()` and `arpeggio()` from `@fz/dev/sounds`
- **Running a game's `yarn build:sounds` of recipes made with `@fz/dev/synth`:** `runSoundBuild()` from `@fz/dev/sounds`, handed the command line and the game's `SoundBuild`, data its `tools/build-sounds.mjs` exports: its recipes (each a `SoundRecipe`), how it finishes each, its WAV and sprite folders and its `Encoding`; it writes each sound's WAV, packs the sprite with `builtSpriteOf()`, and ships it beside its map and its WAV's digest, in `SPRITE_DIGEST`
- **Offline sound synthesis in Node:** `osc()`, `fm()`, `noise()`, `modes()`, `pluck()`, `perc()`, `adsr()`, `glide()`, `arc()`, `riseAndFall()`, `lfo()`, `filter()`, `onePole()`, `mix()`, `gain()`, `fade()`, `reverb()`, `wav()` and `seeded()` from `@fz/dev/synth`; struck materials `crack()`, `knock()`, `thump()`, `grit()`, `rubble()`, `slivers()`, `crackle()` and `clank()`; fuzzball voice `sing()`, `along()` and `MOUTHS`; music `degree()`, `note()`, `pitch()`, `PENTATONIC`, `CHAIN_CENTS` and `centsOf()`
- **Serving and mounting a game's dev-only sound lab:** `soundLab()`, `SOUND_LAB_PATH` and `soundLabHtml()` from `@fz/dev/sound-lab`, paired with `mountSoundLab()`, `LabPlayer`, `Takes` and `playableUrl()` from `@fz/dev/sound-lab-page`
- **Running workspace scripts, `verify:changed` and the cross-worktree queue:** `runTestsScript()`, `workspacesWithScript()`, `declaredWorkspaces()`, `runInLanes()`, `runCommand()`, `printedRun()`, `timesTable()` and `compileCached()` from `@fz/dev/workspaces`; `runVerifyChanged()`, `changedSince()`, `reachOf()`, `tasksOf()` and `runTasks()` from `@fz/dev/verify`; `waitForTurn()`, `withTurn()`, `waitInQueue()`, `queueFolder()`, `rootQueueFolder()`, `waitingWords()` and `waitedWords()` from `@fz/dev/queue`
- **Stopping Vite dev and preview servers from this checkout:** `runStopServers()`, `findDevServers()`, `isDevServer()`, `isLauncher()`, `listProcesses()`, `listLinuxProcesses()`, `parseWindowsProcesses()`, `parseLinuxProc()`, `parsePsOutput()`, `isRunning()`, `killAll()` and `waitForExit()` from `@fz/dev/stop-servers`
- **Running mutation passes and certifying levels on worker threads:** `runMutants()`, `readMutants()`, `runUntil()`, `MUTANT_LIMIT_MS` and `PASS_LIMIT_MS` from `@fz/dev/mutants`; `certifyLevels()` (accepts pluggable `artifacts` in `CertifyIo`), `certify()`, `solveOnThreads()` (takes any jobs that name a level), `poolOf()`, `serveJobs()`, `loadCertifyApi()`, `jobsOf()`, `readDepths()`, `readCommandLine()`, `certificatesText()`, `jsonFileText()`, `sorted()`, `workspaceFiles()`, `readCertifyJson()`, `perSetArtifacts()` and `defaultCertifyArtifacts()` from `@fz/dev/certify`

## For specs

### Public `tools/` spec helpers

Exported by `@fz/dev` entries for workspace `tools/*.spec.ts`, board, layout
and sound specs:

- **Capturing a script's output in `tools/*.spec.ts`:** `recordingPrinter()` from `@fz/dev/script` returns a `RecordingPrinter` that records `print` and `printError` lines in place of `CONSOLE`
- **Standing in for `ffmpeg` in sound-build specs:** `fakeFfmpeg` and `missingFfmpeg` (typed `RunProgram`) from `@fz/dev/sounds`, handed to `encodeSprite()` or `runSoundBuild()`
- **Holding a game's checked-in sound sprite to its recipes in `tools/build-sounds.spec.ts`:** `changedSpriteFiles()` from `@fz/dev/sounds` names the files (each a `SpriteFile`) `writeSoundSprite()` would change in a folder to write a rendered sprite there, none where it matches to the byte
- **Holding the sprite `runSoundBuild()` shipped to a game's recipes in `tools/build-sounds.spec.ts`:** `builtSpriteOf()` from `@fz/dev/sounds` packs the sounds of the game's `SoundBuild` as the build does (a `BuiltSprite`), `changedBuiltFiles()` names the files (each a `BuiltFile`) the build would change to ship it, its map or its WAV's digest, none where it matches to the byte, and `spriteDigestOf()` writes such a digest
- **Reading a Phaser board's written rectangles and ready selector without loading Vite or Chrome:** `readRect()`, `readNamedRects()` and `PHASER_CANVAS_READY` (also re-exported by `@fz/dev/layout`) from `@fz/dev/board-page`, which imports nothing
- **Holding a game's field layout to the checked viewports:** `SHAPES`, `SMALLEST` and `shapesAt()` from `@fz/dev/layout`
- **Holding a game's sounds to the measures it pins of them in `tools/build-sounds.spec.ts`:** `measuredSounds()` from `@fz/dev/sounds` finishes each recipe of the game's `SoundBuild` and returns it as a `MeasuredSound`: its length, its peak, its level, where its energy lies, and what the game's `measures.json` pins of it (its `SoundMeasures`, and whatever else a game pins); `soundNamed()` finds one by name
- **Measuring synthesized audio in sound specs:** `measure()`, `loudness()` (its peak, and its level over its loudest 50 ms and over the whole of it, alone), `amplitudeAt()`, `loudestNoteOf()` (of some notes, the one it rings loudest), `seam()`, `spectrum()` and `frames()` from `@fz/dev/synth`
- **Holding a sound's energy under, over or between frequencies in sound specs:** `energyShares()` from `@fz/dev/synth` reads its power by one transform over its whole length, and returns an `EnergyShares` whose `under()`, `over()` and `between()` give its share under a frequency, over one, and from one to another, both in it, and whose `centroid` is where its energy centers
- **Holding detune ladders, report seeds, queue messages and build stamps across specs:** `centsOf()` and `CHAIN_CENTS` from `@fz/dev/synth`, `SEED_STRIDE` from `@fz/dev/report`, `waitingWords()` and `waitedWords()` from `@fz/dev/queue`, and `commitHash()` and `stampTags()` from `@fz/dev/build-info`

### Internal `@fz/dev` spec helpers

Unexported helpers kept inside `frontend/lib/dev/src/testing/` for `@fz/dev`'s
own specs alone:

- **Standing in for Chrome's DevTools socket in `@fz/dev`'s own specs:** `FakeBrowser`, `NEVER`, `VIEWPORT` and `stepsTaken()` in `frontend/lib/dev/src/testing/fake_browser.ts` (not exported by `frontend/lib/dev/package.json`; used only by `@fz/dev`'s own Chrome, board-page, layout and screenshot specs)
- **Linting synthetic workspaces in `@fz/dev`'s own ESLint preset specs:** `lint()`, `fencePatternsOf()`, `FENCE`, `FIRST_LINT_TIMEOUT_MS`, `PHASER_TYPES` and `READS_GLOBAL_PHASER` in `frontend/lib/dev/src/testing/eslint_harness.ts` (not exported by `frontend/lib/dev/package.json`; used only by `@fz/dev`'s own ESLint preset specs)
- **Standing in for Web Audio and `fetch` in `@fz/dev`'s own sound-lab specs:** `installAudioHarness()`, `FakeAudioNode`, `FakeGainNode`, `FakeStereoPannerNode`, `FakeCompressorNode`, `FakeAudioBuffer`, `FakeSourceNode` and `FakeAudioContext` in `frontend/lib/dev/src/testing/fake_audio.ts` (not exported by `frontend/lib/dev/package.json`; used only by `@fz/dev`'s own sound-lab specs)
