import { itemAt } from "@fz/core/records";
import { lookOf } from "../../testing/looks";
import { MomentDraft } from "./build";
import {
  type EffectsFrame,
  POOLS,
  type TuftFrame,
  effectsAtRest,
  effectsFor,
  sampleEffects,
} from "./effects";
import { FEEL } from "./feel";
import type { Effect, Moment } from "./moment";

/** The plain fuzzball on the stage. */
const PLAIN = { look: lookOf({}), decor: undefined };

/** Surprise me's cloud of fluff, flown at the tap. */
const CLOUD: Effect = {
  kind: "fluff",
  atMs: 0,
  at: [0, 0],
  dyes: ["coral", "gold"],
  count: 16,
  lifeMs: 620,
  speed: 150,
  rise: 0,
  spread: [0, 360],
  seed: 131,
};

/** A clinger's ring as it sticks. */
const RING: Effect = {
  kind: "ring",
  atMs: 0,
  at: [0, -20],
  from: 90,
  to: 150,
  lifeMs: 320,
};

/** A crackle of 3 sparks. */
const CRACKLE: Effect = { kind: "crackle", atMs: 0, at: [10, 14] };

/** Returns a moment that spawns some effects and nothing else. */
function spawning(...effects: readonly Effect[]): Moment {
  const draft = new MomentDraft(PLAIN, FEEL);
  for (const effect of effects) {
    draft.effect(effect);
  }
  return draft.finish();
}

/** Returns the effects a moment that spawns some shows at a time. */
function at(ms: number, ...effects: readonly Effect[]): EffectsFrame {
  return sampleEffects(spawning(...effects), ms, FEEL, effectsFor());
}

/** Returns where a tuft's stroke starts and ends, as the sketch's fluff() writes its path. */
function strokeOf({ x, y, turn, length }: TuftFrame): readonly number[] {
  const angle = (turn * Math.PI) / 180;
  const dx = (length / 2) * Math.sin(angle);
  const dy = (-length / 2) * Math.cos(angle);
  return [x - dx, y - dy, x + dx, y + dy];
}

/** Returns how far apart the numbers drawn are from those expected at the most, or no end where there are more or fewer of them. */
function apart(drawn: readonly number[], expected: readonly number[]): number {
  return drawn.length === expected.length
    ? Math.max(
        ...expected.map((value, index) =>
          Math.abs((drawn[index] ?? Infinity) - value),
        ),
      )
    : Infinity;
}

describe("effectsFor", () => {
  it("keeps 120 tufts, 6 rings and 24 sparks of crackle, none drawn", () => {
    const frame = effectsFor();

    expect([
      frame.tufts.length,
      frame.rings.length,
      frame.bolts.length,
      frame.tuftsDrawn + frame.ringsDrawn + frame.boltsDrawn,
    ]).toEqual([POOLS.tufts, POOLS.rings, POOLS.bolts, 0]);
  });
});

