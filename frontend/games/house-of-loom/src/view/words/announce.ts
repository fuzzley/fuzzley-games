// What the announcer says of a tap, from what it changed: the words a
// player hears in place of what they see. A change that changes nothing
// says nothing, and the changes whose words are still to be written say
// nothing yet.

import { BACKDROPS, isBackdropId } from "../../rules/catalog/backdrops";
import { chargeWordsOf } from "../../rules/catalog/charges";
import { CUTS } from "../../rules/catalog/cuts";
import { DYE_NAMES } from "../../rules/catalog/dyes";
import { PATTERNS } from "../../rules/catalog/patterns";
import { ROOMS } from "../../rules/catalog/rooms";
import { WARDROBE } from "../../rules/catalog/wardrobe";
import type {
  AllAtOnce,
  Change,
  DyedPart,
  Refusal,
} from "../../rules/game/change";
import { decorWords } from "../../rules/house/decor_words";
import { type Setting, roomOf } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { roomAnnouncement } from "./announce_room";
import { keptNotice } from "./visit_words";

/** What a whole look or room changed at once is said as, before what it shows, or nothing where those words say it all: all but a look worn again from the album, which the album says. */
const ALL_AT_ONCE: Readonly<Record<Exclude<AllAtOnce, "album">, string>> = {
  undo: "Undone. ",
  restart: "Restarted. ",
  surprise: "",
};

/** What each part a dye is put on is called, as "Hat: Coral." says it: the fur by the Color tab its swatches are on. */
const DYED_WORDS = {
  fur: "Color",
  second: "Pattern color",
  hat: "Hat",
  glasses: "Glasses",
  neck: "Neck",
  face: "Face",
  seat: "Seat",
  clingers: "Clinger",
} as const satisfies Readonly<Record<DyedPart, string>>;

/** Returns a setting's name: a backdrop's, or a room's. */
function settingName(setting: Setting): string {
  return isBackdropId(setting)
    ? BACKDROPS[setting].name
    : ROOMS[roomOf(setting)].name;
}

/** Returns what is said of a tap refused, as the tile refused shows it, or null for the refusals whose words are still to be written. */
function refusalWords(refusal: Refusal): string | null {
  switch (refusal.why) {
    case "kept":
      return `${keptNotice(refusal.kept)}.`;
    case "locked":
    case "clingersFull":
    case "albumFull":
      return null;
  }
}

/**
 * Returns what the announcer says of a tap's change, or null for one it
 * says nothing of: a hold, which says its charge as it is let go, a let go
 * or a hop, which change nothing, a house card never shown left, a visit
 * begun or judged, whose sheets say themselves, a look kept, deleted or
 * worn again from the album, which the album says, a picture taken, whose
 * card says itself, and the changes whose words are still to be written.
 *
 * A room's changes, but one that changes it all at once, and a move about
 * the house are `roomAnnouncement()`'s.
 */
export function announcement(change: Change): string | null {
  switch (change.kind) {
    case "wear": {
      const { was, is } = change;
      if (is !== undefined) return `${WARDROBE[is.id].name} on.`;
      return was === undefined ? null : `${WARDROBE[was.id].name} off.`;
    }
    case "cling": {
      const { name } = WARDROBE[change.clingers[0].id];
      return `${name} ${change.on ? "on" : "off"}.`;
    }
    case "dye":
      return `${DYED_WORDS[change.part]}: ${DYE_NAMES[change.is]}.`;
    case "cut":
      return `Cut: ${CUTS[change.is].name}.`;
    case "pattern":
      return `Pattern: ${PATTERNS[change.is].name}.`;
    case "backdrop":
      return `Backdrop: ${settingName(change.is)}.`;
    case "charge":
      return `Static: ${chargeWordsOf(change.is).name}.`;
    case "look":
      return change.how === "album"
        ? null
        : `${ALL_AT_ONCE[change.how]}${lookWords(change.is)}`;
    case "decor":
      return `${ALL_AT_ONCE[change.how]}${decorWords(change.room, change.is)}`;
    case "shake":
      return "Clingers shaken off.";
    case "refused":
      return refusalWords(change.refusal);
    case "hold":
    case "letGo":
    case "hop":
    case "picture":
    case "kept":
    case "deleted":
    case "shelf":
    case "begin":
    case "judged":
    case "unshown":
    case "welcomed":
      return null;
    case "place":
    case "tint":
    case "answer":
    case "dressedUp":
    case "moved":
      return roomAnnouncement(change);
  }
}
