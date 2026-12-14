import type { Field } from "./field";

/**
 * Starts the fall and the settle anew, with all their restarts, for the
 * clump that came in, from the crowd or the pocket, and logs it coming in,
 * where one came in.
 */
export function cameIn(field: Field, fromPocket: boolean): void {
  field.fallFor = 0;
  field.settleFor = 0;
  field.settleRestarts = 0;
  const { clump } = field.game;
  if (clump !== null) {
    field.events.add(field.now, {
      type: "arrived",
      shape: clump.shape,
      fromPocket,
    });
  }
}
