import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE, packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import { installCompressionStreams } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { render, screen, waitFor } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { pictureOf } from "../../testing/field_picture";
import { playOn } from "../../testing/game";
import { MinesweeperReports } from "../bug_report/minesweeper_reports";
import { REPORT_TAG } from "../bug_report/reported_game";
import { GameService } from "../play/game.service";
import { SettingsComponent } from "./settings.component";
import { SettingsService } from "./settings.service";

/** What a spec gets back from rendering the settings. */
interface RenderedSettings {
  readonly fixture: ComponentFixture<SettingsComponent>;
  readonly user: UserEvent;
  readonly closed: ReturnType<typeof vi.fn>;
}

/** Renders the settings, open. */
async function renderSettings(): Promise<RenderedSettings> {
  const closed = vi.fn();
  const { fixture } = await render(SettingsComponent, {
    inputs: { open: true },
    on: { closed },
  });
  return { fixture, user: userEvent.setup(), closed };
}

/** Returns the settings in use. */
function settings(): ReturnType<SettingsService["settings"]> {
  return TestBed.inject(SettingsService).settings();
}

/** Types over what one of Custom's inputs holds. */
async function fill(
  user: UserEvent,
  name: string,
  value: string,
): Promise<void> {
  const input = screen.getByRole("spinbutton", { name });
  await user.clear(input);
  await user.type(input, value);
}

