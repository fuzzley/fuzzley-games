// What the art's specs share: the palette and the scales they draw in, every
// frame they hold the art to, and how a drawing is measured.

import { type ArtScale, type DrawCommand, extentOf } from "@fz/phaser/shapes";
import { type ArtRoles, artPalette } from "../../colors/art_palette";
import {
  BODIES,
  EYES,
  type EyesFrame,
  type FrameName,
  MARKS,
  TUFTS,
} from "../frame_names";
import { FUZZBALLS } from "../fuzzballs";

/** The roles the art's specs draw in, each a color no other role takes, so a spec sees which one a drawing reads. */
const SPEC_ROLES: ArtRoles = {
  panel: "#f6f6f6",
  text: "#202020",
  muted: "#666666",
  warning: "#a84b06",
};

/** The palette the art's specs draw in, a light one. */
export const SPEC_PALETTE = artPalette(SPEC_ROLES, "light");

/** The scale the art's specs draw at: a width 100 device pixels across, at 2 to a CSS pixel. */
export const SPEC_SCALE: ArtScale = { unit: 100, pixelRatio: 2 };

/** The smallest scale the art is held at: a width 18 device pixels across, at 1 to a CSS pixel. */
export const SMALLEST_SCALE: ArtScale = { unit: 18, pixelRatio: 1 };

/** Every frame of the atlas the scene draws with, once each; the pictures the shell shows are further frames of it, named in `pictures.ts`. */
export const FRAMES: readonly FrameName[] = [
  ...FUZZBALLS.flatMap((fuzzball) =>
    BODIES[fuzzball].map(({ frame }) => frame),
  ),
  ...EYES.map((eyes): EyesFrame => `eyes-${eyes}`),
  ...MARKS,
  ...Object.values(TUFTS),
  "speck",
  "rug",
];

/** Describes how far a drawing reaches from the point it is drawn about, each way. */
export interface Reach {
  readonly left: number;
  readonly right: number;
  readonly up: number;
  readonly down: number;
}

/** Returns how far a drawing reaches from the point it is drawn about, in its own pixels. */
export function reachOf(commands: readonly DrawCommand[]): Reach {
  const areas = commands.map(extentOf);
  return {
    left: -Math.min(...areas.map(({ x }) => x)),
    right: Math.max(...areas.map(({ x, width }) => x + width)),
    up: -Math.min(...areas.map(({ y }) => y)),
    down: Math.max(...areas.map(({ y, height }) => y + height)),
  };
}

/** Returns the widths of a drawing's lines and rings. */
export function lineWidthsOf(
  commands: readonly DrawCommand[],
): readonly number[] {
  return commands.flatMap((command) =>
    command.kind === "line" || command.kind === "ring" ? [command.width] : [],
  );
}

/** Returns each color a drawing takes, once. */
export function colorsOf(
  commands: readonly DrawCommand[],
): ReadonlySet<number> {
  return new Set(commands.map(({ color }) => color));
}
