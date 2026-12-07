import { type Area, circle, diamond, polygon, ring } from "../shapes";
import { portalMark } from "./portal";

const SQUARE: Area = { x: 0, y: 0, width: 62, height: 62 };
const THOUSAND: Area = { x: 0, y: 0, width: 1000, height: 1000 };
const RATIO = 2;
const PORTAL_INKS = {
  middle: 0x110000,
  ring: 0x220000,
  glyph: 0x330000,
  disc: 0x440000,
};

describe("portalMark", () => {
  const inks = PORTAL_INKS;
  const onRing = {
    x: 31 + Math.SQRT1_2 * 0.36 * 62,
    y: 31 - Math.SQRT1_2 * 0.36 * 62,
  };

  it("draws its dark middle, then three arms, then its ring, then its badge's disc on the ring, up and to the right", () => {
    const portal = portalMark(SQUARE, "dot", inks, RATIO);
    const arms = portal.slice(1, -3);

    expect({
      middle: portal[0],
      arms: new Set(arms.map(({ color }) => color)),
      lines: arms.filter(({ kind }) => kind === "line").length,
      ring: portal.at(-3),
      disc: portal.at(-2),
    }).toEqual({
      middle: circle({ x: 31, y: 31 }, 0.33 * 62, { color: inks.middle }),
      arms: new Set([inks.glyph]),
      lines: 3 * 14,
      ring: ring({ x: 31, y: 31 }, 0.36 * 62, { color: inks.ring, width: 6 }),
      disc: circle(onRing, 0.145 * 62, { color: inks.disc }),
    });
  });

  it("marks the first pair's badge with a dot", () => {
    expect(portalMark(SQUARE, "dot", inks, RATIO).at(-1)).toEqual(
      circle(onRing, 0.084 * 62, { color: inks.glyph }),
    );
  });

  it.each([
    ["0.035 of its square", THOUSAND, 35],
    ["a CSS pixel at the least", { x: 0, y: 0, width: 40, height: 40 }, 2],
  ])(
    "marks the second pair's badge with a hollow diamond, a band %s wide round a hole of the disc's color",
    (_, square, band) => {
      const middle = {
        x: square.width / 2 + Math.SQRT1_2 * 0.36 * square.width,
        y: square.width / 2 - Math.SQRT1_2 * 0.36 * square.width,
      };
      const reach = 0.13 * square.width;

      expect(portalMark(square, "diamond", inks, RATIO).slice(-2)).toEqual([
        polygon(diamond(middle, reach), { color: inks.glyph }),
        polygon(diamond(middle, reach - Math.SQRT2 * band), {
          color: inks.disc,
        }),
      ]);
    },
  );
});
