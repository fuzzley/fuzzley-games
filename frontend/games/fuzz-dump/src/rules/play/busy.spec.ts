import { gameOn } from "../../testing/game_on";
import { at, replay, stepsOf } from "../../testing/replay";
import type { Clump } from "../clumps/clump";
import { entryOf } from "../game/arrival";
import type { Game } from "../game/game";

// The pile is busy while what a rest or a shake set off plays out: 90 ms
// after a tee is dropped onto the empty tray, 470 ms after a shake that
// moves nothing, 785 ms after a square fills the floor's row.

/** A tee as it comes in, in columns 3 to 5 of the sky. */
const TEE = entryOf("tee");

/** A drop. */
const DROP = { type: "drop" } as const;

/** A shake. */
const SHAKE = { type: "shake" } as const;

/** Returns a new game on an empty tray, a tee in play and the meter full. */
function shakeReady(): Game {
  const game = gameOn([], TEE);
  game.static = 12;
  return game;
}

describe("the busy pile", () => {
  it("lets the clump in play move, turn and go into the pocket", () => {
    const { events } = replay(
      gameOn([], TEE),
      [
        at(0, DROP),
        at(10, { type: "move", by: 1 }),
        at(20, { type: "turn", way: 1 }),
        at(30, { type: "pocket" }),
      ],
      40,
    );

    expect({
      moved: stepsOf(events, "moved"),
      turned: stepsOf(events, "turned"),
      pocketed: stepsOf(events, "pocketed"),
    }).toEqual({ moved: [10], turned: [20], pocketed: [30] });
  });

  it("holds Move down off, then moves the clump a row every 45 ms once at rest", () => {
    const { events } = replay(
      gameOn([], TEE),
      [at(0, DROP), at(10, { type: "hold", way: "down" })],
      200,
    );

    expect(stepsOf(events, "stepped")).toEqual([135, 180]);
  });

  it("keeps a Drop for when it comes to rest", () => {
    const { events } = replay(
      gameOn([], TEE),
      [at(0, DROP), at(50, DROP)],
      100,
    );

    expect(stepsOf(events, "rested")).toEqual([0, 90]);
  });

  it("does nothing else at the step it does a kept Drop, so a held move waits a step more", () => {
    const { events } = replay(
      gameOn([], TEE),
      [at(0, DROP), at(10, { type: "hold", way: "left" }), at(20, DROP)],
      200,
    );

    expect({
      rested: stepsOf(events, "rested"),
      moved: stepsOf(events, "moved"),
    }).toEqual({ rested: [0, 90], moved: [10, 178] });
  });

  it("drops one clump for a Drop pressed several times", () => {
    const { events } = replay(
      gameOn([], TEE),
      [at(0, DROP), at(30, DROP), at(60, DROP)],
      300,
    );

    expect(stepsOf(events, "rested")).toEqual([0, 90]);
  });

  it("keeps a Shake for when it comes to rest", () => {
    const { events } = replay(shakeReady(), [at(0, DROP), at(50, SHAKE)], 100);

    expect(stepsOf(events, "shook")).toEqual([90]);
  });

  it("keeps no Shake while the meter isn't full", () => {
    const game = gameOn([], TEE);
    game.static = 11;

    const { field } = replay(game, [at(0, DROP), at(50, SHAKE)], 80);

    expect(field.kept).toEqual([]);
  });

  it("does a Shake then a Drop kept in that order, each once it comes to rest", () => {
    const { events } = replay(
      shakeReady(),
      [at(0, DROP), at(20, SHAKE), at(40, DROP)],
      600,
    );

    expect({
      shook: stepsOf(events, "shook"),
      rested: stepsOf(events, "rested"),
    }).toEqual({ shook: [90], rested: [0, 560] });
  });

  it("does a Drop then a Shake kept in that order, each once it comes to rest", () => {
    const { events } = replay(
      shakeReady(),
      [at(0, DROP), at(20, DROP), at(40, SHAKE)],
      600,
    );

    expect({
      shook: stepsOf(events, "shook"),
      rested: stepsOf(events, "rested"),
    }).toEqual({ shook: [180], rested: [0, 90] });
  });

  it("drops the clump for a tap on its own columns, once it comes to rest", () => {
    const { events } = replay(
      gameOn([], TEE),
      [at(0, DROP), at(50, { type: "moveTo", column: 4 })],
      100,
    );

    expect(stepsOf(events, "rested")).toEqual([0, 90]);
  });

  it("holds the next clump's fall off while the rows a rest filled clear", () => {
    const filling: Clump = { shape: "square", turn: 0, at: { x: 6, y: 0 } };

    const { events } = replay(
      gameOn(["111111.."], filling),
      [at(0, DROP)],
      1800,
    );

    expect(stepsOf(events, "stepped")).toEqual([1785]);
  });
});
