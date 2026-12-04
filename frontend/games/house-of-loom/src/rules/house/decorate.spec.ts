import { type ShortDecor, decorOf } from "../../testing/rooms";
import { ROOM_THINGS } from "../catalog/room_things";
import {
  answerTap,
  answersTap,
  clearSpot,
  placeThing,
  tintSpot,
} from "./decorate";

/** The bare room every room's walls and floor start a spec from. */
const BARE: ShortDecor = { walls: "paint", floor: "boards" };

describe("placeThing", () => {
  it("puts a thing in its spot, in its own dye", () => {
    const decor = decorOf(BARE);

    expect(placeThing(decor, "sofa")).toStrictEqual({
      decor: decorOf({ ...BARE, big: "sofa" }),
      change: {
        kind: "place",
        spot: "big",
        was: undefined,
        is: { id: "sofa" },
      },
    });
  });

  it("puts a thing in place of what its spot held, which leaves with its dye and its light", () => {
    const lamp = { id: "floorLamp", dye: "teal", lit: true } as const;
    const decor = decorOf({ ...BARE, corner: lamp });

    expect(placeThing(decor, "cactus")).toStrictEqual({
      decor: decorOf({ ...BARE, corner: "cactus" }),
      change: {
        kind: "place",
        spot: "corner",
        was: lamp,
        is: { id: "cactus" },
      },
    });
  });

  it("takes a thing out where its spot holds it, whatever its dye and its light", () => {
    const lamp = { id: "pendant", dye: "coral", lit: true } as const;
    const decor = decorOf({ ...BARE, above: lamp, rug: "shag" });

    expect(placeThing(decor, "pendant")).toStrictEqual({
      decor: decorOf({ ...BARE, rug: "shag" }),
      change: { kind: "place", spot: "above", was: lamp, is: undefined },
    });
  });

  it.each([
    ["walls", "dots", "paint"],
    ["floor", "carpet", "boards"],
  ] as const)("swaps the %s", (spot, id, was) => {
    const placed = placeThing(decorOf(BARE), id);

    expect(placed?.decor[spot]).toStrictEqual({ id });
    expect(placed?.change).toMatchObject({ was: { id: was }, is: { id } });
  });

  it.each(["paint", "boards"] as const)(
    "leaves the room as it was for the %s it has, which can't be taken out",
    (id) => {
      expect(placeThing(decorOf(BARE), id)).toBeNull();
    },
  );
});

describe("clearSpot", () => {
  it("empties a spot, as its shelf's Nothing does", () => {
    const decor = decorOf({ ...BARE, rug: { id: "runner", dye: "gold" } });

    expect(clearSpot(decor, "rug")).toStrictEqual({
      decor: decorOf(BARE),
      change: {
        kind: "place",
        spot: "rug",
        was: { id: "runner", dye: "gold" },
        is: undefined,
      },
    });
  });

  it("leaves a bare spot as it was", () => {
    expect(clearSpot(decorOf(BARE), "window")).toBeNull();
  });

  it("empties its own spot alone", () => {
    const decor = decorOf({ ...BARE, rug: "shag", corner: "cactus" });

    expect(clearSpot(decor, "corner")?.decor).toStrictEqual(
      decorOf({ ...BARE, rug: "shag" }),
    );
  });

  it.each(["walls", "floor"] as const)("never empties the %s", (spot) => {
    expect(clearSpot(decorOf(BARE), spot)).toBeNull();
  });
});

