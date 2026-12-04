import type { CakeThingId } from "../../testing/made_up/cake";
import { type GiftOf, ownedOf } from "./owned";

/** What a made-up game of the cake starts with. */
const START: readonly CakeThingId[] = ["candle", "bow", "plate", "rose"];

describe("ownedOf", () => {
  it("returns what a game starts with where no visit has given a star", () => {
    const visits: readonly GiftOf<CakeThingId>[] = [
      { gift: "cherry", stars: 0 },
      { gift: "lace", stars: 0 },
    ];

    expect([...ownedOf(START, visits)]).toStrictEqual(START);
  });

  it("adds the gift of each visit that has given a star, after what a game starts with, in the visits' order", () => {
    const visits: readonly GiftOf<CakeThingId>[] = [
      { gift: "tray", stars: 1 },
      { gift: "lace", stars: 0 },
      { gift: "cherry", stars: 3 },
    ];

    expect([...ownedOf(START, visits)]).toStrictEqual([
      ...START,
      "tray",
      "cherry",
    ]);
  });

  it("keeps a gift a game starts with in its place", () => {
    const visits: readonly GiftOf<CakeThingId>[] = [
      { gift: "bow", stars: 2 },
      { gift: "leaf", stars: 1 },
    ];

    expect([...ownedOf(START, visits)]).toStrictEqual([...START, "leaf"]);
  });
});
