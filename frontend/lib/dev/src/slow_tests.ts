// A Vitest reporter that names the tests that came near their time limit,
// so a test shows before it flakes on a slower or a busier machine.

import type {
  Reporter,
  TestCase,
  TestDiagnostic,
  TestModule,
  TestResult,
} from "vitest/node";
import { CONSOLE, type Env, type Printer, onCi } from "@fz/dev/script";

/** The share of its time limit past which a test is named. */
const SLOW_SHARE = 0.4;

/**
 * How many of the slowest tests a run on CI annotates. GitHub shows ten
 * warnings a step, and a step runs several workspaces' specs.
 */
const ANNOTATED = 3;

/** Holds what {@link SlowTests} reads of a test case, as Vitest reports it. */
export interface TimedTest {
  /** Its name, after the name of each suite it sits in. */
  readonly fullName: TestCase["fullName"];
  /** Its time limit, in milliseconds. */
  readonly options: Pick<TestCase["options"], "timeout">;
  /** Where its file defines it, where Vitest was asked to find out. */
  readonly location: TestCase["location"];
  /** Its file. */
  readonly module: Pick<TestModule, "moduleId" | "relativeModuleId">;
  /** Whether it passed. */
  result(): Pick<TestResult, "state">;
  /** How long it took, once it has run. */
  diagnostic(): Pick<TestDiagnostic, "duration"> | undefined;
}

/**
 * Says where {@link SlowTests} prints, and the environment that says
 * whether it runs on CI, each its own unless a spec hands it another.
 */
export interface SlowTestsIo extends Partial<Pick<Printer, "print">> {
  /** The environment it runs in, which says whether it runs on CI. */
  readonly env?: Env;
}

/** Records a test that took over {@link SLOW_SHARE} of its limit. */
interface SlowTest {
  /** Its name, after the name of each suite it sits in. */
  readonly name: string;
  /** Its file, from its workspace's folder. */
  readonly file: string;
  /** Its file's whole path, as GitHub's annotations take it. */
  readonly path: string;
  /** Its line in its file, where known. */
  readonly line?: number;
  /** How long it took, with its hooks, in milliseconds. */
  readonly durationMs: number;
  /** Its time limit, in milliseconds. */
  readonly timeoutMs: number;
}

/**
 * Names, once a run ends, each test that passed but took over 40% of its
 * time limit, the slowest share first, so a test drifting toward its limit
 * shows before it fails on a slower machine. On CI it annotates the
 * slowest few, as GitHub warnings at their lines, leaving room for the
 * failures'. It only warns, and never fails a run: a check that failed on
 * time would itself flake.
 *
 * A test's time counts its `beforeEach` and `afterEach` hooks, which its
 * limit doesn't, so one whose hooks do the heavy work shows nearer its
 * limit than it is.
 */
export class SlowTests implements Reporter {
  readonly #onCi: boolean;
  readonly #print: (line: string) => void;
  #slow: SlowTest[] = [];

  constructor({ env = process.env, print = CONSOLE.print }: SlowTestsIo = {}) {
    this.#onCi = onCi(env);
    this.#print = print;
  }

  /** Forgets the last run's tests, as a run in watch mode starts. */
  onTestRunStart(): void {
    this.#slow = [];
  }

  /** Notes a test that passed but took over 40% of its limit. */
  onTestCaseResult(test: TimedTest): void {
    const timeoutMs = test.options.timeout ?? 0;
    const durationMs = test.diagnostic()?.duration ?? 0;
    if (
      test.result().state !== "passed" ||
      timeoutMs <= 0 ||
      durationMs <= timeoutMs * SLOW_SHARE
    ) {
      return;
    }
    const line = test.location?.line;
    this.#slow.push({
      name: test.fullName,
      file: test.module.relativeModuleId,
      path: test.module.moduleId,
      ...(line === undefined ? {} : { line }),
      durationMs,
      timeoutMs,
    });
  }

  /** Prints the tests it noted, if any, and on CI annotates the slowest. */
  onTestRunEnd(): void {
    if (this.#slow.length === 0) {
      return;
    }
    const slowest = [...this.#slow].sort((a, b) => shareOf(b) - shareOf(a));
    this.#print(
      `\nSlow tests, over ${percent(SLOW_SHARE)} of their time limit, the slowest first:`,
    );
    for (const test of slowest) {
      const at =
        test.line === undefined ? test.file : `${test.file}:${test.line}`;
      this.#print(
        `  ${percent(shareOf(test)).padStart(4)}  ${timeOf(test)}  ${at}  ${test.name}`,
      );
    }
    if (this.#onCi) {
      for (const test of slowest.slice(0, ANNOTATED)) {
        this.#print(annotationOf(test));
      }
    }
  }
}

/** Returns the share of its limit a test took. */
function shareOf({ durationMs, timeoutMs }: SlowTest): number {
  return durationMs / timeoutMs;
}

/** Returns a share as a whole percentage, such as `82%`. */
function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/** Returns how long a test took of its limit, such as `4.10 s of 5 s`. */
function timeOf({ durationMs, timeoutMs }: SlowTest): string {
  return `${(durationMs / 1000).toFixed(2)} s of ${timeoutMs / 1000} s`;
}

/**
 * Returns the workflow command that has GitHub show a warning for a slow
 * test, at its line where known.
 */
function annotationOf(test: SlowTest): string {
  const where = [
    `file=${escapedProperty(test.path)}`,
    ...(test.line === undefined ? [] : [`line=${test.line}`]),
    "title=Slow test",
  ];
  const message = `${test.name} took ${timeOf(test)}, ${percent(shareOf(test))} of its time limit.`;
  return `::warning ${where.join(",")}::${escapedData(message)}`;
}

/** Returns a workflow command's message, its `%` and line breaks escaped. */
function escapedData(text: string): string {
  return text
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A");
}

/** Returns a workflow command's property, escaped as its message is, and its `:` and `,` too. */
function escapedProperty(text: string): string {
  return escapedData(text).replaceAll(":", "%3A").replaceAll(",", "%2C");
}
