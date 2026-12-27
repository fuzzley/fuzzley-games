import { shellSpecProviders } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { BoardCard } from "../play/game.service";
import { BoardCardComponent } from "./board_card.component";

/** What a spec gets back from rendering a card. */
interface RenderedCard {
  readonly user: UserEvent;
  /** Each output's emits, by its name, in order. */
  readonly emitted: string[];
  readonly setCard: (card: BoardCard) => void;
}

/** Renders a card, and notes what it asks for. */
async function renderCard(card: BoardCard): Promise<RenderedCard> {
  const emitted: string[] = [];
  const note = (name: string) => () => {
    emitted.push(name);
  };
  const { fixture } = await render(BoardCardComponent, {
    inputs: { card },
    on: {
      playGame: note("playGame"),
      openHelp: note("openHelp"),
      resumeGame: note("resumeGame"),
      newGame: note("newGame"),
    },
  });
  return {
    user: userEvent.setup(),
    emitted,
    setCard: (next) => {
      fixture.componentRef.setInput("card", next);
      fixture.detectChanges();
    },
  };
}

describe("BoardCardComponent", () => {
  renderOnceFirst(() => renderCard({ what: "start" }), shellSpecProviders());

  describe("Start's card", () => {
    it("says how to clear a row", async () => {
      await renderCard({ what: "start" });

      expect(
        screen.getByText("Fill a row from wall to wall to clear it."),
      ).toBeVisible();
    });

    it("asks to play at Play", async () => {
      const { user, emitted } = await renderCard({ what: "start" });

      await user.click(screen.getByRole("button", { name: "Play" }));

      expect(emitted).toEqual(["playGame"]);
    });

    it("asks how to play at How to play", async () => {
      const { user, emitted } = await renderCard({ what: "start" });

      await user.click(screen.getByRole("button", { name: "How to play" }));

      expect(emitted).toEqual(["openHelp"]);
    });
  });

  describe("Paused's card", () => {
    it("says the game is paused", async () => {
      await renderCard({ what: "paused" });

      expect(screen.getByText("Paused")).toBeVisible();
    });

    it("asks to resume at Resume", async () => {
      const { user, emitted } = await renderCard({ what: "paused" });

      await user.click(screen.getByRole("button", { name: "Resume" }));

      expect(emitted).toEqual(["resumeGame"]);
    });

    it("asks for a new game at New game", async () => {
      const { user, emitted } = await renderCard({ what: "paused" });

      await user.click(screen.getByRole("button", { name: "New game" }));

      expect(emitted).toEqual(["newGame"]);
    });
  });

  describe("the count back into play", () => {
    it("shows the number it is at, and no button", async () => {
      await renderCard({ what: "counting", count: 3 });

      expect({
        number: screen.getByText("3").textContent,
        buttons: screen.queryAllByRole("button").length,
      }).toEqual({ number: "3", buttons: 0 });
    });

    it("shows each number afresh, so it pops in again", async () => {
      const { setCard } = await renderCard({ what: "counting", count: 3 });
      const three = screen.getByText("3");

      setCard({ what: "counting", count: 2 });

      expect({
        three: three.isConnected,
        two: screen.getByText("2") === three,
      }).toEqual({ three: false, two: false });
    });
  });
});
