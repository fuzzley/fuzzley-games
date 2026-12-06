import {
  LOOK_WISH_KINDS,
  type LookWish,
  ROOM_WISH_ASKS,
  type RoomWish,
} from "./wishes";

describe("LOOK_WISH_KINDS", () => {
  it("lists all 31 kinds of a look's wish, in order", () => {
    expect(LOOK_WISH_KINDS).toHaveLength(31);
    expect(LOOK_WISH_KINDS).toEqual([
      "slot",
      "bare",
      "item",
      "style",
      "both",
      "notStyle",
      "only",
      "place",
      "clingers",
      "furDye",
      "wornDye",
      "notDye",
      "match",
      "matchFur",
      "allSame",
      "rainbow",
      "charge",
      "notCharge",
      "pattern",
      "newCut",
      "newDye",
      "newFur",
      "dropped",
      "allNew",
      "newPlace",
      "atMost",
      "atLeast",
      "full",
      "copyThings",
      "copyFur",
      "copyPlace",
    ]);
  });

  it("names every kind of LookWish", () => {
    expectTypeOf<LookWish["kind"]>().toEqualTypeOf<
      (typeof LOOK_WISH_KINDS)[number]
    >();
  });
});

describe("ROOM_WISH_ASKS", () => {
  it("lists all 8 things a room's wish asks, in order", () => {
    expect(ROOM_WISH_ASKS).toHaveLength(8);
    expect(ROOM_WISH_ASKS).toEqual([
      "spot",
      "bare",
      "thing",
      "style",
      "noStyle",
      "dye",
      "sameDye",
      "full",
    ]);
  });

  it("names everything a RoomWish asks", () => {
    expectTypeOf<RoomWish["ask"]>().toEqualTypeOf<
      (typeof ROOM_WISH_ASKS)[number]
    >();
  });
});
