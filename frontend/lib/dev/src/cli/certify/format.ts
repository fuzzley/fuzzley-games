// Formats certification output: each level's summary line for stdout, and
// sorted JSON files laid out as Prettier lays them out so runs write the
// same bytes unless a line changed.

import type {
  Certificates,
  Certified,
  CertifyLevel,
  CertifySearch,
} from "./types.ts";

/** Lists words as a sentence does, the last after "and". */
export const AND_LIST = new Intl.ListFormat("en-GB", { type: "conjunction" });

/** How wide Prettier lays a file out. */
const PRINT_WIDTH = 80;

/**
 * Returns the line the script prints of a level once it is certified: its
 * number and name, laid out as wide as the widest, the rounds its lines
 * take, fewest to most, and how widely the solver searched for each, by the
 * depths it searched so on.
 */
export function levelLine(
  entry: CertifyLevel,
  done: readonly Certified[],
  nameWidth: number,
): string {
  const ordered = [...done].sort((a, b) => a.depth - b.depth);
  const rounds = ordered.flatMap(({ solved }) =>
    solved === null ? [] : [solved.line.length],
  );
  const least = Math.min(...rounds);
  const most = Math.max(...rounds);
  const roundWords =
    rounds.length === 0
      ? "-"
      : least === most
        ? `${String(least)} ${least === 1 ? "round" : "rounds"}`
        : `${String(least)} to ${String(most)} rounds`;
  const searches = new Map<
    string,
    { search: CertifySearch | null; depths: number[] }
  >();
  for (const { solved, depth } of ordered) {
    const search = solved?.search ?? null;
    const key = search === null ? "none" : searchWords(search);
    const group = searches.get(key) ?? { search, depths: [] };
    group.depths.push(depth);
    searches.set(key, group);
  }
  const groups = [...searches.values()].sort(bySearch);
  const searchText = groups
    .map(({ search, depths }) => {
      const words = search === null ? "no line" : searchWords(search);
      return groups.length === 1 && search !== null
        ? words
        : `${words} on ${depthList(depths)}`;
    })
    .join("; ");
  return `${String(entry.number).padStart(2)} ${entry.data.name.padEnd(nameWidth)}   ${roundWords.padEnd(15)}   ${searchText}`;
}

/** Orders the searches a level's lines took, the narrowest first, and the depths with no line last. */
function bySearch(
  a: { readonly search: CertifySearch | null },
  b: { readonly search: CertifySearch | null },
): number {
  if (a.search === null || b.search === null) {
    return Number(a.search === null) - Number(b.search === null);
  }
  return b.search.aimStep - a.search.aimStep || a.search.beam - b.search.beam;
}

/** Returns how widely the solver searched, in words: which aims, and how many walls it kept each round. */
function searchWords({ aimStep, beam }: CertifySearch): string {
  const aims = aimStep === 1 ? "every aim" : `every ${String(aimStep)}th aim`;
  return `${aims}, ${beam === 1 ? "greedy" : `a beam of ${String(beam)}`}`;
}

/** Returns depths in words, shallowest first, three or more in a row as a span. */
function depthList(depths: readonly number[]): string {
  const runs: number[][] = [];
  for (const depth of depths) {
    const run = runs.at(-1);
    if (run?.at(-1) === depth - 1) run.push(depth);
    else runs.push([depth]);
  }
  return AND_LIST.format(
    runs.flatMap((run) =>
      run.length >= 3
        ? [`${String(run[0])} to ${String(run.at(-1))}`]
        : run.map(String),
    ),
  );
}

/**
 * Returns certificates as their file holds them: each level's lines by its
 * id, sorted, then each line by its depth, which JavaScript keeps in order
 * as a whole number, laid out as Prettier lays the file out.
 */
export function certificatesText(certificates: Certificates): string {
  return jsonFileText(sorted(certificates));
}

/**
 * Returns a value as a JSON file holds it, laid out as Prettier lays out
 * what `JSON.stringify()` writes: an object a key a line; a list on one
 * line where it fits in 80 columns, but a list of two lists or more of two
 * items or more; else a list of numbers as many to a line as fit, and any
 * other an item a line.
 */
export function jsonFileText(value: unknown): string {
  return `${linesOf(value, "", "", "").join("\n")}\n`;
}

/** Returns the lines of a value in a JSON file, at an indent, after what comes before it on its first line and with what comes after it on its last. */
function linesOf(
  value: unknown,
  indent: string,
  before: string,
  after: string,
): string[] {
  const inner = `${indent}  `;
  const items: [string, unknown][] | null = Array.isArray(value)
    ? value.map((item) => ["", item === undefined ? null : item])
    : isRecord(value)
      ? definedEntries(value).map(([key, item]) => [
          `${JSON.stringify(key)}: `,
          item,
        ])
      : null;
  if (items === null) {
    return [`${indent}${before}${JSON.stringify(value)}${after}`];
  }
  const flat = flatText(value);
  if (flat !== null && !alwaysBroken(value)) {
    const oneLine = `${indent}${before}${flat}${after}`;
    if (oneLine.length <= PRINT_WIDTH) return [oneLine];
  }
  const [open, close] = Array.isArray(value) ? ["[", "]"] : ["{", "}"];
  const body = isListOfNumbers(value)
    ? filled(value, inner)
    : items.flatMap(([key, item], index) =>
        linesOf(item, inner, key, index < items.length - 1 ? "," : ""),
      );
  return [`${indent}${before}${open}`, ...body, `${indent}${close}${after}`];
}

/** Returns a value as Prettier writes it on one line, or null for an object with keys, which it always breaks. */
function flatText(value: unknown): string | null {
  if (Array.isArray(value)) {
    const items = value.map((item) =>
      flatText(item === undefined ? null : item),
    );
    return items.includes(null) ? null : `[${items.join(", ")}]`;
  }
  if (isRecord(value)) return definedEntries(value).length === 0 ? "{}" : null;
  return JSON.stringify(value);
}

/** Returns a record's entries whose values are defined, matching what `JSON.stringify()` keeps. */
function definedEntries(
  record: Readonly<Record<string, unknown>>,
): [string, unknown][] {
  return Object.entries(record).filter(([, item]) => item !== undefined);
}

/** Returns whether Prettier breaks a list wherever it fits: one of two lists or more, each of two items or more. */
function alwaysBroken(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 1 &&
    value.every((item) => Array.isArray(item) && item.length > 1)
  );
}

/** Returns a list of numbers' lines at an indent, as many to a line as fit, each but the last followed by a comma. */
function filled(numbers: readonly number[], indent: string): string[] {
  const lines: string[] = [];
  let line = "";
  for (const [index, number] of numbers.entries()) {
    const word = `${JSON.stringify(number)}${index < numbers.length - 1 ? "," : ""}`;
    if (line === "") {
      line = `${indent}${word}`;
    } else if (`${line} ${word}`.length <= PRINT_WIDTH) {
      line = `${line} ${word}`;
    } else {
      lines.push(line);
      line = `${indent}${word}`;
    }
  }
  return [...lines, line];
}

/** Returns whether a value is a list of one number or more. */
function isListOfNumbers(value: unknown): value is readonly number[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "number")
  );
}

/** Returns whether a value is an object of keys, not a list. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Returns a copy of a record with its keys sorted. */
export function sorted<T>(
  record: Readonly<Record<string, T>>,
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}
