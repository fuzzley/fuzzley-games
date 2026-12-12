// @vitest-environment jsdom
import { runInThisContext } from "node:vm";
import type { BoardBox } from "./board_page.ts";
import { DevToolsConnection, Page } from "./chrome.ts";
import {
  WALL_FIELD,
  WALL_LAYOUT_HELPERS,
  inspectBarTitle,
  inspectComingNext,
  inspectWallField,
  keepWallState,
  namedLayoutProblems,
  wallLayoutCheck,
  wallPassBefore,
} from "./wall_layout.ts";
import { FakeBrowser } from "../testing/fake_browser.ts";

/** Describes what a wall board reports on the page, null for omitted values. */
interface LaidField {
  readonly field: string | null;
  readonly room: string | null;
  readonly depth: number;
  readonly band: number | null;
  readonly lintel: number | null;
  readonly ratio: number | null;
  readonly outcome: string;
  readonly wall: number;
  readonly kept: number | null | undefined;
  readonly box: BoardBox;
}

/**
 * Computes a valid wall field layout matching `@fz/brick-wall/view/field_metrics`
 * for a canvas size, pixel ratio, and uniform margin in CSS px.
 */
function laidOut(
  width: number,
  height: number,
  ratio: number,
  margin = 24,
): LaidField {
  const columns = 9;
  const fewestRows = 11;
  const mostRows = 22;
  const bandLeast = 0.6;
  const bandMost = 1.1;
  const lintelLeast = 0.5;
  const lintelMost = 1;
  const thinnest = bandLeast + lintelLeast;
  const whole = (size: number): number => Math.floor(size + 1e-6);

  const roomX = margin;
  const roomY = margin;
  const roomWidthCss = width - 2 * margin;
  const roomHeightCss = height - 2 * margin;
  const roomWidth = Math.round(roomWidthCss * ratio);
  const roomHeight = Math.round(roomHeightCss * ratio);

  const unit = Math.max(
    1,
    whole(Math.min(roomWidth / columns, roomHeight / (fewestRows + thinnest))),
  );
  const depth = Math.min(
    mostRows,
    Math.max(fewestRows, whole(roomHeight / unit - thinnest)),
  );
  const spare = Math.max(0, roomHeight / unit - depth - thinnest);
  const toBand = Math.min(spare, bandMost - bandLeast);
  const toLintel = Math.min(spare - toBand, lintelMost - lintelLeast);
  const bandPx = whole((bandLeast + toBand) * unit);
  const lintelPx = Math.ceil((lintelLeast + toLintel) * unit - 1e-6);

  const fieldWidthCss = (columns * unit) / ratio;
  const fieldHeightCss = (depth * unit + bandPx + lintelPx) / ratio;
  const x = roomX + (roomWidthCss - fieldWidthCss) / 2;
  const y = roomY + (roomHeightCss - fieldHeightCss) / 2;
  const opensOn = depth - 2 * Math.floor((depth - 1) / 3);

  return {
    field: `${String(x)} ${String(y)} ${String(fieldWidthCss)} ${String(fieldHeightCss)}`,
    room: `${String(roomX)} ${String(roomY)} ${String(roomWidthCss)} ${String(roomHeightCss)}`,
    depth,
    band: bandPx / ratio,
    lintel: lintelPx / ratio,
    ratio,
    outcome: "ready",
    wall: opensOn,
    kept: null,
    box: {
      left: x,
      top: y,
      width: fieldWidthCss,
      height: fieldHeightCss,
      unit: unit / ratio,
    },
  };
}

/** Places a `fz-wall-board` element in the document with the given attributes. */
function lay(laid: LaidField): void {
  document.body.innerHTML = "<fz-wall-board></fz-wall-board>";
  const board = document.querySelector("fz-wall-board");
  if (!(board instanceof HTMLElement)) throw new Error("No board.");
  const attributes = {
    "data-field": laid.field,
    "data-room": laid.room,
    "data-depth": String(laid.depth),
    "data-outcome": laid.outcome,
    "data-wall": String(laid.wall),
  };
  const properties = {
    "--pixel-ratio": laid.ratio === null ? null : String(laid.ratio),
    "--band": laid.band === null ? null : `${String(laid.band)}px`,
    "--lintel": laid.lintel === null ? null : `${String(laid.lintel)}px`,
  };
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== null) board.setAttribute(name, value);
  }
  for (const [name, value] of Object.entries(properties)) {
    if (value !== null) board.style.setProperty(name, value);
  }
  if (laid.kept === undefined) Reflect.deleteProperty(window, "keptWallRow");
  else Reflect.set(window, "keptWallRow", laid.kept);
}

