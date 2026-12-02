import { designText } from "../../testing/design_files";
import { oval } from "../art/kit";
import {
  EFFECT_INKS,
  FLASH,
  SEAT_DROP,
  SHADOWS,
  shadowArt,
  shadowScale,
} from "./stage_parts";

/** The design's look.mjs, which draws the stage and the fuzzball. */
const LOOK = designText("art/look.mjs");

/** The sketch's screen and motion, which draw the effects. */
const SKETCH =
  designText("sketch/room/screen.mjs") + designText("sketch/room/motion.mjs");

describe("the stage's parts", () => {
  it("keep the design's numbers", () => {
    const { standing, seated } = SHADOWS;
    expect(
      [
        `translate(0 ${String(SEAT_DROP)})`,
        `seated ? ${String(seated.y)} : ${String(standing.y)}`,
        `(seated ? ${String(seated.rx)} : ${String(standing.rx)}) * near`,
        `(seated ? ${String(seated.ry)} : ${String(standing.ry)}) * near`,
        'palette.mode === "dark" ? "#050a14" : "#3a4658"',
        'opacity="0.22"',
        "Math.max(0.5, 1 - (pose.lift ?? 0) / 150)",
        "charge > 2.4",
        "Math.min(1, (charge - 2.4) / 0.6)",
      ].filter((line) => !LOOK.includes(line)),
    ).toEqual([]);
  });

  it("draw the effects in the sketch's inks, and its flash as strong", () => {
    expect(
      [
        `ring(ms - 40, [0, 0], palette.${EFFECT_INKS.ring})`,
        `crackle(since, to, palette.${EFFECT_INKS.crackle})`,
        `frame.flash * ${String(FLASH.opacity * 100)}`,
      ].filter((line) => !SKETCH.includes(line)),
    ).toEqual([]);
  });

  describe("shadowArt", () => {
    it("is a faint oval under the fuzzball standing, in a light palette's shade", () => {
      expect(shadowArt(false, "light")).toEqual(
        oval(0, 0, 84, 11, 0x3a4658, 0, { opacity: 0.22 }),
      );
    });

    it("is a wider, flatter one under a seat, in a dark palette's shade", () => {
      expect(shadowArt(true, "dark")).toEqual(
        oval(0, 0, 104, 9, 0x050a14, 0, { opacity: 0.22 }),
      );
    });

    it("lies below the fuzzball's ground, where asked, standing", () => {
      expect(shadowArt(false, "dark", true)).toEqual(
        oval(0, 110, 84, 11, 0x050a14, 0, { opacity: 0.22 }),
      );
    });

    it("lies further below it, where asked, under a seat", () => {
      expect(shadowArt(true, "light", true)).toEqual(
        oval(0, 172, 104, 9, 0x3a4658, 0, { opacity: 0.22 }),
      );
    });
  });

  describe("shadowScale", () => {
    it.each([
      [0, 1],
      [30, 0.8],
      [75, 0.5],
      [150, 0.5],
      [-15, 1.1],
    ])("is the shadow's size with the fuzzball %d units up", (lift, scale) => {
      expect(shadowScale(lift)).toBeCloseTo(scale);
    });
  });
});
