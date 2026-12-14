import { gameOn } from "../../testing/game_on";
import { type ReplayEvent, at, replay, stepsOf } from "../../testing/replay";
import type { Clump } from "../clumps/clump";
import { entryOf } from "../game/arrival";
import type { Game } from "../game/game";
import { levelFor } from "../game/levels";
import { PINNED_TIMING, type Timing } from "../timing";
import type { Command } from "./commands";
import type { PlayEvent } from "./events";
import { createField } from "./field";
import { comeToRest } from "./moments";
import { FuzzDumpPlay } from "./play";

/** A drop. */
const DROP = { type: "drop" } as const;

/** A shake. */
const SHAKE = { type: "shake" } as const;

/** A square in columns 7 and 8, its lowest row the sky's last, which a drop brings to the floor. */
const FILLING: Clump = { shape: "square", turn: 0, at: { x: 6, y: 0 } };

/** A pile that a drop of `FILLING` fills a row of. */
const ALL_BUT_TWO = ["111111.."];

/** A pile whose top fuzzball stands in the first row near the rim, over 11 rows a drop of `FILLING` fills two of. */
const AT_THE_RIM = [
  "1.......",
  ...Array.from({ length: 11 }, () => "111111.."),
];

/** A column standing from the floor to the row under the rim's 3. */
const COLUMN = Array.from({ length: 11 }, () => "1.......");

/** A square in columns 1 and 2, which a drop brings onto `COLUMN`, near the rim. */
const ONTO_COLUMN: Clump = { shape: "square", turn: 0, at: { x: 0, y: 0 } };

/** Returns the types of a replay's events at a step, in order. */
function typesAt(
  events: readonly ReplayEvent[],
  step: number,
): PlayEvent["type"][] {
  return events
    .filter(({ at: s }) => s === step)
    .map(({ event }) => event.type);
}

/** Returns a replay's first event of a type. */
function firstOf(
  events: readonly ReplayEvent[],
  type: PlayEvent["type"],
): PlayEvent | undefined {
  return events.find(({ event }) => event.type === type)?.event;
}

/** Returns a game on a tray, with a clump in play, so many rows cleared, at the level they reach, and so much static in the meter. */
function gameWith(
  rows: readonly string[],
  clump: Clump | null,
  { cleared = 0, meter = 0 } = {},
): Game {
  const game = gameOn(rows, clump);
  game.rows = cleared;
  game.level = levelFor(cleared);
  game.static = meter;
  return game;
}

describe("comeToRest()", () => {
  it("brings nothing to rest with no clump in play", () => {
    const field = createField(gameOn([], null));

    comeToRest(field, true);

    expect({ latest: field.events.latest, busyUntil: field.busyUntil }).toEqual(
      { latest: 0, busyUntil: 0 },
    );
  });
});

describe("what a rest logs", () => {
  it("logs the rest, the meter filling, the level, the pile falling back from the rim, then the clump that came in", () => {
    const game = gameWith(AT_THE_RIM, FILLING, { cleared: 8, meter: 11 });

    const { events } = replay(game, [at(0, DROP)], 1);

    expect(events.map(({ event }) => event)).toEqual([
      expect.objectContaining({ type: "rested" }) as unknown,
      { type: "meterFull" },
      { type: "level", level: 2, newShapes: true },
      { type: "nearRim", near: false },
      expect.objectContaining({ type: "arrived" }) as unknown,
    ]);
  });

  it("says nothing of a meter that was full already", () => {
    const game = gameWith(ALL_BUT_TWO, FILLING, { meter: 12 });

    const { events } = replay(game, [at(0, DROP)], 1);

    expect(typesAt(events, 0)).toEqual(["rested", "arrived"]);
  });

  it("logs a level that brings no new shapes", () => {
    const game = gameWith(ALL_BUT_TWO, FILLING, { cleared: 29 });

    const { events } = replay(game, [at(0, DROP)], 1);

    expect(firstOf(events, "level")).toEqual({
      type: "level",
      level: 4,
      newShapes: false,
    });
  });

  it("logs the pile coming near the rim", () => {
    const { events } = replay(gameOn(COLUMN, ONTO_COLUMN), [at(0, DROP)], 1);

    expect(firstOf(events, "nearRim")).toEqual({ type: "nearRim", near: true });
  });

  it("says the pile near the rim once, however many rests leave it there", () => {
    const { events } = replay(
      gameOn(COLUMN, ONTO_COLUMN),
      [at(0, DROP), at(100, DROP)],
      101,
    );

    expect({
      rested: stepsOf(events, "rested"),
      nearRim: stepsOf(events, "nearRim"),
    }).toEqual({ rested: [0, 100], nearRim: [0] });
  });

  it("says nothing of a pile near the rim already as the game is taken up", () => {
    const { events } = replay(
      gameOn(AT_THE_RIM, ONTO_COLUMN),
      [at(0, DROP)],
      1,
    );

    expect(typesAt(events, 0)).toEqual(["rested", "arrived"]);
  });
});

