import {
  type EyeStroke,
  FUZZBALL,
  type FuzzballFace,
  eyesOf,
  restingLook,
} from "@fz/style/fuzzball";
import {
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  type Point,
  extentOf,
  pointAt,
} from "../shapes";
import { pointInBillionths } from "../testing/pure";
import { KIND_BODY, KIND_SQUARE } from "./kind_art";
import {
  type KindEyesRange,
  type KindEyesStyle,
  kindEyes,
  kindEyesShift,
  kindGrid,
  kindMarks,
} from "./kind_eyes";

/** What the specs' eyes are drawn in, a line no wider than it comes out at least. */
const STYLE: KindEyesStyle = { color: 0x111111, glint: 0xeeeeee, leastLine: 0 };

/** The scale the specs' eyes are drawn at. */
const SCALE: ArtScale = { unit: 80, pixelRatio: 2 };

/** How much of a game's square the specs' kinds' fills. */
const FILL = 0.5;

/** A unit of the house's grid in the specs' squares. */
const GRID = kindGrid(FILL);

/** How far a whole look shifts the specs' eyes, on the house's grid. */
const RANGE: KindEyesRange = { across: 2, down: 1 };

/** Returns a point of a drawing on the house's grid, from a body's middle, to a billionth. */
function onGrid({ x, y }: Point): Point {
  const by = GRID * SCALE.unit;
  return pointInBillionths({ x: x / by, y: y / by });
}

/** Returns the middle of each of a drawing's shapes in a color, on the house's grid from a body's middle, to a billionth. */
function middlesIn(
  commands: readonly DrawCommand[],
  color: number,
): readonly Point[] {
  return commands
    .filter((command) => command.color === color)
    .map((command) => onGrid(pointAt(extentOf(command), 0.5, 0.5)));
}

/** Returns how far the specs' eyes shift for a look in a face, on the house's grid, to a billionth. */
function shiftFor(look: Point, face: FuzzballFace): Point {
  const { x, y } = kindEyesShift(look, face, RANGE, FILL);
  return pointInBillionths({ x: x / GRID, y: y / GRID });
}

describe("kindGrid", () => {
  it.each([1, 0.985, 0.5])(
    "draws the house fuzzball's body as large as a kind's where its square fills %f of a game's",
    (fill) => {
      expect(kindGrid(fill) * FUZZBALL.body.r).toBeCloseTo(
        (KIND_BODY / KIND_SQUARE) * fill,
        12,
      );
    },
  );
});

describe("kindEyes", () => {
  it("draws the house's eyes as far apart as its mark has them, centered across a body's middle, glints and all", () => {
    const eyes = kindEyes("rest", STYLE, SCALE, FILL);

    expect({
      eyes: middlesIn(eyes, STYLE.color),
      glints: middlesIn(eyes, 0xeeeeee),
    }).toEqual({
      eyes: [
        { x: -3.6, y: -0.2 },
        { x: 3.6, y: -0.2 },
      ],
      glints: [
        { x: -2.8, y: -1.4 },
        { x: 4.4, y: -1.4 },
      ],
    });
  });

  it("draws the eyes looking straight out in a face that looks a way of its own, as plead looks up", () => {
    const [plead] = middlesIn(
      kindEyes("plead", STYLE, SCALE, FILL),
      STYLE.color,
    );

    expect(plead).toEqual({ x: -3.6, y: -0.5 });
  });

  it("draws a face's lines as wide as the least it is handed, where they would come out narrower", () => {
    const eyes = kindEyes("blink", { ...STYLE, leastLine: 9 }, SCALE, FILL);

    const widths = eyes.flatMap((command) =>
      command.kind === "line" ? [command.width] : [],
    );

    expect(new Set(widths)).toEqual(new Set([9]));
  });
});

describe("kindMarks", () => {
  /** Returns a line across the house's grid, so high, from one place across to another. */
  function lineAcross(from: number, to: number, y: number): EyeStroke {
    const points = [
      { x: from, y },
      { x: to, y },
    ];
    return { kind: "stroke", tone: "eye", points, width: 1 };
  }

  it("moves what a game draws about the house's eyes as they are moved, so what lies between them lies across a body's middle", () => {
    const [line] = kindMarks([lineAcross(-1, 3, -5)], STYLE, SCALE, FILL);

    expect(line?.kind === "line" && [line.from, line.to].map(onGrid)).toEqual([
      { x: -2, y: -5 },
      { x: 2, y: -5 },
    ]);
  });

  it("draws a face of an eye from each of two of the house's where each has it, one shut and one half open", () => {
    const shut = kindEyes("blink", STYLE, SCALE, FILL);
    const drooping = kindEyes("sleepy", STYLE, SCALE, FILL);

    const drawn = kindMarks(
      [
        ...eyesOf({ face: "blink", look: ORIGIN }).slice(0, 1),
        ...eyesOf({ face: "sleepy", look: ORIGIN }).slice(2),
      ],
      STYLE,
      SCALE,
      FILL,
    );

    expect(drawn).toEqual([
      ...shut.slice(0, shut.length / 2),
      ...drooping.slice(drooping.length / 2),
    ]);
  });

  it("draws a line of a game's own no narrower than the least it is handed", () => {
    const style = { ...STYLE, leastLine: 9 };

    const [line] = kindMarks([lineAcross(0, 2, 0)], style, SCALE, FILL);

    expect(line).toMatchObject({ kind: "line", width: 9 });
  });
});

describe("kindEyesShift", () => {
  it.each([
    ["a whole look right", { x: 1, y: 0 }, { x: 2, y: 0 }],
    ["a whole look up", { x: 0, y: -1 }, { x: 0, y: -1 }],
    ["half a look left", { x: -0.5, y: 0 }, { x: -1, y: 0 }],
    ["a look longer than a whole one", { x: 3, y: 0 }, { x: 2, y: 0 }],
  ])(
    "shifts the eyes by the range it is handed for %s, whatever way their face looks",
    (_, look, shift) => {
      expect(shiftFor(look, "plead")).toEqual(shift);
    },
  );

  it("shifts them as their face's own look has them where a kind looks nowhere", () => {
    const nowhere = { x: 0, y: 0 };

    expect({
      rest: shiftFor(nowhere, "rest"),
      plead: shiftFor(nowhere, "plead"),
    }).toEqual({
      rest: { x: 0, y: 0 },
      plead: { x: 0, y: restingLook("plead").y },
    });
  });
});
