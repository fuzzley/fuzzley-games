import { svgOf } from "@fz/phaser/shapes";
import { DROP, TUCK, WEAVE, trimShape, waveShape, weaveShape } from "./felt";

describe("trimShape", () => {
  it("hangs a row of scallops under a patch from 0.55 of its corner in from each side, each about 15 wide and as deep as the trim, filled opaque", () => {
    expect(trimShape(120, 20).commands).toEqual([
      {
        kind: "path",
        d:
          "M11 0A7 6 0 0 0 25 0A7 6 0 0 0 39 0A7 6 0 0 0 53 0A7 6 0 0 0 67 0" +
          "A7 6 0 0 0 81 0A7 6 0 0 0 95 0A7 6 0 0 0 109 0Z",
        fill: { color: 0x000000 },
      },
    ]);
  });

  it("draws as wide as the patch, and as tall as the trim's tuck under it and its drop below it", () => {
    const { width, height } = trimShape(120, 20);

    expect({ width, height }).toEqual({ width: 120, height: TUCK + DROP });
  });

  it.each([
    [157, "M0 0A7.85 6 0 0 0 15.7 0"],
    [158, "M0 0A7.18 6 0 0 0 14.36 0"],
  ])(
    "takes the whole number of scallops nearest the row's length, 10 or 11 along %i",
    (width, start) => {
      expect(trimShape(width, 0).commands).toMatchObject([
        { d: expect.stringContaining(start) as unknown },
      ]);
    },
  );

  it("hangs one scallop at least under a patch too narrow for one", () => {
    expect(trimShape(10, 4).commands).toMatchObject([
      { d: "M2.2 0A2.8 6 0 0 0 7.8 0Z" },
    ]);
  });

  it("hangs a scallop of no width under a patch narrower than its corners, rather than one turned inside out", () => {
    expect(trimShape(10, 20).commands).toMatchObject([
      { d: "M11 0A0 6 0 0 0 11 0Z" },
    ]);
  });

  it("is written by svgOf() as a picture the trim's size, for a mask", () => {
    expect(svgOf(trimShape(120, 20))).toContain(
      'width="120" height="6" viewBox="0 0 120 6"',
    );
  });
});

describe("waveShape", () => {
  it("raises hills about 96 wide and 30 high from 2 below a patch's foot, from 14 before it to 14 past it, clipped to the patch, filled opaque", () => {
    expect(waveShape(260, 124, 16)).toEqual({
      width: 260,
      height: 124,
      commands: [
        {
          kind: "group",
          transform: [1, 0, 0, 1, 0, 0],
          clip: {
            d:
              "M16 0H244A16 16 0 0 1 260 16V108A16 16 0 0 1 244 124" +
              "H16A16 16 0 0 1 0 108V16A16 16 0 0 1 16 0Z",
          },
          commands: [
            {
              kind: "path",
              d:
                "M-14 126A48 30 0 0 1 82 126A48 30 0 0 1 178 126" +
                "A48 30 0 0 1 274 126Z",
              fill: { color: 0x000000 },
            },
          ],
        },
      ],
    });
  });

  it("rounds the clip's corners no more than half the patch's shorter side, as CSS rounds a box's", () => {
    expect(waveShape(40, 30, 50).commands).toMatchObject([
      {
        clip: {
          d:
            "M15 0H25A15 15 0 0 1 40 15V15A15 15 0 0 1 25 30" +
            "H15A15 15 0 0 1 0 15V15A15 15 0 0 1 15 0Z",
        },
      },
    ]);
  });
});

describe("weaveShape", () => {
  it("crosses a tile 30 a side twice, at a quarter and three quarters of the way, in opaque threads 1.2 wide", () => {
    expect(weaveShape()).toEqual({
      width: WEAVE,
      height: WEAVE,
      commands: [
        {
          kind: "path",
          d: "M5.5 5.5l4 4M9.5 5.5l-4 4M20.5 20.5l4 4M24.5 20.5l-4 4",
          stroke: { color: 0x000000, width: 1.2 },
        },
      ],
    });
  });
});
