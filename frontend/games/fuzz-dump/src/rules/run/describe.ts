// The words a screen reader says for what a step did, and the line under
// the board that shows some of them (C12): each clump as it comes in, what
// each clear did, the meter filling, a level gone up, and the end; and each
// shape's name, which the shell shows too.

import { count, formatPoints } from "@fz/core/format";
import type { ShapeId } from "../clumps/shapes";
import type { PlayEvent } from "../play/events";

/** Describes a shape's name, as a player reads one of it and several. */
export interface ShapeName {
  readonly one: string;
  readonly many: string;
}

/** Each shape's name, in the design's plain words. */
export const SHAPE_NAMES: Readonly<Record<ShapeId, ShapeName>> = {
  "stick-3": { one: "stick of 3", many: "sticks of 3" },
  "stick-4": { one: "stick of 4", many: "sticks of 4" },
  elbow: { one: "elbow", many: "elbows" },
  square: { one: "square", many: "squares" },
  tee: { one: "tee", many: "tees" },
  "hook-right": { one: "right hook", many: "right hooks" },
  "hook-left": { one: "left hook", many: "left hooks" },
  "zigzag-right": { one: "right zigzag", many: "right zigzags" },
  "zigzag-left": { one: "left zigzag", many: "left zigzags" },
};

/** Returns a shape's name as it is said coming in, a sentence of its own: "Stick of 3". */
export function shapeWords(shape: ShapeId): string {
  const { one } = SHAPE_NAMES[shape];
  return one.charAt(0).toUpperCase() + one.slice(1);
}

/**
 * Returns the line under the board an event shows, "Shake ready" or
 * "Level 2, new shapes", or null for one that shows none (C12).
 */
export function lineOf(event: PlayEvent): string | null {
  if (event.type === "meterFull") {
    return "Shake ready";
  }
  if (event.type === "level") {
    const { level, newShapes } = event;
    return newShapes ? `Level ${level}, new shapes` : `Level ${level}`;
  }
  return null;
}

/**
 * Returns what a screen reader says for events heard together, such as a
 * frame's, each one's words a sentence of their own: "2 rows, 600 points.
 * Shake ready. Tee." Or null where none of them says anything.
 *
 * A rest logs what it did, the meter, the level and the clump that comes
 * in all at one step, so say them together: an announcement says only the
 * last of several made at once.
 */
export function describeEvents(events: readonly PlayEvent[]): string | null {
  const said = events.flatMap((event) => {
    const words = describeEvent(event);
    return words === null ? [] : [`${words}.`];
  });
  return said.length > 0 ? said.join(" ") : null;
}

/**
 * Returns what a screen reader says for an event, or null for one it says
 * nothing of (C12): the line under the board, and what the canvas can't
 * say, which is each clump as it comes in and what each clear did, then
 * the end.
 */
export function describeEvent(event: PlayEvent): string | null {
  switch (event.type) {
    case "arrived":
      return shapeWords(event.shape);
    case "rested": {
      const { waves } = event.record;
      const rows = waves.reduce((sum, wave) => sum + wave.rows.length, 0);
      const points = waves.reduce((sum, wave) => sum + wave.score, 0);
      return clearWords(rows, points, waves.length > 1);
    }
    case "shook":
      return clearWords(event.record.rows.length, event.record.score, false);
    case "meterFull":
    case "level":
      return lineOf(event);
    case "over":
      return "Game over";
    case "moved":
    case "turned":
    case "refused":
    case "stepped":
    case "pocketed":
    case "nearRim":
      return null;
  }
}

/** Returns what a clear did, "Chain, 2 rows, 1,200 points" for a chain, or null where no row cleared. */
function clearWords(
  rows: number,
  points: number,
  chain: boolean,
): string | null {
  if (rows === 0) {
    return null;
  }
  const words = `${count(rows, "row", "rows")}, ${formatPoints(points)} points`;
  return chain ? `Chain, ${words}` : words;
}
