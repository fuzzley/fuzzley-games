import { type Server, createServer } from "node:http";
import { join } from "node:path";
import { THEME_STORAGE_KEY } from "@fz/style/themes";
import {
  PHASER_CANVAS_FAILED,
  PHASER_CANVAS_SETTLED,
  type PhaserPageState,
} from "./board_page.ts";
import {
  type ChromeOptions,
  DevToolsConnection,
  Page,
  type withChrome,
} from "./chrome.ts";
import type { Settled } from "./layout_page.ts";
import {
  type ScreenshotRequest,
  type ScreenshotScript,
  type SiteImageOptions,
  type WrittenImage,
  keepShot,
  runScreenshotScript,
  setUpPage,
  settled,
  takenUpBoard,
  type writeSiteImages,
} from "./screenshots.ts";
import { recordingPrinter } from "../cli/script.ts";
import {
  type Answer,
  FakeBrowser,
  type Reply,
} from "../testing/fake_browser.ts";

/** Returns a page of a fake browser that answers a function run in it as given. */
function pageAnswering(evaluate: Reply): { page: Page; browser: FakeBrowser } {
  const browser = new FakeBrowser({ "Runtime.evaluate": evaluate });
  return {
    page: new Page(new DevToolsConnection(browser), "page"),
    browser,
  };
}

describe("setUpPage", () => {
  it("sets the page up before its own scripts, the palette under the games' key", async () => {
    const { page, browser } = pageAnswering({ result: { result: {} } });
    const setup = { theme: "casino", seed: 7 };

    await setUpPage(page, setup);

    const source = String(
      browser.last("Page.addScriptToEvaluateOnNewDocument")?.params["source"],
    );
    expect(source).toMatch(
      new RegExp(
        `^\\(function preparePage[^]*\\)\\(\\.\\.\\.${escaped(JSON.stringify([setup, THEME_STORAGE_KEY]))}\\)$`,
      ),
    );
  });
});

/** Returns text a `RegExp` matches as it is. */
function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Returns a fake page's answer to a wait that came to an outcome. */
function settledAs(outcome: Settled["outcome"]): Answer {
  return { result: { result: { value: { outcome, ms: 500, frames: 30 } } } };
}

describe("settled", () => {
  it("waits in the page for the selector to match, before a board's failure, as long as it is given, and says it did", async () => {
    const { page, browser } = pageAnswering(settledAs("ready"));

    const drawn = await settled(page, "main.ready", 500);

    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );
    expect({ drawn, expression }).toEqual({
      drawn: true,
      expression: expect.stringMatching(
        new RegExp(
          `^\\(function settle[^]*\\)\\(\\.\\.\\.${escaped(
            JSON.stringify([
              "main.ready",
              PHASER_CANVAS_FAILED,
              { ms: 500, frames: 30, capMs: 1500 },
            ]),
          )}\\)$`,
        ),
      ) as unknown,
    });
  });

  it.each<Settled["outcome"]>(["timeout", "failed"])(
    "says the page didn't settle where its wait came to %s",
    async (outcome) => {
      const { page } = pageAnswering(settledAs(outcome));

      expect(await settled(page, "main.ready", 500)).toBe(false);
    },
  );

  it("throws what else went wrong in the page", async () => {
    const { page } = pageAnswering({
      result: {
        result: {},
        exceptionDetails: {
          text: "Uncaught (in promise)",
          exception: { description: "TypeError: document.fonts is undefined" },
        },
      },
    });

    await expect(settled(page, "main.ready", 500)).rejects.toThrow(
      "TypeError: document.fonts is undefined",
    );
  });
});

