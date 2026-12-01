import { itemAt } from "@fz/core/records";
import type { Game } from "../../rules/board/board";
import type { Goal } from "../../rules/catalog/goals";
import { ELEMENT_RULES, WIND_RULE } from "../../rules/elements/element_rules";
import type { LevelWind } from "../../rules/levels/level";
import type { LevelEntry } from "../../rules/levels/levels";
import { turnFrame } from "../../rules/board/orientation";
import { type LevelInPlay, levelDealt } from "../../rules/run/saved_game";
import { gameFrom } from "../../testing/board_picture";
import { SMALL_LEVELS } from "../../testing/small_levels";
import type { Card, RunState } from "../../view/run_state";
import { goalsOf, gridOf, runStateOf, starsInReachOf, windOf } from "./shown";

/** The first of the small levels, whose stars ask for 0, 2 and 4 moves to spare. */
const LEVEL = itemAt(SMALL_LEVELS, 0);

/** A goal of blue fuzzballs. */
const BLUE: Goal = { what: "gather", kind: "blue", count: 10 };

/** Returns the first of the small levels with a wind of its own. */
function windy(wind: LevelWind): LevelEntry {
  return { ...LEVEL, data: { ...LEVEL.data, wind } };
}

/** Returns the level in play as it is dealt, 5 moves left, with what a spec changes of its game. */
function inPlayWith(changed: Partial<Game> = {}): LevelInPlay {
  const rules = { elements: ELEMENT_RULES, wind: WIND_RULE };
  const inPlay = levelDealt(LEVEL, 1, rules);
  return { ...inPlay, game: { ...inPlay.game, ...changed } };
}

/** Returns what the shell shows of a level in play at rest, with the card given at its end. */
function stateOf(inPlay: LevelInPlay, card: Card | null = null): RunState {
  const { game } = inPlay;
  const beats = {
    goalsLeft: game.goalsLeft,
    movesLow: false,
    card,
    starsLit: 0,
    wind: null,
  };
  return runStateOf(inPlay, gridOf(game), beats);
}

describe("gridOf", () => {
  it("shows the board in the screen's frame, however the wind has turned the board's own", () => {
    const game = gameFrom(["rgb", "agr"]);

    expect(gridOf(turnFrame(game, 1))).toEqual(gridOf(game));
  });

  it("shows a gap as no square, and dust under the piece of a square", () => {
    const game = gameFrom({ pieces: ["r_"], dust: ["10"] });

    expect(gridOf(game).squares).toEqual([
      { piece: itemAt(game.board.pieces, 0), dust: 1 },
      null,
    ]);
  });
});

describe("goalsOf", () => {
  it("shows a goal met once it asks for nothing more, never below none", () => {
    expect(goalsOf([BLUE, BLUE], [3, -2])).toEqual([
      { goal: BLUE, left: 3, met: false },
      { goal: BLUE, left: 0, met: true },
    ]);
  });
});

describe("windOf", () => {
  it("shows no wind on a level with none", () => {
    expect(windOf(LEVEL, gameFrom(["rgb"]))).toBeNull();
  });

  it("shows the way it blows and the moves until it turns", () => {
    const level = windy({ blows: "down", turns: { every: 3, quarters: 1 } });
    const game = gameFrom(["rgb"], {
      wind: { every: 3, quarters: 1, wait: 2 },
    });

    expect(windOf(level, turnFrame(game, 1))).toEqual({
      blows: "right",
      turnsIn: 2,
    });
  });

  it("shows no count for a wind that never turns", () => {
    const level = windy({ blows: "down", turns: null });

    expect(windOf(level, gameFrom(["rgb"]))).toEqual({
      blows: "down",
      turnsIn: null,
    });
  });
});

describe("starsInReachOf", () => {
  it("shows a level in play the stars of clearing it with its next move", () => {
    expect(starsInReachOf(inPlayWith({ movesLeft: 4 }), null)).toBe(2);
  });

  it("shows a level cleared the stars it earned, before its card and under it", () => {
    const cleared = inPlayWith({ outcome: "cleared", movesLeft: 2 });
    const card: Card = { what: "cleared", stars: 2, spare: 2 };

    expect([
      starsInReachOf(cleared, null),
      starsInReachOf(cleared, card),
    ]).toEqual([2, 2]);
  });

  it("keeps the star of clearing it in reach of a level out of moves until its card shows", () => {
    const over = inPlayWith({ outcome: "over", movesLeft: 0 });

    expect([
      starsInReachOf(over, null),
      starsInReachOf(over, { what: "over" }),
    ]).toEqual([1, 0]);
  });
});

describe("runStateOf", () => {
  it("shows the level by its number and its name, with what its stars ask for", () => {
    expect(stateOf(inPlayWith()).level).toEqual({
      number: 1,
      name: "Quick clear",
      stars: [0, 2, 4],
    });
  });

  it("shows every star in reach of a level as it begins", () => {
    expect(stateOf(inPlayWith()).starsInReach).toBe(3);
  });

  it("shows no star in reach under the Out of moves card", () => {
    const over = inPlayWith({ outcome: "over", movesLeft: 0 });

    expect(stateOf(over, { what: "over" }).starsInReach).toBe(0);
  });
});
