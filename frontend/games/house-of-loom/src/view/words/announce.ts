// What the announcer says of a tap, from what it changed: the words a
// player hears in place of what they see. A change that changes nothing
// says nothing, and the changes whose words are still to be written say
// nothing yet.

import { itemAt } from "@fz/core/records";
import { CHARGES, CHARGE_WORDS } from "../../rules/catalog/charges";
import type { AllAtOnce, Change } from "../../rules/game/change";
import { lookWords } from "../../rules/look/look_words";

/** What a whole look changed at once is said as, before the look's own words, or nothing where the look's words say it all. */
const ALL_AT_ONCE: Readonly<Record<AllAtOnce, string>> = {
  undo: "Undone. ",
  restart: "Restarted. ",
  surprise: "",
  album: "",
};

/**
 * Returns what the announcer says of a tap's change, or null for one it
 * says nothing of: a hold, which says its charge as it is let go, a let go
 * or a hop, which change nothing, and the changes whose words are still to
 * be written.
 */
export function announcement(change: Change): string | null {
  switch (change.kind) {
    case "charge":
      return `Static: ${CHARGE_WORDS[itemAt(CHARGES, change.is)].name}.`;
    case "look":
      return `${ALL_AT_ONCE[change.how]}${lookWords(change.is)}`;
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
    case "place":
    case "tint":
    case "decor":
    case "answer":
    case "dressedUp":
    case "picture":
    case "kept":
    case "shelf":
    case "moved":
    case "refused":
    case "begin":
    case "judged":
      return null;
  }
}
