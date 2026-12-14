import { Core } from "phaser";
import type { Clump } from "../rules/clumps/clump";
import { gameOn } from "../testing/game_on";
import { type Board, SceneShell, startBoard } from "../testing/scene_shell";
import { TOUCH_FEEL } from "../view/input/touch";
import type { BoardTouch } from "./board_pointer";

/** A square clump in the air, its top left fuzzball 2 from the left wall. */
const SQUARE_IN_AIR: Clump = { shape: "square", turn: 0, at: { x: 2, y: 4 } };

/** Describes a board a finger plays, and where it goes on it: the board's middle and a square's side, in the canvas's pixels. */
interface Touched extends Board {
  readonly x: number;
  readonly y: number;
  readonly square: number;
}

/** Returns a board whose square clump is in the air, played by a finger in a way, swiping unless given another. */
async function touchedBoard(way: BoardTouch = "swipe"): Promise<Touched> {
  const shell = new SceneShell(gameOn(["........"], SQUARE_IN_AIR));
  shell.wayOfTouch = way;
  const board = await startBoard(shell);
  const { board: rect, square } = board.scene.layout;
  return {
    ...board,
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
    square,
  };
}

/** Puts a finger down at a place, drags it by so far, a frame later, and lifts it there. */
function swipe(
  { run }: Board,
  from: { readonly x: number; readonly y: number },
  by: { readonly x: number; readonly y: number },
): void {
  run.touch("start", from.x, from.y);
  run.advance(16);
  run.touch("move", from.x + by.x, from.y + by.y);
  run.touch("end", from.x + by.x, from.y + by.y);
}

describe("playByPointer()", () => {
  describe("a swipe", () => {
    it("moves the clump a column for each square a finger drags across", async () => {
      const board = await touchedBoard();

      swipe(board, board, { x: 2.5 * board.square, y: 0 });

      expect(board.shell.commands).toEqual([
        { type: "move", by: 1 },
        { type: "move", by: 1 },
      ]);
    });

    it("turns the clump at a tap", async () => {
      const { shell, run, x, y } = await touchedBoard();

      run.touch("start", x, y);
      run.touch("end", x, y);

      expect(shell.commands).toEqual([{ type: "turn", way: 1 }]);
    });

    it("drops the clump at a flick down", async () => {
      const board = await touchedBoard();

      swipe(board, board, { x: 0, y: 3 * board.square });

      expect(board.shell.commands).toEqual([{ type: "drop" }]);
    });

    it("holds the clump going down for a flick, where Flick to drop is off, till the finger lifts", async () => {
      const board = await touchedBoard();
      board.shell.flickDrops = false;

      swipe(board, board, { x: 0, y: 3 * board.square });

      expect(board.shell.commands).toEqual([
        { type: "hold", way: "down" },
        { type: "letGo", way: "down" },
      ]);
    });

    it("tucks the clump into the pocket at a swipe up", async () => {
      const board = await touchedBoard();

      swipe(board, board, { x: 0, y: -2 * board.square });

      expect(board.shell.commands).toEqual([{ type: "pocket" }]);
    });

    it("reads a finger by the numbers the shell hands it", async () => {
      const board = await touchedBoard();
      board.shell.tunedTouch = { ...TOUCH_FEEL, columnSquares: 3 };

      swipe(board, board, { x: 2.5 * board.square, y: 0 });

      expect(board.shell.commands).toEqual([]);
    });
  });

  describe("a tap on a column", () => {
    it("sends the clump to the column tapped", async () => {
      const { shell, run, scene, y } = await touchedBoard("tap");
      const lane = scene.layout.lanes[6]!;

      run.touch("start", lane.x + lane.width / 2, y);
      run.touch("end", lane.x + lane.width / 2, y);

      expect(shell.commands).toEqual([{ type: "moveTo", column: 6 }]);
    });

    it("asks nothing of a finger that drags", async () => {
      const board = await touchedBoard("tap");

      swipe(board, board, { x: 2.5 * board.square, y: 0 });

      expect(board.shell.commands).toEqual([]);
    });
  });

  it("reads no finger where the shell's buttons play the board", async () => {
    const { shell, run, x, y } = await touchedBoard("buttons");

    run.touch("start", x, y);
    run.touch("end", x, y);

    expect(shell.commands).toEqual([]);
  });

  it("takes the way a finger plays the board as its press starts", async () => {
    const { shell, run, x, y } = await touchedBoard();
    run.touch("start", x, y);

    shell.wayOfTouch = "buttons";
    run.touch("end", x, y);

    expect(shell.commands).toEqual([{ type: "turn", way: 1 }]);
  });

  it("reads the mouse's main button as a finger", async () => {
    const { shell, run, x, y } = await touchedBoard();

    run.pointer("down", x, y);
    run.pointer("up", x, y);

    expect(shell.commands).toEqual([{ type: "turn", way: 1 }]);
  });

  it("reads no other button of the mouse", async () => {
    const { shell, run, x, y } = await touchedBoard();

    run.pointer("down", x, y, { button: 2 });
    run.pointer("up", x, y, { button: 2 });

    expect(shell.commands).toEqual([]);
  });

  it("reads a press the browser takes away as no tap", async () => {
    const { shell, run, x, y } = await touchedBoard();
    run.touch("start", x, y);

    run.touch("cancel", x, y);

    expect(shell.commands).toEqual([]);
  });

  it("lets go of what a press held as the browser takes it away", async () => {
    const { shell, run, x, y, square } = await touchedBoard();
    shell.flickDrops = false;
    run.touch("start", x, y);
    run.advance(16);
    run.touch("move", x, y + 3 * square);

    run.touch("cancel", x, y + 3 * square);

    expect(shell.commands).toEqual([
      { type: "hold", way: "down" },
      { type: "letGo", way: "down" },
    ]);
  });

  it("lets go of what a press held as the scene ends", async () => {
    const { shell, run, scene, x, y, square } = await touchedBoard();
    shell.flickDrops = false;
    run.touch("start", x, y);
    run.advance(16);
    run.touch("move", x, y + 3 * square);

    run.game.scene.stop(scene.key);

    expect(shell.commands).toEqual([
      { type: "hold", way: "down" },
      { type: "letGo", way: "down" },
    ]);
  });

  it("lets go of what a press held as the player looks away", async () => {
    const { shell, run, x, y, square } = await touchedBoard();
    shell.flickDrops = false;
    run.touch("start", x, y);
    run.advance(16);
    run.touch("move", x, y + 3 * square);

    run.game.events.emit(Core.Events.BLUR);

    expect(shell.commands).toEqual([
      { type: "hold", way: "down" },
      { type: "letGo", way: "down" },
    ]);
  });
});
