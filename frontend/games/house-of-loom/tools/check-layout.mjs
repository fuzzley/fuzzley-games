#!/usr/bin/env node
/**
 * Checks Liana's House of Loom's layout in a headless Chrome, which jsdom
 * can't: the build is served as `yarn preview` serves it and opened at each
 * shape the dressing room is laid out for, at twice the pixels, and turned
 * from upright to its side and back.
 *
 *   yarn build
 *   yarn check:layout
 *
 * At each, as `@fz/dev/layout` checks of every game, the page must report
 * no error and not scroll, though the shelves may scroll inside themselves,
 * as they do on the smallest phone, and every control of the bar must lie
 * in the window; `inspectPage()` says what else must hold. The first page
 * is a new player's, at Liana's welcome. Each other takes up a game kept as
 * the game keeps one (in `stored_game.mjs`) and presses its way from the
 * welcome, as a player would, to what `checkEach()` checks.
 *
 * The shapes and turns are in `tools/layout/shapes.mjs`, what a page takes
 * up and waits for in `tools/layout/take_up.mjs`, what is checked in the
 * page in `tools/layout/inspect_page.mjs`, and the passes in
 * `tools/layout/scenarios.mjs`.
 *
 * It prints what is wrong and fails, or says the layout holds.
 */
import { join } from "node:path";
import { runLayoutScript } from "@fz/dev/layout";
import { checkEach } from "./layout/scenarios.mjs";
import { CARD_SHAPES, LAYOUT_SHAPES, LAYOUT_TURNS } from "./layout/shapes.mjs";

/** @import { LayoutScript, LayoutScriptOptions } from "@fz/dev/layout" */

const ROOT = join(import.meta.dirname, "..");

/**
 * What checks the layout: the stage, the fuzzball's button and the
 * shelves at each shape and turn, as a new player's game begins at Liana's
 * welcome, over a dressed fuzzball kept, in the parlor, at the house card,
 * with a request in play, at its result, at the front door and with a
 * guest in its room;
 * and at a desk's height, a phone's and a phone's on its side, at Looks
 * with 24 looks kept and at Your picture.
 *
 * @type {LayoutScript}
 */
const LAYOUT_SCRIPT = {
  game: "Liana's House of Loom",
  root: ROOT,
  check: checkEach,
  holds: `at each shape and turn, as a game begins at Liana's welcome, dressed, in the parlor, at the house card, with a request in play, at its result, at the front door and with a guest in its room: ${[...LAYOUT_SHAPES, ...LAYOUT_TURNS].map(({ name }) => name).join(", ")}; and at Looks with 24 kept and at Your picture: ${CARD_SHAPES.map(({ name }) => name).join(", ")}`,
};

/**
 * Checks the layout of the build in `dist/` as a command line asks, or
 * prints its usage, and returns the code to exit with: 0 where it holds, 1
 * where it doesn't, or 2 for a command line it can't read, before Chrome
 * starts. It throws where it can't check at all, as for no build.
 *
 * @param {readonly string[]} args
 * @param {Omit<LayoutScriptOptions, "args">} [options] What runs Chrome and
 *   where it prints, where a spec stands in for them.
 * @returns {Promise<number>}
 */
export function checkLayout(args, options = {}) {
  return runLayoutScript(LAYOUT_SCRIPT, { ...options, args });
}

if (import.meta.main) {
  process.exitCode = await checkLayout(process.argv.slice(2));
}