/** Returns what `inspectWallField` finds wrong with a laid-out field. */
function inspected(laid: LaidField): string[] {
  lay(laid);
  return inspectWallField(laid.box);
}

const UPRIGHT = laidOut(390, 700, 2);
const SIDEWAYS = laidOut(844, 340, 2);

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  Reflect.deleteProperty(window, "keptWallRow");
  Reflect.deleteProperty(window, "keptReleaseByButton");
  vi.restoreAllMocks();
});

/** Mounts a game bar title with mocked scroll/client widths. */
function layTitle(
  clientWidth: number,
  scrollWidth: number,
  hidden = false,
): void {
  const bar = document.createElement("fz-game-bar");
  bar.innerHTML = `<span class="title${hidden ? " fz-visually-hidden" : ""}">Rickaashay</span>`;
  document.body.prepend(bar);
  const title = bar.querySelector(".title");
  if (!(title instanceof HTMLElement)) throw new Error("No title.");
  vi.spyOn(title, "clientWidth", "get").mockReturnValue(clientWidth);
  vi.spyOn(title, "scrollWidth", "get").mockReturnValue(scrollWidth);
}

/**
 * Mounts a Coming next panel with mocked rects and gaps, its rows' gap in CSS
 * px, or null for none written, which the page reads as `normal`.
 */
function layComingNext({
  gap = 8,
  rowGap = 4,
  levelBottom = 100,
  box = new DOMRect(10, 108, 160, 64),
  rows = [new DOMRect(10, 108, 160, 30), new DOMRect(10, 142, 160, 30)],
  wordsTop = 180,
}: {
  gap?: number;
  rowGap?: number | null;
  levelBottom?: number;
  box?: DOMRect;
  rows?: readonly DOMRect[];
  wordsTop?: number;
} = {}): void {
  const items = rows.map(() => '<div class="row"></div>').join("");
  const rowsStyle =
    rowGap === null ? "" : ` style="row-gap: ${String(rowGap)}px"`;
  const panel = document.createElement("fz-coming-next");
  panel.style.rowGap = `${String(gap)}px`;
  panel.innerHTML = `
    <p class="name">Gatehouse</p>
    <div class="rows"${rowsStyle}>${items}</div>
    <p class="words">2 rows</p>`;
  document.body.append(panel);
  const level = panel.querySelector(".name");
  const rowsEl = panel.querySelector(".rows");
  const words = panel.querySelector(".words");
  if (
    !(level instanceof HTMLElement) ||
    !(rowsEl instanceof HTMLElement) ||
    !(words instanceof HTMLElement)
  ) {
    throw new Error("Missing Coming next elements.");
  }
  vi.spyOn(level, "getBoundingClientRect").mockReturnValue(
    new DOMRect(10, levelBottom - 20, 160, 20),
  );
  vi.spyOn(rowsEl, "getBoundingClientRect").mockReturnValue(box);
  vi.spyOn(words, "getBoundingClientRect").mockReturnValue(
    new DOMRect(10, wordsTop, 160, 20),
  );
  [...rowsEl.children].forEach((child, index) => {
    const rect = rows[index];
    if (rect) {
      vi.spyOn(child, "getBoundingClientRect").mockReturnValue(rect);
    }
  });
}

describe("inspectBarTitle", () => {
  it("finds nothing wrong when the title fits", () => {
    layTitle(120, 120);

    expect(inspectBarTitle()).toEqual([]);
  });

  it("ignores a visually hidden title", () => {
    layTitle(1, 120, true);

    expect(inspectBarTitle()).toEqual([]);
  });

  it("reports when the bar cuts the game's name short", () => {
    layTitle(80, 112);

    expect(inspectBarTitle()).toEqual([
      "The bar cuts the game's name short: 80 of its 112 CSS px show.",
    ]);
  });
});

