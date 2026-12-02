// The 9 backdrops a look stands on, each with the styles a wish for a place
// asks of it.

import { isOneOf } from "@fz/core/records";
import type { StyleId } from "./styles";

/** Every backdrop, in the order a shelf shows them. */
export const BACKDROP_IDS = [
  "plain",
  "beach",
  "snow",
  "stage",
  "moonlit",
  "field",
  "party",
  "space",
  "meadow",
] as const satisfies readonly string[];

/** A backdrop, such as "moonlit". */
export type BackdropId = (typeof BACKDROP_IDS)[number];

/** Describes a backdrop, as the catalog lists it. */
export interface Backdrop {
  readonly id: BackdropId;
  /** The word a player reads on its tile. */
  readonly name: string;
  readonly styles: readonly StyleId[];
}

/** Every backdrop, by its id, in the order a shelf shows them: its name and the styles a wish for a place asks of it. */
export const BACKDROPS = {
  plain: { id: "plain", name: "Plain", styles: [] },
  beach: { id: "beach", name: "Beach", styles: ["sunny"] },
  snow: { id: "snow", name: "Snowy hill", styles: ["cozy"] },
  stage: { id: "stage", name: "On stage", styles: ["fancy"] },
  moonlit: { id: "moonlit", name: "Moonlit night", styles: ["spooky"] },
  field: { id: "field", name: "Playing field", styles: ["sporty"] },
  party: { id: "party", name: "Party", styles: ["silly"] },
  space: { id: "space", name: "Outer space", styles: ["starry"] },
  meadow: { id: "meadow", name: "Meadow", styles: ["garden"] },
} as const satisfies Readonly<Record<BackdropId, Backdrop>>;

/** Returns whether a value names one of the 9 backdrops. */
export function isBackdropId(value: unknown): value is BackdropId {
  return isOneOf(value, BACKDROP_IDS);
}
