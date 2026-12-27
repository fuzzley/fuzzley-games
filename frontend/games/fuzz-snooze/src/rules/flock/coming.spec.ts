import { itemAt } from "@fz/core/records";
import { type Field, layOut } from "../field/field";
import type { Speed } from "../speed";
import { stepsIn } from "../stepper";
import { PINNED_TUNING } from "../tuning";
import { bringFlock } from "./coming";
import type { Flock } from "./flock";

/** The seeds the specs of what is drawn try. */
const SEEDS = Array.from({ length: 50 }, (_, index) => index + 1);

/** Returns the field of a game into which a wave's flock has just come. */
function fieldAt(wave: number, speed: Speed = "normal", seed = 1): Field {
  const field = layOut(seed, speed, PINNED_TUNING);
  field.wave = wave - 1;
  bringFlock(field);
  return field;
}

/** Returns the flock a wave brings into a game. */
function flockAt(wave: number, speed: Speed = "normal", seed = 1): Flock {
  const { flock } = fieldAt(wave, speed, seed);
  if (flock === null) throw new Error("No flock came.");
  return flock;
}

describe("bringFlock", () => {
  it("brings the next wave's flock, and says so", () => {
    const field = layOut(1, "normal", PINNED_TUNING);
    const events: unknown[] = [];

    bringFlock(field);

    field.events.forEachSince(field.events.latest - 1, ({ kind, count }) => {
      events.push([kind, count]);
    });
    expect({ wave: field.wave, name: field.flock?.name, events }).toEqual({
      wave: 2,
      name: "First yawn",
      events: [["wave", 2]],
    });
  });

  it("lays its sleepers out as its plan writes them, the top row first", () => {
    const { sleepers } = flockAt(3);

    const [first, , , , deep] = sleepers;
    expect([first, deep, sleepers.at(-1)]).toMatchObject([
      { column: 0, row: 3, kind: "light", sparks: 1 },
      { column: 0, row: 2, kind: "deep", sparks: 2 },
      { column: 6, row: 0, kind: "light", sparks: 1 },
    ]);
  });

  it("numbers its sleepers on from those before", () => {
    const field = layOut(1, "normal", PINNED_TUNING);
    const from = field.nextId;

    bringFlock(field);

    const ids = (field.flock?.sleepers ?? []).map(({ id }) => id);
    expect([...ids, field.nextId]).toEqual(
      Array.from({ length: ids.length + 1 }, (_, index) => from + index),
    );
  });

  it("starts each sleeper in its place, with nothing between its last place and it", () => {
    const { sleepers } = flockAt(4);

    const top = itemAt(sleepers, 0);
    expect(top).toMatchObject({ x: top.lastX, y: 14.6 + 3, lastY: 14.6 + 3 });
  });

  it("draws once for each sleeper, whatever its kind", () => {
    const field = layOut(1, "normal", PINNED_TUNING);
    const { draws } = field;

    bringFlock(field);

    expect(field.draws - draws).toBe(field.flock?.sleepers.length);
  });

  it.each<[Speed, number, number]>([
    ["normal", 1500, 9500],
    ["slow", 2000, 9500 / 0.75],
  ])(
    "has a yawner wait a time from a whole span for its first yawn, at %s",
    (speed, leastMs, mostMs) => {
      const waits = SEEDS.flatMap((seed) =>
        flockAt(2, speed, seed).sleepers.map(({ yawnIn }) => yawnIn),
      );

      const [least, most] = [stepsIn(leastMs), stepsIn(mostMs)];
      const near = (most - least) / 50;
      expect(Math.min(...waits)).toBeGreaterThanOrEqual(least);
      expect(Math.min(...waits)).toBeLessThan(least + near);
      expect(Math.max(...waits)).toBeLessThanOrEqual(most);
      expect(Math.max(...waits)).toBeGreaterThan(most - near);
    },
  );

  it.each<[Speed, number, number]>([
    ["normal", 5000, 3600],
    ["slow", 5000 / 0.75, 3600 / 0.75],
  ])(
    "times its sway and its first tumbler for the pace of %s",
    (speed, swayMs, tumbleMs) => {
      const { swaySteps, tumbleIn } = flockAt(4, speed);

      expect({ swaySteps, tumbleIn }).toEqual({
        swaySteps: stepsIn(swayMs),
        tumbleIn: stepsIn(tumbleMs),
      });
    },
  );

  it("has its first tumbler come sooner at a later wave", () => {
    expect(flockAt(6).tumbleIn).toBe(stepsIn(3600 * 0.96 * 0.96));
  });

  it("sinks at a speed set by the sparks it takes to wake it whole", () => {
    // 16 sleepers, 4 of them deep, take 20 sparks, so 26 times 1.9 seconds
    // less 6% for each of 2 waves.
    const seconds = 26 * 1.9 * 0.94 * 0.94;

    expect(flockAt(3).sinkSpeed).toBeCloseTo((9 - 1.45) / seconds, 10);
  });
});
