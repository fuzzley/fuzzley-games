// A change that moves nothing on the stage, played as an aside: its
// moment heard and not seen, its sounds played beside the moment playing,
// which it leaves alone, as the design's act() starts no moment for a tab,
// a part or a page, a look kept or deleted, or a full album. So a tab
// opened as a thing flies on lets it land with its sound, and one opened
// during a hold lets the fur charge on.

import type { Change } from "../../rules/game/change";
import type { StageAtTap } from "./build";

/**
 * Returns whether a change moves nothing on the stage, so the moment it
 * plays as is an aside: a shelf opened, a look kept or deleted, a house
 * card never shown left, Liana's welcome closed, a full album's refusal, or
 * a move that leaves the stage showing what it showed.
 */
export function movesNothing(change: Change, { was, is }: StageAtTap): boolean {
  switch (change.kind) {
    case "shelf":
    case "kept":
    case "deleted":
    case "unshown":
    case "welcomed":
      return true;
    case "refused":
      return change.refusal.why === "albumFull";
    case "moved":
      return was.look === is.look && was.decor === is.decor;
    case "wear":
    case "cling":
    case "shake":
    case "dye":
    case "cut":
    case "pattern":
    case "charge":
    case "backdrop":
    case "look":
    case "place":
    case "tint":
    case "decor":
    case "answer":
    case "hold":
    case "letGo":
    case "hop":
    case "dressedUp":
    case "picture":
    case "begin":
    case "judged":
      return false;
  }
}
