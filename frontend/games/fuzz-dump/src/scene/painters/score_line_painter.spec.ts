import { itemAt } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import type { HostedScene } from "@fz/phaser/host";
import type { Point } from "@fz/phaser/shapes";
import {
  type SceneRun,
  objectsIn,
  runBareScene,
  watchUploads,
} from "@fz/phaser/testing";
import { GameObjects } from "phaser";
import {
  type Board,
  DARK,
  LIGHT,
  SceneShell,
  startBoard,
} from "../../testing/scene_shell";
import { gameOfScene } from "../../testing/scenes";
import type { EffectDraw } from "../../view/board/frame";
import { ScoreLinePainter } from "./score_line_painter";

/** The scale the bare scene's lines are written at: a square 50 device pixels across. */
const SCALE = { unit: 50, pixelRatio: 1 } as const;

/** Describes a painter of the lines in a scene of its own, and the run of that scene. */
interface Bare {
  readonly painter: ScoreLinePainter;
  readonly run: SceneRun<HostedScene>;
}

/**
 * Returns a painter of the lines in a scene of its own, written at
 * {@link SCALE} in the light palette, its canvas given a font family where
 * one is named, till the test finishes.
 */
async function barePainter(family?: string): Promise<Bare> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const { scene } = run;
  if (family !== undefined) scene.game.canvas.style.fontFamily = family;
  return {
    painter: new ScoreLinePainter(scene, scene.add.layer(), LIGHT, SCALE),
    run,
  };
}

/** Returns a clear's points at a place, as a spec changes them. */
function pointsOf(
  changes: Partial<Extract<EffectDraw, { what: "score" }>> = {},
): EffectDraw {
  return {
    what: "score",
    at: { x: 200, y: 200 },
    points: 100,
    alpha: 1,
    ...changes,
  };
}

/** Returns a chain's mark at a place, as a spec changes it. */
function markOf(
  changes: Partial<Extract<EffectDraw, { what: "chain" }>> = {},
): EffectDraw {
  return {
    what: "chain",
    at: { x: 200, y: 150 },
    times: 2,
    alpha: 1,
    ...changes,
  };
}

/** Describes the page's font loading as a spec holds it: each face asked for, and what ends every load. */
interface HeldFaces {
  readonly asked: readonly string[];
  readonly load: () => void;
  readonly fail: () => void;
}

/**
 * Gives jsdom's page a font loading that holds each load until the spec
 * loads or fails them all, till the test finishes.
 */
function holdFaces(): HeldFaces {
  const asked: string[] = [];
  const loads: { load: () => void; fail: () => void }[] = [];
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      load: (face: string): Promise<FontFace[]> => {
        asked.push(face);
        return new Promise((resolve, reject) => {
          loads.push({
            load: () => {
              resolve([]);
            },
            fail: () => {
              reject(new DOMException("No such face.", "NetworkError"));
            },
          });
        });
      },
    },
  });
  onTestFinished(() => {
    Reflect.deleteProperty(document, "fonts");
  });
  return {
    asked,
    load: () => {
      for (const held of loads) held.load();
    },
    fail: () => {
      for (const held of loads) held.fail();
    },
  };
}

/** Returns the middle of a text as it shows. */
function middleOf(text: GameObjects.Text): Point {
  return { x: text.x + text.width / 2, y: text.y + text.height / 2 };
}

/** Returns the words of each text that shows. */
function wordsShown(painter: ScoreLinePainter): readonly string[] {
  return painter.texts.filter(({ visible }) => visible).map(({ text }) => text);
}

/**
 * Returns a count of the times a text writes its canvas from now on, till
 * the test finishes: a text writes it again as its words, size or colors
 * change.
 */
function watchWrites(): () => number {
  const write = vi.spyOn(GameObjects.Text.prototype, "updateText");
  onTestFinished(() => {
    write.mockRestore();
  });
  return () => write.mock.calls.length;
}

/** Describes the lines a board showed as it played: the words of each, once, in the order they first showed, and how many still show at the end. */
interface LinesShown {
  readonly words: readonly string[];
  readonly showingAtEnd: number;
}

/** Plays a board a frame at a time, so many frames, and returns the lines it showed. */
function linesShownOver({ run, scene }: Board, frames: number): LinesShown {
  const words = new Set<string>();
  for (let frame = 0; frame < frames; frame++) {
    run.advance(16);
    for (const text of scene.lines.texts) {
      if (text.visible) words.add(text.text);
    }
  }
  return {
    words: [...words],
    showingAtEnd: scene.lines.texts.filter(({ visible }) => visible).length,
  };
}

