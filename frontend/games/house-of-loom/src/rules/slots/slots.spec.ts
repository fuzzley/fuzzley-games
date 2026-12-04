import {
  CAKE_RULES,
  CAKE_THINGS,
  type Cake,
  type OnCake,
  PLAIN_CAKE,
} from "../../testing/made_up/cake";
import {
  clearSlot,
  dyeOf,
  dyeShown,
  dyeSlot,
  tapThing,
  withDye,
} from "./slots";

/** A lemon cake on a tray, wearing a cherry dyed mint and a bow. */
const DRESSED: Cake = {
  flavor: "lemon",
  topper: { id: "cherry", dye: "mint" },
  ribbon: { id: "bow" },
  stand: { id: "tray" },
  decorations: [],
};

describe("tapThing", () => {
  it("puts a thing in a bare slot as it is handed", () => {
    const tapped = tapThing(PLAIN_CAKE, "topper", { id: "candle" }, CAKE_RULES);

    expect(tapped).toStrictEqual({
      dressable: { ...PLAIN_CAKE, topper: { id: "candle" } },
      was: undefined,
      is: { id: "candle" },
    });
  });

  it("puts a thing in place of the one its slot holds, leaving the rest of the dressable as it is", () => {
    const tapped = tapThing(DRESSED, "topper", { id: "flag" }, CAKE_RULES);

    expect(tapped).toStrictEqual({
      dressable: { ...DRESSED, topper: { id: "flag" } },
      was: { id: "cherry", dye: "mint" },
      is: { id: "flag" },
    });
  });

  it("takes out the thing its slot holds when it is tapped again, whatever its dye", () => {
    const tapped = tapThing(DRESSED, "topper", { id: "cherry" }, CAKE_RULES);

    expect(tapped).toStrictEqual({
      dressable: {
        flavor: "lemon",
        ribbon: { id: "bow" },
        stand: { id: "tray" },
        decorations: [],
      },
      was: { id: "cherry", dye: "mint" },
      is: undefined,
    });
  });

  it("puts a thing in place of another in a slot that must hold something", () => {
    const tapped = tapThing(DRESSED, "stand", { id: "plate" }, CAKE_RULES);

    expect(tapped?.dressable.stand).toStrictEqual({ id: "plate" });
  });

  it("refuses to take out the thing a slot that must hold something holds", () => {
    const tapped = tapThing(DRESSED, "stand", { id: "tray" }, CAKE_RULES);

    expect(tapped).toBeNull();
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(DRESSED);

    tapThing(DRESSED, "topper", { id: "flag" }, CAKE_RULES);

    expect(DRESSED).toStrictEqual(before);
  });
});

describe("clearSlot", () => {
  it("takes out the thing a slot holds, leaving the rest of the dressable as it is", () => {
    const cleared = clearSlot(DRESSED, "ribbon", CAKE_RULES);

    expect(cleared).toStrictEqual({
      dressable: {
        flavor: "lemon",
        topper: { id: "cherry", dye: "mint" },
        stand: { id: "tray" },
        decorations: [],
      },
      was: { id: "bow" },
      is: undefined,
    });
  });

  it("does nothing to a slot that holds nothing", () => {
    const cleared = clearSlot(PLAIN_CAKE, "ribbon", CAKE_RULES);

    expect(cleared).toBeNull();
  });

  it("refuses to clear a slot that must hold something", () => {
    const cleared = clearSlot(DRESSED, "stand", CAKE_RULES);

    expect(cleared).toBeNull();
  });

  it("takes rules that would leave bare a slot the dressable's type requires only past the type check", () => {
    const loose = { ...CAKE_RULES, stand: { must: false } };

    // @ts-expect-error A cake can't be without its stand.
    const cleared = clearSlot(DRESSED, "stand", loose);

    expect(cleared?.dressable).not.toHaveProperty("stand");
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(DRESSED);

    clearSlot(DRESSED, "ribbon", CAKE_RULES);

    expect(DRESSED).toStrictEqual(before);
  });
});

