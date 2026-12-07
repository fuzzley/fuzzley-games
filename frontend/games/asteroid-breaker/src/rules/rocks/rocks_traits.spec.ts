import {
  kindsLoggedOn,
  loggedOn,
  wholeRocks,
} from "../../testing/field_picture";
import { coverOf } from "../../testing/numbers";
import { RADIANS_PER_DEGREE, TURN } from "../angles";
import { ROCK_KINDS } from "../catalog/rocks";
import { stepsIn } from "../stepper";
import { type Place, across } from "../torus";
import { CHIP_SPREAD, ROCK_RADIUS } from "../tuning";
import { type Rock, addRock, hitRock, rockHitRadius } from "./rocks";
import {
  SEEDS,
  type SpecField,
  lay,
  rockField,
  stepFor,
} from "./testing/rock_field";

/** A sliver under the smallest a reach is measured to. */
const SLIVER = 1e-6;

/** The volatile rock's blast. */
const BLAST = ROCK_KINDS.volatile.traits[0];

/** The iron-rinded boulder's plates: how many of its first held hits knock one off. */
const PLATES = ROCK_KINDS.ironclad.traits[0];

/** The reach of the blast a storm boulder vents. */
const VENT = ROCK_KINDS.stormheart.traits[0].reach;

/** Returns the steps, counted from now, that a field's blasts go off in, over a number of steps. */
function blastSteps(field: SpecField, steps: number): number[] {
  const at: number[] = [];
  for (let step = 1; step <= steps; step++) {
    const before = kindsLoggedOn(field).length;
    stepFor(field, 1);
    if (kindsLoggedOn(field).slice(before).includes("blast")) at.push(step);
  }
  return at;
}

/**
 * Returns how far off straight away from the ship, in degrees, the stone a
 * crumbling boulder knocks off flies, the boulder laid at a place across
 * and hit on a field from a seed, away being the heading that points so.
 */
function chipOffAway(
  seed: number,
  ship: Place,
  x: number,
  away: number,
): number {
  const field = rockField({ seed, ship });
  hitRock(field, lay(field, "crumbling", "boulder", x, 20), 1, 0);
  const piece = wholeRocks(field).find(({ size }) => size === "medium");
  if (piece === undefined) throw new Error("No piece came off.");
  const heading = Math.atan2(piece.vy, piece.vx);
  return across(away, heading, TURN) / RADIANS_PER_DEGREE;
}

/**
 * Returns a field with a large stone beside a large volatile rock, nothing
 * moving while a spec steps it at a pace of 0.
 */
function stoneBesideVolatile(): {
  field: SpecField;
  volatile: Rock;
  stone: Rock;
} {
  const field = rockField({ seed: 5 });
  const volatile = lay(field, "volatile", "large", 20, 20);
  const stone = lay(field, "stone", "large", 23, 24);
  return { field, volatile, stone };
}

/**
 * Returns a field with two large volatile rocks, broken in the same step,
 * and a large stone between them, whose pieces only the nearer one's blast
 * would reach, laid in an order.
 */
function blastsAround(order: "nearer first" | "farther first"): SpecField {
  const field = rockField();
  const nearer = { x: 20, y: 20 };
  const farther = { x: 35, y: 20 };
  const [first, second] =
    order === "nearer first" ? [nearer, farther] : [farther, nearer];
  const volatiles = [first, second].map((at) =>
    lay(field, "volatile", "large", at.x, at.y),
  );
  lay(field, "stone", "large", 27, 20);
  for (const volatile of volatiles) hitRock(field, volatile, 1, 0);
  return field;
}

/**
 * Returns a field at its cap with two large volatile rocks, broken in the
 * same step, each with a large rock in its reach alone, laid in an order:
 * an ice rock by one and a stone by the other.
 */
