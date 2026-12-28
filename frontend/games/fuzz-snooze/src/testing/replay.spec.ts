import type { FieldEvent } from "../rules/field/events";
import { STILL, asksForSomething } from "../rules/you/steer";
import {
  RECORDED_GAMES,
  digestOf,
  fieldWhere,
  recordedGame,
  steersOf,
  wordOf,
} from "./replay";

/** The steps a recorded game waits through before its first press. */
const WAITED = 60;

/** An event of no sleeper, no count and no cause, at no place. */
const NOTHING: FieldEvent = {
  serial: 1,
  kind: "wave",
  x: 0,
  y: 0,
  sleeper: null,
  count: 0,
  by: null,
  fromX: 0,
  fromY: 0,
};

describe("RECORDED_GAMES", () => {
  it("has one of each bot at each speed", () => {
    const games = RECORDED_GAMES.map(({ player, speed }) => [player, speed]);

    expect(games).toEqual([
      ["New", "normal"],
      ["Casual", "normal"],
      ["Steady", "normal"],
      ["New", "slow"],
      ["Casual", "slow"],
      ["Steady", "slow"],
    ]);
  });

  it.each(RECORDED_GAMES)(
    "holds steering for each step of the $player bot's game at $speed, once it has waited",
    ({ marks }) => {
      const steers = marks.map(({ presses }) => steersOf(presses));

      const steps = marks.map(
        ({ step }, index) => step - (marks[index - 1]?.step ?? 0),
      );
      expect({
        waited: steers.flat().findIndex(asksForSomething),
        steps: steers.map(({ length }) => length),
      }).toEqual({
        waited: WAITED,
        steps: steps.map((count, index) => count + (index === 1 ? WAITED : 0)),
      });
    },
  );
});

describe("recordedGame", () => {
  it("finds a bot's game at a speed", () => {
    expect(recordedGame("Casual", "slow")).toMatchObject({
      player: "Casual",
      speed: "slow",
    });
  });

  it("refuses a bot that played none", () => {
    expect(() => recordedGame("Nobody", "slow")).toThrow(
      "No game of Nobody's is recorded at slow.",
    );
  });
});

describe("fieldWhere", () => {
  it("finds the first step a field is as asked at, in the first game it is", () => {
    const field = fieldWhere(({ wave }) => wave === 2);

    const [first] = RECORDED_GAMES;
    expect([field.seed, field.steps]).toEqual([
      first?.seed,
      first?.marks.find(({ wave }) => wave === 2)?.step,
    ]);
  });

  it("looks in the games it is told of alone", () => {
    const game = recordedGame("Steady", "slow");

    expect(fieldWhere(({ over }) => over, [game]).seed).toBe(game.seed);
  });

  it("refuses what no game ever comes to", () => {
    expect(() => fieldWhere(({ wave }) => wave === 1000)).toThrow(
      "No recorded game's field is ever as asked.",
    );
  });
});

describe("steersOf", () => {
  it("reads each run as so many steps of what it holds", () => {
    const steers = steersOf("-1 ls2 r1 rsj1 j1");

    expect(steers).toEqual([
      STILL,
      { ...STILL, way: -1, sparks: true },
      { ...STILL, way: -1, sparks: true },
      { ...STILL, way: 1 },
      { ...STILL, way: 1, sparks: true, jolt: true },
      { ...STILL, jolt: true },
    ]);
  });

  it("reads no presses as no steps", () => {
    expect(steersOf("")).toEqual([]);
  });

  it.each(["s", "sl3", "x4", "3", "l0"])("refuses %j", (presses) => {
    expect(() => steersOf(presses)).toThrow("is no run of presses");
  });
});

describe("wordOf", () => {
  it("writes an event's every part, its places to a hundredth of a width", () => {
    const event: FieldEvent = {
      ...NOTHING,
      kind: "wake",
      x: 3.004,
      y: 8.126,
      sleeper: "sinker",
      count: 40,
      by: "static",
      fromX: 2.5,
      fromY: 1,
    };

    expect(wordOf(event, 12)).toBe("12,wake,3,8.13,k,40,static,2.5,1");
  });

  it("leaves what is 0 or null empty, and the commas after the last part", () => {
    expect(wordOf({ ...NOTHING, count: 1 }, 0)).toBe("0,wave,,,,1");
  });
});

describe("digestOf", () => {
  // Pinned from the sketch's own digest of the same places.
  it("takes the sketch's digest of where events were and set out from", () => {
    const arc: FieldEvent = {
      ...NOTHING,
      kind: "arc",
      x: 3.004,
      y: 8.126,
      fromX: 0.62 + 0.2,
      fromY: 1 / 3,
    };

    expect(digestOf([arc])).toBe("8d59e4ac");
  });

  it("tells a place from one a last bit off it", () => {
    const x = 0.62 + 0.2;

    expect(digestOf([{ ...NOTHING, x }])).not.toBe(
      digestOf([{ ...NOTHING, x: 0.82 }]),
    );
  });
});
