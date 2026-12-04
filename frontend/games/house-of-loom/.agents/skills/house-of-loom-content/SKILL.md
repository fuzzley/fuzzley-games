---
name: house-of-loom-content
description: What adding or changing a thing worn, a room thing, a request or a guest takes in Liana's House of Loom: the design's files and scripts first, then the game's record, its art and the art's parity, its words, its sound and the design's files copied. Triggers on: frontend/games/house-of-loom new thing, room thing, request, guest, kind of wish, WARDROBE, ROOM_THINGS, start.json, requests.mjs.
---

# Adding to Liana's House of Loom

What each addition to the game takes. How the specs run, and what to do when the
goldens, the report or a drawing's parity fails, are the
[`house-of-loom-testing`](../house-of-loom-testing/SKILL.md) skill's. Paths are
relative to `frontend/games/house-of-loom/`, where the game's commands run, but
for the design's, under `docs/archive/fuzz-dress-up/`, whose scripts run from
the repository's root.

## The Design First

A thing worn, a room thing, a request and a guest are the design's before
they are the game's: the game's catalogs, drawings and visits are held to
the design's files by specs that read them. So each is made in the
design, at the owner's word, and its scripts are run before the game
takes it in.

1. **Its code in the design:**
   - a thing worn in `docs/archive/fuzz-dress-up/art/wardrobe.mjs`: its drawing
     in its slot's list (`HATS` to `SEATS`), with its id, name, slot, styles and
     dye, and for a hat its `press` and whether it is `fitted`;
   - a room thing in `docs/archive/fuzz-dress-up/art/room-plan.mjs`, its record
     in `CATALOG` and its answer to a tap in `ANSWERS`, and its drawing in
     `docs/archive/fuzz-dress-up/art/decor-shell.mjs` (walls, floors, windows,
     the wall and above) or `docs/archive/fuzz-dress-up/art/decor-floor.mjs`
     (rugs, furniture and corners);
   - a request in its set's `requests` in
     `docs/archive/fuzz-dress-up/requests/requests.mjs`, and a guest in `GUESTS`
     in `docs/archive/fuzz-dress-up/requests/guests.mjs`.
2. **Where a player gets it.** Each tile of the wardrobe is owned once,
   from the start (`START` in `requests.mjs`) or as one request's gift,
   which the sketch's report checks. A room thing is owned from the start
   unless a guest gives it.
3. **The design's scripts,** each that reads what changed, in the order of
   design.md's "Regenerating": `docs/archive/fuzz-dress-up/art/make-art.mjs`
   (the sheets, and each drawing's SVG in
   `docs/archive/fuzz-dress-up/art/svg/`),
   `docs/archive/fuzz-dress-up/requests/build.mjs` (`start.json`, each set's
   JSON, `guests.json`, and every word a visitor says in `requests.md` and
   `guests.md`), `docs/archive/fuzz-dress-up/sketch/report.mjs` (`results.md`;
   it exits with 1 at a draft's fault or a visit it can't grant in full),
   `docs/archive/fuzz-dress-up/sketch/golden.mjs` (the game's
   `src/rules/visits/golden/judged.json`), then
   `docs/archive/fuzz-dress-up/sketch/build-page.mjs` and
   `docs/archive/fuzz-dress-up/mocks/make-mocks.mjs`, whose page and mocks play
   the sketch. Read each diff: a thing a player owns moves the random players'
   draws from then on, and so the report and the goldens.

The game then takes it in, below, and the specs that read what the scripts
wrote hold it: the goldens and the report pass unchanged where the port is
right.

## A Thing Worn

1. **Its record:** its id in `THING_IDS` and its record in `WARDROBE`
   (`src/rules/catalog/wardrobe.ts`), in the design's order, which
   `wardrobe.spec.ts` holds to `wardrobe.mjs`.
2. **Its drawing,** ported line for line into its slot's file in
   `src/view/art/wardrobe/` (`hats.ts` to `seats.ts`) on
   `src/view/art/kit.ts`, the design's kit function for function. The
   slot's spec holds it to the design's mark for mark, in every dye on
   both palettes.
3. **Its parity:** `yarn art:parity <slot>-<id>`, its file's name in
   `docs/archive/fuzz-dress-up/art/svg/`, as the `house-of-loom-testing` skill
   says.
4. **Its words:** its name, which its tile, the announcer and a gift's card
   show, is player text, written in the design with the `player-text`
   skill.
5. **Its sound:** none of its own. A thing sounds its slot's (`hat-on`,
   `hat-off` and the rest of `SOUND_NAMES`, `src/view/sounds/sounds.ts`),
   a clinger `cling` and `cling-off`.
6. **Where a player gets it:** the design's `start.json` copied over
   `src/rules/catalog/start.json`, or its request's set over its file in
   `src/rules/visits/`, with `cp`, since the design's script lays them out
   as Prettier does and the specs hold them equal.

A cut, a pattern or a backdrop takes the same path from the design's
`CUTS` and `PATTERNS` (`docs/archive/fuzz-dress-up/art/doll.mjs`) or `BACKDROPS`
(`docs/archive/fuzz-dress-up/art/backdrops.mjs`) through its own catalog
(`src/rules/catalog/cuts.ts`, `patterns.ts`, `backdrops.ts`) and drawing
(`src/view/art/doll.ts`, `src/view/art/backdrops.ts`). Its parity is
`cut-<id>` or `backdrop-<id>`, a pattern having no file of its own to be
held to, and its sound its kind's, `cut`, `pattern` or `backdrop`.

## A Room Thing

