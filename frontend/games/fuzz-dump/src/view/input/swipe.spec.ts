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

/** Returns a reader by the numbers given, Flick to drop on unless said, a finger put down at {@link FROM}. */
function swiping(
  touch: TouchFeel = TOUCH_FEEL,
  flickDrops: () => boolean = () => true,
): SwipeReader {
  const reader = new SwipeReader(touch, flickDrops);
  reader.press(FROM);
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

    it("moves the clump back as the finger comes a whole square back", () => {
      expect(dragged(swiping(), at(80, 0), at(40, 0))).toEqual([
        { type: "move", by: 1 },
        { type: "move", by: 1 },
        { type: "move", by: -1 },
      ]);
    });

    it("moves nothing back as the finger comes under a square back", () => {
      expect(dragged(swiping(), at(80, 0), at(40.1, 0))).toEqual([
        { type: "move", by: 1 },
        { type: "move", by: 1 },
      ]);
    });

    it("moves nothing more as the finger rests just either side of the square's edge", () => {
      expect(
        dragged(swiping(), at(40, 0), at(39.9, 0), at(40.1, 0), at(39.9, 0)),
      ).toEqual([{ type: "move", by: 1 }]);
    });

    it.each<[string, readonly PointerSample[]]>([
      ["one sample", [at(140, 0)]],
      ["two samples", [at(70, 0), at(140, 0)]],
    ])(
      "moves 3 columns at a fast sweep of 3.5 squares in %s",
      (_samples, samples) => {
        expect(dragged(swiping(), ...samples)).toEqual([
          { type: "move", by: 1 },
          { type: "move", by: 1 },
          { type: "move", by: 1 },
        ]);
      },
    );

    it("moves nothing short of the next square's edge after a move", () => {
      const reader = swiping();
      reader.drag(at(50, 0), SQUARE);

      expect(reader.drag(at(79.9, 0), SQUARE)).toEqual([]);
    });

    it("moves again at the next square's edge after a move, however far past the last the finger went", () => {
      const reader = swiping();
      reader.drag(at(50, 0), SQUARE);

      expect(reader.drag(at(80, 0), SQUARE)).toEqual([{ type: "move", by: 1 }]);
    });

    it("moves nothing back as the finger turns back under a square from the furthest it went", () => {
      const reader = swiping();
      reader.drag(at(50, 0), SQUARE);
      reader.drag(at(79, 0), SQUARE);

      expect(reader.drag(at(39.1, 0), SQUARE)).toEqual([]);
    });

    it("moves the clump back as the finger turns back a whole square from the furthest it went", () => {
      const reader = swiping();
      reader.drag(at(50, 0), SQUARE);
      reader.drag(at(79, 0), SQUARE);

      expect(reader.drag(at(39, 0), SQUARE)).toEqual([
        { type: "move", by: -1 },
      ]);
    });

    it("moves the clump right as the finger turns back a whole square from the furthest it went left", () => {
      const reader = swiping();
      reader.drag(at(-50, 0), SQUARE);
      reader.drag(at(-79, 0), SQUARE);

      expect(reader.drag(at(-39, 0), SQUARE)).toEqual([
        { type: "move", by: 1 },
      ]);
    });

    it("counts on from the edge of its turn as the finger keeps coming back", () => {
      expect(
        dragged(swiping(), at(100, 0), at(50, 0), at(20.1, 0), at(20, 0)),
      ).toEqual([
        { type: "move", by: 1 },
        { type: "move", by: 1 },
        { type: "move", by: -1 },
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

    it("holds it down once, however far the slow drag goes", () => {
      expect(
        dragged(swiping(), at(0, 10), at(0, 100, 400), at(0, 300, 800)),
      ).toEqual([{ type: "hold", way: "down" }]);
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

      expect(reader.press(at(50, 0, 2000))).toEqual([
        { type: "letGo", way: "down" },
      ]);
    });
  });

  describe("Drop: a flick down", () => {
    it("drops the clump at 2 squares down within 160 ms", () => {
      expect(dragged(swiping(), at(0, 80, 160))).toEqual([{ type: "drop" }]);
    });

    it("drops nothing at a finger under 2 squares down within 160 ms", () => {
      expect(dragged(swiping(), at(0, 79.9, 160))).toEqual([
        { type: "hold", way: "down" },
      ]);
    });

    it("drops nothing at a finger 2 squares down after 160 ms", () => {
      expect(dragged(swiping(), at(0, 80, 161))).toEqual([
        { type: "hold", way: "down" },
      ]);
    });

    it("lets go of the hold down a drag down began before it flicks", () => {
      expect(dragged(swiping(), at(0, 10, 20), at(0, 80, 160))).toEqual([
        { type: "hold", way: "down" },
        { type: "letGo", way: "down" },
        { type: "drop" },
      ]);
    });

    it("drops at a flick late in a slow drag down, over its last 160 ms", () => {
      const reader = swiping();
      reader.drag(at(0, 10, 100), SQUARE);
      reader.drag(at(0, 30, 200), SQUARE);

      expect(reader.drag(at(0, 110, 300), SQUARE)).toEqual([
        { type: "letGo", way: "down" },
        { type: "drop" },
      ]);
    });

    it("drops at a flick read through one sample written over, as the scene hands it", () => {
      const sample = { ...FROM };
      const reader = new SwipeReader(TOUCH_FEEL, () => true);
      reader.press(sample);

      Object.assign(sample, at(0, 80, 160));

      expect(reader.drag(sample, SQUARE)).toEqual([{ type: "drop" }]);
    });

    it("drops once, asking nothing more of the swipe", () => {
      const reader = swiping();
      reader.drag(at(0, 80, 160), SQUARE);

      expect([
        ...reader.drag(at(0, 300, 200), SQUARE),
        ...reader.lift(at(0, 300, 200), SQUARE),
      ]).toEqual([]);
    });

    it("only holds the clump going down while Flick to drop is off", () => {
      const reader = swiping(TOUCH_FEEL, () => false);

      expect([
        ...reader.drag(at(0, 300, 100), SQUARE),
        ...reader.lift(at(0, 300, 120), SQUARE),
      ]).toEqual([
        { type: "hold", way: "down" },
        { type: "letGo", way: "down" },
      ]);
    });

    it("reads Flick to drop as the finger flicks, not as the reader is made", () => {
      let flickDrops = false;
      const reader = swiping(TOUCH_FEEL, () => flickDrops);
      reader.drag(at(0, 10, 20), SQUARE);

      flickDrops = true;

      expect(reader.drag(at(0, 80, 160), SQUARE)).toEqual([
        { type: "letGo", way: "down" },
        { type: "drop" },
      ]);
    });

    it("measures by the feel's squares a flick", () => {
      const reader = swiping({ ...TOUCH_FEEL, flickSquares: 3 });

      expect(dragged(reader, at(0, 119.9, 160))).toEqual([
        { type: "hold", way: "down" },
      ]);
    });

    it("times by the feel's time a flick", () => {
      const reader = swiping({ ...TOUCH_FEEL, flickMs: 100 });

      expect(dragged(reader, at(0, 80, 101))).toEqual([
        { type: "hold", way: "down" },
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

      expect(reader.press(at(0, 50, 2000))).toEqual([]);
    });

    it("asks nothing as a finger is put down while one whose lifting never came held nothing", () => {
      const reader = swiping();
      reader.drag(at(SQUARE, 0), SQUARE);

      expect(reader.press(at(0, 50, 2000))).toEqual([]);
    });
  });

  describe("lift", () => {
    it("asks what the finger's last move asks as it lifts", () => {
      expect(swiping().lift(at(SQUARE, 0), SQUARE)).toEqual([
        { type: "move", by: 1 },
      ]);
    });

    it("asks nothing of a finger never put down", () => {
      const reader = new SwipeReader(TOUCH_FEEL, () => true);

      expect(reader.lift(FROM, SQUARE)).toEqual([]);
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
