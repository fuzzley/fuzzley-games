import { imagesIn, watchUploads } from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import { GameObjects, Textures } from "phaser";
import { ART_PALETTE } from "../testing/art_frames";
import {
  BOARD,
  CANVAS,
  DARK,
  WIDER,
  layersOf,
  metricsOf,
  objectsHeldBy,
  onCanvas,
  reshaping,
  shown,
  startBoard,
  withDeck,
  zonesFor,
} from "../testing/belt_board";
import {
  KEEPER,
  PICTURE_TORUS,
  fieldFrom,
  placeRock,
} from "../testing/field_picture";
import {
  DECK_FRAMES,
  FRAMES,
  PICTURE_FRAMES,
  atlasFrames,
  deckFrames,
} from "../view/art/art";
import {
  isFine,
  rockFrame,
  rockFrames,
  rockPictures,
} from "../view/art/rocks/rock_art";
import { MOST_BAKED_UNIT, bakedScale } from "../view/art/shapes";
import type { BeltPalette } from "../view/colors/palette";
import { farLight } from "../view/colors/rock_light";
import type { FieldMetrics } from "../view/field/field_metrics";
import { LAYERS, LAYER_CAMERAS } from "../view/field/layers";
import { ATLAS, DECK_ATLAS, ROCK_ATLAS, ROCK_NORMALS } from "./atlas";
import type { BeltScene } from "./belt_scene";

/** Describes how the scene lights the rocks: its ambient, and where its field's light stands and how strong it is. */
interface Lighting {
  readonly on: boolean;
  readonly ambient: readonly number[];
  readonly light: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly radius: number;
    readonly intensity: number;
  } | null;
}

/** Returns how a scene lights the rocks: by every light it has but a held hit's flash. */
function lightingOf(scene: BeltScene): Lighting {
  const { ambientColor, active, lights } = scene.lights;
  const [sun, ...others] = lights.filter(
    (light) =>
      !scene.kit.rocks.flashes.includes(light) &&
      light !== scene.kit.blasts.light &&
      light !== scene.kit.blasts.beyond &&
      light !== scene.kit.podGlow.light &&
      light !== scene.kit.podGlow.beyond,
  );
  return {
    on: active,
    ambient: [ambientColor.r, ambientColor.g, ambientColor.b],
    light:
      sun && others.length === 0
        ? {
            x: sun.x,
            y: sun.y,
            z: sun.z,
            radius: sun.radius,
            intensity: sun.intensity,
          }
        : null,
  };
}

/** Returns how a palette's light lights the rocks of a field laid out in its metrics. */
function lightingWanted(palette: BeltPalette, metrics: FieldMetrics): Lighting {
  const { ambient, intensity } = palette.rockLight;
  return {
    on: true,
    ambient: [ambient, ambient, ambient],
    light: { ...farLight(metrics, palette.rockLight), intensity },
  };
}

/** Returns the frames of the images in the scene's layers that keep a size or an origin their frame no longer has. */
function staleFrames(scene: BeltScene): readonly string[] {
  return imagesIn(scene)
    .filter(
      (image) =>
        image.width !== image.frame.width ||
        image.displayOriginX !== image.originX * image.frame.width,
    )
    .map((image) => image.frame.name);
}

