#!/usr/bin/env node
/**
 * Checks that the words Fuzz Dump keeps out are nowhere they mustn't be: the
 * classic falling-block game's name's first 5 letters, its first 4, and its
 * last 4. The script builds each from its character codes, so no file holds
 * them as text, this one included, and names them by those parts alone.
 *
 *   yarn workspace fuzz-dump check:words
 *   yarn workspace fuzz-dump check:words --commits fuzz-dump..HEAD
 *
 * It searches, in any case, the path and the bytes of every file git tracks
 * or would track in the workspace, binaries included, for all three; those
 * under the rest of frontend/, .agents/ and .github/ for the first 5, as
 * the other two are in a few ordinary words of other games; and, given
 * --commits and a range of git's, each commit message in the range, for all
 * three. It reads nothing under docs/. It prints where it finds each and
 * fails, or says it found none.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { CONSOLE, isStop, misread, readArgs, stopWith } from "@fz/dev/script";

/** @import { Printer } from "@fz/dev/script" */

/**
 * @typedef {object} KeptOutWord
 * @property {string} part What it is of the name, as the script says it.
 * @property {string} word It, in lower case.
 */

/**
 * @typedef {object} Finding
 * @property {string} where The file's path from the repository, or the commit.
 * @property {string} part What of the name it holds.
 */

/**
 * @typedef {object} WordsCheck
 * @property {string} repository The repository's folder.
 * @property {string} workspace The workspace's folder.
 * @property {string} [range] A range of commits whose messages it searches.
 */

/**
 * @typedef {object} RunOptions
 * @property {string} [repository] The repository's folder, this one's unless given.
 * @property {string} [workspace] The workspace's folder, this one's unless given.
 * @property {Printer} [printer] Where it prints, the console unless given.
 */

/** What `--help` prints, and what follows a command line it can't read. */
const USAGE = `Usage: yarn workspace fuzz-dump check:words [--commits <range>]

Searches Fuzz Dump's workspace, the rest of frontend/, .agents/ and .github/
for the words the game keeps out, and with --commits each commit message in
a range of git's, such as fuzz-dump..HEAD.`;

/** The most git may print for the script to read: far more than it does. */
const GIT_OUTPUT_BYTES = 64 * 1024 * 1024;

/** The workspace's folder. */
export const WORKSPACE = join(import.meta.dirname, "..");

/** The repository's folder. */
export const REPOSITORY = join(WORKSPACE, "../../..");

/**
 * The name's first 5 letters, which no file of the folders holds.
 *
 * @type {KeptOutWord}
 */
export const FIRST_FIVE = {
  part: "first 5 letters",
  word: String.fromCharCode(116, 101, 116, 114, 105),
};

/**
 * The name's first 4 letters, which the genre's word for its pieces starts
 * with.
 *
 * @type {KeptOutWord}
 */
export const FIRST_FOUR = {
  part: "first 4 letters",
  word: String.fromCharCode(116, 101, 116, 114),
};

/**
 * The name's last 4 letters.
 *
 * @type {KeptOutWord}
 */
export const LAST_FOUR = {
  part: "last 4 letters",
  word: String.fromCharCode(116, 114, 105, 115),
};

/**
 * Every word kept out of the workspace.
 *
 * @type {readonly KeptOutWord[]}
 */
const KEPT_OUT = [FIRST_FIVE, FIRST_FOUR, LAST_FOUR];

/**
 * The folders whose files hold none of the first 5 letters.
 *
 * @type {readonly string[]}
 */
const FOLDERS = ["frontend", ".agents", ".github"];

/**
 * Returns the words a text holds, in any case.
 *
 * @param {string} text
 * @param {readonly KeptOutWord[]} words
 * @returns {KeptOutWord[]}
 */
function wordsIn(text, words) {
  const lower = text.toLowerCase();
  return words.filter(({ word }) => lower.includes(word));
}

/**
 * Returns the files git tracks, or would track, under folders of a
 * repository, by their paths from it: those it ignores aside, and those
 * deleted but not yet from its index.
 *
 * @param {string} repository
 * @param {readonly string[]} folders
 * @returns {string[]}
 */
