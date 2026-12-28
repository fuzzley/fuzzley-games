// @vitest-environment jsdom
import { join } from "node:path";
import { DevToolsConnection } from "@fz/dev/chrome";
import {
  type BoardBox,
  type LayoutProblem,
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  SHAPES,
  SMALLEST,
  clickResumeButton,
  liesInside,
  liesOver,
  pressPhaserKey,
  shapesAt,
} from "@fz/dev/layout";
import type { PlayEvent } from "../src/rules/play/events";
import { playOf } from "../src/rules/play/play";
import { lineOf } from "../src/rules/run/describe";
import { readSavedGame } from "../src/rules/run/saved_game";
import { PINNED_TIMING } from "../src/rules/timing";
import { TOUCH_NAMES as SHELL_TOUCH_NAMES } from "../src/app/settings/touch_names";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import {
  BOARD,
  LAYOUT_SCRIPT,
  LINE,
  LINE_BOARD,
  SETTINGS,
  TOUCH_NAMES,
  TOUCH_WAYS,
  type TouchWay,
  checkEach,
  inspectPage,
  keepGameAndDrop,
  keepTouch,
  leastSquare,
  lineCheck,
  openingCheck,
  settingsOf,
} from "./check-layout.mjs";
import { storedGame } from "./stored_game.mjs";

const FAKE_DEVTOOLS = new DevToolsConnection({
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
});

/** Where the build is served, as the specs have it. */
const URL = "http://localhost:4173/";

/** A board of squares 40 CSS px, between rails of 6 over a floor of 4, laid 20 CSS px in from the canvas's top left corner, the canvas at the window's. */
const BOX: BoardBox = { left: 20, top: 20, width: 332, height: 644, unit: 40 };

/** Describes a page as the inspection reads it, each rectangle as Chrome measures it. */
interface Laid {
  /** The window's width and height, in CSS px. */
  readonly window: readonly [width: number, height: number];
  /** The way to play by touch the touch buttons say the page plays by, or none, for Swipe, which shows none. */
  readonly shownTouch: TouchWay | null;
  /** Where the sky and the tray lie on the canvas, as the board writes it in `data-squares`, or not at all. */
  readonly squares: readonly number[] | null;
  readonly canvas: DOMRect;
  readonly pocket: DOMRect | null;
  readonly shake: DOMRect;
  /** Each touch button. */
  readonly moves: readonly DOMRect[];
  /** Each Waiting shown, and whether it stands in the bar. */
  readonly waiting: readonly DOMRect[];
  readonly waitingInBar: boolean;
  readonly bar: DOMRect;
  /** The card over the board, or none. */
  readonly card: DOMRect | null;
  /** The line under the board, its words and where it lies, or none. */
  readonly line: { readonly says: string; readonly at: DOMRect } | null;
}

/** A page laid out as the check asks: a phone upright, its squares 40 CSS px inside the board and the canvas, its card over the board's middle, Pocket and Shake 56 tall under the board, Waiting beside them in the bar, and no line. */
const LAID: Laid = {
  window: [390, 844],
  shownTouch: null,
  squares: [26, 20, 320, 640],
  canvas: new DOMRect(0, 0, 390, 700),
  pocket: new DOMRect(12, 716, 179, 56),
  shake: new DOMRect(199, 716, 179, 56),
  moves: [],
  waiting: [new DOMRect(100, 790, 200, 40)],
  waitingInBar: true,
  bar: new DOMRect(0, 784, 390, 60),
  card: new DOMRect(40, 280, 310, 120),
  line: null,
};

/** Measures an element as Chrome would. */
function measure(element: Element | null, rect: DOMRect): void {
  if (element) vi.spyOn(element, "getBoundingClientRect").mockReturnValue(rect);
}

/** Returns what the page's script kept on the window under a name. */
function keptOnWindow(name: string): unknown {
  return Reflect.get(window, name) as unknown;
}

/**
 * Lays a page out in the document, in its window, the room its cards show
 * in as large as the canvas, and says which way to play by touch, and which
 * words for the line, the check kept, where it kept any.
 */
