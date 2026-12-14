// A clump's rest: its fuzzballs land in the tray, squashing as hard as
// they were dropped, and a long drop throws a tuft from each.

import type { RestRecord } from "../../rules/game/records";
import { type Draft, middleOf } from "./draft";
import { land } from "./landing";

/** Plays a clump's rest into a draft. */
export function playRest(draft: Draft, record: RestRecord): void {
  const { feel } = draft;
  const weight = record.dropped > 0 ? feel.dropWeight : feel.setDownWeight;
  const fluffs = record.dropped >= feel.dropFluffRows;
  for (const placed of record.placed) {
    const track = draft.trackOf(placed);
    land(draft, track, 0, weight);
    if (fluffs) {
      const { x, y } = middleOf(placed.at);
      draft.effect({
        what: "tufts",
        atMs: 0,
        at: { x, y: y + feel.dropFluffBelow },
        kind: placed.cell.kind,
        id: placed.cell.id,
        count: feel.dropTufts,
      });
    }
  }
}
