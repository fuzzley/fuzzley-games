/**
 * The sketch's game: what each tap does to a look, which moment it sets off
 * and which sounds it cues. It draws nothing and reads no clock, so the page,
 * the storyboards and the clips all play the same game.
 */

/**
 * @import { Look } from "../../art/look.mjs"
 * @import { Decor, Spot } from "../../art/room-plan.mjs"
 * @import { Guest } from "../../requests/guests.mjs"
 * @import { House } from "../house.mjs"
 * @import { Request } from "../rules.mjs"
 * @import { Wardrobe } from "../solve.mjs"
 * @import { Frame } from "./motion.mjs"
 * @import { Card, Room } from "./screen.mjs"
 * @import { Trim } from "./trim.mjs"
 */

import { CHARGES } from "../../art/doll.mjs";
import { seeded } from "../../art/kit.mjs";
import { BARE, CLING_SPOTS } from "../../art/look.mjs";
import { PALETTES } from "../../art/palette.mjs";
import { ROOM, ROOM_THING } from "../../art/room.mjs";
import { ANSWERS, SPOTS, SPOT_ORDER } from "../../art/room-plan.mjs";
import { GUESTS } from "../../requests/guests.mjs";
import { lianaSays } from "../../requests/liana.mjs";
import { REQUESTS } from "../../requests/requests.mjs";
import {
  GUEST_ROOM,
  decorHave,
  judgeRoom,
  newHouse,
  randomDecor,
} from "../house.mjs";
import { ALBUM, giftOf, judge } from "../rules.mjs";
import { DYES, randomLook, wardrobeAt } from "../solve.mjs";
import * as motion from "./motion.mjs";
import { FEEL } from "./motion.mjs";
import {
  layoutOf,
  roomStood,
  shelfOf,
  tabsOf,
  tilePlace,
  toDoll,
} from "./screen.mjs";

/**
 * @typedef {object} Playing A moment in flight.
 * @property {number} at When it began, on the game's clock, in ms.
 * @property {number} until When it ends.
 * @property {(ms: number) => Frame} frame
 * @property {number} [pressed] The shelf's tile it presses.
 */

/**
 * @typedef {object} Game Everything the sketch remembers.
 * @property {"midnight" | "felt"} palette
 * @property {"phone" | "wide"} shape
 * @property {Look} look
 * @property {string} tab
 * @property {string} part
 * @property {number} page
 * @property {number[]} stars The most stars each request has earned.
 * @property {number | undefined} visit The number of the request being
 *   played.
 * @property {Card | undefined} card
 * @property {Look[]} undo The looks Undo goes back through.
 * @property {Look[]} looks The looks kept in the album.
 * @property {Playing[]} playing
 * @property {boolean} sound
 * @property {boolean} lessMotion
 * @property {number} rolls How many times Surprise me has rolled.
 * @property {number | undefined} held When a finger went down on the
 *   fuzzball.
 * @property {House} house How each room of the house is decorated.
 * @property {string | undefined} den The room being decorated, where one
 *   is.
 * @property {number | undefined} guest The number of the guest being put up.
 * @property {number[]} guestStars The most stars each guest has given.
 * @property {{look: Look, house: House} | undefined} home The look and the
 *   house the player left as the first of the visits in a row began: each
 *   visit begins in that house, and the last gives both back as it ends.
 * @property {Decor[]} undoDecor The rooms Undo goes back through in a room.
 * @property {string} [woven] The name of a gift woven since the house card
 *   was last open.
 * @property {Trim} trim How strongly the screen is decorated.
 */

/**
 * @typedef {{name: string, at: number} | {stop: string, at: number}} Cue A
 *   sound to start, or one to cut short, at a time on the game's clock.
 */

/** The kinds of wish a fuzzball minds seeing broken. */
const MINDS = new Set([
  "notStyle",
  "notDye",
  "notCharge",
  "bare",
  "atMost",
  "only",
]);

/** What a guest minds seeing a wish of broken. */
const ROOM_MINDS = new Set(["noStyle", "bare"]);

/** The sound a thing makes as it lands in each spot of a room. */
const LANDS = {
  walls: "paint",
  floor: "floor-on",
  rug: "rug-on",
  window: "window-on",
  hanging: "hang",
  above: "above-on",
  big: "place",
  corner: "place",
};

/** How long after a thing lands a granted wish is cheered, in ms. */
const CHEER_AFTER = 200;

/**
 * Starts a game in the dressing room.
 *
 * @param {Partial<Game>} [saved] What an earlier game left behind.
 * @returns {Game}
 */
export function newGame(saved = {}) {
  return {
    palette: "midnight",
    shape: "phone",
    look: { ...BARE, cut: "round", dye: "blue", charge: 1, backdrop: "plain" },
    tab: "hat",
    part: "hat",
    page: 0,
    stars: REQUESTS.map(() => 0),
    undo: [],
    looks: [],
    playing: [],
    sound: true,
    lessMotion: false,
    rolls: 0,
    house: newHouse(),
    guestStars: GUESTS.map(() => 0),
    undoDecor: [],
    trim: "stitched",
    visit: undefined,
    card: undefined,
    held: undefined,
    den: undefined,
    guest: undefined,
    home: undefined,
    ...saved,
  };
}

/**
 * Returns the number of the furthest guest a game may put up.
 *
 * @param {Game} game
 * @returns {number}
 */
