// Shared field harness and moment helpers for the sound lab scenes:
// stepping a field through scripted gameplay moments and capturing what
// `FieldSounds` plays.

import type { LabCue } from "@fz/dev/sound-lab-page";
import { type PickupId, pickup } from "../../src/rules/catalog/pickups";
import type { RockKindId, SizeOf } from "../../src/rules/catalog/rocks";
import type { LoggedRock } from "../../src/rules/field/events";
import {
  type Field,
  createField,
  steerField,
} from "../../src/rules/field/field";
import { createCrew } from "../../src/rules/ship/pilots";
import { STILL, type Ship } from "../../src/rules/ship/ship";
import { stepsIn } from "../../src/rules/stepper";
import {
  SHOT_EVERY_MS,
  SPARK_POINTS,
  STATIC_HOLD_MS,
} from "../../src/rules/tuning";
import { FieldSounds } from "../../src/view/effects/audio/field_sounds";
import type { SoundName } from "../../src/view/effects/audio/sounds";
import type { BeforeName } from "./before";

/** The field the scenes play on, 72 units by 40, its ship in its middle. */
const TORUS = { width: 72, height: 40 };

/** Where the ship lies, in units. */
export const SHIP = { x: TORUS.width / 2, y: TORUS.height / 2 };

/** The pilot a scene's stray and crew are, by color. */
export const PILOT = 1;

/** The time between the gun's pulls while fire is held, in seconds. */
export const SHOT_EVERY_S = SHOT_EVERY_MS / 1000;

/** How long a frame of a scene takes, in seconds, as the game's at 60 a second. */
const FRAME_S = 1 / 60;

/** What a scene does to its field at a time: events logged, or the ship steered. */
interface Moment {
  /** When, in seconds from the scene's start. */
  readonly at: number;
  readonly act: (field: Field) => void;
}

/** Returns a field to play a scene on: empty but for its ship, flying in its middle. */
function sceneField(): Field {
  const field = createField({
    torus: TORUS,
    cap: 16,
    lastFew: 0,
    seed: 1,
    pace: 1,
    waveKind: "stone",
    drops: 0,
    pool: [],
    pickupsAtOnce: 1,
    strays: 0,
    strayFirstMs: 0,
    cometEvery: null,
    burrs: 0,
    burrsAtOnce: 0,
    crew: createCrew(),
    charge: 0,
    sparkReach: 1,
  });
  shipOn(field).waiting = false;
  return field;
}

/** Returns a scene field's ship, which it always has. */
export function shipOn(field: Field): Ship {
  if (field.ship === null) throw new Error("A scene's field has a ship.");
  return field.ship;
}

/** Returns a moment at a time that changes the ship of a scene's field. */
export function withShip(at: number, act: (ship: Ship) => void): Moment {
  return {
    at,
    act: (field) => {
      act(shipOn(field));
    },
  };
}

/** Returns the field's step at a time of a scene, in seconds from its start. */
export function stepAt(at: number): number {
  return stepsIn(at * 1000);
}

/**
 * Returns a pickup caught at a time, its effect in play until a time it
 * runs out at, in seconds, or, given none, until it is spent.
 */
export function caught(at: number, id: PickupId, runsOutAt?: number): Moment {
  return {
    at,
    act: (field) => {
      field.events.addPickup("caught", SHIP.x, SHIP.y, id);
      const inEffect = field.effects[pickup(id).effect.kind];
      inEffect.pickup = id;
      inEffect.endsAt = runsOutAt === undefined ? 0 : stepAt(runsOutAt);
    },
  };
}

/**
 * Returns the sounds of a scene as the game plays them: each frame's
 * moments acted on a field whose clock stands at the frame's time, then
 * the field and its events heard by the view's `FieldSounds`, as the scene
 * hears them, and what it plays; with the hums held beside them.
 */
export function heard(
  moments: readonly Moment[],
  hums: readonly LabCue<SoundName>[] = [],
): LabCue<SoundName>[] {
  const field = sceneField();
  const sounds = new FieldSounds();
  const cues = [...hums];
  sounds.hearField(field, 0);
  let since = field.events.latest;
  const times = [...new Set(moments.map(({ at }) => at))].sort((a, b) => a - b);
  for (const at of times) {
    field.steps = stepAt(at);
    for (const moment of moments) if (moment.at === at) moment.act(field);
    sounds.hearField(field, at * 1000);
    field.events.forEachSince(since, (event) => {
      sounds.hear(event, field.torus.width);
    });
    since = field.events.latest;
    sounds.playEach((sound, detune, x, volume) => {
      cues.push({ at, sound, detune, x, volume });
    });
  }
  return cues;
}

/** Returns where across the field a place from -1 at its left edge to 1 at its right lies, in units. */
export function unitsAcross(x: number): number {
  return ((x + 1) / 2) * TORUS.width;
}

