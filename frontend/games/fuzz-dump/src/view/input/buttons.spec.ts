import type { KeyPress } from "@fz/core/keys";
import type { Command, HeldWay } from "../../rules/play/commands";
import { type BoardButton, ButtonReader } from "./buttons";
import { HeldWays } from "./held_ways";
import { KeyReader } from "./keys";

describe("ButtonReader", () => {
  describe("the design's buttons", () => {
    it.each<[string, BoardButton, Command]>([
      ["Turn", "turn", { type: "turn", way: 1 }],
      ["Turn back", "turnBack", { type: "turn", way: -1 }],
      ["Drop", "drop", { type: "drop" }],
      ["Pocket", "pocket", { type: "pocket" }],
      ["Shake", "shake", { type: "shake" }],
    ])("asks %s of the %s button as it is pressed", (_do, button, command) => {
      expect(new ButtonReader().press(button)).toEqual([command]);
    });

    it.each<[string, HeldWay]>([
      ["Move", "left"],
      ["Move", "right"],
      ["Move down", "down"],
    ])("holds a %s while the %s button is held", (_do, way) => {
      expect(new ButtonReader().press(way)).toEqual([{ type: "hold", way }]);
    });

    it.each<HeldWay>(["left", "right", "down"])(
      "lets go as the %s button is let go",
      (way) => {
        const reader = new ButtonReader();
        reader.press(way);

        expect(reader.release(way)).toEqual([{ type: "letGo", way }]);
      },
    );

    it.each<BoardButton>(["turn", "turnBack", "drop", "pocket", "shake"])(
      "asks nothing as the %s button is let go",
      (button) => {
        const reader = new ButtonReader();
        reader.press(button);

        expect(reader.release(button)).toEqual([]);
      },
    );

    it("holds the way across pressed last while ← and → are both held", () => {
      const reader = new ButtonReader();
      reader.press("left");

      expect(reader.press("right")).toEqual([
        { type: "letGo", way: "left" },
        { type: "hold", way: "right" },
      ]);
    });
  });

  describe("sharing its holds with the keys", () => {
    /** Returns the buttons and the keys holding the ways they ask in one. */
    function sharing(): { buttons: ButtonReader; keys: KeyReader } {
      const held = new HeldWays();
      return { buttons: new ButtonReader(held), keys: new KeyReader(held) };
    }

    /** Returns the arrow key a code names, pressed with no modifier held. */
    function arrow(code: string): KeyPress {
      return {
        code,
        repeat: false,
        ctrlKey: false,
        altKey: false,
        metaKey: false,
      };
    }

    it("keeps holding left as the ← button is let go while ← is held", () => {
      const { buttons, keys } = sharing();
      keys.press(arrow("ArrowLeft"));
      buttons.press("left");

      expect(buttons.release("left")).toEqual([]);
    });

    it("keeps holding left as ← is let go while the ← button is held", () => {
      const { buttons, keys } = sharing();
      buttons.press("left");
      keys.press(arrow("ArrowLeft"));

      expect(keys.release("ArrowLeft")).toEqual([]);
    });

    it("lets go of a way only a button held as the keys are let go of", () => {
      const { buttons, keys } = sharing();
      buttons.press("down");

      expect(keys.letGo()).toEqual([{ type: "letGo", way: "down" }]);
    });

    it("holds right in place of left as the → button is pressed while ← is held", () => {
      const { buttons, keys } = sharing();
      keys.press(arrow("ArrowLeft"));

      expect(buttons.press("right")).toEqual([
        { type: "letGo", way: "left" },
        { type: "hold", way: "right" },
      ]);
    });
  });

  describe("letGo", () => {
    it("lets go of each way the buttons held as the player looks away", () => {
      const reader = new ButtonReader();
      reader.press("left");
      reader.press("down");

      expect(reader.letGo()).toEqual([
        { type: "letGo", way: "left" },
        { type: "letGo", way: "down" },
      ]);
    });
  });
});
