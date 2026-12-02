// The 60 things a room holds, by spot, the record each is listed with, and
// how one answers a tap. A thing's drawing is the view's.

import { isOneOf } from "@fz/core/records";
import type { ThingOf } from "@fz/dress-up/rules/slots";
import type { DyeId } from "./dyes";
import type { SpotId } from "./spots";
import type { StyleId } from "./styles";

/** Every thing a room holds, its walls, floors, windows, wall things, things above, rugs, furniture and corners in turn, each in the order its shelf shows them. */
export const ROOM_THING_IDS = [
  "paint",
  "stripes",
  "dots",
  "panels",
  "woven",
  "starsWall",
  "tilesWall",
  "boards",
  "checkers",
  "carpet",
  "mat",
  "squareWindow",
  "roundWindow",
  "archedWindow",
  "shutters",
  "moonWindow",
  "windowBox",
  "tapestry",
  "portrait",
  "clock",
  "yarnShelf",
  "bunting",
  "mirror",
  "cobweb",
  "pennant",
  "starMap",
  "pendant",
  "paperLantern",
  "starMobile",
  "hangingPlant",
  "flags",
  "chandelier",
  "paperBats",
  "roundRug",
  "braided",
  "runner",
  "starRug",
  "flowerRug",
  "patchwork",
  "shag",
  "sofa",
  "bed",
  "loom",
  "stove",
  "tub",
  "bookshelf",
  "teaTable",
  "toyChest",
  "wardrobe",
  "goal",
  "deckChair",
  "floorLamp",
  "plant",
  "yarnBasket",
  "vase",
  "cactus",
  "telescope",
  "jackLantern",
  "ballBin",
  "rockingHorse",
] as const satisfies readonly string[];

/** A thing a room holds, such as "sofa". */
export type RoomThingId = (typeof ROOM_THING_IDS)[number];

/** Every way a room thing moves as it answers a tap. */
export const ANSWER_MOVES = [
  "swing",
  "rock",
  "bounce",
  "flutter",
  "pulse",
] as const satisfies readonly string[];

/** A way a room thing moves as it answers a tap, such as "rock". */
export type AnswerMove = (typeof ANSWER_MOVES)[number];

/** Every sound a room thing answers a tap with, less the "answer-" its sound's name begins with. */
export const ANSWER_SOUNDS = [
  "swish",
  "tink",
  "tinkle",
  "twinkle",
  "tick",
  "creak",
  "boing",
  "rustle",
  "click",
  "splash",
  "whistle",
  "clack",
] as const satisfies readonly string[];

/** A sound a room thing answers a tap with, such as "creak". */
export type AnswerSound = (typeof ANSWER_SOUNDS)[number];

/** Everything that flies from a room thing as it answers a tap. */
export const ANSWER_EFFECTS = [
  "stars",
  "drops",
  "steam",
] as const satisfies readonly string[];

/** What flies from a room thing as it answers a tap, such as "steam". */
export type AnswerEffect = (typeof ANSWER_EFFECTS)[number];

/** Describes how a room thing answers a tap. */
export interface Answer {
  readonly move: AnswerMove;
  readonly sound: AnswerSound;
  /** What flies from it, where anything does. */
  readonly effect?: AnswerEffect;
  /**
   * Where its light falls once lit, where it has one, which a tap switches:
   * the middle across and down and the radius, each a share of half its
   * picture's width from the picture's middle.
   */
  readonly light?: readonly [number, number, number];
  /** What a player sees, in words. */
  readonly does: string;
}

/** Describes a thing a room holds, as the catalog lists it: its spot, the slot of a room, its styles, the dye it comes in, and how it answers a tap, where it does. */
export interface RoomThing extends ThingOf<RoomThingId, SpotId, DyeId> {
  readonly styles: readonly StyleId[];
  readonly answer?: Answer;
}

