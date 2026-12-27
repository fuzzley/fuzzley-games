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
import { ART_ROLES, artPalette } from "../../view/colors/art_palette";
import { GameService } from "../play/game.service";
import { BoardComponent } from "./board.component";

/** The colors the page gives the board, as a palette's stylesheet would. */
const ROLES = {
  panel: "#f1f3f5",
  text: "#1f2328",
  muted: "#5e6978",
  warning: "#946400",
};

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

  it("is named for the game", async () => {
    await renderBoard();

    expect(
      screen.getByRole("figure", { name: "Fuzz Snooze" }),
    ).toBeInTheDocument();
  });

  it("points Phaser's keyboard at its own element", async () => {
    const { board, fake } = await renderBoard();

    expect(fake.host.options.config?.input).toMatchObject({
      keyboard: { target: board },
    });
  });

  it("hands the placeholder the sky's size in widths", async () => {
    const { board } = await renderBoard();

    expect([
      board.style.getPropertyValue("--across"),
      board.style.getPropertyValue("--down"),
    ]).toEqual(["9", "14"]);
  });

  it("sizes the placeholder in the display's device pixels", async () => {
    vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);

    const { board } = await renderBoard();

    expect(board.style.getPropertyValue("--pixel-ratio")).toBe("2");
  });

  it("says when the canvas is drawn, which the game waits for", async () => {
    const { fake } = await renderBoard({ readyAtOnce: false });
    const game = TestBed.inject(GameService);
    const whileLoading = game.drawn();

    fake.host.latest.ready();
    await vi.waitFor(() => {
      expect(game.drawn()).toBe(true);
    });

    expect(whileLoading).toBe(false);
  });

  it("shows the canvas's card when the board couldn't be drawn, as the app's error handler is told why", async () => {
    const errors = collectErrors();
    const { fake, detectChanges } = await renderBoard({ readyAtOnce: false });

    fake.host.latest.fail();
    await Promise.resolve();
    detectChanges();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The board couldn't be drawn",
    );
    expect(errors).toEqual([new Error("The scene couldn't be loaded")]);
  });

  describe("with the scene it loads", () => {
    // The board loads its scene, and Phaser with it, as the canvas first
    // asks, which on a busy machine outlasts a test's 5 s; loaded here, it
    // is no test's cost.
    beforeAll(async () => {
      await import("phaser");
      await import("../../scene/fuzz_snooze_scene");
    }, 30_000);

    beforeEach(() => {
      paintRoles(ART_ROLES, ROLES);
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

    it("publishes where the scene laid the sky out", async () => {
      const { board, detectChanges } = await runBoardScene();

      detectChanges();

      expect(readRect(board.getAttribute("data-board"))).not.toBeNull();
    });

    it("lays the focus ring where the scene laid the sky out", async () => {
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

    it("hands the scene the page's colors", async () => {
      const { run } = await runBoardScene();

      expect(run.scene).toMatchObject({
        sky: { ground: { fillColor: artPalette(ROLES, "light").ground } },
      });
    });
  });
});