describe("tintSpot", () => {
  it("dyes a spot's thing", () => {
    const decor = decorOf({ ...BARE, big: "bed" });

    expect(tintSpot(decor, "big", "gold")).toStrictEqual({
      decor: decorOf({ ...BARE, big: { id: "bed", dye: "gold" } }),
      change: { kind: "tint", spot: "big", was: "violet", is: "gold" },
    });
  });

  it("dyes the walls and the floor", () => {
    const tinted = tintSpot(decorOf(BARE), "walls", "teal");

    expect(tinted?.decor).toStrictEqual(
      decorOf({ ...BARE, walls: { id: "paint", dye: "teal" } }),
    );
  });

  it("leaves out a dye that is the thing's own", () => {
    const decor = decorOf({ ...BARE, rug: { id: "shag", dye: "pink" } });

    const tinted = tintSpot(decor, "rug", ROOM_THINGS.shag.dye);

    expect(tinted?.decor.rug).toStrictEqual({ id: "shag" });
    expect(tinted?.change).toMatchObject({ was: "pink", is: "cotton" });
  });

  it("keeps a lamp lit as it dyes it", () => {
    const decor = decorOf({ ...BARE, corner: { id: "floorLamp", lit: true } });

    expect(tintSpot(decor, "corner", "blue")?.decor.corner).toStrictEqual({
      id: "floorLamp",
      dye: "blue",
      lit: true,
    });
  });

  it("leaves a thing that shows the dye already as it was", () => {
    const decor = decorOf({ ...BARE, rug: { id: "shag", dye: "pink" } });

    expect(tintSpot(decor, "rug", "pink")).toBeNull();
  });

  it("dyes nothing in a bare spot", () => {
    expect(tintSpot(decorOf(BARE), "corner", "pink")).toBeNull();
  });
});

describe("answerTap", () => {
  it("has a thing answer as the catalog says, the room as it was", () => {
    const decor = decorOf({ ...BARE, big: "sofa" });

    const answered = answerTap(decor, "big");

    expect(answered).toStrictEqual({
      decor,
      change: {
        kind: "answer",
        spot: "big",
        thing: "sofa",
        answer: ROOM_THINGS.sofa.answer,
        lit: undefined,
      },
    });
    expect(answered?.decor).toBe(decor);
  });

  it("turns a lamp's light on, and keeps it on", () => {
    const decor = decorOf({ ...BARE, above: { id: "pendant", dye: "teal" } });

    expect(answerTap(decor, "above")).toStrictEqual({
      decor: decorOf({
        ...BARE,
        above: { id: "pendant", dye: "teal", lit: true },
      }),
      change: {
        kind: "answer",
        spot: "above",
        thing: "pendant",
        answer: ROOM_THINGS.pendant.answer,
        lit: true,
      },
    });
  });

  it("turns a lit lamp's light off, keeping its dye", () => {
    const decor = decorOf({
      ...BARE,
      corner: { id: "jackLantern", dye: "teal", lit: true },
    });

    const answered = answerTap(decor, "corner");

    expect(answered?.decor).toStrictEqual(
      decorOf({ ...BARE, corner: { id: "jackLantern", dye: "teal" } }),
    );
    expect(answered?.change).toMatchObject({ lit: false });
  });

  it.each(["walls", "floor"] as const)(
    "has the %s, which don't answer, do nothing",
    (spot) => {
      expect(answerTap(decorOf(BARE), spot)).toBeNull();
    },
  );

  it("has a bare spot do nothing", () => {
    expect(answerTap(decorOf(BARE), "rug")).toBeNull();
  });
});

describe("answersTap", () => {
  it("says a thing that answers a tap does", () => {
    expect(answersTap(decorOf({ ...BARE, big: "sofa" }), "big")).toBe(true);
  });

  it.each(["walls", "floor"] as const)(
    "says the %s, which don't answer, don't",
    (spot) => {
      expect(answersTap(decorOf(BARE), spot)).toBe(false);
    },
  );

  it("says a bare spot doesn't", () => {
    expect(answersTap(decorOf(BARE), "rug")).toBe(false);
  });
});

describe("the room handed", () => {
  it("is left as it was", () => {
    const decor = decorOf({
      ...BARE,
      above: { id: "chandelier", lit: true },
      big: "sofa",
    });
    const before = structuredClone(decor);

    placeThing(decor, "bed");
    clearSpot(decor, "big");
    tintSpot(decor, "big", "gold");
    answerTap(decor, "above");

    expect(decor).toStrictEqual(before);
  });
});
