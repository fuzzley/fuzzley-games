import { itemAt } from "@fz/core/records";
import { canvasTexture } from "@fz/phaser/testing";
import { CUT_IDS } from "../../rules/catalog/cuts";
import { DYE_IDS } from "../../rules/catalog/dyes";
import { PATTERN_IDS } from "../../rules/catalog/patterns";
import { NO_TURN } from "../../rules/judge/judged";
import { BARE } from "../../rules/look/look";
import { referencePalette } from "../../testing/reference_palette";
import {
  type Stage,
  lookOn,
  momentFrom,
  playTo,
  startStage,
} from "../../testing/scene_shell";
import { FEEL } from "../../view/moment/feel";
import type { Moment } from "../../view/moment/moment";
import { paintedArea } from "../../view/painted_area";
import { furArt } from "../../view/stage/fur_art";
import { FUR_REACH } from "./fur_texture";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** The fur swaying over 160 ms, as a clinger sticking sways it. */
const SWAYING: Moment = {
  ...HOP,
  fur: { turn: [{ atMs: 0, ms: 160, to: FEEL.clingSway, easing: "linear" }] },
};

/** The fur pulled in to the body over 160 ms, as a cut pulls it. */
const TRIMMED: Moment = {
  ...HOP,
  trim: [{ atMs: 0, ms: 160, to: 0.5, easing: "linear" }],
};

/** The fur under a beanie standing up from 32 ms to 160 ms, as a hat landing stands it, the fuzzball hopping. */
const UNPRESSING: Moment = {
  ...momentFrom({ kind: "hop" }, { hat: "beanie" }, { hat: "beanie" }),
  unpressed: { fromMs: 32, untilMs: 160 },
};

/** The fur, under no hat, standing up from 32 ms to 160 ms, as glasses lifting off stand it. */
const UNPRESSING_BARE: Moment = {
  ...HOP,
  unpressed: { fromMs: 32, untilMs: 160 },
};

/** The fur dyed gold, the new dye soaking up it. */
const GOLD = momentFrom(
  { kind: "dye", part: "fur", was: "blue", is: "gold", wishes: NO_TURN },
  {},
  { dye: "gold" },
);

/** Returns the canvas texture the fur of a stage is painted into. */
function furCanvas(stage: Stage): ReturnType<typeof canvasTexture> {
  return canvasTexture(stage.run.scene, `${stage.scene.key}:fur`);
}

/** Marks the fur's canvas, so a spec sees whether it is painted again. */
function mark(stage: Stage): void {
  furCanvas(stage).getContext().fillStyle = "none";
}

/** Counts each clip the fur's canvas is painted inside from now on: a headless canvas keeps no pixels, so this watches the calls themselves. */
function countClips(stage: Stage): { count: number } {
  const clips = { count: 0 };
  furCanvas(stage).getContext().clip = () => {
    clips.count++;
  };
  return clips;
}

/** Returns whether the fur's canvas has been painted since it was marked. */
function paintedSinceMarked(stage: Stage): boolean {
  return furCanvas(stage).getContext().fillStyle !== "none";
}

describe("FUR_REACH", () => {
  it.each(CUT_IDS)(
    "holds the fur cut %s at any pattern and dye, charged as far as a moment charges it and swaying 3 times as far as a clinger sways it",
    (cut) => {
      const palette = referencePalette("light");
      const sway = 3 * FEEL.clingSway;
      const reaches = PATTERN_IDS.flatMap((pattern) =>
        DYE_IDS.flatMap((dye) =>
          [0, 1, 2, 3, FEEL.chargeMost].flatMap((charge) =>
            [-sway, sway].map((swayed) => {
              const look = { ...BARE, cut, pattern, dye };
              const area = paintedArea(
                furArt(look, palette, charge, swayed, 1, true),
              );
              return area === null
                ? 0
                : Math.max(
                    -area.x,
                    -area.y,
                    area.x + area.width,
                    area.y + area.height,
                  );
            }),
          ),
        ),
      );

      expect(Math.max(...reaches)).toBeLessThanOrEqual(FUR_REACH);
    },
  );
});

