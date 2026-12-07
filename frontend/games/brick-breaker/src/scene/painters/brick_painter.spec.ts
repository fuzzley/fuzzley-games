import { hitBrick } from "../../rules/bricks/bricks";
import type { Field } from "../../rules/field/field";
import { cellIndex, cellMiddleX, cellMiddleY } from "../../rules/grid";
import { stepsIn } from "../../rules/stepper";
import { BRICKS_TOP, COLUMNS, ROWS, SLIDER_BEAT_MS } from "../../rules/tuning";
import {
  brickAt,
  fieldFrom,
  playWithoutBall,
  stepTimes,
} from "../../testing/field_picture";
import { brickFrame, regrowingFrame } from "../../view/art/brick_art";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { DROP_IN_HEIGHT, dropInHeight } from "../../view/effects/flourish";
import {
  DROP_IN_MS,
  HOLD_MS,
  POP_MS,
  REGROW_MS,
  SLIDE_MS,
} from "../../view/effects/timing";
import type { BricksScene } from "../bricks_scene";
import {
  type Board,
  type FakeShell,
  ROWS_DRAWN,
  metricsAt,
  placed,
  startBoard,
  stillness,
} from "../testing/board";
import {
  BUMPER,
  GATED,
  clearLevel,
  heightAbove,
  leftOfPlace,
  openGates,
  stepSlider,
  turnOffBumper,
} from "../testing/scene_helpers";

/**
 * Runs the scene on a field of sliders, landed, plays `before` on it and
 * draws it for half a pop, so a swell it starts is under way, then steps
 * the field to its beat, at which the sliders step a cell; the scene has
 * drawn no frame since.
 */
async function stepSlidersAfter(
  picture: readonly string[],
  before: (field: Field) => void,
): Promise<Board> {
  const board = await startBoard((shell) => {
    shell.showField(picture);
  });
  board.run.advance(DROP_IN_MS);
  const field = playWithoutBall(board.shell.field);
  before(field);
  board.run.advance(POP_MS / 2);
  stepTimes(field, stepsIn(SLIDER_BEAT_MS));
  return board;
}

/** Records a hit a cell's brick held, as a ball there would. */
function popAt(field: Field, cell: number): void {
  field.events.add("hit", cellMiddleX(cell), cellMiddleY(cell), cell);
}

/** Returns how far above its place, and how faded, each of the spec's two bricks is drawn. */
function landed(scene: BricksScene): object {
  const cells = [cellIndex(0, 0), cellIndex(1, 0)];
  return {
    heights: cells.map((cell) => heightAbove(scene, cell)),
    alphas: cells.map((cell) => scene.bricks.images[cell]?.alpha),
  };
}

