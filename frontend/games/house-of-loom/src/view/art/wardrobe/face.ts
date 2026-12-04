// The 7 things worn on the face, docs/archive/fuzz-dress-up/art/wardrobe.mjs's
// `FACE` ported line for line on the kit: rosy cheeks, freckles, lashes, a
// mustache, star paint, fangs and big brows, each drawn in its dye in the
// fuzzball's units, about the design's eyes. The lashes are drawn in their
// dye's dark shade, as every thing takes its dye.

import type { ThingId } from "../../../rules/catalog/wardrobe";
import type { ThingDrawing } from "../drawing";
import { disc, oval, shape, star, stroke } from "../kit";

/** The things worn on the face, by their ids, in the order the shelf shows them. */
export const FACE_ART = {
  cheeks: {
    view: [0, 4, 80],
    draw: (c) => [
      ...oval(-52, 16, 13, 8.5, c.main),
      ...oval(52, 16, 13, 8.5, c.main),
    ],
  },
  freckles: {
    view: [0, 4, 80],
    draw: (c) =>
      (
        [
          [44, 14],
          [55, 9],
          [53, 21],
        ] as const
      ).flatMap(([x, y]) => [
        ...disc(x, y, 3, c.main),
        ...disc(-x, y, 3, c.main),
      ]),
  },
  lashes: {
    view: [0, -8, 70],
    draw: (c) =>
      stroke(
        ([-1, 1] as const)
          .map(
            (s) =>
              `M${s * 31},-21 L${s * 40},-31 M${s * 35},-12 L${s * 46},-17 M${s * 24},-24 L${s * 28},-36`,
          )
          .join(" "),
        c.dark,
        3.6,
      ),
  },
  mustache: {
    view: [0, 28, 74],
    draw: (c) =>
      shape(
        ([-1, 1] as const)
          .map(
            (s) =>
              `M0,22 C${s * 10},11 ${s * 32},13 ${s * 42},26 C${s * 50},37 ${s * 60},33 ${s * 62},24 C${s * 60},46 ${s * 32},49 ${s * 15},38 C${s * 8},34 ${s * 3},29 0,22 Z`,
          )
          .join(" "),
        c.main,
      ),
  },
  starPaint: {
    view: [30, 10, 60],
    draw: (c) => [
      ...star(52, 18, 12, c.main, 8),
      ...disc(66, 2, 3.2, c.main),
      ...disc(40, 34, 2.8, c.light),
    ],
  },
  fangs: {
    view: [0, 18, 56],
    draw: (c) =>
      shape(`M-15,20 L-3,20 L-9,36 Z M15,20 L3,20 L9,36 Z`, c.main, {
        stroke: { color: c.main, width: 3 },
      }),
  },
  brows: {
    view: [0, -20, 70],
    draw: (c) =>
      stroke("M-39,-33 Q-24,-45 -8,-36 M39,-33 Q24,-45 8,-36", c.main, 7.5),
  },
} as const satisfies Readonly<Partial<Record<ThingId, ThingDrawing>>>;
