// A room's 9 corner pieces, docs/archive/fuzz-dress-up/art/decor-floor.mjs's
// CORNER ported line for line on the kit, with its `leaf()` and `pot()`: a
// floor lamp, a plant, a yarn basket, a vase, a cactus, a telescope, a
// jack-o'-lantern, a ball bin and a rocking horse, each standing in its dye
// and the palette's felts in the right corner of the floor, its shadow
// under it.

import type { RoomThingId } from "../../../rules/catalog/room_things";
import type { ArtPalette } from "../art_palette";
import type { ThingDrawing } from "../drawing";
import {
  type Art,
  box,
  disc,
  flower,
  group,
  mix,
  oval,
  pts,
  shape,
  star,
  stitch,
  stroke,
} from "../kit";
import { shadow, soccerBall, soft, yarn } from "./floor_kit";
import { ROOM_VIEWS } from "./views";

/** Returns a leaf that grows from a place, straight up before it is turned some degrees clockwise. */
function leaf(
  x: number,
  y: number,
  long: number,
  wide: number,
  turn: number,
  fill: number,
): Art {
  return shape(
    `M0,0 C${pts(-wide, -long * 0.3, -wide, -long * 0.8, 0, -long)} C${pts(wide, -long * 0.8, wide, -long * 0.3)} 0,0 Z`,
    fill,
    { transform: `translate(${x} ${y}) rotate(${turn})` },
  );
}

/** Returns a clay pot about a place across, its rim's top at y = 108 and its foot on the floor. */
function pot(p: ArtPalette, cx: number): Art {
  const clay = mix(p.felt.wood, p.felt.red, 0.4);
  return [
    ...soft(
      `M${cx - 19},118 L${cx + 19},118 L${cx + 14},150 L${cx - 14},150 Z`,
      clay,
      4,
    ),
    ...box(cx - 24, 108, 48, 13, 5, mix(clay, p.felt.white, 0.22)),
  ];
}