function lay(laid: Laid, kept: { touch?: TouchWay; line?: string } = {}): void {
  const { x, y, width, height } = { x: 20, y: 20, width: 332, height: 644 };
  const squares = laid.squares
    ? ` data-squares="${laid.squares.join(" ")}"`
    : "";
  const moves = laid.shownTouch
    ? `<div class="moves" data-touch="${laid.shownTouch}">${'<button aria-label="Move left"></button>'.repeat(laid.moves.length)}</div>`
    : "";
  const waiting = "<app-waiting></app-waiting>".repeat(laid.waiting.length);
  document.body.innerHTML = `
    <app-board data-board="${String(x)} ${String(y)} ${String(width)} ${String(height)}"${squares}>
      <fz-phaser-canvas><canvas></canvas></fz-phaser-canvas>
      <div class="ring">${laid.line ? `<p class="line">${laid.line.says}</p>` : ""}</div>
      <div class="cards">${laid.card ? '<app-board-card><div class="card"></div></app-board-card>' : ""}</div>
    </app-board>
    <app-controls>
      ${laid.waitingInBar ? "" : waiting}
      ${laid.pocket ? '<button class="pocket" aria-label="Pocket, empty"><span class="word">Pocket</span></button>' : ""}
      <button class="shake" aria-label="Shake ready"><span class="word">Shake</span></button>
      ${moves}
    </app-controls>
    <fz-game-bar><header class="bar">${laid.waitingInBar ? waiting : ""}</header></fz-game-bar>`;
  measure(document.querySelector("canvas"), laid.canvas);
  measure(document.querySelector(".cards"), laid.canvas);
  measure(document.querySelector(".pocket"), laid.pocket ?? new DOMRect());
  measure(document.querySelector(".shake"), laid.shake);
  document.querySelectorAll(".moves button").forEach((button, index) => {
    measure(button, laid.moves[index] ?? new DOMRect());
  });
  document.querySelectorAll("app-waiting").forEach((crowd, index) => {
    measure(crowd, laid.waiting[index] ?? new DOMRect());
  });
  measure(document.querySelector(".bar"), laid.bar);
  measure(document.querySelector(".card"), laid.card ?? new DOMRect());
  const line = document.querySelector(".line");
  if (laid.line) measure(line, laid.line.at);
  vi.stubGlobal("innerWidth", laid.window[0]);
  vi.stubGlobal("innerHeight", laid.window[1]);
  if (kept.touch) Reflect.set(window, "keptTouch", kept.touch);
  if (kept.line) Reflect.set(window, "keptLine", kept.line);
}

afterEach(() => {
  Reflect.deleteProperty(window, "keptTouch");
  Reflect.deleteProperty(window, "keptLine");
  localStorage.clear();
});

describe("leastSquare()", () => {
  it.each(
    SHAPES.filter(({ name }) => ["roomy", "phone portrait"].includes(name)),
  )(
    "is the design's 26 in the $name window, in each way to play by touch",
    ({ viewport: { width, height } }) => {
      expect(
        TOUCH_WAYS.map((touch) => leastSquare(width, height, touch)),
      ).toEqual([26, 26, 26]);
    },
  );

  it.each([
    [844, 390, [21, 21, 21]],
    [375, 553, [18, 14, 14]],
    [568, 320, [16, 16, 16]],
    [320, 480, [14, 10, 10]],
  ])(
    "is the largest whole pixel the board keeps in a window %i × %i, by Swipe, Tap a column and Buttons",
    (width, height, floors) => {
      expect(
        TOUCH_WAYS.map((touch) => leastSquare(width, height, touch)),
      ).toEqual(floors);
    },
  );
});

describe("TOUCH_WAYS and TOUCH_NAMES", () => {
  it("copy the shell's ways to play by touch and their names", () => {
    expect({ ways: TOUCH_WAYS, names: TOUCH_NAMES }).toEqual({
      ways: Object.keys(SHELL_TOUCH_NAMES),
      names: SHELL_TOUCH_NAMES,
    });
  });
});

