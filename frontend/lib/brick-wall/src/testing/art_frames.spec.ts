import path from "node:path";
import { keysOf, recordOf } from "@fz/core/records";
import { TILE_INKS, colorNumber } from "@fz/phaser/color";
import {
  circle,
  line,
  polygon,
  polyline,
  rect,
  ring,
  roundRect,
} from "@fz/phaser/shapes";
import { billionths } from "@fz/phaser/testing/pure";
import { stylesheetPalettes } from "@fz/style/testing";
import { detailed as isDetailed } from "../view/art";
import { FIELD_ROLES, type PaletteRoles, wallPalette } from "../view/palette";
import {
  ART_PALETTE,
  ART_ROLES,
  ART_SCALE,
  PIXEL_RATIOS,
  areaInBillionths,
  detailedScalesAt,
  octagon,
  pastOutline,
  pastRoundRect,
  reachPastRoundRect,
  scalesAt,
} from "./art_frames";

const PALETTES = stylesheetPalettes(
  path.join(import.meta.dirname, "palettes.scss"),
);

describe("ART_ROLES and ART_PALETTE", () => {
  it("gives every role a distinct color so specs tell roles apart", () => {
    const colors = Object.values(ART_ROLES).map(colorNumber);

    expect(new Set(colors).size).toBe(colors.length);
  });

  it("matches Classic felt's stylesheet roles with Soft pastel's page", () => {
    const stylesheet: PaletteRoles = {
      ...PALETTES.rolesIn("classic", FIELD_ROLES),
      page: PALETTES.role("pastel", FIELD_ROLES.page),
    };

    expect(
      recordOf(keysOf(ART_ROLES), (role) => colorNumber(ART_ROLES[role])),
    ).toEqual(
      recordOf(keysOf(stylesheet), (role) => colorNumber(stylesheet[role])),
    );
  });

  it("builds ART_PALETTE from ART_ROLES in light mode and sets ART_SCALE to 62 at 2x", () => {
    expect({
      palette: ART_PALETTE,
      lightTints: ART_PALETTE.tints,
      scale: ART_SCALE,
    }).toEqual({
      palette: wallPalette(ART_ROLES, "light"),
      lightTints: TILE_INKS.light,
      scale: { unit: 62, pixelRatio: 2 },
    });
  });
});

describe("scalesAt and detailedScalesAt", () => {
  it.each(PIXEL_RATIOS)(
    "sweeps consecutive unit steps from 24 CSS px (and 30 CSS px for detailed) up to 128 device px at %f",
    (pixelRatio) => {
      const all = scalesAt(pixelRatio);
      const detailed = detailedScalesAt(pixelRatio);
      const firstAll = Math.ceil(24 * pixelRatio);
      const firstDetailed = Math.ceil(30 * pixelRatio);

      const isConsecutive = (scales: readonly { readonly unit: number }[]) =>
        scales.every(
          (scale, i) =>
            i === 0 || scale.unit === (scales[i - 1]?.unit ?? 0) + 1,
        );

      expect({
        allStart: all[0],
        allEnd: all.at(-1),
        allLength: all.length,
        allConsecutive: isConsecutive(all),
        detailedStart: detailed[0],
        detailedEnd: detailed.at(-1),
        detailedLength: detailed.length,
        detailedConsecutive: isConsecutive(detailed),
        everyDetailed: detailed.every(isDetailed),
        justBelowNotDetailed: isDetailed({
          unit: firstDetailed - 1,
          pixelRatio,
        }),
      }).toEqual({
        allStart: { unit: firstAll, pixelRatio },
        allEnd: { unit: 128, pixelRatio },
        allLength: 128 - firstAll + 1,
        allConsecutive: true,
        detailedStart: { unit: firstDetailed, pixelRatio },
        detailedEnd: { unit: 128, pixelRatio },
        detailedLength: 128 - firstDetailed + 1,
        detailedConsecutive: true,
        everyDetailed: true,
        justBelowNotDetailed: false,
      });
    },
  );
});

