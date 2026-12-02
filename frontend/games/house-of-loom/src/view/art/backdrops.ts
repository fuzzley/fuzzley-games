// The 9 backdrops a fuzzball can stand before, docs/fuzz-dress-up/art/
// backdrops.mjs ported line for line on the kit: each a felt scene 400
// units square with its middle at the origin, drawn at dusk in a dark
// palette and by day in a light one. The Plain backdrop is the stage's own
// surface, the palette's well, so behind pale fur in a light palette it
// deepens, as decision 42 has it. Its floor and its seam are the well taken
// a step toward the text, where the design's two palettes pick colors of
// their own, so they keep with the well in every palette of the house; or,
// once it deepens, the deeper wall taken toward the text, as the design's
// plainBehind() takes them.

import { itemAt } from "@fz/core/records";
import { rect } from "@fz/phaser/shapes";
import type { BackdropId } from "../../rules/catalog/backdrops";
import { plainBehind } from "../colors/deepen";
import type { ArtPalette } from "./art_palette";
import type { ThingDrawing, View } from "./drawing";
import {
  type Art,
  box,
  disc,
  mix,
  oval,
  pom,
  pts,
  shape,
  star,
  stitch,
  stroke,
} from "./kit";

/** Draws a scene in a palette. */
type Scene = (palette: ArtPalette) => Art;

/** The view a backdrop is shown whole in, as the stage is: 400 units square about its middle. */
export const WHOLE_VIEW: View = [0, 0, 200];

/**
 * How far the Plain backdrop's floor and its seam are taken from its wall
 * toward the text: a step for the floor and a stride for the seam, which
 * draw the design's own colors in its two palettes within 15 levels.
 */
const PLAIN = { floor: 0.05, seam: 0.15 } as const;

/** How far the Plain backdrop's floor and its seam are taken from its wall toward the text once the wall is deepened behind pale fur, as the design's plainBehind() takes them. */
const DEEPENED = { floor: 0.14, seam: 0.3 } as const;

/** Returns a rectangle the whole backdrop wide, from one height to another. */
function across(from: number, to: number, fill: number): Art {
  return [
    rect({ x: -200, y: from, width: 400, height: to - from }, { color: fill }),
  ];
}

/** Returns what a palette takes at dusk, in a dark palette, or by day, in a light one. */
function tone<T>(p: ArtPalette, dusk: T, day: T): T {
  return p.mode === "dark" ? dusk : day;
}

/** Returns a pine tree of 3 felt triangles. */
function pine(
  x: number,
  y: number,
  size: number,
  fill: number,
  trunk: number,
): Art {
  return [
    ...box(x - size * 0.09, y - size * 0.2, size * 0.18, size * 0.3, 2, trunk),
    ...[0, 1, 2].flatMap((i) => {
      const top = y - size * (1.25 - i * 0.3);
      const half = size * (0.3 + i * 0.12);
      return shape(
        `M${pts(x, top)} L${pts(x + half, top + size * 0.52)} L${pts(x - half, top + size * 0.52)} Z`,
        fill,
        { stroke: { color: fill, width: 5 } },
      );
    }),
  ];
}

/** Describes the colors the Plain backdrop is drawn in: its wall, its floor and the seam between them. */
export interface PlainColors {
  readonly wall: number;
  readonly floor: number;
  readonly seam: number;
}

/**
 * Returns the colors the Plain backdrop is drawn in behind fur of a color,
 * or behind none, as its tile shows it: its wall the palette's well, or a
 * tone deeper where pale fur would not stand out from it, and its floor
 * and its seam taken from the wall toward the text.
 */
export function plainColors(palette: ArtPalette, fur?: number): PlainColors {
  const wall = fur === undefined ? palette.well : plainBehind(palette, fur);
  const shares = wall === palette.well ? PLAIN : DEEPENED;
  return {
    wall,
    floor: mix(wall, palette.text, shares.floor),
    seam: mix(wall, palette.text, shares.seam),
  };
}

/** Returns the Plain backdrop in its colors. */
function plain({ wall, floor, seam }: PlainColors): Art {
  return [
    ...across(-200, 200, wall),
    ...across(118, 200, floor),
    ...stitch("M-184,118 L184,118", seam),
  ];
}