export function guestOpenOf(game) {
  const next = game.guestStars.findIndex((stars) => stars === 0);
  return next < 0 ? GUESTS.length : next + 1;
}

/**
 * Returns the number of the furthest request a game may play.
 *
 * @param {Game} game
 * @returns {number}
 */
export function openOf(game) {
  const next = game.stars.findIndex((stars) => stars === 0);
  return next < 0 ? REQUESTS.length : next + 1;
}

/**
 * Returns what a game has to dress with: the things it began with and a gift
 * from every request that has earned a star.
 *
 * @param {Game} game
 * @returns {Wardrobe}
 */
export function wardrobeOf(game) {
  const next = game.stars.findIndex((stars) => stars === 0);
  return wardrobeAt(next < 0 ? REQUESTS.length + 1 : next + 1);
}

/**
 * Returns the request a game is playing, where it plays one.
 *
 * @param {Game} game
 * @returns {Request | undefined}
 */
function requestOf(game) {
  return game.visit ? REQUESTS[game.visit - 1].request : undefined;
}

/**
 * Returns the guest a game is putting up, where it has one.
 *
 * @param {Game} game
 * @returns {Guest | undefined}
 */
function guestOf(game) {
  return game.guest ? GUESTS[game.guest - 1] : undefined;
}

/**
 * Leaves the room being decorated, and any guest in it, for the dressing
 * room.
 *
 * @param {Game} game
 * @returns {void}
 */
function leaveDen(game) {
  if (game.den) Object.assign(game, { tab: "hat", part: "hat", page: 0 });
  game.den = undefined;
  game.guest = undefined;
  game.undoDecor = [];
}

/**
 * Returns the moment playing at a time, the last begun first.
 *
 * @param {Game} game
 * @param {number} now
 * @returns {Playing | undefined}
 */
function playingAt(game, now) {
  return game.playing.findLast(
    (moment) => now >= moment.at && now < moment.until,
  );
}

/**
 * Returns the room to draw at a time on the game's clock.
 *
 * @param {Game} game
 * @param {number} now
 * @returns {Room}
 */
export function roomOf(game, now) {
  const moment = game.lessMotion ? undefined : playingAt(game, now);
  const frame = moment?.frame(now - moment.at);
  const request = requestOf(game);
  const guest = guestOf(game);
  return {
    palette: PALETTES[game.palette],
    shape: game.shape,
    look: game.look,
    tab: game.tab,
    part: game.part,
    page: game.page,
    wardrobe: wardrobeOf(game),
    clock: now,
    canUndo: (game.den ? game.undoDecor : game.undo).length > 0,
    lessMotion: game.lessMotion,
    trim: game.trim,
    house: game.house,
    decorHave: decorHave(game.guestStars),
    ...(game.den ? { den: game.den } : {}),
    ...(guest && game.guest
      ? {
          visit: {
            label: "Guest",
            number: game.guest,
            request: guest,
            granted: judgeRoom(guest, game.house[GUEST_ROOM]).granted,
          },
        }
      : request && game.visit
        ? {
            visit: {
              number: game.visit,
              request,
              granted: judge(request, frame?.look ?? game.look).granted,
            },
          }
        : {}),
    ...(frame ? { frame } : {}),
    ...(moment?.pressed === undefined ? {} : { pressed: moment.pressed }),
    ...(game.card ? { card: game.card } : {}),
  };
}

/**
 * Returns whether a game has a moment still playing at a time.
 *
 * @param {Game} game
 * @param {number} now
 * @returns {boolean}
 */
export function busy(game, now) {
  return game.playing.some((moment) => now < moment.until);
}

/**
 * Changes a game's look, plays the moment that shows it and cheers or minds
 * what it does to a request's wishes.
 *
 * @param {Game} game
 * @param {Look} after
 * @param {number} now
 * @param {object} how
 * @param {(liked: boolean) => (ms: number) => Frame} [how.frame]
 * @param {number} [how.length] How long the moment plays, in ms.
 * @param {number} [how.lands] How far into the moment the look changes.
 * @param {number} [how.began] When the moment began, where not now.
 * @param {number} [how.pressed]
 * @param {boolean} [how.quiet] Whether the wishes stay silent.
 * @param {Cue[]} [how.cues]
 * @returns {Cue[]}
 */
function change(game, after, now, how) {
  const {
    frame,
    length = 0,
    lands = 0,
    began = now,
    pressed,
    quiet = false,
    cues = [],
  } = how;
  const before = game.look;
  const request = requestOf(game);
  const was = request ? judge(request, before).granted : [];
  const is = request ? judge(request, after).granted : [];
  const won = is.flatMap((granted, i) => (granted && !was[i] ? [i] : []));
  game.undo = [...game.undo.slice(-39), before];
  game.look = after;
  game.playing = frame
    ? [
        {
          at: began,
          until: began + length,
          frame: frame(won.length > 0),
          ...(pressed === undefined ? {} : { pressed }),
        },
      ]
    : [];
  if (!request || quiet) return cues;
  return [
    ...cues,
    ...cheer(game, {
      was,
      is,
      look: after,
      landed: began + lands,
      minds: (index) => {
        const wish = request.wishes[index];
        return MINDS.has((wish.kind === "secret" ? wish.wish : wish).kind);
      },
    }),
  ];
}

