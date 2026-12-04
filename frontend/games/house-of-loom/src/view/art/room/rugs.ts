// A room's 7 rugs, docs/archive/fuzz-dress-up/art/decor-floor.mjs's RUGS ported
// line for line on the kit, with its `ring()`, `mat()`, `onBand()` and
// `patch()`: a round rug, a braided rug, a runner, a star rug, a flower
// rug, a patchwork rug and a shaggy rug, each lying flat in its dye in the
// middle of the floor, under the fuzzball.

import { createXorshift } from "@fz/core/random";
import type { RoomThingId } from "../../../rules/catalog/room_things";
import type { DyeInks } from "../art_palette";
import type { ThingDrawing } from "../drawing";
import {
  type Art,
  disc,
  group,
  mix,
  oval,
  polar,
  pts,
  shape,
  star,
  stitch,
  stroke,
} from "../kit";
import { soft } from "./floor_kit";
import { ROOM_VIEWS } from "./views";

/** Returns the path of an oval, for a row of stitches to follow. */
function ring(cx: number, cy: number, rx: number, ry: number): string {
  return `M${pts(cx - rx, cy)} a${pts(rx, ry)} 0 1 0 ${pts(2 * rx, 0)} a${pts(rx, ry)} 0 1 0 ${pts(-2 * rx, 0)}`;
}

/** Returns an oval rug in its dye, a darker edge showing along its near side. */
function mat(c: DyeInks, rx: number, ry: number): Art {
  return [
    ...oval(0, 156, rx + 2, ry + 1, c.dark),
    ...oval(0, 154, rx, ry, c.main),
  ];
}

/**
 * Returns a place on a rug that lies as a flat band, its far edge shorter
 * than its near one.
 *
 * @param across From -1 at its left end to 1 at its right.
 * @param toward From 0 at its far edge to 1 at its near one.
 */
function onBand(across: number, toward: number): string {
  return pts(across * (104 + 16 * toward), 127 + 56 * toward);
}

/**
 * Returns the path of a piece of a rug that lies as a flat band.
 *
 * @param from Its left side, from -1 to 1 across the rug.
 * @param to Its right side.
 * @param far Its far side, from 0 to 1 toward the near edge.
 * @param near Its near side.
 */
function patch(from: number, to: number, far = 0, near = 1): string {
  return `M${onBand(from, far)} L${onBand(to, far)} L${onBand(to, near)} L${onBand(from, near)} Z`;
}

/** The rugs, by their ids, in the order the shelf shows them. */
export const RUG_ART = {
  roundRug: {
    view: ROOM_VIEWS.roundRug,
    draw: (c) => [
      ...mat(c, 120, 30),
      ...oval(0, 154, 94, 22.5, c.light),
      ...oval(0, 154, 80, 18.5, c.main),
      ...stitch(ring(0, 154, 107, 26), c.dark, 2),
    ],
  },
  braided: {
    view: ROOM_VIEWS.braided,
    draw: (c, p) =>
      (
        [
          [c.main, c.dark],
          [p.felt.cream, c.light],
          [c.dark, c.main],
          [c.light, p.felt.cream],
          [c.main, c.dark],
        ] as const
      ).flatMap(([fill, twist], i) => {
        const rx = 124 - i * 23;
        const ry = 33 - i * 6.1;
        return [
          ...oval(0, 154, rx, ry, fill),
          ...stitch(ring(0, 154, rx - 11.5, ry - 3.1), twist, 3, "7 7"),
        ];
      }),
  },
  runner: {
    view: ROOM_VIEWS.runner,
    draw: (c, p) => {
      let light = "";
      let dark = "";
      for (let i = 1; i < 11; i += 2) {
        const stripe = patch((i * 2) / 11 - 1, ((i + 1) * 2) / 11 - 1);
        if (i % 4 === 1) light += stripe;
        else dark += stripe;
      }
      const fringe = [0.08, 0.29, 0.5, 0.71, 0.92]
        .map((s) => `M${onBand(-1, s)} h-8 M${onBand(1, s)} h8`)
        .join(" ");
      return [
        ...stroke(fringe, p.felt.cream, 3.4),
        ...soft(patch(-1, 1), c.main, 4),
        ...shape(light, c.light),
        ...shape(dark, c.dark),
      ];
    },
  },
  starRug: {
    view: ROOM_VIEWS.starRug,
    draw: (c, p) => [
      ...mat(c, 124, 32),
      ...oval(0, 154, 111, 27.5, p.felt.night),
      ...group("translate(0 154) scale(1 0.46)", [
        ...star(0, 0, 54, c.main),
        ...star(-80, 4, 14, c.light, 16),
        ...star(80, -4, 14, c.light, -12),
        ...disc(-58, -30, 4, c.light),
        ...disc(60, 28, 4, c.light),
      ]),
    ],
  },
  flowerRug: {
    view: ROOM_VIEWS.flowerRug,
    draw: (c, p) => {
      const petals: Art[] = [];
      for (let i = 0; i < 8; i++) {
        const [x, y] = polar(72, i * 45);
        petals.push(oval(x, y, 29, 50, c.main, i * 45));
      }
      return [
        ...group("translate(0 154) scale(1 0.28)", [
          ...petals.flat(),
          ...disc(0, 0, 44, p.felt.gold),
        ]),
        ...stitch(ring(0, 154, 56, 15.5), c.dark, 2),
      ];
    },
  },
  patchwork: {
    view: ROOM_VIEWS.patchwork,
    draw: (c, p) => {
      const fills = [c.main, p.felt.cream, c.dark, c.light];
      const order = [0, 1, 2, 3, 0, 1, 3, 2, 0, 1, 2, 3];
      const piece = (i: number): string => {
        const col = i % 6;
        return i < 6
          ? patch(col / 3 - 1, (col + 1) / 3 - 1, 0, 0.46)
          : patch(col / 3 - 1, (col + 1) / 3 - 1, 0.46, 1);
      };
      // Each fill's pieces as one path, in the order the design cuts them.
      const cut = (which: number): string =>
        order.map((fill, i) => (fill === which ? piece(i) : "")).join("");
      let seams = `M${onBand(-1, 0.46)} L${onBand(1, 0.46)}`;
      for (let col = 1; col < 6; col++) {
        seams += ` M${onBand(col / 3 - 1, 0)} L${onBand(col / 3 - 1, 1)}`;
      }
      return [
        ...soft(patch(-1, 1), c.dark, 6),
        ...fills.flatMap((fill, which) => shape(cut(which), fill)),
        ...stitch(seams, mix(c.dark, p.felt.night, 0.45), 2, "4 5"),
      ];
    },
  },
  shag: {
    view: ROOM_VIEWS.shag,
    draw: (c) => {
      const rand = createXorshift(11);
      let tufts = "";
      for (let i = 0; i < 44; i++) {
        const a = ((i + rand() * 0.6) / 44) * 2 * Math.PI;
        const out = 7 + rand() * 6;
        tufts += `M${pts(Math.cos(a) * 108, 154 + Math.sin(a) * 23)} l${pts(Math.cos(a) * out, Math.sin(a) * out * 0.6 + 1.5)} `;
      }
      let locks = "";
      for (let i = 0; i < 14; i++) {
        const [x, y] = polar(Math.sqrt(rand()) * 0.84, rand() * 360);
        locks += `M${pts(x * 104, 152 + y * 20)} l${pts(rand() * 6 - 3, 5)} `;
      }
      return [
        ...mat(c, 110, 24),
        ...stroke(tufts.trim(), c.main, 6.5),
        ...stroke(locks.trim(), c.dark, 2.6),
      ];
    },
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
