// The design's take of the game's sounds, made in the page from the design's
// own recipes (docs/archive/fuzz-dress-up/sound/sounds.mjs): each of its 74
// sounds, in its order, a tenth of a second apart, with the words the design
// gives each.

import type { LabSounds } from "@fz/dev/sound-lab-page";
import {
  SOUNDS,
  render,
} from "../../../../../docs/archive/fuzz-dress-up/sound/sounds.mjs";
import { RATE } from "../../../../../docs/archive/fuzz-dress-up/sound/synth.mjs";
import { SOUND_NAMES, type SoundName } from "../../src/view/sounds/sounds";

/** The silence before each take in the sprite, and after the last, in samples. */
const GAP = Math.round(0.1 * RATE);

/** Where a WAV file's samples start, past its header. */
const WAV_HEADER = 44;

/** Returns what plays a sound in the game, in the design's words. */
export function playsOf(name: SoundName): string {
  return SOUNDS[name]?.line ?? "";
}

/** Returns a 16-bit PCM WAV file of one channel of samples from -1 to 1, at the design's rate. */
function wavOf(samples: Float32Array): ArrayBuffer {
  const data = samples.length * 2;
  const file = new DataView(new ArrayBuffer(WAV_HEADER + data));
  const text = (at: number, words: string): void => {
    for (let i = 0; i < words.length; i++) {
      file.setUint8(at + i, words.charCodeAt(i));
    }
  };
  text(0, "RIFF");
  file.setUint32(4, 36 + data, true);
  text(8, "WAVE");
  text(12, "fmt ");
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, 1, true);
  file.setUint32(24, RATE, true);
  file.setUint32(28, RATE * 2, true);
  file.setUint16(32, 2, true);
  file.setUint16(34, 16, true);
  text(36, "data");
  file.setUint32(40, data, true);
  samples.forEach((v, i) => {
    const clipped = Math.max(-1, Math.min(1, v));
    file.setInt16(WAV_HEADER + i * 2, Math.round(clipped * 32767), true);
  });
  return file.buffer;
}

/**
 * Returns the design's take as the lab plays a sprite: every sound made by
 * its recipe and packed into a WAV the page holds, with its map, and each
 * sound with what plays it, in the design's order.
 */
export function designTake(): LabSounds<SoundName> {
  let at = GAP;
  const placed = SOUND_NAMES.map((name) => {
    const samples = render(name);
    const start = at;
    at += samples.length + GAP;
    return { name, samples, start };
  });
  const sprite = new Float32Array(at);
  for (const { samples, start } of placed) sprite.set(samples, start);
  return {
    sprite: {
      url: URL.createObjectURL(
        new Blob([wavOf(sprite)], { type: "audio/wav" }),
      ),
      spritemap: {
        spritemap: Object.fromEntries(
          placed.map(({ name, samples, start }) => [
            name,
            {
              start: start / RATE,
              end: (start + samples.length) / RATE,
              loop: false,
            },
          ]),
        ),
      },
    },
    sounds: SOUND_NAMES.map((name) => ({ name, plays: playsOf(name) })),
  };
}