describe("ScoreLinePainter", () => {
  it("writes a clear's points with a plus, grouped by commas, and a chain's mark as its place", async () => {
    const { painter } = await barePainter();

    painter.draw([pointsOf({ points: 1200 }), markOf({ times: 3 })]);

    expect(wordsShown(painter)).toEqual(["+1,200", "×3"]);
  });

  it("centers a line on its place, in whole pixels, faded as the frame has it", async () => {
    const { painter } = await barePainter();

    painter.draw([pointsOf({ at: { x: 120.4, y: 80.6 }, alpha: 0.25 })]);

    const text = itemAt(painter.texts, 0);
    const middle = middleOf(text);
    expect({
      off: [
        Math.abs(middle.x - 120.4) <= 0.5,
        Math.abs(middle.y - 80.6) <= 0.5,
      ],
      whole: [Number.isInteger(text.x), Number.isInteger(text.y)],
      alpha: text.alpha,
    }).toEqual({ off: [true, true], whole: [true, true], alpha: 0.25 });
  });

  it("writes in the palette's text, bold, at 0.62 of a square, outlined 0.12 of a square wide in the board's ground", async () => {
    const { painter } = await barePainter();

    painter.draw([pointsOf()]);

    const { style } = itemAt(painter.texts, 0);
    expect({
      size: style.fontSize,
      weight: style.fontStyle,
      color: style.color,
      stroke: style.stroke,
      outline: style.strokeThickness,
    }).toEqual({
      size: "31px",
      weight: "700",
      color: cssHex(LIGHT.text),
      stroke: cssHex(LIGHT.tray),
      outline: 6,
    });
  });

  it("writes in the font the page gives the canvas", async () => {
    const { painter } = await barePainter("Fuzzy Sans");

    painter.draw([pointsOf()]);

    expect(itemAt(painter.texts, 0).style.fontFamily).toBe("Fuzzy Sans");
  });

  it("writes each text again once the page has loaded the font's bold face", async () => {
    const faces = holdFaces();
    const { painter } = await barePainter("Fuzzy Sans");
    const writes = watchWrites();

    faces.load();
    await Promise.resolve();

    expect({ asked: faces.asked, writes: writes() }).toEqual({
      asked: ["700 16px Fuzzy Sans"],
      writes: painter.texts.length,
    });
  });

  it("writes nothing again where the scene ended before the page loaded the font", async () => {
    const faces = holdFaces();
    const { run } = await barePainter("Fuzzy Sans");
    run.game.scene.stop(run.scene.key);
    const writes = watchWrites();

    faces.load();
    await Promise.resolve();

    expect(writes()).toBe(0);
  });

  it("writes nothing again where the page fails to load the font", async () => {
    const faces = holdFaces();
    await barePainter("Fuzzy Sans");
    const writes = watchWrites();

    faces.fail();
    await Promise.resolve();

    expect(writes()).toBe(0);
  });

  it("hides the lines a frame no longer draws", async () => {
    const { painter } = await barePainter();
    painter.draw([pointsOf(), markOf(), pointsOf({ points: 200 })]);

    painter.draw([pointsOf({ points: 200 })]);

    expect(wordsShown(painter)).toEqual(["+200"]);
  });

  it("makes more texts for a frame that draws more lines than the pool holds", async () => {
    const { painter } = await barePainter();

    painter.draw(
      Array.from({ length: 5 }, (_, wave) =>
        pointsOf({ points: 100 * (wave + 1) }),
      ),
    );

    expect(wordsShown(painter)).toEqual([
      "+100",
      "+200",
      "+300",
      "+400",
      "+500",
    ]);
  });

  it("makes nothing and writes nothing again on a frame that draws the same lines, risen and faded", async () => {
    const { painter, run } = await barePainter();
    painter.draw([pointsOf(), markOf()]);
    const objects = objectsIn(run.scene);
    const writes = watchWrites();

    painter.draw([
      pointsOf({ at: { x: 200, y: 190 }, alpha: 0.5 }),
      markOf({ at: { x: 200, y: 140 }, alpha: 0.5 }),
    ]);

    expect({ objects: objectsIn(run.scene), writes: writes() }).toEqual({
      objects,
      writes: 0,
    });
  });

  it("writes each text again in a new palette", async () => {
    const { painter } = await barePainter();
    painter.draw([pointsOf()]);

    painter.paint(DARK, SCALE);

    const { style } = itemAt(painter.texts, 0);
    expect([style.color, style.stroke]).toEqual([
      cssHex(DARK.text),
      cssHex(DARK.tray),
    ]);
  });

  it("writes each text again at a new square", async () => {
    const { painter } = await barePainter();
    painter.draw([pointsOf()]);

    painter.paint(LIGHT, { unit: 100, pixelRatio: 2 });

    const { style } = itemAt(painter.texts, 0);
    expect([style.fontSize, style.strokeThickness]).toEqual(["62px", 12]);
  });

  it("writes nothing again for a palette and square it is written in already", async () => {
    const { painter } = await barePainter();
    painter.draw([pointsOf()]);
    const writes = watchWrites();

    painter.paint(LIGHT, { unit: SCALE.unit, pixelRatio: 2 });

    expect(writes()).toBe(0);
  });

  it("writes each text again once a lost WebGL context is restored", async () => {
    const { painter, run } = await barePainter();
    painter.draw([pointsOf()]);
    await run.loseContext();
    const uploaded: HTMLCanvasElement[] = [];
    watchUploads(run.scene, (canvas) => {
      uploaded.push(canvas);
    });

    await run.restoreContext();

    expect(painter.texts.every(({ canvas }) => uploaded.includes(canvas))).toBe(
      true,
    );
  });

  describe("on the board", () => {
    it("shows a clear's points, then a chain's mark and its points, as the design's chain plays, and hides them once it is over", async () => {
      const shell = new SceneShell(gameOfScene("a-chain"));
      // Relaxed, so the next clump doesn't fall, land and clear a row of its own.
      shell.command({ type: "relax", on: true });
      const board = await startBoard(shell);

      shell.command({ type: "drop" });

      expect(linesShownOver(board, 200)).toEqual({
        words: ["+100", "×2", "+200"],
        showingAtEnd: 0,
      });
    });

    it("writes the lines in the last of the board's layers, over static", async () => {
      const { scene } = await startBoard();

      const front = scene.children.list.at(-1);

      expect(
        scene.lines.texts.map(({ displayList }) => displayList === front),
      ).toEqual(scene.lines.texts.map(() => true));
    });

    it("writes the lines again in a new palette", async () => {
      const { shell, run, scene } = await startBoard();

      shell.colors = DARK;
      run.advance(16);

      expect(scene.lines.texts.map(({ style }) => style.color)).toEqual(
        scene.lines.texts.map(() => cssHex(DARK.text)),
      );
    });
  });
});
