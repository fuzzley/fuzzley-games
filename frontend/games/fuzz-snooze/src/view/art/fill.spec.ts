import { shifted } from "@fz/phaser/shapes";
import {
  type Grid,
  coverageOf,
  frameNamed,
  reachOf,
} from "@fz/phaser/testing/pure";
import { SLEEPER_KINDS, type SleeperKind } from "../../rules/flocks/kinds";
import { PINNED_TUNING } from "../../rules/tuning";
import { PINNED_FEEL } from "../feel";
import { bodyDrawing } from "./bodies";
import { markFrames } from "./marks";
import { SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

/** How far apart the lines are along which a sleeper's reach is taken, in widths, and how many lie each way across it, its middle in theirs. */
const STEP = 0.005;
const LINES = 260;

/** Returns how far a line lies from a body's middle, right or down, in widths. */
function placeOf(line: number): number {
  return (line - (LINES - 1) / 2) * STEP;
}

/** The points where the lines across a body and those down it cross. */
const GRID: Grid = {
  from: { x: placeOf(0) * SPEC_SCALE.unit, y: placeOf(0) * SPEC_SCALE.unit },
  step: STEP * SPEC_SCALE.unit,
  across: LINES,
  down: LINES,
};

/** Describes how far a sleeper reaches from its middle, in widths: to its left and its right along each line across it, and up and down along each line down it. */
type Profile = Readonly<
  Record<"left" | "right" | "up" | "down", readonly number[]>
>;

/** Returns how far a kind of sleeper reaches at rest, no way at all along a line that misses it. */
function profileOf(kind: SleeperKind): Profile {
  const covered = coverageOf(
    bodyDrawing(kind, 0, SPEC_PALETTE, SPEC_SCALE),
    GRID,
  );
  const lines = Array.from({ length: LINES }, (_, line) => line);
  const reach = (
    toward: -1 | 1,
    isCovered: (line: number) => boolean,
  ): number =>
    Math.max(
      ...lines
        .filter(isCovered)
        .map((line) => toward * placeOf(line) + STEP / 2),
    );
  const isAt = (column: number, row: number): boolean =>
    covered[row * LINES + column] === 1;
  return {
    left: lines.map((row) => reach(-1, (column) => isAt(column, row))),
    right: lines.map((row) => reach(1, (column) => isAt(column, row))),
    up: lines.map((column) => reach(-1, (row) => isAt(column, row))),
    down: lines.map((column) => reach(1, (row) => isAt(column, row))),
  };
}

/** Returns how far two sleepers a width apart lap into each other, in widths, by how far each reaches toward the other along each line. */
function lapOf(one: readonly number[], other: readonly number[]): number {
  return (
    Math.max(...one.map((reach, line) => reach + (other[line] ?? NaN))) - 1
  );
}

describe("FILL", () => {
  it("draws the sleepers as large as they may be with none at rest more than about 0.04 widths into the next or into the one over it", () => {
    const profiles = SLEEPER_KINDS.map(profileOf);

    const laps = profiles.flatMap((one) =>
      profiles.flatMap((other) => [
        lapOf(one.right, other.left),
        lapOf(one.down, other.up),
      ]),
    );

    expect(Math.max(...laps)).toBeCloseTo(0.04, 2);
  });

  it.each(SLEEPER_KINDS)(
    "draws %s so its fur, as it lies asleep, touches a spark that passes on either side just near enough to wake it, and reaches no further there than a spark wakes it from",
    (kind) => {
      const { wakeReach } = PINNED_TUNING;
      const { asleepWide, sparkScale } = PINNED_FEEL;
      const body = reachOf(bodyDrawing(kind, 0, SPEC_PALETTE, SPEC_SCALE));
      const { width, commands } = frameNamed(
        markFrames(SPEC_PALETTE, SPEC_SCALE),
        "spark",
      );
      const spark = reachOf(
        commands.map((command) => shifted(command, { x: -width / 2, y: 0 })),
      );

      const inWidths = asleepWide / SPEC_SCALE.unit;
      const furs = { left: body.left * inWidths, right: body.right * inWidths };
      // A spark on a sleeper's left shows it its own right side.
      const touched = [
        furs.left + (sparkScale * spark.right) / SPEC_SCALE.unit,
        furs.right + (sparkScale * spark.left) / SPEC_SCALE.unit,
      ];

      expect(Math.min(...touched)).toBeGreaterThan(wakeReach);
      expect(Math.max(furs.left, furs.right)).toBeLessThan(wakeReach);
    },
  );
});
