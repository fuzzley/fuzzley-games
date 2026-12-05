import { TestBed } from "@angular/core/testing";
import {
  type FakeViewport,
  installCompressionStreams,
  installFakeViewport,
} from "@fz/game-ui/testing";
import { FakePhaserCanvas, provideFakePhaserCanvas } from "@fz/phaser/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import {
  MemoryStorage,
  provideMemoryStorage,
  setPageVisibility,
} from "@fz/ui/testing";
import { playToTheEnd, provideFixedSeed } from "../testing/play";
import { warmUp } from "../testing/warm_up";
import { AppComponent } from "./app.component";
import { provideSnakeBugReports } from "./bug_report/snake_bug_reports";
import { GameService } from "./play/game.service";
import {
  type Arrows,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
} from "./settings/settings.service";

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
});

/**
 * Renders the game on a fake canvas, and waits for its scene to be drawn,
 * unless `readyAtOnce` is false.
 */
async function renderApp(readyAtOnce = true): Promise<GameService> {
  const { fixture } = await render(AppComponent, {
    providers: [
      provideFakePhaserCanvas({ readyAtOnce }),
      provideFixedSeed(),
      provideSnakeBugReports(),
    ],
  });
  await fixture.whenStable();
  return TestBed.inject(GameService);
}

/** Lets the board take the focus it was handed after the next render. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** Keeps when the player wants the arrows, as their browser would. */
function wantArrows(arrows: Arrows): void {
  storage.setItem(
    SETTINGS_KEY,
    JSON.stringify({ version: 1, ...DEFAULT_SETTINGS, arrows }),
  );
}

// Angular compiles the game as it first renders, which on a busy machine can
// outlast a test's 5 s; rendered once here, it is no test's cost.
beforeAll(async () => {
  await warmUp(renderApp);
}, 30_000);

