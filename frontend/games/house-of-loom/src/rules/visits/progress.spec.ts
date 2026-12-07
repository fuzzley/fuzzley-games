import { itemAt } from "@fz/core/records";
import type { Progress } from "../game/game";
import { type Stars, judged } from "../judge/judged";
import { GUESTS } from "./guests";
import {
  NO_PROGRESS,
  cardLeft,
  starsEarned,
  visitResult,
  withJudged,
} from "./progress";
import { REQUESTS } from "./requests";
import type { Gift, Visit } from "./visit";

/** The first request, which gives a monocle. */
const FIRST: Visit = itemAt(REQUESTS, 0).data;

/** The first guest, which gives a flower rug. */
const GUEST: Visit = itemAt(GUESTS, 0).data;

/** The monocle, the first request's gift. */
const MONOCLE: Gift = { kind: "item", id: "monocle", name: "Monocle" };

/** The flower rug, the first guest's gift. */
const FLOWER_RUG: Gift = { kind: "room", id: "flowerRug", name: "Flower rug" };

describe("NO_PROGRESS", () => {
  it("holds no stars and no gift woven", () => {
    expect(NO_PROGRESS).toEqual({ stars: {}, woven: undefined });
  });
});

describe("visitResult", () => {
  it("gives the gift, new, with a visit's first star", () => {
    expect(visitResult(judged([false, true, false]), 0, MONOCLE)).toStrictEqual(
      {
        best: 1,
        gift: { gift: MONOCLE, isNew: true },
      },
    );
  });

  it("gives the gift, new, where a first judging grants every wish", () => {
    expect(visitResult(judged([true, true, true]), 0, MONOCLE)).toStrictEqual({
      best: 3,
      gift: { gift: MONOCLE, isNew: true },
    });
  });

  it("shows no gift where a visit gives no star", () => {
    expect(
      visitResult(judged([false, false, false]), 0, MONOCLE),
    ).toStrictEqual({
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
      expect(visitResult(judged(granted), best, MONOCLE)).toStrictEqual({
        best: raised,
        gift: undefined,
      });
    },
  );

  it.each([1, 2, 3] as const)(
    "shows the gift as the player's already where every wish is granted again, after %i stars",
    (best: Stars) => {
      expect(
        visitResult(judged([true, true, true]), best, MONOCLE),
      ).toStrictEqual({ best: 3, gift: { gift: MONOCLE, isNew: false } });
    },
  );
});

describe("withJudged", () => {
  it("raises a visit's most stars from none, and weaves its gift with its first star", () => {
    expect(withJudged(NO_PROGRESS, FIRST, judged([true, false, true]))).toEqual(
      {
        progress: { stars: { "request:first-customer": 2 }, woven: MONOCLE },
        result: { best: 2, gift: { gift: MONOCLE, isNew: true } },
      },
    );
  });

  it("keeps a visit judged with no star as played, with none, and weaves nothing", () => {
    expect(
      withJudged(NO_PROGRESS, GUEST, judged([false, false, false])),
    ).toEqual({
      progress: { stars: { "guest:first-guest": 0 }, woven: undefined },
      result: { best: 0, gift: undefined },
    });
  });

  it("keeps a visit's most stars where the judging gives fewer, and the gift woven before it", () => {
    const progress: Progress = {
      stars: { "request:first-customer": 3, "guest:first-guest": 1 },
      woven: FLOWER_RUG,
    };

    expect(withJudged(progress, FIRST, judged([false, true, false]))).toEqual({
      progress,
      result: { best: 3, gift: undefined },
    });
  });

  it("weaves the gift of a visit's first star in place of one woven before it", () => {
    const progress: Progress = {
      stars: { "request:first-customer": 1 },
      woven: MONOCLE,
    };

    expect(
      withJudged(progress, GUEST, judged([true, true, true])).progress,
    ).toEqual({
      stars: { "request:first-customer": 1, "guest:first-guest": 3 },
      woven: FLOWER_RUG,
    });
  });

  it("shows the gift as the player's again, weaving nothing, where every wish is granted after a star", () => {
    const progress: Progress = {
      stars: { "request:first-customer": 1 },
      woven: undefined,
    };

    expect(withJudged(progress, FIRST, judged([true, true, true]))).toEqual({
      progress: { stars: { "request:first-customer": 3 }, woven: undefined },
      result: { best: 3, gift: { gift: MONOCLE, isNew: false } },
    });
  });

  it("leaves the progress it is handed as it was", () => {
    const progress: Progress = { stars: {}, woven: undefined };

    withJudged(progress, FIRST, judged([true, true, true]));

    expect(progress).toEqual({ stars: {}, woven: undefined });
  });
});

describe("cardLeft", () => {
  it("lets go of the gift woven since the house card was last shown", () => {
    const progress: Progress = {
      stars: { "request:first-customer": 1 },
      woven: MONOCLE,
    };

    expect(cardLeft(progress)).toEqual({
      stars: { "request:first-customer": 1 },
      woven: undefined,
    });
  });

  it("hands back the same progress where no gift was woven", () => {
    const progress: Progress = { stars: {}, woven: undefined };

    expect(cardLeft(progress)).toBe(progress);
  });
});

describe("starsEarned", () => {
  it("counts none in a game begun", () => {
    expect(starsEarned(NO_PROGRESS.stars)).toBe(0);
  });

  it("counts the stars every visit has given, all told", () => {
    expect(
      starsEarned({ "request:first-customer": 2, "guest:first-guest": 3 }),
    ).toBe(5);
  });
});
