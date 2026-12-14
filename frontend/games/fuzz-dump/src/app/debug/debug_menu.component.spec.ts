import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU, DebugTuningComponent } from "@fz/game-ui/debug_menu";
import { REPORT_WAIT, installCompressionStreams } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { PINNED_TIMING } from "../../rules/timing";
import { testProviders } from "../../testing/test_providers";
import { TUNING_SLIDERS } from "../../view/debug/tuning_menu";
import {
  FuzzDumpBugReports,
  provideFuzzDumpBugReports,
} from "../bug_report/fuzz_dump_bug_reports";
import { DebugMenuComponent } from "./debug_menu.component";
import { TuningService } from "./tuning.service";

/**
 * Renders the debug menu, and returns how often it said it played
 * something. Unless a test asks for none, `<fz-debug-tuning>` shows its
 * sliders; without them it shows only what the menu puts in it, as each of
 * its hundred named sliders makes every query of the page by role and name
 * slow.
 */
async function renderMenu({ sliders = true } = {}): Promise<
  ReturnType<typeof vi.fn>
> {
  const played = vi.fn();
  if (!sliders) {
    TestBed.overrideTemplate(DebugTuningComponent, "<ng-content />");
  }
  await render(DebugMenuComponent, {
    on: { played },
    providers: [
      { provide: DEBUG_MENU, useValue: true },
      provideFuzzDumpBugReports(),
    ],
  });
  return played;
}

/** Returns the slider of a number, by the label it shows, not its role and name, which would work out every slider's name. */
function slider(name: string): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(name);
}

/** Returns the numbers the game plays by. */
function tuning(): TuningService {
  return TestBed.inject(TuningService);
}

describe("DebugMenuComponent", () => {
  renderOnceFirst(() => renderMenu(), testProviders());

  it("offers a slider for each number, at the design's", async () => {
    await renderMenu();

    expect({
      sliders: screen.getAllByRole("slider").length,
      hop: slider("Clear: hop off").valueAsNumber,
    }).toEqual({ sliders: TUNING_SLIDERS.length, hop: PINNED_TIMING.hopMs });
  });

  it("hands a number to the numbers the game plays by as its slider moves", async () => {
    await renderMenu();

    fireEvent.input(slider("Clear: hop off"), { target: { value: "200" } });

    expect(tuning().timing().hopMs).toBe(200);
  });

  it("puts every number back at Reset the numbers", async () => {
    await renderMenu();
    fireEvent.input(slider("Clear: hop off"), { target: { value: "200" } });

    await userEvent.click(
      screen.getByRole("button", { name: "Reset the numbers" }),
    );

    expect(tuning().timing()).toBe(PINNED_TIMING);
  });

  it("writes the numbers moved as the lines of the pinned records they would replace", async () => {
    await renderMenu();

    fireEvent.input(slider("Clear: hop off"), { target: { value: "200" } });

    expect(
      screen.getByText(/^\/\/ src\/rules\/timing\.ts, PINNED_TIMING/),
    ).toHaveTextContent("hopMs: 200,");
  });

  describe("a reported state", () => {
    installCompressionStreams();

    it("loads, and the menu says it played it", async () => {
      const played = await renderMenu({ sliders: false });
      const user = userEvent.setup();
      const state = TestBed.inject(FuzzDumpBugReports).capture().value;

      await user.click(
        screen.getByRole("textbox", { name: "Load game state" }),
      );
      await user.paste(await packState("fd1", state));
      await user.click(screen.getByRole("button", { name: "Load" }));

      await vi.waitFor(() => {
        expect(played).toHaveBeenCalledOnce();
      }, REPORT_WAIT);
    });

    it("says what a report changes", async () => {
      await renderMenu({ sliders: false });

      expect(
        screen.getByText(
          "If you load a report, you get its game and its settings.",
        ),
      ).toBeVisible();
    });
  });
});
