// The fuzzballs' bodies, each its kind's silhouette in its ink, as the
// house draws the kind: its fur behind a disc 58% of the kinds' square
// across, seated so the whole of it looks centered, with its fur at rest
// and on end. Each frame is drawn about its square's middle, so the scene
// sets a body's frame at its square's middle and squashes and turns it
// about there. A fuzzball falls and rests in the same frames and inks; its
// fur stands on end only as its lift has it.

import { createRandom } from "@fz/core/random";
import {
  type FuzzballKind,
  KIND_BODY,
  type KindArt,
  kindArts,
} from "@fz/phaser/fuzzball";
import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  type Point,
  centered,
  circle,
  shifted,
} from "@fz/phaser/shapes";
import { KIND_IDS, type KindId } from "../../rules/clumps/shapes";
import type { ArtPalette } from "../colors/art_palette";
import { LIFTS, type Lift, kindFrame } from "./frame_names";
import { fuzzballPixels } from "./fuzzball_square";
import { HOUSE_KINDS } from "./house_kinds";

/** The house's art of each of its kinds, drawn the same every time. */
const KIND_ART: Readonly<Record<FuzzballKind, KindArt>> =
  kindArts(createRandom);

/** How far a body's fur stands at each lift, from 0 at rest to 1 on end. */
const LIFTED = { rest: 0, "on-end": 1 } as const satisfies Readonly<
  Record<Lift, number>
>;

/** Returns where a kind's body's middle sits from its square's middle, on the kinds' square, so the whole of it looks centered. */
export function seatOf(kind: KindId): Point {
  return KIND_ART[HOUSE_KINDS[kind]].seat;
}

/** Returns a kind's body in an ink, its fur at a lift, on the kinds' square about its square's middle: its fur, then its body over it. */
function bodyOf(kind: KindId, lift: Lift, ink: number): readonly DrawCommand[] {
  const art = KIND_ART[HOUSE_KINDS[kind]];
  return [
    ...art.fur(ink, LIFTED[lift]),
    circle(ORIGIN, KIND_BODY, { color: ink }),
  ].map((command) => shifted(command, art.seat));
}

/** Returns a kind's body in its ink in a palette, its fur at a lift, in device pixels at a scale, about its square's middle. */
export function bodyDrawing(
  kind: KindId,
  lift: Lift,
  palette: ArtPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  return fuzzballPixels(bodyOf(kind, lift, palette.kinds[kind]), scale);
}

/** Returns each kind's body at each lift, in its ink in a palette, at a scale. */
export function bodyFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return KIND_IDS.flatMap((kind) =>
    LIFTS.map((lift) =>
      centered(kindFrame(kind, lift), bodyDrawing(kind, lift, palette, scale)),
    ),
  );
}
