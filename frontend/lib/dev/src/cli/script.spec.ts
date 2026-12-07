import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type Args,
  CONSOLE,
  type Stop,
  importThroughVite,
  isStop,
  levelsOfSet,
  loadGameExport,
  misread,
  onCi,
  readArgs,
  readCount,
  recordingPrinter,
  setIdsOf,
  stopWith,
  storedEntries,
  storedRun,
  versionedJson,
  wrapped,
} from "./script.ts";

/** What a script of the specs prints for `--help`. */
const USAGE = "Usage: yarn spec [options]";

/** The options of a script of the specs: a number, with no default, and a speed, with one. */
const OPTIONS = {
  count: { type: "string" },
  speed: { type: "string", default: "normal" },
} as const;

/** Made-up levels, in the order played: two in a set and one in another, as a game's scripts list them. */
const LEVELS = [
  { number: 1, set: { id: "first" } },
  { number: 2, set: { id: "first" } },
  { number: 3, set: { id: "second" } },
] as const;

/** Returns what a command line gives the script of the specs. */
function read(
  args: readonly string[],
  allowPositionals = false,
): Args<typeof OPTIONS> | Stop {
  return readArgs(args, { options: OPTIONS, allowPositionals, usage: USAGE });
}

/** Returns the lines a stop printed, as output and as what went wrong, and the code it returned. */
function stopped(stop: Stop): {
  code: number;
  out: readonly string[];
  err: readonly string[];
} {
  const printer = recordingPrinter();
  const code = stopWith(stop, printer);
  return { code, out: printer.out, err: printer.err };
}

describe("onCi", () => {
  it.each<[Record<string, string>, boolean]>([
    [{ CI: "true" }, true],
    [{ CI: "false" }, false],
    [{ CI: "1" }, false],
    [{}, false],
  ])("reads %j as CI's: %s", (env, ci) => {
    expect(onCi(env)).toBe(ci);
  });
});

describe("readArgs", () => {
  it("gives each option its value, or its default", () => {
    expect(read(["--count", "3"])).toEqual({
      values: { count: "3", speed: "normal" },
      positionals: [],
    });
  });

  it.each([["--help"], ["-h"]])("stops with the usage and 0 for %s", (flag) => {
    expect(read([flag])).toEqual({ code: 0, message: USAGE });
  });

  it.each([
    [["--size", "3"], "Unknown option '--size'"],
    [["--count"], "Option '--count <value>' argument missing"],
    [["3"], "Unexpected argument '3'"],
  ])(
    "stops with what is wrong, a blank line, the usage and 2 for %j",
    (args, problem) => {
      expect(read(args)).toEqual({
        code: 2,
        message: expect.stringMatching(
          new RegExp(`^${problem}[^]*\\n\\nUsage: yarn spec`),
        ) as unknown,
      });
    },
  );

  it("gives the words after the options to a script that takes them", () => {
    expect(read(["--speed", "fast", "klondike", "spider"], true)).toEqual({
      values: { speed: "fast" },
      positionals: ["klondike", "spider"],
    });
  });

  it("throws what parseArgs throws for options a script got wrong, rather than blaming the command line", () => {
    const reading = (): unknown =>
      readArgs([], {
        options: { count: { type: "string", short: "cc" } },
        usage: USAGE,
      });

    expect(reading).toThrow(TypeError);
  });
});

describe("misread", () => {
  it("stops with what is wrong, a blank line, the usage and 2", () => {
    expect(misread("--count takes a number.", USAGE)).toEqual({
      code: 2,
      message: `--count takes a number.\n\n${USAGE}`,
    });
  });
});

describe("readCount", () => {
  it("reads a whole number from 1", () => {
    expect(readCount("jobs", "3", USAGE)).toBe(3);
  });

  it("reads none where the option isn't given", () => {
    expect(readCount("jobs", undefined, USAGE)).toBeUndefined();
  });

  it.each(["0", "-1", "2.5", "two", ""])(
    "stops, naming the option and quoting what it was given, for %j",
    (given) => {
      expect(readCount("jobs", given, USAGE)).toEqual(
        misread(`--jobs takes a whole number from 1, not "${given}".`, USAGE),
      );
    },
  );
});

