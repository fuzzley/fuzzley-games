#!/usr/bin/env node
/**
 * Holds the game's drawings to the design's own: each drawing the port makes,
 * written as SVG by `svgOf()`, beside the design's file that draws it in
 * `docs/archive/fuzz-dress-up/art/svg/`, both drawn in headless Chrome at 256
 * px on the design's dark stage, and the share of the pixels either inks that
 * lie more than 24 levels apart in any channel.
 *
 *   yarn art:parity [--out <folder>] [<drawing> ...]
 *
 * It loads `ART_PARITY_API` (`src/testing/art_parity_api.ts`) through Vite,
 * waits its turn in the queue `yarn verify:changed` keeps, since it starts
 * Chrome, and prints a Markdown table, a row a drawing, each named by the
 * design's file. It writes a contact sheet, each drawing the port's, the
 * design's and where the two part, to `art-parity.png` in the folder
 * given, or in the system's temp folder, never in the repository.
 *
 * It exits with 1 where a drawing's share is over `BOUND`, and with 2,
 * saying why, for a command line it can't read, comparing nothing.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";
import { withChrome, withPage } from "@fz/dev/chrome";
import { waitForTurn, waitedWords, waitingWords } from "@fz/dev/queue";
import {
  CONSOLE,
  importThroughVite,
  isStop,
  misread,
  readArgs,
  stopWith,
} from "@fz/dev/script";
import { DESIGN_SVG_FOLDER } from "./design_folder.mjs";

/** @import { Printer, Stop } from "@fz/dev/script" */

/**
 * A drawing the port makes, by the name of the design's file that draws
 * it, less its `.svg`, written as SVG by `svgOf()`.
 *
 * @typedef {object} PortDrawing
 * @property {string} name
 * @property {string} svg
 */

/**
 * What the script holds to the design's drawings, `ART_PARITY_API`.
 *
 * `tools/art-parity.spec.ts` holds the game's `ART_PARITY_API` to it.
 *
 * @typedef {object} ArtParityApi
 * @property {string} background What the drawings are drawn on, the design's stage, in CSS hex.
 * @property {readonly PortDrawing[]} drawings Every drawing the port makes that the design draws in a file, in the order the table shows them.
 */

/**
 * A drawing the port makes beside the design's file that draws it, each
 * an SVG document.
 *
 * @typedef {object} Pair
 * @property {string} name
 * @property {string} port
 * @property {string} design
 */

/**
 * What a pair's pictures show of each other: how many pixels either inks,
 * how many lie apart, and the most any one channel lies apart, in levels.
 *
 * @typedef {object} Apart
 * @property {number} inked
 * @property {number} apart
 * @property {number} most
 */

/**
 * A pair measured: its drawing's name, its two SVG documents, and what its
 * pictures show of each other.
 *
 * @typedef {Pair & Apart} Row
 */

/**
 * What Chrome measured of the pairs, each pair's in turn, and the contact
 * sheet it laid out, as a PNG.
 *
 * @typedef {object} Measured
 * @property {readonly Apart[]} rows
 * @property {Buffer} sheet
 */

/**
 * How the contact sheet is laid out: so many pairs a row, the gap between
 * pictures and the height of the line under each pair, in pixels.
 *
 * @typedef {object} SheetLayout
 * @property {number} columns
 * @property {number} gap
 * @property {number} label
 */

/**
 * What the page hands back: each pair's measure, and the contact sheet as
 * a PNG's `data:` URL.
 *
 * @typedef {object} PageMeasure
 * @property {Apart[]} rows
 * @property {string} png
 */

/**
 * Says what the script loads, how it reads the design's files, measures
 * the pairs, waits its turn, writes the sheet and prints, each its own
 * unless a spec hands it another.
 *
 * @typedef {object} ArtParityIo
 * @property {() => Promise<ArtParityApi>} [load]
 * @property {(name: string) => Promise<string>} [readDesign] Reads the design's SVG file of a name.
 * @property {(pairs: ReadonlyArray<Pair>, background: string) => Promise<Measured>} [measure]
 * @property {(root: string, onWait: (ahead: number) => void) => Promise<() => void>} [queue]
 * @property {(folder: string, sheet: Buffer) => Promise<string>} [writeSheet] Writes the sheet into a folder and returns its path.
 * @property {() => number} [now] Reads a clock in milliseconds.
 * @property {(line: string) => void} [print]
 * @property {(line: string) => void} [printError]
 */

const ROOT = join(import.meta.dirname, "..");

/** The repository, which the contact sheet is never written into. */
const REPOSITORY = join(ROOT, "../../..");

