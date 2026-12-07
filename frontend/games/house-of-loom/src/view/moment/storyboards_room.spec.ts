import type { DyeId } from "../../rules/catalog/dyes";
import { ROOMS, type RoomId } from "../../rules/catalog/rooms";
import type { RoomThingId } from "../../rules/catalog/room_things";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import type { Change } from "../../rules/game/change";
import type { Decor, Placed } from "../../rules/house/decor";
import { NO_TURN } from "../../rules/judge/judged";
import { type ShortLook, lookOf } from "../../testing/looks";
import { type ShortDecor, answerOf } from "../../testing/rooms";
import { dressedUpIn, tapIn } from "../../testing/taps";
import { FEEL } from "./feel";
import { momentOf } from "./moment_of";
import {
  type Story,
  type Tap,
  describeStoryboards,
  hat,
  shot,
  tap,
} from "./testing/storyboard";

/** The guest room as a guest arrives, stripped to its walls and floor. */
const GUEST_ROOM: Decor = ROOMS.guestRoom.decor;

/** The look the rooms' storyboards stand the fuzzball in, the design's SUNNY. */
const SUNNY: ShortLook = {
  cut: "curly",
  dye: "coral",
  charge: 1,
  hat: "sunHat",
  glasses: "shades",
};

/** The look the "paint-and-dye" storyboard stands the fuzzball in, the design's SNOWY. */
const SNOWY: ShortLook = {
  cut: "topknot",
  dye: "violet",
  charge: 1,
  hat: "beanie",
  neck: "scarf",
  clingers: ["star"],
  backdrop: "snow",
};

/** The look the "decorating-a-room" storyboard stands the fuzzball in. */
const TEAL_CURLS: ShortLook = { cut: "curly", dye: "teal", charge: 1 };

/** The parlor as a game finds it. */
const PARLOR: ShortDecor = ROOMS.parlor.decor;

/** The bedroom as a game finds it. */
const BEDROOM: ShortDecor = ROOMS.bedroom.decor;

/** Returns a tap of a storyboard's script in a room, from the room as it showed to the room as the tap left it, written short, the fuzzball standing in it in a look written short. */
function tapInRoom(
  atMs: number,
  script: string,
  change: Change,
  was: ShortDecor,
  is: ShortDecor,
  look: ShortLook,
): Tap {
  return { atMs, script, change, stage: tapIn(was, is, look) };
}

/** Returns a tap of a storyboard's script in a room that opens another spot's shelf, the room left as it was. */
function shelfInRoom(
  atMs: number,
  script: string,
  part: SpotId,
  decor: ShortDecor,
  look: ShortLook,
): Tap {
  return tapInRoom(atMs, script, { kind: "shelf", part }, decor, decor, look);
}

/** Returns Dress up's tap of a storyboard's script: the fuzzball, in a look written short, gone from a room to the dressing room, the room its backdrop. */
function dressUp(
  atMs: number,
  room: RoomId,
  decor: ShortDecor,
  look: ShortLook,
): Tap {
  return {
    atMs,
    script: "dress",
    change: { kind: "dressedUp", room, was: lookOf(look).backdrop },
    stage: dressedUpIn(room, decor, look),
  };
}

/** Returns a change of a room that puts a thing in a spot, swaps it or takes it out, granting no wish. */
function furnished(
  room: RoomId,
  spot: SpotId,
  was: Placed | undefined,
  is: Placed | undefined,
): Change {
  return {
    kind: "place",
    room,
    spot,
    was,
    is,
    wishes: NO_TURN,
  };
}

/** Returns a change of a room that gives a spot's thing a dye, granting no wish. */
function tinted(room: RoomId, spot: SpotId, was: DyeId, is: DyeId): Change {
  return { kind: "tint", room, spot, was, is, wishes: NO_TURN };
}

/** Returns a change of the parlor whose spot's thing answers a tap, switching its lamp on or off where lit says. */
function answeredIn(spot: SpotId, thing: RoomThingId, lit?: boolean): Change {
  return {
    kind: "answer",
    room: "parlor",
    spot,
    thing,
    answer: answerOf(thing),
    lit,
  };
}

/** The parlor with a bookshelf where its sofa was. */
const SHELVED: ShortDecor = { ...PARLOR, big: "bookshelf" };

