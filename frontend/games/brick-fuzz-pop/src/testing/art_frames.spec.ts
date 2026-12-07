import { CEILINGWARD, FLOORWARD, LEFT, RIGHT } from "@fz/brick-wall/rules/grid";
import { INKS } from "../view/art/frames";
import { looksOf } from "./art_frames";

describe("looksOf", () => {
  it("gives a kind that never breaks a look in each ink, with no hits", () => {
    expect(looksOf("steel")).toEqual(
      INKS.map((tint) => ({
        kind: "steel",
        tint,
        hits: 0,
        full: 0,
        plates: 0,
      })),
    );
  });

  it("gives a portal its pairs' places as its tints", () => {
    expect(looksOf("portal").map(({ tint }) => tint)).toEqual([0, 1]);
  });

  it("gives a tough brick each count of hits whole from the fewest a level gives it, 2, to the most, 6, and each count of them left, in each ink", () => {
    const looks = looksOf("tough");
    const inFirstInk = looks
      .filter(({ tint }) => tint === 0)
      .map(({ hits, full }) => [hits, full]);

    expect({ inFirstInk, looks: looks.length }).toEqual({
      inFirstInk: [2, 3, 4, 5, 6].flatMap((full) =>
        Array.from({ length: full }, (_, taken) => [taken + 1, full]),
      ),
      looks: 8 * (2 + 3 + 4 + 5 + 6),
    });
  });

  it("gives a plated brick each plating the legend's characters for it give, in their order", () => {
    expect([...new Set(looksOf("plated").map(({ plates }) => plates))]).toEqual(
      [FLOORWARD, FLOORWARD | LEFT | RIGHT, CEILINGWARD],
    );
  });
});
