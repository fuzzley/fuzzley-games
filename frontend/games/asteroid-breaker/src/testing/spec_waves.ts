import {
  type SectorData,
  type Wave,
  type WaveData,
  type WaveEntry,
  parseWave,
} from "../rules/waves/waves";

/** The sector of the autopilot's specs' waves, whose chance of a pickup is 0.05. */
const SECTOR: SectorData = { id: "spec", name: "Spec", drops: 0.05, waves: [] };

/**
 * Returns a wave the autopilot's specs write, numbered the game's third so a
 * stray crosses it, changed as given: three large stones, scattered.
 */
export function specWaveEntry(changes: Partial<WaveData> = {}): WaveEntry {
  return {
    number: 3,
    sector: SECTOR,
    data: {
      id: "spec",
      name: "Spec",
      rocks: [{ kind: "stone", size: "large", count: 3 }],
      ...changes,
    },
  };
}

/** Returns a wave the autopilot's specs write, changed as given, parsed. */
export function specWave(changes: Partial<WaveData> = {}): Wave {
  return parseWave(specWaveEntry(changes));
}
