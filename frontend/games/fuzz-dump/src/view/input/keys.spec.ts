import type { ShortcutModifiers } from "@fz/core/keys";
import type { BoardCommand } from "./commands";
import { type KeyPress, KeyReader } from "./keys";

/** Returns a key pressed by its place on the keyboard, with no modifier held unless given, and not repeating. */
function key(
  code: string,
  held: Partial<ShortcutModifiers & Pick<KeyPress, "repeat">> = {},
): KeyPress {
  return {
    code,
    repeat: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...held,
  };
}

/** Ctrl pressed, as the browser has it: with Ctrl held. */
const CTRL = key("ControlLeft", { ctrlKey: true });

describe("KeyReader", () => {
  describe("the design's keys", () => {
    it.each<[string, string, BoardCommand]>([
      ["Turn", "ArrowUp", { type: "turn", way: 1 }],
      ["Turn", "KeyX", { type: "turn", way: 1 }],
      ["Turn back", "KeyZ", { type: "turn", way: -1 }],
      ["Drop", "Space", { type: "drop" }],
      ["Pocket", "KeyC", { type: "pocket" }],
      ["Pocket", "ShiftLeft", { type: "pocket" }],
      ["Pocket", "ShiftRight", { type: "pocket" }],
      ["Shake", "KeyS", { type: "shake" }],
      ["Pause", "KeyP", "toggle"],
      ["Pause", "Escape", "pause"],
    ])("asks %s of %s as it is pressed", (_do, code, command) => {
      expect(new KeyReader().press(key(code))).toEqual([command]);
    });

    it.each(["Enter", "NumpadEnter"])(
      "goes on at %s, as every game's keys do",
      (code) => {
        expect(new KeyReader().press(key(code))).toEqual(["go"]);
      },
    );

    it.each<[string, string, BoardCommand]>([
      ["Move", "ArrowLeft", { type: "hold", way: "left" }],
      ["Move", "ArrowRight", { type: "hold", way: "right" }],
      ["Move down", "ArrowDown", { type: "hold", way: "down" }],
    ])("holds a %s while %s is held", (_do, code, command) => {
      expect(new KeyReader().press(key(code))).toEqual([command]);
    });

    it.each<[string, BoardCommand]>([
      ["ArrowLeft", { type: "letGo", way: "left" }],
      ["ArrowRight", { type: "letGo", way: "right" }],
      ["ArrowDown", { type: "letGo", way: "down" }],
    ])("lets go as %s is let go", (code, command) => {
      const reader = new KeyReader();
      reader.press(key(code));

      expect(reader.release(code)).toEqual([command]);
    });

    it("holds the way across pressed last while ← and → are both held", () => {
      const reader = new KeyReader();
      reader.press(key("ArrowLeft"));

      expect(reader.press(key("ArrowRight"))).toEqual([
        { type: "letGo", way: "left" },
        { type: "hold", way: "right" },
      ]);
    });
  });

  describe("Ctrl", () => {
    it("leaves Ctrl to the browser as it is pressed", () => {
      expect(new KeyReader().press(CTRL)).toBeNull();
    });

    it("turns back as Ctrl, pressed alone, is let go", () => {
      const reader = new KeyReader();
      reader.press(CTRL);

      expect(reader.release("ControlLeft")).toEqual([
        { type: "turn", way: -1 },
      ]);
    });

    it("turns back as the right Ctrl, pressed alone, is let go", () => {
      const reader = new KeyReader();
      reader.press(key("ControlRight", { ctrlKey: true }));

      expect(reader.release("ControlRight")).toEqual([
        { type: "turn", way: -1 },
      ]);
    });

    it("turns back as Ctrl is let go, held long enough to repeat", () => {
      const reader = new KeyReader();
      reader.press(CTRL);
      reader.press(key("ControlLeft", { ctrlKey: true, repeat: true }));

      expect(reader.release("ControlLeft")).toEqual([
        { type: "turn", way: -1 },
      ]);
    });

    it("turns back as Ctrl, pressed while ← is held, is let go", () => {
      const reader = new KeyReader();
      reader.press(key("ArrowLeft"));
      reader.press(CTRL);

      expect(reader.release("ControlLeft")).toEqual([
        { type: "turn", way: -1 },
      ]);
    });

    it("leaves a key pressed with Ctrl to the browser", () => {
      const reader = new KeyReader();
      reader.press(CTRL);

      expect(reader.press(key("KeyC", { ctrlKey: true }))).toBeNull();
    });

    it("turns nothing as Ctrl is let go after another key was pressed with it", () => {
      const reader = new KeyReader();
      reader.press(CTRL);
      reader.press(key("KeyC", { ctrlKey: true }));

      expect(reader.release("ControlLeft")).toEqual([]);
    });

    it.each<keyof ShortcutModifiers>(["altKey", "metaKey"])(
      "turns nothing as Ctrl is let go, pressed with %s held",
      (modifier) => {
        const reader = new KeyReader();
        reader.press(key("ControlLeft", { ctrlKey: true, [modifier]: true }));

        expect(reader.release("ControlLeft")).toEqual([]);
      },
    );

    it("turns nothing as Ctrl is let go after something else was done", () => {
      const reader = new KeyReader();
      reader.press(CTRL);
      reader.interrupt();

      expect(reader.release("ControlLeft")).toEqual([]);
    });

    it("turns nothing as Ctrl is let go after the player looked away", () => {
      const reader = new KeyReader();
      reader.press(CTRL);
      reader.letGo();

      expect(reader.release("ControlLeft")).toEqual([]);
    });
  });

  describe("the browser's keys", () => {
    it.each<keyof ShortcutModifiers>(["ctrlKey", "altKey", "metaKey"])(
      "leaves a key the game uses to the browser, pressed with %s held",
      (modifier) => {
        expect(
          new KeyReader().press(key("Space", { [modifier]: true })),
        ).toBeNull();
      },
    );

    it("holds no way for an arrow pressed with Alt held", () => {
      const reader = new KeyReader();
      reader.press(key("ArrowLeft", { altKey: true }));

      expect(reader.release("ArrowLeft")).toEqual([]);
    });

    it("leaves a key the game doesn't use to the browser", () => {
      expect(new KeyReader().press(key("KeyQ"))).toBeNull();
    });
  });

  describe("repeats", () => {
    it("asks nothing of a key the game uses as it repeats", () => {
      expect(new KeyReader().press(key("Space", { repeat: true }))).toEqual([]);
    });

    it("holds nothing for an arrow's repeat after its hold was let go", () => {
      const reader = new KeyReader();
      reader.press(key("ArrowLeft"));
      reader.letGo();

      expect(reader.press(key("ArrowLeft", { repeat: true }))).toEqual([]);
    });

    it("leaves the repeat of a key the game doesn't use to the browser", () => {
      expect(new KeyReader().press(key("KeyQ", { repeat: true }))).toBeNull();
    });

    it("asks nothing again of an arrow held as it repeats, as the rules repeat it", () => {
      const reader = new KeyReader();
      reader.press(key("ArrowDown"));

      expect(reader.press(key("ArrowDown", { repeat: true }))).toEqual([]);
    });
  });

  describe("letGo", () => {
    it("lets go of each way the keys held as the player looks away", () => {
      const reader = new KeyReader();
      reader.press(key("ArrowRight"));
      reader.press(key("ArrowDown"));

      expect(reader.letGo()).toEqual([
        { type: "letGo", way: "right" },
        { type: "letGo", way: "down" },
      ]);
    });
  });
});