describe("SettingsComponent", () => {
  it("shows the difficulty in use as chosen", async () => {
    await renderSettings();

    expect(screen.getByRole("radio", { name: /^Medium/ })).toBeChecked();
  });

  it("says what each difficulty deals", async () => {
    await renderSettings();

    expect(
      // A browser puts a space between the lines, which jsdom, without the
      // stylesheet, doesn't.
      screen.getByRole("radio", { name: /^Hard\s*16 × 30, 99 mines$/ }),
    ).toBeInTheDocument();
  });

  it("deals a game of the difficulty chosen", async () => {
    const { user } = await renderSettings();

    await user.click(screen.getByRole("radio", { name: /^Easy/ }));

    expect(settings().difficulty).toBe("easy");
    expect(TestBed.inject(GameService).field().size).toEqual({
      rows: 9,
      cols: 9,
      mines: 10,
    });
  });

  it("asks before a difficulty loses the game under way", async () => {
    const { user } = await renderSettings();
    playOn(["*..", "...", "..*"]);

    await user.click(screen.getByRole("radio", { name: /^Easy/ }));

    expect(TestBed.inject(ConfirmService).isOpen()).toBe(true);
    expect(settings().difficulty).toBe("medium");
  });

  it("neither asks nor deals at the difficulty in use", async () => {
    const { user } = await renderSettings();
    const game = playOn(["*..", "...", "..*"]);
    const field = game.field();

    await user.click(screen.getByRole("radio", { name: /^Medium/ }));

    expect(TestBed.inject(ConfirmService).isOpen()).toBe(false);
    expect(game.field()).toBe(field);
  });

  it("deals a game with the lives chosen", async () => {
    const { user } = await renderSettings();

    await user.click(screen.getByRole("radio", { name: "5" }));

    expect(settings().lives).toBe(5);
    expect(TestBed.inject(GameService).field().lives).toBe(5);
  });

  it("neither asks nor deals for the lives already in use", async () => {
    const { user } = await renderSettings();
    const game = playOn(["*..", "...", "..*"]);
    const field = game.field();

    await user.click(screen.getByRole("radio", { name: "3" }));

    expect(TestBed.inject(ConfirmService).isOpen()).toBe(false);
    expect(game.field()).toBe(field);
  });

  it("opens Custom's field to fill in, without dealing it yet", async () => {
    const { user } = await renderSettings();

    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    expect(screen.getByRole("radio", { name: /^Custom/ })).toBeChecked();
    expect(screen.getByRole("spinbutton", { name: "Rows" })).toHaveValue(20);
    expect(settings().difficulty).toBe("medium");
  });

  it("closes Custom's field for the difficulty in use, dealing nothing", async () => {
    const { user } = await renderSettings();
    const field = TestBed.inject(GameService).field();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    await user.click(screen.getByRole("radio", { name: /^Medium/ }));

    expect(screen.getByRole("radio", { name: /^Medium/ })).toBeChecked();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(TestBed.inject(GameService).field()).toBe(field);
  });

  it("deals the custom field typed", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));
    await fill(user, "Rows", "8");
    await fill(user, "Columns", "12");
    await fill(user, "Mines", "20");

    await user.click(screen.getByRole("button", { name: "New custom game" }));

    expect(settings()).toMatchObject({
      difficulty: "custom",
      custom: { rows: 8, cols: 12, mines: 20 },
    });
  });

  it("keeps Custom open when the player backs out of dealing a custom field", async () => {
    const { fixture, user } = await renderSettings();
    playOn(["*..", "...", "..*"]);
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));
    await fill(user, "Rows", "8");
    await fill(user, "Columns", "12");
    await fill(user, "Mines", "20");

    await user.click(screen.getByRole("button", { name: "New custom game" }));
    TestBed.inject(ConfirmService).cancel();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();

    expect(settings().difficulty).toBe("medium");
    expect(screen.getByRole("spinbutton", { name: "Rows" })).toHaveValue(8);
  });

  it("says why a custom field can't be dealt", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));
    await fill(user, "Mines", "500");

    await user.click(screen.getByRole("button", { name: "New custom game" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Mines must be a whole number from 1 to 391.",
    );
    expect(settings().difficulty).toBe("medium");
  });

  it.each([
    ["Rows", "4", ["true", null, null]],
    ["Columns", "40", [null, "true", null]],
    ["Mines", "500", [null, null, "true"]],
  ] as const)(
    "marks %s invalid when it prevents dealing the custom field",
    async (badField, value, expected) => {
      const { user } = await renderSettings();
      await user.click(screen.getByRole("radio", { name: /^Custom/ }));
      await fill(user, badField, value);

      await user.click(screen.getByRole("button", { name: "New custom game" }));

      expect(
        ["Rows", "Columns", "Mines"].map((name) =>
          screen.getByRole("spinbutton", { name }).getAttribute("aria-invalid"),
        ),
      ).toEqual(expected);
    },
  );

  it("says nothing and marks nothing invalid while the player is still typing", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    await fill(user, "Mines", "500");

    expect(screen.getByRole("alert")).toHaveTextContent("");
    expect(
      screen.getByRole("spinbutton", { name: "Mines" }),
    ).not.toHaveAttribute("aria-invalid");
  });

  it("says why once the player leaves the input", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));
    await fill(user, "Mines", "500");

    await user.tab();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Mines must be a whole number from 1 to 391.",
    );
  });

  it("says why an emptied input can't be dealt", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));
    await user.clear(screen.getByRole("spinbutton", { name: "Rows" }));

    await user.click(screen.getByRole("button", { name: "New custom game" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Rows must be a whole number from 5 to 30.",
    );
    expect(screen.getByRole("spinbutton", { name: "Rows" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("puts a problem away on closing", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));
    await fill(user, "Mines", "500");
    await user.tab();

    await user.click(screen.getByRole("button", { name: "Close settings" }));
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    expect(screen.getByRole("alert")).toHaveTextContent("");
  });

  it("gives the inputs the bounds a custom field has", async () => {
    const { user } = await renderSettings();

    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    const rows = screen.getByRole("spinbutton", { name: "Rows" });
    expect(rows).toHaveAttribute("min", "5");
    expect(rows).toHaveAttribute("max", "30");
  });

  it("lets the Mines input go no higher than the rows and columns hold", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    await fill(user, "Rows", "10");

    expect(screen.getByRole("spinbutton", { name: "Mines" })).toHaveAttribute(
      "max",
      "191",
    );
  });

  it("says how many mines the rows and columns typed can hold", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    await fill(user, "Rows", "10");

    expect(
      screen.getByRole("spinbutton", { name: "Mines" }),
    ).toHaveAccessibleDescription(
      /^Rows and columns from 5 to 30\. Mines from 1 to 191\./,
    );
  });

  it("asks to close from its close button", async () => {
    const { user, closed } = await renderSettings();

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(closed).toHaveBeenCalledOnce();
  });

  it("puts away a Custom field left unfinished on closing", async () => {
    const { user } = await renderSettings();
    await user.click(screen.getByRole("radio", { name: /^Custom/ }));

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(screen.getByRole("radio", { name: /^Medium/ })).toBeChecked();
  });

  describe("in a game that takes bug reports", () => {
    installCompressionStreams();

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          { provide: BUG_REPORT_SOURCE, useExisting: MinesweeperReports },
          { provide: DEBUG_MENU, useValue: true },
        ],
      });
    });

    it("offers Report a bug", async () => {
      await renderSettings();

      expect(
        screen.getByRole("button", { name: "Report a bug" }),
      ).toBeInTheDocument();
    });

    it("offers to load a reported game where the debug menu shows", async () => {
      await renderSettings();

      expect(
        screen.getByRole("textbox", { name: "Load game state" }),
      ).toBeInTheDocument();
    });

    it("offers no loader on the site without ?debug", async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: DEBUG_MENU, useValue: false }],
      });

      await renderSettings();

      expect(
        screen.queryByRole("textbox", { name: "Load game state" }),
      ).toBeNull();
    });

    it("loads a reported game, and closes to show it", async () => {
      const { user, closed } = await renderSettings();
      const reported = ["*1_", ".21", "..*"];
      playOn(reported);
      const packed = await packState(
        REPORT_TAG,
        TestBed.inject(MinesweeperReports).capture().value,
      );
      // A game already lost, which the load takes over without asking.
      playOn(["x1.", ".2.", "..x"], { lives: 2 });
      await user.click(
        screen.getByRole("textbox", { name: "Load game state" }),
      );
      await user.paste(packed);

      await user.click(screen.getByRole("button", { name: "Load" }));

      await waitFor(() => {
        expect(closed).toHaveBeenCalledOnce();
      });
      expect(pictureOf(TestBed.inject(GameService).field())).toEqual(reported);
    });
  });
});
