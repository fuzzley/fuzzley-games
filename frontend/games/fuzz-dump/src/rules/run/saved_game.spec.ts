import type { Game } from "../game/game";
import { REPORTED_KEYS, SAVED_KEYS } from "./saved_game";

/**
 * Where each field of a game is kept: under way and in a bug report, or in
 * a bug report alone. The compiler holds it to every field a game has, an
 * optional one among them, so a field a game gains is kept, or left out on
 * purpose, here.
 */
const KEPT: Readonly<Record<keyof Game, "saved" | "reported">> = {
  tray: "saved",
  clump: "saved",
  crowd: "saved",
  next: "saved",
  pocket: "saved",
  pocketUsed: "saved",
  score: "saved",
  rows: "saved",
  level: "saved",
  static: "saved",
  clumps: "saved",
  shakes: "saved",
  holesShaken: "saved",
  nextId: "saved",
  seed: "saved",
  draws: "saved",
  relaxed: "saved",
  over: "reported",
};

/** Returns the fields of a game kept as a place says, in order. */
function keptAt(...places: readonly string[]): readonly string[] {
  return Object.entries(KEPT)
    .filter(([, place]) => places.includes(place))
    .map(([key]) => key)
    .sort();
}

describe("SAVED_KEYS", () => {
  it("keeps the fields of a game kept under way", () => {
    expect([...SAVED_KEYS].sort()).toEqual(keptAt("saved"));
  });
});

describe("REPORTED_KEYS", () => {
  it("keeps every field of a game", () => {
    expect([...REPORTED_KEYS].sort()).toEqual(keptAt("saved", "reported"));
  });
});
