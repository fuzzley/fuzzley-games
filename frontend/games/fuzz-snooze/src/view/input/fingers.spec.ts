import { viewport } from "@fz/phaser/testing/pure";
import { type FieldView, layOut } from "../../rules/field/field";
import { PINNED_TUNING } from "../../rules/tuning";
import { acrossOf, layoutOf } from "../board/layout";
import { Fingers, type PointerView } from "./fingers";
import { HeldWays } from "./held_ways";
import { SlidePlace } from "./slide_place";
import { DEFAULT_TOUCH, type TouchSettings } from "./touch";

/** A sky of 20 device pixels a width. */
const SKY = layoutOf(viewport(300, 284, 1));

/** The same sky on a canvas of twice the pixels, a width of it 40. */
const FINER_SKY = layoutOf(viewport(300, 284, 2));

const DRAG: TouchSettings = { ...DEFAULT_TOUCH, way: "drag" };
const TAP: TouchSettings = { ...DEFAULT_TOUCH, way: "tap" };
const BUTTONS: TouchSettings = { ...DEFAULT_TOUCH, way: "buttons" };

/** Returns a finger where a layout draws a place on the sky, in widths. */
function finger(id: number, skyX: number, sky = SKY): PointerView {
  return {
    id,
    x: acrossOf(sky, skyX),
    wasTouch: true,
    button: 0,
    wasCanceled: false,
  };
}

/** Returns the mouse where the layout draws a place on the sky, a button of it just pressed or let go. */
function mouse(skyX: number, button = 0): PointerView {
  return { ...finger(0, skyX), wasTouch: false, button };
}

/** Holds fingers, all they are read with, and a field with you at 4 widths. */
interface Hands {
  readonly held: HeldWays;
  readonly slide: SlidePlace;
  readonly fingers: Fingers;
  readonly field: FieldView;
}

/** Returns no finger down over {@link SKY}. */
function noHands(): Hands {
  const held = new HeldWays();
  const slide = new SlidePlace();
  const field = layOut(1, "normal", PINNED_TUNING);
  field.you.x = 4;
  return { held, slide, fingers: new Fingers(held, slide, SKY), field };
}

/** Returns whether a finger is down, and the place one sent you to, as a frame reads them. */
function readOf({ fingers, slide, field }: Hands): {
  down: boolean;
  to: number | null;
} {
  return { down: fingers.read(), to: slide.read(field) };
}

