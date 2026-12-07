import { recordOf } from "@fz/core/records";
import type { ArtFrame, ArtScale } from "@fz/phaser/shapes";
import type { BallKindId } from "../../rules/catalog/balls";
import { BRICK_KIND_IDS, type BrickKindId } from "../../rules/catalog/bricks";
import type { CapsuleId } from "../../rules/catalog/capsules";
import type { BricksPalette } from "../colors/palette";
import { FACED_BALL_FRAMES, ballFrames } from "./ball_art";
import { BRICK_ART, type BrickLook, brickFrame } from "./brick_art";
import { CAPSULE_FRAMES, capsuleFrames } from "./capsule_art";
import { effectFrames } from "./effect_frames";
import { guideFrames } from "./guide_art";
import { paddleFrames } from "./paddle_art";
import { streakArt } from "./streak_art";

/**
 * Returns every frame the atlas holds, drawn in a palette at a scale: each
 * brick kind in each tint and state, each ball kind as it flies and with
 * its eyes, a normal ball as it flies in each friend's ink too, each
 * capsule and its tag, the balls' eyes, the paddle's ends, cannons and
 * hooks, the bolt, the flourishes and the serve's guide.
 */
export function atlasFrames(
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...BRICK_KIND_IDS.flatMap((kind) => BRICK_ART[kind].frames(palette, scale)),
    ...ballFrames(palette, scale),
    ...capsuleFrames(palette, scale),
    ...paddleFrames(palette, scale),
    ...effectFrames(palette, scale),
    ...streakArt(scale),
    ...guideFrames(palette, scale),
  ];
}

/** Names a picture of each brick kind, ball kind and capsule, for How to play. */
export interface Pictures {
  readonly bricks: Readonly<Record<BrickKindId, string>>;
  readonly balls: Readonly<Record<BallKindId, string>>;
  readonly capsules: Readonly<Record<CapsuleId, string>>;
}

/**
 * Returns a brick as How to play pictures one of its kind: whole at a hit,
 * shown, in the first tint, of the first pair and heading nowhere, but for
 * what its look changes.
 */
function pictured(
  kind: BrickKindId,
  look: Partial<Omit<BrickLook, "kind">> = {},
): BrickLook {
  return {
    kind,
    tint: 0,
    whole: 1,
    hits: 1,
    shown: true,
    pair: 0,
    heading: 0,
    ...look,
  };
}

/** How How to play pictures each kind of brick: a tough one with a hit taken, a ghost still hidden, and a slider heading right. */
const PICTURED_BRICKS: Readonly<Record<BrickKindId, BrickLook>> = {
  plain: pictured("plain"),
  tough: pictured("tough", { tint: 5, whole: 3, hits: 2 }),
  steel: pictured("steel", { whole: 0, hits: 0 }),
  blast: pictured("blast"),
  gift: pictured("gift"),
  ghost: pictured("ghost", { tint: 6, whole: 2, hits: 2, shown: false }),
  regrow: pictured("regrow", { tint: 3 }),
  cage: pictured("cage", { whole: 2, hits: 2 }),
  plated: pictured("plated", { whole: 2, hits: 2 }),
  key: pictured("key"),
  gate: pictured("gate", { whole: 0, hits: 0 }),
  bumper: pictured("bumper", { whole: 0, hits: 0 }),
  portal: pictured("portal", { whole: 0, hits: 0 }),
  slider: pictured("slider", { heading: 1 }),
};

/** The frames How to play's pictures are taken from. */
export const PICTURE_FRAMES: Pictures = {
  bricks: recordOf(BRICK_KIND_IDS, (kind) => brickFrame(PICTURED_BRICKS[kind])),
  balls: FACED_BALL_FRAMES,
  capsules: CAPSULE_FRAMES,
};
