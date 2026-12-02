import { canvasTexture, objectsIn, watchUploads } from "@fz/phaser/testing";
import { type ShortLook, lookOf } from "../../testing/looks";
import {
  type Stage,
  lookOn,
  playTo,
  startStage,
} from "../../testing/scene_shell";
import { tapOn } from "../../testing/taps";
import { GAME_DAY } from "../../testing/visits";
import { stillMoment } from "../../view/moment/build";
import { FEEL } from "../../view/moment/feel";
import type { Moment } from "../../view/moment/moment";
import { momentOf } from "../../view/moment/moment_of";
import type { Motion } from "../../view/moment/less_motion";

/** The fuzzball before the visitor, done in a sun hat, shades and a scarf. */
const BEFORE: ShortLook = {
  cut: "curly",
  dye: "coral",
  hat: "sunHat",
  glasses: "shades",
  neck: "scarf",
};

/** The visitor, arriving in a sun hat as the one before wore. */
const VISITOR: ShortLook = { cut: "spiky", dye: "green", hat: "sunHat" };

/** Returns the moment Game day begins in as the one before hops off, in a motion. */
function arriving(motion: Motion): Moment {
  return momentOf(
    { kind: "begin", visit: GAME_DAY, left: lookOf(BEFORE) },
    tapOn(BEFORE, VISITOR),
    FEEL,
    motion,
  );
}

/** Runs the stage at rest on the one before. */
async function standingBefore(): Promise<Stage> {
  return startStage((shell) => {
    shell.shown = lookOn(BEFORE);
  });
}

/** Has the visitor begin on a stage, in a motion, and plays it a time in. */
function begin(stage: Stage, motion: Motion, ms: number): void {
  stage.shell.shown = lookOn(VISITOR);
  playTo(stage, arriving(motion), ms);
}

/** Returns the keys of the textures the one before's glasses and scarf were painted in. */
function keysOfWhatLeft(stage: Stage): readonly string[] {
  const { worn } = stage.scene.parts;
  return [worn.glasses.front.image, worn.neck.front.image].map(
    (image) => image.texture.key,
  );
}

/** Returns the width and the height of each texture of some keys a stage holds. */
function sizesOf(
  stage: Stage,
  keys: readonly string[],
): (readonly [number, number])[] {
  return keys.map((key) => {
    const { width, height } = canvasTexture(stage.run.scene, key);
    return [width, height];
  });
}

describe("a visitor arriving", () => {
  it("is drawn in the images the one before was drawn in, the stage making none", async () => {
    const stage = await standingBefore();
    const before = objectsIn(stage.scene);

    begin(stage, "full", 1200);

    expect(objectsIn(stage.scene)).toBe(before);
  });

  it("leaves what the one before wore painted while it hops off", async () => {
    const stage = await standingBefore();
    const keys = keysOfWhatLeft(stage);
    const sizes = sizesOf(stage, keys);

    begin(stage, "full", FEEL.leaveMs - 40);

    expect(sizesOf(stage, keys)).toEqual(sizes);
  });

  it("leaves each texture of what only the one before wore a pixel of nothing as it takes the stage", async () => {
    const stage = await standingBefore();
    const keys = keysOfWhatLeft(stage);

    begin(stage, "full", FEEL.leaveMs);

    expect(sizesOf(stage, keys)).toEqual(keys.map(() => [1, 1]));
  });

  it("keeps the texture of what it wears as the one before wore it, painting it no more", async () => {
    const stage = await standingBefore();
    const { key } = stage.scene.parts.worn.hat.front.image.texture;
    const hat = canvasTexture(stage.run.scene, key).canvas;
    const uploaded: HTMLCanvasElement[] = [];
    watchUploads(stage.run.scene, (canvas) => uploaded.push(canvas));

    begin(stage, "full", FEEL.leaveMs);

    expect([
      stage.scene.parts.worn.hat.front.image.texture.key,
      uploaded.includes(hat),
    ]).toEqual([key, false]);
  });

  it("leaves the one before's textures a pixel of nothing as a moment cuts its hop-off short, the visitor standing there", async () => {
    const stage = await standingBefore();
    const keys = keysOfWhatLeft(stage);
    begin(stage, "full", FEEL.leaveMs - 40);

    stage.shell.playing = stillMoment(
      { look: lookOf(VISITOR), decor: undefined },
      FEEL,
    );
    stage.run.advance(16);

    expect(sizesOf(stage, keys)).toEqual(keys.map(() => [1, 1]));
  });

  it("leaves the one before's textures a pixel of nothing at the tap with Less motion, as it shows at once", async () => {
    const stage = await standingBefore();
    const keys = keysOfWhatLeft(stage);

    begin(stage, "less", 0);

    expect(sizesOf(stage, keys)).toEqual(keys.map(() => [1, 1]));
  });

  it("holds the textures a stage that only ever showed it holds, once its moment is over", async () => {
    const stage = await standingBefore();
    const fresh = await startStage((shell) => {
      shell.shown = lookOn(VISITOR);
    });

    begin(stage, "full", arriving("full").untilMs);

    expect(stage.scene.partTextures.count).toBe(fresh.scene.partTextures.count);
  });

  it("lets go of nothing more once it has arrived, the cache keeping what the stage shows no more", async () => {
    const stage = await standingBefore();
    begin(stage, "full", arriving("full").untilMs);
    stage.shell.shown = lookOn({ ...VISITOR, glasses: "shades" });
    stage.run.advance(16);
    const keys = [stage.scene.parts.worn.glasses.front.image.texture.key];
    const sizes = sizesOf(stage, keys);

    stage.shell.shown = lookOn(VISITOR);
    stage.run.advance(16);

    expect(sizesOf(stage, keys)).toEqual(sizes);
  });
});