describe("sampleEffects", () => {
  it("draws each of a fluff's tufts while it flies", () => {
    expect(at(300, CLOUD).tuftsDrawn).toBe(16);
  });

  it.each([
    [0, [17.7, -60.1, 9.2, -61.8]],
    [1, [-64.9, 95.8, -54.2, 92.3]],
  ] as const)(
    "scatters tuft %i where the sketch's fluff() draws it, from its seed",
    (index, stroke) => {
      // The sketch writes each point to a tenth of a unit.
      expect(
        apart(strokeOf(itemAt(at(300, CLOUD).tufts, index)), stroke),
      ).toBeLessThanOrEqual(0.05);
    },
  );

  it("scatters a fluff seeded 0 as one seeded 1, as the kit's seeded() does", () => {
    expect(at(300, { ...CLOUD, seed: 0 }).tufts).toEqual(
      at(300, { ...CLOUD, seed: 1 }).tufts,
    );
  });

  it("draws a tuft as thick as the sketch's fluff() does", () => {
    expect(itemAt(at(300, CLOUD).tufts, 0).width).toBeCloseTo(7.4, 1);
  });

  it("colors its tufts with its dyes in turn", () => {
    const { tufts } = at(300, CLOUD);

    expect([
      itemAt(tufts, 0).dye,
      itemAt(tufts, 1).dye,
      itemAt(tufts, 2).dye,
    ]).toEqual(["coral", "gold", "coral"]);
  });

  it("flings its tufts from where it flies", () => {
    const tuft = itemAt(at(0, { ...CLOUD, at: [10, -20] }).tufts, 0);

    expect([tuft.x, tuft.y]).toEqual([10, -20]);
  });

  it("keeps its tufts unfaded until 0.55 of their life", () => {
    expect(itemAt(at(340, CLOUD).tufts, 0).fade).toBe(0);
  });

  it("fades its tufts away by the end of their life", () => {
    expect(itemAt(at(620, CLOUD).tufts, 0).fade).toBeCloseTo(1, 12);
  });

  it("draws no tufts once they have fallen", () => {
    expect(at(621, CLOUD).tuftsDrawn).toBe(0);
  });

  it("draws nothing an effect spawns before it starts", () => {
    expect(at(99, { ...CLOUD, atMs: 100 }).tuftsDrawn).toBe(0);
  });

  it("draws no more tufts than the pool keeps", () => {
    const fluffs = Array.from({ length: 8 }, () => CLOUD);

    expect(at(100, ...fluffs).tuftsDrawn).toBe(POOLS.tufts);
  });

  it("draws no more rings than the pool keeps", () => {
    const rings = Array.from({ length: POOLS.rings + 1 }, () => RING);

    expect(at(100, ...rings).ringsDrawn).toBe(POOLS.rings);
  });

  it("draws no more sparks of crackle than the pool keeps", () => {
    const crackles = Array.from({ length: POOLS.bolts / 3 + 1 }, () => CRACKLE);

    expect(at(90, ...crackles).boltsDrawn).toBe(POOLS.bolts);
  });

  it("draws a ring as the sketch's ring() does", () => {
    const ring = itemAt(at(100, RING).rings, 0);

    // The sketch writes its radius and its thickness to a tenth of a unit.
    expect(
      apart(
        [ring.x, ring.y, ring.radius, ring.width, 1 - ring.fade],
        [0, -20, 130.5, 3.8, 0.481],
      ),
    ).toBeLessThanOrEqual(0.05);
  });

  it("draws a crackle's 3 sparks as the sketch's crackle() does", () => {
    const { bolts, boltsDrawn } = at(90, CRACKLE);
    const points = bolts
      .slice(0, boltsDrawn)
      .flatMap((bolt) => [
        bolt.x1,
        bolt.y1,
        bolt.x2,
        bolt.y2,
        bolt.x3,
        bolt.y3,
      ]);

    expect(
      apart(
        points,
        [
          -7.9, 7.5, -11.6, -0.5, -23, 5.8, 19.5, -2.5, 28.1, -4.7, 23.8, -17.1,
          19.5, 30.5, 17.2, 39, 30, 41.5,
        ],
      ),
    ).toBeLessThanOrEqual(0.05);
  });

  it("draws each of a crackle's 3 sparks", () => {
    expect(at(90, { kind: "crackle", atMs: 0, at: [0, 0] }).boltsDrawn).toBe(3);
  });

  it("fades a crackle over 180", () => {
    expect(
      itemAt(at(90, { kind: "crackle", atMs: 0, at: [0, 0] }).bolts, 0).fade,
    ).toBe(0.5);
  });

  it("flashes the stage, fading over its life", () => {
    expect(at(55, { kind: "flash", atMs: 0, lifeMs: 110 }).flash).toBe(0.5);
  });

  it("flashes no more once its life is over", () => {
    expect(at(110, { kind: "flash", atMs: 0, lifeMs: 110 }).flash).toBe(0);
  });

  it("flickers the sparks 37 degrees every 60 while a moment flickers them", () => {
    expect(at(130, { kind: "sparks", atMs: 0, untilMs: 600 }).sparksTurn).toBe(
      74,
    );
  });

  it("leaves the sparks unturned once a moment stops flickering them", () => {
    expect(at(600, { kind: "sparks", atMs: 0, untilMs: 600 }).sparksTurn).toBe(
      0,
    );
  });

  it.each<Effect>([
    { kind: "stars", atMs: 0, spot: "big" },
    { kind: "drops", atMs: 0, spot: "big" },
    { kind: "steam", atMs: 0, spot: "big" },
    { kind: "light", atMs: 0, spot: "big", on: true },
  ])("draws nothing of a room thing's $kind, the room's to draw", (effect) => {
    const frame = at(10, effect);

    expect([frame.tuftsDrawn, frame.ringsDrawn, frame.boltsDrawn]).toEqual([
      0, 0, 0,
    ]);
  });

  it("draws nothing it drew before once its effects are over", () => {
    const frame = at(300, CLOUD);

    sampleEffects(spawning(CLOUD), 700, FEEL, frame);

    expect(frame.tuftsDrawn).toBe(0);
  });
});

describe("effectsAtRest", () => {
  it("flickers the sparks 37 degrees every 120", () => {
    expect(effectsAtRest(250, FEEL, effectsFor()).sparksTurn).toBe(74);
  });

  it("draws nothing a moment left", () => {
    const frame = at(300, CLOUD);

    effectsAtRest(1000, FEEL, frame);

    expect(frame.tuftsDrawn).toBe(0);
  });
});
