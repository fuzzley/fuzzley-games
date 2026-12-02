import { lerp } from "@fz/core/math";
import { wobbleAt } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import { lookOf } from "../../../testing/looks";
import { type TapMore, tapOn } from "../../../testing/taps";
import { eased } from "../easing";
import { FEEL } from "../feel";
import type { At, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { clingMoment } from "./cling";
import { clungAt, gazeAt } from "./places";

/** The tile a clinger is tapped on, in the fuzzball's units. */
const TILE: At = [-150, 400];

/** A daisy stuck in the second of the fur's places, a star in the first. */
const DAISY = itemAt(lookOf({ clingers: ["star", "daisy"] }).clingers, 1);

/** Where the daisy sticks. */
const TO = clungAt(DAISY);

/** Returns the moment a daisy sticks in beside a star, tapped on its tile unless told otherwise. */
function daisy(liked = false, more: TapMore = { tile: TILE }) {
  return clingMoment(
    DAISY,
    liked,
    tapOn({ clingers: ["star"] }, { clingers: ["star", "daisy"] }, more),
    FEEL,
  );
}

/** Returns the frame a daisy sticking shows at a time. */
function daisyAt(ms: number, liked = false): MomentFrame {
  return sampleAt(daisy(liked), ms, frameFor());
}

/** Returns how far a clinger's wobble swings, a time after it sticks. */
function wobble(ms: number): number {
  return wobbleAt((ms - 300) / FEEL.clingWobbleMs, 2);
}

describe("clingMoment", () => {
  it("keeps the clinger on its tile while the tile dips", () => {
    expect(daisyAt(89).flying[0]?.thing).toBeUndefined();
  });

  it("flies it 210 from its tile to its place in the fur", () => {
    expect([
      daisyAt(90).flying[0]?.thing,
      daisyAt(299).flying[0]?.thing,
    ]).toEqual([DAISY, DAISY]);
  });

  it("flies it on an arc 38 units high", () => {
    const [flying] = daisyAt(195).flying;

    // Traced half a frame apart, within a unit of the sketch's curve.
    expect(
      Math.abs((flying?.y ?? 0) - (lerp(TILE[1], TO[1], 0.5) - 38 - TO[1])),
    ).toBeLessThan(1);
    expect(flying?.x).toBeCloseTo(lerp(TILE[0], TO[0], 0.5) - TO[0], 9);
  });

  it("spins it from 120 degrees back to its own turn, growing from 0.9 to its stuck size of 1.5", () => {
    const [flying] = daisyAt(90).flying;

    expect(flying?.turn).toBeCloseTo(-120 - DAISY.turn, 12);
    expect(flying?.scale).toBeCloseTo(0.9 / 1.5, 12);
  });

  it("opens the eyes wide and follows it as it flies", () => {
    const f = eased("inOut", 0.5);
    const [x, y] = gazeAt(
      [
        lerp(TILE[0], TO[0], f),
        lerp(TILE[1], TO[1], f) - 38 * eased("bump", f),
      ],
      FEEL,
    );

    const frame = daisyAt(195);

    expect(frame.face).toBe("wide");
    expect(Math.abs(frame.gazeX - x)).toBeLessThan(0.1);
    expect(Math.abs(frame.gazeY - y)).toBeLessThan(0.1);
  });

  it("sticks it 300 after the tap", () => {
    expect([
      daisyAt(299).look.clingers.length,
      daisyAt(300).look.clingers.length,
    ]).toEqual([1, 2]);
  });

  it("crackles where it sticks", () => {
    expect(daisy().effects).toEqual([{ kind: "crackle", atMs: 300, at: TO }]);
  });

  it("wobbles it twice over 320, turning 26 degrees and swelling 24%", () => {
    const [, clung] = daisyAt(340).clingers;

    expect(clung?.turn).toBeCloseTo(26 * wobble(340), 12);
    expect(clung?.scale).toBeCloseTo(1 + 0.24 * wobble(340), 12);
  });

  it("leaves the clingers stuck before it still", () => {
    expect(daisyAt(340).clingers[0]?.turn).toBe(0);
  });

  it("sways the fur 5 degrees as it sticks", () => {
    expect(daisyAt(340).fur.turn).toBeCloseTo(5 * wobble(340), 12);
  });

  it("settles once its wobble is over", () => {
    expect(daisyAt(620).clingers[1]?.turn).toBe(0);
  });

  it("looks at it for 300 once it sticks", () => {
    const [x, y] = gazeAt(TO, FEEL);

    expect([
      [daisyAt(300).gazeX, daisyAt(300).gazeY],
      [daisyAt(600).gazeX, daisyAt(600).gazeY],
    ]).toEqual([
      [x, y],
      [0, 0],
    ]);
  });

  it("looks on once it sticks", () => {
    expect(daisyAt(300).face).toBe("rest");
  });

  it("is happy for 560 once it sticks where it grants a wish", () => {
    expect([daisyAt(300, true).face, daisyAt(860, true).face]).toEqual([
      "happy",
      "rest",
    ]);
  });

  it("sticks it at once, crackling, where it was tapped on no tile", () => {
    const moment = daisy(false, {});

    expect([
      sampleAt(moment, 0, frameFor()).look.clingers.length,
      moment.effects,
    ]).toEqual([2, [{ kind: "crackle", atMs: 0, at: TO }]]);
  });

  it("refuses a clinger the look after the tap doesn't wear", () => {
    const stage = tapOn({}, { clingers: ["star"] }, { tile: TILE });

    expect(() => clingMoment(DAISY, false, stage, FEEL)).toThrow(
      new RangeError(
        "A clinger sticks in the look the stage shows after the tap.",
      ),
    );
  });

  it("sounds as it sticks", () => {
    expect(daisy().cues).toEqual([{ kind: "play", atMs: 300, sound: "cling" }]);
  });

  it("sounds at once where it sticks at once", () => {
    expect(daisy(false, {}).cues).toEqual([
      { kind: "play", atMs: 0, sound: "cling" },
    ]);
  });
});
