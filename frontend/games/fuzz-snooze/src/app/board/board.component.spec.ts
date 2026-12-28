import { TestBed } from "@angular/core/testing";
import { readRect } from "@fz/dev/board-page";
import { installFakeViewport, shellSpecProviders } from "@fz/game-ui/testing";
import type { HostedScene } from "@fz/phaser/host";
import { cssRectStyle } from "@fz/phaser/layout";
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
import { paintRoles } from "@fz/style/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { ConfirmService } from "@fz/ui/confirm";
import { renderOnceFirst } from "@fz/ui/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { LIGHT_ROLES } from "../../testing/roles";
import { startPlay } from "../../testing/start_play";
import { layoutOf } from "../../view/board/layout";
import { ART_ROLES, artPalette } from "../../view/colors/art_palette";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { BoardComponent } from "./board.component";

/**
 * Renders the board on a fake canvas, and waits for its scene to be drawn,
 * unless `readyAtOnce` is false.
 */
async function renderBoard(options: FakeCanvasOptions = {}): Promise<{
  component: BoardComponent;
  board: HTMLElement;
  fake: FakePhaserCanvas;
  detectChanges: () => void;
}> {
  const view = await render(BoardComponent, {
    inputs: { helpLoading: false },
    providers: [provideFakePhaserCanvas(options)],
  });
  await view.fixture.whenStable();
  return {
    component: view.fixture.componentInstance,
    board: screen.getByRole("application"),
    fake: TestBed.inject(FakePhaserCanvas),
    detectChanges: () => {
      view.detectChanges();
    },
  };
}

/** Returns what a screen reader was last told. */
function announced(): string {
  return TestBed.inject(AnnouncerService).message();
}

/** Renders the board with its game paused under way. */
async function renderPaused(): Promise<{
  board: HTMLElement;
  game: GameService;
}> {
  const { board, detectChanges } = await renderBoard();
  const game = TestBed.inject(GameService);
  startPlay(game);
  game.pause();
  detectChanges();
  return { board, game };
}

