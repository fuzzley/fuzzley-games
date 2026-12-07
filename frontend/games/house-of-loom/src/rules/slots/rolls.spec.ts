import { createRandom } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { DYE_IDS, type DyeId } from "../catalog/dyes";
import { ROOM_THINGS, type RoomThingId } from "../catalog/room_things";
import { SPOT_RULES, type SpotId } from "../catalog/spots";
import { type ThingId, WARDROBE } from "../catalog/wardrobe";
import type { Decor, Placed } from "../house/decor";
import {
  CLING_SPOTS,
  type ClingSpot,
  type Clung,
  type Look,
} from "../look/look";
import { WORN_RULES } from "../look/wear";
import { type Draws, type SlotsRoll, rollSlots, rollSpots } from "./rolls";

/** The room spots exercised by the `rollSlots()` specs: two optional spots and a required one. */
const SLOTS = ["corner", "rug", "walls"] as const satisfies readonly SpotId[];

/** A room spot exercised by the `rollSlots()` specs. */
type RollSpot = (typeof SLOTS)[number];

/** What the `rollSlots()` specs' player owns: two corners, one rug, and two walls. */
const OWNED_ROOM: readonly RoomThingId[] = [
  "floorLamp",
  "plant",
  "roundRug",
  "paint",
  "stripes",
];

/** What the `rollSlots()` specs draw from: what the player owns, any of the 12 dyes for a third of things. */
const ROOM_DRAWS: Draws<RoomThingId, DyeId> = {
  owned: OWNED_ROOM,
  catalog: ROOM_THINGS,
  dyes: DYE_IDS,
  dyed: 0.3,
};

/** A roll of each exercised room spot, more than half of those that may be bare filled. */
const EVERY_SLOT: SlotsRoll<Decor, RollSpot> = {
  slots: SLOTS,
  rules: SPOT_RULES,
  filled: 0.6,
};

/** A bare room: painted walls and floorboards, nothing else. */
const BARE_ROOM: Decor = {
  walls: { id: "paint" },
  floor: { id: "boards" },
};

/** A room with striped walls, floorboards, a round rug and a teal plant in the corner. */
const FURNISHED: Decor = {
  walls: { id: "stripes" },
  floor: { id: "boards" },
  rug: { id: "roundRug" },
  corner: { id: "plant", dye: "teal" },
};

/** Describes a room whose corner thing must be lit. */
interface LitDecor extends Decor {
  readonly corner?: Placed & { readonly lit: true };
}

/** The first 3 places in the fur, for small-capacity `rollSpots()` tests. */
const THREE_SPOTS: readonly ClingSpot[] = CLING_SPOTS.slice(0, 3);

/** What the `rollSpots()` specs' player owns: three clingers. */
const OWNED_CLINGERS: readonly ThingId[] = ["daisy", "leaf", "star"];

/** What the `rollSpots()` specs draw from: three clingers, any of the 12 dyes for a third of them. */
const CLINGER_DRAWS: Draws<ThingId, DyeId> = {
  owned: OWNED_CLINGERS,
  catalog: WARDROBE,
  dyes: DYE_IDS,
  dyed: 0.3,
};

/** Describes numbers handed out as a random's, in turn, and how many are left. */
interface Dice {
  readonly random: () => number;
  readonly left: () => number;
}

/** Returns dice that hand out the numbers given, in turn, and throw once every one is drawn. */
function diceOf(...numbers: number[]): Dice {
  let drawn = 0;
  return {
    random: () => itemAt(numbers, drawn++),
    left: () => numbers.length - drawn,
  };
}

/** Returns what the `rollSlots()` specs' player owns without the things of a spot. */
function roomDrawsWithout(spot: SpotId): Draws<RoomThingId, DyeId> {
  return {
    ...ROOM_DRAWS,
    owned: OWNED_ROOM.filter((id) => ROOM_THINGS[id].slot !== spot),
  };
}

/** Returns a roll of one room spot alone. */
function rollOf(slot: RollSpot): SlotsRoll<Decor, RollSpot> {
  return { ...EVERY_SLOT, slots: [slot] };
}

/** Returns a clinger stuck in one of the first 3 places, by its number in their order, dyed where a dye is given. */
function stuck(id: ThingId, place: number, dye?: DyeId): Clung {
  return {
    id,
    ...(dye === undefined ? {} : { dye }),
    ...itemAt(THREE_SPOTS, place),
  };
}

