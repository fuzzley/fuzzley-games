import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import {
  REPORT_WAIT,
  installCompressionStreams,
  installFakeViewport,
  shellSpecProviders,
} from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import {
  FuzzSnoozeBugReports,
  provideFuzzSnoozeBugReports,
} from "../bug_report/fuzz_snooze_bug_reports";
import { startPlay } from "../../testing/start_play";
import { GameService } from "../play/game.service";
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

/** Returns a setting's list of choices, by its name. */
function choicesOf(name: string): HTMLElement {
  return screen.getByRole("radiogroup", { name });
}

/** Returns one of a setting's choices, by the setting's name and its own. */
function choiceOf(setting: string, name: string | RegExp): HTMLElement {
  return within(choicesOf(setting)).getByRole("radio", { name });
}

/** Returns the names of the choices a setting offers, in order. */
function offered(name: string): (string | null)[] {
  return within(choicesOf(name))
    .getAllByRole("radio")
    .map(({ textContent }) => textContent.trim());
}

describe("SettingsComponent", () => {
  renderOnceFirst(renderSettings, shellSpecProviders());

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

  it("shows what the player set before", async () => {
    await renderSettings();

    TestBed.inject(SettingsService).update({
      alwaysSpark: true,
      dragSpeed: "slow",
    });
    TestBed.tick();

    expect(
      screen.getByRole("checkbox", { name: "Always spark" }),
    ).toBeChecked();
    expect(choiceOf("Drag speed", "Slow")).toBeChecked();
  });

  describe("Speed", () => {
    it("offers the speeds, each with what it is like, saying what a change does", async () => {
      await renderSettings();

      expect(choiceOf("Speed", /^Normal/)).toHaveTextContent("The usual pace.");
      expect(choiceOf("Speed", /^Slow/)).toHaveTextContent(
        "The sleepyheads move at 3/4 speed.",
      );
      expect(choicesOf("Speed")).toHaveAccessibleDescription(
        "Changing this starts a new game.",
      );
    });

    it("starts a game at the speed chosen", async () => {
      const { user } = await renderSettings();

      await user.click(choiceOf("Speed", /^Slow/));

      expect(TestBed.inject(GameService).frame().field.speed).toBe("slow");
      expect(choiceOf("Speed", /^Slow/)).toBeChecked();
    });

    it("leaves the game alone at the speed in use", async () => {
      const { user } = await renderSettings();
      const game = TestBed.inject(GameService);
      startPlay(game);

      await user.click(choiceOf("Speed", /^Normal/));

      expect({
        asked: TestBed.inject(ConfirmService).prompt().title,
        runs: game.runs(),
      }).toEqual({ asked: "", runs: 0 });
    });
  });

  describe("Touch controls", () => {
    it("offers the ways to slide, saying what the two that need it do", async () => {
      await renderSettings();

      expect(offered("Touch controls")).toEqual(["Drag", "Buttons", "Tap"]);
      expect(choicesOf("Touch controls")).toHaveAccessibleDescription(
        "Buttons shows a left and a right button. Tap slides you to where you tap.",
      );
    });

    it("sets the way chosen", async () => {
      const { user } = await renderSettings();

      await user.click(screen.getByRole("radio", { name: "Buttons" }));

      expect(TestBed.inject(SettingsService).settings().way).toBe("buttons");
      expect(screen.getByRole("radio", { name: "Buttons" })).toBeChecked();
    });
  });

  describe("Drag speed", () => {
    it("offers the speeds, saying how far each moves you", async () => {
      await renderSettings();

      expect(offered("Drag speed")).toEqual(["Normal", "Slow", "Fast"]);
      expect(choicesOf("Drag speed")).toHaveAccessibleDescription(
        "Slow moves you half as far as your finger. Fast moves you 1.5 times as far.",
      );
    });

    it("sets the speed chosen", async () => {
      const { user } = await renderSettings();

      await user.click(choiceOf("Drag speed", "Fast"));

      expect(TestBed.inject(SettingsService).settings().dragSpeed).toBe("fast");
    });
  });

  it("has sparks fly on their own at Always spark, which starts off", async () => {
    const { user } = await renderSettings();
    const box = screen.getByRole("checkbox", { name: "Always spark" });
    const atFirst = box.matches(":checked");

    await user.click(box);

    expect({
      atFirst,
      alwaysSpark: TestBed.inject(SettingsService).settings().alwaysSpark,
    }).toEqual({ atFirst: false, alwaysSpark: true });
    expect(box).toHaveAccessibleDescription("Sparks fly on their own.");
  });

  describe("Less motion", () => {
    it("says what it stops", async () => {
      await renderSettings();

      expect(
        screen.getByRole("checkbox", { name: "Less motion" }),
      ).toHaveAccessibleDescription(
        "The sky doesn't shake and you don't lean. A woken sleepyhead floats straight up and leaves less fluff.",
      );
    });

    it("is on where the device asks for less motion, until the player turns it off", async () => {
      installFakeViewport(390, 844).setReducedMotion(true);
      const { user } = await renderSettings();
      const box = screen.getByRole("checkbox", { name: "Less motion" });
      const atFirst = box.matches(":checked");

      await user.click(box);

      expect({
        atFirst,
        lessMotion: TestBed.inject(SettingsService).lessMotion(),
      }).toEqual({ atFirst: true, lessMotion: false });
    });
  });

  it.each([
    [
      "a checkbox",
      () => screen.getByRole("checkbox", { name: "Always spark" }),
    ],
    ["another choice", () => screen.getByRole("radio", { name: "Tap" })],
    ["another speed", () => choiceOf("Speed", /^Slow/)],
    ["the speed in use", () => choiceOf("Speed", /^Normal/)],
  ])("sounds as a button does at a press on %s", async (_what, control) => {
    const { user } = await renderSettings();

    await user.click(control());

    expect(TestBed.inject(GameService).takeSounds()).toEqual(["button"]);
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
