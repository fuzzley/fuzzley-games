// What flies from a room thing as it answers a tap, as the sketch's
// flying() draws it, from the records the view's sampling writes into its
// pools: each star a starry thing pops, each drop the bath splashes and
// each puff of steam the kettle puffs, a stamp of a star or of a disc in
// the layer over the room and behind the fuzzball, in a room's units, its
// shape painted as large as the view says the largest of them grows.

import { itemAt } from "@fz/core/records";
import type { Scene } from "phaser";
import { disc, radians, star } from "../../view/art/kit";
import { type EffectsFrame, POOLS } from "../../view/moment/effects";
import { largestFlying } from "../../view/moment/room/answer_effects";
import { answerInk } from "../../view/stage/room_inks";
import type { StageLayers } from "../layers";
import type { PartsShown } from "../parts";
import { type StampShape, Stamps } from "../stamps";
import type { PartTextures } from "../textures";
import { ROOM_TEXTURES } from "./room_parts";

/** A star, as a starry thing pops it. */
const STAR: StampShape = {
  name: `${ROOM_TEXTURES}star`,
  art: (radius, white) => star(0, 0, radius, white),
};

/** A disc, as the bath splashes a drop and the kettle puffs steam. */
const DISC: StampShape = {
  name: `${ROOM_TEXTURES}disc`,
  art: (radius, white) => disc(0, 0, radius, white),
};

/** Draws what flies from a room thing as it answers a tap: stars, drops and steam. */
export class RoomEffects {
  /** The stars a starry thing pops. */
  readonly stars: Stamps;
  /** The drops the bath splashes. */
  readonly drops: Stamps;
  /** The puffs of steam the kettle puffs. */
  readonly puffs: Stamps;

  /** Makes the pools, hidden, in the layer over the room. */
  constructor(scene: Scene, layers: StageLayers) {
    const layer = layers.roomEffects;
    this.stars = new Stamps(scene, layer, POOLS.stars, STAR);
    this.drops = new Stamps(scene, layer, POOLS.drops, DISC);
    this.puffs = new Stamps(scene, layer, POOLS.puffs, DISC);
  }

  /** Draws the frame's stars, drops and steam, in the palette, each shape painted at the stage's scale. */
  draw(
    shown: Readonly<PartsShown>,
    effects: Readonly<EffectsFrame>,
    textures: PartTextures,
  ): void {
    this.drawStars(shown, effects, textures);
    this.drawDrops(shown, effects, textures);
    this.drawSteam(shown, effects, textures);
  }

  /** Draws each star a starry thing pops, turning, in the palette's warning. */
  private drawStars(
    { palette, stageScale, feel }: Readonly<PartsShown>,
    effects: Readonly<EffectsFrame>,
    textures: PartTextures,
  ): void {
    const { stars } = this;
    const { starsDrawn } = effects;
    const most = largestFlying("stars", feel);
    if (starsDrawn > 0) stars.begin(textures, stageScale, most);
    const ink = answerInk("stars", palette);
    for (let at = 0; at < starsDrawn; at++) {
      const { x, y, turn, radius } = itemAt(effects.stars, at);
      const size = radius / most;
      stars.draw(at, x, y, radians(turn), size, size, ink, 1);
    }
    stars.end(starsDrawn);
  }

  /** Draws each drop the bath splashes, in Blue's tint. */
  private drawDrops(
    { palette, stageScale, feel }: Readonly<PartsShown>,
    effects: Readonly<EffectsFrame>,
    textures: PartTextures,
  ): void {
    const { drops } = this;
    const { dropsDrawn } = effects;
    const most = largestFlying("drops", feel);
    if (dropsDrawn > 0) drops.begin(textures, stageScale, most);
    const ink = answerInk("drops", palette);
    for (let at = 0; at < dropsDrawn; at++) {
      const { x, y, radius } = itemAt(effects.drops, at);
      const size = radius / most;
      drops.draw(at, x, y, 0, size, size, ink, 1);
    }
    drops.end(dropsDrawn);
  }

  /** Draws each puff of steam the kettle puffs, in Cotton white, fading as it rises. */
  private drawSteam(
    { palette, stageScale, feel }: Readonly<PartsShown>,
    effects: Readonly<EffectsFrame>,
    textures: PartTextures,
  ): void {
    const { puffs } = this;
    const { puffsDrawn } = effects;
    const most = largestFlying("steam", feel);
    if (puffsDrawn > 0) puffs.begin(textures, stageScale, most);
    const ink = answerInk("steam", palette);
    for (let at = 0; at < puffsDrawn; at++) {
      const { x, y, radius, fade } = itemAt(effects.puffs, at);
      const size = radius / most;
      puffs.draw(at, x, y, 0, size, size, ink, 1 - fade);
    }
    puffs.end(puffsDrawn);
  }
}
