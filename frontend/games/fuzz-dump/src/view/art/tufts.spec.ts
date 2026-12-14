import { KIND_SQUARE, tuftOf } from "@fz/phaser/fuzzball";
import type { DrawCommand } from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { KIND_IDS } from "../../rules/clumps/shapes";
import { tuftFrame } from "./frame_names";
import { FILL } from "./fuzzball_square";
import { SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";
import { tuftFrames } from "./tufts";

/** The tufts in the specs' palette, at their scale. */
const TUFTS = tuftFrames(SPEC_PALETTE, SPEC_SCALE);

/** How many device pixels a unit of the kinds' square is at the specs' scale. */
const BY = (SPEC_SCALE.unit * FILL) / KIND_SQUARE;

/** Returns how wide each of a drawing's straight lines is, each width once. */
function lineWidthsOf(commands: readonly DrawCommand[]): readonly number[] {
  return [
    ...new Set(
      commands.flatMap((command) =>
        command.kind === "line" ? [command.width] : [],
      ),
    ),
  ];
}

describe("tuftFrames", () => {
  it("draws each kind's tuft once", () => {
    expect(TUFTS.map(({ name }) => name)).toEqual(KIND_IDS.map(tuftFrame));
  });

  it.each(KIND_IDS)("draws the %s kind's tuft in its ink alone", (kind) => {
    const colors = new Set(
      frameNamed(TUFTS, tuftFrame(kind)).commands.map(({ color }) => color),
    );

    expect([...colors]).toEqual([SPEC_PALETTE.kinds[kind]]);
  });

  it("draws a tuft as the house does for its square, at the bodies' scale", () => {
    const frame = frameNamed(TUFTS, tuftFrame("green"));

    expect(lineWidthsOf(frame.commands)).toEqual(
      lineWidthsOf(tuftOf(SPEC_PALETTE.kinds.green)).map(
        (width) => expect.closeTo(width * BY, 9) as unknown,
      ),
    );
  });
});
