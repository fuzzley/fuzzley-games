// Shared setup for a wall game's Phaser scene: creating its layers back to
// front, tracking its field layout across canvas/inset/shape changes, wiring
// keyboard/pointer/wheel/focus-loss input to its steering, and lazily encoding
// pictures from the shared atlas.

import { recordOf } from "@fz/core/records";
import type { SceneSurroundings } from "@fz/phaser/host";
import type { Insets } from "@fz/phaser/insets";
import type { Viewport } from "@fz/phaser/layout";
import {
  canvasChanged,
  onKeyDown,
  onPlayerAway,
  picturesWhenAsked,
  viewportOf,
} from "@fz/phaser/scene";
import type { Pictured } from "@fz/phaser/shapes";
import { type GameObjects, Input, type Scene } from "phaser";
import { MOST_FINGERS } from "../view/aiming";
import {
  type FieldMetrics,
  type FieldShape,
  fieldMetrics,
  hasRoom,
} from "../view/field_metrics";
import { ATLAS } from "./atlas";

/** The keys a wall scene keeps from the page, so the arrows and Space steer rather than scroll it. */
export const CAPTURED_KEYS = "LEFT,RIGHT,UP,DOWN,SPACE";

/** Says what a wall scene's steering takes from pointers, wheel and focus loss. */
export interface FieldSteering {
  pointerDown(pointer: Input.Pointer): void;
  pointerMove(pointer: Input.Pointer): void;
  pointerUp(pointer: Input.Pointer): void;
  wheel(deltaY: number): void;
  callOff(): void;
}

/** Returns a layer for each entry of `names`, made back to front. */
export function sceneLayers<L extends string>(
  scene: Scene,
  names: readonly L[],
): Readonly<Record<L, GameObjects.Layer>> {
  return recordOf(names, () => scene.add.layer());
}

/**
 * Tracks where a wall game's field lies on a scene's canvas as the canvas,
 * its pixel ratio, the chrome over it or the field's shape changes.
 *
 * Measures on construction so `metrics`, `canvas` and `shape` are always
 * ready; after that, `fit()` lays the field out again only when something
 * changed and the canvas still has room inside its chrome (so a hidden board
 * keeps the layout it had).
 */
export class FieldLayout {
  /** The canvas as the field was last measured on it. */
  private viewport: Viewport;
  /** The chrome over the canvas as the field was last measured. */
  private chrome: Insets;
  /** The field's shape as the shell last handed it, laid out by or not. */
  private shaped: FieldShape;
  /** The field's shape it was last laid out by. */
  private laidOut: FieldShape;
  /** The canvas the field was last laid out on. */
  private laidOutCanvas: Viewport;
  /** Where the field and its panels last lay on the canvas. */
  private laidOutMetrics: FieldMetrics;

  constructor(
    private readonly scene: Scene,
    private readonly surroundings: Pick<SceneSurroundings, "insets">,
    private readonly shapeOf: () => FieldShape,
  ) {
    this.chrome = surroundings.insets();
    this.shaped = shapeOf();
    this.viewport = viewportOf(scene, this.chrome);
    this.laidOut = this.shaped;
    this.laidOutCanvas = this.viewport;
    this.laidOutMetrics = fieldMetrics(this.viewport, this.shaped);
  }

  /** Where the field and its panels last lay on the canvas. */
  get metrics(): FieldMetrics {
    return this.laidOutMetrics;
  }

  /** The canvas the field was last laid out on. */
  get canvas(): Viewport {
    return this.laidOutCanvas;
  }

  /** The field's shape it was last laid out by. */
  get shape(): FieldShape {
    return this.laidOut;
  }

  /** Returns whether the canvas, its pixel ratio, the chrome over it or the field's shape changed. */
  moved(): boolean {
    return (
      canvasChanged(this.scene, this.viewport) ||
      this.chrome !== this.surroundings.insets() ||
      this.shaped !== this.shapeOf()
    );
  }

  /**
   * Lays the field out again if the canvas, the chrome over it or its shape
   * changed and the canvas still has room inside its chrome; calls `onFit`
   * and returns true when a new layout took effect.
   */
  fit(
    onFit?: (
      metrics: FieldMetrics,
      canvas: Viewport,
      shape: FieldShape,
    ) => void,
  ): boolean {
    if (!this.moved()) return false;
    this.chrome = this.surroundings.insets();
    this.shaped = this.shapeOf();
    this.viewport = viewportOf(this.scene, this.chrome);
    if (!hasRoom(this.viewport)) return false;
    this.laidOut = this.shaped;
    this.laidOutCanvas = this.viewport;
    this.laidOutMetrics = fieldMetrics(this.viewport, this.shaped);
    onFit?.(this.laidOutMetrics, this.laidOutCanvas, this.laidOut);
    return true;
  }
}

/**
 * Wires a wall scene's multi-touch pointer slots, keyboard capture, key
 * listener, pointer down/move/up/up-outside, pointer wheel and focus-loss
 * call-off.
 */
export function listenFieldInput(
  scene: Scene,
  steering: FieldSteering,
  onKey: (event: KeyboardEvent) => void,
  capturedKeys: string = CAPTURED_KEYS,
): void {
  // The game outlives the scene, so a scene built after another adds none.
  const missing = MOST_FINGERS - scene.input.manager.pointersTotal;
  if (missing > 0) scene.input.addPointer(missing);
  scene.input.keyboard?.addCapture(capturedKeys);
  onKeyDown(scene, onKey);
  scene.input.on(Input.Events.POINTER_DOWN, (pointer: Input.Pointer) => {
    steering.pointerDown(pointer);
  });
  scene.input.on(Input.Events.POINTER_MOVE, (pointer: Input.Pointer) => {
    steering.pointerMove(pointer);
  });
  const up = (pointer: Input.Pointer): void => {
    steering.pointerUp(pointer);
  };
  scene.input.on(Input.Events.POINTER_UP, up);
  scene.input.on(Input.Events.POINTER_UP_OUTSIDE, up);
  scene.input.on(
    Input.Events.POINTER_WHEEL,
    (_pointer: Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      steering.wheel(dy);
    },
  );
  onPlayerAway(scene, () => {
    steering.callOff();
  });
}

/**
 * Returns a lazy picture getter for `frames` in the shared {@link ATLAS},
 * encoding each named frame once on its first call and caching the result; a
 * scene calls this anew after each atlas bake.
 */
export function wallPictures<T extends Pictured<T>>(
  scene: Scene,
  frames: T,
): () => Pictured<T> {
  return picturesWhenAsked(scene, ATLAS, frames);
}
