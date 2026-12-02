import { lookOf } from "../../testing/looks";
import { keptOn, keptPart, refusedIfKept } from "./keeps";

describe("keptOn", () => {
  it.each(["cut", "dye", "pattern", "charge"] as const)(
    "is the fur for the %s shelf",
    (part) => {
      expect(keptOn(part)).toBe("fur");
    },
  );

  it.each(["hat", "glasses", "neck", "face", "seat"] as const)(
    "is the %s for its own shelf",
    (part) => {
      expect(keptOn(part)).toBe(part);
    },
  );

  it.each(["clingers", "backdrop"] as const)(
    "is nothing for the %s shelf, which no request keeps",
    (part) => {
      expect(keptOn(part)).toBeUndefined();
    },
  );
});

describe("keptPart", () => {
  it.each([
    ["pattern", ["fur"], "fur"],
    ["hat", ["hat"], "hat"],
    ["glasses", ["hat"], undefined],
    ["clingers", ["fur", "hat"], undefined],
  ] as const)("says the %s's shelf keeps %j as %s", (part, keeps, kept) => {
    expect(keptPart(part, keeps)).toBe(kept);
  });
});

describe("refusedIfKept", () => {
  it("refuses a tap on the shelf of a slot the request keeps, the look as it was", () => {
    const look = lookOf({ hat: "partyHat" });

    expect(refusedIfKept(look, "hat", ["hat"])).toEqual({
      look,
      change: { kind: "refused", refusal: { why: "kept", kept: "hat" } },
    });
  });

  it("refuses a swatch on the pattern's shelf where the request keeps the fur", () => {
    const look = lookOf({ pattern: "spots" });

    expect(refusedIfKept(look, "pattern", ["fur"])?.change).toEqual({
      kind: "refused",
      refusal: { why: "kept", kept: "fur" },
    });
  });

  it("lets by a tap on a shelf the request doesn't keep", () => {
    expect(refusedIfKept(lookOf({}), "glasses", ["hat", "fur"])).toBeNull();
  });

  it("lets by a tap on the clingers' shelf whatever the request keeps", () => {
    expect(
      refusedIfKept(lookOf({}), "clingers", ["hat", "glasses", "fur"]),
    ).toBeNull();
  });
});
