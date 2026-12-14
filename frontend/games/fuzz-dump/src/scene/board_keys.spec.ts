import { Core } from "phaser";
import { type Board, startBoard } from "../testing/scene_shell";

/** Returns whether the browser was kept from each key event sent to the board from now on, in order. */
function watchKeptKeys({ run }: Board): readonly boolean[] {
  const kept: boolean[] = [];
  const target = run.game.input.keyboard?.target as EventTarget;
  const watch = (event: Event): void => {
    kept.push(event.defaultPrevented);
  };
  target.addEventListener("keydown", watch);
  onTestFinished(() => {
    target.removeEventListener("keydown", watch);
  });
  return kept;
}

describe("the board's keys", () => {
  it("drops the clump on Space, keeping the key from the browser", async () => {
    const board = await startBoard();
    const kept = watchKeptKeys(board);

    board.run.key("keydown", "Space", " ");

    expect({ commands: board.shell.commands, kept }).toEqual({
      commands: [{ type: "drop" }],
      kept: [true],
    });
  });

  it("leaves a key the board doesn't answer to the browser", async () => {
    const board = await startBoard();
    const kept = watchKeptKeys(board);

    board.run.key("keydown", "KeyQ", "q");

    expect({ commands: board.shell.commands, kept }).toEqual({
      commands: [],
      kept: [false],
    });
  });

  it("holds the clump going left while ← is held, and lets go as it is let go", async () => {
    const { shell, run } = await startBoard();

    run.key("keydown", "ArrowLeft");
    run.key("keyup", "ArrowLeft");

    expect(shell.commands).toEqual([
      { type: "hold", way: "left" },
      { type: "letGo", way: "left" },
    ]);
  });

  it("holds the ways in the HeldWays the shell's buttons share", async () => {
    const { shell, run } = await startBoard();

    run.key("keydown", "ArrowDown");

    expect(shell.held.letGo()).toEqual([{ type: "letGo", way: "down" }]);
  });

  it("turns the clump back as Ctrl, pressed alone, is let go", async () => {
    const { shell, run } = await startBoard();

    run.key("keydown", "ControlLeft", "Control");
    run.key("keyup", "ControlLeft", "Control");

    expect(shell.commands).toEqual([{ type: "turn", way: -1 }]);
  });

  it.each([
    [
      "a press of the pointer off the board",
      (board: Board) => {
        const chrome = document.createElement("button");
        document.body.append(chrome);
        onTestFinished(() => {
          chrome.remove();
        });
        board.run.pointer("down", 10, 10, { on: chrome });
      },
    ],
    [
      "a press of the pointer",
      (board: Board) => {
        board.run.pointer("down", 10, 10);
      },
    ],
    [
      "a turn of the wheel",
      (board: Board) => {
        board.run.wheel(100, 10, 10);
      },
    ],
  ])("turns nothing back for Ctrl let go after %s", async (_, act) => {
    const board = await startBoard();
    board.run.key("keydown", "ControlLeft", "Control");

    act(board);
    board.run.key("keyup", "ControlLeft", "Control");

    expect(board.shell.commands).toEqual([]);
  });

  it("lets go of the keys held as the scene ends, since the ways held outlive it", async () => {
    const { shell, run } = await startBoard();
    run.key("keydown", "ArrowLeft");

    run.scene.scene.stop();
    run.advance(16);

    expect(shell.held.letGo()).toEqual([]);
  });

  it("lets go of the keys held as the player looks away", async () => {
    const { shell, run } = await startBoard();
    run.key("keydown", "ArrowRight");

    run.game.events.emit(Core.Events.BLUR);

    expect(shell.commands).toEqual([
      { type: "hold", way: "right" },
      { type: "letGo", way: "right" },
    ]);
  });
});