describe("settingsOf()", () => {
  it("keeps no settings for Swipe, which a new player plays by", () => {
    expect(settingsOf("swipe")).toBeNull();
  });

  it("keeps a way to play by touch under the version the shell reads settings at", () => {
    expect(JSON.parse(settingsOf("buttons") ?? "null")).toEqual({
      version: SETTINGS.version,
      touch: "buttons",
    });
  });
});

describe("inspectPage()", () => {
  it("finds nothing wrong with a page laid out as the check asks", () => {
    lay(LAID);

    expect(inspectPage(BOX)).toEqual([]);
  });

  it("finds a page playing by another way to play by touch than the check kept", () => {
    lay(LAID, { touch: "buttons" });

    expect(inspectPage(BOX)).toEqual([
      "The page plays by swipe, where the check kept buttons.",
    ]);
  });

  it("finds a board that doesn't say where its squares lie", () => {
    lay({ ...LAID, squares: null });

    expect(inspectPage(BOX)).toEqual([
      "app-board doesn't say where the squares lie (data-squares).",
    ]);
  });

  it("finds squares short of the rules' rows", () => {
    lay({ ...LAID, squares: [26, 20, 320, 600] });

    expect(inspectPage(BOX)).toEqual([
      "The squares are 320 by 600 CSS px, not 8 squares by 16.",
    ]);
  });

  it("finds squares that run off the board", () => {
    lay({ ...LAID, squares: [40, 30, 320, 640] });

    expect(inspectPage(BOX)).toEqual(["The squares run off the board."]);
  });

  it("finds squares that run off the canvas", () => {
    lay({ ...LAID, canvas: new DOMRect(0, 0, 390, 600) });

    expect(inspectPage(BOX)).toEqual(["The squares run off the canvas."]);
  });

  it("finds squares under the floor the window and the way to play by touch give", () => {
    lay(
      {
        ...LAID,
        window: [320, 480],
        shownTouch: "buttons",
        squares: [26, 20, 72, 144],
        moves: [new DOMRect(12, 351, 296, 57)],
        waiting: [new DOMRect(12, 245, 296, 34)],
        waitingInBar: false,
        pocket: new DOMRect(12, 287, 144, 56),
        shake: new DOMRect(164, 287, 144, 56),
        card: new DOMRect(20, 40, 280, 100),
      },
      { touch: "buttons" },
    );

    expect(inspectPage({ ...BOX, height: 144 })).toEqual([
      "A square is 9 CSS px, under 10.",
    ]);
  });

  it("finds Pocket missing", () => {
    lay({ ...LAID, pocket: null });

    expect(inspectPage(BOX)).toEqual(["Pocket is missing."]);
  });

  it("finds a control shorter than a thumb needs, or out of the window, by its name", () => {
    lay(
      {
        ...LAID,
        shownTouch: "tap",
        shake: new DOMRect(199, 716, 179, 44),
        moves: [new DOMRect(12, 800, 366, 56)],
      },
      { touch: "tap" },
    );

    expect(inspectPage(BOX)).toEqual([
      "Shake ready is 44 CSS px tall, under 56.",
      "Move left runs out of the window.",
    ]);
  });

  it("finds Waiting shown twice", () => {
    lay({
      ...LAID,
      waiting: [new DOMRect(100, 790, 200, 40), new DOMRect(12, 674, 366, 34)],
    });

    expect(inspectPage(BOX)).toEqual(["Waiting shows 2 times, not once."]);
  });

  it("finds Waiting running out of the bar", () => {
    lay({ ...LAID, waiting: [new DOMRect(300, 790, 200, 40)] });

    expect(inspectPage(BOX)).toEqual(["Waiting runs out of the bar."]);
  });

  it.each([
    ["under the board", new DOMRect(12, 670, 366, 34)],
    ["beside it", new DOMRect(0, 100, 18, 80)],
  ])("finds nothing wrong with Waiting with the controls %s", (_where, at) => {
    lay({ ...LAID, waiting: [at], waitingInBar: false });

    expect(inspectPage(BOX)).toEqual([]);
  });

  it("finds Waiting with the controls out of the window", () => {
    lay({
      ...LAID,
      waiting: [new DOMRect(12, 830, 366, 34)],
      waitingInBar: false,
    });

    expect(inspectPage(BOX)).toEqual(["Waiting runs out of the window."]);
  });

  it("finds Waiting with the controls over the board", () => {
    lay({
      ...LAID,
      waiting: [new DOMRect(12, 600, 366, 34)],
      waitingInBar: false,
    });

    expect(inspectPage(BOX)).toEqual([
      "Waiting lies neither under the board nor beside it.",
    ]);
  });

  it("finds the card missing as the game opens", () => {
    lay({ ...LAID, card: null });

    expect(inspectPage(BOX)).toEqual(["The card over the board is missing."]);
  });

  it("finds the card running out of the room around the board", () => {
    lay({ ...LAID, card: new DOMRect(-12, 280, 300, 120) });

    expect(inspectPage(BOX)).toEqual([
      "The card runs out of the room around the board.",
    ]);
  });

  it("finds the card out of the room around the board where the board has none", () => {
    lay(LAID);
    const room = document.querySelector(".cards");
    room?.replaceWith(...room.childNodes);

    expect(inspectPage(BOX)).toEqual([
      "The card runs out of the room around the board.",
    ]);
  });

  it("finds nothing wrong with a card wider than the board, inside the room around it", () => {
    lay({ ...LAID, card: new DOMRect(4, 280, 382, 120) });

    expect(inspectPage(BOX)).toEqual([]);
  });

  it("finds the card's middle off the board", () => {
    lay({ ...LAID, card: new DOMRect(356, 300, 30, 40) });

    expect(inspectPage(BOX)).toEqual(["The card's middle lies off the board."]);
  });

  it("finds nothing wrong with no card as the game goes on, where the check kept the line", () => {
    lay(
      {
        ...LAID,
        card: null,
        line: { says: LINE, at: new DOMRect(110, 674, 150, 18) },
      },
      { line: LINE },
    );

    expect(inspectPage(BOX)).toEqual([]);
  });

  it("finds nothing wrong with the line the check kept, under the board and under nothing", () => {
    lay(
      { ...LAID, line: { says: LINE, at: new DOMRect(110, 674, 150, 18) } },
      { line: LINE },
    );

    expect(inspectPage(BOX)).toEqual([]);
  });

  it("finds the line saying other words than the check kept", () => {
    lay(
      {
        ...LAID,
        line: { says: "Shake ready", at: new DOMRect(110, 674, 150, 18) },
      },
      { line: LINE },
    );

    expect(inspectPage(BOX)).toEqual([
      `The line under the board says "Shake ready", not "${LINE}".`,
    ]);
  });

  it("finds the line the check kept missing", () => {
    lay(LAID, { line: LINE });

    expect(inspectPage(BOX)).toEqual([
      `The line under the board doesn't say "${LINE}".`,
    ]);
  });

  it("finds the line out of the window", () => {
    lay({ ...LAID, line: { says: LINE, at: new DOMRect(300, 674, 150, 18) } });

    expect(inspectPage(BOX)).toEqual([
      "The line under the board runs out of the window.",
    ]);
  });

  it("finds the line over the board", () => {
    lay({ ...LAID, line: { says: LINE, at: new DOMRect(110, 650, 150, 18) } });

    expect(inspectPage(BOX)).toEqual([
      "The line under the board lies over the board.",
    ]);
  });

  it.each([
    ["Pocket, empty", { pocket: new DOMRect(110, 680, 100, 56) }, {}],
    [
      "Waiting",
      { waiting: [new DOMRect(110, 680, 100, 34)], waitingInBar: false },
      {},
    ],
    [
      "The bar",
      {
        bar: new DOMRect(0, 680, 390, 164),
        waiting: [new DOMRect(100, 790, 200, 40)],
      },
      {},
    ],
    ["The card", { card: new DOMRect(110, 600, 150, 90) }, {}],
    [
      "Move left",
      { shownTouch: "buttons", moves: [new DOMRect(110, 680, 60, 56)] },
      { touch: "buttons" },
    ],
  ] satisfies [string, Partial<Laid>, { touch?: TouchWay }][])(
    "finds %s over the line",
    (name, over, kept) => {
      lay(
        {
          ...LAID,
          ...over,
          line: { says: LINE, at: new DOMRect(110, 674, 150, 18) },
        },
        kept,
      );

      expect(inspectPage(BOX)).toEqual([
        `${name} lies over the line under the board.`,
      ]);
    },
  );
});

