import { colorNumber, cssHex } from "@fz/phaser/color";
import { KIND_BODY, KIND_SQUARE } from "@fz/phaser/fuzzball";
import {
  type Area,
  type CircleCommand,
  type DrawCommand,
  type Point,
  extentOf,
} from "@fz/phaser/shapes";
import { FUZZBALL } from "@fz/style/fuzzball";
import { SHAPES, SHAPE_IDS, type ShapeId } from "../../rules/clumps/shapes";
import { artPalette } from "../colors/art_palette";
import { eyesDrawing } from "./eyes";
import { FILL } from "./fuzzball_square";
import {
  type ClumpSpan,
  clumpImage,
  clumpPicture,
  clumpSpanOf,
} from "./pictures";
import { SPEC_PALETTE, SPEC_ROLES } from "./testing/art_frames";

/** How far a drawing may stray past its picture and still pass, for a rounding. */
const SLACK = 1e-9;

/** How large each clump's picture is, in squares across and down, as its shape fills them. */
const PICTURE_SQUARES: Readonly<Record<ShapeId, ClumpSpan>> = {
  "stick-3": { across: 3, down: 1 },
  "stick-4": { across: 4, down: 1 },
  elbow: { across: 2, down: 2 },
  square: { across: 2, down: 2 },
  tee: { across: 3, down: 2 },
  "hook-right": { across: 3, down: 2 },
  "hook-left": { across: 3, down: 2 },
  "zigzag-right": { across: 3, down: 2 },
  "zigzag-left": { across: 3, down: 2 },
};

/** The eyes' ink. */
const INK = colorNumber(FUZZBALL.ink);

/** The eyes at rest, as their frame draws them about a body's middle, at a picture's 100 units a square. */
const EYES_AT_REST = eyesDrawing("rest", { unit: 100, pixelRatio: 1 }).filter(
  ({ color }) => color === INK,
);

/** Returns the middle of the area a drawing's shapes cover. */
function middleOf(commands: readonly DrawCommand[]): Point {
  const areas = commands.map(extentOf);
  const left = Math.min(...areas.map(({ x }) => x));
  const right = Math.max(...areas.map(({ x, width }) => x + width));
  const top = Math.min(...areas.map(({ y }) => y));
  const bottom = Math.max(...areas.map(({ y, height }) => y + height));
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
}

/** Returns whether a body's disc is one of a picture's shapes: a disc of a body's size. */
function isBody(command: DrawCommand): command is CircleCommand {
  const radius = (KIND_BODY * FILL * 100) / KIND_SQUARE;
  return command.kind === "circle" && Math.abs(command.radius - radius) < SLACK;
}

/** Returns each fuzzball's disc in a picture, with the shapes in the eyes' ink in its square. */
function fuzzballsOf(commands: readonly DrawCommand[]): readonly {
  readonly disc: CircleCommand;
  readonly eyes: readonly DrawCommand[];
}[] {
  return commands.filter(isBody).map((disc) => {
    const onDisc = ({ x, y, width, height }: Area): boolean =>
      Math.abs(x + width / 2 - disc.x) < 50 &&
      Math.abs(y + height / 2 - disc.y) < 50;
    return {
      disc,
      eyes: commands.filter(
        (command) => command.color === INK && onDisc(extentOf(command)),
      ),
    };
  });
}

describe("clumpSpanOf", () => {
  it.each(SHAPE_IDS)(
    "spans the squares the %s clump fills across and down",
    (shape) => {
      expect(clumpSpanOf(shape)).toEqual(PICTURE_SQUARES[shape]);
    },
  );
});

describe("clumpPicture", () => {
  it.each(SHAPE_IDS)(
    "draws the %s clump as large as the squares its shape fills, 100 units a square",
    (shape) => {
      const { width, height } = clumpPicture(shape, SPEC_PALETTE);
      const { across, down } = PICTURE_SQUARES[shape];

      expect({ width, height }).toEqual({
        width: across * 100,
        height: down * 100,
      });
    },
  );

  it.each(SHAPE_IDS)("draws the %s clump inside its picture", (shape) => {
    const { width, height, commands } = clumpPicture(shape, SPEC_PALETTE);

    expect(
      commands.filter((command) => {
        const area = extentOf(command);
        return (
          area.x < -SLACK ||
          area.y < -SLACK ||
          area.x + area.width > width + SLACK ||
          area.y + area.height > height + SLACK
        );
      }),
    ).toEqual([]);
  });

  it.each(SHAPE_IDS)(
    "draws a body for each of the %s clump's fuzzballs, in its kind's ink, seated in its square",
    (shape) => {
      const { kind, cells } = SHAPES[shape];
      const left = Math.min(...cells.map(({ x }) => x));
      const top = Math.min(...cells.map(({ y }) => y));
      const discs = clumpPicture(shape, SPEC_PALETTE).commands.filter(isBody);

      expect(
        discs.map(({ color, x, y }) => ({
          color,
          column: Math.floor(x / 100) + left,
          row: Math.floor(y / 100) + top,
        })),
      ).toEqual(
        cells.map(({ x, y }) => ({
          color: SPEC_PALETTE.kinds[kind],
          column: x,
          row: y,
        })),
      );
    },
  );

  it.each(SHAPE_IDS)(
    "draws the eyes at rest on each of the %s clump's fuzzballs, at the same place on its body for every kind",
    (shape) => {
      const { cells } = SHAPES[shape];
      const fromBody = middleOf(EYES_AT_REST);

      const placed = fuzzballsOf(clumpPicture(shape, SPEC_PALETTE).commands);

      expect(
        placed.map(({ disc, eyes }) => {
          const middle = middleOf(eyes);
          return {
            shapes: eyes.length,
            x: middle.x - disc.x,
            y: middle.y - disc.y,
          };
        }),
      ).toEqual(
        cells.map(() => ({
          shapes: EYES_AT_REST.length,
          x: expect.closeTo(fromBody.x, 9) as unknown,
          y: expect.closeTo(fromBody.y, 9) as unknown,
        })),
      );
    },
  );
});

describe("clumpImage", () => {
  it.each(["light", "dark"] as const)(
    "writes a clump's picture as an SVG image in a %s palette's ink",
    (mode) => {
      const palette = artPalette(SPEC_ROLES, mode);

      const image = decodeURIComponent(clumpImage("tee", palette));

      expect(image).toMatch(/^data:image\/svg\+xml,<svg/);
      expect(image).toContain(cssHex(palette.kinds.amber));
    },
  );
});
