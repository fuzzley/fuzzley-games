import { TestBed } from "@angular/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { provideHouseOfLoomBugReports } from "../bug_report/house_of_loom_bug_reports";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { SettingsComponent } from "./settings.component";

/** Describes the drawer rendered, and what a spec does with it. */
interface RenderedSettings {
  /** How often it asked to close. */
  readonly closed: ReturnType<typeof vi.fn>;
  /** The game the drawer's New game starts again. */
  readonly game: GameService;
}

/** Renders the settings drawer, open, beside the question asked before something is lost, with the bug reports main.ts provides. */
async function renderSettings(): Promise<RenderedSettings> {
  const closed = vi.fn();
  await render(
    `<app-settings [open]="true" (closed)="closed()" /><fz-confirm-dialog />`,
    {
      imports: [SettingsComponent, ConfirmDialogComponent],
      componentProperties: { closed },
      providers: [provideHouseOfLoomBugReports()],
    },
  );
  return { closed, game: TestBed.inject(GameService) };
}

/** Returns the settings in use. */
function settings(): SettingsService {
  return TestBed.inject(SettingsService);
}

/** Returns New game's question, once asked. */
async function newGameQuestion(): Promise<HTMLElement> {
  await userEvent.click(screen.getByRole("button", { name: "New game" }));
  return screen.findByRole("alertdialog", { name: "Start a new game?" });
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

  describe("New game", () => {
    it("asks first, saying what is lost", async () => {
      await renderSettings();

      expect(await newGameQuestion()).toHaveAccessibleDescription(
        "You'll lose the look you've made.",
      );
    });

    it("starts again with nothing kept once the player says so, and closes the drawer", async () => {
      const { game, closed } = await renderSettings();
      game.takeUp({
        ...game.game(),
        look: lookOf({ hat: "crown" }),
        progress: { stars: { "request:1": 3 }, woven: undefined },
      });

      await userEvent.click(
        within(await newGameQuestion()).getByRole("button", {
          name: "New game",
        }),
      );

      expect([game.game(), closed.mock.calls.length]).toEqual([
        gameBegun(NEW_HOUSE),
        1,
      ]);
    });

    it("keeps the game, and the drawer open, at Cancel", async () => {
      const { game, closed } = await renderSettings();
      const crowned = { ...game.game(), look: lookOf({ hat: "crown" }) };
      game.takeUp(crowned);

      await userEvent.click(
        within(await newGameQuestion()).getByRole("button", {
          name: "Cancel",
        }),
      );

      expect([game.game(), closed.mock.calls.length]).toEqual([crowned, 0]);
    });
  });
});
