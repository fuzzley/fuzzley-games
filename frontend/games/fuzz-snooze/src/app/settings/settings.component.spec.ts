import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import { REPORT_WAIT, installCompressionStreams } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { testProviders } from "../../testing/test_providers";
import {
  FuzzSnoozeBugReports,
  provideFuzzSnoozeBugReports,
} from "../bug_report/fuzz_snooze_bug_reports";
import { SettingsComponent } from "./settings.component";
import { SettingsService } from "./settings.service";

/** What a spec gets back from rendering the settings. */
interface RenderedSettings {
  readonly user: UserEvent;
  readonly closed: ReturnType<typeof vi.fn>;
}

/** Renders the settings, open. */
async function renderSettings(): Promise<RenderedSettings> {
  const closed = vi.fn();
  await render(SettingsComponent, { inputs: { open: true }, on: { closed } });
  return { user: userEvent.setup(), closed };
}

describe("SettingsComponent", () => {
  renderOnceFirst(renderSettings, testProviders());

  it("stays shut until asked to open", async () => {
    await render(SettingsComponent, { inputs: { open: false } });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the sound on for a new player", async () => {
    await renderSettings();

    expect(screen.getByRole("checkbox", { name: "Play sounds" })).toBeChecked();
  });

  it("turns the sound off, which the settings keep", async () => {
    const { user } = await renderSettings();

    await user.click(screen.getByRole("checkbox", { name: "Play sounds" }));

    expect(TestBed.inject(SettingsService).settings().sound).toBe(false);
  });

  it("offers the palettes", async () => {
    await renderSettings();

    expect(screen.getByText("Theme")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Midnight blue/ })).toBeVisible();
  });

  it("asks to close at its close button", async () => {
    const { user, closed } = await renderSettings();

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(closed).toHaveBeenCalledOnce();
  });

  describe("a bug report", () => {
    installCompressionStreams();

    /** Has the game take bug reports, and offer its debug menu or not. */
    function takeReports(debugMenu: boolean): void {
      TestBed.configureTestingModule({
        providers: [
          provideFuzzSnoozeBugReports(),
          { provide: DEBUG_MENU, useValue: debugMenu },
        ],
      });
    }

    it("is offered as the game takes reports", async () => {
      takeReports(false);

      await renderSettings();

      expect(
        screen.getByRole("button", { name: "Report a bug" }),
      ).toBeInTheDocument();
    });

    it("asks for a reported state to load where the game offers its debug menu", async () => {
      takeReports(true);

      await renderSettings();

      expect(
        screen.getByRole("textbox", { name: "Load game state" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Your settings change to the ones in the report."),
      ).toBeInTheDocument();
    });

    it("asks to close once a reported state is loaded", async () => {
      takeReports(true);
      const { user, closed } = await renderSettings();
      const state = TestBed.inject(FuzzSnoozeBugReports).capture().value;

      await user.click(
        screen.getByRole("textbox", { name: "Load game state" }),
      );
      await user.paste(await packState("fz1", state));
      await user.click(screen.getByRole("button", { name: "Load" }));

      await vi.waitFor(() => {
        expect(closed).toHaveBeenCalledOnce();
      }, REPORT_WAIT);
    });
  });
});