describe("keepTouch()", () => {
  it("keeps the settings handed and says which way to play by touch it kept", () => {
    keepTouch(SETTINGS.key, settingsOf("tap"), "tap");

    expect({
      stored: localStorage.getItem(SETTINGS.key),
      kept: keptOnWindow("keptTouch"),
    }).toEqual({ stored: settingsOf("tap"), kept: "tap" });
  });

  it("keeps no settings for Swipe, saying it kept Swipe", () => {
    keepTouch(SETTINGS.key, null, "swipe");

    expect({
      stored: localStorage.getItem(SETTINGS.key),
      kept: keptOnWindow("keptTouch"),
    }).toEqual({ stored: null, kept: "swipe" });
  });
});

describe("keepGameAndDrop()", () => {
  /** What the board heard, in order: Resume pressed on its card, and each key. */
  let heard: string[];

  /**
   * Lays out a board whose canvas has drawn, its Paused card over it, which
   * Resume swaps for the count's card, unless told the card stays.
   */
  function pausedBoard({ cardStays = false } = {}): void {
    document.body.innerHTML = `
      <app-board>
        <fz-phaser-canvas data-state="ready"></fz-phaser-canvas>
        <div class="cards"><div class="card"><button>Resume</button></div></div>
      </app-board>`;
    heard = [];
    const board = document.querySelector("app-board");
    board?.addEventListener("keydown", (event) => {
      if (event instanceof KeyboardEvent) heard.push(`keydown ${event.code}`);
    });
    document.querySelector("button")?.addEventListener("click", () => {
      heard.push("Resume");
      const card = document.querySelector(".card");
      if (card && !cardStays) card.innerHTML = '<p class="number">3</p>';
    });
  }

  /** Runs the page's frames for so many 16 ms. */
  async function frames(count: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(16 * count);
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => {
        callback(0);
      }, 16),
    );
    pausedBoard();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keeps the game and the settings, and says which way to play by touch and which line it kept", () => {
    keepGameAndDrop(
      "game",
      "{}",
      SETTINGS.key,
      '{"version":1}',
      "buttons",
      LINE,
      PHASER_CANVAS_READY,
    );

    expect({
      game: localStorage.getItem("game"),
      settings: localStorage.getItem(SETTINGS.key),
      touch: keptOnWindow("keptTouch"),
      line: keptOnWindow("keptLine"),
    }).toEqual({
      game: "{}",
      settings: '{"version":1}',
      touch: "buttons",
      line: LINE,
    });
  });

  it("goes on with the game and drops the clump by Space once the count is done, and once only", async () => {
    keepGameAndDrop(
      "game",
      "{}",
      SETTINGS.key,
      "{}",
      "buttons",
      LINE,
      PHASER_CANVAS_READY,
    );

    await frames(3);
    const counting = [...heard];
    document.querySelector(".card")?.remove();
    await frames(5);

    expect({ counting, after: heard }).toEqual({
      counting: ["Resume"],
      after: ["Resume", "keydown Space"],
    });
  });

  it("presses Resume once, though the Paused card stays a while", async () => {
    pausedBoard({ cardStays: true });
    keepGameAndDrop(
      "game",
      "{}",
      SETTINGS.key,
      "{}",
      "buttons",
      LINE,
      PHASER_CANVAS_READY,
    );

    await frames(5);

    expect(heard).toEqual(["Resume"]);
  });

  it("presses nothing until the canvas has drawn", async () => {
    document
      .querySelector("fz-phaser-canvas")
      ?.setAttribute("data-state", "loading");
    keepGameAndDrop(
      "game",
      "{}",
      SETTINGS.key,
      "{}",
      "buttons",
      LINE,
      PHASER_CANVAS_READY,
    );

    await frames(5);

    expect(heard).toEqual([]);
  });
});

