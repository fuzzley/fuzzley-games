// The fuzzballs' bodies, each the house's kind it is drawn as, in its fur's
// ink, at each height its fur stands to: about the middle of its body's
// disc, wherever the house seats that in its square, so the eyes sit alike
// on every kind.

import { createRandom } from "@fz/core/random";
import {
  type FuzzballKind,
  KIND_SQUARE,
  type KindArt,
  kindArts,
  kindBody,
  onSquare,
} from "@fz/phaser/fuzzball";
import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type Point,
  centered,
} from "@fz/phaser/shapes";
import type { ArtPalette } from "../colors/art_palette";
import { FILL } from "./fill";
import { BODIES } from "./frame_names";
import { FUZZBALLS, type Fuzzball, HOUSE_KINDS } from "./fuzzballs";

/** The house's art of each of its kinds, drawn the same every time. */
const KIND_ART: Readonly<Record<FuzzballKind, KindArt>> =
  kindArts(createRandom);

/** Returns where the house seats a fuzzball's body's middle from the middle of its square, in widths, so the whole of it, fur and all, looks centered there. */
export function seatOf(fuzzball: Fuzzball): Point {
  const { x, y } = KIND_ART[HOUSE_KINDS[fuzzball]].seat;
  return { x: (x * FILL) / KIND_SQUARE, y: (y * FILL) / KIND_SQUARE };
}

/** Returns a fuzzball's body with its fur at a lift, in device pixels at a scale whose unit is a width, about its body's middle. */
export function bodyDrawing(
  fuzzball: Fuzzball,
  lift: number,
  { fur }: ArtPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const art = KIND_ART[HOUSE_KINDS[fuzzball]];
  return onSquare(kindBody(art, fur[fuzzball], lift), scale, FILL);
}

/** Returns every frame of each fuzzball's body, in a palette at a scale. */
export function bodyFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return FUZZBALLS.flatMap((fuzzball) =>
    BODIES[fuzzball].map(({ frame, lift }) =>
      centered(frame, bodyDrawing(fuzzball, lift, palette, scale)),
    ),
  );
}
