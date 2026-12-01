import { extentOf } from "@fz/phaser/shapes";
import { ART_PALETTE } from "../../testing/art_frames";
import { FRAMES } from "./frame_names";
import { wellFrame, wellOf, withinWell } from "./well";

describe("wellOf", () => {
  it("leaves 3 of the design's units of its square round a well, where the page shows between two wells and round a gap", () => {
    expect(extentOf(wellOf(0x123456))).toEqual({
      x: -47,
      y: -47,
      width: 94,
      height: 94,
    });
  });

  it("rounds a well's corners 17 units, in its color", () => {
    expect(wellOf(0x123456)).toMatchObject({
      kind: "roundRect",
      radius: 17,
      color: 0x123456,
    });
  });
});

describe("wellFrame", () => {
  it("draws the square's well in the square's color, in a frame as large as the well in whole pixels", () => {
    const frame = wellFrame(ART_PALETTE, { unit: 50, pixelRatio: 1 });

    expect({
      name: frame.name,
      width: frame.width,
      height: frame.height,
      colors: frame.commands.map(({ color }) => color),
    }).toEqual({
      name: FRAMES.square,
      width: 48,
      height: 48,
      colors: [ART_PALETTE.square],
    });
  });
});

describe("withinWell", () => {
  it.each([
    [0, 0],
    [47, 0],
    [0, -47],
    [40, 40],
  ])("finds (%d, %d) inside the well", (x, y) => {
    expect(withinWell({ x, y }, 0)).toBe(true);
  });

  it.each([
    [48, 0],
    [0, -48],
    [46, 46],
  ])("finds (%d, %d) past its edge or its rounded corner", (x, y) => {
    expect(withinWell({ x, y }, 0)).toBe(false);
  });

  it("keeps a margin in from the edge and the corner", () => {
    expect([
      withinWell({ x: 45, y: 0 }, 2),
      withinWell({ x: 46, y: 0 }, 2),
      withinWell({ x: 41, y: 41 }, 0),
      withinWell({ x: 41, y: 41 }, 2),
    ]).toEqual([true, false, true, false]);
  });
});
