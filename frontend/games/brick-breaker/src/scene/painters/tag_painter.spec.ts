import { lerp } from "@fz/core/math";
import { colorsOf, commandsOf, strokesOf } from "@fz/phaser/testing";
import { reshapeField } from "../../rules/field/field";
import { stepsIn } from "../../rules/stepper";
import { FIELD_HEIGHT, TALLEST_FIELD } from "../../rules/tuning";
import { tagFrame } from "../../view/art/capsule_art";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { TAG_SPACING, firstTagX, tagY } from "../../view/field/tags";
import {
  LIGHT,
  metricsAt,
  placed,
  showing,
  startBoard,
  tallestMetrics,
} from "../testing/board";

describe("TagPainter", () => {
  describe("the tags", () => {
    it("lie under the paddle of a taller field", async () => {
      const { shell, run, scene } = await startBoard();
      reshapeField(shell.field, TALLEST_FIELD);
      shell.field.effects.net.capsule = "net";

      run.advance(16);

      expect(scene.tags.images.net.y).toBe(
        toCanvasY(tallestMetrics(), tagY(TALLEST_FIELD)),
      );
    });

    it("show each effect in play in a row under the paddle, in its capsule's frame", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.effects["paddle-size"].capsule = "wide";
      shell.field.effects["paddle-size"].endsAt = stepsIn(20_000);
      shell.field.effects.net.capsule = "net";
      const metrics = metricsAt();
      const first = firstTagX(shell.field.paddle.x, 2);

      run.advance(16);

      expect([
        placed(scene.tags.images["paddle-size"]),
        placed(scene.tags.images.net),
      ]).toEqual([
        {
          visible: true,
          frame: tagFrame("wide"),
          x: toCanvasX(metrics, first),
          y: toCanvasY(metrics, tagY(FIELD_HEIGHT)),
        },
        {
          visible: true,
          frame: tagFrame("net"),
          x: toCanvasX(metrics, first + TAG_SPACING),
          y: toCanvasY(metrics, tagY(FIELD_HEIGHT)),
        },
      ]);
    });

    it("draw a ring for each tag, in its capsule's tone", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.effects.pace.capsule = "fast";
      shell.field.effects.pace.endsAt = stepsIn(10_000);

      run.advance(16);

      expect(colorsOf(scene.tags.rings)).toEqual(
        expect.arrayContaining([LIGHT.wall, LIGHT.capsules.bad]),
      );
    });

    it("follow the paddle between its last place and its next", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.effects.net.capsule = "net";
      shell.field.paddle.lastX = 10;
      shell.field.paddle.x = 12;

      shell.alpha = 0.25;
      run.advance(16);

      expect(scene.tags.images.net.x).toBe(
        toCanvasX(metricsAt(), firstTagX(lerp(10, 12, 0.25), 1)),
      );
    });

    it("empty each tag's ring as its time runs out", async () => {
      const { shell, run, scene } = await startBoard();
      const wide = shell.field.effects["paddle-size"];
      wide.capsule = "wide";
      wide.endsAt = shell.field.steps + stepsIn(20_000) / 2;

      run.advance(16);

      // Half the time left draws half the ring, from its top round to its foot.
      expect(strokesOf(scene.tags.rings)).toContainEqual(
        expect.objectContaining({
          start: -Math.PI / 2,
          end: expect.closeTo(Math.PI / 2, 9) as unknown,
          anticlockwise: false,
        }),
      );
    });

    it("show none, and no rings, while no effect is in play", async () => {
      const { scene } = await startBoard();

      expect({
        tags: showing(Object.values(scene.tags.images)),
        rings: commandsOf(scene.tags.rings).length,
      }).toEqual({ tags: 0, rings: 0 });
    });
  });
});
