import type { ComponentFixture } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { figures, renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { type GameEnd, ResultComponent } from "./result.component";

/** An ended game that set no best. */
const ENDED: GameEnd = {
  score: 12_400,
  rows: 86,
  level: 9,
  best: 14_150,
  newBest: false,
};

/** An ended game that set the best. */
const NEW_BEST: GameEnd = { ...ENDED, best: 12_400, newBest: true };

/** Renders the card open over an ended game, and notes each new game it asks for. */
async function renderResult(end: GameEnd = ENDED): Promise<{
  fixture: ComponentFixture<ResultComponent>;
  user: UserEvent;
  newGame: ReturnType<typeof vi.fn>;
}> {
  const newGame = vi.fn();
  const { fixture } = await render(ResultComponent, {
    inputs: { open: true, end },
    on: { newGame },
  });
  await screen.findByRole("alertdialog");
  return { fixture, user: userEvent.setup(), newGame };
}

/** Returns the icon over the card's title, or null where none shows. */
function iconName(fixture: ComponentFixture<ResultComponent>): IconName | null {
  const icon = fixture.debugElement.queryAll(By.directive(IconComponent))[0];
  return icon ? (icon.componentInstance as IconComponent).name() : null;
}

describe("ResultComponent", () => {
  renderOnceFirst(renderResult, shellSpecProviders());

  it("says the game is over", async () => {
    await renderResult();

    expect(screen.getByRole("alertdialog")).toHaveAccessibleName("Game over");
  });

  it("shows no trophy over a game that set no best", async () => {
    const { fixture } = await renderResult();

    expect(iconName(fixture)).toBeNull();
  });

  it("says a new best where the game set one", async () => {
    await renderResult(NEW_BEST);

    expect(screen.getByRole("alertdialog")).toHaveAccessibleName("New best");
  });

  it("shows a trophy over a new best", async () => {
    const { fixture } = await renderResult(NEW_BEST);

    expect(iconName(fixture)).toBe("trophy");
  });

  it("says a new best's score once", async () => {
    await renderResult(NEW_BEST);

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
      "Score 12,400. 86 rows, level 9.",
    );
  });

  it("shows the score, the rows, the level and the best", async () => {
    await renderResult();

    expect(figures()).toEqual([
      ["Score", "12,400"],
      ["Rows", "86"],
      ["Level", "9"],
      ["Best", "14,150"],
    ]);
  });

  it("says them in a sentence to a screen reader", async () => {
    await renderResult();

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
      "Score 12,400. 86 rows, level 9. Best 14,150.",
    );
  });

  it("says one row as one", async () => {
    await renderResult({ ...ENDED, rows: 1 });

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
      "Score 12,400. 1 row, level 9. Best 14,150.",
    );
  });

  it("asks for a new game at New game", async () => {
    const { user, newGame } = await renderResult();

    await user.click(screen.getByRole("button", { name: "New game" }));

    expect(newGame).toHaveBeenCalledOnce();
  });

  it("asks for a new game at Enter", async () => {
    const { user, newGame } = await renderResult();

    await user.keyboard("{Enter}");

    expect(newGame).toHaveBeenCalledOnce();
  });
});
