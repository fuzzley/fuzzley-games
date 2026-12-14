// The names of the atlas's frames, the one list the art draws, the scene
// bakes and the view's frame names: each kind's body as its fur stands, the
// eyes apart from it, a frame for each look of them, and the tray's parts.

import { FUZZBALL_FACES, type FuzzballFace } from "@fz/style/fuzzball";
import { KIND_IDS, type KindId } from "../../rules/clumps/shapes";

/** Every way a body's fur stands: at rest, or on end, as a fuzzball's lift reaches it. */
export const LIFTS = ["rest", "on-end"] as const satisfies readonly string[];

/** How a body's fur stands. */
export type Lift = (typeof LIFTS)[number];

/**
 * Every look of the eyes the atlas holds: the house's eyes at each of its
 * faces, and worry, the game's own, which joins no list of the house's.
 */
export const EYES = [...FUZZBALL_FACES, "worry"] as const satisfies readonly (
  FuzzballFace | "worry"
)[];

/** A look of the eyes, such as "eep" or "worry". */
export type Eyes = (typeof EYES)[number];

/**
 * Every part of the tray the atlas holds: its lanes, lit and not, its
 * rails, the static that climbs them and its round top, the knobs on the
 * rails' tops, empty and full, its floor and its rim.
 */
export const TRAY_PARTS = [
  "lane",
  "lane-lit",
  "rail",
  "rail-fill",
  "rail-fill-end",
  "rail-knob",
  "rail-knob-full",
  "floor",
  "rim",
] as const satisfies readonly string[];

/** A part of the tray, such as "rim". */
export type TrayPart = (typeof TRAY_PARTS)[number];

/** Names a frame of the game's atlas: a kind's body in a coat, the eyes in a look, or a part of the tray. */
export type FrameName = `kind-${KindId}-${Lift}` | `eyes-${Eyes}` | TrayPart;

/** Returns the name of a kind's body's frame, its fur standing as a lift has it. */
export function kindFrame(kind: KindId, lift: Lift): FrameName {
  return `kind-${kind}-${lift}`;
}

/** Returns the name of the frame of the eyes in a look: a face's, or worry's. */
export function eyesFrame(eyes: Eyes): FrameName {
  return `eyes-${eyes}`;
}

/** Every frame the atlas holds, each family's in the order of its names' lists. */
export const FRAME_NAMES: readonly FrameName[] = [
  ...KIND_IDS.flatMap((kind) => LIFTS.map((lift) => kindFrame(kind, lift))),
  ...EYES.map(eyesFrame),
  ...TRAY_PARTS,
];
