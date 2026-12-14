import { shakeOf } from "@fz/core/motion";
import { type Feel, PINNED_FEEL, feelFor } from "./feel";
import { type EffectPart, partsOf } from "./parts";
import { sampleAt } from "./sample";
import type { Timeline, TimelineEffect } from "./timeline";

/** Returns a timeline of effects alone, in a feel, the design's unless given. */
function timelineWith(
  effects: readonly TimelineEffect[],
  feel: Feel = PINNED_FEEL,
): Timeline {
  return { tracks: new Map(), effects, cues: [], endMs: 0, feel };
}

/** Returns what a timeline's effects show a time from its start. */
function partsAt(timeline: Timeline, ms: number): readonly EffectPart[] {
  return sampleAt(timeline, ms).parts;
}

/** Returns the parts of one kind of a list. */
function partsOfKind<W extends EffectPart["what"]>(
  parts: readonly EffectPart[],
  what: W,
): readonly Extract<EffectPart, { what: W }>[] {
  return parts.filter(
    (part): part is Extract<EffectPart, { what: W }> => part.what === what,
  );
}

/** A bolt along row 14 as a wave starts 50 ms in, crossing in 160 ms. */
const BOLT: Extract<TimelineEffect, { what: "bolt" }> = {
  what: "bolt",
  atMs: 50,
  ms: 160,
  wave: 1,
  row: 14,
  from: { x: -0.4, y: 14.5 },
  to: { x: 8.4, y: 14.5 },
};

/** Four tufts of red fur thrown by fuzzball 9 from the middle of a square, 100 ms in. */
const TUFTS: TimelineEffect = {
  what: "tufts",
  atMs: 100,
  at: { x: 3.5, y: 10.5 },
  kind: "red",
  id: 9,
  count: 4,
};

/** A wave's 300 points shown at the start of the moment. */
const SCORE: TimelineEffect = {
  what: "score",
  atMs: 0,
  ms: 800,
  at: { x: 4, y: 12.3 },
  points: 300,
};

/** A shake as a wave of 4 rows sets one off: 2.5 device pixels each way. */
const HELD_SHAKE: TimelineEffect = {
  what: "shake",
  atMs: 0,
  ms: 530,
  holdMs: 0,
  px: 2.5,
};

