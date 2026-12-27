import { viewport } from "@fz/phaser/testing/pure";
import {
  type Field,
  holdField,
  layOut,
  steerField,
} from "../../rules/field/field";
import { PINNED_TUNING } from "../../rules/tuning";
import { STILL, type Steer } from "../../rules/you/steer";
import { acrossOf, layoutOf } from "../board/layout";
import { PINNED_FEEL } from "../feel";
import type { PointerView } from "./fingers";
import { HeldWays } from "./held_ways";
import type { KeyPress } from "./keys";
import { Steering } from "./steering";
import { DEFAULT_TOUCH, type TouchSettings, type TouchWay } from "./touch";

/** A sky of 20 device pixels a width. */
const SKY = layoutOf(viewport(300, 284, 1));

const TAP: TouchSettings = { ...DEFAULT_TOUCH, way: "tap" };
const ALWAYS_SPARK: TouchSettings = { ...DEFAULT_TOUCH, alwaysSpark: true };

/** Returns a key pressed by its place on the keyboard. */
function key(code: string): KeyPress {
  return { code, repeat: false, ctrlKey: false, altKey: false, metaKey: false };
}

/** Returns a finger at a place on the sky, in widths. */
function finger(id: number, skyX: number): PointerView {
  return {
    id,
    x: acrossOf(SKY, skyX),
    wasTouch: true,
    button: 0,
    wasCanceled: false,
  };
}

/** Holds a steering, the held ways the shell's buttons share with it, and the field it steers. */
interface Seat {
  readonly held: HeldWays;
  readonly steering: Steering;
  readonly field: Field;
}

/** Returns a steering of a new game's field, with you at 4 widths. */
function newSeat(): Seat {
  const held = new HeldWays();
  const field = layOut(1, "normal", PINNED_TUNING);
  field.you.x = 4;
  return { held, steering: new Steering(held, SKY), field };
}

/** Returns a frame's steering, kept from the next frame's. */
function read({ steering, field }: Seat, touch = DEFAULT_TOUCH): Steer {
  return { ...steering.read(field, touch, PINNED_FEEL) };
}

/** Steers the field by a frame's steering, and returns whether it still waits. */
function waitsAfterFrame(seat: Seat, touch = DEFAULT_TOUCH): boolean {
  steerField(seat.field, read(seat, touch));
  return seat.field.waiting;
}

/** Describes a press that asks for something, and how it is let go. */
interface Press {
  readonly name: string;
  readonly down: (seat: Seat) => void;
  readonly up: (seat: Seat) => void;
}

/** Returns the press of a key, by its place on the keyboard. */
function ofKey(code: string): Press {
  return {
    name: code,
    down: ({ steering }) => {
      steering.keys.press(key(code));
    },
    up: ({ steering }) => {
      steering.keys.release(code);
    },
  };
}

/** Returns the press of a finger that slides you a way. */
function ofFinger(way: TouchWay): Press {
  return {
    name: `a finger (${way})`,
    down: ({ steering }) => {
      steering.fingers.press(finger(1, 7), { ...DEFAULT_TOUCH, way });
    },
    up: ({ steering }) => {
      steering.fingers.lift(finger(1, 7));
    },
  };
}

/** The press of a slide button of the shell's. */
const OF_BUTTON: Press = {
  name: "a slide button",
  down: ({ held }) => {
    held.press("left button", ["left", "sparks"]);
  },
  up: ({ held }) => {
    held.release("left button");
  },
};

