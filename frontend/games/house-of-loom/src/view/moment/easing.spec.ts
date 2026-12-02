import { settleAt, wobbleAt } from "@fz/core/motion";
import { designText } from "../../testing/design_files";
import {
  SETTLE_SWINGS,
  CLING_WOBBLE_SWINGS,
  WOBBLE_SWINGS,
  eased,
  hopArc,
} from "./easing";

/** The sketch's motion, whose easings these are. */
const SKETCH = designText("sketch/room/motion.mjs");

describe("eased", () => {
  it.each([
    ["linear", 0.3, 0.3],
    ["out", 0.5, 0.875],
    ["in", 0.5, 0.125],
    ["inOut", 0.25, 0.0625],
    ["inOut", 0.75, 0.9375],
  ] as const)(
    "moves %s as the sketch's cubic curves do, %f of the way through at %f",
    (easing, done, share) => {
      expect(eased(easing, done)).toBeCloseTo(share, 12);
    },
  );

  it.each(["linear", "out", "in", "inOut", "settle"] as const)(
    "moves %s from its start to its end",
    (easing) => {
      expect([eased(easing, 0), eased(easing, 1)]).toEqual([0, 1]);
    },
  );

  it.each([
    [0.25, Math.sin(Math.PI / 4)],
    [0.5, 1],
    [1, 0],
  ])(
    "rises and falls back by a bump, a half sine as the sketch's bump() is: at %f",
    (done, share) => {
      expect(eased("bump", done)).toBeCloseTo(share, 12);
    },
  );

  it.each([0.1, 0.35, 0.6, 0.9])(
    "wobbles as the sketch's wobble() does where it isn't told its swings, at %f",
    (done) => {
      expect(eased("wobble", done)).toBe(wobbleAt(done, WOBBLE_SWINGS));
    },
  );

  it.each([0.1, 0.35, 0.6, 0.9])(
    "settles as the sketch's settle() does where it isn't told its swings, at %f",
    (done) => {
      expect(eased("settle", done)).toBe(settleAt(done, SETTLE_SWINGS));
    },
  );

  it.each([0.1, 0.35, 0.6, 0.9])(
    "wobbles twice as the sketch's cling() wobbles a clinger, at %f",
    (done) => {
      expect(eased("wobbleTwice", done)).toBe(wobbleAt(done, 2));
    },
  );

  it("wobbles a clinger as many times as the sketch's cling() does", () => {
    expect(SKETCH).toContain(
      `const w = wobble(since / FEEL.clingWobble, ${String(CLING_WOBBLE_SWINGS)});`,
    );
  });

  it("swings as many times as the sketch's wobble() and settle() do where they aren't told", () => {
    expect(SKETCH).toContain(
      `export function wobble(t, swings = ${String(WOBBLE_SWINGS)}) {`,
    );
    expect(SKETCH).toContain(
      `export function settle(t, swings = ${String(SETTLE_SWINGS)}) {`,
    );
  });
});

describe("hopArc", () => {
  it.each([
    [0, 0],
    [0.25, 7.5],
    [0.5, 10],
    [1, 0],
  ])("lifts a hop 10 high, %f of the way through, %f", (done, lift) => {
    expect(hopArc(done, 10)).toBeCloseTo(lift, 12);
  });
});
