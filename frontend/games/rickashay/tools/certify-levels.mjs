#!/usr/bin/env node
/**
 * Finds a line that clears every level on every depth, and writes the lines
 * as the levels' certificates, with each level's par and rally mark on each
 * depth and the line that reaches the mark.
 *
 *   yarn certify:levels [--set <id>] [--level <id or number>] [--depth <n>]…
 *
 * Delegates CLI parsing, queueing, worker-thread solving, and progress output
 * to `@fz/dev/certify`'s `certifyLevels()`, plugging in Rickashay's per-set
 * three-file artifacts (`perSetArtifacts()`): `certificates/<set>.json`,
 * `marks/<set>.json` (par and rally mark), and `lines/<set>.json` (the line
 * reaching the rally mark), sorted and laid out as Prettier lays out JSON.
 *
 * It exits with 1 where a level has no line on a depth, leaving it none
 * there, nor a mark, and with 2, saying why, for a command line it can't
 * read, before it solves anything.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isListOf, isRecord, isWhole } from "@fz/core/json";
import {
  certificatesText,
  certifyLevels as runCertifyLevels,
  perSetArtifacts,
  readCertifyJson,
  sorted,
} from "@fz/dev/certify";

/** @import { CertifyApi, CertifyArtifacts, CertifyIo, CertifyLevel, Certificates, Certified, SolvedLine } from "@fz/dev/certify" */

/**
 * Where the game keeps what the script reads and writes, each a path from
 * its folder, and what the pool's threads load of it.
 *
 * @typedef {object} CertifyGame
 * @property {string} root The game's workspace folder.
 * @property {string} api The module that exports the game's API as
 *   `CERTIFY_API`, which the script and each thread load through Vite.
 * @property {string} certificates The folder each set's certificates are
 *   kept in, `<set id>.json`.
 * @property {string} marks The folder each set's marks are kept in.
 * @property {string} lines The folder each set's rally lines are kept in.
 */

/**
 * A level's rally mark on a depth, and the line from its opening that
 * reaches it, each shot an aim's index.
 *
 * @typedef {object} RallyMark
 * @property {number} mark The rally a flight earns the level's third star at.
 * @property {readonly number[]} line
 */

/**
 * A table of a set's marks: a number for each level, by the level's id,
 * then by the depth.
 *
 * @typedef {Readonly<Record<string, Readonly<Record<string, number>>>>} MarkTable
 */

/**
 * A set's marks, as `marks/<set>.json` keeps them: each level's par and
 * rally mark.
 *
 * @typedef {object} Marks
 * @property {MarkTable} par
 * @property {MarkTable} rally
 */

/**
 * A set's rally lines, as `lines/<set>.json` keeps them: each level's line
 * to its rally mark, by the level's id, then by the depth.
 *
 * @typedef {Readonly<Record<string, Readonly<Record<string, readonly number[]>>>>} RallyLines
 */

/**
 * What a set keeps of its levels' lines: its certificates, its marks, and
 * its rally lines.
 *
 * @typedef {object} Kept
 * @property {Certificates} certificates
 * @property {Marks} marks
 * @property {RallyLines} lines
 */

/**
 * Where the game keeps its certificates, its marks and its rally lines, and
 * what the pool's threads load of it.
 *
 * @type {CertifyGame}
 */
export const CERTIFY_GAME = {
  root: join(dirname(fileURLToPath(import.meta.url)), ".."),
  api: "src/testing/certify_api.ts",
  certificates: "src/rules/levels/certificates",
  marks: "src/rules/levels/marks",
  lines: "src/rules/levels/lines",
};

/**
 * What a set keeps before it is first certified.
 *
 * @type {Kept}
 */
const NOTHING_KEPT = {
  certificates: {},
  marks: { par: {}, rally: {} },
  lines: {},
};

/**
 * Returns the rally mark a thread certified a level's line with, or throws
 * for a line that came without one, from an API that marks nothing.
 *
 * @param {SolvedLine} solved
 * @returns {RallyMark}
 */
export function rallyOf(solved) {
  const rally = "rally" in solved ? solved.rally : undefined;
  if (isRallyMark(rally)) return rally;
  throw new Error(
    "A line came without its rally mark: the game's CERTIFY_API marks each line it solves.",
  );
}

/**
 * Returns whether a value is a rally mark and the line of aims that reaches
 * it.
 *
 * @param {unknown} value
 * @returns {value is RallyMark}
 */
function isRallyMark(value) {
  return (
    isRecord(value) &&
    isWhole(value["mark"]) &&
    isListOf(value["line"], isWhole)
  );
}

/**
 * Returns whether a value is a table of a set's file: a row for each
 * level, by its id, of a value for each depth, each of which `isKept`
 * holds.
 *
 * @param {unknown} value
 * @param {(kept: unknown) => boolean} isKept
 * @returns {boolean}
 */
function isTableOf(value, isKept) {
  return (
    isRecord(value) &&
    Object.values(value).every(
      (row) => isRecord(row) && Object.values(row).every(isKept),
    )
  );
}

/**
 * Returns whether a value is a set's certificates, a line for each level
 * on each depth, each shot as the game keeps one.
 *
 * @param {unknown} value
 * @returns {value is Certificates}
 */
function isCertificates(value) {
  return isTableOf(value, Array.isArray);
}

