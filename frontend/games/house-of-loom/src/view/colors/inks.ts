// The colors the stage takes by mode that no palette role gives, the same
// in every palette of a mode, as the design's two palettes have them: a
// fuzzball's eyes and their glint, the sparks of static, and the neutral
// felts a thing's parts are cut from but its dye.

import type { ColorMode } from "@fz/style/themes";
import type { Felt } from "../art/art_palette";

/** Describes the colors the stage takes in one mode that no palette role gives. */
export interface StageInks {
  /** A fuzzball's eyes, and Liana's. */
  readonly eye: number;
  /** The glint in each eye. */
  readonly glint: number;
  /** The sparks of static, and a clinger's crackle. */
  readonly spark: number;
  /** The neutral felts, by name. */
  readonly felt: Readonly<Record<Felt, number>>;
}

/** The colors the stage takes by mode, as the design's Midnight blue has them in a dark palette and its Classic felt in a light one. */
export const STAGE_INKS = {
  dark: {
    eye: 0x0d1524,
    glint: 0xffffff,
    spark: 0xfff3a6,
    felt: {
      cream: 0xf3e6c8,
      oat: 0xdcc9a3,
      taupe: 0xb79a78,
      wood: 0xa8744b,
      steel: 0x9fb0c6,
      night: 0x3a4660,
      white: 0xf6f9fd,
      gold: 0xf2c53a,
      straw: 0xe9cf86,
      leaf: 0x62c46a,
      red: 0xf0625c,
      glass: 0xbfe6ff,
    },
  },
  light: {
    eye: 0x10151f,
    glint: 0xffffff,
    spark: 0xe0a100,
    felt: {
      cream: 0xf7ecd2,
      oat: 0xdfcba4,
      taupe: 0xa88a69,
      wood: 0x8e5d38,
      steel: 0x7d8ca1,
      night: 0x2a3144,
      white: 0xffffff,
      gold: 0xdba514,
      straw: 0xd9b85e,
      leaf: 0x2f9247,
      red: 0xd5312d,
      glass: 0x8fc9ee,
    },
  },
} as const satisfies Readonly<Record<ColorMode, StageInks>>;
