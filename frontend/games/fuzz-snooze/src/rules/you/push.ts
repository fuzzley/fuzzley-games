import type { Field } from "../field/field";
import { wakeFor } from "../field/points";
import { RUG_MIDDLE } from "../field/sky";
import { takeOut } from "../field/take_out";
import { stepsIn } from "../stepper";

/**
 * Has you push the napper that stops you, given the way you were stopped in
 * the step or 0, which wakes it once you have pushed it for long enough.
 *
 * In a step you push no one, every napper loses a step of the push it has
 * had, down to none.
 */
export function pushNapper(field: Field, stopped: -1 | 0 | 1): void {
  const { you, rug, tuning, events } = field;
  const pushedBefore = you.pushing;
  const napper = rug.find(
    ({ x }) => Math.abs(x - (you.x + stopped)) < tuning.pushWithin,
  );
  if (stopped === 0 || napper === undefined) {
    you.pushing = 0;
    for (const each of rug) each.pushed = Math.max(0, each.pushed - 1);
    return;
  }
  you.pushing = stopped;
  napper.pushed += 1;
  const at = { x: napper.x, y: RUG_MIDDLE };
  if (stopped !== pushedBefore) events.addSleeper("push", at, napper.kind);
  if (napper.pushed < stepsIn(tuning.pushMs)) return;
  takeOut(rug, napper);
  field.tally.pushed += 1;
  wakeFor(field, at, napper.kind, tuning.napperPoints, "push");
}
