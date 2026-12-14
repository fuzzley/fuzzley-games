import { createRandom } from "@fz/core/random";
import { KIND_BODY, KIND_SQUARE, kindArts } from "@fz/phaser/fuzzball";
import { type ArtFrame, type CircleCommand, extentOf } from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { KIND_IDS, type KindId } from "../../rules/clumps/shapes";
import { bodyFrames } from "./bodies";
import { FRAME_NAMES, LIFTS, type Lift, kindFrame } from "./frame_names";
import { FILL } from "./fuzzball_square";
import { SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

/** The bodies in the specs' palette, at their scale. */
const BODIES = bodyFrames(SPEC_PALETTE, SPEC_SCALE);

/** How many device pixels a unit of the kinds' square is at the specs' scale, the kinds' square filling {@link FILL} of a square. */
const BY = (SPEC_SCALE.unit * FILL) / KIND_SQUARE;

/** Returns how far a frame's drawing spans, across or down, whichever is the further, in squares at the specs' scale. */
function spanOf({ commands }: ArtFrame): number {
  const areas = commands.map(extentOf);
  const across =
    Math.max(...areas.map(({ x, width }) => x + width)) -
    Math.min(...areas.map(({ x }) => x));
  const down =
    Math.max(...areas.map(({ y, height }) => y + height)) -
    Math.min(...areas.map(({ y }) => y));
  return Math.max(across, down) / SPEC_SCALE.unit;
}

/** Returns a kind's body at a lift. */
function bodyAt(kind: KindId, lift: Lift): ArtFrame {
  return frameNamed(BODIES, kindFrame(kind, lift));
}

/** The house's own art of each kind, which the game's kinds of the same names wear. */
const HOUSE_ART = kindArts(createRandom);

/** Returns a body's disc, the last shape drawn, over its fur. */
function discOf(frame: ArtFrame): CircleCommand {
  const disc = frame.commands.at(-1);
  if (disc?.kind !== "circle") {
    throw new Error(`"${frame.name}" draws no disc over its fur`);
  }
  return disc;
}

describe("bodyFrames", () => {
  it("draws each kind's body at rest and on end, each once", () => {
    expect(BODIES.map(({ name }) => name)).toEqual(
      FRAME_NAMES.filter((name) => name.startsWith("kind-")),
    );
  });

  it.each(KIND_IDS)("draws the %s kind's body in its ink alone", (kind) => {
    const colors = new Set(
      LIFTS.flatMap((lift) =>
        bodyAt(kind, lift).commands.map(({ color }) => color),
      ),
    );

    expect([...colors]).toEqual([SPEC_PALETTE.kinds[kind]]);
  });

  it.each(KIND_IDS)(
    "draws the %s kind as the house does, at the bake's scale, its disc seated where the house seats it from its frame's middle",
    (kind) => {
      const frame = bodyAt(kind, "rest");
      const disc = discOf(frame);
      const { seat } = HOUSE_ART[kind];

      expect({
        radius: disc.radius,
        x: disc.x - frame.width / 2,
        y: disc.y - frame.height / 2,
      }).toEqual({
        radius: expect.closeTo(KIND_BODY * BY, 9) as unknown,
        x: expect.closeTo(seat.x * BY, 9) as unknown,
        y: expect.closeTo(seat.y * BY, 9) as unknown,
      });
    },
  );

  it.each(KIND_IDS)(
    "stands the %s kind's fur further out on end than at rest",
    (kind) => {
      const rest = bodyAt(kind, "rest");
      const onEnd = bodyAt(kind, "on-end");

      expect(onEnd.width * onEnd.height).toBeGreaterThan(
        rest.width * rest.height,
      );
    },
  );

  it("spans no kind with its fur on end more than its square, at the most the kinds' square may fill", () => {
    const most = Math.max(
      ...KIND_IDS.map((kind) => spanOf(bodyAt(kind, "on-end"))),
    );

    expect(most).toBeLessThanOrEqual(1);
    expect(most).toBeGreaterThan(FILL / (FILL + 0.001));
  });
});
