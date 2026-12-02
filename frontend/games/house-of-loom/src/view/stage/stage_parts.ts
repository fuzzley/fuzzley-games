// The stage's own parts, which no catalog lists, as the design's look.mjs
// and the sketch's screen draw them about the fuzzball: its shadow on its
// ground, the drop a seat is drawn at below it, how strong the sparks
// about its fur are at a charge, the inks the effects are drawn in, and how
// strongly a picture's flash whitens the stage.

import type { ColorMode } from "@fz/style/themes";
import type { ArtColor } from "../art/art_palette";
import { type Art, oval } from "../art/kit";

/** How far below the fuzzball's middle a seat is drawn, in its units, as the design's dollSvg() drops one. */
export const SEAT_DROP = 12;

/** Describes the fuzzball's shadow on its ground, in its units: how far below the ground's middle it lies, as the design's stageSvg() scales the fuzzball about its ground, and its radii across and down. */
export interface Shadow {
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

/** The fuzzball's shadow standing and seated, as the design's stageSvg() draws it: a seat's wider, flatter and lower. */
export const SHADOWS = {
  standing: { y: 110, rx: 84, ry: 11 },
  seated: { y: 172, rx: 104, ry: 9 },
} as const satisfies Readonly<Record<"standing" | "seated", Shadow>>;

/** The color the shadow is laid down in, in each mode. */
const SHADOW_SHADES = {
  dark: 0x050a14,
  light: 0x3a4658,
} as const satisfies Readonly<Record<ColorMode, number>>;

/** How strongly the shadow is laid down. */
const SHADOW_OPACITY = 0.22;

/** How high the fuzzball rises, in its units, for its shadow to shrink to nothing, were it not held to `SHADOW_LEAST`. */
const SHADOW_SHRINKS_OVER = 150;

/** The least the shadow shrinks to as the fuzzball rises, as a share of its size. */
const SHADOW_LEAST = 0.5;

/** Returns the fuzzball's shadow in a mode, standing or seated, about its own middle. */
export function shadowArt(seated: boolean, mode: ColorMode): Art {
  const { rx, ry } = seated ? SHADOWS.seated : SHADOWS.standing;
  return oval(0, 0, rx, ry, SHADOW_SHADES[mode], 0, {
    opacity: SHADOW_OPACITY,
  });
}

/** Returns how large the shadow is drawn as the fuzzball rises some units off its ground, as a share of its size: smaller the higher, to half. */
export function shadowScale(lift: number): number {
  return Math.max(SHADOW_LEAST, 1 - lift / SHADOW_SHRINKS_OVER);
}

/** The charge past which sparks show about the fur, a little past Fluffy. */
const SPARKS_FROM = 2.4;

/** How far past `SPARKS_FROM` the charge rises for the sparks to show at full strength, at Frizzy. */
const SPARKS_GROW_OVER = 0.6;

/** Returns how strong the sparks about the fur show at a charge, from 0, none, to 1, as the design's dollSvg() fades them in past Fluffy. */
export function sparkStrength(charge: number): number {
  return charge > SPARKS_FROM
    ? Math.min(1, (charge - SPARKS_FROM) / SPARKS_GROW_OVER)
    : 0;
}

/** The palette's role each effect but fluff is drawn in, as the sketch draws them: a wish's ring in its good, a crackle in its spark; fluff takes the dye of the fur it flies from. */
export const EFFECT_INKS = {
  ring: "good",
  crackle: "spark",
} as const satisfies Readonly<Record<string, ArtColor>>;

/** Describes how a picture's flash whitens the whole stage: at its peak, as strongly as the sketch lays its white box over it. */
export const FLASH = { opacity: 0.85 } as const;
