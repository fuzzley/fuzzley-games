import { itemAt } from "@fz/core/records";
import { paintCommands } from "@fz/phaser/paint";
import { ORIGIN, type PaintCommand, rect, ring } from "@fz/phaser/shapes";
import { canvasTexture } from "@fz/phaser/testing";
import { GameObjects } from "phaser";
import { BACKDROP_IDS } from "../rules/catalog/backdrops";
import { BARE, type Worn } from "../rules/look/look";
import {
  type Stage,
  lookOn,
  momentFrom,
  playTo,
  startStage,
} from "../testing/scene_shell";
import { referencePalette } from "../testing/reference_palette";
import { BACKDROPS, plainColors } from "../view/art/backdrops";
import { ROOM_SIDE } from "../view/art/room/plan";
import { THING_ART } from "../view/art/things";
import { FEEL } from "../view/moment/feel";
import type { Moment } from "../view/moment/moment";
import { shadowScale } from "../view/stage/stage_parts";
import { clungPose, poseRecord } from "../view/stage/poses";
import { AT_REST } from "../view/moment/moment";
import type { StageLayer } from "../view/stage/stage_layers";
import type { Part } from "./part";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** Returns the images a layer of a stage shows. */
function shownIn(stage: Stage, layer: StageLayer): GameObjects.Image[] {
  return stage.scene.layers[layer].list.filter(
    (shown): shown is GameObjects.Image =>
      shown instanceof GameObjects.Image && shown.visible,
  );
}

/** Describes the fill and the stroke a context was last handed to paint in. */
interface Inks {
  readonly fill: unknown;
  readonly stroke: unknown;
}

/** Returns the fill and the stroke a context was last handed to paint in. */
function inksOf(context: CanvasRenderingContext2D): Inks {
  return { fill: context.fillStyle, stroke: context.strokeStyle };
}

/** Returns the fill and the stroke the last of some commands paint in, painted on a canvas of their own. */
function paintedInks(commands: readonly PaintCommand[]): Inks {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) throw new Error("A canvas gives no 2D context.");
  paintCommands(context, commands);
  return inksOf(context);
}

/** Returns a fill and a stroke as a context is handed them to paint in. */
function inks(fill: number, stroke: number): Inks {
  return paintedInks([
    rect({ x: 0, y: 0, width: 1, height: 1 }, { color: fill }),
    ring(ORIGIN, 1, { color: stroke, width: 1 }),
  ]);
}

/** Returns the fill and the stroke a stage's backdrop was last painted in: for the Plain backdrop, its floor and its seam. */
function backdropInks(stage: Stage): Inks {
  const { key } = onlyIn(stage, "behind").texture;
  return inksOf(canvasTexture(stage.run.scene, key).getContext());
}

/** Returns the one image a layer of a stage shows. */
function onlyIn(stage: Stage, layer: StageLayer): GameObjects.Image {
  const [image, ...more] = shownIn(stage, layer);
  if (image === undefined || more.length > 0) {
    throw new Error(`The ${layer} layer shows ${String(more.length + 1)}.`);
  }
  return image;
}