describe("an effect as sampled", () => {
  it("runs a bolt's head along its row with a spark on it, flickering every 45 ms", () => {
    const parts = partsAt(timelineWith([BOLT]), 50 + 80);

    expect(parts).toEqual([
      {
        what: "bolt",
        wave: 1,
        row: 14,
        from: { x: -0.4, y: 14.5 },
        to: { x: 8.4, y: 14.5 },
        head: { x: 4, y: 14.5 },
        flicker: 1,
        alpha: 1,
      },
      { what: "spark", at: { x: 4, y: 14.5 }, alpha: 1 },
    ]);
  });

  it("fades a bolt that has crossed over 140 ms, with no spark, and then has none", () => {
    const timeline = timelineWith([BOLT]);

    const fading = partsAt(timeline, 50 + 160 + 70);
    const gone = partsAt(timeline, 50 + 160 + 140);

    expect({ fading, gone }).toEqual({
      fading: [expect.objectContaining({ head: BOLT.to, alpha: 0.5 })],
      gone: [],
    });
  });

  it("has a bolt of no time at its far end as it starts, fading from there", () => {
    const timeline = timelineWith([{ ...BOLT, ms: 0 }]);

    expect(partsAt(timeline, 50)).toEqual([
      {
        what: "bolt",
        wave: 1,
        row: 14,
        from: BOLT.from,
        to: BOLT.to,
        head: BOLT.to,
        flicker: 0,
        alpha: 1,
      },
    ]);
  });

  it("holds a bolt's flicker at 0 with Less motion", () => {
    const timeline = timelineWith([BOLT], feelFor(PINNED_FEEL, false));

    const flickers = [60, 150, 300].map(
      (ms) => partsOfKind(partsAt(timeline, ms), "bolt")[0]?.flicker,
    );

    expect(flickers).toEqual([0, 0, 0]);
  });

  it("fades a spark of static out over its time", () => {
    const timeline = timelineWith([
      { what: "sparks", atMs: 0, ms: 200, at: { x: 1, y: 2 } },
    ]);

    expect([partsAt(timeline, 50), partsAt(timeline, 200)]).toEqual([
      [{ what: "spark", at: { x: 1, y: 2 }, alpha: 0.75 }],
      [],
    ]);
  });

  it("throws each tuft from where it is thrown, at its frame's own size, each its own way, the same each time", () => {
    const timeline = timelineWith([TUFTS]);

    const thrown = partsOfKind(partsAt(timeline, 100), "tuft");
    const flying = partsOfKind(partsAt(timeline, 300), "tuft");
    const again = partsOfKind(partsAt(timeline, 300), "tuft");

    expect({
      thrown: thrown.map(({ at, scale, alpha, kind }) => ({
        at,
        scale,
        alpha,
        kind,
      })),
      places: new Set(flying.map(({ at }) => `${at.x} ${at.y}`)).size,
      again,
    }).toEqual({
      thrown: Array.from({ length: 4 }, () => ({
        at: { x: 3.5, y: 10.5 },
        scale: 1,
        alpha: 1,
        kind: "red",
      })),
      places: 4,
      again: flying,
    });
  });

  it("slows a tuft by the air and lets it fall, whatever way it was thrown", () => {
    const timeline = timelineWith([TUFTS]);
    // By 200 ms and 400 ms in, the air has let a tuft go (1 - e^-1) and
    // (1 - e^-2) of the way its throw takes it, while it falls 0.9 a
    // square for each second squared.
    const at200 = partsOfKind(partsAt(timeline, 100 + 200), "tuft");
    const at400 = partsOfKind(partsAt(timeline, 100 + 400), "tuft");
    const ratio = (1 - Math.exp(-2)) / (1 - Math.exp(-1));

    const ratios = at400.map((late, index) => {
      const early = at200[index];
      return [
        ((late.at.x - 3.5) / ((early?.at.x ?? 0) - 3.5)).toFixed(6),
        (
          (late.at.y - 10.5 - 0.9 * 0.4 ** 2) /
          ((early?.at.y ?? 0) - 10.5 - 0.9 * 0.2 ** 2)
        ).toFixed(6),
      ];
    });

    expect(new Set(ratios.flat())).toEqual(new Set([ratio.toFixed(6)]));
  });

  it("fades a tuft as the square of its time", () => {
    const timeline = timelineWith([TUFTS]);

    const early = partsOfKind(partsAt(timeline, 100 + 200), "tuft");

    expect(
      early.every(
        ({ alpha }) =>
          alpha <= 1 - (200 / 680) ** 2 && alpha >= 1 - (200 / 420) ** 2,
      ),
    ).toBe(true);
  });

  it("drops each tuft once its own 420 to 680 ms are over, before it fades to nothing", () => {
    const timeline = timelineWith([TUFTS]);
    const times = Array.from({ length: 35 }, (_, step) => 100 + step * 20);

    const flying = times.map((ms) =>
      partsOfKind(partsAt(timeline, ms), "tuft"),
    );

    expect({
      faded: flying.flat().every(({ alpha }) => alpha > 0),
      counts: [...new Set(flying.map((tufts) => tufts.length))],
    }).toEqual({ faded: true, counts: [4, 3, 2, 1, 0] });
  });

  it("raises the points 0.7 of a square as they show, easing out, and fades them over their last 30%", () => {
    const timeline = timelineWith([SCORE]);

    const lines = [0, 400, 680, 800].map((ms) =>
      partsOfKind(partsAt(timeline, ms), "score").map(
        ({ at, points, alpha }) => [
          at.x,
          at.y.toFixed(4),
          points,
          alpha.toFixed(4),
        ],
      ),
    );

    // Halfway, the cubic ease out has gone 7/8 of the way.
    expect(lines).toEqual([
      [[4, "12.3000", 300, "1.0000"]],
      [[4, (12.3 - 0.7 * 0.875).toFixed(4), 300, "1.0000"]],
      [[4, (12.3 - 0.7 * (1 - 0.15 ** 3)).toFixed(4), 300, "0.5000"]],
      [],
    ]);
  });

  it("raises and fades a chain's mark as the points", () => {
    const timeline = timelineWith([
      { what: "chain", atMs: 0, ms: 800, at: { x: 4, y: 11.4 }, times: 2 },
    ]);

    expect(partsAt(timeline, 400)).toEqual([
      {
        what: "chain",
        at: { x: 4, y: 11.4 - 0.7 * 0.875 },
        times: 2,
        alpha: 1,
      },
    ]);
  });

  it("shows an effect of no time all the way through as it starts", () => {
    const at = { x: 2, y: 9.5 };
    const effects: readonly TimelineEffect[] = [
      { ...BOLT, ms: 0 },
      { what: "sparks", atMs: 0, ms: 0, at },
      { ...SCORE, ms: 0 },
      { what: "chain", atMs: 0, ms: 0, at, times: 3 },
    ];

    const parts = partsOf(
      effects.map((effect) => ({ effect, sinceMs: 0 })),
      PINNED_FEEL,
    );

    // Risen all the way, the points and the mark stand 0.7 of a square up.
    expect(parts).toEqual([
      {
        what: "bolt",
        wave: 1,
        row: 14,
        from: BOLT.from,
        to: BOLT.to,
        head: BOLT.to,
        flicker: 0,
        alpha: 1,
      },
      { what: "spark", at, alpha: 0 },
      { what: "score", at: { x: 4, y: 12.3 - 0.7 }, points: 300, alpha: 0 },
      { what: "chain", at: { x: 2, y: 9.5 - 0.7 }, times: 3, alpha: 0 },
    ]);
  });

  it("shows no part for a shake, which the board's shift shows", () => {
    const parts = partsOf([{ effect: HELD_SHAKE, sinceMs: 100 }], PINNED_FEEL);

    expect(parts).toEqual([]);
  });

  it("lists each effect under way with how long since it began", () => {
    const timeline = timelineWith([SCORE, BOLT, TUFTS]);

    const live = sampleAt(timeline, 120).effects;

    expect(live.map(({ effect, sinceMs }) => [effect.what, sinceMs])).toEqual([
      ["score", 120],
      ["bolt", 70],
      ["tufts", 20],
    ]);
  });
});

