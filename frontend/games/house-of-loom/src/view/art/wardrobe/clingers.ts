// The 15 clingers, docs/archive/fuzz-dress-up/art/wardrobe.mjs's CLINGERS
// ported line for line on the kit: small things that stick in the fur, each
// drawn about its own middle, for the stage to set at one of the fur's places,
// `CLING_SPOTS`, turned and grown there. A clinger draws nothing behind the
// fur.

import type { ThingId } from "../../../rules/catalog/wardrobe";
import type { ThingDrawing } from "../drawing";
import {
  bow,
  button,
  disc,
  flower,
  pom,
  pts,
  shape,
  star,
  starPath,
  stroke,
} from "../kit";

/** The clingers, by their ids, in the order the shelf shows them. */
export const CLINGER_ART = {
  daisy: {
    view: [0, 0, 24],
    draw: (c, p) => flower(0, 0, 17, c.main, p.felt.gold, 7),
  },
  leaf: {
    view: [0, 0, 24],
    draw: (c) => [
      ...shape(`M-17,7 C-13,-12 8,-19 19,-13 C17,7 1,17 -17,7 Z`, c.main),
      ...stroke("M-15,6 C-4,0 8,-8 17,-12", c.dark, 2.4),
    ],
  },
  ladybug: {
    view: [0, 0, 24],
    draw: (c, p) => [
      ...disc(0, -11, 7, p.felt.night),
      ...disc(0, 2, 13.5, c.main),
      ...stroke("M0,-10 L0,15", p.felt.night, 2.4),
      ...disc(-6, -1, 3, p.felt.night),
      ...disc(6, 2, 3, p.felt.night),
      ...disc(-5, 9, 2.4, p.felt.night),
    ],
  },
  star: {
    view: [0, 0, 24],
    draw: (c) => star(0, 0, 17, c.main, 0),
  },
  moon: {
    view: [0, 0, 24],
    draw: (c) =>
      shape(`M6,-16 A17,17 0 1 0 6,16 A11,11 0 1 1 6,-16 Z`, c.main, {
        stroke: { color: c.main, width: 3 },
      }),
  },
  bow: {
    view: [0, 0, 26],
    draw: (c) => bow(0, 0, 40, c.main, c.dark),
  },
  button: {
    view: [0, 0, 24],
    draw: (c) => button(0, 0, 14, c.main, c.dark),
  },
  shell: {
    view: [0, 0, 24],
    draw: (c) => [
      ...shape(
        `M0,15 C-24,10 -23,-12 -11,-15 C-6,-19 6,-19 11,-15 C23,-12 24,10 0,15 Z`,
        c.light,
      ),
      ...stroke("M0,13 L-11,-9 M0,13 L0,-14 M0,13 L11,-9", c.main, 2.4),
    ],
  },
  bolt: {
    view: [0, 0, 24],
    draw: (c) =>
      shape(`M5,-18 L-11,2 L-1,2 L-6,18 L12,-4 L2,-4 Z`, c.main, {
        stroke: { color: c.main, width: 3.4 },
      }),
  },
  burr: {
    view: [0, 0, 24],
    draw: (c) => [
      ...shape(starPath(0, 0, 17, 0, 10, 0.56), c.main, {
        stroke: { color: c.main, width: 2 },
      }),
      ...disc(0, 0, 6, c.dark),
    ],
  },
  spider: {
    view: [0, 0, 26],
    draw: (c, p) => [
      ...stroke(
        [-1, 1]
          .map(
            (s) =>
              `M${String(s * 6)},0 L${String(s * 17)},-10 M${String(s * 7)},3 L${String(s * 20)},1 M${String(s * 7)},6 L${String(s * 18)},11 M${String(s * 5)},9 L${String(s * 12)},18`,
          )
          .join(" "),
        p.felt.night,
        2.6,
      ),
      ...disc(0, 4, 10, p.felt.night),
      ...disc(0, -8, 6.5, p.felt.night),
      ...disc(-2.6, -9, 1.7, c.light),
      ...disc(2.6, -9, 1.7, c.light),
    ],
  },
  pompom: {
    view: [0, 0, 24],
    draw: (c) => pom(0, 0, 17, c.main),
  },
  heart: {
    view: [0, 0, 24],
    draw: (c) =>
      shape(`M0,15 C-24,-2 -15,-20 0,-9 C15,-20 24,-2 0,15 Z`, c.main, {
        stroke: { color: c.main, width: 3 },
      }),
  },
  feather: {
    view: [0, 0, 26],
    draw: (c) => [
      ...shape(`M-13,15 C-19,-7 -4,-23 15,-19 C17,0 5,16 -13,15 Z`, c.main),
      ...stroke(
        "M-17,20 L10,-14 M-4,4 L-10,-4 M2,-3 L-3,-12 M-2,2 L8,4",
        c.dark,
        2.3,
      ),
    ],
  },
  snowflake: {
    view: [0, 0, 24],
    draw: (c) => [
      ...stroke(
        [0, 60, 120]
          .map((turn) => {
            const a = (turn * Math.PI) / 180;
            const x = 17 * Math.sin(a);
            const y = -17 * Math.cos(a);
            return `M${pts(-x, -y)} L${pts(x, y)}`;
          })
          .join(" "),
        c.main,
        4,
      ),
      ...disc(0, 0, 4.5, c.light),
    ],
  },
} as const satisfies Readonly<Partial<Record<ThingId, ThingDrawing>>>;
