import { AIMS, AIMS_PER_DEGREE } from "@fz/brick-wall/rules/aims";
import { COLUMNS, RADIUS } from "@fz/brick-wall/rules/field";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import { thirdsOf } from "@fz/brick-wall/rules/wall";
import {
  COUNT_GROUP,
  COUNT_PITCH,
  GROUP_GAP,
  JUMP_LINE,
} from "@fz/brick-wall/scene/field_painter";
import { MOST_STRUCK } from "@fz/brick-wall/scene/guide";
import { STRAIGHT_UP } from "@fz/brick-wall/view/aim_settings";
import { MOST_FINGERS, aimToward } from "@fz/brick-wall/view/aiming";
import { toCanvas } from "@fz/brick-wall/view/field_metrics";
import { Core } from "phaser";
import { type Guide, guideOf } from "../rules/flight/guide";
import { WALL_LEGEND } from "../rules/levels/legend";
import { GUIDE_PAST_TURN } from "../rules/tuning";
import { FRAMES } from "../view/art/frames";
import { MOST_GUIDE_DOTS } from "./atlas";
import {
  PLAIN,
  frameOf,
  metricsAt,
  resizeTo,
  showing,
  startBoard,
} from "./testing/wall_scene_harness";

/** Returns where a dot of the jump line's count stands, in field units, counted from its end, on a field of the depth given: the first a gap of the line's and half the count's pitch short of the right wall, and a group's gap further on after each group. */
function countPlace(at: number, depth: number): { x: number; y: number } {
  const x =
    COLUMNS -
    (JUMP_LINE.gap +
      (at + 0.5) * COUNT_PITCH +
      Math.floor(at / COUNT_GROUP) * GROUP_GAP);
  return { x, y: thirdsOf(depth).jumpLine };
}