describe("takenUpBoard", () => {
  /** A board drawn with Phaser, named as no game names its own. */
  const PITCH = {
    name: "pitch",
    element: "app-pitch",
    drawnAt: "data-pitch",
  };

  /** Where the scene drew the pitch on the page, in CSS px. */
  const DRAWN = { left: 40, top: 60, width: 520, height: 600 };

  /** The page of a run taken up, paused at its score, its pitch drawn. */
  const TAKEN_UP: PhaserPageState = {
    state: "ready",
    outcome: "paused",
    score: "1,250",
    board: DRAWN,
  };

  /**
   * Returns a page of a fake browser that settles, and describes itself as
   * given, and the browser.
   */
  function pageShowing(shown: Partial<PhaserPageState>): {
    page: Page;
    browser: FakeBrowser;
  } {
    return pageAnswering((command) => {
      const expression = String(command.params["expression"]);
      const value = expression.includes("function describePhaserPage")
        ? { ...TAKEN_UP, ...shown }
        : { outcome: "ready", ms: 100, frames: 6 };
      return { result: { result: { value } } };
    });
  }

  it("returns where the board lies once its run is taken up, paused at its score", async () => {
    const { page } = pageShowing({});

    expect(await takenUpBoard(page, PITCH, "1,250")).toEqual(DRAWN);
  });

  it("waits for the canvas to settle, then describes the page, by the board's element and attribute", async () => {
    const { page, browser } = pageShowing({});

    await takenUpBoard(page, PITCH, "1,250");

    const expressions = browser.sent
      .filter(({ method }) => method === "Runtime.evaluate")
      .map(({ params }) => String(params["expression"]));
    expect(expressions).toEqual([
      expect.stringContaining(
        `(...${JSON.stringify([
          PHASER_CANVAS_SETTLED,
          PHASER_CANVAS_FAILED,
          { ms: 20_000, frames: 1200, capMs: 60_000 },
        ])})`,
      ) as unknown,
      expect.stringMatching(
        new RegExp(
          `function readRect[^]*function describePhaserPage[^]*${escaped(JSON.stringify([PITCH]))}`,
        ),
      ) as unknown,
    ]);
  });

  it.each<[string, Partial<PhaserPageState>, string]>([
    ["didn't draw", { state: "failed" }, "the pitch did not draw"],
    ["isn't paused", { outcome: "playing" }, "the run was not taken up"],
    ["reads another score", { score: "0" }, "the score reads 0"],
    ["doesn't say where it lies", { board: null }, "the pitch is missing"],
  ])(
    "says why it can't be shot where the board %s",
    async (_, shown, problem) => {
      const { page } = pageShowing(shown);

      expect(await takenUpBoard(page, PITCH, "1,250")).toEqual({
        problem,
      });
    },
  );
});

describe("keepShot", () => {
  /** The part of the capture the shot's thumbnail keeps, in capture pixels. */
  const BOARD = { left: 0, top: 100, width: 1280, height: 620 };

  /** A shot of a page, its capture no image, since nothing is written. */
  const SHOT = {
    png: Buffer.from("capture"),
    thumbRegion: BOARD,
    says: "Took up the run.",
  };

  /** What a stand-in for `writeSiteImages()` was asked to write. */
  interface Asked {
    readonly capture: string | Buffer;
    readonly folder: string;
    readonly options: SiteImageOptions | undefined;
  }

  /**
   * Returns a stand-in for `writeSiteImages()`, which writes nothing, says
   * it did with the thumbnail and the preview as given, and keeps what it
   * was asked to write.
   */
  function writing(
    thumb: WrittenImage,
    preview: WrittenImage,
    asked: Asked[] = [],
  ): typeof writeSiteImages {
    return (capture, folder, options) => {
      asked.push({ capture, folder, options });
      return Promise.resolve(
        new Map([
          ["thumb.webp", thumb],
          ["preview.webp", preview],
        ]),
      );
    };
  }

  it("writes the site's images of a shot into the folder, the thumbnail cropped to its region, and says what it shows and what it did with each", async () => {
    const asked: Asked[] = [];
    const printer = recordingPrinter();

    const code = await keepShot(SHOT, "kept", printer, {
      write: writing(
        { kept: false, bytes: 20 * 1024, moved: undefined },
        { kept: true, bytes: 300 * 1024, moved: 3 },
        asked,
      ),
    });

    expect({ code, out: printer.out, err: printer.err, asked }).toEqual({
      code: 0,
      out: [
        "Took up the run.",
        "thumb.webp: 20 KB",
        "preview.webp: kept, moved at most 3 of 255",
      ],
      err: [],
      asked: [
        { capture: SHOT.png, folder: "kept", options: { thumbRegion: BOARD } },
      ],
    });
  });

  it("writes every image of a shot when forced, and says how large each is", async () => {
    const asked: Asked[] = [];
    const printer = recordingPrinter();
    const written = { kept: false, bytes: 2048, moved: undefined } as const;

    await keepShot(SHOT, "forced", printer, {
      force: true,
      write: writing(written, written, asked),
    });

    expect({
      out: printer.out,
      forced: asked.map((a) => a.options?.force),
    }).toEqual({
      out: ["Took up the run.", "thumb.webp: 2 KB", "preview.webp: 2 KB"],
      forced: [true],
    });
  });

  it("says why a shot was missed, writes nothing, and fails", async () => {
    const asked: Asked[] = [];
    const written = { kept: false, bytes: 2048, moved: undefined } as const;
    const printer = recordingPrinter();

    const code = await keepShot(
      { problem: "the board did not draw" },
      "missed",
      printer,
      { write: writing(written, written, asked) },
    );

    expect({ code, out: printer.out, err: printer.err, asked }).toEqual({
      code: 1,
      out: [],
      err: ["Not captured: the board did not draw."],
      asked: [],
    });
  });
});

