import { oval } from "../art/kit";
import {
  EFFECT_INKS,
  FLASH,
  SEAT_DROP,
  SHADOWS,
  shadowArt,
  shadowScale,
} from "./stage_parts";

describe("the stage's parts", () => {
  it("pins the seat drop and standing/seated shadow geometry", () => {
    expect(SEAT_DROP).toBe(12);
    expect(SHADOWS).toEqual({
      standing: { y: 110, rx: 84, ry: 11 },
      seated: { y: 172, rx: 104, ry: 9 },
    });
  });

  it("pins the effect ink roles and picture flash peak opacity", () => {
    expect(EFFECT_INKS).toEqual({ ring: "good", crackle: "spark" });
    expect(FLASH).toEqual({ opacity: 0.85 });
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
