import { SPEEDS } from "../rules/speed";
import { stepsIn } from "../rules/stepper";
import { STEP_S } from "../rules/tuning";
import { WAVES } from "../rules/waves/waves";
import {
  AUTOPILOT_LIMIT,
  ENDLESS_PLAYED,
  NARROWEST,
  TALLEST,
  WIDEST,
} from "./autopilot";
import { REPORT_API, type WavePlayer, reportApiOf } from "./report_api";
import type { ReportApi, WavePlayed } from "./script_api";

/** A play on the widest field, on its side, from seed 7, with nothing able to take the ship. */
const HOW = { seed: 7, torus: WIDEST, invulnerable: true };

/** How a spec's autopilot says it played every wave: cleared in half a minute, its tail 5 s. */
const PLAYED: WavePlayed = {
  cleared: true,
  steps: stepsIn(30_000),
  tailSteps: stepsIn(5_000),
  knocked: 0,
  floated: 0,
  mostStatic: 0,
  straysSent: 0,
  straysHome: 0,
  burrsSent: 0,
  burrsClung: 0,
};

/**
 * Returns a report's API whose autopilot plays no wave, but answers each
 * with {@link PLAYED}, and the waves it was handed, each with its speed and
 * how it was to be played, so a spec sees which wave a number finds
 * without playing it.
 */
function apiKeepingWaves(): {
  api: ReportApi;
  handed: readonly Parameters<WavePlayer>[];
} {
  const handed: Parameters<WavePlayer>[] = [];
  const api = reportApiOf((...wave) => {
    handed.push(wave);
    return PLAYED;
  });
  return { api, handed };
}

describe("REPORT_API", () => {
  it("hands the report every written wave and Endless's the autopilot's spec plays", () => {
    expect({
      waves: REPORT_API.waves,
      endless: REPORT_API.endless,
    }).toEqual({ waves: WAVES, endless: ENDLESS_PLAYED });
  });

  it("plays at the speeds, by the step and within the limit the autopilot's spec does", () => {
    expect({
      speeds: REPORT_API.speeds,
      stepSeconds: REPORT_API.stepSeconds,
      limit: REPORT_API.limit,
    }).toEqual({ speeds: SPEEDS, stepSeconds: STEP_S, limit: AUTOPILOT_LIMIT });
  });

  it("names the narrowest field and the widest either way up as --field does", () => {
    expect(REPORT_API.fields).toEqual({
      narrow: NARROWEST,
      wide: WIDEST,
      tall: TALLEST,
    });
  });
});

describe("reportApiOf", () => {
  it("hands its autopilot the written wave a number names, at the speed and as it is to be played, answering with its play", () => {
    const { api, handed } = apiKeepingWaves();

    const played = api.playWave(9, "normal", HOW);

    expect({ played, handed }).toEqual({
      played: PLAYED,
      handed: [[WAVES[8], "normal", HOW]],
    });
  });

  it("hands its autopilot for 31 Endless's first wave, as the autopilot's spec plays it", () => {
    const { api, handed } = apiKeepingWaves();

    api.playWave(31, "fast", HOW);

    expect(handed).toEqual([[ENDLESS_PLAYED[0], "fast", HOW]]);
  });
});
