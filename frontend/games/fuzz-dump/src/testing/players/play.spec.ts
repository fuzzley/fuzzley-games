import type { Square } from "@fz/core/grid";
import type { Clump } from "../../rules/clumps/clump";
import { SHAPES, type ShapeId } from "../../rules/clumps/shapes";
import { entryOf } from "../../rules/game/arrival";
import type { Game } from "../../rules/game/game";
import { newGame } from "../../rules/game/game";
import type { RestRecord } from "../../rules/game/records";
import { SHAKE_COST } from "../../rules/game/scoring";
import { gameOn } from "../game_on";
import { loadedDice, seededDice } from "./dice";
import { type Action, playClump, playGame, wantsShake } from "./play";
import { PLAYERS, type Player } from "./players";

/** A player that takes the best place on offer, and never slips, pockets or shakes. */
const PLAIN: Player = {
  pockets: false,
  care: 1,
  slip: 0,
  slipPerLevel: 0,
  shakes: false,
};

/** `PLAIN`, but for a slip of 1 in 10. */
const SLIPPING: Player = { ...PLAIN, slip: 0.1 };

/** `PLAIN`, but for the pocket. */
const POCKETING: Player = { ...PLAIN, pockets: true };

/** `PLAIN`, but for shakes. */
const SHAKING: Player = { ...PLAIN, shakes: true };

/** A floor row with its last square empty, which a stick of 3 standing in it fills. */
const GAP_AT_RIGHT = ["1111111."];

/** A floor row that every place a square has leaves a hole in. */
const STEPS = ["1.1.1.1."];

/** A pile of 13 holes, which a player wants to shake. */
const HOLEY = ["1111111.", "........", "1......."];

/** Rows of a column so high. */
function column(height: number): readonly string[] {
  return Array.from({ length: height }, () => "1.......");
}

/** Describes what a player did with a clump: what it returned, and each thing it did, by type. */
interface Played {
  readonly record: RestRecord | null;
  readonly actions: readonly Action["type"][];
}

/**
 * Returns what a player does with a game's clump, rolling the numbers
 * given, every one of them, so each spec holds how often it rolls too.
 *
 * @throws {Error} where it leaves a number given unrolled.
 */
function playedOn(
  game: Game,
  player: Player,
  rolls: readonly number[],
): Played {
  const loaded = loadedDice(rolls);
  let rolled = 0;
  const dice = (): number => {
    rolled += 1;
    return loaded();
  };
  const actions: Action["type"][] = [];
  const record = playClump(game, player, dice, ({ type }) => {
    actions.push(type);
  });
  if (rolled < rolls.length) {
    throw new Error(
      `The player rolled ${String(rolled)} of the ${String(rolls.length)} numbers loaded.`,
    );
  }
  return { record, actions };
}

/** Returns where a played clump's fuzzballs came to rest. */
function placedAt({ record }: Played): readonly Square[] {
  return record?.placed.map(({ at }) => at) ?? [];
}

/** Returns a game on a tray drawn as rows of digits with a shape in play where it comes in. */
function gameWith(rows: readonly string[], shape: ShapeId): Game {
  return gameOn(rows, entryOf(shape));
}

describe("wantsShake()", () => {
  it.each([
    [["11111111", "........"], true],
    [["1111111.", "........"], false],
  ])(
    "wants to shake a pile of as many holes as the tray has columns: %j, %s",
    (rows, wanted) => {
      expect(wantsShake(gameOn(rows, null))).toBe(wanted);
    },
  );

  it.each([
    [10, true],
    [9, false],
  ])(
    "wants to shake a pile within 4 rows of the rim: %i high, %s",
    (height, wanted) => {
      expect(wantsShake(gameOn(column(height), null))).toBe(wanted);
    },
  );
});