/**
 * Cheers the wishes a change granted, and minds or sighs over one it broke.
 *
 * @param {Game} game
 * @param {object} what
 * @param {boolean[]} what.was Which wishes were granted before the change.
 * @param {boolean[]} what.is Which are granted after it.
 * @param {Look} what.look
 * @param {number} what.landed When the change showed.
 * @param {(index: number) => boolean} what.minds Whether the fuzzball minds
 *   a wish being broken.
 * @returns {Cue[]}
 */
function cheer(game, { was, is, look, landed, minds }) {
  const won = is.flatMap((granted, i) => (granted && !was[i] ? [i] : []));
  const lost = was.flatMap((granted, i) => (granted && !is[i] ? [i] : []));
  const palette = PALETTES[game.palette];
  const count = is.filter(Boolean).length;
  /** @type {Cue[]} */
  const out = [];
  won.forEach((index, k) => {
    const at = landed + CHEER_AFTER + k * 240;
    game.playing.push({
      at,
      until: at + FEEL.happy + 160,
      frame: (ms) => motion.wish({ look, index, palette }, ms),
    });
    out.push({ name: `wish-${count - (won.length - 1 - k)}`, at });
  });
  if (won.length && count === 3) {
    out.push({
      name: "perfect",
      at: landed + CHEER_AFTER + won.length * 240 + 200,
    });
  }
  if (!won.length && lost.length) {
    const index = lost[0];
    if (minds(index)) {
      game.playing.push({
        at: landed + 120,
        until: landed + 120 + FEEL.cross + 100,
        frame: (ms) => motion.dislike({ look, index }, ms),
      });
      out.push({ name: "dislike", at: landed + 120 });
    } else {
      out.push({ name: "wish-off", at: landed });
    }
  }
  return out;
}

/**
 * Changes the room being decorated, plays the moment that shows it and
 * cheers or minds what it does to a guest's wishes.
 *
 * @param {Game} game
 * @param {Decor} after
 * @param {number} now
 * @param {object} how
 * @param {(liked: boolean) => (ms: number) => Frame} [how.frame]
 * @param {number} [how.length] How long the moment plays, in ms.
 * @param {number} [how.lands] How far into the moment the room changes.
 * @param {number} [how.pressed]
 * @param {boolean} [how.quiet] Whether the wishes stay silent.
 * @param {Cue[]} [how.cues]
 * @returns {Cue[]}
 */
function decorate(game, after, now, how) {
  const {
    frame,
    length = 0,
    lands = 0,
    pressed,
    quiet = false,
    cues = [],
  } = how;
  if (!game.den) return [];
  const before = game.house[game.den];
  const guest = guestOf(game);
  const was = guest ? judgeRoom(guest, before).granted : [];
  const is = guest ? judgeRoom(guest, after).granted : [];
  game.undoDecor = [...game.undoDecor.slice(-39), before];
  game.house = { ...game.house, [game.den]: after };
  game.playing = frame
    ? [
        {
          at: now,
          until: now + length,
          frame: frame(is.some((granted, i) => granted && !was[i])),
          ...(pressed === undefined ? {} : { pressed }),
        },
      ]
    : [];
  if (!guest || quiet) return cues;
  return [
    ...cues,
    ...cheer(game, {
      was,
      is,
      look: game.look,
      landed: now + lands,
      minds: (index) => ROOM_MINDS.has(guest.wishes[index].ask),
    }),
  ];
}

/**
 * Plays a small moment that changes no look, such as a refusal.
 *
 * @param {Game} game
 * @param {number} now
 * @param {number} length
 * @param {(ms: number) => Frame} frame
 * @param {number} [pressed]
 * @returns {void}
 */
function play(game, now, length, frame, pressed) {
  game.playing = [
    {
      at: now,
      until: now + length,
      frame,
      ...(pressed === undefined ? {} : { pressed }),
    },
  ];
}

/**
 * Returns a moment in which the fuzzball shakes its head at a tap that does
 * nothing: a thing not yet given, or one a request keeps on.
 *
 * @param {Look} look
 * @returns {(ms: number) => Frame}
 */
function refusal(look) {
  return (ms) => ({
    look,
    pose: {
      tilt: 5 * Math.sin(ms / 28) * Math.max(0, 1 - ms / 260),
      face: "blink",
    },
    tile: 1 - 0.04 * Math.sin(Math.min(1, ms / 180) * Math.PI),
  });
}

/**
 * Returns a moment in which a worn thing swells as it takes a new dye.
 *
 * @param {Look} look
 * @param {"hat" | "glasses" | "neck" | "face" | "seat" | "clinger"} slot
 * @returns {(ms: number) => Frame}
 */
function pulse(look, slot) {
  return (ms) => {
    const swell = { scale: 1 + 0.16 * motion.wobble(ms / 260) };
    const last = (look.clingers ?? []).length - 1;
    return {
      look,
      pose:
        slot === "clinger"
          ? {
              clung: (look.clingers ?? []).map((_, i) =>
                i === last ? swell : {},
              ),
            }
          : { worn: { [slot]: swell } },
    };
  };
}

/**
 * Returns a moment in which a fuzzball hops off the way the next hops in.
 *
 * @param {Look} look
 * @returns {(ms: number) => Frame}
 */
function leave(look) {
  return (ms) => {
    const { pose } = motion.arrive({ look }, 660 - ms * 1.5);
    return {
      look,
      pose: {
        ...pose,
        dx: -(pose.dx ?? 0),
        tilt: -(pose.tilt ?? 0),
        face: "happy",
      },
    };
  };
}