describe("BoardComponent", () => {
  renderOnceFirst(renderBoard, shellSpecProviders());

  it("is named for the sky, and described by its keys", async () => {
    await renderBoard();

    expect(
      screen.getByRole("application", { name: "Fuzz Snooze, the sky" }),
    ).toHaveAccessibleDescription(
      "Left and Right: slide. Hold Space: spark. X: jolt. " +
        "P: pause and resume. Enter: play or resume.",
    );
  });

  it("takes the focus for a press on it, so the keys work after a tap", async () => {
    const { board } = await renderBoard();

    // user-event would focus the board itself, as a browser does and Phaser
    // keeps it from doing.
    fireEvent.pointerDown(board);

    expect(board).toHaveFocus();
  });

  it("points Phaser's keyboard at its own element", async () => {
    const { board, fake } = await renderBoard();

    expect(fake.host.options.config?.input).toMatchObject({
      keyboard: { target: board },
    });
  });

  it("says the display's pixel ratio, until it is measured, for the layout check", async () => {
    const ratio = vi.spyOn(window, "devicePixelRatio", "get");
    ratio.mockReturnValue(2);
    onTestFinished(() => {
      ratio.mockRestore();
    });

    const { board } = await renderBoard();

    expect(board.style.getPropertyValue("--pixel-ratio")).toBe("2");
  });

  describe("on its canvas as measured, before the scene draws", () => {
    watchResizes();

    /** Renders the board still loading, and measures it at a size in CSS pixels, as a browser would. */
    async function renderMeasured(
      width: number,
      height: number,
    ): Promise<HTMLElement> {
      const { board, detectChanges } = await renderBoard({
        readyAtOnce: false,
      });
      resize(board, width, height);
      detectChanges();
      return board;
    }

    // Each is only drawn, so it has no role to find it by.
    it.each([
      ["the placeholder's sky", ".sky"],
      ["the focus ring", ".ring"],
      ["the cards", ".cards"],
    ])("lays %s where the scene will lay the sky", async (_what, selector) => {
      const board = await renderMeasured(390, 784);

      const { css } = layoutOf(viewport(390, 784));
      expect(board.querySelector(selector)).toHaveStyle(cssRectStyle(css));
    });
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

  it("shows no card of the game's until the scene has drawn", async () => {
    await renderBoard({ readyAtOnce: false });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("puts the card the game starts from away at Play, and takes the focus", async () => {
    const { board, detectChanges } = await renderBoard();

    await userEvent.click(screen.getByRole("button", { name: "Play" }));
    detectChanges();

    expect({
      play: screen.queryByRole("button", { name: "Play" }),
      focused: document.activeElement,
    }).toEqual({ play: null, focused: board });
  });

  it("lets go at Play of what was held behind the card", async () => {
    await renderBoard();
    const held = TestBed.inject(SHARED_HELD_WAYS);
    held.press("ArrowLeft", ["left"]);

    await userEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(held.side).toBe(0);
  });

  it.each([
    ["a new game", (game: GameService) => game.newGame()],
    [
      "a game at another speed",
      (game: GameService) => game.changeSpeed("slow"),
    ],
  ])("shows that card no more once %s is asked for", async (_what, ask) => {
    const { detectChanges } = await renderBoard();

    await ask(TestBed.inject(GameService));
    detectChanges();

    expect(
      screen.queryByRole("button", { name: "Play" }),
    ).not.toBeInTheDocument();
  });

  it("goes on from Paused's card, and takes the focus", async () => {
    const { board, game } = await renderPaused();

    await userEvent.click(screen.getByRole("button", { name: "Resume" }));

    expect({
      outcome: game.outcome(),
      focused: document.activeElement,
    }).toEqual({ outcome: "playing", focused: board });
  });

  describe("tells a screen reader", () => {
    it("nothing of what starts the game behind its card", async () => {
      await renderBoard();

      expect(announced()).toBe("");
    });

    it("what starts it once Play puts the card away, by the names of the keys", async () => {
      const { detectChanges } = await renderBoard();

      await userEvent.click(screen.getByRole("button", { name: "Play" }));
      detectChanges();

      expect(announced()).toBe("Press Left or Right to start.");
    });

    it("what starts it by the way the player slides by touch", async () => {
      installFakeViewport(390, 844).setCoarsePointer(true);
      const { detectChanges } = await renderBoard();
      TestBed.inject(SettingsService).update({ way: "buttons" });

      await userEvent.click(screen.getByRole("button", { name: "Play" }));
      detectChanges();

      expect(announced()).toBe("Tap an arrow to start.");
    });

    it("no more of it as a setting that has no part in it changes", async () => {
      installFakeViewport(390, 844).setCoarsePointer(true);
      const { detectChanges } = await renderBoard();
      await userEvent.click(screen.getByRole("button", { name: "Play" }));
      detectChanges();

      TestBed.inject(SettingsService).update({ sound: false });
      detectChanges();

      // The announcer marks words said twice in a row, so these are the first.
      expect(announced()).toBe("Drag to start.");
    });
  });

  it("asks before New game on Paused's card throws the game away", async () => {
    await renderPaused();

    await userEvent.click(screen.getByRole("button", { name: "New game" }));

    expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
      title: "Start a new game?",
    });
  });

  it.each(["Play", "How to play"])(
    "sounds as a button does at %s",
    async (name) => {
      await renderBoard();

      await userEvent.click(screen.getByRole("button", { name }));

      expect(TestBed.inject(GameService).sounds.take()).toEqual(["button"]);
    },
  );

  it.each([
    ["the game going on", "Resume", "resume"],
    ["a button", "New game", "button"],
  ])("sounds as %s does at %s on Paused's card", async (_what, name, sound) => {
    const { game } = await renderPaused();
    game.sounds.take();

    await userEvent.click(screen.getByRole("button", { name }));

    expect(game.sounds.take()).toEqual([sound]);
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
      paintRoles(ART_ROLES, LIGHT_ROLES);
    });

    /** Runs the scene the board hands its canvas, as Phaser would. */
    async function runBoardScene(): Promise<{
      component: BoardComponent;
      board: HTMLElement;
      run: SceneRun<HostedScene>;
      detectChanges: () => void;
    }> {
      const { component, board, fake, detectChanges } = await renderBoard();
      const run = await runShownScene(fake, board);
      run.advance(16);
      return { component, board, run, detectChanges };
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

    it("hands the scene the sounds the game asks for", async () => {
      const { run } = await runBoardScene();
      const game = TestBed.inject(GameService);
      game.sounds.add("button");

      run.advance(16);

      expect(game.sounds.take()).toEqual([]);
    });

    it("hands on the pictures of the sleepers the scene draws", async () => {
      const { component } = await runBoardScene();

      expect(component.pictures()?.().light).toMatch(/^data:image\/png/);
    });

    it("hands the scene the page's colors", async () => {
      const { run } = await runBoardScene();

      expect(run.scene).toMatchObject({
        sky: { ground: { fillColor: artPalette(LIGHT_ROLES, "light").ground } },
      });
    });
  });
});
