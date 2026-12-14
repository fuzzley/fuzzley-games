import type { Provider } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU, MENU_FAILED_WORDS } from "@fz/game-ui/debug_menu";
import {
  REPORT_WAIT,
  installCompressionStreams,
  installFakeViewport,
} from "@fz/game-ui/testing";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { collectErrors } from "@fz/phaser/testing";
import {
  type HeldLoad,
  OFFLINE,
  heldLoad,
  loadsSettled,
  renderOnceFirst,
} from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { testProviders } from "../../testing/test_providers";
import {
  FuzzDumpBugReports,
  provideFuzzDumpBugReports,
} from "../bug_report/fuzz_dump_bug_reports";
import { DebugMenuComponent } from "../debug/debug_menu.component";
import { LOAD_DEBUG_MENU } from "../debug/load_debug_menu";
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
  /** Lets the page settle, the debug menu's load among what it waits for. */
  readonly settle: () => Promise<void>;
}

/**
 * Renders the settings, open, beside the dialog that asks the confirm
 * service's questions. The drawer offers no debug menu, as a build for
 * players doesn't, unless the providers given offer it, and a menu offered
 * loads at once, already imported, unless they hold its load.
 */
async function renderSettings(
  providers: Provider[] = [],
): Promise<RenderedSettings> {
  const closed = vi.fn();
  const { fixture } = await render(
    `<app-settings [open]="true" (closed)="closed()" /><fz-confirm-dialog />`,
    {
      imports: [ConfirmDialogComponent, SettingsComponent],
      componentProperties: { closed },
      providers: [
        { provide: DEBUG_MENU, useValue: false },
        {
          provide: LOAD_DEBUG_MENU,
          useValue: () => Promise.resolve(DebugMenuComponent),
        },
        ...providers,
      ],
    },
  );
  return {
    user: userEvent.setup(),
    closed,
    settle: () => loadsSettled(fixture),
  };
}

/** Offers the debug menu, its load held until the spec lets it arrive or fail where given. */
function offerDebugMenu(menu?: HeldLoad): Provider[] {
  return [
    { provide: DEBUG_MENU, useValue: true },
    ...(menu === undefined
      ? []
      : [{ provide: LOAD_DEBUG_MENU, useValue: menu.load }]),
  ];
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
            /^Tap a column\s*Tap a column to send the clump there\. Tap a column the clump is in to drop it\.$/,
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

  it("offers to report a bug, as the game takes reports", async () => {
    await renderSettings([provideFuzzDumpBugReports()]);

    expect(
      screen.getByRole("button", { name: "Report a bug" }),
    ).toBeInTheDocument();
  });

  describe("the debug menu", () => {
    installCompressionStreams();

    it("is offered in the drawer where DEBUG_MENU says so", async () => {
      const { settle } = await renderSettings(offerDebugMenu());

      await settle();

      expect(
        within(screen.getByRole("dialog")).getByRole("region", {
          name: "Debug",
        }),
      ).toBeInTheDocument();
    });

    it("isn't offered in a build for players, nor a reported state to load", async () => {
      const { settle } = await renderSettings([provideFuzzDumpBugReports()]);

      await settle();

      expect([
        screen.queryByRole("region", { name: "Debug" }),
        screen.queryByRole("textbox", { name: "Load game state" }),
      ]).toEqual([null, null]);
    });

    it("asks to close once the menu has loaded a reported state", async () => {
      const { user, closed, settle } = await renderSettings([
        provideFuzzDumpBugReports(),
        ...offerDebugMenu(),
      ]);
      await settle();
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

    it("says it is loading while its chunk is on its way", async () => {
      await renderSettings(offerDebugMenu(heldLoad(DebugMenuComponent)));

      expect(
        within(screen.getByRole("dialog")).getByText("Loading the debug menu…"),
      ).toBeVisible();
    });

    it("shows the menu in its place once it has loaded", async () => {
      const menu = heldLoad(DebugMenuComponent);
      const { settle } = await renderSettings(offerDebugMenu(menu));

      menu.arrive();
      await settle();

      expect({
        loading: screen.queryByText("Loading the debug menu…"),
        menu: screen.getByRole("region", { name: "Debug" }),
      }).toEqual({
        loading: null,
        menu: expect.toBeInTheDocument() as unknown,
      });
    });

    it("says in the drawer that it couldn't be loaded, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const menu = heldLoad(DebugMenuComponent);
      const { settle } = await renderSettings(offerDebugMenu(menu));

      menu.fail();
      await settle();

      expect({
        said: await within(screen.getByRole("dialog")).findByText(
          MENU_FAILED_WORDS,
        ),
        loading: screen.queryByText("Loading the debug menu…"),
        errors,
      }).toEqual({
        said: expect.toBeInTheDocument() as unknown,
        loading: null,
        errors: [OFFLINE],
      });
    });
  });
});