describe("Fingers", () => {
  it("has none down at first", () => {
    expect(readOf(noHands())).toEqual({ down: false, to: null });
  });

  describe("that drag", () => {
    it("send you nowhere until they move", () => {
      const hands = noHands();

      hands.fingers.press(finger(1, 7), DRAG);

      expect(readOf(hands)).toEqual({ down: true, to: null });
    });

    it.each([
      ["normal", 5],
      ["slow", 4.5],
      ["fast", 5.5],
    ] as const)(
      "send you as far as they travel, times the drag speed %s",
      (dragSpeed, to) => {
        const hands = noHands();
        hands.fingers.press(finger(1, 7), { ...DRAG, dragSpeed });

        hands.fingers.move(finger(1, 8));

        expect(readOf(hands).to).toBe(to);
      },
    );

    it("send you on from the last frame's place as they travel on", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), DRAG);
      hands.fingers.move(finger(1, 6));
      readOf(hands);

      hands.fingers.move(finger(1, 5));

      expect(readOf(hands).to).toBe(2);
    });

    it("stop you as they lift, short of the place", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), DRAG);
      hands.fingers.move(finger(1, 8));
      readOf(hands);

      hands.fingers.lift(finger(1, 8));

      expect(readOf(hands)).toEqual({ down: false, to: null });
    });
  });

  describe("that tap", () => {
    it("send you to where they are, and on as they move", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), TAP);
      const pressed = readOf(hands);

      hands.fingers.move(finger(1, 6));

      expect([pressed, readOf(hands)]).toEqual([
        { down: true, to: 7 },
        { down: true, to: 6 },
      ]);
    });

    it("send you on to there once they lift", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), TAP);
      readOf(hands);

      hands.fingers.lift(finger(1, 7));

      expect(readOf(hands)).toEqual({ down: false, to: 7 });
    });

    it("stop you as the browser takes them away", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), TAP);
      readOf(hands);

      hands.fingers.lift({ ...finger(1, 7), wasCanceled: true });

      expect(readOf(hands)).toEqual({ down: false, to: null });
    });
  });

  it("send you nowhere where the buttons slide you, and are down still", () => {
    const hands = noHands();
    hands.fingers.press(finger(1, 7), BUTTONS);

    hands.fingers.move(finger(1, 8));

    expect(readOf(hands)).toEqual({ down: true, to: null });
  });

  it.each([true, false])(
    "leave you on the way a button's click sent you, taken away: %s",
    (wasCanceled) => {
      const hands = noHands();
      hands.slide.moveBy(1);

      hands.fingers.press(finger(1, 7), BUTTONS);
      hands.fingers.move(finger(1, 8));
      hands.fingers.lift({ ...finger(1, 8), wasCanceled });

      expect(readOf(hands).to).toBe(5);
    },
  );

  it("count for one frame where they lift before it", () => {
    const hands = noHands();
    hands.fingers.press(finger(1, 7), BUTTONS);

    hands.fingers.lift(finger(1, 7));

    expect([readOf(hands).down, readOf(hands).down]).toEqual([true, false]);
  });

  it("go on in the way and at the speed they came down in as the settings change", () => {
    const hands = noHands();
    hands.fingers.press(finger(1, 7), DRAG);
    hands.fingers.press(finger(2, 2), { ...DRAG, dragSpeed: "fast" });
    hands.fingers.lift(finger(2, 2));

    hands.fingers.move(finger(1, 8));

    expect(readOf(hands).to).toBe(5);
  });

  describe("two at once", () => {
    it("slide you by the one that came down last", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 2), DRAG);
      hands.fingers.press(finger(2, 7), DRAG);

      hands.fingers.move(finger(1, 0));
      hands.fingers.move(finger(2, 7.5));

      expect(readOf(hands).to).toBe(4.5);
    });

    it("drag you from where you stand as the second comes down, short of the first's place", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 2), DRAG);
      hands.fingers.move(finger(1, 5));
      readOf(hands);

      hands.fingers.press(finger(2, 7), DRAG);
      hands.fingers.move(finger(2, 8));

      expect(readOf(hands).to).toBe(5);
    });

    it("drag you by the one still down once the other lifts, from its next move", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 2), DRAG);
      hands.fingers.press(finger(2, 7), DRAG);
      hands.fingers.move(finger(1, 1));
      hands.fingers.lift(finger(2, 7));
      const lifted = readOf(hands);

      hands.fingers.move(finger(1, 2));

      expect([lifted, readOf(hands)]).toEqual([
        { down: true, to: null },
        { down: true, to: 5 },
      ]);
    });

    it("go on dragging you by the last as the first lifts", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 2), DRAG);
      hands.fingers.press(finger(2, 7), DRAG);
      hands.fingers.move(finger(2, 8));

      hands.fingers.lift(finger(1, 2));

      expect(readOf(hands)).toEqual({ down: true, to: 5 });
    });

    it("send you on to where the second tapped, though the first, still down, trembles", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 2), TAP);
      hands.fingers.press(finger(2, 7), TAP);
      hands.fingers.lift(finger(2, 7));

      hands.fingers.move(finger(1, 2.1));

      expect(readOf(hands)).toEqual({ down: true, to: 7 });
    });
  });

  it("take a finger pressed under the id of one whose lift was lost as a new one", () => {
    const hands = noHands();
    hands.fingers.press(finger(1, 2), DRAG);
    hands.fingers.press(finger(1, 7), DRAG);
    hands.fingers.move(finger(1, 8));
    const moved = readOf(hands);

    hands.fingers.lift(finger(1, 8));

    expect([moved, readOf(hands)]).toEqual([
      { down: true, to: 5 },
      { down: false, to: null },
    ]);
  });

  describe("on a canvas that changes under them", () => {
    it("drag you nowhere by the change, and on from there", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), DRAG);

      hands.fingers.measure(FINER_SKY);
      hands.fingers.move(finger(1, 6, FINER_SKY));
      hands.fingers.move(finger(1, 7, FINER_SKY));

      expect(readOf(hands).to).toBe(5);
    });

    it("send you on to the place tapped, wherever it is drawn now", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), TAP);

      hands.fingers.measure(FINER_SKY);

      expect(readOf(hands).to).toBe(7);
    });

    it("send you to where they are on it once they move", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), TAP);
      hands.fingers.measure(FINER_SKY);

      hands.fingers.move(finger(1, 6, FINER_SKY));

      expect(readOf(hands).to).toBe(6);
    });
  });

  describe("and the mouse", () => {
    it("drags you while its main button is held", () => {
      const hands = noHands();
      hands.fingers.press(mouse(7), DRAG);

      hands.fingers.move(mouse(8));

      expect(readOf(hands)).toEqual({ down: true, to: 5 });
    });

    it("moves you nowhere with no button held", () => {
      const hands = noHands();

      hands.fingers.move(mouse(8));

      expect(readOf(hands)).toEqual({ down: false, to: null });
    });

    it.each([1, 2])("does nothing by its button %i", (button) => {
      const hands = noHands();

      hands.fingers.press(mouse(7, button), TAP);

      expect(readOf(hands)).toEqual({ down: false, to: null });
    });

    it("goes on as another button is let go", () => {
      const hands = noHands();
      hands.fingers.press(mouse(7), TAP);

      hands.fingers.lift(mouse(7, 2));

      expect(readOf(hands)).toEqual({ down: true, to: 7 });
    });
  });

  describe("once all that is held was let go of", () => {
    it("count for nothing, though one still down moves", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), DRAG);
      hands.held.letGo();

      hands.fingers.move(finger(1, 8));

      expect(readOf(hands)).toEqual({ down: false, to: null });
    });

    it("forget where one that lifted sent you", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), TAP);
      hands.fingers.lift(finger(1, 7));

      hands.held.letGo();

      expect(readOf(hands)).toEqual({ down: false, to: null });
    });

    it("leave you on the way you were sent since, as one still down lifts", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), DRAG);
      hands.held.letGo();
      readOf(hands);
      hands.slide.moveBy(1);

      hands.fingers.lift(finger(1, 7));

      expect(readOf(hands)).toEqual({ down: false, to: 5 });
    });

    it("count again once put down again, though no frame came between", () => {
      const hands = noHands();
      hands.fingers.press(finger(1, 7), TAP);
      hands.held.letGo();
      hands.fingers.lift(finger(1, 7));

      hands.fingers.press(finger(1, 6), TAP);

      expect(readOf(hands)).toEqual({ down: true, to: 6 });
    });
  });
});
