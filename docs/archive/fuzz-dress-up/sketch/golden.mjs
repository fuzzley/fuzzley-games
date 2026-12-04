/**
 * Writes the judge's goldens: the sketch's own `judge()` and `judgeRoom()`
 * over looks and rooms drawn at random and made at each wish's edge, which
 * the game's judge is held to, answer for answer.
 *
 * `node docs/archive/fuzz-dress-up/sketch/golden.mjs`, from the repository's
 * root, writes from scratch the game's `src/rules/visits/golden/judged.json`:
 * for each request, 300 looks its random dresser draws from the wardrobe a
 * player has on reaching it, and for each of its wishes a look made to sit just
 * inside the wish and one just outside; for each guest, 300 rooms its random
 * decorator draws from the room things a player has by then, and each of its
 * wishes' edges the same way. Each look or room is a line of text, as
 * `lookLine()` and `roomLine()` write it, after the sketch's answer.
 */

/** @import { Look, Worn } from "../art/look.mjs" */
/** @import { Decor, Placed, Spot } from "../art/room-plan.mjs" */
/** @import { Item, Style } from "../art/wardrobe.mjs" */
/** @import { Guest, RoomWish } from "../requests/guests.mjs" */
/** @import { PlainWish, Request } from "./rules.mjs" */
/** @import { Printer } from "../../../../frontend/lib/dev/src/script.ts" */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  CONSOLE,
  isStop,
  readArgs,
  stopWith,
} from "../../../../frontend/lib/dev/src/script.ts";
import { BACKDROPS } from "../art/backdrops.mjs";
import { CUTS, PATTERNS } from "../art/doll.mjs";
import { seeded } from "../art/kit.mjs";
import { CLING_SPOTS } from "../art/look.mjs";
import { ROOM_THING, thingsIn } from "../art/room.mjs";
import { SPOT_ORDER } from "../art/room-plan.mjs";
import { ITEM, ITEMS } from "../art/wardrobe.mjs";
import { GUESTS } from "../requests/guests.mjs";
import { REQUESTS } from "../requests/requests.mjs";
import { tidy } from "../tidy.mjs";
import {
  GUEST_ROOM,
  LOOSE_SPOTS,
  decorHave,
  judgeRoom,
  newHouse,
  randomDecor,
  roomGrants,
} from "./house.mjs";
import { WORN_SLOTS, grants, judge } from "./rules.mjs";
import { DYES, randomLook, wardrobeAt } from "./solve.mjs";

/** How many looks a request's random dresser draws, and how many rooms a guest's random decorator does. */
export const DRAWN = 300;

/** The file the goldens are written to. */
const JUDGED = join(
  import.meta.dirname,
  "../../../../frontend/games/house-of-loom/src/rules/visits/golden/judged.json",
);

const USAGE = `Usage: node docs/archive/fuzz-dress-up/sketch/golden.mjs

Judges looks and rooms with the sketch's judge() and judgeRoom(), drawn at
random and made at each wish's edge, and writes them with the sketch's
answers, from scratch, to
frontend/games/house-of-loom/src/rules/visits/golden/judged.json.

  -h, --help  Show this message`;

/**
 * @typedef {{granted: boolean[], stars: number}} Answer What the sketch's
 *   judge says of a look or a room: which wishes it grants, and its stars.
 */

/**
 * @typedef {object} Edges A look or a room made to sit just inside a wish,
 *   and one just outside it, each a golden line.
 * @property {string} inside
 * @property {string} outside
 */

/**
 * @typedef {object} Judged The goldens, as `judged.json` holds them.
 * @property {{id: string, looks: string[], edges: Edges[]}[]} requests
 * @property {{id: string, rooms: string[], edges: Edges[]}[]} guests
 */

/**
 * Writes the sketch's answer as a golden line starts it: a digit for each
 * wish, 1 where it is granted, then the stars.
 *
 * @param {Answer} answer
 * @returns {string}
 */
function answerWords({ granted, stars }) {
  return `${granted.map((one) => (one ? "1" : "0")).join("")} ${stars}`;
}

/**
 * Writes a thing worn or placed: its id, then its dye after a slash where
 * it was given one.
 *
 * @param {{id: string, dye?: string}} thing
 * @returns {string}
 */
