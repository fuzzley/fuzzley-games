import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { ClearHistoryButtonComponent } from "./clear_history_button.component";
import { GAME_HISTORY, type GameHistory } from "./history";

/** A game's history of one best score, kept in memory. */
class BestScore implements GameHistory {
  readonly lost = "You'll lose your best score.";
  best = 12;

  clear(): void {
    this.best = 0;
  }
}

/** What a spec gets back from rendering the button. */
interface RenderedButton {
  readonly user: UserEvent;
  readonly history: BestScore;
}

/** Renders the button over a best score, beside the dialog that asks and the live region that speaks. */
async function renderButton(): Promise<RenderedButton> {
  const history = new BestScore();
  await render(
    `<fz-clear-history-button />
    <fz-confirm-dialog />
    <fz-announcer />`,
    {
      imports: [
        AnnouncerComponent,
        ClearHistoryButtonComponent,
        ConfirmDialogComponent,
      ],
      providers: [{ provide: GAME_HISTORY, useValue: history }],
    },
  );
  return { user: userEvent.setup(), history };
}

/** Presses Clear history and returns the question it asks. */
async function pressClear(user: UserEvent): Promise<HTMLElement> {
  await user.click(screen.getByRole("button", { name: "Clear history" }));
  return screen.findByRole("alertdialog", { name: "Clear your history?" });
}

describe("ClearHistoryButtonComponent", () => {
  it("asks first, saying what is lost and that it can't be undone", async () => {
    const { user } = await renderButton();

    const question = await pressClear(user);

    expect(question).toHaveAccessibleDescription(
      "You'll lose your best score. You can't undo this.",
    );
  });

  it("asks as a danger", async () => {
    const { user } = await renderButton();

    const question = await pressClear(user);

    expect(
      within(question).getByRole("button", { name: "Clear history" }),
    ).toHaveClass("fz-button-danger");
  });

  it("keeps the history while it asks", async () => {
    const { user, history } = await renderButton();

    await pressClear(user);

    expect(history.best).toBe(12);
  });

  it("clears the history on Clear history", async () => {
    const { user, history } = await renderButton();
    const question = await pressClear(user);

    await user.click(
      within(question).getByRole("button", { name: "Clear history" }),
    );

    expect(history.best).toBe(0);
  });

  it("says the history is cleared", async () => {
    const { user } = await renderButton();
    const question = await pressClear(user);

    await user.click(
      within(question).getByRole("button", { name: "Clear history" }),
    );

    expect(await screen.findByText("History cleared")).toBeInTheDocument();
  });

  it("keeps the history on Cancel", async () => {
    const { user, history } = await renderButton();
    const question = await pressClear(user);

    await user.click(within(question).getByRole("button", { name: "Cancel" }));

    expect(history.best).toBe(12);
  });
});
