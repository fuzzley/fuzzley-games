import { paintCommands } from "@fz/phaser/paint";
import type { PaintCommand } from "@fz/phaser/shapes";
import { canvasTexture } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import type { DyeId } from "../../rules/catalog/dyes";
import { ROOM_THINGS } from "../../rules/catalog/room_things";
import { SPOT_IDS } from "../../rules/catalog/spots";
import type { Decor } from "../../rules/house/decor";
import { NO_TURN } from "../../rules/judge/judged";
import { BARE } from "../../rules/look/look";
import { referencePalette } from "../../testing/reference_palette";
import { imagesShown } from "../../testing/images_shown";
import { lookOf } from "../../testing/looks";
import { type ShortDecor, answerOf, decorOf } from "../../testing/rooms";
import {
  PICTURES,
  PLAIN_HOUSE,
  type Stage,
  lookOn,
  momentFrom,
  playTo,
  roomOn,
  startStage,
} from "../../testing/scene_shell";
import { tapIn } from "../../testing/taps";
import type { DyeInks } from "../../view/art/art_palette";
import { lightOf } from "../../view/art/room/lights";
import { SPOT_BOXES } from "../../view/art/room/plan";
import { ROOM_ART } from "../../view/art/room/room_art";
import { FEEL } from "../../view/moment/feel";
import type { Moment } from "../../view/moment/moment";
import { momentOf } from "../../view/moment/moment_of";
import { inksOf } from "../../view/stage/room_inks";
import { IN_ROOM, ON_STAGE } from "../../view/stage/stage_layout";
import type { OnStage } from "../../view/stage/stage_view";
import { type Fitted, fitted } from "../textures/textures";
import { ROOM_TEXTURES } from "./room_parts";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** The tapestry's drawing. */
const TAPESTRY = ROOM_ART.tapestry;

/** A parlor with a tapestry hung on its wall. */
const HUNG = {
  walls: "stripes",
  floor: "carpet",
  hanging: "tapestry",
} as const;

/** A parlor with a thing in every spot. */
const FILLED: ShortDecor = {
  walls: "stripes",
  floor: "boards",
  window: "roundWindow",
  hanging: "tapestry",
  above: "pendant",
  rug: "roundRug",
  big: "sofa",
  corner: "plant",
};

/** A room of Cotton white walls painted plain, and a floor of boards. */
const WHITE_WALLS: ShortDecor = {
  walls: { id: "paint", dye: "cotton" },
  floor: "boards",
};

/** The same room, a Cotton white window hung before its walls. */
const WHITE_WINDOW: ShortDecor = {
  ...WHITE_WALLS,
  window: { id: "squareWindow", dye: "cotton" },
};

/** Returns the moment a mirror hung in a parlor answers a tap in, in Full motion, popping its stars. */
function starsIn(decor: ShortDecor): Moment {
  return momentOf(
    {
      kind: "answer",
      room: "parlor",
      spot: "hanging",
      thing: "mirror",
      answer: answerOf("mirror"),
      lit: undefined,
    },
    tapIn(decor, decor),
    FEEL,
    "full",
  );
}

/** Returns the images the layer behind the fuzzball shows, in the order they are drawn. */
function behindOf(stage: Stage): GameObjects.Image[] {
  return imagesShown(stage.scene.layers.behind);
}

/**
 * Returns where a point of a drawing, in its own units, lands in the layer
 * of the image that shows it, the drawing fitted into the image's texture
 * at a scale: wherever its painted area lies about the point.
 */
function landsAt(
  image: GameObjects.Image,
  fit: Fitted,
  scale: number,
  [x, y]: readonly [number, number],
): readonly [number, number] {
  const point = image
    .getLocalTransformMatrix()
    .transformPoint(
      fit.x + x * scale - image.displayOriginX,
      fit.y + y * scale - image.displayOriginY,
    );
  return [point.x, point.y];
}

/** Describes the fill and the stroke a context was last handed to paint in. */
interface Inks {
  readonly fill: unknown;
  readonly stroke: unknown;
}

/** Returns the fill and the stroke a context was last handed to paint in. */
function inksIn(context: CanvasRenderingContext2D): Inks {
  return { fill: context.fillStyle, stroke: context.strokeStyle };
}

/** Returns the fill and the stroke the last of some commands paint in, painted on a canvas of their own. */
function paintedInks(commands: readonly PaintCommand[]): Inks {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) throw new Error("A canvas gives no 2D context.");
  paintCommands(context, commands);
  return inksIn(context);
}

