import { fieldFrom, playSteps } from "../../testing/field_picture";
import { type Field, layOut } from "../field/field";
import type { Sway } from "../flocks/flocks";
import { stepsIn } from "../stepper";
import { closeTo } from "../testing/numbers";
import { PINNED_TUNING } from "../tuning";
import { placeIn } from "./motion";

/** A flock of 3 rows, a sleeper in each, over your rug. */
const COLUMN = [
  "....s....",
  "....s....",
  "....s....",
  ".........",
  "....@....",
];

/** Returns how far a field's flock's bottom row sinks in a second. */
function sunkInASecond(field: Field): number {
  const from = field.flock?.y ?? NaN;
  playSteps(field, stepsIn(1000));
  return from - (field.flock?.y ?? NaN);
}

/** Returns how far to the right of the sky's middle each of a field's sleepers is, the bottom row's first. */
function offsOf(field: Field): readonly number[] {
  return (field.flock?.sleepers ?? []).map(({ x }) => x - 4.5).reverse();
}

describe("a flock coming in", () => {
  it("sinks at 4 widths a second from over the sky, its sleepers swaying with it", () => {
    const field = layOut(1, "normal", PINNED_TUNING);
    field.waiting = false;

    // A quarter of the first flock's sway, so each is as far right as it goes.
    playSteps(field, stepsIn(1250));

    const last = field.flock?.sleepers.at(-1);
    expect(field.flock).toMatchObject({ coming: true, steps: 75 });
    expect([field.flock?.y, last?.y, last?.x]).toEqual(
      closeTo([14.6 - 5, 14.6 - 5, 6.5 + 0.8]),
    );
  });

  it.each(["normal", "slow"] as const)(
    "has come in within a step of 1.4 seconds at %s, its bottom row 9 widths up",
    (speed) => {
      const field = layOut(1, speed, PINNED_TUNING);
      field.waiting = false;
      playSteps(field, stepsIn(1400) - 1);
      const before = field.flock?.coming;

      playSteps(field, 2);

      expect({ before, after: field.flock?.coming, y: field.flock?.y }).toEqual(
        { before: true, after: false, y: 9 },
      );
    },
  );
});

describe("a flock that has come in", () => {
  it("sinks as fast as its wave has it", () => {
    const field = fieldFrom(COLUMN, { flock: { sinkSpeed: 0.4 } });

    expect(sunkInASecond(field)).toBeCloseTo(0.4, 10);
  });

  it.each([
    ["1 sinker", "...sk....", 0.5],
    ["2 sinkers", "...ksk...", 0.6],
  ])("sinks 25%% faster for each sinker in it: %s", (_, row, speed) => {
    const field = fieldFrom([row, ".........", "....@...."], {
      flock: { sinkSpeed: 0.4 },
    });

    expect(sunkInASecond(field)).toBeCloseTo(speed, 10);
  });

  it.each<[string, Sway, readonly number[]]>([
    ["as one", "together", [0.8, 0.8, 0.8]],
    [
      "each an eighth of a sway behind the one under it",
      "ripple",
      [0.8, 0.8 * Math.SQRT1_2, 0],
    ],
    ["each against the one under it", "counter", [0.8, -0.8, 0.8]],
  ])("sways its rows %s", (_, sway, offs) => {
    const swaySteps = stepsIn(5000);
    const field = fieldFrom(COLUMN, {
      flock: { sway, swayWidth: 0.8, swaySteps },
    });

    playSteps(field, swaySteps / 4);

    expect(offsOf(field)).toEqual(closeTo(offs));
  });

  it("moves each sleeper from its last place to its place", () => {
    const field = fieldFrom(COLUMN, { flock: { sinkSpeed: 0.6 } });

    playSteps(field, 2);

    const [top] = field.flock?.sleepers ?? [];
    expect([top?.lastY, top?.y]).toEqual(closeTo([4.49, 4.48]));
  });
});

describe("placeIn", () => {
  it("places a column and a row that no one is in, as the flock stands", () => {
    const field = fieldFrom(COLUMN);
    const { flock } = field;

    const place = flock && placeIn(flock, { column: 6, row: 1 });

    expect(place).toEqual({ x: 6.5, y: 3.5 });
  });
});
