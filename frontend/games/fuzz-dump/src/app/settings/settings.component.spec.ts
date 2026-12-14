import type { Provider } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import {
  REPORT_WAIT,
  installCompressionStreams,
  installFakeViewport,
} from "@fz/game-ui/testing";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { testProviders } from "../../testing/test_providers";
import {
  FuzzDumpBugReports,
  provideFuzzDumpBugReports,
} from "../bug_report/fuzz_dump_bug_reports";
import { GameService } from "../play/game.service";
import { SettingsComponent } from "./settings.component";
import { SettingsService } from "./settings.service";

/** Puts a game in play, its board drawn, so one is under way. */
function gameUnderWay(): void {
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  game.command("go");
}

/** What a spec gets back from rendering the settings. */
interface RenderedSettings {
  readonly user: UserEvent;
  readonly closed: ReturnType<typeof vi.fn>;
}

/** Renders the settings, open, beside the dialog that asks the confirm service's questions. */
async function renderSettings(
  providers: Provider[] = [],
): Promise<RenderedSettings> {
  const closed = vi.fn();
  await render(
    `<app-settings [open]="true" (closed)="closed()" /><fz-confirm-dialog />`,
    {
      imports: [ConfirmDialogComponent, SettingsComponent],
      componentProperties: { closed },
      providers,
    },
  );
  return { user: userEvent.setup(), closed };
}

/** Returns the settings in use. */
function settings(): SettingsService {
  return TestBed.inject(SettingsService);
}

/** Returns a checkbox of the drawer, by its name. */
function checkbox(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("checkbox", { name });
}

