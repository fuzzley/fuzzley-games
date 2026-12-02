import { lerp } from "@fz/core/math";
import { settleAt, wobbleAt } from "@fz/core/motion";
import { CHARGES, type Charge } from "../../../rules/catalog/charges";
import { tapOn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { FLUFFY, FRIZZY, chargeMoment, letGoMoment } from "./charge";

/** Returns the moment the fur's charge steps in from a level to another. */
function step(was: Charge, is: Charge): Moment {
  return chargeMoment(tapOn({ charge: was }, { charge: is }), FEEL);
}

/** Returns the frame a moment shows at a time. */
function at(moment: Moment, ms: number): MomentFrame {
  return sampleAt(moment, ms, frameFor());
}

/** Returns the charge the sketch's charge() springs to at a time, from a level to another. */
function sprungTo(was: number, is: number, ms: number): number {
  return Math.max(0, Math.min(3.35, lerp(was, is, settleAt(ms / 280, 1.25))));
}

describe("chargeMoment", () => {
  it("shows the new level from the tap", () => {
    expect(at(step(1, 2), 0).look.charge).toBe(2);
  });

  it.each([
    [1, 2, 60],
    [1, 2, 120],
    [0, 3, 110],
    [3, 0, 110],
    [2, 1, 200],
  ] as const)(
    "springs the fur from %i past %i and back over 280: at %i",
    (was, is, ms) => {
      // Traced half a frame apart, within a hundredth of a level of the sketch's.
      expect(
        Math.abs(at(step(was, is), ms).charge - sprungTo(was, is, ms)),
      ).toBeLessThan(0.01);
    },
  );

  it("springs the fur no higher than 3.35 as it goes Frizzy from Sleek", () => {
    expect(at(step(0, 3), 90).charge).toBe(3.35);
  });

  it("never springs the fur below its lowest charge as it calms", () => {
    const moment = step(3, 0);

    expect(
      Math.min(...[80, 110, 140, 170].map((ms) => at(moment, ms).charge)),
    ).toBe(0);
  });

  it("rests on the new level once it has sprung", () => {
    expect(at(step(1, 2), 280).charge).toBe(2);
  });

  it.each([
    [1, 2, 1.03],
    [2, 1, 0.97],
  ] as const)(
    "squashes the fur 3%% as it rises and stretches it as it calms: from %i to %i",
    (was, is, squash) => {
      expect(at(step(was, is), 70).body.squash).toBeCloseTo(
        lerp(1, squash, wobbleAt(0.25, 1.5)),
        12,
      );
    },
  );

  it("shuts the eyes as the fur calms, for 0.6 of its spring", () => {
    const moment = step(2, 1);

    expect([
      at(moment, 0).face,
      at(moment, 167).face,
      at(moment, 168).face,
    ]).toEqual(["blink", "blink", "rest"]);
  });

  it("opens the eyes wide as the fur goes Frizzy, for 1.6 of its spring", () => {
    const moment = step(2, 3);

    expect([
      at(moment, 0).face,
      at(moment, 447).face,
      at(moment, 448).face,
    ]).toEqual(["wide", "wide", "rest"]);
  });

  it("leaves the eyes be as the fur rises short of Frizzy", () => {
    expect(step(1, 2).faces).toEqual([]);
  });

  it.each([40, 150, 300])(
    "leans the fuzzball 1.6 degrees each way as the fur goes Frizzy, dying away over 1.4 of its spring: at %i",
    (ms) => {
      expect(
        Math.abs(
          at(step(2, 3), ms).body.turn -
            1.6 * Math.sin(ms / 20) * Math.max(0, 1 - ms / 392),
        ),
      ).toBeLessThan(0.05);
    },
  );

  it("leans no more once its lean has died away", () => {
    expect(at(step(2, 3), 392).body.turn).toBeCloseTo(0, 12);
  });

  it("doesn't lean the fuzzball as the fur rises short of Frizzy", () => {
    expect(step(1, 2).body.turn).toBeUndefined();
  });

  it("flickers the sparks at a charge's pace for 2.2 of its spring", () => {
    expect(step(2, 3).effects).toEqual([
      { kind: "sparks", atMs: 0, untilMs: 2.2 * 280 },
    ]);
  });

  it("plays for as long as its sparks flicker", () => {
    expect(step(2, 3).untilMs).toBe(2.2 * 280);
  });

  it.each([
    [0, 1, "charge-1"],
    [1, 3, "charge-3"],
    [3, 1, "calm"],
    [2, 0, "calm"],
    // A tile tapped at the level the fur has calms it, as the sketch's does.
    [2, 2, "calm"],
  ] as const)("sounds a step from %i to %i as %s", (was, is, sound) => {
    expect(step(was, is).cues).toEqual([{ kind: "play", atMs: 0, sound }]);
  });
});

describe("the charges a moment names", () => {
  it("names Fluffy and Frizzy by their places in the catalog", () => {
    expect([FLUFFY, FRIZZY]).toEqual([
      CHARGES.indexOf("fluffy"),
      CHARGES.indexOf("frizzy"),
    ]);
  });
});

describe("letGoMoment", () => {
  /** Returns the moment a finger lifts in where the hold left the fur at a charge, reaching a level. */
  function letGo(held: number, is: Charge): Moment {
    return letGoMoment(
      held,
      tapOn({ charge: 1 }, { charge: is }, { held }),
      FEEL,
    );
  }

  it.each([0, 70, 140, 210])(
    "springs the fur from where the hold left it to the level it reached over 280: at %i",
    (ms) => {
      expect(at(letGo(2.4, 2), ms).charge).toBeCloseTo(
        lerp(2.4, 2, settleAt(ms / 280, 1.25)),
        12,
      );
    },
  );

  it("wobbles the fur 5% as the finger lifts", () => {
    expect(at(letGo(2.4, 2), 70).body.squash).toBeCloseTo(
      1 + 0.05 * wobbleAt(0.25, 1.5),
      12,
    );
  });

  it("opens the eyes wide for 1.4 of its spring where the fur reached Frizzy", () => {
    const moment = letGo(2.8, 3);

    expect([
      at(moment, 0).face,
      at(moment, 391).face,
      at(moment, 392).face,
    ]).toEqual(["wide", "wide", "rest"]);
  });

  it("leaves the eyes be where the fur reached a level short of Frizzy", () => {
    expect(letGo(2.4, 2).faces).toEqual([]);
  });

  it("flickers the sparks at a charge's pace for 2.2 of its spring", () => {
    expect(letGo(2.8, 3).effects).toEqual([
      { kind: "sparks", atMs: 0, untilMs: 2.2 * 280 },
    ]);
  });

  it("cuts the charging sound short and sounds the level the fur rose to", () => {
    expect(letGo(2.4, 2).cues).toEqual([
      { kind: "stop", atMs: 0, sound: "charging" },
      { kind: "play", atMs: 0, sound: "charge-2" },
    ]);
  });

  it("only cuts the charging sound short where the fur stays at its level", () => {
    const moment = letGoMoment(
      1.3,
      tapOn({ charge: 1 }, { charge: 1 }, { held: 1.3 }),
      FEEL,
    );

    expect(moment.cues).toEqual([{ kind: "stop", atMs: 0, sound: "charging" }]);
  });
});
