import { join } from "node:path";
import { DevToolsConnection, type Page, type Viewport } from "@fz/dev/chrome";
import { recordingPrinter } from "@fz/dev/script";
import {
  SCREENSHOT_VIEWPORT,
  type WrittenImage,
  siteImagesFolder,
  thumbRegionAround,
} from "@fz/dev/screenshots";
import { restoreRun } from "../src/rules/saved_run";
import {
  RUN,
  SCRIPT,
  STATS,
  capture,
  captureScreenshots,
} from "./capture-screenshots.mjs";

const FAKE_PNG = Buffer.from("fake-png");
const DRAWN_BOARD = { left: 200, top: 80, width: 600, height: 600 };

/** Records what `capture()` asks of a page and returns the board state given. */
interface RecordedPage {
  readonly page: Page;
  readonly setups: readonly unknown[];
  readonly urls: readonly string[];
  readonly boards: readonly unknown[];
  readonly screenshotCalls: () => number;
}

/**
 * Returns a fake `Page` answering the calls `capture()` makes through
 * `@fz/dev/screenshots`, with the board description `shown`.
 */
function makeFakePage(shown: Record<string, unknown>): RecordedPage {
  const setups: unknown[] = [];
  const urls: string[] = [];
  const boards: unknown[] = [];
  let screenshots = 0;
  const fake = {
    beforeLoad: (_fn: unknown, setup: unknown): Promise<void> => {
      setups.push(setup);
      return Promise.resolve();
    },
    navigate: (url: string): Promise<void> => {
      urls.push(url);
      return Promise.resolve();
    },
    evaluateFor: (): Promise<{ outcome: string }> =>
      Promise.resolve({ outcome: "ready" }),
    evaluateWith: (
      _helpers: unknown,
      _fn: unknown,
      board: unknown,
    ): Promise<Record<string, unknown>> => {
      boards.push(board);
      return Promise.resolve(shown);
    },
    screenshot: (): Promise<Buffer> => {
      screenshots++;
      return Promise.resolve(FAKE_PNG);
    },
  };
  // Only the five Page methods called by setUpPage(), navigate(), takenUpBoard(), and screenshot() are exercised.
  return {
    page: fake as unknown as Page,
    setups,
    urls,
    boards,
    screenshotCalls: () => screenshots,
  };
}

const FAKE_DEVTOOLS = new DevToolsConnection({
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
});

describe("capture-screenshots", () => {
  it("seeds a version-1 saved run and stats that Snake's rules restore cleanly", () => {
    const restored = restoreRun(RUN, 1);

    expect({ runVersion: RUN.version, statsVersion: STATS.version }).toEqual({
      runVersion: 1,
      statsVersion: 1,
    });
    expect(restored).toMatchObject({
      eaten: 12,
      speed: "normal",
      heading: "right",
      outcome: "paused",
      steps: 164,
    });
  });

  it("captures the page with the paused run and thumbnail region", async () => {
    const recorded = makeFakePage({
      state: "ready",
      outcome: "paused",
      score: "12",
      board: DRAWN_BOARD,
    });

    const shot = await capture(recorded.page, "http://localhost:9003/");

    expect(recorded.urls).toEqual(["http://localhost:9003/"]);
    expect(recorded.boards).toEqual([
      { name: "board", element: "app-board", drawnAt: "data-board" },
    ]);
    expect(recorded.setups).toEqual([
      {
        theme: "casino",
        stored: {
          "snake-game": JSON.stringify(RUN),
          "snake-stats": JSON.stringify(STATS),
        },
      },
    ]);
    expect(shot).toEqual({
      png: FAKE_PNG,
      thumbRegion: thumbRegionAround(DRAWN_BOARD, SCREENSHOT_VIEWPORT),
      says: "Took up the run, paused with a score of 12.",
    });
  });

  it("reports a problem without taking a screenshot when the board misses", async () => {
    const recorded = makeFakePage({
      state: "failed",
      outcome: null,
      score: null,
      board: null,
    });

    const result = await capture(recorded.page, "http://localhost:9003/");

    expect(result).toEqual({ problem: "the board did not draw" });
    expect(recorded.screenshotCalls()).toBe(0);
  });

  it("opens the screenshot viewport, writes into Snake's site images folder and returns 0", async () => {
    const recorded = makeFakePage({
      state: "ready",
      outcome: "paused",
      score: "12",
      board: DRAWN_BOARD,
    });
    const printer = recordingPrinter();
    const opened: { devtools: DevToolsConnection; viewport: Viewport }[] = [];
    const written: { folder: string; force: boolean | undefined }[] = [];

    const code = await captureScreenshots(
      FAKE_DEVTOOLS,
      { url: "http://localhost:9003/", force: true },
      printer,
      {
        openPage: async (devtools, viewport, use) => {
          opened.push({ devtools, viewport });
          return use(recorded.page);
        },
        write: (_png, folder, options) => {
          written.push({ folder, force: options?.force });
          const image: WrittenImage = {
            kept: false,
            bytes: 1024,
            moved: undefined,
          };
          return Promise.resolve(new Map([["preview.webp", image]]));
        },
      },
    );

    expect(code).toBe(0);
    expect(opened).toEqual([
      { devtools: FAKE_DEVTOOLS, viewport: SCREENSHOT_VIEWPORT },
    ]);
    expect(written).toEqual([
      {
        folder: siteImagesFolder(join(import.meta.dirname, ".."), "snake"),
        force: true,
      },
    ]);
    expect(printer.err).toEqual([]);
    expect(printer.out[0]).toBe("Took up the run, paused with a score of 12.");
  });

  it("prints the problem and returns 1 when the capture misses", async () => {
    const recorded = makeFakePage({
      state: "ready",
      outcome: "ready",
      score: "0",
      board: DRAWN_BOARD,
    });
    const printer = recordingPrinter();

    const code = await captureScreenshots(
      FAKE_DEVTOOLS,
      { url: "http://localhost:9003/", force: false },
      printer,
      {
        openPage: async (_devtools, _viewport, use) => use(recorded.page),
      },
    );

    expect(code).toBe(1);
    expect(printer.out).toEqual([]);
    expect(printer.err).toEqual(["Not captured: the run was not taken up."]);
  });

  it("targets Snake on port 9003 and wires captureScreenshots", () => {
    expect(SCRIPT).toMatchObject({
      game: "Snake",
      port: 9003,
      capture: captureScreenshots,
    });
  });
});
