// A clump's rest: its fuzzballs land in the tray, squashing as hard as
// they were dropped, and a long drop throws a tuft from each; then each
// wave of the chain it set off clears its rows, and what they cut loose
// falls.

import { itemAt } from "@fz/core/records";
import type { Beats } from "../../rules/beats/beats";
import type { RestRecord } from "../../rules/game/records";
import { playClear } from "./clear";
import { type Draft, middleOf } from "./draft";
import { playFalls } from "./fall";
import { land } from "./landing";

/** Plays a clump's rest into a draft, by its beats. */
export function playRest(draft: Draft, record: RestRecord, beats: Beats): void {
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
  record.waves.forEach((wave, index) => {
    const waveBeats = itemAt(beats.waves, index);
    playClear(draft, wave, index, waveBeats);
    playFalls(draft, wave.falls, waveBeats.falls);
  });
}
