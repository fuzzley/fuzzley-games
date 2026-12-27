import type { FieldView } from "../../rules/field/field";
import { stepsIn } from "../../rules/stepper";
import type { Feel } from "../../view/feel";

/** Describes the game in play as what stands around the sky shows it. */
export interface ShownField {
  readonly score: number;
  readonly wave: number;
  /** The name of the wave's flock while it is new, or null. */
  readonly newFlock: string | null;
  /** Whether the wave is cleared, and the next one's flock has yet to come. */
  readonly cleared: boolean;
  /** What the player's next move does while the game holds still for it, or null while it goes on. */
  readonly waitsTo: "start" | "resume" | null;
  /** Your static as a whole percentage of a full one, 100 only once it is full. */
  readonly charge: number;
}

/** Returns what the shell shows of a field as it now stands, the flock named for as long as the feel has it. */
export function shownField(
  field: FieldView,
  { flockNamedMs }: Feel,
): ShownField {
  const { score, wave, flock, you, tuning } = field;
  const isNew = flock !== null && flock.steps < stepsIn(flockNamedMs);
  // A tuning set in play may leave more static than is now a full one.
  const full = Math.min(1, you.static / stepsIn(tuning.staticMs));
  return {
    score,
    wave,
    newFlock: isNew ? flock.name : null,
    cleared: flock === null,
    waitsTo: waitsTo(field),
    charge: Math.floor(100 * full),
  };
}

/** Returns what the player's next move does to a field: starts its first step, or goes on from one after a pause. */
function waitsTo({ waiting, steps }: FieldView): ShownField["waitsTo"] {
  if (!waiting) return null;
  return steps === 0 ? "start" : "resume";
}

/** Returns whether two fields show alike, so a frame that changes nothing shown renders nothing. */
export function showAlike(a: ShownField, b: ShownField): boolean {
  return (
    a.score === b.score &&
    a.wave === b.wave &&
    a.newFlock === b.newFlock &&
    a.cleared === b.cleared &&
    a.waitsTo === b.waitsTo &&
    a.charge === b.charge
  );
}
