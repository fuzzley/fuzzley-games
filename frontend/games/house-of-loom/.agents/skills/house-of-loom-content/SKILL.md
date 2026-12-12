---
name: house-of-loom-content
description: What adding or changing a thing worn, a room thing, a request, a guest, a sound or a kind of wish takes in Liana's House of Loom: catalog records, drawings, visit JSON, sounds, player text and pinned baselines. Triggers on: frontend/games/house-of-loom new thing, room thing, request, guest, kind of wish, WARDROBE, ROOM_THINGS, start.json.
---

# Adding to Liana's House of Loom

What each addition to the game takes. How the specs run, and what to do when
the goldens or the report fail, are the
[`house-of-loom-testing`](../house-of-loom-testing/SKILL.md) skill's. Paths
are relative to `frontend/games/house-of-loom/`, where the game's commands
run.

## Ownership and Pinned Baselines

Every addition belongs in the live game and its pinned baselines, updated in
one commit at the owner's word:

1. **Ownership invariants.** Each wardrobe tile is owned once, either from
   the start (`src/rules/catalog/start.json`) or as one request's gift
   (`src/rules/visits/data/set-*.json`), held by `wardrobe.spec.ts`. A room thing
   is owned from the start unless a guest gives it
   (`src/rules/visits/data/guests.json`).
2. **Pinned baselines.** Catalogs, visit digests, solver metrics, surprise
   rolls, room motions, art marks/views and sound measures are pinned under
   `src/rules/visits/golden/`, `src/testing/fixtures/` and
   `tools/sounds/measures.json`. When adding or changing content, update the
   affected baselines deliberately, verify with `yarn report:visits` that
   every visit is still granted in full, check each moved value as the
   testing skill's "Pinned Baselines and Generated Files" says, and name
   what moved, and what it was checked against, in the commit's body.

## A Thing Worn

1. **Its record:** add its id to `THING_IDS` and its record to `WARDROBE`
   (`src/rules/catalog/wardrobe.ts`), in shelf order, with its name, slot,
   styles and default dye (and `presses` / `fitted` for a hat).
2. **Its drawing:** add it to its slot's file in `src/view/art/wardrobe/`
   (`hats.ts` to `seats.ts`) on `src/view/art/kit.ts`. The slot's spec holds
   it to pinned mark baselines in `src/testing/fixtures/art_marks.json` in
   every dye on both reference palettes, and `things.spec.ts` holds its view
   to `src/testing/fixtures/art_views.json`.
3. **Its words:** its name, which its tile, the announcer and a gift's card
   show, is player text, written with the `player-text` skill.
4. **Its sound:** none of its own. A thing sounds its slot's (`hat-on`,
   `hat-off` and the rest of `SOUND_NAMES`, `src/view/sounds/sounds.ts`),
   a clinger `cling` and `cling-off`.
5. **Where a player gets it:** add its id to `src/rules/catalog/start.json`
   or as a request's gift in `src/rules/visits/data/set-*.json`, and update the
   pinned catalog and progression baselines in
   `src/testing/fixtures/catalogs.json`, `surprise.json`, `solver.json`,
   `src/rules/visits/golden/judged.json` and `report_tables.json`.

A cut, a pattern or a backdrop takes the same path through its catalog
(`src/rules/catalog/cuts.ts`, `patterns.ts`, `backdrops.ts`) and drawing
(`src/view/art/doll_cuts.ts`, `src/view/art/doll_patterns.ts`,
`src/view/art/backdrops.ts`), and its sound is its kind's, `cut`, `pattern` or
`backdrop`.

## A Room Thing

1. **Its record:** add its id to `ROOM_THING_IDS` and its record to
   `ROOM_THINGS` (`src/rules/catalog/room_things.ts`), with its answer to a
   tap, which all but the walls and the floors have: how it moves, its
   sound, what flies from it, its light, and `does`.
2. **Its view** in `ROOM_VIEWS` (`src/view/art/room/views.ts`), which the
   moments read without loading the house's art, and **its drawing** in its
   spot's file in `src/view/art/room/` (`walls.ts`, `floors.ts`,
   `windows.ts`, `wall.ts` for the wall, `above.ts`, `rugs.ts`,
   `furniture.ts` for the big spot, `corner.ts`), built on `kit.ts` and the
   spot's own helpers (`shell_kit.ts`, `floor_kit.ts`).
3. **Its words:** its name and `does`, which the announcer says after the
   name ("Braided rug. It ripples."), both player text.
4. **Its sound:** one of `ANSWER_SOUNDS`, in `room_things.ts`, or a new
   one, below.
