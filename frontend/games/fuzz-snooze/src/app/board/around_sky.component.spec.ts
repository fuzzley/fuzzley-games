import { installFakeViewport } from "@fz/game-ui/testing";
import { cssRectStyle } from "@fz/phaser/layout";
import { figures } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import type { ShellParts } from "../../view/board/layout";
import type { TouchWay } from "../../view/input/touch";
import { AroundSkyComponent } from "./around_sky.component";
import type { ShownField } from "./shown_field";

/** Where the parts lie on an upright phone. */
const UPRIGHT = {
  arrangement: "stacked",
  readouts: { x: 12, y: 12, width: 366, height: 44 },
  line: { x: 12, y: 636, width: 366, height: 20 },
  strip: { x: 12, y: 664, width: 366, height: 108 },
} as const satisfies ShellParts;

/** Where the parts lie on a wide window. */
const WIDE = {
  arrangement: "beside",
  left: { x: 90, y: 25, width: 320, height: 676 },
  right: { x: 870, y: 25, width: 320, height: 676 },
} as const satisfies ShellParts;

/** A game well under way. */
const UNDER_WAY: ShownField = {
  score: 16_200,
  wave: 12,
  newFlock: null,
  cleared: false,
  waitsTo: null,
  charge: 40,
};

/** Renders what stands around the sky of a game under way, laid out so. */
async function renderAround(
  layout: ShellParts,
  shown: Partial<ShownField> = {},
  way: TouchWay = "drag",
): Promise<void> {
  await render(AroundSkyComponent, {
    inputs: {
      layout,
      shown: { ...UNDER_WAY, ...shown },
      prompt: null,
      best: 21_350,
      way,
      inPlay: true,
    },
  });
}

/** Returns the part of the layout a component stands in, which only lays it out, so has no role to find it by. */
function partOf(selector: string): HTMLElement | null {
  return document.querySelector(selector)?.parentElement ?? null;
}

describe("AroundSkyComponent", () => {
  it.each([
    ["over an upright sky", UPRIGHT, UPRIGHT.readouts],
    ["at the left of a wide one", WIDE, WIDE.left],
  ])(
    "shows the score, the wave and the best %s",
    async (_where, layout, rect) => {
      await renderAround(layout);

      const readouts = partOf("app-readouts");
      expect(readouts && figures(readouts)).toEqual([
        ["Score", "16,200"],
        ["Wave", "12"],
        ["Best", "21,350"],
      ]);
      expect(readouts).toHaveStyle(cssRectStyle(rect));
    },
  );

  it.each([
    ["under an upright sky", UPRIGHT, UPRIGHT.line],
    ["at the left of a wide one", WIDE, WIDE.left],
  ])("says what the game has to say %s", async (_where, layout, rect) => {
    await renderAround(layout, { cleared: true });

    expect(screen.getByText("Wave 12 cleared!")).toBeInTheDocument();
    expect(partOf("app-line")).toHaveStyle(cssRectStyle(rect));
  });

  it.each([
    ["under an upright sky", UPRIGHT, UPRIGHT.strip],
    ["at the right of a wide one", WIDE, WIDE.right],
  ])("shows Jolt filling %s", async (_where, layout, rect) => {
    await renderAround(layout);

    expect(
      screen.getByRole("button", { name: "Jolt, static 40%" }),
    ).toBeInTheDocument();
    expect(partOf("app-jolt")).toHaveStyle(cssRectStyle(rect));
  });

  it.each([
    ["under an upright sky", UPRIGHT, UPRIGHT.strip],
    ["at the left of a wide one", WIDE, WIDE.left],
  ])("shows the buttons to slide by %s", async (_where, layout, rect) => {
    await renderAround(layout, {}, "buttons");

    expect(
      screen.getByRole("button", { name: "Slide left" }),
    ).toBeInTheDocument();
    expect(partOf("app-strip")).toHaveStyle(cssRectStyle(rect));
  });

  it("says where to drag under an upright sky, where a thumb reaches", async () => {
    await renderAround(UPRIGHT);

    expect(screen.getByText("Drag to slide")).toBeInTheDocument();
  });

  it("says no such thing beside a wide one, as a finger slides you from anywhere there", async () => {
    await renderAround(WIDE);

    expect(screen.queryByText("Drag to slide")).not.toBeInTheDocument();
  });

  describe("the keys", () => {
    /** Returns whether the keys are listed, by their heading. */
    function listed(): boolean {
      return screen.queryByRole("heading", { name: "Keys" }) !== null;
    }

    it("are listed at the right of a wide sky", async () => {
      await renderAround(WIDE);

      expect(listed()).toBe(true);
      expect(partOf("app-keys")).toHaveStyle(cssRectStyle(WIDE.right));
    });

    it("aren't around an upright one", async () => {
      await renderAround(UPRIGHT);

      expect(listed()).toBe(false);
    });

    it("aren't where there is no room for a panel", async () => {
      const right = { ...WIDE.right, width: 171 };

      await renderAround({ ...WIDE, right });

      expect(listed()).toBe(false);
    });

    it("aren't on a touch screen, which likely has none", async () => {
      installFakeViewport(1280, 800).setCoarsePointer(true);

      await renderAround(WIDE);

      expect(listed()).toBe(false);
    });

    it("aren't on a phone", async () => {
      installFakeViewport(844, 390);

      await renderAround(WIDE);

      expect(listed()).toBe(false);
    });
  });
});
