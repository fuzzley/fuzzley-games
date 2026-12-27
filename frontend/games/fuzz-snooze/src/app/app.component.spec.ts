import {
  installCompressionStreams,
  installFakeViewport,
  openBarMenu,
} from "@fz/game-ui/testing";
import { provideFakePhaserCanvas } from "@fz/phaser/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { testProviders } from "../testing/test_providers";
import { AppComponent } from "./app.component";
import { provideFuzzSnoozeBugReports } from "./bug_report/fuzz_snooze_bug_reports";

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
  renderOnceFirst(renderApp, testProviders());

  it("puts the board in the page's main landmark", async () => {
    await renderApp();

    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("figure", { name: "Fuzz Snooze" }),
    );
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
