// The images the site shows of a game built here, which the game's
// screenshot script writes into its build's docs/screenshots/<id>/, where the
// site's catalog looks for them (screenshotUrl() in the site's model), and
// what runs every game's screenshot script: its command line, the server it
// captures from, the Chrome it captures in, and the page it sets up there. A
// retake writes an image only where it visibly changed, so a retake of an
// unchanged page adds nothing to the repository's history.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import sharp from "sharp";
import type { Region, ResizeOptions } from "sharp";
import { THEME_STORAGE_KEY } from "@fz/style/themes";
import {
  PHASER_CANVAS_FAILED,
  PHASER_CANVAS_SETTLED,
  type PhaserBoard,
  describePhaserPage,
  readRect,
} from "./board_page.ts";
import {
  type DevToolsConnection,
  type Page,
  type Viewport,
  withChrome,
} from "./chrome.ts";
import { patienceFor, settle } from "./layout_page.ts";
import { type PageSetup, preparePage } from "./screenshot_page.ts";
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

export type { Region } from "sharp";
export { PHASER_CANVAS_READY } from "./board_page.ts";
export type { PageSetup } from "./screenshot_page.ts";

/** An image to write: its file's name and its size in pixels. */
export interface Image {
  readonly file: string;
  readonly width: number;
  readonly height: number;
}

/**
 * The images the site shows, each at least twice the CSS size it is shown
 * at, so that it stays sharp on a high density display: the thumbnail in a
 * row of the game browser at up to about 288 CSS px wide, the preview beside
 * it and in link previews at up to 1200.
 */
export const SITE_IMAGES = {
  thumb: { file: "thumb.webp", width: 576, height: 324 },
  preview: { file: "preview.webp", width: 2560, height: 1440 },
} as const satisfies Record<string, Image>;

/** The WebP quality the site's images are written at. */
export const SITE_IMAGE_QUALITY = 80;

/**
 * The most any channel of any pixel may move, of 255, for a capture's image
 * to count as unchanged and the committed one kept.
 */
export const UNCHANGED_LEVELS = 48;

/** What writing an image did: wrote it, or kept the committed one. */
export type WrittenImage =
  | {
      /** The committed file was kept, as nothing in it moved far enough. */
      readonly kept: true;
      /** The size in bytes of the file on disk. */
      readonly bytes: number;
      /** The largest change in any channel against the committed image, of 255. */
      readonly moved: number;
    }
  | {
      readonly kept: false;
      /** The size in bytes of the file written. */
      readonly bytes: number;
      /**
       * The change that ruled the committed image out, of 255, or undefined
       * where nothing was compared: `force` was set, or no committed image
       * of the same size decoded. The comparison stops at the first change
       * past {@link UNCHANGED_LEVELS}, so the largest may be more.
       */
      readonly moved: number | undefined;
    };

/** Returns the line a capture prints for an image it wrote or kept. */
export function describeImage(file: string, written: WrittenImage): string {
  return written.kept
    ? `${file}: kept, moved at most ${String(written.moved)} of 255`
    : `${file}: ${String(Math.round(written.bytes / 1024))} KB`;
}

/**
 * The page a game's capture script takes the site's screenshots at: 1280 ×
 * 720 CSS px, at twice the pixels, so the preview's capture is its 2560 ×
 * 1440. The Solitaire Collection shoots its games at its own size.
 */
export const SCREENSHOT_VIEWPORT: Viewport = {
  width: 1280,
  height: 720,
  deviceScaleFactor: 2,
};

/** The page a thumbnail keeps around the box it shows, in CSS px, unless told otherwise. */
const THUMB_MARGIN = 24;

/**
 * Returns the folder a game's images for the site are written to: under its
 * workspace's `public/`, which its build copies, at `docs/screenshots/<id>/`,
 * where the site's catalog looks for them.
 *
 * @param root The game's workspace folder.
 * @param id The game's id in the site's catalog, such as "snake", or "" for
 *   the folder that holds every game's.
 */
export function siteImagesFolder(root: string, id: string): string {
  return join(root, "public/docs/screenshots", id);
}

/** Says how an image is made from a capture. */
export interface ImageOptions {
  /** The part of the capture to keep; all of it unless given. */
  readonly region?: Region | undefined;
  /** How the capture is fitted to the image's size: sharp's `cover` unless given. */
  readonly resize?: ResizeOptions | undefined;
  /** The WebP quality, from 1 to 100: {@link SITE_IMAGE_QUALITY} unless given. */
  readonly quality?: number;
  /** Writes the image even where the committed one would be kept. */
  readonly force?: boolean | undefined;
}

/** Says how the site's two images are made from a capture. */
export interface SiteImageOptions {
  /** The part of the capture the thumbnail keeps, such as the board alone. */
  readonly thumbRegion?: Region | undefined;
  /** How the capture is fitted to each image's size. */
  readonly resize?: ResizeOptions;
  /** Writes both images even where the committed ones would be kept. */
  readonly force?: boolean | undefined;
}

/**
 * Writes a capture to a WebP image of the given size, unless the committed
 * image looks the same, and says which it did.
 *
 * The committed image is kept where it is the same size and no channel of
 * any pixel moved by more than {@link UNCHANGED_LEVELS}, so a retake of an
 * unchanged page leaves the file as it was. It is a tolerance and not a
 * comparison of bytes because two captures of an unchanged page differ by a
 * few pixels in the game bar, and WebP spreads that into changes of up to 40
 * levels.
 */