function blastsAtTheCap(order: "ice's first" | "stone's first"): SpecField {
  const field = rockField({ cap: 4 });
  const byIce = { x: 10, y: 20 };
  const byStone = { x: 40, y: 20 };
  const [first, second] =
    order === "ice's first" ? [byIce, byStone] : [byStone, byIce];
  const volatiles = [first, second].map((at) =>
    lay(field, "volatile", "large", at.x, at.y),
  );
  lay(field, "ice", "large", byIce.x + 4, byIce.y);
  lay(field, "stone", "large", byStone.x + 4, byStone.y);
  for (const volatile of volatiles) hitRock(field, volatile, 1, 0);
  return field;
}

/** Returns the velocities of a field's whole stones. */
function stonesFlying(field: SpecField): number[][] {
  return wholeRocks(field)
    .filter((rock) => rock.kind === "stone")
    .map((rock) => [rock.vx, rock.vy]);
}

describe("a rock that blasts", () => {
  it("goes off its beat after it breaks", () => {
    const field = rockField();
    hitRock(field, lay(field, "volatile", "large"), 1, 0);

    expect(blastSteps(field, 40)).toEqual([stepsIn(BLAST.delayMs)]);
  });

  it("keeps its slot while it waits to go off", () => {
    const field = rockField({ cap: 1 });
    hitRock(field, lay(field, "volatile", "large"), 1, 0);
    stepFor(field, stepsIn(BLAST.delayMs) - 1);

    const waiting = addRock(field, "stone", "large", 36, 20, 0);

    expect(waiting).toBeNull();
  });

  it("frees its slot as it goes off", () => {
    const field = rockField({ cap: 1 });
    hitRock(field, lay(field, "volatile", "large"), 1, 0);
    stepFor(field, stepsIn(BLAST.delayMs));

    const laid = addRock(field, "stone", "large", 36, 20, 0);

    expect(laid).not.toBeNull();
  });

  it("logs its blast at its place, with its reach", () => {
    const field = rockField();
    hitRock(field, lay(field, "volatile", "medium", 10, 30), 1, 0);

    stepFor(field, stepsIn(BLAST.delayMs));

    expect(loggedOn(field).at(-1)).toMatchObject({
      kind: "blast",
      x: 10,
      y: 30,
      rock: "volatile",
      size: "medium",
      reach: BLAST.reach.medium,
    });
  });

  it.each(["large", "medium"] as const)(
    "hits each whole rock its reach from a %s one touches, and no other",
    (size) => {
      const field = rockField();
      const touch = BLAST.reach[size] + rockHitRadius("large");
      const volatile = lay(field, "volatile", size, 20, 20);
      const near = lay(field, "lodestone", "large", 20 + touch - SLIVER, 20);
      const far = lay(field, "lodestone", "large", 20, 20 + touch + SLIVER);
      hitRock(field, volatile, 1, 0);

      stepFor(field, stepsIn(BLAST.delayMs), 0);

      expect([near.hits, far.hits]).toEqual([
        ROCK_KINDS.lodestone.hits.large - 1,
        ROCK_KINDS.lodestone.hits.large,
      ]);
    },
  );

  it("reaches across the wrap", () => {
    const field = rockField();
    const volatile = lay(field, "volatile", "large", 1, 20);
    const across = lay(field, "lodestone", "large", 71, 20);
    hitRock(field, volatile, 1, 0);

    stepFor(field, stepsIn(BLAST.delayMs), 0);

    expect(across.hits).toBe(ROCK_KINDS.lodestone.hits.large - 1);
  });

  it("reaches the pieces a hit laid the step before it goes off", () => {
    const field = rockField();
    const volatile = lay(field, "volatile", "large", 20, 20);
    const stone = lay(field, "stone", "large", 22, 20);
    hitRock(field, volatile, 1, 0);
    stepFor(field, stepsIn(BLAST.delayMs) - 1, 0);
    hitRock(field, stone, 1, 0);

    stepFor(field, 1, 0);

    expect(wholeRocks(field).map((piece) => piece.size)).toEqual([
      "small",
      "small",
      "small",
      "small",
    ]);
  });

  it("hits the rocks it reaches, not the pieces it breaks them into", () => {
    const field = rockField();
    const volatile = lay(field, "volatile", "large", 20, 20);
    lay(field, "stone", "large", 22, 20);
    hitRock(field, volatile, 1, 0);

    stepFor(field, stepsIn(BLAST.delayMs), 0);

    expect(wholeRocks(field).map((piece) => piece.size)).toEqual([
      "medium",
      "medium",
    ]);
  });

  it("pushes what it breaks away from it, as a hit from its side would", () => {
    const struck = stoneBesideVolatile();
    hitRock(struck.field, struck.stone, 3, 4);
    const blasted = stoneBesideVolatile();
    hitRock(blasted.field, blasted.volatile, 1, 0);

    stepFor(blasted.field, stepsIn(BLAST.delayMs), 0);

    expect(stonesFlying(blasted.field)).toEqual(stonesFlying(struck.field));
  });

  it("sets off another, which goes off a beat later", () => {
    const field = rockField();
    const first = lay(field, "volatile", "large", 20, 20);
    lay(field, "volatile", "large", 24, 20);
    hitRock(field, first, 1, 0);
    const beat = stepsIn(BLAST.delayMs);

    const steps = blastSteps(field, 3 * beat);

    expect(steps).toEqual([beat, 2 * beat]);
  });

  it("hits only what its own reach touches, whatever a blast before it reached", () => {
    const field = rockField();
    const first = lay(field, "volatile", "large", 20, 20);
    lay(field, "volatile", "large", 27, 20);
    lay(field, "lodestone", "large", 14, 20);
    hitRock(field, first, 1, 0);

    stepFor(field, 2 * stepsIn(BLAST.delayMs), 0);

    expect(
      wholeRocks(field).map((rock) => [rock.kind, rock.size, rock.hits]),
    ).toEqual([["lodestone", "large", ROCK_KINDS.lodestone.hits.large - 1]]);
  });

  it("holds its slot through its blast, so what it breaks at the cap splits into fewer", () => {
    const field = rockField({ cap: 2 });
    const volatile = lay(field, "volatile", "large", 20, 20);
    lay(field, "stone", "large", 22, 20);
    hitRock(field, volatile, 1, 0);

    stepFor(field, stepsIn(BLAST.delayMs), 0);

    expect(wholeRocks(field).map((piece) => piece.size)).toEqual(["medium"]);
  });

  it.each(["nearer first", "farther first"] as const)(
    "hits the same rocks from blasts in one step, laid %s",
    (order) => {
      const field = blastsAround(order);

      stepFor(field, stepsIn(BLAST.delayMs), 0);

      expect(wholeRocks(field).map((piece) => piece.size)).toEqual([
        "medium",
        "medium",
      ]);
    },
  );
});