describe("the cameras", () => {
  it("point the field's at the field, showing the canvas's own pixels", async () => {
    const { shell, scene } = await startBoard();
    const metrics = metricsOf(shell);

    const camera = scene.cameras.main;

    expect([
      camera.x,
      camera.y,
      camera.width,
      camera.height,
      camera.scrollX,
      camera.scrollY,
    ]).toEqual([
      metrics.x,
      metrics.y,
      metrics.width,
      metrics.height,
      metrics.x,
      metrics.y,
    ]);
  });

  it("draw the frame and the deck with a camera over the whole canvas", async () => {
    const { scene } = await startBoard();

    const camera = scene.kit.deckCamera;

    expect([camera.x, camera.y, camera.width, camera.height]).toEqual([
      0,
      0,
      CANVAS.width,
      CANVAS.height,
    ]);
  });

  it("draw each layer by the camera layers.ts names for it, and by no other", async () => {
    const { scene } = await startBoard();
    const field = scene.cameras.main.id;
    const deck = scene.kit.deckCamera.id;

    const seen = [...layersOf(scene)].map(([name, layer]) => [
      name,
      (layer.cameraFilter & field) === 0,
      (layer.cameraFilter & deck) === 0,
    ]);

    expect(seen).toEqual(
      LAYERS.map((name) => [
        name,
        LAYER_CAMERAS[name] === "field",
        LAYER_CAMERAS[name] === "deck",
      ]),
    );
  });

  it("hold every object in a layer, none outside one, which both would draw", async () => {
    const { scene } = await startBoard();

    const loose = scene.children
      .getChildren()
      .filter((object) => !(object instanceof GameObjects.Layer));

    expect(loose).toEqual([]);
  });

  it("fill the field with its color", async () => {
    const { scene } = await startBoard();

    expect(scene.cameras.main.backgroundColor.color).toBe(ART_PALETTE.field);
  });
});

