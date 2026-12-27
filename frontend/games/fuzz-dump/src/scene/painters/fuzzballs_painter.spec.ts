import { itemAt } from "@fz/core/records";
import { BakedAtlas, type FuzzballSprite } from "@fz/phaser/scene";
import { runBareScene } from "@fz/phaser/testing";
import { playOf } from "../../rules/play/play";
import { PINNED_TIMING } from "../../rules/timing";
import { gameOn } from "../../testing/game_on";
import { LIGHT, SceneShell, startBoard } from "../../testing/scene_shell";
import { clumpFuzzballId } from "../../view/board/clump_ids";
import { FrameBook, type FuzzballDraw } from "../../view/board/frame";
import type { ClumpLook } from "../../view/timeline/clump_motion";
import { BOARD_ATLAS } from "../atlas";
import type { FuzzDumpScene } from "../fuzz_dump_scene";
import { FuzzballsPainter } from "./fuzzballs_painter";

/** Describes where an image shows, and in which frame. */
interface Shown {
  readonly frame: string;
  readonly x: number;
  readonly y: number;
}

/** Returns the sprites of the fuzzballs the scene shows. */
function shownSprites(scene: FuzzDumpScene): readonly FuzzballSprite[] {
  return scene.fuzzballs.sprites.filter(({ body }) => body.visible);
}

/** A game of three fuzzballs on the floor, blue, red and amber, and no clump in play. */
function gameOfThree(): SceneShell {
  return new SceneShell(gameOn(["123....."], null));
}

/** A fuzzball to draw, at rest in the middle of a canvas 400 pixels square, as a spec changes it. */
function drawOf(changes: Partial<FuzzballDraw> = {}): FuzzballDraw {
  return {
    id: 1,
    body: "kind-blue-rest",
    eyes: "eyes-rest",
    look: { x: 0, y: 0 },
    x: 200,
    y: 200,
    scaleX: 1,
    scaleY: 1,
    turn: 0,
    alpha: 1,
    depth: 3,
    ...changes,
  };
}

/** How a fuzzball no clump's motion moves is drawn. */
const STILL: ClumpLook = { x: 0, y: 0, scaleX: 1, scaleY: 1 };

/** Describes a painter in a scene of its own, and the sprite of the first fuzzball it draws. */
interface Bare {
  readonly painter: FuzzballsPainter;
  readonly sprite: FuzzballSprite;
}

/** Returns a painter in a scene of its own, the atlas baked, till the test finishes. */
async function barePainter(): Promise<Bare> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const { scene } = run;
  new BakedAtlas(scene, BOARD_ATLAS, LIGHT, { unit: 40, pixelRatio: 1 });
  const painter = new FuzzballsPainter(scene, scene.add.layer());
  return { painter, sprite: itemAt(painter.sprites, 0) };
}

/** Draws a frame of some fuzzballs, those of the clump in play as its motion has them, 40 pixels to a square. */
function drawOnly(
  painter: FuzzballsPainter,
  fuzzballs: readonly FuzzballDraw[],
  clump: ClumpLook = STILL,
): void {
  painter.draw({ ...new FrameBook().frame, fuzzballs }, clump, 40);
}

