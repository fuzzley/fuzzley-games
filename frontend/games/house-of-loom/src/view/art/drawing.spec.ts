import { recordOf } from "@fz/core/records";
import { type PaintCommand, group, path } from "@fz/phaser/shapes";
import { DYE_IDS } from "../../rules/catalog/dyes";
import { ART_COLORS, type ArtPalette, FELTS } from "./art_palette";
import {
  type ThingDrawing,
  grown,
  isStandIn,
  pictureOf,
  standIn,
} from "./drawing";

/** A dye's colors, each told apart. */
const DYE = { main: 0x3366cc, dark: 0x224488, light: 0x99bbee };

/** A palette of one color but its dyes, which no stand-in reads. */
const PALETTE: ArtPalette = {
  mode: "dark",
  ...recordOf(ART_COLORS, () => 0x101010),
  felt: recordOf(FELTS, () => 0x202020),
  dyes: recordOf(DYE_IDS, () => DYE),
};

/** Returns each path of a drawing's commands, as its outline, its fill's color and its stroke. */
function pathsOf(commands: readonly PaintCommand[]): readonly unknown[] {
  return commands.map((command) =>
    command.kind === "path"
      ? [command.d, command.fill?.color, command.stroke]
      : command.kind,
  );
}

describe("standIn", () => {
  it("draws a square of felt 8 tenths as wide as its view, in its dye, stitched round and across in its shade", () => {
    const drawing = standIn([10, -20, 50]);

    const stitch = { color: DYE.dark, width: 2, dash: [40 / 7, 4] };

    expect(pathsOf(drawing.draw(DYE, PALETTE))).toEqual([
      ["M-30 -60H50V20H-30Z", DYE.main, stitch],
      ["M-20 -50L40 10M40 -50L-20 10", undefined, stitch],
    ]);
  });

  it("keeps the view it stands in", () => {
    expect(standIn([0, -115.6, 93.6]).view).toEqual([0, -115.6, 93.6]);
  });
});

describe("isStandIn", () => {
  it("knows a stand-in", () => {
    expect(isStandIn(standIn([0, 0, 20]))).toBe(true);
  });

  it("knows a drawing made otherwise, though it draws the same", () => {
    const made = standIn([0, 0, 20]);

    expect(isStandIn({ view: made.view, draw: made.draw })).toBe(false);
  });
});

describe("pictureOf", () => {
  it("shows the box a view gives, the view's middle at the picture's", () => {
    const commands = [group([], { transform: "scale(2)" })];

    const picture = pictureOf([10, -20, 50], commands);

    expect(picture).toEqual({
      width: 100,
      height: 100,
      commands: [group(commands, { transform: "translate(40 70)" })],
    });
  });
});

/** A shape of a drawing's, a dot at its view's middle. */
const DOT = [
  path("M10 -20 l0.01 0", { stroke: { color: 0x101010, width: 4 } }),
];

/** A drawing of a dot, in a view off the point it grows about. */
const DRAWING: ThingDrawing = { view: [10, -20, 50], draw: () => DOT };

/** Returns what is laid down for commands grown 1.2 times about (0, -70): the matrix of the design's `translate(0 -70) scale(1.2) translate(0 70)`. */
function grownAbout(commands: readonly PaintCommand[]): unknown {
  return {
    kind: "group",
    commands,
    transform: [1.2, 0, 0, 1.2, 0, expect.closeTo(14)],
  };
}

describe("grown", () => {
  it("grows a drawing's view about the point, its middle and its half-width", () => {
    const { view } = grown(DRAWING, 1.2, 0, -70);

    expect(view).toEqual([
      expect.closeTo(12),
      expect.closeTo(-10),
      expect.closeTo(60),
    ]);
  });

  it("draws its shapes grown about the point", () => {
    const drawn = grown(DRAWING, 1.2, 0, -70).draw(DYE, PALETTE);

    expect(drawn).toEqual([grownAbout(DOT)]);
  });

  it("grows what shows behind the fuzzball with it", () => {
    const caped: ThingDrawing = { ...DRAWING, behind: () => DOT };

    const behind = grown(caped, 1.2, 0, -70).behind?.(DYE, PALETTE);

    expect(behind).toEqual([grownAbout(DOT)]);
  });

  it("grows nothing behind a drawing that has none", () => {
    expect(grown(DRAWING, 1.2, 0, -70)).not.toHaveProperty("behind");
  });

  it("keeps what else the drawing says, as a hat the fur it presses", () => {
    const hat = { ...DRAWING, press: [-42, 42, 0.3] as const };

    expect(grown(hat, 1.2, 0, -70).press).toEqual([-42, 42, 0.3]);
  });
});
