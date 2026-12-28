import { EventLog } from "./event_log";
import { randomSeed } from "./random";
import {
  FRAME_MS,
  dealing,
  described,
  eventsSince,
  playFor,
  playUntil,
  quantile,
  sortedTimes,
  variantOfSpec,
} from "./testing";

/** A game that keeps each frame it is played, as its length and its steering. */
class Recorded {
  readonly frames: [ms: number, steer: string][] = [];

  tick(ms: number, steer: string): void {
    this.frames.push([ms, steer]);
  }
}

/** Says how a ship is steered: a turn left, none or right, and whether it fires. */
interface ShipSteer {
  readonly turn: -1 | 0 | 1;
  readonly fire: boolean;
}

/** A game that keeps each steer it is played with, all a ship steers by. */
class Ship {
  readonly steers: ShipSteer[] = [];

  tick(_ms: number, steer: ShipSteer): void {
    this.steers.push(steer);
  }
}

describe("FRAME_MS", () => {
  it("is a frame's length at 60 a second", () => {
    expect(FRAME_MS * 60).toBeCloseTo(1000);
  });
});

describe("playUntil", () => {
  it("plays a frame at a time, steered as the rule says for each, until it comes to pass", () => {
    const game = new Recorded();

    playUntil(
      game,
      (played) => `frame ${played.frames.length}`,
      () => game.frames.length === 3,
    );

    expect(game.frames).toEqual([
      [FRAME_MS, "frame 0"],
      [FRAME_MS, "frame 1"],
      [FRAME_MS, "frame 2"],
    ]);
  });

  it("plays nothing when it has come to pass already", () => {
    const game = new Recorded();

    playUntil(
      game,
      () => "on",
      () => true,
    );

    expect(game.frames).toEqual([]);
  });

  it("takes, as a type, only a rule that steers by all the game steers by", () => {
    const ship = new Ship();

    playUntil(
      ship,
      // @ts-expect-error A steer without a turn isn't all the ship steers by.
      () => ({ fire: true }),
      () => true,
    );
    playUntil(
      ship,
      () => ({ turn: 1, fire: true }),
      () => ship.steers.length === 1,
    );

    expect(ship.steers).toEqual([{ turn: 1, fire: true }]);
  });

  it("takes, as a type, a rule written inline that steers by a literal", () => {
    const ship = new Ship();

    playUntil(
      ship,
      () => ({ turn: 1, fire: false }),
      () => ship.steers.length === 1,
    );
    playUntil(
      ship,
      (played) => ({ turn: played.steers.length > 1 ? 0 : -1, fire: true }),
      () => ship.steers.length === 3,
    );

    expect(ship.steers).toEqual([
      { turn: 1, fire: false },
      { turn: -1, fire: true },
      { turn: 0, fire: true },
    ]);
  });

  it("plays frames of the length asked", () => {
    const game = new Recorded();

    playUntil(
      game,
      () => "on",
      () => game.frames.length === 2,
      50,
    );

    expect(game.frames).toEqual([
      [50, "on"],
      [50, "on"],
    ]);
  });

  it("fails past a minute's frames at 60 a second when it never comes to pass", () => {
    const game = new Recorded();

    expect(() => {
      playUntil(
        game,
        () => "on",
        () => false,
      );
    }).toThrow("It never came to pass.");
    expect(game.frames).toHaveLength(3601);
  });
});

describe("playFor", () => {
  it("plays a frame at a time for a while, steered the same throughout", () => {
    const game = new Recorded();

    playFor(game, 50, "left");

    expect(game.frames).toEqual([
      [FRAME_MS, "left"],
      [FRAME_MS, "left"],
      [FRAME_MS, "left"],
    ]);
  });

  it("plays nothing for no time", () => {
    const game = new Recorded();

    playFor(game, 0, "left");

    expect(game.frames).toEqual([]);
  });

  it("takes, as a type, only a steer that is all the game steers by", () => {
    const ship = new Ship();
    const firing = { fire: true };

    // @ts-expect-error A steer without a turn isn't all the ship steers by.
    playFor(ship, 0, firing);
    playFor(ship, 20, { turn: -1, fire: true });

    expect(ship.steers).toEqual([
      { turn: -1, fire: true },
      { turn: -1, fire: true },
    ]);
  });
});

describe("dealing", () => {
  const seeds = [0, 77, 2 ** 31 - 1, -(2 ** 31), -1];

  it.each(seeds)("has randomSeed() draw the seed %s each time", (seed) => {
    const random = dealing(seed);

    expect([randomSeed(random), randomSeed(random)]).toEqual([seed, seed]);
  });

  it.each(seeds)("draws a number from 0 up to 1 for the seed %s", (seed) => {
    const drawn = dealing(seed)();

    expect(drawn >= 0 && drawn < 1).toBe(true);
  });
});

