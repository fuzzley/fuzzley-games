import { FUZZBALL_LOOK } from "@fz/phaser/fuzzball";
import type { GameObjects } from "phaser";
import { BALL_RADIUS } from "../../rules/tuning";
import { ballOf, throwBall } from "../../testing/field_picture";
import { BALL_EYES_FRAME, ballFrame, ballGrid } from "../../view/art/ball_art";
import { FRAMES } from "../../view/art/effect_frames";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { DEEPEST_SQUASH } from "../../view/effects/flourish";
import { MEET_MS } from "../../view/effects/timing";
import {
  type FakeShell,
  metricsAt,
  placed,
  startBoard,
} from "../testing/board";
import { meetPaddle, moveAcross, scaleOf } from "../testing/scene_helpers";

/** Sets a shell's paddle up to catch the balls it meets. */
function catching(shell: FakeShell): void {
  shell.field.mode = "catch";
}

/** The scale of a ball as it meets the paddle, wider and flatter, across and down. */
const SQUASHED = [DEEPEST_SQUASH.across, DEEPEST_SQUASH.down];

describe("BallPainter", () => {
  describe("the balls", () => {
    it("show the ball waiting on the paddle, in its kind's frame", async () => {
      const { scene } = await startBoard();

      const shown = scene.balls.images.filter((image) => image.visible);

      expect(shown.map((image) => image.frame.name)).toEqual([
        ballFrame("normal", 0),
      ]);
    });

    it("are drawn between their last place and their next", async () => {
      const { shell, run, scene } = await startBoard();
      const ball = throwBall(shell.field, 3, 20, 0);
      ball.x = 4;
      ball.y = 19;

      shell.alpha = 0.25;
      run.advance(16);

      expect(scene.balls.images[0]).toMatchObject({
        x: toCanvasX(metricsAt(), 3.25),
        y: toCanvasY(metricsAt(), 19.75),
      });
    });

    it("take the frame of the balls' kind", async () => {
      const { shell, run, scene } = await startBoard();

      shell.field.ballKind = "fire";
      run.advance(16);

      expect(scene.balls.images[0]?.frame.name).toBe(ballFrame("fire", 0));
    });

    it("lift a normal ball's fur as the streak climbs", async () => {
      const { shell, run, scene } = await startBoard();

      shell.field.streak = 20;
      run.advance(16);

      expect(scene.balls.images[0]?.frame.name).toBe(ballFrame("normal", 20));
    });

    it("draw a friend in its ink, its fur lifted by the streak as a normal ball's is", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 6, 20, 0, 1).ink = 2;

      shell.field.streak = 20;
      run.advance(16);

      expect(
        scene.balls.images.slice(0, 2).map((image) => image.frame.name),
      ).toEqual([ballFrame("normal", 20), ballFrame("normal", 20, 2)]);
    });

    it("stand a sight under a friend that seeks, as under the player's own ball", async () => {
      const { shell, run, scene } = await startBoard();
      const friend = throwBall(shell.field, 6, 20, 0, 1);
      friend.ink = 2;
      friend.seeks = true;

      run.advance(16);

      expect(placed(scene.balls.sights[1])).toEqual({
        visible: true,
        frame: FRAMES.sight,
        x: toCanvasX(metricsAt(), 6),
        y: toCanvasY(metricsAt(), 20),
      });
    });

    it("stand a sight under a ball that seeks, where it is drawn, and none under one that doesn't", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 3, 20, 0, 0).seeks = true;
      throwBall(shell.field, 6, 20, 0, 1);

      run.advance(16);

      expect(scene.balls.sights.slice(0, 2).map(placed)).toEqual([
        {
          visible: true,
          frame: FRAMES.sight,
          x: toCanvasX(metricsAt(), 3),
          y: toCanvasY(metricsAt(), 20),
        },
        expect.objectContaining({ visible: false }),
      ]);
    });

    it("stand a sight under every ball in flight while a Seeker is in play", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.seeking = true;
      throwBall(shell.field, 3, 20, 0, 0);
      throwBall(shell.field, 6, 20, 0, 1);

      run.advance(16);

      expect(
        scene.balls.sights.slice(0, 2).map((sight) => sight.visible),
      ).toEqual([true, true]);
    });

    it("stand no sight under a ball held on the paddle, though a Seeker is in play", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.seeking = true;

      run.advance(16);

      expect({
        ball: scene.balls.images[0]?.visible,
        sight: scene.balls.sights[0]?.visible,
      }).toEqual({ ball: true, sight: false });
    });

    it("hide a ball's sight with it once it is lost", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 3, 20, 0).seeks = true;
      run.advance(16);

      ballOf(shell.field).live = false;
      run.advance(16);

      expect(scene.balls.sights[0]?.visible).toBe(false);
    });

    it("lay each sight under the balls, and their eyes over them", async () => {
      const { scene } = await startBoard();
      const { sights, images, eyes } = scene.balls;
      const index = (image: GameObjects.Image | undefined): number =>
        image?.displayList?.getIndex(image) ?? NaN;

      expect([
        index(sights.at(-1)) < index(images[0]),
        index(images.at(-1)) < index(eyes[0]),
      ]).toEqual([true, true]);
    });

    it("hide a ball once it is lost", async () => {
      const { shell, run, scene } = await startBoard();

      ballOf(shell.field).live = false;
      run.advance(16);

      expect(scene.balls.images[0]?.visible).toBe(false);
    });

    it("look the way they go, their eyes moved off their middle toward it", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 3, 20, 90);

      run.advance(16);

      const by = ballGrid(metricsAt());
      expect(scene.balls.eyes[0]).toMatchObject({
        visible: true,
        frame: { name: BALL_EYES_FRAME },
        x: toCanvasX(metricsAt(), 3) + FUZZBALL_LOOK.across * by,
        y: toCanvasY(metricsAt(), 20),
      });
    });

    it("hide a ball's eyes with it once it is lost", async () => {
      const { shell, run, scene } = await startBoard();

      ballOf(shell.field).live = false;
      run.advance(16);

      expect(scene.balls.eyes[0]?.visible).toBe(false);
    });
  });

  describe("fire ball embers", () => {
    it("leaves an ember for each gap a fire ball goes, however often it is drawn", async () => {
      const { shell, run, scene } = await startBoard();
      const ball = throwBall(shell.field, 4, 20, 0);
      shell.field.ballKind = "fire";
      run.advance(16);

      moveAcross(run, ball, 6.1, 3, 16);
      const atSixty = scene.balls.embers.getAliveParticleCount();
      run.advance(100);
      moveAcross(run, ball, 8.1, 6, 8);
      const atOneTwenty = scene.balls.embers.getAliveParticleCount();

      expect([atSixty, atOneTwenty]).toEqual([10, 10]);
    });

    it("starts a fire ball's trail where it shows, not where its place's last ball went", async () => {
      const { shell, run, scene } = await startBoard();
      const ball = throwBall(shell.field, 4, 20, 0);
      shell.field.ballKind = "fire";
      run.advance(16);
      ball.live = false;
      run.advance(16);

      throwBall(shell.field, 5, 20, 0);
      run.advance(16);

      expect(scene.balls.embers.getAliveParticleCount()).toBe(0);
    });

    it("leaves no ember under a fire ball standing still", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 4, 20, 0);
      shell.field.ballKind = "fire";

      run.advance(48);

      expect(scene.balls.embers.getAliveParticleCount()).toBe(0);
    });
  });

  describe("a ball meeting the paddle", () => {
    it("squashes the ball wider and flatter, its eyes with it", async () => {
      const { scene } = await meetPaddle();

      expect({
        ball: scaleOf(scene.balls.images[0]),
        eyes: scaleOf(scene.balls.eyes[0]),
      }).toEqual({ ball: SQUASHED, eyes: SQUASHED });
    });

    it("drops a caught ball and its eyes toward the paddle as it squashes, pressing its foot into the pad", async () => {
      const { run, scene } = await meetPaddle(catching);
      const dropped = DEEPEST_SQUASH.drop * BALL_RADIUS * metricsAt().unit;
      const [image, eyes] = [scene.balls.images[0], scene.balls.eyes[0]];
      const squashed = { ball: image?.y ?? NaN, eyes: eyes?.y ?? NaN };

      run.advance(MEET_MS);

      expect([
        squashed.ball - (image?.y ?? NaN),
        squashed.eyes - (eyes?.y ?? NaN),
      ]).toEqual([expect.closeTo(dropped), expect.closeTo(dropped)]);
    });

    it("rounds the ball again once their meeting is over", async () => {
      const { run, scene } = await meetPaddle();

      run.advance(MEET_MS);

      expect({
        ball: scaleOf(scene.balls.images[0]),
        eyes: scaleOf(scene.balls.eyes[0]),
      }).toEqual({ ball: [1, 1], eyes: [1, 1] });
    });

    it("squashes the ball nearest where they met, and no other", async () => {
      const { scene } = await meetPaddle((shell) => {
        throwBall(shell.field, 20, 10, 0, 1);
      });

      expect(scene.balls.images.slice(0, 2).map(scaleOf)).toEqual([
        SQUASHED,
        [1, 1],
      ]);
    });

    it("squashes a ball the paddle catches", async () => {
      const { shell, scene } = await meetPaddle(catching);

      expect({
        held: ballOf(shell.field, 0).held,
        ball: scaleOf(scene.balls.images[0]),
      }).toEqual({ held: true, ball: SQUASHED });
    });
  });
});
