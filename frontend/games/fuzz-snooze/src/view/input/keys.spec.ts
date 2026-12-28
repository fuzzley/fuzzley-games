import type { ShortcutModifiers } from "@fz/core/keys";
import { RUN_KEYS } from "@fz/core/run";
import { HeldWays } from "./held_ways";
import { type KeyPress, KeyReader } from "./keys";

/** Returns a key pressed by its place on the keyboard, alone and for the first time unless given otherwise. */
function key(code: string, otherwise: Partial<KeyPress> = {}): KeyPress {
  return {
    code,
    repeat: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...otherwise,
  };
}

/** What a player who presses nothing asks for. */
const NOTHING = { side: 0, sparks: false, jolt: false };

/** Returns what a frame sees held, and whether Jolt was pressed since the last. */
function askedOf(held: HeldWays): typeof NOTHING {
  const { side, sparks } = held;
  return { side, sparks, jolt: held.takePresses().jolt };
}

describe("KeyReader", () => {
  it.each([
    ["ArrowLeft", { side: -1 }],
    ["KeyA", { side: -1 }],
    ["ArrowRight", { side: 1 }],
    ["KeyD", { side: 1 }],
    ["Space", { sparks: true }],
    ["KeyX", { jolt: true }],
    ["ArrowUp", { jolt: true }],
  ])("asks for what %s does as it is pressed", (code, asked) => {
    const held = new HeldWays();

    const steers = new KeyReader(held).press(key(code));

    expect([steers, askedOf(held)]).toEqual([true, { ...NOTHING, ...asked }]);
  });

  it.each(["ArrowLeft", "KeyD", "Space"])(
    "holds nothing once %s is let go",
    (code) => {
      const held = new HeldWays();
      const keys = new KeyReader(held);
      keys.press(key(code));

      keys.release(code);

      expect(askedOf(held)).toEqual(NOTHING);
    },
  );

  it("goes on sliding you by one key as another for the same way is let go", () => {
    const held = new HeldWays();
    const keys = new KeyReader(held);
    keys.press(key("ArrowLeft"));
    keys.press(key("KeyA"));

    keys.release("ArrowLeft");

    expect(held.side).toBe(-1);
  });

  it("asks for one jolt however long its key is held", () => {
    const held = new HeldWays();
    const keys = new KeyReader(held);
    keys.press(key("KeyX"));
    held.takePresses();

    const steers = keys.press(key("KeyX", { repeat: true }));

    expect([steers, held.takePresses().jolt]).toEqual([true, false]);
  });

  it("asks for nothing by a key held since before all was let go of, though it repeats", () => {
    const held = new HeldWays();
    const keys = new KeyReader(held);
    keys.press(key("ArrowRight"));
    held.letGo();

    keys.press(key("ArrowRight", { repeat: true }));

    expect(askedOf(held)).toEqual(NOTHING);
  });

  it("slides you by such a key once it is let go and pressed again", () => {
    const held = new HeldWays();
    const keys = new KeyReader(held);
    keys.press(key("ArrowRight"));
    held.letGo();
    keys.release("ArrowRight");

    keys.press(key("ArrowRight"));

    expect(held.side).toBe(1);
  });

  it.each<keyof ShortcutModifiers>(["ctrlKey", "altKey", "metaKey"])(
    "leaves a key pressed with %s held to the browser",
    (modifier) => {
      const held = new HeldWays();

      const steers = new KeyReader(held).press(
        key("ArrowLeft", { [modifier]: true }),
      );

      expect([steers, askedOf(held)]).toEqual([false, NOTHING]);
    },
  );

  it.each([...Object.keys(RUN_KEYS), "ArrowDown", "KeyQ", "Tab"])(
    "leaves %s, which doesn't steer you",
    (code) => {
      const held = new HeldWays();

      const steers = new KeyReader(held).press(key(code));

      expect([steers, askedOf(held)]).toEqual([false, NOTHING]);
    },
  );
});
