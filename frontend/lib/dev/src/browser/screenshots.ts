// What runs every game's screenshot script: its command line, the server it
// captures from, the Chrome it captures in, and the page it sets up there.
// Site image encoding and change detection live in `./site_images.ts`.

import { basename } from "node:path";
import { THEME_STORAGE_KEY } from "@fz/style/themes";
import {
  PHASER_CANVAS_FAILED,
  PHASER_CANVAS_SETTLED,
  type PhaserBoard,
  describePhaserPage,
  readRect,
} from "./board_page.ts";
import { withChrome } from "./chrome.ts";
import type { DevToolsConnection } from "./devtools.ts";
import { patienceFor, settle } from "./layout_page.ts";
import type { Page } from "./page.ts";
import { type PageSetup, preparePage } from "./screenshot_page.ts";
import { type Region, describeImage, writeSiteImages } from "./site_images.ts";
import {
  CONSOLE,
  type Printer,
  type ScriptIo,
  type Stop,
  isStop,
  misread,
  readArgs,
  stopWith,
  wrapped,
} from "../cli/script.ts";

export { PHASER_CANVAS_READY } from "./board_page.ts";
export {
  type PhaserKeyPress,
  STEADY_FRAME_MS,
  type SteadyClock,
  clickResumeButton,
  dispatchPhaserKey,
  holdSteadyFrames,
  pressPhaserKey,
  steadyFrames,
} from "./page_helpers.ts";
export type { PageSetup } from "./screenshot_page.ts";
export {
  type Image,
  type ImageOptions,
  type Region,
  SCREENSHOT_VIEWPORT,
  SITE_IMAGES,
  SITE_IMAGE_QUALITY,
  type SiteImageOptions,
  UNCHANGED_LEVELS,
  type WrittenImage,
  describeImage,
  siteImagesFolder,
  thumbRegionAround,
  writeImage,
  writeSiteImages,
} from "./site_images.ts";

/** Sets a page up before its own scripts run, on every load, as a player might have left it. */
export async function setUpPage(page: Page, setup: PageSetup): Promise<void> {
  await page.beforeLoad(preparePage, setup, THEME_STORAGE_KEY);
}

/**
 * The least time a game has to draw before a screenshot gives up on it,
 * beside as many frames as it holds at 60 a second, up to three times as
 * long.
 */
const DRAW_TIMEOUT_MS = 20_000;

/**
 * Waits for a page to match a selector, as a game's page does once it has
 * drawn, its fonts loaded and drawn twice more, as the layout check waits,
 * and returns whether it did in time; false at once where its board fails
 * to draw, unless the selector matches that too. It throws for anything
 * else that goes wrong in the page.
 */
export async function settled(
  page: Page,
  selector: string,
  timeoutMs = DRAW_TIMEOUT_MS,
): Promise<boolean> {
  const patience = patienceFor(timeoutMs);
  const { outcome } = await page.evaluateFor(
    patience.capMs,
    settle,
    selector,
    PHASER_CANVAS_FAILED,
    patience,
  );
  return outcome === "ready";
}

/**
 * Waits for the page of a game drawn with Phaser to draw the run it took up,
 * and returns where its board lies, or why it can't be shot: the board
 * didn't draw, the run isn't paused as one taken up is, the score isn't the
 * run's, or the board doesn't say where it lies.
 *
 * @param board The board, as the layout check describes it; the problems
 *   call it by its name, such as "field".
 * @param score The run's score, as the game bar reads it.
 */
export async function takenUpBoard(
  page: Page,
  board: Pick<PhaserBoard, "name" | "element" | "drawnAt">,
  score: string,
): Promise<Region | Missed> {
  await settled(page, PHASER_CANVAS_SETTLED);
  const shown = await page.evaluateWith([readRect], describePhaserPage, board);
  if (shown.state !== "ready") {
    return { problem: `the ${board.name} did not draw` };
  }
  if (shown.outcome !== "paused") {
    return { problem: "the run was not taken up" };
  }
  if (shown.score !== score) {
    return { problem: `the score reads ${shown.score}` };
  }
  return shown.board ?? { problem: `the ${board.name} is missing` };
}

/**
 * A screenshot of a game for the site: the capture, the part of it the
 * thumbnail keeps, and what it shows, in words.
 */
export interface Shot {
  readonly png: Buffer;
  /** The part of the capture the thumbnail keeps; all of it unless given. */
  readonly thumbRegion?: Region;
  /** What the script says it captured, such as "Took up the run, paused with a score of 12." */
  readonly says: string;
}

/** Says why a screenshot couldn't be taken, such as "the board did not draw". */
export interface Missed {
  readonly problem: string;
}

/** Says how a shot's images are written. */
export interface KeepShotOptions {
  /** Writes every image, even one that looks unchanged. */
  readonly force?: boolean;
  /** Writes the images, `writeSiteImages()` by default. */
  readonly write?: typeof writeSiteImages;
}

/**
 * Writes the site's images of a shot into a folder, printing what it shows
 * and each image's size, or that it was kept, or prints why it was missed,
 * and returns the code to exit with.
 */
export async function keepShot(
  shot: Shot | Missed,
  folder: string,
  { print, printError }: Printer,
  { force, write = writeSiteImages }: KeepShotOptions = {},
): Promise<number> {
  if ("problem" in shot) {
    printError(`Not captured: ${shot.problem}.`);
    return 1;
  }
  print(shot.says);
  const written = await write(shot.png, folder, {
    thumbRegion: shot.thumbRegion,
    force,
  });
  for (const [file, image] of written) {
    print(describeImage(file, image));
  }
  return 0;
}

