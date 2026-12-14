import { installCompressionStreams } from "@fz/game-ui/testing";
import { provideFakePhaserCanvas } from "@fz/phaser/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { testProviders } from "../testing/test_providers";
import { AppComponent } from "./app.component";
import { provideFuzzDumpBugReports } from "./bug_report/fuzz_dump_bug_reports";

/** Renders the game on a fake canvas, and waits for its scene to be drawn. */
async function renderApp(): Promise<void> {
  const { fixture } = await render(AppComponent, {
    providers: [provideFakePhaserCanvas(), provideFuzzDumpBugReports()],
  });
  await fixture.whenStable();
}

describe("AppComponent", () => {
  renderOnceFirst(renderApp, testProviders());

  it("puts the board in the page's main landmark", async () => {
    await renderApp();

    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("figure", { name: "Fuzz Dump, 8 by 16" }),
    );
  });

  it("names the game", async () => {
    await renderApp();

    expect(
      screen.getByRole("heading", { level: 1, name: "Fuzz Dump" }),
    ).toBeInTheDocument();
  });

  it("opens the settings from the bar", async () => {
    await renderApp();

    await userEvent.click(screen.getByRole("button", { name: "Settings" }));

    expect(
      await screen.findByRole("dialog", { name: "Settings" }),
    ).toBeVisible();
  });

  it("shuts the settings as they ask to close", async () => {
    await renderApp();
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));

    await userEvent.click(
      screen.getByRole("button", { name: "Close settings" }),
    );

    expect(
      screen.queryByRole("dialog", { name: "Settings" }),
    ).not.toBeInTheDocument();
  });

  describe("a bug report", () => {
    installCompressionStreams();

    it("opens from the settings, filed as Fuzz Dump's, the settings closed", async () => {
      await renderApp();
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
      ).toBe("[Fuzz Dump] ");
      expect(
        screen.queryByRole("dialog", { name: "Settings" }),
      ).not.toBeInTheDocument();
    });
  });
});
