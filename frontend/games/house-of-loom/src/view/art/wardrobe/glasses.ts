// The 7 pairs of glasses, docs/archive/fuzz-dress-up/art/wardrobe.mjs's
// `GLASSES` ported line for line on the kit, with the arms they hang from:
// round glasses, sunglasses, star glasses, a monocle, goggles, an eye patch and
// a visor, each drawn in its dye in the fuzzball's units over the design's
// eyes, and grown as the design grows them to read on the fuzzball. The star
// glasses' frames are filled by the even-odd rule, so each star is a ring about
// its lens, and stroked.

import { keysOf, recordOf } from "@fz/core/records";
import type { ThingId } from "../../../rules/catalog/wardrobe";
import { type ThingDrawing, grown } from "../drawing";
import { type Art, box, disc, shape, starPath, stitch, stroke } from "../kit";

/** Returns the arms of a pair of glasses, from the frames to the sides of the head, at a height. */
function arms(color: number, y = -10): Art {
  return stroke(`M-43,${y} L-92,${y - 8} M43,${y} L92,${y - 8}`, color, 4.5);
}

/** The glasses as the design draws them, before they are grown, by their ids, in the order the shelf shows them. */
const GLASSES = {
  roundSpecs: {
    view: [0, -8, 96],
    draw: (c, p) => [
      ...arms(c.main),
      ...disc(-23, -6, 21, p.felt.glass, { opacity: 0.2 }),
      ...disc(23, -6, 21, p.felt.glass, { opacity: 0.2 }),
      ...stroke(
        "M-2,-8 Q0,-11 2,-8 M-44,-6 a21,21 0 1 0 42,0 a21,21 0 1 0 -42,0 M2,-6 a21,21 0 1 0 42,0 a21,21 0 1 0 -42,0",
        c.main,
        5,
      ),
    ],
  },
  shades: {
    view: [0, -8, 96],
    draw: (c, p) => [
      ...arms(c.main, -18),
      ...shape(
        `M-46,-22 L-3,-22 C-3,0 -10,15 -24,15 C-39,15 -46,0 -46,-22 Z M3,-22 L46,-22 C46,0 39,15 24,15 C10,15 3,0 3,-22 Z`,
        p.felt.night,
        { opacity: 0.86 },
      ),
      ...stroke("M-36,-12 L-28,-2 M12,-12 L20,-2", p.felt.glass, 3, {
        opacity: 0.7,
      }),
      ...box(-48, -28, 96, 9, 4.5, c.main),
    ],
  },
  starSpecs: {
    view: [0, -8, 96],
    draw: (c) => [
      ...arms(c.main),
      ...shape(
        `${starPath(-27, -5, 36, 0)} ${starPath(-27, -5, 19, 0)} ${starPath(27, -5, 36, 0)} ${starPath(27, -5, 19, 0)}`,
        c.main,
        { rule: "evenodd", stroke: { color: c.main, width: 3 } },
      ),
      ...box(-7, -10, 14, 6, 3, c.main),
    ],
  },
  monocle: {
    view: [26, 18, 78],
    draw: (c, p) => [
      ...disc(23, -6, 22, p.felt.glass, { opacity: 0.22 }),
      ...stroke("M1,-6 a22,22 0 1 0 44,0 a22,22 0 1 0 -44,0", c.main, 5),
      ...stitch("M38,12 C48,40 62,62 74,84", c.main, 2.6, "1 6"),
    ],
  },
  goggles: {
    view: [0, -8, 104],
    draw: (c, p) => [
      ...stroke("M-98,-12 Q0,-2 98,-12", c.dark, 13),
      ...disc(-24, -6, 25, c.main),
      ...disc(24, -6, 25, c.main),
      ...box(-8, -11, 16, 10, 4, c.main),
      ...disc(-24, -6, 18, p.felt.glass, { opacity: 0.55 }),
      ...disc(24, -6, 18, p.felt.glass, { opacity: 0.55 }),
    ],
  },
  eyePatch: {
    view: [0, -14, 104],
    draw: (c, p) => [
      ...stroke("M-98,8 L-40,-14 M-8,-24 L84,-60", p.felt.night, 4.6),
      ...shape(
        `M-43,-22 L-5,-25 C-3,-1 -11,15 -24,15 C-37,14 -45,-2 -43,-22 Z`,
        p.felt.night,
        { stroke: { color: p.felt.night, width: 4 } },
      ),
      ...stitch("M-37,-16 L-11,-18", c.main, 2.2, "4 5"),
    ],
  },
  visor: {
    view: [0, -10, 104],
    draw: (c, p) => [
      ...stroke("M-96,-18 L-56,-14 M96,-18 L56,-14", c.dark, 9),
      ...shape(`M-60,-30 Q0,-38 60,-30 L55,6 Q0,16 -55,6 Z`, c.main, {
        opacity: 0.72,
        stroke: { color: c.main, width: 4 },
      }),
      ...stroke("M-60,-31 Q0,-39 60,-31", c.dark, 7),
      ...stroke("M-44,-20 L-26,-22", p.felt.white, 4, { opacity: 0.75 }),
    ],
  },
} as const satisfies Readonly<Partial<Record<ThingId, ThingDrawing>>>;

/** A pair of glasses, such as "monocle". */
export type GlassesId = keyof typeof GLASSES;

/**
 * The glasses, by their ids, in the order the shelf shows them, as the
 * design draws them on the fuzzball: each grown 1.12 times its size about
 * the eyes' middle, 6 units above the head's.
 */
export const GLASSES_ART: Readonly<Record<GlassesId, ThingDrawing>> = recordOf(
  keysOf(GLASSES),
  (id) => grown<ThingDrawing>(GLASSES[id], 1.12, 0, -6),
);
