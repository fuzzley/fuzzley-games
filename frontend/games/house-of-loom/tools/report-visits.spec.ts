import { recordingPrinter } from "@fz/dev/script";
import { REPORT_API } from "../src/testing/report_api";
import {
  type PlayedTable,
  type ReportApi,
  type ReportTable,
  loadReportApi,
  run,
  summaryOf,
} from "./report-visits.mjs";

/** Returns a made-up table played: a heading's line, its rule and a row a visit played, so many of them granted. */
function playedOf(played: number, granted: number): PlayedTable {
  return {
    lines: [
      "| # |",
      "| - |",
      ...Array.from({ length: played }, (_, at) => `| ${String(at + 1)} |`),
    ],
    played,
    granted,
  };
}

/** Returns a made-up table of a kind under a heading, which plays as handed. */
function tableOf(
  heading: string,
  kind: ReportTable["kind"],
  played: PlayedTable,
): ReportTable {
  return { heading, kind, play: () => played };
}

/** Made-up tables: two of requests, each granted in full, and one of guests. */
const TABLES: readonly ReportTable[] = [
  tableOf("First", "request", playedOf(2, 2)),
  tableOf("Second", "request", playedOf(1, 1)),
  tableOf("Guests", "guest", playedOf(1, 1)),
];

/** Runs the report on a command line, over made-up tables, and returns what it printed, its code and how many times it loaded them. */
async function ran(
  args: readonly string[],
  tables: readonly ReportTable[] = TABLES,
): Promise<{
  readonly code: number;
  readonly out: readonly string[];
  readonly err: readonly string[];
  readonly loads: number;
}> {
  const printer = recordingPrinter();
  let loads = 0;
  const code = await run(args, {
    load: () => {
      loads++;
      return Promise.resolve({ tables });
    },
    print: printer.print,
    printError: printer.printError,
  });
  return { code, out: printer.out, err: printer.err, loads };
}

describe("run", () => {
  it("prints each table under its heading, then how many visits the search granted in full, and exits with 0", async () => {
    const { code, out } = await ran([]);

    expect({ code, out }).toEqual({
      code: 0,
      out: [
        "## First",
        "",
        "| # |",
        "| - |",
        "| 1 |",
        "| 2 |",
        "",
        "## Second",
        "",
        "| # |",
        "| - |",
        "| 1 |",
        "",
        "## Guests",
        "",
        "| # |",
        "| - |",
        "| 1 |",
        "",
        "3 requests played, 3 with all 3 wishes granted by the search. 1 guests played, 1 of them pleased in full.",
      ],
    });
  });

  it.each([
    ["a request", [tableOf("First", "request", playedOf(2, 1))]],
    ["a guest", [tableOf("Guests", "guest", playedOf(1, 0))]],
  ])(
    "exits with 1 where the search granted %s in none of the ways it tried",
    async (_, tables) => {
      const { code } = await ran([], tables);

      expect(code).toBe(1);
    },
  );

  it("prints the usage asked for and exits with 0, playing nothing", async () => {
    const { code, out, loads } = await ran(["--help"]);

    expect({ code, out, loads }).toEqual({
      code: 0,
      out: [expect.stringMatching(/^Usage: yarn report:visits/) as unknown],
      loads: 0,
    });
  });

  it("prints what is wrong with an option it doesn't take as an error, and exits with 2, playing nothing", async () => {
    const { code, err, loads } = await ran(["--set", "static"]);

    expect({ code, err, loads }).toEqual({
      code: 2,
      err: [expect.stringMatching(/^Unknown option '--set'/) as unknown],
      loads: 0,
    });
  });
});

describe("summaryOf", () => {
  it("adds up the visits each kind's tables played, and those the search granted in full", () => {
    const summary = summaryOf([
      { kind: "request", table: playedOf(9, 9) },
      { kind: "guest", table: playedOf(6, 5) },
      { kind: "request", table: playedOf(9, 8) },
    ]);

    expect(summary).toBe(
      "18 requests played, 17 with all 3 wishes granted by the search. 6 guests played, 5 of them pleased in full.",
    );
  });
});

describe("loadReportApi", () => {
  it("loads the game's API, of the report's type, through Vite", async () => {
    const api: ReportApi = REPORT_API;

    const loaded = await loadReportApi();

    expect(loaded.tables.map(({ heading, kind }) => [heading, kind])).toEqual(
      api.tables.map(({ heading, kind }) => [heading, kind]),
    );
  });
});
