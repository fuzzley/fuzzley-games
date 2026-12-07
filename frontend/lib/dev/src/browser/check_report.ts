// Checks each game's bug report end to end on its production build in headless
// Chrome: Report a bug opens with a non-blank picture, Open GitHub's link
// carries a state that unpacks, and the `?debug` loader takes it back cleanly.
// Loads Vite lazily via `servePreview()` so importing this module does not
// load Vite until a server starts.

import { spawn } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { PHASER_CANVAS_READY, PHASER_CANVAS_SETTLED } from "./board_page.ts";
import {
  CHECK_REPORT_PAGE_HELPERS,
  type Loading,
  type OpenedReport,
  type ReportRead,
  loadState,
  openReport,
  waitForGame,
} from "./check_report_page.ts";
import {
  type DevToolsConnection,
  type Page,
  type Viewport,
  withChrome,
  withPage,
} from "./chrome.ts";
import { type PreviewServer, servePreview } from "./preview_server.ts";
import { type WatchPageFormat, watchPage } from "./watch_page.ts";
import {
  CONSOLE,
  type Printer,
  isStop,
  misread,
  readArgs,
  readCount,
  stopWith,
} from "../cli/script.ts";

export type {
  Loading,
  OpenedReport,
  Picture,
  ReportFailure,
  ReportRead,
} from "./check_report_page.ts";
export { CHECK_REPORT_PAGE_HELPERS } from "./check_report_page.ts";

/** The port each game's build is served on, in turn, unless told another. */
export const DEFAULT_REPORT_PORT = 9113;

/**
 * The longest a picture should take, in milliseconds, which a report's time
 * to open, from the press, is held to as the most the picture can take.
 */
export const BUDGET_MS = 1000;

/** The most a picture's PNG at 1280 × 720 should weigh, in bytes. */
export const BUDGET_BYTES = 300_000;

/** How many reports each page opens; the first loads snapdom, cold. */
const REPORTS = 3;

/** How long the page has to show a game, or a report, before it fails. */
const WAIT_MS = 30_000;

/** The windows each game is checked in: a desktop's, at 1× and at 2×. */
export const REPORT_VIEWPORTS: readonly [Viewport, Viewport] = [
  { width: 1280, height: 720, deviceScaleFactor: 1 },
  { width: 1280, height: 720, deviceScaleFactor: 2 },
];

/** What a game's code says as it provides its reports. */
const PROVIDES_SOURCE = /\bprovide:\s*BUG_REPORT_SOURCE\b/;

/** The id of the issue form's field that carries the game's state. */
const STATE_FIELD = "game-state";

/** The fewest colors a picture, or a canvas's part of it, has unless blank. */
const FEWEST_COLORS = 3;

const USAGE = `Usage: node tools/check-report.mjs [options] [game ...]

Checks each game's bug report in headless Chrome, on its build: the report
opens from the settings with a picture that isn't blank, its link carries a
state that unpacks, and the loader at ?debug takes the state back. It takes
games by their folders under games/; without any, it checks every game that
provides BUG_REPORT_SOURCE.

Options:
  --built          Check the builds in each game's dist/, without building.
  --port <n>       The port to serve each build on (${String(DEFAULT_REPORT_PORT)}).
  --chrome <path>  The Chrome to run, else CHROME_PATH or the usual place.
  -h, --help       Show this help.`;

/** Page-watch formatters matching bug-report check messages. */
const REPORT_PAGE_FORMAT: WatchPageFormat = {
  exception: (detail) => `The page threw: ${detail}`,
  consoleError: (message) => `The page logged an error: ${message}`,
  browserError: (text, url) =>
    `The browser said: ${text}${url ? ` (${url})` : ""}`,
  crossOrigin: (url) => `The page loaded from another origin: ${url}`,
};

/**
 * Unpacks a bug report's game-state wire text; supplied by the caller from
 * `@fz/game-ui` so `@fz/dev` does not depend on `@fz/game-ui`.
 */
export interface StateCodec {
  /** Returns the packing tag carried by `text`, or undefined when absent. */
  readonly packedTag: (text: string) => string | undefined;
  /** Unpacks `text` under `tag`, rejecting if malformed. */
  readonly unpackState: (tag: string, text: string) => Promise<unknown>;
}

