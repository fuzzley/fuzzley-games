import { capsuleFrame } from "../../view/art/capsule_art";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { metricsAt, placed, showing, startBoard } from "../testing/board";

describe("CapsulePainter", () => {
  describe("the capsules", () => {
    it("are drawn falling between their last place and their next, each in its frame", async () => {
      const { shell, run, scene } = await startBoard();
      Object.assign(shell.field.falling[0] ?? {}, {
        live: true,
        id: "slow",
        x: 5,
        y: 10,
        lastY: 9,
      });

      shell.alpha = 0.25;
      run.advance(16);

      expect(placed(scene.capsules.images[0])).toEqual({
        visible: true,
        frame: capsuleFrame("slow"),
        x: toCanvasX(metricsAt(), 5),
        y: toCanvasY(metricsAt(), 9.25),
      });
    });

    it("hide a capsule once it stops falling", async () => {
      const { shell, run, scene } = await startBoard();
      const falling = shell.field.falling[0];
      if (falling) falling.live = true;
      run.advance(16);

      if (falling) falling.live = false;
      run.advance(16);

      expect(showing(scene.capsules.images)).toBe(0);
    });
  });
});
