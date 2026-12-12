#!/usr/bin/env node
/// <reference lib="dom" />
/**
 * Checks each game's bug report end to end, on its build in headless
 * Chrome: Report a bug in the settings opens the report with a picture of
 * the page that isn't blank, Open GitHub's link carries a state that its
 * tag unpacks, and the game's loader at `?debug` takes that state back
 * without an error.
 *
 *   node tools/check-report.mjs [options] [game ...]
 *
 * `@fz/dev/check-report` holds what it does, with its specs. The functions
 * it sends to the page, which this script imports through it, need the
 * DOM's types, which the root scripts' config leaves out, hence the
 * reference above.
 */
import { join } from "node:path";
import { runReportCheck } from "@fz/dev/check-report";
import {
  packedTag,
  unpackState,
} from "../lib/game-ui/src/bug_report/packed.ts";

/** The folder that holds each game's workspace. */
export const GAMES_FOLDER = join(import.meta.dirname, "../games");

if (import.meta.main) {
  process.exitCode = await runReportCheck({
    args: process.argv.slice(2),
    gamesFolder: GAMES_FOLDER,
    codec: { packedTag, unpackState },
  });
}
