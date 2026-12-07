import { ROOM_THINGS } from "../catalog/room_things";
import { SPOT_RULES } from "../catalog/spots";
import type { Decor, Placed } from "../house/decor";
import type { Look } from "../look/look";
import { WORN_RULES } from "../look/wear";
import {
  clearSlot,
  dyeOf,
  dyeShown,
  dyeSlot,
  tapThing,
  withDye,
} from "./slots";

/** A bare room: painted walls and floorboards, nothing else. */
const BARE_ROOM: Decor = {
  walls: { id: "paint" },
  floor: { id: "boards" },
};

/** A look with non-slot fur, clingers and backdrop fields beside a worn hat. */
const DRESSED_LOOK: Look = {
  cut: "curly",
  dye: "gold",
  pattern: "spots",
  charge: 2,
  hat: { id: "beanie" },
  clingers: [],
  backdrop: "beach",
};
/** A room with striped walls, floorboards, a round rug and a teal plant in the corner. */
const FURNISHED: Decor = {
  walls: { id: "stripes" },
  floor: { id: "boards" },
  rug: { id: "roundRug" },
  corner: { id: "plant", dye: "teal" },
};

describe("tapThing", () => {
  it("puts a thing in a bare slot as it is handed", () => {
    const tapped = tapThing(
      BARE_ROOM,
      "corner",
      { id: "floorLamp" },
      SPOT_RULES,
    );

    expect(tapped).toStrictEqual({
      dressable: { ...BARE_ROOM, corner: { id: "floorLamp" } },
      was: undefined,
      is: { id: "floorLamp" },
    });
  });

  it("puts a thing in place of the one its slot holds, leaving the rest of the dressable as it is", () => {
    const tapped = tapThing(FURNISHED, "corner", { id: "cactus" }, SPOT_RULES);

    expect(tapped).toStrictEqual({
      dressable: { ...FURNISHED, corner: { id: "cactus" } },
      was: { id: "plant", dye: "teal" },
      is: { id: "cactus" },
    });
  });

  it("takes out the thing its slot holds when it is tapped again, whatever its dye", () => {
    const tapped = tapThing(FURNISHED, "corner", { id: "plant" }, SPOT_RULES);

    expect(tapped).toStrictEqual({
      dressable: {
        walls: { id: "stripes" },
        floor: { id: "boards" },
        rug: { id: "roundRug" },
      },
      was: { id: "plant", dye: "teal" },
      is: undefined,
    });
  });

  it("puts a thing in place of another in a slot that must hold something", () => {
    const tapped = tapThing(FURNISHED, "walls", { id: "paint" }, SPOT_RULES);

    expect(tapped?.dressable.walls).toStrictEqual({ id: "paint" });
  });

  it("refuses to take out the thing a slot that must hold something holds", () => {
    const tapped = tapThing(FURNISHED, "walls", { id: "stripes" }, SPOT_RULES);

    expect(tapped).toBeNull();
  });

  it("leaves non-slot fields untouched when swapping a slot", () => {
    const tapped = tapThing(DRESSED_LOOK, "hat", { id: "crown" }, WORN_RULES);

    expect(tapped?.dressable).toStrictEqual({
      ...DRESSED_LOOK,
      hat: { id: "crown" },
    });
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(FURNISHED);

    tapThing(FURNISHED, "corner", { id: "cactus" }, SPOT_RULES);

    expect(FURNISHED).toStrictEqual(before);
  });
});

describe("clearSlot", () => {
  it("takes out the thing a slot holds, leaving the rest of the dressable as it is", () => {
    const cleared = clearSlot(FURNISHED, "rug", SPOT_RULES);

    expect(cleared).toStrictEqual({
      dressable: {
        walls: { id: "stripes" },
        floor: { id: "boards" },
        corner: { id: "plant", dye: "teal" },
      },
      was: { id: "roundRug" },
      is: undefined,
    });
  });

  it("does nothing to a slot that holds nothing", () => {
    const cleared = clearSlot(BARE_ROOM, "rug", SPOT_RULES);

    expect(cleared).toBeNull();
  });

  it("refuses to clear a slot that must hold something", () => {
    const cleared = clearSlot(FURNISHED, "walls", SPOT_RULES);

    expect(cleared).toBeNull();
  });

  it("takes rules that would leave bare a slot the dressable's type requires only past the type check", () => {
    const loose = { ...SPOT_RULES, walls: { must: false } };

    // @ts-expect-error A room can't be without its walls.
    const cleared = clearSlot(FURNISHED, "walls", loose);

    expect(cleared?.dressable).not.toHaveProperty("walls");
  });

  it("leaves non-slot fields untouched when clearing a slot", () => {
    const cleared = clearSlot(DRESSED_LOOK, "hat", WORN_RULES);

    expect(cleared?.dressable).toStrictEqual({
      cut: "curly",
      dye: "gold",
      pattern: "spots",
      charge: 2,
      clingers: [],
      backdrop: "beach",
    });
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(FURNISHED);

    clearSlot(FURNISHED, "rug", SPOT_RULES);

    expect(FURNISHED).toStrictEqual(before);
  });
});

