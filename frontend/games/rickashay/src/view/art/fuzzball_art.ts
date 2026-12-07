// The fuzzball's art: `@fz/brick-wall/view/fuzzball_art`'s shared frames and
// eye placement, with fur lifted by the flight's rally. Waiting, and to a
// rally of 9, its fur is as it grew; from 10 it is combed half way to
// standing on end (`combedStrands()`); from 25 it stands on end; and from 45
// sparks stand about it too. The hot shot is red-hot under a crown of flame.
// Its eyes are a frame of their own, cut out in the mark, shifted the way it
// flies (`eyesAt()`), and half shut once it heads home (`eyesFrameOf()`).

import type { Place } from "@fz/brick-wall/view/field_metrics";
import {
  fuzzballBodyFrame,
  fuzzballEyesAt,
  fuzzballEyesFrame,
  hotShotFrame,
} from "@fz/brick-wall/view/fuzzball_art";
import {
  FUZZBALL_STRANDS,
  type Strand,
  combedStrands,
} from "@fz/phaser/fuzzball";
import type { ArtFrame, ArtScale } from "@fz/phaser/shapes";
import type { WallPalette } from "../colors/palette";
import type { BallView } from "../run_state";
import { FRAMES, FURS, type FrameName, type Fur } from "./frames";

/** The fur standing on end, made once: the last two lifts' and the hot shot's. */
const ON_END = combedStrands(1);

/**
 * The fur at each lift, made once: as it grew, combed half way to standing
 * on end, and on end, at the last lift with sparks about it.
 */
const FUR = {
  0: FUZZBALL_STRANDS,
  1: combedStrands(0.5),
  2: ON_END,
  3: ON_END,
} as const satisfies Readonly<Record<Fur, readonly Strand[]>>;

/** The lift at which sparks stand about the fur. */
const SPARKING: Fur = 3;

/** The name of the fuzzball's frame at each lift of its fur, made once, so finding one makes nothing. */
const FUZZBALL_NAMES = {
  0: FRAMES.fuzzball(0),
  1: FRAMES.fuzzball(1),
  2: FRAMES.fuzzball(2),
  3: FRAMES.fuzzball(3),
} as const satisfies Readonly<Record<Fur, FrameName>>;

/** Returns the frame a fuzzball's body is drawn in: red-hot under its crown of flame for a hot shot, else at its fur's lift. */
export function bodyFrameOf({
  hot,
  fur,
}: Pick<BallView, "hot" | "fur">): FrameName {
  return hot ? FRAMES.hotShot : FUZZBALL_NAMES[fur];
}

/**
 * Returns the frame a fuzzball's eyes are drawn in: half shut once it has
 * yawned, bored, or a guard has brought it home, as it drops to the floor,
 * else open.
 */
export function eyesFrameOf({ home }: Pick<BallView, "home">): FrameName {
  return home ? FRAMES.yawn : FRAMES.eyes;
}

/** Scratch motion record reused by `eyesAt()` so per-frame drawing allocates nothing. */
const eyeMotion = { x: 0, y: 0, dx: 0, dy: 0, down: false };

/**
 * Writes where a fuzzball's eyes are drawn, in field units, into a place
 * and returns it: shifted down as it drops home, up while waiting, and
 * otherwise along its flight heading.
 */
export function eyesAt(
  { x, y, dx, dy, home }: Pick<BallView, "x" | "y" | "dx" | "dy" | "home">,
  into: Place,
): Place {
  eyeMotion.x = x;
  eyeMotion.y = y;
  eyeMotion.dx = dx;
  eyeMotion.dy = dy;
  eyeMotion.down = home;
  return fuzzballEyesAt(eyeMotion, into);
}

/**
 * Returns the fuzzball's frames in a palette at a scale, each about its
 * body's middle: one at each lift of its fur, the hot shot, and its eyes,
 * open and half shut as it yawns.
 */
export function fuzzballFrames(
  palette: WallPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...FURS.map((fur) =>
      fuzzballBodyFrame(FUZZBALL_NAMES[fur], palette, scale, {
        fur: FUR[fur],
        sparking: fur === SPARKING,
      }),
    ),
    hotShotFrame(FRAMES.hotShot, palette, scale, ON_END),
    fuzzballEyesFrame(FRAMES.eyes, palette, scale),
    fuzzballEyesFrame(FRAMES.yawn, palette, scale, {
      pose: { face: "sleepy" },
    }),
  ];
}
