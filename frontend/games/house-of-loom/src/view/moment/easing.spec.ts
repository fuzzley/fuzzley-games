import { settleAt, wobbleAt } from "@fz/core/motion";
import {
  CLING_WOBBLE_SWINGS,
  SETTLE_SWINGS,
  WOBBLE_SWINGS,
  eased,
  hopArc,
} from "./easing";

describe("eased", () => {
  it.each([
    ["linear", 0.3, 0.3],
    ["out", 0.5, 0.875],
    ["in", 0.5, 0.125],
    ["inOut", 0.25, 0.0625],
    ["inOut", 0.75, 0.9375],
  ] as const)(
    "moves %s on cubic curves, %f of the way through at %f",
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
  ])("rises and falls back by a bump, a half sine: at %f", (done, share) => {
    expect(eased("bump", done)).toBeCloseTo(share, 12);
  });

  it.each([0.1, 0.35, 0.6, 0.9])(
    "wobbles with its default swings at %f",
    (done) => {
      expect(eased("wobble", done)).toBe(wobbleAt(done, WOBBLE_SWINGS));
    },
  );

  it.each([0.1, 0.35, 0.6, 0.9])(
    "settles with its default swings at %f",
    (done) => {
      expect(eased("settle", done)).toBe(settleAt(done, SETTLE_SWINGS));
    },
  );

  it.each([0.1, 0.35, 0.6, 0.9])("wobbles twice for clingers at %f", (done) => {
    expect(eased("wobbleTwice", done)).toBe(wobbleAt(done, 2));
  });

  it("wobbles a clinger twice", () => {
    expect(CLING_WOBBLE_SWINGS).toBe(2);
  });

  it("uses 1.5 default swings for wobble and 1.25 for settle", () => {
    expect([WOBBLE_SWINGS, SETTLE_SWINGS]).toEqual([1.5, 1.25]);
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
