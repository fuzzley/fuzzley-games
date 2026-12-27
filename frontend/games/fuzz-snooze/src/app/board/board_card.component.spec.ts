import { shellSpecProviders } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { type BoardCard, BoardCardComponent } from "./board_card.component";

/** What a spec gets back from rendering a card. */
interface RenderedCard {
  readonly user: UserEvent;
  /** What the card asked for, each output by its name, in order. */
  readonly emitted: string[];
}

/** Renders a card, and notes what it asks for. */
async function renderCard(card: BoardCard): Promise<RenderedCard> {
  const emitted: string[] = [];
  const note = (name: string) => () => {
    emitted.push(name);
  };
  await render(BoardCardComponent, {
    inputs: { card },
    on: {
      playGame: note("playGame"),
      resumeGame: note("resumeGame"),
      newGame: note("newGame"),
    },
  });
  return { user: userEvent.setup(), emitted };
}

describe("BoardCardComponent", () => {
  renderOnceFirst(() => renderCard("start"), shellSpecProviders());

  it("says what the game asks of you before it starts", async () => {
    await renderCard("start");

    expect(
      screen.getByText("Wake the sleepyheads before they land on your rug."),
    ).toBeVisible();
  });

  it("asks to play at Play", async () => {
    const { user, emitted } = await renderCard("start");

    await user.click(screen.getByRole("button", { name: "Play" }));

    expect(emitted).toEqual(["playGame"]);
  });

  it("says the game is paused", async () => {
    await renderCard("paused");

    expect(screen.getByText("Paused")).toBeVisible();
  });

  it("asks to go on at Resume", async () => {
    const { user, emitted } = await renderCard("paused");

    await user.click(screen.getByRole("button", { name: "Resume" }));

    expect(emitted).toEqual(["resumeGame"]);
  });

  it("asks for a new game at New game", async () => {
    const { user, emitted } = await renderCard("paused");

    await user.click(screen.getByRole("button", { name: "New game" }));

    expect(emitted).toEqual(["newGame"]);
  });

  it.each([
    ["start", "Play"],
    ["paused", "Resume"],
    ["paused", "New game"],
  ] as const)(
    "keeps the keys of the %s card's %s from the board around it",
    async (card, name) => {
      const { user } = await renderCard(card);
      const heard = vi.fn();
      document.addEventListener("keydown", heard);
      document.addEventListener("keyup", heard);
      onTestFinished(() => {
        document.removeEventListener("keydown", heard);
        document.removeEventListener("keyup", heard);
      });
      screen.getByRole("button", { name }).focus();

      await user.keyboard(" ");

      expect(heard).not.toHaveBeenCalled();
    },
  );
});
