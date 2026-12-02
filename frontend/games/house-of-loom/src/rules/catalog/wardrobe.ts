// The wardrobe: the 62 things a fuzzball wears, by slot, and the record each
// is listed with. A thing's drawing is the view's.

import { isOneOf } from "@fz/core/records";
import type { ThingOf } from "@fz/dress-up/rules/slots";
import { BACKDROP_IDS, type BackdropId } from "./backdrops";
import { CUT_IDS, type CutId } from "./cuts";
import type { DyeId } from "./dyes";
import { PATTERN_IDS, type PatternId } from "./patterns";
import type { ThingSlot } from "./slots";
import type { StyleId } from "./styles";

/** Every thing a fuzzball wears, its hats, glasses, neck, face, clingers and seats in turn, each in the order its shelf shows them. */
export const THING_IDS = [
  "beanie",
  "earmuffs",
  "nightcap",
  "partyHat",
  "propeller",
  "crown",
  "topHat",
  "beret",
  "sunHat",
  "witchHat",
  "pumpkin",
  "cap",
  "sweatband",
  "flowerCrown",
  "sprout",
  "antennae",
  "roundSpecs",
  "shades",
  "starSpecs",
  "monocle",
  "goggles",
  "eyePatch",
  "visor",
  "scarf",
  "bowTie",
  "pearls",
  "garland",
  "bandana",
  "medal",
  "cape",
  "ruff",
  "starChain",
  "cheeks",
  "freckles",
  "lashes",
  "mustache",
  "starPaint",
  "fangs",
  "brows",
  "daisy",
  "leaf",
  "ladybug",
  "star",
  "moon",
  "bow",
  "button",
  "shell",
  "bolt",
  "burr",
  "spider",
  "pompom",
  "heart",
  "feather",
  "snowflake",
  "cushion",
  "stool",
  "skateboard",
  "cloud",
  "flowerpot",
  "swimRing",
  "cauldron",
  "giftBox",
] as const satisfies readonly string[];

/** A thing a fuzzball wears, such as "beanie". */
export type ThingId = (typeof THING_IDS)[number];

/** Describes a thing a fuzzball wears, as the catalog lists it: its slot, its styles and the dye it comes in. */
export interface WornThing<S extends ThingSlot> extends ThingOf<
  ThingId,
  S,
  DyeId
> {
  readonly styles: readonly StyleId[];
}

/** Describes a hat, which may press the fur under it flat, and may be fitted: drawn at its own size where every other hat is grown. */
export interface Hat extends WornThing<"hat"> {
  readonly presses: boolean;
  readonly fitted: boolean;
}

/** Describes a thing a fuzzball wears, a hat or another. */
export type Thing = Hat | WornThing<Exclude<ThingSlot, "hat">>;

/**
 * A tile of the wardrobe's 89: a thing worn, by its id, or a cut, a pattern
 * or a backdrop, by its kind and id, as `start.json` names them.
 */
export type WardrobeId =
  ThingId | `cut:${CutId}` | `pattern:${PatternId}` | `backdrop:${BackdropId}`;