/**
 * Returns whether a value is a set's marks, a table of each level's par and
 * one of its rally marks, each a whole number.
 *
 * @param {unknown} value
 * @returns {value is Marks}
 */
function isMarks(value) {
  return (
    isRecord(value) &&
    isTableOf(value["par"], isWhole) &&
    isTableOf(value["rally"], isWhole)
  );
}

/**
 * Returns whether a value is a set's rally lines, a line of aims' indices
 * for each level on each depth.
 *
 * @param {unknown} value
 * @returns {value is RallyLines}
 */
function isRallyLines(value) {
  return isTableOf(value, (line) => isListOf(line, isWhole));
}

/**
 * Returns where a set keeps one of its files, from the game's folder.
 *
 * @param {string} folder
 * @param {string} set
 * @returns {string}
 */
function pathOf(folder, set) {
  return `${folder}/${set}.json`;
}

/**
 * Returns what a set keeps once its levels are certified: for each of its
 * levels on each depth, the line certified, or the one kept where it wasn't
 * certified there, with its rally mark and the line that reaches it, and
 * none where the solver found no line; and each level's par from its line.
 *
 * @param {CertifyApi} api
 * @param {readonly CertifyLevel[]} levels The set's levels.
 * @param {readonly Certified[]} certified
 * @param {Kept} was What the set kept before.
 * @returns {Kept}
 */
function keptOf(api, levels, certified, was) {
  /** @type {Record<string, Record<string, readonly unknown[]>>} */
  const certificates = {};
  /** @type {Record<string, Record<string, readonly number[]>>} */
  const lines = {};
  /** @type {Record<string, Record<string, number>>} */
  const par = {};
  /** @type {Record<string, Record<string, number>>} */
  const rally = {};
  for (const entry of levels) {
    const { id } = entry.data;
    for (const depth of api.depths) {
      const key = String(depth);
      const job = certified.find(
        (each) => each.level === entry.number && each.depth === depth,
      );
      const line =
        job === undefined ? was.certificates[id]?.[key] : job.solved?.line;
      const mark =
        job === undefined
          ? keptMark(was, id, key)
          : job.solved && rallyOf(job.solved);
      if (line === undefined) continue;
      (certificates[id] ??= {})[key] = line;
      (par[id] ??= {})[key] = api.parFrom(line.length);
      if (mark === null) continue;
      (rally[id] ??= {})[key] = mark.mark;
      (lines[id] ??= {})[key] = mark.line;
    }
  }
  return { certificates, marks: { par, rally }, lines };
}

/**
 * Returns the rally mark a set kept of a level on a depth, with its line,
 * or null where it kept none.
 *
 * @param {Kept} kept
 * @param {string} id The level's id.
 * @param {string} depth
 * @returns {RallyMark | null}
 */
function keptMark(kept, id, depth) {
  const mark = kept.marks.rally[id]?.[depth];
  const line = kept.lines[id]?.[depth];
  return mark === undefined || line === undefined ? null : { mark, line };
}

/**
 * Returns a set's marks as their file holds them: an object a key a line,
 * as Prettier lays out JSON whose objects are written broken.
 *
 * @param {Marks} marks
 * @returns {string}
 */
export function marksText(marks) {
  return `${JSON.stringify({ par: sorted(marks.par), rally: sorted(marks.rally) }, null, 2)}\n`;
}

/**
 * Returns Rickashay's per-set certification artifacts for `@fz/dev/certify`:
 * each set's certificates, par/rally marks, and rally lines.
 *
 * @param {CertifyGame} game
 * @returns {CertifyArtifacts<ReadonlyMap<string, Kept>>}
 */
function rickashayArtifacts(game) {
  return perSetArtifacts({
    empty: NOTHING_KEPT,
    readSet: async (set, files) => {
      const [certificates, marks, lines] = await Promise.all([
        readCertifyJson(
          files,
          pathOf(game.certificates, set),
          isCertificates,
          "a set's certificates",
        ),
        readCertifyJson(
          files,
          pathOf(game.marks, set),
          isMarks,
          "a set's marks",
        ),
        readCertifyJson(
          files,
          pathOf(game.lines, set),
          isRallyLines,
          "a set's rally lines",
        ),
      ]);
      return {
        certificates: certificates ?? NOTHING_KEPT.certificates,
        marks: marks ?? NOTHING_KEPT.marks,
        lines: lines ?? NOTHING_KEPT.lines,
      };
    },
    formatSet: (api, set, levels, certified, was) => {
      const now = keptOf(api, levels, certified, was);
      return [
        [pathOf(game.certificates, set), certificatesText(now.certificates)],
        [pathOf(game.marks, set), marksText(now.marks)],
        [pathOf(game.lines, set), certificatesText(now.lines)],
      ];
    },
  });
}

/**
 * Certifies the game's levels as a command line asks, or prints its usage,
 * and returns the code to exit with: 0, 1 if a level has no line on a
 * depth, or 2 for a command line it can't read, certifying nothing.
 *
 * @param {readonly string[]} args
 * @param {CertifyGame} [game]
 * @param {Omit<CertifyIo, "artifacts">} [io]
 * @returns {Promise<number>}
 */
export function certifyLevels(args, game = CERTIFY_GAME, io = {}) {
  return runCertifyLevels(args, game, {
    ...io,
    artifacts: rickashayArtifacts(game),
  });
}

if (import.meta.main) {
  process.exitCode = await certifyLevels(process.argv.slice(2));
}
