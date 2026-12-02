// The stage's layers, one container each, made back to front in the view's
// STAGE_LAYERS order, so a layer's place in it is its depth; and the frame
// each lays its parts out in, as the design's stageSvg() and dollSvg() nest
// them: the stage's, about its middle; the fuzzball's, about its middle
// where it stands or sits; or its body's, leaning, squashed and lifted
// about its foot.

import { recordOf } from "@fz/core/records";
import type { GameObjects, Scene } from "phaser";
import type { PartPose } from "../view/stage/poses";
import { STAGE_LAYERS, type StageLayer } from "../view/stage/stage_layers";

/** Every frame a layer lays its parts out in: the stage's, the fuzzball's and its body's. */
export const LAYER_FRAME_IDS = [
  "stage",
  "doll",
  "body",
] as const satisfies readonly string[];

/** A frame a layer lays its parts out in, such as "doll". */
export type LayerFrame = (typeof LAYER_FRAME_IDS)[number];

/**
 * The frame each layer lays its parts out in: the backdrop or the room,
 * what flies from a room's thing and a picture's flash in the stage's;
 * the shadow, the seat, the fluff and the like and a thing in the air in
 * the fuzzball's, which the body's moves leave where they are; and the
 * body, its fur and everything it wears but its seat in the body's. The
 * soak's layer stays empty in the scene, which soaks the new look up the
 * fur's own texture, the only part of it that differs.
 */
export const LAYER_FRAMES = {
  behind: "stage",
  roomEffects: "stage",
  shadow: "doll",
  seatBehind: "doll",
  neckBehind: "body",
  fur: "body",
  neck: "body",
  eyes: "body",
  face: "body",
  glasses: "body",
  hat: "body",
  clingers: "body",
  sparks: "body",
  seat: "doll",
  soak: "body",
  effects: "doll",
  flash: "stage",
  flying: "doll",
} as const satisfies Readonly<Record<StageLayer, LayerFrame>>;

/** The stage's layers, by name, each a container of its parts. */
export type StageLayers = Readonly<Record<StageLayer, GameObjects.Container>>;

/** Returns the stage's layers, each a container made in the scene back to front. */
export function makeLayers(scene: Scene): StageLayers {
  return recordOf(STAGE_LAYERS, () => scene.add.container());
}

/** Lays each layer out in its frame, by where each frame lies on the canvas. */
export function layOut(
  layers: StageLayers,
  frames: Readonly<Record<LayerFrame, Readonly<PartPose>>>,
): void {
  for (const layer of STAGE_LAYERS) {
    const { x, y, turn, scaleX, scaleY, alpha } = frames[LAYER_FRAMES[layer]];
    layers[layer]
      .setPosition(x, y)
      .setAngle(turn)
      .setScale(scaleX, scaleY)
      .setAlpha(alpha);
  }
}
