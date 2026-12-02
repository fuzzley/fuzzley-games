import { circle, group, path, rect, wash } from "@fz/phaser/shapes";
import { ovalPath } from "../view/art/kit";
import { paintedArea } from "./painted_area";

/** A color, which no area depends on. */
const INK = { color: 0x334455 };

/** Returns a filled path of a `d`. */
function filled(d: string): ReturnType<typeof path> {
  return path(d, { fill: INK });
}

/** Returns an area rounded to a thousandth of a unit, as an arc's sums leave it. */
function rounded(
  area: ReturnType<typeof paintedArea>,
): ReturnType<typeof paintedArea> {
  if (area === null) return null;
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  return {
    x: round(area.x),
    y: round(area.y),
    width: round(area.width),
    height: round(area.height),
  };
}

describe("paintedArea", () => {
  it("is none for a drawing that paints nothing", () => {
    expect(paintedArea([])).toBeNull();
  });

  it("is a shape's own for a shape of a frame's", () => {
    expect(
      paintedArea([rect({ x: 2, y: 3, width: 10, height: 4 }, INK)]),
    ).toEqual({ x: 2, y: 3, width: 10, height: 4 });
  });

  it("reaches round every shape", () => {
    expect(
      paintedArea([
        rect({ x: 2, y: 3, width: 10, height: 4 }, INK),
        circle({ x: 0, y: 0 }, 2, INK),
      ]),
    ).toEqual({ x: -2, y: -2, width: 14, height: 9 });
  });

  it("reaches a wash's widest radius every way, however it is turned", () => {
    expect(
      paintedArea([
        wash(
          { x: 10, y: 0, radiusX: 4, radiusY: 2, turn: 30 },
          { stops: [{ at: 0, color: 0, alpha: 1 }] },
        ),
      ]),
    ).toEqual({ x: 6, y: -4, width: 8, height: 8 });
  });

  describe("a path", () => {
    it("paints nothing where it has no outline", () => {
      expect(paintedArea([filled("")])).toBeNull();
    });

    it("reaches the points its outline is drawn through", () => {
      expect(paintedArea([filled("M0 0 L10 20 L-5 4 Z")])).toEqual({
        x: -5,
        y: 0,
        width: 15,
        height: 20,
      });
    });

    it("reaches half its stroke's width past them", () => {
      expect(
        paintedArea([path("M0 0 L10 20", { stroke: { ...INK, width: 4 } })]),
      ).toEqual({ x: -2, y: -2, width: 14, height: 24 });
    });

    it("draws lines through further pairs after a move", () => {
      expect(paintedArea([filled("M0 0 10 10 20 -5")])).toEqual({
        x: 0,
        y: -5,
        width: 20,
        height: 15,
      });
    });

    it("follows its relative commands from where the path stands", () => {
      expect(
        paintedArea([filled("m10 10 h5 v5 l-10 0 2 2 z m1 1 h1")]),
      ).toEqual({ x: 5, y: 10, width: 10, height: 7 });
    });

    it("follows its level and upright lines", () => {
      expect(paintedArea([filled("M1 1 H-4 V9")])).toEqual({
        x: -4,
        y: 1,
        width: 5,
        height: 8,
      });
    });

    it("reaches every control point of its curves", () => {
      expect(
        paintedArea([
          filled("M0 0 C0 -10 10 -10 10 0 S20 10 20 0 Q25 -20 30 0 T40 0"),
        ]),
      ).toEqual({ x: 0, y: -20, width: 40, height: 40 });
    });

    it("reaches a smooth curve's control point, reflected from the curve's before", () => {
      expect(paintedArea([filled("M0 0 C0 0 5 -10 10 0 S20 0 20 0")])).toEqual({
        x: 0,
        y: -10,
        width: 20,
        height: 20,
      });
    });

    it("reaches a smooth quadratic's control point, reflected from the one's before", () => {
      expect(paintedArea([filled("M0 0 Q5 -10 10 0 T20 0 t10 0")])).toEqual({
        x: 0,
        y: -10,
        width: 30,
        height: 20,
      });
    });

    it("takes a smooth curve's first control point at its start after no curve", () => {
      expect(paintedArea([filled("M0 0 L10 0 S20 0 20 0 T30 0")])).toEqual({
        x: 0,
        y: 0,
        width: 30,
        height: 0,
      });
    });

    it("reaches the control points of its relative curves from where each starts", () => {
      expect(
        paintedArea([filled("M10 0 c0 -10 10 -10 10 0 q5 8 10 0")]),
      ).toEqual({ x: 10, y: -10, width: 20, height: 18 });
    });

    it("starts again from where its outline began once it closes", () => {
      expect(paintedArea([filled("M5 5 L10 5 Z l-10 -10")])).toEqual({
        x: -5,
        y: -5,
        width: 15,
        height: 10,
      });
    });

    it("leaves out a number no command takes", () => {
      expect(paintedArea([filled("M0 0 L4 4 Z 90 90")])).toEqual({
        x: 0,
        y: 0,
        width: 4,
        height: 4,
      });
    });

    it("stops where its last command is cut short", () => {
      expect(paintedArea([filled("M0 0 L4 4 L9")])).toEqual({
        x: 0,
        y: 0,
        width: 4,
        height: 4,
      });
    });
  });

  describe("an arc", () => {
    it("reaches the whole oval it lies on", () => {
      expect(rounded(paintedArea([filled(ovalPath(10, 20, 8, 5))]))).toEqual({
        x: 2,
        y: 15,
        width: 16,
        height: 10,
      });
    });

    it("reaches an oval turned upright", () => {
      expect(
        rounded(
          paintedArea([filled("M0 -10 A10 5 90 1 0 0 10 A10 5 90 1 0 0 -10")]),
        ),
      ).toEqual({ x: -5, y: -10, width: 10, height: 20 });
    });

    it("reaches the circle it grows to where its radii can't reach its ends", () => {
      expect(rounded(paintedArea([filled("M0 0 A1 1 0 0 1 10 0")]))).toEqual({
        x: 0,
        y: -5,
        width: 10,
        height: 10,
      });
    });

    it("reaches a relative arc's oval from where it starts", () => {
      expect(rounded(paintedArea([filled("M10 0 a5 5 0 1 0 10 0")]))).toEqual({
        x: 10,
        y: -5,
        width: 10,
        height: 10,
      });
    });

    it.each([
      ["below its ends, for its short arc clockwise", 1, -1.34],
      ["above its ends, for its short arc anticlockwise", 0, -18.66],
    ])("reaches the circle %s", (_, sweep, top) => {
      expect(
        paintedArea([filled(`M0 0 A10 10 0 0 ${String(sweep)} 10 0`)])?.y,
      ).toBeCloseTo(top, 2);
    });

    it("reaches half its stroke's width past its oval", () => {
      expect(
        rounded(
          paintedArea([
            path(ovalPath(0, 0, 8, 5), { stroke: { ...INK, width: 2 } }),
          ]),
        ),
      ).toEqual({ x: -9, y: -6, width: 18, height: 12 });
    });

    it("reaches no further than its ends where it ends where it starts", () => {
      expect(paintedArea([filled("M5 5 A3 3 0 0 1 5 5")])).toEqual({
        x: 5,
        y: 5,
        width: 0,
        height: 0,
      });
    });

    it("is a line where it has no radius", () => {
      expect(paintedArea([filled("M0 0 A0 5 0 0 1 10 2")])).toEqual({
        x: 0,
        y: 0,
        width: 10,
        height: 2,
      });
    });
  });

  describe("a group", () => {
    it("reaches its commands moved, turned and scaled by its transform", () => {
      expect(
        rounded(
          paintedArea([
            group([rect({ x: 0, y: 0, width: 10, height: 4 }, INK)], {
              transform: "translate(5 5) rotate(90) scale(2)",
            }),
          ]),
        ),
      ).toEqual({ x: -3, y: 5, width: 8, height: 20 });
    });

    it("reaches no further than its clip", () => {
      expect(
        paintedArea([
          group([circle({ x: 0, y: 0 }, 50, INK)], {
            clip: { d: "M0 0 H10 V10 H0 Z" },
          }),
        ]),
      ).toEqual({ x: 0, y: 0, width: 10, height: 10 });
    });

    it("reaches no further than what it paints, inside a wider clip", () => {
      expect(
        paintedArea([
          group([circle({ x: 0, y: 0 }, 2, INK)], {
            clip: { d: "M-50 -50 H50 V50 H-50 Z" },
          }),
        ]),
      ).toEqual({ x: -2, y: -2, width: 4, height: 4 });
    });

    it("paints nothing where its clip misses what it paints", () => {
      expect(
        paintedArea([
          group([circle({ x: 0, y: 0 }, 2, INK)], {
            clip: { d: "M10 10 H20 V20 H10 Z" },
          }),
        ]),
      ).toBeNull();
    });

    it("moves a clip with its transform, inside a group moved by another", () => {
      expect(
        paintedArea([
          group(
            [
              group([circle({ x: 0, y: 0 }, 50, INK)], {
                transform: "scale(2)",
                clip: { d: "M0 0 H10 V10 H0 Z" },
              }),
            ],
            { transform: "translate(100 0)" },
          ),
        ]),
      ).toEqual({ x: 100, y: 0, width: 20, height: 20 });
    });
  });
});
