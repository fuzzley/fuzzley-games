import { cssHex } from "@fz/phaser/color";
import { GameObjects } from "phaser";
import { hitBrick } from "../../rules/bricks/bricks";
import { ballOf, brickAt } from "../../testing/field_picture";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { STREAK_STEPS } from "../../view/effects/streak";
import { STREAK_MS } from "../../view/effects/timing";
import { DARK, LIGHT, metricsAt, startBoard } from "../testing/board";
import {
  countShown,
  countsOf,
  markedAt,
  stepTo,
} from "../testing/scene_helpers";

/**
 * Stands in for the page's font loading, holding each load until the spec
 * lets them all finish or fail, and returns the fonts asked for and what
 * finishes or fails them.
 */
function holdFontLoads(): {
  readonly asked: readonly string[];
  readonly finish: () => void;
  readonly fail: () => void;
} {
  const asked: string[] = [];
  const held: { finish: () => void; fail: () => void }[] = [];
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      load: (font: string): Promise<[]> => {
        asked.push(font);
        return new Promise((resolve, reject) => {
          held.push({
            finish: () => {
              resolve([]);
            },
            fail: () => {
              reject(new DOMException("The face didn't load.", "NetworkError"));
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
    finish: () => {
      for (const load of held) load.finish();
    },
    fail: () => {
      for (const load of held) load.fail();
    },
  };
}

/**
 * Watches for a text's style measured again, and returns what reads the
 * styles measured so far.
 *
 * What a count measures can't be read through Phaser's types, so a spec
 * reads that it was measured again.
 */
function watchMeasures(): () => unknown[] {
  const measured = vi.spyOn(GameObjects.TextStyle.prototype, "update");
  onTestFinished(() => {
    measured.mockRestore();
  });
  return () =>
    measured.mock.contexts.filter(
      (_, i) => measured.mock.calls[i]?.[0] === true,
    );
}

describe("StreakPainter", () => {
  describe("a streak's step", () => {
    it("rings the ball as a broken brick takes the streak to a step, in the balls' color", async () => {
      const { scene } = await stepTo(5);
      const metrics = metricsAt();

      const { ring } = scene.streak;

      expect({
        visible: ring.visible,
        x: ring.x,
        y: ring.y,
        tint: ring.tint,
      }).toEqual({
        visible: true,
        x: toCanvasX(metrics, 6),
        y: toCanvasY(metrics, 12),
        tint: LIGHT.balls.normal,
      });
    });

    it.each(STREAK_STEPS)(
      "shows a streak of %i beside the ball, above it and to its right, in whole pixels",
      async (streak) => {
        const { scene } = await stepTo(streak);
        const metrics = metricsAt();

        const count = countShown(scene);

        expect({
          text: count?.text,
          right: (count?.x ?? 0) > toCanvasX(metrics, 6),
          above:
            (count?.y ?? 0) + (count?.height ?? 0) < toCanvasY(metrics, 12),
          whole: Number.isInteger(count?.x) && Number.isInteger(count?.y),
        }).toEqual({
          text: String(streak),
          right: true,
          above: true,
          whole: true,
        });
      },
    );

    it("writes the count in the balls' color, outlined as a ball is", async () => {
      const { scene } = await stepTo(5);

      const style = countShown(scene)?.style;

      expect({ color: style?.color, stroke: style?.stroke }).toEqual({
        color: cssHex(LIGHT.balls.normal),
        stroke: cssHex(LIGHT.outline),
      });
    });

    it("writes each count again in a new palette", async () => {
      const { shell, run, scene } = await startBoard();

      shell.colors = DARK;
      run.advance(16);

      expect(new Set(countsOf(scene).map(({ style }) => style.color))).toEqual(
        new Set([cssHex(DARK.balls.normal)]),
      );
    });

    it("spreads the ring and fades it and the count, then hides both once its time is up", async () => {
      const { run, scene } = await stepTo(5);
      const { ring } = scene.streak;
      const started = ring.scale;

      run.advance(STREAK_MS * 0.75);
      const playing = {
        spread: ring.scale > started,
        ring: ring.alpha < 1,
        count: (countShown(scene)?.alpha ?? 1) < 1,
      };
      run.advance(STREAK_MS);

      expect({ playing, ring: ring.visible, count: countShown(scene) }).toEqual(
        {
          playing: { spread: true, ring: true, count: true },
          ring: false,
          count: undefined,
        },
      );
    });

    it("follows the ball as it goes", async () => {
      const { shell, run, scene } = await stepTo(5);
      const ball = ballOf(shell.field, 0);

      ball.x = 8;
      ball.lastX = 8;
      run.advance(16);

      expect(scene.streak.ring.x).toBe(toCanvasX(metricsAt(), 8));
    });

    it("plays nothing as a broken brick lengthens the streak between steps", async () => {
      const { scene } = await stepTo(6);

      expect({
        ring: scene.streak.ring.visible,
        count: countShown(scene),
      }).toEqual({ ring: false, count: undefined });
    });

    it("writes each count again in the page's font once the page has loaded it", async () => {
      const fonts = holdFontLoads();
      const { scene } = await startBoard(undefined, (game) => {
        game.canvas.style.fontFamily = "Figtree";
      });
      const counts = countsOf(scene);
      const measuredAgain = watchMeasures();

      fonts.finish();
      await Promise.resolve();

      expect({
        families: new Set(counts.map(({ style }) => style.fontFamily)),
        asked: fonts.asked,
        measuredAgain: measuredAgain(),
      }).toEqual({
        families: new Set(["Figtree"]),
        asked: ["700 16px Figtree"],
        measuredAgain: counts.map(({ style }) => style),
      });
    });

    it("writes no count again once the scene has ended before the page loaded its font", async () => {
      const fonts = holdFontLoads();
      const { run, scene } = await startBoard(undefined, (game) => {
        game.canvas.style.fontFamily = "Figtree";
      });
      const measuredAgain = watchMeasures();
      run.game.scene.stop(scene.key);

      fonts.finish();
      await Promise.resolve();

      expect({ asked: fonts.asked, measuredAgain: measuredAgain() }).toEqual({
        asked: ["700 16px Figtree"],
        measuredAgain: [],
      });
    });

    it("leaves each count in the fallback where the page can't load its font", async () => {
      const fonts = holdFontLoads();
      await startBoard(undefined, (game) => {
        game.canvas.style.fontFamily = "Figtree";
      });
      const measuredAgain = watchMeasures();

      fonts.fail();
      await Promise.resolve();

      expect({ asked: fonts.asked, measuredAgain: measuredAgain() }).toEqual({
        asked: ["700 16px Figtree"],
        measuredAgain: [],
      });
    });

    it.each([5, 15])(
      "writes the ring and the count of %i in the color of the balls' kind, at a mark of 15",
      async (streak) => {
        const { scene } = await stepTo(streak, (shell) => {
          markedAt(15)(shell);
          shell.field.ballKind = "fire";
        });

        expect({
          ring: scene.streak.ring.tint,
          count: countShown(scene)?.style.color,
        }).toEqual({
          ring: LIGHT.balls.fire,
          count: cssHex(LIGHT.balls.fire),
        });
      },
    );

    it("writes the ring and the count in a friend's ink, about a friend", async () => {
      const { scene } = await stepTo(5, (shell) => {
        ballOf(shell.field, 0).ink = 2;
      });
      const ink = LIGHT.friendInks[2] ?? NaN;

      expect({
        ring: scene.streak.ring.tint,
        count: countShown(scene)?.style.color,
      }).toEqual({ ring: ink, count: cssHex(ink) });
    });

    it("shows the newest step's count alone", async () => {
      const { shell, run, scene } = await stepTo(5);

      shell.field.streak = 9;
      hitBrick(shell.field, brickAt(shell.field, 1, 0), 6, 12, "breaks");
      run.advance(16);

      expect(
        countsOf(scene)
          .filter((count) => count.visible)
          .map((count) => count.text),
      ).toEqual(["10"]);
    });

    it("rings the ball and shows the streak's count as a broken brick takes it to the level's mark", async () => {
      const { scene } = await stepTo(15, markedAt(15));

      expect({
        ring: scene.streak.ring.visible,
        count: countShown(scene)?.text,
      }).toEqual({ ring: true, count: "15" });
    });

    it("shows a mark on a step with the step's count alone, writing no second", async () => {
      const { scene } = await stepTo(10, markedAt(10));

      expect({
        shown: countsOf(scene)
          .filter((count) => count.visible)
          .map((count) => count.text),
        mark: scene.streak.markCount.text,
      }).toEqual({ shown: ["10"], mark: "" });
    });

    it("writes each level's mark as it starts", async () => {
      const { shell, run, scene } = await startBoard(markedAt(15));
      const first = scene.streak.markCount.text;

      markedAt(30)(shell);
      run.advance(16);

      expect([first, scene.streak.markCount.text]).toEqual(["15", "30"]);
    });
  });
});
