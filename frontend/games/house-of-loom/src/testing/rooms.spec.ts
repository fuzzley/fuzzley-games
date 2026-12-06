import { ROOM_THINGS } from "../rules/catalog/room_things";
import { ANSWERING_THINGS, answerOf, decorOf } from "./rooms";

describe("decorOf", () => {
  it("writes the guest room as a game starts it, with walls and a floor alone", () => {
    const decor = decorOf({ walls: "paint", floor: "boards" });

    expect(decor).toStrictEqual({
      walls: { id: "paint" },
      floor: { id: "boards" },
    });
  });

  it("places a thing in each spot, by its id or whole where it is dyed or lit", () => {
    const decor = decorOf({
      walls: { id: "tilesWall", dye: "teal" },
      floor: "checkers",
      window: "roundWindow",
      hanging: "mirror",
      above: { id: "pendant", lit: true },
      rug: "shag",
      big: "tub",
      corner: { id: "floorLamp", dye: "gold", lit: true },
    });

    expect(decor).toStrictEqual({
      walls: { id: "tilesWall", dye: "teal" },
      floor: { id: "checkers" },
      window: { id: "roundWindow" },
      hanging: { id: "mirror" },
      above: { id: "pendant", lit: true },
      rug: { id: "shag" },
      big: { id: "tub" },
      corner: { id: "floorLamp", dye: "gold", lit: true },
    });
  });

  it("leaves out each spot it fills with nothing", () => {
    const decor = decorOf({ walls: "paint", floor: "boards", rug: "shag" });

    expect(Object.keys(decor)).toEqual(["walls", "floor", "rug"]);
  });
});

describe("ANSWERING_THINGS", () => {
  it("lists each thing that answers a tap, with its spot and how it answers", () => {
    expect(ANSWERING_THINGS.slice(0, 2)).toEqual([
      {
        id: "squareWindow",
        spot: "window",
        answer: ROOM_THINGS.squareWindow.answer,
      },
      {
        id: "roundWindow",
        spot: "window",
        answer: ROOM_THINGS.roundWindow.answer,
      },
    ]);
  });

  it("leaves out the walls and the floors, which don't answer", () => {
    const spots = new Set(ANSWERING_THINGS.map((thing) => thing.spot));

    expect([spots.has("walls"), spots.has("floor"), spots.size]).toEqual([
      false,
      false,
      6,
    ]);
  });
});

describe("answerOf", () => {
  it("returns how a thing answers a tap", () => {
    expect(answerOf("sofa")).toBe(ROOM_THINGS.sofa.answer);
  });

  it("throws for a thing that doesn't answer a tap", () => {
    expect(() => answerOf("paint")).toThrow(RangeError);
  });
});
