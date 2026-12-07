import { BOLT_INSET, PADDLE_TOP } from "../../rules/tuning";
import {
  PADDLE_FRAMES,
  hookCount,
  paddleShape,
} from "../../view/art/paddle_art";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { MEET_MS } from "../../view/effects/timing";
import { DARK, LIGHT, metricsAt, showing, startBoard } from "../testing/board";
import { meetPaddle } from "../testing/scene_helpers";

describe("PaddlePainter", () => {
  describe("the paddle", () => {
    it("is drawn at its width, its middle at the paddle's, its top on the paddle's line and its caps' middles a cap's radius in from its ends", async () => {
      const { shell, scene } = await startBoard();
      const metrics = metricsAt();
      const { bar } = paddleShape(metrics);
      const paddle = shell.field.paddle;
      const x = toCanvasX(metrics, paddle.x);
      const top = toCanvasY(metrics, PADDLE_TOP);
      const width = Math.round(paddle.width * metrics.unit);

      expect({
        ends: scene.paddle.ends.map((end) => [end.x, end.y]),
        middle: scene.paddle.body.x,
        top: scene.paddle.body.y,
      }).toEqual({
        ends: [
          [x - width / 2 + bar / 2, top + bar / 2],
          [x + width / 2 - bar / 2, top + bar / 2],
        ],
        middle: x,
        top,
      });
    });

    it("lays its body over its caps' inner halves, its lip under its bar between the caps' middles, and its pad along its top", async () => {
      const { shell, scene } = await startBoard();
      const metrics = metricsAt();
      const { bar, lip, inner, pad } = paddleShape(metrics);
      const width = Math.round(shell.field.paddle.width * metrics.unit);
      const top = toCanvasY(metrics, PADDLE_TOP);
      const { body, lip: under, pad: over } = scene.paddle;

      expect({
        body: [body.displayWidth, body.displayHeight],
        lip: [under.displayWidth, under.displayHeight, under.y],
        pad: [over.displayWidth, over.displayHeight, over.y],
      }).toEqual({
        body: [width - 2 * inner, bar],
        lip: [width - bar, bar, top + lip],
        pad: [width - 2 * (inner + pad.inset), pad.height, top + pad.top],
      });
    });

    it("flips its right end, so its bolt lies toward its outer side", async () => {
      const { scene } = await startBoard();

      expect(scene.paddle.ends.map((end) => end.flipX)).toEqual([false, true]);
    });

    it("draws its lip, then its ends, its body and its pad over them, then its hooks and cannons, each from its frame", async () => {
      const { scene } = await startBoard();
      const { lip, ends, body, pad, hooks, cannons } = scene.paddle;
      const parts = [lip, ...ends, body, pad, ...hooks, ...cannons];

      expect({
        order: parts.map((part) => lip.displayList?.getIndex(part)),
        frames: [ends[0], hooks[0], cannons[0]].map(
          (image) => image?.frame.name,
        ),
      }).toEqual({
        order: parts.map((_, i) => i),
        frames: [PADDLE_FRAMES.end, PADDLE_FRAMES.hook, PADDLE_FRAMES.cannon],
      });
    });

    it("is drawn where a new layout puts it", async () => {
      const { shell, run, scene } = await startBoard();
      const metrics = metricsAt(600, 400);

      run.game.scale.resize(600, 400);
      run.advance(16);

      expect([scene.paddle.body.x, scene.paddle.body.y]).toEqual([
        toCanvasX(metrics, shell.field.paddle.x),
        toCanvasY(metrics, PADDLE_TOP),
      ]);
    });

    it("is drawn between its last place and its next", async () => {
      const { shell, run, scene } = await startBoard();
      const paddle = shell.field.paddle;
      paddle.lastX = 10;
      paddle.x = 12;

      shell.alpha = 0.25;
      run.advance(16);

      expect(scene.paddle.body.x).toBe(toCanvasX(metricsAt(), 10.5));
    });

    it.each([
      ["laser", true, false],
      ["catch", false, true],
      [null, false, false],
    ] as const)(
      "shows, in %s mode, the cannons: %s, and the hooks: %s",
      async (mode, cannons, hooks) => {
        const { shell, run, scene } = await startBoard();
        const metrics = metricsAt();
        const fit = hookCount(
          Math.round(shell.field.paddle.width * metrics.unit),
          paddleShape(metrics),
        );

        shell.field.mode = mode;
        run.advance(16);

        expect({
          cannons: scene.paddle.cannons.map((cannon) => cannon.visible),
          hooks: showing(scene.paddle.hooks),
        }).toEqual({ cannons: [cannons, cannons], hooks: hooks ? fit : 0 });
      },
    );

    it("stands a laser's cannons on its top, over its ends", async () => {
      const { shell, run, scene } = await startBoard();
      const metrics = metricsAt();
      const x = toCanvasX(metrics, shell.field.paddle.x);
      const inset =
        Math.round(shell.field.paddle.width * metrics.unit) / 2 -
        BOLT_INSET * metrics.unit;
      const top = toCanvasY(metrics, PADDLE_TOP);

      shell.field.mode = "laser";
      run.advance(16);

      expect(
        scene.paddle.cannons.map((cannon) => [cannon.x, cannon.y]),
      ).toEqual([
        [x - inset, top],
        [x + inset, top],
      ]);
    });

    it("stands a catching paddle's hooks on its top, a pitch apart about its middle", async () => {
      const { shell, run, scene } = await startBoard();
      const metrics = metricsAt();
      const shape = paddleShape(metrics);
      const x = toCanvasX(metrics, shell.field.paddle.x);
      const count = hookCount(
        Math.round(shell.field.paddle.width * metrics.unit),
        shape,
      );
      /** Rounds away what adding to the paddle's place leaves of a float's last digits. */
      const near = (offset: number): number => Number(offset.toFixed(6));

      shell.field.mode = "catch";
      run.advance(16);

      const shown = scene.paddle.hooks.filter((hook) => hook.visible);
      expect({
        offsets: shown.map((hook) => near(hook.x - x)),
        tops: new Set(shown.map((hook) => hook.y)),
      }).toEqual({
        offsets: Array.from({ length: count }, (_, i) =>
          near((i - (count - 1) / 2) * shape.hooks.pitch),
        ),
        tops: new Set([toCanvasY(metrics, PADDLE_TOP)]),
      });
    });

    it("stands more hooks along it as it widens", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.mode = "catch";
      run.advance(16);
      const before = showing(scene.paddle.hooks);

      shell.field.paddle.width = 6;
      run.advance(16);

      expect(showing(scene.paddle.hooks)).toBeGreaterThan(before);
    });

    it("keeps its ends round as it widens", async () => {
      const { shell, run, scene } = await startBoard();
      const widths = scene.paddle.ends.map((end) => end.displayWidth);
      const { inner } = paddleShape(metricsAt());

      shell.field.paddle.width = 6;
      run.advance(16);

      expect({
        ends: scene.paddle.ends.map((end) => end.displayWidth),
        body: scene.paddle.body.displayWidth,
      }).toEqual({
        ends: widths,
        body: Math.round(6 * metricsAt().unit) - 2 * inner,
      });
    });

    it("is painted in the palette, and anew in a new one", async () => {
      const { shell, run, scene } = await startBoard();
      const before = scene.paddle.body.fillColor;

      shell.colors = DARK;
      run.advance(16);

      expect({
        before,
        body: scene.paddle.body.fillColor,
        lip: scene.paddle.lip.fillColor,
        pad: scene.paddle.pad.fillColor,
      }).toEqual({
        before: LIGHT.paddle,
        body: DARK.paddle,
        lip: DARK.paddleInks.lip,
        pad: DARK.paddleInks.pad,
      });
    });
  });

  describe("a ball meeting the paddle", () => {
    it("dips the pad a tenth of a unit, in whole pixels, the rest of the paddle still", async () => {
      const { shell, scene } = await meetPaddle();
      const metrics = metricsAt();
      const top = toCanvasY(metrics, shell.field.paddle.top);

      expect({
        pad: scene.paddle.pad.y,
        body: scene.paddle.body.y,
      }).toEqual({
        pad:
          top + paddleShape(metrics).pad.top + Math.round(0.1 * metrics.unit),
        body: top,
      });
    });

    it("raises the pad again once their meeting is over", async () => {
      const { shell, run, scene } = await meetPaddle();
      const metrics = metricsAt();

      run.advance(MEET_MS);

      expect(scene.paddle.pad.y).toBe(
        toCanvasY(metrics, shell.field.paddle.top) +
          paddleShape(metrics).pad.top,
      );
    });
  });
});