/** How long a fuzzball takes to hop off, in ms. */
const LEAVING = 440;

/**
 * Begins a request: the fuzzball before it hops off and the next hops in.
 *
 * @param {Game} game
 * @param {number} number
 * @param {number} now
 * @returns {Cue[]}
 */
function visit(game, number, now) {
  const alone = game.visit === undefined && game.guest === undefined;
  const home = homeOf(game);
  leaveDen(game);
  Object.assign(game, { home, house: home.house, visit: number });
  return hopIn(game, REQUESTS[number - 1].request.arrives, now, !alone);
}

/**
 * Begins a guest's stay: the guest room is stripped to its walls and floor
 * and the guest hops in.
 *
 * @param {Game} game
 * @param {number} number
 * @param {number} now
 * @returns {Cue[]}
 */
function stay(game, number, now) {
  const alone = game.visit === undefined && game.guest === undefined;
  const home = homeOf(game);
  Object.assign(game, { tab: "big", part: "big", page: 0 });
  game.visit = undefined;
  game.guest = number;
  game.den = GUEST_ROOM;
  game.home = home;
  game.house = { ...home.house, [GUEST_ROOM]: ROOM[GUEST_ROOM].decor };
  game.undoDecor = [];
  return hopIn(game, GUESTS[number - 1].arrives, now, !alone);
}

/**
 * Returns what the player left at home: as the visits in play keep it, or
 * the look and the house as they are where none is.
 *
 * @param {Game} game
 * @returns {{look: Look, house: House}}
 */
function homeOf(game) {
  return game.home ?? { look: game.look, house: game.house };
}

/**
 * Ends the visit or the stay in play, giving back the look and the house
 * the player left at home for it, with Undo let go, so it can't bring back
 * the visit's.
 *
 * @param {Game} game
 * @returns {void}
 */
function leaveVisit(game) {
  if (game.home) {
    const { look, house } = game.home;
    Object.assign(game, { look, house, undo: [], undoDecor: [] });
  }
  Object.assign(game, { visit: undefined, guest: undefined, home: undefined });
}

/**
 * Plays a fuzzball hopping in with its wishes, after the one before it has
 * hopped off.
 *
 * @param {Game} game
 * @param {Look} look The fuzzball that hops in.
 * @param {number} now
 * @param {boolean} after Whether another fuzzball hops off first.
 * @returns {Cue[]}
 */
function hopIn(game, look, now, after) {
  const leaving = after ? LEAVING : 0;
  const gone = game.look;
  const hops = FEEL.hopIn.reduce((sum, hop) => sum + hop, 0);
  const at = now + leaving;
  game.look = look;
  game.undo = [];
  game.card = { kind: "arrives" };
  game.playing = [
    ...(leaving ? [{ at: now, until: at, frame: leave(gone) }] : []),
    {
      at,
      until: at + hops + 200 + FEEL.cardRise + 40,
      frame: (/** @type {number} */ ms) => motion.arrive({ look }, ms),
    },
  ];
  return [
    ...(leaving ? [{ name: "goodbye", at: now }] : []),
    { name: "bell", at },
    { name: "hello", at: at + 60 },
    { name: "hop", at: at + FEEL.hopIn[0] },
    { name: "hop", at: at + FEEL.hopIn[0] + FEEL.hopIn[1] },
    { name: "hop", at: at + hops },
  ];
}

/**
 * Plays a tap on one of the open shelf's tiles.
 *
 * @param {Game} game
 * @param {number} index The tile's place on its shelf.
 * @param {number} now
 * @returns {Cue[]}
 */