describe("blasts going off together", () => {
  it.each(["ice's first", "stone's first"] as const)(
    "hold their slots through each other's, laid %s",
    (order) => {
      const field = blastsAtTheCap(order);

      stepFor(field, stepsIn(BLAST.delayMs), 0);

      expect(
        wholeRocks(field)
          .map((piece) => `${piece.kind} ${piece.size}`)
          .sort(),
      ).toEqual(["ice medium", "stone medium"]);
    },
  );
});

describe("a rock that rings", () => {
  it("rings as it holds a hit", () => {
    const field = rockField();

    hitRock(field, lay(field, "iron", "large"), 1, 0);

    expect(kindsLoggedOn(field)).toEqual(["hit", "rung"]);
  });

  it("doesn't ring as it breaks", () => {
    const field = rockField();

    hitRock(field, lay(field, "iron", "small"), 1, 0);

    expect(kindsLoggedOn(field)).toEqual(["broken", "scored"]);
  });

  it("logs its ring at its place, with its kind, size and slot", () => {
    const field = rockField();
    lay(field, "stone", "large", 30, 30);
    const rock = lay(field, "iron", "medium", 10, 30);

    hitRock(field, rock, 1, 0);

    expect(loggedOn(field).at(-1)).toMatchObject({
      kind: "rung",
      x: 10,
      y: 30,
      rock: "iron",
      size: "medium",
      slot: rock.slot,
    });
  });
});

