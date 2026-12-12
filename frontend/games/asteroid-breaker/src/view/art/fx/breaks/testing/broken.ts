import type { ArtScale } from "@fz/phaser/shapes";
import {
  ROCK_KIND_IDS,
  type RockKindId,
  type RockSize,
} from "../../../../../rules/catalog/rocks";
import { sizesOf } from "../../../rocks/rock_art";
import type { Placed, Streak } from "../motion";
import { breakOf } from "../shapes";

/** Every kind of rock in every size it comes in. */
export const KINDS_AND_SIZES: readonly (readonly [RockKindId, RockSize])[] =
  ROCK_KIND_IDS.flatMap((kind) =>
    sizesOf(kind).map((size) => [kind, size] as const),
  );

/** Returns a record a polygon's place is written into. */
export function placed(): Placed {
  return { x: 0, y: 0, turn: 0, scale: 0, color: 0, alpha: 0 };
}

/** Returns a record a spark's line is written into. */
export function streak(): Streak {
  return { fromX: 0, fromY: 0, toX: 0, toY: 0, width: 0, color: 0, alpha: 0 };
}

/** The largest stone's first outline's break, which most specs break. */
export const STONE = breakOf({ kind: "stone", size: "large", outline: 0 });

/** A scale of a device pixel to a field unit and none to a CSS pixel, which pads nothing. */
export const UNPADDED: ArtScale = { unit: 1, pixelRatio: 0 };
