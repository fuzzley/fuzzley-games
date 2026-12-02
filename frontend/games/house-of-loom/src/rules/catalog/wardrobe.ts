// The wardrobe: the 62 things a fuzzball wears, by slot, and the record each
// is listed with. A thing's drawing is the view's.

import { isOneOf } from "@fz/core/records";
import type { ThingOf } from "@fz/dress-up/rules/slots";
import type { BackdropId } from "./backdrops";
import type { CutId } from "./cuts";
import type { DyeId } from "./dyes";
import type { PatternId } from "./patterns";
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

/** Returns whether a value names one of the 62 things a fuzzball wears. */
export function isThingId(value: unknown): value is ThingId {
  return isOneOf(value, THING_IDS);
}
