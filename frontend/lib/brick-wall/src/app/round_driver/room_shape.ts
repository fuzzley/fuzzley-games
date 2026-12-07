// Tracks the board's canvas and the field's shape and layout metrics for
// RoundDriver: what the room and debug depth currently call for, and the shape
// last applied when aiming a round.

import { signal } from "@angular/core";
import { NO_INSETS } from "@fz/phaser/insets";
import type { Viewport } from "@fz/phaser/layout";
import {
  type FieldMetrics,
  type FieldShape,
  fieldShape,
  hasRoom,
} from "../../view/field_metrics";

/**
 * The field's shape before the board says what room it has: an upright
 * phone's, which the board's first measure replaces before the scene's
 * first layout.
 */
export const FIRST_SHAPE: FieldShape = fieldShape({
  width: 390,
  height: 640,
  pixelRatio: 1,
  insets: NO_INSETS,
});

/**
 * Holds the board's measured canvas, the field's shape for that room and any
 * debug depth override, the shape last applied to the field, and where the
 * scene last laid the field out.
 */
export class RoomShape {
  /** The board's canvas as it last measured it, or null before it has. */
  private canvas: Viewport | null = null;
  /**
   * The field's shape the board's canvas and the debug menu's depth last
   * gave, which the field takes between rounds.
   */
  private room: FieldShape = FIRST_SHAPE;
  private readonly shapeState = signal(FIRST_SHAPE);
  private readonly metricsState = signal<FieldMetrics | null>(null);

  /** The field's shape, which changes only between rounds. */
  readonly shape = this.shapeState.asReadonly();

  /** Where the field and its panels lie on the canvas, as the scene last laid them out, or null before it has. */
  readonly metrics = this.metricsState.asReadonly();

  /** The depth the board's room now gives the field, which a round aimed takes between rounds. */
  get depth(): number {
    return this.room.depth;
  }

  /** Takes where the scene laid the field and its panels out on the canvas. */
  onLayout(metrics: FieldMetrics): void {
    this.metricsState.set(metrics);
  }

  /**
   * Records the board's canvas and recomputes the room's shape with any depth
   * override, returning whether the room's shape changed. Ignores a viewport
   * with no area.
   */
  setRoom(viewport: Viewport, depthSet: number | null): boolean {
    if (!hasRoom(viewport)) return false;
    this.canvas = viewport;
    return this.reshape(depthSet);
  }

  /**
   * Recomputes the room's shape from the last canvas and any depth override,
   * returning whether the room's shape changed.
   */
  reshape(depthSet: number | null): boolean {
    if (this.canvas === null) return false;
    const shape = fieldShape(this.canvas, depthSet);
    if (isSameShape(shape, this.room)) return false;
    this.room = shape;
    return true;
  }

  /** Publishes the room's current shape as the field's active shape. */
  takeRoom(): void {
    this.shapeState.set(this.room);
  }
}

/** Returns whether two shapes of field are alike in every measure. */
export function isSameShape(a: FieldShape, b: FieldShape): boolean {
  return (
    a.unit === b.unit &&
    a.depth === b.depth &&
    a.band === b.band &&
    a.lintel === b.lintel &&
    a.panels === b.panels &&
    a.pixelRatio === b.pixelRatio
  );
}
