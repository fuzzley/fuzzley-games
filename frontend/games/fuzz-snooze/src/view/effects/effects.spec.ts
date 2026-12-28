import type { FieldEvent } from "../../rules/field/events";
import { STEP_MS } from "../../rules/stepper";
import { AS_STEPPED, allOf, eventOf, placeOf } from "../../testing/built_field";
import { type Frame, createFrame } from "../board/frame";
import { type Feel, PINNED_FEEL, feelFor } from "../feel";
import { Landings } from "../life/landings";
import { createPose } from "../life/pose";
import { LAYOUT } from "../testing/layout_and_feel";
import { Effects } from "./effects";

/** When in the play each event is heard, in milliseconds. */
const HEARD_MS = 5000;

/** A light sleeper woken by a spark in the middle of the sky. */
const WAKE = eventOf((events) => {
  events.addWake({ x: 4.5, y: 9 }, "light", 50, "spark");
});

/** A jolt that found sleepers of the flock. */
const JOLT = eventOf((events) => {
  events.addJolt({ x: 4, y: 1 }, 5);
});

/** A yawn popped by a spark. */
const POP = eventOf((events) => {
  events.addPop({ x: 3, y: 6 });
});

/** You turned drowsy by a tumbler. */
const DROWSY = eventOf((events) => {
  events.addDrowsy({ x: 4, y: 0.5 }, "tumbler");
});

/** A jolt's static on its way to a sleeper. */
const ARC = eventOf((events) => {
  events.addArc({ x: 4, y: 9 }, "light", { x: 4, y: 1 });
});

/** Returns what effects draw so many milliseconds after the events of a spec were heard. */
function drawnAt(
  effects: Effects,
  sinceMs: number,
  feel: Feel = PINNED_FEEL,
): Frame {
  const frame = createFrame();
  effects.addTo(frame, LAYOUT, createPose(), {
    ...AS_STEPPED,
    playMs: HEARD_MS + sinceMs,
    feel,
  });
  return frame;
}

/** Returns what an event sets off, so many milliseconds after it was heard. */
function playedOut(event: FieldEvent, sinceMs: number, feel?: Feel): Frame {
  const effects = new Effects(new Landings());
  effects.hear(event, HEARD_MS);
  return drawnAt(effects, sinceMs, feel);
}

/** Returns how high a sleeper woken at a height is, and how opaque, on each frame of its float it is seen in. */
function floatFrom(y: number): readonly { y: number; alpha: number }[] {
  const effects = new Effects(new Landings());
  effects.hear({ ...WAKE, y }, HEARD_MS);
  return Array.from({ length: 180 }, (_, i) =>
    allOf(drawnAt(effects, i * STEP_MS).fuzzballs),
  )
    .flat()
    .map((drawn) => ({ y: placeOf(LAYOUT, drawn).y, alpha: drawn.alpha }));
}

