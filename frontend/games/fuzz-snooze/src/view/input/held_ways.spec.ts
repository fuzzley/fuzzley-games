import { HeldWays } from "./held_ways";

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

    expect([held.takeJolt(), held.takeJolt()]).toEqual([true, false]);
  });

  it("adds up the nudges since they were last taken", () => {
    const held = new HeldWays();
    held.nudge(-1);
    held.nudge(-1);

    expect([held.takeNudges(), held.takeNudges()]).toEqual([-2, 0]);
  });

  it("forgets all that is held or pressed as it is let go", () => {
    const held = new HeldWays();
    held.press("left button", ["left", "sparks"]);
    held.pressJolt();
    held.nudge(1);

    held.letGo();

    expect({
      side: held.side,
      sparks: held.sparks,
      jolt: held.takeJolt(),
      nudges: held.takeNudges(),
    }).toEqual({ side: 0, sparks: false, jolt: false, nudges: 0 });
  });

  it("counts each time it is let go, for the fingers to be let go with it", () => {
    const held = new HeldWays();
    const before = held.timesLetGo;

    held.letGo();
    held.letGo();

    expect(held.timesLetGo - before).toBe(2);
  });
});