describe("SettingsComponent", () => {
  renderOnceFirst(() => renderSettings(), testProviders());

  beforeEach(() => {
    // A system that allows motion, which jsdom alone doesn't say.
    installFakeViewport(390, 844);
  });

  it("stays shut until asked to open", async () => {
    await render(SettingsComponent, { inputs: { open: false } });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks to close at its close button", async () => {
    const { user, closed } = await renderSettings();

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(closed).toHaveBeenCalledOnce();
  });

  describe("Sound", () => {
    it("is on for a new player, and says what it does", async () => {
      await renderSettings();

      expect(checkbox("Play sounds")).toBeChecked();
      expect(checkbox("Play sounds")).toHaveAccessibleDescription(
        "Turns all sound on or off. Same as the Sound button.",
      );
    });

    it("turns off as its box is cleared", async () => {
      const { user } = await renderSettings();

      await user.click(checkbox("Play sounds"));

      expect(settings().settings().sound).toBe(false);
    });
  });

  describe("Less motion", () => {
    it("says what it stops", async () => {
      await renderSettings();

      expect(checkbox("Less motion")).toHaveAccessibleDescription(
        "The board stays still, and the fuzzballs don't bob or spin. If your device is set to reduce motion, this starts on.",
      );
    });

    it.each([
      { device: "allows motion", reduced: false, checked: false },
      { device: "asks for less", reduced: true, checked: true },
    ])(
      "shows as the device has it until it is set: where it $device, checked $checked",
      async ({ reduced, checked }) => {
        installFakeViewport(390, 844).setReducedMotion(reduced);

        await renderSettings();

        expect(checkbox("Less motion").checked).toBe(checked);
      },
    );

    it("turns on as its box is checked", async () => {
      const { user } = await renderSettings();

      await user.click(checkbox("Less motion"));

      expect(settings().lessMotion()).toBe(true);
    });
  });

  it("offers the palettes", async () => {
    await renderSettings();

    expect(screen.getByText("Theme")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Midnight blue/ })).toBeVisible();
  });

  describe("Relaxed", () => {
    it("is off for a new player, and says where the score goes", async () => {
      await renderSettings();

      expect(checkbox("Relaxed")).not.toBeChecked();
      expect(checkbox("Relaxed")).toHaveAccessibleDescription(
        "Clumps never fall on their own. Your score counts toward your relaxed best.",
      );
    });

    it("turns on with no game under way, asking nothing", async () => {
      const { user } = await renderSettings();

      await user.click(checkbox("Relaxed"));

      expect({
        relaxed: settings().settings().relaxed,
        asked: screen.queryByRole("alertdialog"),
      }).toEqual({ relaxed: true, asked: null });
    });

    it("turns on during a game once the player says yes", async () => {
      const { user } = await renderSettings();
      gameUnderWay();

      await user.click(checkbox("Relaxed"));
      const question = await screen.findByRole("alertdialog", {
        name: "Turn on Relaxed?",
      });
      await user.click(
        within(question).getByRole("button", { name: "Turn on" }),
      );

      expect(settings().settings().relaxed).toBe(true);
      expect(checkbox("Relaxed")).toBeChecked();
    });

    it("stays off, its box cleared, where the player cancels", async () => {
      const { user } = await renderSettings();
      gameUnderWay();

      await user.click(checkbox("Relaxed"));
      const question = await screen.findByRole("alertdialog", {
        name: "Turn on Relaxed?",
      });
      await user.click(
        within(question).getByRole("button", { name: "Cancel" }),
      );

      await vi.waitFor(() => {
        expect(checkbox("Relaxed")).not.toBeChecked();
      });
      expect(settings().settings().relaxed).toBe(false);
    });

    it("turns off during a game, asking nothing", async () => {
      const { user } = await renderSettings();
      gameUnderWay();
      await settings().setRelaxed(true, false);
      TestBed.tick();

      await user.click(checkbox("Relaxed"));

      expect({
        relaxed: settings().settings().relaxed,
        asked: screen.queryByRole("alertdialog"),
      }).toEqual({ relaxed: false, asked: null });
    });
  });

  describe("Touch", () => {
    it("offers each way to play by touch, Swipe checked at first", async () => {
      await renderSettings();

      expect(
        within(screen.getByRole("radiogroup", { name: "Touch" }))
          .getAllByRole("radio")
          .map((way) => [
            way.textContent.trim(),
            way.getAttribute("aria-checked"),
          ]),
      ).toEqual([
        [
          expect.stringMatching(
            /^Swipe\s*Drag anywhere on the board to move the clump\.$/,
          ),
          "true",
        ],
        [
          expect.stringMatching(
            /^Tap a column\s*Tap a column to send the clump there\. Tap a column it's in to drop it\.$/,
          ),
          "false",
        ],
        [
          expect.stringMatching(
            /^Buttons\s*Every move has a touch button, so you never need to drag\.$/,
          ),
          "false",
        ],
      ]);
    });

    it("keeps the way chosen, and checks it", async () => {
      const { user } = await renderSettings();

      await user.click(screen.getByRole("radio", { name: /^Buttons/ }));

      expect(settings().settings().touch).toBe("buttons");
      expect(screen.getByRole("radio", { name: /^Buttons/ })).toHaveAttribute(
        "aria-checked",
        "true",
      );
    });
  });

  describe("Flick to drop", () => {
    it("is on for a new player, and says when it counts", async () => {
      await renderSettings();

      expect(checkbox("Flick to drop")).toBeChecked();
      expect(checkbox("Flick to drop")).toHaveAccessibleDescription(
        "Works only with Swipe. Turn it off if you drop clumps by accident.",
      );
    });

    it("turns off as its box is cleared", async () => {
      const { user } = await renderSettings();

      await user.click(checkbox("Flick to drop"));

      expect(settings().settings().flickToDrop).toBe(false);
    });
  });

  describe("a bug report", () => {
    installCompressionStreams();

    /** Has the game take bug reports, and offer its debug menu or not. */
    function takeReports(debugMenu: boolean): Provider[] {
      return [
        provideFuzzDumpBugReports(),
        { provide: DEBUG_MENU, useValue: debugMenu },
      ];
    }

    it("is offered as the game takes reports", async () => {
      await renderSettings(takeReports(false));

      expect(
        screen.getByRole("button", { name: "Report a bug" }),
      ).toBeInTheDocument();
    });

    it("asks for a reported state to load where the game offers its debug menu", async () => {
      await renderSettings(takeReports(true));

      expect(
        screen.getByRole("textbox", { name: "Load game state" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Your settings change to the ones in the report."),
      ).toBeInTheDocument();
    });

    it("asks to close once a reported state is loaded", async () => {
      const { user, closed } = await renderSettings(takeReports(true));
      const state = TestBed.inject(FuzzDumpBugReports).capture().value;

      await user.click(
        screen.getByRole("textbox", { name: "Load game state" }),
      );
      await user.paste(await packState("fd1", state));
      await user.click(screen.getByRole("button", { name: "Load" }));

      await vi.waitFor(() => {
        expect(closed).toHaveBeenCalledOnce();
      }, REPORT_WAIT);
    });
  });
});