describe("inspectComingNext", () => {
  it("finds nothing wrong when rows fit cleanly between the level name and words", () => {
    layComingNext();

    expect(inspectComingNext()).toEqual([]);
  });

  it("allows up to one row plus rowGap of space above when rows overflow horizontally", () => {
    // 2nd row overflows to the right of box; 1st row sits 34px below level+gap (= 30 + 4).
    layComingNext({
      gap: 0,
      rowGap: 4,
      levelBottom: 100,
      box: new DOMRect(10, 100, 160, 70),
      rows: [new DOMRect(10, 134, 160, 30), new DOMRect(200, 134, 160, 30)],
      wordsTop: 164,
    });

    expect(inspectComingNext()).toEqual([]);
  });

  it("reports space above exceeding one row plus rowGap when rows overflow horizontally", () => {
    // 1st row sits 35px below level+gap (> 30 + 4).
    layComingNext({
      gap: 0,
      rowGap: 4,
      levelBottom: 100,
      box: new DOMRect(10, 100, 160, 70),
      rows: [new DOMRect(10, 135, 160, 30), new DOMRect(200, 135, 160, 30)],
      wordsTop: 165,
    });

    expect(inspectComingNext()).toEqual([
      "Coming next leaves 35 CSS px empty between the level's name and its wall's picture.",
    ]);
  });

  it("allows a row's height of space above rows with no gap written between them, when rows overflow horizontally", () => {
    // 1st row sits 30px below level+gap (= 30 + 0, the page reading no gap as `normal`).
    layComingNext({
      gap: 0,
      rowGap: null,
      levelBottom: 100,
      box: new DOMRect(10, 100, 160, 70),
      rows: [new DOMRect(10, 130, 160, 30), new DOMRect(200, 130, 160, 30)],
      wordsTop: 160,
    });

    expect(inspectComingNext()).toEqual([]);
  });

  it("reports space above exceeding a row's height over rows with no gap written between them, when rows overflow horizontally", () => {
    // 1st row sits 31px below level+gap (> 30 + 0).
    layComingNext({
      gap: 0,
      rowGap: null,
      levelBottom: 100,
      box: new DOMRect(10, 100, 160, 70),
      rows: [new DOMRect(10, 131, 160, 30), new DOMRect(200, 131, 160, 30)],
      wordsTop: 161,
    });

    expect(inspectComingNext()).toEqual([
      "Coming next leaves 31 CSS px empty between the level's name and its wall's picture.",
    ]);
  });

  it("reports the space above the rows that show, not above their box, where the box stands low under the level's name", () => {
    // The box's head is 40px below level+gap, its 1st row's 50px (> 30 + 4).
    layComingNext({
      gap: 0,
      rowGap: 4,
      levelBottom: 100,
      box: new DOMRect(10, 140, 160, 70),
      rows: [new DOMRect(10, 150, 160, 30), new DOMRect(200, 150, 160, 30)],
      wordsTop: 180,
    });

    expect(inspectComingNext()).toEqual([
      "Coming next leaves 50 CSS px empty between the level's name and its wall's picture.",
    ]);
  });

  it("reports a row cut in two at the head of its box", () => {
    layComingNext({
      rows: [new DOMRect(10, 100, 160, 30), new DOMRect(10, 134, 160, 30)],
      wordsTop: 172,
    });

    expect(inspectComingNext()).toEqual([
      "Coming next cuts a row of its wall's picture in two.",
    ]);
  });

  it("reports a row cut in two at the foot of its box", () => {
    layComingNext({
      box: new DOMRect(10, 108, 160, 50),
      rows: [new DOMRect(10, 108, 160, 30), new DOMRect(10, 142, 160, 30)],
    });

    expect(inspectComingNext()).toContain(
      "Coming next cuts a row of its wall's picture in two.",
    );
  });

  it("finds nothing wrong with a panel with no rows waiting to picture, however much space it leaves", () => {
    layComingNext({ levelBottom: 80, rows: [], wordsTop: 200 });

    expect(inspectComingNext()).toEqual([]);
  });

  it("reports extra space above or below the wall's picture", () => {
    layComingNext({
      levelBottom: 80,
      wordsTop: 200,
    });

    expect(inspectComingNext()).toEqual([
      "Coming next leaves 20 CSS px empty between the level's name and its wall's picture.",
      "Coming next leaves 20 CSS px empty between its wall's picture and the words under it.",
    ]);
  });
});