function thingWords({ id, dye }) {
  return dye === undefined ? id : `${id}/${dye}`;
}

/**
 * The parts of a look a golden line writes.
 *
 * @type {readonly string[]}
 */
const LOOK_KEYS = [
  "cut",
  "dye",
  "pattern",
  "second",
  "charge",
  ...WORN_SLOTS,
  "clingers",
  "backdrop",
];

/**
 * Writes a look judged as a golden line, its parts after the sketch's
 * answer, each after a bar: its fur, its cut, dye, pattern (and the
 * pattern's second dye after a slash, where it has one) and charge; the
 * things it wears, each its slot and the thing, by commas; its clingers, by
 * commas, in the order they stuck; and its backdrop. `-` is a part that
 * holds nothing.
 *
 * @example lookLine(look, answer) // "101 2 | curly pink tips/violet 3 | hat partyHat, face freckles/gold | bow, bow | beach"
 * @param {Look} look
 * @param {Answer} answer
 * @returns {string}
 * @throws {Error} Where the line would not read back as the look: a part
 *   it lacks or doesn't write, or a clinger stuck other than in the place
 *   its turn fills.
 */
export function lookLine(look, answer) {
  const { cut, dye, pattern, second, charge, clingers, backdrop } = look;
  const unwritten = Object.keys(look).find((key) => !LOOK_KEYS.includes(key));
  if (unwritten !== undefined) {
    throw new Error(`A golden line doesn't write a look's ${unwritten}.`);
  }
  if ([cut, dye, pattern, charge, clingers, backdrop].includes(undefined)) {
    throw new Error(`A golden look lacks a part: ${JSON.stringify(look)}.`);
  }
  clingers?.forEach((clinger, at) => {
    const { at: angle, out, turn } = CLING_SPOTS[at];
    if (clinger.at !== angle || clinger.out !== out || clinger.turn !== turn) {
      throw new Error(`A golden look's clinger ${at} isn't in its place.`);
    }
  });
  const fur = `${cut} ${dye} ${second === undefined ? pattern : `${pattern}/${second}`} ${charge}`;
  const worn = WORN_SLOTS.flatMap((slot) => {
    const thing = look[slot];
    return thing === undefined ? [] : [`${slot} ${thingWords(thing)}`];
  });
  return [
    answerWords(answer),
    fur,
    worn.join(", ") || "-",
    (clingers ?? []).map(thingWords).join(", ") || "-",
    backdrop,
  ].join(" | ");
}

/**
 * Writes a room judged as a golden line: the sketch's answer, then after a
 * bar each spot that holds something, back to front, its spot and the
 * thing, by commas.
 *
 * @example roomLine(decor, answer) // "011 2 | walls paint/blue, floor boards, rug braided"
 * @param {Decor} decor
 * @param {Answer} answer
 * @returns {string}
 * @throws {Error} Where the line would not read back as the room: a spot
 *   it doesn't know, or a light, on or off.
 */
export function roomLine(decor, answer) {
  const unknown = Object.keys(decor).find(
    (spot) => !SPOT_ORDER.includes(/** @type {Spot} */ (spot)),
  );
  if (unknown !== undefined) throw new Error(`A room has no spot ${unknown}.`);
  const placed = SPOT_ORDER.flatMap((spot) => {
    const thing = decor[spot];
    if (thing?.lit !== undefined) {
      throw new Error("A golden line doesn't write a light.");
    }
    return thing === undefined ? [] : [`${spot} ${thingWords(thing)}`];
  });
  return `${answerWords(answer)} | ${placed.join(", ")}`;
}

/**
 * Returns the first thing of the wardrobe worn in a slot.
 *
 * @param {Item["slot"]} slot
 * @returns {Worn}
 * @throws {Error} Where the wardrobe has nothing for the slot.
 */
function firstIn(slot) {
  const item = ITEMS.find((one) => one.slot === slot);
  if (item === undefined) throw new Error(`The wardrobe has no ${slot}.`);
  return { id: item.id };
}

/**
 * Returns the dye after one in the dyes' order, so it is another.
 *
 * @param {string} dye
 * @returns {string}
 */
function nextDye(dye) {
  return DYES[(DYES.indexOf(dye) + 1) % DYES.length];
}

/**
 * Returns a charge beside one, so it is another.
 *
 * @param {number} charge
 * @returns {number}
 */