function tile(game, index, now) {
  const tapped = shelfOf(roomOf(game, now))[index];
  if (!tapped) return [];
  const before = game.look;
  const palette = PALETTES[game.palette];
  const keeps = requestOf(game)?.keeps ?? [];
  const { grid } = layoutOf(game.shape);
  const from = toDoll(
    game.shape,
    before,
    ...tilePlace(game.shape, index % (grid.cols * grid.rows)),
  );
  const no = () => {
    play(game, now, 300, refusal(before), index);
    return [{ name: "miss", at: now }];
  };
  if (!tapped.have) return no();
  const furKind = ["cut", "dye", "pattern", "charge"].includes(tapped.kind);
  if (furKind && keeps.includes("fur")) return no();
  if (tapped.on && tapped.kind !== "item") return [];

  switch (tapped.kind) {
    case "cut": {
      const after = { ...before, cut: tapped.id };
      return change(game, after, now, {
        frame: () => (ms) => motion.cut({ before, after }, ms),
        length: FEEL.cutIn + FEEL.cutOut * 2.4,
        lands: FEEL.cutIn,
        pressed: index,
        cues: [{ name: "cut", at: now }],
      });
    }
    case "dye":
    case "pattern": {
      const after =
        tapped.kind === "dye"
          ? { ...before, dye: tapped.id }
          : {
              ...before,
              pattern: tapped.id,
              second: before.second ?? "cotton",
            };
      return change(game, after, now, {
        frame: () => (ms) => motion.dye({ before, after }, ms),
        length: FEEL.dye * 2,
        lands: FEEL.dye,
        pressed: index,
        cues: [{ name: tapped.kind, at: now }],
      });
    }
    case "charge": {
      const level = Number(tapped.id);
      const after = { ...before, charge: level };
      return change(game, after, now, {
        frame: () => (ms) => motion.charge({ before, after }, ms),
        length: FEEL.charge * 2.2,
        lands: FEEL.charge * 0.5,
        pressed: index,
        cues: [
          { name: level > before.charge ? `charge-${level}` : "calm", at: now },
        ],
      });
    }
    case "backdrop":
      return change(game, { ...before, backdrop: tapped.id }, now, {
        cues: [{ name: "backdrop", at: now }],
      });
    default:
  }

  if (game.part === "clinger") {
    const clingers = before.clingers ?? [];
    if (tapped.on) {
      const after = {
        ...before,
        clingers: clingers.filter((c) => c.id !== tapped.id),
      };
      return change(game, after, now, {
        cues: [{ name: "cling-off", at: now }],
      });
    }
    const spot = CLING_SPOTS.find((s) => !clingers.some((c) => c.at === s.at));
    if (!spot) return no();
    const after = {
      ...before,
      clingers: [...clingers, { id: tapped.id, ...spot }],
    };
    return change(game, after, now, {
      frame: (liked) => (ms) =>
        motion.cling({ before, after, from, palette, liked }, ms),
      length: FEEL.press + FEEL.clingFly + FEEL.clingWobble + 240,
      lands: FEEL.press + FEEL.clingFly,
      pressed: index,
      cues: [{ name: "cling", at: now + FEEL.press + FEEL.clingFly }],
    });
  }

  const slot = /** @type {"hat" | "glasses" | "neck" | "face" | "seat"} */ (
    game.part
  );
  if (keeps.includes(slot)) return no();
  if (tapped.kind === "none" || tapped.on) {
    const { [slot]: off, ...after } = before;
    if (!off) return [];
    return change(game, after, now, {
      frame: () => (ms) =>
        motion.takeOff({ before, after, slot, to: from }, ms),
      length: FEEL.lift + FEEL.flyBack + 260,
      lands: FEEL.lift,
      pressed: index,
      cues: [{ name: `${slot}-off`, at: now }],
    });
  }
  const after = { ...before, [slot]: { id: tapped.id } };
  return change(game, after, now, {
    frame: (liked) => (ms) =>
      motion.wear({ before, after, slot, from, liked }, ms),
    length: FEEL.press + FEEL.fly + FEEL.land + FEEL.happy,
    lands: FEEL.press + FEEL.fly,
    pressed: index,
    cues: [{ name: `${slot}-on`, at: now + FEEL.press + FEEL.fly }],
  });
}

/**
 * Plays a tap on a dye swatch, which dyes the thing the open shelf has on,
 * or refuses it where a request keeps that thing, or keeps the fur whose
 * pattern it would dye.
 *
 * @param {Game} game
 * @param {string} dye
 * @param {number} now
 * @returns {Cue[]}
 */
function swatch(game, dye, now) {
  const before = game.look;
  const keeps = requestOf(game)?.keeps ?? [];
  const kept = game.part === "pattern" ? "fur" : game.part;
  if (keeps.some((part) => part === kept)) {
    play(game, now, 300, refusal(before));
    return [{ name: "miss", at: now }];
  }
  const cues = [{ name: "dye", at: now }];
  if (game.part === "pattern") {
    const after = { ...before, second: dye };
    return change(game, after, now, {
      frame: () => (ms) => motion.dye({ before, after }, ms),
      length: FEEL.dye * 2,
      lands: FEEL.dye,
      cues,
    });
  }
  if (game.part === "clinger") {
    const clingers = before.clingers ?? [];
    if (!clingers.length) return [];
    const after = {
      ...before,
      clingers: clingers.map((c, i) =>
        i === clingers.length - 1 ? { ...c, dye } : c,
      ),
    };
    return change(game, after, now, {
      frame: () => pulse(after, "clinger"),
      length: 300,
      cues,
    });
  }
  const slot = /** @type {"hat" | "glasses" | "neck" | "face" | "seat"} */ (
    game.part
  );
  const worn = before[slot];
  if (!worn) return [];
  const after = { ...before, [slot]: { ...worn, dye } };
  return change(game, after, now, {
    frame: () => pulse(after, slot),
    length: 300,
    cues,
  });
}

/**
 * Plays a tap on one of a room's tiles: the thing lands in its spot, or
 * leaves it where the spot may be bare.
 *
 * @param {Game} game
 * @param {number} index The tile's place on its shelf.
 * @param {number} now
 * @returns {Cue[]}
 */
function denTile(game, index, now) {
  const tapped = shelfOf(roomOf(game, now))[index];
  if (!tapped || !game.den) return [];
  const spot = /** @type {Spot} */ (game.part);
  const before = game.house[game.den];
  const look = game.look;
  if (!tapped.have) {
    play(game, now, 300, refusal(look), index);
    return [{ name: "miss", at: now }];
  }
  if (tapped.kind === "none" || tapped.on) {
    if (SPOTS[spot].must || !before[spot]) return [];
    const { [spot]: gone, ...after } = before;
    return decorate(game, /** @type {Decor} */ (after), now, {
      cues: [{ name: spot === "rug" ? "rug-off" : "place-off", at: now }],
    });
  }
  const flat = spot === "walls" || spot === "floor" || spot === "rug";
  const lands = FEEL.press + (flat ? 0 : FEEL.drop);
  return decorate(game, { ...before, [spot]: { id: tapped.id } }, now, {
    frame: (liked) => (ms) =>
      motion.furnish({ look, spot, liked }, ms - FEEL.press),
    length: FEEL.press + FEEL.drop + FEEL.roomSettle + 200,
    lands,
    pressed: index,
    cues: [{ name: LANDS[spot], at: now + lands }],
  });
}

