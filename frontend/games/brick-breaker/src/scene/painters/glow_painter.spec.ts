import { hitBrick } from "../../rules/bricks/bricks";
import { cellIndex } from "../../rules/grid";
import { stepsIn } from "../../rules/stepper";
import { BRICKS_TOP } from "../../rules/tuning";
import { brickAt } from "../../testing/field_picture";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { GLOW_AFTER_MS, SLIDE_MS } from "../../view/effects/timing";
import { ROWS_DRAWN, metricsAt, showing, startBoard } from "../testing/board";
import { leftOfPlace, stepSlider } from "../testing/scene_helpers";

describe("GlowPainter", () => {
  describe("last bricks glow", () => {
    it("frames a glowing slider where it is drawn as it slides", async () => {
      const { shell, run, scene } = await stepSlider();
      shell.field.steps += stepsIn(GLOW_AFTER_MS);

      run.advance(SLIDE_MS / 2);

      expect({
        sliding: leftOfPlace(scene, cellIndex(1, 0)) > 0,
        framed: scene.glow.images[0]?.x,
      }).toEqual({
        sliding: true,
        framed: scene.bricks.images[cellIndex(1, 0)]?.x,
      });
    });

    it("frames the last bricks a level needs once none has broken for a while", async () => {
      const { shell, run, scene } = await startBoard((shell) => {
        shell.showField(["o3#"]);
      });
      shell.field.steps = stepsIn(GLOW_AFTER_MS) - 1;
      run.advance(16);
      const before = showing(scene.glow.images);

      shell.field.steps = stepsIn(GLOW_AFTER_MS);
      run.advance(16);

      const y = toCanvasY(metricsAt(), BRICKS_TOP + 0.5);

      expect({
        before,
        after: scene.glow.images
          .filter((image) => image.visible)
          .map((image) => [image.x, image.y, image.alpha]),
      }).toEqual({
        before: 0,
        after: [
          [toCanvasX(metricsAt(), 1), y, 1],
          [toCanvasX(metricsAt(), 3), y, 1],
        ],
      });
    });

    it("darkens the last bricks' glow as one of them breaks", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.steps = stepsIn(GLOW_AFTER_MS);
      run.advance(16);

      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
      run.advance(16);

      expect(showing(scene.glow.images)).toBe(0);
    });

    it("glows a new level's last bricks from when it started", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.steps = 2 * stepsIn(GLOW_AFTER_MS);
      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
      run.advance(16);

      shell.showField(ROWS_DRAWN);
      run.advance(16);
      shell.field.steps = stepsIn(GLOW_AFTER_MS);
      run.advance(16);

      expect(showing(scene.glow.images)).toBe(2);
    });
  });
});
