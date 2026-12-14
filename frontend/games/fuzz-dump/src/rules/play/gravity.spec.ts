import { gameOn } from "../../testing/game_on";
import { type TimedCommand, at, replay, stepsOf } from "../../testing/replay";
import type { Clump } from "../clumps/clump";
import { entryOf } from "../game/arrival";
import type { Game } from "../game/game";
import { PINNED_TIMING } from "../timing";
import type { PlayEvent } from "./events";

/** A tee as it comes in, in columns 3 to 5 of the sky. */
const TEE = entryOf("tee");

/** A tee lying on the floor in columns 3 to 5. */
const ON_FLOOR: Clump = { shape: "tee", turn: 0, at: { x: 2, y: 14 } };

/** A tee a row over the floor in columns 3 to 5. */
const OVER_FLOOR: Clump = { shape: "tee", turn: 0, at: { x: 2, y: 13 } };

/** A move a column left. */
const LEFT = { type: "move", by: -1 } as const;

/** A move a column right. */
const RIGHT = { type: "move", by: 1 } as const;

/** Returns a new game on an empty tray at a level, with a clump in play. */
function atLevel(level: number, clump: Clump): Game {
  const game = gameOn([], clump);
  game.level = level;
  return game;
}

/** Returns the steps a replay heard the clump fall by itself at, and those it was moved down at. */
function fallsOf(events: readonly { at: number; event: PlayEvent }[]): {
  byItself: number[];
  moved: number[];
} {
  const steps = events.filter(({ event }) => event.type === "stepped");
  return {
    byItself: steps
      .filter(
        ({ event }) => event.type === "stepped" && event.byItself === true,
      )
      .map(({ at: step }) => step),
    moved: steps
      .filter(
        ({ event }) => event.type === "stepped" && event.byItself !== true,
      )
      .map(({ at: step }) => step),
  };
}

/** Returns moves left and right by turns, one at each step given, for a clump with a column of room each way. */
function wiggles(steps: readonly number[]): TimedCommand[] {
  return steps.map((step, place) => at(step, place % 2 === 0 ? LEFT : RIGHT));
}

describe("the fall", () => {
  it("lets nothing fall with no clump in play", () => {
    const { events } = replay(gameOn([], null), [], 1100);

    expect(events).toEqual([]);
  });

  it("lets the clump fall a row every 1,000 ms at level 1", () => {
    const { events, field } = replay(gameOn([], TEE), [], 3500);

    expect({ falls: fallsOf(events), y: field.game.clump?.at.y }).toEqual({
      falls: { byItself: [1000, 2000, 3000], moved: [] },
      y: 3,
    });
  });

  it("lets it fall a row every 498 ms at level 5", () => {
    const { events } = replay(atLevel(5, TEE), [], 1000);

    expect(fallsOf(events).byItself).toEqual([498, 996]);
  });

  it("lets it fall a row every 87 ms from level 15 on", () => {
    const { events } = replay(atLevel(20, TEE), [], 200);

    expect(fallsOf(events).byItself).toEqual([87, 174]);
  });

  it("moves it down a row every 45 ms while Move down is held, and lets it fall by itself once let go", () => {
    const { events } = replay(
      gameOn([], TEE),
      [
        at(0, { type: "hold", way: "down" }),
        at(100, { type: "letGo", way: "down" }),
      ],
      1100,
    );

    expect(fallsOf(events)).toEqual({
      byItself: [1090],
      moved: [0, 45, 90],
    });
  });

  it("waits a whole fall again after a press of Move down", () => {
    const { events } = replay(
      gameOn([], TEE),
      [
        at(600, { type: "hold", way: "down" }),
        at(601, { type: "letGo", way: "down" }),
      ],
      1700,
    );

    expect(fallsOf(events)).toEqual({ byItself: [1600], moved: [600] });
  });

  it("waits a whole fall once a shake has played out, however long it had waited before", () => {
    const game = gameOn([], TEE);
    game.static = 12;

    const { events } = replay(game, [at(600, { type: "shake" })], 2100);

    expect({
      busyUntil: events.flatMap(({ event }) =>
        event.type === "shook" ? [event.busyUntil] : [],
      ),
      falls: fallsOf(events).byItself,
    }).toEqual({ busyUntil: [1070], falls: [2070] });
  });

  it("waits to fall while the pile is busy, 90 ms after a rest that fills no row", () => {
    const { events } = replay(gameOn([], TEE), [at(0, { type: "drop" })], 1100);

    expect(fallsOf(events).byItself).toEqual([1090]);
  });
});