export async function writeImage(
  capture: string | Buffer,
  target: string,
  image: Image,
  {
    region,
    resize,
    quality = SITE_IMAGE_QUALITY,
    force = false,
  }: ImageOptions = {},
): Promise<WrittenImage> {
  const source = sharp(capture);
  const encoded = await (region ? source.extract(region) : source)
    .resize(image.width, image.height, resize)
    // Smart subsampling keeps a small, saturated detail, such as a red suit
    // or a number's ink, from bleeding into what surrounds it.
    .webp({ quality, smartSubsample: true })
    .toBuffer();
  const committed = force ? undefined : await readCommitted(target);
  // Decoded from what was encoded, not from the capture, so the same capture
  // written twice compares as unchanged.
  const moved = committed
    ? changeFrom(committed.pixels, await decoded(encoded))
    : undefined;
  if (committed && moved !== undefined && moved <= UNCHANGED_LEVELS) {
    return { kept: true, bytes: committed.bytes, moved };
  }
  await writeFile(target, encoded);
  return { kept: false, bytes: encoded.length, moved };
}

/** An image's pixels, decoded to a channel a byte, without alpha. */
interface Pixels {
  readonly data: Buffer;
  readonly width: number;
  readonly height: number;
  readonly channels: number;
}

/** Returns an image's pixels, decoded. */
async function decoded(image: Buffer): Promise<Pixels> {
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, ...info };
}

/**
 * Returns the committed image at a path, its size in bytes and its pixels,
 * or undefined where there is none to compare: no file, or one that doesn't
 * decode.
 *
 * It reads the file before sharp sees it, since sharp keeps a file it opened
 * by path locked on Windows, and it could not then be written.
 */
async function readCommitted(
  target: string,
): Promise<{ bytes: number; pixels: Pixels } | undefined> {
  try {
    const file = await readFile(target);
    return { bytes: file.length, pixels: await decoded(file) };
  } catch {
    return undefined;
  }
}

/**
 * Returns the largest change in any channel between two images, of 255, or
 * undefined for images of different sizes.
 *
 * It stops once the change passes {@link UNCHANGED_LEVELS}, so a larger one is
 * only a lower bound.
 */
function changeFrom(before: Pixels, after: Pixels): number | undefined {
  if (
    before.width !== after.width ||
    before.height !== after.height ||
    before.channels !== after.channels
  ) {
    return undefined;
  }
  return largestChange(before.data, after.data);
}

/** Returns the largest difference between two buffers' bytes, or the first past {@link UNCHANGED_LEVELS}. */
function largestChange(a: Buffer, b: Buffer): number {
  let largest = 0;
  for (let i = 0; i < a.length && largest <= UNCHANGED_LEVELS; i++) {
    largest = Math.max(largest, Math.abs(a.readUInt8(i) - b.readUInt8(i)));
  }
  return largest;
}

/**
 * Writes the site's thumbnail and preview of a game into a folder, each
 * unless the committed one looks the same, and returns what it did with
 * each, by the file's name.
 */
export async function writeSiteImages(
  capture: string | Buffer,
  folder: string,
  { thumbRegion, resize, force }: SiteImageOptions = {},
): Promise<Map<string, WrittenImage>> {
  await mkdir(folder, { recursive: true });
  const written = new Map<string, WrittenImage>();
  for (const [kind, image] of Object.entries(SITE_IMAGES)) {
    const region = kind === "thumb" ? thumbRegion : undefined;
    const target = join(folder, image.file);
    written.set(
      image.file,
      await writeImage(capture, target, image, { region, resize, force }),
    );
  }
  return written;
}

/**
 * Returns the part of a capture a thumbnail keeps of a box on its page: the
 * box with a margin around it, grown to the thumbnail's shape and kept on
 * the page, in the capture's pixels.
 *
 * It is rounded to whole pixels before it is kept on the page, so a pixel
 * rounded up can't carry it past the capture's edge.
 *
 * @param box The box, in CSS pixels.
 * @param viewport The page the capture was taken of.
 * @param margin The page kept around the box, in CSS pixels: 24 unless given.
 */
export function thumbRegionAround(
  box: Region,
  viewport: Viewport,
  margin = THUMB_MARGIN,
): Region {
  const { width: thumbWidth, height: thumbHeight } = SITE_IMAGES.thumb;
  const scale = viewport.deviceScaleFactor;
  // A capture is as many whole pixels as fit, so a region kept inside this
  // stays inside it.
  const pageWidth = Math.floor(viewport.width * scale);
  const pageHeight = Math.floor(viewport.height * scale);
  const width = Math.round(
    Math.min(
      Math.max(
        box.width + 2 * margin,
        ((box.height + 2 * margin) * thumbWidth) / thumbHeight,
      ) * scale,
      pageWidth,
    ),
  );
  const height = Math.round(
    Math.min((width * thumbHeight) / thumbWidth, pageHeight),
  );
  const centerX = (box.left + box.width / 2) * scale;
  const centerY = (box.top + box.height / 2) * scale;
  return {
    left: Math.min(
      Math.max(0, Math.round(centerX - width / 2)),
      pageWidth - width,
    ),
    top: Math.min(
      Math.max(0, Math.round(centerY - height / 2)),
      pageHeight - height,
    ),
    width,
    height,
  };
}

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