describe("playClump()", () => {
  it("sets the clump above the sky at the place it chooses and drops it, and returns what its rest did", () => {
    const game = gameWith(GAP_AT_RIGHT, "stick-3");

    const played = playedOn(game, PLAIN, [0.5, 0.5]);

    expect({
      placed: placedAt(played),
      waves: played.record?.waves.length,
    }).toEqual({
      placed: [
        { x: 7, y: 13 },
        { x: 7, y: 14 },
        { x: 7, y: 15 },
      ],
      waves: 1,
    });
  });

  it("slips a column to the left on a roll under its slip, then one under a half", () => {
    const game = gameWith(GAP_AT_RIGHT, "stick-3");

    const played = playedOn(game, SLIPPING, [0.5, 0.05, 0.25]);

    expect(placedAt(played)).toEqual([
      { x: 6, y: 12 },
      { x: 6, y: 13 },
      { x: 6, y: 14 },
    ]);
  });

  it("slips a column to the right on a roll under its slip, then one of a half or more", () => {
    const game = gameWith([], "square");

    const played = playedOn(game, SLIPPING, [0.5, 0.05, 0.5]);

    expect(placedAt(played).map(({ x }) => x)).toEqual([1, 2, 1, 2]);
  });

  it("keeps the column it chose where a slip has no room", () => {
    const game = gameWith([], "square");

    const played = playedOn(game, SLIPPING, [0.5, 0.05, 0.25]);

    expect(placedAt(played).map(({ x }) => x)).toEqual([0, 1, 0, 1]);
  });

  it.each([
    { roll: 0.2, rolls: [0.5, 0.2, 0.5], columns: [1, 2, 1, 2] },
    { roll: 0.22, rolls: [0.5, 0.22], columns: [0, 1, 0, 1] },
  ])(
    "adds its slip a level for each level past 1: at level 3, 0.01 + 2 × 0.1, a roll of $roll lands at columns $columns",
    ({ rolls, columns }) => {
      const game = gameWith([], "square");
      game.level = 3;
      const player: Player = { ...PLAIN, slip: 0.01, slipPerLevel: 0.1 };

      const played = playedOn(game, player, rolls);

      expect(placedAt(played).map(({ x }) => x)).toEqual(columns);
    },
  );

  it("drops the clump from where it is where it has no place", () => {
    // A lid in the sky's lower row, its last square open, over a square on
    // the floor: it can't come down any column from above the sky.
    const lid = ["1111111.", ...Array.from({ length: 14 }, () => "........")];
    const clump: Clump = { shape: "square", turn: 0, at: { x: 0, y: 14 } };

    const played = playedOn(gameOn(lid, clump), PLAIN, []);

    expect(placedAt(played)).toEqual([
      { x: 0, y: 14 },
      { x: 1, y: 14 },
      { x: 0, y: 15 },
      { x: 1, y: 15 },
    ]);
  });

  it("shakes first where its meter is full and it wants to", () => {
    const game = gameWith(HOLEY, "square");
    game.static = SHAKE_COST;

    const played = playedOn(game, SHAKING, [0.5, 0.5]);

    // The pile shaken flat is "1......." over "1111111.", which the square
    // tops at columns 1 and 2; on the pile as it was it would choose 0
    // and 1, on the column of 2.
    expect({ actions: played.actions, placed: placedAt(played) }).toEqual({
      actions: ["shake", "drop"],
      placed: [
        { x: 1, y: 13 },
        { x: 2, y: 13 },
        { x: 1, y: 14 },
        { x: 2, y: 14 },
      ],
    });
  });

  it("shakes no pile it doesn't want to shake", () => {
    const game = gameWith([], "square");
    game.static = SHAKE_COST;

    expect(playedOn(game, SHAKING, [0.5, 0.5]).actions).toEqual(["drop"]);
  });

  it("never shakes as a player that doesn't", () => {
    const game = gameWith(HOLEY, "square");
    game.static = SHAKE_COST;

    expect(playedOn(game, PLAIN, [0.5, 0.5]).actions).toEqual(["drop"]);
  });

  it("keeps the clump out of an empty pocket where its place leaves no more holes", () => {
    const game = gameWith([], "square");

    const played = playedOn(game, POCKETING, [0.5, 0.5]);

    expect({ actions: played.actions, pocket: game.pocket }).toEqual({
      actions: ["drop"],
      pocket: null,
    });
  });

  it("tucks the clump into an empty pocket where its place leaves more holes, and plays the clump that comes in", () => {
    const game = gameWith(STEPS, "square");
    const { next } = game;

    const played = playedOn(game, POCKETING, [0.5, 0.5, 0.5]);

    expect({
      actions: played.actions,
      pocket: game.pocket,
      kind: played.record?.placed[0]?.cell.kind,
    }).toEqual({
      actions: ["pocket", "drop"],
      pocket: "square",
      kind: SHAPES[next].kind,
    });
  });

  it("swaps for the shape in the pocket where its place costs more than a half less", () => {
    // On an empty tray, an elbow's best place costs 3.55, and a stick of
    // 4's 2.9.
    const game = gameWith([], "elbow");
    game.pocket = "stick-4";

    const played = playedOn(game, POCKETING, [0.5, 0.5, 0.5]);

    expect({
      actions: played.actions,
      pocket: game.pocket,
      kind: played.record?.placed[0]?.cell.kind,
    }).toEqual({
      actions: ["pocket", "drop"],
      pocket: "elbow",
      kind: SHAPES["stick-4"].kind,
    });
  });

  it("keeps the clump where the shape in the pocket's place costs a half less or under", () => {
    // On an empty tray, a stick of 4's best place costs 2.9, and a stick
    // of 3's 2.45.
    const game = gameWith([], "stick-4");
    game.pocket = "stick-3";

    const played = playedOn(game, POCKETING, [0.5, 0.5, 0.5]);

    expect({ actions: played.actions, pocket: game.pocket }).toEqual({
      actions: ["drop"],
      pocket: "stick-3",
    });
  });

  it("uses no pocket used since the last rest", () => {
    const game = gameWith(GAP_AT_RIGHT, "square");
    game.pocket = "stick-3";
    game.pocketUsed = true;

    const played = playedOn(game, POCKETING, [0.5, 0.5]);

    expect(played.actions).toEqual(["drop"]);
  });

  it("returns none where the game ends in the pocket", () => {
    // Every place the square has, by a wall, leaves a hole; the fuzzballs
    // in the sky's lower row leave the next clump no room to come in.
    const rows = [
      "..1111..",
      ...Array.from({ length: 13 }, () => "........"),
      "1.1.1.1.",
    ];
    const game = gameOn(rows, { shape: "square", turn: 0, at: { x: 0, y: 0 } });

    const played = playedOn(game, POCKETING, [0.5]);

    expect({ ...played, over: game.over }).toEqual({
      record: null,
      actions: ["pocket"],
      over: true,
    });
  });

  it("plays nothing on a game that is over", () => {
    const game = gameWith([], "square");
    game.over = true;

    expect(playedOn(game, PLAIN, [])).toEqual({ record: null, actions: [] });
  });
});

describe("playGame()", () => {
  it("plays clumps until so many have come to rest", () => {
    const tally = playGame(newGame(1), PLAYERS.careful, seededDice(7919), 5);

    expect({ clumps: tally.clumps, over: tally.over }).toEqual({
      clumps: 5,
      over: false,
    });
  });

  it("plays to the game's end, and tallies it", () => {
    // The sketch's figures for the new player's game of seed 7.
    const tally = playGame(newGame(7), PLAYERS.new, seededDice(7 * 7919), 2500);

    expect(tally).toMatchObject({ clumps: 33, rows: 3, shakes: 0, over: true });
  });

  it("hears each thing the player does", () => {
    const actions: Action["type"][] = [];

    playGame(newGame(1), PLAYERS.new, seededDice(7919), 3, ({ type }) => {
      actions.push(type);
    });

    expect(actions).toEqual(["drop", "drop", "drop"]);
  });
});