describe("Effects", () => {
  it("draws nothing before an event, as play starts", () => {
    const frame = drawnAt(new Effects(new Landings()), 10 - HEARD_MS);

    const { fuzzballs, tufts, rings, yawns, bolts, shift } = frame;
    const lists = [fuzzballs, tufts, rings, yawns, bolts];
    expect(lists.map(({ count }) => count)).toEqual([0, 0, 0, 0, 0]);
    expect(shift).toEqual({ x: 0, y: 0 });
  });

  describe("where a sleeper wakes", () => {
    it("startles it where it slept, then grows it to 1.12 of its size in 140 ms", () => {
      const starts = playedOut(WAKE, 0).fuzzballs.at(0);
      const grown = playedOut(WAKE, 140).fuzzballs.at(0);

      expect(starts).toMatchObject({
        body: "light-woken",
        eyes: "eyes-eep",
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
      });
      expect(placeOf(LAYOUT, starts)).toEqual({ x: 4.5, y: 9 });
      expect(grown.scaleX).toBeCloseTo(1.12);
      expect(grown.scaleY).toBeCloseTo(1.12);
      expect(placeOf(LAYOUT, grown).y).toBeCloseTo(9);
    });

    it("smiles with its fur at rest once 260 ms have gone", () => {
      const woken = playedOut(WAKE, 259).fuzzballs.at(0);
      const smiling = playedOut(WAKE, 260).fuzzballs.at(0);

      expect(woken).toMatchObject({ body: "light-woken", eyes: "eyes-eep" });
      expect(smiling).toMatchObject({
        body: "light-rest",
        eyes: "eyes-happy",
      });
    });

    it("rises ever faster: 0.38 widths in its first fifth of a second, 1.45 in half", () => {
      const heights = [340, 640].map(
        (ms) => placeOf(LAYOUT, playedOut(WAKE, ms).fuzzballs.at(0)).y,
      );

      expect(heights[0]).toBeCloseTo(9 + 1.2 * 0.2 + 3.4 * 0.04);
      expect(heights[1]).toBeCloseTo(9 + 1.2 * 0.5 + 3.4 * 0.25);
    });

    it("sways up to 0.18 widths to each side as it rises, there and back in 1257 ms", () => {
      const [quarter, half, threeQuarters] = [1, 2, 3].map(
        (quarters) =>
          placeOf(
            LAYOUT,
            playedOut(
              eventOf((events) => {
                events.addWake({ x: 4.5, y: 1 }, "deep", 50, "spark");
              }),
              140 + (quarters * 1257) / 4,
            ).fuzzballs.at(0),
          ).x - 4.5,
      );

      expect(Math.abs(quarter ?? 0)).toBeCloseTo(0.18);
      expect(half).toBeCloseTo(0);
      expect(threeQuarters).toBeCloseTo(-(quarter ?? 0));
    });

    it("sways to its own side first, some to each", () => {
      const sides = Array.from({ length: 12 }, (_, i) => {
        const wake = { ...WAKE, y: 1, serial: i + 1 };
        const quarter = playedOut(wake, 140 + 1257 / 4).fuzzballs.at(0);
        return Math.sign(placeOf(LAYOUT, quarter).x - 4.5);
      });

      expect(new Set(sides)).toEqual(new Set([-1, 1]));
    });

    it("throws 1 tuft and rises straight up with Less motion", () => {
      const less = feelFor(PINNED_FEEL, false);

      const { fuzzballs, tufts } = playedOut(WAKE, 140 + 1257 / 4, less);

      expect(tufts.count).toBe(1);
      expect(placeOf(LAYOUT, fuzzballs.at(0)).x).toBe(4.5);
    });

    it("starts to fade 2 widths under where it is gone, 0.3 over the sky's top", () => {
      const seen = floatFrom(11).filter(({ alpha }) => alpha < 1);

      expect(seen.length).toBeGreaterThan(10);
      for (const { y, alpha } of seen) {
        expect(alpha).toBeCloseTo((14.3 - y) / 2);
      }
    });

    it("is whole as it wakes near the top too, and fades over what is left", () => {
      const seen = floatFrom(13.3);

      expect(seen[0]).toEqual({ y: 13.3, alpha: 1 });
      expect(seen.at(-1)?.alpha).toBeLessThan(0.1);
    });

    it("isn't seen at all where it wakes past there", () => {
      expect(floatFrom(14.4)).toEqual([]);
    });

    it("throws 4 tufts of its fur, evenly about it, that slow as they fly 0.9 widths", () => {
      const tufts = allOf(playedOut(WAKE, 499).tufts);

      expect(tufts).toHaveLength(4);
      const fallen = 0.6 * 0.499 ** 2;
      const flown = tufts.map((tuft) => {
        const { x, y } = placeOf(LAYOUT, tuft);
        return { across: x - 4.5, up: y + fallen - 9 };
      });
      for (const { across, up } of flown) {
        expect(Math.hypot(across, up)).toBeCloseTo(0.855, 2);
      }
      const angles = flown
        .map(({ across, up }) => Math.atan2(up, across))
        .sort((a, b) => a - b);
      const gaps = angles.slice(1).map((angle, i) => angle - (angles[i] ?? 0));
      for (const gap of gaps) expect(gap).toBeCloseTo(Math.PI / 2);
    });

    it("draws its tufts in its kind's fur at 0.6 of their size, fading in 500 ms", () => {
      const half = allOf(playedOut(WAKE, 250).tufts);

      expect(half).toHaveLength(4);
      for (const tuft of half) {
        expect(tuft).toMatchObject({
          frame: "tuft-light",
          scaleX: 0.6,
          scaleY: 0.6,
          alpha: 0.5,
        });
      }
    });

    it("throws each wake's tufts its own way, and the same way on a replay", () => {
      const effects = new Effects(new Landings());
      effects.hear(WAKE, HEARD_MS);
      effects.hear({ ...WAKE, serial: WAKE.serial + 1 }, HEARD_MS);

      const tufts = allOf(drawnAt(effects, 200).tufts);

      expect(tufts).toHaveLength(8);
      expect(tufts[4]?.x).not.toBeCloseTo(tufts[0]?.x ?? 0, 1);
      expect(tufts[0]).toEqual(playedOut(WAKE, 200).tufts.at(0));
    });

    it("plays out every sleeper of a jolt's chain at once", () => {
      const effects = new Effects(new Landings());
      for (let serial = 1; serial <= 12; serial++) {
        effects.hear({ ...WAKE, serial }, HEARD_MS);
      }

      expect(drawnAt(effects, 0).fuzzballs.count).toBe(12);
    });

    it("plays nothing out for a wake that names no sleeper", () => {
      const { fuzzballs, tufts, rings } = playedOut(
        { ...WAKE, sleeper: null },
        0,
      );

      expect([fuzzballs.count, tufts.count, rings.count]).toEqual([0, 0, 0]);
    });
  });

  it.each<{
    what: string;
    event: FieldEvent;
    list: "tufts" | "rings" | "yawns";
    lastsMs: number;
  }>([
    { what: "the tufts of a wake", event: WAKE, list: "tufts", lastsMs: 500 },
    { what: "the ring of a wake", event: WAKE, list: "rings", lastsMs: 300 },
    { what: "the ring of a pop", event: POP, list: "rings", lastsMs: 300 },
    {
      what: "the puff as you turn drowsy",
      event: DROWSY,
      list: "yawns",
      lastsMs: 400,
    },
  ])("shows $what for $lastsMs ms", ({ event, list, lastsMs }) => {
    const last = playedOut(event, lastsMs - 1)[list].count;
    const gone = playedOut(event, lastsMs)[list].count;

    expect(last).toBeGreaterThan(0);
    expect(gone).toBe(0);
  });

  describe("rings", () => {
    it.each([
      { what: "wakes", event: WAKE },
      {
        what: "stirs",
        event: eventOf((events) => {
          events.addSleeper("stir", { x: 4.5, y: 9 }, "deep");
        }),
      },
      {
        what: "lands",
        event: eventOf((events) => {
          events.addSleeper("land", { x: 4.5, y: 9 }, "tumbler");
        }),
      },
    ])(
      "spread for 300 ms from 0.35 widths where a sleeper $what",
      ({ event }) => {
        const starts = playedOut(event, 0).rings.at(0);
        const half = playedOut(event, 150).rings.at(0);

        expect(starts).toMatchObject({ frame: "ring", alpha: 1 });
        expect(starts.scaleX * 0.85).toBeCloseTo(0.35);
        expect(placeOf(LAYOUT, half)).toEqual({ x: 4.5, y: 9 });
        expect(half.scaleX * 0.85).toBeCloseTo(0.35 + 1.6 * 0.15);
        expect(half.scaleY).toBe(half.scaleX);
        expect(half.alpha).toBeCloseTo(0.5);
      },
    );

    it("spread broken for 300 ms from 0.2 widths where a yawn pops", () => {
      const starts = playedOut(POP, 0).rings.at(0);
      const half = playedOut(POP, 150).rings.at(0);

      expect(starts.frame).toBe("pop");
      expect(starts.scaleX * 0.5).toBeCloseTo(0.2);
      expect(half.scaleX * 0.5).toBeCloseTo(0.2 + 0.9 * 0.15);
    });
  });

  it("shows a jolt's static, along the rug and on its way to a sleeper", () => {
    const effects = new Effects(new Landings());
    effects.hear(JOLT, HEARD_MS);
    effects.hear(ARC, HEARD_MS);

    expect(drawnAt(effects, 0).bolts.count).toBe(3);
  });

  it("shows a bolt to every sleeper of a big chain at once", () => {
    const effects = new Effects(new Landings());
    effects.hear(JOLT, HEARD_MS);
    for (let serial = 1; serial <= 12; serial++) {
      effects.hear({ ...ARC, serial }, HEARD_MS);
    }

    expect(drawnAt(effects, 0).bolts.count).toBe(14);
  });

  describe("as a jolt shakes the sky", () => {
    /** Returns the furthest the sky is shaken each way in a stretch of time after a jolt, in widths. */
    function shakenIn(fromMs: number, toMs: number, feel?: Feel): number {
      let most = 0;
      for (let ms = fromMs; ms < toMs; ms++) {
        const { x, y } = playedOut(JOLT, ms, feel).shift;
        most = Math.max(most, Math.abs(x), Math.abs(y));
      }
      return most / LAYOUT.cell;
    }

    it("shakes it up to 0.12 widths at the start, and half as far every 77 ms", () => {
      expect(shakenIn(0, 20)).toBeCloseTo(0.12 * 2 ** (-11 / 77), 2);
      expect(shakenIn(77, 154)).toBeLessThanOrEqual(0.06);
      expect(shakenIn(77, 154)).toBeGreaterThan(0.03);
    });

    it("shakes on until it is too little to see", () => {
      const last = shakenIn(308, 385);

      expect(last).toBeGreaterThan(0);
      expect(last).toBeLessThanOrEqual(0.12 / 16);
    });

    it("is still within 400 ms", () => {
      expect(shakenIn(385, 500)).toBe(0);
    });

    it("leaves it still with Less motion", () => {
      expect(shakenIn(0, 400, feelFor(PINNED_FEEL, false))).toBe(0);
    });
  });

  it("puffs a yawn over you as you turn drowsy, which rises, grows and fades in 400 ms", () => {
    const starts = playedOut(DROWSY, 0).yawns.at(0);
    const half = playedOut(DROWSY, 200).yawns.at(0);

    expect(starts).toMatchObject({ frame: "yawn", scaleX: 1, alpha: 0.8 });
    expect(placeOf(LAYOUT, starts)).toEqual({ x: 4, y: 1 });
    expect(placeOf(LAYOUT, half).y).toBeCloseTo(1.24);
    expect(half.scaleX).toBeCloseTo(1.3);
    expect(half.alpha).toBeCloseTo(0.4);
  });
});
