import { cssHex } from "@fz/phaser/color";
import { canvasTexture, watchUploads } from "@fz/phaser/testing";
import { GameObjects, Textures } from "phaser";
import { nextPilot } from "../../../rules/ship/pilots";
import { MOST_CREW, STATIC_MOST } from "../../../rules/tuning";
import {
  DARK,
  MIDDLE,
  SHELL_FONT,
  WIDER,
  layersOf,
  metricsOf,
  onCanvas,
  pointsZoomOf,
  startBoard,
  stepping,
  stillness,
} from "../../../testing/belt_board";
import {
  KEEPER,
  fieldFrom,
  placeStray,
  shipOf,
} from "../../../testing/field_picture";
import { falling } from "../../../testing/numbers";
import {
  PEN_STEPS,
  POINTS_TEXT,
  type PointsLettering,
  layOutPoints,
  letteringUnit,
  packPoints,
  pointsLayout,
} from "../../../view/art/fx/points_art";
import { bakedScale } from "../../../view/art/shapes";
import { MOST_POINTS_CHARACTERS } from "../../../view/effects/flourishes/flourish";
import { POINTS_MS } from "../../../view/effects/flourishes/timing";
import type { BeltScene } from "../../belt_scene";
import { POINTS_ATLAS } from "../../points_atlas";
import { overTime, pointsShown } from "../../testing/flourish_helpers";
import { POINTS_SHEET, type Scored } from "./points_painter";

