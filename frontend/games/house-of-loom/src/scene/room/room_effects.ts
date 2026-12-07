// What flies from a room thing as it answers a tap, as the sketch's
// flying() draws it, from the records the view's sampling writes into its
// pools: each star a starry thing pops, each drop the bath splashes and
// each puff of steam the kettle puffs, a stamp of a star or of a disc in
// the layer over the room and behind the fuzzball, in a room's units, its
// shape painted as large as the view says the largest of them grows.

import { itemAt } from "@fz/core/records";
import type { Scene } from "phaser";
import type { AnswerEffect } from "../../rules/catalog/room_things";
import { disc, radians, star } from "../../view/art/kit";
import { type EffectsFrame, POOLS } from "../../view/moment/effects";
import {
  type DropFrame,
  type PuffFrame,
  type StarFrame,
  largestFlying,
} from "../../view/moment/room/answer_effects";
import { answerInk } from "../../view/stage/room_inks";
import type { StageLayers } from "../layers";
import type { PartsShown } from "../parts";
import { type StampShape, Stamps } from "../textures/stamps";
import type { PartTextures } from "../textures/textures";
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

/** Describes how a piece of what flies is turned and how strong it shows, its turn in radians clockwise and its alpha. */
interface Shading<F> {
  readonly turn: (frame: F) => number;
  readonly alpha: (frame: F) => number;
}

/** A piece neither turned nor faded, as a drop is. */
const PLAIN: Shading<DropFrame> = { turn: () => 0, alpha: () => 1 };

/** A star, turned as it pops. */
const TURNED: Shading<StarFrame> = {
  ...PLAIN,
  turn: ({ turn }) => radians(turn),
};

/** A puff of steam, faded as it rises. */
const FADED: Shading<PuffFrame> = { ...PLAIN, alpha: ({ fade }) => 1 - fade };

/** Draws each piece of an effect a frame places, in its ink, as large as its radius, turned and faded as its shading says. */
function drawEach<F extends DropFrame>(
  stamps: Stamps,
  effect: AnswerEffect,
  frames: readonly F[],
  drawn: number,
  { palette, stageScale, feel }: Readonly<PartsShown>,
  textures: PartTextures,
  shading: Shading<F>,
): void {
  const most = largestFlying(effect, feel);
  if (drawn > 0) stamps.begin(textures, stageScale, most);
  const ink = answerInk(effect, palette);
  for (let at = 0; at < drawn; at++) {
    const frame = itemAt(frames, at);
    const { x, y, radius } = frame;
    const size = radius / most;
    stamps.draw(
      at,
      x,
      y,
      shading.turn(frame),
      size,
      size,
      ink,
      shading.alpha(frame),
    );
  }
  stamps.end(drawn);
}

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
    const { stars, drops, puffs, starsDrawn, dropsDrawn, puffsDrawn } = effects;
    drawEach(this.stars, "stars", stars, starsDrawn, shown, textures, TURNED);
    drawEach(this.drops, "drops", drops, dropsDrawn, shown, textures, PLAIN);
    drawEach(this.puffs, "steam", puffs, puffsDrawn, shown, textures, FADED);
  }
}
