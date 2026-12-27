import { fieldFrom, pictureOf, playSteps } from "../../testing/field_picture";
import type { FieldEvent } from "../field/events";
import type { Field } from "../field/field";
import { standingAt } from "../field/moving";
import { stepsIn } from "../stepper";
import { closeTo } from "../testing/numbers";
import type { Tuning } from "../tuning";

/** How far beside a sleeper or a yawn a spark meets it, in widths, so its place is told from the spark's. */
const BESIDE = 0.3;

/** What came of a spark that climbed by a step. */
interface Climb {
  readonly field: Field;
  readonly events: readonly FieldEvent[];
}

/** Has a spark climb by a step to the middle of a row four over your rug, some widths right of its middle, on a field with a sleeper out of its way. */
function climbInto(row: string, off = 0, tuning: Partial<Tuning> = {}): Climb {
  const rows = [
    "d........",
    row,
    ".........",
    ".........",
    ".........",
    "....@....",
  ];
  const field = fieldFrom(rows, { tuning });
  field.sparks.push(standingAt({ x: 4.5 + off, y: 4.5 - 10 / 60 }));
  return { field, events: playSteps(field, 1) };
}

describe("a spark you send up", () => {
  it("sets out from the rug's top over you in the step you ask, and climbs in it", () => {
    const field = fieldFrom(["....@...."]);

    const events = playSteps(field, 1, { sparks: true });

    expect({ events, sparks: field.sparks }).toMatchObject({
      events: [{ kind: "spark", x: 4.5, y: 1 }],
      sparks: [{ x: 4.5, y: 1 + 10 / 60, lastX: 4.5, lastY: 1 }],
    });
  });

  it("climbs straight, at 10 widths a second", () => {
    const field = fieldFrom(["....@...."]);
    playSteps(field, 1, { sparks: true });

    playSteps(field, 59, { way: 1 });

    const places = field.sparks.map(({ x, y }) => [x, y]);
    expect(places).toEqual([closeTo([4.5, 11])]);
  });

  it("goes by itself where sparks always fly", () => {
    const field = fieldFrom(["....@...."]);

    playSteps(field, 1, { alwaysSpark: true });

    expect(field.sparks).toHaveLength(1);
  });

  it("doesn't go unasked", () => {
    const field = fieldFrom(["....@...."]);

    playSteps(field, 1);

    expect(field.sparks).toEqual([]);
  });

  it("waits until the last is gone, past half a width over the sky", () => {
    const field = fieldFrom(["....@...."]);
    playSteps(field, stepsIn(1350) - 1, { sparks: true });
    const sentInTime = field.tally.sparks;

    playSteps(field, 3, { sparks: true });

    expect([sentInTime, field.tally.sparks]).toEqual([1, 2]);
  });

  it("waits until 0.3 seconds after the last, however soon that met something", () => {
    const field = fieldFrom(["....d....", "....@...."]);
    playSteps(field, stepsIn(300), { sparks: true });
    const sentBefore = field.tally.sparks;

    playSteps(field, 1, { sparks: true });

    expect([sentBefore, field.tally.sparks]).toEqual([1, 2]);
  });

  it("leaves nothing of the wait once it has passed", () => {
    const field = fieldFrom(["....@...."]);
    playSteps(field, 1, { sparks: true });

    playSteps(field, stepsIn(400));

    expect(field.you.sparkIn).toBe(0);
  });

  it("joins as many in the air as there may be", () => {
    const field = fieldFrom(["....@...."], { tuning: { sparksUp: 3 } });

    playSteps(field, stepsIn(1200), { sparks: true });

    expect(field.sparks).toHaveLength(3);
  });

  it("waits until you are no longer drowsy", () => {
    const field = fieldFrom(["....@...."]);
    Object.assign(field.you, { drowsy: 10, sparkIn: 10 });
    playSteps(field, 10, { sparks: true });
    const sentDrowsy = field.tally.sparks;

    playSteps(field, 1, { sparks: true });

    expect([sentDrowsy, field.tally.sparks]).toEqual([0, 1]);
  });
});