/** Returns a rock of a kind and size at a place across the field, as its events log it. */
export function rock<Kind extends RockKindId>(
  kind: Kind,
  size: SizeOf<Kind>,
  x: number,
): LoggedRock {
  return { x: unitsAcross(x), y: SHIP.y, kind, size, slot: 0 };
}

/** Returns the pulls of fire while it is held from one time to another, in seconds, every so often, then it let go a frame after the last. */
export function burst(
  from: number,
  to: number,
  every = SHOT_EVERY_S,
): Moment[] {
  const count = Math.floor((to - from) / every) + 1;
  const pulls = Array.from({ length: count }, (_, i): Moment => ({
    at: from + i * every,
    act: (field) => {
      steerField(field, { ...STILL, fire: true });
      field.events.addFired(SHIP.x, SHIP.y, field.weapon);
    },
  }));
  const last = from + (count - 1) * every;
  return [...pulls, { at: last + FRAME_S, act: letGo }];
}

/** Lets go of fire. */
function letGo(field: Field): void {
  steerField(field, STILL);
}

/** Returns a rock's break at a time, at static's multiplier it scored at, 0 for one a comet smashed. */
export function broken<Kind extends RockKindId>(
  at: number,
  kind: Kind,
  size: SizeOf<Kind>,
  times: number,
  x: number,
): Moment {
  return {
    at,
    act: (field) => {
      field.events.addBreak(rock(kind, size, x), times, 0, 0);
    },
  };
}

/** Returns static's rise to a step at a time, logged at the ship. */
export function stepped(at: number, step: number): Moment {
  return {
    at,
    act: (field) => {
      field.events.addStep(SHIP.x, SHIP.y, step, false);
    },
  };
}

/** Returns a spark the pilot gathered at a time, at ×1, as the game logs it: its points before static's multiplier. */
export function gathered(at: number): Moment {
  return {
    at,
    act: (field) => {
      field.events.addSpark(SHIP.x, SHIP.y, PILOT, SPARK_POINTS, 1);
    },
  };
}

/** Returns static's fall to a step at a time, logged at the ship. */
export function fell(at: number, step: number): Moment {
  return {
    at,
    act: (field) => {
      field.events.addStep(SHIP.x, SHIP.y, step, true);
    },
  };
}

/**
 * When each of ten sparks is gathered, one after another, in seconds: a
 * boulder's eight and a medium rock's two, each scored at ×1, the tenth
 * bringing static to ×2.
 */
export const TEN_SPARKS = Array.from({ length: 10 }, (_, i) => 0.8 + i * 0.1);

/** When the last of the ten sparks is gathered, in seconds. */
export const LAST_SPARK = TEN_SPARKS.at(-1) ?? 0;

/** When static falls after the ten sparks, its hold run out with no other, in seconds. */
export const SPARKS_FALL = LAST_SPARK + STATIC_HOLD_MS / 1000;

/** Returns the gun's shots before the uplift while fire is held from one time to another, in seconds, at a place across the field. */
export function shots(from: number, to: number, x = 0): LabCue<BeforeName>[] {
  const count = Math.floor((to - from) / SHOT_EVERY_S) + 1;
  return Array.from({ length: count }, (_, i) => ({
    at: from + i * SHOT_EVERY_S,
    sound: "fired",
    x,
  }));
}

/**
 * Ten small rocks broken one after another, each its time, its count in
 * the chain the game counted before the uplift, static's multiplier it
 * scores at now, climbing from ×1 to ×4, and its place.
 */
export const TEN_BREAKS = Array.from({ length: 10 }, (_, i) => ({
  at: 0.1 + i * 0.12,
  chain: i + 1,
  times: Math.min(1 + Math.floor(i / 3), 4),
  x: -0.8 + i * 0.18,
}));

/**
 * Static's rises among the ten breaks, each its time, a little before the
 * first break scored at a multiplier above the last, and the step it rose
 * to, ×2's first.
 */
export const TEN_RISES = TEN_BREAKS.filter(
  ({ times }, i) => times > (TEN_BREAKS[i - 1]?.times ?? times),
).map(({ at, times }) => ({ at: at - 0.06, step: times - 1 }));

/** A large rock's pieces, each its size, its time, its count in the chain the game counted before the uplift and its place. */
export const RUBBLE: readonly {
  size: SizeOf<"stone">;
  at: number;
  chain: number;
  x: number;
}[] = [
  { size: "large", at: 0.3, chain: 1, x: -0.1 },
  { size: "medium", at: 0.6, chain: 2, x: -0.4 },
  { size: "medium", at: 0.74, chain: 3, x: 0.2 },
  { size: "small", at: 0.98, chain: 4, x: -0.6 },
  { size: "small", at: 1.1, chain: 5, x: -0.3 },
  { size: "small", at: 1.24, chain: 6, x: 0.3 },
  { size: "small", at: 1.36, chain: 7, x: 0.6 },
];