describe("setIdsOf", () => {
  it("names each set the levels are in once, in the order played", () => {
    expect(setIdsOf(LEVELS)).toEqual(["first", "second"]);
  });
});

describe("levelsOfSet", () => {
  it("gives the levels of the set named, in the order played", () => {
    expect(levelsOfSet(LEVELS, "first", USAGE)).toEqual(LEVELS.slice(0, 2));
  });

  it("gives every level where no set is named", () => {
    expect(levelsOfSet(LEVELS, undefined, USAGE)).toEqual(LEVELS);
  });

  it("stops for a set no level is in, naming the sets there are", () => {
    expect(levelsOfSet(LEVELS, "third", USAGE)).toEqual(
      misread(`--set takes "first" or "second", not "third".`, USAGE),
    );
  });

  it("names three sets or more as a sentence lists them", () => {
    const levels = [...LEVELS, { number: 4, set: { id: "third" } }];

    expect(levelsOfSet(levels, "fourth", USAGE)).toEqual(
      misread(`--set takes "first", "second" or "third", not "fourth".`, USAGE),
    );
  });
});

describe("isStop", () => {
  it.each([
    ["the usage asked for", read(["--help"])],
    ["a command line misread", read(["--size", "3"])],
    ["a value a script refuses", misread("--count takes a number.", USAGE)],
  ])("finds a stop in %s", (_, stop) => {
    expect(isStop(stop)).toBe(true);
  });

  it.each([
    ["what a command line gives", read(["--count", "3"])],
    ["a number", 3],
    ["nothing", undefined],
  ])("finds none in %s", (_, value) => {
    expect(isStop(value)).toBe(false);
  });
});

describe("stopWith", () => {
  it("prints the usage asked for as output, and returns 0", () => {
    expect(stopped({ code: 0, message: USAGE })).toEqual({
      code: 0,
      out: [USAGE],
      err: [],
    });
  });

  it("prints a command line misread as what went wrong, and returns 2", () => {
    expect(stopped(misread("Nothing to do.", USAGE))).toEqual({
      code: 2,
      out: [],
      err: [`Nothing to do.\n\n${USAGE}`],
    });
  });
});

describe("wrapped", () => {
  /** Returns a word of a letter, as wide as asked. */
  const word = (letter: string, width: number): string => letter.repeat(width);

  it("keeps words that fit in 78 columns on one line", () => {
    const words = `${word("a", 38)} ${word("b", 39)}`;

    expect(wrapped(words)).toBe(words);
  });

  it("breaks before a word that would run a line past 78 columns", () => {
    expect(wrapped(`${word("a", 38)} ${word("b", 40)} c`)).toBe(
      `${word("a", 38)}\n${word("b", 40)} c`,
    );
  });

  it("keeps a word wider than a line whole, on a line of its own", () => {
    expect(wrapped(`a ${word("x", 80)} b`)).toBe(`a\n${word("x", 80)}\nb`);
  });
});

describe("CONSOLE", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints output to stdout and what went wrong to stderr", () => {
    const logged: unknown[] = [];
    const errors: unknown[] = [];
    vi.spyOn(console, "log").mockImplementation((line) => logged.push(line));
    vi.spyOn(console, "error").mockImplementation((line) => errors.push(line));

    CONSOLE.print("out");
    CONSOLE.printError("wrong");

    expect({ logged, errors }).toEqual({ logged: ["out"], errors: ["wrong"] });
  });
});

describe("recordingPrinter", () => {
  it("keeps each line in the order printed, its output apart from what went wrong", () => {
    const printer = recordingPrinter();

    printer.print("first");
    printer.printError("wrong");
    printer.print("second");

    expect({ out: printer.out, err: printer.err }).toEqual({
      out: ["first", "second"],
      err: ["wrong"],
    });
  });
});

