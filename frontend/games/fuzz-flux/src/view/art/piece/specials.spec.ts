import { type Reach, billionths, reachOf } from "@fz/phaser/testing/pure";
import { SPECIAL_IDS, type SpecialId } from "../../../rules/catalog/specials";
import { BODY } from "../design_square";
import { SPECIAL_ART } from "./specials";

/** The ink the specs draw second furs in. */
const INK = 0x123456;

/** Returns how far a special's second fur reaches each way from the body's middle, to a billionth. */
function furReachOf(special: SpecialId): Reach {
  const { up, down, left, right } = reachOf(
    SPECIAL_ART[special].secondFur(INK),
  );
  return {
    up: billionths(up),
    down: billionths(down),
    left: billionths(left),
    right: billionths(right),
  };
}

describe("SPECIAL_ART", () => {
  it.each(SPECIAL_IDS)(
    "draws %s's second fur in the ink it is handed",
    (special) => {
      expect(
        new Set(SPECIAL_ART[special].secondFur(INK).map(({ color }) => color)),
      ).toEqual(new Set([INK]));
    },
  );

  it("streams a dasher across out either side, its long streamers reaching 1.9 of a body's radius along its line, further than it reaches up or down", () => {
    const { left, right, up, down } = furReachOf("dasher-across");

    expect({
      past: Math.min(left, right) > 1.9 * BODY,
      across: Math.min(left, right) > Math.max(up, down),
    }).toEqual({ past: true, across: true });
  });

  it("draws a dasher up and down as a dasher across turned a quarter turn", () => {
    const across = furReachOf("dasher-across");

    expect(furReachOf("dasher-down")).toEqual({
      left: across.up,
      right: across.down,
      up: across.left,
      down: across.right,
    });
  });

  it("stands a puffer's ruff out all round, as far each way to within its strands' wobble", () => {
    const { left, right, up, down } = furReachOf("puffer");
    const reaches = [left, right, up, down];

    expect(Math.max(...reaches) - Math.min(...reaches)).toBeLessThan(
      0.15 * BODY,
    );
  });

  it("raises a wisp's seed-head above its body, a fan of seven hairs, a bead at each tip", () => {
    const beads = SPECIAL_ART.wisp
      .secondFur(INK)
      .flatMap((command) =>
        command.kind === "circle" && command.radius === BODY * 0.085
          ? [command]
          : [],
      );

    expect({
      count: beads.length,
      aboveBody: beads.every(({ y }) => y < -BODY),
    }).toEqual({ count: 7, aboveBody: true });
  });
});