describe("rollSlots", () => {
  it("fills a slot that may be bare by the roll's share, with a thing drawn from those owned of it, in its own dye", () => {
    const dice = diceOf(0.59, 0.6, 0.3);

    const rolled = rollSlots(
      BARE_ROOM,
      rollOf("corner"),
      ROOM_DRAWS,
      dice.random,
    );

    expect(rolled).toStrictEqual({ ...BARE_ROOM, corner: { id: "plant" } });
  });

  it("leaves bare a slot that may be bare past the roll's share, drawing nothing more for it", () => {
    const dice = diceOf(0.6);

    const rolled = rollSlots(
      FURNISHED,
      rollOf("corner"),
      ROOM_DRAWS,
      dice.random,
    );

    expect([rolled, dice.left()]).toStrictEqual([
      {
        walls: { id: "stripes" },
        floor: { id: "boards" },
        rug: { id: "roundRug" },
      },
      0,
    ]);
  });

  it("gives a thing, by the share of things dyed, a dye drawn from the dyes", () => {
    const dice = diceOf(0.1, 0, 0.29, 0.5);

    const rolled = rollSlots(
      BARE_ROOM,
      rollOf("corner"),
      ROOM_DRAWS,
      dice.random,
    );

    expect(rolled.corner).toStrictEqual({ id: "floorLamp", dye: "teal" });
  });

  it("leaves out a dye drawn that is the thing's own", () => {
    const dice = diceOf(0.1, 0, 0.29, 0.2);

    const rolled = rollSlots(
      BARE_ROOM,
      rollOf("corner"),
      ROOM_DRAWS,
      dice.random,
    );

    expect(rolled.corner).toStrictEqual({ id: "floorLamp" });
  });

  it("fills a slot that must hold something, drawing no share for it", () => {
    const dice = diceOf(0.5, 0.9);

    const rolled = rollSlots(
      BARE_ROOM,
      rollOf("walls"),
      ROOM_DRAWS,
      dice.random,
    );

    expect([rolled.walls, dice.left()]).toStrictEqual([{ id: "stripes" }, 0]);
  });

  it("leaves a slot that must hold something as it is where nothing of it is owned, drawing nothing for it", () => {
    const dice = diceOf();

    const rolled = rollSlots(
      FURNISHED,
      rollOf("walls"),
      roomDrawsWithout("walls"),
      dice.random,
    );

    expect(rolled).toStrictEqual(FURNISHED);
  });

  it("leaves bare a slot that may be bare where nothing of it is owned, its share drawn all the same", () => {
    const dice = diceOf(0.1);

    const rolled = rollSlots(
      FURNISHED,
      rollOf("rug"),
      roomDrawsWithout("rug"),
      dice.random,
    );

    expect([rolled.rug, dice.left()]).toStrictEqual([undefined, 0]);
  });

  it("rolls the slots it names in their order, leaving every other as it is", () => {
    const dice = diceOf(0.9, 0.1, 0.9, 0.5);
    const roll = { ...EVERY_SLOT, slots: ["rug", "corner"] } as const;

    const rolled = rollSlots(FURNISHED, roll, ROOM_DRAWS, dice.random);

    expect(rolled).toStrictEqual({
      walls: { id: "stripes" },
      floor: { id: "boards" },
      corner: { id: "plant" },
    });
  });

  it("leaves non-slot fields of a dressable as they were", () => {
    const look: Look = {
      cut: "curly",
      dye: "gold",
      pattern: "spots",
      second: "pink",
      charge: 2,
      hat: { id: "beanie" },
      clingers: [stuck("star", 0)],
      backdrop: "beach",
    };
    const dice = diceOf(0.1, 0, 0.9);
    const draws: Draws<ThingId, DyeId> = {
      owned: ["crown"],
      catalog: WARDROBE,
      dyes: DYE_IDS,
      dyed: 0.3,
    };

    const rolled = rollSlots(
      look,
      { slots: ["hat"], rules: WORN_RULES, filled: 0.6 },
      draws,
      dice.random,
    );

    expect(rolled).toStrictEqual({ ...look, hat: { id: "crown" } });
  });

  it("reads what is owned once a roll, so it may be handed as an iterator, read once", () => {
    const dice = diceOf(0.1, 0, 0.9, 0.1, 0, 0.9);
    const roll = { ...EVERY_SLOT, slots: ["corner", "rug"] } as const;

    const rolled = rollSlots(
      BARE_ROOM,
      roll,
      { ...ROOM_DRAWS, owned: OWNED_ROOM.values() },
      dice.random,
    );

    expect(rolled).toStrictEqual({
      ...BARE_ROOM,
      corner: { id: "floorLamp" },
      rug: { id: "roundRug" },
    });
  });

  it("dresses each slot only with a thing owned of it, over many seeded rolls", () => {
    const random = createRandom(7919);

    const rolls = Array.from({ length: 200 }, () =>
      rollSlots(BARE_ROOM, EVERY_SLOT, ROOM_DRAWS, random),
    );

    const worn = rolls.flatMap((decor) =>
      SLOTS.flatMap((slot) => {
        const placed = decor[slot];
        return placed === undefined ? [] : [{ slot, id: placed.id }];
      }),
    );
    expect(
      worn.filter(
        ({ slot, id }) =>
          !OWNED_ROOM.includes(id) || ROOM_THINGS[id].slot !== slot,
      ),
    ).toStrictEqual([]);
  });

  it("draws a slot that must hold something from every thing owned of it, over many seeded rolls", () => {
    const random = createRandom(7919);

    const rolls = Array.from({ length: 200 }, () =>
      rollSlots(BARE_ROOM, EVERY_SLOT, ROOM_DRAWS, random),
    );

    expect(new Set(rolls.map((decor) => decor.walls.id))).toStrictEqual(
      new Set(["paint", "stripes"]),
    );
  });

  it("takes a dressable whose slots' things must have more than an id and a dye only past the type check", () => {
    const lit: LitDecor = {
      walls: { id: "paint" },
      floor: { id: "boards" },
    };
    const dice = diceOf(0.1, 0, 0.9);

    // @ts-expect-error A lit decor's corner must say it is lit.
    const rolled = rollSlots(lit, rollOf("corner"), ROOM_DRAWS, dice.random);

    expect(rolled.corner).not.toHaveProperty("lit");
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(FURNISHED);

    rollSlots(FURNISHED, EVERY_SLOT, ROOM_DRAWS, createRandom(1));

    expect(FURNISHED).toStrictEqual(before);
  });
});

