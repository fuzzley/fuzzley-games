import { itemAt } from "@fz/core/records";
import type { GameObjects } from "phaser";
import type { RoomThingId } from "../../rules/catalog/room_things";
import type { SpotId } from "../../rules/catalog/spots";
import { imagesShown } from "../../testing/images_shown";
import { type ShortDecor, answerOf } from "../../testing/rooms";
import {
  type Stage,
  playTo,
  roomOn,
  startStage,
} from "../../testing/scene_shell";
import { tapIn } from "../../testing/taps";
import { disc } from "../../view/art/kit";
import { FEEL } from "../../view/moment/feel";
import type { Moment } from "../../view/moment/moment";
import { momentOf } from "../../view/moment/moment_of";
import { largestFlying } from "../../view/moment/room/answer_effects";
import { fitted } from "../textures/textures";

/** A bathroom with a tub, a mirror and nothing more. */
const BATH: ShortDecor = {
  walls: "tilesWall",
  floor: "checkers",
  hanging: "mirror",
  big: "tub",
};

/** The bathroom with a stove where its tub was. */
const STOVE: ShortDecor = { ...BATH, big: "stove" };

/** Returns the moment a thing in a spot of a room answers a tap in, in Full motion, the bathroom unless given another. */
function answered(
  spot: SpotId,
  thing: RoomThingId,
  decor: ShortDecor = BATH,
): Moment {
  return momentOf(
    {
      kind: "answer",
      room: "bath",
      spot,
      thing,
      answer: answerOf(thing),
      lit: undefined,
    },
    tapIn(decor, decor),
    FEEL,
    "full",
  );
}

/** Returns a number to a thousandth, so two ways of reckoning it read alike. */
function thousandths(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Returns the images the layer over the room shows. */
function flyingIn(stage: Stage): GameObjects.Image[] {
  return imagesShown(stage.scene.layers.roomEffects);
}

/** Runs the stage with the fuzzball standing in a room, the bathroom unless given another. */
async function standingIn(decor: ShortDecor = BATH): Promise<Stage> {
  return startStage((shell) => {
    shell.shown = roomOn("bath", decor);
  });
}

describe("RoomEffects", () => {
  it("draws nothing at rest", async () => {
    const stage = await standingIn();

    expect(flyingIn(stage)).toHaveLength(0);
  });

  it("draws each star a starry thing pops where the frame places it, turned, whole, in the palette's warning", async () => {
    const stage = await standingIn();

    playTo(stage, answered("hanging", "mirror"), 200);

    const { stars, starsDrawn } = stage.scene.effects;
    expect({
      some: starsDrawn > 1,
      drawn: flyingIn(stage).map((image) => [
        image.x,
        image.y,
        thousandths(image.angle),
        image.tint,
        image.alpha,
      ]),
    }).toEqual({
      some: true,
      drawn: stars
        .slice(0, starsDrawn)
        .map((star) => [
          star.x,
          star.y,
          thousandths(star.turn),
          stage.shell.colors.warning,
          1,
        ]),
    });
  });

  it("draws each drop the bath splashes where the frame places it, unturned and whole, in Blue's tint", async () => {
    const stage = await standingIn();

    playTo(stage, answered("big", "tub"), 160);

    const { drops, dropsDrawn } = stage.scene.effects;
    expect({
      some: dropsDrawn > 1,
      drawn: flyingIn(stage).map((image) => [
        image.x,
        image.y,
        image.angle,
        image.tint,
        image.alpha,
      ]),
    }).toEqual({
      some: true,
      drawn: drops
        .slice(0, dropsDrawn)
        .map((drop) => [
          drop.x,
          drop.y,
          0,
          stage.shell.colors.dyes.blue.light,
          1,
        ]),
    });
  });

  it("draws each puff of steam the kettle puffs unturned, in Cotton white, fading as it rises", async () => {
    const stage = await standingIn(STOVE);

    playTo(stage, answered("big", "stove", STOVE), 320);

    const { puffs, puffsDrawn } = stage.scene.effects;
    expect({
      some: puffsDrawn > 1,
      drawn: flyingIn(stage).map((image) => [
        image.angle,
        image.tint,
        thousandths(image.alpha),
      ]),
    }).toEqual({
      some: true,
      drawn: puffs
        .slice(0, puffsDrawn)
        .map((puff) => [
          0,
          stage.shell.colors.dyes.cotton.main,
          thousandths(1 - puff.fade),
        ]),
    });
  });

  it("draws each piece as large as its radius", async () => {
    const stage = await standingIn(STOVE);

    playTo(stage, answered("big", "stove", STOVE), 320);

    const puff = itemAt(stage.scene.effects.puffs, 0);
    const [image] = flyingIn(stage);
    if (image === undefined) throw new Error("No puff shows.");
    const most = largestFlying("steam", FEEL);
    const { unit } = stage.shell.view().layout;
    const fit = fitted(disc(0, 0, most, 0xffffff), unit);
    const edge = image
      .getLocalTransformMatrix()
      .transformPoint(
        fit.x + most * unit - image.displayOriginX,
        fit.y - image.displayOriginY,
      );
    expect([edge.x, edge.y]).toEqual([
      expect.closeTo(puff.x + puff.radius),
      expect.closeTo(puff.y),
    ]);
  });

  it("draws nothing once the thing stops answering", async () => {
    const stage = await standingIn();

    playTo(stage, answered("hanging", "mirror"), FEEL.pulseMs + 16);

    expect(flyingIn(stage)).toHaveLength(0);
  });
});
