// @vitest-environment jsdom
import { thirdsOf } from "@fz/brick-wall/rules/wall";
import { fieldMetrics, fieldShape } from "@fz/brick-wall/view/field_metrics";
import type { BoardBox } from "@fz/dev/layout";
import { recordingPrinter, storedRun } from "@fz/dev/script";
import {
  type Viewport,
  cssRectOf,
  rectAttribute,
  roomInside,
} from "@fz/phaser/layout";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import {
  checkLayout,
  inspectField,
  keepingNone,
  keepingRun,
} from "./check-layout.mjs";
import { LAYOUT_RUN, SAVED_GAME_KEY } from "./stored_run.mjs";

/** Describes what the board says of the field it laid out, as the inspection reads it. */
interface LaidField {
  readonly field: string;
  readonly room: string;
  readonly depth: number;
  readonly band: number;
  readonly lintel: number;
  readonly ratio: number;
  readonly outcome: string;
  readonly wall: number;
  readonly kept: number | null;
  readonly box: BoardBox;
}

/**
 * Returns the field as the library lays it out on a canvas of a size, in
 * CSS px, at a pixel ratio, inside the board's margin, as a level waits for
 * its first shot.
 */
function laidOut(
  width: number,
  height: number,
  ratio: number,
  margin = 24,
): LaidField {
  const viewport: Viewport = {
    width: width * ratio,
    height: height * ratio,
    pixelRatio: ratio,
    insets: { top: margin, right: margin, bottom: margin, left: margin },
  };
  const shape = fieldShape(viewport);
  const { css, framed } = fieldMetrics(viewport, shape);
  return {
    field: rectAttribute(framed),
    room: rectAttribute(cssRectOf(roomInside(viewport), ratio)),
    depth: shape.depth,
    band: framed.y + framed.height - css.y - css.height,
    lintel: css.y - framed.y,
    ratio,
    outcome: "ready",
    wall: thirdsOf(shape.depth).opensOn,
    kept: null,
    box: { ...framed, left: framed.x, top: framed.y, unit: framed.width / 9 },
  };
}

/** Lays a board in the document, as the page has it. */
function lay(laid: LaidField): void {
  document.body.innerHTML = "<fz-wall-board></fz-wall-board>";
  const board = document.querySelector("fz-wall-board");
  if (!(board instanceof HTMLElement)) throw new Error("No board.");
  board.setAttribute("data-field", laid.field);
  board.setAttribute("data-room", laid.room);
  board.setAttribute("data-depth", String(laid.depth));
  board.setAttribute("data-outcome", laid.outcome);
  board.setAttribute("data-wall", String(laid.wall));
  board.style.setProperty("--pixel-ratio", String(laid.ratio));
  board.style.setProperty("--band", `${String(laid.band)}px`);
  board.style.setProperty("--lintel", `${String(laid.lintel)}px`);
  Reflect.set(window, "keptWallRow", laid.kept);
}

/** A phone held upright: 16 rows deep, unit 76 device px, band 50, lintel 38. */
const UPRIGHT = laidOut(390, 700, 2);