describe("the look's parts", () => {
  describe("behind the fuzzball", () => {
    it("are its backdrop, at the stage's middle", async () => {
      const stage = await startStage();

      expect([
        shownIn(stage, "behind").length,
        onlyIn(stage, "behind").x,
      ]).toEqual([1, 0]);
    });

    it("are the Plain backdrop a tone deeper behind pale fur in a light palette, in the view's colors", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ dye: "cotton" });
      });

      const { colors } = stage.shell;
      const deeper = plainColors(colors, colors.dyes.cotton.main);
      expect({
        deeper: deeper.wall !== colors.well,
        inks: backdropInks(stage),
      }).toEqual({
        deeper: true,
        inks: inks(deeper.floor, deeper.seam),
      });
    });

    it("are the Plain backdrop as its tile shows it behind fur that stands out from it", async () => {
      const stage = await startStage();

      const { colors } = stage.shell;
      const plain = plainColors(colors);
      expect({
        stands: plainColors(colors, colors.dyes[BARE.dye].main).wall,
        inks: backdropInks(stage),
      }).toEqual({
        stands: colors.well,
        inks: inks(plain.floor, plain.seam),
      });
    });

    it("are the Plain backdrop painted again a tone deeper as the fur is dyed pale", async () => {
      const stage = await startStage();

      stage.shell.shown = lookOn({ dye: "cotton" });
      stage.run.advance(16);

      const { colors } = stage.shell;
      const deeper = plainColors(colors, colors.dyes.cotton.main);
      expect(backdropInks(stage)).toEqual(inks(deeper.floor, deeper.seam));
    });

    it.each(BACKDROP_IDS.filter((id) => id !== "plain"))(
      "are the %s backdrop as its tile shows it, behind pale fur too",
      async (backdrop) => {
        const stage = await startStage((shell) => {
          shell.shown = lookOn({ backdrop, dye: "cotton" });
        });

        expect(backdropInks(stage)).toEqual(
          paintedInks(BACKDROPS[backdrop](stage.shell.colors)),
        );
      },
    );

    it("are Space's backdrop painted no larger than the stage's square, its middle at the texture's, though its moon reaches far past it", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ backdrop: "space" });
      });

      const { unit } = stage.shell.view().layout;
      const side = Math.ceil(ROOM_SIDE * unit) + 4;
      const { width, height, displayOriginX, displayOriginY } = onlyIn(
        stage,
        "behind",
      );
      expect([width, height, displayOriginX, displayOriginY]).toEqual([
        side,
        side,
        side / 2,
        side / 2,
      ]);
    });
  });

  describe("the shadow", () => {
    it("lies on the ground below the fuzzball", async () => {
      const stage = await startStage();

      expect([onlyIn(stage, "shadow").x, onlyIn(stage, "shadow").y]).toEqual([
        0, 106,
      ]);
    });

    it("shrinks as the fuzzball rises", async () => {
      const stage = await startStage();
      const resting = onlyIn(stage, "shadow").scaleX;

      playTo(stage, HOP, 144);

      expect(onlyIn(stage, "shadow").scaleX / resting).toBeCloseTo(
        shadowScale(-stage.scene.frame.body.y),
      );
    });
  });

  describe("a thing worn", () => {
    it("is drawn in its slot's layer, about the middle of its drawing", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ hat: "beanie" });
      });

      const [x, y] = THING_ART.beanie.view;
      expect([onlyIn(stage, "hat").x, onlyIn(stage, "hat").y]).toEqual([x, y]);
    });

    it("draws its part behind the fur behind it", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ neck: "cape" });
      });

      expect([
        shownIn(stage, "neckBehind").length,
        shownIn(stage, "neck").length,
      ]).toEqual([1, 1]);
    });

    it("draws nothing behind the fur where it has no part there", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ neck: "bowTie" });
      });

      expect(shownIn(stage, "neckBehind")).toHaveLength(0);
    });

    it("is a seat drawn behind the fuzzball and in front, below its middle", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ seat: "cushion" });
      });

      const [x, y] = THING_ART.cushion.view;
      expect([
        onlyIn(stage, "seatBehind").y,
        onlyIn(stage, "seat").x,
        onlyIn(stage, "seat").y,
      ]).toEqual([y + 12, x, y + 12]);
    });

    it("is hidden once taken off", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ hat: "beanie" });
      });

      stage.shell.shown = lookOn();
      stage.run.advance(16);

      expect(shownIn(stage, "hat")).toHaveLength(0);
    });

    it("shifts as its moment shifts it", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ hat: "beanie" });
      });
      const bobbing: Moment = {
        ...HOP,
        shows: [{ atMs: 0, look: stage.shell.shown.look, decor: undefined }],
        worn: { hat: HOP.body },
      };

      playTo(stage, bobbing, 144);

      expect(onlyIn(stage, "hat").y).toBe(
        THING_ART.beanie.view[1] + stage.scene.frame.worn.hat.y,
      );
    });
  });

  describe("the clingers", () => {
    it("are each drawn in its place in the fur, and no more", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ clingers: ["daisy", "leaf"] });
      });

      expect(shownIn(stage, "clingers")).toHaveLength(2);
    });

    it("are drawn larger the larger the feel draws clingers", async () => {
      const sized = async (clingerSize: number): Promise<number> => {
        const stage = await startStage((shell) => {
          shell.shown = lookOn({ clingers: ["daisy"] });
          shell.feelTuning = { ...FEEL, clingerSize };
        });
        const image = onlyIn(stage, "clingers");
        return image.width * image.scaleX * stage.scene.layers.clingers.scaleX;
      };

      const grown = (await sized(3)) / (await sized(1.5));

      expect(grown).toBeCloseTo(2, 0);
    });
  });

  describe("the sparks", () => {
    it("show about Frizzy fur", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ charge: 3 });
      });

      expect(shownIn(stage, "sparks").map((spark) => spark.alpha)).toEqual([
        1, 1, 1, 1, 1,
      ]);
    });

    it("show fainter as a moment charges the fur a little past Fluffy", async () => {
      const stage = await startStage();
      const charging: Moment = {
        ...HOP,
        charge: [{ atMs: 0, ms: 0, to: 2.7, easing: "linear" }],
      };

      playTo(stage, charging, 32);

      expect(shownIn(stage, "sparks")[0]?.alpha).toBeCloseTo(0.5);
    });

    it("show none at Fluffy", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ charge: 2 });
      });

      expect(shownIn(stage, "sparks")).toHaveLength(0);
    });

    it("move round the fuzzball as they flicker, never turned themselves", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ charge: 3 });
      });
      const reach = (): number[] =>
        shownIn(stage, "sparks").map((spark) =>
          Math.round(Math.hypot(spark.x, spark.y)),
        );
      const before = { reach: reach(), x: shownIn(stage, "sparks")[0]?.x };

      stage.run.advance(400);

      expect({
        reach: reach(),
        moved: shownIn(stage, "sparks")[0]?.x !== before.x,
        turned: shownIn(stage, "sparks").map((spark) => spark.angle),
      }).toEqual({ reach: before.reach, moved: true, turned: [0, 0, 0, 0, 0] });
    });
  });

  describe("painted", () => {
    it("are painted once, and not again while what they show stays", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ hat: "beanie", charge: 3 });
      });
      const paint = vi.spyOn(stage.scene.partTextures, "paint");

      stage.run.advance(160);

      expect(paint).not.toHaveBeenCalled();
    });

    it("are painted again in another palette", async () => {
      const stage = await startStage((shell) => {
        shell.shown = lookOn({ hat: "beanie" });
      });
      const before = onlyIn(stage, "hat").texture.key;

      stage.shell.colors = referencePalette("dark");
      stage.run.advance(16);

      expect(onlyIn(stage, "hat").texture.key).not.toBe(before);
    });

    it.each(["behind", "shadow", "hat", "clingers", "sparks"] as const)(
      "are painted a texture's pixel to a device pixel at rest, as the %s",
      async (layer) => {
        const stage = await startStage(
          (shell) => {
            shell.shown = lookOn({
              hat: "beanie",
              clingers: ["daisy"],
              charge: 3,
            });
          },
          { width: 400, height: 400, pixelRatio: 2 },
        );

        const [image] = shownIn(stage, layer);
        expect(
          (image?.scaleX ?? 0) * stage.scene.layers[layer].scaleX,
        ).toBeCloseTo(1, 2);
      },
    );
  });

  describe("a thing in the air", () => {
    /** Returns a moment with a thing in the air from its start until 500 ms, 30 units right of where it lands, over at 600 ms. */
    const flown = (thing: Worn): Moment => ({
      ...HOP,
      untilMs: 600,
      flying: [
        {
          thing,
          fromMs: 0,
          untilMs: 500,
          keys: { x: [{ atMs: 0, ms: 0, to: 30, easing: "linear" }] },
        },
      ],
    });

    it("is drawn about the middle of its drawing, where the frame has it fly", async () => {
      const stage = await startStage();

      playTo(stage, flown({ id: "beanie" }), 32);

      const [x, y] = THING_ART.beanie.view;
      expect([onlyIn(stage, "flying").x, onlyIn(stage, "flying").y]).toEqual([
        x + 30,
        y,
      ]);
    });

    it("draws its part behind under its part over it", async () => {
      const stage = await startStage();

      playTo(stage, flown({ id: "cape" }), 32);

      const { behind, front } = itemAt(stage.scene.parts.flying, 0);
      const layer = stage.scene.layers.flying;
      const depth = (part: Part | null): number =>
        part === null ? -1 : layer.getIndex(part.image);
      expect([
        behind?.image.visible,
        front.image.visible,
        depth(behind) < depth(front),
      ]).toEqual([true, true, true]);
    });

    it("is a clinger drawn about its place in the fur, at the feel's size", async () => {
      const stage = await startStage();
      const stuck = lookOn({ clingers: ["daisy"] }).look;
      const daisy = itemAt(stuck.clingers, 0);

      playTo(
        stage,
        {
          ...flown(daisy),
          shows: [{ atMs: 0, look: stuck, decor: undefined }],
        },
        32,
      );

      const flying = onlyIn(stage, "flying");
      const clung = onlyIn(stage, "clingers");
      const { layers } = stage.scene;
      const place = clungPose(daisy, AT_REST, 1, poseRecord());
      expect([
        flying.x,
        flying.y,
        flying.angle,
        (flying.displayWidth * layers.flying.scaleX) /
          (clung.displayWidth * layers.clingers.scaleX),
      ]).toEqual([
        expect.closeTo(place.x + 30),
        expect.closeTo(place.y),
        expect.closeTo(daisy.turn),
        expect.closeTo(1, 1),
      ]);
    });

    it("is gone once it lands", async () => {
      const stage = await startStage();

      playTo(stage, flown({ id: "beanie" }), 500);

      expect(shownIn(stage, "flying")).toHaveLength(0);
    });
  });
});
