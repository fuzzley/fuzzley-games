import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU, MENU_FAILED_WORDS } from "@fz/game-ui/debug_menu";
import {
  REPORT_WAIT,
  installCompressionStreams,
  installFakeViewport,
} from "@fz/game-ui/testing";
import { collectErrors } from "@fz/phaser/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { type HeldLoad, OFFLINE, heldLoad, loadsSettled } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { provideHouseOfLoomBugReports } from "../bug_report/house_of_loom_bug_reports";
import { REPORT_TAG, reportedGameOf } from "../bug_report/reported_game";
import { DebugMenuComponent } from "../debug/debug_menu.component";
import { LOAD_DEBUG_MENU } from "../debug/load_debug_menu";
import { GameService } from "../play/game.service";
import { provideHouseOfLoomHistory } from "../play/history";
import { SettingsService } from "../play/settings.service";
import { SettingsComponent } from "./settings.component";

/** Says whether the drawer offers the debug menu, as a build for players doesn't, and how its chunk loads. */
interface DebugOptions {
  readonly debugMenu?: boolean;
  /** The menu's load, held until the spec lets it arrive or fail, or the chunk itself where not given. */
  readonly menu?: HeldLoad;
}

/** Describes the drawer rendered, and what a spec does with it. */
interface RenderedSettings {
  /** How often it asked to close. */
  readonly closed: ReturnType<typeof vi.fn>;
  /** The game the drawer's Clear history starts again. */
  readonly game: GameService;
  /** Opens or shuts it. */
  readonly setOpen: (open: boolean) => void;
  /** Lets the page settle, the menu's load among what it waits for. */
  readonly settle: () => Promise<void>;
}

/**
 * Renders the settings drawer, open, beside the question asked before
 * something is lost, with the bug reports and the history main.ts provides. The drawer
 * offers no debug menu, as a build for players doesn't, unless asked to.
 * A menu offered is waited for, but one whose load is held.
 */
async function renderSettings({
  debugMenu = false,
  menu,
}: DebugOptions = {}): Promise<RenderedSettings> {
  const closed = vi.fn();
  const open = signal(true);
  const { fixture } = await render(
    `<app-settings [open]="open()" (closed)="closed()" /><fz-confirm-dialog />`,
    {
      imports: [SettingsComponent, ConfirmDialogComponent],
      componentProperties: { closed, open },
      providers: [
        provideHouseOfLoomBugReports(),
        provideHouseOfLoomHistory(),
        { provide: DEBUG_MENU, useValue: debugMenu },
        ...(menu ? [{ provide: LOAD_DEBUG_MENU, useValue: menu.load }] : []),
      ],
    },
  );
  // A held load would keep the page from settling.
  if (menu) {
    fixture.detectChanges();
  } else {
    await loadsSettled(fixture);
  }
  return {
    closed,
    game: TestBed.inject(GameService),
    setOpen: (shown) => {
      open.set(shown);
      fixture.detectChanges();
    },
    settle: () => loadsSettled(fixture),
  };
}

/** Returns the settings in use. */
function settings(): SettingsService {
  return TestBed.inject(SettingsService);
}

/** Returns Clear history's question, once asked. */
async function clearQuestion(): Promise<HTMLElement> {
  await userEvent.click(screen.getByRole("button", { name: "Clear history" }));
  return screen.findByRole("alertdialog", { name: "Clear your history?" });
}