describe("lineCheck()", () => {
  it("drops a clump on its board that fills the 10th row, which the line says as it says it", () => {
    const { stored } = storedGame(SCREENSHOT_API, LINE_BOARD);
    const game = readSavedGame(JSON.parse(stored));
    if (game === null) throw new Error("The page wouldn't take the game up.");
    const play = playOf(game, PINNED_TIMING);
    const said: string[] = [];
    const hear = ({ event }: { event: PlayEvent }): void => {
      const line = lineOf(event);
      if (line !== null) said.push(line);
    };

    play.advance(16, { commands: [{ type: "drop" }] }, hear);
    for (let frame = 0; frame < 250; frame++) {
      play.advance(16, { commands: [] }, hear);
    }

    expect(said).toEqual([LINE]);
  });

  it("checks the line over its board's game, kept, played by Buttons", () => {
    const { key, stored } = storedGame(SCREENSHOT_API, LINE_BOARD);

    expect(lineCheck(URL, SCREENSHOT_API)).toEqual({
      url: URL,
      ready: "app-board .line",
      readyTimeoutMs: 60_000,
      board: BOARD,
      inspect: inspectPage,
      helpers: [leastSquare, liesInside, liesOver],
      before: {
        run: keepGameAndDrop,
        args: [
          key,
          stored,
          SETTINGS.key,
          settingsOf("buttons"),
          "buttons",
          LINE,
          PHASER_CANVAS_READY,
        ],
        helpers: [keepTouch, clickResumeButton, pressPhaserKey],
      },
    });
  });
});