describe("FuzzballsPainter", () => {
  it("draws each fuzzball of the frame as its body, where and in the frame the frame has it", async () => {
    const { scene } = await startBoard(gameOfThree());

    expect(
      shownSprites(scene).map(({ body }): Shown => ({
        frame: body.frame.name,
        x: body.x,
        y: body.y,
      })),
    ).toEqual(
      scene.frame.fuzzballs.map(({ body, x, y }) => ({ frame: body, x, y })),
    );
  });

  it("draws each fuzzball's eyes over its body, off its middle by its look", async () => {
    const { scene } = await startBoard(gameOfThree());

    expect(
      shownSprites(scene).map(({ eyes }): Shown => ({
        frame: eyes.frame.name,
        x: eyes.x,
        y: eyes.y,
      })),
    ).toEqual(
      scene.frame.fuzzballs.map(({ eyes, x, y, look }) => ({
        frame: eyes,
        x: x + look.x,
        y: y + look.y,
      })),
    );
  });

  it("draws the clump in play's fuzzballs, under the ids of their places", async () => {
    const shell = new SceneShell(
      gameOn(["........"], { shape: "square", turn: 0, at: { x: 2, y: 4 } }),
    );

    const { scene } = await startBoard(shell);

    const ids = [0, 1, 2, 3].map(clumpFuzzballId);
    expect(
      shownSprites(scene).map(({ body }): Shown => ({
        frame: body.frame.name,
        x: body.x,
        y: body.y,
      })),
    ).toEqual(
      scene.frame.fuzzballs
        .filter(({ id }) => ids.includes(id))
        .map(({ body, x, y }) => ({ frame: body, x, y })),
    );
  });

  it("moves only the clump in play's fuzzballs by its own motions, so many pixels to a square", async () => {
    const shell = new SceneShell(
      gameOn(["1......."], { shape: "square", turn: 0, at: { x: 2, y: 4 } }),
    );
    const { scene } = await startBoard(shell);

    scene.fuzzballs.draw(scene.frame, { ...STILL, x: 0.5 }, 40);

    const ids = [0, 1, 2, 3].map(clumpFuzzballId);
    expect(shownSprites(scene).map(({ body }) => body.x)).toEqual(
      scene.frame.fuzzballs.map(({ id, x }) => (ids.includes(id) ? x + 20 : x)),
    );
  });

  it("hides the fuzzballs the frame no longer draws", async () => {
    const { shell, run, scene } = await startBoard(gameOfThree());

    shell.begin(playOf(gameOn(["4......."], null), PINNED_TIMING));
    run.advance(16);

    expect(shownSprites(scene)).toHaveLength(1);
  });

  it("draws the eyes in the face the frame has", async () => {
    const { painter, sprite } = await barePainter();

    drawOnly(painter, [drawOf({ eyes: "eyes-worry" })]);

    expect(sprite.eyes.frame.name).toBe("eyes-worry");
  });

  it("draws the eyes just over the body, at twice the fuzzball's depth", async () => {
    const { painter, sprite } = await barePainter();

    drawOnly(painter, [drawOf({ depth: 3 })]);

    expect([sprite.body.depth, sprite.eyes.depth]).toEqual([6, 7]);
  });

  it("scales the body and its eyes' place off its middle on each axis together", async () => {
    const { painter, sprite } = await barePainter();

    drawOnly(painter, [
      drawOf({ look: { x: 4, y: 6 }, scaleX: 1.5, scaleY: 0.5 }),
    ]);

    expect({
      body: [sprite.body.scaleX, sprite.body.scaleY],
      eyes: [
        sprite.eyes.scaleX,
        sprite.eyes.scaleY,
        sprite.eyes.x,
        sprite.eyes.y,
      ],
    }).toEqual({ body: [1.5, 0.5], eyes: [1.5, 0.5, 206, 203] });
  });

  it("turns the body and its eyes' place about its middle together", async () => {
    const { painter, sprite } = await barePainter();

    drawOnly(painter, [drawOf({ look: { x: 10, y: 0 }, turn: Math.PI / 2 })]);

    expect({
      turns: [sprite.body.rotation, sprite.eyes.rotation],
      eyes: [Math.round(sprite.eyes.x), Math.round(sprite.eyes.y)],
    }).toEqual({ turns: [Math.PI / 2, Math.PI / 2], eyes: [200, 210] });
  });

  it("fades the body and its eyes together", async () => {
    const { painter, sprite } = await barePainter();

    drawOnly(painter, [drawOf({ alpha: 0.25 })]);

    expect([sprite.body.alpha, sprite.eyes.alpha]).toEqual([0.25, 0.25]);
  });

  it("hides the body and the eyes of a fuzzball the frame no longer draws", async () => {
    const { painter, sprite } = await barePainter();
    drawOnly(painter, [drawOf()]);

    drawOnly(painter, []);

    expect([sprite.body.visible, sprite.eyes.visible]).toEqual([false, false]);
  });

  it("moves a fuzzball off its place and scales it further by a clump's motion, so many pixels to a square", async () => {
    const { painter, sprite } = await barePainter();

    drawOnly(
      painter,
      [
        drawOf({
          id: clumpFuzzballId(0),
          look: { x: 4, y: 0 },
          scaleX: 1.5,
        }),
      ],
      { x: 0.5, y: -0.25, scaleX: 0.5, scaleY: 2 },
    );

    expect({
      body: [
        sprite.body.x,
        sprite.body.y,
        sprite.body.scaleX,
        sprite.body.scaleY,
      ],
      eyes: [sprite.eyes.x, sprite.eyes.y],
    }).toEqual({ body: [220, 190, 0.75, 2], eyes: [223, 190] });
  });
});
