import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  BUDGET_BYTES,
  BUDGET_MS,
  type GameCheck,
  REPORT_VIEWPORTS,
  type StateCodec,
  buildWithVite,
  checkGame,
  gamesTakingReports,
  issueFields,
  linkProblems,
  measuredLine,
  reportProblems,
  runReportCheck,
} from "./check_report.ts";
import type { Loading, OpenedReport, Picture } from "./check_report_page.ts";
import {
  type ChromeOptions,
  DevToolsConnection,
  type withChrome,
} from "./chrome.ts";
import { recordingPrinter } from "../cli/script.ts";
import { type Command, FakeBrowser } from "../testing/fake_browser.ts";

const VIEWPORT_1X = REPORT_VIEWPORTS[0];

const GOOD_PICTURE: Picture = {
  bytes: 80_000,
  width: 1280,
  height: 720,
  colors: 12,
  boards: [8],
};

/** Simple codec accepting states starting with `tag:` and unpacking JSON after it. */
const TEST_CODEC: StateCodec = {
  packedTag: (text) => (text.startsWith("v1:") ? "v1" : undefined),
  unpackState: (_tag, text) => Promise.resolve(JSON.parse(text.slice(3))),
};

/** Builds a valid Open GitHub issue URL carrying a title and game state. */
function issueUrl(title: string, state: string): string {
  const url = new URL("https://github.com/example/repo/issues/new");
  if (title) url.searchParams.set("title", title);
  if (state) url.searchParams.set("game-state", state);
  return url.href;
}

describe("gamesTakingReports", () => {
  let gamesDir = "";

  beforeEach(async () => {
    gamesDir = await mkdtemp(join(tmpdir(), "fz-reports-"));
  });

  afterEach(async () => {
    await rm(gamesDir, { recursive: true, force: true });
  });

  it("finds games whose non-spec TypeScript files provide BUG_REPORT_SOURCE, sorted", async () => {
    await writeFile(join(gamesDir, "README.md"), "not a folder");
    await mkdir(join(gamesDir, "zeta/src/app"), { recursive: true });
    await writeFile(
      join(gamesDir, "zeta/src/app/config.ts"),
      "export const p = { provide: BUG_REPORT_SOURCE, useValue: null };",
    );
    await mkdir(join(gamesDir, "alpha/src"), { recursive: true });
    await writeFile(
      join(gamesDir, "alpha/src/app.ts"),
      "provide: BUG_REPORT_SOURCE",
    );
    await mkdir(join(gamesDir, "only-spec/src"), { recursive: true });
    await writeFile(
      join(gamesDir, "only-spec/src/app.spec.ts"),
      "provide: BUG_REPORT_SOURCE",
    );
    await mkdir(join(gamesDir, "no-src"));

    expect(await gamesTakingReports(gamesDir)).toEqual(["alpha", "zeta"]);
  });
});

describe("issueFields and linkProblems", () => {
  it("extracts title and game-state fields, defaulting missing ones to empty strings", () => {
    expect(
      issueFields(
        "https://github.com/a/b/issues/new?title=%5BSnake%5D+&game-state=v1%3A1",
      ),
    ).toEqual({ title: "[Snake] ", state: "v1:1" });
    expect(issueFields("https://github.com/a/b/issues/new")).toEqual({
      title: "",
      state: "",
    });
  });

  it("returns no problems for a matching bracketed title and unpackable state", async () => {
    const url = issueUrl("[Snake] ", 'v1:{"score":10}');

    expect(await linkProblems(url, "Snake", TEST_CODEC)).toEqual([]);
  });

  it("reports mismatched title and missing state tag", async () => {
    const problems = await linkProblems(
      issueUrl("Wrong", "untagged"),
      "Snake",
      TEST_CODEC,
    );

    expect(problems).toEqual([
      'The issue\'s title is "Wrong", not "[Snake] ".',
      "Open GitHub's link carries no game state.",
    ]);
  });

  it("reports errors thrown while unpacking the link state", async () => {
    const problems = await linkProblems(
      issueUrl("[Snake] ", "v1:{broken"),
      "Snake",
      {
        packedTag: () => "v1",
        unpackState: () => Promise.reject(new Error("corrupt payload")),
      },
    );

    expect(problems).toEqual([
      "The link's state doesn't unpack: corrupt payload",
    ]);
  });
});

