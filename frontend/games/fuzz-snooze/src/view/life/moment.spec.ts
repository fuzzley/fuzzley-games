import { builtField } from "../../testing/built_field";
import { PINNED_FEEL } from "../feel";
import { momentOf } from "./moment";

describe("momentOf", () => {
  it("shares out a step by how far the field is into it", () => {
    const field = builtField();

    const moment = momentOf(
      { field, alpha: 0.25, playMs: 900 },
      PINNED_FEEL,
      null,
    );

    expect(moment).toEqual({
      playMs: 900,
      share: 0.25,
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
        null,
      );

      expect(share).toBe(1);
    },
  );

  it("writes each moment over the last", () => {
    const first = momentOf(
      { field: builtField(), alpha: 0, playMs: 0 },
      PINNED_FEEL,
      null,
    );
    const field = builtField({ tuning: { pace: 1.2 } });

    const next = momentOf(
      { field, alpha: 0.5, playMs: 16 },
      { ...PINNED_FEEL, breath: 0 },
      first,
    );

    expect(next).toBe(first);
    expect(next).toEqual({
      playMs: 16,
      share: 0.5,
      feel: { ...PINNED_FEEL, breath: 0 },
      tuning: field.tuning,
    });
  });
});
