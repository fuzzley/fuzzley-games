// What the player does on the board: its keys, its fingers and the mouse,
// handed to the view's readers, which make each frame's steering of them.

import { isShortcut } from "@fz/core/keys";
import { RUN_KEYS, type RunCommand } from "@fz/core/run";
import {
  onKeyDown,
  onKeyUp,
  onPlayerAway,
  whenSceneEnds,
} from "@fz/phaser/scene";
import { Input, type Scene } from "phaser";
import { type Fingers, MOST_FINGERS } from "../view/input/fingers";
import type { HeldWays } from "../view/input/held_ways";
import type { KeyReader } from "../view/input/keys";
import type { TouchSettings } from "../view/input/touch";

/**
 * Hears the scene's keys until it ends: those that steer you go to their
 * reader, and one of `RUN_KEYS` to the shell, once a press. The browser does
 * nothing more at either, so neither scrolls the page, nor presses a button
 * that takes the focus as the shell answers it.
 */
export function hearKeys(
  scene: Scene,
  keys: KeyReader,
  command: (command: RunCommand) => void,
): void {
  onKeyDown(scene, (event) => {
    if (keys.press(event)) {
      event.preventDefault();
      return;
    }
    const asked = isShortcut(event) ? undefined : RUN_KEYS[event.code];
    if (asked === undefined) return;
    event.preventDefault();
    if (!event.repeat) command(asked);
  });
  onKeyUp(scene, (event) => {
    keys.release(event.code);
  });
}

/** Says what a finger is read by. */
export interface FingerPorts {
  /** Returns how the player steers by touch, as the settings have it now. */
  readonly touch: () => TouchSettings;
  /** Lays the sky out anew where the canvas has changed since the last frame, so a finger is read by where the sky lies as it moves. */
  readonly fit: () => void;
}

/** Hears the fingers and the mouse on the canvas until the scene ends, as many at once as their reader follows. */
export function hearFingers(
  scene: Scene,
  fingers: Fingers,
  { touch, fit }: FingerPorts,
): void {
  const { input } = scene;
  // The game outlives the scene, so a scene shown after another adds none.
  input.addPointer(Math.max(0, MOST_FINGERS - input.manager.pointersTotal));
  input.on(Input.Events.POINTER_DOWN, (pointer: Input.Pointer) => {
    fit();
    fingers.press(pointer, touch());
  });
  input.on(Input.Events.POINTER_MOVE, (pointer: Input.Pointer) => {
    fit();
    fingers.move(pointer);
  });
  const lift = (pointer: Input.Pointer): void => {
    fingers.lift(pointer);
  };
  input.on(Input.Events.POINTER_UP, lift);
  input.on(Input.Events.POINTER_UP_OUTSIDE, lift);
}

/** Lets go of all that is held, keys, buttons and fingers alike, whenever the player looks away and as the scene ends, since a release may never come. */
export function letGoAway(scene: Scene, held: HeldWays): void {
  const letGo = (): void => {
    held.letGo();
  };
  onPlayerAway(scene, letGo);
  whenSceneEnds(scene, letGo);
}
