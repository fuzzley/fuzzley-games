import { wobbleAt } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import { tapOn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { dyedMoment, soakMoment } from "./dye";

/** The moment blue fur is dyed gold in. */
const GOLD = soakMoment(tapOn({ dye: "blue" }, { dye: "gold" }), FEEL, "dye");

/** Returns the frame a moment shows at a time, blue fur dyed gold unless told otherwise. */
function at(ms: number, moment: Moment = GOLD): MomentFrame {
  return sampleAt(moment, ms, frameFor());
}

/** Returns how far through an in-and-out easing a share is, as the sketch's easeInOut(). */
function inOut(done: number): number {
  return done < 0.5 ? 4 * done ** 3 : 1 - (-2 * done + 2) ** 3 / 2;
}

describe("soakMoment", () => {
  it("shows the old dye while the new one soaks up, the new one from 340", () => {
    expect([at(339).look.dye, at(340).look.dye]).toEqual(["blue", "gold"]);
  });

  it.each([0, 100, 170, 300])(
    "soaks the new dye up from 175 below the middle to 205 above it over 340: at %i",
    (ms) => {
      expect(at(ms).soak?.fromY).toBeCloseTo(
        175 + (-205 - 175) * inOut(ms / 340),
        12,
      );
    },
  );

  it("soaks the new look up the fur", () => {
    expect(at(100).soak?.look.dye).toBe("gold");
  });

  it("stops soaking once the stage shows the new dye", () => {
    expect(at(340).soak).toBeUndefined();
  });

  it.each([0, 170, 339])(
    "follows the dye up with the eyes, from 6 down to 5 up: at %i",
    (ms) => {
      expect(at(ms).gazeY).toBeCloseTo(6 + (-5 - 6) * (ms / 340), 12);
    },
  );

  it("looks ahead again once the dye has soaked up", () => {
    expect(at(340).gazeY).toBe(0);
  });

  it("swells the fur 2% halfway through its soak", () => {
    expect(at(170).body.squash).toBeCloseTo(1.02, 12);
  });

  it("brings the fur back as the soak ends", () => {
    expect(at(340).body.squash).toBeCloseTo(1, 12);
  });

  it("wobbles the fur 3% once it has soaked up", () => {
    expect(at(425).body.squash).toBeCloseTo(
      1 + 0.03 * wobbleAt(85 / 340, 1.5),
      12,
    );
  });

  it("blinks once the dye has soaked up, until 1.5 of its soak", () => {
    expect([at(339).face, at(340).face, at(509).face, at(510).face]).toEqual([
      "rest",
      "blink",
      "blink",
      "rest",
    ]);
  });

  it("soaks a pattern up as it does a dye", () => {
    const moment = soakMoment(
      tapOn({ pattern: "plain" }, { pattern: "stripes", second: "cotton" }),
      FEEL,
      "pattern",
    );

    expect(at(100, moment).soak?.look.pattern).toBe("stripes");
  });

  it("sounds as the dye starts soaking up", () => {
    expect(GOLD.cues).toEqual([{ kind: "play", atMs: 0, sound: "dye" }]);
  });
});

describe("dyedMoment", () => {
  /** Returns the moment a daisy stuck after a star is dyed gold in. */
  function daisyDyed(): Moment {
    return dyedMoment(
      "clingers",
      tapOn(
        { clingers: ["star", "daisy"] },
        { clingers: ["star", { id: "daisy", dye: "gold" }] },
      ),
      FEEL,
    );
  }

  it("swells a hat dyed 16% and wobbles it back over 260", () => {
    const moment = dyedMoment(
      "hat",
      tapOn({ hat: "beanie" }, { hat: { id: "beanie", dye: "gold" } }),
      FEEL,
    );

    expect(at(65, moment).worn.hat.scale).toBeCloseTo(
      1 + 0.16 * wobbleAt(0.25, 1.5),
      12,
    );
  });

  it("shows the thing dyed from the tap", () => {
    const moment = dyedMoment(
      "hat",
      tapOn({ hat: "beanie" }, { hat: { id: "beanie", dye: "gold" } }),
      FEEL,
    );

    expect(at(0, moment).look.hat).toEqual({ id: "beanie", dye: "gold" });
  });

  it("swells the clinger that stuck last", () => {
    expect(itemAt(at(65, daisyDyed()).clingers, 1).scale).toBeCloseTo(
      1 + 0.16 * wobbleAt(0.25, 1.5),
      12,
    );
  });

  it("leaves the clingers that stuck before it still", () => {
    expect(itemAt(at(65, daisyDyed()).clingers, 0).scale).toBe(1);
  });

  it("refuses to dye the clingers of a look that wears none", () => {
    expect(() => dyedMoment("clingers", tapOn({}, {}), FEEL)).toThrow(
      RangeError,
    );
  });

  it("sounds as the thing is dyed", () => {
    expect(daisyDyed().cues).toEqual([{ kind: "play", atMs: 0, sound: "dye" }]);
  });
});
