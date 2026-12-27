import {
  type PictureOptions,
  fieldFrom,
  playSteps,
} from "../../testing/field_picture";
import type { Field } from "../field/field";
import type { Sleeper } from "../flock/flock";
import { closeTo } from "../testing/numbers";
import type { Tumbler } from "./tumblers";

/** The steps a sleeper has rocked when one more has it roll out, at either speed. */
const NEARLY_ROCKED = 100;

/** Has a tumbler of the row that {@link hanging} draws come down in a second, 60 steps, on any wave. */
const EVEN_FALL = { tumbleSpeed: 6, tumbleSpeedPerWave: 0.000_001 };

/** Returns a field of one row of a flock, 6 widths over your rug, with you at the rug's left end. */
function hanging(row: string, options?: PictureOptions): Field {
  const sky = Array.from({ length: 5 }, () => ".........");
  return fieldFrom([row, ...sky, "@........"], options);
}

/** Returns a field whose first sleeper rolls out in the first step, with you at a place on the rug. */
function rollingOut(row: string, you: number, options?: PictureOptions): Field {
  const field = hanging(row, options);
  field.you.x = you;
  sleeperOf(field, 0).rocking = NEARLY_ROCKED;
  return field;
}

/** Returns a sleeper of a field's flock, counted from the left. */
function sleeperOf(field: Field, at: number): Sleeper {
  const sleeper = field.flock?.sleepers[at];
  if (sleeper === undefined) throw new Error("No such sleeper.");
  return sleeper;
}

/** Returns the one tumbler in the air. */
function tumblerOf(field: Field): Tumbler {
  const [tumbler] = field.tumblers;
  if (tumbler === undefined) throw new Error("No tumbler is in the air.");
  return tumbler;
}

/** Plays some steps of a field, and returns those in which an event of a kind came, counted from the first. */
function stepsWith(
  kind: "rock" | "roll",
  field: Field,
  steps: number,
): readonly number[] {
  return Array.from({ length: steps }, (_, at) => at + 1).filter(() =>
    playSteps(field, 1).some((event) => event.kind === kind),
  );
}

/** Returns the different values a measure takes over 20 seeds. */
function overSeeds(measure: (seed: number) => number): ReadonlySet<number> {
  return new Set(Array.from({ length: 20 }, (_, seed) => measure(seed)));
}

describe("a tumbler's turn", () => {
  it.each([
    ["every 6 seconds on wave 4", 4, "normal", 360],
    ["every 3.3 seconds from wave 19", 19, "normal", 198],
    ["a third less often on Slow", 4, "slow", 480],
  ] as const)("comes %s", (_, wave, speed, wait) => {
    const field = hanging("st.t.t.d.", { wave, speed, flock: { tumbleIn: 1 } });

    expect(stepsWith("rock", field, wait + 1)).toEqual([1, wait + 1]);
  });

  it("falls on any tumbler of the flock that doesn't rock yet", () => {
    const rocked = overSeeds((seed) => {
      const field = hanging("st.t.t.d.", { seed, flock: { tumbleIn: 1 } });
      sleeperOf(field, 1).rocking = 0;
      const [event] = playSteps(field, 1);
      return event?.x ?? 0;
    });

    expect(rocked).toEqual(new Set([3.5, 5.5]));
  });

  it("passes for nothing where static is on its way to the only one", () => {
    const field = hanging("..t.....d", { flock: { tumbleIn: 1 } });
    sleeperOf(field, 0).staticIn = 100;

    const events = playSteps(field, 1);

    const { flock, draws } = field;
    expect({ events, draws, next: flock?.tumbleIn }).toEqual({
      events: [],
      draws: 1,
      next: 360,
    });
  });

  it("is counted down to from the step after the flock has come in", () => {
    const field = hanging("t.......d", {
      flock: { coming: true, tumbleIn: 100 },
      tuning: { startY: 6.45 },
    });

    const waits = [1, 2].map(() => {
      playSteps(field, 1);
      return field.flock?.tumbleIn;
    });

    expect(waits).toEqual([100, 99]);
  });

  it("falls on no one of another kind", () => {
    const field = hanging("sydk.....", { flock: { tumbleIn: 1 } });

    expect(stepsWith("rock", field, 10)).toEqual([]);
  });
});