describe("measuredLine and reportProblems", () => {
  it("formats timing and largest PNG size, flagging values over budget", () => {
    const fast = measuredLine(VIEWPORT_1X, [
      { ms: 120.4, picture: { ...GOOD_PICTURE, bytes: 50_000 }, url: "" },
      { ms: 90.6, picture: { ...GOOD_PICTURE, bytes: 120_400 }, url: "" },
    ]);
    const over = measuredLine(REPORT_VIEWPORTS[1], [
      {
        ms: BUDGET_MS + 5,
        picture: { ...GOOD_PICTURE, bytes: BUDGET_BYTES + 1000 },
        url: "",
      },
    ]);
    const noPicture = measuredLine(VIEWPORT_1X, [
      { ms: 50, picture: null, url: "" },
    ]);

    expect({ fast, over, noPicture }).toEqual({
      fast: "1×: report in 120 · 91 ms, PNG 120 KB at 1280 × 720",
      over: "2×: report in 1005 ms, over the second, PNG 301 KB at 1280 × 720, over 300 KB",
      noPicture: "1×: report in 50 ms",
    });
  });

  it("reports failures, missing pictures, wrong dimensions, blank pictures, and blank canvases", () => {
    expect(reportProblems(VIEWPORT_1X, { problem: "No dialog." })).toEqual([
      "No dialog.",
    ]);
    expect(
      reportProblems(VIEWPORT_1X, { ms: 10, picture: null, url: "" }),
    ).toEqual(["The report opened with no picture."]);
    expect(
      reportProblems(VIEWPORT_1X, {
        ms: 10,
        picture: {
          width: 800,
          height: 600,
          bytes: 100,
          colors: 2,
          boards: [5, 1],
        },
        url: "",
      }),
    ).toEqual([
      "The picture is 800 × 600, not the window's 1280 × 720.",
      "The picture is blank.",
      "Canvas 2 is blank in the picture.",
    ]);
    expect(
      reportProblems(VIEWPORT_1X, { ms: 10, picture: GOOD_PICTURE, url: "" }),
    ).toEqual([]);
  });
});

describe("checkGame", () => {
  /** Returns a FakeBrowser answering `waitForGame`, `openReport`, and `loadState`. */
  function reportBrowser({
    gameShown = "",
    debugShown = "",
    reports = [
      {
        ms: 100,
        picture: GOOD_PICTURE,
        url: issueUrl("[Snake] ", 'v1:{"a":1}'),
      },
    ],
    loading = { asked: "Replace game?" },
    eventsOnNavigate = [],
  }: {
    gameShown?: string;
    debugShown?: string;
    reports?: readonly OpenedReport[];
    loading?: Loading;
    eventsOnNavigate?: readonly object[];
  } = {}): FakeBrowser {
    let reportIndex = 0;
    const debugSessions = new Set<string>();
    const browser: FakeBrowser = new FakeBrowser({
      "Page.navigate": (command: Command) => {
        if (
          String(command.params["url"]).includes("?debug") &&
          command.sessionId
        ) {
          debugSessions.add(command.sessionId);
        }
        for (const event of eventsOnNavigate) {
          browser.emit({ sessionId: command.sessionId, ...event });
        }
        return { result: {} };
      },
      "Runtime.evaluate": (command: Command) => {
        const expr = String(command.params["expression"]);
        const isDebug =
          command.sessionId !== undefined &&
          debugSessions.has(command.sessionId);
        if (expr.includes("function waitForGame")) {
          return {
            result: { result: { value: isDebug ? debugShown : gameShown } },
          };
        }
        if (expr.includes("function openReport")) {
          const reply = reports[Math.min(reportIndex, reports.length - 1)]!;
          reportIndex += 1;
          return { result: { result: { value: reply } } };
        }
        if (expr.includes("function loadState")) {
          return { result: { result: { value: loading } } };
        }
        return { result: { result: { value: null } } };
      },
    });
    return browser;
  }

  it("opens 3 reports at 1× and 2×, checks the link, and loads state back at ?debug", async () => {
    const browser = reportBrowser();

    const result = await checkGame(
      new DevToolsConnection(browser),
      "http://127.0.0.1:9113/",
      "Snake",
      TEST_CODEC,
    );

    expect(result).toEqual({
      problems: [],
      measured: [
        "1×: report in 100 · 100 · 100 ms, PNG 80 KB at 1280 × 720",
        "2×: report in 100 · 100 · 100 ms, PNG 80 KB at 1280 × 720",
        'link: state of 10 characters, loaded back at ?debug, asking "Replace game?" first',
      ],
    });
  });

  it("stops early when the game never shows and skips ?debug when no report yielded a link", async () => {
    const browser = reportBrowser({ gameShown: "The game never showed." });

    const result = await checkGame(
      new DevToolsConnection(browser),
      "http://127.0.0.1:9113/",
      "Snake",
      TEST_CODEC,
    );

    expect(result).toEqual({
      problems: [
        "At 1×: The game never showed.",
        "At 2×: The game never showed.",
      ],
      measured: [],
    });
  });

  it("records ?debug show failures and page errors from watchPage", async () => {
    const browser = reportBrowser({
      debugShown: "A board failed to draw.",
      eventsOnNavigate: [
        {
          method: "Network.requestWillBeSent",
          params: { request: { url: "https://cdn.example.com/x.js" } },
        },
        {
          method: "Runtime.exceptionThrown",
          params: { exceptionDetails: { text: "boom" } },
        },
        {
          method: "Runtime.consoleAPICalled",
          params: { type: "error", args: [{ value: "err" }] },
        },
        {
          method: "Log.entryAdded",
          params: {
            entry: {
              level: "error",
              text: "404",
              url: "http://127.0.0.1:9113/a.png",
            },
          },
        },
      ],
    });

    const result = await checkGame(
      new DevToolsConnection(browser),
      "http://127.0.0.1:9113/",
      "Snake",
      TEST_CODEC,
    );

    expect(result.problems).toContain(
      "At 1×: The page loaded from another origin: https://cdn.example.com/x.js",
    );
    expect(result.problems).toContain("At 1×: The page threw: boom");
    expect(result.problems).toContain("At 1×: The page logged an error: err");
    expect(result.problems).toContain(
      "At 1×: The browser said: 404 (http://127.0.0.1:9113/a.png)",
    );
    expect(result.problems).toContain("At ?debug: A board failed to draw.");
    expect(result.measured.at(-1)).toBe(
      "link: state of 10 characters, not loaded at ?debug",
    );
  });

  it("records loader problems returned by loadState at ?debug", async () => {
    const browser = reportBrowser({
      loading: { problem: "The loader said: Bad state", asked: null },
    });

    const result = await checkGame(
      new DevToolsConnection(browser),
      "http://127.0.0.1:9113/",
      "Snake",
      TEST_CODEC,
    );

    expect(result.problems).toEqual(["The loader said: Bad state"]);
    expect(result.measured.at(-1)).toBe(
      "link: state of 10 characters, not loaded at ?debug",
    );
  });

  it("stops opening reports on a viewport after the first failure", async () => {
    const browser = reportBrowser({
      reports: [
        { problem: "First failed." },
        { problem: "Second failed." },
        { problem: "Third failed." },
      ],
    });

    const result = await checkGame(
      new DevToolsConnection(browser),
      "http://127.0.0.1:9113/",
      "Snake",
      TEST_CODEC,
    );

    const openCalls = browser.sent.filter(
      ({ method, params }) =>
        method === "Runtime.evaluate" &&
        String(params["expression"]).includes("function openReport"),
    );
    expect({ openCalls: openCalls.length, result }).toEqual({
      openCalls: 2,
      result: {
        problems: ["At 1×: First failed.", "At 2×: Second failed."],
        measured: [],
      },
    });
  });
});