describe("baking", () => {
  /**
   * A canvas a little wider than the spec's, on which the field's unit, 10
   * and a fraction device pixels, grows by less than one.
   */
  const NUDGED = { width: 805, height: CANVAS.height } as const;

  /** A lodestone's frame, wider with its fine marks, as its field reaches past it. */
  const LODESTONE = rockFrame({ kind: "lodestone", size: "large", outline: 0 });

  /** Returns how wide a lodestone's frame is baked at 32 device pixels a unit, four to a CSS pixel, with its fine marks or without. */
  function lodestoneWidth(fine: boolean): number {
    const frame = rockFrames(
      ART_PALETTE,
      { unit: MOST_BAKED_UNIT, pixelRatio: 4 },
      fine,
    ).find(({ ink }) => ink.name === LODESTONE);
    return frame?.ink.width ?? 0;
  }

  /** A canvas four times the spec's each way. */
  const FOURFOLD = {
    width: CANVAS.width * 4,
    height: CANVAS.height * 4,
  } as const;

  /**
   * The widths of a window dragged wider, a frame each, its field's unit
   * passing 11 device pixels only at the last.
   */
  const DRAGGED = [805, 812, 818, 836] as const;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("bakes the atlas as it is created", async () => {
    const { shell } = await startBoard();

    expect(shell.bakes).toHaveLength(1);
  });

  it("draws the field's art at its unit, zoomed from the atlas baked at its whole device pixels", async () => {
    const { shell, scene } = await startBoard();
    // The spec's canvas lays the field out at 10 and a fraction device pixels
    // a unit.
    const { unit } = metricsOf(shell);

    const keeper = scene.kit.rocks.bodies.find(
      (body) => body.images[0]?.visible,
    );

    expect(keeper?.images[0]?.scale).toBe(unit / Math.floor(unit));
  });

  it("draws the field's art at its unit, scaled up from the atlas baked at most at its largest", async () => {
    const big = { width: 3200, height: 1900 };
    const { shell, scene } = await startBoard(undefined, big);
    const metrics = metricsOf(shell, big);

    const keeper = scene.kit.rocks.bodies.find(
      (body) => body.images[0]?.visible,
    );

    expect(keeper?.images[0]?.scale).toBeCloseTo(
      metrics.unit / MOST_BAKED_UNIT,
      9,
    );
  });

  it("bakes nothing again as the canvas grows by less than a device pixel of the unit", async () => {
    const { shell, run } = await startBoard();

    run.game.scale.resize(NUDGED.width, NUDGED.height);
    run.advance(16);

    expect(shell.bakes).toHaveLength(1);
  });

  it("bakes the atlas again once in a drag that takes the unit past a device pixel", async () => {
    const { shell, run } = await startBoard();

    for (const width of DRAGGED) {
      run.game.scale.resize(width, CANVAS.height);
      run.advance(16);
    }

    expect(shell.bakes).toHaveLength(2);
  });

  it("bakes both atlases again at a new pixel ratio, its unit's whole device pixels the same", async () => {
    const { shell, run, scene } = await startBoard();

    // As a browser zoomed in has it: the canvas as many device pixels, each
    // CSS pixel two of them, which leaves the unit 10 and a fraction.
    run.game.scale.setZoom(1 / 2);
    run.advance(16);

    const knob = deckFrames(2).find((frame) => frame.name === DECK_FRAMES.knob);
    expect([
      shell.bakes.length,
      scene.textures.getFrame(DECK_ATLAS, DECK_FRAMES.knob).width,
    ]).toEqual([2, knob?.width]);
  });

  it("bakes nothing again as the screen turns and the field takes its new shape, its unit the same", async () => {
    const { shell, run } = await startBoard(reshaping);
    const bakes = shell.bakes.length;

    run.game.scale.resize(CANVAS.height, CANVAS.width);
    run.advance(16);

    expect(shell.bakes).toHaveLength(bakes);
  });

  it("encodes none of How to play's pictures as it bakes the atlas", async () => {
    const encode = vi.spyOn(Textures.TextureManager.prototype, "getBase64");
    const { shell, run } = await startBoard();
    shell.colors = DARK;

    run.advance(16);

    expect(encode).not.toHaveBeenCalled();
  });

  it("encodes How to play's pictures of the atlas, and draws the rocks' lit, as the shell asks for them", async () => {
    const { shell, scene } = await startBoard();
    const baked = (frame: string): string =>
      scene.textures.getBase64(ATLAS, frame);
    const metrics = metricsOf(shell);

    const pictures = shell.askPictures();

    expect([
      pictures.rocks.iron,
      pictures.pickups.shield,
      pictures.stray,
      pictures.comet,
    ]).toEqual([
      rockPictures(ART_PALETTE, bakedScale(metrics), isFine(metrics)).iron,
      baked(PICTURE_FRAMES.pickups.shield),
      baked(PICTURE_FRAMES.stray),
      baked(PICTURE_FRAMES.comet),
    ]);
  });

  it("keeps How to play's pictures until it bakes the atlas again", async () => {
    const { shell, run } = await startBoard();
    const asked = shell.askPictures();
    run.advance(16);

    const again = shell.askPictures();

    expect(again).toBe(asked);
  });

  it("encodes How to play's pictures anew once it has baked the atlas again", async () => {
    const { shell, run } = await startBoard();
    const asked = shell.askPictures();
    run.game.scale.resize(WIDER.width, WIDER.height);
    run.advance(16);

    const again = shell.askPictures();

    expect(again).not.toEqual(asked);
  });

  it("draws How to play's rock pictures anew in a new palette", async () => {
    const { shell, run } = await startBoard();
    shell.colors = DARK;
    run.advance(16);
    const metrics = metricsOf(shell);

    const pictures = shell.askPictures();

    expect(pictures.rocks.iron).toBe(
      rockPictures(DARK, bakedScale(metrics), isFine(metrics)).iron,
    );
  });

  it("bakes the atlas again in a new palette, and fills the field with it", async () => {
    const { shell, run, scene } = await startBoard();
    shell.colors = DARK;

    run.advance(16);

    expect([
      shell.bakes.length,
      scene.cameras.main.backgroundColor.color,
    ]).toEqual([2, DARK.field]);
  });

  it("bakes the atlas again at a new unit", async () => {
    const { shell, run, scene } = await startBoard();

    run.game.scale.resize(WIDER.width, WIDER.height);
    run.advance(16);

    const metrics = metricsOf(shell, WIDER);
    const art = atlasFrames(
      ART_PALETTE,
      bakedScale(metrics),
      isFine(metrics),
    ).find((frame) => frame.name === FRAMES.bubble);
    expect(scene.textures.getFrame(ATLAS, FRAMES.bubble).width).toBe(
      art?.width,
    );
  });

  it.each([
    ["as it is created", CANVAS],
    ["again at a new unit", WIDER],
  ] as const)(
    "bakes the rocks' normal map %s, its frames where the rocks' atlas has them, and has the atlas read it",
    async (_, canvas) => {
      const { shell, run, scene } = await startBoard();
      run.game.scale.resize(canvas.width, canvas.height);
      run.advance(16);
      const name = rockFrame({ kind: "iron", size: "large", outline: 2 });
      const placeOf = (key: string): readonly number[] => {
        const { cutX, cutY, cutWidth, cutHeight } = scene.textures.getFrame(
          key,
          name,
        );
        return [cutX, cutY, cutWidth, cutHeight];
      };

      const metrics = metricsOf(shell, canvas);
      const ink = rockFrames(
        ART_PALETTE,
        bakedScale(metrics),
        isFine(metrics),
      ).find((frame) => frame.ink.name === name)?.ink;

      expect({
        read: scene.textures.get(ROCK_ATLAS).getDataSourceImage(),
        place: placeOf(ROCK_NORMALS),
        width: placeOf(ROCK_ATLAS)[2],
      }).toEqual({
        read: scene.textures.get(ROCK_NORMALS).getSourceImage(),
        place: placeOf(ROCK_ATLAS),
        width: ink?.width,
      });
    },
  );

  it("uploads the rocks' normal map twice as it bakes it again at a new unit: its own, and as the rocks' atlas's", async () => {
    const { run, scene } = await startBoard();
    const normals = scene.textures.get(ROCK_NORMALS).getSourceImage();
    let uploads = 0;
    watchUploads(scene, (canvas) => {
      if (canvas === normals) uploads += 1;
    });

    run.game.scale.resize(WIDER.width, WIDER.height);
    run.advance(16);

    expect(uploads).toBe(2);
  });

  it("bakes a rock's fine marks by the field's own unit, past the most its atlas is baked at", async () => {
    // Four times the spec's canvas at four device pixels to a CSS pixel: a
    // unit of 10 CSS pixels and more, baked at 32 device pixels, 8 of them.
    const { run, scene } = await startBoard(undefined, FOURFOLD);
    run.game.scale.setZoom(1 / 4);
    run.advance(16);

    expect({
      baked: scene.textures.getFrame(ROCK_ATLAS, LODESTONE).cutWidth,
      widerFine: lodestoneWidth(true) > lodestoneWidth(false),
    }).toEqual({ baked: lodestoneWidth(true), widerFine: true });
  });

  it("bakes the rocks again without their fine marks as the field's unit falls under 10 CSS pixels, its atlas's unit the same", async () => {
    const { shell, run, scene } = await startBoard(undefined, FOURFOLD);
    run.game.scale.setZoom(1 / 4);
    run.advance(16);
    const bakes = shell.bakes.length;

    run.game.scale.resize(FOURFOLD.width * 0.9, FOURFOLD.height * 0.9);
    run.advance(16);

    expect({
      bakes: shell.bakes.length,
      baked: scene.textures.getFrame(ROCK_ATLAS, LODESTONE).cutWidth,
    }).toEqual({ bakes: bakes + 1, baked: lodestoneWidth(false) });
  });

  it("has every image take up its frame anew at a new unit", async () => {
    const { shell, run, scene } = await startBoard();
    placeRock(shell.field, "large", 30, 20);
    run.advance(16);

    run.game.scale.resize(WIDER.width, WIDER.height);
    run.advance(16);

    expect(staleFrames(scene)).toEqual([]);
  });

  it("has a copy that hid as the field baked again take up its frame anew as it shows", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "large", 0, 20);
    run.advance(16);
    Object.assign(rock, { x: 30, lastX: 30 });
    run.advance(16);
    run.game.scale.resize(WIDER.width, WIDER.height);
    run.advance(16);

    Object.assign(rock, { x: 0, lastX: 0 });
    run.advance(16);

    expect(staleFrames(scene)).toEqual([]);
  });

  it("lays the field out again on a canvas of a new size, and tells the shell", async () => {
    const { shell, run, scene } = await startBoard();

    run.game.scale.resize(WIDER.width, WIDER.height);
    run.advance(16);

    const metrics = metricsOf(shell, WIDER);
    const { main } = scene.cameras;
    const deck = scene.kit.deckCamera;
    expect({
      field: [main.x, main.y, main.width, main.height],
      deck: [deck.width, deck.height],
      told: shell.layouts.at(-1),
    }).toEqual({
      field: [metrics.x, metrics.y, metrics.width, metrics.height],
      deck: [WIDER.width, WIDER.height],
      told: {
        viewport: viewport(WIDER.width, WIDER.height),
        torus: shell.field.torus,
        metrics,
        deck: null,
      },
    });
  });

  it("lays the field out again for a new board, and tells the shell", async () => {
    const { shell, run, scene } = await startBoard();
    shell.setting = { ...BOARD, marginCss: 24 };

    run.advance(16);

    const metrics = metricsOf(shell);
    expect([
      shell.layouts.length,
      shell.layouts.at(-1)?.metrics,
      scene.cameras.main.x,
    ]).toEqual([2, metrics, metrics.x]);
  });

  it("tells the shell where the deck's zones lie", async () => {
    const { shell } = await startBoard(withDeck);

    expect(shell.layouts.at(-1)?.deck).toEqual(zonesFor(shell));
  });
});

