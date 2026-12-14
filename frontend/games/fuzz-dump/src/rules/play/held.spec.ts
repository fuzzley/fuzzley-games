import { gameOn } from "../../testing/game_on";
import { at, replay, stepsOf } from "../../testing/replay";
import type { Clump } from "../clumps/clump";
import type { HeldWay } from "./commands";
import type { PlayEvent } from "./events";

/** A tee in columns 6 to 8 of the sky, with 5 columns of room to its left. */
const AT_RIGHT: Clump = { shape: "tee", turn: 0, at: { x: 5, y: 0 } };

/** Returns a hold of a way, for a replay's list. */
function holding(way: HeldWay): { type: "hold"; way: HeldWay } {
  return { type: "hold", way };
}

/** Returns a let-go of a way, for a replay's list. */
function lettingGo(way: HeldWay): { type: "letGo"; way: HeldWay } {
  return { type: "letGo", way };
}

/** Returns the moves a replay heard, each as its step and its way. */
function movesOf(
  events: readonly { at: number; event: PlayEvent }[],
): (readonly [number, number])[] {
  return events.flatMap(({ at: step, event }) =>
    event.type === "moved" ? [[step, event.by] as const] : [],
  );
}

describe("a held Left or Right", () => {
  it("moves the clump at once, again 167 ms later, then every 33 ms, until the wall", () => {
    const game = gameOn([], AT_RIGHT);

    const { events, field } = replay(game, [at(0, holding("left"))], 300);

    expect({ moves: movesOf(events), x: field.game.clump?.at.x }).toEqual({
      moves: [
        [0, -1],
        [167, -1],
        [200, -1],
        [233, -1],
        [266, -1],
      ],
      x: 0,
    });
  });

  it("stops once let go", () => {
    const game = gameOn([], AT_RIGHT);

    const { events } = replay(
      game,
      [at(0, holding("left")), at(180, lettingGo("left"))],
      300,
    );

    expect(movesOf(events)).toEqual([
      [0, -1],
      [167, -1],
    ]);
  });

  it("moves the clump once for a press let go before its wait to repeat", () => {
    const game = gameOn([], AT_RIGHT);

    const { events } = replay(
      game,
      [at(0, holding("left")), at(100, lettingGo("left"))],
      300,
    );

    expect(movesOf(events)).toEqual([[0, -1]]);
  });

  it("moves the clump once for a press let go within one frame", () => {
    const game = gameOn([], AT_RIGHT);

    const { events } = replay(
      game,
      [at(0, holding("left")), at(0, lettingGo("left"))],
      320,
      16,
    );

    expect(movesOf(events)).toEqual([[0, -1]]);
  });

  it("goes the way held last, its wait starting again, and keeps on as the other is let go", () => {
    const game = gameOn([], { ...AT_RIGHT, at: { x: 2, y: 0 } });

    const { events } = replay(
      game,
      [
        at(0, holding("left")),
        at(100, holding("right")),
        at(150, lettingGo("left")),
      ],
      300,
    );

    expect(movesOf(events)).toEqual([
      [0, -1],
      [100, 1],
      [267, 1],
      [300, 1],
    ]);
  });

  it("keeps on where the way let go isn't the one held", () => {
    const game = gameOn([], { ...AT_RIGHT, at: { x: 2, y: 0 } });

    const { events } = replay(
      game,
      [at(0, holding("left")), at(100, lettingGo("right"))],
      170,
    );

    expect(movesOf(events)).toEqual([
      [0, -1],
      [167, -1],
    ]);
  });
});

describe("a held Move down", () => {
  it("moves the clump down a row at once", () => {
    const game = gameOn([], AT_RIGHT);

    const { events, field } = replay(game, [at(0, holding("down"))], 1);

    expect({ events, y: field.game.clump?.at.y }).toEqual({
      events: [{ at: 0, event: { type: "stepped" } }],
      y: 1,
    });
  });

  it("moves the clump down a row once for a press let go before it repeats", () => {
    const game = gameOn([], AT_RIGHT);

    const { events } = replay(
      game,
      [at(0, holding("down")), at(30, lettingGo("down"))],
      200,
    );

    expect(stepsOf(events, "stepped")).toEqual([0]);
  });

  it("moves the clump down a row once for a press let go within one frame", () => {
    const game = gameOn([], AT_RIGHT);

    const { events } = replay(
      game,
      [at(0, holding("down")), at(0, lettingGo("down"))],
      320,
      16,
    );

    expect(stepsOf(events, "stepped")).toEqual([0]);
  });

  it("moves the clump no further where it lies on the pile", () => {
    const game = gameOn([], { ...AT_RIGHT, at: { x: 5, y: 14 } });

    const { events, field } = replay(game, [at(0, holding("down"))], 1);

    expect({ events, y: field.game.clump?.at.y }).toEqual({
      events: [],
      y: 14,
    });
  });

  it("is held once pressed", () => {
    const game = gameOn([], AT_RIGHT);

    const { field } = replay(game, [at(0, holding("down"))], 1);

    expect(field.heldDown).toBe(true);
  });

  it("is held no more once let go", () => {
    const game = gameOn([], AT_RIGHT);

    const { field } = replay(
      game,
      [at(0, holding("down")), at(0, lettingGo("down"))],
      1,
    );

    expect(field.heldDown).toBe(false);
  });
});
