import {
  onKeyDown,
  onKeyUp,
  onPlayerAway,
  whenSceneEnds,
} from "@fz/phaser/scene";
import { Input, type Scene } from "phaser";
import type { BoardCommand } from "../view/input/commands";
import type { HeldWays } from "../view/input/held_ways";
import { KeyReader } from "../view/input/keys";

/**
 * Plays the board by its keys, as the view reads them, handing on what
 * each asks, until the scene ends: a key the board answers is kept from
 * the browser, the keys held are let go as the player looks away and as
 * the scene ends, since the ways held outlive it, and a turn of the wheel
 * or a press of the pointer keeps Ctrl, let go after it, from turning the
 * clump back.
 *
 * @param held The ways the clump is held going, which the keys share with
 *   the shell's buttons.
 */
export function playByKeys(
  scene: Scene,
  held: HeldWays,
  command: (command: BoardCommand) => void,
): void {
  const keys = new KeyReader(held);
  const send = (commands: readonly BoardCommand[]): void => {
    for (const each of commands) command(each);
  };
  onKeyDown(scene, (event) => {
    const commands = keys.press(event);
    if (commands === null) return;
    event.preventDefault();
    send(commands);
  });
  onKeyUp(scene, (event) => {
    send(keys.release(event.code));
  });
  onPlayerAway(scene, () => {
    send(keys.letGo());
  });
  whenSceneEnds(scene, () => {
    send(keys.letGo());
  });
  const interrupt = (): void => {
    keys.interrupt();
  };
  scene.input.on(Input.Events.POINTER_DOWN, interrupt);
  scene.input.on(Input.Events.POINTER_DOWN_OUTSIDE, interrupt);
  scene.input.on(Input.Events.POINTER_WHEEL, interrupt);
}
