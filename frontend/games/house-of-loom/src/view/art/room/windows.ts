// A room's 6 windows, docs/archive/fuzz-dress-up/art/decor-shell.mjs's window
// DRAWINGS ported line for line on the kit, with its `outside()` and
// `outlook()`: curtains, a round window, an arched window, shutters, a Moon
// window and a window box. Each pane looks out on dusk in a dark palette
// and day in a light one, but the Moon window's, which is night in both.

import type { ColorMode } from "@fz/style/themes";
import type { RoomThingId } from "../../../rules/catalog/room_things";
import type { ArtPalette } from "../art_palette";
import type { ThingDrawing } from "../drawing";
import {
  type Art,
  box,
  disc,
  flower,
  mix,
  pts,
  r1,
  shape,
  star,
  stitch,
  stroke,
} from "../kit";
import { crescent } from "./shell_kit";
import { ROOM_VIEWS } from "./views";

/** Describes the colors a window looks out on. */
interface Outside {
  readonly sky: number;
  readonly cloud: number;
  readonly hill: number;
  readonly sun: number;
}

/** What a window looks out on in each mode: dusk in a dark palette and day in a light one. */
const OUTSIDE = {
  dark: { sky: 0x3b3f80, cloud: 0x9a6fa3, hill: 0x28505c, sun: 0xf29f63 },
  light: { sky: 0xbbe2f6, cloud: 0xffffff, hill: 0x7dc46b, sun: 0xffd447 },
} as const satisfies Readonly<Record<ColorMode, Outside>>;

/** The color of the 2 stars a pane shows at dusk. */
const DUSK_STAR = 0xf4ecc6;

/** Describes the Moon window's night: its sky and its moon. */
interface Night {
  readonly sky: number;
  readonly moon: number;
}

/** The Moon window's night in each mode, a lighter one in a light palette. */
const MOON_NIGHT = {
  dark: { sky: 0x1c2350, moon: 0xf4e7b4 },
  light: { sky: 0x35438a, moon: 0xfff0b8 },
} as const satisfies Readonly<Record<ColorMode, Night>>;

/** The color of the Moon window's 2 small stars, in either mode. */
const MOON_STAR = 0xdfe6fb;

/** Returns the colors a window looks out on in a palette. */
function outside(p: ArtPalette): Outside {
  return OUTSIDE[p.mode];
}

/** Returns what a pane of glass, its left edge, top, width and height given, looks out on: a cloud over a hill, with the sun where it is asked for and 2 stars at dusk. */
function outlook(
  p: ArtPalette,
  x: number,
  y: number,
  w: number,
  h: number,
  sun = false,
): Art {
  const dusk = p.mode === "dark";
  const out = outside(p);
  return [
    ...(sun
      ? disc(x + w * 0.3, y + h * (dusk ? 0.66 : 0.24), w * 0.17, out.sun)
      : []),
    ...(dusk
      ? [
          ...disc(x + w * 0.22, y + h * 0.16, 1.8, DUSK_STAR),
          ...disc(x + w * 0.44, y + h * 0.4, 1.4, DUSK_STAR),
        ]
      : []),
    ...box(x + w * 0.5, y + h * 0.2, w * 0.38, h * 0.1, h * 0.05, out.cloud),
    ...disc(x + w * 0.66, y + h * 0.2, h * 0.085, out.cloud),
    ...shape(
      `M${pts(x, y + h)} L${pts(x, y + h * 0.76)} Q${pts(x + w * 0.3, y + h * 0.58, x + w * 0.62, y + h * 0.78)} T${pts(x + w, y + h * 0.7)} L${pts(x + w, y + h)} Z`,
      out.hill,
    ),
  ];
}

