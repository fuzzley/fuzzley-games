// The 8 seats, docs/archive/fuzz-dress-up/art/wardrobe.mjs's SEATS ported line
// for line on the kit, each in the two parts look.mjs's dollSvg() draws about
// the fuzzball sitting in it or on it: its part behind the fuzzball, and its
// part in front. The cloud, the flowerpot, the swim ring and the cauldron hold
// the fuzzball inside them, so only they draw a part in front; the flowerpot is
// all in front. A seat is drawn at its own size, as the design's
// grown(seat, 1, 0, 0) leaves it.

import type { ThingId } from "../../../rules/catalog/wardrobe";
import type { ThingDrawing } from "../drawing";
import {
  box,
  button,
  disc,
  mix,
  oval,
  pom,
  shape,
  stitch,
  stroke,
} from "../kit";

/** The seats, by their ids, in the order the shelf shows them. */
export const SEAT_ART = {
  cushion: {
    view: [0, 116, 132],
    behind: (c, p) => [
      ...pom(-108, 138, 10, p.felt.cream),
      ...pom(108, 138, 10, p.felt.cream),
      ...shape(
        `M-108,98 C-116,86 -104,78 -90,82 L90,82 C104,78 116,86 108,98 L112,128 C114,142 102,146 90,144 L-90,144 C-102,146 -114,142 -112,128 Z`,
        c.main,
      ),
      ...stitch("M-100,122 L100,122", c.dark),
      ...button(0, 134, 6.5, c.dark, c.light),
    ],
    draw: () => [],
  },
  stool: {
    view: [0, 122, 120],
    behind: (c, p) => [
      ...shape(
        `M-64,112 L-48,112 L-52,156 L-62,156 Z M64,112 L48,112 L52,156 L62,156 Z`,
        p.felt.wood,
      ),
      ...box(-84, 86, 168, 30, 15, c.main),
      ...box(-84, 108, 168, 9, 4.5, p.felt.gold),
      ...[-60, -30, 0, 30, 60].flatMap((x) =>
        stroke(`M${String(x)},118 L${String(x)},128`, p.felt.gold, 3.4),
      ),
    ],
    draw: () => [],
  },
  skateboard: {
    view: [0, 122, 132],
    behind: (c, p) => [
      ...disc(-72, 136, 12, p.felt.cream),
      ...disc(72, 136, 12, p.felt.cream),
      ...disc(-72, 136, 4.5, c.dark),
      ...disc(72, 136, 4.5, c.dark),
      ...shape(
        `M-122,96 C-114,110 -102,114 -90,114 L90,114 C102,114 114,110 122,96 L127,103 C118,123 104,128 90,128 L-90,128 C-104,128 -118,123 -127,103 Z`,
        c.main,
      ),
      ...stroke("M-84,121 L84,121", c.light, 4),
    ],
    draw: () => [],
  },
  cloud: {
    view: [0, 116, 128],
    behind: (c) => [
      ...disc(-74, 116, 30, c.main),
      ...disc(-34, 102, 36, c.main),
      ...disc(24, 100, 40, c.main),
      ...disc(72, 114, 32, c.main),
      ...box(-100, 112, 200, 34, 17, c.main),
    ],
    draw: (c) => [...disc(-52, 122, 18, c.main), ...disc(46, 124, 20, c.main)],
  },
  flowerpot: {
    view: [0, 118, 110],
    draw: (c) => [
      ...shape(`M-70,100 L70,100 L58,158 L-58,158 Z`, c.dark),
      ...box(-82, 84, 164, 24, 9, c.main),
      ...stitch("M-70,96 L70,96", c.light),
    ],
  },
  swimRing: {
    view: [0, 102, 132],
    behind: (c) => oval(0, 98, 122, 34, c.dark),
    draw: (c, p) => [
      ...shape(
        `M-122,98 A122,34 0 0 0 122,98 L88,98 A88,17 0 0 1 -88,98 Z`,
        c.main,
      ),
      ...shape(
        `M-66,109 L-90,121 A122,34 0 0 0 -52,129 L-38,113 Z M66,109 L90,121 A122,34 0 0 1 52,129 L38,113 Z`,
        p.felt.white,
      ),
    ],
  },
  cauldron: {
    view: [0, 122, 116],
    behind: (c, p) => [
      ...shape(
        `M-58,150 L-44,150 L-48,168 L-58,168 Z M58,150 L44,150 L48,168 L58,168 Z`,
        p.felt.night,
      ),
      ...oval(0, 92, 92, 16, c.dark),
    ],
    draw: (c, p) => [
      ...shape(
        `M-90,94 C-98,150 -42,162 0,162 C42,162 98,150 90,94 Z`,
        p.felt.night,
      ),
      ...box(-100, 86, 200, 16, 8, mix(p.felt.night, p.felt.white, 0.16)),
      ...disc(-60, 82, 9, c.main),
      ...disc(-36, 74, 5.5, c.main),
      ...disc(60, 80, 7.5, c.main),
      ...disc(78, 70, 4.5, c.light),
    ],
  },
  giftBox: {
    view: [0, 126, 116],
    behind: (c, p) => [
      ...box(-80, 100, 160, 62, 8, c.main),
      ...box(-13, 100, 26, 62, 0, p.felt.gold),
      ...box(-90, 88, 180, 24, 9, c.dark),
      ...box(-13, 88, 26, 24, 0, p.felt.gold),
    ],
    draw: () => [],
  },
} as const satisfies Readonly<Partial<Record<ThingId, ThingDrawing>>>;