describe("FurTexture", () => {
  it("is painted at the fuzzball's scale, large enough to hold the fur at its farthest", async () => {
    const stage = await startStage();

    const canvas = furCanvas(stage);
    expect([canvas.width, canvas.height]).toEqual([320, 320]);
  });

  it("shows the fur about the fuzzball's middle, a texture's pixel to a device pixel at rest", async () => {
    const stage = await startStage(undefined, {
      width: 400,
      height: 400,
      pixelRatio: 2,
    });

    const { image } = stage.scene.fur;
    expect({
      at: [image.x, image.y],
      size: [image.width, image.displayWidth * stage.scene.layers.fur.scaleX],
    }).toEqual({ at: [0, 0], size: [640, expect.closeTo(640, 0)] });
  });

  it("is counted among the stage's textures", async () => {
    const stage = await startStage();

    expect(stage.scene.partTextures.pixels).toBeGreaterThanOrEqual(320 * 320);
  });

  it("is held still at rest", async () => {
    const stage = await startStage();
    mark(stage);

    stage.run.advance(160);

    expect(paintedSinceMarked(stage)).toBe(false);
  });

  it.each([
    ["sways", SWAYING],
    ["is trimmed", TRIMMED],
  ])("is painted again each frame it %s", async (_, moment) => {
    const stage = await startStage();
    playTo(stage, moment, 32);
    mark(stage);

    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(true);
  });

  it("is held still once it has stopped swaying", async () => {
    const stage = await startStage();
    playTo(stage, SWAYING, 200);
    mark(stage);

    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(false);
  });

  it.each([
    ["a new cut", { cut: "spiky" }],
    ["a new dye", { dye: "gold" }],
    ["a new pattern", { pattern: "plain" }],
    ["a new second dye", { pattern: "dipped", second: "teal" }],
    ["a new charge", { charge: 3 }],
  ] as const)("is painted again for %s", async (_, short) => {
    const stage = await startStage((shell) => {
      shell.shown = lookOn({ pattern: "dipped" });
    });
    mark(stage);

    stage.shell.shown = lookOn(short);
    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(true);
  });

  it("is painted again as a hat is put on, pressing it flat", async () => {
    const stage = await startStage();
    mark(stage);

    stage.shell.shown = lookOn({ hat: "beanie" });
    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(true);
  });

  it("is painted again as the fur under its hat stands up, unpressed", async () => {
    const stage = await startStage((shell) => {
      shell.shown = lookOn({ hat: "beanie" });
    });
    playTo(stage, UNPRESSING, 0);
    mark(stage);

    stage.run.advance(32);

    expect(paintedSinceMarked(stage)).toBe(true);
  });

  it("is held still as a hat is swapped for one that presses the same span", async () => {
    const stage = await startStage((shell) => {
      shell.shown = lookOn({ hat: "beanie" });
    });
    mark(stage);

    stage.shell.shown = lookOn({ hat: "nightcap" });
    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(false);
  });

  it("is held still as the fur stands up with no hat pressing it", async () => {
    const stage = await startStage();
    playTo(stage, UNPRESSING_BARE, 0);
    mark(stage);

    stage.run.advance(32);

    expect(paintedSinceMarked(stage)).toBe(false);
  });

  it("is held still while the fur under its hat stays standing up", async () => {
    const stage = await startStage((shell) => {
      shell.shown = lookOn({ hat: "beanie" });
    });
    playTo(stage, UNPRESSING, 48);
    mark(stage);

    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(false);
  });

  it("is painted again in a new palette", async () => {
    const stage = await startStage();
    mark(stage);

    stage.shell.colors = referencePalette("dark");
    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(true);
  });

  it("is painted again, at a new size, at a new scale", async () => {
    const stage = await startStage();

    stage.shell.canvas = { width: 400, height: 400, pixelRatio: 2 };
    stage.run.advance(16);

    expect([furCanvas(stage).width, stage.scene.fur.image.width]).toEqual([
      640, 640,
    ]);
  });

  it("lays the fur where the frame moves it, its sway painted rather than turned", async () => {
    const stage = await startStage();
    const moved: Moment = {
      ...SWAYING,
      fur: {
        ...SWAYING.fur,
        x: [{ atMs: 0, ms: 0, to: 6, easing: "linear" }],
        fade: [{ atMs: 0, ms: 0, to: 0.5, easing: "linear" }],
      },
    };

    playTo(stage, moved, 80);

    const { image } = stage.scene.fur;
    expect([image.x, image.angle, image.alpha]).toEqual([6, 0, 0.5]);
  });

  describe("as a new dye soaks up it", () => {
    it("paints the new fur over the old, clipped below the line it has soaked up to", async () => {
      const stage = await startStage();
      playTo(stage, GOLD, 100);
      const clips = countClips(stage);

      stage.run.advance(16);

      expect(clips.count).toBe(1);
    });

    it("paints the fur again, unclipped, as the soak is cut short and the dye shown stays", async () => {
      const stage = await startStage();
      playTo(stage, GOLD, 100);
      mark(stage);
      const clips = countClips(stage);

      playTo(stage, HOP, 0);

      expect([paintedSinceMarked(stage), clips.count]).toEqual([true, 0]);
    });

    it("paints the fur again, unclipped, as the stage shows the new dye", async () => {
      const stage = await startStage();
      playTo(stage, GOLD, itemAt(GOLD.shows, 1).atMs - 16);
      mark(stage);
      const clips = countClips(stage);

      stage.run.advance(16);

      expect([paintedSinceMarked(stage), clips.count]).toEqual([true, 0]);
    });
  });

  it("is let go of as the scene ends", async () => {
    const stage = await startStage();
    const key = `${stage.scene.key}:fur`;

    stage.run.game.scene.remove(stage.scene.key);

    expect(stage.run.game.textures.exists(key)).toBe(false);
  });
});
