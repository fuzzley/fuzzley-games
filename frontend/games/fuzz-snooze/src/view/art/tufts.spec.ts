import { colorsIn, reachOf } from "@fz/phaser/testing/pure";
import { SLEEPER_KINDS } from "../../rules/flocks/kinds";
import { TUFTS } from "./frame_names";
import { SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";
import { tuftFrames } from "./tufts";

/** The tufts as the specs draw them. */
const FRAMES_DRAWN = tuftFrames(SPEC_PALETTE, SPEC_SCALE);

describe("tuftFrames", () => {
  it("draws each kind's tuft once, in its own fur's ink alone", () => {
    expect(
      FRAMES_DRAWN.map(({ name, commands }) => [name, colorsIn(commands)]),
    ).toEqual(
      SLEEPER_KINDS.map((kind) => [
        TUFTS[kind],
        new Set([SPEC_PALETTE.fur[kind]]),
      ]),
    );
  });

  it("draws a tuft a little over a quarter of a width across", () => {
    const spreads = FRAMES_DRAWN.map(({ commands }) => {
      const { left, right } = reachOf(commands);
      return (left + right) / SPEC_SCALE.unit;
    });

    expect(spreads).toEqual(
      SLEEPER_KINDS.map(() => expect.closeTo(0.286, 9) as unknown),
    );
  });
});
