import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  defaultCertifyArtifacts,
  perSetArtifacts,
  readCertifyJson,
  workspaceFiles,
} from "./artifacts.ts";
import type {
  CertifyApi,
  CertifyFiles,
  CertifyLevel,
  Certified,
} from "./types.ts";

/** Folders made for a spec, removed after it. */
const made: string[] = [];

afterEach(async () => {
  await Promise.all(
    made
      .splice(0)
      .map((folder) =>
        rm(folder, { recursive: true, force: true, maxRetries: 10 }),
      ),
  );
});

/** Returns a fresh temporary folder removed after the spec. */
async function freshFolder(): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "fz-certify-artifacts-"));
  made.push(folder);
  return folder;
}

/** Returns in-memory workspace files for artifact specs. */
function memoryFiles(initial: Record<string, string> = {}): CertifyFiles & {
  readonly held: Map<string, string>;
} {
  const held = new Map(Object.entries(initial));
  return {
    held,
    read: (path) => Promise.resolve(held.get(path) ?? null),
    write: (path, text) => {
      held.set(path, text);
      return Promise.resolve();
    },
  };
}

const LEVELS: readonly CertifyLevel[] = [
  { number: 1, set: { id: "first" }, data: { id: "bricks", name: "Bricks" } },
  { number: 2, set: { id: "second" }, data: { id: "arc", name: "Arc" } },
];

const API: CertifyApi = {
  levels: LEVELS,
  depths: [11],
  solve: () => ({ line: [0], search: { aimStep: 4, beam: 1 } }),
  parFrom: (rounds) => rounds + 1,
};

/** Type guard matching a record of numbers. */
function isNumbers(value: unknown): value is Record<string, number> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((entry) => typeof entry === "number")
  );
}

describe("workspaceFiles", () => {
  it("creates missing parent folders when writing a file and reads it back", async () => {
    const root = await freshFolder();
    const files = workspaceFiles(root);

    await files.write("nested/marks/first.json", '{"par":1}\n');

    expect({
      read: await files.read("nested/marks/first.json"),
      missing: await files.read("nested/marks/none.json"),
      disk: await readFile(join(root, "nested/marks/first.json"), "utf8"),
    }).toEqual({
      read: '{"par":1}\n',
      missing: null,
      disk: '{"par":1}\n',
    });
  });
});

describe("readCertifyJson", () => {
  it("returns null when the file does not exist", async () => {
    const files = memoryFiles();

    await expect(
      readCertifyJson(files, "marks/first.json", isNumbers, "a set's marks"),
    ).resolves.toBeNull();
  });

  it("returns the parsed value when JSON matches the validator", async () => {
    const files = memoryFiles({ "marks/first.json": '{"bricks":3}' });

    await expect(
      readCertifyJson(files, "marks/first.json", isNumbers, "a set's marks"),
    ).resolves.toEqual({ bricks: 3 });
  });

  it("throws, naming the file, when its contents are not JSON", async () => {
    const files = memoryFiles({ "marks/first.json": "{bad" });

    await expect(
      readCertifyJson(files, "marks/first.json", isNumbers, "a set's marks"),
    ).rejects.toThrow("marks/first.json isn't JSON.");
  });

  it("throws, naming the file and label verbatim, when JSON fails validation", async () => {
    const files = memoryFiles({
      "marks/first.json": '{"bricks":"three"}',
      "par.json": "[]",
    });

    await expect(
      readCertifyJson(files, "marks/first.json", isNumbers, "a set's marks"),
    ).rejects.toThrow("marks/first.json isn't a set's marks.");
    await expect(
      readCertifyJson(files, "par.json", isNumbers, "a par table"),
    ).rejects.toThrow("par.json isn't a par table.");
  });
});