/** The corner pieces, by their ids, in the order the shelf shows them. */
export const CORNER_ART = {
  floorLamp: {
    view: ROOM_VIEWS.floorLamp,
    draw: (c, p) => [
      ...shadow(p, 148, 28),
      ...box(145.5, 50, 5, 98, 2.5, p.felt.steel),
      ...box(128, 143, 40, 10, 5, p.felt.steel),
      ...oval(148, 59, 10, 6, p.felt.cream),
      ...stroke("M163,56 V74", p.felt.gold, 1.6),
      ...disc(163, 76, 2.8, p.felt.gold),
      ...soft("M133,12 H163 L176,56 H120 Z", c.main, 6),
      ...shape("M121.5,50 H174.5 L176,56 H120 Z", c.light),
      ...stitch("M127,42 H169", c.dark, 2),
    ],
  },
  plant: {
    view: ROOM_VIEWS.plant,
    draw: (c, p) => [
      ...shadow(p, 148, 30),
      ...leaf(148, 114, 58, 15, -52, c.dark),
      ...leaf(148, 114, 58, 15, 52, c.dark),
      ...leaf(148, 114, 86, 17, 0, c.dark),
      ...leaf(148, 114, 74, 16, -26, c.main),
      ...leaf(148, 114, 74, 16, 26, c.main),
      ...leaf(148, 114, 42, 12, -74, c.light),
      ...leaf(148, 114, 42, 12, 74, c.light),
      ...pot(p, 148),
    ],
  },
  yarnBasket: {
    view: ROOM_VIEWS.yarnBasket,
    draw: (c, p) => [
      ...shadow(p, 148, 40),
      ...yarn(132, 97, 16, c.main, c.dark),
      ...yarn(165, 98, 15, p.felt.cream, p.felt.taupe),
      ...yarn(149, 84, 15, c.light, c.main),
      ...soft("M114,112 H182 L175,150 H121 Z", p.felt.straw, 5),
      ...stitch("M119,124 H177 M121,137 H175", p.felt.taupe, 2.2, "6 5"),
      ...box(109, 105, 78, 12, 6, p.felt.taupe),
      ...stroke(
        "M122,100 C108,104 106,126 110,138 S118,154 104,150",
        c.main,
        2.6,
      ),
    ],
  },
  vase: {
    view: ROOM_VIEWS.vase,
    draw: (c, p) => [
      ...shadow(p, 148, 28),
      ...stroke(
        "M148,94 V50 M146,94 L126,64 M150,94 L171,66",
        p.felt.leaf,
        3.4,
      ),
      ...flower(148, 42, 15, p.felt.red, p.felt.gold),
      ...flower(123, 58, 12, p.felt.white, p.felt.gold),
      ...flower(174, 60, 12, p.felt.gold, p.felt.white),
      ...shape(
        "M139,96 C139,106 124,112 124,130 C124,146 134,152 148,152 C162,152 172,146 172,130 C172,112 157,106 157,96 Z",
        c.main,
      ),
      ...box(134, 89, 28, 9, 4.5, c.light),
      ...stitch("M127,126 Q148,134 169,126", c.light, 2.4),
    ],
  },
  cactus: {
    view: ROOM_VIEWS.cactus,
    draw: (c, p) => [
      ...shadow(p, 148, 30),
      ...stroke("M140,92 H123 V70 M156,100 H175 V64", c.main, 13),
      ...box(135, 38, 26, 80, 13, c.main),
      ...stitch("M148,50 V106 M123,74 V84 M175,68 V90", c.dark, 2.2, "2 7"),
      ...flower(150, 37, 8, p.dyes.pink.main, p.felt.gold, 5),
      ...pot(p, 148),
    ],
  },
  telescope: {
    view: ROOM_VIEWS.telescope,
    draw: (c, p) => [
      ...shadow(p, 148, 34),
      ...stroke(
        "M148,72 L120,151 M148,72 L176,151 M148,72 V151",
        p.felt.wood,
        5.5,
      ),
      ...group("rotate(48 148 62)", [
        ...box(182, 56, 14, 12, 4, p.felt.night),
        ...box(100, 51, 86, 22, 8, c.main),
        ...box(94, 47, 26, 30, 8, c.dark),
        ...box(156, 51, 9, 22, 0, c.light),
      ]),
      ...disc(148, 68, 8, p.felt.gold),
    ],
  },
  jackLantern: {
    view: ROOM_VIEWS.jackLantern,
    draw: (c, p) => [
      ...shadow(p, 148, 44),
      ...stroke("M148,98 C147,90 150,84 157,82", p.felt.leaf, 7),
      ...oval(148, 124, 46, 30, c.dark),
      ...oval(148, 124, 33, 30, c.main),
      ...oval(148, 124, 15, 30, mix(c.main, c.light, 0.3)),
      ...soft(
        "M128,119 l8,-12 l8,12 Z M152,119 l8,-12 l8,12 Z M145,127 l3,-5 l3,5 Z M123,130 L132,133 L138,129 L146,135 L152,130 L160,135 L166,130 L173,130 Q148,154 123,130 Z",
        p.felt.night,
        2.4,
      ),
    ],
  },
  ballBin: {
    view: ROOM_VIEWS.ballBin,
    draw: (c, p) => [
      ...shadow(p, 148, 40),
      ...disc(148, 74, 12, p.dyes.lime.main),
      ...stroke("M138,69 Q148,78 158,70", p.felt.white, 2),
      ...disc(131, 92, 17, p.dyes.orange.main),
      ...stroke(
        "M131,75 V104 M115,88 Q131,98 147,88",
        mix(p.dyes.orange.main, p.felt.night, 0.6),
        1.8,
      ),
      ...soccerBall(p, 165, 92, 15),
      ...soft("M114,106 H182 L176,150 H120 Z", c.main, 6),
      ...box(110, 100, 76, 13, 6.5, c.dark),
      ...star(148, 131, 11, c.light),
    ],
  },
  rockingHorse: {
    view: ROOM_VIEWS.rockingHorse,
    draw: (c, p) => [
      ...shadow(p, 148, 42),
      ...stroke("M108,136 Q148,166 188,136", p.felt.red, 7),
      ...stroke("M176,98 C190,98 190,114 186,124", p.felt.cream, 6),
      ...stroke("M134,112 L128,142 M166,112 L172,142", c.dark, 9),
      ...stroke("M131,66 L143,93", p.felt.cream, 9),
      ...oval(150, 106, 27, 16, c.main),
      ...stroke("M134,102 L125,81", c.main, 17),
      ...soft("M122,69 l3,-12 l7,10 Z", c.main, 3),
      ...oval(116, 79, 15, 10, c.main, -28),
      ...oval(106.5, 84, 6, 7.5, c.dark, -28),
      ...box(141, 88, 24, 12, 6, p.felt.red),
      ...disc(117, 75, 2.3, p.eye),
    ],
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