/** Every thing a room holds, by its id, in the order its shelf shows them: its spot, its styles, the dye it comes in and, for all but the walls and the floors, how it answers a tap. */
export const ROOM_THINGS = {
  paint: {
    id: "paint",
    name: "Painted walls",
    slot: "walls",
    styles: [],
    dye: "lint",
  },
  stripes: {
    id: "stripes",
    name: "Striped walls",
    slot: "walls",
    styles: ["fancy"],
    dye: "teal",
  },
  dots: {
    id: "dots",
    name: "Dotted walls",
    slot: "walls",
    styles: ["silly"],
    dye: "pink",
  },
  panels: {
    id: "panels",
    name: "Paneled walls",
    slot: "walls",
    styles: ["cozy"],
    dye: "cocoa",
  },
  woven: {
    id: "woven",
    name: "Woven walls",
    slot: "walls",
    styles: ["cozy"],
    dye: "orange",
  },
  starsWall: {
    id: "starsWall",
    name: "Starry walls",
    slot: "walls",
    styles: ["starry"],
    dye: "violet",
  },
  tilesWall: {
    id: "tilesWall",
    name: "Tiled walls",
    slot: "walls",
    styles: [],
    dye: "blue",
  },
  boards: {
    id: "boards",
    name: "Floorboards",
    slot: "floor",
    styles: [],
    dye: "cocoa",
  },
  checkers: {
    id: "checkers",
    name: "Checkered floor",
    slot: "floor",
    styles: ["silly"],
    dye: "lint",
  },
  carpet: {
    id: "carpet",
    name: "Carpet",
    slot: "floor",
    styles: ["cozy"],
    dye: "coral",
  },
  mat: {
    id: "mat",
    name: "Woven mat",
    slot: "floor",
    styles: ["sunny"],
    dye: "gold",
  },
  squareWindow: {
    id: "squareWindow",
    name: "Curtains",
    slot: "window",
    styles: ["cozy"],
    dye: "coral",
    answer: { move: "flutter", sound: "swish", does: "The curtains ruffle." },
  },
  roundWindow: {
    id: "roundWindow",
    name: "Round window",
    slot: "window",
    styles: ["fancy"],
    dye: "gold",
    answer: { move: "pulse", sound: "tink", does: "The pane rings." },
  },
  archedWindow: {
    id: "archedWindow",
    name: "Arched window",
    slot: "window",
    styles: ["fancy"],
    dye: "violet",
    answer: { move: "pulse", sound: "tink", does: "The pane rings." },
  },
  shutters: {
    id: "shutters",
    name: "Shutters",
    slot: "window",
    styles: ["sunny"],
    dye: "teal",
    answer: { move: "flutter", sound: "creak", does: "The shutters rattle." },
  },
  moonWindow: {
    id: "moonWindow",
    name: "Moon window",
    slot: "window",
    styles: ["starry", "spooky"],
    dye: "blue",
    answer: {
      move: "pulse",
      sound: "twinkle",
      effect: "stars",
      does: "Stars come out.",
    },
  },
  windowBox: {
    id: "windowBox",
    name: "Window box",
    slot: "window",
    styles: ["garden"],
    dye: "green",
    answer: { move: "rock", sound: "rustle", does: "The flowers nod." },
  },
  tapestry: {
    id: "tapestry",
    name: "Tapestry",
    slot: "hanging",
    styles: ["fancy"],
    dye: "coral",
    answer: { move: "swing", sound: "swish", does: "It sways on its rod." },
  },
  portrait: {
    id: "portrait",
    name: "Portrait",
    slot: "hanging",
    styles: ["silly"],
    dye: "gold",
    answer: {
      move: "swing",
      sound: "creak",
      does: "It tips, then rights itself.",
    },
  },
  clock: {
    id: "clock",
    name: "Clock",
    slot: "hanging",
    styles: [],
    dye: "teal",
    answer: {
      move: "pulse",
      sound: "tick",
      does: "It ticks, tocks and chimes.",
    },
  },
  yarnShelf: {
    id: "yarnShelf",
    name: "Yarn shelf",
    slot: "hanging",
    styles: ["cozy"],
    dye: "pink",
    answer: { move: "bounce", sound: "boing", does: "The yarn wobbles." },
  },
  bunting: {
    id: "bunting",
    name: "Bunting",
    slot: "hanging",
    styles: ["silly"],
    dye: "coral",
    answer: { move: "flutter", sound: "swish", does: "It flutters." },
  },
  mirror: {
    id: "mirror",
    name: "Mirror",
    slot: "hanging",
    styles: ["fancy"],
    dye: "gold",
    answer: {
      move: "pulse",
      sound: "tink",
      effect: "stars",
      does: "It glints.",
    },
  },
  cobweb: {
    id: "cobweb",
    name: "Cobweb",
    slot: "hanging",
    styles: ["spooky"],
    dye: "cotton",
    answer: {
      move: "bounce",
      sound: "boing",
      does: "The spider bobs on its thread.",
    },
  },
  pennant: {
    id: "pennant",
    name: "Pennant",
    slot: "hanging",
    styles: ["sporty"],
    dye: "green",
    answer: { move: "flutter", sound: "swish", does: "It flutters." },
  },
  starMap: {
    id: "starMap",
    name: "Star map",
    slot: "hanging",
    styles: ["starry"],
    dye: "blue",
    answer: {
      move: "pulse",
      sound: "twinkle",
      effect: "stars",
      does: "Its stars twinkle.",
    },
  },
  pendant: {
    id: "pendant",
    name: "Hanging lamp",
    slot: "above",
    styles: [],
    dye: "gold",
    answer: {
      move: "swing",
      sound: "click",
      light: [0, 0.3, 1.3],
      does: "It swings, and its light goes on or off.",
    },
  },
  paperLantern: {
    id: "paperLantern",
    name: "Paper lantern",
    slot: "above",
    styles: ["sunny"],
    dye: "orange",
    answer: {
      move: "swing",
      sound: "click",
      light: [0, 0.15, 1.25],
      does: "It swings, and its light goes on or off.",
    },
  },
  starMobile: {
    id: "starMobile",
    name: "Star mobile",
    slot: "above",
    styles: ["starry"],
    dye: "gold",
    answer: {
      move: "swing",
      sound: "twinkle",
      effect: "stars",
      does: "It turns and twinkles.",
    },
  },
  hangingPlant: {
    id: "hangingPlant",
    name: "Hanging plant",
    slot: "above",
    styles: ["garden"],
    dye: "green",
    answer: { move: "swing", sound: "rustle", does: "It swings." },
  },
  flags: {
    id: "flags",
    name: "String of flags",
    slot: "above",
    styles: ["sporty"],
    dye: "blue",
    answer: { move: "flutter", sound: "swish", does: "The flags flutter." },
  },
  chandelier: {
    id: "chandelier",
    name: "Chandelier",
    slot: "above",
    styles: ["fancy"],
    dye: "gold",
    answer: {
      move: "swing",
      sound: "tinkle",
      light: [0, 0.1, 1.35],
      does: "It tinkles, and its light goes on or off.",
    },
  },
  paperBats: {
    id: "paperBats",
    name: "Paper bats",
    slot: "above",
    styles: ["spooky"],
    dye: "violet",
    answer: { move: "flutter", sound: "swish", does: "The bats flap." },
  },
  roundRug: {
    id: "roundRug",
    name: "Round rug",
    slot: "rug",
    styles: ["cozy"],
    dye: "coral",
    answer: { move: "flutter", sound: "swish", does: "It ripples." },
  },
  braided: {
    id: "braided",
    name: "Braided rug",
    slot: "rug",
    styles: ["garden"],
    dye: "green",
    answer: { move: "flutter", sound: "swish", does: "It ripples." },
  },
  runner: {
    id: "runner",
    name: "Striped runner",
    slot: "rug",
    styles: ["sporty"],
    dye: "blue",
    answer: { move: "flutter", sound: "swish", does: "It ripples." },
  },
  starRug: {
    id: "starRug",
    name: "Star rug",
    slot: "rug",
    styles: ["starry"],
    dye: "gold",
    answer: {
      move: "flutter",
      sound: "twinkle",
      effect: "stars",
      does: "It ripples, and its star twinkles.",
    },
  },
  flowerRug: {
    id: "flowerRug",
    name: "Flower rug",
    slot: "rug",
    styles: ["garden"],
    dye: "pink",
    answer: { move: "flutter", sound: "swish", does: "It ripples." },
  },
  patchwork: {
    id: "patchwork",
    name: "Patchwork rug",
    slot: "rug",
    styles: ["silly"],
    dye: "orange",
    answer: { move: "flutter", sound: "swish", does: "It ripples." },
  },
  shag: {
    id: "shag",
    name: "Shaggy rug",
    slot: "rug",
    styles: ["cozy"],
    dye: "cotton",
    answer: { move: "bounce", sound: "rustle", does: "It ruffles." },
  },
  sofa: {
    id: "sofa",
    name: "Sofa",
    slot: "big",
    styles: ["cozy"],
    dye: "teal",
    answer: { move: "bounce", sound: "boing", does: "It bounces." },
  },
  bed: {
    id: "bed",
    name: "Bed",
    slot: "big",
    styles: ["cozy"],
    dye: "violet",
    answer: { move: "bounce", sound: "boing", does: "It bounces." },
  },
  loom: {
    id: "loom",
    name: "Loom",
    slot: "big",
    styles: ["cozy"],
    dye: "coral",
    answer: { move: "pulse", sound: "clack", does: "It weaves a row." },
  },
  stove: {
    id: "stove",
    name: "Stove",
    slot: "big",
    styles: [],
    dye: "lint",
    answer: {
      move: "pulse",
      sound: "whistle",
      effect: "steam",
      does: "The kettle puffs.",
    },
  },
  tub: {
    id: "tub",
    name: "Bathtub",
    slot: "big",
    styles: ["silly"],
    dye: "cotton",
    answer: {
      move: "bounce",
      sound: "splash",
      effect: "drops",
      does: "A splash. The duck bobs.",
    },
  },
  bookshelf: {
    id: "bookshelf",
    name: "Bookshelf",
    slot: "big",
    styles: ["fancy"],
    dye: "cocoa",
    answer: {
      move: "rock",
      sound: "creak",
      does: "The books lean and settle.",
    },
  },
  teaTable: {
    id: "teaTable",
    name: "Tea table",
    slot: "big",
    styles: ["garden"],
    dye: "lime",
    answer: { move: "pulse", sound: "tink", does: "The cups clink." },
  },
  toyChest: {
    id: "toyChest",
    name: "Toy chest",
    slot: "big",
    styles: ["silly"],
    dye: "orange",
    answer: { move: "bounce", sound: "boing", does: "The lid hops." },
  },
  wardrobe: {
    id: "wardrobe",
    name: "Creaky wardrobe",
    slot: "big",
    styles: ["spooky"],
    dye: "cocoa",
    answer: { move: "rock", sound: "creak", does: "It creaks." },
  },
  goal: {
    id: "goal",
    name: "Goal",
    slot: "big",
    styles: ["sporty"],
    dye: "cotton",
    answer: { move: "flutter", sound: "swish", does: "The net ripples." },
  },
  deckChair: {
    id: "deckChair",
    name: "Deck chair",
    slot: "big",
    styles: ["sunny"],
    dye: "coral",
    answer: { move: "rock", sound: "creak", does: "It rocks." },
  },
  floorLamp: {
    id: "floorLamp",
    name: "Floor lamp",
    slot: "corner",
    styles: ["fancy"],
    dye: "gold",
    answer: {
      move: "rock",
      sound: "click",
      light: [0, -0.5, 1.05],
      does: "Its light goes on or off.",
    },
  },
  plant: {
    id: "plant",
    name: "Potted plant",
    slot: "corner",
    styles: ["garden"],
    dye: "green",
    answer: { move: "rock", sound: "rustle", does: "Its leaves rustle." },
  },
  yarnBasket: {
    id: "yarnBasket",
    name: "Yarn basket",
    slot: "corner",
    styles: ["cozy"],
    dye: "pink",
    answer: { move: "bounce", sound: "boing", does: "The yarn hops." },
  },
  vase: {
    id: "vase",
    name: "Vase of flowers",
    slot: "corner",
    styles: ["sunny"],
    dye: "blue",
    answer: { move: "rock", sound: "tink", does: "It wobbles." },
  },
  cactus: {
    id: "cactus",
    name: "Cactus",
    slot: "corner",
    styles: ["sunny"],
    dye: "green",
    answer: { move: "rock", sound: "rustle", does: "It wobbles." },
  },
  telescope: {
    id: "telescope",
    name: "Telescope",
    slot: "corner",
    styles: ["starry"],
    dye: "lint",
    answer: {
      move: "rock",
      sound: "twinkle",
      effect: "stars",
      does: "It swivels to a star.",
    },
  },
  jackLantern: {
    id: "jackLantern",
    name: "Jack-o'-lantern",
    slot: "corner",
    styles: ["spooky"],
    dye: "orange",
    answer: {
      move: "bounce",
      sound: "click",
      light: [0, 0.05, 1.1],
      does: "Its grin lights up, or goes dark.",
    },
  },
  ballBin: {
    id: "ballBin",
    name: "Ball bin",
    slot: "corner",
    styles: ["sporty"],
    dye: "blue",
    answer: { move: "bounce", sound: "boing", does: "The balls bounce." },
  },
  rockingHorse: {
    id: "rockingHorse",
    name: "Rocking horse",
    slot: "corner",
    styles: ["silly"],
    dye: "cocoa",
    answer: { move: "rock", sound: "creak", does: "It rocks." },
  },
} as const satisfies Readonly<Record<RoomThingId, RoomThing>>;

/** Returns whether a value names one of the 60 things a room holds. */
export function isRoomThingId(value: unknown): value is RoomThingId {
  return isOneOf(value, ROOM_THING_IDS);
}
