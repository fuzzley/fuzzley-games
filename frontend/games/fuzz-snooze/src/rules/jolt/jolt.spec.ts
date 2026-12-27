import {
  type PictureOptions,
  fieldFrom,
  pictureOf,
  playSteps,
} from "../../testing/field_picture";
import type { Field } from "../field/field";
import { closeTo } from "../testing/numbers";
import { PINNED_TUNING } from "../tuning";
import { fullStatic } from "../you/static";

/** Returns a field of a flock 4 widths over a pictured rug, your static full. */
function charged(
  rows: readonly string[],
  rug: string,
  options?: PictureOptions,
): Field {
  const sky = Array.from({ length: 3 }, () => ".........");
  const field = fieldFrom([...rows, ...sky, rug], options);
  field.you.static = fullStatic(PINNED_TUNING);
  return field;
}

describe("your jolt", () => {
  it("spends all your static, though no one is there to wake", () => {
    const field = charged(["s........"], "....@....");

    const events = playSteps(field, 1, { jolt: true });

    expect({ events, field }).toMatchObject({
      events: [{ kind: "jolt", x: 4.5, y: 1, count: 0 }],
      field: { you: { static: 0 }, tally: { jolts: 1, joltWakes: 0 } },
    });
  });

  it("fires in the step that fills your static", () => {
    const field = charged(["s........"], "....@....");
    field.you.static -= 1;

    const events = playSteps(field, 1, { jolt: true, way: 1 });

    expect(events.map(({ kind }) => kind)).toEqual(["ready", "jolt"]);
  });

  it.each([
    ["short of full by a step", { static: fullStatic(PINNED_TUNING) - 1 }],
    ["full, but you are drowsy", { drowsy: 1 }],
  ])("doesn't fire with your static %s, nor later", (_, you) => {
    const field = charged(["s........"], "....@....");
    Object.assign(field.you, you);
    playSteps(field, 1, { jolt: true });
    field.you.static = fullStatic(PINNED_TUNING);

    playSteps(field, 5);

    expect(field.tally.jolts).toBe(0);
  });

  it("wakes the whole rug at once, for 10 each", () => {
    const field = charged(["d........"], "s...@..kt");

    const events = playSteps(field, 1, { jolt: true });

    expect({ events: events.slice(1), field }).toMatchObject({
      events: [
        { kind: "wake", x: 0.5, y: 0.5, sleeper: "light" },
        { kind: "wake", x: 7.5, y: 0.5, sleeper: "sinker" },
        { kind: "wake", x: 8.5, y: 0.5, count: 10, by: "jolt" },
      ],
      field: { score: 30, rug: [], tally: { joltWakes: 3, woken: 3 } },
    });
  });

  it("wakes every tumbler above you, for 200 each", () => {
    const field = charged(["d........", "....SD..."], "....@....");
    field.you.x = 5;

    const events = playSteps(field, 1, { jolt: true });

    const woken = { kind: "wake", count: 200, by: "jolt" };
    expect({ events: events.slice(1), field }).toMatchObject({
      events: [
        { ...woken, sleeper: "light" },
        { ...woken, sleeper: "deep" },
      ],
      field: { score: 400, tumblers: [], tally: { joltWakes: 2, woken: 2 } },
    });
  });

  it("ends every yawn above you, for nothing", () => {
    const field = charged(["d...oo..."], "....@....");
    field.you.x = 5;

    const events = playSteps(field, 1, { jolt: true });

    expect({ events, field }).toMatchObject({
      events: [{ kind: "jolt" }],
      field: { score: 0, yawns: [] },
    });
  });

  it.each([
    ["within 0.6 widths of you", 3.91, "d........", 0],
    ["and no farther off", 3.89, "d...o....", 1],
  ])("reaches a yawn or a tumbler %s", (_, you, row, inTheAir) => {
    const field = charged(["d...o....", "....S...."], "....@....");
    field.you.x = you;

    playSteps(field, 1, { jolt: true });

    const [top] = pictureOf(field, 6);
    expect([top, field.tumblers.length]).toEqual([row, inTheAir]);
  });
});

describe("static through the flock", () => {
  it("wakes the first at once, and each other 70 milliseconds after the one before", () => {
    const field = charged(["d...sss.."], "....@....");

    const heard = [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((step) =>
      playSteps(field, 1, { jolt: step === 1 }).map(
        ({ kind, x, fromX, fromY }) => [step, kind, x, fromX, fromY],
      ),
    );

    expect(heard).toEqual([
      [1, "jolt", 4.5, 0, 0],
      [1, "arc", 4.5, 4.5, 1],
      [1, "wake", 4.5, 0, 0],
      [1, "arc", 5.5, 4.5, 4.5],
      [5, "wake", 5.5, 0, 0],
      [5, "arc", 6.5, 5.5, 4.5],
      [9, "wake", 6.5, 0, 0],
    ]);
  });

  it("says how many it will wake as it sets out", () => {
    const field = charged(["d...sss.."], "....@....");

    const [jolt] = playSteps(field, 1, { jolt: true });

    expect(jolt).toMatchObject({ kind: "jolt", count: 3 });
  });

  it.each([
    ["light", "s...s....", 40],
    ["deep", "s...d....", 80],
  ])(
    "wakes a %s sleeper at once, for double its points",
    (sleeper, row, points) => {
      const field = charged([row], "....@....");

      const events = playSteps(field, 1, { jolt: true });

      expect({ last: events.at(-1), field }).toMatchObject({
        last: { kind: "wake", sleeper, count: points, by: "static" },
        field: { score: points, tally: { joltWakes: 1, woken: 1 } },
      });
    },
  );

  it("leaves those it doesn't reach with none on its way", () => {
    const field = charged(["d...sss.."], "....@....");

    playSteps(field, 3, { jolt: true });

    const waits = field.flock?.sleepers.map(({ staticIn }) => staticIn);
    expect(waits).toEqual([-1, 2, 6]);
  });

  it("runs on through a flock that is still coming in, from each one's place by then", () => {
    const field = charged(["d...sss.."], "....@....", {
      flock: { coming: true },
      tuning: { startY: 1.5 },
    });

    const events = playSteps(field, 9, { jolt: true });

    const arcs = events.filter(({ kind }) => kind === "arc");
    // Down by 1/15 of a width in each step since the jolt.
    expect(arcs.map(({ fromY }) => fromY)).toEqual(
      closeTo([1, 4.5 - 1 / 15, 4.5 - 5 / 15]),
    );
    expect(field).toMatchObject({
      flock: { coming: true },
      tally: { joltWakes: 3 },
    });
  });
});
