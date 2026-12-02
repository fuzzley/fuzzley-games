import { lookOf } from "../../testing/looks";
import { CLING_SPOTS } from "./look";
import { shakeOffAll, swatch, takeOff, wear } from "./wear";

/** A look with every place in the fur filled. */
const FULL = lookOf({
  clingers: [
    "daisy",
    "leaf",
    "ladybug",
    "star",
    "moon",
    "bow",
    "button",
    "shell",
  ],
});

describe("wear", () => {
  it("puts a thing on a bare slot, in its own dye", () => {
    const look = lookOf({});

    expect(wear(look, "beanie")).toEqual({
      look: lookOf({ hat: "beanie" }),
      change: {
        kind: "wear",
        slot: "hat",
        was: undefined,
        is: { id: "beanie" },
      },
    });
  });

  it("swaps what a slot holds for the thing tapped", () => {
    const look = lookOf({ hat: { id: "crown", dye: "teal" } });

    expect(wear(look, "beanie")).toEqual({
      look: lookOf({ hat: "beanie" }),
      change: {
        kind: "wear",
        slot: "hat",
        was: { id: "crown", dye: "teal" },
        is: { id: "beanie" },
      },
    });
  });

  it("takes off a thing worn, whatever its dye", () => {
    const look = lookOf({ neck: { id: "scarf", dye: "lime" }, seat: "cloud" });

    expect(wear(look, "scarf")).toEqual({
      look: lookOf({ seat: "cloud" }),
      change: {
        kind: "wear",
        slot: "neck",
        was: { id: "scarf", dye: "lime" },
        is: undefined,
      },
    });
  });

  it("sticks a clinger in the first place in the fur that none fills", () => {
    const leaf = { id: "leaf", ...CLING_SPOTS[1] } as const;
    const look = { ...lookOf({}), clingers: [leaf] };

    expect(wear(look, "star")).toEqual({
      look: { ...look, clingers: [leaf, { id: "star", ...CLING_SPOTS[0] }] },
      change: {
        kind: "cling",
        clingers: [{ id: "star", ...CLING_SPOTS[0] }],
        on: true,
      },
    });
  });

  it("takes off every clinger of the kind tapped, in the order they stuck", () => {
    const look = lookOf({
      clingers: ["star", "leaf", { id: "star", dye: "pink" }],
    });

    expect(wear(look, "star")).toEqual({
      look: { ...look, clingers: [{ id: "leaf", ...CLING_SPOTS[1] }] },
      change: {
        kind: "cling",
        clingers: [
          { id: "star", ...CLING_SPOTS[0] },
          { id: "star", dye: "pink", ...CLING_SPOTS[2] },
        ],
        on: false,
      },
    });
  });

  it("refuses a clinger with every place in the fur filled, the look as it was", () => {
    expect(wear(FULL, "heart")).toEqual({
      look: FULL,
      change: { kind: "refused", refusal: { why: "clingersFull" } },
    });
  });

  it("takes off a clinger with every place in the fur filled", () => {
    expect(wear(FULL, "shell")?.look.clingers).toHaveLength(7);
  });
});

describe("takeOff", () => {
  it("empties a slot, as its shelf's Nothing does", () => {
    const look = lookOf({ face: { id: "mustache", dye: "gold" } });

    expect(takeOff(look, "face")).toEqual({
      look: lookOf({}),
      change: {
        kind: "wear",
        slot: "face",
        was: { id: "mustache", dye: "gold" },
        is: undefined,
      },
    });
  });

  it("changes nothing on a bare slot", () => {
    expect(takeOff(lookOf({ hat: "crown" }), "glasses")).toBeNull();
  });
});

describe("shakeOffAll", () => {
  it("shakes every clinger off", () => {
    const look = lookOf({ hat: "crown", clingers: ["star", "moon"] });

    expect(shakeOffAll(look)).toEqual({
      look: lookOf({ hat: "crown" }),
      change: { kind: "shake", clingers: look.clingers },
    });
  });

  it("changes nothing with no clinger in the fur", () => {
    expect(shakeOffAll(lookOf({ hat: "crown" }))).toBeNull();
  });
});

describe("the shelves' rules", () => {
  it("leaves the look it is handed as it was", () => {
    const look = lookOf({
      hat: { id: "crown", dye: "teal" },
      clingers: ["star"],
    });
    const before = structuredClone(look);

    wear(look, "beanie");
    wear(look, "moon");
    wear(look, "star");
    takeOff(look, "hat");
    shakeOffAll(look);
    swatch(look, "hat", "lime");
    swatch(look, "clingers", "lime");

    expect(look).toEqual(before);
  });
});

describe("swatch", () => {
  it("dyes the thing worn in the open shelf's slot", () => {
    const look = lookOf({ hat: "crown" });

    expect(swatch(look, "hat", "teal")).toEqual({
      look: lookOf({ hat: { id: "crown", dye: "teal" } }),
      change: { kind: "dye", part: "hat", was: "gold", is: "teal" },
    });
  });

  it("leaves out a dye that is the thing's own, as a thing dyed back", () => {
    const look = lookOf({ glasses: { id: "monocle", dye: "pink" } });

    expect(swatch(look, "glasses", "gold")?.look).toEqual(
      lookOf({ glasses: "monocle" }),
    );
  });

  it("changes nothing in the dye a thing shows already", () => {
    expect(swatch(lookOf({ seat: "cloud" }), "seat", "cotton")).toBeNull();
  });

  it("changes nothing where the open shelf's slot is bare", () => {
    expect(swatch(lookOf({ hat: "crown" }), "neck", "teal")).toBeNull();
  });

  it("dyes the clinger stuck last", () => {
    const look = lookOf({ clingers: ["star", "moon"] });

    expect(swatch(look, "clingers", "violet")).toEqual({
      look: lookOf({ clingers: ["star", { id: "moon", dye: "violet" }] }),
      change: { kind: "dye", part: "clingers", was: "gold", is: "violet" },
    });
  });

  it("changes nothing with no clinger in the fur", () => {
    expect(swatch(lookOf({}), "clingers", "violet")).toBeNull();
  });

  it("dyes the pattern's second dye on the pattern's shelf", () => {
    const look = lookOf({ pattern: "spots" });

    expect(swatch(look, "pattern", "pink")).toEqual({
      look: lookOf({ pattern: "spots", second: "pink" }),
      change: { kind: "dye", part: "second", was: "cotton", is: "pink" },
    });
  });

  it.each(["cut", "dye", "charge", "backdrop"] as const)(
    "dyes nothing on the %s shelf",
    (part) => {
      expect(swatch(lookOf({ hat: "crown" }), part, "teal")).toBeNull();
    },
  );
});