describe("a spark in the air", () => {
  it.each([
    ["a sleeper within 0.46 widths of it", "....s....", 0.45, 0],
    ["a tumbler within 0.46 widths of it", "....S....", -0.45, 0],
    ["a yawn within 0.4 widths of it", "....o....", 0.39, 0],
    ["no sleeper farther off", "....s....", -0.47, 1],
    ["no tumbler farther off", "....S....", 0.47, 1],
    ["no yawn farther off", "....o....", -0.41, 1],
  ])("meets %s", (_, row, off, left) => {
    const { field } = climbInto(row, off);

    expect(field.sparks).toHaveLength(left);
  });

  it.each([
    ["a yawn", "...oSs...", "....Ss..."],
    ["a tumbler", "....Ss...", ".....s..."],
    ["the first in the flock's order", "...sts...", "....ts..."],
  ])("meets %s first of all in its reach, and it alone", (_, row, left) => {
    const { field } = climbInto(row, 0, { wakeReach: 1.5, popReach: 1.5 });

    expect(pictureOf(field, 6)[1]).toBe(left);
  });

  it("is gone though another goes in the same step", () => {
    const field = fieldFrom(["....@...."]);
    field.sparks.push(
      standingAt({ x: 2.5, y: 14.4 }),
      standingAt({ x: 6.5, y: 14.4 }),
    );

    playSteps(field, 1);

    expect(field.sparks).toEqual([]);
  });

  it("pops a yawn, for nothing", () => {
    const { field, events } = climbInto("....o....", BESIDE);

    expect({ events, field }).toMatchObject({
      events: [{ kind: "pop" }],
      field: { score: 0, tally: { met: 0 } },
    });
  });

  it.each([
    ["yawn", "....o...."],
    ["tumbler", "....S...."],
  ])("meets a %s at that one's place, not its own", (_, row) => {
    const { events } = climbInto(row, BESIDE);

    expect(events[0]?.x).toBeCloseTo(4.5, 1);
  });
});

describe("a sleeper that a spark reaches", () => {
  it.each([
    ["light", "....s...."],
    ["yawner", "....y...."],
    ["tumbler", "....t...."],
    ["sinker", "....k...."],
  ])("wakes, a %s, for its height's points", (sleeper, row) => {
    const { field, events } = climbInto(row, BESIDE);

    expect({ events, field }).toMatchObject({
      events: [
        { kind: "wake", x: 4.5, y: 4.5, sleeper, count: 20, by: "spark" },
      ],
      field: { score: 20, tally: { met: 1, woken: 1 } },
    });
  });

  it("stirs, a deep sleeper, at the first", () => {
    const { field, events } = climbInto("....d....", BESIDE);

    expect({ events, field }).toMatchObject({
      events: [{ kind: "stir", x: 4.5, y: 4.5, sleeper: "deep" }],
      field: {
        score: 0,
        tally: { met: 1, woken: 0 },
        flock: { sleepers: [{ stirring: false }, { stirring: true }] },
      },
    });
  });

  it("wakes, a deep sleeper, at the second, for double", () => {
    const { field } = climbInto("....d....", BESIDE);
    field.sparks.push(standingAt({ x: 4.5, y: 4.5 - 10 / 60 }));

    const events = playSteps(field, 1);

    expect({ events, field }).toMatchObject({
      events: [{ kind: "wake", sleeper: "deep", count: 40, by: "spark" }],
      field: { score: 40, tally: { met: 2, woken: 1 } },
    });
  });

  it.each([
    ["light", "....S...."],
    ["deep", "....D...."],
    ["tumbler", "....T...."],
  ])("wakes in the air, a %s, for 100 however high", (sleeper, row) => {
    const { field, events } = climbInto(row, BESIDE);

    expect({ events, field }).toMatchObject({
      events: [{ kind: "wake", sleeper, count: 100, by: "spark" }],
      field: { score: 100, tally: { met: 1, woken: 1 }, tumblers: [] },
    });
  });

  it("is left for static that is on its way to it, and the spark is spent", () => {
    const field = fieldFrom(["....s....", "....*....", "....@...."], {
      flock: { low: true },
    });
    field.flock?.sleepers.forEach((sleeper) => {
      sleeper.staticIn = 100;
    });

    const events = playSteps(field, 6);

    expect({ events, field }).toMatchObject({
      events: [],
      field: {
        sparks: [],
        tally: { met: 1, woken: 0 },
        flock: { sleepers: [{ kind: "light", sparks: 1, stirring: false }] },
      },
    });
  });
});