/**
 * Plays a tap on a dye swatch in a room, which dyes the thing in the open
 * shelf's spot.
 *
 * @param {Game} game
 * @param {string} dye
 * @param {number} now
 * @returns {Cue[]}
 */
function denSwatch(game, dye, now) {
  if (!game.den) return [];
  const spot = /** @type {Spot} */ (game.part);
  const before = game.house[game.den];
  const placed = before[spot];
  if (!placed || (placed.dye ?? ROOM_THING[placed.id].dye) === dye) return [];
  const look = game.look;
  return decorate(game, { ...before, [spot]: { ...placed, dye } }, now, {
    frame: () => (ms) => motion.tint({ look, spot }, ms),
    length: 320,
    cues: [{ name: "dye", at: now }],
  });
}

/**
 * Returns the moment a placed thing answers a tap in, and its sound.
 *
 * @param {Game} game
 * @param {{id: string, lit?: boolean}} placed
 * @param {Spot} spot
 * @param {number} now
 * @returns {{moment: {frame: () => (ms: number) => Frame, length: number}, cues: Cue[]}}
 */
function answering(game, placed, spot, now) {
  const how = ANSWERS[placed.id];
  const { view } = ROOM_THING[placed.id];
  const palette = PALETTES[game.palette];
  const look = game.look;
  return {
    moment: {
      frame: () => (ms) =>
        motion.answer({ look, spot, view, how, palette }, ms),
      length: motion.ANSWERS_FOR[how.move],
    },
    cues: [{ name: `answer-${how.sound}`, at: now }],
  };
}

/**
 * Plays a tap on a thing in the room the look stands in, behind the
 * fuzzball in the dressing room: it answers, as in its room, and a light
 * is turned on or off and kept with the room, no step kept for Undo, which
 * goes back through the look's.
 *
 * @param {Game} game
 * @param {Spot} spot
 * @param {number} now
 * @returns {Cue[]}
 */
function backdropAnswers(game, spot, now) {
  const room = roomStood(game.look);
  const placed = room ? game.house[room][spot] : undefined;
  if (!room || !placed || !ANSWERS[placed.id]) return [];
  const { moment, cues } = answering(game, placed, spot, now);
  if (ANSWERS[placed.id].light) {
    const lit = { ...placed, lit: !placed.lit };
    game.house = {
      ...game.house,
      [room]: { ...game.house[room], [spot]: lit },
    };
  }
  play(game, now, moment.length, moment.frame());
  return cues;
}

/**
 * Returns a moment in which the fuzzball hops on the spot.
 *
 * @param {Look} look
 * @returns {(ms: number) => Frame}
 */
function hop(look) {
  return (ms) => {
    const t = Math.min(1, ms / FEEL.hop);
    return {
      look,
      pose: { lift: 56 * t * (1 - t), face: t < 1 ? "happy" : "rest" },
    };
  };
}

/**
 * Plays Done: the look or the room is shown off, its stars are counted and a
 * first star brings a gift, fresh off the loom.
 *
 * @param {Game} game
 * @param {number} now
 * @returns {Cue[]}
 */
function done(game, now) {
  const guest = guestOf(game);
  if (guest && game.guest) {
    const { stars } = judgeRoom(guest, game.house[GUEST_ROOM]);
    const first = game.guestStars[game.guest - 1] === 0 && stars > 0;
    game.guestStars[game.guest - 1] = Math.max(
      game.guestStars[game.guest - 1],
      stars,
    );
    return count(game, now, stars, first ? guest.gift : undefined);
  }
  const request = requestOf(game);
  if (!request || !game.visit) return [];
  const { stars } = judge(request, game.look);
  const first = game.stars[game.visit - 1] === 0 && stars > 0;
  game.stars[game.visit - 1] = Math.max(game.stars[game.visit - 1], stars);
  return count(game, now, stars, first ? request.gift : undefined);
}

/**
 * Plays the ta-da and the count of a visit's stars, and the gift where a
 * first star brings one.
 *
 * @param {Game} game
 * @param {number} now
 * @param {number} stars
 * @param {string} [gift]
 * @returns {Cue[]}
 */
function count(game, now, stars, gift) {
  const look = game.look;
  const palette = PALETTES[game.palette];
  const colors = ["gold", "coral", "teal", "violet"].map(
    (id) => palette.dyes[id].main,
  );
  const counted = FEEL.cardAfter + FEEL.cardRise;
  const woven = now + counted + FEEL.starEvery * 3 + 260;
  game.card = { kind: "done", stars, ...(gift ? { gift } : {}) };
  if (gift) game.woven = giftOf(gift).name;
  play(game, now, counted + FEEL.starEvery * 3 + 200, (ms) =>
    motion.taDa({ look, stars, colors }, ms),
  );
  return [
    { name: "ta-da", at: now },
    ...[1, 2, 3].map((star) => ({
      name: star <= stars ? `star-${star}` : "no-star",
      at: now + counted + FEEL.starEvery * (star - 1) + 120,
    })),
    ...(gift
      ? [
          { name: "loom", at: woven },
          { name: "gift", at: woven + 620 },
        ]
      : []),
  ];
}

