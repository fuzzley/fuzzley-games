// @vitest-environment jsdom
import { runInThisContext } from "node:vm";
import {
  type BoardBox,
  type CanvasRect,
  type PhaserBoard,
  SIDE_PANEL_GAP_PX,
  SIDE_PANEL_LEAST_PX,
  inspectPhaserBoard,
  inspectPhaserDeck,
  readNamedRects,
  readRect,
  sidePanelDeck,
} from "./board_page.ts";
import { DevToolsConnection, withPage } from "./chrome.ts";
import { FakeBrowser, VIEWPORT } from "../testing/fake_browser.ts";

/** A rectangle on the page, in CSS px. */
interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Describes a board's page, as jsdom, which lays nothing out, is handed it. */
interface BoardPage {
  readonly window: { readonly width: number; readonly height: number };
  readonly state: string;
  readonly ratio: string | null;
  readonly backing: { readonly width: number; readonly height: number };
  readonly canvas: Rect;
  readonly drawnAt: string | null;
  readonly placeholder: Rect | null;
  readonly ring: Rect | null;
  readonly card: Rect | null;
  /**
   * The deck's zones, as the board's element lists them, or null where it
   * doesn't.
   */
  readonly deck: string | null;
  /**
   * Where the board's room lies on the canvas, as its element says, or null
   * where it doesn't.
   */
  readonly room: string | null;
  /** The bar's button, named Pause. */
  readonly control: Rect;
  /** The bar's link, named Home. */
  readonly link: Rect;
}

/** The field, as Brick Breaker describes it. */
const FIELD: PhaserBoard = {
  name: "field",
  element: "app-board",
  drawnAt: "data-field",
  across: 26,
  down: 30,
  placeholder: ".placeholder .field",
  ring: ".ring",
  card: ".card",
};

/** The placeholder's wall, in CSS px. */
const WALL = 2;

/** The placeholder's field, its wall of 2 px around where the scene drew. */
const PLACEHOLDER: Rect = { left: 118, top: 73, width: 264, height: 304 };

/** The focus ring, around where the scene drew. */
const RING: Rect = { left: 120, top: 75, width: 260, height: 300 };

/** The card, on the field. */
const CARD: Rect = { left: 150, top: 150, width: 200, height: 80 };

/**
 * A field drawn as it should be: 26 units of 10 CSS px by 30, 20 px across
 * and 25 down a canvas at 2×, so at 120 and 75 in the window, inside the
 * placeholder's wall and the ring, its card on it.
 */
const FITTING: BoardPage = {
  window: { width: 1024, height: 768 },
  state: "ready",
  ratio: "2",
  backing: { width: 800, height: 700 },
  canvas: { left: 100, top: 50, width: 400, height: 350 },
  drawnAt: "20 25 260 300",
  placeholder: PLACEHOLDER,
  ring: RING,
  card: CARD,
  deck: null,
  room: null,
  control: { left: 900, top: 10, width: 44, height: 44 },
  link: { left: 960, top: 10, width: 44, height: 44 },
};

/** Returns a board's page with everything on it moved by a distance. */
function shifted(page: BoardPage, x: number, y: number): BoardPage {
  const move = (rect: Rect): Rect => ({
    ...rect,
    left: rect.left + x,
    top: rect.top + y,
  });
  return {
    ...page,
    canvas: move(page.canvas),
    placeholder: page.placeholder && move(page.placeholder),
    ring: page.ring && move(page.ring),
    card: page.card && move(page.card),
  };
}

/** Lays a board's page out in the document and its window, as a browser would. */
function lay(page: BoardPage): void {
  vi.stubGlobal("innerWidth", page.window.width);
  vi.stubGlobal("innerHeight", page.window.height);
  document.body.innerHTML = `
    <app-board>
      <fz-phaser-canvas>
        <canvas></canvas>
        <div class="placeholder"><div class="field"></div></div>
      </fz-phaser-canvas>
      <div class="ring"></div>
      <div class="card"></div>
    </app-board>
    <fz-game-bar>
      <button aria-label="Pause"></button><a aria-label="Home"></a>
    </fz-game-bar>`;
  const board = element("app-board");
  if (page.ratio !== null) board.style.setProperty("--pixel-ratio", page.ratio);
  if (page.drawnAt !== null) board.setAttribute("data-field", page.drawnAt);
  if (page.deck !== null) board.setAttribute("data-deck", page.deck);
  if (page.room !== null) board.setAttribute("data-room", page.room);
  element("fz-phaser-canvas").setAttribute("data-state", page.state);
  const canvas = element("canvas");
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error("No canvas.");
  canvas.width = page.backing.width;
  canvas.height = page.backing.height;
  place(canvas, page.canvas);
  const placeholder = element(".field");
  placeholder.style.borderLeft = `${String(WALL)}px solid`;
  place(placeholder, page.placeholder);
  place(element(".ring"), page.ring);
  place(element(".card"), page.card);
  place(element("fz-game-bar button"), page.control);
  place(element("fz-game-bar a"), page.link);
}