/** Returns the fill and the stroke a stage's walls were last painted in. */
function wallInks(stage: Stage): Inks {
  const { key } = stage.scene.room.things.walls.image.texture;
  return inksIn(canvasTexture(stage.run.scene, key).getContext());
}

/** Returns the fill and the stroke plain painted walls are painted in, in a stage's palette, in some inks. */
function paintInks(stage: Stage, inks: DyeInks): Inks {
  return paintedInks(ROOM_ART.paint.draw(inks, stage.shell.colors));
}

/** Returns the inks a stage's walls are drawn in as the view works them out, the fuzzball's fur before them. */
function viewedWalls(stage: Stage, decor: Decor): DyeInks {
  const { colors, shown } = stage.shell;
  return inksOf(decor.walls, "walls", {
    decor,
    palette: colors,
    fur: colors.dyes[shown.look.dye].main,
  });
}

describe("a room on the stage", () => {
  it("draws a room's things in their spots, back to front, as the fuzzball stands small in it", async () => {
    const stage = await startStage((shell) => {
      shell.shown = roomOn("parlor", FILLED);
    });

    const { things } = stage.scene.room;
    expect(behindOf(stage)).toEqual(SPOT_IDS.map((spot) => things[spot].image));
  });

  it("paints each of a room's things into a texture of its own", async () => {
    const stage = await startStage((shell) => {
      shell.shown = roomOn("parlor", FILLED);
    });

    const keys = behindOf(stage).map((image) => image.texture.key);
    expect(new Set(keys).size).toBe(SPOT_IDS.length);
  });

  it("hides the backdrop while a room stands behind the fuzzball", async () => {
    const stage = await startStage((shell) => {
      shell.shown = roomOn("parlor", HUNG);
    });

    expect(stage.scene.parts.backdrop.image.visible).toBe(false);
  });

  it("stands the fuzzball at 42% in a room being decorated, below the stage's ground", async () => {
    const stage = await startStage((shell) => {
      shell.shown = roomOn("parlor", HUNG);
    });

    const { stage: square, unit } = stage.shell.view().layout;
    const doll = stage.scene.layers.shadow;
    expect([
      doll.scaleX / unit,
      (doll.y - square.y - square.height / 2) / unit,
    ]).toEqual([
      expect.closeTo(IN_ROOM.scale),
      expect.closeTo(
        ON_STAGE.ground +
          IN_ROOM.drop +
          IN_ROOM.scale * (ON_STAGE.standing - ON_STAGE.ground),
      ),
    ]);
  });

  it("draws the room a look stands in, as it is decorated", async () => {
    const stage = await startStage((shell) => {
      shell.shown = lookOn(
        { backdrop: "room:parlor" },
        {
          ...PLAIN_HOUSE,
          parlor: decorOf({ walls: "stripes", floor: "carpet", rug: "mat" }),
        },
      );
    });

    expect(behindOf(stage)).toHaveLength(3);
  });

  it("draws the room a moment shows, as it shows it", async () => {
    const stage = await startStage((shell) => {
      shell.shown = roomOn("parlor", { walls: "stripes", floor: "carpet" });
    });
    const decorated: Moment = {
      ...HOP,
      shows: [
        {
          atMs: 0,
          look: BARE,
          decor: decorOf({ walls: "stripes", floor: "carpet", big: "clock" }),
        },
      ],
    };

    playTo(stage, decorated, 32);

    expect(behindOf(stage)).toHaveLength(3);
  });

  it("draws none of a room's things until the house's drawings have loaded", async () => {
    const stage = await startStage((shell) => {
      shell.shown = roomOn("parlor", { walls: "stripes", floor: "carpet" });
      shell.drawings = { ...PICTURES, roomArt: undefined };
    });

    expect(behindOf(stage)).toHaveLength(0);
  });

  it("turns a room's thing about the point its moment turns it about", async () => {
    const stage = await startStage((shell) => {
      shell.shown = roomOn("parlor", HUNG);
    });
    const swung: Moment = {
      ...HOP,
      shows: [{ atMs: 0, look: BARE, decor: decorOf(HUNG) }],
      spots: {
        hanging: {
          about: "top",
          keys: { turn: [{ atMs: 0, ms: 0, to: 90, easing: "linear" }] },
        },
      },
    };

    playTo(stage, swung, 16);

    // The tapestry's middle, 48 units below the top of its spot, swung a
    // quarter turn about that top, in the dye it comes in.
    const [x, y] = TAPESTRY.view;
    const { colors } = stage.shell;
    const { unit } = stage.shell.view().layout;
    const dye = colors.dyes[ROOM_THINGS.tapestry.dye];
    const fit = fitted(TAPESTRY.draw(dye, colors), unit);
    expect(
      landsAt(stage.scene.room.things.hanging.image, fit, unit, [x, y]),
    ).toEqual([
      expect.closeTo(x - (y - SPOT_BOXES.hanging.y)),
      expect.closeTo(SPOT_BOXES.hanging.y),
    ]);
  });

  describe("its walls and its floor", () => {
    it("are painted in their dye where nothing pale stands before them", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("bath", WHITE_WALLS);
      });

      expect(wallInks(stage)).toEqual(
        paintInks(stage, stage.shell.colors.dyes.cotton),
      );
    });

    it("are painted a tone deeper in a light palette behind a pale thing before them, as the view deepens them", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("bath", WHITE_WINDOW);
      });

      const deeper = viewedWalls(stage, decorOf(WHITE_WINDOW));
      expect({
        deepened: deeper !== stage.shell.colors.dyes.cotton,
        inks: wallInks(stage),
      }).toEqual({ deepened: true, inks: paintInks(stage, deeper) });
    });

    it("are painted again a tone deeper as a pale thing comes to stand before them", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("bath", WHITE_WALLS);
      });

      stage.shell.shown = roomOn("bath", WHITE_WINDOW);
      stage.run.advance(16);

      expect(wallInks(stage)).toEqual(
        paintInks(stage, viewedWalls(stage, decorOf(WHITE_WINDOW))),
      );
    });

    it("are painted again a tone deeper as the fuzzball's fur is dyed pale", async () => {
      const standing = roomOn("bath", WHITE_WALLS);
      const stage = await startStage((shell) => {
        shell.shown = standing;
      });

      stage.shell.shown = { ...standing, look: lookOf({ dye: "cotton" }) };
      stage.run.advance(16);

      expect(wallInks(stage)).toEqual(
        paintInks(stage, viewedWalls(stage, decorOf(WHITE_WALLS))),
      );
    });

    it("are painted again a tone deeper as the palette turns light", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("bath", WHITE_WINDOW);
        shell.colors = referencePalette("dark");
      });

      stage.shell.colors = referencePalette("light");
      stage.run.advance(16);

      expect(wallInks(stage)).toEqual(
        paintInks(stage, viewedWalls(stage, decorOf(WHITE_WINDOW))),
      );
    });

    it("are painted a tone deeper in a light palette behind the fuzzball's pale fur", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("bath", WHITE_WALLS, { dye: "cotton" });
      });

      const deeper = viewedWalls(stage, decorOf(WHITE_WALLS));
      expect({
        deepened: deeper !== stage.shell.colors.dyes.cotton,
        inks: wallInks(stage),
      }).toEqual({ deepened: true, inks: paintInks(stage, deeper) });
    });
  });

  describe("as a moment moves its things", () => {
    /** A parlor with a sofa. */
    const SOFA: ShortDecor = { walls: "stripes", floor: "boards", big: "sofa" };

    /** The same parlor with a bookshelf where its sofa was. */
    const BOOKSHELF: ShortDecor = { ...SOFA, big: "bookshelf" };

    it("drops furniture into its spot from above, fading in, as it lands", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", BOOKSHELF);
      });
      const landing = momentOf(
        {
          kind: "place",
          room: "parlor",
          spot: "big",
          was: { id: "sofa" },
          is: { id: "bookshelf" },
          wishes: NO_TURN,
        },
        tapIn(SOFA, BOOKSHELF),
        FEEL,
        "full",
      );

      playTo(stage, landing, FEEL.pressMs + FEEL.landFadeInMs / 2);

      const { y, fade } = stage.scene.frame.spots.big;
      const { image } = stage.scene.room.things.big;
      expect([y < 0 && fade > 0, image.y, image.alpha]).toEqual([
        true,
        expect.closeTo(ROOM_ART.bookshelf.view[1] + y),
        expect.closeTo(1 - fade),
      ]);
    });

    it("bounces a thing on its base as it answers a tap", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", SOFA);
      });
      const bounce = momentOf(
        {
          kind: "answer",
          room: "parlor",
          spot: "big",
          thing: "sofa",
          answer: answerOf("sofa"),
          lit: undefined,
        },
        tapIn(SOFA, SOFA),
        FEEL,
        "full",
      );

      playTo(stage, bounce, FEEL.bounceMs / 4);

      const { squash, widen } = stage.scene.frame.spots.big;
      const { image } = stage.scene.room.things.big;
      const { unit } = stage.shell.view().layout;
      const box = SPOT_BOXES.big;
      expect([
        squash !== 1,
        image.y,
        image.scaleY * unit,
        image.scaleX * unit,
      ]).toEqual([
        true,
        box.y + box.height,
        expect.closeTo(squash),
        expect.closeTo(widen),
      ]);
    });
  });

  describe("a lit lamp's light", () => {
    /** A parlor with a hanging lamp, its light off. */
    const DARK: ShortDecor = {
      walls: "stripes",
      floor: "boards",
      above: "pendant",
    };

    /** The same parlor, the hanging lamp lit. */
    const LIT: ShortDecor = { ...DARK, above: { id: "pendant", lit: true } };

    /** Returns the moment the hanging lamp answers a tap in, in Full motion, switching its light. */
    function switched(was: ShortDecor, is: ShortDecor, lit: boolean): Moment {
      return momentOf(
        {
          kind: "answer",
          room: "parlor",
          spot: "above",
          thing: "pendant",
          answer: answerOf("pendant"),
          lit,
        },
        tapIn(was, is),
        FEEL,
        "full",
      );
    }

    it("lies behind the lamp, over every thing behind it", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", LIT);
      });

      const { things, lights } = stage.scene.room;
      expect(behindOf(stage)).toEqual([
        things.walls.image,
        things.floor.image,
        lights.above.image,
        things.above.image,
      ]);
    });

    it("is painted from the view's lightOf(), where the light falls", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", LIT);
      });

      const [lx, ly, wide] = answerOf("pendant").light ?? [0, 0, 0];
      const [cx, cy, half] = ROOM_ART.pendant.view;
      const { unit } = stage.shell.view().layout;
      const fit = fitted(
        lightOf(ROOM_ART.pendant.view, [lx, ly, wide], stage.shell.colors),
        unit,
      );
      const { image } = stage.scene.room.lights.above;
      const texture = canvasTexture(stage.run.scene, image.texture.key);
      expect([
        texture.width,
        texture.height,
        ...landsAt(image, fit, unit, [cx + lx * half, cy + ly * half]),
      ]).toEqual([
        fit.width,
        fit.height,
        expect.closeTo(cx + lx * half),
        expect.closeTo(cy + ly * half),
      ]);
    });

    it("is none while the lamp is off", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", DARK);
      });

      expect(stage.scene.room.lights.above.image.visible).toBe(false);
    });

    it.each([
      ["a backdrop takes the room's place", lookOn({ backdrop: "beach" })],
      ["the stage leaves for another room", roomOn("bath", DARK)],
    ])("goes as %s", async (_, shown) => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", LIT);
      });

      stage.shell.shown = shown;
      stage.run.advance(16);

      expect(stage.scene.room.lights.above.image.visible).toBe(false);
    });

    it("is none from a thing that has no light to cast", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", {
          ...DARK,
          walls: { id: "stripes", lit: true },
        });
      });

      expect(stage.scene.room.lights.walls.image.visible).toBe(false);
    });

    it("comes on at once as a tap switches the lamp on", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", DARK);
      });

      playTo(stage, switched(DARK, LIT, true), 0);

      expect(stage.scene.room.lights.above.image.visible).toBe(true);
    });

    it("goes out at once as a tap switches the lamp off", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", LIT);
      });

      playTo(stage, switched(LIT, DARK, false), 0);

      expect(stage.scene.room.lights.above.image.visible).toBe(false);
    });

    it("stays where it falls as the lamp swings", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", LIT);
      });

      playTo(stage, switched(LIT, LIT, true), FEEL.swingMs / 8);

      const { lights, things } = stage.scene.room;
      const { image } = lights.above;
      expect([
        things.above.image.angle !== 0,
        image.x,
        image.y,
        image.angle,
      ]).toEqual([true, 0, 0, 0]);
    });
  });

  describe("as the backdrop behind a dressed fuzzball", () => {
    /** A parlor of Cotton white walls, its hanging lamp lit. */
    const PARLOR: Decor = decorOf({
      walls: { id: "paint", dye: "cotton" },
      floor: "boards",
      big: "sofa",
      above: { id: "pendant", lit: true },
    });

    /** The house, its parlor decorated as {@link PARLOR}. */
    const HOUSE = { ...PLAIN_HOUSE, parlor: PARLOR };

    /** A dressed look standing in the parlor, its fur dyed as given. */
    function dressedIn(dye: DyeId = "blue"): OnStage {
      return lookOn({ hat: "beanie", dye, backdrop: "room:parlor" }, HOUSE);
    }

    it("draws the room as the house keeps it, its lamp lit", async () => {
      const stage = await startStage((shell) => {
        shell.shown = dressedIn();
      });

      const { things, lights } = stage.scene.room;
      expect(behindOf(stage)).toEqual([
        things.walls.image,
        things.floor.image,
        lights.above.image,
        things.above.image,
        things.big.image,
      ]);
    });

    it("stands the fuzzball at 80% before it, on the stage's ground", async () => {
      const stage = await startStage((shell) => {
        shell.shown = dressedIn();
      });

      const { stage: square, unit } = stage.shell.view().layout;
      const doll = stage.scene.layers.shadow;
      expect([
        doll.scaleX / unit,
        (doll.y - square.y - square.height / 2) / unit,
      ]).toEqual([
        expect.closeTo(ON_STAGE.scale),
        expect.closeTo(
          ON_STAGE.ground +
            ON_STAGE.scale * (ON_STAGE.standing - ON_STAGE.ground),
        ),
      ]);
    });

    it("paints its walls a tone deeper in a light palette behind the fuzzball's pale fur", async () => {
      const stage = await startStage((shell) => {
        shell.shown = dressedIn("cotton");
      });

      const deeper = viewedWalls(stage, PARLOR);
      expect({
        deepened: deeper !== stage.shell.colors.dyes.cotton,
        inks: wallInks(stage),
      }).toEqual({ deepened: true, inks: paintInks(stage, deeper) });
    });

    it("paints none of the room again as Dress up stands the fuzzball before it", async () => {
      const stage = await startStage((shell) => {
        shell.shown = {
          kind: "room",
          room: "parlor",
          decor: PARLOR,
          look: lookOf({ hat: "beanie" }),
        };
      });
      const paint = vi.spyOn(stage.scene.partTextures, "paint");

      stage.shell.shown = dressedIn();
      stage.run.advance(16);

      expect(
        paint.mock.calls
          .map(([name]) => name)
          .filter((name) => name.startsWith(ROOM_TEXTURES)),
      ).toEqual([]);
    });
  });

  describe("as the stage leaves it", () => {
    /** A parlor with a hanging lamp lit and a mirror that pops stars. */
    const STARRY: ShortDecor = {
      walls: "stripes",
      floor: "boards",
      hanging: "mirror",
      above: { id: "pendant", lit: true },
    };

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

    it("leaves each texture of its things and its lights a pixel of nothing as a backdrop stands there instead", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", STARRY);
      });
      const keys = behindOf(stage).map((image) => image.texture.key);

      stage.shell.shown = lookOn({ backdrop: "snow" });
      stage.run.advance(16);

      expect(sizesOf(stage, keys)).toEqual(keys.map(() => [1, 1]));
    });

    it("leaves the texture of what flew from its things a pixel of nothing", async () => {
      const stage = await startStage((shell) => {
        shell.shown = roomOn("parlor", STARRY);
      });
      playTo(stage, starsIn(STARRY), 200);
      const keys = imagesShown(stage.scene.layers.roomEffects).map(
        (image) => image.texture.key,
      );

      stage.shell.playing = null;
      stage.shell.shown = lookOn({ backdrop: "snow" });
      stage.run.advance(16);

      expect({ some: keys.length > 0, sizes: sizesOf(stage, keys) }).toEqual({
        some: true,
        sizes: keys.map(() => [1, 1]),
      });
    });

    it("holds none of its textures as the fuzzball stands small in another room", async () => {
      const left = await startStage((shell) => {
        shell.shown = roomOn("parlor", FILLED);
      });
      const fresh = await startStage((shell) => {
        shell.shown = roomOn("bath", STARRY);
      });

      left.shell.shown = roomOn("bath", STARRY);
      left.run.advance(16);

      expect(left.scene.partTextures.count).toBe(
        fresh.scene.partTextures.count,
      );
    });
  });
});
