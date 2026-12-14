import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { recordingPrinter } from "@fz/dev/script";
import {
  FIRST_FIVE,
  FIRST_FOUR,
  LAST_FOUR,
  REPOSITORY,
  WORKSPACE,
  checkWords,
  run,
} from "./check-words.mjs";

/** The workspace's folder in a made-up repository. */
const OWN = "frontend/games/fuzz-dump";

/** Runs git in a folder, and returns what it prints. */
function git(folder: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: folder, encoding: "utf8" });
}

/** Writes a file into a folder, making the folders on its path. */
function write(folder: string, file: string, bytes: string | Buffer): void {
  const path = join(folder, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}

/**
 * Returns a repository of its own, with a commit holding the files given,
 * which the test removes once it finishes.
 */
function repositoryOf(
  files: Readonly<Record<string, string | Buffer>>,
): string {
  const folder = mkdtempSync(join(tmpdir(), "check-words-"));
  onTestFinished(() => {
    rmSync(folder, { recursive: true, force: true });
  });
  git(folder, "init", "--quiet", "--initial-branch=main");
  git(folder, "config", "user.name", "Spec");
  git(folder, "config", "user.email", "spec@example.com");
  write(folder, `${OWN}/clean.ts`, "export const NOTHING = 0;\n");
  for (const [file, bytes] of Object.entries(files)) {
    write(folder, file, bytes);
  }
  git(folder, "add", "--all");
  git(folder, "commit", "--quiet", "--message", "Lay the files out");
  return folder;
}

/** Commits nothing but a message, in a repository. */
function commitMessage(repository: string, message: string): void {
  git(repository, "commit", "--quiet", "--allow-empty", "--message", message);
}

/** Returns where the check finds the words in a repository, its workspace in OWN. */
function foundIn(
  repository: string,
  range?: string,
): ReturnType<typeof checkWords> {
  return checkWords({
    repository,
    workspace: join(repository, OWN),
    ...(range === undefined ? {} : { range }),
  });
}

describe("check-words", () => {
  it("finds no kept-out word in the workspace or the folders around it", () => {
    const found = checkWords({ repository: REPOSITORY, workspace: WORKSPACE });

    expect(found).toEqual([]);
  });

  it("finds a word in the workspace in any case", () => {
    const repository = repositoryOf({
      [`${OWN}/loud.ts`]: `// A ${FIRST_FOUR.word.toUpperCase()}OID\n`,
    });

    expect(foundIn(repository)).toEqual([
      { where: `${OWN}/loud.ts`, part: FIRST_FOUR.part },
    ]);
  });

  it("finds a word in a file's path", () => {
    const repository = repositoryOf({
      [`${OWN}/src/${LAST_FOUR.word}.ts`]: "export {};\n",
    });

    expect(foundIn(repository)).toEqual([
      { where: `${OWN}/src/${LAST_FOUR.word}.ts`, part: LAST_FOUR.part },
    ]);
  });

  it("finds a word among a binary's bytes", () => {
    const repository = repositoryOf({
      [`${OWN}/picture.webp`]: Buffer.concat([
        Buffer.from([0xff, 0x00, 0x9c]),
        Buffer.from(LAST_FOUR.word, "latin1"),
        Buffer.from([0x00, 0xfe]),
      ]),
    });

    expect(foundIn(repository)).toEqual([
      { where: `${OWN}/picture.webp`, part: LAST_FOUR.part },
    ]);
  });

  it("finds a word in a file not yet added, and passes over one git ignores", () => {
    const repository = repositoryOf({ [`${OWN}/.gitignore`]: "dist/\n" });
    write(repository, `${OWN}/new.ts`, `// ${LAST_FOUR.word}\n`);
    write(repository, `${OWN}/dist/built.js`, `// ${LAST_FOUR.word}\n`);

    expect(foundIn(repository)).toEqual([
      { where: `${OWN}/new.ts`, part: LAST_FOUR.part },
    ]);
  });

  it("finds only the first 5 letters elsewhere under frontend/, .agents/ and .github/", () => {
    const repository = repositoryOf({
      "frontend/games/other/ordinary.ts": `// ${FIRST_FOUR.word}a ${LAST_FOUR.word}\n`,
      ".agents/notes.md": `${FIRST_FIVE.word}\n`,
      ".github/workflow.yml": `# ${FIRST_FIVE.word.toUpperCase()}\n`,
      "frontend/site/page.ts": `// ${FIRST_FIVE.word}\n`,
    });

    expect(foundIn(repository)).toEqual([
      { where: ".agents/notes.md", part: FIRST_FIVE.part },
      { where: ".github/workflow.yml", part: FIRST_FIVE.part },
      { where: "frontend/site/page.ts", part: FIRST_FIVE.part },
    ]);
  });

  it("reads nothing under docs/", () => {
    const repository = repositoryOf({
      "docs/design.md": `${FIRST_FIVE.word}\n`,
    });

    expect(foundIn(repository)).toEqual([]);
  });

  it("finds a word in a commit message of the range given, and none before it", () => {
    const repository = repositoryOf({});
    commitMessage(repository, `Before the range: ${LAST_FOUR.word}`);
    commitMessage(
      repository,
      `Name it\n\nAfter the ${FIRST_FIVE.word.toUpperCase()}.`,
    );
    const commit = git(repository, "rev-parse", "--short", "HEAD").trim();

    expect(foundIn(repository, "HEAD~1..HEAD")).toEqual([
      { where: `commit ${commit}`, part: FIRST_FIVE.part },
      { where: `commit ${commit}`, part: FIRST_FOUR.part },
    ]);
  });

  it("reads no commit message without a range", () => {
    const repository = repositoryOf({});
    commitMessage(repository, LAST_FOUR.word);

    expect(foundIn(repository)).toEqual([]);
  });

  describe("run", () => {
    it("says where it found each word and fails", () => {
      const repository = repositoryOf({ [`${OWN}/a.ts`]: LAST_FOUR.word });
      const printer = recordingPrinter();

      const code = run([], {
        repository,
        workspace: join(repository, OWN),
        printer,
      });

      expect({ code, err: printer.err }).toEqual({
        code: 1,
        err: [`${OWN}/a.ts holds the kept-out name's last 4 letters.`],
      });
    });

    it("says it found none and passes", () => {
      const repository = repositoryOf({});
      const printer = recordingPrinter();

      const code = run(["--commits", "HEAD"], {
        repository,
        workspace: join(repository, OWN),
        printer,
      });

      expect({ code, out: printer.out }).toEqual({
        code: 0,
        out: ["No kept-out word found."],
      });
    });

    it("refuses a range git can't read", () => {
      const repository = repositoryOf({});
      const printer = recordingPrinter();

      const code = run(["--commits", "nowhere..HEAD"], {
        repository,
        workspace: join(repository, OWN),
        printer,
      });

      expect({ code, problem: printer.err[0]?.split("\n")[0] }).toEqual({
        code: 2,
        problem: 'git can\'t read the range "nowhere..HEAD".',
      });
    });

    it("refuses a command line it can't read", () => {
      const printer = recordingPrinter();

      const code = run(["--range"], { printer });

      expect({ code, problem: printer.err[0]?.split("\n")[0] }).toEqual({
        code: 2,
        problem: "Unknown option '--range'",
      });
    });
  });
});
