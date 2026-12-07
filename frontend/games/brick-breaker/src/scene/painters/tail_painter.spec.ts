import { MAX_BALLS } from "../../rules/tuning";
import { ballOf, throwBall } from "../../testing/field_picture";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { TAIL_GAP, TAIL_MOST } from "../../view/effects/tail";
import { LIGHT, metricsAt, startBoard } from "../testing/board";
import { flyAcross, moveAcross, tailDotsOf } from "../testing/scene_helpers";

describe("TailPainter", () => {
  describe("a ball's tail", () => {
    it.each([
      [4, 0],
      [5, 4],
      [10, 6],
      [20, TAIL_MOST],
    ])(
      "follows a ball in a streak of %i with %i dots",
      async (streak, dots) => {
        const { scene } = await flyAcross(streak);

        const shown = tailDotsOf(scene);

        expect(shown).toHaveLength(dots);
      },
    );

    it("lays its dots at the ball's last places, a gap apart behind it, nearest first", async () => {
      const { scene } = await flyAcross(20);
      const metrics = metricsAt();

      const places = tailDotsOf(scene).map(({ x, y }) => ({ x, y }));

      expect(places).toEqual(
        Array.from({ length: TAIL_MOST }, (_, dot) => ({
          x: toCanvasX(metrics, 14 - (dot + 1) * TAIL_GAP),
          y: toCanvasY(metrics, 20),
        })),
      );
    });

    it("fades and shrinks its dots from the nearest back, in the balls' color", async () => {
      const { scene } = await flyAcross(20);

      const dots = tailDotsOf(scene);

      expect({
        fainter: dots.every((dot, i) => dot.alpha < (dots[i - 1]?.alpha ?? 1)),
        smaller: dots.every((dot, i) => dot.scale < (dots[i - 1]?.scale ?? 2)),
        tints: new Set(dots.map((dot) => dot.tint)),
      }).toEqual({
        fainter: true,
        smaller: true,
        tints: new Set([LIGHT.balls.normal]),
      });
    });

    it("tints a friend's tail by its ink", async () => {
      const { scene } = await flyAcross(20, (shell) => {
        ballOf(shell.field, 0).ink = 2;
      });

      const dots = tailDotsOf(scene);

      expect(new Set(dots.map((dot) => dot.tint))).toEqual(
        new Set([LIGHT.friendInks[2]]),
      );
    });

    it("follows each ball in flight with a tail of its own", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 2, 20, 90);
      const second = throwBall(shell.field, 2, 10, 90, 1);
      shell.field.streak = 20;

      moveAcross(run, second, 14, 24, 16);

      expect(
        scene.tails.byBall.map(
          ({ dots }) => dots.filter((dot) => dot.visible).length,
        ),
      ).toEqual(
        Array.from({ length: MAX_BALLS }, (_, ball) =>
          ball === 1 ? TAIL_MOST : 0,
        ),
      );
    });

    it("follows a ball where it is drawn, between its last place and its next", async () => {
      const { shell, run, scene } = await flyAcross(20);
      const ball = ballOf(shell.field, 0);
      ball.lastX = 14;
      ball.x = 16;

      shell.alpha = 0.5;
      run.advance(16);

      expect(tailDotsOf(scene)[0]?.x).toBe(
        toCanvasX(metricsAt(), 15 - TAIL_GAP),
      );
    });

    it("goes as the paddle ends the streak", async () => {
      const { shell, run, scene } = await flyAcross(20);

      shell.field.streak = 0;
      run.advance(16);

      expect(tailDotsOf(scene)).toEqual([]);
    });

    it("goes as the ball comes to rest on the paddle", async () => {
      const { shell, run, scene } = await flyAcross(20);

      ballOf(shell.field, 0).held = true;
      run.advance(16);

      expect(tailDotsOf(scene)).toEqual([]);
    });

    it("starts afresh where the ball comes out of a portal, though it went into one near", async () => {
      const { shell, run, scene } = await flyAcross(20);
      const ball = ballOf(shell.field, 0);
      Object.assign(ball, { x: 10, y: 14, lastX: 10, lastY: 14, jumpedAt: 1 });

      run.advance(16);

      expect(tailDotsOf(scene)).toEqual([]);
    });
  });
});