/** How wide and tall each drawing is drawn, in pixels. */
export const SIZE = 256;

/** How far apart two pixels' channels may lie, in levels of 255, for the two to count as alike. */
export const APART_LEVELS = 24;

/** The share of a drawing's inked pixels that may lie apart from the design's. */
export const BOUND = 0.02;

/** How the contact sheet is laid out. */
const SHEET = { columns: 3, gap: 16, label: 24 };

/** The sheet's file's name, in the folder it is written to. */
const SHEET_FILE = "art-parity.png";

/** The page the drawings are drawn in. */
const VIEWPORT = { width: 1200, height: 900, deviceScaleFactor: 1 };

const USAGE = `Usage: yarn art:parity [options] [<drawing> ...]

Draws each drawing the port makes beside the design's file in
docs/archive/fuzz-dress-up/art/svg/, both at ${String(SIZE)} px in headless Chrome, and
prints the share of their pixels more than ${String(APART_LEVELS)} levels apart. Names a
drawing by the design's file, less its .svg, as cut-round; every one
unless given.

  --out <folder>  Where the contact sheet goes, outside the repository
                  (default: the system's temp folder)
  -h, --help      Show this message`;

/**
 * Returns what the script holds to the design's drawings, `ART_PARITY_API`,
 * loaded through Vite, or throws where the module exports none.
 *
 * @returns {Promise<ArtParityApi>}
 */
export async function loadArtParityApi() {
  const module = await importThroughVite(
    join(ROOT, "src/testing/art_parity_api.ts"),
    ROOT,
  );
  const api = module["ART_PARITY_API"];
  if (api === undefined) {
    throw new Error("src/testing/art_parity_api.ts exports no ART_PARITY_API.");
  }
  return /** @type {ArtParityApi} */ (api);
}

/**
 * Returns the design's SVG file of a name, less its `.svg`.
 *
 * @param {string} name
 * @returns {Promise<string>}
 */
function readDesignSvg(name) {
  return readFile(join(DESIGN_SVG_FOLDER, `${name}.svg`), "utf8");
}

/**
 * Returns the folder the sheet is written to: the one given, or else one of
 * the system's temp folder's named for the repository's folder, so a run in
 * another worktree, which may follow it in the queue, writes its sheet
 * apart; or, for one inside the repository, the stop that says so.
 *
 * @param {string | undefined} given
 * @returns {string | Stop}
 */
export function sheetFolder(given) {
  const folder = resolve(
    given ?? join(tmpdir(), `house-of-loom-art-parity-${basename(REPOSITORY)}`),
  );
  const within = relative(REPOSITORY, folder);
  const outside =
    within === ".." || within.startsWith(`..${sep}`) || isAbsolute(within);
  if (!outside) {
    return misread(
      `--out takes a folder outside the repository, not "${given ?? folder}".`,
      USAGE,
    );
  }
  return folder;
}

/**
 * Returns the drawings a command line names, or every one where it names
 * none, in the API's order; or, for a name the API has no drawing of, the
 * stop that says so.
 *
 * @param {readonly PortDrawing[]} drawings
 * @param {readonly string[]} names
 * @returns {ReadonlyArray<PortDrawing> | Stop}
 */
export function drawingsNamed(drawings, names) {
  const known = new Set(drawings.map(({ name }) => name));
  const unknown = names.find((name) => !known.has(name));
  if (unknown !== undefined) {
    return misread(`The port makes no drawing called "${unknown}".`, USAGE);
  }
  return names.length === 0
    ? drawings
    : drawings.filter(({ name }) => names.includes(name));
}

/**
 * Counts what two pictures of one size, each drawn on a background, show
 * of each other: the pixels either inks, those any channel of which lies
 * more than so many levels from the other's, and the most one lies apart;
 * and marks, where it is given an image's pixels, each pixel white where
 * the two are alike, red where they lie apart, and pink between.
 *
 * It is sent to the page as a helper, so it uses nothing from its module.
 *
 * @param {ArrayLike<number>} one Its pixels, 4 channels each, red first.
 * @param {ArrayLike<number>} other
 * @param {readonly number[]} background Its red, green and blue.
 * @param {number} levels
 * @param {Uint8ClampedArray | null} marks
 * @returns {Apart}
 */
