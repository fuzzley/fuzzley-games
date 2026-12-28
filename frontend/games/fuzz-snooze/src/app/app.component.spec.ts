import {
  type EnvironmentProviders,
  type Provider,
  inject,
  provideAppInitializer,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  installCompressionStreams,
  installFakeViewport,
  openBarMenu,
  shellSpecProviders,
} from "@fz/game-ui/testing";
import { LESS_MOTION_ATTRIBUTE } from "@fz/game-ui/motion";
import { provideFakePhaserCanvas, watchResizes } from "@fz/phaser/testing";
import { ARRIVAL_MS, AnnouncerService } from "@fz/ui/announcer";
import {
  MemoryStorage,
  figures,
  provideMemoryStorage,
  renderOnceFirst,
} from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { layOut } from "../rules/field/field";
import { endWords } from "../rules/run/describe";
import { takeUpRun } from "../rules/run/run";
import { savedGameOf } from "../rules/run/saved_game";
import { PINNED_TUNING } from "../rules/tuning";
import { STILL } from "../rules/you/steer";
import { playToLanding, startPlay } from "../testing/start_play";
import { PINNED_FEEL } from "../view/feel";
import { AppComponent } from "./app.component";
import { provideFuzzSnoozeBugReports } from "./bug_report/fuzz_snooze_bug_reports";
import { GameService } from "./play/game.service";
import { SAVED_GAME } from "./play/saved_game";
import { SavedGameService } from "./play/saved_game.service";
import { SettingsService } from "./settings/settings.service";
import { RecordsService } from "./stats/records.service";

/**
 * Renders the game on a fake canvas, waits for its scene to be drawn, and
 * returns the root element.
 */
async function renderApp(
  ...providers: (Provider | EnvironmentProviders)[]
): Promise<HTMLElement> {
  const { fixture } = await render(AppComponent, {
    providers: [
      provideFakePhaserCanvas(),
      provideFuzzSnoozeBugReports(),
      ...providers,
    ],
  });
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

/** Renders the game as `main.ts` starts it, in a browser that keeps one left on its first wave. */
async function renderTakingUp(): Promise<void> {
  const field = layOut(1, "normal", PINNED_TUNING);
  const run = takeUpRun({ tuned: false, reported: false }, field);
  const storage = new MemoryStorage();
  storage.setItem(
    SAVED_GAME.key,
    JSON.stringify({
      version: SAVED_GAME.version,
      ...savedGameOf(run, field),
    }),
  );
  await renderApp(
    provideMemoryStorage(storage),
    provideAppInitializer(() => {
      inject(SavedGameService);
    }),
  );
}

/** Opens the settings from the bar's menu. */
async function openSettings(user: UserEvent): Promise<void> {
  await openBarMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "Settings" }));
}

