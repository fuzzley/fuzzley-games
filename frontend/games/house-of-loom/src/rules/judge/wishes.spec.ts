import { designPart } from "../../testing/design_files";
import {
  LOOK_WISH_KINDS,
  type LookWish,
  ROOM_WISH_ASKS,
  type RoomWish,
} from "./wishes";

describe("LOOK_WISH_KINDS", () => {
  it("lists the sketch's 31 kinds of a look's wish, in its order", () => {
    const sketch = designPart(
      "sketch/rules.mjs",
      ' * @typedef {{kind: "slot"',
      " */",
    );

    expect(LOOK_WISH_KINDS).toHaveLength(31);
    expect(LOOK_WISH_KINDS).toEqual(
      [...sketch.matchAll(/kind: "(\w+)"/g)].map(([, kind]) => kind),
    );
  });

  it("names every kind of LookWish", () => {
    expectTypeOf<LookWish["kind"]>().toEqualTypeOf<
      (typeof LOOK_WISH_KINDS)[number]
    >();
  });
});

describe("ROOM_WISH_ASKS", () => {
  it("lists the sketch's 8 things a room's wish asks, in its order", () => {
    const sketch = designPart(
      "requests/guests.mjs",
      ' * @typedef {{ask: "spot"',
      " */",
    );

    expect(ROOM_WISH_ASKS).toHaveLength(8);
    expect(ROOM_WISH_ASKS).toEqual(
      [...sketch.matchAll(/ask: "(\w+)"/g)].map(([, ask]) => ask),
    );
  });

  it("names everything a RoomWish asks", () => {
    expectTypeOf<RoomWish["ask"]>().toEqualTypeOf<
      (typeof ROOM_WISH_ASKS)[number]
    >();
  });
});
