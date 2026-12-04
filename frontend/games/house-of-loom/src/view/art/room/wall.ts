// The 9 things that hang on a room's wall, docs/archive/fuzz-dress-up/art/
// decor-shell.mjs's wall DRAWINGS ported line for line on the kit, with
// its `yarnBall()`: a tapestry, a portrait, a clock, a yarn shelf, bunting,
// a mirror, a cobweb, a pennant and a star map, each in its dye and the
// palette's felts, in the wall's spot right of the window.

import { itemAt } from "@fz/core/records";
import type { RoomThingId } from "../../../rules/catalog/room_things";
import { body } from "../doll";
import type { ThingDrawing } from "../drawing";
import { eyes } from "../eyes";
import {
  type Art,
  box,
  disc,
  group,
  mix,
  oval,
  polar,
  pom,
  pts,
  r1,
  shape,
  star,
  stitch,
  stroke,
} from "../kit";
import { along, crescent } from "./shell_kit";
import { ROOM_VIEWS } from "./views";

/** Returns a ball of yarn: a disc with 3 strands wound across it in another color, the winding turned some degrees. */
function yarnBall(
  cx: number,
  cy: number,
  r: number,
  fill: number,
  wound: number,
  turn: number,
): Art {
  return [
    ...disc(cx, cy, r, fill),
    ...stroke(
      `M${pts(cx - r * 0.78, cy - r * 0.4)} Q${pts(cx, cy - r * 0.86, cx + r * 0.78, cy - r * 0.4)} M${pts(cx - r * 0.88, cy + r * 0.1)} Q${pts(cx, cy - r * 0.36, cx + r * 0.88, cy + r * 0.1)} M${pts(cx - r * 0.72, cy + r * 0.54)} Q${pts(cx, cy + r * 0.14, cx + r * 0.72, cy + r * 0.54)}`,
      wound,
      r * 0.14,
      {
        transform: `rotate(${String(turn)} ${String(r1(cx))} ${String(r1(cy))})`,
      },
    ),
  ];
}