/**
 * Plays a tap, changing the game, and returns the sounds it cues.
 *
 * @param {Game} game
 * @param {string} name The act a hit carries, such as `tile:3` or `undo`.
 * @param {number} now The time on the game's clock, in ms.
 * @returns {Cue[]}
 */
export function act(game, name, now) {
  const [kind, arg = ""] = name.split(":");
  const before = game.look;
  const request = requestOf(game);
  const button = [{ name: "button", at: now }];
  const decor = game.den ? game.house[game.den] : undefined;
  switch (kind) {
    case "tab": {
      const tab = tabsOf(game).find((t) => t.id === arg);
      if (!tab || tab.id === game.tab) return [];
      Object.assign(game, { tab: tab.id, part: tab.parts[0].id, page: 0 });
      return [{ name: "tab", at: now }];
    }
    case "spot": {
      const spot = /** @type {Spot} */ (arg);
      if (!decor) return backdropAnswers(game, spot, now);
      const tab = tabsOf(game).find((t) => t.parts.some((p) => p.id === arg));
      if (!tab) return [];
      const opened = arg !== game.part;
      if (opened) Object.assign(game, { tab: tab.id, part: arg, page: 0 });
      const placed = decor[spot];
      const how = placed ? ANSWERS[placed.id] : undefined;
      if (!placed || !how) return opened ? [{ name: "tab", at: now }] : [];
      const { moment, cues } = answering(game, placed, spot, now);
      if (how.light) {
        const lit = { ...placed, lit: !placed.lit };
        return decorate(game, { ...decor, [spot]: lit }, now, {
          ...moment,
          quiet: true,
          cues,
        });
      }
      play(game, now, moment.length, moment.frame());
      return cues;
    }
    case "part":
      if (arg === game.part) return [];
      Object.assign(game, { part: arg, page: 0 });
      return [{ name: "tab", at: now }];
    case "page":
      game.page = Number(arg);
      return [{ name: "page", at: now }];
    case "tile":
      return decor
        ? denTile(game, Number(arg), now)
        : tile(game, Number(arg), now);
    case "swatch":
      return decor ? denSwatch(game, arg, now) : swatch(game, arg, now);
    case "undo": {
      if (game.den) {
        const was = game.undoDecor.at(-1);
        if (!was) return [];
        game.undoDecor = game.undoDecor.slice(0, -1);
        game.house = { ...game.house, [game.den]: was };
        game.playing = [];
        return [{ name: "undo", at: now }];
      }
      const back = game.undo.at(-1);
      if (!back) return [];
      game.undo = game.undo.slice(0, -1);
      game.look = back;
      game.playing = [];
      return [{ name: "undo", at: now }];
    }
    case "restart": {
      if (decor) {
        const after = { walls: decor.walls, floor: decor.floor };
        return decorate(game, after, now, {
          quiet: true,
          cues: [{ name: "restart", at: now }],
        });
      }
      const { cut, dye, pattern, second, charge, backdrop } = before;
      const after = request
        ? request.arrives
        : {
            ...BARE,
            cut,
            dye,
            charge,
            ...(pattern ? { pattern } : {}),
            ...(second ? { second } : {}),
            ...(backdrop ? { backdrop } : {}),
          };
      return change(game, after, now, {
        frame: () => (ms) => motion.surprise({ before, after }, ms),
        length: FEEL.poof + 700,
        quiet: true,
        cues: [{ name: "restart", at: now }],
      });
    }
    case "surprise": {
      if (decor) {
        const after = randomDecor(
          decorHave(game.guestStars),
          seeded(7919 * ++game.rolls + 13),
          DYES,
        );
        const spots = SPOT_ORDER.filter((spot) => after[spot]);
        return decorate(game, after, now, {
          frame: () => (ms) =>
            motion.furnishAll({ look: before, spots }, ms - FEEL.poof),
          length: FEEL.poof + spots.length * 70 + FEEL.drop + FEEL.roomSettle,
          lands: FEEL.poof + spots.length * 70 + FEEL.drop,
          cues: [{ name: "surprise", at: now }],
        });
      }
      const rand = seeded(7919 * ++game.rolls + 13);
      const asked = request ?? /** @type {Request} */ ({ arrives: before });
      const after = randomLook(asked, wardrobeOf(game), rand);
      return change(game, after, now, {
        frame: () => (ms) => motion.surprise({ before, after }, ms),
        length: FEEL.poof + 1000,
        lands: FEEL.poof + 420,
        cues: [{ name: "surprise", at: now }],
      });
    }
    case "shake": {
      const count = (before.clingers ?? []).length;
      if (!count || decor) return [];
      const after = { ...before, clingers: [] };
      return change(game, after, now, {
        frame: () => (ms) => ({
          look: ms < 150 ? before : after,
          pose: {
            tilt: 9 * Math.sin(ms / 24) * Math.max(0, 1 - ms / 380),
            face: "blink",
          },
        }),
        length: 400,
        lands: 150,
        cues: Array.from({ length: Math.min(3, count) }, (_, i) => ({
          name: "cling-off",
          at: now + 90 + i * 70,
        })),
      });
    }
    case "doll":
    case "step":
      if (decor) {
        play(game, now, FEEL.hop + 200, hop(before));
        return [{ name: "hop", at: now + FEEL.hop }];
      }
      if (request?.keeps?.includes("fur")) {
        play(game, now, 300, refusal(before));
        return [{ name: "miss", at: now }];
      }
      if (kind === "step") {
        // A key can't be held as a finger can, so it steps the static up a
        // level, and round to the first.
        const level = (before.charge + 1) % CHARGES.length;
        const after = { ...before, charge: level };
        return change(game, after, now, {
          frame: () => (ms) => motion.charge({ before, after }, ms),
          length: FEEL.charge * 2.2,
          lands: FEEL.charge * 0.5,
          cues: [{ name: level ? `charge-${level}` : "calm", at: now }],
        });
      }
      game.held = now;
      play(game, now, 60_000, (ms) =>
        motion.hold(
          { before, held: Infinity, palette: PALETTES[game.palette] },
          ms,
        ),
      );
      return before.charge < 3 ? [{ name: "charging", at: now }] : [];
    case "picture":
      game.card = { kind: "picture" };
      play(game, now, FEEL.flash + FEEL.print + 60, (ms) =>
        motion.picture({ look: before }, ms),
      );
      return [
        { name: "shutter", at: now },
        { name: "print", at: now + FEEL.flash },
      ];
    case "looks":
      game.card = { kind: "looks", looks: game.looks };
      return button;
    case "look": {
      if (arg === "keep") {
        if (game.looks.length >= ALBUM) return [{ name: "miss", at: now }];
        game.looks = [...game.looks, before];
        game.card = { kind: "looks", looks: game.looks };
        return [{ name: "save", at: now }];
      }
      const kept = game.looks[Number(arg)];
      if (!kept) return [];
      game.card = undefined;
      return change(game, kept, now, {
        frame: () => (ms) => motion.surprise({ before, after: kept }, ms),
        length: FEEL.poof + 700,
        cues: button,
      });
    }
    case "requests":
      game.card = {
        kind: "requests",
        stars: game.stars.slice(0, openOf(game)),
        open: openOf(game),
        guests: game.guestStars.slice(0, guestOpenOf(game)),
        guestOpen: guestOpenOf(game),
      };
      return button;
    case "request":
      return Number(arg) <= openOf(game) ? visit(game, Number(arg), now) : [];
    case "guest":
      return Number(arg) <= guestOpenOf(game)
        ? stay(game, Number(arg), now)
        : [];
    case "house": {
      const all = [...game.stars, ...game.guestStars];
      const stars = all.reduce((a, b) => a + b, 0);
      game.card = {
        kind: "house",
        stars,
        says: lianaSays({
          stars,
          seen: all.filter(Boolean).length,
          visitors: all.length,
          ...(game.woven ? { woven: game.woven } : {}),
        }),
      };
      delete game.woven;
      return [{ name: "house", at: now }];
    }
    case "room":
      if (!ROOM[arg]) return [];
      leaveVisit(game);
      Object.assign(game, { tab: "big", part: "big", page: 0, den: arg });
      Object.assign(game, { card: undefined, playing: [], undoDecor: [] });
      return [{ name: "door", at: now }];
    case "dress": {
      const den = game.den;
      if (!den || game.guest) return [];
      leaveDen(game);
      return change(game, { ...before, backdrop: `room:${den}` }, now, {
        cues: [{ name: "door", at: now }],
      });
    }
    case "done":
      return done(game, now);
    case "sound":
      game.sound = !game.sound;
      return button;
    case "card":
      if (arg === "next" && game.visit && game.visit < REQUESTS.length) {
        return [...button, ...visit(game, game.visit + 1, now)];
      }
      if (arg === "next" && game.guest && game.guest < GUESTS.length) {
        return [...button, ...stay(game, game.guest + 1, now)];
      }
      if (arg === "room" || arg === "dress") {
        leaveDen(game);
        leaveVisit(game);
        game.undo = [];
      }
      if (arg === "save" || arg === "share") return button;
      game.card = undefined;
      game.playing = [];
      return button;
    default:
      return [];
  }
}

