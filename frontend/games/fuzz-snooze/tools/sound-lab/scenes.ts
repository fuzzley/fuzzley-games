// The sound lab's scenes: four moments of play, each written as what happens
// in it and when, whose sounds the view's `FieldSounds` picks, so a run of
// wakes climbs its notes. How static runs through a group, how a flock's last
// few rock and how soon the next flock comes are timed by the rules; the
// rest is timed to be listened to, as a flock near to landing takes far
// longer to land.

import type { LabCue, LabScene } from "@fz/dev/sound-lab-page";
import type { FieldEventKind } from "../../src/rules/field/events";
import { STEP_MS, stepsIn } from "../../src/rules/stepper";
import { PINNED_TUNING } from "../../src/rules/tuning";
import { PINNED_FEEL } from "../../src/view/feel";
import { FieldSounds } from "../../src/view/sounds/field_sounds";
import type { SoundName } from "../../src/view/sounds/sounds";

/** Describes something heard in a scene: when, in seconds from its start, and what happens on the field, or which sound the shell asks for. */
type Moment = { readonly at: number } & (
  { readonly happens: FieldEventKind } | { readonly asked: SoundName }
);

/** The wave a scene is in: any but the first, whose flock comes in with the sound of the game's start. */
const WAVE = 2;

/** How long a spark climbs to a flock halfway down the sky, in seconds. */
const CLIMB_S = 0.5;

/** How far apart sparks set out, in seconds: each soon after the one before wakes a sleeper, as only one is up at a time. */
const SPARK_EVERY_S = 0.55;

/** How many passes of the static each sleeper of a jolted group is from the first, which wakes as you jolt. */
const PASSES: readonly number[] = [0, 1, 1, 2, 2, 3, 4];

/** How long after a game's end its new best is heard, in seconds, over the last of its lullaby. */
const BEST_AFTER_S = 1.5;

/** Returns how long a time of the rules lasts in play, in whole steps, in seconds. */
function played(ms: number): number {
  return (stepsIn(ms) * STEP_MS) / 1000;
}

/** Returns sparks sent up one at a time, each waking a sleeper, the last at a time. */
function sparksUntil(at: number, count: number): Moment[] {
  return Array.from({ length: count }, (_, k): Moment[] => {
    const wakes = at - (count - 1 - k) * SPARK_EVERY_S;
    return [
      { at: wakes - CLIMB_S, happens: "spark" },
      { at: wakes, happens: "wake" },
    ];
  }).flat();
}

/** Returns a jolt at a time, its static waking a group of 7, one passing it on to the next. */
function joltAt(at: number): Moment[] {
  return [
    { at, happens: "jolt" },
    ...PASSES.map((passes): Moment => ({
      at: at + passes * played(PINNED_TUNING.joltStepMs),
      happens: "wake",
    })),
  ];
}

/** Returns a flock's last few starting to rock, one after another, from a time. */
function lastFewRockFrom(at: number): Moment[] {
  return Array.from({ length: PINNED_TUNING.lastFew }, (_, k) => ({
    at: at + k * played(PINNED_TUNING.lastGapMs),
    happens: "rock",
  }));
}

/** Returns a scene of the lab from its moments, its wakes in the order they come. */
function sceneOf(
  name: string,
  what: string,
  moments: readonly Moment[],
): LabScene<SoundName> {
  const sounds = new FieldSounds();
  const soundOf = (moment: Moment): SoundName | null =>
    "asked" in moment
      ? moment.asked
      : sounds.soundOf(
          { kind: moment.happens, count: WAVE },
          moment.at * 1000,
          PINNED_FEEL,
        );
  const cues = moments.flatMap((moment): LabCue<SoundName>[] => {
    const sound = soundOf(moment);
    return sound === null ? [] : [{ at: moment.at, sound }];
  });
  return { name, what, cues };
}

/** The lab's four scenes. */
export const SCENES: readonly LabScene<SoundName>[] = [
  sceneOf(
    "A run of 8 wakes",
    "You send up 8 sparks, one at a time, and each wakes a sleeper a note higher than the last.",
    sparksUntil(4.5, 8),
  ),
  sceneOf(
    "A jolt's chain",
    "Your static fills, and a jolt runs through a group of 7, whose wakes climb the notes.",
    [{ at: 0.1, happens: "ready" }, ...joltAt(1)],
  ),
  sceneOf(
    "A wave cleared",
    "The flock's last 3 start to rock and wake before they roll out, the wave is cleared, and the next flock comes in.",
    [
      ...lastFewRockFrom(0.1),
      ...sparksUntil(1.7, PINNED_TUNING.lastFew),
      { at: 1.7, happens: "cleared" },
      { at: 1.7 + played(PINNED_TUNING.waveGapMs), happens: "wave" },
    ],
  ),
  sceneOf(
    "The end, with a new best",
    "The flock comes near to landing, then lands, and the game ends with a new best.",
    [
      { at: 0.1, happens: "low" },
      { at: 2, happens: "over" },
      { at: 2 + BEST_AFTER_S, asked: "best" },
    ],
  ),
];
