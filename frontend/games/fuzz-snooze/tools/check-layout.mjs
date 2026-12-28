#!/usr/bin/env node
/**
 * Checks Fuzz Snooze's layout in a headless Chrome, which jsdom can't: the
 * build is served as `yarn preview` serves it and opened at each shape a
 * game is laid out for (`@fz/dev/layout`), and at the smallest phone, at
 * twice the pixels, and turned from upright to its side and back, once in
 * each way to slide by touch: by Drag, as a new player opens it, under the
 * card it starts from; by Tap, that card put away, the line asking for the
 * first move; and by Buttons, a game under way taken up again as after a
 * reload, under Paused. The last two have a best score to show. It is opened
 * at each shape twice more, for the dialogs a player reads over the page: the
 * card a game ends on, once a sleepyhead has landed, which must still be up
 * after Escape, and How to play. Those two are opened at one pixel to the CSS
 * px, with no turn, and leave the sky, and the places of what stands around
 * it, to the others.
 *
 *   yarn build
 *   yarn check:layout
 *
 * The passes are in `tools/layout/passes.mjs`, what brings a page to stand as
 * its pass has it in `tools/layout/bring_to.mjs`, and what is checked in the
 * page in `tools/layout/inspect_page.mjs`.
 *
 * At each shape, as `@fz/dev/layout` checks of every board drawn with Phaser,
 * the page must report no error and not scroll, and the sky must be drawn
 * whole, in its place and at the board's pixel ratio; `inspectPage()` says
 * what else must hold. It prints what is wrong and fails, or says the layout
 * holds.
 */
import { join } from "node:path";
import { PHASER_CHECKED_AT, runLayoutScript } from "@fz/dev/layout";
import { checkEach } from "./layout/passes.mjs";

/** @import { LayoutScript } from "@fz/dev/layout" */

/** @type {LayoutScript} */
export const LAYOUT_SCRIPT = {
  game: "Fuzz Snooze",
  root: join(import.meta.dirname, ".."),
  check: checkEach,
  holds: `at each shape and turn, sliding by Drag, Tap and Buttons: ${PHASER_CHECKED_AT}; and that of the card a game ends on and of How to play at each shape`,
};

if (import.meta.main) {
  process.exitCode = await runLayoutScript(LAYOUT_SCRIPT);
}