describe("inspectField", () => {
  it("finds nothing wrong with a valid wall field", () => {
    lay(UPRIGHT);

    expect(inspectField(UPRIGHT.box)).toEqual([]);
  });

  it("delegates wall-field checks to inspectWallField", () => {
    lay({ ...UPRIGHT, depth: 17 });

    expect(inspectField(UPRIGHT.box)).toContain(
      "The field is 17 rows deep, where its room asks for 16.",
    );
  });

  describe("of the settings the check kept", () => {
    /** Lays {@link UPRIGHT} out under a bar with Release with a button on or off, the check having said it kept it on or off. */
    function settled(barHasRelease: boolean, kept: boolean): void {
      lay(UPRIGHT);
      const bar = document.createElement("app-bar");
      bar.classList.toggle("release-by-button", barHasRelease);
      document.body.prepend(bar);
      Reflect.set(window, "keptReleaseByButton", kept);
    }

    afterEach(() => {
      Reflect.deleteProperty(window, "keptReleaseByButton");
    });

    it.each([true, false])(
      "finds nothing wrong with a bar whose Release with a button is as the check kept it, %s",
      (release) => {
        settled(release, release);

        expect(inspectField(UPRIGHT.box)).toEqual([]);
      },
    );

    it("says a bar without Release with a button, where the check kept it on", () => {
      settled(false, true);

      expect(inspectField(UPRIGHT.box)).toEqual([
        "The bar doesn't have Release with a button on, as the check kept it.",
      ]);
    });

    it("says a bar with Release with a button, where the check kept it off", () => {
      settled(true, false);

      expect(inspectField(UPRIGHT.box)).toEqual([
        "The bar has Release with a button on, which the check didn't keep.",
      ]);
    });
  });
});

describe("what the page runs before its own scripts", () => {
  afterEach(() => {
    localStorage.clear();
    Reflect.deleteProperty(window, "keptWallRow");
    Reflect.deleteProperty(window, "keptReleaseByButton");
  });

  it("keeps no settings and sets keptWallRow null and keptReleaseByButton false when waiting without Release", () => {
    const { run, args } = keepingNone(false);

    run(...args);

    expect([
      localStorage.getItem("rickashay-settings"),
      Reflect.get(window, "keptWallRow"),
      Reflect.get(window, "keptReleaseByButton"),
    ]).toEqual([null, null, false]);
  });

  it("keeps Release with a button settings when waiting with Release on", () => {
    const { run, args } = keepingNone(true);

    run(...args);

    expect([
      JSON.parse(localStorage.getItem("rickashay-settings") ?? "null"),
      Reflect.get(window, "keptWallRow"),
      Reflect.get(window, "keptReleaseByButton"),
    ]).toEqual([{ version: 1, releaseByButton: true }, null, true]);
  });

  it("keeps the layout's run where the game keeps one, its wall on row 4, without Release settings", () => {
    const { run, args } = keepingRun(SCREENSHOT_API, false);

    run(...args);

    expect([
      localStorage.getItem(SAVED_GAME_KEY),
      localStorage.getItem("rickashay-settings"),
      Reflect.get(window, "keptWallRow"),
      Reflect.get(window, "keptReleaseByButton"),
    ]).toEqual([storedRun(SCREENSHOT_API, LAYOUT_RUN).stored, null, 4, false]);
  });

  it("keeps Release with a button settings beside the layout's run when Release is on", () => {
    const { run, args } = keepingRun(SCREENSHOT_API, true);

    run(...args);

    expect([
      localStorage.getItem(SAVED_GAME_KEY),
      JSON.parse(localStorage.getItem("rickashay-settings") ?? "null"),
      Reflect.get(window, "keptWallRow"),
      Reflect.get(window, "keptReleaseByButton"),
    ]).toEqual([
      storedRun(SCREENSHOT_API, LAYOUT_RUN).stored,
      { version: 1, releaseByButton: true },
      4,
      true,
    ]);
  });
});

describe("checkLayout", () => {
  it("prints the usage asked for, naming the game, and exits with 0", async () => {
    const printer = recordingPrinter();

    const code = await checkLayout(["--help"], printer);

    expect({ code, out: printer.out, err: printer.err }).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          /^Usage: yarn check:layout[^]*Checks Rickaashay's layout/,
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints what is wrong with a command line and the usage as an error, and exits with 2, before Chrome starts", async () => {
    const printer = recordingPrinter();

    const code = await checkLayout(["--pages", "0"], printer);

    expect({ code, out: printer.out, err: printer.err }).toEqual({
      code: 2,
      out: [],
      err: [
        expect.stringMatching(
          /^--pages takes a whole number from 1, not "0"\.\n\nUsage: yarn check:layout/,
        ) as unknown,
      ],
    });
  });
});
