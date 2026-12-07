import type { WishTurn, Wishes } from "../../rules/judge/judged";
import { type ChipWish, chipWords, wishTurnWords } from "./chip_wish";

/** A request's wishes: a hat, a secret one for something starry, and no glasses. */
const REQUEST_WISHES: Wishes<ChipWish> = [
  { words: "A hat" },
  {
    words: "Something starry",
    secret: true,
    hint: "I like a bit of sparkle.",
  },
  { words: "No glasses" },
];

/** Returns a turn that granted and broke the wishes given, which no visitor minds. */
function turnOf(
  ticked: WishTurn["ticked"],
  unticked: WishTurn["unticked"] = [],
): WishTurn {
  return { ticked, unticked, minded: false };
}

describe("chipWords", () => {
  it("reads a plain wish's words, granted or not", () => {
    expect([
      chipWords(REQUEST_WISHES[0], false),
      chipWords(REQUEST_WISHES[0], true),
    ]).toEqual(["A hat", "A hat"]);
  });

  it("reads a secret wish as A secret wish until it is granted", () => {
    expect(chipWords(REQUEST_WISHES[1], false)).toBe("A secret wish");
  });

  it("reads a secret wish's words once it is granted", () => {
    expect(chipWords(REQUEST_WISHES[1], true)).toBe("Something starry");
  });
});

describe("wishTurnWords", () => {
  it("says a wish granted, then how many are", () => {
    expect(
      wishTurnWords(REQUEST_WISHES, turnOf([0]), [true, false, false]),
    ).toBe("A hat: granted. 1 of 3.");
  });

  it("says a wish broken, with no count", () => {
    expect(
      wishTurnWords(REQUEST_WISHES, turnOf([], [2]), [true, false, false]),
    ).toBe("No glasses: no longer granted.");
  });

  it("says the wishes granted, then those broken, then how many are granted", () => {
    expect(
      wishTurnWords(REQUEST_WISHES, turnOf([0, 1], [2]), [true, true, false]),
    ).toBe(
      "A hat: granted. Something starry: granted. No glasses: no longer granted. 2 of 3.",
    );
  });

  it("says a secret wish broken as its chip reads again, A secret wish", () => {
    expect(
      wishTurnWords(REQUEST_WISHES, turnOf([], [1]), [false, false, true]),
    ).toBe("A secret wish: no longer granted.");
  });

  it("says nothing of a turn that changed no wish", () => {
    expect(wishTurnWords(REQUEST_WISHES, turnOf([]), [true, false, true])).toBe(
      "",
    );
  });
});
