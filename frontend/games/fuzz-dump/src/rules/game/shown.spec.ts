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

  it.each([
    [11, false],
    [12, true],
  ])("shows a meter holding %i static as full: %s", (meter, meterFull) => {
    const game = newGame(1);
    game.static = meter;

    expect(shownGame(game).meterFull).toBe(meterFull);
  });

  it("copies the tray, so the game may change on without it", () => {
    const game = newGame(1);
    const shown = shownGame(game);

    game.tray[0] = { kind: "red", id: 1 };

    expect(shown.tray[0]).toBeNull();
  });

  it("shows no clump settling where the play's clock says none", () => {
    expect(shownGame(newGame(1)).settling).toBe(false);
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
  it("lets the pile shake once the meter holds 12 static", () => {
    expect(canShake(shownWith({ static: 12 }))).toBe(true);
  });

  it.each<[string, Partial<ShownGame>]>([
    ["before the meter is full", { static: 11 }],
    ["once the game is over", { static: 12, over: true }],
  ])("refuses %s", (_, change) => {
    expect(canShake(shownWith(change))).toBe(false);
  });
});
