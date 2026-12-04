import type { WishTurn, Wishes } from "../../rules/judge/judged";
import { type ChipWish, chipWords, wishTurnWords } from "./chip_wish";

/** A made-up cake's wishes: a topper, a secret one for lace, and no stand. */
const CAKE_WISHES: Wishes<ChipWish> = [
  { words: "A topper" },
  { words: "Lace", secret: true, hint: "I like things a little fancy." },
  { words: "No stand" },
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
      chipWords(CAKE_WISHES[0], false),
      chipWords(CAKE_WISHES[0], true),
    ]).toEqual(["A topper", "A topper"]);
  });

  it("reads a secret wish as A secret wish until it is granted", () => {
    expect(chipWords(CAKE_WISHES[1], false)).toBe("A secret wish");
  });

  it("reads a secret wish's words once it is granted", () => {
    expect(chipWords(CAKE_WISHES[1], true)).toBe("Lace");
  });
});

describe("wishTurnWords", () => {
  it("says a wish granted, then how many are", () => {
    expect(wishTurnWords(CAKE_WISHES, turnOf([0]), [true, false, false])).toBe(
      "A topper: granted. 1 of 3.",
    );
  });

  it("says a wish broken, with no count", () => {
    expect(
      wishTurnWords(CAKE_WISHES, turnOf([], [2]), [true, false, false]),
    ).toBe("No stand: no longer granted.");
  });

  it("says the wishes granted, then those broken, then how many are granted", () => {
    expect(
      wishTurnWords(CAKE_WISHES, turnOf([0, 1], [2]), [true, true, false]),
    ).toBe(
      "A topper: granted. Lace: granted. No stand: no longer granted. 2 of 3.",
    );
  });

  it("says a secret wish broken as its chip reads again, A secret wish", () => {
    expect(
      wishTurnWords(CAKE_WISHES, turnOf([], [1]), [false, false, true]),
    ).toBe("A secret wish: no longer granted.");
  });

  it("says nothing of a turn that changed no wish", () => {
    expect(wishTurnWords(CAKE_WISHES, turnOf([]), [true, false, true])).toBe(
      "",
    );
  });
});
