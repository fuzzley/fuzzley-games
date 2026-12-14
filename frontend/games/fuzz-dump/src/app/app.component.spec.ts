import { TestBed } from "@angular/core/testing";
import { installCompressionStreams, openBarMenu } from "@fz/game-ui/testing";
import { provideFakePhaserCanvas } from "@fz/phaser/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { testProviders } from "../testing/test_providers";
import { AppComponent } from "./app.component";
import { provideFuzzDumpBugReports } from "./bug_report/fuzz_dump_bug_reports";
import { GameService } from "./play/game.service";

/** Renders the game on a fake canvas, and waits for its scene to be drawn. */
async function renderApp(): Promise<void> {
  const { fixture } = await render(AppComponent, {
    providers: [provideFakePhaserCanvas(), provideFuzzDumpBugReports()],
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
