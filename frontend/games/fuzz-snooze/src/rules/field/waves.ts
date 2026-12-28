// How much harder each wave is than the one before it: its flock takes less
// time to land, and its yawns and its tumblers come sooner and faster.

import { powerOf } from "../exact";
import type { Tuning } from "../tuning";

/**
 * Returns how fast a wave's flock sinks before its sinkers speed it, in
 * widths a second, given how many sparks wake it whole, so a big flock and a
 * small one ask as much of the player.
 */
export function sinkSpeedAt(
  wave: number,
  sparks: number,
  tuning: Tuning,
): number {
  const { landSpareSparks, landMsPerSpark, landShrink, landLastWave } = tuning;
  const wavesSince = Math.min(wave, landLastWave) - 1;
  const seconds =
    (sparks + landSpareSparks) *
    (landMsPerSpark / 1000) *
    powerOf(landShrink, wavesSince);
  return ((tuning.startY - tuning.landY) / seconds) * tuning.pace;
}

/** Returns the share a wave has of the first waits, between two yawns or two tumblers, given the last wave that has them whole: the same at any pace, which the wait is still to be divided by. */
export function waitShareAt(
  wave: number,
  fromWave: number,
  tuning: Tuning,
): number {
  const { hurryShrink, hurryLeast, hurryLastWave } = tuning;
  const wavesSince = Math.max(0, Math.min(wave, hurryLastWave) - fromWave);
  return Math.max(hurryLeast, powerOf(hurryShrink, wavesSince));
}

/** Returns how long goes by in a wave between two tumblers starting to rock, in milliseconds: the same at any pace, which it is still to be divided by. */
export function tumbleWaitAt(wave: number, tuning: Tuning): number {
  const { tumbleEveryMs, tumbleFromWave } = tuning;
  return tumbleEveryMs * waitShareAt(wave, tumbleFromWave, tuning);
}

/** Returns the most yawns a wave has in the air at once, the promised ones counted. */
export function mostYawnsAt(wave: number, tuning: Tuning): number {
  const { yawnsUp, yawnsUpEveryWaves, yawnsUpMost } = tuning;
  return Math.min(yawnsUpMost, yawnsUp + Math.floor(wave / yawnsUpEveryWaves));
}

/** Returns how fast a wave's yawns drift down, in widths a second. */
export function yawnSpeedAt(wave: number, tuning: Tuning): number {
  const { yawnSpeed, yawnSpeedPerWave, yawnSpeedLastWave, pace } = tuning;
  const waves = Math.min(wave, yawnSpeedLastWave);
  return yawnSpeed * pace * (1 + yawnSpeedPerWave * waves);
}

/** Returns how fast a wave's tumblers fall, in widths a second. */
export function tumbleSpeedAt(wave: number, tuning: Tuning): number {
  const { tumbleSpeed, tumbleSpeedPerWave, tumbleSpeedLastWave, pace } = tuning;
  const waves = Math.min(wave, tumbleSpeedLastWave);
  return tumbleSpeed * pace * (1 + tumbleSpeedPerWave * waves);
}
