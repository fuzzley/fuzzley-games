import type {
  ArtFrame,
  CircleCommand,
  DrawCommand,
  PolygonCommand,
  RectCommand,
} from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { COLUMNS } from "../../rules/tray/tray";
import type { ArtPalette } from "../colors/art_palette";
import { TRAY_PARTS, type TrayPart } from "./frame_names";
import { SMALLEST_SCALE, SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";
import { laneFrame, trayFrames, trayLookOf } from "./tray";

/** A scale at which the knob comes out an odd count of device pixels across, 9. */
const ODD_KNOB_SCALE = { unit: 30, pixelRatio: 2 } as const;

/** The tray's parts in the specs' palette, at their scale. */
const PARTS = trayFrames(SPEC_PALETTE, SPEC_SCALE);

/** The color each part of the tray is drawn in, by its role in the art's palette. */
const PART_COLORS: Readonly<
  Record<
    TrayPart,
    keyof Pick<ArtPalette, "lane" | "laneLit" | "edge" | "static">
  >
> = {
  lane: "lane",
  "lane-lit": "laneLit",
  rail: "edge",
  "rail-fill": "static",
  "rail-fill-end": "static",
  "rail-knob": "edge",
  "rail-knob-full": "static",
  floor: "edge",
  rim: "edge",
};

/** Returns a part of the tray at the specs' scale. */
function partNamed(part: TrayPart): ArtFrame {
  return frameNamed(PARTS, part);
}

/** Returns whether a shape is a rectangle. */
function isRect(command: DrawCommand): command is RectCommand {
  return command.kind === "rect";
}

/** Returns whether a shape is a disc. */
function isCircle(command: DrawCommand): command is CircleCommand {
  return command.kind === "circle";
}

/** Returns whether a shape is a polygon. */
function isPolygon(command: DrawCommand): command is PolygonCommand {
  return command.kind === "polygon";
}

describe("trayLookOf", () => {
  it("sizes the tray's parts as the design does at a large square, an empty rail thinner than its static", () => {
    expect(trayLookOf(SPEC_SCALE)).toEqual({
      rail: 10,
      fill: 16,
      fillTop: 8,
      knob: 30,
      rise: 110,
      rim: 4,
    });
  });

  it("keeps each part a CSS pixel at least at the smallest square, the static standing out past its rail each side", () => {
    expect(trayLookOf(SMALLEST_SCALE)).toEqual({
      rail: 3,
      fill: 7,
      fillTop: 4,
      knob: 8,
      rise: 29,
      rim: 2,
    });
  });
});

describe("trayFrames", () => {
  it("draws each part of the tray once", () => {
    expect(PARTS.map(({ name }) => name)).toEqual([...TRAY_PARTS]);
  });

  it.each(TRAY_PARTS)("draws the %s in its color alone", (part) => {
    const colors = new Set(partNamed(part).commands.map(({ color }) => color));

    expect([...colors]).toEqual([SPEC_PALETTE[PART_COLORS[part]]]);
  });

  it.each(["lane", "lane-lit"] as const)(
    "draws the %s a square, for the scene to lay down a column",
    (part) => {
      const { width, height } = partNamed(part);

      expect({ width, height }).toEqual({
        width: SPEC_SCALE.unit,
        height: SPEC_SCALE.unit,
      });
    },
  );

  it.each([
    ["rail", "rail"],
    ["rail-fill", "fill"],
  ] as const)(
    "draws the %s a square long, as wide as the look has it",
    (part, size) => {
      const { width, height } = partNamed(part);

      expect({ width, height }).toEqual({
        width: trayLookOf(SPEC_SCALE)[size],
        height: SPEC_SCALE.unit,
      });
    },
  );

  it("rounds the static's top, a half disc as wide and as high as the look has it, flat at its foot", () => {
    const frame = partNamed("rail-fill-end");
    const points = frame.commands
      .filter(isPolygon)
      .flatMap((top) => top.points);
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);

    expect({
      width: frame.width,
      height: frame.height,
      left: Math.min(...xs),
      right: Math.max(...xs),
      foot: Math.max(...ys),
      top: Math.min(...ys),
    }).toEqual({
      width: trayLookOf(SPEC_SCALE).fill,
      height: trayLookOf(SPEC_SCALE).fillTop,
      left: 0,
      right: expect.closeTo(frame.width, 9) as unknown,
      foot: frame.height,
      top: expect.closeTo(frame.height - frame.width / 2, 9) as unknown,
    });
  });

  it.each([SPEC_SCALE, ODD_KNOB_SCALE])(
    "draws each knob a disc as wide as the look has it, at a square of $unit device pixels",
    (scale) => {
      const parts = trayFrames(SPEC_PALETTE, scale);
      const { knob } = trayLookOf(scale);

      expect(
        (["rail-knob", "rail-knob-full"] as const).map((part) => {
          const { width, height, commands } = frameNamed(parts, part);
          return { width, height, discs: commands.filter(isCircle).length };
        }),
      ).toEqual([
        { width: knob, height: knob, discs: 1 },
        { width: knob, height: knob, discs: 1 },
      ]);
    },
  );

  it("draws the floor under the tray and both rails' room, as thick as an empty rail", () => {
    const { width, height } = partNamed("floor");
    const { rail, fill } = trayLookOf(SPEC_SCALE);

    expect({ width, height }).toEqual({
      width: COLUMNS * SPEC_SCALE.unit + 2 * fill,
      height: rail,
    });
  });

  it("dashes the rim across the tray, a dash 0.12 of a square long every 0.32 from its left", () => {
    const frame = partNamed("rim");

    expect({
      width: frame.width,
      dashes: frame.commands.filter(isRect).map(({ x, width }) => [x, width]),
    }).toEqual({
      width: COLUMNS * SPEC_SCALE.unit,
      dashes: Array.from({ length: 25 }, (_, i) => [i * 32, 12]),
    });
  });
});

describe("laneFrame", () => {
  it("shows a lane in every other column, from the second, and the board between", () => {
    expect(
      Array.from({ length: COLUMNS }, (_, column) => laneFrame(column, false)),
    ).toEqual([null, "lane", null, "lane", null, "lane", null, "lane"]);
  });

  it("lights every column under the clump", () => {
    expect(
      Array.from({ length: COLUMNS }, (_, column) => laneFrame(column, true)),
    ).toEqual(Array.from({ length: COLUMNS }, () => "lane-lit"));
  });
});
