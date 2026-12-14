import type { Command } from "../../rules/play/commands";
import type { PointerSample } from "./finger";
import { SwipeReader } from "./swipe";
import { TOUCH_FEEL, type TouchFeel } from "./touch";

/** A square's side on the canvas, in CSS pixels. */
const SQUARE = 40;

/** Where and when every finger is put down. */
const FROM: PointerSample = { x: 200, y: 300, atMs: 1000 };

/** Returns the finger at a place, from where it was put down, and a time after. */
function at(dx: number, dy: number, afterMs = 100): PointerSample {
  return { x: FROM.x + dx, y: FROM.y + dy, atMs: FROM.atMs + afterMs };
}

/** Returns a reader by the numbers given, a finger put down at {@link FROM}. */
function swiping(touch: TouchFeel = TOUCH_FEEL): SwipeReader {
  const reader = new SwipeReader(touch);
  reader.press(FROM, SQUARE);
  return reader;
}

/** Returns what each sample asks as the finger is dragged through them in turn, all together. */
function dragged(
  reader: SwipeReader,
  ...samples: readonly PointerSample[]
): readonly Command[] {
  return samples.flatMap((sample) => reader.drag(sample, SQUARE));
}

describe("SwipeReader", () => {
  describe("Move: a drag across", () => {
    it("moves nothing while the finger is under a square across", () => {
      expect(dragged(swiping(), at(39.9, 0))).toEqual([]);
    });

    it.each<[string, number, -1 | 1]>([
      ["right", SQUARE, 1],
      ["left", -SQUARE, -1],
    ])("moves the clump a column %s at a square across", (_way, dx, by) => {
      expect(dragged(swiping(), at(dx, 0))).toEqual([{ type: "move", by }]);
    });

    it("moves a column for each square the finger travels", () => {
      expect(dragged(swiping(), at(30, 0), at(85, 0))).toEqual([
        { type: "move", by: 1 },
        { type: "move", by: 1 },
      ]);
    });

    it("moves the clump back as the finger comes back", () => {
      expect(dragged(swiping(), at(80, 0), at(79, 0))).toEqual([
        { type: "move", by: 1 },
        { type: "move", by: 1 },
        { type: "move", by: -1 },
      ]);
    });

    it("keeps to moving across as the finger then goes down", () => {
      expect(dragged(swiping(), at(10, 0), at(10, 200))).toEqual([]);
    });

    it("measures by the square handed", () => {
      const reader = swiping();

      expect(reader.drag(at(SQUARE, 0), 2 * SQUARE)).toEqual([]);
    });

    it("measures by the feel's squares a column", () => {
      const reader = swiping({ ...TOUCH_FEEL, columnSquares: 2 });

      expect(dragged(reader, at(2 * SQUARE - 0.1, 0))).toEqual([]);
    });
  });

  describe("Turn: a tap", () => {
    it("turns the clump at a tap", () => {
      expect(swiping().lift(at(2, 2, 50), SQUARE)).toEqual([
        { type: "turn", way: 1 },
      ]);
    });

    it("turns nothing at a finger lifted too far away to tap", () => {
      expect(swiping().lift(at(10, 0, 50), SQUARE)).toEqual([]);
    });

    it("turns nothing at a finger lifted too late to tap", () => {
      expect(swiping().lift(at(0, 0, 250), SQUARE)).toEqual([]);
    });
  });

  describe("Move down: a drag down", () => {
    it("holds the clump going down as the drag goes down", () => {
      expect(dragged(swiping(), at(0, 10))).toEqual([
        { type: "hold", way: "down" },
      ]);
    });

    it("holds it down once, however far the drag goes", () => {
      expect(dragged(swiping(), at(0, 10), at(0, 100), at(0, 300))).toEqual([
        { type: "hold", way: "down" },
      ]);
    });

    it("lets go of it as the finger lifts", () => {
      const reader = swiping();
      reader.drag(at(0, 10), SQUARE);

      expect(reader.lift(at(0, 20, 400), SQUARE)).toEqual([
        { type: "letGo", way: "down" },
      ]);
    });

    it("lets go of it as the player looks away", () => {
      const reader = swiping();
      reader.drag(at(0, 10), SQUARE);

      expect(reader.letGo()).toEqual([{ type: "letGo", way: "down" }]);
    });

    it("lets go of it as a finger is put down while one whose lifting never came still held it", () => {
      const reader = swiping();
      reader.drag(at(0, 10), SQUARE);

      expect(reader.press(at(50, 0, 2000), SQUARE)).toEqual([
        { type: "letGo", way: "down" },
      ]);
    });
  });

  describe("Pocket: a swipe up", () => {
    it("pockets nothing while the finger is under 1.5 squares up", () => {
      expect(dragged(swiping(), at(0, -59.9))).toEqual([]);
    });

    it("pockets the clump at 1.5 squares up", () => {
      expect(dragged(swiping(), at(0, -60))).toEqual([{ type: "pocket" }]);
    });

    it("pockets it once, asking nothing more of the swipe", () => {
      const reader = swiping();
      reader.drag(at(0, -60), SQUARE);

      expect([
        ...reader.drag(at(0, -200), SQUARE),
        ...reader.lift(at(0, -200), SQUARE),
      ]).toEqual([]);
    });

    it("measures by the feel's squares up", () => {
      const reader = swiping({ ...TOUCH_FEEL, pocketSquares: 2 });

      expect(dragged(reader, at(0, -79.9))).toEqual([]);
    });
  });

  describe("press", () => {
    it("asks nothing as a finger is put down after one lifted", () => {
      const reader = swiping();
      reader.lift(at(0, 0, 50), SQUARE);

      expect(reader.press(at(0, 50, 2000), SQUARE)).toEqual([]);
    });

    it("asks nothing as a finger is put down while one whose lifting never came held nothing", () => {
      const reader = swiping();
      reader.drag(at(SQUARE, 0), SQUARE);

      expect(reader.press(at(0, 50, 2000), SQUARE)).toEqual([]);
    });
  });

  describe("lift", () => {
    it("asks what the finger's last move asks as it lifts", () => {
      expect(swiping().lift(at(SQUARE, 0), SQUARE)).toEqual([
        { type: "move", by: 1 },
      ]);
    });

    it("asks nothing of a finger never put down", () => {
      expect(new SwipeReader(TOUCH_FEEL).lift(FROM, SQUARE)).toEqual([]);
    });
  });

  describe("letGo", () => {
    it("asks nothing of a finger it let go of as the player looked away", () => {
      const reader = swiping();

      reader.letGo();

      expect([
        ...reader.drag(at(3 * SQUARE, 0), SQUARE),
        ...reader.lift(at(3 * SQUARE, 0), SQUARE),
      ]).toEqual([]);
    });

    it("lets go of nothing where the drag held nothing", () => {
      const reader = swiping();
      reader.drag(at(SQUARE, 0), SQUARE);

      expect(reader.letGo()).toEqual([]);
    });
  });
});
