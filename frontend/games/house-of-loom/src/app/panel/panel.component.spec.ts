import { TestBed } from "@angular/core/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { ROOMS } from "../../rules/catalog/rooms";
import type { Place } from "../../rules/game/game";
import { GUEST_ROOM } from "../../rules/house/guest_room";
import { BARE } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import type { VisitKey } from "../../rules/visits/visit";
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

  describe("with a request in play", () => {
    /** Renders the panel in the dressing room with a request in play, which arrived bare, and returns the game. */
    async function playing(visit: VisitKey): Promise<GameService> {
      const settle = await renderPanel();
      const game = TestBed.inject(GameService);
      game.takeUp({ ...game.game(), visit: { visit, arrived: BARE } });
      await settle();
      return game;
    }

    /** Returns the wishes' chips as a screen reader hears each. */
    function chips(): readonly string[] {
      return within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((chip) => chip.textContent.trim());
    }

    it("names the request in a heading under its line", async () => {
      await playing("request:first-customer");

      expect(screen.getByText("Request 1")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 2, name: "First customer" }),
      ).toBeInTheDocument();
    });

    it("shows its wishes as chips, none granted as it arrives", async () => {
      await playing("request:first-customer");

      expect(chips()).toEqual([
        "A hat, not granted",
        "Glasses, not granted",
        "Something for the neck, not granted",
      ]);
    });

    it("ticks a wish the moment a tap grants it", async () => {
      const game = await playing("request:first-customer");

      game.play({ kind: "thing", id: "crown" });
      TestBed.tick();

      expect(chips()[0]).toBe("A hat, granted");
    });

    it("unticks a wish the moment a tap breaks it, as a thing the visitor won't wear stays on", async () => {
      const game = await playing("request:nothing-silly");
      game.play({ kind: "thing", id: "crown" });

      game.play({ kind: "thing", id: "mustache" });
      TestBed.tick();

      expect(chips()[0]).toBe("Nothing silly, not granted");
    });

    it("says what the request keeps as it is", async () => {
      await playing("request:my-lucky-hat");

      expect(screen.getByText("Keeps its hat.")).toBeInTheDocument();
    });

    it("judges the request at Done", async () => {
      const game = await playing("request:first-customer");
      game.play({ kind: "thing", id: "crown" });

      await userEvent.click(screen.getByRole("button", { name: "Done" }));

      expect(game.game().progress.stars).toEqual({
        "request:first-customer": 1,
      });
    });

    it("offers Done in place of Dress up in the guest room while a guest is in play there", async () => {
      const settle = await renderPanel();
      const game = TestBed.inject(GameService);
      game.takeUp({
        ...game.game(),
        place: { kind: "room", room: GUEST_ROOM, part: "big" },
        visit: { visit: "guest:first-guest", arrived: BARE },
      });
      await settle();

      expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Dress up" }),
      ).not.toBeInTheDocument();
    });

    it("says the dressing room again once the request ends", async () => {
      const game = await playing("request:first-customer");

      game.takeUp({ ...game.game(), visit: undefined });
      TestBed.tick();

      expect(
        screen.getByRole("heading", { level: 2, name: "Anything goes" }),
      ).toBeInTheDocument();
    });
  });
});