export function apartIn(one, other, background, levels, marks) {
  let inked = 0;
  let apart = 0;
  let most = 0;
  for (let at = 0; at < one.length; at += 4) {
    let far = 0;
    let inks = false;
    for (let channel = 0; channel < 3; channel++) {
      const mine = one[at + channel] ?? 0;
      const theirs = other[at + channel] ?? 0;
      const under = background[channel] ?? 0;
      far = Math.max(far, Math.abs(mine - theirs));
      inks ||= mine !== under || theirs !== under;
    }
    if (inks) inked++;
    if (far > levels) apart++;
    most = Math.max(most, far);
    if (marks !== null) {
      const fade = far > levels ? 0 : 255 - Math.round((far / levels) * 96);
      marks[at] = 255;
      marks[at + 1] = fade;
      marks[at + 2] = fade;
      marks[at + 3] = 255;
    }
  }
  return { inked, apart, most };
}

/**
 * Draws each pair in the page, the port's and the design's, at a size on
 * a background, measures them with `apartIn()`, and lays out the contact
 * sheet: each pair's two pictures and their marks in a row, so many pairs
 * a row, its name and its share under it.
 *
 * It is run in the page, so it uses nothing from its module but
 * `apartIn()` and `shareApart()`, which are sent with it.
 *
 * @param {readonly Pair[]} pairs
 * @param {number} size
 * @param {string} background In CSS hex.
 * @param {number} levels
 * @param {SheetLayout} layout
 * @returns {Promise<PageMeasure>}
 */
async function measureInPage(pairs, size, background, levels, layout) {
  const rgb = [1, 3, 5].map((at) =>
    Number.parseInt(background.slice(at, at + 2), 16),
  );
  /**
   * Returns a new canvas of a size, and its 2D context.
   *
   * @param {number} width
   * @param {number} height
   * @returns {{ canvas: HTMLCanvasElement, context: CanvasRenderingContext2D }}
   */
  const canvasOf = (width, height) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) throw new Error("The page gave no 2D context.");
    return { canvas, context };
  };
  /**
   * Returns an SVG document drawn on the background at the size, and its
   * pixels.
   *
   * @param {string} svg
   * @returns {Promise<{ canvas: HTMLCanvasElement, pixels: Uint8ClampedArray }>}
   */
  const drawn = async (svg) => {
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();
    const { canvas, context } = canvasOf(size, size);
    context.fillStyle = background;
    context.fillRect(0, 0, size, size);
    context.drawImage(image, 0, 0, size, size);
    return { canvas, pixels: context.getImageData(0, 0, size, size).data };
  };
  const cell = 3 * size + 2 * layout.gap;
  const rows = Math.ceil(pairs.length / layout.columns);
  const sheet = canvasOf(
    layout.gap + Math.min(pairs.length, layout.columns) * (cell + layout.gap),
    layout.gap + rows * (size + layout.label + layout.gap),
  );
  sheet.context.fillStyle = "#ffffff";
  sheet.context.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
  sheet.context.font = "16px sans-serif";
  /** @type {Apart[]} */
  const measured = [];
  for (const [i, pair] of pairs.entries()) {
    const port = await drawn(pair.port);
    const design = await drawn(pair.design);
    const marks = canvasOf(size, size);
    const image = marks.context.createImageData(size, size);
    const apart = apartIn(port.pixels, design.pixels, rgb, levels, image.data);
    marks.context.putImageData(image, 0, 0);
    measured.push(apart);
    const x = layout.gap + (i % layout.columns) * (cell + layout.gap);
    const y =
      layout.gap +
      Math.floor(i / layout.columns) * (size + layout.label + layout.gap);
    for (const [at, canvas] of [
      port.canvas,
      design.canvas,
      marks.canvas,
    ].entries()) {
      sheet.context.drawImage(canvas, x + at * (size + layout.gap), y);
    }
    const share = shareApart(apart);
    sheet.context.fillStyle = "#17191c";
    sheet.context.fillText(
      `${pair.name}: ${(share * 100).toFixed(2)}% apart (port, design, apart)`,
      x,
      y + size + layout.label - 6,
    );
  }
  return { rows: measured, png: sheet.canvas.toDataURL("image/png") };
}

/**
 * Measures the pairs in a headless Chrome, as `measureInPage()` does.
 *
 * @param {readonly Pair[]} pairs
 * @param {string} background
 * @returns {Promise<Measured>}
 */
async function measureInChrome(pairs, background) {
  /** @type {PageMeasure} */
  const measured = await withChrome(
    { name: "house-of-loom-art-parity" },
    (devtools) =>
      withPage(devtools, VIEWPORT, (page) =>
        page.evaluateWith(
          [apartIn, shareApart],
          measureInPage,
          pairs,
          SIZE,
          background,
          APART_LEVELS,
          SHEET,
        ),
      ),
  );
  return {
    rows: measured.rows,
    sheet: Buffer.from(
      measured.png.replace(/^data:image\/png;base64,/, ""),
      "base64",
    ),
  };
}

