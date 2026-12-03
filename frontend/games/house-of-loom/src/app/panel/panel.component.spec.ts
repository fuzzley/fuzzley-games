import { TestBed } from "@angular/core/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { ROOMS } from "../../rules/catalog/rooms";
import type { Place } from "../../rules/game/game";
import { lookWords } from "../../rules/look/look_words";
import type { VisitKey } from "../../rules/visits/visit";
import { lookOf } from "../../testing/looks";
import { playing } from "../../testing/visits";
import { GameService } from "../play/game.service";
import { ViewKitService } from "../play/view_kit.service";
import { PanelComponent } from "./panel.component";

/** Renders the panel, and returns a function that lets it settle. */
async function renderPanel(): Promise<() => Promise<void>> {
  const { fixture } = await render(PanelComponent);
  return () => fixture.whenStable();
}

/** Renders the panel with a visit in play where it is played, which arrived bare, and returns the game. */
async function renderPlaying(visit: VisitKey): Promise<GameService> {
  const settle = await renderPanel();
  const game = TestBed.inject(GameService);
  game.takeUp(playing(visit));
  await settle();
  return game;
}

/** Returns the wishes' chips as a screen reader hears each. */
function chips(): readonly string[] {
  return within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .map((chip) => chip.textContent.trim());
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

  it("asks the page to open Looks at Looks, in the dressing room", async () => {
    const openLooks = vi.fn();
    await render(PanelComponent, { on: { openLooks } });

    await userEvent.click(screen.getByRole("button", { name: "Looks" }));

    expect(openLooks).toHaveBeenCalledOnce();
  });

  it("shows Looks busy while the page loads it", async () => {
    await render(PanelComponent, { inputs: { looksLoading: true } });

    expect(screen.getByRole("button", { name: "Looks" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("sounds the button as Looks is pressed", async () => {
    await renderPanel();
    const game = TestBed.inject(GameService);
    await TestBed.inject(ViewKitService).arrived;

    await userEvent.click(screen.getByRole("button", { name: "Looks" }));

    expect(game.aside()?.cues).toEqual([
      { atMs: 0, kind: "play", sound: "button" },
    ]);
  });

  it("takes a picture of the stage at Picture, in the dressing room", async () => {
    await renderPanel();
    const game = TestBed.inject(GameService);

    await userEvent.click(screen.getByRole("button", { name: "Picture" }));

    expect(game.lastPlayed()?.change).toEqual({ kind: "picture" });
  });

  it("tells the page Picture was pressed", async () => {
    const picturePressed = vi.fn();
    await render(PanelComponent, { on: { picturePressed } });

    await userEvent.click(screen.getByRole("button", { name: "Picture" }));

    expect(picturePressed).toHaveBeenCalledOnce();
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

    it("takes a picture at Picture", async () => {
      const game = await inTheKitchen();

      await userEvent.click(screen.getByRole("button", { name: "Picture" }));

      expect(game.lastPlayed()?.change).toEqual({ kind: "picture" });
    });

    it("offers no Looks", async () => {
      await inTheKitchen();

      expect(
        screen.queryByRole("button", { name: "Looks" }),
      ).not.toBeInTheDocument();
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
    it("offers no Looks, which would change the look it is judged on", async () => {
      await renderPlaying("request:first-customer");

      expect(
        screen.queryByRole("button", { name: "Looks" }),
      ).not.toBeInTheDocument();
    });

    it("names the request in a heading under its line", async () => {
      await renderPlaying("request:first-customer");

      expect(screen.getByText("Request 1")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 2, name: "First customer" }),
      ).toBeInTheDocument();
    });

    it("shows its wishes as chips, none granted as it arrives", async () => {
      await renderPlaying("request:first-customer");

      expect(chips()).toEqual([
        "A hat, not granted",
        "Glasses, not granted",
        "Something for the neck, not granted",
      ]);
    });

    it("ticks a wish the moment a tap grants it", async () => {
      const game = await renderPlaying("request:first-customer");

      game.play({ kind: "thing", id: "crown" });
      TestBed.tick();

      expect(chips()[0]).toBe("A hat, granted");
    });

    it("unticks a wish the moment a tap breaks it, as a thing the visitor won't wear stays on", async () => {
      const game = await renderPlaying("request:nothing-silly");
      game.play({ kind: "thing", id: "crown" });

      game.play({ kind: "thing", id: "mustache" });
      TestBed.tick();

      expect(chips()[0]).toBe("Nothing silly, not granted");
    });

    it("says what the request keeps as it is", async () => {
      await renderPlaying("request:my-lucky-hat");

      expect(screen.getByText("Keeps its hat.")).toBeInTheDocument();
    });

    it("judges the request at Done", async () => {
      const game = await renderPlaying("request:first-customer");
      game.play({ kind: "thing", id: "crown" });

      await userEvent.click(screen.getByRole("button", { name: "Done" }));

      expect(game.game().progress.stars).toEqual({
        "request:first-customer": 1,
      });
    });

    it("says the dressing room again once the request ends", async () => {
      const game = await renderPlaying("request:first-customer");

      game.takeUp({ ...game.game(), visit: undefined });
      TestBed.tick();

      expect(
        screen.getByRole("heading", { level: 2, name: "Anything goes" }),
      ).toBeInTheDocument();
    });
  });

  describe("with a guest in play", () => {
    it("names the guest in a heading under its line", async () => {
      await renderPlaying("guest:first-guest");

      expect(screen.getByText("Guest 1")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 2, name: "First guest" }),
      ).toBeInTheDocument();
    });

    it("shows its wishes as chips, none granted in the room as it starts", async () => {
      await renderPlaying("guest:first-guest");

      expect(chips()).toEqual([
        "A bed, not granted",
        "A rug, not granted",
        "A window, not granted",
      ]);
    });

    it("ticks a wish the moment a thing put in the room grants it", async () => {
      const game = await renderPlaying("guest:first-guest");

      game.play({ kind: "roomThing", id: "bed" });
      TestBed.tick();

      expect(chips()[0]).toBe("A bed, granted");
    });

    it("unticks a wish the moment the thing that granted it is taken out", async () => {
      const game = await renderPlaying("guest:first-guest");
      game.play({ kind: "roomThing", id: "bed" });

      game.play({ kind: "nothing" });
      TestBed.tick();

      expect(chips()[0]).toBe("A bed, not granted");
    });

    it("unticks a wish as Undo takes back the thing that granted it", async () => {
      const game = await renderPlaying("guest:first-guest");
      game.play({ kind: "roomThing", id: "bed" });

      game.play({ kind: "undo" });
      TestBed.tick();

      expect(chips()[0]).toBe("A bed, not granted");
    });

    it("unticks a wish the moment a thing the guest minds goes in", async () => {
      const game = await renderPlaying("guest:team-colors");
      const before = chips()[2];

      game.play({ kind: "roomThing", id: "tapestry" });
      TestBed.tick();

      expect([before, chips()[2]]).toEqual([
        "Nothing fancy, granted",
        "Nothing fancy, not granted",
      ]);
    });

    it("offers Done in place of Dress up", async () => {
      await renderPlaying("guest:first-guest");

      expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Dress up" }),
      ).not.toBeInTheDocument();
    });

    it("judges the guest at Done", async () => {
      const game = await renderPlaying("guest:first-guest");
      game.play({ kind: "roomThing", id: "bed" });

      await userEvent.click(screen.getByRole("button", { name: "Done" }));

      expect(game.game().progress.stars).toEqual({ "guest:first-guest": 1 });
    });
  });
});
