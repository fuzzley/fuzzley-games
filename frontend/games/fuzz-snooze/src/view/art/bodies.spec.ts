import { createRandom } from "@fz/core/random";
import {
  KIND_BODY,
  KIND_SQUARE,
  kindArts,
  kindBody,
  onSquare,
} from "@fz/phaser/fuzzball";
import { frameNamed } from "@fz/phaser/testing/pure";
import { bodyDrawing, bodyFrames } from "./bodies";
import { FILL } from "./fill";
import { BODIES } from "./frame_names";
import { FUZZBALLS, type Fuzzball, HOUSE_KINDS } from "./fuzzballs";
import {
  FRAMES,
  SPEC_PALETTE,
  SPEC_SCALE,
  colorsOf,
  reachOf,
} from "./testing/art_frames";

/** The bodies as the specs draw them. */
const FRAMES_DRAWN = bodyFrames(SPEC_PALETTE, SPEC_SCALE);

/** Returns how far from side to side a fuzzball's body spreads at each lift it is baked at, its fur lowest first. */
function spreadsOf(fuzzball: Fuzzball): readonly number[] {
  return BODIES[fuzzball].map(({ lift }) => {
    const { left, right } = reachOf(
      bodyDrawing(fuzzball, lift, SPEC_PALETTE, SPEC_SCALE),
    );
    return left + right;
  });
}

describe("bodyFrames", () => {
  it("draws every body the atlas names, each once, in its order", () => {
    const bodies = FUZZBALLS.flatMap((fuzzball) =>
      BODIES[fuzzball].map(({ frame }) => frame),
    );

    expect({
      drawn: FRAMES_DRAWN.map(({ name }) => name),
      named: bodies.every((frame) => FRAMES.includes(frame)),
    }).toEqual({ drawn: bodies, named: true });
  });

  it.each(FUZZBALLS)("draws %s in its own fur's ink alone", (fuzzball) => {
    const colors = BODIES[fuzzball].map(({ frame }) =>
      colorsOf(frameNamed(FRAMES_DRAWN, frame).commands),
    );

    expect(colors).toEqual(
      BODIES[fuzzball].map(() => new Set([SPEC_PALETTE.fur[fuzzball]])),
    );
  });

  it.each(FUZZBALLS)(
    "draws %s at rest as its kind of the house's",
    (fuzzball) => {
      const art = kindArts(createRandom)[HOUSE_KINDS[fuzzball]];
      const ink = SPEC_PALETTE.fur[fuzzball];

      expect(bodyDrawing(fuzzball, 0, SPEC_PALETTE, SPEC_SCALE)).toEqual(
        onSquare(kindBody(art, ink, 0), SPEC_SCALE, FILL),
      );
    },
  );

  it.each(FUZZBALLS)(
    "draws %s about the middle of its body's disc, over its fur, wherever its fur stands",
    (fuzzball) => {
      const discs = BODIES[fuzzball].map(({ frame }) => {
        const { width, height, commands } = frameNamed(FRAMES_DRAWN, frame);
        const disc = commands.at(-1);
        return (
          disc?.kind === "circle" && {
            x: disc.x - width / 2,
            y: disc.y - height / 2,
            radius: disc.radius,
          }
        );
      });

      const radius = (KIND_BODY / KIND_SQUARE) * FILL * SPEC_SCALE.unit;
      expect(discs).toEqual(
        BODIES[fuzzball].map(() => ({
          x: 0,
          y: 0,
          radius: expect.closeTo(radius, 9) as unknown,
        })),
      );
    },
  );

  it.each(FUZZBALLS)(
    "stands the fur of %s further out in each frame than in the one before",
    (fuzzball) => {
      const spreads = spreadsOf(fuzzball);

      expect(
        spreads.filter((spread, i) => spread <= (spreads[i - 1] ?? 0)),
      ).toEqual([]);
    },
  );
});
