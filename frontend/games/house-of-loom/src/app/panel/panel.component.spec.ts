import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { ROOMS } from "../../rules/catalog/rooms";
import type { Place } from "../../rules/game/game";
import { lookWords } from "../../rules/look/look_words";
import { lookOf } from "../../testing/looks";
import { GameService } from "../play/game.service";
import { PanelComponent } from "./panel.component";

/** Renders the panel, and returns a function that lets it settle. */
async function renderPanel(): Promise<() => Promise<void>> {
  const { fixture } = await render(PanelComponent);
  return () => fixture.whenStable();
}

describe("PanelComponent", () => {
  it("names the place in a heading", async () => {
    await renderPanel();

    expect(
      screen.getByRole("heading", { level: 2, name: "Anything goes" }),
    ).toBeInTheDocument();
  });

  it("says where the player is above it", async () => {
    await renderPanel();

    expect(screen.getByText("Dressing room")).toBeInTheDocument();
  });

  it("says the fuzzball's color and what it wears", async () => {
    const settle = await renderPanel();
    const game = TestBed.inject(GameService);
    const dressed = { ...game.game(), look: lookOf({ hat: "crown" }) };

    game.takeUp(dressed);
    await settle();

    expect(screen.getByText(lookWords(dressed.look))).toBeInTheDocument();
  });

  it("offers no Dress up in the dressing room", async () => {
    await renderPanel();

    expect(
      screen.queryByRole("button", { name: "Dress up" }),
    ).not.toBeInTheDocument();
  });

  describe("in a room", () => {
    /** Renders the panel with the player in the kitchen, under the house card where asked, and returns the game. */
    async function inTheKitchen(underCard = false): Promise<GameService> {
      const settle = await renderPanel();
      const game = TestBed.inject(GameService);
      const kitchen: Place = { kind: "room", room: "kitchen", part: "rug" };
      game.takeUp({
        ...game.game(),
        place: underCard ? { kind: "houseCard", over: kitchen } : kitchen,
      });
      await settle();
      return game;
    }

    it("says it is in the house, names the room and says its line", async () => {
      await inTheKitchen();

      expect(screen.getByText("The house")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 2, name: "Kitchen" }),
      ).toBeInTheDocument();
      expect(screen.getByText(ROOMS.kitchen.line)).toBeInTheDocument();
    });

    it("says so under the house card opened over it", async () => {
      await inTheKitchen(true);

      expect(
        screen.getByRole("heading", { level: 2, name: "Kitchen" }),
      ).toBeInTheDocument();
    });

    it("dresses the fuzzball standing in the room at Dress up", async () => {
      const game = await inTheKitchen();

      await userEvent.click(screen.getByRole("button", { name: "Dress up" }));

      expect([game.game().place.kind, game.game().look.backdrop]).toEqual([
        "dressingRoom",
        "room:kitchen",
      ]);
    });
  });
});
