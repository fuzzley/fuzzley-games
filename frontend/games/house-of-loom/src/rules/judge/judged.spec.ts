import {
  MOST_STARS,
  NO_TURN,
  type Wishes,
  eachWish,
  judged,
  wishTurn,
} from "./judged";
import type { LookWish } from "./wishes";

/** The wish kind exercised as one a visitor minds seeing broken. */
const MINDS: readonly LookWish["kind"][] = ["notStyle"];

/** A visit's wishes' kinds: nothing of a style, a slot filled, and a fur dye. */
const KINDS: Wishes<LookWish["kind"]> = ["notStyle", "slot", "furDye"];

describe("eachWish", () => {
  it("makes each of a visit's 3 wishes into another, in their order", () => {
    const wishes: Wishes<string> = ["A crown", "Nothing silly", "Gold fur"];

    expect(eachWish(wishes, (words) => words.length)).toStrictEqual([7, 13, 8]);
  });
});

describe("judged", () => {
  it.each([
    { granted: [false, false, false], stars: 0 },
    { granted: [false, true, false], stars: 1 },
    { granted: [true, false, true], stars: 2 },
    { granted: [true, true, true], stars: 3 },
  ] as const)(
    "gives $stars stars for the wishes granted, $granted",
    ({ granted, stars }) => {
      expect(judged(granted)).toStrictEqual({ granted, stars });
    },
  );
});

describe("MOST_STARS", () => {
  it("is the stars a visit gives with every wish granted", () => {
    expect(judged([true, true, true]).stars).toBe(MOST_STARS);
  });
});

describe("wishTurn", () => {
  it("turns no wish where a change granted and broke none", () => {
    const turn = wishTurn(
      [true, false, true],
      [true, false, true],
      KINDS,
      MINDS,
    );

    expect(turn).toStrictEqual(NO_TURN);
  });

  it("ticks the wishes a change granted, in their order", () => {
    const turn = wishTurn(
      [false, true, false],
      [true, true, true],
      KINDS,
      MINDS,
    );

    expect(turn).toStrictEqual({ ticked: [0, 2], unticked: [], minded: false });
  });

  it("unticks the wishes a change broke, in their order", () => {
    const turn = wishTurn(
      [false, true, true],
      [false, false, false],
      KINDS,
      MINDS,
    );

    expect(turn).toStrictEqual({
      ticked: [],
      unticked: [1, 2],
      minded: false,
    });
  });

  it("minds a change that broke a wish of a kind the visitor minds, and granted none", () => {
    const turn = wishTurn(
      [true, true, false],
      [false, true, false],
      KINDS,
      MINDS,
    );

    expect(turn).toStrictEqual({ ticked: [], unticked: [0], minded: true });
  });

  it("doesn't mind a change that broke a wish it minds where it granted another", () => {
    const turn = wishTurn(
      [true, false, false],
      [false, true, false],
      KINDS,
      MINDS,
    );

    expect(turn).toStrictEqual({ ticked: [1], unticked: [0], minded: false });
  });

  it("minds only the first wish a change broke", () => {
    const turn = wishTurn(
      [false, true, true],
      [false, false, false],
      ["slot", "furDye", "notStyle"],
      MINDS,
    );

    expect(turn.minded).toBe(false);
  });

  it("turns nothing for a change that granted and broke none", () => {
    const turn = wishTurn(
      [true, false, true],
      [true, false, true],
      KINDS,
      MINDS,
    );

    expect(turn).toStrictEqual({ ticked: [], unticked: [], minded: false });
  });
});
