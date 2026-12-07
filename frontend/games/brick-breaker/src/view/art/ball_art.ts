import { recordOf } from "@fz/core/records";
import {
  eyesCommands,
  fuzzballCommands,
  fuzzballWearing,
  wornSparks,
} from "@fz/phaser/fuzzball";
import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  centered,
  lineWidth,
  widthOf,
} from "@fz/phaser/shapes";
import { BALL_KIND_IDS, type BallKindId } from "../../rules/catalog/balls";
import { OWN_INK } from "../../rules/paddle/balls";
import { BALL_RADIUS, FRIEND_INKS } from "../../rules/tuning";
import type { BricksPalette } from "../colors/palette";
import { FUR, REACH, STREAK_FUR, streakStep } from "./fuzzball_art";

// Made once, so finding a frame's name makes nothing.
const BALL_FRAMES: Readonly<Record<BallKindId, string>> = recordOf(
  BALL_KIND_IDS,
  (kind) => `ball-${kind}`,
);
const STREAK_BALL_FRAMES: readonly string[] = STREAK_FUR.map((_, step) =>
  step === 0 ? BALL_FRAMES.normal : `ball-normal-x${String(step + 1)}`,
);

/** A ball's eyes frame, about its body's middle, which the scene turns the way it goes. */
export const BALL_EYES_FRAME = "ball-eyes";

/** Each ball kind's faced frame name, with eyes drawn on, for How to play. */
export const FACED_BALL_FRAMES: Readonly<Record<BallKindId, string>> = recordOf(
  BALL_KIND_IDS,
  (kind) => `ball-${kind}-faced`,
);

const FRIEND_BALL_FRAMES: readonly (readonly string[])[] = Array.from(
  { length: FRIEND_INKS },
  (_, ink) =>
    STREAK_FUR.map(
      (_, step) =>
        `ball-friend-${String(ink)}${step === 0 ? "" : `-x${String(step + 1)}`}`,
    ),
);

/**
 * Returns the name of a ball's frame as it flies at a streak, by the balls'
 * kind and its ink: its body and fur, without its eyes, a normal ball's fur
 * lifted by the streak's multiplier, and in a friend's ink where it is one.
 */
export function ballFrame(
  kind: BallKindId,
  streak: number,
  ink = OWN_INK,
): string {
  if (kind !== "normal") return BALL_FRAMES[kind];
  return normalFramesOf(ink)[streakStep(streak)] ?? BALL_FRAMES.normal;
}

/**
 * Returns the color a ball is drawn in, by the balls' kind and its ink,
 * which its tail and its streak's ring take: a friend's ink for a normal
 * ball that is one, and its kind's otherwise, as a fire or blast ball's
 * look is its kind's, whoever it is.
 */
export function ballColor(
  kind: BallKindId,
  ink: number,
  palette: BricksPalette,
): number {
  if (kind !== "normal") return palette.balls[kind];
  return palette.friendInks[ink] ?? palette.balls.normal;
}

/**
 * Returns the names of a normal ball's frames in its ink, at each step of
 * the streak: a friend's, or the player's own for {@link OWN_INK}, which
 * names no friend.
 */
function normalFramesOf(ink: number): readonly string[] {
  return FRIEND_BALL_FRAMES[ink] ?? STREAK_BALL_FRAMES;
}

/**
 * Returns how many device pixels a unit of the fuzzball's grid is drawn at,
 * so a normal ball's fur, outlined, reaches the ball's edge.
 */
export function ballGrid(scale: ArtScale): number {
  return Math.max(0, BALL_RADIUS * scale.unit - lineWidth(scale)) / REACH;
}

/**
 * Returns a kind of ball's frames: the fuzzball in its kind's fur and color,
 * outlined in the palette's outline, as it flies, a normal ball's at each
 * step of the streak, and with its eyes.
 */
function ballArt(
  kind: BallKindId,
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  const by = ballGrid(scale);
  const outline = { color: palette.outline, width: lineWidth(scale) };
  const body = fuzzballCommands(by, {
    color: palette.balls[kind],
    outline,
    fur: FUR[kind],
  });
  const flying =
    kind === "normal"
      ? normalBallArt(STREAK_BALL_FRAMES, palette.balls[kind], palette, scale)
      : [centered(BALL_FRAMES[kind], body)];
  return [...flying, facedArt(FACED_BALL_FRAMES[kind], body, by, palette)];
}

/** Returns the friends' frames, a normal ball's in each friend's ink. */
function friendBallArt(
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return FRIEND_BALL_FRAMES.flatMap((names, ink) =>
    normalBallArt(names, ballColor("normal", ink, palette), palette, scale),
  );
}

/**
 * Returns a normal ball's frames in a color, by their names: the fuzzball,
 * outlined in the palette's outline, as it flies at each step of the
 * streak, as one with its sparks where it has them.
 */
function normalBallArt(
  names: readonly string[],
  color: number,
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  const by = ballGrid(scale);
  const outline = { color: palette.outline, width: lineWidth(scale) };
  const sparks = wornSparks(
    by,
    {
      color: palette.streakSparks,
      // A unit of the fuzzball's grid, as the kit's, a CSS pixel at least.
      width: widthOf(by / scale.unit, scale),
    },
    outline,
  );
  return STREAK_FUR.map((look, step) =>
    centered(
      names[step] ?? BALL_FRAMES.normal,
      fuzzballWearing(
        by,
        { color, outline, fur: look.fur },
        look.sparks ? sparks : {},
      ),
    ),
  );
}

/** Returns a ball's frame with its eyes, in the marks' color, over its body, `by` device pixels to a unit of the fuzzball's grid. */
function facedArt(
  name: string,
  body: readonly DrawCommand[],
  by: number,
  palette: BricksPalette,
): ArtFrame {
  return centered(name, [
    ...body,
    ...eyesCommands(by, { color: palette.mark }),
  ]);
}

/** Returns the frames of every ball kind, faced and flying, every friend ball, and the balls' eyes. */
export function ballFrames(
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...BALL_KIND_IDS.flatMap((kind) => ballArt(kind, palette, scale)),
    ...friendBallArt(palette, scale),
    centered(
      BALL_EYES_FRAME,
      eyesCommands(ballGrid(scale), { color: palette.mark }),
    ),
  ];
}
