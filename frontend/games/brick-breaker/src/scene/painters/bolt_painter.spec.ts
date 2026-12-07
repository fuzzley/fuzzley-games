import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { metricsAt, showing, startBoard } from "../testing/board";

describe("BoltPainter", () => {
  describe("the bolts", () => {
    it("are drawn rising between their last place and their next, hung from their tips", async () => {
      const { shell, run, scene } = await startBoard();
      Object.assign(shell.field.bolts[0] ?? {}, {
        live: true,
        x: 7,
        y: 20,
        lastY: 21,
      });

      shell.alpha = 0.5;
      run.advance(16);

      expect(scene.bolts.images[0]).toMatchObject({
        visible: true,
        originY: 0,
        x: toCanvasX(metricsAt(), 7),
        y: toCanvasY(metricsAt(), 20.5),
      });
    });

    it("hide those not rising", async () => {
      const { scene } = await startBoard();

      expect(showing(scene.bolts.images)).toBe(0);
    });
  });
});
