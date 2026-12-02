import { itemAt } from "@fz/core/records";
import type { View } from "../../art/drawing";
import { ROOM_VIEWS } from "../../art/room/views";
import type { AnswerEffect } from "../../../rules/catalog/room_things";
import { ANSWERING_THINGS } from "../../../testing/rooms";
import { FEEL } from "../feel";
import {
  type AnswerEffectsFrame,
  type Flying,
  dropRecord,
  largestFlying,
  puffRecord,
  sampleFlying,
  starRecord,
} from "./answer_effects";

/** A room thing's picture whose middle lies off the room's, half of it 100 across, so a share of it reads as a hundredth. */
const PICTURE: View = [10, 20, 100];

/** Returns records for what flies from a room thing, some of each, none drawn. */
function recordsFor(size: number): AnswerEffectsFrame {
  return {
    stars: Array.from({ length: size }, starRecord),
    starsDrawn: 0,
    drops: Array.from({ length: size }, dropRecord),
    dropsDrawn: 0,
    puffs: Array.from({ length: size }, puffRecord),
    puffsDrawn: 0,
  };
}

/** Returns what flies from a room thing tapped at 0, from a picture, the thing answering long after every piece is gone unless it stops sooner. */
function flying(
  kind: AnswerEffect,
  view: View = PICTURE,
  untilMs = 2000,
): Flying {
  return { kind, atMs: 0, spot: "big", view, untilMs };
}

/** Returns what flies from a room thing a while after it was tapped, written into records with room for 8 of each. */
function sampled(kind: AnswerEffect, since: number): AnswerEffectsFrame {
  const into = recordsFor(8);
  sampleFlying(flying(kind), since, FEEL, into);
  return into;
}

describe("sampleFlying stars", () => {
  it.each([
    [0, 0],
    [1, 1],
    [271, 4],
    [420, 3],
    [689, 1],
    [690, 0],
  ])(
    "pops each of 4 stars 90 after the one before, for 420: at %i, %i of them",
    (since, drawn) => {
      expect(sampled("stars", since).starsDrawn).toBe(drawn);
    },
  );

  it("pops the first star up and left of the thing's middle, growing and turning", () => {
    const star = itemAt(sampled("stars", 105).stars, 0);

    expect([star.x, star.y, star.radius, star.turn]).toEqual([
      expect.closeTo(10 - 72, 12),
      expect.closeTo(20 - 62, 12),
      expect.closeTo(20 * Math.sin(Math.PI * 0.25), 12),
      expect.closeTo(10, 12),
    ]);
  });

  it.each([
    [1, 78, -34],
    [2, -40, 66],
    [3, 56, 72],
  ])(
    "pops star %i at its own place about the thing, turned 20 more than the one before",
    (index, x, y) => {
      const star = itemAt(sampled("stars", 90 * index + 105).stars, index);

      expect([star.x, star.y, star.radius, star.turn]).toEqual([
        expect.closeTo(10 + x, 12),
        expect.closeTo(20 + y, 12),
        expect.closeTo(20 * Math.sin(Math.PI * 0.25), 12),
        expect.closeTo(20 * index + 10, 12),
      ]);
    },
  );

  it("keeps a star half a unit across at the least", () => {
    const into = recordsFor(4);

    sampleFlying(flying("stars", [0, 0, 1]), 1, FEEL, into);

    expect(itemAt(into.stars, 0).radius).toBe(0.5);
  });

  it("pops no more stars than the pool keeps", () => {
    const into = recordsFor(2);

    sampleFlying(flying("stars"), 300, FEEL, into);

    expect(into.starsDrawn).toBe(2);
  });
});

describe("sampleFlying drops", () => {
  it.each([
    [0, 0],
    [1, 1],
    [181, 5],
    [520, 4],
    [699, 1],
    [700, 0],
  ])(
    "splashes each of 5 drops 45 after the one before, for 520: at %i, %i of them",
    (since, drawn) => {
      expect(sampled("drops", since).dropsDrawn).toBe(drawn);
    },
  );

  it.each([
    [0, -2],
    [2, 0],
    [4, 2],
  ])(
    "arcs drop %i up and out from the middle, %i places across, spreading as it flies",
    (index, across) => {
      const t = 0.25;
      const drop = itemAt(sampled("drops", 45 * index + 520 * t).drops, index);

      expect([drop.x, drop.y, drop.radius]).toEqual([
        expect.closeTo(10 + across * 100 * 0.26 * (0.4 + t), 12),
        expect.closeTo(20 - 100 * (0.25 + 1.5 * t * (1 - t)), 12),
        expect.closeTo(6, 12),
      ]);
    },
  );

  it("splashes no more drops than the pool keeps", () => {
    const into = recordsFor(2);

    sampleFlying(flying("drops"), 300, FEEL, into);

    expect(into.dropsDrawn).toBe(2);
  });
});