describe("AppComponent", () => {
  renderOnceFirst(() => renderApp(), shellSpecProviders());

  it("puts the board in the page's main landmark", async () => {
    await renderApp();

    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("application", { name: "Fuzz Snooze, the sky" }),
    );
  });

  it("hands the board the focus as the page loads, so the keys play at once", async () => {
    await renderApp();

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("hands the board the focus back as the settings close", async () => {
    const user = userEvent.setup();
    await renderApp();
    await openSettings(user);

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("hands the board the focus as the menu's New game begins", async () => {
    const user = userEvent.setup();
    await renderApp();
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "New game" }));

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("pauses the game as the focus leaves the board", async () => {
    await renderApp();
    const game = TestBed.inject(GameService);
    startPlay(game);

    screen.getByRole("application").blur();

    expect(game.outcome()).toBe("paused");
  });

  it("hands the board the focus as the bar's Resume goes on with the game", async () => {
    const user = userEvent.setup();
    await renderApp();
    const game = TestBed.inject(GameService);
    startPlay(game);
    game.pause();
    TestBed.tick();
    const resume = within(screen.getByRole("banner")).getByRole("button", {
      name: "Resume",
    });
    resume.focus();

    await user.keyboard("{Enter}");
    TestBed.tick();

    expect({
      outcome: game.outcome(),
      focused: document.activeElement,
    }).toEqual({
      outcome: "playing",
      focused: screen.getByRole("application"),
    });
  });

  it("has the page's stylesheets keep to Less motion", async () => {
    await renderApp();

    TestBed.inject(SettingsService).update({ lessMotion: true });
    TestBed.tick();

    expect(document.documentElement).toHaveAttribute(LESS_MOTION_ATTRIBUTE);
  });

  describe("over an ended game", () => {
    /** Renders the page, and plays a game on it to its end, a best as the first that scored, and until its card opens. */
    async function renderEnded(): Promise<GameService> {
      await renderApp();
      const game = TestBed.inject(GameService);
      startPlay(game);
      playToLanding(game);
      game.tick(PINNED_FEEL.endCardMs, STILL, () => undefined);
      TestBed.tick();
      return game;
    }

    it("shows its card, with the wave it ended on and its score", async () => {
      const game = await renderEnded();

      const card = await screen.findByRole("alertdialog", {
        name: "New best!",
      });
      const { wave, score } = game.frame().field;
      expect(card).toBeVisible();
      expect(card).toHaveAccessibleDescription(endWords(wave, score));
    });

    it("starts another at Try again, and hands the board the focus", async () => {
      const user = userEvent.setup();
      const game = await renderEnded();

      await user.click(
        await screen.findByRole("button", { name: "Try again" }),
      );
      TestBed.tick();

      expect({
        outcome: game.outcome(),
        cards: screen.queryAllByRole("alertdialog"),
        focused: document.activeElement,
      }).toEqual({
        outcome: "ready",
        cards: [],
        focused: screen.getByRole("application"),
      });
    });

    it("sounds as a button does at Try again", async () => {
      const user = userEvent.setup();
      const game = await renderEnded();
      game.takeSounds();

      await user.click(
        await screen.findByRole("button", { name: "Try again" }),
      );

      expect(game.takeSounds()).toEqual(["button"]);
    });
  });

  it("names the game", async () => {
    await renderApp();

    expect(
      screen.getByRole("heading", { level: 1, name: "Fuzz Snooze" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["a roomy window", 1280, 800, { compact: false, bar: "top" }],
    ["an upright phone", 390, 844, { compact: true, bar: "bottom" }],
    ["a phone on its side", 844, 390, { compact: true, bar: "end" }],
  ])("frames %s with room for its bar", async (...of) => {
    const [, width, height, framed] = of;
    installFakeViewport(width, height);

    const host = await renderApp();

    expect({
      compact: host.classList.contains("compact"),
      bar: host.dataset["bar"],
    }).toEqual(framed);
  });

  it("shows nothing around the sky until the board is measured", async () => {
    await renderApp();

    expect(screen.queryAllByRole("term")).toEqual([]);
  });

  describe("around the sky, as measured", () => {
    watchResizes();

    it("shows the score and the wave, outside the board, where a screen reader reads them", async () => {
      await renderApp();

      expect(figures()).toEqual([
        ["Score", "0"],
        ["Wave", "1"],
      ]);
      expect(screen.getByRole("application")).not.toContainElement(
        screen.getByText("Score"),
      );
    });

    it("shows the best score at the speed the game is played at", async () => {
      await renderApp();

      TestBed.inject(RecordsService).recordEnd("normal", 1240);
      TestBed.tick();

      expect(figures()).toContainEqual(["Best", "1,240"]);
    });

    it("says what starts the game only once Play puts its card away", async () => {
      const user = userEvent.setup();
      await renderApp();
      const page = within(screen.getByRole("main"));
      const behindCard = page.queryByText("Press ← or → to start.");

      await user.click(screen.getByRole("button", { name: "Play" }));

      expect(behindCard).not.toBeInTheDocument();
      expect(page.getByText("Press ← or → to start.")).toBeInTheDocument();
    });

    it("has a screen reader told what starts a new game, though the last one waited too", async () => {
      const user = userEvent.setup();
      await renderApp();
      await user.click(screen.getByRole("button", { name: "Play" }));
      await openBarMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "New game" }));
      TestBed.tick();

      expect(TestBed.inject(AnnouncerService).message()).toBe(
        "Press Left or Right to start.",
      );
    });

    it("shows the buttons to slide by where the settings have the player use them", async () => {
      await renderApp();

      TestBed.inject(SettingsService).update({ way: "buttons" });
      TestBed.tick();

      expect(
        screen.getByRole("button", { name: "Slide left" }),
      ).toBeInTheDocument();
    });

    it("hands the board the focus as a finger lands on Jolt", async () => {
      await renderApp();
      const board = screen.getByRole("application");
      board.blur();

      await userEvent.pointer({
        keys: "[TouchA>]",
        target: screen.getByRole("button", { name: /^Jolt/ }),
      });
      TestBed.tick();

      expect(board).toHaveFocus();
    });
  });

  it("opens the settings from the bar's menu", async () => {
    const user = userEvent.setup();
    await renderApp();

    await openSettings(user);

    expect(
      await screen.findByRole("dialog", { name: "Settings" }),
    ).toBeVisible();
  });

  it("shuts the settings as they ask to close", async () => {
    const user = userEvent.setup();
    await renderApp();
    await openSettings(user);

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(
      screen.queryByRole("dialog", { name: "Settings" }),
    ).not.toBeInTheDocument();
  });

  describe("a game taken up as the page loads", () => {
    it("waits, paused, for the board's Resume", async () => {
      await renderTakingUp();

      expect(
        within(screen.getByRole("main")).getByRole("button", {
          name: "Resume",
        }),
      ).toBeVisible();
    });

    it("says where it stands, once the live region has been in the page a moment", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      onTestFinished(() => void vi.useRealTimers());
      await renderTakingUp();

      vi.advanceTimersByTime(ARRIVAL_MS);
      TestBed.tick();

      expect(document.querySelector("fz-announcer")).toHaveTextContent(
        "Paused on wave 1. Score 0. Press Enter to resume.",
      );
    });
  });

  describe("a bug report", () => {
    installCompressionStreams();

    it("opens from the settings, filed as Fuzz Snooze's, the settings closed", async () => {
      const user = userEvent.setup();
      await renderApp();
      await openSettings(user);

      await user.click(screen.getByRole("button", { name: "Report a bug" }));
      const report = await screen.findByRole("dialog", {
        name: "Report a bug",
      });

      const link = within(report).getByRole("link", { name: /^Open GitHub/ });
      expect(
        new URL(link.getAttribute("href") ?? "").searchParams.get("title"),
      ).toBe("[Fuzz Snooze] ");
      expect(
        screen.queryByRole("dialog", { name: "Settings" }),
      ).not.toBeInTheDocument();
    });
  });
});
