import { colorsIn, reachOf } from "@fz/phaser/testing/pure";
import type { FrameName } from "./frame_names";
import { rugFrame } from "./rug";
import { SMALLEST_SCALE, SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

/** The rug as the specs draw it. */
const RUG = rugFrame(SPEC_PALETTE, SPEC_SCALE);

describe("rugFrame", () => {
  it("is the atlas's rug, as large as the rules' rug, 9 widths across and 1 tall", () => {
    const { name, width, height } = RUG;

    expect({ name, width, height }).toEqual({
      name: "rug" satisfies FrameName,
      width: 900,
      height: 100,
    });
  });

  it("draws the strip first, under its bands, its zigzags and its fringe", () => {
    expect([...colorsIn(RUG.commands)]).toEqual([
      SPEC_PALETTE.rug,
      SPEC_PALETTE.rugBand,
      SPEC_PALETTE.rugFringe,
    ]);
  });

  it("lays its strip nearer its foot than its top, and a band near either edge of it", () => {
    const heightsOf = (part: number) => {
      const { up, down } = reachOf(
        RUG.commands.filter(({ color }) => color === part),
      );
      return { top: -up, foot: down };
    };

    // The strip stops 0.1 widths short of the top and 0.04 of the foot, and
    // the bands lie 0.26 under the top and 0.2 over the foot, 0.04 wide.
    expect({
      strip: heightsOf(SPEC_PALETTE.rug),
      bands: heightsOf(SPEC_PALETTE.rugBand),
    }).toEqual({
      strip: {
        top: expect.closeTo(10, 9) as unknown,
        foot: expect.closeTo(96, 9) as unknown,
      },
      bands: {
        top: expect.closeTo(24, 9) as unknown,
        foot: expect.closeTo(82, 9) as unknown,
      },
    });
  });

  it("lies alike from either end, its strip, its bands, its fringe and its zigzags", () => {
    const middles = [
      SPEC_PALETTE.rug,
      SPEC_PALETTE.rugBand,
      SPEC_PALETTE.rugFringe,
    ].map((part) => {
      const drawn = RUG.commands.filter(({ color }) => color === part);
      const { left, right } = reachOf(drawn);
      return (right - left) / 2;
    });
    const zigzags = reachOf(
      RUG.commands.filter(
        (command) => command.kind === "line" && command.from.y !== command.to.y,
      ),
    );

    expect([...middles, (zigzags.right - zigzags.left) / 2]).toEqual([
      expect.closeTo(450, 9),
      expect.closeTo(450, 9),
      expect.closeTo(450, 9),
      expect.closeTo(450, 9),
    ]);
  });

  it("draws each line a CSS pixel wide at least, as small as the game is drawn", () => {
    const widths = rugFrame(SPEC_PALETTE, SMALLEST_SCALE).commands.flatMap(
      (command) => (command.kind === "line" ? [command.width] : []),
    );

    expect(Math.min(...widths)).toBeGreaterThanOrEqual(
      SMALLEST_SCALE.pixelRatio,
    );
  });
});
