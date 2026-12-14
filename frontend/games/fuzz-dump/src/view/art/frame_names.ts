// The names of the atlas's frames, the one list the art draws, the scene
// bakes and the view's frame names: each kind's body as its fur stands, the
// eyes apart from it, a frame for each look of them, the tray's parts,
// static's bolts and sparks, and each kind's tufts of fluff.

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

/** Every shape a bolt of static along a row is drawn in, which the scene flickers between. */
export const BOLT_SHAPES = [0, 1, 2, 3] as const satisfies readonly number[];

/** A shape of a bolt. */
export type BoltShape = (typeof BOLT_SHAPES)[number];

/** Every spark of static: the one at a bolt's head, and those over the rails' tops when they are full. */
export const SPARKS = ["head", "rail"] as const satisfies readonly string[];

/** A spark of static. */
export type Spark = (typeof SPARKS)[number];

/** Every layer a spark is drawn in, each a frame: its halo, which the scene shows at part strength, and its core over it. */
export const SPARK_LAYERS = [
  "halo",
  "core",
] as const satisfies readonly string[];

/** A layer of a spark. */
export type SparkLayer = (typeof SPARK_LAYERS)[number];

/** Names a frame of the game's atlas: a kind's body in a coat, the eyes in a look, a part of the tray, static's bolt in a shape or spark in a layer, or a kind's tuft. */
export type FrameName =
  | `kind-${KindId}-${Lift}`
  | `eyes-${Eyes}`
  | TrayPart
  | `bolt-${BoltShape}`
  | `spark-${Spark}-${SparkLayer}`
  | `tuft-${KindId}`;

/** Returns the name of a kind's body's frame, its fur standing as a lift has it. */
export function kindFrame(kind: KindId, lift: Lift): FrameName {
  return `kind-${kind}-${lift}`;
}

/** Returns the name of the frame of the eyes in a look: a face's, or worry's. */
export function eyesFrame(eyes: Eyes): FrameName {
  return `eyes-${eyes}`;
}

/** Returns the name of the frame of a bolt in a shape. */
export function boltFrame(shape: BoltShape): FrameName {
  return `bolt-${shape}`;
}

/** Returns the name of the frame of a spark's layer. */
export function sparkFrame(spark: Spark, layer: SparkLayer): FrameName {
  return `spark-${spark}-${layer}`;
}

/** Returns the name of the frame of a kind's tuft of fluff. */
export function tuftFrame(kind: KindId): FrameName {
  return `tuft-${kind}`;
}

/** Every frame the atlas holds, each family's in the order of its names' lists. */
export const FRAME_NAMES: readonly FrameName[] = [
  ...KIND_IDS.flatMap((kind) => LIFTS.map((lift) => kindFrame(kind, lift))),
  ...EYES.map(eyesFrame),
  ...TRAY_PARTS,
  ...BOLT_SHAPES.map(boltFrame),
  ...SPARKS.flatMap((spark) =>
    SPARK_LAYERS.map((layer) => sparkFrame(spark, layer)),
  ),
  ...KIND_IDS.map(tuftFrame),
];
