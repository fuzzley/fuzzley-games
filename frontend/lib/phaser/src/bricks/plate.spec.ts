import {
  type Area,
  circle,
  cutAt,
  gapEdge,
  polygon,
  roundRect,
  turnedAreaIn,
  turnedIn,
} from "../shapes";
import { commandInBillionths, pointInBillionths } from "../testing/pure";
import {
  type PlateGeometry,
  type PlateInks,
  plateCommands,
  plateTeeth,
} from "./plate";
import { type SlabShares, TILE_SLAB, bodyOutline } from "./slab";

describe("plateTeeth", () => {
  it.each([
    ["a square tile's", 6, 50, 6],
    ["a wide brick's", 10, 100, 9],
  ])(
    "points %s plate's teeth out of its edge, each a like share of the span, cut back from it either side, from its left foot by its tip to its right foot",
    (_, from, span, count) => {
      const pitch = span / count;

      expect(
        plateTeeth({ from, span, count, gap: 1, foot: 40, tip: 48 }).map(
          (tooth) => tooth.map(pointInBillionths),
        ),
      ).toEqual(
        Array.from({ length: count }, (__, i) =>
          [
            { x: from + pitch * i + 1, y: 40 },
            { x: from + pitch * (i + 0.5), y: 48 },
            { x: from + pitch * (i + 1) - 1, y: 40 },
          ].map(pointInBillionths),
        ),
      );
    },
  );

  it.each([0, 4.5])(
    "refuses %s teeth, short of one or not a whole number",
    (count) => {
      expect(() =>
        plateTeeth({ from: 0, span: 90, count, gap: 0, foot: 40, tip: 48 }),
      ).toThrow(RangeError);
    },
  );
});

describe("plateCommands", () => {
  const CELL: Area = { x: 10, y: 20, width: 100, height: 100 };
  const CUT_SLAB: SlabShares = { ...TILE_SLAB, corner: 0, cut: 0.11 };
  const INKS: PlateInks = { gap: 0x111111, bar: 0x222222, rivet: 0x333333 };

  /** Builds a realistic bottom-face plate geometry inside `CELL` for a slab. */
  function geometryFor(
    slab: SlabShares = TILE_SLAB,
    withRivets = true,
  ): PlateGeometry {
    const inner = gapEdge(CELL, 0.265);
    const bar: Area = { x: 12, y: 97, width: 96, height: 14 };
    return {
      slab,
      inner,
      bar,
      corner: 4,
      teeth: { from: 19, span: 82, count: 6, gap: 1, foot: 110, tip: 119 },
      ...(withRivets
        ? {
            rivets: {
              centers: [
                { x: 24, y: 104 },
                { x: 96, y: 104 },
              ],
              radius: 3,
            },
          }
        : {}),
    };
  }

  it("draws gap, rounded bar, teeth, and rivets in order on the bottom face", () => {
    const geom = geometryFor(TILE_SLAB, true);

    const commands = plateCommands(CELL, geom, 0, CELL.y + CELL.height, INKS);

    expect(commands.map(commandInBillionths)).toEqual(
      [
        polygon(cutAt(bodyOutline(CELL, TILE_SLAB), geom.inner, "below"), {
          color: INKS.gap,
        }),
        roundRect(geom.bar, geom.corner, { color: INKS.bar }),
        ...plateTeeth(geom.teeth).map((tooth) =>
          polygon(tooth, { color: INKS.bar }),
        ),
        circle({ x: 24, y: 104 }, 3, { color: INKS.rivet }),
        circle({ x: 96, y: 104 }, 3, { color: INKS.rivet }),
      ].map(commandInBillionths),
    );
  });

  it("turns a left-face plate and clips its bar, teeth, and rivets to a floorward reach", () => {
    const geom = geometryFor(CUT_SLAB, true);
    const reach = geom.inner;
    const turn = (point: { readonly x: number; readonly y: number }) =>
      turnedIn(CELL, point, 1);
    const turnedBar = turnedAreaIn(CELL, geom.bar, 1);
    const clippedTeeth = plateTeeth(geom.teeth)
      .map((tooth) => cutAt(tooth.map(turn), reach, "above"))
      .filter((tooth) => tooth.length >= 3);

    const commands = plateCommands(CELL, geom, 1, reach, INKS);

    expect({
      clippedToothCount: clippedTeeth.length,
      commands: commands.map(commandInBillionths),
    }).toEqual({
      clippedToothCount: 5,
      commands: [
        polygon(
          cutAt(bodyOutline(CELL, CUT_SLAB), geom.inner, "below").map(turn),
          { color: INKS.gap },
        ),
        roundRect(
          { ...turnedBar, height: reach + geom.corner - turnedBar.y },
          geom.corner,
          { color: INKS.bar },
        ),
        ...clippedTeeth.map((tooth) => polygon(tooth, { color: INKS.bar })),
        circle(turn({ x: 24, y: 104 }), 3, { color: INKS.rivet }),
      ].map(commandInBillionths),
    });
  });

  it("omits rivets when none are provided", () => {
    const commands = plateCommands(
      CELL,
      geometryFor(TILE_SLAB, false),
      2,
      CELL.y + CELL.height,
      INKS,
    );

    expect(commands.filter((cmd) => cmd.kind === "circle")).toEqual([]);
  });

  it("omits the gap polygon when inner lies past the slab body", () => {
    const geom: PlateGeometry = {
      ...geometryFor(TILE_SLAB, false),
      inner: CELL.y + CELL.height + 10,
    };

    const commands = plateCommands(CELL, geom, 0, CELL.y + CELL.height, INKS);

    expect(commands[0]?.kind).toBe("roundRect");
  });

  it.each<[string, Area, number]>([
    ["a non-square cell", { x: 0, y: 0, width: 100, height: 50 }, 0],
    ["a fractional turn count", CELL, 0.5],
  ])("refuses %s", (_label, cell, turns) => {
    expect(() =>
      plateCommands(cell, geometryFor(), turns, cell.y + cell.height, INKS),
    ).toThrow(RangeError);
  });
});
