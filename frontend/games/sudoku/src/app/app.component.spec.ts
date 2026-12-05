import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import { StopwatchService } from "@fz/game-ui/stopwatch";
import { installCompressionStreams } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, waitFor, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { playOn } from "../testing/game";
import { solvedBut, squareAt } from "../testing/grid_picture";
import { specProviders } from "../testing/providers";
import { FakeResizeObserver } from "../testing/resize_observer";
import { AppComponent } from "./app.component";
import { SudokuReports } from "./bug_report/sudoku_reports";
import type { GameService } from "./play/game.service";

/**
 * Renders the game over `EASY`, a 6 placed at row 1, column 1, and returns
 * the user and the game.
 */
async function renderPlayed(): Promise<{ user: UserEvent; game: GameService }> {
  const { fixture } = await render(AppComponent);
  const game = playOn();
  game.select(squareAt("r1c1"));
  game.enter(6);
  await fixture.whenStable();
  return { user: userEvent.setup(), game };
}

/**
 * Renders the game as `renderPlayed()` does, with no room for the hint's
 * words, so its sheet opens by itself as a hint is shown.
 */
async function renderCramped(): Promise<{
  user: UserEvent;
  game: GameService;
}> {
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  const rendered = await renderPlayed();
  // The hint's room, all its words, and its short form, in pixels.
  FakeResizeObserver.latest?.report(0, 100, 100);
  return rendered;
}

/** The bug reports' source, as main.ts provides it. */
const REPORT_SOURCE = {
  provide: BUG_REPORT_SOURCE,
  useExisting: SudokuReports,
};

describe("AppComponent", () => {
  installCompressionStreams();

  renderOnceFirst(
    () => render(AppComponent),
    [...specProviders(), REPORT_SOURCE],
  );

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [REPORT_SOURCE] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names the game in the page's heading", async () => {
    await render(AppComponent);

    expect(
      screen.getByRole("heading", { level: 1, name: "Sudoku" }),
    ).toBeInTheDocument();
  });

  it("links home to Fuzzley Games", async () => {
    await render(AppComponent);

    expect(screen.getByRole("link", { name: /Fuzzley Games/ })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("puts the board and the pad in the page's main landmark", async () => {
    await render(AppComponent);

    const main = screen.getByRole("main");
    expect(main).toContainElement(screen.getByRole("grid"));
    expect(main).toContainElement(
      screen.getByRole("group", { name: "Digits" }),
    );
  });

  it("opens How to play from the bar, and hands the board the focus back as it closes", async () => {
    const { user } = await renderPlayed();
    await user.click(screen.getByRole("button", { name: "How to play" }));

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("opens the settings from the bar", async () => {
    const { user } = await renderPlayed();

    await user.click(screen.getByRole("button", { name: "Settings" }));

    expect(
      screen.getByRole("dialog", { name: "Settings" }),
    ).toBeInTheDocument();
  });

  it("shows the result once the puzzle is solved", async () => {
    const { fixture } = await render(AppComponent);
    const game = playOn({ digits: solvedBut("r1c1") });
    game.select(0);

    game.enter(6);
    await fixture.whenStable();

    expect(
      await screen.findByRole("alertdialog", { name: "Solved!" }),
    ).toBeInTheDocument();
  });

  it("gives the board the focus after New game from the card", async () => {
    const { fixture } = await render(AppComponent);
    const game = playOn({ digits: solvedBut("r1c1") });
    game.select(0);
    game.enter(6);
    await fixture.whenStable();
    const card = await screen.findByRole("alertdialog");

    await userEvent.click(
      within(card).getByRole("button", { name: "New game" }),
    );

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("gives the board the focus as the page loads", async () => {
    await render(AppComponent);

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("gives the board the focus after New game from the bar, with no game under way to ask about", async () => {
    await render(AppComponent);
    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });

    await userEvent.click(screen.getByRole("button", { name: "New game" }));

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("gives the board the focus after New game from the bar, once the question closes", async () => {
    const { user } = await renderPlayed();
    await user.click(screen.getByRole("button", { name: "New game" }));
    const question = await screen.findByRole("alertdialog");

    await user.click(
      within(question).getByRole("button", { name: "New game" }),
    );

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("gives the board the focus after a level change, once the settings close", async () => {
    const { user } = await renderPlayed();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(screen.getByRole("radio", { name: /Medium/ }));
    const question = await screen.findByRole("alertdialog");
    await user.click(
      within(question).getByRole("button", { name: "New game" }),
    );

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("stops the clock while How to play covers the board", async () => {
    const { user } = await renderPlayed();

    await user.click(screen.getByRole("button", { name: "How to play" }));

    expect(TestBed.inject(StopwatchService).running()).toBe(false);
  });

  it("stops the clock while the hint's sheet covers the board", async () => {
    const { game } = await renderCramped();

    game.useHint();
    await screen.findByRole("dialog");

    expect(TestBed.inject(StopwatchService).running()).toBe(false);
  });

  it("gives the board the focus once the hint's sheet fills its hint in", async () => {
    const { user, game } = await renderCramped();
    game.useHint();
    const sheet = await screen.findByRole("dialog");

    await user.click(within(sheet).getByRole("button", { name: "Fill in" }));

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("takes back a move on Ctrl+Z, wherever the focus is", async () => {
    const { user, game } = await renderPlayed();

    await user.keyboard("{Control>}z{/Control}");

    expect(game.grid().digits[0]).toBe(0);
  });

  it("leaves Ctrl+Z to a dialog that is open", async () => {
    const { user, game } = await renderPlayed();
    void game.newGame();
    await screen.findByRole("alertdialog");

    await user.keyboard("{Control>}z{/Control}");

    expect(game.grid().digits[0]).toBe(6);
  });

  it("hands the focus to the selected square after a press on the pad", async () => {
    const { user } = await renderPlayed();

    await user.click(screen.getByRole("button", { name: "Erase" }));

    expect(
      await screen.findByRole("gridcell", { name: "Blank", selected: true }),
    ).toHaveFocus();
  });

  it("opens a bug report from the settings", async () => {
    const { user } = await renderPlayed();
    await user.click(screen.getByRole("button", { name: "Settings" }));

    await user.click(screen.getByRole("button", { name: "Report a bug" }));

    expect(
      await screen.findByRole("dialog", { name: "Report a bug" }),
    ).toBeInTheDocument();
  });

  it("leaves the game as it was on closing the bug report, its clock going again", async () => {
    const { user, game } = await renderPlayed();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(screen.getByRole("button", { name: "Report a bug" }));
    const report = await screen.findByRole("dialog", { name: "Report a bug" });

    await user.click(
      within(report).getByRole("button", { name: "Close bug report" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(game.grid().digits[squareAt("r1c1")]).toBe(6);
    expect(game.inProgress()).toBe(true);
    expect(TestBed.inject(StopwatchService).running()).toBe(true);
  });
});