/** Starts a server on a spare port of 127.0.0.1, and returns its address. */
async function listening(server: Server): Promise<string> {
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  return `http://127.0.0.1:${String(typeof address === "object" && address ? address.port : 0)}/`;
}

/** Stops a server, dropping the connections it never answered. */
async function stopped(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}

describe("runScreenshotScript", () => {
  const server = createServer((_, response) => {
    response.end("The game");
  });
  // Takes each request and never answers it.
  const silent = createServer(() => {});
  // Let go once it holds a port, so nothing holds that port: a connection
  // to it is refused at once, where one to port 9 may hang.
  const shut = createServer();
  let url = "";
  let silentUrl = "";
  let shutUrl = "";

  beforeAll(async () => {
    [url, silentUrl, shutUrl] = await Promise.all([
      listening(server),
      listening(silent),
      listening(shut),
    ]);
    await stopped(shut);
  });

  afterAll(async () => {
    await Promise.all([stopped(server), stopped(silent)]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Returns a script for a game, whose capture keeps what it is asked for and returns a code. */
  function script(
    changes: Partial<ScreenshotScript> = {},
    asked: ScreenshotRequest[] = [],
    code = 0,
  ): ScreenshotScript {
    return {
      game: "Snake",
      root: join("games", "snake"),
      port: 9003,
      capture: (_devtools, request, { print }) => {
        asked.push(request);
        print("Took up the run.");
        return Promise.resolve(code);
      },
      ...changes,
    };
  }

  /** Returns a stand-in for Chrome that keeps the options it was started with. */
  function fakeChrome(started: ChromeOptions[] = []): typeof withChrome {
    return async (options, use) => {
      started.push(options);
      return use(new DevToolsConnection(new FakeBrowser({})));
    };
  }

  /**
   * Returns a stand-in for the network, which says nothing answers at any
   * address, and keeps each address it was asked about.
   */
  function nothingAnswers(asked: string[]): (url: string) => Promise<boolean> {
    return (address) => {
      asked.push(address);
      return Promise.resolve(false);
    };
  }

  /**
   * Runs a script on a command line, and returns its code, what it printed
   * and the Chromes it started. It asks the network whether a server
   * answers unless given what to ask.
   */
  async function ran(
    args: readonly string[],
    of: ScreenshotScript = script(),
    answers?: (url: string) => Promise<boolean>,
  ): Promise<{
    code: number;
    out: readonly string[];
    err: readonly string[];
    started: ChromeOptions[];
  }> {
    const started: ChromeOptions[] = [];
    const printer = recordingPrinter();
    const code = await runScreenshotScript(of, {
      args,
      runChrome: fakeChrome(started),
      answers,
      ...printer,
    });
    return { code, out: printer.out, err: printer.err, started };
  }

  it("starts the Chrome the command line names, its profile named for the game's folder, and returns what the capture returns", async () => {
    const result = await ran(
      ["--url", url, "--chrome", "/opt/chrome"],
      script({}, [], 1),
    );

    expect(result).toEqual({
      code: 1,
      out: ["Took up the run."],
      err: [],
      started: [{ chrome: "/opt/chrome", name: "snake" }],
    });
  });

  it("hands the capture the server's address, and no names", async () => {
    const asked: ScreenshotRequest[] = [];

    await ran(["--url", url], script({}, asked));

    expect(asked).toEqual([{ url, names: [], force: false }]);
  });

  it("tells the capture to write every image for --force", async () => {
    const asked: ScreenshotRequest[] = [];

    await ran(["--url", url, "--force"], script({}, asked));

    expect(asked).toEqual([{ url, names: [], force: true }]);
  });

  it("hands the names after the options to a script that takes them", async () => {
    const asked: ScreenshotRequest[] = [];

    await ran(
      ["--url", url, "klondike", "spider"],
      script({ nameLabel: "game id" }, asked),
    );

    expect(asked).toEqual([
      { url, names: ["klondike", "spider"], force: false },
    ]);
  });

  it("prints its usage for --help, the game's own server its default, and starts no Chrome", async () => {
    expect(await ran(["--help"])).toEqual({
      code: 0,
      out: [
        `Usage: yarn capture:screenshots [options]

Captures the screenshots the site shows of Snake from a running server.

  --url <url>      The server (default: http://localhost:9003/)
  --chrome <path>  The Chrome to run (default: $CHROME_PATH, or the usual
                   install location)
  --force          Write every image, even one that looks unchanged
  -h, --help       Show this message`,
      ],
      err: [],
      started: [],
    });
  });

  it("breaks what its usage says it captures into lines of 78 columns at most", async () => {
    const { out } = await ran(["--help"], script({ game: "Asteroid Breaker" }));

    expect(out[0]?.split("\n").slice(2, 4)).toEqual([
      "Captures the screenshots the site shows of Asteroid Breaker from a running",
      "server.",
    ]);
  });

  it("says in its usage what a script that takes names captures, and the names it takes", async () => {
    const about =
      "Captures each game's rules-page screenshot from the running dev server, or only the games named.";

    const { out } = await ran(["-h"], script({ nameLabel: "game id", about }));

    expect(out[0]?.split("\n").slice(0, 4)).toEqual([
      "Usage: yarn capture:screenshots [options] [game id ...]",
      "",
      "Captures each game's rules-page screenshot from the running dev server, or",
      "only the games named.",
    ]);
  });

  it.each([
    [["--port", "9003"], "Unknown option '--port'"],
    [["--url"], "Option '--url <value>' argument missing"],
    [["klondike"], "Unexpected argument 'klondike'"],
    [
      ["--url", "localhost:9003"],
      `--url takes an http or https address, not "localhost:9003".`,
    ],
  ])(
    "prints what is wrong with %j, a blank line and the usage as an error, and exits with 2, before Chrome starts",
    async (args, problem) => {
      const { code, out, err, started } = await ran(args);

      expect({ code, out, started }).toEqual({ code: 2, out: [], started: [] });
      expect(err.join("\n")).toMatch(
        new RegExp(
          `^${escaped(problem)}[^]*\\n\\nUsage: yarn capture:screenshots`,
        ),
      );
    },
  );

  it("exits with 1 when nothing answers at the server, saying so, before Chrome starts", async () => {
    const asked: string[] = [];

    const result = await ran(["--url", url], script(), nothingAnswers(asked));

    expect({ result, asked }).toEqual({
      result: {
        code: 1,
        out: [],
        err: [`Nothing answers at ${url}; start the game with yarn dev.`],
        started: [],
      },
      asked: [url],
    });
  });

  it("finds nothing answers, on the network, at a port no server holds", async () => {
    expect(await ran(["--url", shutUrl])).toEqual({
      code: 1,
      out: [],
      err: [`Nothing answers at ${shutUrl}; start the game with yarn dev.`],
      started: [],
    });
  });

  it("gives up on a server that doesn't answer within five seconds, before Chrome starts", async () => {
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    const waited: number[] = [];
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
      waited.push(ms);
      return timeout(10);
    });

    const result = await ran(["--url", silentUrl]);

    expect({ result, waited }).toEqual({
      result: {
        code: 1,
        out: [],
        err: [`Nothing answers at ${silentUrl}; start the game with yarn dev.`],
        started: [],
      },
      waited: [5000],
    });
  });

  it("asks the game's own server by default", async () => {
    const asked: string[] = [];

    await ran([], script(), nothingAnswers(asked));

    expect(asked).toEqual(["http://localhost:9003/"]);
  });
});