describe("the points", () => {
  /** A canvas on which the field's unit passes the cap the atlas is baked under. */
  const ROOMY = { width: 3000, height: 1500 } as const;

  /** Returns the points a spec scored first, the first a scene shows. */
  function firstScored(scene: BeltScene): Scored {
    const [scored] = scene.kit.points.scored.all;
    if (!scored) throw new Error("No points to show.");
    return scored;
  }

  /** Returns how the scene last lettered the points. */
  function letteringOf(scene: BeltScene): PointsLettering {
    const { lettering } = scene.kit.points;
    if (!lettering) throw new Error("The points aren't lettered.");
    return lettering;
  }

  /** Returns the sheet each label of points is stamped on. */
  function sheetOf(scene: BeltScene): Textures.DynamicTexture {
    const sheet = scene.textures.get(POINTS_SHEET);
    if (!(sheet instanceof Textures.DynamicTexture)) {
      throw new Error("No sheet for the points.");
    }
    return sheet;
  }

  /** Records each frame of the points' atlas stamped on the sheet from now on, and where. */
  function recordStamps(scene: BeltScene): readonly Stamp[] {
    const sheet = sheetOf(scene);
    const stamp = sheet.stamp.bind(sheet);
    const stamps: Stamp[] = [];
    sheet.stamp = (key, frame, x = 0, y = 0, config) => {
      stamps.push({ frame: `${key}/${String(frame)}`, x, y });
      return stamp(key, frame, x, y, config);
    };
    return stamps;
  }

  /**
   * Returns the stamps that spell out a label as the font as last lettered
   * sets it, from its box's corner on the sheet: every outline, then every
   * fill, none for a space.
   */
  function stampsOf(scene: BeltScene, scored: Scored): readonly Stamp[] {
    const layout = pointsLayout(MOST_POINTS_CHARACTERS);
    layOutPoints(scored.label, letteringOf(scene), layout);
    const box = sheetOf(scene).get(scored.frame);
    const stampsFrom = (frames: readonly (string | null)[]): Stamp[] =>
      frames.slice(0, layout.length).flatMap((frame, i) =>
        frame
          ? [
              {
                frame: `${POINTS_ATLAS}/${frame}`,
                x: box.cutX + (layout.xs[i] ?? 0),
                y: box.cutY + (layout.ys[i] ?? 0),
              },
            ]
          : [],
      );
    return [...stampsFrom(layout.outlines), ...stampsFrom(layout.fills)];
  }

  /** Describes a frame of the points' atlas stamped on the sheet. */
  interface Stamp {
    readonly frame: string;
    readonly x: number;
    readonly y: number;
  }

  /**
   * Records each character the points' atlas writes as it is lettered, and
   * how, until the test finishes.
   */
  function recordWrites(scene: BeltScene): readonly Written[] {
    const context = canvasTexture(scene, POINTS_ATLAS).getContext();
    const written: Written[] = [];
    const style = (): Omit<Written, "text" | "how" | "x" | "y"> => ({
      font: context.font,
      fill: colorOf(context.fillStyle),
      stroke: colorOf(context.strokeStyle),
      width: context.lineWidth,
      join: context.lineJoin,
    });
    context.fillText = (text, x, y) => {
      written.push({ text, how: "fill", x, y, ...style() });
    };
    context.strokeText = (text, x, y) => {
      written.push({ text, how: "stroke", x, y, ...style() });
    };
    // The canvas goes back to Phaser's pool, for the next texture made.
    onTestFinished(() => {
      for (const name of ["fillText", "strokeText"]) {
        Reflect.deleteProperty(context, name);
      }
    });
    return written;
  }

  /** Returns the color a context fills or strokes in, or nothing for a gradient or a pattern. */
  function colorOf(style: string | CanvasGradient | CanvasPattern): string {
    return typeof style === "string" ? style : "";
  }

  /** Describes a character the points' atlas wrote, and how. */
  interface Written {
    readonly text: string;
    readonly how: "fill" | "stroke";
    /** Where its pen started, on the atlas's canvas. */
    readonly x: number;
    readonly y: number;
    readonly font: string;
    readonly fill: string;
    readonly stroke: string;
    readonly width: number;
    readonly join: CanvasLineJoin;
  }

  it("shows the points scored about where they were scored", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 2);

    run.advance(16);

    const scored = firstScored(scene);
    expect({ label: scored.label, middle: { ...scored.middle } }).toEqual({
      label: "+40 ×2",
      middle: onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y),
    });
  });

  it("shows a stray caught with the line full at full static, the longest label, stamped whole", async () => {
    const { shell, run, scene } = await startBoard((board) => {
      board.field = fieldFrom([...KEEPER, "", "", "", ".........^"], {
        crew: {
          pilot: 0,
          tow: Array.from({ length: MOST_CREW - 1 }, (_, place) => place + 1),
          home: [],
          lastGiven: MOST_CREW - 1,
        },
        charge: STATIC_MOST,
      });
      stepping(board);
    });
    const ship = shipOf(shell.field);
    placeStray(shell.field, ship.x, ship.y, 0, nextPilot(shell.field.crew, []));

    run.advance(48, 16);

    const scored = firstScored(scene);
    expect({
      shown: pointsShown(scene),
      stamped: scored.image.frame.name === scored.frame,
      characters: scored.layout.length,
    }).toEqual({
      shown: ["+1,000 ×4"],
      stamped: true,
      characters: MOST_POINTS_CHARACTERS,
    });
  });

  it("stamps every character's outline on the sheet, then every fill, from the points' atlas, as the font sets them, none for a space", async () => {
    const { shell, run, scene } = await startBoard();
    const stamps = recordStamps(scene);
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 2);

    run.advance(16);

    expect({ stamps, inked: stamps.length }).toEqual({
      stamps: stampsOf(scene, firstScored(scene)),
      inked: 2 * "+40×2".length,
    });
  });

  it("stamps a label once, as it first shows", async () => {
    const { shell, run, scene } = await startBoard();
    const stamps = recordStamps(scene);
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);

    for (let i = 0; i < 5; i++) run.advance(16);

    expect(stamps).toHaveLength(2 * "+40".length);
  });

  it("shows each label as one image of its box on the sheet, cut to whole pixels and drawn at its size at the points' zoom", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 200, 4);

    run.advance(16);

    const { image, frame, layout } = firstScored(scene);
    const zoom = pointsZoomOf(shell);
    const shown = layersOf(scene)
      .get("points")
      ?.getChildren()
      .filter(
        (object) => object instanceof GameObjects.Image && object.visible,
      );
    expect({
      shown: shown?.length,
      frame: `${image.texture.key}/${image.frame.name}`,
      box: { width: image.frame.width, height: image.frame.height },
      size: { width: image.displayWidth, height: image.displayHeight },
    }).toEqual({
      shown: 1,
      frame: `${POINTS_SHEET}/${frame}`,
      box: { width: layout.width, height: Math.floor(layout.height) },
      size: { width: layout.width * zoom, height: layout.height * zoom },
    });
  });

  it("letters them at the field's whole unit above the atlas's cap, zooming them by no more than a pixel in a unit", async () => {
    const { shell, run, scene } = await startBoard(undefined, ROOMY);
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 2);

    run.advance(16);

    const { unit } = metricsOf(shell, ROOMY);
    const zoom = firstScored(scene).image.scaleX;
    expect({
      capped: unit > bakedScale(metricsOf(shell, ROOMY)).unit,
      lettered: letteringOf(scene).unit,
      zoom: zoom >= 1 && zoom <= 1 + 1 / unit,
    }).toEqual({ capped: true, lettered: Math.floor(unit), zoom: true });
  });

  it("writes each character into the points' atlas in the shell's font at the lettered unit, filled in the shots' color and outlined in the field's, at each step of a pixel", async () => {
    const { shell, run, scene } = await startBoard();
    const written = recordWrites(scene);
    shell.colors = DARK;

    run.advance(16);

    const unit = letteringUnit(metricsOf(shell).unit);
    const font = `700 ${String(POINTS_TEXT.size * unit)}px ${SHELL_FONT}`;
    const fill = cssHex(DARK.shot);
    const stroke = cssHex(DARK.outline);
    const width = POINTS_TEXT.outline * unit;
    expect(
      written
        .filter(({ text }) => text === "4")
        .map(({ how, font, fill, stroke, width, join }) =>
          how === "fill"
            ? { how, font, fill }
            : { how, font, stroke, width, join },
        ),
    ).toEqual([
      ...Array.from({ length: PEN_STEPS }, () => ({
        how: "fill",
        font,
        fill,
      })),
      ...Array.from({ length: PEN_STEPS }, () => ({
        how: "stroke",
        font,
        stroke,
        width,
        join: "round",
      })),
    ]);
  });

  it("writes each character into the points' atlas at its pen in the frame packed for it, and names each frame's rectangle there", async () => {
    const { shell, run, scene } = await startBoard();
    const written = recordWrites(scene);
    shell.colors = DARK;

    run.advance(16);

    const { frames } = packPoints(letteringOf(scene));
    const atlas = scene.textures.get(POINTS_ATLAS);
    expect({
      writes: written.map(({ text, how, x, y }) => ({ text, how, x, y })),
      frames: frames.map(({ name }) => {
        const frame = atlas.get(name);
        return {
          name: frame.name,
          x: frame.cutX,
          y: frame.cutY,
          width: frame.cutWidth,
          height: frame.cutHeight,
        };
      }),
    }).toEqual({
      writes: frames.map(({ character, outlined, penX, penY }) => ({
        text: character,
        how: outlined ? "stroke" : "fill",
        x: penX,
        y: penY,
      })),
      frames: frames.map(({ name, x, y, width, height }) => ({
        name,
        x,
        y,
        width,
        height,
      })),
    });
  });

  it("letters them anew, and stamps the points showing again, as the page loads a face of the font late", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 2);
    run.advance(16);
    const lettering = letteringOf(scene);
    const stamps = recordStamps(scene);
    shell.typeface = { family: SHELL_FONT };

    run.advance(16);

    expect({
      anew: letteringOf(scene) !== lettering,
      stamps,
    }).toEqual({ anew: true, stamps: stampsOf(scene, firstScored(scene)) });
  });

  it("raises them as they fade where motion is welcome", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);
    run.advance(16);
    const { image } = firstScored(scene);

    const looks = overTime(run, POINTS_MS - 100, 50, () => ({
      x: image.x,
      y: image.y,
      alpha: image.alpha,
    }));

    const scoredAt = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
    expect({
      xs: new Set(looks.map(({ x }) => x)),
      above: looks.every(({ y }) => y < scoredAt.y),
      rises: falling(looks.map(({ y }) => y)),
      fades: falling(looks.map(({ alpha }) => alpha)),
    }).toEqual({
      xs: new Set([scoredAt.x]),
      above: true,
      rises: true,
      fades: true,
    });
  });

  it("holds them where they were scored where motion isn't welcome, fading", async () => {
    const { shell, run, scene } = await startBoard(stillness);
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);
    run.advance(16);
    const { image } = firstScored(scene);

    const looks = overTime(run, POINTS_MS - 100, 50, () => ({
      x: image.x,
      y: image.y,
      alpha: image.alpha,
    }));

    const scoredAt = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
    expect({
      places: new Set(looks.map(({ x, y }) => `${String(x)},${String(y)}`)),
      fades: falling(looks.map(({ alpha }) => alpha)),
    }).toEqual({
      places: new Set([`${String(scoredAt.x)},${String(scoredAt.y)}`]),
      fades: true,
    });
  });

  it("puts them away once they have faded", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);

    run.advance(POINTS_MS + 32);

    expect(firstScored(scene).image.visible).toBe(false);
  });

  it("draws them from the points' atlas and sheet alone at the new unit as the field is laid out again, adding no texture", async () => {
    const { shell, run, scene } = await startBoard();
    const textures = scene.textures.getTextureKeys();
    run.game.scale.resize(WIDER.width, WIDER.height);
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);

    run.advance(16);

    expect({
      textures: scene.textures.getTextureKeys(),
      zoom: firstScored(scene).image.scaleX,
    }).toEqual({ textures, zoom: pointsZoomOf(shell, WIDER) });
  });

  it("stamps the points showing anew as the field is laid out at a new whole unit", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);
    run.advance(16);
    const stamps = recordStamps(scene);
    run.game.scale.resize(WIDER.width, WIDER.height);

    run.advance(16);

    expect({
      lettered: letteringOf(scene).unit,
      stamps,
    }).toEqual({
      lettered: letteringUnit(metricsOf(shell, WIDER).unit),
      stamps: stampsOf(scene, firstScored(scene)),
    });
  });

  it("uploads the atlas once, every character written, as it letters them anew at a new size", async () => {
    const { run, scene } = await startBoard();
    const atlas = canvasTexture(scene, POINTS_ATLAS);
    const before = { width: atlas.width, height: atlas.height };
    const written = recordWrites(scene);
    const uploads: number[] = [];
    watchUploads(scene, (canvas) => {
      if (canvas === atlas.canvas) uploads.push(written.length);
    });
    run.game.scale.resize(WIDER.width, WIDER.height);

    run.advance(16);

    expect({
      resized: atlas.width !== before.width || atlas.height !== before.height,
      uploads,
    }).toEqual({
      resized: true,
      uploads: [packPoints(letteringOf(scene)).frames.length],
    });
  });

  it("stamps the points showing anew once a lost context is restored", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);
    run.advance(16);
    const stamps = recordStamps(scene);
    await run.loseContext();
    await run.restoreContext();

    run.advance(16);

    expect(stamps).toEqual(stampsOf(scene, firstScored(scene)));
  });

  it("keeps them whole inside the field at its edge", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(0, 0, 40, 1);

    run.advance(16);

    const bounds = firstScored(scene).image.getBounds();
    const metrics = metricsOf(shell);
    expect({
      left: bounds.left,
      top: bounds.top,
      drawn: bounds.width > 0 && bounds.height > 0,
    }).toEqual({
      left: metrics.x,
      top: metrics.y,
      drawn: true,
    });
  });
});
