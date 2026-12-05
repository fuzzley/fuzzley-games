// The design's files under docs/archive/fuzz-dress-up/, which specs hold the
// game to.

import { isListOf, isRecord } from "@fz/core/json";
import type { ColorMode } from "@fz/style/themes";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The design's folder, from the repository's root. */
const DESIGN = join(
  import.meta.dirname,
  "../../../../../docs/archive/fuzz-dress-up",
);

/** Returns the text of a file of the design's, by its path under docs/archive/fuzz-dress-up/. */
export function designText(path: string): string {
  return readFileSync(join(DESIGN, path), "utf8");
}

/** Returns the names of the files in a folder of the design's, by its path under docs/archive/fuzz-dress-up/, in order. */
export function designFiles(folder: string): readonly string[] {
  return readdirSync(join(DESIGN, folder)).sort();
}

/** Returns a JSON file of the design's, by its path under docs/archive/fuzz-dress-up/, as it reads. */
export function designJson(path: string): unknown {
  return JSON.parse(designText(path));
}

/** Returns a visit of a list in a file of the design's requests/, by its id, as the file writes it, or none where it has no such visit. */
export function designVisit(
  file: string,
  list: "requests" | "guests",
  id: string,
): Readonly<Record<string, unknown>> | undefined {
  const json = designJson(`requests/${file}.json`);
  const visits = isRecord(json) ? json[list] : undefined;
  return isListOf(visits, isRecord)
    ? visits.find((visit) => visit["id"] === id)
    : undefined;
}

/** Returns the names of the design's sets' files in requests/, in the order the sets are played. */
export function designSetFiles(): readonly string[] {
  return designFiles("requests").filter((name) => /^set-.*\.json$/.test(name));
}

/** Returns every visit of a list in the design's requests/, as its files write them, in order: its requests through its sets in turn, or its guests. */
export function designVisits(
  list: "requests" | "guests",
): readonly Readonly<Record<string, unknown>>[] {
  const files = list === "requests" ? designSetFiles() : ["guests.json"];
  return files.flatMap((name) => {
    const json = designJson(`requests/${name}`);
    const visits = isRecord(json) ? json[list] : undefined;
    return isListOf(visits, isRecord) ? visits : [];
  });
}

/**
 * Returns the part of a file of the design's from the first line that
 * starts with `from`, up to the next that starts with `to`, so a spec reads
 * one list or one function of it.
 *
 * @throws {RangeError} Where the file holds no such line, so a spec whose
 *   design moved fails rather than reading nothing.
 */
export function designPart(path: string, from: string, to: string): string {
  const lines = designText(path).split("\n");
  const start = lines.findIndex((line) => line.startsWith(from));
  const end = lines.findIndex(
    (line, index) => index > start && line.startsWith(to),
  );
  if (start < 0 || end < 0) {
    throw new RangeError(
      `docs/archive/fuzz-dress-up/${path} has no lines from "${from}" to "${to}".`,
    );
  }
  return lines.slice(start, end + 1).join("\n");
}

/** The line of art/palette.mjs that declares the design's palette of each mode. */
const DESIGN_PALETTES = {
  dark: "const MIDNIGHT",
  light: "const FELT",
} as const satisfies Readonly<Record<ColorMode, string>>;

/**
 * Returns the colors the design's palette of a mode lists at an indent in
 * art/palette.mjs, each its name and its color as the design writes it, in
 * its order: its roles at 2, its felts at 4 and its dyes' main colors at 6.
 */
export function designColors(
  mode: ColorMode,
  indent: 2 | 4 | 6,
): readonly (readonly [name: string, color: string])[] {
  const palette = designPart("art/palette.mjs", DESIGN_PALETTES[mode], "};");
  const line = new RegExp(
    `^ {${String(indent)}}(\\w+): "(#[\\da-f]{6})",$`,
    "gm",
  );
  return [...palette.matchAll(line)].map(([, name = "", color = ""]) => [
    name,
    color,
  ]);
}

/** Returns every id a part of the design's names, as `id: "…"`, in its order. */
export function idsIn(part: string): readonly string[] {
  return [...part.matchAll(/\bid: "([^"]+)"/g)].map((match) => match[1] ?? "");
}

/**
 * Returns the view a drawing of the design's is drawn in, by its SVG file's
 * path under docs/archive/fuzz-dress-up/: its viewBox's middle, across and
 * down, and half its width.
 *
 * @throws {RangeError} Where the file has no viewBox.
 */