5. **Where a player gets it:** `src/rules/catalog/start.json`'s `roomThings`,
   or a guest's gift in `src/rules/visits/data/guests.json`, updating the pinned
   baselines in `src/testing/fixtures/` and `src/rules/visits/golden/`.

## A Sound

A thing's sound is one the game already has, except for a room thing that
answers in a new way. To add a new sound:

1. add its name to `SOUND_NAMES` (`src/view/sounds/sounds.ts`) in the sprite's
   order, and for an answer to `ANSWER_SOUNDS`;
2. add its description to `PLAYS` in `tools/sound-lab/plays.ts`, in
   `SOUND_NAMES` order;
3. write its recipe on `@fz/dev/synth` in its group's module under
   `tools/sounds/` (an answer's in `tools/sounds/answers.mjs`);
4. pin its baseline measures in `tools/sounds/measures.json`, in `SOUND_NAMES`
   order;
5. run `yarn build:sounds` to rebuild the sprite, as the
   `house-of-loom-testing` skill says.

## A Request

1. **In its set's JSON (`src/rules/visits/data/set-*.json`):** its words (`name`,
   `says`, `thanks`, and a secret wish's `hint`), its 3 wishes, the look it
   arrives in, what it keeps, the photo it brings and its gift
   (`{ "kind": "item" | "cut" | "pattern" | "backdrop", "id": "<id>", "name": "<name>" }`).
   Every word is player text; keep `says` concise (at most 34 words) and
   `thanks` short enough to fit a gift card's 2 lines.
2. **Its id is its name's slug,** and a player's progress keeps its stars
   by it (`request:<id>`), so renaming an existing request drops every
   player's stars for it.
3. **Strict reading:** `src/rules/visits/data/visit_files.ts` reads a visit
   strictly, so any new field must be taught to its reader. A new set's file
   is imported in `src/rules/visits/data/sets.ts`, in play order, and named in
   `visit_files.spec.ts`' `SETS`.
4. **Its time:** each visit adds to `sim`, which is to stay under 60 s on
   one worker on CI's runner. Time
   `yarn vitest run --project sim --maxWorkers 1` and say it in the
   commit's body.
5. **What plays it by name:** the specs' visits in `src/testing/visits.ts`,
   among them the storyboards', and the stored games of
   `tools/stored_game.mjs` that `check:layout` and `capture:screenshots`
   take up, whose specs fail once it no longer plays as they say.

## A Guest

As a request, in `src/rules/visits/data/guests.json`: its `id`, which a player's
progress keeps its stars by (`guest:<id>`), its words (`name`, `says`,
`thanks`), the look it arrives in, its 3 wishes for the guest room, and its
gift, a room thing (`{ "kind": "room", "id": "<id>", "name": "<name>" }`).
Run `yarn report:visits` and update `src/rules/visits/golden/judged.json`,
`report_tables.json` and `src/testing/fixtures/`.

## A Kind of Wish

Add its type in `src/rules/judge/wishes.ts` (in the JSON's shape), its
reader in `src/rules/judge/read_wishes.ts`, its grant in `lookGrants()`
(`src/rules/judge/look_wishes.ts`) or `roomGrants()`
(`src/rules/judge/room_wishes.ts`), `MINDS` or `ROOM_MINDS`
(`src/rules/judge/minds.ts`) where a visitor minds seeing it broken, the
solver's `lookNearness()` (`src/testing/look_solver.ts`) or `roomNearness()`
(`src/testing/room_solver.ts`), focused `pure` specs, and inside/outside edge lines in
`src/rules/visits/golden/judged.json`. Lint asks for its case in each
`switch`.

## Specs That Count

Some specs count the catalogs, the sounds and the visits by hand, and
change with an addition: `wardrobe.spec.ts`, `start.spec.ts` and
`room_things.spec.ts` in `src/rules/catalog/`; `requests.spec.ts`,
`guests.spec.ts` and `visits.spec.ts` in `src/rules/visits/`;
`hats.spec.ts`, `glasses.spec.ts` and `face.spec.ts` in
`src/view/art/wardrobe/`; `src/view/sounds/sounds.spec.ts`;
`src/testing/golden.spec.ts`; pinned baselines under `src/testing/fixtures/`
(`art_marks.json`, `art_views.json`, `catalogs.json`, `solver.json`,
`surprise.json`, `room_motion.json`); and
`src/app/front_door/front_door.component.spec.ts`. So do comments no
check reads, in `wardrobe.ts`, `room_things.ts`, `sounds.ts` and
`src/app/front_door/front_door.component.ts`.
