# `@fz/core`

A game's code with no framework — its rules above all — takes `@fz/core`
(`frontend/lib/core/`). Its own rules are in `frontend/lib/core/AGENTS.md`.
Each piece's doc comment says what it takes and what it does.

## A game's rules and view

- **A seeded random, a new seed, a shuffle, a draw:** `createRandom(seed)`, `randomSeed()`, `shuffled()` and `drawFrom(items, random)`, an item drawn from a list, from `@fz/core/random`; `drawAt(seed, n)` for the nth draw with none before it, and `nextDraw(field)` for the next of a field that keeps its seed and how many it has drawn (`Draws`), so a saved field draws on as it would have
- **A design sketch's seeded numbers, bit for bit:** `createXorshift(seed)` from `@fz/core/random`, the sketches' 32-bit xorshift; `xorshiftSeed(seed)` and `nextXorshift(state)` for its bare states, as dice rolled by remainder take them
- **A seed of its own for each level, wave or what is drawn:** `mixSeed(seed, n, stream)` from `@fz/core/random`, in the stream named for what it seeds, never `seed ^ Math.imul(n, …)` by hand; a new use takes a stream of its own, so the old ones keep their numbers
- **A draw that keeps its place whatever else a move drew:** `hashOf(a, b, c, d)` from `@fz/core/random`, a whole number below 2³² from four, one of them a salt named for what it draws; `hashShareOf(a, b, c, d)` for a share from 0 up to 1, `hashOf()`'s number over 2³²
- **A new run's id and seed, past any run taken up:** `RunNumbers` from `@fz/core/run_numbers`, made with `@fz/game-ui/random`'s `GAME_RANDOM`: `next()` for each new run, `takeUp(id)` for a run taken up from a save, so no new run's id meets it
- **A game's levels numbered from its sets, found by number:** `levelsOf(sets)` from `@fz/core/levels`, each set a `LevelSet` and each level a `NumberedLevel<S, D>`; `levelAt(levels, level)`, which throws for a number the game has no level of, and `levelIdOf(levels, level)` for its id
- **The levels a run may start at, those cleared as stored:** `isOpen(levels, cleared, level)` and `clearedOf(value, levels)` from `@fz/core/levels`, over a game's levels typed as `IdentifiedLevel`s, each by its `data.id`: the first, any cleared and the one after each
- **A run's stages and the keys every game shares:** `RunStage`, `RunCommand` and `RUN_KEYS` from `@fz/core/run`, for the rules and the view too: a game spreads `RUN_KEYS` into its own keys; `isUnderWay()` and `hasEnded()` read a stage
- **A game that moves in fixed steps:** `createStepper(stepMs, maxStepsPerFrame)` from `@fz/core/clock`, bound once, as in `frontend/games/brick-breaker/src/rules/stepper.ts`: its `stepsIn(ms)` keeps a timer in steps, and its `createClock()` makes the clock that `advanceClock(clock, deltaMs)` moves on each frame
- **What happened in a step, for the scene and shell:** `EventLog` from `@fz/core/event_log`: its writer fills the record `next()` hands it, and each reader visits what is new with `forEachSince()`, then keeps `latest`; a reader holds the log as an `EventLogView`, adding none
- **A field moved on by a frame's time, its events heard once:** `FieldPlay` from `@fz/core/field_play`, which a game extends and makes for each field, as in `frontend/games/brick-breaker/src/view/level_play.ts`
- **A wait counted in frames' time, such as before a card:** `Countdown` from `@fz/core/clock`: `start()` it, then `count(deltaMs, markMs)` each frame, which says once that the mark is reached
- **A shell's own sounds, such as a card's or a button's, for its scene to play:** `SoundQueue` from `@fz/core/sound_queue`, which the game's `GameService` holds: `add()` as one is asked for, `take()` once a frame
- **Many events' sounds, once a frame, at their highest:** `FrameSounds` from `@fz/core/frame_sounds`, made from the sprite's names: `hear()` each event's, `playEach()` once a frame
- **How each of a sprite's sounds plays in the mix:** `SoundMix` from `@fz/core/sound_mix`, each sound's family, level and takes, which `@fz/phaser/sound`'s `SpritePlayer` plays by
- **A note's rise up a ladder, such as a chain's or a rally's:** `ladderCentsOf(note, ladder)` from `@fz/core/note_ladder`, in cents for a play's detune, over the game's own ladder or the sound kit's, `CHAIN_CENTS`
- **A flourish's records, each played in turn:** `Turns` from `@fz/core/turns`: `play(x, y, now)` starts the next and returns it for the painter to fill in, and the painter draws `all` each frame, so a flourish makes nothing as it plays
- **Points, counts and lists as a player reads them:** `formatPoints()` ("4,250"), `count()` ("2 hints"), `listed()` ("a, b and c") and `ordinal()` ("22nd") from `@fz/core/format`
- **A value read back from storage, edited or cut short:** `@fz/core/json`'s `isRecord()`, `isWhole()`, `isCount()`, `isFiniteNumber()`, `booleanOr()` and `countOr()`, each with a fallback, `listOf()` for a list read item by item, `isListOf()` for one kept as it is and `knownIdsOf()` for a saved list of ids kept to those still known; `@fz/core/records`' `isOneOf()` and `isKeyOf()`
- **A best kept by id and key, as each level's at each speed:** `CountsById` from `@fz/core/json`, read with `countsByIdOf()`, raised with `withHigherCount()`
- **A data file's key that its type doesn't name:** `unknownKey()` from `@fz/core/json`, against known keys typed `Readonly<Record<keyof Data, true>>`, so a key the type gains must be listed
- **The error a bug report's reader throws for a part it won't take:** `untrustedPart(part)` from `@fz/core/json`, the part named by its path, such as `game.tray`
- **A part of a bug report's state read as a record of known keys:** `trustedRecord(value, known, path?)` from `@fz/core/json`, the path left out for the state itself, which throws for a value that isn't a record, or for the first key it doesn't know, named by its path as `untrustedPart()` names one
- **A catalog's ids, typed as its own:** `keysOf()` from `@fz/core/records`, in the order the catalog writes them, and `recordOf()` for a record with an entry for each
- **A list's item at a place the code worked out:** `itemAt()` from `@fz/core/records`, which throws a `RangeError` for a place the list hasn't, rather than handing back undefined
- **A value's earlier states, for the player's Undo:** `UndoSteps<T>` from `@fz/core/undo`, frozen, for the rules to keep in their state: `stepsOf(depth)` holds none, keeping at most `depth`; `withStep(steps, state)` adds the state a change leaves, the oldest dropped past it; `stepBack(steps)` gives the latest and the rest, or null
- **What of a record storage keeps:** `pick()` from `@fz/core/records`, under a tuple of the keys play changes, `as const satisfies readonly (keyof T)[]`
- **A key pressed, as a game reads it:** `KeyPress` from `@fz/core/keys`, the part of a `KeyboardEvent` a key's meaning depends on, for code that takes no event itself, such as a view
- **A key pressed with Ctrl, Alt or Meta, the browser's:** `isShortcut()` from `@fz/core/keys`, in a scene's keys and a shell's alike, before the game reads the key
- **The keys a game steers by while they are held:** `HeldKeys` from `@fz/core/keys`, made with what each `event.code` steers; `axis()` takes the way pressed last while both are held
- **A thing drawn between two steps, or a flourish over time:** `lerp()` and `clamp()` from `@fz/core/math`, and `shareDone()` with its curves, `easeOutCubic()` and `fadeAlpha()`
- **A swell, a flare, a ring or a shake over its time:** `easeOutBack()`, `swellScale()`, `flareScale()` and `ringScale()` from `@fz/core/motion`, each of a share done, from `SWELL`, `FLARE_FROM` and `RING_FROM`; `shakeOf(sinceMs, lengthMs, most, fade, into)` writes a shake, dying away by its `fade`, into a `Shift`
- **A wobble dying away, or a settle past its end and back:** `wobbleAt(done, swings)` and `settleAt(done, swings)` from `@fz/core/motion`, each of a share done: a wobble from 0, out and back, dying away to 0, as a soft thing does after it lands, and a settle from 0, past 1 and back, dying away toward 1, swinging `swings` times over its time
- **Whether a blinking cue shows, a time into its blinking:** `blinkShows(elapsedMs, periodMs)` from `@fz/core/motion`, at most `MOST_BLINKS_A_SECOND` a second
- **Whether a thing with an id, such as a fuzzball's eyes, is mid-blink at a moment:** `isMidBlink(id, ms, timing)` from `@fz/core/motion`, each blink's moment drawn from the id and the time with `hashShareOf()`, by a `BlinkTiming`: its `blinkMs`, and the least and most time between blinks, `blinkLeastMs` and `blinkMostMs`
- **A number moved over time by its keys, as a timeline plays:** `Key<E>` and `valueAt(from, keys, ms, ease)` from `@fz/core/keyframes`: each key that has started moves it on from where the one before left it, by the game's own easings, handed in as `ease(easing, done)`; `byStart()` puts the keys, or any list, in the order they start
- **The easings several games name alike, for their keys and flourishes:** `SHARED_EASE` from `@fz/core/easing`, `linear` and `out` (`easeOutCubic()`), each an `Ease` of a share done, which a game whose keys name easings spreads into its own table beside those only it has
- **The score the next life comes at, every so many points:** `nextMarkAfter(score, first, every)` from `@fz/core/math`
- **A streak's or a chain's multiplier, and its tiers:** `multiplierAt(count, tiers)` from `@fz/core/math`, over the game's ladder, listed from the highest, `as const satisfies readonly MultiplierTier[]`; `tierWords(tiers, noun)` from `@fz/core/format` words it for How to play
- **A board of squares, each known by its column and row or by its index in one flat list:** `Square`, `GridSize`, `indexOf()` and `squareOf()` from `@fz/core/grid`; `neighborsOf()` for the four that touch a square, always right, left, down and up; `rowsOf()` and `columnsOf()` for its lines of indices, and `isOnGrid()`
- **A ball that can't pass through what it meets:** `sweepFace()`, `sweepCorner()` and `sweepPoint()` from `@fz/core/sweep`: the share of a `Move` at which it first touches, else `MISSED`; `exposureOf()` for which of a box's sides a grid leaves exposed
- **A debug menu's slider definition, shared by views and shells:** `TuningSlider<Id>` from `@fz/core/tuning`
- **A debug menu's sliders and words for a feel spread over files:** `feelWords(feel)` from `@fz/core/tuning`, made once from a `TunedFeel` that names the design's numbers, its `FeelFile`s, each slider's name, how far a slider runs, which numbers are a share of a whole and which count, and, for each design's number to lie on a step, a `placeOf` from `lastPlaceOf()`: its `sliderOf()` gives a number's slider, `writtenOf()` a number to its slider's step, and `tuningLines()` the lines of the files a tuning would replace; `roundedTo(value, step)` rounds a number to a power of ten's places, and throws a `RangeError` for any other step

## For specs (`testing`)

- **A spec that plays a game a frame at a time:** `playUntil()`, `playFor()` and `FRAME_MS` from `@fz/core/testing`
- **A spec whose games are all dealt from one seed:** `dealing(seed)` from `@fz/core/testing`, given as `GAME_RANDOM`
- **What an event log holds past a serial, as copies a spec may keep:** `eventsSince(log, serial)` from `@fz/core/testing`
- **A spec file that plays the variant it is named for:** `variantOfSpec(import.meta.filename, variants, folder)` from `@fz/core/testing`
- **How long a slow spec may take, and a benchmark's times:** `SIM_TIMEOUT_MS` from `@fz/core/testing`, for a `sim` test or a `pure` search that can run long; `sortedTimes()`, `quantile()` and `described()`, a benchmark's times read at their median and 99th percentile