describe("inspectWallField", () => {
  it.each([
    ["roomy", laidOut(1280, 700, 2)],
    ["a phone held upright", UPRIGHT],
    ["a phone on its side", SIDEWAYS],
    [
      "a small phone on its side, at 1× and a compact margin",
      laidOut(480, 320, 1, 12),
    ],
  ])(
    "finds nothing wrong with a valid field, %s, waiting on the row its level opens on",
    (_shape, laid) => {
      expect(inspected(laid)).toEqual([]);
    },
  );

  it("says a field deeper than its room asks for", () => {
    expect(inspected({ ...UPRIGHT, depth: 17 })).toContain(
      "The field is 17 rows deep, where its room asks for 16.",
    );
  });

  it("says a unit other than its room's", () => {
    const box = { ...UPRIGHT.box, unit: 39 };

    expect(inspected({ ...UPRIGHT, box })).toEqual([
      "The field's unit is 78 device px, where its room, 684 × 1304, asks for 76.",
    ]);
  });

  it("says a unit under 24 CSS px", () => {
    const box = { ...SIDEWAYS.box, unit: 23 };

    expect(inspected({ ...SIDEWAYS, box })).toContain(
      "The field's unit is 23 CSS px, under 24.",
    );
  });

  it("returns bar and Coming next problems without field errors when no board box is given", () => {
    lay({ ...UPRIGHT, field: null });
    layTitle(80, 112);
    layComingNext({ wordsTop: 200 });

    expect(inspectWallField()).toEqual([
      "The bar cuts the game's name short: 80 of its 112 CSS px show.",
      "Coming next leaves 20 CSS px empty between its wall's picture and the words under it.",
    ]);
  });

  it("reports bar and Coming next problems alongside a valid field", () => {
    lay(UPRIGHT);
    layTitle(80, 112);
    layComingNext({ levelBottom: 80 });

    expect(inspectWallField(UPRIGHT.box)).toEqual([
      "The bar cuts the game's name short: 80 of its 112 CSS px show.",
      "Coming next leaves 20 CSS px empty between the level's name and its wall's picture.",
    ]);
  });

  it.each([
    ["--pixel-ratio", { ratio: null }],
    ["data-room", { room: null }],
  ])(
    "leaves missing %s to the board/deck inspections while still checking unit floor",
    (_unsaid, unsaid) => {
      const box = { ...SIDEWAYS.box, unit: 23 };

      expect(inspected({ ...SIDEWAYS, ...unsaid, box })).toEqual([
        "The field's unit is 23 CSS px, under 24.",
      ]);
    },
  );

  it.each([
    [{ band: null }, "fz-wall-board gives no --band."],
    [{ lintel: null }, "fz-wall-board gives no --lintel."],
  ])("says a band or a lintel unsaid, %j", (unsaid, problem) => {
    expect(inspected({ ...UPRIGHT, ...unsaid })).toEqual([problem]);
  });

  it.each([
    [
      { band: 24 },
      "The floor's band is 48 device px, where the field's room asks for 50.",
    ],
    [
      { lintel: 20 },
      "The lintel is 40 device px, where the field's room asks for 38.",
    ],
  ])("says a band or a lintel other than its room's, %j", (wrong, problem) => {
    expect(inspected({ ...UPRIGHT, ...wrong })).toEqual([problem]);
  });

  it("says a field that runs out of its room", () => {
    expect(inspected({ ...UPRIGHT, field: "12 24 342 652" })).toEqual([
      "The field runs out of its room.",
    ]);
  });

  it("says a field deeper than 11 rows that leaves 9 device px of its room's width", () => {
    expect(inspected({ ...UPRIGHT, field: "26.25 24 337.5 652" })).toEqual([
      "The field, 16 rows deep, leaves 9 device px of its room's width.",
    ]);
  });

  it("says a field 11 rows deep that leaves a device pixel of its room's height per unit", () => {
    expect(inspected({ ...SIDEWAYS, field: "314 30.5 216 285.5" })).toEqual([
      "The field, 11 rows deep, leaves 13 device px of its room's height.",
    ]);
  });

  it("says when nothing recorded which run the page shows", () => {
    expect(inspected({ ...UPRIGHT, kept: undefined })).toEqual([
      "Nothing said which run the page shows.",
    ]);
  });

  it("accepts a paused run whose wall stands on its kept row", () => {
    expect(
      inspected({ ...UPRIGHT, kept: 4, outcome: "paused", wall: 4 }),
    ).toEqual([]);
  });

  it.each([
    [
      { kept: 4, outcome: "ready", wall: 4 },
      "The run kept isn't taken up paused: it is ready.",
    ],
    [
      { kept: 4, outcome: "paused", wall: 6 },
      "The wall stands on row 6, where the run kept it on 4.",
    ],
    [
      { outcome: "playing" },
      "The level doesn't wait for its first shot: it is playing.",
    ],
    [
      { wall: 5 },
      "The wall stands on row 5, where a level 16 rows deep opens on 6.",
    ],
  ])("rejects wall state mismatch %j", (patch, expected) => {
    expect(inspected({ ...UPRIGHT, ...patch })).toEqual([expected]);
  });
});