/**
 * Describes what one game's check found: what is wrong, and what it
 * measured, each a line to print.
 */
export interface GameCheck {
  readonly problems: readonly string[];
  readonly measured: readonly string[];
}

/**
 * Says what {@link runReportCheck} runs on, where a caller or spec stands in
 * for the process's or OS's defaults.
 */
export interface ReportCheckOptions extends Partial<Printer> {
  /** The folder that holds each game's workspace (`frontend/games`). */
  readonly gamesFolder: string;
  /** Codec that validates and unpacks the link's `game-state` parameter. */
  readonly codec: StateCodec;
  /** The command line, the process's by default. */
  readonly args?: readonly string[];
  /** Starts headless Chrome, {@link withChrome} by default. */
  readonly runChrome?: typeof withChrome;
  /** Builds a game's `dist/`, {@link buildWithVite} by default. */
  readonly buildGame?: (root: string) => Promise<void>;
  /** Serves a game's `dist/` on a port, {@link servePreview} by default. */
  readonly serveGame?: (root: string, port: number) => Promise<PreviewServer>;
  /** Checks a served game, {@link checkGame} by default. */
  readonly checkServed?: (
    devtools: DevToolsConnection,
    url: string,
    name: string,
    codec: StateCodec,
  ) => Promise<GameCheck>;
}

/**
 * Returns the folders under `gamesFolder` of every game whose code, outside
 * its specs, provides `BUG_REPORT_SOURCE`, in order.
 */
export async function gamesTakingReports(
  gamesFolder: string,
): Promise<string[]> {
  const found: string[] = [];
  for (const game of await readdir(gamesFolder, { withFileTypes: true })) {
    if (!game.isDirectory()) continue;
    const src = join(gamesFolder, game.name, "src");
    const files = await readdir(src, { recursive: true }).catch(
      () => [] as string[],
    );
    for (const file of files) {
      if (!file.endsWith(".ts") || file.endsWith(".spec.ts")) continue;
      if (PROVIDES_SOURCE.test(await readFile(join(src, file), "utf8"))) {
        found.push(game.name);
        break;
      }
    }
  }
  return found.sort();
}

/** Reads the title and the game-state field from the link Open GitHub carries. */
export function issueFields(url: string): {
  readonly title: string;
  readonly state: string;
} {
  const { searchParams } = new URL(url);
  return {
    title: searchParams.get("title") ?? "",
    state: searchParams.get(STATE_FIELD) ?? "",
  };
}

/**
 * Returns what is wrong with a report's link: a title other than the
 * game's name in brackets, or a state that no tag unpacks.
 */
export async function linkProblems(
  url: string,
  name: string,
  codec: StateCodec,
): Promise<string[]> {
  const { title, state } = issueFields(url);
  const problems: string[] = [];
  if (title !== `[${name}] `) {
    problems.push(`The issue's title is "${title}", not "[${name}] ".`);
  }
  const tag = codec.packedTag(state);
  if (tag === undefined) {
    problems.push("Open GitHub's link carries no game state.");
    return problems;
  }
  try {
    await codec.unpackState(tag, state);
  } catch (error) {
    problems.push(
      `The link's state doesn't unpack: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return problems;
}

/**
 * Returns the line that says how long a page's reports took to open, from
 * the press, and how large the largest picture was, each over the budget
 * marked so.
 */
export function measuredLine(
  viewport: Viewport,
  reports: readonly ReportRead[],
): string {
  const times = reports.map(({ ms }) => String(Math.round(ms)));
  const slow = reports.some(({ ms }) => ms > BUDGET_MS)
    ? ", over the second"
    : "";
  const [largest] = reports
    .flatMap(({ picture }) => (picture ? [picture] : []))
    .sort((a, b) => b.bytes - a.bytes);
  const size = largest
    ? `, PNG ${String(Math.round(largest.bytes / 1000))} KB at ${String(largest.width)} × ${String(largest.height)}${largest.bytes > BUDGET_BYTES ? ", over 300 KB" : ""}`
    : "";
  return `${String(viewport.deviceScaleFactor)}×: report in ${times.join(" · ")} ms${slow}${size}`;
}

/** Returns what is wrong with a report a page opened at a viewport. */
export function reportProblems(
  viewport: Viewport,
  report: OpenedReport,
): string[] {
  if ("problem" in report) return [report.problem];
  const { picture } = report;
  if (!picture) return ["The report opened with no picture."];
  const problems: string[] = [];
  if (picture.width !== viewport.width || picture.height !== viewport.height) {
    problems.push(
      `The picture is ${String(picture.width)} × ${String(picture.height)}, not the window's ${String(viewport.width)} × ${String(viewport.height)}.`,
    );
  }
  if (picture.colors < FEWEST_COLORS) problems.push("The picture is blank.");
  picture.boards.forEach((colors, index) => {
    if (colors < FEWEST_COLORS) {
      problems.push(`Canvas ${String(index + 1)} is blank in the picture.`);
    }
  });
  return problems;
}