describe("AppComponent", () => {
  /** Makes the window a phone's, pointed at with a finger. */
  function onTouchScreen(): void {
    installFakeViewport(390, 844).setCoarsePointer(true);
  }

  it("puts the board in the page's main landmark", async () => {
    await renderApp();

    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("application", { name: "Snake, 17 by 17" }),
    );
  });

  it("names the game", async () => {
    await renderApp();

    expect(
      screen.getByRole("heading", { level: 1, name: "Snake" }),
    ).toBeInTheDocument();
  });

  it("hands the board the focus as the page loads, so the keys steer at once", async () => {
    await renderApp();

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("pauses the run as the page goes out of sight", async () => {
    const game = await renderApp();
    game.turn("up");

    setPageVisibility("hidden");

    expect(game.outcome()).toBe("paused");
  });

  it("leaves the run going as the page comes back into sight", async () => {
    const game = await renderApp();
    game.turn("up");

    setPageVisibility("visible");

    expect(game.outcome()).toBe("playing");
  });

  describe("turning the screen", () => {
    let viewport: FakeViewport;

    beforeEach(() => {
      viewport = installFakeViewport(390, 844);
    });

    it("pauses the run under way, and says so", async () => {
      const game = await renderApp();
      game.turn("up");

      viewport.setSize(844, 390);
      await settle();

      expect(game.outcome()).toBe("paused");
      expect(document.querySelector("fz-announcer")).toHaveTextContent(
        /^Paused\. Score 0\./,
      );
    });

    it("pauses it turned back upright too", async () => {
      viewport.setSize(844, 390);
      const game = await renderApp();
      game.turn("up");

      viewport.setSize(390, 844);
      await settle();

      expect(game.outcome()).toBe("paused");
    });

    it("leaves a run waiting for its first direction waiting", async () => {
      const game = await renderApp();

      viewport.setSize(844, 390);
      await settle();

      expect(game.outcome()).toBe("ready");
    });

    it("leaves the run going through a change of size that doesn't turn it", async () => {
      const game = await renderApp();
      game.turn("up");

      viewport.setSize(390, 664);
      await settle();

      expect(game.outcome()).toBe("playing");
    });
  });

  describe("the room", () => {
    it("keeps the focus on the board through a press beside it", async () => {
      const game = await renderApp();
      await settle();
      game.turn("up");

      const kept = !fireEvent.pointerDown(screen.getByRole("main"), {
        button: 0,
      });

      expect(kept).toBe(true);
      expect(game.outcome()).toBe("playing");
    });

    it("lets a press on a control take the focus", async () => {
      await renderApp();
      await settle();

      const taken = fireEvent.pointerDown(
        screen.getByRole("button", { name: "New game" }),
        { button: 0 },
      );

      expect(taken).toBe(true);
    });

    it("pauses the run as the focus leaves the board for the bar", async () => {
      const game = await renderApp();
      await settle();
      game.turn("up");

      await userEvent.tab();

      expect(game.outcome()).toBe("paused");
    });

    it("keeps the run going as the focus moves from the board to an arrow", async () => {
      onTouchScreen();
      const game = await renderApp();
      await settle();
      game.turn("up");

      await userEvent.tab();

      expect(screen.getByRole("button", { name: "Up" })).toHaveFocus();
      expect(game.outcome()).toBe("playing");
    });

    it("pauses the run as the focus leaves the arrows for the bar", async () => {
      onTouchScreen();
      const game = await renderApp();
      await settle();
      game.turn("up");

      await userEvent.tab({ shift: true });

      expect(game.outcome()).toBe("paused");
    });
  });

  describe("the arrows", () => {
    it("wait for the board to be drawn", async () => {
      onTouchScreen();
      const game = await renderApp(false);

      fireEvent.pointerDown(screen.getByRole("button", { name: "Up" }), {
        button: 0,
      });

      expect(game.outcome()).toBe("ready");
      expect(screen.getByRole("button", { name: "Up" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });

    it("start the run once the board is drawn", async () => {
      onTouchScreen();
      const game = await renderApp(false);
      TestBed.inject(FakePhaserCanvas).host.latest.ready();
      await settle();

      fireEvent.pointerDown(screen.getByRole("button", { name: "Up" }), {
        button: 0,
      });

      expect(game.outcome()).toBe("playing");
    });

    it("show on a touch screen", async () => {
      onTouchScreen();

      await renderApp();

      expect(screen.getByRole("group", { name: "Arrows" })).toBeVisible();
    });

    it("stay away where the pointer is a mouse", async () => {
      await renderApp();

      expect(
        screen.queryByRole("group", { name: "Arrows" }),
      ).not.toBeInTheDocument();
    });

    it("show with a mouse too where the player wants them always", async () => {
      wantArrows("always");

      await renderApp();

      expect(screen.getByRole("group", { name: "Arrows" })).toBeVisible();
    });

    it("stay away on a touch screen where the player wants them never", async () => {
      onTouchScreen();
      wantArrows("never");

      await renderApp();

      expect(
        screen.queryByRole("group", { name: "Arrows" }),
      ).not.toBeInTheDocument();
    });

    it("hand the board the focus once one is pressed", async () => {
      wantArrows("always");
      await renderApp();
      screen.getByRole("button", { name: "Left" }).focus();

      fireEvent.pointerDown(screen.getByRole("button", { name: "Up" }), {
        button: 0,
      });
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(screen.getByRole("application")).toHaveFocus();
    });
  });

  describe("the focus", () => {
    it("goes back to the board once the settings close", async () => {
      await renderApp();
      await userEvent.click(screen.getByRole("button", { name: "Settings" }));

      await userEvent.click(
        screen.getByRole("button", { name: "Close settings" }),
      );
      await settle();

      expect(screen.getByRole("application")).toHaveFocus();
    });

    it("goes back to the board once a question is answered no", async () => {
      const game = await renderApp();
      game.turn("up");
      await userEvent.click(screen.getByRole("button", { name: "New game" }));

      await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
      await settle();

      expect(screen.getByRole("application")).toHaveFocus();
    });

    it("goes to the board as the card's New game starts a run at Space", async () => {
      const game = await renderApp();
      game.turn("up");
      playToTheEnd(game);
      game.closeResult();
      await settle();
      const board = screen.getByRole("application");
      within(board).getByRole("button", { name: "New game" }).focus();

      await userEvent.keyboard(" ");
      await settle();

      expect(game.outcome()).toBe("ready");
      expect(board).toHaveFocus();
    });

    it("leaves the board as a dialog opens, pausing the run", async () => {
      const game = await renderApp();
      game.turn("up");

      await userEvent.click(
        screen.getByRole("button", { name: "How to play" }),
      );

      expect(game.outcome()).toBe("paused");
    });
  });

  describe("a bug report", () => {
    installCompressionStreams();

    it("opens from the settings, filed as Snake's, the settings closed", async () => {
      const game = await renderApp();
      game.turn("up");
      await userEvent.click(screen.getByRole("button", { name: "Settings" }));

      await userEvent.click(
        screen.getByRole("button", { name: "Report a bug" }),
      );
      const report = await screen.findByRole("dialog", {
        name: "Report a bug",
      });

      const link = within(report).getByRole("link", { name: /^Open GitHub/ });
      expect(
        new URL(link.getAttribute("href") ?? "").searchParams.get("title"),
      ).toBe("[Snake] ");
      expect(
        screen.queryByRole("dialog", { name: "Settings" }),
      ).not.toBeInTheDocument();
    });
  });
});