describe("a rock that gives", () => {
  it("lets a pickup go as it breaks, whatever the chance", () => {
    const field = rockField({ pool: ["spread"] });

    hitRock(field, lay(field, "crystal", "medium"), 1, 0);

    expect([kindsLoggedOn(field), wholeRocks(field).length]).toEqual([
      ["broken", "scored", "dropped"],
      ROCK_KINDS.crystal.splits.count,
    ]);
  });

  it("lets none go as a blow that smashes breaks it, its pieces flying as ever", () => {
    const field = rockField({ pool: ["spread"] });

    hitRock(field, lay(field, "crystal", "medium"), 1, 0, "smashes");

    expect([kindsLoggedOn(field), wholeRocks(field).length]).toEqual([
      ["broken"],
      ROCK_KINDS.crystal.splits.count,
    ]);
  });

  it.each(["crumbling", "ironclad", "stormheart"] as const)(
    "lets as many go as it gives: two from a %s boulder",
    (kind) => {
      const field = rockField({ pool: ["spread"] });

      hitRock(field, lay(field, kind, "boulder"), 1, 0, "breaks");

      expect(
        kindsLoggedOn(field).filter((logged) => logged === "dropped"),
      ).toHaveLength(2);
    },
  );
});

describe("a boulder that chips", () => {
  it("knocks a medium stone off with each hit it holds, logged as shed", () => {
    const field = rockField();
    const boulder = lay(field, "crumbling", "boulder");

    hitRock(field, boulder, 1, 0);

    expect([
      kindsLoggedOn(field),
      wholeRocks(field).map(({ kind, size }) => `${kind} ${size}`),
    ]).toEqual([
      ["hit", "shed"],
      ["crumbling boulder", "stone medium"],
    ]);
  });

  it("knocks one off with each of the hits it holds, every one a crumbling boulder holds", () => {
    const field = rockField();
    const boulder = lay(field, "crumbling", "boulder");

    for (let hit = 1; hit < ROCK_KINDS.crumbling.hits.boulder; hit++) {
      hitRock(field, boulder, 1, 0);
    }

    expect(
      wholeRocks(field).filter(({ size }) => size === "medium"),
    ).toHaveLength(ROCK_KINDS.crumbling.hits.boulder - 1);
  });

  it("knocks an iron plate off with each of its first hits only, ringing with each", () => {
    const field = rockField();
    const boulder = lay(field, "ironclad", "boulder");

    for (let hit = 1; hit < ROCK_KINDS.ironclad.hits.boulder; hit++) {
      hitRock(field, boulder, 1, 0);
    }

    const logged = kindsLoggedOn(field);
    expect({
      plates: wholeRocks(field).filter(({ kind }) => kind === "iron").length,
      rung: logged.filter((kind) => kind === "rung").length,
      held: logged.filter((kind) => kind === "hit").length,
    }).toEqual({
      plates: PLATES.upTo,
      rung: PLATES.upTo,
      held: ROCK_KINDS.ironclad.hits.boulder - 1,
    });
  });

  it("rings before it knocks a plate off, as the plate comes away", () => {
    const field = rockField();

    hitRock(field, lay(field, "ironclad", "boulder"), 1, 0);

    expect(kindsLoggedOn(field)).toEqual(["hit", "rung", "shed"]);
  });

  it.each(["crumbling", "ironclad"] as const)(
    "knocks off pieces of its own whatever its wave names, a %s boulder",
    (kind) => {
      const field = rockField({ waveKind: "ice" });

      hitRock(field, lay(field, kind, "boulder"), 1, 0);

      expect(wholeRocks(field).map((rock) => rock.kind)).toEqual([
        kind,
        kind === "crumbling" ? "stone" : "iron",
      ]);
    },
  );

  it("lays its piece at its rim, flying straight out from its middle", () => {
    const field = rockField();
    const boulder = lay(field, "crumbling", "boulder", 30, 20);

    hitRock(field, boulder, 1, 0);

    const piece = wholeRocks(field).find(({ size }) => size === "medium");
    const outX = (piece?.x ?? 0) - 30;
    const outY = (piece?.y ?? 0) - 20;
    const sideways = outX * (piece?.vy ?? 0) - outY * (piece?.vx ?? 0);
    const along = outX * (piece?.vx ?? 0) + outY * (piece?.vy ?? 0);
    expect([Math.hypot(outX, outY), sideways, along > 0]).toEqual([
      expect.closeTo(ROCK_RADIUS.boulder),
      expect.closeTo(0),
      true,
    ]);
  });

  it.each([
    ["west", { x: 10, y: 20 }, 30, 0],
    ["south", { x: 30, y: 36 }, 30, -TURN / 4],
    ["east, across the wrap", { x: 2, y: 20 }, 60, TURN / 2],
  ] as const)(
    "knocks its piece off its far side from the ship, the ship to its %s",
    (_, ship, x, away) => {
      const offs = SEEDS.map((seed) => chipOffAway(seed, ship, x, away));

      expect(Math.max(...offs.map(Math.abs))).toBeLessThanOrEqual(
        CHIP_SPREAD / 2,
      );
    },
  );

  it("spreads its pieces across the whole of the spread", () => {
    const offs = SEEDS.map((seed) =>
      chipOffAway(seed, { x: 10, y: 20 }, 30, 0),
    );

    expect(
      coverOf(offs, { least: -CHIP_SPREAD / 2, most: CHIP_SPREAD / 2 }),
    ).toBeGreaterThan(0.9);
  });

  it("logs its piece shed at the piece's place, with its kind, size and slot", () => {
    const field = rockField();

    hitRock(field, lay(field, "ironclad", "boulder"), 1, 0);

    const piece = wholeRocks(field).find(({ kind }) => kind === "iron");
    expect(loggedOn(field).at(-1)).toMatchObject({
      kind: "shed",
      x: piece?.x,
      y: piece?.y,
      rock: "iron",
      size: "medium",
      slot: piece?.slot,
    });
  });

  it("holds the hit and knocks nothing off with every slot taken", () => {
    const field = rockField({ cap: 1 });
    const boulder = lay(field, "crumbling", "boulder");

    hitRock(field, boulder, 1, 0);

    expect([kindsLoggedOn(field), boulder.hits]).toEqual([
      ["hit"],
      ROCK_KINDS.crumbling.hits.boulder - 1,
    ]);
  });
});

