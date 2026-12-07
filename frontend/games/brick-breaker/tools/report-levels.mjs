#!/usr/bin/env node
/**
 * Prints how the autopilot plays every level at every preset speed.
 *
 *   yarn report:levels [--seeds <n>] [--height <n>]
 *   yarn report:levels --marks
 *
 * For each level and speed it prints the game time the autopilot took to
 * clear the level, the time of that it spent on the last three bricks the
 * level needed, how many times its paddle met a ball, the lives it lost,
 * its longest streak, the most bricks it broke since the paddle last met a
 * ball, and the longest it went between two touches of the paddle, any ball
 * meeting it or leaving it, or from the last to the play's end. It plays
 * each through the autopilot's `playLevel()`, as the specs in
 * `src/rules/levels/every_level/` do, so the report and the specs play the
 * same games, and it fails as the specs do: when a play doesn't clear its
 * level (`-`), or takes longer than the specs allow over its last bricks
 * (`!`). It marks a play that went past a minute between two touches of
 * the paddle (`^`), its only ball held out of reach or circling what can't
 * break, as one that hangs, and fails on none. It loads the rules and the
 * autopilot through Vite, as the game's build does. The report is how the
 * difficulty ramp is tuned: a level that takes long, or costs lives at
 * Relaxed, is one to look at again.
 *
 * With `--seeds`, it plays each level that many times at each speed, from
 * seeds of its own, and prints the middle time, the longest, the longest
 * endgame, the most lives lost, the middle of the longest streaks and the
 * longest any play went between two touches of the paddle, since the
 * capsules one seed lets fall can make a level look far easier or harder
 * than it is. It still marks and counts the endgames longer than the specs
 * allow, but fails only on a play that doesn't clear its level: across
 * many seeds, a few plays are unlucky however a level is drawn. On the
 * least field, it marks a level whose middle time at Relaxed, as printed,
 * is past 2:00 (`+`), as no level should be longer than its set there, and
 * fails on none.
 *
 * With `--height`, it plays every level on a field that many units tall,
 * as a tall screen lays it out, from the least height to the tallest, to
 * the autopilot's limits for that height (`limitsOf()`). It marks the
 * endgames longer than those allow, but fails only on a play that doesn't
 * clear its level, as the specs hold the tallest field to no endgame's limit.
 *
 * With `--marks`, it prints the mark each level's data should hold, the
 * streak its third star asks for, by the one rule that sets every mark:
 * the middle of the level's best streaks from twelve seeds at Normal on the
 * least field, rounded down to a multiple of 5, and never under 5. It fails
 * only on a play that doesn't clear its level.
 *
 * It exits with 1 where it fails, and with 2, saying why, for a command line
 * it can't read, before it plays anything.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SEEDS_OPTION, readSeeds } from "@fz/dev/report";
import {
  CONSOLE,
  importThroughVite,
  isStop,
  misread,
  readArgs,
  stopWith,
} from "@fz/dev/script";
import { MARK_RULE } from "./report_levels_figures.mjs";
import { report, reportMarks } from "./report_levels_format.mjs";

/** @import { ScriptIo, Stop } from "@fz/dev/script" */
/** @import { AutopilotReport, Game, LevelEntry } from "./report_levels_figures.mjs" */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const USAGE = `Usage: yarn report:levels [options]

Prints how the autopilot plays every level at every preset speed.

  --seeds <n>     Play each level from n seeds of its own (default: from its
                  number alone)
  --height <n>    Play on a field n units tall (default: the shortest)
  --marks         Print each level's mark, the streak its third star asks
                  for: the middle of its best streaks from ${String(MARK_RULE.seeds)} seeds at
                  Normal, rounded down to a multiple of ${String(MARK_RULE.step)}, and ${String(MARK_RULE.step)} at least
  -h, --help      Show this message

Signs: - for a play that didn't clear its level; ! for a time over the last
bricks longer than the field allows; ^ for a play that went past a minute
between two touches of the paddle; and, with --seeds on the least field,
+ for a level whose middle time at Relaxed is past 2:00.`;

/**
 * What a command line asks the report for.
 *
 * @typedef {object} Request
 * @property {number | undefined} seeds How many seeds each level is played
 *   from, or none for its number alone.
 * @property {string | undefined} height How tall a field `--height` asks
 *   for, as it was given, which the rules hold to their heights.
 * @property {boolean} marks Whether it asks for each level's mark instead.
 */

/**
 * The longest the autopilot may take over a level, in steps.
 *
 * @typedef {object} AutopilotLimits
 * @property {number} level
 * @property {number} endgame
 */

