import { newGame } from "./game";
import { type ShownGame, canPocket, canShake, shownGame } from "./shown";

/** Returns what a new game shows, with some of it changed. */
function shownWith(change: Partial<ShownGame>): ShownGame {
  return { ...shownGame(newGame(1)), ...change };
}

describe("shownGame()", () => {
  it("counts the next shape among those waiting, never naming it", () => {
    const game = newGame(1);
    game.next = "tee";
    game.crowd = ["tee"];

    const shown = shownGame(game);

    expect({ tee: shown.waiting.tee, next: "next" in shown }).toEqual({
      tee: 2,
      next: false,
    });
  });

  it("copies the tray, so the game may change on without it", () => {
    const game = newGame(1);
    const shown = shownGame(game);

    game.tray[0] = { kind: "red", id: 1 };

    expect(shown.tray[0]).toBeNull();
  });
});

describe("canPocket()", () => {
  const clump = { shape: "tee", turn: 0, at: { x: 2, y: 0 } } as const;

  it("lets the clump in play into the pocket", () => {
    expect(canPocket(shownWith({ clump }))).toBe(true);
  });

  it.each<[string, Partial<ShownGame>]>([
    ["with no clump in play", { clump: null }],
    ["once it was used since the last rest", { clump, pocketUsed: true }],
    ["once the game is over", { clump, over: true }],
  ])("refuses %s", (_, change) => {
    expect(canPocket(shownWith(change))).toBe(false);
  });
});

describe("canShake()", () => {
  it("lets the pile shake once the meter is full", () => {
    expect(canShake(shownWith({ meterFull: true }))).toBe(true);
  });

  it.each<[string, Partial<ShownGame>]>([
    ["before the meter is full", { meterFull: false }],
    ["once the game is over", { meterFull: true, over: true }],
  ])("refuses %s", (_, change) => {
    expect(canShake(shownWith(change))).toBe(false);
  });
});
