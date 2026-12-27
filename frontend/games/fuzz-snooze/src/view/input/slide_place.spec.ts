import { type FieldView, layOut } from "../../rules/field/field";
import { SKY_WIDTH } from "../../rules/field/sky";
import { STEP_S } from "../../rules/stepper";
import { PINNED_TUNING, type Tuning } from "../../rules/tuning";
import { SlidePlace } from "./slide_place";

/** How far past reaching a napper you are sent, so you push it: a step's slide. */
const PAST = PINNED_TUNING.slideSpeed * STEP_S;

/** Returns a field with you at a place on the rug, among nappers at others, played by the numbers given. */
function fieldWith(
  x: number,
  nappers: readonly number[] = [],
  tuning: Tuning = PINNED_TUNING,
): FieldView {
  const field = layOut(1, "normal", tuning);
  field.you.x = x;
  for (const napperX of nappers) {
    field.rug.push({ id: 100, kind: "light", x: napperX, pushed: 0 });
  }
  return field;
}

describe("SlidePlace", () => {
  it("sends you nowhere at first", () => {
    expect(new SlidePlace().read(fieldWith(4))).toBeNull();
  });

  it("sends you to a place, from frame to frame", () => {
    const slide = new SlidePlace();
    const field = fieldWith(4);

    slide.goTo(7);

    expect([slide.read(field), slide.read(field)]).toEqual([7, 7]);
  });

  it.each([
    ["off the sky", 12, []],
    ["past a napper", 7, [6]],
  ])("sends you to a place %s", (_, x, nappers) => {
    const slide = new SlidePlace();

    slide.goTo(x);

    expect(slide.read(fieldWith(4, nappers))).toBe(x);
  });

  it("sends you as far from where you stand as the place is moved on, all told", () => {
    const slide = new SlidePlace();
    slide.moveBy(-2);

    slide.moveBy(0.5);

    expect(slide.read(fieldWith(4))).toBe(2.5);
  });

  it("moves the place on from where it was, though you are still on the way", () => {
    const slide = new SlidePlace();
    slide.moveBy(3);
    slide.read(fieldWith(2));

    slide.moveBy(1);

    expect(slide.read(fieldWith(2.1))).toBe(6);
  });

  it("forgets a move before you were sent to a place", () => {
    const slide = new SlidePlace();
    slide.moveBy(-2);

    slide.goTo(7);

    expect(slide.read(fieldWith(4))).toBe(7);
  });

  it("sends you nowhere once stopped, a move before it forgotten", () => {
    const slide = new SlidePlace();
    slide.goTo(7);
    slide.moveBy(1);

    slide.stop();

    expect(slide.read(fieldWith(4))).toBeNull();
  });

  describe("at a wall", () => {
    it.each([
      ["left", -20, 0.5],
      ["right", 20, SKY_WIDTH - 0.5],
    ])("moves the place no further, on the %s", (_, widths, end) => {
      const slide = new SlidePlace();

      slide.moveBy(widths);

      expect(slide.read(fieldWith(4))).toBe(end);
    });

    it("moves the place back from the wall at once", () => {
      const slide = new SlidePlace();
      const field = fieldWith(1);
      slide.moveBy(-20);
      slide.read(field);

      slide.moveBy(0.25);

      expect(slide.read(field)).toBe(0.75);
    });
  });

  describe("at a napper", () => {
    it.each([
      ["left", -20, [2], 3 - PAST],
      ["right", 20, [6], 5 + PAST],
    ])(
      "moves the place on until you push it, on the %s",
      (_, widths, nappers, end) => {
        const slide = new SlidePlace();

        slide.moveBy(widths);

        expect(slide.read(fieldWith(4, nappers))).toBeCloseTo(end);
      },
    );

    it("goes further past reaching it the faster you slide", () => {
      const slide = new SlidePlace();
      const faster: Tuning = { ...PINNED_TUNING, slideSpeed: 12 };

      slide.moveBy(20);

      expect(slide.read(fieldWith(4, [6], faster))).toBeCloseTo(5 + 2 * PAST);
    });

    it("moves the place back from there, however far on it was moved", () => {
      const slide = new SlidePlace();
      const field = fieldWith(5, [6]);
      slide.moveBy(2);
      slide.read(field);

      slide.moveBy(-1);

      expect(slide.read(field)).toBeCloseTo(4 + PAST);
    });

    it("goes by the nearest that way, whatever order they landed in", () => {
      const slide = new SlidePlace();

      slide.moveBy(20);

      expect(slide.read(fieldWith(4, [8, 6, 7.25, 2]))).toBeCloseTo(5 + PAST);
    });

    it("sends you on to the place still, where one landed on the way since", () => {
      const slide = new SlidePlace();
      slide.moveBy(4);
      slide.read(fieldWith(2));

      expect(slide.read(fieldWith(2, [4]))).toBe(6);
    });

    it("keeps the place past one that landed on the way since, as it is moved further", () => {
      const slide = new SlidePlace();
      slide.moveBy(4);
      slide.read(fieldWith(2));

      slide.moveBy(1);

      expect(slide.read(fieldWith(2, [4]))).toBe(6);
    });

    it("moves the place back from one that landed on the way since", () => {
      const slide = new SlidePlace();
      slide.moveBy(4);
      slide.read(fieldWith(2));

      slide.moveBy(-1);

      expect(slide.read(fieldWith(2, [4]))).toBeCloseTo(2 + PAST);
    });
  });
});
