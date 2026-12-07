import { DevToolsConnection } from "@fz/dev/chrome";
import {
  type BoardBox,
  type LayoutCheck,
  type LayoutProblem,
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
} from "@fz/dev/layout";
import {
  BOARD,
  LAYOUT_SCRIPT,
  checkSnakeLayout,
  inspectSquaresAndArrows,
  wantArrows,
} from "./check-layout.mjs";

/** A fake arrow button returned by stubbed DOM queries. */
interface FakeArrow {
  readonly label: string;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Stubs the viewport size and arrow elements read by `inspectSquaresAndArrows()`. */
function stubPage(
  width: number,
  height: number,
  arrows: readonly FakeArrow[] = [],
): void {
  const elements = arrows.map((arrow) => ({
    getBoundingClientRect: () => ({
      left: arrow.left,
      top: arrow.top,
      right: arrow.right,
      bottom: arrow.bottom,
    }),
    getAttribute: (name: string) =>
      name === "aria-label" ? arrow.label : null,
  }));
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("innerHeight", height);
  vi.stubGlobal("document", {
    querySelector: (selector: string) =>
      selector === ".arrow" ? (elements[0] ?? null) : null,
    querySelectorAll: (selector: string) =>
      selector === ".arrow" ? elements : [],
  });
}

const ROOMY_BOX: BoardBox = {
  left: 300,
  top: 100,
  width: 510,
  height: 510,
  unit: 30,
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
  it("stores arrow-enabled Snake settings in localStorage", () => {
    const stored = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      setItem: (key: string, value: string) => {
        stored.set(key, value);
      },
    });

    wantArrows();

    expect(JSON.parse(stored.get("snake-settings") ?? "null")).toEqual({
      version: 1,
      speed: "normal",
      movement: "glide",
      arrows: "always",
      sound: true,
    });
  });

  it("reports no problems when squares are roomy and arrows sit clear of the board", () => {
    stubPage(390, 844, [
      { label: "Up", left: 160, top: 650, right: 230, bottom: 710 },
    ]);

    const problems = inspectSquaresAndArrows({
      left: 20,
      top: 80,
      width: 340,
      height: 340,
      unit: 20,
    });

    expect(problems).toEqual([]);
  });

  it("flags squares smaller than 16 CSS px on a roomy viewport", () => {
    stubPage(1280, 800);

    const problems = inspectSquaresAndArrows({ ...ROOMY_BOX, unit: 15 });

    expect(problems).toEqual(["The board's squares are 15 CSS px, under 16."]);
  });

  it("still requires 16 CSS px squares under 360 CSS px wide when no arrows show", () => {
    stubPage(320, 480);

    const problems = inspectSquaresAndArrows({
      left: 32,
      top: 60,
      width: 255,
      height: 255,
      unit: 15,
    });

    expect(problems).toEqual(["The board's squares are 15 CSS px, under 16."]);
  });

  it("still requires 16 CSS px squares at 360 CSS px or wider even when arrows show", () => {
    stubPage(390, 844, [
      { label: "Up", left: 160, top: 650, right: 230, bottom: 710 },
    ]);

    const problems = inspectSquaresAndArrows({
      left: 60,
      top: 80,
      width: 255,
      height: 255,
      unit: 15,
    });

    expect(problems).toEqual(["The board's squares are 15 CSS px, under 16."]);
  });

  it("allows 12 CSS px squares under 360 CSS px wide with arrows", () => {
    stubPage(320, 480, [
      { label: "Up", left: 130, top: 320, right: 190, bottom: 380 },
    ]);

    const problems = inspectSquaresAndArrows({
      left: 58,
      top: 60,
      width: 204,
      height: 204,
      unit: 12,
    });

    expect(problems).toEqual([]);
  });

  it("flags squares smaller than 12 CSS px under 360 CSS px wide with arrows", () => {
    stubPage(320, 480, [
      { label: "Up", left: 130, top: 320, right: 190, bottom: 380 },
    ]);

    const problems = inspectSquaresAndArrows({
      left: 66,
      top: 60,
      width: 187,
      height: 187,
      unit: 11,
    });

    expect(problems).toEqual(["The board's squares are 11 CSS px, under 12."]);
  });

  it("flags arrows that run outside the window or overlap the board", () => {
    stubPage(390, 844, [
      { label: "Left", left: -4, top: 650, right: 56, bottom: 710 },
      { label: "Up", left: 160, top: 380, right: 230, bottom: 440 },
    ]);

    const problems = inspectSquaresAndArrows({
      left: 20,
      top: 80,
      width: 340,
      height: 340,
      unit: 20,
    });

    expect(problems).toEqual([
      "The Left arrow runs out of the window.",
      "The Up arrow lies over the board.",
    ]);
  });

  it("still checks arrow window bounds when no board box was measured", () => {
    stubPage(390, 844, [
      { label: "Down", left: 160, top: 800, right: 230, bottom: 860 },
    ]);

    expect(inspectSquaresAndArrows()).toEqual([
      "The Down arrow runs out of the window.",
    ]);
  });

  it("checks both without and with arrows and tags arrowed problems by shape", async () => {
    const calls: { devtools: DevToolsConnection; check: LayoutCheck }[] = [];
    const runCheck = (
      devtools: DevToolsConnection,
      check: LayoutCheck,
    ): Promise<LayoutProblem[]> => {
      calls.push({ devtools, check });
      return Promise.resolve(
        check.before
          ? [{ shape: "phone portrait", problem: "overflow" }]
          : [{ shape: "roomy", problem: "scrolled" }],
      );
    };

    const problems = await checkSnakeLayout(
      FAKE_DEVTOOLS,
      "http://localhost:4173/",
      runCheck,
    );

    const expectedBare: LayoutCheck = {
      url: "http://localhost:4173/",
      ready: PHASER_CANVAS_READY,
      board: BOARD,
      inspect: inspectSquaresAndArrows,
    };
    expect(calls).toEqual([
      { devtools: FAKE_DEVTOOLS, check: expectedBare },
      {
        devtools: FAKE_DEVTOOLS,
        check: { ...expectedBare, before: wantArrows },
      },
    ]);
    expect(problems).toEqual([
      { shape: "roomy", problem: "scrolled" },
      { shape: "phone portrait, with the arrows", problem: "overflow" },
    ]);
  });

  it("wires Snake's layout script to checkSnakeLayout and the Phaser checked shapes", () => {
    expect(LAYOUT_SCRIPT).toMatchObject({
      game: "Snake",
      check: checkSnakeLayout,
    });
    expect(LAYOUT_SCRIPT.holds).toContain(PHASER_CHECKED_AT);
  });
});
