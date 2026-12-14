import type { PixelRect } from "@fz/phaser/layout";
import { viewport } from "@fz/phaser/testing/pure";
import { type BoardLayout, layoutOf } from "../board/layout";
import type { PointerSample } from "./finger";
import { ColumnTapReader, columnTap } from "./taps";
import { TOUCH_FEEL } from "./touch";

/** A board laid out on a canvas of 2 device pixels to a CSS pixel. */
const LAYOUT: BoardLayout = layoutOf(viewport(400, 300, 2));

/** Returns a lane of {@link LAYOUT}, by its column. */
function lane(column: number): PixelRect {
  const found = LAYOUT.lanes[column];
  if (found === undefined) throw new RangeError(`No lane ${column}`);
  return found;
}

/** Returns the finger at a place across the canvas, in device pixels, a time after the first finger went down. */
function at(xDevice: number, afterMs = 0): PointerSample {
  return { x: xDevice / LAYOUT.pixelRatio, y: 100, atMs: 1000 + afterMs };
}

/** Returns a reader with a finger put down at a place across the canvas, in device pixels. */
function pressing(xDevice: number): ColumnTapReader {
  const reader = new ColumnTapReader(TOUCH_FEEL);
  reader.press(at(xDevice));
  return reader;
}

/** The middle of the lane of column 3, in device pixels across the canvas. */
const MIDDLE_OF_3 = lane(3).x + lane(3).width / 2;

/** The last column, at the right wall. */
const LAST = LAYOUT.lanes.length - 1;

describe("columnTap()", () => {
  it.each([0, 3, LAST])(
    "sends the clump to column %i at its lane's left",
    (column) => {
      expect(columnTap(lane(column).x, LAYOUT)).toEqual({
        type: "moveTo",
        column,
      });
    },
  );

  it.each([0, 3, LAST])(
    "sends the clump to column %i at its lane's right",
    (column) => {
      const { x, width } = lane(column);

      expect(columnTap(x + width - 0.5, LAYOUT)).toEqual({
        type: "moveTo",
        column,
      });
    },
  );

  it("asks nothing of a tap just left of the first lane", () => {
    expect(columnTap(lane(0).x - 0.5, LAYOUT)).toBeNull();
  });

  it("asks nothing of a tap just right of the last lane", () => {
    expect(columnTap(lane(LAST).x + lane(LAST).width, LAYOUT)).toBeNull();
  });
});

describe("ColumnTapReader", () => {
  it("sends the clump to the column tapped, read in CSS pixels, at a lift under 250 ms", () => {
    expect(pressing(MIDDLE_OF_3).lift(at(MIDDLE_OF_3, 249), LAYOUT)).toEqual({
      type: "moveTo",
      column: 3,
    });
  });

  it("sends the clump to the column where the finger went down, not where it lifts", () => {
    const edge = lane(3).x + lane(3).width - 1;

    expect(pressing(edge).lift(at(edge + 19.8, 100), LAYOUT)).toEqual({
      type: "moveTo",
      column: 3,
    });
  });

  it("asks nothing of a finger lifted too far away to tap", () => {
    expect(
      pressing(MIDDLE_OF_3).lift(at(MIDDLE_OF_3 + 20, 100), LAYOUT),
    ).toBeNull();
  });

  it("asks nothing of a finger lifted too late to tap", () => {
    expect(pressing(MIDDLE_OF_3).lift(at(MIDDLE_OF_3, 250), LAYOUT)).toBeNull();
  });

  it("asks nothing of a finger that dragged too far to tap and came back", () => {
    const reader = pressing(MIDDLE_OF_3);
    reader.drag(at(MIDDLE_OF_3 + 40, 50));

    expect(reader.lift(at(MIDDLE_OF_3, 100), LAYOUT)).toBeNull();
  });

  it("asks nothing of a tap beside every lane", () => {
    const beside = lane(0).x - 10;

    expect(pressing(beside).lift(at(beside, 100), LAYOUT)).toBeNull();
  });

  it("asks nothing of a finger never put down", () => {
    const reader = new ColumnTapReader(TOUCH_FEEL);

    expect(reader.lift(at(MIDDLE_OF_3), LAYOUT)).toBeNull();
  });

  it("asks nothing of a finger it let go of as the player looked away", () => {
    const reader = pressing(MIDDLE_OF_3);

    reader.letGo();

    expect(reader.lift(at(MIDDLE_OF_3, 100), LAYOUT)).toBeNull();
  });

  it("asks nothing again of a finger it read the tap of", () => {
    const reader = pressing(MIDDLE_OF_3);
    reader.lift(at(MIDDLE_OF_3, 100), LAYOUT);

    expect(reader.lift(at(MIDDLE_OF_3, 150), LAYOUT)).toBeNull();
  });
});