/** Every backdrop's scene, by its id, in the order a shelf shows them. */
export const BACKDROPS = {
  plain: (p) => plain(plainColors(p)),
  beach: (p) => [
    ...across(-200, 40, tone(p, 0x263a66, 0xbfe6fa)),
    ...disc(104, tone(p, 30, -84), 46, tone(p, 0xf3a65a, 0xffd23f)),
    ...across(30, 100, tone(p, 0x2a6f8f, 0x58b8e0)),
    ...stitch(
      "M-170,52 L-96,52 M-40,66 L60,66 M96,48 L176,48",
      tone(p, 0x6fb6cf, 0xd3f0fc),
      3,
      "14 10",
    ),
    ...shape(
      `M-200,96 Q-90,78 20,92 T200,88 L200,200 L-200,200 Z`,
      tone(p, 0x8d7852, 0xf2dfae),
    ),
    ...stitch(
      "M-150,150 L-110,150 M70,166 L120,166 M-30,178 L10,178",
      tone(p, 0x75633f, 0xdcc48a),
    ),
    ...star(-150, 124, 13, tone(p, 0xd98a6a, 0xf08a5d), 12),
    ...shape(
      `M-200,-200 L-96,-200 C-128,-176 -160,-150 -200,-104 Z`,
      tone(p, 0x2f6b55, 0x4fae6a),
    ),
    ...shape(
      `M-200,-200 L-150,-200 C-130,-150 -150,-110 -200,-64 Z`,
      tone(p, 0x3a7f63, 0x66c07c),
    ),
  ],
  snow: (p) => [
    ...across(-200, 200, tone(p, 0x1f2f52, 0xcfe3f4)),
    ...oval(-90, 150, 260, 120, tone(p, 0x50648a, 0xe6eef6)),
    ...pine(
      -140,
      60,
      76,
      tone(p, 0x2f6b55, 0x3f8f63),
      tone(p, 0x4a3a34, 0x8e5d38),
    ),
    ...pine(
      150,
      76,
      58,
      tone(p, 0x2a5f4c, 0x52a070),
      tone(p, 0x4a3a34, 0x8e5d38),
    ),
    ...oval(70, 210, 320, 120, tone(p, 0xc9d6e8, 0xffffff)),
    ...(
      [
        [-160, -150, 4],
        [-90, -110, 3],
        [-20, -168, 4],
        [60, -130, 3],
        [130, -160, 4],
        [170, -70, 3],
        [-176, -40, 3],
        [110, -30, 3.5],
        [-120, -10, 3],
      ] as const
    ).flatMap(([x, y, r]) => disc(x, y, r, tone(p, 0xe8f0fa, 0xffffff))),
  ],
  stage: (p) => {
    const curtain = tone(p, 0x8f2f45, 0xcf4a57);
    const fold = tone(p, 0x6f2236, 0xb03a48);
    const drape = (s: number): Art => [
      ...shape(
        `M${s * 200},-200 L${s * 118},-200 C${s * 130},-80 ${s * 112},20 ${s * 132},118 L${s * 200},118 Z`,
        curtain,
      ),
      ...stroke(
        `M${s * 150},-190 C${s * 158},-80 ${s * 146},20 ${s * 160},112 M${s * 178},-190 C${s * 184},-80 ${s * 176},20 ${s * 186},112`,
        fold,
        5,
      ),
    ];
    return [
      ...across(-200, 200, tone(p, 0x2a1f3d, 0xf1e4d3)),
      ...disc(0, -6, 150, tone(p, 0x3b2f55, 0xfff6df)),
      ...across(118, 200, tone(p, 0x5a4034, 0xc79a6b)),
      ...stitch(
        "M-200,146 L200,146 M-200,174 L200,174",
        tone(p, 0x4a3329, 0xb08556),
        2.4,
        "30 8",
      ),
      ...drape(-1),
      ...drape(1),
      ...stroke(
        [-175, -125, -75, -25, 25, 75, 125, 175]
          .map((x) => `M${x},-182 l0.01 0`)
          .join(" "),
        fold,
        58,
      ),
      ...across(-200, -178, fold),
    ];
  },
  moonlit: (p) => {
    const tree = tone(p, 0x0c1329, 0x232d55);
    const bat = (x: number, y: number, s: number): Art =>
      shape(
        `M${pts(x - 16 * s, y - 3 * s)} Q${pts(x - 8 * s, y - 9 * s, x, y)} Q${pts(x + 8 * s, y - 9 * s, x + 16 * s, y - 3 * s)} Q${pts(x + 8 * s, y - 1 * s, x + 5 * s, y + 5 * s)} Q${pts(x, y + 1 * s, x - 5 * s, y + 5 * s)} Q${pts(x - 8 * s, y - 1 * s, x - 16 * s, y - 3 * s)} Z`,
        tree,
      );
    return [
      ...across(-200, 200, tone(p, 0x141d3a, 0x3a4a7c)),
      ...disc(-98, -98, 56, tone(p, 0xf3e6b0, 0xfff2bf)),
      ...disc(-116, -112, 9, tone(p, 0xe2d294, 0xf2e2a2)),
      ...disc(-80, -78, 6, tone(p, 0xe2d294, 0xf2e2a2)),
      ...oval(-110, 190, 240, 110, tone(p, 0x24304f, 0x55679c)),
      ...oval(120, 200, 230, 100, tone(p, 0x1b2542, 0x46578a)),
      ...stroke(
        "M150,120 C146,60 152,10 146,-40 M148,10 C170,-10 180,-30 184,-56 M148,-20 C128,-36 120,-56 118,-76 M170,-18 L190,-20",
        tree,
        9,
      ),
      ...bat(40, -130, 1),
      ...bat(96, -96, 0.7),
      ...bat(-10, -156, 0.6),
    ];
  },
  field: (p) => {
    const flags = [p.dyes.coral.main, p.dyes.gold.main, p.dyes.blue.main];
    return [
      ...across(-200, 0, tone(p, 0x1d3158, 0xbfe0f7)),
      ...across(-36, 8, tone(p, 0x31456f, 0x8fb4d6)),
      ...[-180, -140, -100, -60, -20, 20, 60, 100, 140, 180].flatMap((x, i) =>
        shape(
          `M${x - 14},-36 L${x + 14},-36 L${x},-12 Z`,
          itemAt(flags, i % 3),
        ),
      ),
      ...across(8, 200, tone(p, 0x2f7a4c, 0x62b565)),
      ...[-200, -120, -40, 40, 120].map((x) =>
        rect(
          { x, y: 8, width: 40, height: 192 },
          { color: tone(p, 0x2a6d44, 0x56a85a) },
        ),
      ),
      ...stroke(
        "M-200,60 L200,60 M-70,60 A70,22 0 0 0 70,60",
        tone(p, 0xcfe5d8, 0xffffff),
        4.5,
      ),
    ];
  },
  party: (p) => {
    const inks = (
      ["coral", "gold", "teal", "pink", "blue", "lime"] as const
    ).map((id) => p.dyes[id].main);
    const ink = (i: number): number => itemAt(inks, i % inks.length);
    const string = tone(p, 0x7d78a8, 0xb9a3ad);
    const balloon = (x: number, y: number, fill: number): Art => [
      ...stroke(
        `M${x},${y + 34} C${x - 8},${y + 70} ${x + 8},${y + 100} ${x},${y + 140}`,
        string,
        2.4,
      ),
      ...oval(x, y, 27, 33, fill),
      ...shape(
        `M${x - 6},${y + 37} L${x + 6},${y + 37} L${x},${y + 30} Z`,
        fill,
      ),
    ];
    return [
      ...across(-200, 200, tone(p, 0x2b2553, 0xffeef4)),
      ...across(118, 200, tone(p, 0x3a3170, 0xffd9e6)),
      ...stroke("M-200,-166 Q0,-116 200,-166", string, 3),
      ...[-168, -126, -84, -42, 0, 42, 84, 126, 168].flatMap((x, i) => {
        const y = -166 + 50 * (1 - (x / 200) ** 2) - 2;
        return shape(
          `M${x - 15},${pts(y)} L${x + 15},${pts(y)} L${x},${pts(y + 32)} Z`,
          ink(i),
          { stroke: { color: ink(i), width: 3 } },
        );
      }),
      ...balloon(-158, -30, ink(0)),
      ...balloon(-122, 0, ink(2)),
      ...balloon(160, -24, ink(3)),
      // The confetti, each piece turned 3 degrees for every unit across.
      ...(
        [
          [-60, -70, 0],
          [70, -86, 1],
          [112, 36, 2],
          [-96, 84, 3],
          [20, -52, 4],
          [-170, 150, 5],
          [150, 150, 1],
          [60, 172, 0],
          [-40, 160, 2],
          [128, -64, 5],
        ] as const
      ).flatMap(([x, y, i]) => box(x, y, 9, 9, 2.5, ink(i), x * 3)),
    ];
  },
  space: (p) => [
    ...across(-200, 200, tone(p, 0x0c1230, 0x2a336d)),
    ...(
      [
        [-160, -160, 9],
        [-60, -130, 6],
        [40, -170, 8],
        [150, -40, 7],
        [-170, -30, 6],
        [176, -150, 6],
      ] as const
    ).flatMap(([x, y, r], i) => star(x, y, r, 0xf6f1c9, i * 20)),
    ...(
      [
        [-110, -80],
        [-10, -100],
        [90, -120],
        [130, -90],
        [-140, 40],
        [170, 30],
        [-30, -180],
      ] as const
    ).flatMap(([x, y]) => disc(x, y, 2.6, 0xf6f1c9)),
    ...disc(112, -112, 34, 0xe58a5c),
    ...stroke("M62,-100 Q112,-136 164,-124", 0xf3c9a0, 7),
    ...disc(-150, -100, 15, 0x6fb3d9),
    ...disc(0, 560, 460, tone(p, 0x6b7690, 0xb7c0d6)),
    ...oval(-120, 150, 30, 9, tone(p, 0x58627a, 0x9aa5bf)),
    ...oval(110, 140, 22, 7, tone(p, 0x58627a, 0x9aa5bf)),
    ...oval(30, 178, 36, 10, tone(p, 0x58627a, 0x9aa5bf)),
  ],
  meadow: (p) => {
    const bloom = (x: number, y: number, fill: number): Art => [
      ...stroke(`M${x},${y} L${x},${y + 30}`, tone(p, 0x3f8f5c, 0x3f9a4c), 4),
      ...pom(x, y, 11, fill, 6),
      ...disc(x, y, 4, p.felt.gold),
    ];
    const cloud = tone(p, 0x5d74a0, 0xffffff);
    return [
      ...across(-200, 200, tone(p, 0x20355c, 0xc9e9fb)),
      ...disc(-120, -124, 26, cloud),
      ...disc(-88, -116, 32, cloud),
      ...disc(-52, -122, 24, cloud),
      ...disc(120, -150, 20, cloud),
      ...disc(146, -144, 26, cloud),
      ...oval(-120, 170, 260, 130, tone(p, 0x2b6b4a, 0x7cc46a)),
      ...oval(130, 200, 280, 130, tone(p, 0x235a3e, 0x68b55a)),
      ...bloom(-160, 96, p.dyes.pink.main),
      ...bloom(-126, 126, p.dyes.gold.main),
      ...bloom(150, 110, p.dyes.coral.main),
      ...bloom(176, 140, p.dyes.violet.main),
      ...bloom(118, 150, p.felt.white),
    ];
  },
} as const satisfies Readonly<Record<BackdropId, Scene>>;

