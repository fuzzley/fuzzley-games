import { lerp } from "@fz/core/math";
import { wobbleAt } from "@fz/core/motion";
import { tapOn } from "../../../testing/taps";
import { eased } from "../easing";
import { FEEL } from "../feel";
import type { At, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { gazeAt, wornAt } from "./places";
import { takeOffMoment } from "./take_off";

/** The tile a thing is tapped on to take it off: Nothing's, below the fuzzball and to its left. */
const TILE: At = [-150, 400];

/** Where a crown is worn. */
const CROWN = wornAt({ id: "crown" });

/** The moment a crown is taken off in, Nothing's tile tapped. */
const OFF = takeOffMoment(
  "hat",
  { id: "crown" },
  tapOn({ hat: "crown" }, {}, { tile: TILE }),
  FEEL,
);

/** Returns the frame the crown coming off shows at a time. */
function at(ms: number): MomentFrame {
  return sampleAt(OFF, ms, frameFor());
}

describe("takeOffMoment", () => {
  it("lifts the thing 18 units over 110, swelling 6%, easing out", () => {
    const { hat } = at(55).worn;

    expect(hat.y).toBeCloseTo(-18 * eased("out", 0.5), 12);
    expect(hat.scale).toBeCloseTo(1 + 0.06 * eased("out", 0.5), 12);
  });

  it("keeps it on the fuzzball as it lifts, off once it has", () => {
    expect([at(109).look.hat, at(110).look.hat]).toEqual([
      { id: "crown" },
      undefined,
    ]);
  });

  it("stands the fur under a hat up as it lifts", () => {
    expect([at(0).unpressed, at(109).unpressed, at(110).unpressed]).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("stands the fur under a hat up as anything else lifts off, as the sketch's takeOff() does", () => {
    const moment = takeOffMoment(
      "glasses",
      { id: "roundSpecs" },
      tapOn({ hat: "beanie", glasses: "roundSpecs" }, { hat: "beanie" }),
      FEEL,
    );

    expect(sampleAt(moment, 50, frameFor()).unpressed).toBe(true);
  });

  it("looks 30 above it as it lifts", () => {
    const frame = at(50);

    expect([frame.gazeX, frame.gazeY]).toEqual(
      gazeAt([CROWN[0], CROWN[1] - 30], FEEL),
    );
  });

  it("flies it home from where it lifted to its tile over 200", () => {
    const [flying] = at(110).flying;

    expect([flying?.thing, flying?.x, flying?.y, flying?.scale]).toEqual([
      { id: "crown" },
      0,
      -18,
      1.06,
    ]);
  });

  it("flies it faster as it goes, shrinking to 55% and turning 14 degrees by its tile", () => {
    const [flying] = at(210).flying;
    const f = eased("in", 0.5);

    expect(flying?.x).toBeCloseTo(lerp(0, TILE[0] - CROWN[0], f), 9);
    expect(flying?.y).toBeCloseTo(lerp(-18, TILE[1] - CROWN[1], f), 9);
    expect(flying?.scale).toBeCloseTo(lerp(1.06, 0.55, f), 9);
    expect(flying?.turn).toBeCloseTo(lerp(0, 14, f), 9);
  });

  it("fades it as it nears its tile, by the ease in of its ease in", () => {
    const [flying] = at(270).flying;

    expect(flying?.fade).toBeCloseTo(eased("in", eased("in", 0.8)), 2);
  });

  it("is gone once it reaches its tile", () => {
    expect(at(310).flying[0]?.thing).toBeUndefined();
  });

  it("swells the fur 3.5% as the thing lets go of it, settling over 280", () => {
    expect(at(150).body.squash).toBeCloseTo(
      1 + 0.035 * wobbleAt(40 / 280, 1.5),
      12,
    );
  });

  it("blinks for 140 as the thing comes off", () => {
    expect([at(109).face, at(110).face, at(249).face, at(250).face]).toEqual([
      "rest",
      "blink",
      "blink",
      "rest",
    ]);
  });

  it("is gone as it lifts where it was tapped on no tile", () => {
    const moment = takeOffMoment(
      "hat",
      { id: "crown" },
      tapOn({ hat: "crown" }, {}),
      FEEL,
    );

    expect(moment.flying).toEqual([]);
  });

  it("sounds the slot's note falling as the thing lifts", () => {
    expect(OFF.cues).toEqual([{ kind: "play", atMs: 0, sound: "hat-off" }]);
  });
});
