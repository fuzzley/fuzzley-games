import { stepsIn } from "../../rules/stepper";
import { MOST_GUIDE_DOTS, SLIDER_BEAT_MS } from "../../rules/tuning";
import { stepTimes } from "../../testing/field_picture";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { GUIDE_DELAY_MS } from "../../view/steering/steering";
import { DROP_IN_MS, GUIDE_FADE_MS } from "../../view/effects/timing";
import { MOST_OUTLINED } from "./guide_painter";
import {
  type Board,
  type FakeShell,
  aiming,
  showing,
  startBoard,
  stillness,
} from "../testing/board";
import { heightAbove, leftOfPlace } from "../testing/scene_helpers";

/**
 * Runs the scene on a shell that lets a press aim, readied as a spec asks,
 * and holds a launch key down till the guide shows, its first frame drawn.
 */
async function holdToGuide(
  setUp: (shell: FakeShell) => void = () => undefined,
): Promise<Board> {
  const board = await startBoard((shell) => {
    aiming(shell);
    setUp(shell);
  });
  board.run.key("keydown", "Space", " ");
  // The 10th frame comes to 160 ms, past the delay.
  board.run.advance(GUIDE_DELAY_MS + 10, 16);
  return board;
}

/**
 * Returns the place of each of the guide's dots the scene draws amiss:
 * hidden, its middle more than half a pixel from its place on the canvas,
 * or its edges off whole pixels.
 */
function dotsAmiss({ shell, scene }: Board): number[] {
  const metrics = shell.layouts.at(-1);
  if (!metrics) throw new Error("No layout yet.");
  const { places, count } = shell.guide.dots;
  return places.slice(0, count).flatMap((place, i) => {
    const dot = scene.guide.dots[i];
    const left = (dot?.x ?? NaN) - (dot?.width ?? NaN) / 2;
    const top = (dot?.y ?? NaN) - (dot?.height ?? NaN) / 2;
    const near =
      Math.abs((dot?.x ?? NaN) - toCanvasX(metrics, place.x)) <= 0.5 &&
      Math.abs((dot?.y ?? NaN) - toCanvasY(metrics, place.y)) <= 0.5;
    return dot?.visible &&
      near &&
      Number.isInteger(left) &&
      Number.isInteger(top)
      ? []
      : [i];
  });
}