describe("areaInBillionths", () => {
  it("rounds every field of an area to a billionth", () => {
    expect(
      areaInBillionths({
        x: 0.1 + 0.2,
        y: -0,
        width: 1.9999999999999991,
        height: 4.1234567894,
      }),
    ).toEqual({ x: 0.3, y: 0, width: 2, height: 4.123456789 });
  });
});

describe("pastOutline", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it.each([
    ["above", { x: 5, y: -2 }, 2],
    ["right", { x: 13, y: 5 }, 3],
    ["below", { x: 5, y: 14 }, 4],
    ["left", { x: -1, y: 5 }, 1],
    ["on an edge", { x: 10, y: 7 }, 0],
    ["inside", { x: 2, y: 4 }, -2],
  ])("measures a point %s relative to a square", (_, point, distance) => {
    expect(pastOutline(point, square)).toBe(distance);
  });

  it("ignores repeated consecutive vertices and measures slanting edges perpendicularly", () => {
    const repeated = [{ x: 0, y: 0 }, ...square];
    const triangle = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];

    expect([
      pastOutline({ x: 13, y: 5 }, repeated),
      billionths(pastOutline({ x: 6, y: 4 }, triangle)),
    ]).toEqual([3, billionths(Math.SQRT2)]);
  });
});

describe("pastRoundRect and reachPastRoundRect", () => {
  const box = { x: 0, y: 0, width: 20, height: 20 };

  it("measures inside, on edge, and outside a rounded corner", () => {
    expect([
      pastRoundRect({ x: 10, y: 10 }, box, 4),
      pastRoundRect({ x: 20, y: 10 }, box, 4),
      billionths(pastRoundRect({ x: 0, y: 0 }, box, 4)),
    ]).toEqual([-10, 0, billionths(4 * Math.SQRT2 - 4)]);
  });

  it("measures maximum reach for every DrawCommand kind", () => {
    const style = { color: 0 };
    const lineStyle = { color: 0, width: 2 };

    expect({
      rect: reachPastRoundRect(
        rect({ x: 4, y: 4, width: 12, height: 12 }, style),
        box,
        4,
      ),
      roundRect: reachPastRoundRect(roundRect(box, 4, style), box, 4),
      circle: reachPastRoundRect(circle({ x: 10, y: 10 }, 11, style), box, 4),
      ring: reachPastRoundRect(ring({ x: 10, y: 10 }, 10, lineStyle), box, 4),
      line: reachPastRoundRect(
        line({ x: 10, y: 10 }, { x: 21, y: 10 }, lineStyle),
        box,
        4,
      ),
      polyline: reachPastRoundRect(
        polyline(
          [
            { x: 5, y: 10 },
            { x: 20, y: 10 },
          ],
          lineStyle,
        ),
        box,
        4,
      ),
      polygon: reachPastRoundRect(
        polygon(
          [
            { x: 5, y: 5 },
            { x: 22, y: 10 },
            { x: 5, y: 15 },
          ],
          style,
        ),
        box,
        4,
      ),
    }).toEqual({
      rect: -4,
      roundRect: 0,
      circle: 1,
      ring: 1,
      line: 2,
      polyline: 1,
      polygon: 2,
    });
  });
});

describe("octagon", () => {
  it("cuts each corner at 45 degrees clockwise from top of left edge, rounded to billionths", () => {
    expect(octagon({ x: 0, y: 0 }, { x: 10, y: 6 }, 2)).toEqual([
      { x: 0, y: 2 },
      { x: 2, y: 0 },
      { x: 8, y: 0 },
      { x: 10, y: 2 },
      { x: 10, y: 4 },
      { x: 8, y: 6 },
      { x: 2, y: 6 },
      { x: 0, y: 4 },
    ]);
    expect(octagon({ x: 0, y: 0 }, { x: 1, y: 1 }, 0.1 + 0.2)[0]).toEqual({
      x: 0,
      y: 0.3,
    });
  });
});