describe("the settle", () => {
  it("brings a clump on the pile to rest after 500 ms", () => {
    const { events } = replay(gameOn([], ON_FLOOR), [], 600);

    expect(events[0]).toEqual({
      at: 500,
      event: {
        type: "rested",
        record: expect.objectContaining({ dropped: 0 }) as unknown,
        at: 500,
        busyUntil: 590,
        timing: PINNED_TIMING,
      },
    });
  });

  it("counts from when the clump lands", () => {
    const { events } = replay(gameOn([], OVER_FLOOR), [], 1600);

    expect(stepsOf(events, "rested")).toEqual([1500]);
  });

  it("starts again at a move on the pile", () => {
    const { events } = replay(gameOn([], ON_FLOOR), [at(400, LEFT)], 1000);

    expect(stepsOf(events, "rested")).toEqual([900]);
  });

  it("starts again at a turn on the pile", () => {
    const { events } = replay(
      gameOn([], { ...ON_FLOOR, at: { x: 2, y: 13 }, turn: 2 }),
      [at(400, { type: "turn", way: 1 })],
      1000,
    );

    expect(stepsOf(events, "rested")).toEqual([900]);
  });

  it("starts again up to 12 times, then lets the clump come to rest", () => {
    const moves = Array.from({ length: 13 }, (_, place) => 400 * (place + 1));

    const { events } = replay(gameOn([], ON_FLOOR), wiggles(moves), 5600);

    expect({
      moved: stepsOf(events, "moved").length,
      rested: stepsOf(events, "rested"),
    }).toEqual({ moved: 13, rested: [5300] });
  });

  it("starts again only at a move made while the clump lay on the pile", () => {
    const inTheAir = Array.from({ length: 12 }, (_, place) => 50 * (place + 1));

    const { events } = replay(
      gameOn([], OVER_FLOOR),
      [...wiggles(inTheAir), at(1400, LEFT)],
      2000,
    );

    expect(stepsOf(events, "rested")).toEqual([1900]);
  });

  it("judges a turn by where the clump lay before it, so a turn that lands it starts nothing", () => {
    const moves = Array.from({ length: 12 }, (_, place) => 400 * (place + 1));

    const { events } = replay(
      gameOn([], OVER_FLOOR),
      [at(100, { type: "turn", way: 1 }), ...wiggles(moves)],
      5400,
    );

    expect(stepsOf(events, "rested")).toEqual([5300]);
  });

  it("starts again once the clump that moved off the pile with its restarts spent lands", () => {
    const onLedge = Array.from({ length: 12 }, (_, place) =>
      at(100 * (place + 1), place % 2 === 0 ? RIGHT : LEFT),
    );

    const { events } = replay(
      gameOn(["111....."], { shape: "tee", turn: 0, at: { x: 1, y: 13 } }),
      [...onLedge, at(1500, RIGHT), at(1600, RIGHT)],
      3200,
    );

    expect({
      falls: fallsOf(events).byItself,
      rested: stepsOf(events, "rested"),
    }).toEqual({ falls: [2600], rested: [3100] });
  });

  it("starts anew for a clump that comes in on the pile", () => {
    const { events } = replay(
      gameOn(
        Array.from({ length: 14 }, () => "..1111.."),
        {
          shape: "square",
          turn: 0,
          at: { x: 0, y: 14 },
        },
      ),
      [],
      1100,
    );

    expect(stepsOf(events, "rested")).toEqual([500, 1090]);
  });

  it("counts a move off the pile among the restarts, judging where the clump lay before it moved", () => {
    const onLedge = Array.from({ length: 11 }, (_, place) =>
      at(100 * (place + 1), place % 2 === 0 ? RIGHT : LEFT),
    );

    const { events } = replay(
      gameOn(["111....."], { shape: "tee", turn: 0, at: { x: 1, y: 13 } }),
      [...onLedge, at(1200, RIGHT), at(2400, RIGHT)],
      3000,
    );

    expect({
      falls: fallsOf(events).byItself,
      rested: stepsOf(events, "rested"),
    }).toEqual({ falls: [2200], rested: [2700] });
  });

  it("stops while the clump has room to fall, and counts again once it lands", () => {
    const { events } = replay(
      gameOn(["111....."], { shape: "tee", turn: 0, at: { x: 0, y: 13 } }),
      [at(300, { type: "moveTo", column: 4 })],
      2000,
    );

    expect({
      falls: fallsOf(events).byItself,
      rested: stepsOf(events, "rested"),
    }).toEqual({ falls: [1300], rested: [1800] });
  });

  it("starts anew, with all its restarts, for the clump the pocket brings in", () => {
    const restarts = Array.from(
      { length: 12 },
      (_, place) => 100 * (place + 1),
    );

    const { events } = replay(
      gameOn([], ON_FLOOR),
      [
        ...wiggles(restarts),
        at(1250, { type: "pocket" }),
        at(1250, { type: "hold", way: "down" }),
        at(2000, LEFT),
      ],
      2600,
    );

    expect(stepsOf(events, "rested")).toEqual([2500]);
  });
});

describe("the pocket", () => {
  it("starts the fall anew for the clump it brings in", () => {
    const { events } = replay(
      gameOn([], TEE),
      [at(900, { type: "pocket" })],
      2000,
    );

    expect(fallsOf(events).byItself).toEqual([1900]);
  });
});