/** Waits for a game's page to show, resolving to a problem or `""`. */
function showGame(page: Page): Promise<string> {
  return page.evaluateWith(
    CHECK_REPORT_PAGE_HELPERS,
    waitForGame,
    PHASER_CANVAS_READY,
    PHASER_CANVAS_SETTLED,
    WAIT_MS,
  );
}

/** Opens a game at `viewport`, opens {@link REPORTS} reports, and returns results + page logs. */
function openReports(
  devtools: DevToolsConnection,
  url: string,
  viewport: Viewport,
): Promise<{ readonly reports: OpenedReport[]; readonly noted: string[] }> {
  return withPage(devtools, viewport, async (page) => {
    const noted = await watchPage(page, {
      origin: new URL(url).origin,
      format: REPORT_PAGE_FORMAT,
    });
    await page.navigate(url);
    const problem = await showGame(page);
    if (problem) return { reports: [{ problem }], noted };
    const reports: OpenedReport[] = [];
    for (let report = 0; report < REPORTS; report++) {
      const opened = await page.evaluateWith(
        CHECK_REPORT_PAGE_HELPERS,
        openReport,
        WAIT_MS,
      );
      reports.push(opened);
      if ("problem" in opened) break;
    }
    return { reports, noted };
  });
}

/** Opens a game at `?debug`, loads `state` via the settings loader, and returns results + page logs. */
function loadReported(
  devtools: DevToolsConnection,
  url: string,
  state: string,
): Promise<{ readonly loading: Loading; readonly noted: string[] }> {
  const [viewport] = REPORT_VIEWPORTS;
  return withPage(devtools, viewport, async (page) => {
    const noted = await watchPage(page, {
      origin: new URL(url).origin,
      format: REPORT_PAGE_FORMAT,
    });
    await page.navigate(new URL("?debug", url).href);
    const problem = await showGame(page);
    if (problem) {
      return { loading: { problem: `At ?debug: ${problem}` }, noted };
    }
    const loading = await page.evaluateWith(
      CHECK_REPORT_PAGE_HELPERS,
      loadState,
      state,
      WAIT_MS,
    );
    return { loading, noted };
  });
}

/**
 * Checks one game's report on its build, served at `url`: at each viewport,
 * the reports it opens and their pictures; then the first report's link,
 * its title against the game's name, and the loader taking its state back.
 */
export async function checkGame(
  devtools: DevToolsConnection,
  url: string,
  name: string,
  codec: StateCodec,
): Promise<GameCheck> {
  const problems: string[] = [];
  const measured: string[] = [];
  let link: string | undefined;
  for (const viewport of REPORT_VIEWPORTS) {
    const { reports, noted } = await openReports(devtools, url, viewport);
    const at = `At ${String(viewport.deviceScaleFactor)}×: `;
    for (const report of reports) {
      problems.push(...reportProblems(viewport, report).map((p) => at + p));
    }
    problems.push(...noted.map((p) => at + p));
    const read: ReportRead[] = [];
    for (const report of reports) {
      if (!("problem" in report)) read.push(report);
    }
    if (read.length === reports.length) {
      measured.push(measuredLine(viewport, read));
    }
    link ??= read[0]?.url;
  }
  if (link === undefined) return { problems: [...new Set(problems)], measured };
  problems.push(...(await linkProblems(link, name, codec)));
  const { state } = issueFields(link);
  const { loading, noted } = await loadReported(devtools, url, state);
  if (loading.problem !== undefined) problems.push(loading.problem);
  problems.push(...noted.map((p) => `At ?debug: ${p}`));
  measured.push(
    `link: state of ${String(state.length)} characters, ${loading.problem === undefined ? "loaded back" : "not loaded"} at ?debug${loading.asked ? `, asking "${loading.asked}" first` : ""}`,
  );
  return { problems: [...new Set(problems)], measured };
}