describe("BrickPainter", () => {
  describe("the bricks", () => {
    it("show each brick of the field, in its frame, in its cell", async () => {
      const { shell, scene } = await startBoard(stillness);
      const metrics = metricsAt();
      const tough = brickAt(shell.field, 1, 0);

      const image = scene.bricks.images[cellIndex(1, 0)];

      expect({
        shown: scene.bricks.images.filter((each) => each.visible).length,
        frame: image?.frame.name,
        x: image?.x,
        y: image?.y,
      }).toEqual({
        shown: 2,
        frame: brickFrame(tough),
        x: toCanvasX(metrics, 3),
        y: toCanvasY(metrics, BRICKS_TOP + 0.5),
      });
    });

    it("shows a brick's frame anew as it takes a hit", async () => {
      const { shell, run, scene } = await startBoard(stillness);
      const tough = brickAt(shell.field, 1, 0);

      hitBrick(shell.field, tough, 0, 0);
      run.advance(16);

      expect(scene.bricks.images[cellIndex(1, 0)]?.frame.name).toBe(
        brickFrame(tough),
      );
    });

    it("shows a broken regrowing brick's ring, filled as far as its time to grow back has come", async () => {
      const { shell, run, scene } = await startBoard((shell) => {
        stillness(shell);
        shell.field = fieldFrom(["+"]);
      });
      const brick = brickAt(shell.field, 0, 0);
      hitBrick(shell.field, brick, 0, 0);
      shell.field.steps = brick.regrowsAt - stepsIn(10_000) / 2;

      run.advance(16);

      expect(placed(scene.bricks.images[cellIndex(0, 0)])).toMatchObject({
        visible: true,
        frame: regrowingFrame(0.5),
      });
    });

    it("shows a cage holding the friend the field frees next", async () => {
      const { shell, run, scene } = await startBoard((shell) => {
        stillness(shell);
        shell.field = fieldFrom(["c"]);
      });
      const cage = brickAt(shell.field, 0, 0);

      shell.field.friendsFreed = 3;
      run.advance(16);

      expect(scene.bricks.images[cellIndex(0, 0)]?.frame.name).toBe(
        brickFrame(cage, shell.field),
      );
    });

    /** The cells of the gates `withGates()` lays. */
    const gates = [1, 3].map((column) => cellIndex(column, 0));

    /** Sets a shell up, still, on {@link GATED}'s field. */
    function withGates(shell: FakeShell): void {
      stillness(shell);
      shell.field = fieldFrom(GATED);
    }

    it("shows each gate shut while a key is left", async () => {
      const { shell, scene } = await startBoard(withGates);

      expect(
        gates.map((cell) => placed(scene.bricks.images[cell])),
      ).toMatchObject(
        gates.map(() => ({
          visible: true,
          frame: brickFrame(brickAt(shell.field, 1, 0)),
        })),
      );
    });

    it("hides every gate as the last key opens them", async () => {
      const { shell, run, scene } = await startBoard(withGates);

      openGates(shell);
      run.advance(16);

      expect(gates.map((cell) => scene.bricks.images[cell]?.visible)).toEqual([
        false,
        false,
      ]);
    });

    it("hides a brick once it breaks", async () => {
      const { shell, run, scene } = await startBoard(stillness);

      hitBrick(shell.field, brickAt(shell.field, 0, 0), 0, 0);
      run.advance(16);

      expect(scene.bricks.images[cellIndex(0, 0)]?.visible).toBe(false);
    });

    it("hold an image for every cell, made once", async () => {
      const { scene } = await startBoard();

      expect(scene.bricks.images).toHaveLength(COLUMNS * ROWS);
    });

    it("drop into place as a level starts", async () => {
      const { scene } = await startBoard();
      const image = scene.bricks.images[0];

      expect({
        above: (image?.y ?? 0) < toCanvasY(metricsAt(), BRICKS_TOP + 0.5),
        faded: (image?.alpha ?? 1) < 1,
      }).toEqual({ above: true, faded: true });
    });

    it("come to rest once they have dropped", async () => {
      const { run, scene } = await startBoard();

      run.advance(DROP_IN_MS + 64);

      expect(scene.bricks.images[0]).toMatchObject({
        y: toCanvasY(metricsAt(), BRICKS_TOP + 0.5),
        alpha: 1,
      });
    });

    it("drop a column in after the one to its left", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.showField(["o.....o.....o"]);
      });

      run.advance(DROP_IN_MS / 2);

      expect(
        [0, 6, 12].map((column) => heightAbove(scene, cellIndex(column, 0))),
      ).toEqual([0, expect.closeTo(dropInHeight(6, 0.5)), DROP_IN_HEIGHT]);
    });

    it("keep the last column falling till the drop-in ends", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.showField([".".repeat(COLUMNS - 1) + "o"]);
      });

      run.advance(DROP_IN_MS - 16);

      expect(heightAbove(scene, cellIndex(COLUMNS - 1, 0))).toBeGreaterThan(0);
    });

    it("land the last column as the drop-in ends", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.showField([".".repeat(COLUMNS - 1) + "o"]);
      });

      run.advance(DROP_IN_MS);

      expect(heightAbove(scene, cellIndex(COLUMNS - 1, 0))).toBe(0);
    });

    it.each([
      ["a launch", "Space", " "],
      ["a push of the paddle", "ArrowLeft", "ArrowLeft"],
      ["a key the game doesn't use", "KeyQ", "q"],
    ] as const)("land at once, whole, at %s", async (_, code, key) => {
      const { run, scene } = await startBoard();

      run.key("keydown", code, key);
      run.advance(16);

      expect(landed(scene)).toEqual({ heights: [0, 0], alphas: [1, 1] });
    });

    it.each([
      ["a shortcut, which is the browser's", { ctrlKey: true }, {}],
      ["a held key's repeat", {}, { repeat: true }],
    ] as const)("keep dropping in at %s", async (_, shortcut, repeat) => {
      const { run, scene } = await startBoard();

      run.key("keydown", "ArrowLeft", "ArrowLeft", {
        ...shortcut,
        ...repeat,
      });
      run.advance(16);

      expect(heightAbove(scene, 0)).toBeCloseTo(
        dropInHeight(0, 16 / DROP_IN_MS),
      );
    });

    it("keep dropping in on a new layout, and land at its places", async () => {
      const { run, scene } = await startBoard();
      const metrics = metricsAt(600, 400);
      run.advance(DROP_IN_MS / 4);

      run.game.scale.resize(600, 400);
      run.advance(16);
      const dropping = heightAbove(scene, 0, metrics);
      run.advance(DROP_IN_MS);

      expect({
        dropping,
        landed: placed(scene.bricks.images[0]),
      }).toEqual({
        dropping: expect.closeTo(
          dropInHeight(0, (DROP_IN_MS / 4 + 16) / DROP_IN_MS),
        ) as number,
        landed: expect.objectContaining({
          x: toCanvasX(metrics, 1),
          y: toCanvasY(metrics, BRICKS_TOP + 0.5),
        }) as object,
      });
    });

    it("stand at their places on a new layout", async () => {
      const { run, scene } = await startBoard(stillness);
      const metrics = metricsAt(600, 400);

      run.game.scale.resize(600, 400);
      run.advance(16);

      expect(scene.bricks.images[cellIndex(1, 0)]).toMatchObject({
        x: toCanvasX(metrics, 3),
        y: toCanvasY(metrics, BRICKS_TOP + 0.5),
      });
    });

    it("drop in again as a new level starts", async () => {
      const { shell, run, scene } = await startBoard();
      run.advance(DROP_IN_MS + 64);

      shell.showField(["oo"]);
      run.advance(16);

      expect(scene.bricks.images[0]?.alpha).toBeLessThan(1);
    });

    it("drop a new level's in from its start, though the last level's hit held as it cleared", async () => {
      const held = await startBoard();
      const unheld = await startBoard();
      clearLevel(held.shell);
      for (const { shell, run } of [held, unheld]) {
        run.advance(HOLD_MS + 200);
        shell.showField(ROWS_DRAWN);
        run.advance(16);
      }

      for (const { run } of [held, unheld]) run.advance(16);

      expect(heightAbove(held.scene, 0)).toBe(heightAbove(unheld.scene, 0));
    });

    it("show in place at once where the player prefers less motion", async () => {
      const { scene } = await startBoard(stillness);

      expect(scene.bricks.images[0]).toMatchObject({
        y: toCanvasY(metricsAt(), BRICKS_TOP + 0.5),
        alpha: 1,
      });
    });

    it("show a new level's in place at once once the player turns motion off, though the last level's still dropped in", async () => {
      const { shell, run, scene } = await startBoard();
      run.advance(DROP_IN_MS / 4);

      stillness(shell);
      shell.showField(ROWS_DRAWN);
      run.advance(16);

      expect(landed(scene)).toEqual({ heights: [0, 0], alphas: [1, 1] });
    });
  });

  describe("hits, regrow, and sliders", () => {
    it("swells a brick that holds a hit, and settles it back", async () => {
      const { shell, run, scene } = await startBoard();
      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      const image = scene.bricks.images[cellIndex(1, 0)];

      run.advance(POP_MS / 2);
      const swollen = image?.scale ?? 0;
      run.advance(POP_MS);

      expect({ swollen: swollen > 1, settled: image?.scale }).toEqual({
        swollen: true,
        settled: 1,
      });
    });

    it("swells a bumper a ball turns off, and settles it back", async () => {
      const { run, scene } = await turnOffBumper();
      const image = scene.bricks.images[BUMPER];

      run.advance(POP_MS / 2);
      const swollen = image?.scale ?? 0;
      run.advance(POP_MS);

      expect({ swollen: swollen > 1, settled: image?.scale }).toEqual({
        swollen: true,
        settled: 1,
      });
    });

    it("grows a regrown brick back from nothing", async () => {
      const { shell, run, scene } = await startBoard();
      const cell = cellIndex(0, 0);
      shell.field.events.add("regrown", 1, BRICKS_TOP + 0.5, cell);
      const image = scene.bricks.images[cell];

      run.advance(16);
      const growing = image?.scale ?? 1;
      run.advance(REGROW_MS);

      expect({ growing: growing < 0.5, grown: image?.scale }).toEqual({
        growing: true,
        grown: 1,
      });
    });

    it("slides a slider that stepped from the cell it left into its new one", async () => {
      const { run, scene } = await stepSlider();

      run.advance(SLIDE_MS / 2);
      const sliding = leftOfPlace(scene, cellIndex(1, 0));
      run.advance(SLIDE_MS);

      expect({
        partway: sliding > 0 && sliding < 2,
        landed: leftOfPlace(scene, cellIndex(1, 0)),
      }).toEqual({ partway: true, landed: 0 });
    });

    // A slider breaks at its one hit and never grows back, so no move is
    // under way on one in play; the painter carries one all the same, as
    // it is handed the field's events, whatever kind holds a hit.
    it.each([
      { way: "right", picture: [">"], from: 0, into: 1 },
      { way: "left", picture: [".<"], from: 1, into: 0 },
    ])(
      "carries a pop under way on a slider heading $way into the cell it slides into, leaving the cell it left at its size",
      async ({ picture, from, into }) => {
        const [leftCell, intoCell] = [cellIndex(from, 0), cellIndex(into, 0)];
        const { run, scene } = await stepSlidersAfter(picture, (field) => {
          popAt(field, leftCell);
        });
        const scaleAt = (cell: number): number =>
          scene.bricks.images[cell]?.scale ?? NaN;

        run.advance(16);
        const slid = {
          left: scaleAt(leftCell),
          swollen: scaleAt(intoCell) > 1,
        };
        run.advance(POP_MS);

        expect({ ...slid, settled: scaleAt(intoCell) }).toEqual({
          left: 1,
          swollen: true,
          settled: 1,
        });
      },
    );

    it("stills the swell a brick left in the cell a slider steps into, as it broke while it swelled", async () => {
      const into = cellIndex(1, 0);
      const { run, scene } = await stepSlidersAfter([">2"], (field) => {
        const tough = brickAt(field, 1, 0);
        const [x, y] = [cellMiddleX(into), cellMiddleY(into)];
        hitBrick(field, tough, x, y);
        hitBrick(field, tough, x, y);
      });

      run.advance(16);

      expect(scene.bricks.images[into]?.scale).toBe(1);
    });

    it("carries a pop under way on a train's last slider a cell on, and no further, as the train steps", async () => {
      const { run, scene } = await stepSlidersAfter([">>"], (field) => {
        popAt(field, cellIndex(0, 0));
      });

      run.advance(16);

      expect(
        [0, 1, 2].map(
          (column) =>
            (scene.bricks.images[cellIndex(column, 0)]?.scale ?? 0) > 1,
        ),
      ).toEqual([false, true, false]);
    });

    it("slides a slider the way it stepped, though it has turned since", async () => {
      const { shell, run, scene } = await stepSlider();
      brickAt(shell.field, 1, 0).heading = -1;

      run.advance(SLIDE_MS / 2);

      expect(leftOfPlace(scene, cellIndex(1, 0))).toBeGreaterThan(0);
    });
  });
});
