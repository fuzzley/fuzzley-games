import { colorNumber } from "@fz/phaser/color";
import { kindEyes } from "@fz/phaser/fuzzball";
import type { DrawCommand } from "@fz/phaser/shapes";
import { FUZZBALL } from "@fz/style/fuzzball";
import { eyesDrawing, eyesFrames } from "./eyes";
import { FILL } from "./fill";
import { EYES, type EyesFrame } from "./frame_names";
import {
  SMALLEST_SCALE,
  SPEC_SCALE,
  colorsOf,
  reachOf,
} from "./testing/art_frames";

/** The house's eyes' ink and their glints'. */
const INK = colorNumber(FUZZBALL.ink);
const GLINT = colorNumber(FUZZBALL.glint);

/** Returns the half of a drawing that lies left of the body's middle, or right of it. */
function sideOf(
  commands: readonly DrawCommand[],
  side: "left" | "right",
): readonly DrawCommand[] {
  return commands.filter((command) => {
    const { left, right } = reachOf([command]);
    return side === "left" ? left > right : right > left;
  });
}

/** Returns how wide each of a drawing's lines is. */
function lineWidthsOf(commands: readonly DrawCommand[]): readonly number[] {
  return commands.flatMap((command) =>
    command.kind === "line" ? [command.width] : [],
  );
}

describe("eyesFrames", () => {
  it("draws every look of the eyes the atlas names, each once, in its order", () => {
    expect(eyesFrames(SPEC_SCALE).map(({ name }) => name)).toEqual(
      EYES.map((eyes): EyesFrame => `eyes-${eyes}`),
    );
  });

  it("draws the eyes in the house's ink, their glints in its glint", () => {
    const colors = colorsOf(
      eyesFrames(SPEC_SCALE).flatMap(({ commands }) => commands),
    );

    expect(colors).toEqual(new Set([INK, GLINT]));
  });
});

describe("eyesDrawing", () => {
  it("centers the open eyes across the body's middle", () => {
    const { left, right } = reachOf(
      eyesDrawing("rest", SPEC_SCALE).filter(({ color }) => color === INK),
    );

    expect(left).toBeCloseTo(right, 9);
  });

  it("peeks with the left eye shut as in sleep, and the right one half open under its lid", () => {
    const asleep = eyesDrawing("blink", SPEC_SCALE);
    const sleepy = kindEyes(
      "sleepy",
      { color: INK, glint: GLINT, leastLine: SPEC_SCALE.pixelRatio },
      SPEC_SCALE,
      FILL,
    );

    const peeking = eyesDrawing("peek", SPEC_SCALE);

    expect({
      left: sideOf(peeking, "left"),
      right: sideOf(peeking, "right"),
    }).toEqual({
      left: sideOf(asleep, "left"),
      right: sideOf(sleepy, "right"),
    });
  });

  it.each(["blink", "squeeze", "happy", "peek"] as const)(
    "draws each line of the %s eyes a CSS pixel wide at least, as small as the game is drawn",
    (eyes) => {
      const widths = lineWidthsOf(eyesDrawing(eyes, SMALLEST_SCALE));

      expect(Math.min(...widths)).toBeGreaterThanOrEqual(
        SMALLEST_SCALE.pixelRatio,
      );
    },
  );
});