describe("dyeOf", () => {
  it("returns the dye a thing was given", () => {
    expect(dyeOf({ id: "bow", dye: "mint" }, CAKE_THINGS)).toBe("mint");
  });

  it("returns the dye a thing comes in where it was given none", () => {
    expect(dyeOf({ id: "bow" }, CAKE_THINGS)).toBe("berry");
  });
});

describe("dyeShown", () => {
  it("returns the dye a thing was given where it is the thing placed", () => {
    expect(dyeShown("bow", { id: "bow", dye: "mint" }, CAKE_THINGS)).toBe(
      "mint",
    );
  });

  it("returns a thing's own dye where another is placed in its slot", () => {
    expect(dyeShown("bow", { id: "lace", dye: "mint" }, CAKE_THINGS)).toBe(
      "berry",
    );
  });

  it("returns a thing's own dye where nothing is placed in its slot", () => {
    expect(dyeShown("bow", undefined, CAKE_THINGS)).toBe("berry");
  });
});

describe("withDye", () => {
  it("gives a thing a dye, keeping the rest of it", () => {
    const candle: OnCake = { id: "candle", lit: true };

    expect(withDye(candle, "berry", CAKE_THINGS)).toStrictEqual({
      id: "candle",
      lit: true,
      dye: "berry",
    });
  });

  it("leaves the dye out where a thing is given its own", () => {
    const candle: OnCake = { id: "candle", dye: "mint", lit: true };

    expect(withDye(candle, "lemon", CAKE_THINGS)).toStrictEqual({
      id: "candle",
      lit: true,
    });
  });
});

describe("dyeSlot", () => {
  it("gives a slot's thing a dye, saying the dye it showed", () => {
    const dyed = dyeSlot(DRESSED, "ribbon", "cocoa", CAKE_THINGS);

    expect(dyed).toStrictEqual({
      dressable: { ...DRESSED, ribbon: { id: "bow", dye: "cocoa" } },
      was: "berry",
      is: "cocoa",
    });
  });

  it("gives a dyed thing another dye", () => {
    const dyed = dyeSlot(DRESSED, "topper", "lemon", CAKE_THINGS);

    expect(dyed).toStrictEqual({
      dressable: { ...DRESSED, topper: { id: "cherry", dye: "lemon" } },
      was: "mint",
      is: "lemon",
    });
  });

  it("leaves the dye out where a thing is dyed back its own", () => {
    const dyed = dyeSlot(DRESSED, "topper", "berry", CAKE_THINGS);

    expect(dyed?.dressable.topper).toStrictEqual({ id: "cherry" });
  });

  it("keeps what else a game keeps of the thing", () => {
    const lit: Cake = { ...PLAIN_CAKE, topper: { id: "candle", lit: true } };

    const dyed = dyeSlot(lit, "topper", "berry", CAKE_THINGS);

    expect(dyed?.dressable.topper).toStrictEqual({
      id: "candle",
      lit: true,
      dye: "berry",
    });
  });

  it("does nothing to a slot that holds nothing", () => {
    const dyed = dyeSlot(PLAIN_CAKE, "topper", "mint", CAKE_THINGS);

    expect(dyed).toBeNull();
  });

  it("does nothing where the thing shows its own dye already", () => {
    const dyed = dyeSlot(DRESSED, "ribbon", "berry", CAKE_THINGS);

    expect(dyed).toBeNull();
  });

  it("does nothing where the thing shows the dye it was given already", () => {
    const dyed = dyeSlot(DRESSED, "topper", "mint", CAKE_THINGS);

    expect(dyed).toBeNull();
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(DRESSED);

    dyeSlot(DRESSED, "topper", "lemon", CAKE_THINGS);

    expect(DRESSED).toStrictEqual(before);
  });
});
