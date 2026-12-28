import { viewport } from "@fz/phaser/testing/pure";
import type { FieldEvent } from "../../rules/field/events";
import type { Place } from "../../rules/field/moving";
import { AS_STEPPED, allOf, eventOf, placeOf } from "../../testing/built_field";
import { type BoltDraw, clearFrame, createFrame } from "../board/frame";
import { layoutOf } from "../board/layout";
import { type Feel, PINNED_FEEL, feelFor } from "../feel";
import { Bolts } from "./bolts";

/** A sky of 20 device pixels a width. */
const LAYOUT = layoutOf(viewport(440, 284, 1));

/** Static on its way to a sleeper from the one 3 widths under it. */
const ARC = eventOf((events) => {
  events.addArc({ x: 4, y: 9 }, "light", { x: 4, y: 6 });
});

/** Returns a jolt fired from a place across the rug, for so many of the flock. */
function joltFrom(x: number, count: number): FieldEvent {
  return eventOf((events) => {
    events.addJolt({ x, y: 1 }, count);
  });
}

/** Returns the bolts an event shows, so many milliseconds after it was heard. */
function boltsOf(
  event: FieldEvent,
  sinceMs: number,
  feel: Feel = PINNED_FEEL,
): readonly Readonly<BoltDraw>[] {
  const bolts = new Bolts();
  if (event.kind === "jolt") bolts.jolt(event, 900);
  else bolts.arc(event, 900);
  const frame = createFrame();
  bolts.addTo(frame.bolts, LAYOUT, {
    ...AS_STEPPED,
    playMs: 900 + sinceMs,
    feel,
  });
  return allOf(frame.bolts);
}

/** Returns the corners of each bolt an event shows, as places on the sky. */
function cornersOf(
  event: FieldEvent,
  sinceMs: number,
  feel?: Feel,
): readonly (readonly Place[])[] {
  return boltsOf(event, sinceMs, feel).map(({ corners }) =>
    allOf(corners).map((corner) => placeOf(LAYOUT, corner)),
  );
}

/** Returns the two ends of each bolt an event shows as it sets out. */
function endsOf(event: FieldEvent): readonly (readonly Place[])[] {
  return cornersOf(event, 0).map((corners) =>
    corners.filter((_, i) => i === 0 || i === corners.length - 1),
  );
}

/** Returns which side of a line straight up from 4 across each inner corner of an event's only bolt lies on, -1 or 1. */
function sidesOf(event: FieldEvent, sinceMs: number): readonly number[] {
  const [corners = []] = cornersOf(event, sinceMs);
  return corners.slice(1, -1).map(({ x }) => Math.sign(x - 4));
}

/** Expects each of a bolt's corners on the other side of its line from the last, by how far off it they lie. */
function expectInTurn(offs: readonly number[]): void {
  const turned = offs.slice(1).map((off, i) => off * (offs[i] ?? 0));
  for (const product of turned) expect(product).toBeLessThan(0);
}

describe("Bolts", () => {
  it("runs static to a sleeper from where it sets out", () => {
    expect(endsOf(ARC)).toEqual([
      [
        { x: 4, y: 6 },
        { x: 4, y: 9 },
      ],
    ]);
  });

  it("zigzags every 0.3 widths, 0.08 to 0.13 to either side in turn", () => {
    const [corners = []] = cornersOf(ARC, 0);
    const between = corners.slice(1, -1);

    expect(between).toHaveLength(9);
    between.forEach(({ x, y }, i) => {
      expect(Math.abs(x - 4)).toBeGreaterThan(0.077);
      expect(Math.abs(x - 4)).toBeLessThanOrEqual(0.13);
      expect(y).toBeCloseTo(6 + 0.3 * (i + 1));
    });
    expectInTurn(between.map(({ x }) => x - 4));
  });

  it("zigzags across a line at a slant too", () => {
    const [corners = []] = cornersOf(
      eventOf((events) => {
        events.addArc({ x: 5, y: 7 }, "light", { x: 4, y: 6 });
      }),
      0,
    );

    const offs = corners
      .slice(1, -1)
      .map(({ x, y }) => (x - 4 - (y - 6)) / Math.SQRT2);
    for (const off of offs) {
      expect(Math.abs(off)).toBeGreaterThan(0.077);
      expect(Math.abs(off)).toBeLessThanOrEqual(0.13);
    }
    expect(offs).toHaveLength(4);
    expectInTurn(offs);
  });

  it("draws a bolt in its own corners alone where an older frame's was", () => {
    const bolts = new Bolts();
    bolts.arc(ARC, 900);
    const frame = createFrame();
    const moment = { ...AS_STEPPED, playMs: 900 };
    bolts.addTo(frame.bolts, LAYOUT, moment);
    clearFrame(frame);

    bolts.addTo(frame.bolts, LAYOUT, moment);

    expect(frame.bolts.at(0).corners.count).toBe(11);
  });

  it("draws a bolt 0.09 widths wide, and fades it out in 160 ms", () => {
    const [starts] = boltsOf(ARC, 0);
    const [fades] = boltsOf(ARC, 80);

    expect(starts?.width).toBeCloseTo(1.8);
    expect(starts?.alpha).toBe(1);
    expect(fades?.alpha).toBe(0.5);
    expect(boltsOf(ARC, 160)).toEqual([]);
  });

  it("holds a zigzag for 50 ms, then flicks each corner over to the other side", () => {
    const [starts = [], holds = [], flickers = []] = [0, 49, 50].map((ms) =>
      sidesOf(ARC, ms),
    );

    expect(cornersOf(ARC, 49)).toEqual(cornersOf(ARC, 0));
    expect(holds).toEqual(starts);
    expect(flickers).toEqual(starts.map((side) => -side));
  });

  it("holds one zigzag all along with Less motion", () => {
    const less = feelFor(PINNED_FEEL, false);

    expect(cornersOf(ARC, 159, less)).toEqual(cornersOf(ARC, 0, less));
  });

  it("sets out to either side, some to each", () => {
    const firsts = Array.from(
      { length: 12 },
      (_, i) => sidesOf({ ...ARC, serial: i + 1 }, 0)[0],
    );

    expect(new Set(firsts)).toEqual(new Set([-1, 1]));
  });

  describe("as a jolt leaves you", () => {
    it("runs along the rug from you to half a width short of each wall", () => {
      expect(endsOf(joltFrom(4, 5))).toEqual([
        [
          { x: 4, y: 0.95 },
          { x: 0.5, y: 0.95 },
        ],
        [
          { x: 4, y: 0.95 },
          { x: 8.5, y: 0.95 },
        ],
      ]);
    });

    it("zigzags to each wall its own way", () => {
      const [left = [], right = []] = cornersOf(joltFrom(4.5, 5), 0).map(
        (corners) => corners.map(({ y }) => Math.abs(y - 0.95)),
      );

      const apart = left.map((off, i) => Math.abs(off - (right[i] ?? off)));
      expect(Math.max(...apart)).toBeGreaterThan(0.01);
    });

    it("runs to the far wall alone from beside the other", () => {
      expect(endsOf(joltFrom(0.5, 5))).toEqual([
        [
          { x: 0.5, y: 0.95 },
          { x: 8.5, y: 0.95 },
        ],
      ]);
    });

    it("goes 2.5 widths straight up where it found none of the flock", () => {
      const [, , up] = endsOf(joltFrom(4, 0));

      expect(up).toEqual([
        { x: 4, y: 1 },
        { x: 4, y: 3.5 },
      ]);
    });
  });
});
