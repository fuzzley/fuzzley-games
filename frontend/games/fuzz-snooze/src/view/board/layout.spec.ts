import { itemAt } from "@fz/core/records";
import { type CssRect, type Viewport, roomInside } from "@fz/phaser/layout";
import { viewport } from "@fz/phaser/testing/pure";
import {
  type BesideParts,
  type StackedParts,
  acrossOf,
  cssLayoutOf,
  downOf,
  layoutOf,
} from "./layout";

/** Returns a canvas in the room a stage has, so far in from each of its edges, in CSS pixels. */
function stage(
  width: number,
  height: number,
  margin: number,
  ratio = 1,
): Viewport {
  const insets = { top: margin, right: margin, bottom: margin, left: margin };
  return viewport(width, height, ratio, insets);
}

/**
 * The stages the page's shapes leave the board, at a ratio: a window less
 * the bar along its top, 73 CSS pixels tall, or, on a phone, along its foot,
 * 60 tall, or down its end, 64 wide.
 */
const STAGES = {
  roomy: (ratio: number) => stage(1280, 727, 24, ratio),
  phone: (ratio: number) => stage(390, 784, 12, ratio),
  small: (ratio: number) => stage(375, 493, 12, ratio),
  smallest: (ratio: number) => stage(320, 420, 12, ratio),
  onItsSide: (ratio: number) => stage(780, 390, 12, ratio),
  smallOnItsSide: (ratio: number) => stage(504, 320, 12, ratio),
} as const;

/** Names a stage the page's shapes leave the board. */
type StageName = keyof typeof STAGES;

/** Every stage's name. */
const STAGE_NAMES = Object.keys(STAGES) as StageName[];

/** Every stage at a whole pixel ratio and at two a zoom or a phone gives. */
const STAGES_AT_RATIOS = STAGE_NAMES.flatMap((name) =>
  [1, 1.25, 2.625].map((ratio) => ({ name, ratio })),
);

/** The least a width of the sky may be on each stage, in CSS pixels. */
const FLOORS: Readonly<Record<StageName, number>> = {
  roomy: 40,
  phone: 38,
  small: 24,
  smallest: 20,
  onItsSide: 22,
  smallOnItsSide: 17,
};

