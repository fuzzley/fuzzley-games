import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import type { Clump } from "../rules/clumps/clump";
import type { PlayEvent } from "../rules/play/events";
import { gameOn } from "../testing/game_on";
import {
  DARK,
  LIGHT,
  SceneShell,
  playOf,
  startBoard,
} from "../testing/scene_shell";
import { type BoardLayout, layoutOf } from "../view/board/layout";
import { PINNED_FEEL } from "../view/timeline/feel";
import { playMsAtStep } from "../view/timeline/play_ms";
import type { FuzzDumpScene } from "./fuzz_dump_scene";

/** Says the canvas a board is laid out on: 400 × 400 and no chrome, unless given. */
interface Canvas {
  readonly width?: number;
  readonly insets?: Insets;
}

/** Where the tray and its wall lie on the canvas, in device pixels. */
interface TrayRects {
  readonly tray: PixelRect;
  readonly wall: PixelRect;
}

/** Returns where the board lies on a canvas, at the pixel ratio the scene renders at. */
function layoutFor(
  scene: FuzzDumpScene,
  { width = 400, insets = NO_INSETS }: Canvas = {},
): BoardLayout {
  return layoutOf({
    width,
    height: 400,
    pixelRatio: pixelRatioOf(scene),
    insets,
  });
}

/** Returns where the scene drew the tray and its wall. */
function drawn(scene: FuzzDumpScene): TrayRects {
  const { tray, wall } = scene.tray;
  return {
    tray: { x: tray.x, y: tray.y, width: tray.width, height: tray.height },
    wall: { x: wall.x, y: wall.y, width: wall.width, height: wall.height },
  };
}

/** Returns where the layout puts the tray and its wall: over the whole board, and around it. */
function expected({ board, wall }: BoardLayout): TrayRects {
  const { x, y, width, height } = board;
  return {
    tray: { x, y, width, height },
    wall: {
      x: x - wall,
      y: y - wall,
      width: width + 2 * wall,
      height: height + 2 * wall,
    },
  };
}

/** Returns the last rest the play handed the scene. */
function lastRest(
  shell: SceneShell,
): Extract<PlayEvent, { type: "rested" }> | undefined {
  return shell.heard
    .filter(
      (event): event is Extract<PlayEvent, { type: "rested" }> =>
        event.type === "rested",
    )
    .at(-1);
}

/** A game with one green fuzzball on the floor 2 from the left wall, its id 1, and no clump in play. */
function gameWithOne(): SceneShell {
  return new SceneShell(gameOn(["..4....."], null));
}

/** A square clump, its top left fuzzball on a row of the tray, 2 from the left wall. */
function squareOn(row: number): Clump {
  return { shape: "square", turn: 0, at: { x: 2, y: row } };
}

/** A game whose square clump is in the air, Relaxed on so it doesn't fall. */
async function clumpInAir(): ReturnType<typeof startBoard> {
  const shell = new SceneShell(gameOn(["........"], squareOn(4)));
  shell.command({ type: "relax", on: true });
  return startBoard(shell);
}

