import { entryOf } from "../rules/game/arrival";
import { gameOn } from "./game_on";
import { at, replay, stepsOf } from "./replay";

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
