// The sound lab's scenes: the design's four reels of play, at its times and
// loudness, each sound played from the sprite raised up its ladder as the
// scene raises a moment's sound cue, by the view's `playOfCue()`.

import type { LabCue, LabScene } from "@fz/dev/sound-lab-page";
import { COLUMNS } from "../../src/rules/tray/tray";
import { playOfCue } from "../../src/view/sounds/plays";
import type { SoundName } from "../../src/view/sounds/sounds";

/**
 * Describes a sound a reel plays: when, in seconds from its start, which,
 * on what rung of its ladder, from 1 at its own pitch, and how loud, 1
 * unless given.
 */
interface Moment {
  readonly at: number;
  readonly sound: SoundName;
  readonly rung?: number;
  readonly volume?: number;
}

/** How far apart a row's fuzzballs hop off, in seconds. */
const HOP_S = 0.03;

/** How a shake's fuzzballs tumble into their places: from when, over how long, in seconds, and how many. */
const TUMBLES = { at: 1.04, span: 0.78, count: 20 } as const;

/** Returns a moment as the lab plays it: its sound raised as the game's scene raises a sound cue. */
function cueOf({ at, sound, rung, volume }: Moment): LabCue<SoundName> {
  const { cents } = playOfCue({
    atMs: at * 1000,
    sound,
    ...(rung === undefined ? {} : { rung }),
  });
  return {
    at,
    sound,
    ...(cents === 0 ? {} : { detune: cents }),
    ...(volume === undefined ? {} : { volume }),
  };
}

/** Returns a cleared row's fuzzballs hopping off from a time, wall to wall, each a rung higher than the one before. */
function hops(at: number, volume: number): Moment[] {
  return Array.from({ length: COLUMNS }, (_, k) => ({
    at: at + HOP_S * k,
    sound: "hop",
    rung: k + 1,
    volume,
  }));
}

/**
 * Returns a shake's fuzzballs tumbling into their places, at uneven times,
 * each on one of the key's first four steps and a little softer or louder
 * than the last, drawn as the design's reel draws them, from the same seed.
 */
function tumbles(): Moment[] {
  const { at, span, count } = TUMBLES;
  let seed = 41;
  return Array.from({ length: count }, (_, k) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const jitter = seed / 2147483648;
    return {
      at: at + (span * (k + jitter * 0.8)) / count,
      sound: "tumble",
      rung: ((k * 3) % 4) + 1,
      volume: 0.6 + 0.4 * jitter,
    };
  });
}

/** Returns a scene of the lab from a reel's moments. */
function sceneOf(
  name: string,
  what: string,
  moments: readonly Moment[],
): LabScene<SoundName> {
  return { name, what, cues: moments.map(cueOf) };
}

/** The design's four reels of play, as the lab plays them. */
export const SCENES: readonly LabScene<SoundName>[] = [
  sceneOf(
    "A row",
    "A clump moves, turns and drops, its row crackles and clears, its fuzzballs hop off, and the clump over it lands.",
    [
      { at: 0.1, sound: "move" },
      { at: 0.28, sound: "move" },
      { at: 0.46, sound: "move" },
      { at: 0.68, sound: "turn" },
      { at: 0.9, sound: "move" },
      { at: 1.15, sound: "drop" },
      { at: 1.36, sound: "crackle" },
      { at: 1.62, sound: "row-1" },
      ...hops(1.64, 1),
      { at: 2.12, sound: "land" },
    ],
  ),
  sceneOf(
    "Four rows and a chain",
    "A drop clears 4 rows, and the pile's fall fills another, whose row plays a step higher as the chain goes on.",
    [
      { at: 0.1, sound: "drop" },
      { at: 0.3, sound: "crackle" },
      { at: 0.56, sound: "row-4" },
      ...hops(0.6, 1),
      { at: 1.2, sound: "land" },
      { at: 1.34, sound: "chain" },
      { at: 1.56, sound: "crackle" },
      { at: 1.82, sound: "row-1", rung: 2 },
      ...hops(1.84, 0.9),
      { at: 2.34, sound: "land" },
    ],
  ),
  sceneOf(
    "A shake",
    "The meter fills, the board shakes, its fuzzballs tumble into the holes, and 2 rows clear.",
    [
      { at: 0.1, sound: "static-full" },
      { at: 1, sound: "shake" },
      ...tumbles(),
      { at: 2.02, sound: "row-2" },
    ],
  ),
  sceneOf(
    "The end",
    "The pile comes near the rim, 3 more clumps drop, and the game ends with a new best.",
    [
      { at: 0.1, sound: "worry" },
      { at: 0.75, sound: "drop" },
      { at: 1.3, sound: "drop" },
      { at: 1.85, sound: "drop" },
      { at: 2.35, sound: "over" },
      { at: 3.7, sound: "best" },
    ],
  ),
];
