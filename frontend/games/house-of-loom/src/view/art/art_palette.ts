// The colors the stage and everything on it are drawn in, as the design's
// palette names them: its roles, its neutral felts and its 12 dyes, each a
// number Phaser takes. The view works one out from the page's palette and
// hands it to every drawing.

import type { ColorMode } from "@fz/style/themes";
import type { DyeId } from "../../rules/catalog/dyes";

/** The palette's colors a drawing takes by role, as the design's palette names them. */
export const ART_COLORS = [
  "page",
  "panel",
  "well",
  "raised",
  "edge",
  "text",
  "dim",
  "accent",
  "onAccent",
  "good",
  "warning",
  "eye",
  "glint",
  "spark",
] as const satisfies readonly string[];

/** A color a drawing takes by role, such as "glint". */
export type ArtColor = (typeof ART_COLORS)[number];

/** The neutral felts a thing's parts are cut from but its dye, as the design names them. */
export const FELTS = [
  "cream",
  "oat",
  "taupe",
  "wood",
  "steel",
  "night",
  "white",
  "gold",
  "straw",
  "leaf",
  "red",
  "glass",
] as const satisfies readonly string[];

/** A neutral felt, such as "oat". */
export type Felt = (typeof FELTS)[number];

/** Describes a dye's colors: its main color, a shade for folds, bands and the far side, a tint for trims and tips, and, where its main color would not stand out from the Plain backdrop, the rim its fur wears. */
export interface DyeInks {
  readonly main: number;
  readonly dark: number;
  readonly light: number;
  readonly rim?: number;
}

/** Describes the colors the stage is drawn in: the palette's mode, its colors by role, its felts and its dyes. */
export interface ArtPalette extends Readonly<Record<ArtColor, number>> {
  readonly mode: ColorMode;
  readonly felt: Readonly<Record<Felt, number>>;
  readonly dyes: Readonly<Record<DyeId, DyeInks>>;
}