/**
 * Returns a backdrop behind fur of a color, as the stage shows it: as it
 * is, or, for the Plain backdrop, a tone deeper where pale fur would not
 * stand out from it, as {@link plainColors} works it out.
 */
export function backdropBehind(
  id: BackdropId,
  palette: ArtPalette,
  fur: number,
): Art {
  return id === "plain"
    ? plain(plainColors(palette, fur))
    : BACKDROPS[id](palette);
}

/** Returns a backdrop's drawing, its scene whole, which takes no dye. */
function sceneDrawing(id: BackdropId): ThingDrawing {
  return { view: WHOLE_VIEW, draw: (_dye, palette) => BACKDROPS[id](palette) };
}

/** Each backdrop's drawing, by its kind and id, as its tile shows it: its scene whole. */
export const BACKDROP_ART = {
  "backdrop:plain": sceneDrawing("plain"),
  "backdrop:beach": sceneDrawing("beach"),
  "backdrop:snow": sceneDrawing("snow"),
  "backdrop:stage": sceneDrawing("stage"),
  "backdrop:moonlit": sceneDrawing("moonlit"),
  "backdrop:field": sceneDrawing("field"),
  "backdrop:party": sceneDrawing("party"),
  "backdrop:space": sceneDrawing("space"),
  "backdrop:meadow": sceneDrawing("meadow"),
} as const satisfies Readonly<Record<`backdrop:${BackdropId}`, ThingDrawing>>;