/**
 * What the script takes from the rules and the autopilot.
 *
 * @typedef {object} Rules
 * @property {readonly LevelEntry[]} levels Every level, in the order played.
 * @property {readonly string[]} speeds The preset speeds, slowest first: all but Custom.
 * @property {number} stepSeconds The game time a step takes, in seconds.
 * @property {number} leastHeight The field's height, unless a tall screen makes it taller.
 * @property {number} tallest The tallest a field grows.
 * @property {(height: number) => AutopilotLimits} limitsOf
 * @property {(entry: LevelEntry, speed: string, options: { seed: number, height: number }) => AutopilotReport} playLevel
 */

/**
 * Returns what a command line asks the report for, or, for `--help` or one
 * the report can't read, what to print and the code to exit with.
 *
 * @param {readonly string[]} args
 * @returns {Request | Stop}
 */
function readCommandLine(args) {
  const read = readArgs(args, {
    options: {
      ...SEEDS_OPTION,
      height: { type: "string" },
      marks: { type: "boolean" },
    },
    usage: USAGE,
  });
  if (isStop(read)) return read;
  const { height, marks = false } = read.values;
  if (marks && (read.values.seeds !== undefined || height !== undefined)) {
    return misread(
      `--marks plays ${String(MARK_RULE.seeds)} seeds at Normal on the least field, so it takes neither --seeds nor --height.`,
      USAGE,
    );
  }
  const seeds = readSeeds(read.values.seeds, USAGE);
  if (isStop(seeds)) return seeds;
  return { seeds, height, marks };
}

/**
 * Returns what the report takes from the rules and the autopilot, loaded
 * through Vite.
 *
 * @returns {Promise<Rules>}
 */
async function loadRules() {
  const [levels, speed, tuning, autopilot] = await Promise.all([
    importThroughVite(join(ROOT, "src/rules/levels/levels.ts"), ROOT),
    importThroughVite(join(ROOT, "src/rules/speed.ts"), ROOT),
    importThroughVite(join(ROOT, "src/rules/tuning.ts"), ROOT),
    importThroughVite(join(ROOT, "src/testing/autopilot.ts"), ROOT),
  ]);
  return /** @type {Rules} */ ({
    levels: levels["LEVELS"],
    speeds: speed["PRESET_SPEEDS"],
    stepSeconds: tuning["STEP_S"],
    leastHeight: tuning["FIELD_HEIGHT"],
    tallest: tuning["TALLEST_FIELD"],
    limitsOf: autopilot["limitsOf"],
    playLevel: autopilot["playLevel"],
  });
}

/**
 * Returns the game as the report plays it, on a field as tall as `--height`
 * asks, the least by default, or, for a height the rules don't allow, what
 * to print and the code to exit with.
 *
 * @param {Rules} rules
 * @param {string | undefined} heightAsked
 * @returns {Game | Stop}
 */
function gameOf(rules, heightAsked) {
  const height = heightOf(heightAsked, rules);
  if (isStop(height)) return height;
  return {
    levels: rules.levels,
    speeds: rules.speeds,
    stepSeconds: rules.stepSeconds,
    height,
    tallerField: height > rules.leastHeight,
    endgameLimit: rules.limitsOf(height).endgame,
    playLevel: (entry, speed, seed) =>
      rules.playLevel(entry, speed, { seed, height }),
  };
}

/**
 * Returns the field's height `--height` asks for, the least by default, or,
 * for one the rules don't allow, what to print and the code to exit with.
 *
 * @param {string | undefined} height
 * @param {Rules} rules
 * @returns {number | Stop}
 */
function heightOf(height, rules) {
  if (height === undefined) return rules.leastHeight;
  const units = Number(height);
  if (
    !Number.isInteger(units) ||
    units < rules.leastHeight ||
    units > rules.tallest
  ) {
    return misread(
      `--height takes a whole number from ${String(rules.leastHeight)} to ${String(rules.tallest)}, not "${height}".`,
      USAGE,
    );
  }
  return units;
}

/**
 * Prints the report a command line asks for, or its usage, and returns the
 * code to exit with: 0, 1 if it fails, or 2 for a command line it can't
 * read, played nothing.
 *
 * @param {readonly string[]} args
 * @param {ScriptIo<Rules>} [io]
 * @returns {Promise<number>}
 */
export async function run(
  args,
  {
    load = loadRules,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  } = {},
) {
  const printer = { print, printError };
  const request = readCommandLine(args);
  if (isStop(request)) return stopWith(request, printer);
  const game = gameOf(await load(), request.height);
  if (isStop(game)) return stopWith(game, printer);
  if (request.marks) return reportMarks(game, print);
  return report(game, request.seeds, print);
}

if (import.meta.main) process.exitCode = await run(process.argv.slice(2));