describe("importThroughVite", () => {
  let root = "";

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "fz-script-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("loads TypeScript that names its modules without extensions and imports JSON, as a game's does", async () => {
    await writeFile(join(root, "speeds.json"), '["slow", "fast"]');
    await writeFile(
      join(root, "names.ts"),
      'export const SHOUTED: string = "FAST";',
    );
    await writeFile(
      join(root, "rules.ts"),
      [
        'import speeds from "./speeds.json";',
        'import { SHOUTED } from "./names";',
        "export const RULES: { speeds: string[]; shouted: string } = { speeds, shouted: SHOUTED };",
      ].join("\n"),
    );

    const loaded = await importThroughVite(join(root, "rules.ts"), root);

    expect(loaded["RULES"]).toEqual({
      speeds: ["slow", "fast"],
      shouted: "FAST",
    });
  });

  it("loads a module once for its root, for a call made while the first loads and for one made after", async () => {
    const id = join(root, "rules.ts");
    await writeFile(id, 'export const RULES: string = "kept";');

    const [first, meanwhile] = await Promise.all([
      importThroughVite(id, root),
      importThroughVite(id, root),
    ]);
    const after = await importThroughVite(id, root);

    expect(meanwhile).toBe(first);
    expect(after).toBe(first);
  });

  it("loads a module again for another root, where its name may be another file's", async () => {
    const other = join(root, "other");
    await mkdir(other);
    await writeFile(
      join(root, "rules.ts"),
      'export const WHICH: string = "first";',
    );
    await writeFile(
      join(other, "rules.ts"),
      'export const WHICH: string = "other";',
    );

    const loaded = await Promise.all([
      importThroughVite("./rules.ts", root),
      importThroughVite("./rules.ts", other),
    ]);

    expect(loaded.map((module) => module["WHICH"])).toEqual(["first", "other"]);
  });

  it("loads a module again once its load has failed", async () => {
    const id = join(root, "rules.ts");
    await writeFile(
      id,
      'import { SPEEDS } from "./speeds";\nexport const RULES: string[] = SPEEDS;',
    );
    await expect(importThroughVite(id, root)).rejects.toThrow(/\.\/speeds/);
    await writeFile(
      join(root, "speeds.ts"),
      'export const SPEEDS: string[] = ["slow", "fast"];',
    );

    const loaded = await importThroughVite(id, root);

    expect(loaded["RULES"]).toEqual(["slow", "fast"]);
  });
});

describe("loadGameExport", () => {
  let root = "";

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "fz-export-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("returns the requested named export from a game module loaded through Vite", async () => {
    await writeFile(
      join(root, "api.ts"),
      "export const SCREENSHOT_API = { savedGameVersion: 2 };",
    );

    const api = await loadGameExport<{ readonly savedGameVersion: number }>(
      root,
      "api.ts",
      "SCREENSHOT_API",
    );

    expect(api).toEqual({ savedGameVersion: 2 });
  });

  it("throws, naming the module and export, when the export is absent", async () => {
    await writeFile(join(root, "api.ts"), "export const OTHER = 1;");

    await expect(
      loadGameExport(root, "api.ts", "SCREENSHOT_API"),
    ).rejects.toThrow("api.ts exports no SCREENSHOT_API.");
  });
});

describe("versionedJson, storedRun and storedEntries", () => {
  interface KeptGame {
    readonly level: number;
    readonly score: number;
  }

  it("stamps a saved interface or opaque object with its version as JSON", () => {
    const kept: KeptGame = { level: 5, score: 120 };
    const opaque: object = { stage: 2 };

    expect(versionedJson(3, kept)).toBe('{"version":3,"level":5,"score":120}');
    expect(versionedJson(4, opaque)).toBe('{"version":4,"stage":2}');
  });

  it("keeps a run via api.keptRun returning a named interface and returns saved data and versioned JSON", () => {
    const api = {
      savedGameVersion: 2,
      keptRun: (run: { readonly level: number }): KeptGame => ({
        level: run.level,
        score: 500,
      }),
    };

    expect(storedRun(api, { level: 9 })).toEqual({
      saved: { level: 9, score: 500 },
      stored: '{"version":2,"level":9,"score":500}',
    });
  });

  it("accepts an api whose keptRun returns an opaque object type", () => {
    const api = {
      savedGameVersion: 1,
      keptRun: (level: number): object => ({ level }),
    };

    expect(storedRun(api, 7)).toEqual({
      saved: { level: 7 },
      stored: '{"version":1,"level":7}',
    });
  });

  it("serializes each defined entry into a storage map and skips undefined entries", () => {
    expect(
      storedEntries({
        "game-key": { score: 10 },
        "album-key": ["photo-1"],
        omitted: undefined,
      }),
    ).toEqual({
      "game-key": '{"score":10}',
      "album-key": '["photo-1"]',
    });
  });
});
