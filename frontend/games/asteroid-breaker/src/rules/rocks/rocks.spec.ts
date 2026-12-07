import {
  kindsLoggedOn,
  loggedOn,
  speedOf,
  wholeRocks,
} from "../../testing/field_picture";
import { coverOf, outside } from "../../testing/numbers";
import { RADIANS_PER_DEGREE, TURN } from "../angles";
import {
  ROCK_KINDS,
  ROCK_SIZES,
  type RockKindId,
  type RockSize,
} from "../catalog/rocks";
import { lastFewOn } from "../field/fill";
import { stepsIn } from "../stepper";
import {
  PIECE_PUSH,
  PIECE_TURN,
  ROCK_RADIUS,
  ROCK_SPEED,
  ROCK_SPIN,
  STATIC_MOST,
} from "../tuning";
import {
  ROCK_OUTLINES,
  type Rock,
  addRock,
  createRocks,
  hitRock,
  isLastFew,
  rockHitRadius,
  rocksLeft,
  tuneRockSpeed,
} from "./rocks";
import {
  FIELD,
  SEEDS,
  type SpecField,
  lay,
  rockField,
  stepFor,
} from "./testing/rock_field";

// Every speed, span and setting here is `tuning.ts`'s or the catalog's, as
// the ship's and the shots' specs take theirs.

/** The volatile rock's blast. */
const BLAST = ROCK_KINDS.volatile.traits[0];

/** Returns how far a rock's travel turns off a heading, in degrees, from −180 to 180. */
function degreesOff(heading: number, rock: Readonly<Rock>): number {
  const off = Math.atan2(rock.vy, rock.vx) - heading;
  return Math.atan2(Math.sin(off), Math.cos(off)) / RADIANS_PER_DEGREE;
}

/**
 * Returns the pieces a large stone flying a heading of 1 breaks into, hit with
 * no push, on a field from a seed.
 */
function piecesFrom(seed: number): Rock[] {
  const field = rockField({ seed });
  hitRock(field, lay(field, "stone", "large", 36, 20, 1), 0, 0);
  return wholeRocks(field);
}

/** Returns the velocities of the pieces a large ice rock breaks into, hit along a way. */
function iceSplitAlong(alongX: number, alongY: number): number[][] {
  const field = rockField({ seed: 3 });
  hitRock(field, lay(field, "ice", "large"), alongX, alongY);
  return wholeRocks(field).map((piece) => [piece.vx, piece.vy]);
}

