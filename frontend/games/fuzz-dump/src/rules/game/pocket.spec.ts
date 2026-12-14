import { entryOf } from "./arrival";
import { newGame } from "./game";
import { usePocket } from "./pocket";

describe("usePocket()", () => {
  it("tucks the clump into an empty pocket and brings the next in, the crowd dealing the one after", () => {
    const game = newGame(7);

    const used = usePocket(game);

    expect({
      used,
      pocket: game.pocket,
      pocketUsed: game.pocketUsed,
      clump: game.clump,
      draws: game.draws,
    }).toEqual({
      used: true,
      pocket: "stick-3",
      pocketUsed: true,
      clump: entryOf("elbow"),
      draws: 3,
    });
  });

  it("swaps the clump for the shape in the pocket, drawing nothing", () => {
    const game = newGame(7);
    game.pocket = "tee";

    usePocket(game);

    expect({
      pocket: game.pocket,
      clump: game.clump,
      next: game.next,
      draws: game.draws,
    }).toEqual({
      pocket: "stick-3",
      clump: entryOf("tee"),
      next: "elbow",
      draws: 2,
    });
  });

  it("refuses a second use before the clump comes to rest, and leaves the game be", () => {
    const game = newGame(7);
    usePocket(game);
    const before = structuredClone(game);

    const used = usePocket(game);

    expect({ used, game }).toEqual({ used: false, game: before });
  });

  it("refuses once the game is over", () => {
    const game = newGame(7);
    game.over = true;

    expect(usePocket(game)).toBe(false);
  });

  it("refuses with no clump in play", () => {
    const game = newGame(7);
    game.clump = null;

    expect(usePocket(game)).toBe(false);
  });
});
