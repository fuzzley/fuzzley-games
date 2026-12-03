// A game as a bug report carries it, under `hl1`: the game as storage keeps
// it and its progress, which storage keeps apart, as `SavedGameService`
// keeps them; read back as storage's are, each part this build can't trust
// dropped. Undo's steps stay out, as storage leaves them out, and so does
// the album, which storage keeps under a key of its own: a reported game
// is taken up with none, as its load asks first.

import { count } from "@fz/core/format";
import { isRecord } from "@fz/core/json";
import { ROOMS } from "../../rules/catalog/rooms";
import { SPOT_NAMES } from "../../rules/catalog/spots";
import type { Game, Place, Progress } from "../../rules/game/game";
import {
  type SavedGame,
  readSavedGame,
  savedGameOf,
} from "../../rules/game/saved_game";
import { lookWords } from "../../rules/look/look_words";
import { starsEarned } from "../../rules/visits/progress";
import { readProgress } from "../../rules/visits/saved_progress";
import { SHELF_TABS } from "../shelves/shelf_tabs";

/** The tag a report's state is packed under: the game's, and the shape's first version. */
export const REPORT_TAG = "hl1";

/** Describes a game as a report carries it: the game as storage keeps it, and its progress. */
export interface ReportedGame {
  readonly game: SavedGame;
  readonly progress: Progress;
}

/** Names a part of the dressing room's shelves that a tab holds. */
type TabPart = (typeof SHELF_TABS)[number]["parts"][number]["id"];

/**
 * The name of each part of the dressing room's shelves, as its tab shows
 * it. A part no tab holds fails to compile where a place's is named.
 */
const PART_NAMES = Object.fromEntries(
  SHELF_TABS.flatMap(({ parts }) => parts.map(({ id, name }) => [id, name])),
  // Object.fromEntries() types its keys as strings; these are the tabs' parts.
) as Readonly<Record<TabPart, string>>;

/** Returns what a report carries of a game. */
export function reportedGameOf(game: Game): ReportedGame {
  return { game: savedGameOf(game), progress: game.progress };
}

/**
 * Returns a game read back from a report's state, as storage's is read: an
 * empty album, no steps for Undo, and each part this build can't trust
 * dropped, but with Liana's welcome answered.
 *
 * @throws Error where the state is not a report's game at all.
 */
export function readReportedGame(value: unknown): Game {
  if (!isRecord(value) || !isRecord(value["game"])) {
    throw new Error("The state holds no House of Loom game.");
  }
  // The welcome would stand over the very game the report shows.
  return {
    ...readSavedGame(value["game"], readProgress(value["progress"])),
    welcomed: true,
  };
}

/** Returns where the player is, as a report names it: "Dressing room, Hats", "Bedroom, Rug", "The house" or "At the front door". */
export function placeWords(place: Place): string {
  switch (place.kind) {
    case "dressingRoom":
      return `Dressing room, ${PART_NAMES[place.part]}`;
    case "room":
      return `${ROOMS[place.room].name}, ${SPOT_NAMES[place.part]}`;
    case "houseCard":
      return "The house";
    case "frontDoor":
      return "At the front door";
  }
}

/** Returns a game in one line, as a report's state is summed up: "Dressing room, Hats · A violet fuzzball, wearing: crown. · 4 stars". */
export function reportSummary({ place, look, progress }: Game): string {
  return [
    placeWords(place),
    lookWords(look),
    count(starsEarned(progress.stars), "star", "stars"),
  ].join(" · ");
}
