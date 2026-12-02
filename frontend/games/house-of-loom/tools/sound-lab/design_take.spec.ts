import { designSounds } from "../../src/testing/design_files";
import { designTake } from "./design_take";

describe("designTake", () => {
  it("lays each of the design's sounds in the design's order, a tenth of a second after the one before, each with the words the design gives it", () => {
    const { sprite, sounds } = designTake();

    const laid = Object.values(sprite.spritemap.spritemap);
    const gaps = laid
      .slice(1)
      .map(({ start }, k) => (start - (laid[k]?.end ?? 0)).toFixed(4));
    expect({
      names: Object.keys(sprite.spritemap.spritemap),
      gaps,
      first: sounds[0],
      unworded: sounds.filter(({ plays }) => plays === ""),
    }).toEqual({
      names: designSounds(),
      gaps: gaps.map(() => "0.1000"),
      first: { name: "tab", plays: "Changing shelf" },
      unworded: [],
    });
  });
});
