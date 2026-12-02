// Where a thing is worn on the fuzzball, and where its eyes look to follow
// a place, as the sketch's wear() and gazeAt() find them, each in the
// fuzzball's units.

import type { ClingSpot, Worn } from "../../../rules/look/look";
import { THING_ART } from "../../art/things";
import type { FeelTuning } from "../feel";
import type { At } from "../moment";

/** The angles fluff flies between to fly every way, in degrees clockwise from straight up. */
export const EVERY_WAY = [0, 360] as const;

/** The radius of the fuzzball's body, in its units, as the design's doll's RADIUS. */
export const BODY_RADIUS = 100;

/** Returns an angle in degrees, clockwise from straight up, in radians. */
export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Returns where a clinger sticks in the fur: its distance out along its angle, in degrees clockwise from straight up. */
export function clungAt({ at, out }: ClingSpot): At {
  const angle = radians(at);
  const reach = out * BODY_RADIUS;
  return [reach * Math.sin(angle), -reach * Math.cos(angle)];
}

/** Returns where a thing is worn: the middle of its drawing's view, which it is shifted about as it lands or lifts. */
export function wornAt(thing: Worn): At {
  const [x, y] = THING_ART[thing.id].view;
  return [x, y];
}

/**
 * Returns where the eyes look to follow a place, across and down from
 * ahead: toward it from a little below the fuzzball's middle, nearer
 * places a little less, as far as the feel's most.
 */
export function gazeAt([x, y]: At, feel: FeelTuning): At {
  const down = y + feel.eyesBelow;
  const far = Math.hypot(x, down) || 1;
  const reach = Math.min(feel.gazeMost, far / feel.gazeNear);
  return [(x / far) * reach, (down / far) * reach];
}