describe("keepWallState, wallPassBefore, namedLayoutProblems and wallLayoutCheck", () => {
  it("seeds localStorage, keptWallRow and optional window flags", () => {
    const before = wallPassBefore({
      stored: { "wall-game": '{"score":1}', "wall-settings": '{"v":1}' },
      wallRow: 4,
      flags: { keptReleaseByButton: true },
    });

    before.run(...before.args);

    const row: unknown = Reflect.get(window, "keptWallRow");
    const flag: unknown = Reflect.get(window, "keptReleaseByButton");
    expect({
      game: localStorage.getItem("wall-game"),
      settings: localStorage.getItem("wall-settings"),
      row,
      flag,
    }).toEqual({
      game: '{"score":1}',
      settings: '{"v":1}',
      row: 4,
      flag: true,
    });
  });

  it("defaults optional stored entries and flags to empty in wallPassBefore", () => {
    const before = wallPassBefore({ wallRow: null });

    before.run(...before.args);

    expect({
      args: before.args,
      row: Reflect.get(window, "keptWallRow") as unknown,
      storageLength: localStorage.length,
    }).toEqual({
      args: [{}, null, {}],
      row: null,
      storageLength: 0,
    });
  });

  it("defaults flags to empty when keepWallState is called directly without them", () => {
    keepWallState({ "wall-game": "{}" }, 3);

    expect({
      game: localStorage.getItem("wall-game"),
      row: Reflect.get(window, "keptWallRow") as unknown,
    }).toEqual({ game: "{}", row: 3 });
  });

  it("appends pass names to each layout problem's shape", () => {
    expect(
      namedLayoutProblems(
        [{ shape: "roomy", problem: "Scrolled." }],
        "a run taken up",
      ),
    ).toEqual([{ shape: "roomy, a run taken up", problem: "Scrolled." }]);
  });

  it("builds a wall LayoutCheck with WALL_FIELD and WALL_LAYOUT_HELPERS", () => {
    const check = wallLayoutCheck("http://127.0.0.1:9013/", {
      readyTimeoutMs: 15_000,
    });

    expect(check).toEqual({
      url: "http://127.0.0.1:9013/",
      ready: 'fz-phaser-canvas[data-state="ready"]',
      board: WALL_FIELD,
      inspect: inspectWallField,
      helpers: WALL_LAYOUT_HELPERS,
      readyTimeoutMs: 15_000,
    });
  });

  it("merges and deduplicates custom helpers when wrapping inspectWallField", () => {
    function extraHelper(): string {
      return "extra";
    }
    const customInspect = (): string[] => [];

    const check = wallLayoutCheck("http://127.0.0.1:9013/", {
      inspect: customInspect,
      helpers: [inspectWallField, extraHelper],
    });

    expect(check.helpers).toEqual([
      ...WALL_LAYOUT_HELPERS,
      inspectWallField,
      extraHelper,
    ]);
  });

  it("runs inspectWallField serialized with WALL_LAYOUT_HELPERS in a clean page scope", async () => {
    lay(UPRIGHT);
    const check = wallLayoutCheck("http://127.0.0.1:9013/");
    const browser = new FakeBrowser();
    const page = new Page(new DevToolsConnection(browser), "page");
    await page.evaluateWith(check.helpers ?? [], check.inspect, UPRIGHT.box);
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );

    const problems = runInThisContext(expression) as string[];

    expect(problems).toEqual([]);
  });

  it("includes inspectWallField in helpers when a custom inspect wraps it, and executes serialized over DevTools", async () => {
    lay(UPRIGHT);
    // Built from source as Node passes an .mjs script's function (without Vitest's SSR import rewrite).
    const customInspect = runInThisContext(`(function customInspect(box) {
      const problems = inspectWallField(box);
      if (Reflect.get(window, "keptReleaseByButton") === true) {
        problems.push("Checked custom flag.");
      }
      return problems;
    })`) as (box?: BoardBox) => string[];
    Reflect.set(window, "keptReleaseByButton", true);
    const check = wallLayoutCheck("http://127.0.0.1:9013/", {
      inspect: customInspect,
    });

    const browser = new FakeBrowser();
    const page = new Page(new DevToolsConnection(browser), "page");
    await page.evaluateWith(check.helpers ?? [], check.inspect, UPRIGHT.box);
    const expression = String(
      browser.last("Runtime.evaluate")?.params["expression"],
    );

    const problems = runInThisContext(expression) as string[];

    expect(check.helpers).toContain(inspectWallField);
    expect(problems).toEqual(["Checked custom flag."]);
  });
});