/**
 * Writes the contact sheet into a folder, making it where it isn't, and
 * returns its path.
 *
 * @param {string} folder
 * @param {Buffer} sheet
 * @returns {Promise<string>}
 */
async function writeSheetIn(folder, sheet) {
  await mkdir(folder, { recursive: true });
  const path = join(folder, SHEET_FILE);
  await writeFile(path, sheet);
  return path;
}

/**
 * Returns the share of the pixels either picture inks that lie apart, none
 * where neither inks any.
 *
 * @param {Apart} apart
 * @returns {number}
 */
export function shareApart({ inked, apart }) {
  return inked === 0 ? 0 : apart / inked;
}

/**
 * Returns each pair with its measure, in turn, or throws where the pairs
 * and the measures are not as many, so no drawing goes unmeasured.
 *
 * @param {readonly Pair[]} pairs
 * @param {readonly Apart[]} measures
 * @returns {Row[]}
 */
export function rowsOf(pairs, measures) {
  if (measures.length !== pairs.length) {
    throw new Error(
      `Chrome measured ${String(measures.length)} of the ${String(pairs.length)} drawings.`,
    );
  }
  return pairs.map((pair, i) => ({
    ...pair,
    .../** @type {Apart} */ (measures[i]),
  }));
}

/**
 * Returns the rows as a Markdown table: each drawing's inked and apart
 * pixels, the share apart, the most a channel lies apart, the bytes of each
 * SVG, and whether it is within the bound.
 *
 * @param {readonly Row[]} rows
 * @param {number} bound
 * @returns {string}
 */
export function tableOf(rows, bound) {
  const lines = [
    "| Drawing | Inked px | Apart px | Apart | Most apart | Port bytes | Design bytes | Within |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |",
  ];
  for (const row of rows) {
    const share = shareApart(row);
    lines.push(
      `| ${row.name} | ${String(row.inked)} | ${String(row.apart)} | ${(share * 100).toFixed(2)}% | ${String(row.most)} | ${String(Buffer.byteLength(row.port))} | ${String(Buffer.byteLength(row.design))} | ${share > bound ? "no" : "yes"} |`,
    );
  }
  return lines.join("\n");
}

/**
 * Holds the drawings a command line asks for to the design's, or prints
 * its usage, writes the contact sheet, and returns the code to exit with:
 * 0, 1 where a drawing's share apart is over the bound, or 2 for a command
 * line it can't read, comparing nothing.
 *
 * @param {readonly string[]} args
 * @param {ArtParityIo} [io]
 * @returns {Promise<number>}
 */
export async function run(
  args,
  {
    load = loadArtParityApi,
    readDesign = readDesignSvg,
    measure = measureInChrome,
    queue = waitForTurn,
    writeSheet = writeSheetIn,
    now = Date.now,
    print = CONSOLE.print,
    printError = CONSOLE.printError,
  } = {},
) {
  /** @type {Printer} */
  const printer = { print, printError };
  const read = readArgs(args, {
    options: { out: { type: "string" } },
    allowPositionals: true,
    usage: USAGE,
  });
  if (isStop(read)) return stopWith(read, printer);
  const folder = sheetFolder(read.values.out);
  if (isStop(folder)) return stopWith(folder, printer);
  const api = await load();
  const drawings = drawingsNamed(api.drawings, read.positionals);
  if (isStop(drawings)) return stopWith(drawings, printer);
  /** @type {Pair[]} */
  const pairs = [];
  for (const { name, svg } of drawings) {
    pairs.push({ name, port: svg, design: await readDesign(name) });
  }
  const joined = now();
  let waited = false;
  const leave = await queue(ROOT, (ahead) => {
    waited = true;
    printError(waitingWords(ahead));
  });
  /** @type {Measured} */
  let measured;
  try {
    if (waited) printError(waitedWords(now() - joined));
    measured = await measure(pairs, api.background);
  } finally {
    leave();
  }
  const rows = rowsOf(pairs, measured.rows);
  const sheet = await writeSheet(folder, measured.sheet);
  print(tableOf(rows, BOUND));
  print("");
  print(
    `Apart: a channel more than ${String(APART_LEVELS)} levels of 255 apart, of the pixels either inks, at ${String(SIZE)} px. Within: ${String(BOUND * 100)}% or less. Sheet: ${sheet}`,
  );
  return rows.some((row) => shareApart(row) > BOUND) ? 1 : 0;
}

if (import.meta.main) {
  process.exitCode = await run(process.argv.slice(2));
}