describe("buildWithVite", () => {
  let root = "";

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "fz-build-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  /** Installs a fake `node_modules/vite/bin/vite.js` script inside `root`. */
  async function writeFakeVite(script: string): Promise<void> {
    await writeFile(join(root, "package.json"), '{"name":"fake-game"}');
    await mkdir(join(root, "node_modules/vite/bin"), { recursive: true });
    await writeFile(
      join(root, "node_modules/vite/package.json"),
      '{"name":"vite"}',
    );
    await writeFile(join(root, "node_modules/vite/bin/vite.js"), script);
  }

  it("resolves when the game's vite build exits 0", async () => {
    await writeFakeVite("process.exit(process.argv[2] === 'build' ? 0 : 1);");

    await expect(buildWithVite(root)).resolves.toBeUndefined();
  });

  it("rejects asynchronously when vite cannot be resolved from root", async () => {
    await expect(buildWithVite(root)).rejects.toThrow(/vite\/package\.json/);
  });

  it("rejects with combined stdout and stderr when vite build fails", async () => {
    await writeFakeVite(
      "console.log('compiling'); console.error('broken build'); process.exit(1);",
    );

    await expect(buildWithVite(root)).rejects.toThrow(
      /The build failed:\ncompiling\nbroken build/,
    );
  });
});

