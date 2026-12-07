// The fuzzballs' art: `@fz/phaser`'s fuzzball, its fur combed by its
// charge (`combedStrands()`), framed through `@fz/brick-wall/view/fuzzball_art`.
// The player's at each charge, sparking at a full one; the hot shot under a
// crown of flame, each outlined as one with what it wears; a friend in each
// ink; and the eyes they all wear, a frame of their own that the scene moves
// the way a fuzzball looks. A triple shot's mates are the player's fuzzball
// again, in its ink and at its charge, so the triple shot is three of the
// player's frames and has none of its own.

import {
  fuzzballBodyFrame,
  fuzzballEyesFrame,
  hotShotFrame,
} from "@fz/brick-wall/view/fuzzball_art";
import { itemAt } from "@fz/core/records";
import { type Strand, combedStrands } from "@fz/phaser/fuzzball";
import type { ArtFrame, ArtScale } from "@fz/phaser/shapes";
import type { Charge } from "../../rules/shot";
import { MOST_CHARGE } from "../../rules/tuning";
import type { WallPalette } from "../colors/palette";
import { CHARGES, FRAMES, INKS } from "./frames";

/** The fur at each charge, made once, combed a fifth of the way for each: the fuzzball's own at 0, standing on end at 5. */
const FUR: readonly (readonly Strand[])[] = CHARGES.map((charge) =>
  combedStrands(charge / MOST_CHARGE),
);

/**
 * Returns the fuzzball's fur at a charge: the fuzzball's own at 0, combed
 * straighter and longer with each charge, and on end at 5.
 *
 * @throws {RangeError} for a charge past the most.
 */
export function furOf(charge: Charge): readonly Strand[] {
  return itemAt(FUR, charge);
}

/**
 * Returns the fuzzballs' frames in a palette at a scale, each about its
 * body's middle: the player's at each charge, the hot shot, a friend in
 * each ink, and the eyes. Every fuzzball is outlined in the mark, as one
 * with its sparks or flames.
 */
export function fuzzballFrames(
  palette: WallPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...CHARGES.map((charge) =>
      fuzzballBodyFrame(FRAMES.fuzzball(charge), palette, scale, {
        fur: furOf(charge),
        sparking: charge === MOST_CHARGE,
      }),
    ),
    hotShotFrame(FRAMES.hotShot, palette, scale, furOf(MOST_CHARGE)),
    ...INKS.map((ink) =>
      fuzzballBodyFrame(FRAMES.friend(ink), palette, scale, {
        color: itemAt(palette.friends, ink),
        fur: furOf(0),
      }),
    ),
    fuzzballEyesFrame(FRAMES.eyes, palette, scale),
  ];
}
