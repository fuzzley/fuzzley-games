import { afterEach, describe, expect, it, vi } from "vitest";
import { DevToolsConnection } from "@fz/dev/chrome";
import {
  type LayoutCheck,
  type LayoutProblem,
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  type Shape,
} from "@fz/dev/layout";
import {
  LAYOUT_SCRIPT,
  STOCK_LEFT_SHAPES,
  checkSolitaireLayout,
  inspectStockLeft,
  inspectTable,
  wantStockLeft,
} from "./check-layout.mjs";

/** Where an element lies, in CSS px. */
interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** A window, with the board's canvas and the game bar in it. */
interface FakePage {
  readonly width: number;
  readonly height: number;
  readonly ratio: number;
  /** The canvas's box and its backing size, or null for no canvas. */
  readonly canvas: {
    readonly box: Box;
    readonly across: number;
    readonly down: number;
  } | null;
  /** The bar's box, or null for no bar. */
  readonly bar: Box | null;
  readonly insets: Readonly<
    Record<"top" | "right" | "bottom" | "left", number>
  >;
  /** The side the page says the stock is on. */
  readonly stockSide: "left" | "right";
}

/** Where an element lies, as `getBoundingClientRect()` says. */
interface Rect extends Box {
  readonly right: number;
  readonly bottom: number;
}

/** Returns a stand-in for an element that lies in a box. */
function lyingIn(box: Box): { getBoundingClientRect: () => Rect } {
  const rect = {
    ...box,
    right: box.left + box.width,
    bottom: box.top + box.height,
  };
  return { getBoundingClientRect: () => rect };
}

/** Stubs what `inspectTable()` reads of the page. */
function stubPage(page: FakePage): void {
  const elements: Record<string, object | null> = {
    "fz-phaser-canvas canvas": page.canvas && {
      ...lyingIn(page.canvas.box),
      width: page.canvas.across,
      height: page.canvas.down,
    },
    "app-game-canvas": {},
    "fz-game-bar": page.bar && lyingIn(page.bar),
  };
  vi.stubGlobal("innerWidth", page.width);
  vi.stubGlobal("innerHeight", page.height);
  vi.stubGlobal("devicePixelRatio", page.ratio);
  vi.stubGlobal("document", {
    querySelector: (selector: string) => elements[selector] ?? null,
    documentElement: { dataset: { stockSide: page.stockSide } },
  });
  vi.stubGlobal("getComputedStyle", () => ({
    getPropertyValue: (name: string) => {
      const side = name.replace("--fz-canvas-inset-", "");
      return side in page.insets
        ? `${String(page.insets[side as keyof FakePage["insets"]])}px`
        : "";
    },
  }));
}

/** The whole of a roomy window. */
const ROOMY_WINDOW: Box = { left: 0, top: 0, width: 1280, height: 800 };

/** A roomy window, its bar across the top and the board laid out under it. */
const ROOMY: FakePage = {
  width: 1280,
  height: 800,
  ratio: 2,
  canvas: { box: ROOMY_WINDOW, across: 2560, down: 1600 },
  bar: { left: 0, top: 0, width: 1280, height: 73 },
  insets: { top: 73, right: 0, bottom: 0, left: 0 },
  stockSide: "right",
};

/** A phone on its side with the stock at the left, its rail at the right. */
const RAIL_AT_RIGHT: FakePage = {
  width: 844,
  height: 390,
  ratio: 2,
  canvas: {
    box: { left: 0, top: 0, width: 844, height: 390 },
    across: 1688,
    down: 780,
  },
  bar: { left: 780, top: 0, width: 64, height: 390 },
  insets: { top: 0, right: 64, bottom: 0, left: 0 },
  stockSide: "left",
};