describe("a boulder that vents", () => {
  it("vents a blast of its reach as it holds a hit, logged at its place", () => {
    const field = rockField();

    hitRock(field, lay(field, "stormheart", "boulder", 10, 30), 1, 0);

    expect([kindsLoggedOn(field), loggedOn(field).at(-1)]).toEqual([
      ["hit", "vented"],
      expect.objectContaining({
        kind: "vented",
        x: 10,
        y: 30,
        rock: "stormheart",
        size: "boulder",
        reach: VENT,
      }),
    ]);
  });

  it("hits each whole rock its reach touches at once, and no other", () => {
    const field = rockField();
    const touch = VENT + rockHitRadius("large");
    const boulder = lay(field, "stormheart", "boulder", 20, 20);
    const near = lay(field, "lodestone", "large", 20 + touch - SLIVER, 20);
    const far = lay(field, "lodestone", "large", 20, 20 + touch + SLIVER);
    stepFor(field, 1, 0);

    hitRock(field, boulder, 1, 0);

    expect([near.hits, far.hits]).toEqual([
      ROCK_KINDS.lodestone.hits.large - 1,
      ROCK_KINDS.lodestone.hits.large,
    ]);
  });

  it("spares every boulder, itself and another in its reach", () => {
    const field = rockField();
    const boulder = lay(field, "stormheart", "boulder", 20, 20);
    const other = lay(field, "stormheart", "boulder", 24, 20);
    stepFor(field, 1, 0);

    hitRock(field, boulder, 1, 0);

    expect([boulder.hits, other.hits]).toEqual([
      ROCK_KINDS.stormheart.hits.boulder - 1,
      ROCK_KINDS.stormheart.hits.boulder,
    ]);
  });

  it("vents nothing as it breaks", () => {
    const field = rockField();

    hitRock(field, lay(field, "stormheart", "boulder"), 1, 0, "breaks");

    expect(kindsLoggedOn(field)).not.toContain("vented");
  });
});