function nextCharge(charge) {
  return charge === 3 ? 2 : charge + 1;
}

/**
 * Returns the first cut of the design's that isn't one.
 *
 * @param {string} cut
 * @returns {string}
 */
function otherCut(cut) {
  return Object.keys(CUTS).find((id) => id !== cut) ?? cut;
}

/**
 * Returns the first backdrop of the design's that has a style, or that
 * hasn't, and isn't one to leave out.
 *
 * @param {(styles: readonly string[]) => boolean} test
 * @param {string} [not]
 * @returns {string}
 */
function backdropWhere(test, not) {
  return (
    Object.values(BACKDROPS).find(
      (backdrop) => test(backdrop.styles) && backdrop.id !== not,
    )?.id ?? "plain"
  );
}

/**
 * Returns a thing as worn, its id and its dye where it was given one, out of
 * its place in the fur where it is a clinger.
 *
 * @param {{id: string, dye?: string}} thing
 * @returns {Worn}
 */
function asWorn({ id, dye }) {
  return dye === undefined ? { id } : { id, dye };
}

/**
 * Returns things stuck in the fur in the order given, each in the place its
 * turn fills.
 *
 * @param {readonly Worn[]} things
 * @returns {NonNullable<Look["clingers"]>}
 */
function clung(things) {
  return things.map((thing, at) => ({ ...asWorn(thing), ...CLING_SPOTS[at] }));
}

/**
 * Returns a look with slots of its emptied.
 *
 * @param {Look} look
 * @param {readonly string[]} slots
 * @returns {Look}
 */
function without(look, slots) {
  return /** @type {Look} */ (
    Object.fromEntries(
      Object.entries(look).filter(([key]) => !slots.includes(key)),
    )
  );
}

/**
 * Returns a look's fur and backdrop, wearing nothing.
 *
 * @param {Look} look
 * @returns {Look}
 */
function stripped(look) {
  return { ...without(look, WORN_SLOTS), clingers: [] };
}

/**
 * Returns the things a look wears, in its slots' order, then its clingers.
 *
 * @param {Look} look
 * @returns {Worn[]}
 */
function wornBy(look) {
  return [
    ...WORN_SLOTS.flatMap((slot) => {
      const thing = look[slot];
      return thing === undefined ? [] : [asWorn(thing)];
    }),
    ...(look.clingers ?? []).map(asWorn),
  ];
}

/**
 * Returns a look wearing things besides its own, each in its slot in place
 * of what was there, a clinger stuck after those stuck already.
 *
 * @param {Look} look
 * @param {readonly Worn[]} things
 * @returns {Look}
 */
function wearing(look, things) {
  /** @type {Look} */
  const worn = { ...look };
  const stuck = (look.clingers ?? []).map(asWorn);
  for (const thing of things) {
    const { slot } = ITEM[thing.id];
    if (slot === "clinger") stuck.push(thing);
    else worn[slot] = asWorn(thing);
  }
  return { ...worn, clingers: clung(stuck) };
}

/**
 * Returns a look with each thing it wears changed by a function, its
 * clingers in their places.
 *
 * @param {Look} look
 * @param {(thing: Worn) => Worn | undefined} change Returns the thing
 *   changed, or none to take it off.
 * @returns {Look}
 */
function changed(look, change) {
  /** @type {Look} */
  const out = { ...without(look, WORN_SLOTS) };
  for (const slot of WORN_SLOTS) {
    const thing = look[slot];
    const now = thing === undefined ? undefined : change(asWorn(thing));
    if (now !== undefined) out[slot] = now;
  }
  const stuck = (look.clingers ?? []).flatMap((clinger) => {
    const now = change(asWorn(clinger));
    return now === undefined ? [] : [now];
  });
  return { ...out, clingers: clung(stuck) };
}

/**
 * Returns the dye a thing shows: the one it was given, or its own.
 *
 * @param {Worn} thing
 * @returns {string}
 */
function shownDye(thing) {
  return thing.dye ?? ITEM[thing.id].dye;
}

/**
 * Returns the first things of the wardrobe that pass each test in turn, one
 * a test, none in a slot a look or another of them fills but the clingers,
 * so the look can wear every one of them.
 *
 * @param {readonly ((item: Item) => boolean)[]} tests
 * @param {Look} [look] What they are put on, whose slots are taken.
 * @returns {Worn[]}
 * @throws {Error} Where the wardrobe has no such things.
 */
