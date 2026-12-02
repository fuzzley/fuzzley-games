import { group, path } from "./paths";
import { type Matrix, type Point, circle } from "./shapes";

/** Returns where a matrix takes a point. */
function applied([a, b, c, d, e, f]: Matrix, { x, y }: Point): Point {
  return { x: a * x + c * y + e, y: b * x + d * y + f };
}

/** Returns where a group's transform, as SVG writes it, takes a point, to a millionth. */
function movedBy(transform: string, point: Point): Point {
  const moved = applied(group([], { transform }).transform, point);
  const round = (value: number): number => Math.round(value * 1e6) / 1e6 + 0;
  return { x: round(moved.x), y: round(moved.y) };
}

describe("path", () => {
  it("keeps its d as it is given, filled and stroked, at its alpha", () => {
    const d = "M-27 -41 L-16.8 -19 Z M-27 -24 l5.4 11.6 z";

    const made = path(d, {
      fill: { color: 0xf2cb44, rule: "evenodd" },
      stroke: { color: 0xf2cb44, width: 3, dash: [5, 6] },
      alpha: 0.72,
    });

    expect(made).toEqual({
      kind: "path",
      d,
      fill: { color: 0xf2cb44, rule: "evenodd" },
      stroke: { color: 0xf2cb44, width: 3, dash: [5, 6] },
      alpha: 0.72,
    });
  });

  it("leaves out a fill, a stroke and an alpha it isn't given", () => {
    expect(path("M0 0 L4 4", {})).toEqual({ kind: "path", d: "M0 0 L4 4" });
  });

  it.each([
    [
      "absolute",
      "M1 2 L3 4 H5 V6 C7 8 9 10 11 12 S13 14 15 16 Q17 18 19 20 T21 22 A5 5 0 0 1 23 24 Z",
    ],
    [
      "relative",
      "m1 2 l3 4 h5 v6 c7 8 9 10 11 12 s13 14 15 16 q17 18 19 20 t21 22 a5 5 0 0 1 23 24 z",
    ],
    [
      "with commas, signs, exponents and no spaces",
      "M-2.4,-98.2l.01,0M1e2-1.5E-1L+3.5.5",
    ],
  ])("takes every command of SVG's, %s", (_name, d) => {
    expect(path(d, {}).d).toBe(d);
  });

  it.each([
    ["a command SVG lacks", "M0 0 L4 4 X8 8", "X"],
    ["a quote, which would end the attribute", 'M0 0" onload="x', '"'],
    ["a letter among the numbers", "M0 0 L4 4e", "e"],
  ])("throws at a d that holds %s, naming it", (_name, d, held) => {
    expect(() => path(d, {})).toThrow(
      new RangeError(
        `The path "${d}" holds ${held}, which is no command of SVG's.`,
      ),
    );
  });

  it.each([
    ["no width", 0],
    ["a width below nothing", -2],
  ])("leaves out a stroke of %s, as SVG draws none", (_name, width) => {
    expect("stroke" in path("M0 0 L4 4", { stroke: { color: 1, width } })).toBe(
      false,
    );
  });

  it.each([
    ["no dashes", []],
    ["dashes and gaps of no length", [0, 0]],
  ])("leaves out a dash of %s, as SVG draws that one solid", (_name, dash) => {
    const made = path("M0 0 L4 4", { stroke: { color: 1, width: 2, dash } });

    expect(made.stroke).toEqual({ color: 1, width: 2 });
  });
});

describe("group", () => {
  it("holds its commands, moved by nothing, where it is given no transform", () => {
    const commands = [circle({ x: 1, y: 2 }, 3, { color: 4 })];

    expect(group(commands, {})).toEqual({
      kind: "group",
      commands,
      transform: [1, 0, 0, 1, 0, 0],
    });
  });

  it("keeps its clip and its alpha", () => {
    const clip = {
      d: "M-99.5 0 A99.5 99.5 0 1 0 99.5 0 A99.5 99.5 0 1 0 -99.5 0 Z",
      rule: "evenodd",
    } as const;

    const made = group([], { clip, alpha: 0.5 });

    expect([made.clip, made.alpha]).toEqual([clip, 0.5]);
  });

  it.each<[string, Point]>([
    ["translate(10 -20)", { x: 11, y: -18 }],
    ["translate(10)", { x: 11, y: 2 }],
    ["scale(3)", { x: 3, y: 6 }],
    ["scale(3 -1)", { x: 3, y: -2 }],
    ["rotate(90)", { x: -2, y: 1 }],
    ["rotate(90 1 0)", { x: -1, y: 0 }],
  ])("moves a point as SVG's %s does", (transform, moved) => {
    expect(movedBy(transform, { x: 1, y: 2 })).toEqual(moved);
  });

  it.each([
    ["empty", ""],
    ["blank", " \n "],
  ])(
    "moves nothing by a transform that is %s, as SVG moves nothing",
    (_name, transform) => {
      expect(group([], { transform }).transform).toEqual([1, 0, 0, 1, 0, 0]);
    },
  );

  it("takes a point through each step of its transform from the last to the first, as SVG does", () => {
    const moved = movedBy("translate(0 -6) scale(1.12) translate(0 6)", {
      x: 10,
      y: -6,
    });

    expect(moved).toEqual({ x: 11.2, y: -6 });
  });

  it("reads its steps and their numbers apart by spaces, commas or both", () => {
    const moved = movedBy(" translate(4,5),rotate( 90 , 1,1 )scale(2) ", {
      x: 1,
      y: 0,
    });

    expect(moved).toEqual({ x: 6, y: 7 });
  });

  it.each([
    ["a step SVG has but a group doesn't take", "skewX(10)", "skewX(10)"],
    ["a matrix", "translate(1 2) matrix(1 0 0 1 0 0)", "matrix(1 0 0 1 0 0)"],
    ["a rotation about a point with no y", "rotate(30 4)", "rotate(30 4)"],
    ["a move of no distance", "translate()", "translate()"],
    ["a word among its numbers", "scale(2 x)", "scale(2 x)"],
    ["what no step is", "scale(2) and more", "and more"],
  ])(
    "throws at a transform that holds %s, naming what is left from it",
    (_name, transform, rest) => {
      expect(() => group([], { transform })).toThrow(
        new RangeError(
          `The transform "${transform}" holds ${rest}, which is no translate(), rotate() or scale() of SVG's.`,
        ),
      );
    },
  );

  it("throws at a clip whose d holds a command SVG lacks", () => {
    expect(() => group([], { clip: { d: "M0 0 B4 4" } })).toThrow(
      new RangeError(
        `The path "M0 0 B4 4" holds B, which is no command of SVG's.`,
      ),
    );
  });
});
