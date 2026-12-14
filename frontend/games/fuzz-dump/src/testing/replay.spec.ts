import { entryOf } from "../rules/game/arrival";
import { newGame } from "../rules/game/game";
import { gameOn } from "./game_on";
import type { GoldenGame, GoldenMove } from "./golden";
import { at, goldenScript, playRests, replay, stepsOf } from "./replay";

/** A move a column left. */
const LEFT = { type: "move", by: -1 } as const;

describe("replay()", () => {
  it("plays the steps asked for, handing each command to the frame that starts at its step", () => {
    const { field, events } = replay(
      gameOn([], entryOf("tee")),
      [at(0, LEFT), at(32, LEFT)],
      48,
      16,
    );

    expect({ now: field.now, moved: stepsOf(events, "moved") }).toEqual({
      now: 48,
      moved: [0, 32],
    });
  });

  it("plays the last frame short, to stop at the step asked for", () => {
    const { field } = replay(gameOn([], null), [], 10, 4);

    expect(field.now).toBe(10);
  });

  it("refuses a command at a step no frame starts at", () => {
    expect(() => replay(gameOn([], null), [at(8, LEFT)], 48, 16)).toThrow(
      "No frame of 16 ms starts at step 8 of 48.",
    );
  });

  it("refuses a command past the last step", () => {
    expect(() => replay(gameOn([], null), [at(48, LEFT)], 48)).toThrow(
      "No frame of 1 ms starts at step 48 of 48.",
    );
  });

  it("refuses a command before the first step", () => {
    expect(() => replay(gameOn([], null), [at(-1, LEFT)], 48)).toThrow(
      RangeError,
    );
  });

  it("refuses a frame longer than the clock plays at once", () => {
    expect(() => replay(gameOn([], null), [], 400, 101)).toThrow(
      "A frame of 101 ms plays no whole number of steps, from 1 to 100.",
    );
  });

  it("refuses a frame of no time", () => {
    expect(() => replay(gameOn([], null), [], 400, 0)).toThrow(RangeError);
  });

  it("refuses a frame of part of a step", () => {
    expect(() => replay(gameOn([], null), [], 400, 2.5)).toThrow(RangeError);
  });
});

describe("stepsOf()", () => {
  it("lists the steps of a replay's events of a type alone", () => {
    const events = [
      { at: 3, event: { type: "moved", by: 1 } },
      { at: 5, event: { type: "refused" } },
      { at: 8, event: { type: "moved", by: -1 } },
    ] as const;

    expect(stepsOf(events, "moved")).toEqual([3, 8]);
  });
});

describe("playRests()", () => {
  it("plays a rest for each batch of a script's commands, given once the pile is at rest", () => {
    const game = newGame(1);

    playRests(game, 3, () => [{ type: "drop" }]);

    expect(game.clumps).toBe(3);
  });

  it("stops at the game's end", () => {
    const game = newGame(1);

    playRests(game, 1000, () => [{ type: "drop" }]);

    expect({ over: game.over, short: game.clumps < 1000 }).toEqual({
      over: true,
      short: true,
    });
  });
});

describe("goldenScript()", () => {
  /** Returns a golden game of one move on seed 1. */
  function oneMove(move: GoldenMove): GoldenGame {
    return { player: "new", place: 0, seed: 1, moves: [move], digests: [] };
  }

  it("makes a move as a shake, the pocket, the turns and moves from where the clump out of it comes in, and a drop", () => {
    const game = gameOn([], entryOf("tee"));
    game.next = "square";
    const script = goldenScript(
      oneMove({
        shakes: true,
        pockets: true,
        drop: { from: "above", turn: 3, x: entryOf("square").at.x - 2 },
      }),
    );

    expect(script(game)).toEqual([
      { type: "shake" },
      { type: "pocket" },
      { type: "turn", way: -1 },
      { type: "move", by: -1 },
      { type: "move", by: -1 },
      { type: "drop" },
    ]);
  });

  it("drops a clump where it is, for a move made where it lies", () => {
    const script = goldenScript(
      oneMove({ shakes: false, pockets: false, drop: { from: "where it is" } }),
    );

    expect(script(newGame(1))).toEqual([{ type: "drop" }]);
  });

  it("drops each clump where it comes in past the last move", () => {
    const game = newGame(1);
    game.clumps = 1;
    const script = goldenScript(
      oneMove({
        shakes: false,
        pockets: false,
        drop: { from: "above", turn: 0, x: 0 },
      }),
    );

    expect(script(game)).toEqual([{ type: "drop" }]);
  });
});
