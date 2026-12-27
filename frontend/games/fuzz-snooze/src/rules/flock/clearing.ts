import type { Field } from "../field/field";
import { clearRug } from "../hazards/rug";
import { stepsIn } from "../stepper";

/** Scores the wave, whose last sleeper and tumbler are gone, wakes everyone on the rug and leaves the sky empty for a while before the next. */
export function clearWave(field: Field): void {
  const { wave, tuning } = field;
  field.score += tuning.wavePoints * wave;
  field.events.add("cleared", wave);
  field.flock = null;
  field.gap = stepsIn(tuning.waveGapMs);
  clearRug(field);
}