/** Returns a game's name as its build's `dist/game.json` gives it. */
async function builtName(root: string): Promise<string> {
  const manifest = JSON.parse(
    await readFile(join(root, "dist/game.json"), "utf8"),
  ) as { readonly name?: unknown };
  if (typeof manifest.name !== "string") {
    throw new Error("The build's game.json names no game.");
  }
  return manifest.name;
}

/**
 * Builds a game as its `yarn build` does, with its own Vite, resolving once
 * it finishes or rejecting with what the build printed.
 */
export async function buildWithVite(root: string): Promise<void> {
  const vite = join(
    dirname(
      createRequire(join(root, "package.json")).resolve("vite/package.json"),
    ),
    "bin/vite.js",
  );
  await new Promise<void>((done, fail) => {
    const child = spawn(process.execPath, [vite, "build"], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const printed: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => printed.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => printed.push(chunk));
    child.on("error", fail);
    child.on("close", (code) => {
      if (code === 0) done();
      else {
        fail(
          new Error(`The build failed:\n${Buffer.concat(printed).toString()}`),
        );
      }
    });
  });
}

/**
 * Runs the bug-report check from its command line, returning 0 where every
 * game's report holds, 1 where one fails or no game is found, or 2 for an
 * unreadable command line.
 */
export async function runReportCheck({
  gamesFolder,
  codec,
  args = process.argv.slice(2),
  print = CONSOLE.print,
  printError = CONSOLE.printError,
  runChrome = withChrome,
  buildGame = buildWithVite,
  serveGame = (root, port) => servePreview(root, { port }),
  checkServed = checkGame,
}: ReportCheckOptions): Promise<number> {
  const printer: Printer = { print, printError };
  const read = readArgs(args, {
    options: {
      built: { type: "boolean" },
      port: { type: "string" },
      chrome: { type: "string" },
    },
    allowPositionals: true,
    usage: USAGE,
  });
  if (isStop(read)) return stopWith(read, printer);
  const port =
    readCount("port", read.values.port, USAGE) ?? DEFAULT_REPORT_PORT;
  if (isStop(port)) return stopWith(port, printer);
  if (port > 65_535) {
    return stopWith(
      misread(`--port takes a port, not "${String(port)}".`, USAGE),
      printer,
    );
  }
  const folders = (await readdir(gamesFolder, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  const games =
    read.positionals.length > 0
      ? [...read.positionals]
      : await gamesTakingReports(gamesFolder);
  const unknown = games.filter((game) => !folders.includes(game));
  if (unknown.length > 0) {
    return stopWith(
      misread(`There is no game ${unknown.join(" or ")} under games/.`, USAGE),
      printer,
    );
  }
  if (games.length === 0) {
    printError("Found no game that provides BUG_REPORT_SOURCE.");
    return 1;
  }
  const failed = await runChrome(
    { chrome: read.values.chrome, name: "check-report" },
    async (devtools) => {
      let hadFailure = false;
      for (const game of games) {
        const root = join(gamesFolder, game);
        let found: GameCheck;
        try {
          if (!read.values.built) await buildGame(root);
          const name = await builtName(root);
          const server = await serveGame(root, port);
          try {
            found = await checkServed(devtools, server.url, name, codec);
          } finally {
            await server.close();
          }
        } catch (error) {
          found = {
            problems: [error instanceof Error ? error.message : String(error)],
            measured: [],
          };
        }
        for (const problem of found.problems) printError(`${game}: ${problem}`);
        print(
          `${game}: ${found.problems.length === 0 ? "the report holds" : "the report fails"}.`,
        );
        for (const line of found.measured) print(`  ${line}`);
        hadFailure ||= found.problems.length > 0;
      }
      return hadFailure;
    },
  );
  return failed ? 1 : 0;
}
