import { Injectable, type Provider, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { recordOf } from "@fz/core/records";
import {
  installCompressionStreams,
  installFakeViewport,
  openBarMenu,
} from "@fz/game-ui/testing";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import { LESS_MOTION_ATTRIBUTE } from "@fz/game-ui/motion";
import { provideFakePhaserCanvas } from "@fz/phaser/testing";
import { figures, renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { SHAPE_IDS } from "../rules/clumps/shapes";
import { newGame } from "../rules/game/game";
import { type ShownGame, shownGame } from "../rules/game/shown";
import { testProviders } from "../testing/test_providers";
import { AppComponent } from "./app.component";
import { provideFuzzDumpBugReports } from "./bug_report/fuzz_dump_bug_reports";
import { GameService } from "./play/game.service";
import { SettingsService } from "./settings/settings.service";

/** A game well under way, unlike a new one, as the rules show it. */
const UNDER_WAY: ShownGame = {
  ...shownGame(newGame(1)),
  score: 12_400,
  level: 3,
  rows: 86,
  waiting: { ...recordOf(SHAPE_IDS, () => 0), tee: 2, "zigzag-left": 1 },
};

/** The game service, showing a game well under way. */
@Injectable()
class UnderWayGame extends GameService {
  override readonly shown = signal(UNDER_WAY).asReadonly();
}

/** Provides the game service showing a game well under way. */
const UNDER_WAY_GAME: Provider = {
  provide: GameService,
  useClass: UnderWayGame,
};

/** The game service, showing a game ended under its card, short of a best of 20,000. */
@Injectable()
class EndedGame extends GameService {
  override readonly shown = signal(UNDER_WAY).asReadonly();
  override readonly resultOpen = signal(true).asReadonly();
  override readonly best = signal(20_000).asReadonly();
  override readonly newBest = signal(false).asReadonly();
}

/** Renders the game on a fake canvas, and waits for its scene to be drawn. */
async function renderApp(providers: Provider[] = []): Promise<void> {
  const { fixture } = await render(AppComponent, {
    providers: [
      provideFakePhaserCanvas(),
      provideFuzzDumpBugReports(),
      // No debug menu in the drawer, as a build for players offers none.
      { provide: DEBUG_MENU, useValue: false },
      ...providers,
    ],
  });
  await fixture.whenStable();
}

/** Opens the settings from the bar's menu. */
async function openSettings(user: UserEvent): Promise<void> {
  await openBarMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "Settings" }));
}

describe("AppComponent", () => {
  renderOnceFirst(renderApp, testProviders());

  it("puts the board in the page's main landmark", async () => {
    await renderApp();

    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("application", { name: "Fuzz Dump, 8 by 14" }),
    );
  });

  it("hands the board the focus as the page loads, so the keys play at once", async () => {
    await renderApp();

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("pauses the game as the focus leaves the board", async () => {
    await renderApp();
    const game = TestBed.inject(GameService);
    game.command("go");

    screen.getByRole("application").blur();

    expect(game.outcome()).toBe("paused");
  });

  it("shows the game service's figures in the bar", async () => {
    await renderApp([UNDER_WAY_GAME]);

    expect(figures()).toEqual([
      ["Score", "12,400"],
      ["Level", "3"],
      ["Rows", "86"],
    ]);
  });

  it("shows the game service's Waiting in the bar where it has room", async () => {
    await renderApp([UNDER_WAY_GAME]);

    expect(
      within(screen.getByRole("banner")).getByRole("img", {
        name: "Waiting: 2 tees, 1 left zigzag",
      }),
    ).toBeInTheDocument();
  });

  it("shows the game service's Waiting under the board on a compact screen", async () => {
    installFakeViewport(390, 844);

    await renderApp([UNDER_WAY_GAME]);

    expect(
      within(screen.getByRole("main")).getByRole("img", {
        name: "Waiting: 2 tees, 1 left zigzag",
      }),
    ).toBeInTheDocument();
  });

  it("keeps the ended game's card away while the game goes on", async () => {
    await renderApp();

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("shows the ended game's card, with the best the game counted toward, as the game service opens it", async () => {
    await renderApp([{ provide: GameService, useClass: EndedGame }]);

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
      "Score 12,400. 86 rows, level 3. Best 20,000.",
    );
  });

  it("has the page's stylesheets keep to Less motion", async () => {
    await renderApp();

    TestBed.inject(SettingsService).update({ lessMotion: true });
    TestBed.tick();

    expect(document.documentElement).toHaveAttribute(LESS_MOTION_ATTRIBUTE);
  });

  it("names the game", async () => {
    await renderApp();

    expect(
      screen.getByRole("heading", { level: 1, name: "Fuzz Dump" }),
    ).toBeInTheDocument();
  });

  it("opens the settings from the bar", async () => {
    await renderApp();

    await openSettings(userEvent.setup());

    expect(
      await screen.findByRole("dialog", { name: "Settings" }),
    ).toBeVisible();
  });

  it("shuts the settings as they ask to close", async () => {
    await renderApp();
    const user = userEvent.setup();
    await openSettings(user);

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(
      screen.queryByRole("dialog", { name: "Settings" }),
    ).not.toBeInTheDocument();
  });

  it("opens How to play from the bar", async () => {
    await renderApp();
    const user = userEvent.setup();
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "How to play" }));

    expect(
      await screen.findByRole("dialog", { name: "How to play" }),
    ).toBeVisible();
  });

  it("opens How to play from Start's card", async () => {
    await renderApp();

    await userEvent.click(screen.getByRole("button", { name: "How to play" }));

    expect(
      await screen.findByRole("dialog", { name: "How to play" }),
    ).toBeVisible();
  });

  it("shuts How to play as it asks to close", async () => {
    await renderApp();
    const user = userEvent.setup();
    await openBarMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "How to play" }));

    await user.click(
      await screen.findByRole("button", { name: "Close How to play" }),
    );

    expect(
      screen.queryByRole("dialog", { name: "How to play" }),
    ).not.toBeInTheDocument();
  });

  describe("a bug report", () => {
    installCompressionStreams();

    it("opens from the settings, filed as Fuzz Dump's, the settings closed", async () => {
      await renderApp();
      const user = userEvent.setup();
      await openSettings(user);

      await user.click(screen.getByRole("button", { name: "Report a bug" }));
      const report = await screen.findByRole("dialog", {
        name: "Report a bug",
      });

      const link = within(report).getByRole("link", { name: /^Open GitHub/ });
      expect(
        new URL(link.getAttribute("href") ?? "").searchParams.get("title"),
      ).toBe("[Fuzz Dump] ");
      expect(
        screen.queryByRole("dialog", { name: "Settings" }),
      ).not.toBeInTheDocument();
    });
  });
});
