import { SPEEDS } from "../rules/speed";
import { STEP_S } from "../rules/tuning";
import { WAVES, type WaveEntry, waveEntryOf } from "../rules/waves/waves";
import {
  AUTOPILOT_LIMIT,
  ENDLESS_PLAYED,
  NARROWEST,
  TALLEST,
  WIDEST,
  playWave,
} from "./autopilot";
import type {
  ReportApi,
  ReportPlay,
  ScriptSpeed,
  WavePlayed,
} from "./script_api";

/** Plays a wave for the report, as the autopilot's {@link playWave} does. */
export type WavePlayer = (
  entry: WaveEntry,
  speed: ScriptSpeed,
  play: ReportPlay,
) => WavePlayed;

/**
 * Returns what `tools/report-waves.mjs` plays: the waves, the speeds and the
 * fields as the autopilot's spec plays them, each wave, written or
 * Endless's, found by its number and played by `play`.
 */
export function reportApiOf(play: WavePlayer): ReportApi {
  return {
    waves: WAVES,
    endless: ENDLESS_PLAYED,
    speeds: SPEEDS,
    stepSeconds: STEP_S,
    limit: AUTOPILOT_LIMIT,
    fields: { narrow: NARROWEST, wide: WIDEST, tall: TALLEST },
    playWave: (wave, speed, how) => play(waveEntryOf(WAVES, wave), speed, how),
  };
}

/**
 * What `tools/report-waves.mjs` plays, which it loads through Vite: the
 * waves, the speeds, the fields and the autopilot, as its spec plays them.
 */
export const REPORT_API: ReportApi = reportApiOf(playWave);