describe("what a shake logs", () => {
  it("logs the shake, the level, then the pile falling back from the rim", () => {
    const game = gameWith(
      ["1.......", ...Array.from({ length: 11 }, () => ".1111111")],
      entryOf("tee"),
      { cleared: 9, meter: 12 },
    );

    const { events } = replay(game, [at(0, SHAKE)], 1);

    expect(events.map(({ event }) => event)).toEqual([
      expect.objectContaining({ type: "shook" }) as unknown,
      { type: "level", level: 2, newShapes: true },
      { type: "nearRim", near: false },
    ]);
  });
});

describe("the timing a rest or a shake logs", () => {
  /** A timing the debug menu might tune, its entry far from the pinned one's. */
  const TUNED: Timing = { ...PINNED_TIMING, entryMs: 400 };

  /** Returns the first event of a type a play of a game by a timing hears, a command taken at its first step. */
  function heardBy(
    game: Game,
    timing: Timing,
    command: Command,
    type: PlayEvent["type"],
  ): PlayEvent | undefined {
    const play = new FuzzDumpPlay(createField(game, timing));
    const heard: PlayEvent[] = [];
    play.advance(1, { commands: [command] }, ({ event }) => {
      heard.push(event);
    });
    return heard.find((event) => event.type === type);
  }

  it("logs a rest with the timing its beats kept the pile busy by", () => {
    const rested = heardBy(gameOn([], FILLING), TUNED, DROP, "rested");

    expect(rested).toEqual(
      expect.objectContaining({ busyUntil: 400, timing: TUNED }),
    );
  });

  it("logs a shake with the timing its beats kept the pile busy by", () => {
    const game = gameWith(["1......."], entryOf("tee"), { meter: 12 });

    const shook = heardBy(game, TUNED, SHAKE, "shook");

    // The rattle's 260 ms and the 120 ms after its tumble, then the entry.
    expect(shook).toEqual(
      expect.objectContaining({ busyUntil: 780, timing: TUNED }),
    );
  });

  it("logs the end with its step and the timing in play, where the clump from the pocket has no room", () => {
    const game = gameOn(
      ["..1111..", "..1111..", ...Array.from({ length: 14 }, () => "........")],
      { shape: "square", turn: 0, at: { x: 0, y: 8 } },
    );

    const over = heardBy(game, TUNED, { type: "pocket" }, "over");

    expect(over).toEqual({ type: "over", at: 1, byRest: false, timing: TUNED });
  });
});

describe("the game's end", () => {
  /** A stick of 4 standing in column 4, from the sky's last row to the top of a column of 11 under it. */
  const TOWER: Clump = { shape: "stick-4", turn: 1, at: { x: 1, y: 1 } };

  /** Returns a game whose clump in play, coming to rest, leaves the next none to come in. */
  function lastRest(): Game {
    const game = gameOn(
      Array.from({ length: 11 }, () => "...1...."),
      TOWER,
    );
    game.next = "square";
    return game;
  }

  it("logs the end once, as the last rest's beats end", () => {
    const { events } = replay(lastRest(), [at(0, DROP)], 300);

    expect(stepsOf(events, "over")).toEqual([90]);
  });

  it("logs the end as one the last rest brought", () => {
    const { events } = replay(lastRest(), [at(0, DROP)], 300);

    expect(firstOf(events, "over")).toEqual({
      type: "over",
      at: 90,
      byRest: true,
      timing: PINNED_TIMING,
    });
  });

  it("logs no clump coming in after one at rest would reach above the sky, which it keeps", () => {
    const game = gameOn(
      Array.from({ length: 15 }, () => "..111..."),
      { shape: "tee", turn: 0, at: { x: 2, y: -1 } },
    );

    const { events, field } = replay(game, [at(0, DROP)], 1);

    expect({
      types: typesAt(events, 0),
      over: field.game.over,
      clump: field.game.clump,
    }).toEqual({
      types: ["rested"],
      over: true,
      clump: { shape: "tee", turn: 0, at: { x: 2, y: -1 } },
    });
  });

  it("says nothing of the pile at the rim as the game ends", () => {
    const { events } = replay(lastRest(), [at(0, DROP)], 1);

    expect(typesAt(events, 0)).toEqual(["rested"]);
  });

  it("ends the game at once, while the pile is busy, where a clump from the pocket has no room", () => {
    const game = gameOn(
      Array.from({ length: 15 }, () => ".....1.."),
      ONTO_COLUMN,
    );
    game.next = "square";
    game.pocket = "stick-4";

    const { events } = replay(
      game,
      [at(0, DROP), at(10, { type: "pocket" })],
      300,
    );

    expect({
      steps: stepsOf(events, "over"),
      over: firstOf(events, "over"),
    }).toEqual({
      steps: [11],
      over: { type: "over", at: 11, byRest: false, timing: PINNED_TIMING },
    });
  });
});
