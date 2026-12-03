import { lerp } from "@fz/core/math";
import { settleAt, wobbleAt } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import { tapOn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { surpriseMoment } from "./surprise";

/** The moment a beanie and a star puff away and a crown, glasses and 2 clingers land, the fur from Soft to Frizzy. */
const SURPRISE = surpriseMoment(
  "surprise",
  tapOn(
    { hat: "beanie", clingers: ["star"], charge: 1, dye: "blue" },
    {
      hat: "crown",
      glasses: "goggles",
      clingers: ["daisy", "star"],
      charge: 3,
      dye: "gold",
    },
  ),
  FEEL,
);

/** Returns the frame Surprise me shows at a time. */
function at(ms: number): MomentFrame {
  return sampleAt(SURPRISE, ms, frameFor());
}

describe("surpriseMoment", () => {
  it("shows the old look as it puffs away, the new one from 140", () => {
    expect([at(139).look.hat, at(140).look.hat]).toEqual([
      { id: "beanie" },
      { id: "crown" },
    ]);
  });

  it("shrinks everything worn by half as it puffs away, easing in", () => {
    expect(at(70).worn.hat.scale).toBeCloseTo(1 - 0.5 * 0.5 ** 3, 12);
  });

  it("fades everything worn away as it puffs away, easing in", () => {
    expect(at(70).worn.hat.fade).toBeCloseTo(0.5 ** 3, 12);
  });

  it("puffs the clingers away with the rest", () => {
    expect(itemAt(at(70).clingers, 0).fade).toBeCloseTo(0.5 ** 3, 12);
  });

  it("squashes the fur 10% as it puffs away, eyes wide", () => {
    const frame = at(70);

    expect([frame.body.squash, frame.face]).toEqual([
      1 - 0.1 * 0.5 ** 3,
      "wide",
    ]);
  });

  it.each([
    ["hat", 0],
    ["glasses", 1],
  ] as const)(
    "lands the %s a thing at a time, 55 apart, springing on from 40% over 300",
    (slot, order) => {
      const landsAt = 140 + order * 55;

      expect(at(landsAt + 90).worn[slot].scale).toBeCloseTo(
        0.4 + 0.6 * settleAt(90 / 300, 1.25),
        12,
      );
    },
  );

  it("keeps a thing of the new look hidden until its turn to land", () => {
    expect(at(194).worn.glasses.fade).toBe(1);
  });

  it("shows a thing of the new look over a quarter of its spring", () => {
    expect([at(140 + 37.5).worn.hat.fade, at(140 + 75).worn.hat.fade]).toEqual([
      0.5, 0,
    ]);
  });

  it("lands the clingers after the 5 slots, 55 apart, in the order they stuck", () => {
    const firstOn = 140 + 5 * 55 + 75;
    const secondStarts = 140 + 6 * 55;

    expect([
      itemAt(at(firstOn).clingers, 0).fade,
      itemAt(at(secondStarts - 1).clingers, 1).fade,
    ]).toEqual([0, 1]);
  });

  it("springs the fur's charge up from 1.2 below the new look's over 300", () => {
    expect(at(240).charge).toBeCloseTo(
      lerp(1.8, 3, settleAt(100 / 300, 1.25)),
      12,
    );
  });

  it("wobbles the fur 6% over 320 as the new look lands", () => {
    expect(at(220).body.squash).toBeCloseTo(
      1 + 0.06 * wobbleAt(80 / 320, 1.5),
      12,
    );
  });

  it("blinks for 200 as the new look lands, then is happy until 800", () => {
    expect([
      at(140).face,
      at(339).face,
      at(340).face,
      at(939).face,
      at(940).face,
    ]).toEqual(["blink", "blink", "happy", "happy", "rest"]);
  });

  it("puffs a cloud of 16 tufts in the new look's dye 40 after the tap", () => {
    expect(SURPRISE.effects).toEqual([
      {
        kind: "fluff",
        atMs: 40,
        at: [0, 0],
        dyes: ["gold"],
        count: 16,
        lifeMs: 620,
        speed: 150,
        rise: 0,
        spread: [0, 360],
        seed: 131,
      },
    ]);
  });

  it("is over once the eyes rest, after the last clinger has sprung on", () => {
    expect(SURPRISE.untilMs).toBe(140 + 800);
  });
  it.each(["restart", "album"] as const)(
    "keeps the eyes happy only until 700 after the new look lands for %s, as the sketch plays it",
    (how) => {
      const moment = surpriseMoment(how, tapOn({}, { hat: "crown" }), FEEL);

      expect(moment.faces.at(-1)).toEqual({ atMs: 140 + 700, face: "rest" });
    },
  );

  it.each([
    ["surprise", ["surprise"]],
    ["restart", ["restart"]],
    ["album", ["button"]],
  ] as const)(
    "sounds %s as it starts, as its way of changing the look does",
    (how, sounds) => {
      expect(
        surpriseMoment(how, tapOn({}, { hat: "crown" }), FEEL).cues.map(
          (cue) => cue.sound,
        ),
      ).toEqual(sounds);
    },
  );
});