1. **Its record:** its id in `ROOM_THING_IDS` and its record in
   `ROOM_THINGS` (`src/rules/catalog/room_things.ts`), with its answer to
   a tap, which all but the walls and the floors have: how it moves, its
   sound, what flies from it, its light, and `does`.
   `room_things.spec.ts` holds each to `room-plan.mjs`.
2. **Its view** in `ROOM_VIEWS` (`src/view/art/room/views.ts`), which the
   moments read without loading the house's art, and **its drawing** in its
   spot's file in `src/view/art/room/` (`walls.ts`, `floors.ts`,
   `windows.ts`, `wall.ts` for the wall, `above.ts`, `rugs.ts`,
   `furniture.ts` for the big spot, `corner.ts`), ported on the kit and
   the spot's own helpers (`shell_kit.ts`, `floor_kit.ts`).
3. **Its parity:** `yarn art:parity room-<spot>-<id>`, as a thing worn's.
4. **Its words:** its name and `does`, which the announcer says after the
   name ("Braided rug. It ripples."), both player text, written in the
   design.
5. **Its sound:** one of `ANSWER_SOUNDS`, in `room_things.ts`, or a new
   one, below.
6. **Where a player gets it:** `start.json`'s room things, or a guest's
   gift in `guests.json`, copied as a thing worn's are.

## A Sound

A thing's sound is one the design already has, but for a room thing that answers
in a new way. A new sound is the design's first: its recipe in
`docs/archive/fuzz-dress-up/sound/sounds.mjs`, made by
`docs/archive/fuzz-dress-up/sound/make-sounds.mjs`, which writes its measures
and the sprite's order. Then, in the game:

1. its name in `SOUND_NAMES` in the sprite's order, and for an answer in
   `ANSWER_SOUNDS`;
2. its recipe written again on `@fz/dev/synth` in its group's module in
   `tools/sounds/` (an answer's in `tools/sounds/answers.mjs`);
3. `yarn build:sounds`, writing the sprite again, as the
   `house-of-loom-testing` skill says.

## A Request

1. **In `requests.mjs`:** its words (`name`, `says`, `thanks`, and a secret
   wish's `hint`), its 3 wishes, whose words the sketch's `wishWords()`
   writes, the look it arrives in, what it keeps, the photo it brings and
   its gift. Every word is player text; the sketch's report refuses a
   request that says more than 34 words or whose thanks overrun a gift's 2
   lines.
2. **Its id is its name's slug,** and a player's progress keeps its stars
   by it (`request:<id>`), so a request renamed in the design drops every
   player's stars for it.
3. **Its set's JSON** copied over the game's in `src/rules/visits/`.
   `visit_files.ts` reads a visit strictly, so a field the design adds is
   one its reader learns. A new set's file is imported in
   `src/rules/visits/sets.ts`, in the order the sets are played, and named
   in `visit_files.spec.ts`' `SETS`.
4. **Its time:** each visit adds to `sim`, which is to stay under 60 s on
   one worker on CI's runner. Time
   `yarn vitest run --project sim --maxWorkers 1` and say it in the
   commit's body.
5. **What plays it by name:** the specs' visits in `src/testing/visits.ts`,
   among them the storyboards', and the stored games of
   `tools/stored_game.mjs` that the layout check and the screenshots take
   up, whose specs fail once it no longer plays as they say.

## A Guest

As a request, in `guests.mjs`: its `id`, which a player's progress keeps
its stars by (`guest:<id>`), its words (`name`, `says`, `thanks`), the look
it arrives in, its 3 wishes for the guest room, each made by `wish()`,
whose words `wordsOf()` writes from what it asks, and its gift, a room
thing (`room:<id>`). `guests.json` is copied over
`src/rules/visits/guests.json`.

## A Kind of Wish

The sketch's first: a look's in `docs/archive/fuzz-dress-up/sketch/rules.mjs`
(its type, `grants()` and `wishWords()`) and its search's `nearness()` in
`solve.mjs`, or a room's in `guests.mjs` (`RoomAsk` and `wordsOf()`) and
`house.mjs` (`roomGrants()`, `nearness()`); `MINDS` or `ROOM_MINDS` in
`docs/archive/fuzz-dress-up/sketch/room/game.mjs` where a visitor minds seeing
it broken; and its edges in `golden.mjs`' `lookEdges()` or `roomEdges()`. Then
the game: its type in `src/rules/judge/wishes.ts`, in the JSON's shape, its
reader in `src/rules/judge/read_wishes.ts`, its grant in `lookGrants()`
(`src/rules/judge/look_wishes.ts`) or `roomGrants()`
(`src/rules/judge/room_wishes.ts`), `MINDS` or `ROOM_MINDS`
(`src/rules/judge/minds.ts`) as the sketch's, and the solver's `lookNearness()`
or `roomNearness()` (`src/testing/solver.ts`). Lint asks for its case in each
`switch`.

## Specs That Count

Some specs count the catalogs, the sounds and the visits by hand, and
change with an addition: `wardrobe.spec.ts`, `start.spec.ts` and
`room_things.spec.ts` in `src/rules/catalog/`; `requests.spec.ts`,
`guests.spec.ts` and `visits.spec.ts` in `src/rules/visits/`;
`src/view/sounds/sounds.spec.ts`; `src/testing/golden.spec.ts` and
`src/testing/design_files.spec.ts`; and
`src/app/front_door/front_door.component.spec.ts`. So do comments no
check reads, in `wardrobe.ts`, `room_things.ts`, `sounds.ts` and
`src/app/front_door/front_door.component.ts`.
