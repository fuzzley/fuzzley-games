import { Injectable, type Provider, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { readRect } from "@fz/dev/board-page";
import { shellSpecProviders } from "@fz/game-ui/testing";
import type { HostedScene } from "@fz/phaser/host";
import {
  type FakeCanvasOptions,
  FakePhaserCanvas,
  type SceneRun,
  collectErrors,
  provideFakePhaserCanvas,
  resize,
  runShownScene,
  watchResizes,
} from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import { ConfirmService } from "@fz/ui/confirm";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { layoutOf } from "../../view/board/layout";
import { artPalette } from "../../view/colors/art_palette";
import { LIGHT_ART, paintArt } from "../../testing/art_roles";
import { GameService } from "../play/game.service";
import { BoardComponent } from "./board.component";

/** The game, saying a line under the board. */
@Injectable()
class SayingGame extends GameService {
  override readonly line = signal<string | null>("Level 2, new shapes");
}

/**
 * Renders the board on a fake canvas, and waits for its scene to be drawn,
 * unless `readyAtOnce` is false.
 */
async function renderBoard(
  options: FakeCanvasOptions = {},
  providers: Provider[] = [],
): Promise<{
  board: HTMLElement;
  fake: FakePhaserCanvas;
  openHelp: ReturnType<typeof vi.fn>;
  detectChanges: () => void;
}> {
  const openHelp = vi.fn();
  const view = await render(BoardComponent, {
    providers: [provideFakePhaserCanvas(options), ...providers],
    on: { openHelp },
  });
  await view.fixture.whenStable();
  return {
    board: screen.getByRole("application"),
    fake: TestBed.inject(FakePhaserCanvas),
    openHelp,
    detectChanges: () => {
      view.detectChanges();
    },
  };
}

describe("BoardComponent", () => {
  renderOnceFirst(renderBoard, shellSpecProviders());

  it("is named for the tray's size under its rim, and described by its keys", async () => {
    await renderBoard();

    expect(
      screen.getByRole("application", { name: "Fuzz Dump, 8 by 14" }),
    ).toHaveAccessibleDescription(
      "Left, Right and Down: move the clump. Up or X: turn the clump. " +
        "Z or Ctrl: turn the clump back. Space: drop the clump. " +
        "C or Shift: pocket the clump. S: shake the pile. P or Esc: pause. " +
        "Enter: play or resume.",
    );
  });

  it("takes the focus for a press on it, so the keys work after a tap", async () => {
    const { board } = await renderBoard();

    await userEvent.pointer({ keys: "[MouseLeft>]", target: board });

    expect(board).toHaveFocus();
  });

  it("points Phaser's keyboard at its own element", async () => {
    const { board, fake } = await renderBoard();

    expect(fake.host.options.config?.input).toMatchObject({
      keyboard: { target: board },
    });
  });

  describe("on its canvas as measured", () => {
    watchResizes();

    /** Renders the board, and measures its canvas at a size in CSS px, as a browser would. */
    async function renderMeasured(
      width: number,
      height: number,
    ): Promise<{ board: HTMLElement; fake: FakePhaserCanvas }> {
      const { board, fake, detectChanges } = await renderBoard();
      const canvas = board.querySelector("fz-phaser-canvas");
      if (!canvas) throw new Error("The board holds no canvas.");
      resize(canvas, width, height);
      detectChanges();
      return { board, fake };
    }

    it("hands the placeholder the whole board's size, rails and floor and all, as the scene will lay it out", async () => {
      const { board } = await renderMeasured(390, 600);

      const { css } = layoutOf(viewport(390, 600));
      expect([
        board.style.getPropertyValue("--width"),
        board.style.getPropertyValue("--height"),
      ]).toEqual([`${String(css.width)}px`, `${String(css.height)}px`]);
    });

    it("gives the layout check the whole board's size in squares", async () => {
      const { board } = await renderMeasured(390, 600);

      const { board: whole, square } = layoutOf(viewport(390, 600));
      expect([
        Number(board.style.getPropertyValue("--across")),
        Number(board.style.getPropertyValue("--down")),
      ]).toEqual([whole.width / square, whole.height / square]);
    });

    it("publishes where the sky and the tray lie once the scene has laid the board out", async () => {
      paintArt();
      const { board, fake } = await renderMeasured(390, 600);
      const before = board.getAttribute("data-squares");

      (await runShownScene(fake, board)).advance(16);
      TestBed.tick();

      expect({
        before,
        after: readRect(board.getAttribute("data-squares")),
      }).toEqual({
        before: null,
        after: layoutOf(viewport(390, 600)).squaresCss,
      });
    });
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

  describe("the line under the floor", () => {
    it("shows what the game says", async () => {
      await renderBoard({}, [{ provide: GameService, useClass: SayingGame }]);

      expect(screen.getByText("Level 2, new shapes")).toBeVisible();
    });

    it("is seen only, as the game says it through the announcer too", async () => {
      await renderBoard({}, [{ provide: GameService, useClass: SayingGame }]);

      expect(screen.getByText("Level 2, new shapes")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    });
  });

  describe("the cards", () => {
    it("show Start's card over a new game", async () => {
      await renderBoard();

      expect(
        screen.getByText("Fill a row from wall to wall to clear it."),
      ).toBeInTheDocument();
    });

    it("show no Play while the scene still loads, since it would do nothing", async () => {
      await renderBoard({ readyAtOnce: false });

      expect(
        screen.queryByRole("button", { name: "Play" }),
      ).not.toBeInTheDocument();
    });

    it("start the game at Play, the board taking the focus", async () => {
      const { board } = await renderBoard();

      await userEvent.click(screen.getByRole("button", { name: "Play" }));

      expect({
        outcome: TestBed.inject(GameService).outcome(),
        focused: board.matches(":focus"),
      }).toEqual({ outcome: "playing", focused: true });
    });

    it("ask how to play from Start's card", async () => {
      const { openHelp } = await renderBoard();

      await userEvent.click(
        screen.getByRole("button", { name: "How to play" }),
      );

      expect(openHelp).toHaveBeenCalledOnce();
    });

    it("go on with the paused game at Resume, the board taking the focus", async () => {
      const { board, detectChanges } = await renderBoard();
      const game = TestBed.inject(GameService);
      game.command("go");
      game.pause();
      detectChanges();

      await userEvent.click(screen.getByRole("button", { name: "Resume" }));

      expect({
        outcome: game.outcome(),
        focused: board.matches(":focus"),
      }).toEqual({ outcome: "playing", focused: true });
    });

    it("ask before New game throws away the paused game", async () => {
      const { detectChanges } = await renderBoard();
      const game = TestBed.inject(GameService);
      game.command("go");
      game.pause();
      detectChanges();

      await userEvent.click(screen.getByRole("button", { name: "New game" }));

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Start a new game?",
      });
    });

    it("show none over the game in play", async () => {
      const { detectChanges } = await renderBoard();
      TestBed.inject(GameService).command("go");
      detectChanges();

      expect(screen.queryAllByRole("button")).toEqual([]);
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
      expect(
        screen.queryByRole("button", { name: "Play" }),
      ).not.toBeInTheDocument();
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
      paintArt();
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
        tray: { tray: { fillColor: artPalette(LIGHT_ART, "light").tray } },
      });
    });
  });
});