function picked(tests, look) {
  const taken = look === undefined ? [] : wornBy(look);
  /** @type {Worn[]} */
  const things = [];
  for (const test of tests) {
    const item = ITEMS.find(
      (one) =>
        test(one) &&
        ![...taken, ...things].some(
          (thing) =>
            thing.id === one.id ||
            (one.slot !== "clinger" && ITEM[thing.id].slot === one.slot),
        ),
    );
    if (item === undefined) {
      throw new Error("The wardrobe has no such things to wear at once.");
    }
    things.push({ id: item.id });
  }
  return things;
}

/**
 * Returns the first things of the wardrobe that pass a test, as many as
 * asked, as `picked()` takes them.
 *
 * @param {number} count
 * @param {(item: Item) => boolean} [test]
 * @returns {Worn[]}
 */
function firstThings(count, test = () => true) {
  return picked(Array.from({ length: count }, () => test));
}

/**
 * Returns things each given a dye.
 *
 * @param {readonly Worn[]} things
 * @param {string} dye
 * @returns {Worn[]}
 */
function dyed(things, dye) {
  return things.map(({ id }) => ({ id, dye }));
}

/**
 * Returns things with the last given another dye.
 *
 * @param {readonly Worn[]} things
 * @param {string} dye
 * @returns {Worn[]}
 */
function lastDyed(things, dye) {
  return [...things.slice(0, -1), { id: things[things.length - 1].id, dye }];
}

/**
 * Returns whether a thing of the wardrobe has a style.
 *
 * @param {Style} style
 * @returns {(item: Item) => boolean}
 */
function styledAs(style) {
  return (item) => item.styles.includes(style);
}

/**
 * Returns a look made to sit just inside a look's wish, and one just
 * outside it, each from the look the request arrives in, with as little
 * changed as the wish allows: a hat and none, 2 sunny things and 1.
 *
 * @param {PlainWish} wish
 * @param {Request} request
 * @returns {[Look, Look]}
 */
