import { designText } from "../../../testing/design_files";
import { FEEL } from "../feel";
import { BODY_RADIUS, clungAt, gazeAt, wornAt } from "./places";

describe("BODY_RADIUS", () => {
  it("is the design's doll's RADIUS", () => {
    expect(designText("art/doll.mjs")).toContain(
      `export const RADIUS = ${String(BODY_RADIUS)};`,
    );
  });
});

describe("clungAt", () => {
  it("sticks a clinger its distance out, as a share of the body's radius, straight up at 0 degrees", () => {
    const [x, y] = clungAt({ at: 0, out: 1.04, turn: 0 });

    expect(x).toBeCloseTo(0, 12);
    expect(y).toBeCloseTo(-104, 12);
  });

  it("sticks it clockwise from straight up by its angle", () => {
    const [x, y] = clungAt({ at: 90, out: 0.9, turn: 12 });

    expect(x).toBeCloseTo(90, 12);
    expect(y).toBeCloseTo(0, 12);
  });

  it("sticks the first of the fur's places up and to the left", () => {
    const [x, y] = clungAt({ at: -62, out: 0.98, turn: -14 });

    expect(x).toBeCloseTo(98 * Math.sin((-62 * Math.PI) / 180), 12);
    expect(y).toBeCloseTo(-98 * Math.cos((-62 * Math.PI) / 180), 12);
  });
});

describe("wornAt", () => {
  it("wears a thing at the middle of its drawing's view", () => {
    expect(wornAt({ id: "beanie" })).toEqual([0, -115.6]);
  });
});

describe("gazeAt", () => {
  it("looks its most, 6, toward a place far off, from 6 below the middle", () => {
    const [x, y] = gazeAt([300, -6], FEEL);

    expect(x).toBeCloseTo(6, 12);
    expect(y).toBeCloseTo(0, 12);
  });

  it("looks less toward a place near, a unit for every 14 it lies off", () => {
    const [x, y] = gazeAt([0, 22], FEEL);

    // 28 below the eyes: 2 down.
    expect(x).toBeCloseTo(0, 12);
    expect(y).toBeCloseTo(2, 12);
  });

  it("looks along the way to a place", () => {
    const [x, y] = gazeAt([-300, 394], FEEL);

    // 300 across and 400 down from the eyes, 500 off: 6 along it.
    expect(x).toBeCloseTo(-3.6, 12);
    expect(y).toBeCloseTo(4.8, 12);
  });

  it("looks ahead at the eyes themselves", () => {
    expect(gazeAt([0, -6], FEEL)).toEqual([0, 0]);
  });
});
