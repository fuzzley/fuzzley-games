import { DevToolsConnection } from "@fz/dev/chrome";
import {
  type LayoutCheck,
  type LayoutProblem,
  PHASER_CANVAS_READY,
} from "@fz/dev/layout";
import { storedRun } from "@fz/dev/script";
import {
  WALL_FIELD,
  WALL_LAYOUT_HELPERS,
  inspectBarTitle,
  inspectComingNext,
  inspectWallField,
  keepWallState,
} from "@fz/dev/wall-layout";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import type { ScreenshotApi } from "../src/testing/script_api";
import { checkBoth, keepingRun } from "./check-layout.mjs";
import { LAYOUT_RUN, SAVED_GAME_KEY } from "./stored_run.mjs";

/** A DevTools connection whose socket is never touched when the check callback is stubbed. */
const FAKE_DEVTOOLS = new DevToolsConnection({
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
});

describe("keepingRun", () => {
  it("seeds storage with LAYOUT_RUN and records the row its wall stands on", () => {
    const { saved, stored } = storedRun(SCREENSHOT_API, LAYOUT_RUN);

    expect(keepingRun(SCREENSHOT_API)).toEqual({
      run: keepWallState,
      args: [{ [SAVED_GAME_KEY]: stored }, saved.start?.lowestRow, {}],
    });
  });

  it("throws when the kept run has no round played", () => {
    const empty: ScreenshotApi = {
      ...SCREENSHOT_API,
      keptRun: () => ({
        ...SCREENSHOT_API.keptRun(LAYOUT_RUN),
        start: null,
      }),
    };

    expect(() => keepingRun(empty)).toThrow(
      "The run kept has no round played.",
    );
  });
});

describe("checkBoth", () => {
  it("runs both waiting and taken-up wall layout passes with bar-title and Coming next inspections", async () => {
    const calls: {
      readonly devtools: DevToolsConnection;
      readonly layout: LayoutCheck<unknown[]>;
    }[] = [];

    const problems = await checkBoth(FAKE_DEVTOOLS, "http://game.test/", {
      load: () => Promise.resolve(SCREENSHOT_API),
      check: <A extends unknown[]>(
        devtools: DevToolsConnection,
        layout: LayoutCheck<A>,
      ) => {
        calls.push({ devtools, layout: layout as LayoutCheck<unknown[]> });
        const result: LayoutProblem[] =
          calls.length === 1
            ? [{ shape: "roomy", problem: "waiting issue" }]
            : [{ shape: "phone portrait", problem: "taken-up issue" }];
        return Promise.resolve(result);
      },
    });

    const shared = {
      url: "http://game.test/",
      ready: PHASER_CANVAS_READY,
      board: WALL_FIELD,
      inspect: inspectWallField,
      helpers: WALL_LAYOUT_HELPERS,
    };
    expect(WALL_LAYOUT_HELPERS).toContain(inspectBarTitle);
    expect(WALL_LAYOUT_HELPERS).toContain(inspectComingNext);
    expect(calls).toEqual([
      {
        devtools: FAKE_DEVTOOLS,
        layout: {
          ...shared,
          before: { run: keepWallState, args: [{}, null, {}] },
        },
      },
      {
        devtools: FAKE_DEVTOOLS,
        layout: {
          ...shared,
          before: keepingRun(SCREENSHOT_API),
        },
      },
    ]);
    expect(problems).toEqual([
      { shape: "roomy", problem: "waiting issue" },
      { shape: "phone portrait, a run taken up", problem: "taken-up issue" },
    ]);
  });

  it("rejects before running either layout pass if the kept run has no round played", async () => {
    let checked = false;
    const empty: ScreenshotApi = {
      ...SCREENSHOT_API,
      keptRun: () => ({
        ...SCREENSHOT_API.keptRun(LAYOUT_RUN),
        start: null,
      }),
    };

    await expect(
      checkBoth(FAKE_DEVTOOLS, "http://game.test/", {
        load: () => Promise.resolve(empty),
        check: () => {
          checked = true;
          return Promise.resolve([]);
        },
      }),
    ).rejects.toThrow("The run kept has no round played.");
    expect(checked).toBe(false);
  });
});