/** The windows, by their ids, in the order the shelf shows them. */
export const WINDOW_ART = {
  squareWindow: {
    view: ROOM_VIEWS.squareWindow,
    draw: (c, p) => {
      const at = (side: number, out: number): string =>
        String(r1(-108 + side * out));
      const curtain = (s: number): Art => [
        ...shape(
          `M${at(s, 56)},-150 L${at(s, 12)},-150 C${at(s, 14)},-126 ${at(s, 30)},-104 ${at(s, 46)},-94 C${at(s, 40)},-78 ${at(s, 36)},-60 ${at(s, 38)},-42 L${at(s, 56)},-42 Z`,
          c.main,
        ),
        ...stitch(
          `M${at(s, 34)},-144 C${at(s, 36)},-126 ${at(s, 43)},-110 ${at(s, 50)},-101`,
          c.dark,
        ),
        ...stroke(`M${at(s, 45)},-93 L${at(s, 56)},-93`, c.dark, 5),
        ...stroke(`M${at(s, 41)},-46 L${at(s, 54)},-46`, c.light, 3.4),
      ];
      return [
        ...box(-150, -146, 84, 92, 5, p.felt.cream),
        ...box(-143, -139, 70, 78, 2, outside(p).sky),
        ...outlook(p, -143, -139, 70, 78),
        ...box(-110.5, -139, 5, 78, 0, p.felt.cream),
        ...box(-143, -102.5, 70, 5, 0, p.felt.cream),
        ...box(-156, -57, 96, 9, 4, p.felt.oat),
        ...stroke("M-164,-150 L-52,-150", p.felt.wood, 5),
        ...disc(-164, -150, 4.5, p.felt.wood),
        ...disc(-52, -150, 4.5, p.felt.wood),
        ...curtain(-1),
        ...curtain(1),
      ];
    },
  },
  roundWindow: {
    view: ROOM_VIEWS.roundWindow,
    draw: (c, p) => {
      const out = outside(p);
      return [
        ...disc(-108, -98, 58, c.main),
        ...stitch(
          "M-160.5,-98 a52.5,52.5 0 1 0 105,0 a52.5,52.5 0 1 0 -105,0",
          c.dark,
        ),
        ...disc(-108, -98, 46, out.sky),
        ...box(-112, -128, 30, 8, 4, out.cloud),
        ...disc(-100, -128, 7, out.cloud),
        ...shape(
          "M-150.2,-79.2 Q-128,-96 -106,-82 T-65.8,-79.2 A46,46 0 0 1 -150.2,-79.2 Z",
          out.hill,
        ),
        ...stroke("M-108,-144 V-52 M-154,-98 H-62", c.main, 5),
        ...disc(-108, -98, 11, c.main),
        ...disc(-108, -98, 5.5, c.light),
      ];
    },
  },
  archedWindow: {
    view: ROOM_VIEWS.archedWindow,
    draw: (c, p) => [
      ...shape("M-150,-46 V-108 A42,42 0 0 1 -66,-108 V-46 Z", c.main),
      ...shape("M-141,-54 V-108 A33,33 0 0 1 -75,-108 V-54 Z", outside(p).sky),
      ...outlook(p, -141, -106, 66, 52),
      ...stroke(
        "M-108,-140 V-54 M-141,-108 H-75 M-108,-108 L-131,-131 M-108,-108 L-85,-131",
        c.main,
        4.5,
      ),
      ...stitch(
        "M-145.5,-56 V-108 A37.5,37.5 0 0 1 -70.5,-108 V-56",
        c.dark,
        2,
      ),
      ...box(-158, -51, 100, 11, 5.5, c.dark),
    ],
  },
  shutters: {
    view: ROOM_VIEWS.shutters,
    draw: (c, p) => {
      let slats = "";
      for (let y = -139; y < -60; y += 13) {
        slats += `M-164,${String(y)} h16 M-68,${String(y)} h16 `;
      }
      return [
        ...box(-140, -150, 64, 98, 5, p.felt.cream),
        ...box(-134, -144, 52, 86, 2, outside(p).sky),
        ...outlook(p, -134, -144, 52, 86, true),
        ...box(-134, -103.5, 52, 5, 0, p.felt.cream),
        ...box(-146, -55, 76, 9, 4, p.felt.oat),
        ...box(-170, -150, 28, 98, 5, c.main),
        ...box(-74, -150, 28, 98, 5, c.main),
        ...stroke(slats.trim(), c.dark, 4),
      ];
    },
  },
  moonWindow: {
    view: ROOM_VIEWS.moonWindow,
    draw: (c, p) => {
      const { sky, moon } = MOON_NIGHT[p.mode];
      return [
        ...box(-160, -154, 104, 102, 28, c.main),
        ...stitch(
          "M-132,-149.5 H-84 A23.5,23.5 0 0 1 -60.5,-126 V-80 A23.5,23.5 0 0 1 -84,-56.5 H-132 A23.5,23.5 0 0 1 -155.5,-80 V-126 A23.5,23.5 0 0 1 -132,-149.5 Z",
          c.dark,
          2,
        ),
        ...box(-151, -145, 86, 84, 19, sky),
        ...crescent(-116, -104, 24, moon),
        ...star(-82, -126, 7, moon, 8),
        ...star(-78, -84, 4.5, moon, -10),
        ...disc(-132, -134, 1.8, MOON_STAR),
        ...disc(-96, -72, 1.6, MOON_STAR),
        ...box(-164, -54, 112, 11, 5.5, c.dark),
      ];
    },
  },
  windowBox: {
    view: ROOM_VIEWS.windowBox,
    draw: (c, p) => {
      const leaf = mix(p.felt.leaf, p.felt.night, 0.34);
      return [
        ...box(-146, -156, 76, 84, 5, p.felt.cream),
        ...box(-140, -150, 64, 72, 2, outside(p).sky),
        ...outlook(p, -140, -150, 64, 72),
        ...box(-110.5, -150, 5, 72, 0, p.felt.cream),
        ...stroke(
          "M-144,-70 l0.01 0 M-126,-74 l0.01 0 M-108,-71 l0.01 0 M-90,-74 l0.01 0 M-72,-70 l0.01 0",
          leaf,
          20,
        ),
        ...flower(-138, -82, 9, p.felt.white, p.felt.gold),
        ...flower(-108, -87, 10, p.felt.red, p.felt.gold),
        ...flower(-79, -82, 9, p.felt.gold, p.felt.white),
        ...box(-154, -66, 92, 25, 7, c.main),
        ...box(-160, -70, 104, 10, 5, c.dark),
        ...stitch("M-146,-50 L-70,-50", c.dark),
      ];
    },
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
