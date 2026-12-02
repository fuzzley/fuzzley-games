import { lookOf } from "../../testing/looks";
import { lookWords } from "./look_words";

describe("lookWords", () => {
  it("says the fur's dye and each thing worn, as the design's stage does", () => {
    const look = lookOf({
      dye: "violet",
      hat: "crown",
      glasses: "roundSpecs",
      neck: "bowTie",
    });

    expect(lookWords(look)).toBe(
      "A violet fuzzball, wearing: crown, round glasses, bow tie.",
    );
  });

  it("says a fuzzball wearing nothing", () => {
    expect(lookWords(lookOf({ dye: "lint" }))).toBe("A lint gray fuzzball.");
  });

  it("says an before a dye that starts with a vowel", () => {
    expect(lookWords(lookOf({ dye: "orange" }))).toBe("An orange fuzzball.");
  });

  it("says the things worn slot by slot, the seat last, then each clinger in the order they stuck", () => {
    const look = lookOf({
      seat: "cloud",
      face: "freckles",
      hat: "sunHat",
      clingers: ["star", "leaf", "star"],
    });

    expect(lookWords(look)).toBe(
      "A blue fuzzball, wearing: sun hat, freckles, cloud, star, leaf, star.",
    );
  });

  it("says no thing's dye, nor the cut, the pattern, the charge or the backdrop", () => {
    const look = lookOf({
      cut: "mohawk",
      pattern: "spots",
      charge: 3,
      backdrop: "space",
      neck: { id: "scarf", dye: "teal" },
    });

    expect(lookWords(look)).toBe("A blue fuzzball, wearing: scarf.");
  });
});
