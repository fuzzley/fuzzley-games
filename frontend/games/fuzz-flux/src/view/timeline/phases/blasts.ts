// What each blast a wave sets off plays as it goes off, by its own event,
// each special alone and each pair swapped together, holding the board
// until it has reached as far as the board waits for.

import { itemAt } from "@fz/core/records";
import type { BlastId } from "../../../rules/catalog/specials";
import type { Blast } from "../../../rules/move/record";
import { isMadeId } from "../board/board_after";
import { crossOff } from "../events/specials/cross";
import { dasherOff } from "../events/specials/dasher";
import { frizzballOff } from "../events/specials/frizzball";
import { pufferOff } from "../events/specials/puffer";
import { twoFrizzballsOff } from "../events/specials/two_frizzballs";
import { wispOff } from "../events/specials/wisp";
import type { Part } from "../part";
import { type Reach, heldUntilMs } from "./reach";
import { standingOn } from "../board/standing";
import type { WavePlay } from "./wave_play";

/** Returns the parts of a blast going off, as its reach times it, in its wave. */
export type BlastEvent = (
  blast: Blast,
  reach: Reach,
  play: WavePlay,
) => readonly Part[];

/** Each blast's event. */
const BLAST_EVENTS = {
  "dasher-across": dasherOff,
  "dasher-down": dasherOff,
  puffer: pufferOff,
  wisp: wispOff,
  frizzball: frizzballOff,
  "two-dashers": crossOff,
  "dasher-and-puffer": crossOff,
  "two-puffers": pufferOff,
  "two-wisps": wispOff,
  "wisp-and-dasher-across": wispOff,
  "wisp-and-dasher-down": wispOff,
  "wisp-and-puffer": wispOff,
  "frizzball-and-dasher": frizzballOff,
  "frizzball-and-puffer": frizzballOff,
  "frizzball-and-wisp": frizzballOff,
  "two-frizzballs": twoFrizzballsOff,
} as const satisfies Readonly<Record<BlastId, BlastEvent>>;

/** Returns the parts of each blast a wave sets off, each holding the board until it has reached as far as the board waits for. */
export function blastsOf(
  play: WavePlay,
  reaches: readonly Reach[],
): readonly Part[] {
  return play.wave.blasts.flatMap((blast, index): readonly Part[] => {
    const reach = itemAt(reaches, index);
    return [
      ...BLAST_EVENTS[blast.what](blast, reach, play),
      ...uncounted(blast, reach, play),
      { what: "hold", atMs: heldUntilMs(blast, reach) },
    ];
  });
}

/**
 * Returns the part of a special the move or a bunch sets off alone with no
 * hit of its own, which the goal of its kind counts as it goes off; none
 * for any other blast, whose piece a hit or its pair's swap counts.
 */
function uncounted(
  blast: Blast,
  reach: Reach,
  play: WavePlay,
): readonly Part[] {
  if (
    blast.piece === null ||
    blast.setOffBy !== null ||
    !isMadeId(blast.what) ||
    play.wave.hits.some(
      (hit) => hit.what === "gathered" && hit.piece === blast.piece,
    )
  ) {
    return [];
  }
  const { piece } = standingOn(play.grid, blast.square);
  return piece.what === "fuzzball"
    ? [
        {
          what: "counted",
          atMs: reach.startMs,
          counts: { what: "gather", kind: piece.kind },
        },
      ]
    : [];
}