describe("rollSpots", () => {
  const roll = { places: THREE_SPOTS, most: 2 };

  it("sticks from none up to the most it sticks, drawn first, each clinger in the next place", () => {
    const dice = diceOf(0.99, 0, 0.5, 0.5, 0.1, 0);

    const clingers = rollSpots(roll, CLINGER_DRAWS, dice.random);

    expect([clingers, dice.left()]).toStrictEqual([
      [stuck("daisy", 0), stuck("leaf", 1, "blue")],
      0,
    ]);
  });

  it("sticks none where it draws none, drawing nothing more", () => {
    const dice = diceOf(0.3);

    const clingers = rollSpots(roll, CLINGER_DRAWS, dice.random);

    expect([clingers, dice.left()]).toStrictEqual([[], 0]);
  });

  it("may stick a kind more than once", () => {
    const dice = diceOf(0.99, 0, 0.9, 0, 0.9);

    const clingers = rollSpots(roll, CLINGER_DRAWS, dice.random);

    expect(clingers).toStrictEqual([stuck("daisy", 0), stuck("daisy", 1)]);
  });

  it("sticks no more clingers than there are places", () => {
    const dice = diceOf(0.99, 0, 0.9, 0.4, 0.9, 0.9, 0.9);

    const clingers = rollSpots(
      { ...roll, most: 5 },
      CLINGER_DRAWS,
      dice.random,
    );

    expect([clingers, dice.left()]).toStrictEqual([
      [stuck("daisy", 0), stuck("leaf", 1), stuck("star", 2)],
      0,
    ]);
  });

  it("sticks none where no clinger is owned, ignoring non-clinger things", () => {
    const dice = diceOf(0.99);

    const clingers = rollSpots(
      roll,
      { ...CLINGER_DRAWS, owned: ["beanie", "scarf"] },
      dice.random,
    );

    expect([clingers, dice.left()]).toStrictEqual([[], 0]);
  });
});