/** Returns the element a selector finds in the document. */
function element(selector: string): HTMLElement {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`No ${selector}.`);
  return found;
}

/** Puts an element at a rectangle on the page, or takes it off it. */
function place(target: HTMLElement, rect: Rect | null): void {
  if (rect === null) {
    target.remove();
    return;
  }
  const { left, top, width, height } = rect;
  vi.spyOn(target, "getBoundingClientRect").mockReturnValue(
    new DOMRect(left, top, width, height),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("inspectPhaserBoard", () => {
  it("finds nothing wrong with a board where the scene drew it, and says where it lies", () => {
    lay(FITTING);

    const inspection = inspectPhaserBoard(FIELD);

    expect(inspection).toEqual({
      problems: [],
      box: { left: 120, top: 75, width: 260, height: 300, unit: 10 },
    });
  });

  it.each<[string, BoardPage]>([
    [
      "a canvas a device pixel off its size at the ratio",
      { ...FITTING, backing: { width: 801, height: 701 } },
    ],
    [
      "a board half a pixel off its shape",
      { ...FITTING, drawnAt: "20 25 260 300.5" },
    ],
    [
      "a board at the window's top left",
      { ...shifted(FITTING, -120, -75), window: { width: 259, height: 299 } },
    ],
    [
      "a board a pixel past the window's bottom right",
      { ...FITTING, window: { width: 379, height: 374 } },
    ],
    [
      "a placeholder a pixel off on every side",
      {
        ...FITTING,
        placeholder: { left: 117, top: 72, width: 265, height: 305 },
      },
    ],
    [
      "a ring half a pixel off on every side",
      {
        ...FITTING,
        ring: { left: 120.5, top: 75.5, width: 260.5, height: 300.5 },
      },
    ],
    [
      "a card a pixel past the board on every side",
      { ...FITTING, card: { left: 119, top: 74, width: 262, height: 302 } },
    ],
  ])("allows %s", (_, page) => {
    lay(page);

    expect(inspectPhaserBoard(FIELD).problems).toEqual([]);
  });

  it.each<[string, BoardPage, string]>([
    [
      "a canvas not ready",
      { ...FITTING, state: "loading" },
      "The canvas is loading, not ready.",
    ],
    [
      "a canvas too wide for the ratio",
      { ...FITTING, backing: { width: 802, height: 700 } },
      "The canvas draws 802 × 700 pixels for 400 × 350 CSS px at 2×.",
    ],
    [
      "a canvas too tall for the ratio",
      { ...FITTING, backing: { width: 800, height: 702 } },
      "The canvas draws 800 × 702 pixels for 400 × 350 CSS px at 2×.",
    ],
    [
      "a board that gives no pixel ratio",
      { ...FITTING, ratio: null },
      "app-board gives no --pixel-ratio.",
    ],
    [
      "a board out of its shape",
      {
        ...FITTING,
        drawnAt: "20 25 260 300.6",
        ring: { ...RING, height: 300.6 },
      },
      "The field is 260 by 300.6 CSS px, not 26 units by 30.",
    ],
    [
      "a board out of the window's left",
      shifted(FITTING, -121, 0),
      "The field runs out of the window.",
    ],
    [
      "a board out of the window's top",
      shifted(FITTING, 0, -76),
      "The field runs out of the window.",
    ],
    [
      "a board out of the window's right",
      { ...FITTING, window: { width: 378, height: 768 } },
      "The field runs out of the window.",
    ],
    [
      "a board out of the window's bottom",
      { ...FITTING, window: { width: 1024, height: 373 } },
      "The field runs out of the window.",
    ],
    [
      "a placeholder off on its left",
      { ...FITTING, placeholder: { ...PLACEHOLDER, left: 116.9 } },
      "The placeholder drew the field 1.1 CSS px from where the scene did.",
    ],
    [
      "a placeholder off on its top",
      { ...FITTING, placeholder: { ...PLACEHOLDER, top: 71.9 } },
      "The placeholder drew the field 1.1 CSS px from where the scene did.",
    ],
    [
      "a placeholder too wide",
      { ...FITTING, placeholder: { ...PLACEHOLDER, width: 265.1 } },
      "The placeholder drew the field 1.1 CSS px from where the scene did.",
    ],
    [
      "a placeholder too tall",
      { ...FITTING, placeholder: { ...PLACEHOLDER, height: 305.1 } },
      "The placeholder drew the field 1.1 CSS px from where the scene did.",
    ],
    [
      "a placeholder missing",
      { ...FITTING, placeholder: null },
      "The placeholder's field is missing.",
    ],
    [
      "a card off the board's left",
      { ...FITTING, card: { ...CARD, left: 118 } },
      "The card over the field runs off it.",
    ],
    [
      "a card off the board's top",
      { ...FITTING, card: { ...CARD, top: 73 } },
      "The card over the field runs off it.",
    ],
    [
      "a card off the board's right",
      { ...FITTING, card: { ...CARD, width: 232 } },
      "The card over the field runs off it.",
    ],
    [
      "a card off the board's bottom",
      { ...FITTING, card: { ...CARD, height: 227 } },
      "The card over the field runs off it.",
    ],
    [
      "a card missing",
      { ...FITTING, card: null },
      "The card over the field is missing.",
    ],
    [
      "a ring off on its left",
      { ...FITTING, ring: { ...RING, left: 120.6 } },
      "The focus ring doesn't lie around the field.",
    ],
    [
      "a ring off on its top",
      { ...FITTING, ring: { ...RING, top: 75.6 } },
      "The focus ring doesn't lie around the field.",
    ],
    [
      "a ring too wide",
      { ...FITTING, ring: { ...RING, width: 260.6 } },
      "The focus ring doesn't lie around the field.",
    ],
    [
      "a ring too tall",
      { ...FITTING, ring: { ...RING, height: 300.6 } },
      "The focus ring doesn't lie around the field.",
    ],
    [
      "a ring missing",
      { ...FITTING, ring: null },
      "The focus ring doesn't lie around the field.",
    ],
  ])("reports %s", (_, page, problem) => {
    lay(page);

    expect(inspectPhaserBoard(FIELD).problems).toEqual([problem]);
  });

  it("reports a board out of the shape its description gives", () => {
    lay(FITTING);

    const { problems } = inspectPhaserBoard({ ...FIELD, down: 29 });

    expect(problems).toEqual([
      "The field is 260 by 300 CSS px, not 26 units by 29.",
    ]);
  });

  it("reads a board's height from a custom property of its element", () => {
    lay(FITTING);
    element("app-board").style.setProperty("--down", "29");

    const { problems } = inspectPhaserBoard({ ...FIELD, down: "--down" });

    expect(problems).toEqual([
      "The field is 260 by 300 CSS px, not 26 units by 29.",
    ]);
  });

  it("reads a board's width from a custom property of its element", () => {
    lay(FITTING);
    element("app-board").style.setProperty("--across", "13");

    const { problems, box } = inspectPhaserBoard({
      ...FIELD,
      across: "--across",
    });

    expect({ problems, unit: box?.unit }).toEqual({
      problems: ["The field is 260 by 300 CSS px, not 13 units by 30."],
      unit: 20,
    });
  });

  it("reports a board whose element gives no width where its description says, and where it lies none", () => {
    lay(FITTING);

    const inspection = inspectPhaserBoard({ ...FIELD, across: "--across" });

    expect(inspection).toEqual({ problems: ["app-board gives no --across."] });
  });

  it("reports a board whose element gives no height where its description says", () => {
    lay(FITTING);

    const { problems } = inspectPhaserBoard({ ...FIELD, down: "--down" });

    expect(problems).toEqual(["app-board gives no --down."]);
  });

  it.each([
    ["says nothing", null],
    ["gives three numbers", "20 25 260"],
    ["gives what isn't a number", "20 25 260 tall"],
  ])(
    "reports a board whose element %s of where it lies, and hands back no box",
    (_, drawnAt) => {
      lay({ ...FITTING, drawnAt });

      expect(inspectPhaserBoard(FIELD)).toEqual({
        problems: ["app-board doesn't say where the field lies (data-field)."],
      });
    },
  );

  it("reports a board with no canvas, and nothing more", () => {
    lay(FITTING);

    expect(inspectPhaserBoard({ ...FIELD, element: "app-bar" })).toEqual({
      problems: ["Found no canvas in app-bar."],
    });
  });
});

/** The field, as a game with a deck beside it describes it. */
const DECKED: PhaserBoard = {
  ...FIELD,
  deck: { drawnAt: "data-deck", zones: ["stick", "buttons"], least: 112 },
};

/** Where the fitting page's field lies in the window. */
const FIELD_BOX: BoardBox = {
  left: 120,
  top: 75,
  width: 260,
  height: 300,
  unit: 10,
};

/**
 * The fitting page with a deck to the field's right on its canvas, which
 * lies at 100 and 50 in the window, 400 CSS px by 350: the stick's zone over
 * the buttons', each 120 by 150, just off the field.
 */
const BESIDE: BoardPage = {
  ...FITTING,
  deck: "stick 280 25 120 150, buttons 280 175 120 150",
};

/**
 * The fitting page in a window smaller than its canvas, which runs 20 CSS px
 * past each of its edges.
 */
const SPILLING: BoardPage = {
  ...FITTING,
  window: { width: 440, height: 400 },
  canvas: { left: -20, top: -20, width: 480, height: 440 },
};

/** A field out of every zone's way, for the specs of a zone on its own. */
const AWAY: BoardBox = {
  left: -1000,
  top: -1000,
  width: 1,
  height: 1,
  unit: 1,
};

/**
 * Returns the field's description with a deck of one zone, the stick, at
 * least `least` across and down.
 */
function stickOnly(least = 112): PhaserBoard {
  return { ...FIELD, deck: { drawnAt: "data-deck", zones: ["stick"], least } };
}

/**
 * Returns the field's description with a deck shown all or none, of the
 * zones given, as panels shown only where there is room for them all.
 */
function allOrNone(zones: readonly string[]): PhaserBoard {
  return {
    ...FIELD,
    deck: { drawnAt: "data-deck", zones, least: 112, allOrNone: true },
  };
}

/** The field with a stick and buttons beside it, shown all or none. */
const ALL_OR_NONE = allOrNone(["stick", "buttons"]);

/**
 * The field with a stick and buttons beside it, shown all or none, where
 * its room spares 20 CSS px on its narrower side, and only there.
 */
const SPARED: PhaserBoard = {
  ...FIELD,
  deck: {
    drawnAt: "data-deck",
    zones: ["stick", "buttons"],
    least: 112,
    allOrNone: true,
    spare: { room: "data-room", least: 20 },
  },
};

/**
 * The field with a stick and buttons beside it, given a spare of 20 CSS px
 * but not said to be shown all or none.
 */
const SPARED_ALONE: PhaserBoard = {
  ...FIELD,
  deck: {
    drawnAt: "data-deck",
    zones: ["stick", "buttons"],
    least: 112,
    spare: { room: "data-room", least: 20 },
  },
};

/**
 * The page with a deck beside the field, in a room that fills the canvas,
 * so it spares 20 CSS px on the field's left and 120 on its right.
 */
const ROOMY: BoardPage = { ...BESIDE, room: "0 0 400 350" };

/**
 * The page with a deck beside the field, in a room a pixel in from the
 * canvas's left, so it spares 19 CSS px on the field's left.
 */
const CRAMPED: BoardPage = { ...BESIDE, room: "1 0 399 350" };

describe("inspectPhaserDeck", () => {
  it.each<[string, BoardPage, PhaserBoard, BoardBox]>([
    ["a deck beside the field", BESIDE, DECKED, FIELD_BOX],
    [
      "zones as long as the least, at the canvas's corners",
      { ...BESIDE, deck: "stick 288 0 112 112, buttons 288 238 112 112" },
      DECKED,
      FIELD_BOX,
    ],
    [
      "zones listed with room to spare between them",
      { ...BESIDE, deck: " stick  280 25 120 150 ,, buttons 280 175 120 150 " },
      DECKED,
      FIELD_BOX,
    ],
    [
      "a zone to the field's left, half a pixel onto it",
      { ...BESIDE, deck: "stick 0 25 120.5 150" },
      stickOnly(),
      { ...FIELD_BOX, left: 220 },
    ],
    [
      "a zone above the field, half a pixel onto it",
      { ...BESIDE, deck: "stick 20 0 260 25.5" },
      stickOnly(20),
      FIELD_BOX,
    ],
    [
      "a zone at each edge of the window",
      { ...SPILLING, deck: "stick 20 20 440 400" },
      stickOnly(),
      AWAY,
    ],
    [
      "a zone under a control the bar hides, no wider than nothing",
      { ...BESIDE, control: { left: 390, top: 80, width: 0, height: 44 } },
      DECKED,
      FIELD_BOX,
    ],
    [
      "a zone under a control the bar hides, no taller than nothing",
      { ...BESIDE, control: { left: 390, top: 80, width: 44, height: 0 } },
      DECKED,
      FIELD_BOX,
    ],
    [
      "a deck shown all or none that shows none",
      { ...BESIDE, deck: "" },
      ALL_OR_NONE,
      FIELD_BOX,
    ],
    [
      "a deck shown all or none that lists only blank entries",
      { ...BESIDE, deck: " , ," },
      ALL_OR_NONE,
      FIELD_BOX,
    ],
    ["a deck shown all or none that shows all", BESIDE, ALL_OR_NONE, FIELD_BOX],
    [
      "a deck with a spare that shows where its room spares enough",
      ROOMY,
      SPARED,
      FIELD_BOX,
    ],
    [
      "a deck with a spare that shows none where its room spares too little",
      { ...CRAMPED, deck: "" },
      SPARED,
      FIELD_BOX,
    ],
    [
      "a deck with a spare that shows where its room spares a hair under enough",
      { ...BESIDE, room: "0.005 0 399.995 350" },
      SPARED,
      FIELD_BOX,
    ],
    [
      "a deck with a spare, not said to be shown all or none, that shows none where its room spares too little",
      { ...CRAMPED, deck: "" },
      SPARED_ALONE,
      FIELD_BOX,
    ],
  ])("finds nothing wrong with %s", (_, page, board, box) => {
    lay(page);

    expect(inspectPhaserDeck(board, box)).toEqual([]);
  });

  it.each<[string, BoardPage, PhaserBoard, BoardBox, string[]]>([
    [
      "a deck that says nothing of where it lies",
      FITTING,
      DECKED,
      FIELD_BOX,
      ["app-board doesn't say where its deck lies (data-deck)."],
    ],
    [
      "a deck that shows none of its zones",
      { ...BESIDE, deck: "" },
      DECKED,
      FIELD_BOX,
      ["The deck shows no stick zone.", "The deck shows no buttons zone."],
    ],
    [
      "a zone the board doesn't name",
      { ...BESIDE, deck: "stick 280 25 120 150, fire 280 175 120 150" },
      DECKED,
      FIELD_BOX,
      [
        "The deck shows a zone its board doesn't name: fire.",
        "The deck shows no buttons zone.",
      ],
    ],
    [
      'a zone written "stick 280 25 120"',
      { ...BESIDE, deck: "stick 280 25 120" },
      stickOnly(),
      FIELD_BOX,
      [
        "The deck's zone \"stick 280 25 120\" doesn't say where it lies.",
        "The deck shows no stick zone.",
      ],
    ],
    [
      'a zone written "stick 280 25 120 tall"',
      { ...BESIDE, deck: "stick 280 25 120 tall" },
      stickOnly(),
      FIELD_BOX,
      [
        "The deck's zone \"stick 280 25 120 tall\" doesn't say where it lies.",
        "The deck shows no stick zone.",
      ],
    ],
    [
      'a zone written "stick 280 25 Infinity 150"',
      { ...BESIDE, deck: "stick 280 25 Infinity 150" },
      stickOnly(),
      FIELD_BOX,
      [
        "The deck's zone \"stick 280 25 Infinity 150\" doesn't say where it lies.",
        "The deck shows no stick zone.",
      ],
    ],
    [
      "a zone a pixel off the canvas's left",
      { ...BESIDE, deck: "stick -1 25 120 150" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs off the canvas."],
    ],
    [
      "a zone a pixel off the canvas's top",
      { ...BESIDE, deck: "stick 280 -1 120 150" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs off the canvas."],
    ],
    [
      "a zone a pixel off the canvas's right",
      { ...BESIDE, deck: "stick 281 25 120 150" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs off the canvas."],
    ],
    [
      "a zone a pixel off the canvas's bottom",
      { ...BESIDE, deck: "stick 280 201 120 150" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs off the canvas."],
    ],
    [
      "a zone a pixel out of the window's left",
      { ...SPILLING, deck: "stick 19 120 120 120" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs out of the window."],
    ],
    [
      "a zone a pixel out of the window's top",
      { ...SPILLING, deck: "stick 120 19 120 120" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs out of the window."],
    ],
    [
      "a zone a pixel out of the window's right",
      { ...SPILLING, deck: "stick 341 120 120 120" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs out of the window."],
    ],
    [
      "a zone a pixel out of the window's bottom",
      { ...SPILLING, deck: "stick 120 301 120 120" },
      stickOnly(),
      AWAY,
      ["The deck's stick zone runs out of the window."],
    ],
    [
      "a zone with a number too many",
      { ...BESIDE, deck: "stick 280 25 120 150 7" },
      stickOnly(),
      FIELD_BOX,
      [
        "The deck's zone \"stick 280 25 120 150 7\" doesn't say where it lies.",
        "The deck shows no stick zone.",
      ],
    ],
    [
      "a zone listed twice",
      {
        ...BESIDE,
        deck: "stick 280 25 120 150, stick 279 25 120 150, buttons 280 175 120 150",
      },
      DECKED,
      FIELD_BOX,
      ["The deck lists its stick zone twice."],
    ],
    [
      "zones a pixel onto each other",
      { ...BESIDE, deck: "stick 280 25 120 151, buttons 280 175 120 150" },
      DECKED,
      FIELD_BOX,
      ["The deck's stick zone lies over its buttons zone."],
    ],
    [
      "a zone under a button and a link of the bar",
      {
        ...BESIDE,
        control: { left: 390, top: 80, width: 44, height: 44 },
        link: { left: 390, top: 140, width: 44, height: 44 },
      },
      DECKED,
      FIELD_BOX,
      [
        "The deck's stick zone lies over the bar's Pause.",
        "The deck's stick zone lies over the bar's Home.",
      ],
    ],
    [
      "a zone a pixel onto the field's right",
      { ...BESIDE, deck: "stick 279 25 120 150, buttons 280 175 120 150" },
      DECKED,
      FIELD_BOX,
      ["The deck's stick zone lies over the field."],
    ],
    [
      "a zone a pixel onto the field's left",
      { ...BESIDE, deck: "stick 0 25 121 150" },
      stickOnly(),
      { ...FIELD_BOX, left: 220 },
      ["The deck's stick zone lies over the field."],
    ],
    [
      "a zone a pixel onto the field's top",
      { ...BESIDE, deck: "stick 20 0 260 26" },
      stickOnly(20),
      FIELD_BOX,
      ["The deck's stick zone lies over the field."],
    ],
    [
      "a zone a pixel onto the field's bottom",
      { ...BESIDE, deck: "stick 20 324 260 26" },
      stickOnly(20),
      FIELD_BOX,
      ["The deck's stick zone lies over the field."],
    ],
    [
      "a zone under a control of the bar",
      { ...BESIDE, control: { left: 390, top: 80, width: 44, height: 44 } },
      DECKED,
      FIELD_BOX,
      ["The deck's stick zone lies over the bar's Pause."],
    ],
    [
      "a zone a pixel too narrow for a thumb",
      { ...BESIDE, deck: "stick 280 25 120 150, buttons 289 175 111 150" },
      DECKED,
      FIELD_BOX,
      [
        "The deck's buttons zone is 111 by 150 CSS px, less than 112 across or down.",
      ],
    ],
    [
      "a zone a pixel too short for a thumb",
      { ...BESIDE, deck: "stick 280 25 120 111, buttons 280 175 120 150" },
      DECKED,
      FIELD_BOX,
      [
        "The deck's stick zone is 120 by 111 CSS px, less than 112 across or down.",
      ],
    ],
    [
      "a deck shown all or none that shows some of its zones",
      { ...BESIDE, deck: "stick 280 25 120 150" },
      allOrNone(["stick", "buttons", "fire"]),
      FIELD_BOX,
      ["The deck shows no buttons zone.", "The deck shows no fire zone."],
    ],
    [
      "a deck shown all or none that lists only a zone it can't read",
      { ...BESIDE, deck: "stick 280 25 120" },
      ALL_OR_NONE,
      FIELD_BOX,
      [
        "The deck's zone \"stick 280 25 120\" doesn't say where it lies.",
        "The deck shows no stick zone.",
        "The deck shows no buttons zone.",
      ],
    ],
    [
      "a deck shown all or none that says nothing of where it lies",
      FITTING,
      ALL_OR_NONE,
      FIELD_BOX,
      ["app-board doesn't say where its deck lies (data-deck)."],
    ],
    [
      "a deck with a spare that shows none where its room spares enough",
      { ...ROOMY, deck: "" },
      SPARED,
      FIELD_BOX,
      [
        "The deck shows none of its zones, with 20 CSS px spare each side of the field.",
      ],
    ],
    [
      "a deck with a spare that shows where its room spares too little",
      CRAMPED,
      SPARED,
      FIELD_BOX,
      ["The deck shows with 19 CSS px spare a side of the field, under 20."],
    ],
    [
      "a deck with a spare that shows where its room spares a fiftieth of a CSS px too little",
      { ...BESIDE, room: "0.02 0 399.98 350" },
      SPARED,
      FIELD_BOX,
      ["The deck shows with 19.98 CSS px spare a side of the field, under 20."],
    ],
    [
      "a deck with a spare that shows where its room spares too little on the field's right",
      { ...BESIDE, room: "0 0 290 350" },
      SPARED,
      FIELD_BOX,
      ["The deck shows with 10 CSS px spare a side of the field, under 20."],
    ],
    [
      "a deck with a spare that lists only a zone it can't read where its room spares too little",
      { ...CRAMPED, deck: "stick 280 25 120" },
      SPARED,
      FIELD_BOX,
      [
        "The deck's zone \"stick 280 25 120\" doesn't say where it lies.",
        "The deck shows no stick zone.",
        "The deck shows no buttons zone.",
        "The deck shows with 19 CSS px spare a side of the field, under 20.",
      ],
    ],
    [
      "a deck with a spare whose board doesn't say where its room lies",
      BESIDE,
      SPARED,
      FIELD_BOX,
      ["app-board doesn't say where the field's room lies (data-room)."],
    ],
    [
      "a deck shown all or none whose zone lies a pixel onto the field",
      { ...BESIDE, deck: "stick 279 25 120 150, buttons 280 175 120 150" },
      ALL_OR_NONE,
      FIELD_BOX,
      ["The deck's stick zone lies over the field."],
    ],
  ])("reports %s", (_, page, board, box, problems) => {
    lay(page);

    expect(inspectPhaserDeck(board, box)).toEqual(problems);
  });

  it("leaves a deck with a spare on a board that doesn't say where it lies to the board's own inspection", () => {
    lay({ ...ROOMY, deck: "", drawnAt: null });

    expect(inspectPhaserDeck(SPARED, FIELD_BOX)).toEqual([]);
  });

  it("names a control of the bar by its text where it has no label", () => {
    lay({ ...BESIDE, control: { left: 390, top: 80, width: 44, height: 44 } });
    const control = element("fz-game-bar button");
    control.removeAttribute("aria-label");
    control.setAttribute("title", "More actions");
    control.textContent = " Menu ";

    expect(inspectPhaserDeck(DECKED, FIELD_BOX)).toEqual([
      "The deck's stick zone lies over the bar's Menu.",
    ]);
  });

  it("names a control of the bar by its tooltip where it has no label or words", () => {
    lay({ ...BESIDE, control: { left: 390, top: 80, width: 44, height: 44 } });
    const control = element("fz-game-bar button");
    control.removeAttribute("aria-label");
    control.setAttribute("title", "More actions");

    expect(inspectPhaserDeck(DECKED, FIELD_BOX)).toEqual([
      "The deck's stick zone lies over the bar's More actions.",
    ]);
  });

  it.each<[string, PhaserBoard]>([
    ["a board that names no deck", FIELD],
    ["a board whose element isn't there", { ...DECKED, element: "app-bar" }],
  ])("leaves %s to the board's own inspection", (_, board) => {
    lay(BESIDE);

    expect(inspectPhaserDeck(board, FIELD_BOX)).toEqual([]);
  });

  it("leaves a board with no canvas to the board's own inspection", () => {
    lay(BESIDE);
    element("canvas").remove();

    expect(inspectPhaserDeck(DECKED, FIELD_BOX)).toEqual([]);
  });
});

/**
 * Returns what a function resolves to run as a layout check sends it into a
 * page, beside the readers, on a fake browser that runs what it is sent in
 * this document.
 */
async function runAsSent<A extends unknown[], T>(
  fn: (...args: A) => T,
  ...args: A
): Promise<Awaited<T>> {
  const browser = new FakeBrowser({
    "Runtime.evaluate": ({ params }) => ({
      result: {
        result: {
          value: runInThisContext(String(params["expression"])) as unknown,
        },
      },
    }),
  });
  return withPage(new DevToolsConnection(browser), VIEWPORT, (page) =>
    page.evaluateWith([readRect, readNamedRects], fn, ...args),
  );
}

describe("the inspections, sent into a page beside the readers", () => {
  it("find where a board lies, as the board's element says", async () => {
    lay(FITTING);

    const inspection = await runAsSent(inspectPhaserBoard, FIELD);

    expect(inspection).toEqual({ problems: [], box: FIELD_BOX });
  });

  it("read each zone of a deck, as the board's element lists them", async () => {
    lay({ ...BESIDE, deck: "stick 280 25 120, buttons 280 175 120 150" });

    const problems = await runAsSent(inspectPhaserDeck, DECKED, FIELD_BOX);

    expect(problems).toEqual([
      "The deck's zone \"stick 280 25 120\" doesn't say where it lies.",
      "The deck shows no stick zone.",
    ]);
  });

  it("read where a deck's room lies, as the board's element says", async () => {
    lay({ ...ROOMY, deck: "" });

    const problems = await runAsSent(inspectPhaserDeck, SPARED, FIELD_BOX);

    expect(problems).toEqual([
      "The deck shows none of its zones, with 20 CSS px spare each side of the field.",
    ]);
  });
});

/** Returns a rectangle written as a board writes one, "x y width height". */
function written({ x, y, width, height }: CanvasRect): string {
  return `${String(x)} ${String(y)} ${String(width)} ${String(height)}`;
}

describe("readRect", () => {
  it.each<[string, CanvasRect]>([
    ["whole numbers", { x: 20, y: 25, width: 260, height: 300 }],
    ["fractions", { x: 0.1 + 0.2, y: 1 / 3, width: 260.5, height: 299.75 }],
    ["numbers past the canvas", { x: -12.5, y: -3, width: 1e21, height: 5e-7 }],
  ])("reads back a rectangle of %s as it was written", (_, rect) => {
    expect(readRect(written(rect))).toEqual(rect);
  });

  it("reads a rectangle with more spaces around and between its numbers", () => {
    expect(readRect(" 20  25\t260 300 ")).toEqual({
      x: 20,
      y: 25,
      width: 260,
      height: 300,
    });
  });

  it.each<[string, string | null]>([
    ["no attribute", null],
    ["nothing", ""],
    ["three numbers", "20 25 260"],
    ["five numbers", "20 25 260 300 1"],
    ["what isn't a number", "20 25 260 tall"],
    ["a number past any size", "20 25 260 Infinity"],
    ["numbers parted by commas", "20,25,260,300"],
  ])("reads no rectangle from %s", (_, text) => {
    expect(readRect(text)).toBeNull();
  });
});

describe("readNamedRects", () => {
  it("reads back each named rectangle of a list, in its order", () => {
    const stick = { x: 280, y: 25, width: 120, height: 150 };
    const buttons = { x: 280, y: 175.5, width: 120, height: 1 / 3 };

    const read = readNamedRects(
      `stick ${written(stick)}, buttons ${written(buttons)}`,
    );

    expect(read).toEqual([
      { written: `stick ${written(stick)}`, name: "stick", rect: stick },
      {
        written: `buttons ${written(buttons)}`,
        name: "buttons",
        rect: buttons,
      },
    ]);
  });

  it("leaves out an empty entry and the spaces around each", () => {
    const read = readNamedRects(" stick  280 25 120 150 ,, buttons 1 2 3 4 ,");

    expect(read).toEqual([
      {
        written: "stick  280 25 120 150",
        name: "stick",
        rect: { x: 280, y: 25, width: 120, height: 150 },
      },
      {
        written: "buttons 1 2 3 4",
        name: "buttons",
        rect: { x: 1, y: 2, width: 3, height: 4 },
      },
    ]);
  });

  it.each([
    ["a name alone", "stick"],
    ["three numbers", "stick 280 25 120"],
    ["what isn't a number", "stick 280 25 120 tall"],
  ])("reads an entry of %s as giving no rectangle", (_, entry) => {
    expect(readNamedRects(`${entry}, buttons 1 2 3 4`)).toEqual([
      { written: entry, name: "stick", rect: null },
      {
        written: "buttons 1 2 3 4",
        name: "buttons",
        rect: { x: 1, y: 2, width: 3, height: 4 },
      },
    ]);
  });

  it("reads nothing from an empty list", () => {
    expect(readNamedRects("")).toEqual([]);
  });
});

describe("sidePanelDeck", () => {
  it("describes left and right side panels with the shared least width and gap", () => {
    expect(sidePanelDeck()).toEqual({
      drawnAt: "data-panels",
      zones: ["left", "right"],
      least: SIDE_PANEL_LEAST_PX,
      allOrNone: true,
      spare: {
        room: "data-room",
        least: SIDE_PANEL_GAP_PX + SIDE_PANEL_LEAST_PX,
      },
    });
  });

  it("adds extra border width to the spare threshold when given", () => {
    expect(sidePanelDeck(2).spare).toEqual({
      room: "data-room",
      least: SIDE_PANEL_GAP_PX + SIDE_PANEL_LEAST_PX + 2,
    });
  });
});