describe("Steering", () => {
  it("asks for nothing while the player does nothing", () => {
    expect(read(newSeat())).toEqual(STILL);
  });

  it("slides you by a key, and sends up sparks by another", () => {
    const seat = newSeat();

    seat.steering.keys.press(key("ArrowLeft"));
    seat.steering.keys.press(key("Space"));

    expect(read(seat)).toEqual({ ...STILL, way: -1, sparks: true });
  });

  it("slides you by a button still held as a key for its way is let go", () => {
    const seat = newSeat();
    seat.steering.keys.press(key("ArrowRight"));
    seat.held.press("right button", ["right", "sparks"]);

    seat.steering.keys.release("ArrowRight");

    expect(read(seat)).toEqual({ ...STILL, way: 1, sparks: true });
  });

  it("asks for a jolt in one frame alone", () => {
    const seat = newSeat();
    seat.steering.keys.press(key("KeyX"));

    expect([read(seat), read(seat)]).toEqual([{ ...STILL, jolt: true }, STILL]);
  });

  it("slides you by a finger, which sends up sparks", () => {
    const seat = newSeat();
    seat.steering.fingers.press(finger(1, 7), DEFAULT_TOUCH);

    seat.steering.fingers.move(finger(1, 8));

    expect(read(seat)).toEqual({
      ...STILL,
      to: 5,
      sparks: true,
    });
  });

  it("goes on sending up sparks by one finger as another lifts", () => {
    const seat = newSeat();
    seat.steering.fingers.press(finger(1, 2), DEFAULT_TOUCH);
    seat.steering.fingers.press(finger(2, 7), DEFAULT_TOUCH);

    seat.steering.fingers.lift(finger(2, 7));

    expect(read(seat).sparks).toBe(true);
  });

  describe("with a way and a finger both held", () => {
    it("slides you the way held", () => {
      const seat = newSeat();
      seat.steering.fingers.press(finger(1, 7), DEFAULT_TOUCH);
      seat.steering.fingers.move(finger(1, 8));

      seat.steering.keys.press(key("ArrowLeft"));

      expect(read(seat)).toEqual({ ...STILL, way: -1, sparks: true });
    });

    it("leaves you where the way brought you as it is let go, and drags you from there", () => {
      const seat = newSeat();
      seat.steering.fingers.press(finger(1, 7), DEFAULT_TOUCH);
      seat.steering.keys.press(key("ArrowLeft"));
      seat.steering.fingers.move(finger(1, 8));
      read(seat);
      seat.field.you.x = 3;
      seat.steering.keys.release("ArrowLeft");
      const letGo = read(seat);

      seat.steering.fingers.move(finger(1, 8.5));

      expect([letGo.to, read(seat).to]).toEqual([null, 3.5]);
    });

    it("forgets where a tap sent you", () => {
      const seat = newSeat();
      seat.steering.fingers.press(finger(1, 7), TAP);
      seat.steering.fingers.lift(finger(1, 7));
      seat.steering.keys.press(key("ArrowLeft"));
      read(seat);

      seat.steering.keys.release("ArrowLeft");

      expect(read(seat)).toEqual(STILL);
    });
  });

  describe("with a slide button clicked without a hold", () => {
    it.each([
      ["left", [-1], 3],
      ["right", [1], 5],
      ["right twice", [1, 1], 6],
    ] as const)("slides you a nudge a click, %s", (_, clicks, to) => {
      const seat = newSeat();

      for (const side of clicks) seat.held.nudge(side);

      expect(read(seat)).toEqual({ ...STILL, to });
    });

    it("slides you as far as the feel has a nudge", () => {
      const { held, steering, field } = newSeat();
      held.nudge(1);

      const { to } = steering.read(field, DEFAULT_TOUCH, { nudge: 0.5 });

      expect(to).toBe(4.5);
    });

    it("slides you by a click since all was let go of, though no frame came between", () => {
      const seat = newSeat();
      seat.held.letGo();

      seat.held.nudge(1);

      expect(read(seat)).toEqual({ ...STILL, to: 5 });
    });

    it("slides you nowhere by a click while a way is held, nor once it is let go", () => {
      const seat = newSeat();
      seat.steering.keys.press(key("ArrowLeft"));
      seat.held.nudge(1);
      const whileHeld = read(seat);

      seat.steering.keys.release("ArrowLeft");

      expect([whileHeld, read(seat)]).toEqual([{ ...STILL, way: -1 }, STILL]);
    });

    it("slides you on to there in the frames after", () => {
      const seat = newSeat();
      seat.held.nudge(1);
      read(seat);
      seat.field.you.x = 4.1;

      expect(read(seat).to).toBe(5);
    });
  });

  it("lets sparks fly by themselves where the settings say so, holding none", () => {
    expect(read(newSeat(), ALWAYS_SPARK)).toEqual({
      ...STILL,
      alwaysSpark: true,
    });
  });

  it("writes each frame's steering over the last", () => {
    const { steering, field } = newSeat();

    const first = steering.read(field, DEFAULT_TOUCH, PINNED_FEEL);

    expect(steering.read(field, DEFAULT_TOUCH, PINNED_FEEL)).toBe(first);
  });

  it("lets go of all that is held or asked for as the player looks away", () => {
    const seat = newSeat();
    seat.steering.fingers.press(finger(1, 7), TAP);
    seat.steering.keys.press(key("Space"));
    seat.steering.keys.press(key("ArrowUp"));
    seat.held.press("left button", ["left", "sparks"]);
    seat.held.nudge(1);

    seat.held.letGo();

    expect(read(seat)).toEqual(STILL);
  });

  describe("on a field that waits", () => {
    const PRESSES: readonly Press[] = [
      ofKey("ArrowLeft"),
      ofKey("Space"),
      ofKey("KeyX"),
      ofFinger("drag"),
      ofFinger("tap"),
      ofFinger("buttons"),
      OF_BUTTON,
    ];

    it.each(PRESSES)("ends a new game's wait by $name", ({ down }) => {
      const seat = newSeat();

      down(seat);

      expect(waitsAfterFrame(seat)).toBe(false);
    });

    it.each(PRESSES)(
      "goes on waiting after a pause for $name down since before, until it is pressed again",
      ({ down, up }) => {
        const seat = newSeat();
        down(seat);
        waitsAfterFrame(seat);
        holdField(seat.field);
        seat.held.letGo();
        const stillDown = waitsAfterFrame(seat);
        up(seat);
        const lifted = waitsAfterFrame(seat);

        down(seat);

        expect([stillDown, lifted, waitsAfterFrame(seat)]).toEqual([
          true,
          true,
          false,
        ]);
      },
    );

    it("ends the wait by a slide button clicked without a hold", () => {
      const seat = newSeat();

      seat.held.nudge(-1);

      expect(waitsAfterFrame(seat)).toBe(false);
    });

    it("goes on waiting for a finger down since before a pause though it moves", () => {
      const seat = newSeat();
      seat.steering.fingers.press(finger(1, 7), DEFAULT_TOUCH);
      seat.held.letGo();

      seat.steering.fingers.move(finger(1, 8));

      expect(waitsAfterFrame(seat)).toBe(true);
    });

    it("goes on waiting while sparks only fly by themselves", () => {
      expect(waitsAfterFrame(newSeat(), ALWAYS_SPARK)).toBe(true);
    });
  });
});
