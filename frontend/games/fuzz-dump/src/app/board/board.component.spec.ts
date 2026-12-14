import { TestBed } from "@angular/core/testing";
import { readRect } from "@fz/dev/board-page";
import type { HostedScene } from "@fz/phaser/host";
import {
  type FakeCanvasOptions,
  FakePhaserCanvas,
  type SceneRun,
  collectErrors,
  provideFakePhaserCanvas,
  runShownScene,
} from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { testProviders } from "../../testing/test_providers";
import { trayPalette } from "../../view/colors/palette";
import { GameService } from "../play/game.service";
import { BoardComponent } from "./board.component";
import { BOARD_ROLES } from "./board_roles";

/** The colors the page gives the board, as a palette's stylesheet would. */
const ROLES = { panel: "#f1f3f5", text: "#1f2328" };

/**
 * Renders the board on a fake canvas, and waits for its scene to be drawn,
 * unless `readyAtOnce` is false.
 */
async function renderBoard(options: FakeCanvasOptions = {}): Promise<{
  board: HTMLElement;
  fake: FakePhaserCanvas;
  detectChanges: () => void;
}> {
  const view = await render(BoardComponent, {
    providers: [provideFakePhaserCanvas(options)],
  });
  await view.fixture.whenStable();
  return {
    board: screen.getByRole("figure"),
    fake: TestBed.inject(FakePhaserCanvas),
    detectChanges: () => {
      view.detectChanges();
    },
  };
}

describe("BoardComponent", () => {
  renderOnceFirst(renderBoard, testProviders());

  it("is named for its size", async () => {
    await renderBoard();

    expect(
      screen.getByRole("figure", { name: "Fuzz Dump, 8 by 16" }),
    ).toBeInTheDocument();
  });

  it("points Phaser's keyboard at its own element", async () => {
    const { board, fake } = await renderBoard();

    expect(fake.host.options.config?.input).toMatchObject({
      keyboard: { target: board },
    });
  });

  it("hands the placeholder the board's size in squares", async () => {
    const { board } = await renderBoard();

    expect([
      board.style.getPropertyValue("--across"),
      board.style.getPropertyValue("--down"),
    ]).toEqual(["8", "16"]);
  });

  describe("the game", () => {
    it("is told the board is drawn once its scene is", async () => {
      await renderBoard();

      expect(TestBed.inject(GameService).drawn()).toBe(true);
    });

    it("waits while the scene still loads", async () => {
      await renderBoard({ readyAtOnce: false });

      expect(TestBed.inject(GameService).drawn()).toBe(false);
    });
  });

  describe("the cards", () => {
    it("say the game is still being built", async () => {
      await renderBoard();

      expect(screen.getByText("In development")).toBeInTheDocument();
      expect(
        screen.getByText("Fuzz Dump is still being built."),
      ).toBeInTheDocument();
    });

    it("say so while the scene still loads, before it is slow", async () => {
      await renderBoard({ readyAtOnce: false });

      expect(screen.getByText("In development")).toBeInTheDocument();
    });

    it("show the canvas's card in place of the board's own when the board couldn't be drawn, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const { fake, detectChanges } = await renderBoard({
        readyAtOnce: false,
      });

      fake.host.latest.fail();
      await Promise.resolve();
      detectChanges();

      expect(screen.getByRole("alert")).toHaveTextContent(
        "The board couldn't be drawn",
      );
      expect(screen.queryByText("In development")).not.toBeInTheDocument();
      expect(errors).toEqual([new Error("The scene couldn't be loaded")]);
    });
  });

  describe("with the scene it loads", () => {
    // The board loads its scene, and Phaser with it, as the canvas first
    // asks, which on a busy machine outlasts a test's 5 s; loaded here, it
    // is no test's cost.
    beforeAll(async () => {
      await import("phaser");
      await import("../../scene/fuzz_dump_scene");
    }, 30_000);

    beforeEach(() => {
      paintRoles(BOARD_ROLES, ROLES);
    });

    /** Runs the scene the board hands its canvas, as Phaser would. */
    async function runBoardScene(): Promise<{
      board: HTMLElement;
      run: SceneRun<HostedScene>;
      detectChanges: () => void;
    }> {
      const { board, fake, detectChanges } = await renderBoard();
      const run = await runShownScene(fake, board);
      run.advance(16);
      return { board, run, detectChanges };
    }

    it("publishes where the scene laid the board out", async () => {
      const { board, detectChanges } = await runBoardScene();

      detectChanges();

      expect(readRect(board.getAttribute("data-board"))).not.toBeNull();
    });

    it("lays the focus ring where the scene laid the board out", async () => {
      const { board, detectChanges } = await runBoardScene();

      detectChanges();

      const { x, y, width, height } = readRect(
        board.getAttribute("data-board"),
      )!;
      // The ring is only drawn, so it has no role to find it by.
      expect(board.querySelector(".ring")).toHaveStyle({
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
    });

    it("moves the game on as the scene's frames pass", async () => {
      const { run } = await runBoardScene();
      const game = TestBed.inject(GameService);
      game.command("go");

      run.advance(32, 16);

      expect(game.playMs()).toBe(32);
    });

    it("hands the scene the page's colors", async () => {
      const { run } = await runBoardScene();

      expect(run.scene).toMatchObject({
        tray: { tray: { fillColor: trayPalette(ROLES).tray } },
      });
    });
  });
});
