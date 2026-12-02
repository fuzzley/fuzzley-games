import { isRecord } from "@fz/core/json";
import { designCall } from "../../testing/design_files";
import { decorOf } from "../../testing/rooms";
import { DYE_IDS } from "../catalog/dyes";
import {
  ROOM_THINGS,
  ROOM_THING_IDS,
  type RoomThingId,
} from "../catalog/room_things";
import { SPOT_IDS } from "../catalog/spots";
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

/** Returns a random that always gives the same number. */
function always(number: number): () => number {
  return () => number;
}

/** Returns whether a value is a function, which a spec may call with nothing. */
function isCallable(value: unknown): value is () => unknown {
  return typeof value === "function";
}

/** Returns the design's own seeded random for a seed, which its Surprise me rolls with. */
async function designRandom(seed: number): Promise<() => number> {
  const random = await designCall("art/kit.mjs", "seeded", seed);
  if (!isCallable(random)) throw new TypeError("The design has no random.");
  return () => {
    const next = random();
    if (typeof next !== "number") {
      throw new TypeError("The design's random gave no number.");
    }
    return next;
  };
}

/** Returns a room the design's Surprise me rolls from what is owned, each thing written as the game writes it: a dye that is its own left out. */
async function designRoll(
  owned: ReadonlySet<RoomThingId>,
  seed: number,
): Promise<Readonly<Record<string, unknown>>> {
  const random = await designRandom(seed);
  const rolled = await designCall(
    "sketch/house.mjs",
    "randomDecor",
    owned,
    random,
    DYE_IDS,
  );
  const spots = isRecord(rolled) ? rolled : {};
  return Object.fromEntries(
    SPOT_IDS.flatMap((spot) => {
      const placed = spots[spot];
      if (!isRecord(placed)) return [];
      const id = ROOM_THING_IDS.find((each) => each === placed["id"]);
      if (id === undefined) return [[spot, placed]];
      const own = placed["dye"] === ROOM_THINGS[id].dye;
      return [[spot, own ? { id } : placed]];
    }),
  );
}

describe("surpriseRoom", () => {
  it.each([
    ["every room thing", new Set(ROOM_THING_IDS)],
    ["the room things a game starts with", new Set(START.roomThings)],
    [
      "the room things a game starts with, owned in another order",
      new Set([...START.roomThings].reverse()),
    ],
  ])(
    "rolls each room as the design's Surprise me does, draw for draw, from %s",
    async (_, owned) => {
      const seeds = Array.from({ length: 100 }, (__, at) => 7919 * at + 13);
      const design = await Promise.all(
        seeds.map((seed) => designRoll(owned, seed)),
      );
      const randoms = await Promise.all(seeds.map(designRandom));

      const rolled = randoms.map(
        (random) => surpriseRoom(LIT, owned, random).decor,
      );

      expect(rolled).toStrictEqual(design);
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
