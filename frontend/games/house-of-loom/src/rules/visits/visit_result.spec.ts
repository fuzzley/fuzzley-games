import type { CakeThingId } from "../../testing/made_up/cake";
import { type Stars, judged } from "../judge/judged";
import { visitResult } from "./visit_result";

/** The gift a made-up visit to the cake leaves. */
const GIFT: CakeThingId = "cherry";

describe("visitResult", () => {
  it("gives the gift, new, with a visit's first star", () => {
    expect(visitResult(judged([false, true, false]), 0, GIFT)).toStrictEqual({
      best: 1,
      gift: { gift: GIFT, isNew: true },
    });
  });

  it("gives the gift, new, where a first judging grants every wish", () => {
    expect(visitResult(judged([true, true, true]), 0, GIFT)).toStrictEqual({
      best: 3,
      gift: { gift: GIFT, isNew: true },
    });
  });

  it("shows no gift where a visit gives no star", () => {
    expect(visitResult(judged([false, false, false]), 0, GIFT)).toStrictEqual({
      best: 0,
      gift: undefined,
    });
  });

  it.each([
    { best: 1, granted: [true, true, false], raised: 2 },
    { best: 2, granted: [false, false, true], raised: 2 },
    { best: 3, granted: [false, false, false], raised: 3 },
  ] as const)(
    "keeps the most stars, $best, raised to $raised, and shows no gift again with a wish not granted",
    ({ best, granted, raised }) => {
      expect(visitResult(judged(granted), best, GIFT)).toStrictEqual({
        best: raised,
        gift: undefined,
      });
    },
  );

  it.each([1, 2, 3] as const)(
    "shows the gift as the player's already where every wish is granted again, after %i stars",
    (best: Stars) => {
      expect(visitResult(judged([true, true, true]), best, GIFT)).toStrictEqual(
        { best: 3, gift: { gift: GIFT, isNew: false } },
      );
    },
  );
});
