import { readSavedGame } from "../rules/run/saved_game";
import { gameOn } from "./game_on";
import { keptRun } from "./kept_run";
import { SCENE_NAMES, gameOfScene } from "./scenes";

describe("keptRun()", () => {
  it.each(SCENE_NAMES)(
    "keeps a game set up on %s, which a page takes up as the board set it up",
    (name) => {
      const board = gameOfScene(name);

      const takenUp = readSavedGame(keptRun(gameOfScene(name)));

      expect({
        tray: takenUp?.tray,
        clump: takenUp?.clump,
        crowd: takenUp?.crowd,
        next: takenUp?.next,
        pocket: takenUp?.pocket,
        counts: takenUp && [
          takenUp.score,
          takenUp.rows,
          takenUp.level,
          takenUp.static,
        ],
      }).toEqual({
        tray: board.tray,
        clump: board.clump,
        crowd: board.crowd,
        next: board.next,
        pocket: board.pocket,
        counts: [board.score, board.rows, board.level, board.static],
      });
    },
  );

  it("counts the fewest clumps that hold the fuzzballs the tray and the rows cleared took, and a draw for each, for the pocket's and the first two", () => {
    // 15 fuzzballs in the tray and 8 in each of 21 rows: 183, in 46 clumps.
    const kept = keptRun(gameOfScene("the-pocket"));

    expect([kept.clumps, kept.nextId, kept.draws]).toEqual([46, 184, 49]);
  });

  it("gives ids to the 3rd fuzzball of each clump where those the board took fall short", () => {
    // 5 fuzzballs take 2 clumps of 4 at most, but 2 clumps took 6 at least.
    const kept = keptRun(gameOn(["11111..."], gameOfScene("a-row").clump));

    expect([kept.clumps, kept.nextId, kept.draws]).toEqual([2, 7, 4]);
  });

  it("throws for a game a page wouldn't take up, naming the field", () => {
    const game = gameOfScene("a-row");
    game.level = 3;

    expect(() => keptRun(game)).toThrow(
      "A page wouldn't take the game up: its level is wrong.",
    );
  });

  it("throws for a game that is over, which nothing keeps", () => {
    const game = gameOfScene("game-over");
    game.over = true;

    expect(() => keptRun(game)).toThrow("A game that is over keeps nothing.");
  });
});
