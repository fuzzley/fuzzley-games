import { ROOMS } from "../../rules/catalog/rooms";
import type { SpotId } from "../../rules/catalog/spots";
import type { Decor } from "../../rules/house/decor";
import type { Judged, WishIndex } from "../../rules/judge/judged";
import type { Visit } from "../../rules/visits/visit";
import { type ShortLook, lookOf } from "../../testing/looks";
import { tapOn } from "../../testing/taps";
import { BEACH_DAY, FIRST_GUEST, GAME_DAY } from "../../testing/visits";
import {
  type Played,
  type Story,
  TILE,
  type Tap,
  describeStoryboards,
  flyer,
  hat,
  shot,
  sounded,
  tap,
} from "./testing/storyboard";

/** Returns a tap of a storyboard's script that begins a visit, the fuzzball before it hopping off where one was in play, in a room where given. */
function begins(
  atMs: number,
  script: string,
  visit: Visit,
  left: ShortLook | undefined,
  decor?: Decor,
): Tap {
  return {
    atMs,
    script,
    change: {
      kind: "begin",
      visit,
      left: left === undefined ? undefined : lookOf(left),
    },
    stage: { ...tapOn(left ?? {}, {}), is: { look: visit.arrives, decor } },
  };
}

/** Returns a tap of a storyboard's script that puts a thing in an empty spot of the guest room as the first guest stays, granting its wish at a place in its 3. */
function placed(
  atMs: number,
  script: string,
  spot: SpotId,
  [was, is]: readonly [Decor, Decor],
  wish: WishIndex,
  judged: Judged,
): Tap {
  const look = FIRST_GUEST.arrives;
  return {
    atMs,
    script,
    change: {
      kind: "place",
      room: "guestRoom",
      spot,
      was: undefined,
      is: is[spot],
      wishes: { ticked: [wish], unticked: [], minded: false },
    },
    stage: {
      ...tapOn({}, {}, { tile: TILE, judged }),
      was: { look, decor: was },
      is: { look, decor: is },
    },
  };
}

/** Returns the bells of the wishes a moment has granted by a while into it, in order. */
function rung(played: Played): readonly string[] {
  return sounded(played).filter((sound) => /^wish-\d$/.test(sound));
}

/** Returns whether a visit's card is up by a while into a moment. */
function risen({ moment, ms }: Played): boolean {
  return moment.card !== undefined && moment.card.untilMs <= ms;
}

/** Returns how many of a visit's stars are lit on its card by a while into a moment. */
function litStars({ moment, ms }: Played): number {
  return (moment.card?.litMs ?? []).filter((litMs) => litMs <= ms).length;
}

/** Returns whether the gift woven shows on a visit's card by a while into a moment. */
function giftShown({ moment, ms }: Played): boolean {
  const giftMs = moment.card?.giftMs;
  return giftMs !== undefined && giftMs <= ms;
}

/** The look request 19, Nothing silly, arrives in. */
const NOTHING_SILLY: ShortLook = { dye: "cocoa", hat: "partyHat" };

/** Its look once a beanie replaces its party hat. */
const SERIOUS: ShortLook = { ...NOTHING_SILLY, hat: "beanie" };

/** Its look once a mustache goes on with the beanie. */
const SILLY: ShortLook = { ...SERIOUS, face: "mustache" };

/** The look Beach day is done in, as the "done" storyboard dresses it. */
const BEACH_DONE: ShortLook = {
  cut: "curly",
  dye: "coral",
  hat: "sunHat",
  glasses: "shades",
  backdrop: "beach",
};

/** The first guest standing in the guest room it is done with. */
const FIRST_GUEST_STAYS: ShortLook = {
  cut: "curly",
  dye: "teal",
  hat: "nightcap",
};

/** Beach day's visitor as it arrives. */
const BEACH_ARRIVES: ShortLook = { cut: "curly", dye: "coral" };

/** Beach day's visitor once a sun hat is on. */
const SUN_HAT: ShortLook = { ...BEACH_ARRIVES, hat: "sunHat" };

