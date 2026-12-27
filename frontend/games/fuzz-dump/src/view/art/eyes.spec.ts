import { colorNumber } from "@fz/phaser/color";
import { KIND_BODY, KIND_SQUARE } from "@fz/phaser/fuzzball";
import {
  type DrawCommand,
  type LineCommand,
  extentOf,
} from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { FUZZBALL, restingLook } from "@fz/style/fuzzball";
import { seatOf } from "./bodies";
import { eyesDrawing, eyesFrames, eyesOffsetOf } from "./eyes";
import { EYES, eyesFrame } from "./frame_names";
import { FILL } from "./fuzzball_square";
import { SMALLEST_SCALE, SPEC_SCALE } from "./testing/art_frames";

/** The house's eyes' ink and their glints'. */
const INK = colorNumber(FUZZBALL.ink);
const GLINT = colorNumber(FUZZBALL.glint);

/** Returns how far left, right, up and down a drawing reaches. */
function reachOf(commands: readonly DrawCommand[]): {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
} {
  const areas = commands.map(extentOf);
  return {
    left: Math.min(...areas.map(({ x }) => x)),
    right: Math.max(...areas.map(({ x, width }) => x + width)),
    top: Math.min(...areas.map(({ y }) => y)),
    bottom: Math.max(...areas.map(({ y, height }) => y + height)),
  };
}

/** Returns how wide each of a drawing's lines is, straight or not. */
function lineWidthsOf(commands: readonly DrawCommand[]): readonly number[] {
  return commands.flatMap((command) =>
    command.kind === "line" || command.kind === "polyline"
      ? [command.width]
      : [],
  );
}

/** Returns the straight lines among a drawing's commands. */
function linesOf(commands: readonly DrawCommand[]): readonly LineCommand[] {
  return commands.filter(
    (command): command is LineCommand => command.kind === "line",
  );
}

/** Returns whether a line rises toward a middle, its end nearer the middle higher than its other. */
function risesToward(middle: number, { from, to }: LineCommand): boolean {
  const [inner, outer] =
    Math.abs(from.x - middle) < Math.abs(to.x - middle)
      ? [from, to]
      : [to, from];
  return inner.y < outer.y;
}

describe("eyesFrames", () => {
  it("draws each look of the eyes once, the house's faces and worry", () => {
    expect(eyesFrames(SPEC_SCALE).map(({ name }) => name)).toEqual(
      EYES.map(eyesFrame),
    );
  });

  it("draws the eyes in the house's ink, their glints in its glint", () => {
    const colors = new Set(
      eyesFrames(SPEC_SCALE).flatMap(({ commands }) =>
        commands.map(({ color }) => color),
      ),
    );

    expect([...colors].sort()).toEqual([INK, GLINT].sort());
  });

  it("centers the eyes at rest across the body's middle, the frame's", () => {
    const frame = frameNamed(eyesFrames(SPEC_SCALE), eyesFrame("rest"));
    const { left, right } = reachOf(
      frame.commands.filter(({ color }) => color === INK),
    );

    expect((left + right) / 2).toBeCloseTo(frame.width / 2, 9);
  });

  it.each(["blink", "happy", "sleepy", "worry"] as const)(
    "draws each line of %s's eyes a CSS pixel wide at least at the smallest square",
    (eyes) => {
      const widths = lineWidthsOf(eyesDrawing(eyes, SMALLEST_SCALE));

      expect(Math.min(...widths)).toBeGreaterThanOrEqual(
        SMALLEST_SCALE.pixelRatio,
      );
    },
  );
});

describe("worry", () => {
  const eep = eyesDrawing("eep", SPEC_SCALE);
  const worry = eyesDrawing("worry", SPEC_SCALE);
  const brows = worry.slice(eep.length);

  it("draws eep's eyes, and brows over them", () => {
    expect({
      eyes: worry.slice(0, eep.length),
      brows: brows.length > 0,
    }).toEqual({ eyes: eep, brows: true });
  });

  it("draws its brows above the eyes", () => {
    expect(reachOf(brows).bottom).toBeLessThan(
      reachOf(eep.filter(({ color }) => color === INK)).top,
    );
  });

  it("centers its brows across the body's middle, as its eyes are", () => {
    const { left, right } = reachOf(brows);

    expect((left + right) / 2).toBeCloseTo(0, 9);
  });

  it("slants each brow up to the middle, its inner end higher than its outer", () => {
    const { left, right } = reachOf(eep);
    const middle = (left + right) / 2;

    expect(linesOf(brows).map((line) => risesToward(middle, line))).toEqual([
      true,
      true,
    ]);
  });
});

describe("eyesOffsetOf", () => {
  it.each(["blue", "amber", "violet"] as const)(
    "sits the %s kind's eyes at its body's middle where it looks nowhere",
    (kind) => {
      const seat = seatOf(kind);

      expect(eyesOffsetOf(kind, { x: 0, y: 0 }, "rest")).toEqual({
        x: expect.closeTo((seat.x * FILL) / KIND_SQUARE, 12) as unknown,
        y: expect.closeTo((seat.y * FILL) / KIND_SQUARE, 12) as unknown,
      });
    },
  );

  it("shifts the eyes 0.117 of the body's radius across for a whole look to the right, as the design's looks do", () => {
    const resting = eyesOffsetOf("blue", { x: 0, y: 0 }, "worry");

    const looking = eyesOffsetOf("blue", { x: 1, y: 0 }, "worry");

    expect(looking.x - resting.x).toBeCloseTo(
      (0.117 * KIND_BODY * FILL) / KIND_SQUARE,
      12,
    );
  });

  it("shifts them down as far for a whole look down", () => {
    const resting = eyesOffsetOf("red", { x: 0, y: 0 }, "rest");

    const looking = eyesOffsetOf("red", { x: 0, y: 1 }, "rest");

    expect(looking.y - resting.y).toBeCloseTo(
      (0.117 * KIND_BODY * FILL) / KIND_SQUARE,
      12,
    );
  });

  it("lifts the eyes of a face that looks a way of its own where it looks nowhere, as plead looks up", () => {
    const resting = eyesOffsetOf("blue", { x: 0, y: 0 }, "rest");

    const pleading = eyesOffsetOf("blue", { x: 0, y: 0 }, "plead");

    expect(pleading.y - resting.y).toBeCloseTo(
      (restingLook("plead").y * 0.117 * KIND_BODY * FILL) / KIND_SQUARE,
      12,
    );
  });
});
