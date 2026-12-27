import { TestBed } from "@angular/core/testing";
import {
  installCompressionStreams,
  installFakeViewport,
  openBarMenu,
  shellSpecProviders,
} from "@fz/game-ui/testing";
import { provideFakePhaserCanvas } from "@fz/phaser/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { STILL, type Steer } from "../rules/you/steer";
import { AppComponent } from "./app.component";
import { provideFuzzSnoozeBugReports } from "./bug_report/fuzz_snooze_bug_reports";
import { GameService } from "./play/game.service";

/** What a player holding sparks asks for, which starts the game. */
const SPARKING: Steer = { ...STILL, sparks: true };

/**
 * Renders the game on a fake canvas, waits for its scene to be drawn, and
 * returns the root element.
 */
async function renderApp(): Promise<HTMLElement> {
  const { fixture } = await render(AppComponent, {
    providers: [provideFakePhaserCanvas(), provideFuzzSnoozeBugReports()],
  });
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

/** Opens the settings from the bar's menu. */
async function openSettings(user: UserEvent): Promise<void> {
  await openBarMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "Settings" }));
}

describe("AppComponent", () => {
  renderOnceFirst(renderApp, shellSpecProviders());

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

  it("hands the board the focus as a new game begins", async () => {
    await renderApp();
    screen.getByRole("application").blur();

    await TestBed.inject(GameService).newGame();
    TestBed.tick();

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("pauses the game as the focus leaves the board", async () => {
    await renderApp();
    const game = TestBed.inject(GameService);
    game.tick(16, SPARKING, () => undefined);

    screen.getByRole("application").blur();

    expect(game.outcome()).toBe("paused");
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