describe("createRocks", () => {
  it("numbers each slot by its place", () => {
    expect(createRocks(3).map((rock) => rock.slot)).toEqual([0, 1, 2]);
  });

  it("makes a free slot for each rock the cap holds", () => {
    const rocks = createRocks(5);

    expect(rocks.map((rock) => rock.live)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});

describe("rocksLeft", () => {
  it("counts the rocks a field holds, one waiting to go off among them", () => {
    const field = rockField();
    lay(field, "stone", "large");
    hitRock(field, lay(field, "volatile", "large", 60, 20), 1, 0);

    const left = rocksLeft(field);

    expect(left).toBe(2);
  });

  it("counts none once the last has gone off", () => {
    const field = rockField();
    hitRock(field, lay(field, "volatile", "large"), 1, 0);
    stepFor(field, stepsIn(BLAST.delayMs));

    const left = rocksLeft(field);

    expect(left).toBe(0);
  });
});

describe("isLastFew", () => {
  /** Returns a field of so many whole stones, each in a slot of its own. */
  function stonesField(count: number): SpecField {
    const field = rockField({ cap: 12 });
    for (let i = 0; i < count; i++) lay(field, "stone", "large", i * 5);
    return field;
  }

  it("holds a field's whole rocks to be its last few while they are as many as its shape's, or fewer", () => {
    const few = lastFewOn(FIELD);

    expect(
      [few, few - 1, 0].map((count) => isLastFew(stonesField(count))),
    ).toEqual([true, true, true]);
  });

  it("holds one more than its shape's last few to be more than its last few", () => {
    const field = stonesField(lastFewOn(FIELD) + 1);

    expect(isLastFew(field)).toBe(false);
  });

  it("counts no rock broken and waiting to go off among them", () => {
    const field = stonesField(lastFewOn(FIELD));
    hitRock(field, lay(field, "volatile", "large", 60, 30), 1, 0);

    expect([rocksLeft(field), isLastFew(field)]).toEqual([
      lastFewOn(FIELD) + 1,
      true,
    ]);
  });
});

describe("rockHitRadius", () => {
  it.each(ROCK_SIZES)(
    "hits a %s rock within the radius it is drawn at, so a graze misses",
    (size) => {
      expect(rockHitRadius(size)).toBeLessThan(ROCK_RADIUS[size]);
    },
  );
});

describe("addRock", () => {
  it("lays a whole rock of a kind and size at a place, as a step ago, in the field's step", () => {
    const field = rockField();
    field.steps = 5;

    const rock = lay(field, "iron", "medium", 10, 30);

    expect(rock).toMatchObject({
      live: true,
      kind: "iron",
      size: "medium",
      x: 10,
      y: 30,
      lastX: 10,
      lastY: 30,
      hits: ROCK_KINDS.iron.hits.medium,
      laidAt: 5,
      goesOffAt: 0,
    });
  });

  it("lays a rock with its pass by the pod spent, as no near miss of the rock last in its slot", () => {
    const field = rockField();
    for (const slot of field.rocks) slot.pass = "near";

    const rock = lay(field, "stone", "large", 36, 20);

    expect(rock.pass).toBe("spent");
  });

  it("flies a rock along its heading", () => {
    const field = rockField();

    const rock = lay(field, "stone", "large", 36, 20, 2);

    expect(Math.atan2(rock.vy, rock.vx)).toBeCloseTo(2);
  });

  it("flies a rock at its size's speed, times its kind's", () => {
    const speeds = SEEDS.map((seed) =>
      speedOf(lay(rockField({ seed }), "ice", "large")),
    );

    expect(outside(speeds, ROCK_SPEED.large, ROCK_KINDS.ice.speed)).toEqual([]);
  });

  it("flies a rock at the field's rocks' speed too, as the debug menu tunes it", () => {
    const speeds = SEEDS.map((seed) =>
      speedOf(lay(rockField({ seed, rockSpeed: 1.5 }), "ice", "large")),
    );

    expect(
      outside(speeds, ROCK_SPEED.large, ROCK_KINDS.ice.speed * 1.5),
    ).toEqual([]);
  });

  it("draws a rock's speed from across its size's", () => {
    const speeds = SEEDS.map((seed) =>
      speedOf(lay(rockField({ seed }), "stone", "medium")),
    );

    expect(coverOf(speeds, ROCK_SPEED.medium)).toBeGreaterThan(0.9);
  });

  it("draws each of its kind and size's outlines", () => {
    const outlines = SEEDS.map(
      (seed) => lay(rockField({ seed }), "stone", "small").outline,
    );

    expect([...new Set(outlines)].sort()).toEqual(
      Array.from({ length: ROCK_OUTLINES }, (_, outline) => outline),
    );
  });

  it("turns a rock to a place within a turn", () => {
    const angles = SEEDS.map(
      (seed) => lay(rockField({ seed }), "stone", "small").angle,
    );

    expect(outside(angles, { least: 0, most: TURN })).toEqual([]);
    expect(coverOf(angles, { least: 0, most: TURN })).toBeGreaterThan(0.9);
  });

  it("spins a rock either way, at a speed from its span", () => {
    const spins = SEEDS.map(
      (seed) => lay(rockField({ seed }), "stone", "small").spin,
    );

    expect(outside(spins.map(Math.abs), ROCK_SPIN, RADIANS_PER_DEGREE)).toEqual(
      [],
    );
    expect(new Set(spins.map(Math.sign))).toEqual(new Set([-1, 1]));
  });

  it("lays a rock in the first free slot", () => {
    const field = rockField();
    hitRock(field, lay(field, "stone", "small"), 0, 0);

    const rock = lay(field, "stone", "large");

    expect(field.rocks.indexOf(rock)).toBe(0);
  });

  it("lays nothing once every slot is taken", () => {
    const field = rockField({ cap: 1 });
    lay(field, "stone", "large");

    expect(addRock(field, "stone", "large", 36, 20, 0)).toBeNull();
  });

  it("lays the same rock from the same seed and draws", () => {
    const rocks = [rockField({ seed: 7 }), rockField({ seed: 7 })].map(
      (field) => lay(field, "ice", "medium", 5, 6, 1),
    );

    expect(rocks[0]).toEqual(rocks[1]);
  });

  it("throws for a size the rock's kind doesn't come in", () => {
    const field = rockField();

    expect(() => addRock(field, "crystal", "small", 36, 20, 0)).toThrow(
      RangeError,
    );
  });
});

describe("tuneRockSpeed", () => {
  it("speeds the rocks in flight to a new speed at once", () => {
    const field = rockField();
    const rock = lay(field, "stone", "large", 36, 20, Math.PI / 3);
    const { vx, vy } = rock;

    tuneRockSpeed(field, 2);

    expect({ vx: rock.vx, vy: rock.vy, rockSpeed: field.rockSpeed }).toEqual({
      vx: vx * 2,
      vy: vy * 2,
      rockSpeed: 2,
    });
  });

  it("speeds them by the change from the speed in use", () => {
    const field = rockField({ rockSpeed: 2 });
    const rock = lay(field, "stone", "large");
    const { vx } = rock;

    tuneRockSpeed(field, 1);

    expect(rock.vx).toBeCloseTo(vx / 2);
  });
});

describe("hitRock", () => {
  it("takes a hit off a rock, which holds and flashes", () => {
    const field = rockField();
    const rock = lay(field, "lodestone", "large");

    const broke = hitRock(field, rock, 1, 0);

    expect([broke, rock.live, rock.hits, kindsLoggedOn(field)]).toEqual([
      false,
      true,
      ROCK_KINDS.lodestone.hits.large - 1,
      ["hit"],
    ]);
  });

  it("breaks a rock with its last hit", () => {
    const field = rockField();
    const rock = lay(field, "stone", "small");

    const broke = hitRock(field, rock, 1, 0);

    expect([broke, rock.live, kindsLoggedOn(field)]).toEqual([
      true,
      false,
      ["broken", "scored"],
    ]);
  });

  it("breaks a rock with hits to spare by a blow that breaks", () => {
    const field = rockField();
    const rock = lay(field, "iron", "small");
    rock.hits = 3;

    expect(hitRock(field, rock, 1, 0, "breaks")).toBe(true);
  });

  it("breaks a rock with hits to spare by a blow that smashes", () => {
    const field = rockField();
    const rock = lay(field, "iron", "small");
    rock.hits = 3;

    expect(hitRock(field, rock, 1, 0, "smashes")).toBe(true);
  });

  it("takes nothing from a rock that isn't whole", () => {
    const field = rockField();
    const rock = lay(field, "stone", "small");
    hitRock(field, rock, 1, 0);

    const broke = hitRock(field, rock, 1, 0);

    expect([broke, kindsLoggedOn(field)]).toEqual([
      false,
      ["broken", "scored"],
    ]);
  });

  it("logs a hit at the rock's place, with its kind and size", () => {
    const field = rockField();

    hitRock(field, lay(field, "iron", "large", 10, 30), 1, 0);

    expect(loggedOn(field)[0]).toMatchObject({
      kind: "hit",
      x: 10,
      y: 30,
      rock: "iron",
      size: "large",
    });
  });

  it("logs a hit with the slot of the rock that holds it, where it flashes", () => {
    const field = rockField();
    lay(field, "stone", "large", 30, 30);
    const rock = lay(field, "lodestone", "large", 10, 30);

    hitRock(field, rock, 1, 0);

    expect(loggedOn(field)[0]).toMatchObject({ kind: "hit", slot: rock.slot });
  });

  it("logs a break with the way the blow came, a share along each axis", () => {
    const field = rockField();

    hitRock(field, lay(field, "stone", "small", 10, 30), -3, 4);

    expect(loggedOn(field)[0]).toMatchObject({
      kind: "broken",
      wayX: -0.6,
      wayY: 0.8,
    });
  });

  it.each([
    ["×1", 0, 1],
    ["×3", 25, 3],
    ["full", STATIC_MOST, 4],
  ])(
    "logs a break with static's multiplier it scored at, at %s",
    (_, level, times) => {
      const field = rockField({ level });

      hitRock(field, lay(field, "stone", "small", 10, 30), 1, 0);

      expect(loggedOn(field)[0]).toMatchObject({ kind: "broken", times });
    },
  );

  it("logs a smashed rock's break, which scores nothing, at no multiplier", () => {
    const field = rockField({ level: 25 });

    hitRock(field, lay(field, "stone", "small", 10, 30), 1, 0, "smashes");

    expect(loggedOn(field).at(-1)).toMatchObject({ kind: "broken", times: 0 });
  });

  it("logs a break at the rock's place, with its kind and size", () => {
    const field = rockField();

    hitRock(field, lay(field, "ice", "small", 10, 30), 1, 0);

    expect(loggedOn(field)[0]).toMatchObject({
      kind: "broken",
      x: 10,
      y: 30,
      rock: "ice",
      size: "small",
    });
  });
});

describe("a broken rock's split", () => {
  it.each<[RockKindId, RockSize, RockKindId, RockSize, number]>([
    ["stone", "large", "stone", "medium", 2],
    ["crystal", "large", "stone", "medium", 2],
    ["ice", "medium", "ice", "small", 3],
    ["iron", "medium", "iron", "small", 2],
    ["lodestone", "large", "lodestone", "medium", 2],
    ["boulder", "boulder", "ice", "large", 3],
  ])(
    "breaks a %s %s rock into %s %s pieces",
    (kind, size, pieceKind, pieceSize, count) => {
      const field = rockField({ waveKind: "ice" });

      hitRock(field, lay(field, kind, size), 1, 0, "breaks");

      expect(
        wholeRocks(field).map((piece) => [piece.kind, piece.size]),
      ).toEqual(Array.from({ length: count }, () => [pieceKind, pieceSize]));
    },
  );

  it.each(["stone", "ice", "iron", "lodestone"] as const)(
    "breaks a small %s rock into nothing",
    (kind) => {
      const field = rockField();

      hitRock(field, lay(field, kind, "small"), 1, 0, "breaks");

      expect(wholeRocks(field)).toEqual([]);
    },
  );

  it("breaks a large rock that splits into nothing into nothing", () => {
    const field = rockField();

    hitRock(field, lay(field, "volatile", "large"), 1, 0);

    expect(wholeRocks(field)).toEqual([]);
  });

  it("sends the pieces from where the rock broke", () => {
    const field = rockField();

    hitRock(field, lay(field, "ice", "large", 10, 30), 1, 0);

    expect(wholeRocks(field).map((piece) => [piece.x, piece.y])).toEqual([
      [10, 30],
      [10, 30],
      [10, 30],
    ]);
  });

  it("turns each piece off the rock's travel by its span", () => {
    const offs = SEEDS.flatMap((seed) =>
      piecesFrom(seed).map((piece) => Math.abs(degreesOff(1, piece))),
    );

    expect(outside(offs, PIECE_TURN)).toEqual([]);
    expect(coverOf(offs, PIECE_TURN)).toBeGreaterThan(0.9);
  });

  it("turns two pieces to either side of the rock's travel", () => {
    const sides = SEEDS.map((seed) =>
      piecesFrom(seed).map((piece) => Math.sign(degreesOff(1, piece))),
    );

    expect(sides.filter(([first, second]) => first === second)).toEqual([]);
  });

  it("turns the first piece to either side, by the draw", () => {
    const firsts = SEEDS.map(
      (seed) =>
        piecesFrom(seed).map((piece) => Math.sign(degreesOff(1, piece)))[0],
    );

    expect(new Set(firsts)).toEqual(new Set([-1, 1]));
  });

  it("turns three pieces to one side, the other, then the first", () => {
    const field = rockField();

    hitRock(field, lay(field, "ice", "large", 36, 20, 1), 0, 0);

    const sides = wholeRocks(field).map((piece) =>
      Math.sign(degreesOff(1, piece)),
    );
    expect(sides).toEqual([sides[0], -(sides[0] ?? 0), sides[0]]);
  });

  it("flies the pieces at their size's speed, times their kind's", () => {
    const speeds = SEEDS.flatMap((seed) => {
      const field = rockField({ seed });
      hitRock(field, lay(field, "ice", "large"), 0, 0);
      return wholeRocks(field).map(speedOf);
    });

    expect(outside(speeds, ROCK_SPEED.medium, ROCK_KINDS.ice.speed)).toEqual(
      [],
    );
  });

  it.each([
    [3, 4],
    [30, 40],
  ])(
    "pushes the pieces along a hit that came along %d, %d",
    (alongX, alongY) => {
      const still = iceSplitAlong(0, 0);

      const pushed = iceSplitAlong(alongX, alongY);

      expect(pushed).toEqual(
        still.map(([vx = 0, vy = 0]): unknown[] => [
          expect.closeTo(vx + 0.6 * PIECE_PUSH),
          expect.closeTo(vy + 0.8 * PIECE_PUSH),
        ]),
      );
    },
  );

  it("splits a rock at the cap into one piece, in its own slot", () => {
    const field = rockField({ cap: 3 });
    const rock = lay(field, "stone", "large");
    lay(field, "iron", "large");
    lay(field, "iron", "large");

    hitRock(field, rock, 1, 0);

    expect(wholeRocks(field).map((piece) => [piece.kind, piece.size])).toEqual([
      ["stone", "medium"],
      ["iron", "large"],
      ["iron", "large"],
    ]);
  });

  it("splits a rock into as many pieces as the free slots hold, its own among them", () => {
    const field = rockField({ cap: 3 });
    const rock = lay(field, "ice", "large");
    lay(field, "iron", "large");

    hitRock(field, rock, 1, 0);

    expect(wholeRocks(field).map((piece) => [piece.kind, piece.size])).toEqual([
      ["ice", "medium"],
      ["iron", "large"],
      ["ice", "medium"],
    ]);
  });

  it("lays a broken rock's first piece in its own slot, the first free", () => {
    const field = rockField();
    const rock = lay(field, "crystal", "large");

    hitRock(field, rock, 1, 0);

    expect([rock.live, rock.kind, rock.size]).toEqual([
      true,
      "stone",
      "medium",
    ]);
  });

  it("splits the same way from the same seed", () => {
    const [first, second] = [
      rockField({ seed: 9 }),
      rockField({ seed: 9 }),
    ].map((field) => {
      hitRock(field, lay(field, "ice", "large"), 2, 1);
      return field.rocks;
    });

    expect(first).toEqual(second);
  });
});