/** Every thing a fuzzball wears, by its id, in the order its shelf shows them. */
export const WARDROBE = {
  beanie: {
    id: "beanie",
    name: "Beanie",
    slot: "hat",
    styles: ["cozy", "sporty"],
    dye: "coral",
    presses: true,
    fitted: false,
  },
  earmuffs: {
    id: "earmuffs",
    name: "Earmuffs",
    slot: "hat",
    styles: ["cozy"],
    dye: "pink",
    presses: false,
    fitted: true,
  },
  nightcap: {
    id: "nightcap",
    name: "Nightcap",
    slot: "hat",
    styles: ["cozy", "starry"],
    dye: "violet",
    presses: true,
    fitted: false,
  },
  partyHat: {
    id: "partyHat",
    name: "Party hat",
    slot: "hat",
    styles: ["silly"],
    dye: "pink",
    presses: true,
    fitted: false,
  },
  propeller: {
    id: "propeller",
    name: "Propeller cap",
    slot: "hat",
    styles: ["silly"],
    dye: "blue",
    presses: true,
    fitted: false,
  },
  crown: {
    id: "crown",
    name: "Crown",
    slot: "hat",
    styles: ["fancy"],
    dye: "gold",
    presses: true,
    fitted: false,
  },
  topHat: {
    id: "topHat",
    name: "Top hat",
    slot: "hat",
    styles: ["fancy", "spooky"],
    dye: "coral",
    presses: true,
    fitted: false,
  },
  beret: {
    id: "beret",
    name: "Beret",
    slot: "hat",
    styles: ["fancy"],
    dye: "coral",
    presses: true,
    fitted: false,
  },
  sunHat: {
    id: "sunHat",
    name: "Sun hat",
    slot: "hat",
    styles: ["sunny", "garden"],
    dye: "coral",
    presses: true,
    fitted: false,
  },
  witchHat: {
    id: "witchHat",
    name: "Witch hat",
    slot: "hat",
    styles: ["spooky", "starry"],
    dye: "violet",
    presses: true,
    fitted: false,
  },
  pumpkin: {
    id: "pumpkin",
    name: "Pumpkin hat",
    slot: "hat",
    styles: ["spooky", "garden"],
    dye: "orange",
    presses: true,
    fitted: false,
  },
  cap: {
    id: "cap",
    name: "Cap",
    slot: "hat",
    styles: ["sporty", "sunny"],
    dye: "blue",
    presses: true,
    fitted: false,
  },
  sweatband: {
    id: "sweatband",
    name: "Sweatband",
    slot: "hat",
    styles: ["sporty"],
    dye: "coral",
    presses: true,
    fitted: true,
  },
  flowerCrown: {
    id: "flowerCrown",
    name: "Flower crown",
    slot: "hat",
    styles: ["garden", "sunny"],
    dye: "pink",
    presses: true,
    fitted: true,
  },
  sprout: {
    id: "sprout",
    name: "Sprout",
    slot: "hat",
    styles: ["garden", "silly"],
    dye: "green",
    presses: false,
    fitted: false,
  },
  antennae: {
    id: "antennae",
    name: "Antennae",
    slot: "hat",
    styles: ["starry", "silly"],
    dye: "gold",
    presses: false,
    fitted: true,
  },
  roundSpecs: {
    id: "roundSpecs",
    name: "Round glasses",
    slot: "glasses",
    styles: ["cozy", "fancy"],
    dye: "cocoa",
  },
  shades: {
    id: "shades",
    name: "Sunglasses",
    slot: "glasses",
    styles: ["sunny", "sporty"],
    dye: "coral",
  },
  starSpecs: {
    id: "starSpecs",
    name: "Star glasses",
    slot: "glasses",
    styles: ["starry", "silly"],
    dye: "gold",
  },
  monocle: {
    id: "monocle",
    name: "Monocle",
    slot: "glasses",
    styles: ["fancy"],
    dye: "gold",
  },
  goggles: {
    id: "goggles",
    name: "Goggles",
    slot: "glasses",
    styles: ["sporty", "sunny"],
    dye: "teal",
  },
  eyePatch: {
    id: "eyePatch",
    name: "Eye patch",
    slot: "glasses",
    styles: ["spooky", "silly"],
    dye: "lint",
  },
  visor: {
    id: "visor",
    name: "Visor",
    slot: "glasses",
    styles: ["starry", "sporty"],
    dye: "teal",
  },
  scarf: {
    id: "scarf",
    name: "Scarf",
    slot: "neck",
    styles: ["cozy"],
    dye: "coral",
  },
  bowTie: {
    id: "bowTie",
    name: "Bow tie",
    slot: "neck",
    styles: ["fancy", "silly"],
    dye: "coral",
  },
  pearls: {
    id: "pearls",
    name: "Pearls",
    slot: "neck",
    styles: ["fancy"],
    dye: "cotton",
  },
  garland: {
    id: "garland",
    name: "Flower garland",
    slot: "neck",
    styles: ["sunny", "garden"],
    dye: "pink",
  },
  bandana: {
    id: "bandana",
    name: "Bandana",
    slot: "neck",
    styles: ["sporty"],
    dye: "blue",
  },
  medal: {
    id: "medal",
    name: "Medal",
    slot: "neck",
    styles: ["sporty"],
    dye: "blue",
  },
  cape: {
    id: "cape",
    name: "Cape",
    slot: "neck",
    styles: ["spooky", "starry"],
    dye: "violet",
  },
  ruff: {
    id: "ruff",
    name: "Ruff",
    slot: "neck",
    styles: ["silly", "fancy"],
    dye: "coral",
  },
  starChain: {
    id: "starChain",
    name: "Star necklace",
    slot: "neck",
    styles: ["starry"],
    dye: "gold",
  },
  cheeks: {
    id: "cheeks",
    name: "Rosy cheeks",
    slot: "face",
    styles: ["cozy", "garden"],
    dye: "pink",
  },
  freckles: {
    id: "freckles",
    name: "Freckles",
    slot: "face",
    styles: ["sunny", "garden"],
    dye: "cocoa",
  },
  lashes: {
    id: "lashes",
    name: "Lashes",
    slot: "face",
    styles: ["fancy"],
    dye: "lint",
  },
  mustache: {
    id: "mustache",
    name: "Mustache",
    slot: "face",
    styles: ["fancy", "silly"],
    dye: "cocoa",
  },
  starPaint: {
    id: "starPaint",
    name: "Star paint",
    slot: "face",
    styles: ["starry", "sporty"],
    dye: "gold",
  },
  fangs: {
    id: "fangs",
    name: "Fangs",
    slot: "face",
    styles: ["spooky"],
    dye: "cotton",
  },
  brows: {
    id: "brows",
    name: "Big brows",
    slot: "face",
    styles: ["silly"],
    dye: "cocoa",
  },
  daisy: {
    id: "daisy",
    name: "Daisy",
    slot: "clingers",
    styles: ["garden", "sunny"],
    dye: "cotton",
  },
  leaf: {
    id: "leaf",
    name: "Leaf",
    slot: "clingers",
    styles: ["garden"],
    dye: "green",
  },
  ladybug: {
    id: "ladybug",
    name: "Ladybug",
    slot: "clingers",
    styles: ["garden"],
    dye: "coral",
  },
  star: {
    id: "star",
    name: "Star",
    slot: "clingers",
    styles: ["starry"],
    dye: "gold",
  },
  moon: {
    id: "moon",
    name: "Moon",
    slot: "clingers",
    styles: ["starry", "spooky"],
    dye: "gold",
  },
  bow: {
    id: "bow",
    name: "Bow",
    slot: "clingers",
    styles: ["fancy", "silly"],
    dye: "pink",
  },
  button: {
    id: "button",
    name: "Button",
    slot: "clingers",
    styles: ["cozy"],
    dye: "blue",
  },
  shell: {
    id: "shell",
    name: "Shell",
    slot: "clingers",
    styles: ["sunny"],
    dye: "pink",
  },
  bolt: {
    id: "bolt",
    name: "Lightning bolt",
    slot: "clingers",
    styles: ["sporty", "starry"],
    dye: "gold",
  },
  burr: {
    id: "burr",
    name: "Burr",
    slot: "clingers",
    styles: ["spooky", "garden"],
    dye: "cocoa",
  },
  spider: {
    id: "spider",
    name: "Spider",
    slot: "clingers",
    styles: ["spooky"],
    dye: "lint",
  },
  pompom: {
    id: "pompom",
    name: "Pom-pom",
    slot: "clingers",
    styles: ["silly", "cozy"],
    dye: "teal",
  },
  heart: {
    id: "heart",
    name: "Heart",
    slot: "clingers",
    styles: ["cozy", "fancy"],
    dye: "coral",
  },
  feather: {
    id: "feather",
    name: "Feather",
    slot: "clingers",
    styles: ["fancy", "silly"],
    dye: "teal",
  },
  snowflake: {
    id: "snowflake",
    name: "Snowflake",
    slot: "clingers",
    styles: ["cozy"],
    dye: "cotton",
  },
  cushion: {
    id: "cushion",
    name: "Cushion",
    slot: "seat",
    styles: ["cozy"],
    dye: "coral",
  },
  stool: {
    id: "stool",
    name: "Velvet stool",
    slot: "seat",
    styles: ["fancy"],
    dye: "violet",
  },
  skateboard: {
    id: "skateboard",
    name: "Skateboard",
    slot: "seat",
    styles: ["sporty"],
    dye: "teal",
  },
  cloud: {
    id: "cloud",
    name: "Cloud",
    slot: "seat",
    styles: ["starry"],
    dye: "cotton",
  },
  flowerpot: {
    id: "flowerpot",
    name: "Flowerpot",
    slot: "seat",
    styles: ["garden"],
    dye: "orange",
  },
  swimRing: {
    id: "swimRing",
    name: "Swim ring",
    slot: "seat",
    styles: ["sunny"],
    dye: "coral",
  },
  cauldron: {
    id: "cauldron",
    name: "Cauldron",
    slot: "seat",
    styles: ["spooky"],
    dye: "lime",
  },
  giftBox: {
    id: "giftBox",
    name: "Gift box",
    slot: "seat",
    styles: ["silly"],
    dye: "pink",
  },
} as const satisfies Readonly<Record<ThingId, Thing>>;

/** Every tile of the wardrobe's 89: its cuts, its patterns, its backdrops and the things a fuzzball wears, each as `start.json` names it. */
export const WARDROBE_IDS: readonly WardrobeId[] = [
  ...CUT_IDS.map((id) => `cut:${id}` as const),
  ...PATTERN_IDS.map((id) => `pattern:${id}` as const),
  ...BACKDROP_IDS.map((id) => `backdrop:${id}` as const),
  ...THING_IDS,
];

/** Returns whether a value names one of the 62 things a fuzzball wears. */
export function isThingId(value: unknown): value is ThingId {
  return isOneOf(value, THING_IDS);
}

/** Returns whether a value names one of the wardrobe's 89 tiles, as `start.json` names them. */
export function isWardrobeId(value: unknown): value is WardrobeId {
  return isOneOf(value, WARDROBE_IDS);
}
