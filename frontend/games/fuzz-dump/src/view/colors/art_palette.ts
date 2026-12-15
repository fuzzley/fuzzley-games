// The colors the art is drawn in, from the palette's roles, as the numbers
// Phaser takes: the board on the field, its lanes and the lanes the clump in
// play lights mixed into it, the tray's edges in the muted text, static in
// the warning color, and the lines written over the board in the text; and
// each kind's ink, the same in every palette of a mode, from the house's
// fuzzball inks by its place among them.

import { recordOf } from "@fz/core/records";
import { FUZZBALL_INKS, colorNumber, mixColors } from "@fz/phaser/color";
import { kindInks } from "@fz/phaser/fuzzball";
import { SPARK_LOOK } from "@fz/style/fuzzball";
import type { ColorMode, PaletteRole } from "@fz/style/themes";
import { KIND_IDS, type KindId } from "../../rules/clumps/shapes";
import { HOUSE_KINDS } from "../art/house_kinds";
import { type TrayPalette, WALL_WASH } from "./palette";

/** Describes the palette roles the art is drawn in, as the page sets them, in hex. */
export interface ArtRoles {
  readonly field: string;
  readonly text: string;
  readonly line: string;
  readonly muted: string;
  readonly accent: string;
  readonly warning: string;
}

/** The page's role for each of the colors the art is drawn in, which the shell reads the roles by. */
export const ART_ROLES: Readonly<Record<keyof ArtRoles, PaletteRole>> = {
  field: "field",
  text: "text",
  line: "line",
  muted: "muted",
  accent: "accent",
  warning: "warning",
};

/**
 * Describes every color the art is drawn in, as the numbers Phaser takes:
 * the board's, its wall's and the tray's, the lines' over the board, and
 * the kinds' inks.
 */
export interface ArtPalette extends TrayPalette {
  /** Every other column's lane, from the second: the field a shade toward the line, as `LANE_SHARES` takes it, lighter in a dark palette and darker in a light one. */
  readonly lane: number;
  /** A column the clump in play lights, over its lane: the field a shade toward the accent. */
  readonly laneLit: number;
  /** The tray's edges: its rails, the floor that joins them, the knobs on the rails' tops and the rim's dashes, in one color, as the design draws them. */
  readonly edge: number;
  /** Static, which fills the rails and runs along a row as it clears: the warning color. */
  readonly static: number;
  /**
   * The bright core of a spark of static, over its halo in the static: the
   * static taken toward the text in a light palette and toward white in a
   * dark one, as `SPARK_LOOK.coreMix` takes a fuzzball's sparks.
   */
  readonly sparkCore: number;
  /** The lines written over the board, a clear's points and a chain's mark: the text, outlined in the board's ground. */
  readonly text: number;
  /** Each kind's ink. */
  readonly kinds: Readonly<Record<KindId, number>>;
}

/**
 * How much of the line each lane takes over the field, in each mode: a
 * little in a light palette, whose line stands well off the field, and all
 * of it in a dark one, whose line lies a few steps off the field, so the
 * lanes stand about as far off the board as the design's, and a lit lane
 * further off both.
 */
const LANE_SHARES: Readonly<Record<ColorMode, number>> = {
  light: 0.35,
  dark: 1,
};

/** How much of the accent a lit lane takes over the field. */
const LIT_SHARE = 0.16;

/** What a spark's core is taken toward from the static, in each mode: the text in a light palette and white in a dark one. */
function coreToward(text: number, mode: ColorMode): number {
  return mode === "light" ? text : 0xffffff;
}

/** Returns the art's colors in a palette's roles, with the inks of its mode. */
export function artPalette(roles: ArtRoles, mode: ColorMode): ArtPalette {
  const field = colorNumber(roles.field);
  const text = colorNumber(roles.text);
  const warning = colorNumber(roles.warning);
  const inks = kindInks(FUZZBALL_INKS[mode]);
  return {
    tray: field,
    wall: mixColors(text, field, WALL_WASH),
    lane: mixColors(colorNumber(roles.line), field, LANE_SHARES[mode]),
    laneLit: mixColors(colorNumber(roles.accent), field, LIT_SHARE),
    edge: colorNumber(roles.muted),
    static: warning,
    sparkCore: mixColors(
      coreToward(text, mode),
      warning,
      SPARK_LOOK.coreMix[mode],
    ),
    text,
    kinds: recordOf(KIND_IDS, (kind) => inks[HOUSE_KINDS[kind]]),
  };
}