export function lookEdges(wish, request) {
  const came = request.arrives;
  const photo = request.photo ?? came;
  const bare = stripped(came);
  switch (wish.kind) {
    case "slot":
      return [
        { ...came, [wish.slot]: came[wish.slot] ?? firstIn(wish.slot) },
        without(came, [wish.slot]),
      ];
    case "bare": {
      const inside = without(came, wish.slots);
      return [inside, { ...inside, [wish.slots[0]]: firstIn(wish.slots[0]) }];
    }
    case "item": {
      const outside = changed(came, (thing) =>
        thing.id === wish.id ? undefined : thing,
      );
      return [wearing(outside, [{ id: wish.id }]), outside];
    }
    case "style": {
      const things = firstThings(wish.count, styledAs(wish.style));
      return [wearing(bare, things), wearing(bare, things.slice(1))];
    }
    case "both": {
      const [a, b] = wish.styles;
      const has = (/** @type {Item} */ item, /** @type {Style} */ style) =>
        item.styles.includes(style);
      return [
        wearing(bare, picked([(item) => has(item, a) && has(item, b)])),
        wearing(
          bare,
          picked([
            (item) => has(item, a) && !has(item, b),
            (item) => has(item, b) && !has(item, a),
          ]),
        ),
      ];
    }
    case "notStyle": {
      const inside = changed(came, (thing) =>
        ITEM[thing.id].styles.includes(wish.style) ? undefined : thing,
      );
      return [inside, wearing(inside, picked([styledAs(wish.style)], inside))];
    }
    case "only":
      return [wearing(bare, firstThings(1, styledAs(wish.style))), bare];
    case "place":
      return [
        {
          ...came,
          backdrop: backdropWhere((styles) => styles.includes(wish.style)),
        },
        {
          ...came,
          backdrop: backdropWhere((styles) => !styles.includes(wish.style)),
        },
      ];
    case "clingers": {
      const things = firstThings(wish.count, (item) => item.slot === "clinger");
      const unstuck = { ...came, clingers: [] };
      return [wearing(unstuck, things), wearing(unstuck, things.slice(1))];
    }
    case "furDye":
      return [
        { ...came, dye: wish.dye },
        { ...came, dye: nextDye(wish.dye) },
      ];
    case "wornDye": {
      const things = dyed(firstThings(wish.count), wish.dye);
      return [wearing(bare, things), wearing(bare, things.slice(1))];
    }
    case "notDye": {
      const inside = {
        ...changed(came, (thing) =>
          shownDye(thing) === wish.dye
            ? { id: thing.id, dye: nextDye(wish.dye) }
            : thing,
        ),
        dye: came.dye === wish.dye ? nextDye(wish.dye) : came.dye,
        pattern: "plain",
        second: wish.dye,
      };
      return [inside, { ...inside, pattern: PATTERNS[1].id }];
    }
    case "match": {
      const { id } = came[wish.slot] ?? firstIn(wish.slot);
      return [
        { ...came, [wish.slot]: { id, dye: came.dye } },
        { ...came, [wish.slot]: { id, dye: nextDye(came.dye) } },
      ];
    }
    case "matchFur": {
      const things = dyed(firstThings(wish.count), came.dye);
      return [
        wearing(bare, things),
        wearing(bare, lastDyed(things, nextDye(came.dye))),
      ];
    }
    case "allSame": {
      const things = dyed(firstThings(wish.count), DYES[0]);
      return [wearing(bare, things), wearing(bare, lastDyed(things, DYES[1]))];
    }
    case "rainbow": {
      const things = firstThings(wish.count).map(({ id }, at) => ({
        id,
        dye: DYES[at],
      }));
      return [wearing(bare, things), wearing(bare, lastDyed(things, DYES[0]))];
    }
    case "charge":
      return [
        { ...came, charge: wish.is },
        { ...came, charge: nextCharge(wish.is) },
      ];
    case "notCharge":
      return [
        { ...came, charge: nextCharge(wish.is) },
        { ...came, charge: wish.is },
      ];
    case "pattern": {
      const other = PATTERNS.find(
        ({ id }) => id !== "plain" && id !== wish.id,
      )?.id;
      return wish.id === undefined
        ? [
            { ...came, pattern: other },
            { ...came, pattern: "plain" },
          ]
        : [
            { ...came, pattern: wish.id },
            { ...came, pattern: other },
          ];
    }
    case "newCut":
      return [{ ...came, cut: otherCut(came.cut) }, came];
    case "newDye":
      return [{ ...came, dye: nextDye(came.dye) }, came];
    case "newFur": {
      const outside = {
        ...came,
        cut: otherCut(came.cut),
        dye: nextDye(came.dye),
      };
      return [{ ...outside, charge: nextCharge(came.charge) }, outside];
    }
    case "dropped":
      return [bare, wearing(bare, wornBy(came).slice(0, 1))];
    case "allNew": {
      const filled = WORN_SLOTS.filter((slot) => came[slot] !== undefined);
      /** @type {Look} */
      const inside = { ...came };
      for (const slot of filled) {
        const other = ITEMS.find(
          (item) => item.slot === slot && item.id !== came[slot]?.id,
        );
        if (other !== undefined) inside[slot] = { id: other.id };
      }
      const kept = filled[filled.length - 1];
      return [inside, { ...inside, [kept]: came[kept] }];
    }
    case "newPlace":
      return [
        { ...came, backdrop: backdropWhere(() => true, came.backdrop) },
        came,
      ];
    case "atMost": {
      const things = firstThings(wish.count + 1);
      return [wearing(bare, things.slice(1)), wearing(bare, things)];
    }
    case "atLeast": {
      const things = firstThings(wish.count);
      return [wearing(bare, things), wearing(bare, things.slice(1))];
    }
    case "full": {
      const inside = wearing(bare, [
        ...WORN_SLOTS.map(firstIn),
        firstIn("clinger"),
      ]);
      return [inside, { ...inside, clingers: [] }];
    }
    case "copyThings": {
      const copied = /** @type {const} */ (["hat", "glasses", "neck"]);
      /** @type {Look} */
      const inside = { ...without(came, copied) };
      for (const slot of copied) {
        const thing = photo[slot];
        if (thing !== undefined) inside[slot] = thing;
      }
      return [
        inside,
        photo.neck === undefined
          ? { ...inside, neck: firstIn("neck") }
          : without(inside, ["neck"]),
      ];
    }
    case "copyFur": {
      const inside = { ...came, cut: photo.cut, dye: photo.dye };
      return [inside, { ...inside, dye: nextDye(photo.dye) }];
    }
    case "copyPlace":
      return [
        { ...came, backdrop: photo.backdrop },
        { ...came, backdrop: backdropWhere(() => true, photo.backdrop) },
      ];
    default:
      throw new Error(
        `No wish of kind ${/** @type {PlainWish} */ (wish).kind}`,
      );
  }
}

