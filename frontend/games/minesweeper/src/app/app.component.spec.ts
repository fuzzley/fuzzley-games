import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import { StopwatchService } from "@fz/game-ui/stopwatch";
import { installCompressionStreams } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, waitFor, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { pictureOf } from "../testing/field_picture";
import { pauseAtEnd, playOn } from "../testing/game";
import { specProviders } from "../testing/providers";
import { AppComponent } from "./app.component";
import { MinesweeperReports } from "./bug_report/minesweeper_reports";
import { GameService } from "./play/game.service";

/** Renders the game over a field drawn as a picture. */
async function renderApp(picture: readonly string[]): Promise<UserEvent> {
  const { fixture } = await render(AppComponent);
  playOn(picture);
  await fixture.whenStable();
  return userEvent.setup();
}

/** Returns the square shown at an index. */
function square(index: number): HTMLElement {
  const found = screen.getAllByRole("gridcell")[index];
  if (!found) throw new Error(`No square ${index}`);
  return found;
}

/** Returns the region that says what each move did. */
function announcer(): HTMLElement {
  const region = document.querySelector<HTMLElement>("[aria-live='polite']");
  if (!region) throw new Error("No live region");
  return region;
}

/** The bug reports' source, as main.ts provides it. */
const REPORT_SOURCE = {
  provide: BUG_REPORT_SOURCE,
  useExisting: MinesweeperReports,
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

  it("names the page with one heading", async () => {
    await render(AppComponent);

    expect(
      screen.getByRole("heading", { level: 1, name: "Minesweeper" }),
    ).toBeInTheDocument();
  });

  it("links home to Fuzzley Games", async () => {
    await render(AppComponent);

    expect(screen.getByRole("link", { name: /Fuzzley Games/ })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("puts the board in the page's main landmark", async () => {
    await render(AppComponent);

    expect(screen.getByRole("main")).toContainElement(screen.getByRole("grid"));
  });

  it("says what a move did", async () => {
    const user = await renderApp(["*..", "...", "..*"]);

    await user.click(square(0));

    expect(announcer()).toHaveTextContent("Boom. 2 lives left.");
  });

  it("opens How to play from the bar, and hands the board the focus back as it closes", async () => {
    const user = await renderApp(["*..", "...", "..*"]);
    await user.click(screen.getByRole("button", { name: "How to play" }));

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("opens the settings from the bar", async () => {
    const user = await renderApp(["*..", "...", "..*"]);

    await user.click(screen.getByRole("button", { name: "Settings" }));

    expect(
      screen.getByRole("dialog", { name: "Settings" }),
    ).toBeInTheDocument();
  });

  it("asks before New game loses the game under way", async () => {
    const user = await renderApp(["*..", "...", "..*"]);

    await user.click(screen.getByRole("button", { name: "New game" }));

    expect(
      await screen.findByRole("alertdialog", { name: "Start a new game?" }),
    ).toBeInTheDocument();
  });

  it("shows how the game ended", async () => {
    pauseAtEnd(0);
    const user = await renderApp(["*1_", "121", ".1*"]);

    await user.click(square(6));

    expect(
      await screen.findByRole("alertdialog", { name: "Field cleared!" }),
    ).toBeInTheDocument();
  });

  it("leaves the board to look at for a moment before the card", async () => {
    pauseAtEnd(60_000);
    const user = await renderApp(["*1_", "121", ".1*"]);

    await user.click(square(6));

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("opens the card at once on a click on the board in the pause", async () => {
    pauseAtEnd(60_000);
    const user = await renderApp(["*1_", "121", ".1*"]);
    await user.click(square(6));

    await user.click(square(0));

    expect(
      await screen.findByRole("alertdialog", { name: "Field cleared!" }),
    ).toBeInTheDocument();
  });

  it("gives the board the focus after New game from the card", async () => {
    pauseAtEnd(0);
    const user = await renderApp(["*1_", "121", ".1*"]);
    await user.click(square(6));
    const card = await screen.findByRole("alertdialog");

    await user.click(within(card).getByRole("button", { name: "New game" }));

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
    const user = userEvent.setup();
    await render(AppComponent);
    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });

    await user.click(screen.getByRole("button", { name: "New game" }));

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("gives the board the focus after New game from the bar, once the question closes", async () => {
    const user = await renderApp(["*..", "...", "..*"]);
    await user.click(screen.getByRole("button", { name: "New game" }));
    const question = await screen.findByRole("alertdialog");

    await user.click(
      within(question).getByRole("button", { name: "New game" }),
    );

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute("role", "gridcell");
    });
  });

  it("gives the board the focus after a difficulty change, once the settings close", async () => {
    const user = await renderApp(["*..", "...", "..*"]);
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(screen.getByRole("radio", { name: /Hard/ }));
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
    const user = await renderApp(["*1_", ".21", "..*"]);

    await user.click(screen.getByRole("button", { name: "How to play" }));

    expect(TestBed.inject(StopwatchService).running()).toBe(false);
  });

  it("starts the clock again once How to play closes", async () => {
    const user = await renderApp(["*1_", ".21", "..*"]);
    await user.click(screen.getByRole("button", { name: "How to play" }));

    await user.keyboard("{Escape}");

    expect(TestBed.inject(StopwatchService).running()).toBe(true);
  });

  it("stops the clock while a question dialog covers the board", async () => {
    const user = await renderApp(["*1_", ".21", "..*"]);

    await user.click(screen.getByRole("button", { name: "New game" }));
    await screen.findByRole("alertdialog");

    expect(TestBed.inject(StopwatchService).running()).toBe(false);
  });

  it("starts the clock again once a question dialog is cancelled", async () => {
    const user = await renderApp(["*1_", ".21", "..*"]);
    await user.click(screen.getByRole("button", { name: "New game" }));
    const question = await screen.findByRole("alertdialog");

    await user.click(within(question).getByRole("button", { name: "Cancel" }));

    expect(TestBed.inject(StopwatchService).running()).toBe(true);
  });

  it("keeps the clock stopped after a dialog closes before the first move", async () => {
    const user = userEvent.setup();
    await render(AppComponent);
    await user.click(screen.getByRole("button", { name: "How to play" }));

    await user.keyboard("{Escape}");

    expect(TestBed.inject(StopwatchService).running()).toBe(false);
  });

  it("keeps the clock stopped when a game in progress is loaded while a dialog is open", async () => {
    const user = await renderApp(["*1_", ".21", "..*"]);
    await user.click(screen.getByRole("button", { name: "Settings" }));

    playOn(["*1_", ".21", "..*"], { seconds: 5, difficulty: "easy" });
    TestBed.tick();

    expect(TestBed.inject(StopwatchService).running()).toBe(false);
  });

  it("opens a bug report from the settings", async () => {
    const user = await renderApp(["*..", "...", "..*"]);
    await user.click(screen.getByRole("button", { name: "Settings" }));

    await user.click(screen.getByRole("button", { name: "Report a bug" }));

    expect(
      await screen.findByRole("dialog", { name: "Report a bug" }),
    ).toBeInTheDocument();
  });

  it("stops the clock while the bug report covers the board", async () => {
    const user = await renderApp(["*1_", ".21", "..*"]);
    await user.click(screen.getByRole("button", { name: "Settings" }));

    await user.click(screen.getByRole("button", { name: "Report a bug" }));
    await screen.findByRole("dialog", { name: "Report a bug" });

    expect(TestBed.inject(StopwatchService).running()).toBe(false);
  });

  it("leaves the game as it was on closing the bug report, its clock going again", async () => {
    const user = await renderApp(["*1_", ".21", "..*"]);
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(screen.getByRole("button", { name: "Report a bug" }));
    const report = await screen.findByRole("dialog", { name: "Report a bug" });

    await user.click(
      within(report).getByRole("button", { name: "Close bug report" }),
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    const game = TestBed.inject(GameService);
    expect(pictureOf(game.field())).toEqual(["*1_", ".21", "..*"]);
    expect(game.inProgress()).toBe(true);
    expect(TestBed.inject(StopwatchService).running()).toBe(true);
  });
});
