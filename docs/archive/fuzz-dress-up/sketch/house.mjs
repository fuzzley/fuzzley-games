/**
 * The house's rules: how its rooms start, what a game has to decorate with,
 * whether a room grants a guest's wish, and a search that proves each guest
 * can be pleased.
 */

/**
 * @import { Decor, Spot } from "../art/room-plan.mjs"
 * @import { Guest, RoomWish } from "../requests/guests.mjs"
 */

import { seeded } from "../art/kit.mjs";
import { ROOMS, ROOM_THING, ROOM_THINGS, thingsIn } from "../art/room.mjs";
import { SPOTS, SPOT_ORDER } from "../art/room-plan.mjs";
import { GUESTS } from "../requests/guests.mjs";

/**
 * @typedef {Record<string, Decor>} House Every room's decor, by the room's id.
 */

/** The room a guest stays in. */
export const GUEST_ROOM = "guestRoom";

/** The spots that may be left bare. */
export const LOOSE_SPOTS = SPOT_ORDER.filter((spot) => !SPOTS[spot].must);

/**
 * Returns the house as a game finds it.
 *
 * @returns {House}
 */
export function newHouse() {
  return Object.fromEntries(ROOMS.map((room) => [room.id, room.decor]));
}

/**
 * Returns the ids of the room things a game has: all but the gifts of the
 * guests it has yet to please.
 *
 * @param {number[]} stars The most stars each guest has given.
 * @returns {Set<string>}
 */
export function decorHave(stars) {
  const waiting = new Set(
    GUESTS.filter((_, i) => !stars[i]).map((guest) => guest.gift.split(":")[1]),
  );
  return new Set(
    ROOM_THINGS.map((thing) => thing.id).filter((id) => !waiting.has(id)),
  );
}

/**
 * Returns the dye a spot's thing shows, where the spot holds one.
 *
 * @param {Decor} decor
 * @param {Spot} spot
 * @returns {string | undefined}
 */
function dyeIn(decor, spot) {
  const placed = decor[spot];
  return placed ? (placed.dye ?? ROOM_THING[placed.id].dye) : undefined;
}

/**
 * Returns whether a room grants a wish.
 *
 * @param {RoomWish} wish
 * @param {Decor} decor
 * @returns {boolean}
 */
export function roomGrants(wish, decor) {
  const placed = SPOT_ORDER.map((spot) => decor[spot]).filter(
    (one) => one !== undefined,
  );
  const styled = (/** @type {string} */ style) =>
    placed.filter((one) =>
      /** @type {readonly string[]} */ (ROOM_THING[one.id].styles).includes(
        style,
      ),
    ).length;
  switch (wish.ask) {
    case "spot":
      return decor[wish.spot] !== undefined;
    case "bare":
      return decor[wish.spot] === undefined;
    case "thing":
      return placed.some((one) => one.id === wish.id);
    case "style":
      return styled(wish.style) >= wish.count;
    case "noStyle":
      return styled(wish.style) === 0;
    case "dye":
      return (
        SPOT_ORDER.filter((spot) => dyeIn(decor, spot) === wish.dye).length >=
        wish.count
      );
    case "sameDye": {
      const [a, b] = wish.spots.map((spot) => dyeIn(decor, spot));
      return a !== undefined && a === b;
    }
    case "full":
      return LOOSE_SPOTS.every((spot) => decor[spot] !== undefined);
  }
}

/**
 * Judges a room against a guest's 3 wishes.
 *
 * @param {Guest} guest
 * @param {Decor} decor
 * @returns {{granted: boolean[], stars: number}}
 */
export function judgeRoom(guest, decor) {
  const granted = guest.wishes.map((wish) => roomGrants(wish, decor));
  return { granted, stars: granted.filter(Boolean).length };
}

/**
 * Decorates a room at random from what a game has.
 *
 * @param {Set<string>} have
 * @param {() => number} rand
 * @param {string[]} dyes
 * @returns {Decor}
 */
