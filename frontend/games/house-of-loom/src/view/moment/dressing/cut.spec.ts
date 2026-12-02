import { lerp } from "@fz/core/math";
import { settleAt, wobbleAt } from "@fz/core/motion";
import type { Charge } from "../../../rules/catalog/charges";
import { tapOn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { cutMoment } from "./cut";

/** Returns the moment a round cut is cut spiky in, at a charge. */
function cut(charge: Charge = 2): Moment {
  return cutMoment(
    tapOn({ cut: "round", charge }, { cut: "spiky", charge }),
    FEEL,
  );
}

/** Returns the frame a cut at a charge shows at a time. */
function at(ms: number, charge: Charge = 2): MomentFrame {
  return sampleAt(cut(charge), ms, frameFor());
}

describe("cutMoment", () => {
  it("shows the old cut as the fur pulls in, the new one from 120", () => {
    expect([at(119).look.cut, at(120).look.cut]).toEqual(["round", "spiky"]);
  });

  it.each([30, 60, 90])(
    "pulls the fur's charge in by 1.6 over 120, easing in: at %i",
    (ms) => {
      // Traced half a frame apart, within a hundredth of a level of the sketch's.
      expect(
        Math.abs(at(ms).charge - (2 - 1.6 * (ms / 120) ** 3)),
      ).toBeLessThan(0.01);
    },
  );

  it("pulls the fur in no lower than its lowest charge", () => {
    expect(at(119, 1).charge).toBe(0);
  });

  it.each([120, 200, 300, 440])(
    "springs the new cut out from 1.6 below its charge, past it and back over 320: at %i",
    (ms) => {
      expect(at(ms).charge).toBeCloseTo(
        lerp(0.4, 2, settleAt((ms - 120) / 320, 1.25)),
        12,
      );
    },
  );

  it("springs a cut with little charge out from none", () => {
    expect(at(120, 1).charge).toBe(0);
  });

  it("squashes the fur 5% as it pulls in, easing in", () => {
    expect(at(60).body.squash).toBeCloseTo(1 - 0.05 * 0.5 ** 3, 12);
  });

  it("wobbles the fur 5% as the new cut springs out", () => {
    expect(at(200).body.squash).toBeCloseTo(
      1 + 0.05 * wobbleAt(80 / 320, 1.5),
      12,
    );
  });

  it("shuts the eyes until 0.4 into the spring, then is happy until 2 into it", () => {
    expect([
      at(0).face,
      at(247).face,
      at(248).face,
      at(759).face,
      at(760).face,
    ]).toEqual(["blink", "blink", "happy", "happy", "rest"]);
  });

  it("drops 12 trimmings in the fur's dye 60 after the tap, flying every way and falling over 760", () => {
    expect(cut().effects).toEqual([
      {
        kind: "fluff",
        atMs: 60,
        at: [0, -6],
        dyes: ["blue"],
        count: 12,
        lifeMs: 760,
        speed: 118,
        rise: 0,
        spread: [0, 360],
        seed: "spiky".length * 61,
      },
    ]);
  });

  it("is over once its trimmings have fallen", () => {
    expect(cut().untilMs).toBe(820);
  });

  it("sounds as the fur is cut", () => {
    expect(cut().cues).toEqual([{ kind: "play", atMs: 0, sound: "cut" }]);
  });
});
