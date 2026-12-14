import type { FuzzballFace } from "@fz/style/fuzzball";
import type { KindId } from "../../rules/clumps/shapes";

/** Every way a body's fur stands: at rest, or on end, as a fuzzball's lift reaches it. */
export const LIFTS = ["rest", "on-end"] as const satisfies readonly string[];

/** How a body's fur stands. */
export type Lift = (typeof LIFTS)[number];

/** Names a frame of the game's atlas: a kind's body in a coat, or the eyes at a face. */
export type FrameName = `kind-${KindId}-${Lift}` | `eyes-${FuzzballFace}`;

/** Returns the name of a kind's body's frame, its fur standing as a lift has it. */
export function kindFrame(kind: KindId, lift: Lift): FrameName {
  return `kind-${kind}-${lift}`;
}

/** Returns the name of the frame of the eyes at a face. */
export function eyesFrame(face: FuzzballFace): FrameName {
  return `eyes-${face}`;
}