describe("openingCheck()", () => {
  it("checks the board as the game opens, once the canvas has drawn, keeping the way to play by touch", () => {
    expect(openingCheck(URL, "tap")).toEqual({
      url: URL,
      ready: PHASER_CANVAS_READY,
      board: BOARD,
      inspect: inspectPage,
      helpers: [leastSquare, liesInside, liesOver],
      before: {
        run: keepTouch,
        args: [SETTINGS.key, settingsOf("tap"), "tap"],
      },
    });
  });
});

describe("checkEach()", () => {
  it("checks each way to play by touch at each shape and turn as the game opens, and the line at each shape, naming each pass's problems but Swipe's", async () => {
    const ran: { at: string; check: unknown }[] = [];
    /** Returns a problem found at the roomy window, named by how many checks have run. */
    const found = (): Promise<LayoutProblem[]> =>
      Promise.resolve([{ shape: "roomy", problem: String(ran.length) }]);

    const problems = await checkEach(FAKE_DEVTOOLS, URL, {
      load: () => Promise.resolve(SCREENSHOT_API),
      checkShapesAndTurns: (_devtools, check) => {
        ran.push({ at: "every shape and turn", check });
        return found();
      },
      checkShapes: (_devtools, check, shapes) => {
        ran.push({
          at: (shapes ?? []).map(({ name }) => name).join(", "),
          check,
        });
        return found();
      },
    });

    expect({ ran, problems }).toEqual({
      ran: [
        { at: "every shape and turn", check: openingCheck(URL, "swipe") },
        { at: "every shape and turn", check: openingCheck(URL, "tap") },
        { at: "every shape and turn", check: openingCheck(URL, "buttons") },
        {
          at: shapesAt(2, [...SHAPES, SMALLEST])
            .map(({ name }) => name)
            .join(", "),
          check: lineCheck(URL, SCREENSHOT_API),
        },
      ],
      problems: [
        { shape: "roomy", problem: "1" },
        { shape: "roomy, Tap a column", problem: "2" },
        { shape: "roomy, Buttons", problem: "3" },
        { shape: "roomy, Buttons, the line under the board", problem: "4" },
      ],
    });
  });
});

it("names the game, its folder, the check it runs and where its layout holds", () => {
  expect(LAYOUT_SCRIPT).toEqual({
    game: "Fuzz Dump",
    root: join(import.meta.dirname, ".."),
    check: checkEach,
    holds: `at each shape and turn, played by Swipe, Tap a column and Buttons: ${PHASER_CHECKED_AT}; and the line under the board at each shape`,
  });
});
