/**
 * Table formatting and report printing for `tools/report-levels.mjs`.
 */
import { middleAndMost, printReport, timeOf } from "@fz/dev/report";
import {
  MARK_RULE,
  hangs,
  isLongLevel,
  markOf,
  middleStreakOf,
  stepsOf,
} from "./report_levels_figures.mjs";

/** @import { ReportColumns, Tally } from "@fz/dev/report" */
/** @import { AutopilotReport, Game } from "./report_levels_figures.mjs" */

/**
 * A play of a level as the report keeps it: the autopilot's report of it,
 * and the speed it was played at.
 *
 * @typedef {AutopilotReport & { speed: string }} Play
 */

/**
 * Returns the columns the report shows of a level's plays at one speed,
 * from its number alone or from many seeds.
 *
 * @param {number | undefined} seeds
 * @param {Game} game
 * @returns {ReportColumns<Play>}
 */
function columnsOf(seeds, game) {
  if (seeds === undefined) {
    return {
      headings: ["time", "last", "bounces", "lost", "streak", "away"],
      widths: [5, 6, 8, 5, 7, 6],
      cellsOf: ([play]) =>
        play
          ? [
              timeOf(stepsOf(play), game.stepSeconds),
              endgameOf(play.endgameSteps, game),
              String(play.bounces),
              String(play.livesLost),
              String(play.bestStreak),
              awayOf(play.longestAway, game),
            ]
          : [],
    };
  }
  return {
    headings: ["middle", "most", "last", "lost", "streak", "away"],
    widths: [6, 5, 6, 5, 7, 6],
    cellsOf: (plays) => {
      const [middle, most] = middleAndMost(plays.map(stepsOf));
      return [
        middleOf(middle, plays[0]?.speed, game),
        timeOf(most, game.stepSeconds),
        endgameOf(Math.max(...plays.map((play) => play.endgameSteps)), game),
        String(Math.max(...plays.map((play) => play.livesLost))),
        String(middleStreakOf(plays)),
        awayOf(Math.max(...plays.map((play) => play.longestAway)), game),
      ];
    },
  };
}

/**
 * Returns a level's middle time at a speed, marked `+` where
 * {@link isLongLevel} holds.
 *
 * @param {number | undefined} steps
 * @param {string | undefined} speed
 * @param {Game} game
 * @returns {string}
 */
function middleOf(steps, speed, game) {
  return (
    timeOf(steps, game.stepSeconds) +
    (isLongLevel(steps, speed, game) ? "+" : "")
  );
}

/**
 * Returns the steps a play went between two touches of the paddle as the
 * game time they take, marked `^` where it hangs.
 *
 * @param {number} steps
 * @param {Game} game
 * @returns {string}
 */
function awayOf(steps, game) {
  return timeOf(steps, game.stepSeconds) + (hangs(steps, game) ? "^" : "");
}

/**
 * Returns an endgame's steps as the game time it takes, marked `!` when it
 * is longer than its field allows (`endgameLimit`).
 *
 * @param {number} steps
 * @param {Game} game
 * @returns {string}
 */
function endgameOf(steps, game) {
  return (
    timeOf(steps, game.stepSeconds) + (steps > game.endgameLimit ? "!" : "")
  );
}

/**
 * Counts the plays that didn't clear their level, which fail the report.
 *
 * @param {readonly AutopilotReport[]} plays
 * @param {boolean} signed Whether the table signs such a play with `-`,
 *   which the count then names.
 * @returns {Tally}
 */
function unclearedTally(plays, signed) {
  return {
    count: plays.filter((play) => !play.cleared).length,
    says: `didn't clear their level${signed ? " (-)" : ""}`,
    fails: true,
  };
}

/**
 * Prints the report of the game, a line at a time, a level's line as it is
 * played, and how many plays didn't clear their level, took longer over
 * their last bricks than the field allows or hung, and returns the code to exit
 * with: 1 where a play didn't clear its level, or, played from each level's
 * number on the least field, took too long over its last bricks, and 0
 * otherwise.
 *
 * @param {Game} game
 * @param {number | undefined} seeds
 * @param {(line: string) => void} print
 * @returns {number}
 */
export function report(game, seeds, print) {
  const limit = game.tallerField
    ? `a field ${String(game.height)} tall allows`
    : "the specs allow";
  return printReport(
    {
      entries: game.levels,
      speeds: game.speeds,
      seeds,
      play: (entry, speed, seed) => ({
        ...game.playLevel(entry, speed, seed),
        speed,
      }),
      ...columnsOf(seeds, game),
    },
    (plays) => [
      unclearedTally(plays, true),
      {
        count: plays.filter((play) => play.endgameSteps > game.endgameLimit)
          .length,
        says: `took longer than ${limit} over their level's last bricks (!)`,
        fails: seeds === undefined && !game.tallerField,
      },
      {
        count: plays.filter((play) => hangs(play.longestAway, game)).length,
        says: "went past a minute between two touches of the paddle (^)",
        fails: false,
      },
    ],
    print,
  );
}

/**
 * Prints each level's mark by {@link MARK_RULE}, a line at a time, beside
 * the middle of its best streaks, and how many plays didn't clear their
 * level, and returns the code to exit with: 1 where a play didn't, and 0
 * otherwise.
 *
 * @param {Game} game
 * @param {(line: string) => void} print
 * @returns {number}
 */
export function reportMarks(game, print) {
  if (!game.speeds.includes(MARK_RULE.speed)) {
    throw new Error(
      `The rules have no speed "${MARK_RULE.speed}" to set marks at.`,
    );
  }
  return printReport(
    {
      entries: game.levels,
      speeds: [MARK_RULE.speed],
      seeds: MARK_RULE.seeds,
      play: game.playLevel,
      headings: ["streak", "mark"],
      widths: [7, 5],
      cellsOf: (plays) => {
        const streak = middleStreakOf(plays);
        return [String(streak), String(markOf(streak))];
      },
    },
    (plays) => [unclearedTally(plays, false)],
    print,
  );
}