describe("rock lighting", () => {
  it("lights the rocks with the palette's light, far off along its way, over its ambient", async () => {
    const { shell, scene } = await startBoard();

    expect(lightingOf(scene)).toEqual(
      lightingWanted(ART_PALETTE, metricsOf(shell)),
    );
  });

  it("lights the rocks anew in a new palette", async () => {
    const { shell, run, scene } = await startBoard();
    shell.colors = DARK;

    run.advance(16);

    expect(lightingOf(scene)).toEqual(lightingWanted(DARK, metricsOf(shell)));
  });

  it("moves the field's light with the field on a canvas of a new size", async () => {
    const { shell, run, scene } = await startBoard();

    run.game.scale.resize(WIDER.width, WIDER.height);
    run.advance(16);

    expect(lightingOf(scene)).toEqual(
      lightingWanted(ART_PALETTE, metricsOf(shell, WIDER)),
    );
  });
});

describe("a new field", () => {
  it("makes no game object in a frame of play", async () => {
    const { run, scene } = await startBoard();
    const before = objectsHeldBy(scene);

    run.advance(500);

    expect(objectsHeldBy(scene)).toBe(before);
  });

  it("makes the images a field of more rock slots needs as it is shown", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field = fieldFrom(KEEPER, { cap: 60 });

    run.advance(16);

    expect(scene.kit.rocks.bodies).toHaveLength(60);
  });

  it.each([
    ["narrower", { width: 60, height: PICTURE_TORUS.height }],
    ["taller", { width: PICTURE_TORUS.width, height: 48 }],
  ])("lays a field of a new size out anew: %s", async (_, torus) => {
    const { shell, run } = await startBoard();
    shell.field = fieldFrom(KEEPER, { torus });

    run.advance(16);

    const told = shell.layouts.at(-1);
    expect({ torus: told?.torus, metrics: told?.metrics }).toEqual({
      torus,
      metrics: metricsOf(shell),
    });
  });

  it("keeps the layout for a field of the last's size", async () => {
    const { shell, run } = await startBoard();
    shell.field = fieldFrom(KEEPER, { torus: { ...PICTURE_TORUS } });

    run.advance(16);

    expect(shell.layouts).toHaveLength(1);
  });

  it("draws a rock of the new field's in the place of the last's", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field = fieldFrom([".........L"]);

    run.advance(16);

    const drawn = scene.kit.rocks.bodies.filter(
      (body) => body.images[0]?.visible,
    );
    expect(drawn.map((body) => shown(body)[0])).toEqual([
      onCanvas(metricsOf(shell), 38, 2),
    ]);
  });
});
