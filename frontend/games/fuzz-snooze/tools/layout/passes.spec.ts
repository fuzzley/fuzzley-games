import { DevToolsConnection, Page } from "@fz/dev/chrome";
import {
  type LayoutProblem,
  PHASER_CANVAS_READY,
  SHAPES,
  SMALLEST,
  dispatchPhaserKey,
} from "@fz/dev/layout";
import { SKY_HEIGHT, SKY_WIDTH } from "../../src/rules/field/sky";
import { SCREENSHOT_API } from "../../src/testing/screenshot_api";
import { TOUCH_WAYS } from "../../src/view/input/touch";
import { storedBest, storedGame } from "../stored_game.mjs";
import { bringTo } from "./bring_to.mjs";
import { INSPECT_HELPERS, inspectPage } from "./inspect_page.mjs";
import {
  BARE_BOARD,
  BOARD,
  LONG_GAME,
  PASSES,
  type Pass,
  SETTINGS,
  checkEach,
  checkOf,
  mostOf,
  storedFor,
} from "./passes.mjs";
import { STAND } from "./testing/stands";

/** A socket to no browser, which answers nothing. */
const SILENT = {
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
};

const FAKE_DEVTOOLS = new DevToolsConnection(SILENT);

/** Where the build is served, as the specs have it. */
const URL = "http://localhost:4173/";

it("inspects the sky at the rules' size", () => {
  expect([BOARD.across, BOARD.down]).toEqual([SKY_WIDTH, SKY_HEIGHT]);
});

it("checks what stands around the sky once in each way to slide by touch", () => {
  const ways = PASSES.filter(({ stand }) => stand.dialog === null).map(
    ({ stand }) => stand.way,
  );

  expect(ways.sort()).toEqual([...TOUCH_WAYS].sort());
});

/** A pass of the check that slides by Drag, with no best score and no game under way kept. */
const PASS: Pass = {
  name: "Drag",
  best: false,
  game: null,
  presses: ["Play"],
  ready: "app-line p",
  stand: STAND,
};

describe("storedFor()", () => {
  it("keeps nothing for a new player, who slides by Drag", () => {
    expect(storedFor(SCREENSHOT_API, PASS)).toEqual({});
  });

  it("keeps another way where the game keeps its settings, under their version", () => {
    const pass: Pass = { ...PASS, stand: { ...STAND, way: "buttons" } };

    expect(storedFor(SCREENSHOT_API, pass)).toEqual({
      [SETTINGS.key]: '{"version":1,"way":"buttons"}',
    });
  });

  it("keeps a long game's score as the best, where the pass has one", () => {
    expect(storedFor(SCREENSHOT_API, { ...PASS, best: true })).toEqual(
      storedBest(SCREENSHOT_API, LONG_GAME.score),
    );
  });

  it("keeps the game where the page takes it up from", () => {
    const { key, stored } = storedGame(SCREENSHOT_API, "landing");

    expect(storedFor(SCREENSHOT_API, { ...PASS, game: "landing" })).toEqual({
      [key]: stored,
    });
  });
});

describe("mostOf()", () => {
  it.each([
    { best: false, figures: ["999,990", "99"] },
    { best: true, figures: ["999,990", "99", "999,990"] },
  ])(
    "has a long game's figures and every wave's line shown, a best score: $best",
    ({ best, figures }) => {
      expect(mostOf(SCREENSHOT_API, { ...PASS, best })).toEqual({
        figures,
        lines: SCREENSHOT_API.waveLines,
      });
    },
  );
});

describe("checkOf()", () => {
  it("checks a pass's page once it stands as the pass has it", () => {
    const pass: Pass = { ...PASS, stand: { ...STAND, card: "Paused" } };

    expect(checkOf(URL, SCREENSHOT_API, pass)).toEqual({
      url: URL,
      ready: pass.ready,
      board: BOARD,
      inspect: inspectPage,
      helpers: INSPECT_HELPERS,
      before: {
        run: bringTo,
        args: [
          storedFor(SCREENSHOT_API, pass),
          { stand: pass.stand, most: mostOf(SCREENSHOT_API, pass) },
          pass.presses,
          PHASER_CANVAS_READY,
        ],
        helpers: [dispatchPhaserKey],
      },
    });
  });

  it("holds the ring to the sky where no card shows", () => {
    expect(checkOf(URL, SCREENSHOT_API, PASS).board).toBe(BARE_BOARD);
  });

  it("leaves out the sky under a dialog", () => {
    const dialog = { title: "Game over", scrolls: false };
    const pass: Pass = { ...PASS, stand: { ...STAND, dialog } };

    expect(checkOf(URL, SCREENSHOT_API, pass)).not.toHaveProperty("board");
  });

  it("has a player do on the page what the pass does", () => {
    const act = (): Promise<void> => Promise.resolve();

    expect(checkOf(URL, SCREENSHOT_API, { ...PASS, act }).act).toBe(act);
  });
});

it("presses Escape on the card of an ended game, which only its buttons close", async () => {
  const devtools = new DevToolsConnection(SILENT);
  const sent = vi.spyOn(devtools, "send").mockResolvedValue({});
  const ended = PASSES.find(({ stand }) => stand.dialog?.title === "Game over");

  await ended?.act?.(new Page(devtools, "page"));

  const pressed = sent.mock.calls.map(([method, params]) => [method, params]);
  expect(pressed).toMatchObject([
    ["Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape" }],
    ["Input.dispatchKeyEvent", { type: "keyUp", key: "Escape" }],
  ]);
});

describe("checkEach()", () => {
  it("checks every pass at each shape and turn, or at each shape for a dialog, and names each shape for the pass it found a problem in", async () => {
    const ran: { at: string; check: unknown }[] = [];
    /** Returns a problem found at the roomy window, named by how many checks have run. */
    const found = (): Promise<LayoutProblem[]> =>
      Promise.resolve([{ shape: "roomy", problem: String(ran.length) }]);

    const problems = await checkEach(FAKE_DEVTOOLS, URL, {
      load: () => Promise.resolve(SCREENSHOT_API),
      checkShapesAndTurns: (_, check) => {
        ran.push({ at: "every shape and turn", check });
        return found();
      },
      checkShapes: (_, check, shapes = []) => {
        ran.push({ at: shapes.map(({ name }) => name).join(), check });
        return found();
      },
    });

    const everyShape = [...SHAPES, SMALLEST].map(({ name }) => name).join();
    expect({ ran, problems }).toEqual({
      ran: PASSES.map((pass) => ({
        at: pass.stand.dialog === null ? "every shape and turn" : everyShape,
        check: checkOf(URL, SCREENSHOT_API, pass),
      })),
      problems: PASSES.map(({ name }, at) => ({
        shape: `roomy, ${name}`,
        problem: String(at + 1),
      })),
    });
  });
});
