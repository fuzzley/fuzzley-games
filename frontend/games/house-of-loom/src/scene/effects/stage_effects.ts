// The effects a moment spawns, as the sketch's fluff(), ring() and
// crackle() draw them, from the records V1's sampling writes into its
// pools: each tuft of fluff and each stroke of a crackle's sparks an image
// of one capsule, the rings drawn on a Graphics only while any shows, and a
// picture's flash the whole stage whitened, as the sketch lays a white box
// over it, its corners rounded by the stage's clip.

import { itemAt } from "@fz/core/records";
import type { GameObjects, Scene } from "phaser";
import { radians } from "../../view/art/kit";
import { ROOM_SIDE } from "../../view/art/room/plan";
import { type EffectsFrame, POOLS } from "../../view/moment/effects";
import { EFFECT_INKS, FLASH } from "../../view/stage/stage_parts";
import type { StageLayers } from "../layers";
import type { PartsShown } from "../parts";
import type { PartTextures } from "../textures/textures";
import { Capsules } from "./capsules";

/** Phaser's own white texture, which every scene shares and none destroys. */
const WHITE_TEXTURE = "__WHITE";

/** Draws the effects of the frame: fluff, rings, a crackle's sparks and a picture's flash. */
export class StageEffects {
  /** The rings, drawn anew each frame any shows. */
  readonly rings: GameObjects.Graphics;
  /** The strokes of the fluff's tufts, then of the crackles' sparks, over the rings. */
  readonly strokes: Capsules;
  /** The flash, a white square as wide as the stage. */
  readonly flash: GameObjects.Image;
  /** How many rings the frame before drew. */
  private ringsDrawn = 0;

  /** Makes the effects' pools, and the flash, hidden, in their layers. */
  constructor(scene: Scene, layers: StageLayers) {
    this.rings = scene.add.graphics();
    layers.effects.add(this.rings);
    this.strokes = new Capsules(
      scene,
      layers.effects,
      POOLS.tufts + 2 * POOLS.bolts,
    );
    this.flash = scene.add
      .image(0, 0, WHITE_TEXTURE)
      .setDisplaySize(ROOM_SIDE, ROOM_SIDE)
      .setVisible(false);
    layers.flash.add(this.flash);
  }

  /** Draws the frame's effects, in the palette, each stroke's capsule painted at the fuzzball's scale. */
  draw(
    shown: Readonly<PartsShown>,
    effects: Readonly<EffectsFrame>,
    textures: PartTextures,
  ): void {
    this.drawStrokes(shown, effects, textures);
    this.drawRings(shown, effects);
    const { flash } = effects;
    if (flash > 0) this.flash.setAlpha(flash * FLASH.opacity).setVisible(true);
    else if (this.flash.visible) this.flash.setVisible(false);
  }

  /** Draws each tuft of fluff, in the dye of the fur it flew from, and each of a crackle's sparks, as two strokes through its 3 points. */
  private drawStrokes(
    shown: Readonly<PartsShown>,
    effects: Readonly<EffectsFrame>,
    textures: PartTextures,
  ): void {
    const { strokes } = this;
    const { palette, dollScale } = shown;
    const { tufts, tuftsDrawn, bolts, boltsDrawn } = effects;
    if (tuftsDrawn + boltsDrawn > 0) strokes.begin(textures, dollScale);
    let index = 0;
    for (let at = 0; at < tuftsDrawn; at++) {
      const tuft = itemAt(tufts, at);
      const turn = radians(tuft.turn);
      const dx = (Math.sin(turn) * tuft.length) / 2;
      const dy = (-Math.cos(turn) * tuft.length) / 2;
      strokes.draw(
        index++,
        tuft.x - dx,
        tuft.y - dy,
        tuft.x + dx,
        tuft.y + dy,
        tuft.width,
        palette.dyes[tuft.dye].main,
        1 - tuft.fade,
      );
    }
    const spark = palette[EFFECT_INKS.crackle];
    for (let at = 0; at < boltsDrawn; at++) {
      const bolt = itemAt(bolts, at);
      const alpha = 1 - bolt.fade;
      const { x1, y1, x2, y2, x3, y3, width } = bolt;
      strokes.draw(index++, x1, y1, x2, y2, width, spark, alpha);
      strokes.draw(index++, x2, y2, x3, y3, width, spark, alpha);
    }
    strokes.end(index);
  }

  /** Draws each ring, thin and fading as it widens, in the palette's good, or clears the rings once none shows. */
  private drawRings(
    shown: Readonly<PartsShown>,
    effects: Readonly<EffectsFrame>,
  ): void {
    const { rings, ringsDrawn } = effects;
    if (ringsDrawn === 0 && this.ringsDrawn === 0) return;
    const graphics = this.rings.clear();
    const good = shown.palette[EFFECT_INKS.ring];
    for (let at = 0; at < ringsDrawn; at++) {
      const ring = itemAt(rings, at);
      graphics
        .lineStyle(ring.width, good, 1 - ring.fade)
        .strokeCircle(ring.x, ring.y, ring.radius);
    }
    this.ringsDrawn = ringsDrawn;
  }
}