describe("GuidePainter", () => {
  describe("the serve's guide", () => {
    it("shows none while a press is held for less than the guide's delay", async () => {
      const { scene, run } = await startBoard(aiming);
      run.key("keydown", "Space", " ");

      run.advance(GUIDE_DELAY_MS - 20, 16);

      expect(scene.guide.layer.visible).toBe(false);
    });

    it("draws a dot at each of the guide's places, on whole pixels, once a press is held long enough", async () => {
      const board = await holdToGuide();

      const amiss = dotsAmiss(board);

      expect({
        layer: board.scene.guide.layer.visible,
        shown: showing(board.scene.guide.dots),
        amiss,
      }).toEqual({
        layer: true,
        shown: board.shell.guide.dots.count,
        amiss: [],
      });
    });

    it("moves the dots as the guide turns", async () => {
      const board = await holdToGuide();
      const first = board.scene.guide.dots.map((dot) => dot.x);

      // As the rules hold the aim the player turns to.
      board.shell.field.aim = -30;
      board.run.advance(16);

      expect({
        moved: board.scene.guide.dots.some((dot, i) => dot.x !== first[i]),
        shown: showing(board.scene.guide.dots),
        amiss: dotsAmiss(board),
      }).toEqual({
        moved: true,
        shown: board.shell.guide.dots.count,
        amiss: [],
      });
    });

    it("outlines each brick the guide marks, where the brick is drawn", async () => {
      const { shell, scene } = await holdToGuide((shell) => {
        shell.showField(["ooooooooooooo"]);
      });

      const { cells, count } = shell.guide.marked;
      const marked = cells.slice(0, count);

      expect({
        marked: count > 0,
        shown: showing(scene.guide.outlines),
        places: scene.guide.outlines
          .slice(0, count)
          .map((outline) => ({ x: outline.x, y: outline.y })),
      }).toEqual({
        marked: true,
        shown: count,
        places: marked.map((cell) => ({
          x: scene.bricks.images[cell]?.x,
          y: scene.bricks.images[cell]?.y,
        })),
      });
    });

    it("outlines a brick where it is drawn as it slides in from the cell it left", async () => {
      const { shell, scene, run } = await startBoard((shell) => {
        aiming(shell);
        shell.showField([">>>>>>>>>>>>"]);
      });
      run.advance(DROP_IN_MS);
      run.key("keydown", "Space", " ");
      run.advance(GUIDE_DELAY_MS + 10, 16);
      stepTimes(shell.field, stepsIn(SLIDER_BEAT_MS));

      run.advance(16);

      const { cells, count } = shell.guide.marked;
      const cell = cells[0] ?? NaN;
      const [outline] = scene.guide.outlines;
      expect({
        marked: count > 0,
        sliding: leftOfPlace(scene, cell) > 0,
        outline: { visible: outline?.visible, x: outline?.x, y: outline?.y },
      }).toEqual({
        marked: true,
        sliding: true,
        outline: {
          visible: true,
          x: scene.bricks.images[cell]?.x,
          y: scene.bricks.images[cell]?.y,
        },
      });
    });

    it("outlines a brick where it is drawn as it drops in, as a level starts under a held press", async () => {
      const { shell, scene, run } = await holdToGuide();
      shell.showField(["ooooooooooooo"]);
      // Straight up, at the middle column, mid-fall halfway through the drop-in.
      shell.field.aim = 0;
      run.advance(DROP_IN_MS / 2, 16);
      const cell = shell.guide.marked.cells[0] ?? NaN;
      const above = heightAbove(scene, cell);

      run.advance(16);

      const [outline] = scene.guide.outlines;
      expect({
        marked: shell.guide.marked.count > 0,
        falling: heightAbove(scene, cell) < above,
        outline: { visible: outline?.visible, x: outline?.x, y: outline?.y },
      }).toEqual({
        marked: true,
        falling: true,
        outline: {
          visible: true,
          x: scene.bricks.images[cell]?.x,
          y: scene.bricks.images[cell]?.y,
        },
      });
    });

    it("hides the outlines a guide no longer marks", async () => {
      const { shell, scene, run } = await holdToGuide((shell) => {
        shell.showField(["ooooooooooooo"]);
      });
      const before = showing(scene.guide.outlines);

      shell.showField([]);
      run.advance(16);

      expect({
        before: before > 0,
        marked: shell.guide.marked.count,
        shown: showing(scene.guide.outlines),
      }).toEqual({ before: true, marked: 0, shown: 0 });
    });

    it("fades in over its fade's time where motion is welcome", async () => {
      const { scene, run } = await holdToGuide();
      const first = scene.guide.layer.alpha;

      run.advance(GUIDE_FADE_MS / 2, GUIDE_FADE_MS / 2);
      const halfway = scene.guide.layer.alpha;
      run.advance(GUIDE_FADE_MS / 2, GUIDE_FADE_MS / 2);

      expect([first, halfway, scene.guide.layer.alpha]).toEqual([0, 0.5, 1]);
    });

    it("shows at once where motion isn't welcome", async () => {
      const { scene } = await holdToGuide(stillness);

      expect(scene.guide.layer.alpha).toBe(1);
    });

    it("hides as the press is let go", async () => {
      const { scene, run } = await holdToGuide();

      run.key("keyup", "Space", " ");
      run.advance(16);

      expect(scene.guide.layer.visible).toBe(false);
    });

    it("hides as the steering calls the aim off, though the frame still holds the guide, as a paused game's does", async () => {
      const { shell, scene, run } = await holdToGuide();
      shell.keepsGuide = true;

      run.key("keydown", "Escape");
      run.advance(16);

      expect({
        held: shell.frame().guide !== null,
        shown: scene.guide.layer.visible,
      }).toEqual({ held: true, shown: false });
    });

    it("makes its dots and outlines once, however often it shows", async () => {
      const { scene, run } = await holdToGuide();
      const made = scene.children.length + scene.guide.layer.length;

      run.key("keyup", "Space", " ");
      run.advance(16);
      run.key("keydown", "Space", " ");
      run.advance(GUIDE_DELAY_MS + 10, 16);

      expect({
        dots: scene.guide.dots.length,
        outlines: scene.guide.outlines.length,
        layer: scene.guide.layer.length,
        made: scene.children.length + scene.guide.layer.length,
      }).toEqual({
        dots: MOST_GUIDE_DOTS,
        outlines: MOST_OUTLINED,
        layer: MOST_GUIDE_DOTS + MOST_OUTLINED,
        made,
      });
    });
  });
});
