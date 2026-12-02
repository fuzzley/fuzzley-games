// The guests, numbered 1 to 6 in the order they ring, read from
// guests.json in this folder, the design's own.

import type { NumberedLevel } from "@fz/core/levels";
import guests from "./guests.json";
import { type VisitOfKind, numberedIn } from "./visit";
import { type GuestList, guestListOf } from "./visit_files";

/** Describes a guest in the game's list: its number, from 1, the guests' list, and the guest. */
export type GuestEntry = NumberedLevel<GuestList, VisitOfKind<"guest">>;

/** The guests as their file writes them, with the room they stay in. */
export const GUEST_LIST: GuestList = guestListOf(guests);

/** Every guest, numbered in the order they ring. */
export const GUESTS: readonly GuestEntry[] = numberedIn(
  [GUEST_LIST],
  (list) => list.guests,
);
