import type { Field } from "../../rules/field/field";
import { rocksLeft } from "../../rules/rocks/rocks";
import { describeResume, describeWave } from "../../rules/run/describe";
import type { WaveEntry } from "../../rules/waves/waves";
import { type SectorCard, describeSector } from "./sector_card";

/**
 * Returns what is said of a wave in play as it waits for its first move:
 * which wave it is and how many rocks it holds, with the sector's card over
 * it if one shows.
 */
export function waitingWaveWords(
  card: SectorCard | null,
  entry: WaveEntry,
  field: Field,
): string {
  const wave = describeWave(entry, rocksLeft(field));
  return card ? describeSector(card, wave) : wave;
}

/**
 * Returns what is said as a paused wave resumes, followed by the waiting
 * wave's card words when the wave resumes under a sector's card.
 */
export function resumedWaveWords(
  card: SectorCard | null,
  entry: WaveEntry,
  field: Field,
): string {
  const resumed = describeResume();
  return card ? `${resumed} ${waitingWaveWords(card, entry, field)}` : resumed;
}