/** The parlor with nothing where its sofa was. */
const { big: _bookshelf, ...BARE_BIG } = SHELVED;

/** The bedroom with striped walls. */
const STRIPED: ShortDecor = { ...BEDROOM, walls: "stripes" };

/** The bedroom with its stripes dyed pink. */
const PINK: ShortDecor = { ...STRIPED, walls: { id: "stripes", dye: "pink" } };

/** The bedroom with a checked floor. */
const CHECKED: ShortDecor = { ...PINK, floor: "checkers" };

/** The bedroom with its bed dyed coral. */
const CORAL_BED: ShortDecor = { ...CHECKED, big: { id: "bed", dye: "coral" } };

/** The guest room with starry walls. */
const STARRY: ShortDecor = { ...GUEST_ROOM, walls: "starsWall" };

/** The guest room with a carpet. */
const CARPETED: ShortDecor = { ...STARRY, floor: "carpet" };

/** The guest room with its carpet dyed blue. */
const BLUE_CARPET: ShortDecor = {
  ...CARPETED,
  floor: { id: "carpet", dye: "blue" },
};

/** The guest room with a starry rug. */
const STAR_RUG: ShortDecor = { ...BLUE_CARPET, rug: "starRug" };

/** The guest room with a moon window. */
const MOON_WINDOW: ShortDecor = { ...STAR_RUG, window: "moonWindow" };

/** The guest room with a star map on the wall. */
const STAR_MAP: ShortDecor = { ...MOON_WINDOW, hanging: "starMap" };

/** The guest room with a bed. */
const BED: ShortDecor = { ...STAR_MAP, big: "bed" };

/** The guest room with a floor lamp. */
const FLOOR_LAMP: ShortDecor = { ...BED, corner: "floorLamp" };

/** The guest room with every spot filled, a star mobile the last. */
const STAR_MOBILE: ShortDecor = { ...FLOOR_LAMP, above: "starMobile" };

/** The look as it stands in the guest room in the dressing room. */
const IN_GUEST_ROOM: ShortLook = { ...TEAL_CURLS, backdrop: "room:guestRoom" };

/** The look in the guest room in a nightcap. */
const NIGHTCAP: ShortLook = { ...IN_GUEST_ROOM, hat: "nightcap" };

/** The look as it stands in the loom room in the dressing room. */
const IN_LOOM_ROOM: ShortLook = { ...SUNNY, backdrop: "room:loomRoom" };

/** The look in the loom room in a crown. */
const CROWNED: ShortLook = { ...IN_LOOM_ROOM, hat: "crown" };

/** The parlor with its hanging lamp lit. */
const LAMP_LIT: ShortDecor = { ...PARLOR, above: { id: "pendant", lit: true } };

/** The parlor with both its lamps lit. */
const LAMPS_LIT: ShortDecor = {
  ...LAMP_LIT,
  corner: { id: "floorLamp", lit: true },
};

/** The parlor with its hanging lamp gone dark, its floor lamp still lit. */
const LAMP_DARK: ShortDecor = { ...LAMPS_LIT, above: "pendant" };

/** The "a-room-answers" storyboard's tap that lights its hanging lamp. */
const HANGING_LAMP_ON = tapInRoom(
  200,
  "spot:above",
  answeredIn("above", "pendant", true),
  PARLOR,
  LAMP_LIT,
  SUNNY,
);

/** The "a-room-answers" storyboard's tap that lights its floor lamp too. */
const FLOOR_LAMP_ON = tapInRoom(
  1700,
  "spot:corner",
  answeredIn("corner", "floorLamp", true),
  LAMP_LIT,
  LAMPS_LIT,
  SUNNY,
);

/** The "a-room-answers" storyboard's tap that puts its hanging lamp out. */
const HANGING_LAMP_OFF = tapInRoom(
  6600,
  "spot:above",
  answeredIn("above", "pendant", false),
  LAMPS_LIT,
  LAMP_DARK,
  SUNNY,
);

