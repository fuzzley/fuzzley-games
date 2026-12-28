import { builtField } from "../../testing/built_field";
import { PINNED_FEEL } from "../feel";
import { BREATHLESS } from "../testing/layout_and_feel";
import { momentOf } from "./moment";

describe("momentOf", () => {
  it("shares out a step by how far the field is into it", () => {
    const field = builtField();

    const moment = momentOf(
      { field, alpha: 0.25, playMs: 900 },
      PINNED_FEEL,
      -Infinity,
      null,
    );

    expect(moment).toEqual({
      playMs: 900,
      share: 0.25,
      settled: 0,
      feel: PINNED_FEEL,
      tuning: field.tuning,
    });
  });

  it.each(["waiting", "over"] as const)(
    "takes each thing to be where the last step left it while the field is %s, as no step comes",
    (still) => {
      const field = builtField({ [still]: true });

      const { share } = momentOf(
        { field, alpha: 0.25, playMs: 0 },
        PINNED_FEEL,
        -Infinity,
        null,
      );

      expect(share).toBe(1);
    },
  );

  describe("once the game is over", () => {
    /** Returns how far the flock has settled at a moment of play, on a field that is over or not, a game heard to end at some moment. */
    function settledAt(playMs: number, endedAt: number, over = true): number {
      const field = builtField({ over });
      return momentOf({ field, alpha: 0, playMs }, PINNED_FEEL, endedAt, null)
        .settled;
    }

    it("settles in 600 ms from its end, fast and then slowing", () => {
      expect([2000, 2300, 2600, 9000].map((ms) => settledAt(ms, 2000))).toEqual(
        [0, 0.875, 1, 1],
      );
    });

    it("has long settled where it ended before it was drawn", () => {
      expect(settledAt(0, -Infinity)).toBe(1);
    });

    it("hasn't settled while the game goes on", () => {
      expect(settledAt(5000, -Infinity, false)).toBe(0);
    });
  });

  it("writes each moment over the last", () => {
    const first = momentOf(
      { field: builtField(), alpha: 0, playMs: 0 },
      PINNED_FEEL,
      -Infinity,
      null,
    );
    const field = builtField({ tuning: { pace: 1.2 } });

    const next = momentOf(
      { field, alpha: 0.5, playMs: 16 },
      BREATHLESS,
      -Infinity,
      first,
    );

    expect(next).toBe(first);
    expect(next).toEqual({
      playMs: 16,
      share: 0.5,
      settled: 0,
      feel: BREATHLESS,
      tuning: field.tuning,
    });
  });
});
