// A thing flying in from the tile it was tapped on, as the sketch's wear()
// and cling() fly theirs: from the press, on an arc to where it lands,
// growing and turning to how it is drawn there, the eyes wide and following
// it.

import { lerp } from "@fz/core/math";
import type { Worn } from "../../../rules/look/look";
import { type MomentDraft, TrackDraft } from "../build";
import { eased } from "../easing";
import type { FeelTuning } from "../feel";
import type { At } from "../moment";
import { gazeAt } from "./places";

/** Describes how a thing flies in: for how long, how high its arc rises, and the scale and turn it leaves its tile at, each from how it is drawn where it lands. */
export interface Flight {
  readonly ms: number;
  readonly arc: number;
  readonly scale: number;
  readonly turn: number;
}

/**
 * Writes a thing flying in from its tile to a place from the press, the eyes
 * on the tile as it is pressed and following it as it flies, wide, and
 * returns how far along its way it has flown at a time, eased.
 */
export function flyIn(
  draft: MomentDraft,
  thing: Worn,
  tile: At,
  to: At,
  flight: Flight,
  feel: FeelTuning,
): (ms: number) => number {
  const fromMs = feel.pressMs;
  const untilMs = fromMs + flight.ms;
  const along = (ms: number): number =>
    eased("inOut", (ms - fromMs) / flight.ms);
  const placeAt = (ms: number): At => {
    const f = along(ms);
    return [
      lerp(tile[0], to[0], f),
      lerp(tile[1], to[1], f) - flight.arc * eased("bump", f),
    ];
  };
  const track = new TrackDraft();
  track
    .of("x")
    .jump(fromMs, tile[0] - to[0])
    .move(fromMs, flight.ms, 0, "inOut");
  track.of("y").trace(fromMs, untilMs, (ms) => placeAt(ms)[1] - to[1]);
  track
    .of("scale")
    .jump(fromMs, flight.scale)
    .move(fromMs, flight.ms, 1, "inOut");
  track
    .of("turn")
    .jump(fromMs, flight.turn)
    .move(fromMs, flight.ms, 0, "inOut");
  draft.fly(thing, fromMs, untilMs, track.track());
  const [gazeX, gazeY] = gazeAt(tile, feel);
  draft.gaze(0, 0, gazeX, gazeY, "linear");
  draft.gazeX.trace(fromMs, untilMs, (ms) => gazeAt(placeAt(ms), feel)[0]);
  draft.gazeY.trace(fromMs, untilMs, (ms) => gazeAt(placeAt(ms), feel)[1]);
  draft.face(fromMs, "wide");
  return along;
}