/** Beach day's visitor once shades are on with the sun hat. */
const SHADES: ShortLook = { ...SUN_HAT, glasses: "shades" };

/** The guest room as a guest arrives, stripped to its walls and floor. */
const GUEST_ROOM: Decor = ROOMS.guestRoom.decor;

/** The guest room once the first guest has a bed. */
const WITH_A_BED: Decor = { ...GUEST_ROOM, big: { id: "bed" } };

/** The guest room once a rug is down by the bed. */
const WITH_A_RUG: Decor = { ...WITH_A_BED, rug: { id: "roundRug" } };

/** The guest room once a window looks out over them. */
const WITH_A_WINDOW: Decor = {
  ...WITH_A_RUG,
  window: { id: "squareWindow" },
};

/** The storyboards of requests and guests, each tap and frame as the design's script has it. */
const VISIT_STORYBOARDS: readonly Story[] = [
  {
    id: "a-request-arrives",
    taps: [begins(1700, "request:3", GAME_DAY, undefined)],
    shots: [
      shot(
        1850,
        "A bell. The fuzzball hops in.",
        (frame, _, played) => ({
          fromTheSide: frame.body.x > 0,
          hopping: frame.body.y < 0,
          sounds: sounded(played),
        }),
        { fromTheSide: true, hopping: true, sounds: ["bell", "hello"] },
      ),
      shot(
        2160,
        "3 hops, each shorter than the last.",
        (frame, _, played) => ({
          across: Math.round(frame.body.x),
          hopping: frame.body.y < 0,
          landed: sounded(played).filter((sound) => sound === "hop").length,
        }),
        // 330 across, less the first hop's 150 and 91% of the second's 110.
        { across: 80, hopping: true, landed: 1 },
      ),
      shot(
        2900,
        "Its card says what it wishes for.",
        (frame, _, played) => ({
          standing: frame.body.x === 0 && frame.body.y === 0,
          card: risen(played),
        }),
        { standing: true, card: true },
      ),
    ],
  },
  {
    id: "it-minds",
    taps: [
      tap(
        200,
        "tile=beanie",
        {
          kind: "wear",
          slot: "hat",
          was: { id: "partyHat" },
          is: { id: "beanie" },
          wishes: { ticked: [0], unticked: [], minded: false },
        },
        NOTHING_SILLY,
        SERIOUS,
        { tile: TILE, judged: { granted: [true, true, false], stars: 2 } },
      ),
      tap(
        2100,
        "tile=mustache",
        {
          kind: "wear",
          slot: "face",
          was: undefined,
          is: { id: "mustache" },
          wishes: { ticked: [], unticked: [0], minded: true },
        },
        SERIOUS,
        SILLY,
        { tile: TILE, judged: { granted: [false, true, false], stars: 1 } },
      ),
      tap(
        3400,
        "undo",
        {
          kind: "look",
          how: "undo",
          was: lookOf(SILLY),
          is: lookOf(SERIOUS),
          wishes: { ticked: [0], unticked: [], minded: false },
        },
        SILLY,
        SERIOUS,
        { judged: { granted: [true, true, false], stars: 2 } },
      ),
    ],
    shots: [
      shot(
        900,
        "The beanie replaces it. Nothing silly: granted.",
        (frame, _, played) => ({
          hat: frame.look.hat?.id,
          face: frame.face,
          bell: sounded(played).at(-1),
        }),
        { hat: "beanie", face: "happy", bell: "wish-2" },
      ),
      shot(
        2350,
        "Now a mustache, which is silly.",
        (frame) => ({ flying: flyer(frame)?.id, face: frame.face }),
        { flying: "mustache", face: "wide" },
      ),
      shot(
        2700,
        "It frowns and shakes. The wish unticks.",
        (frame, _, played) => ({
          face: frame.face,
          shaking: frame.body.turn !== 0,
          sound: sounded(played).at(-1),
        }),
        { face: "cross", shaking: true, sound: "dislike" },
      ),
      shot(
        3300,
        "Nothing is taken away. The mustache stays on.",
        (frame) => ({
          mustache: frame.look.face?.id,
          face: frame.face,
          over: frame.over,
        }),
        { mustache: "mustache", face: "rest", over: true },
      ),
      shot(
        3600,
        "Undo, or carry on. It is your call.",
        (frame, _, played) => ({
          mustache: frame.look.face,
          over: frame.over,
          sounds: sounded(played),
        }),
        { mustache: undefined, over: true, sounds: ["undo"] },
      ),
    ],
  },
  {
    id: "done",
    taps: [
      tap(
        300,
        "done",
        {
          kind: "judged",
          visit: BEACH_DAY,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: BEACH_DAY.gift, isNew: true },
        },
        BEACH_DONE,
        BEACH_DONE,
      ),
      begins(4300, "card:next", GAME_DAY, BEACH_DONE),
    ],
    shots: [
      shot(
        560,
        "A crouch.",
        (frame) => ({ crouched: frame.body.squash < 1, face: frame.face }),
        { crouched: true, face: "wide" },
      ),
      shot(
        820,
        "A jump, in a burst of fluff.",
        (frame, effects) => ({
          jumping: frame.body.y < 0,
          fluff: effects.tuftsDrawn > 0,
          face: frame.face,
        }),
        { jumping: true, fluff: true, face: "happy" },
      ),
      shot(
        1500,
        "The card rises. The stars light one at a time.",
        (_, __, played) => ({
          risen: (played.moment.card?.untilMs ?? Infinity) <= played.ms,
          lit: litStars(played),
        }),
        // The first star lights with its sound, 80 after this frame.
        { risen: true, lit: 0 },
      ),
      shot(
        2600,
        "A first star brings a gift.",
        (_, __, played) => ({
          lit: litStars(played),
          gift: giftShown(played),
        }),
        // The design's mock shows the gift on the card from the start, as
        // the sketch's count() does; its decision 35 has the loom clack
        // first, 20 after this frame, and the gift show 620 later.
        { lit: 3, gift: false },
      ),
      shot(
        5300,
        "Next request. One hops off, the next hops in.",
        (frame, _, played) => ({
          cut: frame.look.cut,
          hopping: frame.body.y < 0,
          sounds: sounded(played),
        }),
        {
          cut: "spiky",
          hopping: true,
          sounds: ["goodbye", "bell", "hello", "hop", "hop"],
        },
      ),
    ],
  },
  {
    id: "a-whole-request",
    taps: [
      begins(2000, "request:2", BEACH_DAY, undefined),
      tap(
        5000,
        "tile=sunHat",
        hat(undefined, "sunHat", true),
        BEACH_ARRIVES,
        SUN_HAT,
        {
          tile: TILE,
          judged: { granted: [false, true, false], stars: 1 },
        },
      ),
      tap(
        6900,
        "tile=shades",
        {
          kind: "wear",
          slot: "glasses",
          was: undefined,
          is: { id: "shades" },
          wishes: { ticked: [0], unticked: [], minded: false },
        },
        SUN_HAT,
        SHADES,
        { tile: TILE, judged: { granted: [true, true, false], stars: 2 } },
      ),
      tap(
        9500,
        "tile=beach",
        {
          kind: "backdrop",
          was: "plain",
          is: "beach",
          wishes: { ticked: [2], unticked: [], minded: false },
        },
        SHADES,
        BEACH_DONE,
        { tile: TILE, judged: { granted: [true, true, true], stars: 3 } },
      ),
      tap(
        11300,
        "done",
        {
          kind: "judged",
          visit: BEACH_DAY,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: BEACH_DAY.gift, isNew: true },
        },
        BEACH_DONE,
        BEACH_DONE,
      ),
    ],
    shots: [
      shot(
        4000,
        "Beach day: 3 wishes.",
        (frame, _, played) => ({
          cut: frame.look.cut,
          card: risen(played),
        }),
        { cut: "curly", card: true },
      ),
      shot(
        5800,
        "A sun hat. 1 wish.",
        (frame, _, played) => ({
          hat: frame.look.hat?.id,
          bells: rung(played),
        }),
        { hat: "sunHat", bells: ["wish-1"] },
      ),
      shot(
        7700,
        "Shades. 2 sunny things.",
        (frame, _, played) => ({
          glasses: frame.look.glasses?.id,
          bells: rung(played),
        }),
        { glasses: "shades", bells: ["wish-2"] },
      ),
      shot(
        10400,
        "A sunny backdrop. All 3.",
        (frame, _, played) => ({
          backdrop: frame.look.backdrop,
          bells: rung(played),
          chord: sounded(played).includes("perfect"),
        }),
        { backdrop: "beach", bells: ["wish-3"], chord: true },
      ),
      shot(13400, "3 stars.", (_, __, played) => ({ lit: litStars(played) }), {
        lit: 3,
      }),
      shot(
        14600,
        "A swim ring to keep.",
        (_, __, played) => ({ gift: giftShown(played) }),
        { gift: true },
      ),
    ],
  },
  {
    id: "a-guest-stays",
    taps: [
      begins(2300, "guest:1", FIRST_GUEST, undefined, GUEST_ROOM),
      placed(5500, "tile=bed", "big", [GUEST_ROOM, WITH_A_BED], 0, {
        granted: [true, false, false],
        stars: 1,
      }),
      placed(7600, "tile=roundRug", "rug", [WITH_A_BED, WITH_A_RUG], 1, {
        granted: [true, true, false],
        stars: 2,
      }),
      placed(
        9700,
        "tile=squareWindow",
        "window",
        [WITH_A_RUG, WITH_A_WINDOW],
        2,
        { granted: [true, true, true], stars: 3 },
      ),
      tap(
        11700,
        "done",
        {
          kind: "judged",
          visit: FIRST_GUEST,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: FIRST_GUEST.gift, isNew: true },
        },
        FIRST_GUEST_STAYS,
        FIRST_GUEST_STAYS,
      ),
    ],
    shots: [
      shot(
        4400,
        "First guest: 3 wishes for the guest room.",
        (frame, _, played) => ({
          room: frame.decor,
          cut: frame.look.cut,
          card: risen(played),
        }),
        { room: GUEST_ROOM, cut: "curly", card: true },
      ),
      shot(
        6400,
        "A bed. 1 wish.",
        (_, __, played) => ({ bells: rung(played) }),
        { bells: ["wish-1"] },
      ),
      shot(8600, "A rug. 2.", (_, __, played) => ({ bells: rung(played) }), {
        bells: ["wish-2"],
      }),
      shot(
        10900,
        "A window. All 3.",
        (_, __, played) => ({
          bells: rung(played),
          chord: sounded(played).includes("perfect"),
        }),
        { bells: ["wish-3"], chord: true },
      ),
      shot(
        14600,
        "3 stars, and a flower rug off the loom.",
        (_, __, played) => ({
          lit: litStars(played),
          loom: sounded(played).includes("loom"),
          gift: giftShown(played),
        }),
        // The design's mock shows the gift on the card as the loom clacks,
        // as the sketch's count() does; its decision 35 has the gift show
        // 620 after the clack, 40 after this frame.
        { lit: 3, loom: true, gift: false },
      ),
    ],
  },
  {
    id: "liana-weaves-a-gift",
    taps: [
      tap(
        300,
        "done",
        {
          kind: "judged",
          visit: FIRST_GUEST,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: FIRST_GUEST.gift, isNew: true },
        },
        FIRST_GUEST_STAYS,
        FIRST_GUEST_STAYS,
      ),
    ],
    shots: [
      shot(
        2100,
        "Done. The stars are counted.",
        (_, __, played) => ({
          lit: litStars(played),
          gift: giftShown(played),
        }),
        { lit: 2, gift: false },
      ),
      shot(
        3700,
        "The loom clacks. A flower rug, from Liana.",
        (_, __, played) => ({
          loom: sounded(played).includes("loom"),
          gift: giftShown(played),
        }),
        { loom: true, gift: true },
      ),
    ],
  },
];

describeStoryboards(VISIT_STORYBOARDS);
