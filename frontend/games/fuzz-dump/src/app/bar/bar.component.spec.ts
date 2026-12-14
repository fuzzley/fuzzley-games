import { TestBed } from "@angular/core/testing";
import { recordOf } from "@fz/core/records";
import { installFakeViewport, openBarMenu } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { figures, renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { SHAPE_IDS } from "../../rules/clumps/shapes";
import { newGame } from "../../rules/game/game";
import { type ShownGame, shownGame } from "../../rules/game/shown";
import { testProviders } from "../../testing/test_providers";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { BarComponent } from "./bar.component";

/** What a spec gets back from rendering the bar. */
interface RenderedBar {
  readonly user: UserEvent;
  readonly openHelp: ReturnType<typeof vi.fn>;
  readonly openSettings: ReturnType<typeof vi.fn>;
  readonly handBack: ReturnType<typeof vi.fn>;
  readonly detectChanges: () => void;
}

/** Returns a new game as the rules show it, with some of it changed. */
function shownWith(change: Partial<ShownGame> = {}): ShownGame {
  return { ...shownGame(newGame(1)), ...change };
}

/** Renders the bar over a game, and listens to what it asks for. */
async function renderBar(shown: ShownGame = shownWith()): Promise<RenderedBar> {
  const openHelp = vi.fn();
  const openSettings = vi.fn();
  const handBack = vi.fn();
  const { fixture } = await render(BarComponent, {
    inputs: { shown },
    on: { openHelp, openSettings, handBack },
  });
  return {
    user: userEvent.setup(),
    openHelp,
    openSettings,
    handBack,
    detectChanges: () => {
      fixture.detectChanges();
    },
  };
}

/** Returns the game in play, its board drawn. */
function playingGame(): GameService {
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  game.command("go");
  return game;
}

describe("BarComponent", () => {
  renderOnceFirst(renderBar, testProviders());

  describe("on a roomy screen", () => {
    it("names the page with one heading", async () => {
      await renderBar();

      expect(
        screen.getByRole("heading", { level: 1, name: "Fuzz Dump" }),
      ).not.toHaveClass("fz-visually-hidden");
    });

    it("shows the score, the level and the rows, the score with its thousands", async () => {
      await renderBar(shownWith({ score: 12_400, level: 9, rows: 86 }));

      expect(figures()).toEqual([
        ["Score", "12,400"],
        ["Level", "9"],
        ["Rows", "86"],
      ]);
    });

    it("shows Waiting, named for the game's counts", async () => {
      const waiting = { ...recordOf(SHAPE_IDS, () => 0), tee: 2, square: 1 };

      await renderBar(shownWith({ waiting }));

      expect(
        screen.getByRole("img", { name: "Waiting: 1 square, 2 tees" }),
      ).toBeInTheDocument();
    });

    it("dims Pause until the game is under way", async () => {
      await renderBar();

      expect(screen.getByRole("button", { name: "Pause" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });

    it("pauses the game in play", async () => {
      const { user, detectChanges } = await renderBar();
      const game = playingGame();
      detectChanges();

      await user.click(screen.getByRole("button", { name: "Pause" }));

      expect(game.outcome()).toBe("paused");
    });

    it("goes on with the paused game, handing the board the focus", async () => {
      const { user, handBack, detectChanges } = await renderBar();
      const game = playingGame();
      game.pause();
      detectChanges();

      await user.click(screen.getByRole("button", { name: "Resume" }));

      expect({
        outcome: game.outcome(),
        handedBack: handBack.mock.calls,
      }).toEqual({ outcome: "playing", handedBack: [[undefined]] });
    });

    it("keeps How to play, Settings, New game and Sound in the menu", async () => {
      const { user } = await renderBar();

      const items = await openBarMenu(user);

      expect(items).toEqual([
        "How to play",
        "Settings",
        "New game",
        "Turn sound off",
      ]);
    });

    it("asks for How to play from the menu", async () => {
      const { user, openHelp } = await renderBar();
      await openBarMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "How to play" }));

      expect(openHelp).toHaveBeenCalledOnce();
    });

    it("asks for the settings from the menu", async () => {
      const { user, openSettings } = await renderBar();
      await openBarMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Settings" }));

      expect(openSettings).toHaveBeenCalledOnce();
    });

    it("asks before New game throws away the game under way", async () => {
      const { user } = await renderBar();
      playingGame();
      await openBarMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "New game" }));

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Start a new game?",
      });
    });

    it("turns the sound off from the menu, which the settings keep", async () => {
      const { user } = await renderBar();
      await openBarMenu(user);

      await user.click(
        screen.getByRole("menuitem", { name: "Turn sound off" }),
      );

      expect(TestBed.inject(SettingsService).settings().sound).toBe(false);
    });

    it("offers to turn the sound back on from the menu", async () => {
      const { user, detectChanges } = await renderBar();
      TestBed.inject(SettingsService).update({ sound: false });
      detectChanges();

      const items = await openBarMenu(user);

      expect(items.at(-1)).toBe("Turn sound on");
    });
  });

  describe("on a compact screen", () => {
    it("keeps How to play, Settings, New game and Sound in the menu still", async () => {
      installFakeViewport(390, 844);
      const { user } = await renderBar();

      const items = await openBarMenu(user);

      expect(items).toEqual([
        "How to play",
        "Settings",
        "New game",
        "Turn sound off",
      ]);
    });

    it("keeps the name in the heading, but out of sight, for the figures' room", async () => {
      installFakeViewport(390, 844);

      await renderBar();

      expect(
        screen.getByRole("heading", { level: 1, name: "Fuzz Dump" }),
      ).toHaveClass("fz-visually-hidden");
    });

    it("leaves Waiting to the room under the board", async () => {
      installFakeViewport(390, 844);

      await renderBar();

      expect(
        screen.queryByRole("img", { name: /^Waiting: / }),
      ).not.toBeInTheDocument();
    });

    it("leads the menu with the link home where there is no room for it", async () => {
      installFakeViewport(340, 700);
      const { user } = await renderBar();

      const items = await openBarMenu(user);

      expect(items[0]).toBe("Fuzzley Games");
    });
  });
});