export function randomDecor(have, rand, dyes) {
  const pick = (/** @type {Spot} */ spot) => {
    const things = thingsIn(spot).filter((thing) => have.has(thing.id));
    const thing = things[Math.floor(rand() * things.length)];
    return rand() < 0.35
      ? { id: thing.id, dye: dyes[Math.floor(rand() * dyes.length)] }
      : { id: thing.id };
  };
  /** @type {Decor} */
  const decor = { walls: pick("walls"), floor: pick("floor") };
  for (const spot of LOOSE_SPOTS) {
    if (rand() < 0.6) decor[spot] = pick(spot);
  }
  return decor;
}

/**
 * Returns how near a room is to granting a wish, from 0 to 1.
 *
 * @param {RoomWish} wish
 * @param {Decor} decor
 * @returns {number}
 */
function nearness(wish, decor) {
  if (roomGrants(wish, decor)) return 1;
  const placed = SPOT_ORDER.map((spot) => decor[spot]).filter(
    (one) => one !== undefined,
  );
  switch (wish.ask) {
    case "style":
      return (
        placed.filter((one) =>
          /** @type {readonly string[]} */ (ROOM_THING[one.id].styles).includes(
            wish.style,
          ),
        ).length / wish.count
      );
    case "dye":
      return (
        SPOT_ORDER.filter((spot) => dyeIn(decor, spot) === wish.dye).length /
        wish.count
      );
    case "full":
      return (
        LOOSE_SPOTS.filter((spot) => decor[spot]).length / LOOSE_SPOTS.length
      );
    default:
      return 0;
  }
}

/**
 * Plays a guest two ways. A decorator who works at random shows how often
 * luck earns at least 1, at least 2 and all 3 stars. A decorator who keeps
 * any change that brings a wish nearer shows that all 3 can be granted, and
 * the fewest things found that do it.
 *
 * @param {number} index The guest's place in the list.
 * @param {string[]} dyes
 * @param {number} [rooms] How many rooms the random decorator tries.
 * @returns {{atLeast: [number, number, number], fewest: number | undefined}}
 */
export function playGuest(index, dyes, rooms = 4000) {
  const guest = GUESTS[index];
  const have = decorHave(GUESTS.map((_, i) => (i < index ? 1 : 0)));
  const rand = seeded(7919 * (index + 1) + rooms);
  const atLeast = /** @type {[number, number, number]} */ ([0, 0, 0]);
  for (let i = 0; i < rooms; i++) {
    const { stars } = judgeRoom(guest, randomDecor(have, rand, dyes));
    for (let s = 0; s < stars; s++) atLeast[s]++;
  }
  const score = (/** @type {Decor} */ decor) =>
    guest.wishes.reduce((sum, wish) => sum + nearness(wish, decor), 0) -
    LOOSE_SPOTS.filter((spot) => decor[spot]).length / 100;
  /** @type {number | undefined} */
  let fewest;
  for (let start = 0; start < 60; start++) {
    /** @type {Decor} */
    let decor = { walls: { id: "paint" }, floor: { id: "boards" } };
    for (let step = 0; step < 400; step++) {
      const fresh = randomDecor(have, rand, dyes);
      const spot = SPOT_ORDER[Math.floor(rand() * SPOT_ORDER.length)];
      const { [spot]: _old, ...rest } = decor;
      const next = /** @type {Decor} */ (
        fresh[spot] ? { ...rest, [spot]: fresh[spot] } : rest
      );
      if (!next.walls || !next.floor) continue;
      if (score(next) >= score(decor)) decor = next;
    }
    if (judgeRoom(guest, decor).stars === 3) {
      const things = LOOSE_SPOTS.filter((spot) => decor[spot]).length;
      fewest = fewest === undefined ? things : Math.min(fewest, things);
    }
  }
  return {
    atLeast: [atLeast[0] / rooms, atLeast[1] / rooms, atLeast[2] / rooms],
    fewest,
  };
}
