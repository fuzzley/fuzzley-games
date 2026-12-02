// The kinds of wish a visitor minds seeing broken: a wish for something it
// won't have, as nothing silly or no frizz. A change that breaks one of
// these, and grants nothing, has the visitor shake its head, where any
// other wish broken only sighs.

import type { LookWish, RoomWish } from "./wishes";

/** The kinds of a request's wish its fuzzball minds seeing broken. */
export const MINDS = [
  "notStyle",
  "notDye",
  "notCharge",
  "bare",
  "atMost",
  "only",
] as const satisfies readonly LookWish["kind"][];

/** What a guest's wish asks that the guest minds seeing broken. */
export const ROOM_MINDS = [
  "noStyle",
  "bare",
] as const satisfies readonly RoomWish["ask"][];