/** Where a rectangle's edges lie, in device pixels. */
interface Edges {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Returns where a rectangle's edges lie, each times a ratio. */
function edgesOf({ x, y, width, height }: CssRect, ratio: number): Edges {
  return {
    left: x * ratio,
    top: y * ratio,
    right: (x + width) * ratio,
    bottom: (y + height) * ratio,
  };
}

/** How far an edge may be off for the rounding of a size in CSS pixels. */
const ROUNDING = 1e-6;

/** Returns whether a rectangle lies inside another. */
function liesIn(inner: Edges, outer: Edges): boolean {
  return (
    inner.left >= outer.left - ROUNDING &&
    inner.top >= outer.top - ROUNDING &&
    inner.right <= outer.right + ROUNDING &&
    inner.bottom <= outer.bottom + ROUNDING
  );
}

/** Returns whether a rectangle lies past another, to its right or under it. */
function liesPast(next: Edges, last: Edges): boolean {
  return next.left > last.right || next.top > last.bottom;
}

/** The parts of a layout, in one column with the sky, or a failure where they aren't. */
function stackedOf(viewport: Viewport): StackedParts {
  const { parts } = layoutOf(viewport);
  if (parts.arrangement !== "stacked") throw new Error("They lie beside it.");
  return parts;
}

/** The parts of a layout, on either side of the sky, or a failure where they aren't. */
function besideOf(viewport: Viewport): BesideParts {
  const { parts } = layoutOf(viewport);
  if (parts.arrangement !== "beside") throw new Error("They lie in a column.");
  return parts;
}

/** Returns every rectangle of a layout: the sky's, and each part's. */
function rectsOf(viewport: Viewport): readonly CssRect[] {
  const { css, parts } = layoutOf(viewport);
  return parts.arrangement === "stacked"
    ? [parts.readouts, css, parts.line, parts.strip]
    : [parts.left, css, parts.right];
}

describe("layoutOf", () => {
  it.each(STAGES_AT_RATIOS)(
    "draws a width at no less than its floor on a $name stage at a ratio of $ratio, but for the part of a device pixel it can't",
    ({ name, ratio }) => {
      const { cell } = layoutOf(STAGES[name](ratio));

      expect(cell).toBeGreaterThanOrEqual(Math.floor(FLOORS[name] * ratio));
    },
  );

  it("grows a width no larger than 48 CSS pixels, however large the window", () => {
    const { cell } = layoutOf(viewport(2560, 1440, 2));

    expect(cell).toBe(96);
  });

  describe.each(STAGES_AT_RATIOS)(
    "on a $name stage at a ratio of $ratio",
    ({ name, ratio }) => {
      const canvas = STAGES[name](ratio);
      const rects = rectsOf(canvas).map((rect) => edgesOf(rect, ratio));

      it("lays the sky and each part in whole device pixels", () => {
        const edges = rects.flatMap(({ left, top, right, bottom }) => [
          left,
          top,
          right,
          bottom,
        ]);

        const between = edges.filter(
          (edge) => Math.abs(edge - Math.round(edge)) > ROUNDING,
        );
        expect(between).toEqual([]);
      });

      it("keeps the sky and each part inside the chrome", () => {
        const room = edgesOf(roomInside(canvas), 1);

        expect(rects.filter((rect) => !liesIn(rect, room))).toEqual([]);
      });

      it("keeps each part clear of the sky and of the next", () => {
        const clear = rects
          .slice(1)
          .map((rect, at) => liesPast(rect, itemAt(rects, at)));

        expect(clear).not.toContain(false);
      });
    },
  );

  it("keeps a width a device pixel on a canvas too small for the sky", () => {
    expect(layoutOf(viewport(4, 4, 1)).cell).toBe(1);
  });

  describe("on an upright phone", () => {
    it("lays the readouts, the sky, the line and a strip 108 CSS pixels tall in one column, as wide as the room", () => {
      const canvas = STAGES.phone(1);

      // The room is 366 by 760 from 12 in. A width of 40 leaves 196 of it
      // beside the sky and its edges, just what the parts take at their
      // most: 44, 20 and 108, and three gaps of 8.
      expect(rectsOf(canvas)).toEqual([
        { x: 12, y: 12, width: 366, height: 44 },
        { x: 15, y: 66, width: 360, height: 560 },
        { x: 12, y: 636, width: 366, height: 20 },
        { x: 12, y: 664, width: 366, height: 108 },
      ]);
    });

    it("shrinks the strip to 72 CSS pixels on a short one, and only then the sky", () => {
      // The first spares the parts just their least at 40 a width, the most
      // the room holds across; the second is 20 less tall, and 38 a width
      // gives back 8 of what it takes.
      const short = stage(390, 700, 12);
      const shorter = stage(390, 680, 12);

      expect({
        strips: [
          stackedOf(short).strip.height,
          stackedOf(shorter).strip.height,
        ],
        widths: [layoutOf(short).cell, layoutOf(shorter).cell],
      }).toEqual({ strips: [72, 75], widths: [40, 38] });
    });

    it("grows every part together as the room spares more", () => {
      // Half the 84 between the parts' least and their most.
      const { readouts, line, strip } = stackedOf(stage(390, 742, 12));

      expect([readouts.height, line.height, strip.height]).toEqual([
        31, 18, 90,
      ]);
    });
  });

  it("holds the parts to the widest sky on a tall window, all of it centered", () => {
    const { css } = layoutOf(viewport(800, 1200, 1));
    const { readouts, strip } = stackedOf(viewport(800, 1200, 1));

    // The widest sky is 432 across, 436 with its edges.
    expect({
      sky: [css.x, css.width],
      strip: [strip.x, strip.width],
      over: readouts.y,
      under: 1200 - strip.y - strip.height,
    }).toEqual({
      sky: [184, 432],
      strip: [182, 436],
      over: 164,
      under: 164,
    });
  });

  describe("on a wide window", () => {
    it("stands a panel on either side of the sky, as tall as it with its edge", () => {
      // The sky is 432 by 672 from 424 in, its edges 2 more on each side.
      expect(rectsOf(STAGES.roomy(1))).toEqual([
        { x: 90, y: 25, width: 320, height: 676 },
        { x: 424, y: 27, width: 432, height: 672 },
        { x: 870, y: 25, width: 320, height: 676 },
      ]);
    });

    it("lays the parts beside a sky that is as large either way", () => {
      expect(layoutOf(viewport(1920, 1100, 1)).parts.arrangement).toBe(
        "beside",
      );
    });
  });

  it.each([
    { width: 600, arrangement: "beside", cell: 38 },
    { width: 560, arrangement: "stacked", cell: 37 },
  ])(
    "lays the parts $arrangement on a window nearly square, $width by 640, as that leaves the larger sky",
    ({ width, arrangement, cell }) => {
      const layout = layoutOf(viewport(width, 640, 1));

      expect([layout.parts.arrangement, layout.cell]).toEqual([
        arrangement,
        cell,
      ]);
    },
  );

  describe("on a phone on its side", () => {
    it("takes all the room beside the sky where it spares no panel", () => {
      const canvas = STAGES.smallOnItsSide(1);

      const { left, right } = besideOf(canvas);

      // 480 less a sky of 184 with its edges leaves 148 on either side, 12
      // of it the gap.
      expect([left, right].map(({ x, width }) => [x, width])).toEqual([
        [12, 136],
        [356, 136],
      ]);
    });

    it("leaves Jolt 112 CSS pixels at the least, the sky giving way", () => {
      // The room down holds 26 a width, and 440 across only 20 with a gap of
      // 12 and 112 on either side.
      const canvas = viewport(440, 380, 1);

      expect([layoutOf(canvas).cell, besideOf(canvas).right.width]).toEqual([
        20, 116,
      ]);
    });
  });
});

describe("cssLayoutOf", () => {
  it("says where the sky and the shell's parts lie, and how large a width is, in CSS pixels", () => {
    const layout = layoutOf(STAGES.phone(2));

    expect(cssLayoutOf(layout)).toEqual({
      ...layout.parts,
      sky: layout.css,
      oneWidth: 40,
    });
  });
});

describe("acrossOf and downOf", () => {
  it("put the sky's foot on the left at its bottom left, and its top on the right at its top right", () => {
    const layout = layoutOf(viewport(400, 300, 1));
    const { x, y, width, height } = layout;

    expect([acrossOf(layout, 0), downOf(layout, 0)]).toEqual([x, y + height]);
    expect([acrossOf(layout, 9), downOf(layout, 14)]).toEqual([x + width, y]);
  });
});