describe("SettingsComponent", () => {
  beforeEach(() => {
    // A system that allows motion, which jsdom alone doesn't say.
    installFakeViewport(390, 844);
  });

  it("says what Less motion stops", async () => {
    await renderSettings();

    expect(
      screen.getByRole("checkbox", { name: "Less motion" }),
    ).toHaveAccessibleDescription(
      "Things appear without flying, and the fuzzball keeps still. If your device is set to reduce motion, this starts on.",
    );
  });

  it.each([
    ["allows motion", false, false],
    ["asks for less", true, true],
  ])(
    "shows Less motion as the system has it until it is set: where it %s, checked %s",
    async (_, reduced, checked) => {
      installFakeViewport(390, 844).setReducedMotion(reduced);

      await renderSettings();

      expect(
        screen.getByRole("checkbox", { name: "Less motion" }),
      ).toHaveProperty("checked", checked);
    },
  );

  it("turns Less motion on as its box is checked", async () => {
    await renderSettings();

    await userEvent.click(
      screen.getByRole("checkbox", { name: "Less motion" }),
    );

    expect(settings().lessMotion()).toBe(true);
  });

  it("turns the sound off as its box is cleared", async () => {
    await renderSettings();

    await userEvent.click(
      screen.getByRole("checkbox", { name: "Play sounds" }),
    );

    expect(settings().sound()).toBe(false);
  });

  it("offers the palettes", async () => {
    await renderSettings();

    expect(screen.getByRole("radiogroup", { name: /theme/i })).toBeVisible();
  });

  it("offers Report a bug, which the drawer brings", async () => {
    await renderSettings();

    expect(
      screen.getByRole("button", { name: "Report a bug" }),
    ).toBeInTheDocument();
  });

  it("asks to close from its close button", async () => {
    const { closed } = await renderSettings();

    await userEvent.click(
      screen.getByRole("button", { name: "Close settings" }),
    );

    expect(closed).toHaveBeenCalledOnce();
  });

  describe("Clear history", () => {
    it("asks first, saying what is lost and that it can't be undone", async () => {
      await renderSettings();

      expect(await clearQuestion()).toHaveAccessibleDescription(
        "You'll start a new game and lose your looks, house and stars. You can't undo this.",
      );
    });

    it("starts again with nothing kept once the player says so", async () => {
      const { game } = await renderSettings();
      game.takeUp({
        ...game.game(),
        look: lookOf({ hat: "crown" }),
        progress: { stars: { "request:1": 3 }, woven: undefined },
        album: [lookOf({ hat: "beanie" })],
      });

      await userEvent.click(
        within(await clearQuestion()).getByRole("button", {
          name: "Clear history",
        }),
      );

      expect(game.game()).toEqual(gameBegun(NEW_HOUSE));
    });

    it("keeps the game at Cancel", async () => {
      const { game } = await renderSettings();
      const crowned = { ...game.game(), look: lookOf({ hat: "crown" }) };
      game.takeUp(crowned);

      await userEvent.click(
        within(await clearQuestion()).getByRole("button", {
          name: "Cancel",
        }),
      );

      expect(game.game()).toEqual(crowned);
    });
  });

  describe("the debug menu", () => {
    installCompressionStreams();

    it("is offered in the drawer where DEBUG_MENU says so", async () => {
      await renderSettings({ debugMenu: true });

      expect(
        within(screen.getByRole("dialog", { name: "Settings" })).getByRole(
          "region",
          { name: "Debug" },
        ),
      ).toBeInTheDocument();
    });

    it("asks to close once the menu has put a reported game in play", async () => {
      const { closed } = await renderSettings({ debugMenu: true });

      await userEvent.click(
        screen.getByRole("textbox", { name: "Load game state" }),
      );
      await userEvent.paste(
        await packState(REPORT_TAG, reportedGameOf(gameBegun(NEW_HOUSE))),
      );
      await userEvent.click(screen.getByRole("button", { name: "Load" }));

      await vi.waitFor(() => {
        expect(closed).toHaveBeenCalledOnce();
      }, REPORT_WAIT);
    });

    it("isn't offered in a build for players, nor a reported state to load", async () => {
      await renderSettings();

      expect([
        screen.queryByRole("region", { name: "Debug" }),
        screen.queryByRole("textbox", { name: "Load game state" }),
      ]).toEqual([null, null]);
    });

    describe("on a slow connection", () => {
      it("says the menu is loading while its chunk is on its way", async () => {
        await renderSettings({
          debugMenu: true,
          menu: heldLoad(DebugMenuComponent),
        });

        expect(
          within(screen.getByRole("dialog", { name: "Settings" })).getByText(
            "Loading the debug menu…",
          ),
        ).toBeVisible();
      });

      it("shows the menu in its place once it has loaded", async () => {
        const menu = heldLoad(DebugMenuComponent);
        const { settle } = await renderSettings({ debugMenu: true, menu });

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

      it("says in the drawer's own live region, as the drawer hides the page's, that it couldn't be loaded, as the app's error handler is told why", async () => {
        const errors = collectErrors();
        const menu = heldLoad(DebugMenuComponent);
        const { settle } = await renderSettings({ debugMenu: true, menu });

        menu.fail();
        await settle();

        expect({
          said: await within(
            screen.getByRole("dialog", { name: "Settings" }),
          ).findByText(MENU_FAILED_WORDS),
          loading: screen.queryByText("Loading the debug menu…"),
          menu: screen.queryByRole("region", { name: "Debug" }),
          errors,
        }).toEqual({
          said: expect.toHaveAttribute("aria-live", "polite") as unknown,
          loading: null,
          menu: null,
          errors: [OFFLINE],
        });
      });

      it("says nothing of a load that failed while the drawer was shut, as the player asked for nothing", async () => {
        collectErrors();
        const menu = heldLoad(DebugMenuComponent);
        const { setOpen, settle } = await renderSettings({
          debugMenu: true,
          menu,
        });
        setOpen(false);

        menu.fail();
        await settle();

        expect(TestBed.inject(AnnouncerService).message()).toBe("");
      });

      it("says nothing is loading as the drawer opens again once the menu is in it", async () => {
        const menu = heldLoad(DebugMenuComponent);
        const { setOpen, settle } = await renderSettings({
          debugMenu: true,
          menu,
        });
        menu.arrive();
        await settle();
        setOpen(false);

        setOpen(true);

        expect(
          screen.queryByText("Loading the debug menu…"),
        ).not.toBeInTheDocument();
      });

      it("loads it again as the drawer opens again after a load failed", async () => {
        collectErrors();
        const menu = heldLoad(DebugMenuComponent);
        const { setOpen, settle } = await renderSettings({
          debugMenu: true,
          menu,
        });
        menu.fail();
        await settle();

        setOpen(false);
        setOpen(true);
        menu.arrive();
        await settle();

        expect(
          screen.getByRole("region", { name: "Debug" }),
        ).toBeInTheDocument();
      });
    });
  });
});
