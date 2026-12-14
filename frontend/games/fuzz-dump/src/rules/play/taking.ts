import { clamp } from "@fz/core/math";
import { type Clump, squaresOf } from "../clumps/clump";
import { COLUMNS } from "../tray/tray";
import type { Command } from "./commands";
import { pocketClump, slide, turnClump } from "./control";
import type { Field } from "./field";
import { hold, letGo } from "./held";
import { dropNow, shakeNow } from "./moments";

/** Does what a command asks of the game in play, at the field's step, or nothing once the game is over or no clump is in play. */
export function takeCommand(field: Field, command: Command): void {
  const { clump, over } = field.game;
  if (clump === null || over) {
    return;
  }
  switch (command.type) {
    case "hold":
      hold(field, command.way);
      break;
    case "letGo":
      letGo(field, command.way);
      break;
    case "move":
      slide(field, command.by);
      break;
    case "moveTo":
      moveTo(field, clump, command.column);
      break;
    case "turn":
      turnClump(field, command.way);
      break;
    case "drop":
      dropNow(field);
      break;
    case "pocket":
      pocketClump(field);
      break;
    case "shake":
      shakeNow(field);
      break;
    case "relax":
      relax(field, command.on);
      break;
  }
}

/** Turns Relaxed on or off, marking the game relaxed for good once it is on (C14). */
function relax(field: Field, on: boolean): void {
  field.relaxed = on;
  if (on) {
    field.game.relaxed = true;
  }
}

/**
 * Moves the clump toward a column a finger tapped, a column at a time as
 * far as it has room, until the column lies under its middle, or drops it
 * where the column is one of its own, as the design's tapColumn() does.
 *
 * Its middle is the left of the two for a clump an even number of columns
 * wide, and a clump goes no further than a wall lets its whole width.
 */
function moveTo(field: Field, clump: Clump, column: number): void {
  const columns = squaresOf(clump).map(({ x }) => x);
  const left = Math.min(...columns);
  const right = Math.max(...columns);
  if (column >= left && column <= right) {
    dropNow(field);
    return;
  }
  const wide = right - left + 1;
  const target = clamp(column - Math.floor((wide - 1) / 2), 0, COLUMNS - wide);
  const by = target < left ? -1 : 1;
  let x = left;
  while (x !== target && slide(field, by)) {
    x += by;
  }
}