describe("FuzzDumpScene", () => {
  it("says it is ready once it has drawn its first frame", async () => {
    const { run } = await startBoard();

    expect(run.ready).toBe(true);
  });

  describe("the play", () => {
    it("moves the game on by each frame's time", async () => {
      const { shell, run } = await startBoard();

      run.advance(32, 16);

      expect(shell.ticks.slice(-2)).toEqual([16, 16]);
    });

    it("works out the frame of the game the shell shows", async () => {
      const { scene } = await startBoard(gameWithOne());

      expect(scene.frame.fuzzballs.map(({ id }) => id)).toEqual([1]);
    });

    it("plays a rest the play hands it as a moment from its step", async () => {
      const { shell, run, scene } = await startBoard();

      shell.command({ type: "drop" });
      run.advance(16);

      expect(scene.moment?.startMs).toBe(playMsAtStep(lastRest(shell)!.at));
    });

    it("forgets the last game's moment as a new game begins", async () => {
      const { shell, run, scene } = await startBoard();
      shell.command({ type: "drop" });
      run.advance(16);

      shell.begin();
      run.advance(16);

      expect(scene.moment).toBeNull();
    });
  });

  describe("the clump's own motions", () => {
    it("draws a new clump in above its squares, as it comes in", async () => {
      const { shell, run, scene } = await startBoard();

      shell.begin();
      run.advance(16);

      expect(scene.clumpLook).toEqual({
        x: 0,
        y: -PINNED_FEEL.enterFromSquares,
        scaleX: 1,
        scaleY: 1,
      });
    });

    it("draws a move a column back on its frame", async () => {
      const { shell, run, scene } = await clumpInAir();

      shell.command({ type: "move", by: 1 });
      run.advance(16);

      expect(scene.clumpLook.x).toBe(-1);
    });

    it("glides a moved clump home to its squares", async () => {
      const { shell, run, scene } = await clumpInAir();
      shell.command({ type: "move", by: 1 });
      run.advance(16);

      run.advance(480, 16);

      expect(scene.clumpLook.x).toBeCloseTo(0, 4);
    });

    it("shrinks a turned clump as it turns", async () => {
      const { shell, run, scene } = await clumpInAir();

      shell.command({ type: "turn", way: 1 });
      run.advance(16);

      expect([scene.clumpLook.scaleX, scene.clumpLook.scaleY]).toEqual([
        PINNED_FEEL.turnScale,
        PINNED_FEEL.turnScale,
      ]);
    });

    it("forgets the last game's clump as a new game begins", async () => {
      const { shell, run, scene } = await clumpInAir();
      shell.command({ type: "move", by: 1 });
      run.advance(16);

      shell.begin(playOf(gameOn(["........"], squareOn(4))));
      run.advance(16);

      expect(scene.clumpLook.x).toBe(0);
    });
  });

  describe("the layout", () => {
    it("tells the shell where the board lies, inside the chrome", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };
      const shell = new SceneShell();
      shell.chrome = insets;

      const { scene } = await startBoard(shell);

      expect(shell.layouts).toEqual([layoutFor(scene, { insets }).css]);
    });

    it("lays the tray over the board, and the wall around it", async () => {
      const { scene } = await startBoard();

      expect(drawn(scene)).toEqual(expected(layoutFor(scene)));
    });

    it("lays the board out again when the canvas changes size", async () => {
      const { shell, run, scene } = await startBoard();

      run.game.scale.resize(600, 400);
      run.advance(16);

      const layout = layoutFor(scene, { width: 600 });
      expect({ told: shell.layouts.at(-1), drawn: drawn(scene) }).toEqual({
        told: layout.css,
        drawn: expected(layout),
      });
    });

    it("lays the board out again under new chrome", async () => {
      const { shell, run, scene } = await startBoard();

      shell.chrome = { top: 0, right: 0, bottom: 60, left: 0 };
      run.advance(16);

      const layout = layoutFor(scene, { insets: shell.chrome });
      expect({ told: shell.layouts.at(-1), drawn: drawn(scene) }).toEqual({
        told: layout.css,
        drawn: expected(layout),
      });
    });

    it("lays the board out once while nothing changes", async () => {
      const { shell, run } = await startBoard();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });
  });

  describe("the palette", () => {
    it("paints the tray and its wall in the palette", async () => {
      const { scene } = await startBoard();

      expect([scene.tray.tray.fillColor, scene.tray.wall.fillColor]).toEqual([
        LIGHT.tray,
        LIGHT.wall,
      ]);
    });

    it("paints the board again in a new palette", async () => {
      const { shell, run, scene } = await startBoard();

      shell.colors = DARK;
      run.advance(16);

      expect([scene.tray.tray.fillColor, scene.tray.wall.fillColor]).toEqual([
        DARK.tray,
        DARK.wall,
      ]);
    });
  });
});
