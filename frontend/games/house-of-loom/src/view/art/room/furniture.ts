// A room's 11 pieces of furniture,
// docs/archive/fuzz-dress-up/art/decor-floor.mjs's FURNITURE ported line for
// line on the kit: a sofa, a bed, a loom, a stove, a bathtub, a bookshelf, a
// tea table, a toy chest, a wardrobe, a goal and a deck chair, each standing in
// its dye and the palette's felts at the left of the floor, its shadow under
// it.

import { createXorshift } from "@fz/core/random";
import type { RoomThingId } from "../../../rules/catalog/room_things";
import type { ThingDrawing } from "../drawing";
import {
  box,
  disc,
  group,
  mix,
  oval,
  pom,
  pts,
  shape,
  star,
  stitch,
  stroke,
} from "../kit";
import { shadow, soccerBall, soft, yarn } from "./floor_kit";
import { ROOM_VIEWS } from "./views";

/** The furniture, by its ids, in the order the shelf shows it. */
export const FURNITURE_ART = {
  sofa: {
    view: ROOM_VIEWS.sofa,
    draw: (c, p) => [
      ...shadow(p, -134, 66),
      ...box(-186, 142, 10, 12, 3, p.felt.wood),
      ...box(-92, 142, 10, 12, 3, p.felt.wood),
      ...box(-186, 70, 104, 70, 20, c.main),
      ...stitch("M-134,80 V104", c.dark),
      ...box(-176, 126, 84, 22, 5, c.dark),
      ...box(-170, 106, 35, 24, 8, c.light),
      ...box(-133, 106, 35, 24, 8, c.light),
      ...box(-197, 96, 28, 52, 13, c.main),
      ...box(-99, 96, 28, 52, 13, c.main),
      ...stitch("M-183,108 V138 M-85,108 V138", c.dark),
    ],
  },
  bed: {
    view: ROOM_VIEWS.bed,
    draw: (c, p) => [
      ...shadow(p, -134, 66),
      ...box(-197, 44, 19, 110, 9.5, p.felt.wood),
      ...box(-91, 86, 19, 68, 9.5, p.felt.wood),
      ...box(-184, 122, 100, 18, 4, mix(p.felt.wood, p.felt.night, 0.3)),
      ...box(-182, 96, 98, 32, 9, p.felt.cream),
      ...box(-181, 79, 40, 25, 11, p.felt.white),
      ...shape(
        "M-148,100 Q-148,88 -138,88 H-102 Q-92,88 -92,100 V136 q-7,7 -14,0 q-7,-7 -14,0 q-7,7 -14,0 q-7,-7 -14,0 Z",
        c.main,
      ),
      ...box(-151, 88, 16, 53, 8, c.light),
      ...disc(-122, 104, 4.4, c.light),
      ...disc(-104, 116, 4.4, c.light),
      ...disc(-120, 127, 4.4, c.light),
      ...disc(-103, 98, 3.2, c.light),
    ],
  },
  loom: {
    view: ROOM_VIEWS.loom,
    draw: (c, p) => {
      const wood = p.felt.wood;
      const deep = mix(wood, p.felt.night, 0.3);
      const thread = p.mode === "dark" ? p.felt.cream : p.felt.taupe;
      let warp = "";
      for (let x = -172; x < -95; x += 7.6) warp += `M${pts(x, -8)} V122 `;
      let zigzag = "M-176,90";
      for (let i = 0; i < 12; i++) zigzag += ` l7,${i % 2 ? 7 : -7}`;
      return [
        ...shadow(p, -134, 64),
        ...box(-197, 142, 30, 12, 6, deep),
        ...box(-101, 142, 30, 12, 6, deep),
        ...box(-178, -14, 88, 11, 5.5, p.felt.cream),
        ...stroke(warp.trim(), thread, 1.7),
        ...box(-176, 56, 84, 68, 2, c.main),
        ...box(-176, 66, 84, 7, 0, c.light),
        ...stroke(zigzag, c.dark, 2.6),
        ...box(-176, 102, 84, 7, 0, c.light),
        ...stitch("M-170,78 H-98", p.felt.cream, 3, "0.1 8"),
        ...box(-181, 118, 94, 14, 7, c.dark),
        ...stroke("M-142,148 q9,5 17,0 t15,1", c.light, 2.4),
        ...yarn(-151, 143, 10, c.light, c.main),
        ...box(-184, 16, 100, 7, 3.5, deep),
        ...oval(-152, 53, 16, 4.6, p.felt.oat),
        ...oval(-152, 53, 8, 2.6, c.light),
        ...box(-189, -28, 13, 180, 6, wood),
        ...box(-92, -28, 13, 180, 6, wood),
        ...box(-195, -34, 122, 14, 7, wood),
      ];
    },
  },
  stove: {
    view: ROOM_VIEWS.stove,
    draw: (c, p) => [
      ...shadow(p, -134, 60),
      ...box(-178, 142, 12, 12, 4, p.felt.night),
      ...box(-102, 142, 12, 12, 4, p.felt.night),
      ...stroke("M-163,42 C-160,22 -140,22 -137,42", p.felt.night, 3.4),
      ...stroke("M-134,50 L-122,38", p.felt.red, 6),
      ...shape("M-170,58 C-170,32 -130,32 -130,58 Z", p.felt.red),
      ...disc(-150, 37, 3.6, p.felt.night),
      ...box(-186, 62, 104, 86, 16, c.main),
      ...box(-192, 56, 116, 12, 6, p.felt.night),
      ...disc(-168, 81, 4.6, p.felt.cream),
      ...disc(-151, 81, 4.6, p.felt.cream),
      ...disc(-134, 81, 4.6, p.felt.cream),
      ...box(-174, 94, 80, 44, 10, c.dark),
      ...box(-164, 106, 60, 24, 8, p.felt.night),
      ...shape(
        "M-134,127 c-11,0 -11,-11 -4,-16 c1,5 4,4 4,-1 c9,5 9,17 0,17 Z",
        p.felt.gold,
      ),
      ...box(-158, 98, 48, 4.4, 2.2, p.felt.steel),
    ],
  },
  tub: {
    view: ROOM_VIEWS.tub,
    draw: (c, p) => {
      const foam = mix(p.felt.glass, p.felt.white, 0.55);
      return [
        ...shadow(p, -134, 62),
        ...box(-176, 138, 14, 16, 6, p.felt.gold),
        ...box(-106, 138, 14, 16, 6, p.felt.gold),
        ...stroke("M-184,98 V74 Q-184,65 -175,65 H-170 V71", p.felt.steel, 5.5),
        ...disc(-166, 91, 10, foam),
        ...disc(-148, 87, 12, foam),
        ...disc(-128, 89, 11, foam),
        ...disc(-112, 92, 8, foam),
        ...disc(-142, 64, 5.5, p.felt.glass),
        ...disc(-124, 70, 3.6, p.felt.glass),
        ...disc(-154, 54, 3.2, p.felt.glass),
        ...oval(-98, 87, 13, 10, p.felt.gold),
        ...disc(-91, 74, 8, p.felt.gold),
        ...shape("M-84.5,72 l9,3 l-9,3.4 Z", p.dyes.orange.main),
        ...disc(-90, 72.5, 1.7, p.eye),
        ...shape(
          "M-190,98 H-78 C-78,128 -90,146 -108,146 H-160 C-178,146 -190,128 -190,98 Z",
          c.main,
        ),
        ...shape(
          "M-187,114 C-181,138 -170,146 -160,146 H-108 C-98,146 -87,138 -81,114 C-89,131 -99,137 -110,137 H-158 C-169,137 -179,131 -187,114 Z",
          c.dark,
        ),
        ...box(-197, 92, 126, 12, 6, c.light),
        ...stitch("M-180,111 H-88", c.dark),
      ];
    },
  },
  bookshelf: {
    view: ROOM_VIEWS.bookshelf,
    draw: (c, p) => {
      const rand = createXorshift(5);
      const inks = [
        p.dyes.coral.main,
        p.dyes.teal.main,
        p.felt.gold,
        p.felt.cream,
      ] as const;
      // The books, each in a row of one ink, the shelves filled from the top
      // in turn, each shelf's first book in the next row.
      const books: { readonly row: number; readonly d: string }[] = [];
      (
        [
          [10, -92],
          [54, -122],
          [98, -92],
          [142, -112],
        ] as const
      ).forEach(([floor, end], shelf) => {
        for (let x = -177, i = shelf; x < end - 9; i++) {
          const wide = 8 + Math.round(rand() * 4);
          const tall = 21 + Math.round(rand() * 10);
          books.push({
            row: i % 4,
            d: `M${x},${floor}v${-tall}h${wide}v${tall}Z`,
          });
          x += wide + 1;
        }
      });
      // Each row's books as one path, as the design's rows are.
      const rowOf = (row: number): string =>
        books
          .filter((book) => book.row === row)
          .map((book) => book.d)
          .join("");
      return [
        ...shadow(p, -134, 60),
        ...box(-188, -32, 108, 186, 8, c.main),
        ...box(-180, -24, 92, 166, 3, c.dark),
        ...inks.flatMap((ink, i) => soft(rowOf(i), ink, 1.6)),
        ...pom(-106, 43, 12, p.dyes.pink.main),
        ...box(-109, 113, 9, 29, 1.5, inks[0], 14),
        ...box(-180, 10, 92, 6, 0, c.main),
        ...box(-180, 54, 92, 6, 0, c.main),
        ...box(-180, 98, 92, 6, 0, c.main),
      ];
    },
  },
  teaTable: {
    view: ROOM_VIEWS.teaTable,
    draw: (c, p) => [
      ...shadow(p, -134, 40),
      ...box(-140, 114, 12, 34, 0, p.felt.wood),
      ...box(-158, 144, 48, 9, 4.5, p.felt.wood),
      ...shape(`M-188,98 H-80 V118 ${"q-6.75,9 -13.5,0 ".repeat(8)}Z`, c.main),
      ...oval(-134, 98, 54, 7, c.light),
      ...stitch("M-182,112 H-86", c.dark, 2, "4 5"),
      ...stroke("M-135,84 Q-126,83 -124,72", p.felt.white, 5),
      ...stroke("M-166,78 C-178,76 -178,92 -166,90", p.felt.white, 3.6),
      ...oval(-150, 84, 17, 13, p.felt.white),
      ...disc(-150, 85, 4.5, c.main),
      ...oval(-150, 72, 10, 3.2, c.dark),
      ...disc(-150, 68, 3, c.dark),
      ...oval(-112, 96, 13, 2.8, p.felt.white),
      ...stroke("M-104,86 q6,3 0,7", p.felt.white, 2.6),
      ...box(-120, 82, 16, 13, 5, p.felt.white),
      ...box(-120, 85, 16, 3, 0, c.main),
    ],
  },
  toyChest: {
    view: ROOM_VIEWS.toyChest,
    draw: (c, p) => [
      ...shadow(p, -134, 62),
      ...soft("M-186,104 L-182,56 H-86 L-82,104 Z", c.main, 8),
      ...soft("M-178,104 L-175,64 H-93 L-90,104 Z", c.dark, 4),
      ...disc(-160, 90, 18, p.felt.red),
      ...star(-161, 87, 8, p.felt.white, -10),
      ...box(-138, 74, 26, 26, 5, p.felt.gold, 12),
      ...disc(-125, 87, 5, p.felt.white),
      ...box(-112, 82, 24, 24, 5, p.felt.leaf, -10),
      ...box(-192, 102, 116, 50, 10, c.main),
      ...box(-192, 102, 116, 13, 6.5, c.light),
      ...box(-174, 102, 10, 50, 0, c.dark),
      ...box(-104, 102, 10, 50, 0, c.dark),
      ...box(-141, 108, 14, 16, 4, p.felt.gold),
    ],
  },
  wardrobe: {
    view: ROOM_VIEWS.wardrobe,
    draw: (c, p) => [
      ...shadow(p, -134, 56),
      ...group("rotate(2.5 -134 152)", [
        ...box(-178, 140, 12, 13, 4, c.dark),
        ...box(-102, 140, 12, 10, 4, c.dark),
        ...box(-182, -20, 96, 166, 8, c.dark),
        ...box(-176, -10, 84, 148, 4, p.felt.night),
        ...box(-176, -10, 40, 148, 4, c.main),
        ...stitch(
          "M-168,0 H-144 V54 H-168 Z M-168,70 H-144 V128 H-168 Z",
          c.dark,
          2,
        ),
        ...soft("M-92,-10 L-114,-16 V146 L-92,138 Z", c.light, 4),
        ...disc(-142, 62, 3.4, p.felt.gold),
        ...disc(-109, 64, 3.4, p.felt.gold),
        ...disc(-130.4, 40, 4.5, p.glint),
        ...disc(-119.8, 40, 4.5, p.glint),
        ...disc(-129.2, 40.5, 2.3, p.eye),
        ...disc(-118.6, 40.5, 2.3, p.eye),
        ...box(-190, -32, 108, 16, 8, c.main, -3),
      ]),
    ],
  },
  goal: {
    view: ROOM_VIEWS.goal,
    draw: (c, p) => {
      let net = "";
      for (let x = -176; x <= -92; x += 14) net += `M${x},72 V150 `;
      for (let y = 86; y <= 142; y += 14) net += `M-190,${y} H-78 `;
      return [
        ...shadow(p, -134, 64),
        ...stroke(net.trim(), c.dark, 1.6),
        ...stroke("M-190,150 V70 H-78 V150", c.main, 9),
        ...soccerBall(p, -108, 139, 13),
      ];
    },
  },
  deckChair: {
    view: ROOM_VIEWS.deckChair,
    draw: (c, p) => {
      /** Returns a place along the sling, and the step from its middle to its edge. */
      const along = (
        t: number,
      ): readonly [x: number, y: number, nx: number, ny: number] => {
        const u = 1 - t;
        const x = u * u * -178 + 2 * u * t * -136 + t * t * -80;
        const y = u * u * 42 + 2 * u * t * 112 + t * t * 98;
        const dx = u * 42 + t * 56;
        const dy = u * 70 + t * -14;
        const long = Math.hypot(dx, dy);
        return [x, y, (-dy / long) * 6, (dx / long) * 6];
      };
      let stripes = "";
      for (let i = 1; i < 9; i += 2) {
        const [ax, ay, anx, any] = along(i / 9);
        const [bx, by, bnx, bny] = along((i + 1) / 9);
        stripes += `M${pts(ax + anx, ay + any)} L${pts(bx + bnx, by + bny)} L${pts(bx - bnx, by - bny)} L${pts(ax - anx, ay - any)} Z`;
      }
      return [
        ...shadow(p, -134, 60),
        ...stroke(
          "M-180,38 L-98,152 M-184,152 L-80,100 M-160,66 L-170,145",
          p.felt.wood,
          6.5,
        ),
        ...stroke("M-178,42 Q-136,112 -80,98", c.main, 12),
        ...shape(stripes, p.felt.cream),
        ...disc(-179, 40, 5, p.felt.wood),
        ...disc(-80, 99, 5, p.felt.wood),
      ];
    },
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
