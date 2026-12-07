// What every wall game's art draws alike: a brick's cell at a scale, which
// each of its frames fills so a brick's frames stack, and a frame drawn in
// it; whether a scale draws a brick's finest detail, by `@fz/phaser/bricks`'
// rule; a dot; the field's grid and jump-count dots; the shard a broken brick
// bursts into, in white for a tint to color as its brick; and brick pictures
// composed by stacking named layers.

import { showsDetail } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  circle,
  polygon,
  widthOf,
} from "@fz/phaser/shapes";
import type { WallPalette } from "./palette";

/** How wide a shard is, in field units. */
export const SHARD = 0.3;

/** How wide a dot of the field's grid is, in field units. */
export const GRID_DOT = 0.055;

/** How wide a dot of the jump line's count is, in field units. */
export const COUNT_DOT = 0.14;

/** Names the field's grid and jump-count dot frames. */
export interface FieldDotNames {
  readonly gridDot: string;
  readonly countDot: string;
}

/** Describes one brick kind's picture frame: its atlas frame name and stacked layer names. */
export interface BrickPictureEntry {
  readonly name: string;
  readonly layers: readonly string[];
}

/**
 * Returns a brick's cell at a scale, which each of its frames fills, so its
 * frames stack: a unit square, in whole device pixels, one at least.
 */
export function cellArea(scale: ArtScale): Area {
  const side = Math.max(1, Math.round(scale.unit));
  return { x: 0, y: 0, width: side, height: side };
}

/** Returns a frame the size of a brick's cell at a scale, drawn in it. */
export function cellFrame(
  name: string,
  scale: ArtScale,
  draw: (cell: Area) => readonly DrawCommand[],
): ArtFrame {
  const cell = cellArea(scale);
  return { name, width: cell.width, height: cell.height, commands: draw(cell) };
}

/**
 * Returns whether a scale draws a brick's finest detail, such as a crack or
 * a rivet: a unit 30 CSS pixels wide or more, by `showsDetail()`'s rule for
 * a tile a unit wide.
 */
export function detailed(scale: ArtScale): boolean {
  return showsDetail(scale, 1);
}

/** Returns a frame of a dot that fills it, some device pixels wide, in a color. */
export function dotFrame(name: string, side: number, color: number): ArtFrame {
  const half = side / 2;
  return {
    name,
    width: side,
    height: side,
    commands: [circle({ x: half, y: half }, half, { color })],
  };
}

/** Returns a shard at a scale: a sliver of a triangle in white, which a tint colors as its brick. */
export function shardFrame(name: string, scale: ArtScale): ArtFrame {
  const side = widthOf(SHARD, scale);
  return {
    name,
    width: side,
    height: side,
    commands: [
      polygon(
        [
          { x: 0, y: side },
          { x: side, y: 0.6 * side },
          { x: 0.35 * side, y: 0 },
        ],
        { color: 0xffffff },
      ),
    ],
  };
}

/**
 * Returns the field's grid and jump-count dot frames in a palette at a scale:
 * the grid dot in the field's line color and the count dot in the jump line's
 * color, each a CSS pixel wide at least.
 */
export function fieldDotFrames(
  palette: Pick<WallPalette, "line" | "jumpLine">,
  scale: ArtScale,
  names: FieldDotNames,
): readonly ArtFrame[] {
  return [
    dotFrame(names.gridDot, widthOf(GRID_DOT, scale), palette.line),
    dotFrame(names.countDot, widthOf(COUNT_DOT, scale), palette.jumpLine),
  ];
}

/**
 * Composes one picture frame per brick entry by stacking the commands of its
 * named layers in a cell at `scale`, for pages such as How to play, Ready
 * cards, and side panels.
 *
 * @throws {RangeError} if any entry names a layer absent from `frames`.
 */
export function brickPictureFrames(
  entries: readonly BrickPictureEntry[],
  frames: readonly ArtFrame[],
  scale: ArtScale,
): readonly ArtFrame[] {
  const { width, height } = cellArea(scale);
  const byName = new Map(frames.map((frame) => [frame.name, frame.commands]));
  const commandsOf = (layer: string): readonly DrawCommand[] => {
    const commands = byName.get(layer);
    if (commands === undefined) {
      throw new RangeError(`The art draws no frame named ${layer}.`);
    }
    return commands;
  };
  return entries.map(({ name, layers }) => ({
    name,
    width,
    height,
    commands: layers.flatMap(commandsOf),
  }));
}
