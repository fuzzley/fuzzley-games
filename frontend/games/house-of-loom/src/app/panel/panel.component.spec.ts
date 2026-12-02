import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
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
});
