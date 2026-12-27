import { join } from "node:path";
import { DevToolsConnection } from "@fz/dev/chrome";
import {
  type LayoutCheck,
  type LayoutProblem,
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
} from "@fz/dev/layout";
import { SKY_HEIGHT, SKY_WIDTH } from "../src/rules/field/sky";
import {
  BOARD,
  LAYOUT_SCRIPT,
  checkFuzzSnoozeLayout,
  inspectNothingMore,
} from "./check-layout.mjs";

const FAKE_DEVTOOLS = new DevToolsConnection({
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
});

describe("check-layout", () => {
  it("inspects the sky at the rules' size", () => {
    expect([BOARD.across, BOARD.down]).toEqual([SKY_WIDTH, SKY_HEIGHT]);
  });

  it("checks the sky once the canvas is ready, and hands back what it finds", async () => {
    const runs: { devtools: DevToolsConnection; check: LayoutCheck }[] = [];
    const found: LayoutProblem[] = [{ shape: "roomy", problem: "scrolled" }];
    const runCheck = (
      devtools: DevToolsConnection,
      check: LayoutCheck,
    ): Promise<LayoutProblem[]> => {
      runs.push({ devtools, check });
      return Promise.resolve(found);
    };

    const problems = await checkFuzzSnoozeLayout(
      FAKE_DEVTOOLS,
      "http://localhost:4173/",
      runCheck,
    );

    expect({ runs, problems }).toEqual({
      runs: [
        {
          devtools: FAKE_DEVTOOLS,
          check: {
            url: "http://localhost:4173/",
            ready: PHASER_CANVAS_READY,
            board: BOARD,
            inspect: inspectNothingMore,
          },
        },
      ],
      problems: found,
    });
  });

  it("names the game, its folder, the check it runs and where its layout holds", () => {
    expect(LAYOUT_SCRIPT).toEqual({
      game: "Fuzz Snooze",
      root: join(import.meta.dirname, ".."),
      check: checkFuzzSnoozeLayout,
      holds: `at each shape and turn: ${PHASER_CHECKED_AT}`,
    });
  });
});