describe("WallScene, steering and guide", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("the steering", () => {
    it("turns the aim as an arrow key is pressed", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "ArrowLeft", "ArrowLeft");
      run.advance(16);

      expect(shell.steers.at(-1)).toMatchObject({
        aim: STRAIGHT_UP + AIMS_PER_DEGREE,
        keyed: true,
      });
    });

    it("lets the shot fly as Space is pressed", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "Space", " ");
      run.advance(16);

      expect(shell.steers.at(-1)?.release).toBe(true);
    });

    it("keeps the arrows and Space from the page, which would scroll", async () => {
      const { scene } = await startBoard();

      expect(scene.input.keyboard?.getCaptures()).toEqual(
        expect.arrayContaining([37, 38, 39, 40, 32]),
      );
    });

    it("calls off a charge building at Escape, which pauses nothing", async () => {
      const { shell, run } = await startBoard();
      run.key("keydown", "ArrowUp", "ArrowUp");
      run.advance(16);

      run.key("keydown", "Escape", "Escape");
      run.advance(16);

      expect({
        charge: shell.steers.at(-1)?.charge,
        commands: shell.commands,
      }).toEqual({ charge: 0, commands: [] });
    });

    it("follows two fingers, so a second press can call the shot off", async () => {
      const { scene } = await startBoard();

      expect(scene.input.manager.pointersTotal).toBe(MOST_FINGERS);
    });

    it("aims a pointing mouse from where the shell says the fuzzball waits", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 2;
      });
      const at = toCanvas(metricsAt(), 6, 6);
      run.pointer("move", at.x, at.y);
      run.advance(16);
      const from2 = shell.steers.at(-1)?.aim;

      shell.waiting = 7;
      run.advance(32);

      expect({ from2, from7: shell.steers.at(-1)?.aim }).toEqual({
        from2: aimToward(4, 6 - RADIUS),
        from7: aimToward(-1, 6 - RADIUS),
      });
    });

    it("aims a pointer on the field as a new layout lays it out", async () => {
      const board = await startBoard((each) => {
        each.waiting = 2;
      });
      resizeTo(board, 600, 500);

      const at = toCanvas(metricsAt(600, 500), 6, 6);
      board.run.pointer("move", at.x, at.y);
      board.run.advance(16);

      expect(board.shell.steers.at(-1)?.aim).toBe(aimToward(4, 6 - RADIUS));
    });

    it("keeps aiming from where the fuzzball last waited while it flies", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 2;
      });
      shell.waiting = null;
      run.advance(16);

      const at = toCanvas(metricsAt(), 6, 6);
      run.pointer("move", at.x, at.y);
      run.advance(16);

      expect(shell.steers.at(-1)?.aim).toBe(aimToward(4, 6 - RADIUS));
    });

    it("lets the shot fly as a mouse's press is let go", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 4.5;
      });
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(300);

      run.pointer("up", at.x, at.y);
      run.advance(16);

      expect(shell.steers.at(-1)).toMatchObject({ release: true, charge: 1 });
    });

    it("aims a mouse pointing past the field's frame, where the camera shows nothing", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.waiting = 4.5;
      });
      const metrics = metricsAt();
      const x = frameOf(scene).x - 4;
      const { y } = toCanvas(metrics, 0, 3);

      run.pointer("move", x, y);
      run.advance(16);

      expect(shell.steers.at(-1)?.aim).toBe(
        aimToward((x - metrics.x) / metrics.unit - 4.5, 3 - RADIUS),
      );
    });

    it("lets the shot fly as a mouse's press past the field's frame is let go", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.waiting = 4.5;
      });
      const x = frameOf(scene).x - 4;
      const { y } = toCanvas(metricsAt(), 0, 6);
      run.pointer("down", x, y);
      run.advance(300);

      run.pointer("up", x, y);
      run.advance(16);

      expect(shell.steers.at(-1)).toMatchObject({ release: true, charge: 1 });
    });

    it("lets the shot fly as a mouse's press is let go past the canvas", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 4.5;
      });
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(16);

      run.pointer("up", at.x, at.y, { on: document.body });
      run.advance(16);

      expect(shell.steers.at(-1)?.release).toBe(true);
    });

    it("turns the aim an aim each turn of the wheel", async () => {
      const { shell, run } = await startBoard();
      const at = toCanvas(metricsAt(), 4.5, 6);

      run.wheel(100, at.x, at.y);
      run.advance(16);

      expect(shell.steers.at(-1)?.aim).toBe(STRAIGHT_UP - 1);
    });

    it("calls a charge off at the mouse's right button, letting nothing fly as the press ends", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 4.5;
      });
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(600);
      const built = shell.steers.at(-1)?.charge;

      run.pointer("down", at.x, at.y, { button: 2 });
      run.advance(16);
      run.pointer("up", at.x, at.y);
      run.advance(16);

      expect({
        built,
        charge: shell.steers.at(-1)?.charge,
        flown: shell.steers.some((steer) => steer.release),
      }).toEqual({ built: 2, charge: 0, flown: false });
    });

    it("charges a finger held still where it points, and lets the shot fly as it lifts", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 2;
      });
      const at = toCanvas(metricsAt(), 6, 6);
      run.touch("start", at.x, at.y);
      run.advance(600);
      const held = shell.steers.at(-1)?.charge;

      run.touch("end", at.x, at.y);
      run.advance(16);
      const flown = shell.steers.find((steer) => steer.release);

      expect({ held, aim: flown?.aim, charge: flown?.charge }).toEqual({
        held: 2,
        aim: aimToward(4, 6 - RADIUS),
        charge: 2,
      });
    });

    it("hands the shell where a finger aims on the canvas", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 2;
      });
      const at = toCanvas(metricsAt(), 6, 6);

      run.touch("start", at.x, at.y);
      run.advance(16);

      expect(shell.steers.at(-1)).toMatchObject({
        touch: true,
        touchX: at.x,
        touchY: at.y,
      });
    });

    it("hands the shell no finger aiming for a mouse's press, held as it charges", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 2;
      });
      const at = toCanvas(metricsAt(), 6, 6);

      run.pointer("down", at.x, at.y);
      run.advance(600);

      expect(shell.steers.at(-1)).toMatchObject({ charge: 2, touch: false });
    });

    it("calls a pulled shot off as the browser takes its touch away", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 4.5;
        each.aimingSet = "pullBack";
      });
      const from = toCanvas(metricsAt(), 4.5, 8);
      const to = toCanvas(metricsAt(), 4.5, 5);
      run.touch("start", from.x, from.y);
      run.touch("move", to.x, to.y);
      run.advance(16);
      const pulled = shell.steers.at(-1)?.charge;

      run.touch("cancel", to.x, to.y);
      run.advance(16);

      expect({
        pulled,
        charge: shell.steers.at(-1)?.charge,
        flown: shell.steers.some((steer) => steer.release),
      }).toEqual({ pulled: 2, charge: 0, flown: false });
    });

    it("calls the press off as the player looks away", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 4.5;
      });
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(600);

      run.game.events.emit(Core.Events.BLUR);
      run.advance(16);
      run.pointer("up", at.x, at.y);
      run.advance(16);

      expect({
        charge: shell.steers.at(-1)?.charge,
        flown: shell.steers.some((steer) => steer.release),
      }).toEqual({ charge: 0, flown: false });
    });

    it("hands the steering how the mouse and fingers aim as the settings change", async () => {
      const { shell, run } = await startBoard((each) => {
        each.waiting = 2;
      });
      shell.aimingSet = "pullBack";
      run.advance(16);

      const at = toCanvas(metricsAt(), 6, 6);
      run.pointer("move", at.x, at.y);
      run.advance(16);

      expect(shell.steers.at(-1)?.aim).toBe(STRAIGHT_UP);
    });
  });

  describe("the guide", () => {
    it("outlines each brick the shot would punch through", async () => {
      const { scene } = await startBoard((shell) => {
        shell.casting = () => ({ dots: [], punched: [8, 7] });
      });

      expect(
        scene.guide.marks
          .filter((punch) => punch.visible)
          .map((punch) => ({
            x: punch.x,
            y: punch.y,
            frame: punch.frame.name,
          })),
      ).toEqual([
        { ...toCanvas(metricsAt(), 8.5, 5.5), frame: FRAMES.guidePunch },
        { ...toCanvas(metricsAt(), 7.5, 5.5), frame: FRAMES.guidePunch },
      ]);
    });

    it("draws the guide the rules cast for the shot steered, a dot at each of its places", async () => {
      const { start } = PLAIN;
      const { run, scene } = await startBoard((shell) => {
        shell.waiting = start.x;
        shell.casting = ({ aim, charge }) =>
          guideOf(start, { aim, charge }, GUIDE_PAST_TURN);
      });

      run.key("keydown", "ArrowLeft", "ArrowLeft");
      run.advance(16);

      const { dots } = guideOf(
        start,
        { aim: STRAIGHT_UP + AIMS_PER_DEGREE, charge: 0 },
        GUIDE_PAST_TURN,
      );
      const drawn = scene.guide.dots.filter((dot) => dot.visible);
      // Each on whole pixels, so within half a pixel of its place.
      expect({
        shown: drawn.length > 0,
        count: drawn.length,
        placed: drawn.every((dot, at) => {
          const place = toCanvas(
            metricsAt(),
            dots[at]?.x ?? 0,
            dots[at]?.y ?? 0,
          );
          return (
            Math.abs(dot.x - place.x) <= 0.5 && Math.abs(dot.y - place.y) <= 0.5
          );
        }),
      }).toEqual({ shown: true, count: dots.length, placed: true });
    });

    it("follows the aim as the shell casts it anew", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.waiting = 4.5;
        shell.casting = ({ aim }) => {
          const [dx, dy] = AIMS[aim] ?? [0, 0];
          return {
            dots: [{ x: 4.5 + 3 * dx, y: RADIUS + 3 * dy }],
            punched: [],
          };
        };
      });

      run.key("keydown", "ArrowLeft", "ArrowLeft");
      run.advance(16);

      const [dx, dy] = AIMS[STRAIGHT_UP + AIMS_PER_DEGREE] ?? [0, 0];
      const place = toCanvas(metricsAt(), 4.5 + 3 * dx, RADIUS + 3 * dy);
      const [dot] = scene.guide.dots;
      expect(Math.abs((dot?.x ?? 0) - place.x) <= 0.5).toBe(true);
    });

    it("leaves out a dot that would crowd a dot of the jump line's count, so the count reads alone", async () => {
      const { scene } = await startBoard((shell) => {
        const { x, y } = countPlace(0, shell.fieldShape.depth);
        shell.casting = () => ({
          dots: [
            { x, y },
            { x, y: y - 0.3 },
            { x, y: y - 0.5 },
          ],
          punched: [],
        });
      });

      // At 31 px a unit, a dot 4 px wide keeps its edge 0.22 of a unit,
      // 6.82 px, from a count's 4 px dot, so its middle 10.82 px from the
      // count's: one 9 px off, on whole pixels, is left out, one 16 px off
      // shown.
      expect({
        count: showing(scene.field.countDots),
        dots: scene.guide.dots.slice(0, 3).map((dot) => dot.visible),
      }).toEqual({ count: 2, dots: [false, false, true] });
    });

    it("shows a dot the count crowded once the count goes, under the same guide", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        const guide: Guide = {
          dots: [countPlace(1, each.fieldShape.depth)],
          punched: [],
        };
        each.casting = () => guide;
      });
      const [dot] = scene.guide.dots;
      const before = dot?.visible;

      shell.showWall(wallFrom(["#########"], WALL_LEGEND, { lowestRow: 1 }));
      run.advance(16);

      expect({ before, after: dot?.visible }).toEqual({
        before: false,
        after: true,
      });
    });

    it("holds the most dots and outlines it shows, made once", async () => {
      const { scene } = await startBoard();

      expect([scene.guide.dots.length, scene.guide.marks.length]).toEqual([
        MOST_GUIDE_DOTS,
        MOST_STRUCK,
      ]);
    });
  });
});