describe("defaultCertifyArtifacts", () => {
  const artifacts = defaultCertifyArtifacts({
    certificates: "certs",
    par: "par.json",
  });

  it.each([
    ["null", "null"],
    ["an array", "[]"],
    ["a string", '"hello"'],
    ["a non-record level entry", '{"bricks": 42}'],
    ["a non-array depth entry", '{"bricks": {"11": 42}}'],
  ])("rejects a certificates file holding %s", async (_kind, text) => {
    const files = memoryFiles({ "certs/first.json": text });

    await expect(artifacts.read(API, files)).rejects.toThrow(
      "certs/first.json isn't a set's certificates.",
    );
  });

  it("handles a kept map missing sets when writing certificates and par", async () => {
    const files = memoryFiles();
    const certified: Certified[] = [
      {
        level: 1,
        depth: 11,
        solved: { line: [1, 2], search: { aimStep: 4, beam: 1 } },
      },
    ];

    const written = await artifacts.write(API, certified, new Map(), files);

    expect({
      written,
      first: JSON.parse(
        files.held.get("certs/first.json") ?? "null",
      ) as unknown,
      par: JSON.parse(files.held.get("par.json") ?? "null") as unknown,
    }).toEqual({
      written: ["certs/first.json", "par.json"],
      first: { bricks: { "11": [1, 2] } },
      par: { bricks: { "11": 3 } },
    });
  });
});

describe("perSetArtifacts", () => {
  const artifacts = perSetArtifacts<Record<string, number>>({
    empty: {},
    readSet: async (set, files) =>
      (await readCertifyJson(
        files,
        `marks/${set}.json`,
        isNumbers,
        "a set's marks",
      )) ?? {},
    formatSet: (_api, set, levels, certified, was) => {
      const next = { ...was };
      for (const level of levels) {
        const job = certified.find((each) => each.level === level.number);
        if (job?.solved !== null && job !== undefined) {
          next[level.data.id] = job.solved.line.length;
        }
      }
      return [[`marks/${set}.json`, `${JSON.stringify(next)}\n`]];
    },
  });

  it("reads every set's state and writes only touched sets", async () => {
    const files = memoryFiles({
      "marks/first.json": '{"old":9}',
      "marks/second.json": '{"arc":5}',
    });
    const kept = await artifacts.read(API, files);
    const certified: Certified[] = [
      {
        level: 1,
        depth: 11,
        solved: { line: [1, 2], search: { aimStep: 4, beam: 1 } },
      },
    ];

    const written = await artifacts.write(API, certified, kept, files);

    expect({
      written,
      first: files.held.get("marks/first.json"),
      second: files.held.get("marks/second.json"),
    }).toEqual({
      written: ["marks/first.json"],
      first: '{"old":9,"bricks":2}\n',
      second: '{"arc":5}',
    });
  });

  it("falls back to empty when a set is absent from the kept map", async () => {
    const files = memoryFiles();
    const certified: Certified[] = [
      {
        level: 2,
        depth: 11,
        solved: { line: [1], search: { aimStep: 4, beam: 1 } },
      },
    ];

    const written = await artifacts.write(API, certified, new Map(), files);

    expect({
      written,
      second: files.held.get("marks/second.json"),
    }).toEqual({
      written: ["marks/second.json"],
      second: '{"arc":1}\n',
    });
  });

  it("formats every touched set before writing any file, leaving files untouched if a later set throws", async () => {
    const failing = perSetArtifacts<Record<string, number>>({
      empty: {},
      readSet: () => Promise.resolve({}),
      formatSet: (_api, set) => {
        if (set === "second") throw new Error("Missing rally mark.");
        return [[`marks/${set}.json`, '{"ok":1}\n']];
      },
    });
    const files = memoryFiles({ "marks/first.json": '{"before":0}\n' });
    const certified: Certified[] = [
      {
        level: 1,
        depth: 11,
        solved: { line: [1], search: { aimStep: 4, beam: 1 } },
      },
      {
        level: 2,
        depth: 11,
        solved: { line: [1], search: { aimStep: 4, beam: 1 } },
      },
    ];

    await expect(
      failing.write(API, certified, new Map(), files),
    ).rejects.toThrow("Missing rally mark.");
    expect(files.held.get("marks/first.json")).toBe('{"before":0}\n');
  });
});