/**
 * Plays a touch on the fuzzball being taken away before it lifts, as when
 * the page scrolls under it: the hold ends and the fur stays as it was.
 *
 * @param {Game} game
 * @param {number} now
 * @returns {Cue[]}
 */
export function cancel(game, now) {
  if (game.held === undefined) return [];
  game.held = undefined;
  game.playing = [];
  return [{ stop: "charging", at: now }];
}

/**
 * Plays the finger lifting from the fuzzball: its fur springs to the level
 * the hold reached, and a short tap is only a hop.
 *
 * @param {Game} game
 * @param {number} now
 * @returns {Cue[]}
 */
export function release(game, now) {
  if (game.held === undefined) return [];
  const began = game.held;
  const held = now - began;
  const before = game.look;
  const palette = PALETTES[game.palette];
  game.held = undefined;
  const stop = { stop: "charging", at: now };
  if (held < 180) {
    play(game, now, FEEL.hop + 200, hop(before));
    return [stop, { name: "hop", at: now + FEEL.hop }];
  }
  const { level } = motion.hold({ before, held, palette }, held);
  if (level === before.charge) {
    game.playing = [];
    return [stop];
  }
  const after = { ...before, charge: level };
  return change(game, after, now, {
    frame: () => (ms) => motion.hold({ before, held, palette }, ms),
    began,
    length: held + FEEL.charge * 2.2,
    lands: held,
    cues: [stop, { name: `charge-${level}`, at: now }],
  });
}
