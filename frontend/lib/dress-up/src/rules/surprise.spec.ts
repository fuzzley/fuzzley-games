import { createRandom } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import {
  CAKE_DYES,
  CAKE_RULES,
  CAKE_SLOTS,
  CAKE_SPOTS,
  CAKE_THINGS,
  type Cake,
  type CakeDye,
  type CakeSlot,
  type CakeThingId,
  type Decoration,
  type OnCake,
  PLAIN_CAKE,
} from "../testing/made_up/cake";
import {
  type Draws,
  type SlotsRoll,
  drawFrom,
  rollSlots,
  rollSpots,
} from "./surprise";

/** What the specs' player owns: neither the flag, the lace nor the heart. */
const OWNED: readonly CakeThingId[] = [
  "candle",
  "cherry",
  "bow",
  "plate",
  "tray",
  "rose",
  "leaf",
  "pearl",
];

/** What the specs' rolls draw from: what the player owns, any of the cake's dyes for a third of things. */
const DRAWS: Draws<CakeThingId, CakeDye> = {
  owned: OWNED,
  catalog: CAKE_THINGS,
  dyes: CAKE_DYES,
  dyed: 0.3,
};

/** A roll of each of the cake's slots, more than half of those that may be bare filled. */
const EVERY_SLOT: SlotsRoll<Cake, CakeSlot> = {
  slots: ["topper", "ribbon", "stand"],
  rules: CAKE_RULES,
  filled: 0.6,
};

/** A lemon cake on a tray, wearing a cherry dyed mint and a bow. */
const DRESSED: Cake = {
  flavor: "lemon",
  topper: { id: "cherry", dye: "mint" },
  ribbon: { id: "bow" },
  stand: { id: "tray" },
  decorations: [],
};

/** Describes a made-up cake whose topper must say whether it is iced. */
interface IcedCake extends Cake {
  readonly topper?: OnCake & { readonly iced: boolean };
}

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

/** Returns what the specs' player owns but the things of a slot. */
function drawsWithout(slot: string): Draws<CakeThingId, CakeDye> {
  return {
    ...DRAWS,
    owned: OWNED.filter((id) => CAKE_THINGS[id].slot !== slot),
  };
}

/** Returns a roll of one of the cake's slots alone. */
function rollOf(slot: CakeSlot): SlotsRoll<Cake, CakeSlot> {
  return { ...EVERY_SLOT, slots: [slot] };
}

/** Returns a decoration stuck in one of the made-up cake's places, by the place's number in their order, dyed where a dye is given. */
function stuck(id: CakeThingId, place: number, dye?: CakeDye): Decoration {
  return {
    id,
    ...(dye === undefined ? {} : { dye }),
    ...itemAt(CAKE_SPOTS, place),
  };
}

