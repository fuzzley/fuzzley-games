// The 9 things worn at the neck, docs/archive/fuzz-dress-up/art/wardrobe.mjs's
// NECK ported line for line on the kit, each over the fur at the bottom of
// the fuzzball's disc: a scarf, a bow tie, pearls, a flower garland, a
// bandana, a medal, a cape, a ruff and a star necklace. The cape alone has
// a part behind the fur, its cloth, apart from its clasps over it.

import { itemAt } from "@fz/core/records";
import type { ThingId } from "../../../rules/catalog/wardrobe";
import type { ThingDrawing } from "../drawing";
import { bow, box, disc, flower, oval, pts, shape, star, stroke } from "../kit";

/** Describes a place along a curve: where it lies, and the curve's slope there in degrees. */
type Hung = readonly [x: number, y: number, slope: number];

/** Returns places evenly along a curve that sags in its middle, as a necklace hangs, its ends a height down and its middle a sag below them. */
function hang(
  count: number,
  half: number,
  top: number,
  sag: number,
): readonly Hung[] {
  return Array.from({ length: count }, (_, i): Hung => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = -half + 2 * half * t;
    return [x, top + 4 * sag * t * (1 - t), ((1 - 2 * t) * sag * 57.3) / half];
  });
}

/** The things worn at the neck, by their ids, in the order the shelf shows them. */
export const NECK_ART = {
  scarf: {
    view: [0, 66, 108],
    draw: (c) => [
      ...shape(`M52,58 L46,116 L70,112 L72,62 Z`, c.main),
      ...shape(`M66,58 L84,108 L104,98 L80,54 Z`, c.dark),
      ...stroke("M48,112 L49,122 M57,111 L58,121 M66,110 L67,120", c.main, 3.4),
      ...shape(`M-96,28 Q0,66 96,28 L86,56 Q0,96 -86,56 Z`, c.main),
      ...stroke("M-66,52 L-58,74 M-22,62 L-20,86 M22,62 L20,86", c.light, 7),
      ...box(44, 44, 30, 28, 10, c.dark, 12),
    ],
  },
  bowTie: {
    view: [0, 46, 62],
    draw: (c) => [
      ...bow(0, 46, 76, c.main, c.dark),
      ...disc(-22, 46, 3.4, c.light),
      ...disc(22, 46, 3.4, c.light),
    ],
  },
  pearls: {
    view: [0, 54, 90],
    draw: (c) =>
      hang(11, 74, 36, 36).flatMap(([x, y]) => [
        ...disc(x, y, 7.6, c.main),
        ...disc(x - 2, y - 2, 2.2, c.light),
      ]),
  },
  garland: {
    view: [0, 56, 104],
    draw: (c, p) => [
      ...stroke("M-86,22 Q0,104 86,22", p.felt.leaf, 6),
      ...hang(7, 84, 24, 40).flatMap(([x, y], i) =>
        flower(
          x,
          y,
          16,
          itemAt([c.main, p.felt.white, c.light], i % 3),
          p.felt.gold,
          6,
          i * 23,
        ),
      ),
    ],
  },
  bandana: {
    view: [0, 62, 104],
    draw: (c) => [
      ...shape(`M-94,28 Q0,62 94,28 L62,58 L0,100 L-62,58 Z`, c.main, {
        stroke: { color: c.main, width: 5 },
      }),
      ...disc(0, 66, 5.5, c.light),
      ...disc(-28, 56, 4.5, c.light),
      ...disc(28, 56, 4.5, c.light),
      ...disc(0, 86, 4, c.light),
    ],
  },
  medal: {
    view: [0, 58, 70],
    draw: (c, p) => [
      ...shape(`M-44,24 L-24,22 L8,62 L-8,70 Z`, c.main),
      ...shape(`M44,24 L24,22 L-8,62 L8,70 Z`, c.dark),
      ...disc(0, 78, 19, p.felt.gold),
      ...star(0, 78, 10, p.felt.cream, 0),
    ],
  },
  cape: {
    view: [0, 70, 150],
    behind: (c) =>
      shape(
        `M-70,10 C-146,52 -158,124 -132,152 Q-99,128 -66,152 Q-33,128 0,152 Q33,128 66,152 Q99,128 132,152 C158,124 146,52 70,10 Z`,
        c.dark,
      ),
    draw: (c, p) => [
      ...shape(`M-58,30 L-6,50 L-44,80 Z M58,30 L6,50 L44,80 Z`, c.main, {
        stroke: { color: c.main, width: 6 },
      }),
      ...disc(0, 52, 8, p.felt.gold),
    ],
  },
  ruff: {
    view: [0, 76, 110],
    draw: (c, p) =>
      hang(11, 94, 44, 42).flatMap(([x, y, slope], i) => [
        ...oval(x, y, 12, 20, i % 2 === 1 ? p.felt.white : c.main, -slope),
        ...stroke(
          `M${pts(x, y - 10)} L${pts(x, y + 10)}`,
          i % 2 === 1 ? c.light : c.dark,
          2.4,
          { transform: `rotate(${String(-slope)} ${pts(x, y)})` },
        ),
      ]),
  },
  starChain: {
    view: [0, 56, 84],
    draw: (c, p) => [
      ...stroke("M-70,34 Q0,100 70,34", p.felt.steel, 2.8),
      ...star(-34, 57, 8, c.light, -12),
      ...star(34, 57, 8, c.light, 12),
      ...star(0, 70, 16, c.main, 0),
    ],
  },
} as const satisfies Readonly<Partial<Record<ThingId, ThingDrawing>>>;
