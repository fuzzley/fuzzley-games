// The names of the atlas's frames, the one list the art draws, the scene
// bakes and the view's frame names: each kind's body as its fur stands, and
// the eyes apart from it, a frame a face.

import { FUZZBALL_FACES, type FuzzballFace } from "@fz/style/fuzzball";
import { KIND_IDS, type KindId } from "../../rules/clumps/shapes";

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

/** Every frame the atlas holds, each family's in the order of its names' lists. */
export const FRAME_NAMES: readonly FrameName[] = [
  ...KIND_IDS.flatMap((kind) => LIFTS.map((lift) => kindFrame(kind, lift))),
  ...FUZZBALL_FACES.map(eyesFrame),
];
