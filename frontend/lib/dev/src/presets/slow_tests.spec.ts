import { recordingPrinter } from "../cli/script.ts";
import { SlowTests, type SlowTestsIo, type TimedTest } from "./slow_tests.ts";

/** The folder a workspace's specs run from. */
const ROOT = "/games/breaker";

/** What a test is, for a fake of one: each part a passing test's unless given. */
interface FakeTest {
  readonly name?: string;
  readonly file?: string;
  readonly line?: number;
  readonly state?: ReturnType<TimedTest["result"]>["state"];
  /** How long it took, or nothing for a test that never ran. */
  readonly durationMs?: number;
  /** Its time limit, or null for none, as Vitest gives a suite. */
  readonly timeoutMs?: number | null;
}

/** Returns a test case as Vitest reports one, as far as the reporter reads it. */
function timedTest({
  name = "Board > deals a card",
  file = "src/board.spec.ts",
  line,
  state = "passed",
  durationMs,
  timeoutMs = 5000,
}: FakeTest): TimedTest {
  return {
    fullName: name,
    options: { timeout: timeoutMs ?? undefined },
    location: line === undefined ? undefined : { line, column: 3 },
    module: { moduleId: `${ROOT}/${file}`, relativeModuleId: file },
    result: () => ({ state }),
    diagnostic: () =>
      durationMs === undefined ? undefined : { duration: durationMs },
  };
}

/**
 * Returns what a reporter prints over one run of the tests, in an
 * environment off CI unless given one.
 */
function reported(
  tests: readonly FakeTest[],
  io: Omit<SlowTestsIo, "print"> = { env: {} },
): readonly string[] {
  const printer = recordingPrinter();
  const reporter = new SlowTests({ ...io, print: printer.print });
  reporter.onTestRunStart();
  for (const test of tests) {
    reporter.onTestCaseResult(timedTest(test));
  }
  reporter.onTestRunEnd();
  return printer.out;
}

/** Returns the lines that annotate a slow test for GitHub. */
function annotations(lines: readonly string[]): string[] {
  return lines.filter((line) => line.startsWith("::"));
}

describe("SlowTests", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prints nothing where no test took over 40% of its limit", () => {
    const lines = reported([
      { durationMs: 2000 },
      { durationMs: 12 },
      { durationMs: 11_000, timeoutMs: 30_000 },
    ]);

    expect(lines).toEqual([]);
  });

  it("names each test over 40% of its own limit, the slowest share first, with its time, its limit and where it is", () => {
    const lines = reported([
      { name: "Board > deals a card", line: 12, durationMs: 2100 },
      { durationMs: 1000 },
      {
        name: "Level > plays",
        file: "src/level.spec.ts",
        line: 40,
        durationMs: 4100,
      },
      {
        name: "Waves > all",
        file: "src/waves.spec.ts",
        line: 7,
        durationMs: 15_000,
        timeoutMs: 30_000,
      },
    ]);

    expect(lines).toEqual([
      "\nSlow tests, over 40% of their time limit, the slowest first:",
      "   82%  4.10 s of 5 s  src/level.spec.ts:40  Level > plays",
      "   50%  15.00 s of 30 s  src/waves.spec.ts:7  Waves > all",
      "   42%  2.10 s of 5 s  src/board.spec.ts:12  Board > deals a card",
    ]);
  });

  it("names a test whose line Vitest wasn't asked for by its file alone", () => {
    const lines = reported([{ durationMs: 3000 }]);

    expect(lines.at(-1)).toBe(
      "   60%  3.00 s of 5 s  src/board.spec.ts  Board > deals a card",
    );
  });

  it.each<[string, FakeTest]>([
    [
      "failed, whose failure says enough",
      { state: "failed", durationMs: 5001 },
    ],
    ["was skipped", { state: "skipped" }],
    ["has a time limit of nothing", { durationMs: 9000, timeoutMs: 0 }],
    ["has no time limit", { durationMs: 9000, timeoutMs: null }],
  ])("leaves out a test that %s", (_, test) => {
    const lines = reported([test]);

    expect(lines).toEqual([]);
  });

  it("forgets one run's tests when the next starts, as in watch mode", () => {
    const printer = recordingPrinter();
    const reporter = new SlowTests({ env: {}, print: printer.print });
    reporter.onTestRunStart();
    reporter.onTestCaseResult(timedTest({ durationMs: 4000 }));
    reporter.onTestRunStart();
    reporter.onTestCaseResult(
      timedTest({ name: "Level > plays", durationMs: 3000 }),
    );

    reporter.onTestRunEnd();

    expect(printer.out.slice(1)).toEqual([
      "   60%  3.00 s of 5 s  src/board.spec.ts  Level > plays",
    ]);
  });

  it("annotates none off CI", () => {
    const lines = reported([{ line: 12, durationMs: 4000 }]);

    expect(annotations(lines)).toEqual([]);
  });

  it("annotates on CI the three slowest, as GitHub warnings at their lines, after the list", () => {
    const lines = reported(
      [2100, 4900, 2500, 3000, 4000].map((durationMs, i) => ({
        name: `Test ${i}`,
        line: 10 + i,
        durationMs,
      })),
      { env: { CI: "true" } },
    );

    expect(lines.slice(-4)).toEqual([
      "   42%  2.10 s of 5 s  src/board.spec.ts:10  Test 0",
      `::warning file=${ROOT}/src/board.spec.ts,line=11,title=Slow test::Test 1 took 4.90 s of 5 s, 98%25 of its time limit.`,
      `::warning file=${ROOT}/src/board.spec.ts,line=14,title=Slow test::Test 4 took 4.00 s of 5 s, 80%25 of its time limit.`,
      `::warning file=${ROOT}/src/board.spec.ts,line=13,title=Slow test::Test 3 took 3.00 s of 5 s, 60%25 of its time limit.`,
    ]);
  });

  it("annotates a test whose line is unknown at its file", () => {
    const lines = reported([{ durationMs: 4000 }], { env: { CI: "true" } });

    expect(annotations(lines)).toEqual([
      `::warning file=${ROOT}/src/board.spec.ts,title=Slow test::Board > deals a card took 4.00 s of 5 s, 80%25 of its time limit.`,
    ]);
  });

  it("escapes what GitHub would read as the end of a property or of the message", () => {
    const lines = reported(
      [
        {
          name: "keeps 100%\r\nof it",
          file: "src/a:b,c.spec.ts",
          line: 3,
          durationMs: 4000,
        },
      ],
      { env: { CI: "true" } },
    );

    expect(annotations(lines)).toEqual([
      `::warning file=${ROOT}/src/a%3Ab%2Cc.spec.ts,line=3,title=Slow test::keeps 100%25%0D%0Aof it took 4.00 s of 5 s, 80%25 of its time limit.`,
    ]);
  });

  it("reads CI from the process unless handed an environment", () => {
    vi.stubEnv("CI", "true");

    const lines = reported([{ durationMs: 4000 }], {});

    expect(annotations(lines)).toHaveLength(1);
  });
});
