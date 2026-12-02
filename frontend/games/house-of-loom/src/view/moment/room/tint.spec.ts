import { wobbleAt } from "@fz/core/motion";
import type { SpotId } from "../../../rules/catalog/spots";
import type { ShortDecor } from "../../../testing/rooms";
import { tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { tintMoment } from "./tint";

/** The bedroom as a game finds it. */
const BEDROOM: ShortDecor = {
  walls: "starsWall",
  floor: { id: "carpet", dye: "blue" },
  rug: { id: "roundRug", dye: "gold" },
  window: "moonWindow",
  hanging: "yarnShelf",
  big: "bed",
  above: "starMobile",
};

/** The bedroom with its bed dyed coral. */
const CORAL_BED: ShortDecor = { ...BEDROOM, big: { id: "bed", dye: "coral" } };

/** Returns the moment a spot's thing of the bedroom is dyed in. */
function tinted(spot: SpotId): Moment {
  return tintMoment(spot, tapIn(BEDROOM, CORAL_BED), FEEL);
}

/** Returns the frame a moment shows at a time. */
function at(moment: Moment, ms: number): MomentFrame {
  return sampleAt(moment, ms, frameFor());
}

describe("tintMoment", () => {
  it("shows the thing dyed from the tap", () => {
    expect(at(tinted("big"), 0).decor?.big).toEqual({
      id: "bed",
      dye: "coral",
    });
  });

  it.each(["window", "hanging", "above", "big", "corner"] as const)(
    "swells a thing in %s 10% and wobbles it back over 300",
    (spot) => {
      const moment = tinted(spot);

      expect([at(moment, 75).spots[spot].scale, moment.untilMs]).toEqual([
        expect.closeTo(1 + 0.1 * wobbleAt(0.25, 1.5), 12),
        300,
      ]);
    },
  );

  it.each(["walls", "floor", "rug"] as const)(
    "blinks %s back from 55% shown over 240, easing out, rather than swelling it",
    (spot) => {
      const moment = tinted(spot);
      const part = at(moment, 120).spots[spot];

      expect([part.fade, part.scale, moment.untilMs]).toEqual([
        expect.closeTo(0.45 * (1 - 0.875), 12),
        1,
        240,
      ]);
    },
  );

  it("turns and scales its thing about its middle", () => {
    expect(tinted("big").spots.big?.about).toBe("middle");
  });

  it("sounds as the swatch is tapped", () => {
    expect(tinted("rug").cues).toEqual([
      { kind: "play", atMs: 0, sound: "dye" },
    ]);
  });

  it("leaves the fuzzball and every other spot's thing at rest", () => {
    const moment = tinted("big");

    expect([moment.body, moment.faces, Object.keys(moment.spots)]).toEqual([
      {},
      [],
      ["big"],
    ]);
  });
});
