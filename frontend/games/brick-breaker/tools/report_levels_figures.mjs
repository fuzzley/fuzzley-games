/**
 * Figure and metric calculations for `tools/report-levels.mjs`: play step
 * counts, middle streaks, hanging/long-level predicates, and mark rounding.
 */
import { middleAndMost } from "@fz/dev/report";

/**
 * The rule `--marks` gives each level's mark by: the middle of its best
 * streaks from `seeds` seeds at `speed`, rounded down to a multiple of
 * `step`, and `step` at least.
 */
export const MARK_RULE = { seeds: 12, speed: "normal", step: 5 };

/**
 * The middle time, in seconds as the report prints it, past which `--seeds`
 * marks a level at the slowest speed, Relaxed, on the least field, as longer
 * than its set should be.
 */
const LONG_LEVEL_SECONDS = 120;

/**
 * The time between two touches of the paddle, in seconds as the report
 * prints it, past which it marks a play as one that hangs.
 */
const HANGING_SECONDS = 60;

/**
 * A level as the rules list it.
 *
 * @typedef {object} LevelEntry
 * @property {number} number Its number in the order played, from 1.
 * @property {{ id: string, name: string }} data
 */

/**
 * How the autopilot's play of a level went.
 *
 * @typedef {object} AutopilotReport
 * @property {boolean} cleared
 * @property {number} steps
 * @property {number} endgameSteps
 * @property {number} bounces
 * @property {number} livesLost
 * @property {number} bestStreak
 * @property {number} longestAway
 */

/**
 * The game as the report plays it: the rules, on a field of the height
 * asked.
 *
 * @typedef {object} Game
 * @property {readonly LevelEntry[]} levels Every level, in the order played.
 * @property {readonly string[]} speeds The preset speeds, slowest first: all but Custom.
 * @property {number} stepSeconds The game time a step takes, in seconds.
 * @property {number} height How tall the field is played.
 * @property {boolean} tallerField Whether the field is taller than the
 *   least, whose endgames no spec holds to a limit, where `+` marks nothing.
 * @property {number} endgameLimit The most steps a play's endgame may take on that field.
 * @property {(entry: LevelEntry, speed: string, seed: number) => AutopilotReport} playLevel
 */

/**
 * Returns the middle of some plays' longest streaks, the higher of the two
 * middles for an even number of them.
 *
 * @param {readonly AutopilotReport[]} plays
 * @returns {number}
 */
export function middleStreakOf(plays) {
  // A level's plays at a speed are never none: --seeds plays one at least.
  return middleAndMost(plays.map((play) => play.bestStreak))[0] ?? 0;
}

/**
 * Returns whether a level's middle time at the slowest speed on the least
 * field is past {@link LONG_LEVEL_SECONDS}, as printed.
 *
 * @param {number | undefined} steps
 * @param {string | undefined} speed
 * @param {Game} game
 * @returns {boolean}
 */
export function isLongLevel(steps, speed, game) {
  return (
    !game.tallerField &&
    speed === game.speeds[0] &&
    steps !== undefined &&
    Number.isFinite(steps) &&
    Math.round(steps * game.stepSeconds) > LONG_LEVEL_SECONDS
  );
}

/**
 * Returns whether a play that went so many steps between two touches of
 * the paddle hangs: past {@link HANGING_SECONDS}, as printed.
 *
 * @param {number} steps
 * @param {Game} game
 * @returns {boolean}
 */
export function hangs(steps, game) {
  return Math.round(steps * game.stepSeconds) > HANGING_SECONDS;
}

/**
 * Returns the steps a play took to clear its level, or infinity if it
 * didn't clear it.
 *
 * @param {AutopilotReport} play
 * @returns {number}
 */
export function stepsOf(play) {
  return play.cleared ? play.steps : Number.POSITIVE_INFINITY;
}

/**
 * Returns a level's mark from the middle of its plays' best streaks, by
 * {@link MARK_RULE}: rounded down to a multiple of its step, and its step at
 * least.
 *
 * @param {number} streak
 * @returns {number}
 */
export function markOf(streak) {
  const { step } = MARK_RULE;
  return Math.max(step, Math.floor(streak / step) * step);
}
