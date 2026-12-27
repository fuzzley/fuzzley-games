import type { DrowsyBy } from "../field/events";
import type { Field } from "../field/field";
import { stepsIn } from "../stepper";
import { middleOf } from "./you";

/**
 * Counts a step off the time you are drowsy, or wide awake after it, and
 * returns whether you are drowsy for the step, which you still are for the
 * one that ends it.
 */
export function passDrowsiness(field: Field): boolean {
  const { you, tuning } = field;
  if (you.drowsy === 0) {
    you.wide = Math.max(0, you.wide - 1);
    return false;
  }
  you.drowsy -= 1;
  if (you.drowsy === 0) {
    you.wide = stepsIn(tuning.wideMs);
    field.events.addYou("wide", middleOf(you));
  }
  return true;
}

/** Makes you drowsy for a while, your static gone with it, unless you are so already or still wide awake after it. */
export function turnDrowsy(field: Field, by: DrowsyBy): void {
  const { you, tuning } = field;
  if (you.drowsy > 0 || you.wide > 0) return;
  you.drowsy = stepsIn(tuning.drowsyMs);
  you.static = Math.round(you.static * (1 - tuning.drowsyLoss));
  field.tally.drowsy += 1;
  field.events.addDrowsy(middleOf(you), by);
}
