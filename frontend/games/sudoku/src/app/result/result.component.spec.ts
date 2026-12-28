import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { DialogComponent } from "@fz/ui/dialog";
import { figure } from "@fz/ui/testing";
import { type GameOptions, playOn } from "../../testing/game";
import { EASY, gridFrom, solvedBut } from "../../testing/grid_picture";
import { WAVE_MS } from "../board/board_view";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { ResultComponent } from "./result.component";

/**
 * Renders the card, then solves `EASY` 1:35 in by its last square, waits
 * for the card to open, and returns the user.
 */
async function renderSolved(
  options: GameOptions = {},
): Promise<{ user: UserEvent }> {
  await render(ResultComponent);
  const game = playOn({ digits: solvedBut("r1c1"), seconds: 95, ...options });
  game.select(0);
  game.enter(6);
  await screen.findByRole("alertdialog");
  return { user: userEvent.setup() };
}

describe("ResultComponent", () => {
  it("opens over a solved puzzle", async () => {
    await renderSolved();

    expect(
      screen.getByRole("alertdialog", { name: "Solved!" }),
    ).toHaveAccessibleDescription("Easy");
    expect(screen.queryByTitle("Solved!")).toBeNull();
  });

  it("shows the time, the best time and the puzzles solved", async () => {
    await renderSolved();

    expect(figure("Time")).toBe("1:35");
    expect(figure("Best")).toBe("1:35");
    expect(figure("Solved")).toBe("1 of 1");
  });

  it("says when the time is a new best", async () => {
    await renderSolved();

    expect(screen.getByText("New best time")).toBeInTheDocument();
  });

  it("shows the hints used in place of the best time, and why", async () => {
    await renderSolved({ hints: 2 });

    expect(figure("Hints")).toBe("2");
    expect(
      screen.getByText("Solved with 2 hints, so no best time."),
    ).toBeInTheDocument();
    expect(screen.queryByText("New best time")).not.toBeInTheDocument();
  });

  it("opens with focus on the heading", async () => {
    await renderSolved();

    expect(screen.getByRole("heading", { name: "Solved!" })).toHaveFocus();
  });

  it("ignores Space while the heading has focus", async () => {
    const { user } = await renderSolved();

    await user.keyboard(" ");

    expect(TestBed.inject(GameService).grid().outcome).toBe("solved");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("deals a new puzzle on Enter from the heading", async () => {
    const { user } = await renderSolved();

    await user.keyboard("{Enter}");

    expect(TestBed.inject(GameService).grid().outcome).toBe("playing");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("says a puzzle played again after it was solved isn't counted", async () => {
    await render(ResultComponent);
    const game = TestBed.inject(GameService);
    game.resume(gridFrom(EASY, { digits: solvedBut("r1c1") }), 0, true);
    game.select(0);

    game.enter(6);

    expect(
      await screen.findByText(
        "You solved this one before, so it doesn't count again.",
      ),
    ).toBeInTheDocument();
  });

  it("offers a new game at each other level", async () => {
    await renderSolved();

    const levels = screen.getByRole("group", { name: "Or another level" });

    expect(
      within(levels)
        .getAllByRole("button")
        .map((button) => button.textContent.trim()),
    ).toEqual(["Medium", "Hard", "Expert"]);
  });

  it("deals at another level from the card, and keeps it", async () => {
    const { user } = await renderSolved();

    await user.click(screen.getByRole("button", { name: "Hard" }));

    expect(TestBed.inject(GameService).level()).toBe("hard");
    expect(TestBed.inject(SettingsService).settings().level).toBe("hard");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("deals a new puzzle from New game, and closes", async () => {
    const { user } = await renderSolved();

    await user.click(screen.getByRole("button", { name: "New game" }));

    expect(TestBed.inject(GameService).grid().outcome).toBe("playing");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("closes, leaving the solved board to look at", async () => {
    const { user } = await renderSolved();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(TestBed.inject(GameService).grid().outcome).toBe("solved");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("stays shut while the game is under way", async () => {
    const { fixture } = await render(ResultComponent);

    playOn();
    await fixture.whenStable();

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  describe("where motion is welcome", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    /**
     * Renders the card beside another dialog, which is open as `dialogOpen`
     * says, stops the clock, and solves `EASY` by its last square.
     */
    async function solveWithMotion(dialogOpen = signal(false)): Promise<void> {
      installFakeViewport(1280);
      await render(`<app-result /><fz-dialog [open]="dialogOpen()" />`, {
        imports: [ResultComponent, DialogComponent],
        componentProperties: { dialogOpen },
      });
      vi.useFakeTimers();
      const game = playOn({ digits: solvedBut("r1c1") });
      game.select(0);
      game.enter(6);
      TestBed.tick();
    }

    /** Lets time go by, and the page show what it brought. */
    function passTime(ms: number): void {
      vi.advanceTimersByTime(ms);
      TestBed.tick();
    }

    it("stays shut while the board's wave runs", async () => {
      await solveWithMotion();

      passTime(WAVE_MS - 1);

      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });

    it("opens once the wave has run", async () => {
      await solveWithMotion();

      passTime(WAVE_MS);

      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    });

    it("stays shut over a game dealt while the wave runs", async () => {
      await solveWithMotion();
      await TestBed.inject(GameService).newGame();
      TestBed.tick();

      passTime(WAVE_MS);

      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });

    it("stands still in its wait while a dialog is open, and waits out the rest once it closes", async () => {
      const dialogOpen = signal(false);
      await solveWithMotion(dialogOpen);
      passTime(WAVE_MS - 100);
      dialogOpen.set(true);
      TestBed.tick();
      passTime(2 * WAVE_MS);
      const behindDialog = screen.queryByRole("alertdialog");
      dialogOpen.set(false);
      TestBed.tick();
      passTime(99);
      const before = screen.queryByRole("alertdialog");

      passTime(1);

      expect([behindDialog, before]).toEqual([null, null]);
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    });
  });
});