/** Says what a screenshot script's command line asks it to capture. */
export interface ScreenshotRequest {
  /** Where the game is served: an http or https address. */
  readonly url: string;
  /** The words after the options, which only a script that takes them is given. */
  readonly names: readonly string[];
  /** Whether `--force` was given: write every image. */
  readonly force: boolean;
}

/** Says what a game's `tools/capture-screenshots.mjs` captures. */
export interface ScreenshotScript {
  /** The game's name, as the usage says it, such as "Snake". */
  readonly game: string;
  /** The game's workspace folder, which Chrome's throwaway profile is named for. */
  readonly root: string;
  /** The port of the game's own dev server, which `--url` defaults to. */
  readonly port: number;
  /**
   * What the usage says the script captures: the screenshots the site shows
   * of the game unless given.
   */
  readonly about?: string;
  /**
   * What the usage calls each name the command line may give after its
   * options, such as "game id", for a script that captures several games;
   * a script without it takes none.
   */
  readonly nameLabel?: string;
  /**
   * Captures what the command line asks for, from the game served at its
   * address, in a headless Chrome, prints what it captured, and returns the
   * code to exit with.
   */
  readonly capture: (
    devtools: DevToolsConnection,
    request: ScreenshotRequest,
    printer: Printer,
  ) => Promise<number>;
}

/** Says what a screenshot script runs on, where a spec stands in for it. */
export interface ScreenshotScriptOptions extends Partial<Printer> {
  /** The command line's arguments, the process's by default. */
  readonly args?: readonly string[];
  /** Starts the headless Chrome, `withChrome()` by default. */
  readonly runChrome?: typeof withChrome;
  /**
   * Returns whether a server answers at an address: by default, whether
   * anything does, on the network, within five seconds.
   */
  readonly answers?: ((url: string) => Promise<boolean>) | undefined;
}

/**
 * Says where a game's screenshot script prints, what it loads from the
 * game, and how it asks whether the server answers, each the script's own
 * unless a spec hands it another.
 */
export interface ScreenshotScriptIo<Api> extends ScriptIo<Api> {
  /** Returns whether a server answers at an address, as `runScreenshotScript()` asks. */
  readonly answers?: NonNullable<ScreenshotScriptOptions["answers"]>;
}

/**
 * Runs a game's screenshot script from its command line, and returns the
 * exit code: it checks a server answers at `--url`, then starts a headless
 * Chrome and hands it to the script's capture, which says what it captured
 * and returns the code. It returns 1, before Chrome starts, where nothing
 * answers, and 2 for a command line it can't read or a `--url` that is no
 * http or https address. It throws where it can't capture at all, such as
 * for no Chrome to run, or a function the capture runs in the page that
 * throws.
 */
export async function runScreenshotScript(
  script: ScreenshotScript,
  {
    args = process.argv.slice(2),
    runChrome = withChrome,
    answers = answersInTime,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  }: ScreenshotScriptOptions = {},
): Promise<number> {
  const printer = { print, printError };
  const request = readRequest(args, script);
  if (isStop(request)) return stopWith(request, printer);
  if (!(await answers(request.url))) {
    printError(
      `Nothing answers at ${request.url}; start the game with yarn dev.`,
    );
    return 1;
  }
  const { chrome, ...asked } = request;
  return runChrome({ chrome, name: basename(script.root) }, (devtools) =>
    script.capture(devtools, asked, printer),
  );
}

/**
 * Returns what a screenshot script's command line asks for, and the Chrome
 * it names, or, for `--help`, or one the script can't read or whose `--url`
 * is no http or https address, what to print and the code to exit with.
 */
function readRequest(
  args: readonly string[],
  script: ScreenshotScript,
): (ScreenshotRequest & { readonly chrome: string | undefined }) | Stop {
  const usage = usageOf(script);
  const read = readArgs(args, {
    options: {
      url: {
        type: "string",
        default: `http://localhost:${String(script.port)}/`,
      },
      chrome: { type: "string" },
      force: { type: "boolean", default: false },
    },
    allowPositionals: script.nameLabel !== undefined,
    usage,
  });
  if (isStop(read)) return read;
  const { url, chrome, force } = read.values;
  const protocol = URL.parse(url)?.protocol;
  if (protocol !== "http:" && protocol !== "https:") {
    return misread(
      `--url takes an http or https address, not "${url}".`,
      usage,
    );
  }
  return { url, chrome, force, names: read.positionals };
}

/** Returns what a screenshot script's `--help` prints. */
function usageOf(script: ScreenshotScript): string {
  const names =
    script.nameLabel === undefined ? "" : ` [${script.nameLabel} ...]`;
  const about =
    script.about ??
    `Captures the screenshots the site shows of ${script.game} from a running server.`;
  return `Usage: yarn capture:screenshots [options]${names}

${wrapped(about)}

  --url <url>      The server (default: http://localhost:${String(script.port)}/)
  --chrome <path>  The Chrome to run (default: $CHROME_PATH, or the usual
                   install location)
  --force          Write every image, even one that looks unchanged
  -h, --help       Show this message`;
}

/** How long a server has to answer before a screenshot script gives up on it. */
const ANSWER_TIMEOUT_MS = 5_000;

/** Returns whether anything answers at an address, on the network, in time. */
async function answersInTime(url: string): Promise<boolean> {
  return fetch(url, { signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS) }).then(
    async (response) => {
      await response.body?.cancel();
      return true;
    },
    () => false,
  );
}
