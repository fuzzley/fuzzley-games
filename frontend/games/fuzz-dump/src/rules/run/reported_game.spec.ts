import { itemAt } from "@fz/core/records";
import { gameOn } from "../../testing/game_on";
import { type GoldenGame, goldenGamesOf } from "../../testing/golden";
import { goldenScript, playRests } from "../../testing/replay";
import { entryOf } from "../game/arrival";
import { type Game, newGame } from "../game/game";
import { readReportedGame } from "./reported_game";
import { reportedGameOf } from "./saved_game";

/** A short golden game of the new player's, 79 rests long. */
const SHORT = itemAt(goldenGamesOf("new"), 5);

/** Returns a golden game played as commands for so many rests, or to its end. */
function playedTo(golden: GoldenGame, rests: number): Game {
  return playRests(newGame(golden.seed), rests, goldenScript(golden));
}

/** Returns a game as a bug report carries it, written out as JSON and read back. */
function throughReport(game: Game): Record<string, unknown> {
  return JSON.parse(JSON.stringify(reportedGameOf(game))) as Record<
    string,
    unknown
  >;
}

/** Returns a game that ended as its next clump found no room to come in, which it keeps none of. */
function endedWithNoRoomToComeIn(): Game {
  const game = gameOn(
    Array.from({ length: 14 }, () => "..1111.."),
    entryOf("tee"),
  );
  game.over = true;
  game.clump = null;
  game.clumps = 14;
  game.nextId = 57;
  game.draws = 16;
  return game;
}

describe("readReportedGame()", () => {
  it("reads back a game under way", () => {
    const game = playedTo(SHORT, 40);

    expect(readReportedGame(throughReport(game))).toEqual(game);
  });

  it("reads back a game that is over", () => {
    const game = playedTo(SHORT, 100);

    expect(readReportedGame(throughReport(game))).toEqual(game);
  });

  it("reads back a game that ended with no clump in play", () => {
    const game = endedWithNoRoomToComeIn();

    expect(readReportedGame(throughReport(game))).toEqual(game);
  });

  it("reads back a game that ended keeping the clump that would have rested above the sky", () => {
    const game = endedWithNoRoomToComeIn();
    game.clump = { shape: "tee", turn: 0, at: { x: 2, y: -1 } };

    expect(readReportedGame(throughReport(game))).toEqual(game);
  });

  it.each<[string, unknown]>([
    ["game", "a game"],
    ["game.speed", { ...throughReport(endedWithNoRoomToComeIn()), speed: 1 }],
    ["game.over", { ...throughReport(endedWithNoRoomToComeIn()), over: "yes" }],
    [
      "game.clump",
      { ...throughReport(endedWithNoRoomToComeIn()), over: false },
    ],
    ["game.draws", { ...throughReport(endedWithNoRoomToComeIn()), draws: 15 }],
  ])("names %s where it can't be trusted", (part, value) => {
    expect(() => readReportedGame(value)).toThrow(
      `The game state's ${part} doesn't fit this build.`,
    );
  });
});