describe("rollSlots", () => {
  it("fills a slot that may be bare by the roll's share, with a thing drawn from those owned of it, in its own dye", () => {
    const dice = diceOf(0.59, 0.6, 0.3);

    const rolled = rollSlots(PLAIN_CAKE, rollOf("topper"), DRAWS, dice.random);

    expect(rolled).toStrictEqual({ ...PLAIN_CAKE, topper: { id: "cherry" } });
  });

  it("leaves bare a slot that may be bare past the roll's share, drawing nothing more for it", () => {
    const dice = diceOf(0.6);

    const rolled = rollSlots(DRESSED, rollOf("topper"), DRAWS, dice.random);

    expect([rolled, dice.left()]).toStrictEqual([
      {
        flavor: "lemon",
        ribbon: { id: "bow" },
        stand: { id: "tray" },
        decorations: [],
      },
      0,
    ]);
  });

  it("gives a thing, by the share of things dyed, a dye drawn from the dyes", () => {
    const dice = diceOf(0.1, 0, 0.29, 0.6);

    const rolled = rollSlots(PLAIN_CAKE, rollOf("topper"), DRAWS, dice.random);

    expect(rolled.topper).toStrictEqual({ id: "candle", dye: "mint" });
  });

  it("leaves out a dye drawn that is the thing's own", () => {
    const dice = diceOf(0.1, 0, 0.29, 0.4);

    const rolled = rollSlots(PLAIN_CAKE, rollOf("topper"), DRAWS, dice.random);

    expect(rolled.topper).toStrictEqual({ id: "candle" });
  });

  it("fills a slot that must hold something, drawing no share for it", () => {
    const dice = diceOf(0.5, 0.9);

    const rolled = rollSlots(PLAIN_CAKE, rollOf("stand"), DRAWS, dice.random);

    expect([rolled.stand, dice.left()]).toStrictEqual([{ id: "tray" }, 0]);
  });

  it("leaves a slot that must hold something as it is where nothing of it is owned, drawing nothing for it", () => {
    const dice = diceOf();

    const rolled = rollSlots(
      DRESSED,
      rollOf("stand"),
      drawsWithout("stand"),
      dice.random,
    );

    expect(rolled).toStrictEqual(DRESSED);
  });

  it("leaves bare a slot that may be bare where nothing of it is owned, its share drawn all the same", () => {
    const dice = diceOf(0.1);

    const rolled = rollSlots(
      DRESSED,
      rollOf("ribbon"),
      drawsWithout("ribbon"),
      dice.random,
    );

    expect([rolled.ribbon, dice.left()]).toStrictEqual([undefined, 0]);
  });

  it("rolls the slots it names in their order, leaving every other and what is no slot's as it is", () => {
    const dice = diceOf(0.9, 0.1, 0.9, 0.5);
    const roll = { ...EVERY_SLOT, slots: ["ribbon", "topper"] } as const;

    const rolled = rollSlots(DRESSED, roll, DRAWS, dice.random);

    expect(rolled).toStrictEqual({
      flavor: "lemon",
      topper: { id: "cherry" },
      stand: { id: "tray" },
      decorations: [],
    });
  });

  it("reads what is owned once a roll, so it may be handed as an iterator, read once", () => {
    const dice = diceOf(0.1, 0, 0.9, 0.1, 0, 0.9);
    const roll = { ...EVERY_SLOT, slots: ["topper", "ribbon"] } as const;

    const rolled = rollSlots(
      PLAIN_CAKE,
      roll,
      { ...DRAWS, owned: OWNED.values() },
      dice.random,
    );

    expect(rolled).toStrictEqual({
      ...PLAIN_CAKE,
      topper: { id: "candle" },
      ribbon: { id: "bow" },
    });
  });

  it("dresses each slot only with a thing owned of it, over many seeded rolls", () => {
    const random = createRandom(7919);

    const rolls = Array.from({ length: 200 }, () =>
      rollSlots(PLAIN_CAKE, EVERY_SLOT, DRAWS, random),
    );

    const worn = rolls.flatMap((cake) =>
      CAKE_SLOTS.flatMap((slot) => {
        const placed = cake[slot];
        return placed === undefined ? [] : [{ slot, id: placed.id }];
      }),
    );
    expect(
      worn.filter(
        ({ slot, id }) => !OWNED.includes(id) || CAKE_THINGS[id].slot !== slot,
      ),
    ).toStrictEqual([]);
  });

  it("draws a slot that must hold something from every thing owned of it, over many seeded rolls", () => {
    const random = createRandom(7919);

    const rolls = Array.from({ length: 200 }, () =>
      rollSlots(PLAIN_CAKE, EVERY_SLOT, DRAWS, random),
    );

    expect(new Set(rolls.map((cake) => cake.stand.id))).toStrictEqual(
      new Set(["plate", "tray"]),
    );
  });

  it("takes a dressable whose slots' things must have more than an id and a dye only past the type check", () => {
    const iced: IcedCake = {
      flavor: "vanilla",
      stand: { id: "plate" },
      decorations: [],
    };
    const dice = diceOf(0.1, 0, 0.9);

    // @ts-expect-error An iced cake's topper must say whether it is iced.
    const rolled = rollSlots(iced, rollOf("topper"), DRAWS, dice.random);

    expect(rolled.topper).not.toHaveProperty("iced");
  });

  it("leaves the dressable it is handed as it was", () => {
    const before = structuredClone(DRESSED);

    rollSlots(DRESSED, EVERY_SLOT, DRAWS, createRandom(1));

    expect(DRESSED).toStrictEqual(before);
  });
});

describe("rollSpots", () => {
  const roll = { slot: "decorations", places: CAKE_SPOTS, most: 2 };

  it("sticks from none up to the most it sticks, drawn first, each thing in the next place", () => {
    const dice = diceOf(0.99, 0, 0.5, 0.5, 0.1, 0);

    const things = rollSpots(roll, DRAWS, dice.random);

    expect([things, dice.left()]).toStrictEqual([
      [stuck("rose", 0), stuck("leaf", 1, "cream")],
      0,
    ]);
  });

  it("sticks none where it draws none, drawing nothing more", () => {
    const dice = diceOf(0.3);

    const things = rollSpots(roll, DRAWS, dice.random);

    expect([things, dice.left()]).toStrictEqual([[], 0]);
  });

  it("may stick a kind more than once", () => {
    const dice = diceOf(0.99, 0, 0.9, 0, 0.9);

    const things = rollSpots(roll, DRAWS, dice.random);

    expect(things).toStrictEqual([stuck("rose", 0), stuck("rose", 1)]);
  });

  it("sticks no more things than there are places", () => {
    const dice = diceOf(0.99, 0, 0.9, 0.4, 0.9, 0.9, 0.9);

    const things = rollSpots({ ...roll, most: 5 }, DRAWS, dice.random);

    expect([things, dice.left()]).toStrictEqual([
      [stuck("rose", 0), stuck("leaf", 1), stuck("pearl", 2)],
      0,
    ]);
  });

  it("sticks none where nothing of the slot is owned", () => {
    const dice = diceOf(0.99);

    const things = rollSpots(roll, drawsWithout("decorations"), dice.random);

    expect(things).toStrictEqual([]);
  });
});

describe("drawFrom", () => {
  it("draws the item as far along the list as the random's number says", () => {
    expect(drawFrom(["a", "b", "c", "d"], diceOf(0.5).random)).toBe("c");
  });

  it("throws a RangeError for an empty list", () => {
    expect(() => drawFrom([], diceOf(0.5).random)).toThrow(RangeError);
  });
});
