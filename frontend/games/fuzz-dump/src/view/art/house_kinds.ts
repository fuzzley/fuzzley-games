import type { FuzzballKind } from "@fz/phaser/fuzzball";
import type { KindId } from "../../rules/clumps/shapes";

/**
 * Each of the game's kinds, by its id, as the house kind of
 * `@fz/phaser/fuzzball` it is drawn as, its outline and its ink, so one
 * creature looks one way across the site.
 */
export const HOUSE_KINDS = {
  blue: "blue",
  red: "red",
  amber: "amber",
  green: "green",
  violet: "violet",
  pink: "pink",
} as const satisfies Readonly<Record<KindId, FuzzballKind>>;
