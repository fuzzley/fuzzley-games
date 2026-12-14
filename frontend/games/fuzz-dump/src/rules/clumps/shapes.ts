// The nine shapes a clump comes in, as the design's sketch has them: each
// one's kind of fuzzball, the square box it turns in, its fuzzballs in that
// box before any turn, and the level each joins the crowd at.

import type { Square } from "@fz/core/grid";

/** Every shape a clump comes in, in the order the waiting crowd lists them. */
export const SHAPE_IDS = [
  "stick-3",
  "stick-4",
  "elbow",
  "square",
  "tee",
  "hook-right",
  "hook-left",
  "zigzag-right",
  "zigzag-left",
] as const satisfies readonly string[];

/** A shape a clump comes in, such as "tee". */
export type ShapeId = (typeof SHAPE_IDS)[number];

/** Every kind of fuzzball, in the order the design's sketch numbers them from 1. */
export const KIND_IDS = [
  "blue",
  "red",
  "amber",
  "green",
  "violet",
  "pink",
] as const satisfies readonly string[];

/** A kind of fuzzball, such as "amber". */
export type KindId = (typeof KIND_IDS)[number];

/** Describes a shape: its kind, the box it turns in, its fuzzballs in the box before any turn. */
export interface Shape {
  readonly id: ShapeId;
  /** The kind every fuzzball of a clump of this shape is. */
  readonly kind: KindId;
  /** The side of the square box the shape turns in, in squares. */
  readonly box: 2 | 3 | 4;
  /** Its fuzzballs, each a square in the box from its top left, before any turn. */
  readonly cells: readonly Square[];
}

/** Each shape, by its id. */
export const SHAPES = {
  "stick-3": {
    id: "stick-3",
    kind: "green",
    box: 3,
    cells: [
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ],
  },
  "stick-4": {
    id: "stick-4",
    kind: "green",
    box: 4,
    cells: [
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
    ],
  },
  elbow: {
    id: "elbow",
    kind: "red",
    box: 2,
    cells: [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ],
  },
  square: {
    id: "square",
    kind: "pink",
    box: 2,
    cells: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ],
  },
  tee: {
    id: "tee",
    kind: "amber",
    box: 3,
    cells: [
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ],
  },
  "hook-right": {
    id: "hook-right",
    kind: "violet",
    box: 3,
    cells: [
      { x: 2, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ],
  },
  "hook-left": {
    id: "hook-left",
    kind: "violet",
    box: 3,
    cells: [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ],
  },
  "zigzag-right": {
    id: "zigzag-right",
    kind: "blue",
    box: 3,
    cells: [
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ],
  },
  "zigzag-left": {
    id: "zigzag-left",
    kind: "blue",
    box: 3,
    cells: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ],
  },
} as const satisfies Readonly<Record<ShapeId, Shape>>;

/**
 * The shapes by the level they join the crowd at, each level's in the order
 * they join it: `ARRIVALS[0]` from level 1, `ARRIVALS[1]` from level 2, and
 * `ARRIVALS[2]` from level 3.
 *
 * Keep the sketch's order: the deal draws from the crowd by place, so a seed
 * plays the sketch's game only in it.
 */
export const ARRIVALS = [
  ["stick-3", "elbow", "square", "stick-4", "tee"],
  ["hook-right", "hook-left"],
  ["zigzag-right", "zigzag-left"],
] as const satisfies readonly (readonly ShapeId[])[];