describe("a flock's last few", () => {
  it.each([
    ["0.45 seconds apart", "normal", [1, 28, 55]],
    ["a third farther apart on Slow", "slow", [1, 37, 73]],
  ] as const)("rock %s, whatever their kind", (_, speed, steps) => {
    const field = hanging("s.d.k....", { speed, flock: { lastIn: 0 } });

    expect(stepsWith("rock", field, 80)).toEqual(steps);
  });

  it("are three at the most", () => {
    const field = hanging("s.d.k.s..", { flock: { lastIn: 0 } });

    expect(stepsWith("rock", field, 80)).toEqual([]);
  });

  it("wait while static is on its way to any of them", () => {
    const field = hanging("s.d......", { flock: { lastIn: 0 } });
    sleeperOf(field, 1).staticIn = 1000;

    const rocks = stepsWith("rock", field, 80);

    expect({ rocks, next: field.flock?.lastIn }).toEqual({
      rocks: [],
      next: 0,
    });
  });
});

describe("a sleeper that rocks", () => {
  it.each([
    ["0.8 seconds", "normal", 48],
    ["a third longer on Slow", "slow", 64],
  ] as const)("does so for %s before it rolls out", (_, speed, steps) => {
    const field = hanging("s.......d", { speed });
    sleeperOf(field, 0).rocking = 0;

    expect(stepsWith("roll", field, 80)).toEqual([steps]);
  });

  it("stays as it is while static is on its way to it", () => {
    const field = rollingOut("s.......d", 4.5);
    sleeperOf(field, 0).staticIn = 100;

    playSteps(field, 10);

    expect(sleeperOf(field, 0).rocking).toBe(NEARLY_ROCKED);
  });

  it("leaves the flock as it rolls out, and falls from its place there", () => {
    const field = rollingOut("s.......d", 4.5);

    const events = playSteps(field, 1);

    expect({ events, field }).toMatchObject({
      events: [{ kind: "roll", x: 0.5, y: 6.5, sleeper: "light" }],
      field: {
        flock: { sleepers: [{ kind: "deep" }] },
        tumblers: [{ id: 1, kind: "light", fromX: 0.5, fromY: 6.5, steps: 1 }],
      },
    });
  });

  it("falls on from where it was in the flock a step before", () => {
    const field = rollingOut("s.......d", 4.5, { flock: { sinkSpeed: 6 } });

    playSteps(field, 1);

    const { lastX, lastY, fromY } = tumblerOf(field);
    expect([lastX, lastY, fromY]).toEqual(closeTo([0.5, 6.5, 6.4]));
  });

  it("rolls out beside another in the same step", () => {
    const field = rollingOut("ss......d", 4.5);
    sleeperOf(field, 1).rocking = NEARLY_ROCKED;

    playSteps(field, 1);

    expect(field.tumblers.map(({ fromX }) => fromX)).toEqual([0.5, 1.5]);
  });
});

describe("a tumbler in the air", () => {
  it.each([
    ["3.24 widths a second on wave 4", 4, "normal", 111],
    ["4.2 from wave 20", 21, "normal", 86],
    ["3/4 of that on Slow", 4, "slow", 148],
  ] as const)("falls at %s", (_, wave, speed, steps) => {
    const field = rollingOut("s.......d", 4.5, { wave, speed });
    playSteps(field, steps - 1);
    const inTheAir = field.tumblers.length;

    playSteps(field, 1);

    expect([inTheAir, field.tumblers.length]).toEqual([1, 0]);
  });

  it("comes down where you were as it let go", () => {
    const field = rollingOut("s.......d", 6);

    playSteps(field, 30, { way: -1 });

    expect(tumblerOf(field).toX).toBeCloseTo(5.9, 10);
  });

  it("is halfway over when halfway down, but for 1.1 widths to a side", () => {
    const places = overSeeds((seed) => {
      const field = rollingOut("s.......d", 4.5, { seed, tuning: EVEN_FALL });
      playSteps(field, 30);
      return Math.round(tumblerOf(field).x * 1000) / 1000;
    });

    expect(places).toEqual(new Set([1.4, 3.6]));
  });

  it("falls evenly, and goes over slowly at first", () => {
    const field = rollingOut("s.......d", 4.5, {
      tuning: { ...EVEN_FALL, tumbleSwing: 0.000_001 },
    });

    playSteps(field, 15);

    const { x, y } = tumblerOf(field);
    expect(x).toBeCloseTo(0.5 + 4 * 0.15625, 4);
    expect(y).toBeCloseTo(6.5 - 6 * 0.25, 4);
  });

  it.each([
    ["left", "s........", 0.5],
    ["right", "........s", 8.5],
  ])("comes no nearer the %s wall than half a width", (_, row, wall) => {
    const farthest = overSeeds((seed) => {
      const field = rollingOut(row, wall, { seed });
      playSteps(field, 30);
      return Math.abs(tumblerOf(field).x - 4.5);
    });

    expect(Math.max(...farthest)).toBe(4);
  });
});
