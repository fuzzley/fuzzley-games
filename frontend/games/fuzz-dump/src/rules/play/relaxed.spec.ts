import { gameOn } from "../../testing/game_on";
import { at, replay, stepsOf } from "../../testing/replay";
import type { Clump } from "../clumps/clump";
import { entryOf } from "../game/arrival";

/** A tee as it comes in, in columns 3 to 5 of the sky. */
const TEE = entryOf("tee");

/** A tee lying on the floor in columns 3 to 5. */
const ON_FLOOR: Clump = { shape: "tee", turn: 0, at: { x: 2, y: 14 } };

/** Relaxed turned on. */
const ON = { type: "relax", on: true } as const;

/** Relaxed turned off. */
const OFF = { type: "relax", on: false } as const;

/** Move down held. */
const DOWN = { type: "hold", way: "down" } as const;

describe("Relaxed", () => {
  it("lets no clump fall by itself", () => {
    const { events, field } = replay(gameOn([], TEE), [at(0, ON)], 5000);

    expect({ events, clump: field.game.clump }).toEqual({
      events: [],
      clump: TEE,
    });
  });

  it("lets no clump on the pile settle", () => {
    const { events } = replay(gameOn([], ON_FLOOR), [at(0, ON)], 5000);

    expect(events).toEqual([]);
  });

  it("brings a clump on the pile to rest at a press of Move down", () => {
    const { events } = replay(
      gameOn([], ON_FLOOR),
      [at(0, ON), at(100, DOWN)],
      200,
    );

    expect(stepsOf(events, "rested")).toEqual([100]);
  });

  it("brings a clump held down onto the pile to rest only at a new press", () => {
    const { events } = replay(
      gameOn([], { ...ON_FLOOR, at: { x: 2, y: 12 } }),
      [
        at(0, ON),
        at(0, DOWN),
        at(1000, { type: "letGo", way: "down" }),
        at(1100, DOWN),
      ],
      1200,
    );

    expect({
      stepped: stepsOf(events, "stepped"),
      rested: stepsOf(events, "rested"),
    }).toEqual({ stepped: [0, 45], rested: [1100] });
  });

  it("moves the clump down a row every 45 ms while Move down is held", () => {
    const { events } = replay(gameOn([], TEE), [at(0, ON), at(0, DOWN)], 100);

    expect(stepsOf(events, "stepped")).toEqual([0, 45, 90]);
  });

  it("marks the game relaxed for good once turned on", () => {
    const game = gameOn([], TEE);

    const { field } = replay(game, [at(0, ON), at(10, OFF)], 20);

    expect({ relaxed: field.relaxed, game: field.game.relaxed }).toEqual({
      relaxed: false,
      game: true,
    });
  });

  it("leaves a game it was never turned on in unmarked", () => {
    const { field } = replay(gameOn([], TEE), [at(0, OFF)], 1);

    expect(field.game.relaxed).toBe(false);
  });

  it("lets the clump fall again once turned off, its wait going on from where it stood", () => {
    const { events } = replay(
      gameOn([], TEE),
      [at(300, ON), at(2300, OFF)],
      3100,
    );

    expect(stepsOf(events, "stepped")).toEqual([3000]);
  });

  it("lets the clump settle again once turned off, its settle going on from where it stood", () => {
    const { events } = replay(
      gameOn([], ON_FLOOR),
      [at(200, ON), at(1000, OFF)],
      1400,
    );

    expect(stepsOf(events, "rested")).toEqual([1300]);
  });
});
