import { shellSpecProviders } from "@fz/game-ui/testing";
import { figures, renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { ResultComponent } from "./result.component";

/** Renders the card over a game that ended on wave 12, and notes each new game it asks for. */
async function renderResult(newBest = false): Promise<{
  user: UserEvent;
  tryAgain: ReturnType<typeof vi.fn>;
}> {
  const tryAgain = vi.fn();
  await render(ResultComponent, {
    inputs: { open: true, end: { wave: 12, score: 16_200, newBest } },
    on: { tryAgain },
  });
  await screen.findByRole("alertdialog");
  return { user: userEvent.setup(), tryAgain };
}

describe("ResultComponent", () => {
  renderOnceFirst(renderResult, shellSpecProviders());

  it.each([
    ["Game over", "no best", false],
    ["New best!", "a new best", true],
  ])("is named %s where the game set %s", async (name, _what, newBest) => {
    await renderResult(newBest);

    expect(screen.getByRole("alertdialog")).toHaveAccessibleName(name);
  });

  it("shows the wave the flock landed on, and the score", async () => {
    await renderResult();

    expect(
      screen.getByText("The flock reached your rug on wave 12."),
    ).toBeInTheDocument();
    expect(figures()).toEqual([["Score", "16,200"]]);
  });

  it("says both to a screen reader as it opens", async () => {
    await renderResult();

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
      "The flock reached your rug on wave 12. Score 16,200.",
    );
  });

  it("asks for another game at Try again", async () => {
    const { user, tryAgain } = await renderResult();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(tryAgain).toHaveBeenCalledOnce();
  });

  it("asks for another game at Enter", async () => {
    const { user, tryAgain } = await renderResult();

    await user.keyboard("{Enter}");

    expect(tryAgain).toHaveBeenCalledOnce();
  });

  it("stays over the board at Esc, since the game is over", async () => {
    const { user, tryAgain } = await renderResult();

    await user.keyboard("{Escape}");

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(tryAgain).not.toHaveBeenCalled();
  });
});
