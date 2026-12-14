import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { CssRect, PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import { type SceneRun, runScene } from "@fz/phaser/testing";
import { indexOf } from "@fz/core/grid";
import { newGame } from "../rules/game/game";
import { type ShownGame, shownGame } from "../rules/game/shown";
import type { PlayEvent } from "../rules/play/events";
import { stepOf } from "../rules/play/steps";
import { COLUMNS } from "../rules/tray/tray";
import { type BoardLayout, layoutOf } from "../view/board/layout";
import { type TrayPalette, trayPalette } from "../view/colors/palette";
import type { BoardCommand } from "../view/input/commands";
import { type PlayMs, playMsOf } from "../view/timeline/play_ms";
import {
  FuzzDumpScene,
  type FuzzDumpSceneOptions,
  makeFuzzDumpScene,
} from "./fuzz_dump_scene";

const LIGHT = trayPalette({ panel: "#ffffff", text: "#000000" });

const DARK = trayPalette({ panel: "#1b1b1f", text: "#f2f2f2" });

/** Plays the shell's part, keeping what the scene tells it. */
class FakeShell implements FuzzDumpSceneOptions {
  colors: TrayPalette = LIGHT;
  game: ShownGame = shownGame(newGame(1));
  /** The events the next tick hands the scene. */
  readonly coming: PlayEvent[] = [];
  readonly ticks: number[] = [];
  readonly layouts: CssRect[] = [];
  readonly commands: BoardCommand[] = [];
  games = 0;
  private ms = 0;

  readonly tick = (deltaMs: number, hear: (event: PlayEvent) => void): void => {
    this.ticks.push(deltaMs);
    this.ms += deltaMs;
    this.coming.splice(0).forEach(hear);
  };
  readonly run = (): number => this.games;
  readonly shown = (): ShownGame => this.game;
  readonly playMs = (): PlayMs => playMsOf(this.ms);
  readonly palette = (): TrayPalette => this.colors;
  readonly motion = (): boolean => true;
  readonly sound = (): boolean => false;
  readonly onLayout = (board: CssRect): void => {
    this.layouts.push(board);
  };
  readonly command = (command: BoardCommand): void => {
    this.commands.push(command);
  };
}

/** Returns a rest of one green fuzzball, id 7, on the floor, at a step. */
function restAt(step: number): PlayEvent {
  return {
    type: "rested",
    record: {
      placed: [{ at: { x: 2, y: 15 }, cell: { kind: "green", id: 7 } }],
      dropped: 0,
      waves: [],
      levelBefore: 1,
      levelAfter: 1,
      over: false,
    },
    at: stepOf(step),
    busyUntil: stepOf(step),
  };
}

/** Returns a game shown with one green fuzzball, id 7, on the floor 2 from the left wall, and no clump in play. */
function gameWithOne(): ShownGame {
  const game = newGame(1);
  game.tray[indexOf({ x: 2, y: 15 }, COLUMNS)] = { kind: "green", id: 7 };
  game.clump = null;
  return shownGame(game);
}

/** The scene run for a shell, its first frame drawn. */
interface Board {
  readonly shell: FakeShell;
  readonly run: SceneRun<FuzzDumpScene>;
  readonly scene: FuzzDumpScene;
}

/** Runs the scene for a shell, under the chrome given, till the case that runs it finishes. */
async function startBoard(insets: Insets = NO_INSETS): Promise<Board> {
  const shell = new FakeShell();
  const run = await runScene(makeFuzzDumpScene(shell), { insets });
  onTestFinished(() => {
    run.destroy();
  });
  run.advance(16);
  return { shell, run, scene: run.scene };
}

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
      const { shell, run, scene } = await startBoard();

      shell.game = gameWithOne();
      run.advance(16);

      expect(scene.frame.fuzzballs.map(({ id }) => id)).toEqual([7]);
    });

    it("plays a rest the play hands it as a moment from its step", async () => {
      const { shell, run, scene } = await startBoard();

      shell.coming.push(restAt(16));
      run.advance(16);

      expect(scene.moment?.startMs).toBe(playMsOf(16));
    });

    it("forgets the last game's moment as a new game begins", async () => {
      const { shell, run, scene } = await startBoard();
      shell.coming.push(restAt(16));
      run.advance(16);

      shell.games++;
      run.advance(16);

      expect(scene.moment).toBeNull();
    });
  });

  describe("the layout", () => {
    it("tells the shell where the board lies, inside the chrome", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };

      const { shell, scene } = await startBoard(insets);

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
      const shell = new FakeShell();
      let insets: Insets = NO_INSETS;
      const run = await runScene(
        (surroundings) =>
          new FuzzDumpScene(shell, { ...surroundings, insets: () => insets }),
      );
      onTestFinished(() => {
        run.destroy();
      });
      run.advance(16);

      insets = { top: 0, right: 0, bottom: 60, left: 0 };
      run.advance(16);

      const layout = layoutFor(run.scene, { insets });
      expect({ told: shell.layouts.at(-1), drawn: drawn(run.scene) }).toEqual({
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
