import { BRICK_SLAB, slabCommands } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type Point,
  bandAlong,
  polygon,
  widthOf,
} from "@fz/phaser/shapes";
import type { Brick } from "../../../rules/bricks/bricks";
import { TINTS } from "../../../rules/levels/level";
import { BRICK_HEIGHT, BRICK_WIDTH } from "../../../rules/tuning";
import type { BricksPalette, UntintedKind } from "../../colors/palette";
import type { FieldView } from "../../field/frame";

/** Describes what a brick's frame shows of it. */
export type BrickLook = Pick<
  Brick,
  "kind" | "tint" | "whole" | "hits" | "shown" | "pair" | "heading"
>;

/**
 * Describes what a cell's frame reads of the field beside its brick: its
 * step, by which a broken brick grows back, and the friends it has freed,
 * by which a cage shows the friend it frees next.
 */
export type CellField = Pick<FieldView, "steps" | "friendsFreed">;

/** Says how a kind of brick is drawn. */
export interface BrickArt {
  /** Returns the name of the frame a brick of the kind shows, as it and the field beside it stand. */
  readonly frameOf: (brick: BrickLook, field: CellField) => string;
  /** Returns every frame a brick of the kind may show. */
  readonly frames: (
    palette: BricksPalette,
    scale: ArtScale,
  ) => readonly ArtFrame[];
}

/** A point of the art kit's box, across and down. */
export type KitPoint = readonly [number, number];

/** Says where a square of the kit's lies in its box: its top left corner and its side. */
export interface KitSquare {
  readonly x: number;
  readonly y: number;
  readonly side: number;
}

/** Draws a kind's marks in a brick's cell, in a palette at a scale. */
export type Marks = (
  cell: Area,
  palette: BricksPalette,
  scale: ArtScale,
) => readonly DrawCommand[];

/** The art kit's box a brick is drawn in. */
export const KIT = { width: 200, height: 100 } as const;

/** How wide a crack is. */
const CRACK_WIDTH = 4;

/** The way a crack's first end is cut, along the edge it starts on. */
const ALONG_EDGE: Point = { x: 1, y: 0 };

/** Returns a length of the kit's in a brick's cell. */
export function kitLength(cell: Area, length: number): number {
  return (length * cell.height) / KIT.height;
}

/** Returns a point of the kit's in a brick's cell. */
export function kitPoint(cell: Area, [x, y]: KitPoint): Point {
  return {
    x: cell.x + kitLength(cell, x),
    y: cell.y + kitLength(cell, y),
  };
}

/** Returns a square of the kit's, its top left corner and its side, in a brick's cell. */
export function kitSquare(cell: Area, square: KitSquare): Area {
  const side = kitLength(cell, square.side);
  return { ...kitPoint(cell, [square.x, square.y]), width: side, height: side };
}

/** Returns a line's width of the kit's in whole device pixels, a CSS pixel at least. */
export function kitWidth(scale: ArtScale, length: number): number {
  return widthOf((length * BRICK_HEIGHT) / KIT.height, scale);
}

/** Returns a dot's radius of the kit's in a brick's cell, a CSS pixel across at least. */
export function dotRadius(cell: Area, scale: ArtScale, radius: number): number {
  return Math.max(scale.pixelRatio / 2, kitLength(cell, radius));
}

/** Returns the names of the frames of a look drawn in each tint. */
export function tinted(look: string): readonly string[] {
  return Array.from({ length: TINTS }, (_, tint) => `${look}-${String(tint)}`);
}

/** Returns the name at a place in a list of names, which holds one for every brick a level can lay. */
export function nameAt(
  names: readonly string[] | undefined,
  at: number,
): string {
  const name = names?.[at];
  if (name === undefined) throw new Error(`No frame at ${String(at)}.`);
  return name;
}

/** Returns a brick's frame, drawn in its cell, which is the whole frame. */
export function drawBrick(
  name: string,
  scale: ArtScale,
  draw: (cell: Area) => readonly DrawCommand[],
): ArtFrame {
  const width = BRICK_WIDTH * scale.unit;
  const height = BRICK_HEIGHT * scale.unit;
  return { name, width, height, commands: draw({ x: 0, y: 0, width, height }) };
}

/** Returns a brick's slab in its cell, in an ink. */
export function slab(cell: Area, ink: number): readonly DrawCommand[] {
  return slabCommands(cell, ink, BRICK_SLAB);
}

/** Returns a crack in from an edge, its first end cut along that edge, in the marks' color. */
export function crackOf(
  cell: Area,
  crack: readonly KitPoint[],
  palette: BricksPalette,
  scale: ArtScale,
): DrawCommand {
  return polygon(
    bandAlong(
      crack.map((point) => kitPoint(cell, point)),
      kitWidth(scale, CRACK_WIDTH),
      ALONG_EDGE,
    ),
    { color: palette.mark },
  );
}

/** Returns how a kind drawn in a color of its own, in one look whatever its state, is drawn, as its drawing says. */
export function oneLookArt(kind: UntintedKind, draw: Marks): BrickArt {
  return {
    frameOf: () => kind,
    frames: (palette, scale) => [
      drawBrick(kind, scale, (cell) => draw(cell, palette, scale)),
    ],
  };
}

/** Returns how a kind drawn in a color of its own, in one look whatever its state, is drawn: its marks over a slab in that color. */
export function untintedArt(kind: UntintedKind, marks: Marks): BrickArt {
  return oneLookArt(kind, (cell, palette, scale) => [
    ...slab(cell, palette.bricks[kind]),
    ...marks(cell, palette, scale),
  ]);
}
