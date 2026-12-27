import { recordOf } from "@fz/core/records";
import type { Pictured } from "@fz/phaser/shapes";
import { SLEEPER_KINDS, type SleeperKind } from "../../rules/flocks/kinds";

/** Returns the name of a picture's frame in the atlas. */
function pictureOf<What extends SleeperKind | "you">(
  what: What,
): `picture-${What}` {
  return `picture-${what}`;
}

/**
 * The frame each picture is that the shell shows beside the canvas, as
 * {@link Pictures} holds them: each kind of sleeper asleep, and you awake,
 * each drawn whole, its eyes on its body, into the atlas beside the frames
 * the scene draws with.
 */
export const PICTURE_FRAMES = {
  sleepers: recordOf(SLEEPER_KINDS, pictureOf),
  you: pictureOf("you"),
} as const;

/** Holds a picture of each frame {@link PICTURE_FRAMES} names, as a `data:` URL, in the same records. */
export type Pictures = Pictured<typeof PICTURE_FRAMES>;
