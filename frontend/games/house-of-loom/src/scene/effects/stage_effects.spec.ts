import { NO_TURN } from "@fz/dress-up/rules/wishes";
import type { GameObjects } from "phaser";
import { imagesShown } from "../../testing/images_shown";
import {
  type Stage,
  momentFrom,
  playTo,
  startStage,
} from "../../testing/scene_shell";
import { ROOM_SIDE } from "../../view/art/room/plan";
import type { Effect, Moment } from "../../view/moment/moment";
import { FLASH } from "../../view/stage/stage_parts";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** The fur given a new cut, its trimmings flying. */
const CUT = momentFrom(
  { kind: "cut", was: "round", is: "spiky", wishes: NO_TURN },
  {},
  { cut: "spiky" },
);

/** Returns a moment that spawns an effect from its start, over at 600 ms. */
function spawning(effect: Effect): Moment {
  return { ...HOP, untilMs: 600, effects: [effect] };
}

/** Returns the images the effects' layer of a stage shows. */
function strokesOf(stage: Stage): GameObjects.Image[] {
  return imagesShown(stage.scene.layers.effects);
}

describe("StageEffects", () => {
  it("draws nothing at rest", async () => {
    const stage = await startStage();

    expect(strokesOf(stage)).toHaveLength(0);
  });

  it("draws each tuft of fluff as a stroke in the dye of the fur it flies from", async () => {
    const stage = await startStage();

    playTo(stage, CUT, 200);

    const { tuftsDrawn, tufts } = stage.scene.effects;
    const { dyes } = stage.shell.colors;
    expect({
      some: tuftsDrawn > 0,
      tints: strokesOf(stage).map((stroke) => stroke.tint),
    }).toEqual({
      some: true,
      tints: tufts.slice(0, tuftsDrawn).map((tuft) => dyes[tuft.dye].main),
    });
  });

  it("draws each of a crackle's sparks as 2 strokes in the palette's spark", async () => {
    const stage = await startStage();

    playTo(stage, spawning({ kind: "crackle", atMs: 0, at: [0, -80] }), 32);

    const { boltsDrawn } = stage.scene.effects;
    expect({
      some: boltsDrawn > 0,
      tints: strokesOf(stage).map((stroke) => stroke.tint),
    }).toEqual({
      some: true,
      tints: Array.from(
        { length: 2 * boltsDrawn },
        () => stage.shell.colors.spark,
      ),
    });
  });

  it("hides the strokes once the fluff has fallen", async () => {
    const stage = await startStage();
    playTo(stage, CUT, 200);

    playTo(stage, HOP, 16);

    expect(stage.scene.stageEffects.strokes.container.visible).toBe(false);
  });

  it("draws a ring while it widens, and clears it once it has gone", async () => {
    const stage = await startStage();
    const ring = spawning({
      kind: "ring",
      atMs: 0,
      at: [0, 0],
      from: 90,
      to: 150,
      lifeMs: 320,
    });
    playTo(stage, ring, 100);
    const widening = stage.scene.stageEffects.rings.commandBuffer.length;

    stage.run.advance(320);

    expect([
      widening > 0,
      stage.scene.stageEffects.rings.commandBuffer.length,
    ]).toEqual([true, 0]);
  });

  it("whitens the whole stage with a picture's flash, as strongly as the frame has it", async () => {
    const stage = await startStage();

    playTo(stage, spawning({ kind: "flash", atMs: 0, lifeMs: 110 }), 32);

    const { flash } = stage.scene.stageEffects;
    expect({
      shown: [flash.visible, flash.alpha],
      covers: [flash.x, flash.y, flash.displayWidth, flash.displayHeight],
    }).toEqual({
      shown: [true, expect.closeTo(stage.scene.effects.flash * FLASH.opacity)],
      covers: [0, 0, ROOM_SIDE, ROOM_SIDE],
    });
  });

  it("puts the flash out once it has faded", async () => {
    const stage = await startStage();
    playTo(stage, spawning({ kind: "flash", atMs: 0, lifeMs: 110 }), 32);

    stage.run.advance(160);

    expect(stage.scene.stageEffects.flash.visible).toBe(false);
  });
});