/**
 * Returns the first thing of the design's placed in a spot that passes a
 * test.
 *
 * @param {Spot} spot
 * @param {(thing: {id: string, styles: readonly string[]}) => boolean} [test]
 * @returns {Placed | undefined}
 */
function firstPlaced(spot, test = () => true) {
  const thing = thingsIn(spot).find(test);
  return thing === undefined ? undefined : { id: thing.id };
}

/**
 * Returns the first thing of the design's placed in a spot that passes a
 * test, as `firstPlaced()` finds it.
 *
 * @param {Spot} spot
 * @param {(thing: {id: string, styles: readonly string[]}) => boolean} [test]
 * @returns {Placed}
 * @throws {Error} Where no thing in the spot passes it.
 */
function placedIn(spot, test) {
  const thing = firstPlaced(spot, test);
  if (thing === undefined) {
    throw new Error(`No thing of the design's in the ${spot} passes the test.`);
  }
  return thing;
}

/**
 * Returns a room with spots of its emptied.
 *
 * @param {Decor} decor
 * @param {readonly Spot[]} spots
 * @returns {Decor}
 */
function withoutSpots(decor, spots) {
  return /** @type {Decor} */ (
    Object.fromEntries(
      Object.entries(decor).filter(
        ([spot]) => !spots.includes(/** @type {Spot} */ (spot)),
      ),
    )
  );
}

/**
 * Returns a room made to sit just inside a guest's wish, and one just
 * outside it, each from the guest room as it is stripped for a guest, with
 * as little changed as the wish allows: a rug and none, 2 garden things
 * and 1.
 *
 * @param {RoomWish} wish
 * @returns {[Decor, Decor]}
 */
export function roomEdges(wish) {
  const room = newHouse()[GUEST_ROOM];
  /** @type {(spot: Spot, dye?: string) => [Spot, Placed]} */
  const at = (spot, dye) => {
    const { id } = room[spot] ?? placedIn(spot);
    return [spot, dye === undefined ? { id } : { id, dye }];
  };
  switch (wish.ask) {
    case "spot":
      return [
        { ...room, ...Object.fromEntries([at(wish.spot)]) },
        withoutSpots(room, [wish.spot]),
      ];
    case "bare":
      return [
        withoutSpots(room, [wish.spot]),
        { ...room, ...Object.fromEntries([at(wish.spot)]) },
      ];
    case "thing": {
      const { spot } = ROOM_THING[wish.id];
      return [
        { ...room, [spot]: { id: wish.id } },
        { ...room, [spot]: placedIn(spot, (thing) => thing.id !== wish.id) },
      ];
    }
    case "style": {
      const placed = SPOT_ORDER.flatMap((spot) => {
        const thing = firstPlaced(spot, (one) =>
          one.styles.includes(wish.style),
        );
        return thing === undefined ? [] : [[spot, thing]];
      }).slice(0, wish.count);
      return [
        { ...room, ...Object.fromEntries(placed) },
        { ...room, ...Object.fromEntries(placed.slice(0, -1)) },
      ];
    }
    case "noStyle": {
      const styled = (/** @type {{styles: readonly string[]}} */ thing) =>
        thing.styles.includes(wish.style);
      const spot =
        LOOSE_SPOTS.find((one) => firstPlaced(one, styled) !== undefined) ??
        LOOSE_SPOTS[0];
      return [room, { ...room, [spot]: placedIn(spot, styled) }];
    }
    case "dye": {
      const away = Object.fromEntries([
        at("walls", nextDye(wish.dye)),
        at("floor", nextDye(wish.dye)),
      ]);
      const placed = SPOT_ORDER.slice(0, wish.count).map((spot) =>
        at(spot, wish.dye),
      );
      return [
        { ...room, ...away, ...Object.fromEntries(placed) },
        { ...room, ...away, ...Object.fromEntries(placed.slice(0, -1)) },
      ];
    }
    case "sameDye": {
      const [a, b] = wish.spots;
      return [
        { ...room, ...Object.fromEntries([at(a, DYES[0]), at(b, DYES[0])]) },
        { ...room, ...Object.fromEntries([at(a, DYES[0]), at(b, DYES[1])]) },
      ];
    }
    case "full": {
      const inside = {
        ...room,
        ...Object.fromEntries(LOOSE_SPOTS.map((spot) => at(spot))),
      };
      return [inside, withoutSpots(inside, LOOSE_SPOTS.slice(-1))];
    }
    default:
      throw new Error(
        `No room wish asks ${/** @type {RoomWish} */ (wish).ask}`,
      );
  }
}