/** The things that hang on the wall, by their ids, in the order the shelf shows them. */
export const HANGING_ART = {
  tapestry: {
    view: ROOM_VIEWS.tapestry,
    draw: (c, p) => {
      let fringe = "";
      for (let x = 74; x < 148; x += 8) fringe += `M${String(x)},-80 V-65 `;
      return [
        ...stroke("M68,-143 L110,-155 L152,-143", p.felt.taupe, 2.2),
        ...disc(110, -155, 3, p.felt.steel),
        ...stroke(fringe.trim(), c.light, 3.4),
        ...box(70, -142, 80, 62, 2, c.main),
        ...box(70, -134, 80, 7, 0, c.light),
        ...box(70, -95, 80, 7, 0, c.light),
        ...shape("M110,-126 L130,-111 L110,-96 L90,-111 Z", c.light),
        ...shape("M110,-119 L119,-111 L110,-103 L101,-111 Z", c.dark),
        ...disc(80, -111, 3.5, c.dark),
        ...disc(140, -111, 3.5, c.dark),
        ...stitch("M72,-122.5 H148 M72,-99.5 H148", c.dark, 2, "4 5"),
        ...box(62, -146, 96, 7, 3.5, p.felt.wood),
      ];
    },
  },
  portrait: {
    view: ROOM_VIEWS.portrait,
    // A Violet portrait shows a Teal fuzzball and any other a Violet one, as
    // the design's does; a dye is told by its main color, since a drawing is
    // handed its colors and not its id.
    draw: (c, p) => [
      ...box(68, -156, 84, 100, 9, c.main),
      ...stitch("M73.5,-150.5 H146.5 V-61.5 H73.5 Z", c.dark, 2, "4 5"),
      ...box(79, -145, 62, 78, 4, p.felt.cream),
      ...shape(
        "M79,-84 H141 V-71 Q141,-67 137,-67 H83 Q79,-67 79,-71 Z",
        p.felt.oat,
      ),
      ...group("translate(110 -108) scale(0.25)", [
        ...body({
          cut: "round",
          charge: 1,
          dye: p.dyes[c.main === p.dyes.violet.main ? "teal" : "violet"],
        }),
        ...eyes("rest", p),
      ]),
    ],
  },
  clock: {
    view: ROOM_VIEWS.clock,
    draw: (c, p) => {
      const marks = (hours: readonly number[]): string =>
        hours
          .map((hour) => {
            const [x, y] = polar(29, hour * 30);
            return `M${pts(110 + x, -106 + y)} l0.01 0`;
          })
          .join(" ");
      return [
        ...disc(110, -106, 46, c.main),
        ...stitch(
          "M68.5,-106 a41.5,41.5 0 1 0 83,0 a41.5,41.5 0 1 0 -83,0",
          c.dark,
          2,
        ),
        ...disc(110, -106, 37, p.felt.cream),
        ...stroke(marks([0, 3, 6, 9]), c.dark, 5.4),
        ...stroke(marks([1, 2, 4, 5, 7, 8, 10, 11]), c.dark, 2.8),
        ...stroke("M110,-106 L110,-130", p.felt.night, 3.6),
        ...stroke("M110,-106 L124.7,-97.5", p.felt.night, 5),
        ...disc(110, -106, 4.5, c.main),
      ];
    },
  },
  yarnShelf: {
    view: ROOM_VIEWS.yarnShelf,
    draw: (c, p) => [
      ...shape(
        "M70,-83 L86,-83 L70,-67 Z M150,-83 L134,-83 L150,-67 Z",
        mix(p.felt.wood, p.felt.night, 0.3),
        {
          stroke: { color: mix(p.felt.wood, p.felt.night, 0.3), width: 3 },
        },
      ),
      ...stroke("M150,-96 C163,-92 166,-82 160,-70", c.dark, 2.6),
      ...yarnBall(96, -131, 13, p.felt.cream, p.felt.oat, 24),
      ...yarnBall(78, -108, 17, c.main, c.dark, -18),
      ...yarnBall(110, -105, 14, c.light, c.main, 30),
      ...yarnBall(141, -109, 18, c.dark, mix(c.dark, p.felt.night, 0.4), -8),
      ...box(58, -91, 104, 9, 4.5, p.felt.wood),
    ],
  },
  bunting: {
    view: ROOM_VIEWS.bunting,
    draw: (c, p) => [
      ...stroke("M60,-148 Q112,-104 164,-148", p.felt.taupe, 2.4),
      ...[c.main, c.light, c.dark, c.light, c.main].flatMap((fill, i) => {
        const { x, y, slope } = along(0.1 + i * 0.2, 60, 164, -148, 22);
        return shape(
          `M${pts(x - 9.5, y - 9.5 * slope)} L${pts(x + 9.5, y + 9.5 * slope)} L${pts(x, y + 33)} Z`,
          fill,
          { stroke: { color: fill, width: 3 } },
        );
      }),
      ...disc(60, -148, 4, p.felt.steel),
      ...disc(164, -148, 4, p.felt.steel),
    ],
  },
  mirror: {
    view: ROOM_VIEWS.mirror,
    draw: (c, p) => [
      ...pom(110, -148, 9, c.light, 7),
      ...disc(110, -59, 4.5, c.light),
      ...disc(71, -104, 5, c.light),
      ...disc(149, -104, 5, c.light),
      ...oval(110, -104, 39, 46, c.main),
      ...stitch(
        "M75.5,-104 a34.5,41.5 0 1 0 69,0 a34.5,41.5 0 1 0 -69,0",
        c.dark,
        2,
      ),
      ...oval(
        110,
        -104,
        30,
        37,
        mix(p.felt.glass, p.well, p.mode === "dark" ? 0.3 : 0.1),
      ),
      ...stroke("M95,-110 L111,-129 M103,-100 L117,-117", p.felt.white, 4),
    ],
  },
  cobweb: {
    view: ROOM_VIEWS.cobweb,
    draw: (c, p) => {
      const reach = [48, 54, 52, 50, 46, 52, 54, 50].map((r) => r * 0.88);
      const at = (i: number, share: number): readonly [number, number] => {
        const [x, y] = polar(itemAt(reach, i % 8) * share, 10 + (i % 8) * 45);
        return [104 + x, -112 + y];
      };
      const rounded = (numbers: readonly number[]): string =>
        numbers.map((n) => Math.round(n)).join(",");
      let d = "";
      for (let i = 0; i < 8; i++) {
        d += `M104,-112 L${rounded(at(i, 1))} `;
      }
      for (const share of [0.34, 0.64, 0.94]) {
        d += `M${rounded(at(0, share))} `;
        for (let i = 0; i < 8; i++) {
          const [ax, ay] = at(i, share);
          const [bx, by] = at(i + 1, share);
          d += `Q${rounded([104 + ((ax + bx) / 2 - 104) * 0.8, -112 + ((ay + by) / 2 + 112) * 0.8, bx, by])} `;
        }
      }
      d += "M149,-104 V-76";
      return [
        ...stroke(d, c.dark, 4),
        ...stroke(d, c.main, 2),
        ...stroke(
          "M142,-73 L149,-70 L156,-73 M141,-66 L149,-69 L157,-66 M143,-60 L149,-67 L155,-60",
          p.felt.steel,
          2,
        ),
        ...disc(149, -69, 6.5, p.felt.steel),
        ...disc(146.6, -70, 1.5, p.eye),
        ...disc(151.4, -70, 1.5, p.eye),
      ];
    },
  },
  pennant: {
    view: ROOM_VIEWS.pennant,
    draw: (c, p) => [
      ...shape("M63,-152 L164,-128 L63,-104 Z", c.main, {
        stroke: { color: c.main, width: 4 },
      }),
      ...shape("M62,-152.5 L75,-149.5 L75,-106.5 L62,-103.5 Z", p.felt.cream),
      ...star(94, -128, 9, c.light),
      ...stitch("M82,-143 L148,-127.5 M82,-113 L148,-128.5", c.dark, 2, "4 5"),
      ...shape("M124,-112 L136,-112 L143,-88 L133,-84 Z", c.main),
      ...shape("M144,-112 L156,-112 L147,-84 L137,-88 Z", c.dark),
      ...disc(140, -75, 12, p.felt.gold),
      ...star(140, -75, 6.5, p.felt.cream),
    ],
  },
  starMap: {
    view: ROOM_VIEWS.starMap,
    draw: (c, p) => [
      ...box(64, -150, 92, 84, 3, mix(c.main, p.eye, 0.6)),
      ...stitch(
        "M72,-86 L86,-103 L101,-98 L114,-116 L131,-123 L146,-106 L133,-90 L114,-116",
        c.light,
        2,
        "3 4",
      ),
      ...stroke(
        "M72,-86 l0.01 0 M86,-103 l0.01 0 M101,-98 l0.01 0 M114,-116 l0.01 0 M146,-106 l0.01 0 M133,-90 l0.01 0",
        p.felt.cream,
        6.4,
      ),
      ...star(131, -123, 7.5, p.felt.gold),
      ...stroke(
        "M72,-138 l0.01 0 M95,-132 l0.01 0 M148,-139 l0.01 0 M149,-79 l0.01 0 M96,-77 l0.01 0 M118,-140 l0.01 0",
        p.felt.cream,
        3,
      ),
      ...crescent(80, -122, 8, p.felt.cream),
      ...box(60, -154, 100, 7, 3.5, p.felt.wood),
      ...box(60, -69, 100, 7, 3.5, p.felt.wood),
    ],
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