const FAKE_DEVTOOLS = new DevToolsConnection({
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("check-layout", () => {
  it("stores the stock at the left as the presentation settings keep it", () => {
    const stored = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      setItem: (key: string, value: string) => {
        stored.set(key, value);
      },
    });

    wantStockLeft();

    expect(JSON.parse(stored.get("fsolitaire-presentation") ?? "null")).toEqual(
      { version: 1, stockSide: "left" },
    );
  });

  describe("inspecting the table", () => {
    it("finds nothing wrong where the bar lies within the board's insets", () => {
      stubPage(ROOMY);

      expect(inspectTable()).toEqual([]);
    });

    it("finds nothing wrong with the rail at the right, inside its inset", () => {
      stubPage(RAIL_AT_RIGHT);

      expect(inspectTable()).toEqual([]);
    });

    it("says so where the bar lies outside the board's insets", () => {
      stubPage({
        ...RAIL_AT_RIGHT,
        insets: { top: 0, right: 0, bottom: 0, left: 64 },
      });

      expect(inspectTable()).toEqual([
        "The game bar lies over the board, outside the insets it is laid out inside (top 0, right 0, bottom 0, left 64 CSS px).",
      ]);
    });

    it("says so where the canvas falls short of the window", () => {
      stubPage({
        ...ROOMY,
        canvas: {
          box: { left: 0, top: 73, width: 1280, height: 727 },
          across: 2560,
          down: 1454,
        },
      });

      expect(inspectTable()).toEqual([
        "The board's canvas is 1280 × 727 CSS px at 0, 73, not the window's 1280 × 800.",
      ]);
    });

    it("says so where the canvas is drawn at another pixel ratio", () => {
      stubPage({
        ...ROOMY,
        canvas: { box: ROOMY_WINDOW, across: 1280, down: 800 },
      });

      expect(inspectTable()).toEqual([
        "The board's canvas is 1280 × 800 px, not the 2560 × 1600 its 1280 × 800 CSS px take at a pixel ratio of 2.",
      ]);
    });

    it("says so where only the canvas's height is drawn at another pixel ratio", () => {
      stubPage({
        ...ROOMY,
        canvas: { box: ROOMY_WINDOW, across: 2560, down: 800 },
      });

      expect(inspectTable()).toEqual([
        "The board's canvas is 2560 × 800 px, not the 2560 × 1600 its 1280 × 800 CSS px take at a pixel ratio of 2.",
      ]);
    });

    it("says so where the page has no bar", () => {
      stubPage({ ...ROOMY, bar: null });

      expect(inspectTable()).toEqual(["The page has no board or no bar."]);
    });

    it("says so where the board has no canvas", () => {
      stubPage({ ...ROOMY, canvas: null });

      expect(inspectTable()).toEqual(["The board has no canvas."]);
    });
  });

  describe("inspecting the table with the stock at the left", () => {
    it("finds nothing more wrong where the page puts the stock at the left", () => {
      stubPage(RAIL_AT_RIGHT);

      expect(inspectStockLeft()).toEqual([]);
    });

    it("says so where the page puts the stock elsewhere", () => {
      stubPage({ ...RAIL_AT_RIGHT, stockSide: "right" });

      expect(inspectStockLeft()).toEqual([
        "The stock isn't at the left, so the setting stored for it was dropped.",
      ]);
    });
  });

  it("checks the stock at the left on a phone on its side alone, at twice the pixels", () => {
    expect(
      STOCK_LEFT_SHAPES.map((shape) => [
        shape.name,
        shape.viewport.deviceScaleFactor,
      ]),
    ).toEqual([
      ["phone landscape", 2],
      ["small phone landscape", 2],
    ]);
  });

  it("checks every shape, then the stock at the left, tagging what that finds", async () => {
    const calls: {
      devtools: DevToolsConnection;
      check: LayoutCheck;
      shapes?: readonly Shape[];
    }[] = [];
    const runCheck = (
      devtools: DevToolsConnection,
      check: LayoutCheck,
    ): Promise<LayoutProblem[]> => {
      calls.push({ devtools, check });
      return Promise.resolve([{ shape: "roomy", problem: "scrolled" }]);
    };
    const runShapes = (
      devtools: DevToolsConnection,
      check: LayoutCheck,
      shapes: readonly Shape[],
    ): Promise<LayoutProblem[]> => {
      calls.push({ devtools, check, shapes });
      return Promise.resolve([
        { shape: "phone landscape", problem: "covered" },
      ]);
    };

    const problems = await checkSolitaireLayout(
      FAKE_DEVTOOLS,
      "http://localhost:4173/",
      runCheck,
      runShapes,
    );

    const table: LayoutCheck = {
      url: "http://localhost:4173/",
      ready: PHASER_CANVAS_READY,
      inspect: inspectTable,
    };
    expect(calls).toEqual([
      { devtools: FAKE_DEVTOOLS, check: table },
      {
        devtools: FAKE_DEVTOOLS,
        check: {
          ...table,
          before: wantStockLeft,
          inspect: inspectStockLeft,
          helpers: [inspectTable],
        },
        shapes: STOCK_LEFT_SHAPES,
      },
    ]);
    expect(problems).toEqual([
      { shape: "roomy", problem: "scrolled" },
      {
        shape: "phone landscape, with the stock at the left",
        problem: "covered",
      },
    ]);
  });

  it("wires the layout script to checkSolitaireLayout", () => {
    expect(LAYOUT_SCRIPT).toMatchObject({
      game: "the Solitaire Collection",
      check: checkSolitaireLayout,
    });
    expect(LAYOUT_SCRIPT.holds).toContain(PHASER_CHECKED_AT);
  });
});