describe("sampleFlying steam", () => {
  it.each([
    [0, 0],
    [1, 1],
    [261, 3],
    [700, 2],
    [959, 1],
    [960, 0],
  ])(
    "puffs each of 3 puffs of steam 130 after the one before, for 700: at %i, %i of them",
    (since, drawn) => {
      expect(sampled("steam", since).puffsDrawn).toBe(drawn);
    },
  );

  it.each([0, 1, 2])(
    "rises puff %i right of the middle, swaying, growing and fading",
    (index) => {
      const t = 0.2;
      const puff = itemAt(sampled("steam", 130 * index + 700 * t).puffs, index);

      expect([puff.x, puff.y, puff.radius, puff.fade]).toEqual([
        expect.closeTo(
          10 + 100 * (0.3 + 0.1 * Math.sin(index * 2 + t * 5)),
          12,
        ),
        expect.closeTo(20 - 100 * (0.7 + 0.7 * t), 12),
        expect.closeTo(100 * (0.08 + 0.1 * t), 12),
        expect.closeTo(1 - 0.8 * 0.6, 12),
      ]);
    },
  );

  it("puffs no more steam than the pool keeps", () => {
    const into = recordsFor(2);

    sampleFlying(flying("steam"), 300, FEEL, into);

    expect(into.puffsDrawn).toBe(2);
  });
});

describe("sampleFlying as a thing stops answering", () => {
  it.each([
    ["stars", 299, 4],
    ["stars", 300, 0],
    ["drops", 299, 5],
    ["drops", 300, 0],
    ["steam", 299, 3],
    ["steam", 300, 0],
  ] as const)(
    "cuts its %s where it stops at 300: at %i, %i of them",
    (kind, since, drawn) => {
      const into = recordsFor(8);

      sampleFlying(flying(kind, PICTURE, 300), since, FEEL, into);

      expect(into.starsDrawn + into.dropsDrawn + into.puffsDrawn).toBe(drawn);
    },
  );

  it("cuts it a while after the tap where it starts late, by when it stops", () => {
    const into = recordsFor(8);

    sampleFlying(
      { ...flying("stars"), atMs: 100, untilMs: 300 },
      200,
      FEEL,
      into,
    );

    expect(into.starsDrawn).toBe(0);
  });
});

/** Returns the largest radius any piece that flies from a thing reaches, sampled every 5 over the first second after it answered, as it flies about the thing's picture. */
function largestSampled(effect: AnswerEffect, view: View): number {
  let largest = 0;
  for (let since = 0; since < 1000; since += 5) {
    const into = recordsFor(8);
    sampleFlying(flying(effect, view), since, FEEL, into);
    for (const piece of [
      ...into.stars.slice(0, into.starsDrawn),
      ...into.drops.slice(0, into.dropsDrawn),
      ...into.puffs.slice(0, into.puffsDrawn),
    ]) {
      largest = Math.max(largest, piece.radius);
    }
  }
  return largest;
}

/** Every thing that answers a tap with something that flies from it, and what flies. */
const FLYING_FROM = ANSWERING_THINGS.flatMap(({ id, answer }) =>
  answer.effect === undefined ? [] : [[id, answer.effect] as const],
);

describe("largestFlying", () => {
  it.each([
    ["stars", ROOM_VIEWS.starRug[2] * FEEL.starSize],
    ["drops", ROOM_VIEWS.tub[2] * FEEL.splashDropSize],
    ["steam", ROOM_VIEWS.stove[2] * (FEEL.steamSize + FEEL.steamGrows)],
  ] as const)(
    "is as large as %s grow about the widest thing that answers with them",
    (effect, radius) => {
      expect(largestFlying(effect, FEEL)).toBeCloseTo(radius);
    },
  );

  it("is as large as the least a star is drawn, where that is larger", () => {
    expect(largestFlying("stars", { ...FEEL, starLeast: 100 })).toBe(100);
  });

  it.each(FLYING_FROM)(
    "is never smaller than a piece that flies from the %s",
    (id, effect) => {
      expect(largestSampled(effect, ROOM_VIEWS[id])).toBeLessThanOrEqual(
        largestFlying(effect, FEEL),
      );
    },
  );
});
