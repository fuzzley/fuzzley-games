import type { FuzzballFace } from "@fz/style/fuzzball";
import type { KindId } from "../../rules/clumps/shapes";

/** Names a frame of the game's atlas: a kind's body, or the eyes at a face. */
export type FrameName = `kind-${KindId}` | `eyes-${FuzzballFace}`;

/** Returns the name of a kind's body's frame. */
export function kindFrame(kind: KindId): FrameName {
  return `kind-${kind}`;
}

/** Returns the name of the frame of the eyes at a face. */
export function eyesFrame(face: FuzzballFace): FrameName {
  return `eyes-${face}`;
}