describe("runReportCheck", () => {
  let gamesDir = "";
  let printer = recordingPrinter();

  beforeEach(async () => {
    gamesDir = await mkdtemp(join(tmpdir(), "fz-check-report-"));
    printer = recordingPrinter();
  });

  afterEach(async () => {
    await rm(gamesDir, { recursive: true, force: true });
  });

  /** Creates a fake game folder with optional source and built manifest. */
  async function makeGame(
    folder: string,
    {
      withSource = true,
      manifest,
    }: { withSource?: boolean; manifest?: string } = {},
  ): Promise<void> {
    if (withSource) {
      await mkdir(join(gamesDir, folder, "src"), { recursive: true });
      await writeFile(
        join(gamesDir, folder, "src/app.ts"),
        "provide: BUG_REPORT_SOURCE",
      );
    } else {
      await mkdir(join(gamesDir, folder), { recursive: true });
    }
    if (manifest !== undefined) {
      await mkdir(join(gamesDir, folder, "dist"), { recursive: true });
      await writeFile(join(gamesDir, folder, "dist/game.json"), manifest);
    }
  }

  function fakeChrome(started: ChromeOptions[] = []): typeof withChrome {
    return async (options, use) => {
      started.push(options);
      return use(new DevToolsConnection(new FakeBrowser()));
    };
  }

  it("prints usage on --help and validates --port and unknown game names", async () => {
    await makeGame("snake");

    const help = await runReportCheck({
      gamesFolder: gamesDir,
      codec: TEST_CODEC,
      args: ["--help"],
      ...printer,
    });
    const badPort = await runReportCheck({
      gamesFolder: gamesDir,
      codec: TEST_CODEC,
      args: ["--port", "0"],
      ...printer,
    });
    const hugePort = await runReportCheck({
      gamesFolder: gamesDir,
      codec: TEST_CODEC,
      args: ["--port", "70000"],
      ...printer,
    });
    const unknown = await runReportCheck({
      gamesFolder: gamesDir,
      codec: TEST_CODEC,
      args: ["nope"],
      ...printer,
    });

    expect({ help, badPort, hugePort, unknown }).toEqual({
      help: 0,
      badPort: 2,
      hugePort: 2,
      unknown: 2,
    });
    expect(printer.out.join("\n")).toContain(
      "Usage: node tools/check-report.mjs",
    );
    expect(printer.err.join("\n")).toContain(
      '--port takes a port, not "70000".',
    );
    expect(printer.err.join("\n")).toContain(
      "There is no game nope under games/.",
    );
  });

  it("exits 1 when no game provides BUG_REPORT_SOURCE", async () => {
    await makeGame("plain", { withSource: false });

    const code = await runReportCheck({
      gamesFolder: gamesDir,
      codec: TEST_CODEC,
      args: [],
      ...printer,
    });

    expect({ code, err: printer.err }).toEqual({
      code: 1,
      err: ["Found no game that provides BUG_REPORT_SOURCE."],
    });
  });

  it("builds, serves, checks, closes server, and reports holding games", async () => {
    await makeGame("snake", { manifest: '{"name":"Snake"}' });
    const built: string[] = [];
    const served: [string, number][] = [];
    let closed = 0;
    const started: ChromeOptions[] = [];

    const code = await runReportCheck({
      gamesFolder: gamesDir,
      codec: TEST_CODEC,
      args: ["--port", "9013", "--chrome", "/opt/chrome"],
      ...printer,
      runChrome: fakeChrome(started),
      buildGame: (root) => {
        built.push(root);
        return Promise.resolve();
      },
      serveGame: (root, port) => {
        served.push([root, port]);
        return Promise.resolve({
          url: `http://127.0.0.1:${String(port)}/`,
          close: () => {
            closed += 1;
            return Promise.resolve();
          },
        });
      },
      checkServed: (): Promise<GameCheck> =>
        Promise.resolve({ problems: [], measured: ["1×: ok"] }),
    });

    expect({ code, built, served, closed, started, out: printer.out }).toEqual({
      code: 0,
      built: [join(gamesDir, "snake")],
      served: [[join(gamesDir, "snake"), 9013]],
      closed: 1,
      started: [{ chrome: "/opt/chrome", name: "check-report" }],
      out: ["snake: the report holds.", "  1×: ok"],
    });
  });

  it("skips building on --built and catches invalid game.json or thrown errors per game", async () => {
    await makeGame("bad-manifest", { manifest: "{}" });
    await makeGame("failing", { manifest: '{"name":"Failing"}' });
    let buildCalls = 0;

    const code = await runReportCheck({
      gamesFolder: gamesDir,
      codec: TEST_CODEC,
      args: ["--built", "bad-manifest", "failing"],
      ...printer,
      runChrome: fakeChrome(),
      buildGame: () => {
        buildCalls += 1;
        return Promise.resolve();
      },
      serveGame: (_root, port) =>
        Promise.resolve({
          url: `http://127.0.0.1:${String(port)}/`,
          close: () => Promise.resolve(),
        }),
      checkServed: (): Promise<GameCheck> =>
        Promise.resolve({ problems: ["Blank picture."], measured: [] }),
    });

    expect({ code, buildCalls, err: printer.err, out: printer.out }).toEqual({
      code: 1,
      buildCalls: 0,
      err: [
        "bad-manifest: The build's game.json names no game.",
        "failing: Blank picture.",
      ],
      out: ["bad-manifest: the report fails.", "failing: the report fails."],
    });
  });
});