function filesUnder(repository, folders) {
  const listed = execFileSync(
    "git",
    [
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
    ].concat(folders),
    { cwd: repository, encoding: "utf8", maxBuffer: GIT_OUTPUT_BYTES },
  );
  const files = listed.split("\0").filter((file) => file !== "");
  return [...new Set(files)].filter((file) =>
    existsSync(join(repository, file)),
  );
}

/**
 * Returns the words each file holds in its path or its bytes, read one
 * byte to a character, so a binary's text is read as text.
 *
 * @param {string} repository
 * @param {readonly string[]} files
 * @param {readonly KeptOutWord[]} words
 * @returns {Finding[]}
 */
function searchFiles(repository, files, words) {
  return files.flatMap((file) => {
    const text = `${file}\n${readFileSync(join(repository, file), "latin1")}`;
    return wordsIn(text, words).map(({ part }) => ({ where: file, part }));
  });
}

/**
 * Returns the words each commit message in a range of git's holds, each
 * commit by its short name.
 *
 * @param {string} repository
 * @param {string} range
 * @param {readonly KeptOutWord[]} words
 * @returns {Finding[]}
 */
function searchCommits(repository, range, words) {
  const log = execFileSync(
    "git",
    ["log", "-z", "--format=%h%n%B", "--end-of-options", range, "--"],
    { cwd: repository, encoding: "utf8", maxBuffer: GIT_OUTPUT_BYTES },
  );
  return log
    .split("\0")
    .filter((entry) => entry !== "")
    .flatMap((entry) => {
      const [commit = "", ...message] = entry.split("\n");
      return wordsIn(message.join("\n"), words).map(({ part }) => ({
        where: `commit ${commit}`,
        part,
      }));
    });
}

/**
 * Returns whether git reads a range of commits, so a range misspelled, or
 * of a branch not fetched, is told from a word found.
 *
 * @param {string} repository
 * @param {string} range
 * @returns {boolean}
 */
function readsRange(repository, range) {
  try {
    execFileSync(
      "git",
      ["rev-list", "--quiet", "--end-of-options", range, "--"],
      { cwd: repository, stdio: "ignore" },
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns where the words are found: any in the workspace, the first 5
 * letters in the rest of the folders, and any in the messages of the range
 * of commits, if one is given.
 *
 * @param {WordsCheck} check
 * @returns {Finding[]}
 */
export function checkWords({ repository, workspace, range }) {
  const own = relative(repository, workspace);
  const ownFiles = filesUnder(repository, [own]);
  const mine = new Set(ownFiles);
  const rest = filesUnder(repository, FOLDERS).filter(
    (file) => !mine.has(file),
  );
  return [
    ...searchFiles(repository, ownFiles, KEPT_OUT),
    ...searchFiles(repository, rest, [FIRST_FIVE]),
    ...(range === undefined ? [] : searchCommits(repository, range, KEPT_OUT)),
  ];
}

/**
 * Runs the check from the command line, prints what it finds, and returns
 * the exit code: 0 for nothing found or the usage asked for, 1 for any
 * word, 2 for a command line it can't read or a range git can't.
 *
 * @param {readonly string[]} args
 * @param {RunOptions} [options]
 * @returns {number}
 */
export function run(
  args,
  { repository = REPOSITORY, workspace = WORKSPACE, printer = CONSOLE } = {},
) {
  const read = readArgs(args, {
    options: { commits: { type: "string" } },
    usage: USAGE,
  });
  if (isStop(read)) return stopWith(read, printer);
  const range = read.values.commits;
  if (range !== undefined && !readsRange(repository, range)) {
    return stopWith(
      misread(`git can't read the range "${range}".`, USAGE),
      printer,
    );
  }
  const found = checkWords({
    repository,
    workspace,
    ...(range === undefined ? {} : { range }),
  });
  for (const { where, part } of found) {
    printer.printError(`${where} holds the kept-out name's ${part}.`);
  }
  if (found.length > 0) return 1;
  printer.print("No kept-out word found.");
  return 0;
}

if (import.meta.main) {
  process.exitCode = run(process.argv.slice(2));
}
