import { HeldWays, type Presses } from "./held_ways";

/** What a player who pressed nothing since the last frame asked for. */
const NOTHING: Presses = { jolt: false, sparks: false, nudges: 0 };

/** Returns what was pressed since the last frame, kept from the next one's. */
function presses(held: HeldWays): Presses {
  return { ...held.takePresses() };
}

describe("HeldWays", () => {
  it("holds the way of a key pressed until it is let go", () => {
    const held = new HeldWays();
    held.press("ArrowLeft", ["left"]);
    const whileHeld = held.side;

    held.release("ArrowLeft");

    expect([whileHeld, held.side]).toEqual([-1, 0]);
  });

  it("holds both a slide button's way and sparks", () => {
    const held = new HeldWays();

    held.press("right button", ["right", "sparks"]);

    expect({ side: held.side, sparks: held.sparks }).toEqual({
      side: 1,
      sparks: true,
    });
  });

  it("goes on with a key's way as a button held for it too is let go", () => {
    const held = new HeldWays();
    held.press("ArrowRight", ["right"]);
    held.press("right button", ["right", "sparks"]);

    held.release("right button");

    expect({ side: held.side, sparks: held.sparks }).toEqual({
      side: 1,
      sparks: false,
    });
  });

  it("goes the way pressed last while both are held", () => {
    const held = new HeldWays();
    held.press("ArrowRight", ["right"]);

    held.press("left button", ["left"]);

    expect(held.side).toBe(-1);
  });

  it("hands a jolt pressed on once", () => {
    const held = new HeldWays();
    held.pressJolt();

    expect([presses(held), presses(held)]).toEqual([
      { ...NOTHING, jolt: true },
      NOTHING,
    ]);
  });

  it("adds up the taps since the last frame, and hands them on once", () => {
    const held = new HeldWays();
    held.tap(["left"]);
    held.tap(["left", "sparks"]);

    expect([presses(held), presses(held)]).toEqual([
      { ...NOTHING, sparks: true, nudges: -2 },
      NOTHING,
    ]);
  });

  it("takes one let go before a frame has seen it held as a tap", () => {
    const held = new HeldWays();
    held.press("right button", ["right", "sparks"]);

    const wasTap = held.release("right button");

    expect([wasTap, presses(held)]).toEqual([
      true,
      { ...NOTHING, sparks: true, nudges: 1 },
    ]);
  });

  it("asks for no more by one let go once a frame has seen it held", () => {
    const held = new HeldWays();
    held.press("right button", ["right", "sparks"]);
    held.takePresses();

    const wasTap = held.release("right button");

    expect([wasTap, presses(held)]).toEqual([false, NOTHING]);
  });

  it("makes no tap of one pressed again while held, once a frame has seen it held", () => {
    const held = new HeldWays();
    held.press("ArrowLeft", ["left"]);
    held.takePresses();
    held.press("ArrowLeft", ["left"]);

    const wasTap = held.release("ArrowLeft");

    expect([wasTap, presses(held)]).toEqual([false, NOTHING]);
  });

  it("asks for nothing by one whose hold is dropped, though no frame has seen it", () => {
    const held = new HeldWays();
    held.press("right button", ["right", "sparks"]);

    held.forget("right button");

    expect({
      side: held.side,
      sparks: held.sparks,
      presses: presses(held),
    }).toEqual({ side: 0, sparks: false, presses: NOTHING });
  });

  it("asks for nothing by one held since before all was let go of", () => {
    const held = new HeldWays();
    held.press("Space", ["sparks"]);
    held.letGo();

    const wasTap = held.release("Space");

    expect([wasTap, presses(held)]).toEqual([false, NOTHING]);
  });

  it("forgets all that is held or pressed as it is let go", () => {
    const held = new HeldWays();
    held.press("left button", ["left", "sparks"]);
    held.pressJolt();
    held.tap(["right", "sparks"]);

    held.letGo();

    expect({
      side: held.side,
      sparks: held.sparks,
      presses: presses(held),
    }).toEqual({ side: 0, sparks: false, presses: NOTHING });
  });

  it("counts each time it is let go, for the fingers to be let go with it", () => {
    const held = new HeldWays();
    const before = held.timesLetGo;

    held.letGo();
    held.letGo();

    expect(held.timesLetGo - before).toBe(2);
  });
});
