import { createXorshift } from "@fz/core/random";
import { canonicalDigest } from "../../testing/digest";
import surprise from "../../testing/fixtures/surprise.json";
import { decorOf } from "../../testing/rooms";
import { ROOM_THING_IDS, type RoomThingId } from "../catalog/room_things";
import { START } from "../catalog/start";
import { surpriseRoom } from "./surprise";

/** A room painted, on boards, with a lit lamp above and a sofa. */
const LIT = decorOf({
  walls: "paint",
  floor: "boards",
  above: { id: "pendant", lit: true },
  big: "sofa",
});

/** What the specs' player owns of the house: its walls and floor, a lamp, a sofa and a cactus. */
const FEW: ReadonlySet<RoomThingId> = new Set([
  "paint",
  "boards",
  "pendant",
  "sofa",
  "cactus",
]);

/** The 100 deterministic seeds rolled in the pinned surprise-room fixtures. */
const SEEDS = Array.from({ length: 100 }, (_, at) => 7919 * at + 13);

/** Returns a random that always gives the same number. */
function always(number: number): () => number {
  return () => number;
}

describe("surpriseRoom", () => {
  it("rolls the first 3 rooms from every room thing as pinned", () => {
    const rolled = SEEDS.slice(0, 3).map(
      (seed) =>
        surpriseRoom(LIT, new Set(ROOM_THING_IDS), createXorshift(seed)).decor,
    );

    expect(rolled).toStrictEqual(surprise.room.sampleAll);
  });

  it("rolls the first 3 rooms from the starting room things as pinned", () => {
    const rolled = SEEDS.slice(0, 3).map(
      (seed) =>
        surpriseRoom(LIT, new Set(START.roomThings), createXorshift(seed))
          .decor,
    );

    expect(rolled).toStrictEqual(surprise.room.sampleStart);
  });

  it.each([
    ["every room thing", new Set(ROOM_THING_IDS), surprise.room.all100],
    [
      "the room things a game starts with",
      new Set(START.roomThings),
      surprise.room.start100,
    ],
    [
      "the room things a game starts with, owned in another order",
      new Set([...START.roomThings].reverse()),
      surprise.room.start100,
    ],
  ])(
    "rolls 100 seeded rooms to their pinned digest from %s",
    (_, owned, pinned) => {
      const rolled = SEEDS.map(
        (seed) => surpriseRoom(LIT, owned, createXorshift(seed)).decor,
      );

      expect({ count: rolled.length, sha256: canonicalDigest(rolled) }).toEqual(
        pinned,
      );
    },
  );

  it("fills a spot from what is owned of it, in its own dye where the roll gives none", () => {
    expect(surpriseRoom(LIT, FEW, always(0.5)).decor).toStrictEqual(
      decorOf({
        walls: "paint",
        floor: "boards",
        above: "pendant",
        big: "sofa",
        corner: "cactus",
      }),
    );
  });

  it("puts each lamp in dark", () => {
    expect(surpriseRoom(LIT, FEW, always(0.5)).decor.above).toStrictEqual({
      id: "pendant",
    });
  });

  it("gives a thing a dye drawn from the 12 by the roll's share", () => {
    expect(surpriseRoom(LIT, FEW, always(0.1)).decor.big).toStrictEqual({
      id: "sofa",
      dye: "coral",
    });
  });

  it("leaves bare each spot the roll doesn't fill, and fills the walls and the floor always", () => {
    expect(surpriseRoom(LIT, FEW, always(0.9)).decor).toStrictEqual(
      decorOf({ walls: "paint", floor: "boards" }),
    );
  });

  it("says the room it made over and the room it made", () => {
    const rolled = surpriseRoom(LIT, FEW, always(0.9));

    expect(rolled.change).toStrictEqual({
      kind: "decor",
      how: "surprise",
      was: LIT,
      is: rolled.decor,
    });
  });

  it("leaves the room handed as it was", () => {
    const before = structuredClone(LIT);

    surpriseRoom(LIT, FEW, always(0.5));

    expect(LIT).toStrictEqual(before);
  });
});