describe("the board's shake as sampled", () => {
  /** A shake as a shake sets off: 3.5 device pixels each way, held 260 ms. */
  const HELD: Extract<TimelineEffect, { what: "shake" }> = {
    what: "shake",
    atMs: 0,
    ms: 830,
    holdMs: 260,
    px: 3.5,
  };

  /** Returns how far a shake as wide as given moves the board a time into the moment. */
  function shiftAt(ms: number, reach: number): { x: number; y: number } {
    return shakeOf(ms, Number.POSITIVE_INFINITY, reach, () => 1, {
      x: 0,
      y: 0,
    });
  }

  it("shakes the board its whole reach while it holds, then half as far every 80 ms", () => {
    const timeline = timelineWith([HELD]);

    const shakes = [100, 260 + 80, 260 + 160].map(
      (ms) => sampleAt(timeline, ms).shake,
    );

    expect(shakes).toEqual([
      shiftAt(100, 3.5),
      shiftAt(260 + 80, 1.75),
      shiftAt(260 + 160, 0.875),
    ]);
  });

  it("shakes the board as the widest of the shakes under way, whichever began first, on the moment's clock", () => {
    const narrower = timelineWith([HELD, { ...HELD, holdMs: 0, px: 1.25 }]);
    // At 350 ms the first has halved for 90 ms, to about 1.6, while the
    // second, begun at 300 ms, still holds its 2, which swings at 350 ms
    // on the moment's clock, not at 50 ms on its own.
    const wider = timelineWith([
      HELD,
      { ...HELD, atMs: 300, holdMs: 200, px: 2 },
    ]);

    const shakes = [sampleAt(narrower, 100).shake, sampleAt(wider, 350).shake];

    expect(shakes).toEqual([shiftAt(100, 3.5), shiftAt(350, 2)]);
  });

  it("leaves the board still once a shake is over", () => {
    expect(sampleAt(timelineWith([HELD]), 830).shake).toEqual({ x: 0, y: 0 });
  });
});