export function designView(
  path: string,
): readonly [x: number, y: number, half: number] {
  const box = /viewBox="([^"]+)"/.exec(designText(path))?.[1];
  if (box === undefined) {
    throw new RangeError(`docs/archive/fuzz-dress-up/${path} has no viewBox.`);
  }
  const [x = 0, y = 0, width = 0, height = 0] = box.split(" ").map(Number);
  return [x + width / 2, y + height / 2, width / 2];
}

/** Returns the names of the design's sounds, in the order its sprite holds them. */
export function designSounds(): readonly string[] {
  const sprite = designJson("sound/sprite.json");
  return isRecord(sprite) && isRecord(sprite["sounds"])
    ? Object.keys(sprite["sounds"])
    : [];
}

/**
 * Returns what a module of the design's exports by a name, by the module's path
 * under docs/archive/fuzz-dress-up/, as it is, for a spec to hold the game to
 * what the design's own code gives.
 *
 * @throws {RangeError} Where the module exports nothing by that name.
 */
export async function designExport(
  path: string,
  name: string,
): Promise<unknown> {
  const module: unknown = await import(pathToFileURL(join(DESIGN, path)).href);
  const exported = isRecord(module) ? module[name] : undefined;
  if (exported === undefined) {
    throw new RangeError(
      `docs/archive/fuzz-dress-up/${path} exports no ${name}.`,
    );
  }
  return exported;
}

/**
 * Returns a function a module of the design's exports, by the module's path
 * under docs/archive/fuzz-dress-up/ and the function's name, for a spec that
 * calls it thousands of times to import it once.
 *
 * @throws {RangeError} Where the module exports nothing by that name.
 * @throws {TypeError} Where what it exports by that name is no function.
 */
export async function designFunction(
  path: string,
  name: string,
): Promise<(...args: unknown[]) => unknown> {
  const exported = await designExport(path, name);
  if (!isFunction(exported)) {
    throw new TypeError(
      `docs/archive/fuzz-dress-up/${path}'s ${name} is no function.`,
    );
  }
  return exported;
}

/**
 * Returns what a function a module of the design's exports returns, called with
 * some arguments, by the module's path under docs/archive/fuzz-dress-up/ and
 * the function's name.
 *
 * @throws {RangeError} Where the module exports nothing by that name.
 * @throws {TypeError} Where what it exports by that name is no function.
 */
export async function designCall(
  path: string,
  name: string,
  ...args: readonly unknown[]
): Promise<unknown> {
  return (await designFunction(path, name))(...args);
}

/** Returns whether a value is a function, which a spec may call with anything. */
export function isFunction(
  value: unknown,
): value is (...args: unknown[]) => unknown {
  return typeof value === "function";
}

/**
 * Returns the design's own seeded numbers for a seed, from `seeded()` in
 * art/kit.mjs, which its sketch draws its looks and rooms from at random.
 *
 * @throws {TypeError} Where `seeded()` returns no function, or a draw is no
 *   number.
 */
export async function designSeeded(seed: number): Promise<() => number> {
  const random = await designCall("art/kit.mjs", "seeded", seed);
  if (!isFunction(random)) {
    throw new TypeError(
      "docs/archive/fuzz-dress-up/art/kit.mjs's seeded() returns no function.",
    );
  }
  return () => {
    const next = random();
    if (typeof next !== "number") {
      throw new TypeError(
        "docs/archive/fuzz-dress-up/art/kit.mjs's seeded() drew no number.",
      );
    }
    return next;
  };
}

/**
 * Returns the lines of the Markdown table under a heading of a file of the
 * design's, by the file's path under docs/archive/fuzz-dress-up/ and the
 * heading's words: its headings' line, its rule and its rows, as the file
 * writes them.
 *
 * @throws {RangeError} Where the file has no such heading, or no table
 *   under it, so a spec whose design moved fails rather than reading
 *   nothing.
 */
export function designTable(path: string, heading: string): readonly string[] {
  const lines = designText(path).split("\n");
  const at = lines.findIndex((line) => /^#+ (.*)$/.exec(line)?.[1] === heading);
  const after = lines.slice(at + 1);
  const first = after.findIndex((line) => line.startsWith("|"));
  const nextHeading = after.findIndex((line) => line.startsWith("#"));
  if (at < 0 || first < 0 || (nextHeading >= 0 && nextHeading < first)) {
    throw new RangeError(
      `docs/archive/fuzz-dress-up/${path} has no table under "${heading}".`,
    );
  }
  const end = after.findIndex(
    (line, index) => index > first && !line.startsWith("|"),
  );
  return after.slice(first, end < 0 ? undefined : end);
}
