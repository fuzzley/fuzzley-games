import { isRecord } from "@fz/core/json";
import { THING_IDS, WARDROBE } from "../src/rules/catalog/wardrobe";
import { readSavedGame } from "../src/rules/game/saved_game";
import { NEW_HOUSE } from "../src/rules/house/new_house";
import { ownedTiles } from "../src/rules/visits/gifts";
import { readProgress } from "../src/rules/visits/saved_progress";
import { keptGame } from "../src/testing/kept_game";
import { lookOf } from "../src/testing/looks";
import {
  AT_HOUSE,
  DRESSED,
  IN_PARLOR,
  PROGRESS_KEY,
  SAVED_GAME_KEY,
  loadKeptGame,
  storedGame,
} from "./stored_game.mjs";

/** Returns what storage keeps under a key, read back. */
function readBack(
  stored: Readonly<Record<string, string>>,
  key: string,
): Record<string, unknown> {
  const read: unknown = JSON.parse(stored[key] ?? "null");
  if (!isRecord(read)) throw new Error(`Storage keeps nothing under ${key}.`);
  return read;
}

/** Returns a game kept as given, as the shell takes it up. */
function takenUp(
  kept: Parameters<typeof keptGame>[0],
): ReturnType<typeof readSavedGame> {
  const stored = storedGame(keptGame, kept);
  const progress = readProgress(readBack(stored, PROGRESS_KEY));
  return readSavedGame(readBack(stored, SAVED_GAME_KEY), progress);
}

describe("storedGame", () => {
  it("stores the game and the progress kept, each as JSON under the shell's key", () => {
    const kept = keptGame(DRESSED);

    const stored = storedGame(keptGame, DRESSED);

    expect({
      game: readBack(stored, SAVED_GAME_KEY),
      progress: readBack(stored, PROGRESS_KEY),
      keys: Object.keys(stored),
    }).toEqual({
      game: kept.game,
      progress: kept.progress,
      keys: [SAVED_GAME_KEY, PROGRESS_KEY],
    });
  });
});

describe("loadKeptGame", () => {
  it("loads the game's keptGame() through Vite", async () => {
    const keep = await loadKeptGame();

    expect(keep(DRESSED)).toEqual(keptGame(DRESSED));
  });
});

describe("DRESSED", () => {
  it("dresses the fuzzball of the design's room-phone-dark mock, on the clingers' shelf", () => {
    const { place, look } = takenUp(DRESSED);

    expect({ place, look }).toEqual({
      place: { kind: "dressingRoom", part: "clingers" },
      look: lookOf({
        cut: "tufts",
        dye: "violet",
        charge: 2,
        pattern: "tips",
        second: "gold",
        hat: "crown",
        glasses: "roundSpecs",
        neck: "bowTie",
        face: "cheeks",
        seat: "cushion",
        clingers: ["star", "heart", "bow"],
        backdrop: "party",
      }),
    });
  });

  it("leaves a few of the clingers' tiles gifts to come", () => {
    const owned = ownedTiles(takenUp(DRESSED).progress.stars);

    const locked = THING_IDS.filter(
      (id) => WARDROBE[id].slot === "clingers" && !owned.has(id),
    );

    expect(locked.length).toBeGreaterThan(0);
  });
});

describe("IN_PARLOR", () => {
  it("goes into the parlor as a game finds it, the furniture's shelf open", () => {
    const { place, house } = takenUp(IN_PARLOR);

    expect({ place, parlor: house.parlor }).toEqual({
      place: { kind: "room", room: "parlor", part: "big" },
      parlor: NEW_HOUSE.parlor,
    });
  });
});

describe("AT_HOUSE", () => {
  it("opens the house card over the dressing room", () => {
    expect(takenUp(AT_HOUSE).place).toEqual({
      kind: "houseCard",
      over: { kind: "dressingRoom", part: "hat" },
    });
  });
});
