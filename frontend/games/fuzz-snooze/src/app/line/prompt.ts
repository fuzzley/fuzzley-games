import type { TouchWay } from "../../view/input/touch";
import type { ShownField } from "../board/shown_field";

/** Asks the player for the move that starts or resumes the game, as the line shows it and as a screen reader says it. */
export interface Prompt {
  readonly shown: string;
  readonly said: string;
}

/** The move asked for by touch, by each way to slide so. */
const TOUCH_MOVES: Readonly<Record<TouchWay, string>> = {
  drag: "Drag",
  buttons: "Tap an arrow",
  tap: "Tap",
};

/**
 * Returns what asks for the player's next move while the game holds still:
 * "Drag to start.".
 *
 * @param waitsTo What that move does.
 * @param way The way the player slides by touch, or null for one who has
 *   keys, which are said by their names, as a screen reader may not read an
 *   arrow.
 */
export function promptFor(
  waitsTo: NonNullable<ShownField["waitsTo"]>,
  way: TouchWay | null,
): Prompt {
  const move =
    way === null
      ? { shown: "Press ← or →", said: "Press Left or Right" }
      : { shown: TOUCH_MOVES[way], said: TOUCH_MOVES[way] };
  return {
    shown: `${move.shown} to ${waitsTo}.`,
    said: `${move.said} to ${waitsTo}.`,
  };
}