/**
 * Returns the goldens: each request's looks drawn and its wishes' edges,
 * and each guest's rooms drawn and its wishes' edges, each as a golden line
 * after the sketch's answer.
 *
 * @returns {Judged}
 * @throws {Error} Where a wish's edges don't sit either side of it.
 */
export function goldens() {
  return {
    requests: REQUESTS.map(({ number, request }) => {
      const rand = seeded(7919 * number);
      const wardrobe = wardrobeAt(number);
      const judged = (/** @type {Look} */ look) =>
        lookLine(look, judge(request, look));
      return {
        id: request.id,
        looks: Array.from({ length: DRAWN }, () =>
          judged(randomLook(request, wardrobe, rand)),
        ),
        edges: request.wishes.map((wish) => {
          const plain = wish.kind === "secret" ? wish.wish : wish;
          if (plain.kind === "room") {
            throw new Error(`${request.id} wishes for a room, not a look.`);
          }
          const [inside, outside] = lookEdges(plain, request);
          if (
            !grants(plain, inside, request) ||
            grants(plain, outside, request)
          ) {
            throw new Error(
              `The edges of ${request.id}'s ${plain.kind} wish don't sit either side of it.`,
            );
          }
          return { inside: judged(inside), outside: judged(outside) };
        }),
      };
    }),
    guests: GUESTS.map((guest, index) => {
      const rand = seeded(7919 * (index + 1));
      const have = decorHave(GUESTS.map((_, i) => (i < index ? 1 : 0)));
      const judged = (/** @type {Decor} */ decor) =>
        roomLine(decor, judgeRoom(guest, decor));
      return {
        id: guest.id,
        rooms: Array.from({ length: DRAWN }, () =>
          judged(randomDecor(have, rand, DYES)),
        ),
        edges: guest.wishes.map((wish) => {
          const [inside, outside] = roomEdges(wish);
          if (!roomGrants(wish, inside) || roomGrants(wish, outside)) {
            throw new Error(
              `The edges of ${guest.id}'s ${wish.ask} wish don't sit either side of it.`,
            );
          }
          return { inside: judged(inside), outside: judged(outside) };
        }),
      };
    }),
  };
}

/**
 * Writes the goldens, returning the code to exit with: 0, or 2 for a
 * command line it can't read, having written nothing.
 *
 * @param {readonly string[]} args
 * @param {Partial<Printer>} [io]
 * @returns {Promise<number>}
 */
export async function run(
  args,
  { print = CONSOLE.print, printError = CONSOLE.printError } = {},
) {
  const read = readArgs(args, { options: {}, usage: USAGE });
  if (isStop(read)) return stopWith(read, { print, printError });
  const judged = goldens();
  const text = await tidy(JUDGED, JSON.stringify(judged));
  mkdirSync(dirname(JUDGED), { recursive: true });
  writeFileSync(JUDGED, text);
  const lines = (/** @type {{edges: Edges[]}[]} */ visits) =>
    visits.reduce((sum, { edges }) => sum + edges.length * 2, 0);
  print(
    `judged.json: ${judged.requests.length} requests, ${judged.requests.length * DRAWN} looks drawn and ${lines(judged.requests)} at a wish's edge; ` +
      `${judged.guests.length} guests, ${judged.guests.length * DRAWN} rooms drawn and ${lines(judged.guests)} at a wish's edge; ${Buffer.byteLength(text)} bytes.`,
  );
  return 0;
}

if (import.meta.main) process.exitCode = await run(process.argv.slice(2));
