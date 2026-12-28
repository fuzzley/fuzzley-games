import { join } from "node:path";
import { PHASER_CHECKED_AT } from "@fz/dev/layout";
import { LAYOUT_SCRIPT } from "./check-layout.mjs";
import { checkEach } from "./layout/passes.mjs";

it("names the game, its folder, the check it runs and where its layout holds", () => {
  expect(LAYOUT_SCRIPT).toEqual({
    game: "Fuzz Snooze",
    root: join(import.meta.dirname, ".."),
    check: checkEach,
    holds: `at each shape and turn, sliding by Drag, Tap and Buttons: ${PHASER_CHECKED_AT}; and that of the card a game ends on and of How to play at each shape`,
  });
});
