// The guests, numbered 1 to 6 in the order they ring, read from
// data/guests.json.

import type { NumberedLevel } from "@fz/core/levels";
import guests from "./data/guests.json";
import { type GuestList, guestListOf } from "./data/visit_files";
import { type VisitOfKind, numberedIn } from "./visit";

/** Describes a guest in the game's list: its number, from 1, the guests' list, and the guest. */
export type GuestEntry = NumberedLevel<GuestList, VisitOfKind<"guest">>;

/** The guests as their file writes them, with the room they stay in. */
export const GUEST_LIST: GuestList = guestListOf(guests);

/** Every guest, numbered in the order they ring. */
export const GUESTS: readonly GuestEntry[] = numberedIn(
  [GUEST_LIST],
  (list) => list.guests,
);
