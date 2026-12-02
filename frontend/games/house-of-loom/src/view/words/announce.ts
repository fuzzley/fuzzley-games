// What the announcer says of a tap, from what it changed: the words a
// player hears in place of what they see. A change that changes nothing
// says nothing, and the changes whose words are still to be written say
// nothing yet.

import { chargeWordsOf } from "../../rules/catalog/charges";
import type { AllAtOnce, Change } from "../../rules/game/change";
import { decorWords } from "../../rules/house/decor_words";
import { lookWords } from "../../rules/look/look_words";
import { roomAnnouncement } from "./announce_room";

/** What a whole look or room changed at once is said as, before what it shows, or nothing where those words say it all. */
const ALL_AT_ONCE: Readonly<Record<AllAtOnce, string>> = {
  undo: "Undone. ",
  restart: "Restarted. ",
  surprise: "",
  album: "",
};

/**
 * Returns what the announcer says of a tap's change, or null for one it
 * says nothing of: a hold, which says its charge as it is let go, a let go
 * or a hop, which change nothing, a house card never shown left, and the
 * changes whose words are still to be written.
 *
 * A room changed at once says what it holds; a room's other changes, and
 * a move about the house, are `roomAnnouncement()`'s.
 */
export function announcement(change: Change): string | null {
  switch (change.kind) {
    case "charge":
      return `Static: ${chargeWordsOf(change.is).name}.`;
    case "look":
      return `${ALL_AT_ONCE[change.how]}${lookWords(change.is)}`;
    case "decor":
      return `${ALL_AT_ONCE[change.how]}${decorWords(change.room, change.is)}`;
    case "shake":
      return "Clingers shaken off.";
    case "hold":
    case "letGo":
    case "hop":
    case "wear":
    case "cling":
    case "dye":
    case "cut":
    case "pattern":
    case "backdrop":
    case "picture":
    case "kept":
    case "shelf":
    case "refused":
    case "begin":
    case "judged":
    case "unshown":
      return null;
    case "place":
    case "tint":
    case "answer":
    case "dressedUp":
    case "moved":
      return roomAnnouncement(change);
  }
}