describe("eventsSince", () => {
  /** Returns a log that keeps two events, each under its name, the first of three written over. */
  function logOfThree(): EventLog<{ serial: number; name: string }> {
    const log = new EventLog(2, () => ({ serial: 0, name: "" }));
    for (const name of ["one", "two", "three"]) log.next().name = name;
    return log;
  }

  it("gives the events past a serial that the log still holds, the oldest first", () => {
    const log = logOfThree();

    expect([eventsSince(log, 0), eventsSince(log, 2)]).toEqual([
      [
        { serial: 2, name: "two" },
        { serial: 3, name: "three" },
      ],
      [{ serial: 3, name: "three" }],
    ]);
  });

  it("gives copies, which stay as they were once the log writes over their records", () => {
    const log = logOfThree();
    const events = eventsSince(log, 2);

    log.next().name = "four";
    log.next().name = "five";

    expect(events).toEqual([{ serial: 3, name: "three" }]);
  });
});

describe("variantOfSpec", () => {
  /** The variants the spec files here are named for. */
  const SPEEDS = ["relaxed", "normal", "fast"] as const;

  it("reads the variant a spec file in its folder is named for", () => {
    const file = "/game/src/every_wave/normal.spec.ts";

    expect(variantOfSpec(file, SPEEDS, "every_wave")).toBe("normal");
  });

  it("types the variant as one of the list's", () => {
    const file = "/game/src/every_wave/normal.spec.ts";

    expectTypeOf(variantOfSpec(file, SPEEDS, "every_wave")).toEqualTypeOf<
      "relaxed" | "normal" | "fast"
    >();
  });

  it("reads a variant that is a number", () => {
    const file = "/game/src/every_depth/13.spec.ts";

    expect(variantOfSpec(file, [11, 13, 22] as const, "every_depth")).toBe(13);
  });

  it("reads a path written with Windows' separators", () => {
    const file = "C:\\game\\src\\every_wave\\fast.spec.ts";

    expect(variantOfSpec(file, SPEEDS, "every_wave")).toBe("fast");
  });

  it("refuses a file named for none of the variants, saying which it may be", () => {
    const file = "/game/src/every_wave/slow.spec.ts";

    expect(() => variantOfSpec(file, SPEEDS, "every_wave")).toThrow(
      "Expected a spec named for one of relaxed, normal, fast in every_wave/, not /game/src/every_wave/slow.spec.ts.",
    );
  });

  it("refuses a file named for a variant that is no spec", () => {
    const file = "/game/src/every_wave/fast.ts";

    expect(() => variantOfSpec(file, SPEEDS, "every_wave")).toThrow(
      "not /game/src/every_wave/fast.ts.",
    );
  });

  it("refuses a file whose name only ends in a variant's", () => {
    const file = "/game/src/every_wave/breakfast.spec.ts";

    expect(() => variantOfSpec(file, SPEEDS, "every_wave")).toThrow(
      "not /game/src/every_wave/breakfast.spec.ts.",
    );
  });

  it("refuses a variant's spec in a folder whose name only ends in the one named", () => {
    const file = "/game/src/old_every_wave/fast.spec.ts";

    expect(() => variantOfSpec(file, SPEEDS, "every_wave")).toThrow(
      "not /game/src/old_every_wave/fast.spec.ts.",
    );
  });

  it("refuses a variant's spec in a folder inside the one named", () => {
    const file = "/game/src/every_wave/old/fast.spec.ts";

    expect(() => variantOfSpec(file, SPEEDS, "every_wave")).toThrow(
      "not /game/src/every_wave/old/fast.spec.ts.",
    );
  });

  it("refuses a variant's spec in another folder", () => {
    const file = "/game/src/every_layout/fast.spec.ts";

    expect(() => variantOfSpec(file, SPEEDS, "every_wave")).toThrow(
      "not /game/src/every_layout/fast.spec.ts.",
    );
  });
});

describe("sortedTimes", () => {
  it("sorts times from the least, as numbers rather than as text, leaving those handed as they were", () => {
    const times = [10, 9, 100];

    expect([sortedTimes(times), times]).toEqual([
      [9, 10, 100],
      [10, 9, 100],
    ]);
  });
});

describe("quantile", () => {
  it.each([
    [0, 10],
    [0.5, 30],
    [0.99, 40],
    [1, 50],
  ])("reads the time at %s of the way, the nearest below", (share, time) => {
    expect(quantile([10, 20, 30, 40, 50], share)).toBe(time);
  });

  it("reads no time of none", () => {
    expect(quantile([], 0.5)).toBeNaN();
  });
});

describe("described", () => {
  it("reads times in milliseconds as microseconds at the median and the 99th percentile, sorting them first", () => {
    expect(described([0.002, 0.001, 0.0035])).toBe(
      "median 2.00 µs, p99 2.00 µs",
    );
  });
});
