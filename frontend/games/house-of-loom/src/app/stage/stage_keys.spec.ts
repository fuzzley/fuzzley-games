import type { KeyPress } from "@fz/core/keys";
import { stageTapOf } from "./stage_keys";

/** Returns a key pressed by where it lies on the keyboard, once, with no other key held. */
function pressOf(code: string, more: Partial<KeyPress> = {}): KeyPress {
  return {
    code,
    repeat: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...more,
  };
}

describe("stageTapOf", () => {
  it.each([
    ["KeyZ", { kind: "undo" }],
    ["KeyS", { kind: "surprise" }],
    ["KeyD", { kind: "done" }],
    ["KeyC", { kind: "step" }],
    ["KeyH", { kind: "house" }],
  ] as const)("plays %s as its tap", (code, tap) => {
    expect(stageTapOf(pressOf(code))).toEqual(tap);
  });

  it("plays nothing for a key the stage has no use for", () => {
    expect(stageTapOf(pressOf("KeyQ"))).toBeNull();
  });

  it("plays nothing as a key held down repeats", () => {
    expect(stageTapOf(pressOf("KeyZ", { repeat: true }))).toBeNull();
  });

  it.each(["ctrlKey", "altKey", "metaKey"] as const)(
    "leaves a key pressed with %s to the browser",
    (held) => {
      expect(stageTapOf(pressOf("KeyZ", { [held]: true }))).toBeNull();
    },
  );

  it.each(["ctrlKey", "altKey", "metaKey"] as const)(
    "leaves H pressed with %s to the browser, as a history's or a window's shortcut",
    (held) => {
      expect(stageTapOf(pressOf("KeyH", { [held]: true }))).toBeNull();
    },
  );
});
