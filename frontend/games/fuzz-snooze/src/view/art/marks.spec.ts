import { type DrawCommand, shifted } from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { MARKS, type Mark, RING_RADII } from "./frame_names";
import { markFrames } from "./marks";
import {
  SMALLEST_SCALE,
  SPEC_PALETTE,
  SPEC_SCALE,
  colorsOf,
  reachOf,
} from "./testing/art_frames";

/** The marks as the specs draw them. */
const FRAMES_DRAWN = markFrames(SPEC_PALETTE, SPEC_SCALE);

/** Returns a mark's drawing about the middle of its frame, at the specs' scale. */
function aboutMiddle(mark: Mark): readonly DrawCommand[] {
  const { width, height, commands } = frameNamed(FRAMES_DRAWN, mark);
  return commands.map((command) =>
    shifted(command, { x: -width / 2, y: -height / 2 }),
  );
}

/** Returns the widths of a drawing's lines and rings. */
function lineWidthsOf(commands: readonly DrawCommand[]): readonly number[] {
  return commands.flatMap((command) =>
    command.kind === "line" || command.kind === "ring" ? [command.width] : [],
  );
}

/** Returns a yawn's drawing as its rim, below it, and the yawn itself, over it. */
function yawnParts(commands: readonly DrawCommand[]): {
  readonly rim: readonly DrawCommand[];
  readonly yawn: readonly DrawCommand[];
} {
  const half = commands.length / 2;
  return { rim: commands.slice(0, half), yawn: commands.slice(half) };
}

/** Returns a line, a ring or a dot in another color, wider by so much on every side. */
function widened(command: DrawCommand, by: number, color: number): DrawCommand {
  switch (command.kind) {
    case "circle":
      return { ...command, color, radius: command.radius + by };
    case "line":
    case "ring":
      return { ...command, color, width: command.width + 2 * by };
    default:
      throw new Error(`A yawn draws a ${command.kind}`);
  }
}

describe("markFrames", () => {
  it("draws each mark the atlas names, once, in its order", () => {
    expect(FRAMES_DRAWN.map(({ name }) => name)).toEqual(MARKS);
  });

  it.each<[mark: Mark, color: "static" | "yawn"]>([
    ["spark", "static"],
    ["ring", "static"],
    ["pop", "yawn"],
  ])("draws the %s in the %s's color alone", (mark, color) => {
    expect(colorsOf(frameNamed(FRAMES_DRAWN, mark).commands)).toEqual(
      new Set([SPEC_PALETTE[color]]),
    );
  });

  it.each(MARKS)(
    "draws each line of the %s a CSS pixel wide at least, as small as the game is drawn",
    (mark) => {
      const { commands } = frameNamed(
        markFrames(SPEC_PALETTE, SMALLEST_SCALE),
        mark,
      );

      expect(Math.min(...lineWidthsOf(commands))).toBeGreaterThanOrEqual(
        SMALLEST_SCALE.pixelRatio,
      );
    },
  );

  it("draws a spark about 0.6 widths tall and over twice as tall as it is wide, about its middle", () => {
    const { left, right, up, down } = reachOf(aboutMiddle("spark"));

    expect((up + down) / SPEC_SCALE.unit).toBeCloseTo(0.6, 1);
    expect(up + down).toBeGreaterThan(2 * (left + right));
    expect(Math.max(Math.abs(up - down), Math.abs(left - right))).toBeLessThan(
      0.03 * SPEC_SCALE.unit,
    );
  });

  it("draws a yawn's ring about its middle, about half a width across, and its breath over the ring", () => {
    const drawn = aboutMiddle("yawn").filter(
      ({ color }) => color === SPEC_PALETTE.yawn,
    );
    const ring = reachOf(drawn.slice(0, 1));
    const breath = reachOf(drawn.slice(1));

    expect(drawn[0]).toMatchObject({ kind: "ring", x: 0, y: 0 });
    expect((ring.left + ring.right) / SPEC_SCALE.unit).toBeCloseTo(0.5, 1);
    expect(-breath.down).toBeGreaterThan(ring.up);
  });

  it.each([
    { scale: SPEC_SCALE, rimWidth: 4 },
    // 0.04 of a width would be under a CSS pixel here.
    { scale: SMALLEST_SCALE, rimWidth: 1 },
  ])(
    "draws a yawn over a rim of the sky's color, $rimWidth device pixels wide on every side of it at $scale.unit a width",
    ({ scale, rimWidth }) => {
      const { commands } = frameNamed(markFrames(SPEC_PALETTE, scale), "yawn");
      const { rim, yawn } = yawnParts(commands);

      expect(rim).toEqual(
        yawn.map((command) => widened(command, rimWidth, SPEC_PALETTE.ground)),
      );
      expect(colorsOf(yawn)).toEqual(new Set([SPEC_PALETTE.yawn]));
    },
  );

  it("draws the ring as large as its radius says", () => {
    expect(aboutMiddle("ring")).toMatchObject([
      { kind: "ring", x: 0, y: 0, radius: RING_RADII.ring * SPEC_SCALE.unit },
    ]);
  });

  it("breaks a popped yawn's ring in 4, every piece as far out as its radius says", () => {
    const radius = RING_RADII.pop * SPEC_SCALE.unit;
    const drawn = aboutMiddle("pop");
    const dots = drawn.filter((command) => command.kind === "circle");
    const lines = drawn.filter((command) => command.kind === "line");
    const angles = dots
      .map(({ x, y }) => Math.atan2(y, x))
      .sort((one, other) => one - other);
    const gaps = angles.filter(
      (angle, i) =>
        (angles[i + 1] ?? (angles[0] ?? 0) + 2 * Math.PI) - angle > 0.5,
    );

    expect({
      gaps: gaps.length,
      radii: dots.map(({ x, y }) => Math.hypot(x, y)),
    }).toEqual({
      gaps: 4,
      radii: dots.map(() => expect.closeTo(radius, 9) as unknown),
    });
    // Every piece is joined up along the ring, and no line crosses a gap.
    expect(lines).toHaveLength(dots.length - gaps.length);
    expect(
      lines.filter(
        ({ from, to }) =>
          Math.hypot(to.x - from.x, to.y - from.y) > 0.3 * radius,
      ),
    ).toEqual([]);
  });
});