describe("dyeOf", () => {
  it("returns the dye a thing was given", () => {
    expect(dyeOf({ id: "roundRug", dye: "teal" }, ROOM_THINGS)).toBe("teal");
  });

  it("returns the dye a thing comes in where it was given none", () => {
    expect(dyeOf({ id: "roundRug" }, ROOM_THINGS)).toBe("coral");
  });
});

describe("dyeShown", () => {
  it("returns the dye a thing was given where it is the thing placed", () => {
    expect(
      dyeShown("roundRug", { id: "roundRug", dye: "teal" }, ROOM_THINGS),
    ).toBe("teal");
  });

  it("returns a thing's own dye where another is placed in its slot", () => {
    expect(
      dyeShown("roundRug", { id: "braided", dye: "teal" }, ROOM_THINGS),
    ).toBe("coral");
  });

  it("returns a thing's own dye where nothing is placed in its slot", () => {
    expect(dyeShown("roundRug", undefined, ROOM_THINGS)).toBe("coral");
  });
});

describe("withDye", () => {
  it("gives a thing a dye, keeping the rest of it", () => {
    const lamp: Placed = { id: "floorLamp", lit: true };

    expect(withDye(lamp, "coral", ROOM_THINGS)).toStrictEqual({
      id: "floorLamp",
      lit: true,
      dye: "coral",
    });
  });

  it("leaves the dye out where a thing is given its own", () => {
    const lamp: Placed = { id: "floorLamp", dye: "teal", lit: true };

    expect(withDye(lamp, "gold", ROOM_THINGS)).toStrictEqual({
      id: "floorLamp",
      lit: true,
    });
  });
});

describe("dyeSlot", () => {
  it("gives a slot's thing a dye, saying the dye it showed", () => {
    const dyed = dyeSlot(FURNISHED, "rug", "cocoa", ROOM_THINGS);

    expect(dyed).toStrictEqual({
      dressable: { ...FURNISHED, rug: { id: "roundRug", dye: "cocoa" } },
      was: "coral",
      is: "cocoa",
    });
  });

  it("gives a dyed thing another dye", () => {
    const dyed = dyeSlot(FURNISHED, "corner", "gold", ROOM_THINGS);

    expect(dyed).toStrictEqual({
      dressable: { ...FURNISHED, corner: { id: "plant", dye: "gold" } },
      was: "teal",
      is: "gold",
    });
  });

  it("leaves the dye out where a thing is dyed back its own", () => {
    const dyed = dyeSlot(FURNISHED, "corner", "green", ROOM_THINGS);

    expect(dyed?.dressable.corner).toStrictEqual({ id: "plant" });
  });

  it("keeps what else a game keeps of the thing", () => {
    const lit: Decor = {
      ...BARE_ROOM,
      corner: { id: "floorLamp", lit: true },
    };

    const dyed = dyeSlot(lit, "corner", "coral", ROOM_THINGS);

    expect(dyed?.dressable.corner).toStrictEqual({
      id: "floorLamp",
      lit: true,
      dye: "coral",
    });
  });

  it("does nothing to a slot that holds nothing", () => {
    const dyed = dyeSlot(BARE_ROOM, "corner", "teal", ROOM_THINGS);

    expect(dyed).toBeNull();
  });

  it("does nothing where the thing shows its own dye already", () => {
    const dyed = dyeSlot(FURNISHED, "rug", "coral", ROOM_THINGS);

    expect(dyed).toBeNull();
  });

  it("does nothing where the thing shows the dye it was given already", () => {
    const dyed = dyeSlot(FURNISHED, "corner", "teal", ROOM_THINGS);

    expect(dyed).toBeNull();
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(FURNISHED);

    dyeSlot(FURNISHED, "corner", "gold", ROOM_THINGS);

    expect(FURNISHED).toStrictEqual(before);
  });
});