/** The storyboards of the rooms, each tap and frame as the design's script has it, from its first tap: a frame before it shows the room as a game finds it, which no moment plays. */
const ROOM_STORYBOARDS: readonly Story[] = [
  {
    id: "furniture-lands",
    taps: [
      tapInRoom(
        200,
        "tile=bookshelf",
        furnished("parlor", "big", { id: "sofa" }, { id: "bookshelf" }),
        PARLOR,
        SHELVED,
        SUNNY,
      ),
      tapInRoom(
        1700,
        "tile=none",
        furnished("parlor", "big", { id: "bookshelf" }, undefined),
        SHELVED,
        BARE_BIG,
        SUNNY,
      ),
    ],
    shots: [
      shot(
        250,
        "Tap the bookshelf. Its tile dips.",
        (frame) => ({
          big: frame.decor?.big?.id,
          shown: frame.spots.big.fade < 1,
        }),
        { big: "bookshelf", shown: false },
      ),
      shot(
        400,
        "It drops in where the sofa was.",
        (frame) => ({
          shown: frame.spots.big.fade < 1,
          above: frame.spots.big.y < 0,
        }),
        { shown: true, above: true },
      ),
      shot(
        500,
        "It lands and squashes. The fuzzball feels the bump.",
        (frame) => ({
          squashed: frame.spots.big.scale < 1,
          bumped: frame.body.y < 0,
        }),
        { squashed: true, bumped: true },
      ),
      shot(
        1300,
        "Settled.",
        (frame) => ({ over: frame.over, big: frame.decor?.big?.id }),
        { over: true, big: "bookshelf" },
      ),
      shot(
        1900,
        "Tap Nothing and the spot is bare.",
        (frame) => ({ over: frame.over, big: frame.decor?.big }),
        { over: true, big: undefined },
      ),
    ],
  },
  {
    id: "paint-and-dye",
    taps: [
      tapInRoom(
        200,
        "tile=stripes",
        furnished("bedroom", "walls", { id: "starsWall" }, { id: "stripes" }),
        BEDROOM,
        STRIPED,
        SNOWY,
      ),
      tapInRoom(
        1300,
        "swatch:pink",
        tinted("bedroom", "walls", "teal", "pink"),
        STRIPED,
        PINK,
        SNOWY,
      ),
      shelfInRoom(2300, "part:floor", "floor", PINK, SNOWY),
      tapInRoom(
        2800,
        "tile=checkers",
        furnished(
          "bedroom",
          "floor",
          { id: "carpet", dye: "blue" },
          { id: "checkers" },
        ),
        PINK,
        CHECKED,
        SNOWY,
      ),
      shelfInRoom(3900, "tab:big", "big", CHECKED, SNOWY),
      tapInRoom(
        4400,
        "swatch:coral",
        tinted("bedroom", "big", "violet", "coral"),
        CHECKED,
        CORAL_BED,
        SNOWY,
      ),
    ],
    shots: [
      shot(
        330,
        "Tap striped walls. They wash in.",
        (frame) => ({
          walls: frame.decor?.walls.id,
          washing: frame.spots.walls.fade > 0,
        }),
        { walls: "stripes", washing: true },
      ),
      shot(
        1200,
        "Stripes come in teal.",
        (frame) => ({ over: frame.over, walls: frame.decor?.walls }),
        { over: true, walls: { id: "stripes" } },
      ),
      shot(
        1900,
        "Tap a color. The same 12 dye everything.",
        (frame) => ({ over: frame.over, walls: frame.decor?.walls }),
        { over: true, walls: { id: "stripes", dye: "pink" } },
      ),
      shot(
        3500,
        "The floor has a shelf of its own.",
        (frame) => ({
          floor: frame.decor?.floor,
          fade: frame.spots.floor.fade,
        }),
        { floor: { id: "checkers" }, fade: 0 },
      ),
      shot(
        5000,
        "The bed takes a color too.",
        (frame) => ({ over: frame.over, big: frame.decor?.big }),
        { over: true, big: { id: "bed", dye: "coral" } },
      ),
    ],
  },
  {
    id: "dress-up-in-a-room",
    taps: [
      dressUp(300, "loomRoom", ROOMS.loomRoom.decor, SUNNY),
      tap(1300, "tile=crown", hat("sunHat", "crown"), IN_LOOM_ROOM, CROWNED),
      tap(2700, "tab:scene", { kind: "shelf", part: "seat" }, CROWNED, CROWNED),
      tap(
        3100,
        "part:backdrop",
        { kind: "shelf", part: "backdrop" },
        CROWNED,
        CROWNED,
      ),
      tap(
        3700,
        "tile=room:bedroom",
        {
          kind: "backdrop",
          was: "room:loomRoom",
          is: "room:bedroom",
          wishes: NO_TURN,
        },
        CROWNED,
        { ...CROWNED, backdrop: "room:bedroom" },
      ),
    ],
    shots: [
      shot(
        800,
        "Tap Dress up. The room is now the backdrop.",
        (frame) => ({
          over: frame.over,
          backdrop: frame.look.backdrop,
          inRoom: frame.decor !== undefined,
        }),
        { over: true, backdrop: "room:loomRoom", inRoom: false },
      ),
      shot(
        2300,
        "Dress as you would anywhere.",
        (frame) => ({ hat: frame.look.hat?.id }),
        { hat: "crown" },
      ),
      shot(
        3500,
        "Every room is on the Backdrop shelf.",
        (frame) => ({ over: frame.over, backdrop: frame.look.backdrop }),
        { over: true, backdrop: "room:loomRoom" },
      ),
      shot(
        4300,
        "Tap one to move there.",
        (frame) => ({ over: frame.over, backdrop: frame.look.backdrop }),
        { over: true, backdrop: "room:bedroom" },
      ),
    ],
  },
  {
    id: "decorating-a-room",
    taps: [
      tapInRoom(
        400,
        "tile=starsWall",
        furnished("guestRoom", "walls", { id: "paint" }, { id: "starsWall" }),
        GUEST_ROOM,
        STARRY,
        TEAL_CURLS,
      ),
      shelfInRoom(1300, "part:floor", "floor", STARRY, TEAL_CURLS),
      tapInRoom(
        1700,
        "tile=carpet",
        furnished("guestRoom", "floor", { id: "boards" }, { id: "carpet" }),
        STARRY,
        CARPETED,
        TEAL_CURLS,
      ),
      tapInRoom(
        2600,
        "swatch:blue",
        tinted("guestRoom", "floor", "coral", "blue"),
        CARPETED,
        BLUE_CARPET,
        TEAL_CURLS,
      ),
      shelfInRoom(3400, "tab:rug", "rug", BLUE_CARPET, TEAL_CURLS),
      tapInRoom(
        3800,
        "tile=starRug",
        furnished("guestRoom", "rug", undefined, { id: "starRug" }),
        BLUE_CARPET,
        STAR_RUG,
        TEAL_CURLS,
      ),
      shelfInRoom(4800, "tab:window", "window", STAR_RUG, TEAL_CURLS),
      tapInRoom(
        5200,
        "tile=moonWindow",
        furnished("guestRoom", "window", undefined, { id: "moonWindow" }),
        STAR_RUG,
        MOON_WINDOW,
        TEAL_CURLS,
      ),
      shelfInRoom(6200, "tab:hanging", "hanging", MOON_WINDOW, TEAL_CURLS),
      tapInRoom(
        6600,
        "tile=starMap",
        furnished("guestRoom", "hanging", undefined, { id: "starMap" }),
        MOON_WINDOW,
        STAR_MAP,
        TEAL_CURLS,
      ),
      shelfInRoom(7600, "tab:big", "big", STAR_MAP, TEAL_CURLS),
      tapInRoom(
        8000,
        "tile=bed",
        furnished("guestRoom", "big", undefined, { id: "bed" }),
        STAR_MAP,
        BED,
        TEAL_CURLS,
      ),
      shelfInRoom(9000, "tab:corner", "corner", BED, TEAL_CURLS),
      tapInRoom(
        9400,
        "tile=floorLamp",
        furnished("guestRoom", "corner", undefined, { id: "floorLamp" }),
        BED,
        FLOOR_LAMP,
        TEAL_CURLS,
      ),
      shelfInRoom(10400, "tab:above", "above", FLOOR_LAMP, TEAL_CURLS),
      tapInRoom(
        10800,
        "tile=starMobile",
        furnished("guestRoom", "above", undefined, { id: "starMobile" }),
        FLOOR_LAMP,
        STAR_MOBILE,
        TEAL_CURLS,
      ),
      dressUp(12200, "guestRoom", STAR_MOBILE, TEAL_CURLS),
      tap(
        13100,
        "tile=nightcap",
        hat(undefined, "nightcap"),
        IN_GUEST_ROOM,
        NIGHTCAP,
      ),
      tap(14600, "picture", { kind: "picture" }, NIGHTCAP, NIGHTCAP),
    ],
    shots: [
      shot(
        3200,
        "Walls and a floor.",
        (frame) => ({
          over: frame.over,
          walls: frame.decor?.walls,
          floor: frame.decor?.floor,
        }),
        {
          over: true,
          walls: { id: "starsWall" },
          floor: { id: "carpet", dye: "blue" },
        },
      ),
      shot(
        5900,
        "A rug and a window.",
        (frame) => ({
          rug: frame.decor?.rug?.id,
          window: frame.decor?.window?.id,
        }),
        { rug: "starRug", window: "moonWindow" },
      ),
      shot(
        8800,
        "Something on the wall, and a bed.",
        (frame) => ({
          hanging: frame.decor?.hanging?.id,
          big: frame.decor?.big?.id,
        }),
        { hanging: "starMap", big: "bed" },
      ),
      shot(
        11800,
        "A lamp, a mobile. Every spot filled.",
        (frame) => ({
          over: frame.over,
          spots: Object.keys(frame.decor ?? {}).length,
        }),
        { over: true, spots: SPOT_IDS.length },
      ),
      shot(
        15700,
        "Dress up in it, and take a picture.",
        (frame, effects) => ({
          over: frame.over,
          backdrop: frame.look.backdrop,
          hat: frame.look.hat?.id,
          flash: effects.flash,
        }),
        {
          over: true,
          backdrop: "room:guestRoom",
          hat: "nightcap",
          flash: 0,
        },
      ),
    ],
  },
  {
    id: "a-room-answers",
    taps: [
      HANGING_LAMP_ON,
      FLOOR_LAMP_ON,
      tapInRoom(
        3000,
        "spot:big",
        answeredIn("big", "sofa"),
        LAMPS_LIT,
        LAMPS_LIT,
        SUNNY,
      ),
      tapInRoom(
        4000,
        "spot:hanging",
        answeredIn("hanging", "portrait"),
        LAMPS_LIT,
        LAMPS_LIT,
        SUNNY,
      ),
      tapInRoom(
        5400,
        "spot:window",
        answeredIn("window", "squareWindow"),
        LAMPS_LIT,
        LAMPS_LIT,
        SUNNY,
      ),
      HANGING_LAMP_OFF,
    ],
    // The lit frames read the room the tap leaves, which the stage gives and
    // no moment plays; that the moment switches each lamp is held by its
    // light effect, below.
    shots: [
      shot(
        420,
        "Tap the hanging lamp. It swings, and its light comes on.",
        (frame) => ({
          swinging: frame.spots.above.turn > 0,
          lit: frame.decor?.above?.lit,
        }),
        { swinging: true, lit: true },
      ),
      shot(
        1950,
        "The floor lamp lights too. A light stays on.",
        (frame) => ({
          above: frame.decor?.above?.lit,
          corner: frame.decor?.corner?.lit,
        }),
        { above: true, corner: true },
      ),
      shot(
        3090,
        "The sofa bounces.",
        (frame) => ({ bouncing: frame.spots.big.squash < 1 }),
        { bouncing: true },
      ),
      shot(
        4250,
        "The portrait tips, then rights itself.",
        (frame) => ({ tipped: frame.spots.hanging.turn !== 0 }),
        { tipped: true },
      ),
      shot(
        7300,
        "Tap a lamp again and it goes dark.",
        (frame) => ({
          above: frame.decor?.above?.lit,
          corner: frame.decor?.corner?.lit,
        }),
        { above: undefined, corner: true },
      ),
    ],
  },
];

describeStoryboards(ROOM_STORYBOARDS);

describe("the lamps of the storyboard a-room-answers", () => {
  it.each([
    { tap: HANGING_LAMP_ON, spot: "above", on: true },
    { tap: FLOOR_LAMP_ON, spot: "corner", on: true },
    { tap: HANGING_LAMP_OFF, spot: "above", on: false },
  ] as const)(
    "switches the lamp in $spot as its tap lands, on: $on",
    ({ tap: { change, stage }, spot, on }) => {
      expect(momentOf(change, stage, FEEL, "full").effects).toContainEqual({
        kind: "light",
        atMs: 0,
        spot,
        on,
      });
    },
  );
});
