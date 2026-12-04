// The 7 things that hang from a room's ceiling, docs/archive/fuzz-dress-up/art/
// decor-shell.mjs's last DRAWINGS ported line for line on the kit, with
// its `BAT`: a hanging lamp, a paper lantern, a star mobile, a hanging
// plant, a string of flags, a chandelier and paper bats, each in its dye
// and the palette's felts, over the middle of the room.

import type { RoomThingId } from "../../../rules/catalog/room_things";
import type { ThingDrawing } from "../drawing";
import {
  box,
  disc,
  group,
  oval,
  pts,
  shape,
  star,
  stitch,
  stroke,
} from "../kit";
import { along, crescent } from "./shell_kit";
import { ROOM_VIEWS } from "./views";

/** The path of a paper bat about its own middle, 46 units from tip to tip. */
const BAT =
  "M0,-4 L3.4,-10 L6,-4 Q14,-11 23,-5 Q18,-1 17,6 Q13,2 9,7 Q6,5 0,11 Q-6,5 -9,7 Q-13,2 -17,6 Q-18,-1 -23,-5 Q-14,-11 -6,-4 L-3.4,-10 Z";

/** The things that hang from the ceiling, by their ids, in the order the shelf shows them. */
export const ABOVE_ART = {
  pendant: {
    view: ROOM_VIEWS.pendant,
    draw: (c, p) => [
      ...stroke("M0,-200 V-166", p.felt.taupe, 2.6),
      ...disc(0, -126, 9, p.spark),
      ...shape(
        "M-36,-128 C-36,-152 -18,-164 0,-164 C18,-164 36,-152 36,-128 Z",
        c.main,
      ),
      ...box(-39, -134, 78, 9, 4.5, c.dark),
      ...box(-6, -171, 12, 9, 3, c.dark),
    ],
  },
  paperLantern: {
    view: ROOM_VIEWS.paperLantern,
    draw: (c, p) => [
      ...stroke("M0,-200 V-186", p.felt.taupe, 2.6),
      ...stroke("M0,-128 V-119", c.dark, 4.4),
      ...oval(0, -157, 37, 29, c.main),
      ...oval(-15, -166, 6, 10, c.light, 24),
      ...stroke(
        "M-33,-169 Q0,-162 33,-169 M-37,-157 Q0,-149 37,-157 M-33,-145 Q0,-137 33,-145",
        c.dark,
        2.2,
      ),
      ...box(-10, -190, 20, 7, 2.5, p.felt.wood),
      ...box(-8, -131, 16, 6, 2.5, p.felt.wood),
    ],
  },
  starMobile: {
    view: ROOM_VIEWS.starMobile,
    draw: (c, p) => [
      ...stroke(
        "M0,-200 V-187 M-42,-182 V-170 M-21,-185.5 V-140 M0,-187 V-162 M21,-185.5 V-136 M42,-182 V-168",
        p.felt.taupe,
        1.8,
      ),
      ...stroke("M-46,-181 Q0,-193 46,-181", p.felt.wood, 4.4),
      ...star(-42, -164, 9, c.main, -8),
      ...star(-21, -132, 9, c.light, 14),
      ...crescent(-2, -151, 11, p.felt.straw),
      ...star(21, -128, 9, c.light, -12),
      ...star(42, -162, 9, c.main, 10),
    ],
  },
  hangingPlant: {
    view: ROOM_VIEWS.hangingPlant,
    draw: (c, p) => [
      ...stroke(
        "M0,-200 V-188 L-24,-152 M0,-188 L24,-152 M0,-188 V-152",
        p.felt.taupe,
        2.2,
      ),
      ...stroke(
        "M-20,-152 C-34,-152 -40,-138 -37,-124 M20,-152 C33,-154 41,-144 39,-131",
        c.dark,
        2.6,
      ),
      ...shape("M-26,-154 L26,-154 L20,-128 Q0,-123 -20,-128 Z", p.felt.oat),
      ...box(-29, -157, 58, 9, 4.5, p.felt.taupe),
      ...oval(-13, -162, 12, 7, c.main, -32),
      ...oval(13, -163, 12, 7, c.main, 32),
      ...oval(0, -168, 7, 12, c.light),
      ...oval(-33, -148, 7, 4.5, c.main, 40),
      ...oval(-39, -136, 7, 4.5, c.light, -70),
      ...oval(-37, -123, 7, 4.5, c.main, 70),
      ...oval(32, -150, 7, 4.5, c.main, -30),
      ...oval(40, -141, 7, 4.5, c.light, 70),
      ...oval(39, -129, 7, 4.5, c.main, -80),
    ],
  },
  flags: {
    view: ROOM_VIEWS.flags,
    draw: (c, p) => [
      ...stroke("M-62,-200 Q0,-144 62,-200", p.felt.taupe, 2.4),
      ...[0, 1, 2, 3, 4].flatMap((i) => {
        const { x, y, slope } = along(0.1 + i * 0.2, -62, 62, -200, 28);
        const lean = slope * 10;
        const side = (s: number, down: number): string =>
          pts(x + s * 10, y + s * lean + down);
        return [
          ...shape(
            `M${side(-1, 0)} L${side(1, 0)} L${side(1, 32)} L${pts(x, y + 24)} L${side(-1, 32)} Z`,
            i % 2 === 1 ? c.light : c.main,
          ),
          ...shape(
            `M${side(-1, 8)} L${side(1, 8)} L${side(1, 14)} L${side(-1, 14)} Z`,
            i % 2 === 1 ? c.main : c.light,
          ),
        ];
      }),
    ],
  },
  chandelier: {
    view: ROOM_VIEWS.chandelier,
    draw: (c, p) => [
      ...stitch("M0,-200 V-186", c.dark, 3, "3 5"),
      ...stroke(
        "M0,-146 C-7,-130 -20,-132 -20,-158 M0,-146 C7,-130 20,-132 20,-158 M0,-146 C-16,-116 -44,-124 -44,-158 M0,-146 C16,-116 44,-124 44,-158",
        c.main,
        4.6,
      ),
      ...box(-4.5, -188, 9, 46, 4.5, c.main),
      ...disc(0, -139, 7.5, c.main),
      ...disc(0, -128, 4, c.light),
      ...[-44, -20, 20, 44].flatMap((x) => [
        ...box(x - 3.5, -177, 7, 16, 2, p.felt.cream),
        ...oval(x, -183, 3.4, 5.4, p.spark),
        ...box(x - 7.5, -164, 15, 6, 3, c.dark),
      ]),
      ...disc(-31, -122, 3.4, c.light),
      ...disc(31, -122, 3.4, c.light),
    ],
  },
  paperBats: {
    view: ROOM_VIEWS.paperBats,
    draw: (c, p) => [
      ...stroke(
        "M-38,-200 V-178 M0,-200 V-142 M38,-200 V-170",
        p.felt.steel,
        1.8,
      ),
      ...(
        [
          [-38, -171, 0.95, -8],
          [0, -134, 1.15, 5],
          [38, -163, 0.9, 10],
        ] as const
      ).flatMap(([x, y, size, turn]) =>
        group(
          `translate(${String(x)} ${String(y)}) rotate(${String(turn)}) scale(${String(size)})`,
          [
            ...shape(BAT, c.main),
            ...disc(-2.6, 0.5, 1.5, c.light),
            ...disc(2.6, 0.5, 1.5, c.light),
          ],
        ),
      ),
    ],
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
