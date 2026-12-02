import { isRecord } from "@fz/core/json";
import { THING_IDS, WARDROBE } from "../src/rules/catalog/wardrobe";
import { readSavedGame } from "../src/rules/game/saved_game";
import { ownedTiles } from "../src/rules/visits/gifts";
import { readProgress } from "../src/rules/visits/saved_progress";
import { keptGame } from "../src/testing/kept_game";
import { lookOf } from "../src/testing/looks";
import {
  DRESSED,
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
  /** The dressed game as the shell takes it up. */
  function takenUp(): ReturnType<typeof readSavedGame> {
    const stored = storedGame(keptGame, DRESSED);
    const progress = readProgress(readBack(stored, PROGRESS_KEY));
    return readSavedGame(readBack(stored, SAVED_GAME_KEY), progress);
  }

  it("dresses the fuzzball of the design's room-phone-dark mock, on the clingers' shelf", () => {
    const { place, look } = takenUp();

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
    const owned = ownedTiles(takenUp().progress.stars);

    const locked = THING_IDS.filter(
      (id) => WARDROBE[id].slot === "clingers" && !owned.has(id),
    );

    expect(locked.length).toBeGreaterThan(0);
  });
});
