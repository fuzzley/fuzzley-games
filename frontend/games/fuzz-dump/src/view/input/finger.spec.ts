import { type DragWay, Finger, type PointerSample } from "./finger";
import { TOUCH_FEEL } from "./touch";

/** Where and when every finger is put down. */
const FROM: PointerSample = { x: 100, y: 100, atMs: 1000 };

/** Returns the finger at a place, from where it was put down, and a time after. */
function at(dx: number, dy: number, afterMs = 0): PointerSample {
  return { x: FROM.x + dx, y: FROM.y + dy, atMs: FROM.atMs + afterMs };
}

describe("Finger", () => {
  describe("follow", () => {
    it.each<[string, number, number]>([
      ["across", 9.9, 0],
      ["down", 0, 9.9],
      ["up", 0, -9.9],
    ])("decides no way while the finger is under 10 px %s", (_way, dx, dy) => {
      expect(new Finger(FROM, TOUCH_FEEL).follow(at(dx, dy))).toBeNull();
    });

    it.each<[DragWay, number, number]>([
      ["across", 10, 0],
      ["across", -10, 0],
      ["down", 0, 10],
      ["up", 0, -10],
    ])("decides the drag goes %s at 10 px (%i, %i)", (way, dx, dy) => {
      expect(new Finger(FROM, TOUCH_FEEL).follow(at(dx, dy))).toBe(way);
    });

    it("decides the way by the axis the finger went along most", () => {
      expect(new Finger(FROM, TOUCH_FEEL).follow(at(12, -8))).toBe("across");
    });

    it("decides a finger as far down as across goes down", () => {
      expect(new Finger(FROM, TOUCH_FEEL).follow(at(10, 10))).toBe("down");
    });

    it("keeps the way it decided wherever the finger goes after", () => {
      const finger = new Finger(FROM, TOUCH_FEEL);
      finger.follow(at(10, 0));

      expect(finger.follow(at(0, 200))).toBe("across");
    });

    it("follows from where the finger was put down, though the sample handed is written over", () => {
      const sample = { ...FROM };
      const finger = new Finger(sample, TOUCH_FEEL);

      Object.assign(sample, at(50, 0));

      expect(finger.follow(at(0, 0))).toBeNull();
    });

    it("measures by the feel handed", () => {
      const finger = new Finger(FROM, { ...TOUCH_FEEL, tapTravelCss: 20 });

      expect(finger.follow(at(19.9, 0))).toBeNull();
    });
  });

  describe("tapsAt", () => {
    it("taps where the finger lifts under 10 px away and under 250 ms after", () => {
      expect(new Finger(FROM, TOUCH_FEEL).tapsAt(at(9.9, -9.9, 249))).toBe(
        true,
      );
    });

    it("doesn't tap where the finger lifts 10 px away", () => {
      expect(new Finger(FROM, TOUCH_FEEL).tapsAt(at(0, 10, 100))).toBe(false);
    });

    it("doesn't tap where the finger lifts 250 ms after", () => {
      expect(new Finger(FROM, TOUCH_FEEL).tapsAt(at(0, 0, 250))).toBe(false);
    });

    it("doesn't tap where the finger went 10 px away and came back", () => {
      const finger = new Finger(FROM, TOUCH_FEEL);
      finger.follow(at(-10, 0, 50));

      expect(finger.tapsAt(at(0, 0, 100))).toBe(false);
    });

    it("times the tap by the feel handed", () => {
      const finger = new Finger(FROM, { ...TOUCH_FEEL, tapMs: 100 });

      expect(finger.tapsAt(at(0, 0, 100))).toBe(false);
    });
  });
});
