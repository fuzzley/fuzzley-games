import { TestBed } from "@angular/core/testing";
import { cssHex } from "@fz/phaser/color";
import { paintRoles } from "@fz/style/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game, ShelfPlace } from "../../rules/game/game";
import { GUEST_ROOM } from "../../rules/house/guest_room";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { ROOMS } from "../../rules/catalog/rooms";
import { BARE } from "../../rules/look/look";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { FrontDoorComponent } from "./front_door.component";

/** The parlor, its rug's shelf open, where a spec comes to the front door from. */
const PARLOR: ShelfPlace = { kind: "room", room: "parlor", part: "rug" };

/** The first request, in play, as it arrived. */
const FIRST_IN_PLAY = {
  visit: "request:first-customer",
  arrived: BARE,
} as const satisfies Game["visit"];

/** The first guest, in play, as it arrived. */
const FIRST_GUEST_IN_PLAY = {
  visit: "guest:first-guest",
  arrived: BARE,
} as const satisfies Game["visit"];

/** Describes the card rendered: the game, and what lets the page settle. */
interface RenderedDoor {
  readonly game: GameService;
  readonly host: HTMLElement;
  readonly settle: () => Promise<void>;
}

/** Renders the card on a page painted in a dark palette, the view's parts arrived, the game begun at the front door, come to over the parlor, with any of the game given. */
async function renderDoor(game: Partial<Game> = {}): Promise<RenderedDoor> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(FrontDoorComponent);
  const service = TestBed.inject(GameService);
  service.takeUp({
    ...gameBegun(NEW_HOUSE),
    place: { kind: "frontDoor", over: PARLOR },
    ...game,
  });
  await TestBed.inject(ViewKitService).arrived;
  await fixture.whenStable();
  return {
    game: service,
    host: fixture.nativeElement as HTMLElement,
    settle: () => fixture.whenStable(),
  };
}

/** Returns the open card. */
function card(): HTMLElement {
  return screen.getByRole("dialog", { name: "At the front door" });
}

/** Returns a button on the card by its name. */
function button(name: string): HTMLElement {
  return within(card()).getByRole("button", { name });
}

describe("FrontDoorComponent", () => {
  it("shows nothing while the player is away from the front door", async () => {
    await renderDoor({ place: PARLOR });

    expect(
      screen.queryByRole("dialog", { name: "At the front door" }),
    ).not.toBeInTheDocument();
  });

  it("opens at the front door, its line saying how many visits the house has", async () => {
    await renderDoor();

    expect(card()).toHaveAccessibleDescription("36 requests and 6 guests");
  });

  it("lists the 4 sets of requests, each by its name and stars", async () => {
    await renderDoor({
      progress: { stars: { "request:first-customer": 2 }, woven: undefined },
    });

    const names = ["Opening day", "Static", "Picky customers", "The Fuzz Ball"];
    expect(
      names.map(
        (name) =>
          within(within(card()).getByRole("region", { name })).getByText(
            /of 27 stars$/u,
          ).textContent,
      ),
    ).toEqual([
      "2 of 27 stars",
      "0 of 27 stars",
      "0 of 27 stars",
      "0 of 27 stars",
    ]);
  });

  it("offers the requests open, each by its number and stars, the rest locked", async () => {
    await renderDoor({
      progress: { stars: { "request:first-customer": 2 }, woven: undefined },
    });

    expect([
      button("Request 1, 2 of 3 stars"),
      button("Request 2, 0 of 3 stars"),
      button("Request 3, locked"),
    ]).toEqual([
      expect.not.objectContaining({ ariaDisabled: "true" }),
      expect.not.objectContaining({ ariaDisabled: "true" }),
      expect.objectContaining({ ariaDisabled: "true" }),
    ]);
  });

  it("marks the request in play", async () => {
    await renderDoor({ visit: FIRST_IN_PLAY });

    expect(button("Request 1, 0 of 3 stars")).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("begins a request chosen, in the dressing room", async () => {
    const { game, settle } = await renderDoor();

    await userEvent.click(button("Request 1, 0 of 3 stars"));
    await settle();

    expect([game.game().place.kind, game.game().visit?.visit]).toEqual([
      "dressingRoom",
      "request:first-customer",
    ]);
  });

  it("lists the house guests under the 4 sets of requests", async () => {
    await renderDoor();

    expect(
      within(card())
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Opening day",
      "Static",
      "Picky customers",
      "The Fuzz Ball",
      "House guests",
    ]);
  });

  it("notes the stars the house guests have given", async () => {
    await renderDoor({
      progress: { stars: { "guest:first-guest": 2 }, woven: undefined },
    });

    expect(
      within(
        within(card()).getByRole("region", { name: "House guests" }),
      ).getByText(/of 18 stars$/u),
    ).toHaveTextContent("2 of 18 stars");
  });

  it("offers the guests open, each by its number and stars, the rest locked", async () => {
    await renderDoor({
      progress: { stars: { "guest:first-guest": 1 }, woven: undefined },
    });

    expect([
      button("Guest 1, 1 of 3 stars"),
      button("Guest 2, 0 of 3 stars"),
      button("Guest 3, locked"),
    ]).toEqual([
      expect.not.objectContaining({ ariaDisabled: "true" }),
      expect.not.objectContaining({ ariaDisabled: "true" }),
      expect.objectContaining({ ariaDisabled: "true" }),
    ]);
  });

  it("marks the guest in play", async () => {
    await renderDoor({ visit: FIRST_GUEST_IN_PLAY });

    expect(button("Guest 1, 0 of 3 stars")).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("begins a guest chosen in the guest room, the furniture's shelf open", async () => {
    const { game, settle } = await renderDoor();

    await userEvent.click(button("Guest 1, 0 of 3 stars"));
    await settle();

    expect([game.game().place, game.game().visit?.visit]).toEqual([
      { kind: "room", room: GUEST_ROOM, part: "big" },
      "guest:first-guest",
    ]);
  });

  it("strips the guest room to its walls and floor for a guest chosen", async () => {
    const { game, settle } = await renderDoor({
      house: {
        ...NEW_HOUSE,
        [GUEST_ROOM]: { ...ROOMS[GUEST_ROOM].decor, big: { id: "bed" } },
      },
    });

    await userEvent.click(button("Guest 1, 0 of 3 stars"));
    await settle();

    expect(game.game().house[GUEST_ROOM]).toEqual(ROOMS[GUEST_ROOM].decor);
  });

  it("has the stage play the guest hopping in", async () => {
    const { game, settle } = await renderDoor();

    await userEvent.click(button("Guest 1, 0 of 3 stars"));
    await settle();

    expect(game.lastPlayed()?.moment?.arrivalMs).toEqual(expect.any(Number));
  });

  it("begins nothing at a locked request", async () => {
    const { game, settle } = await renderDoor();

    await userEvent.click(button("Request 2, locked"));
    await settle();

    expect(game.game().place).toEqual({ kind: "frontDoor", over: PARLOR });
  });

  it("goes back where the player came from at Close", async () => {
    const { game, settle } = await renderDoor({ visit: FIRST_IN_PLAY });

    await userEvent.click(button("Close"));
    await settle();

    expect([game.game().place, game.game().visit]).toEqual([
      PARLOR,
      FIRST_IN_PLAY,
    ]);
  });

  it("goes back where the player came from at Esc", async () => {
    const { game, settle } = await renderDoor();

    await userEvent.keyboard("{Escape}");
    await settle();

    expect([game.game().place, screen.queryByRole("dialog")]).toEqual([
      PARLOR,
      null,
    ]);
  });

  it("goes to the dressing room at Dressing room, ending the visit in play", async () => {
    const { game, settle } = await renderDoor({ visit: FIRST_IN_PLAY });

    await userEvent.click(button("Dressing room"));
    await settle();

    expect([game.game().place, game.game().visit]).toEqual([
      { kind: "dressingRoom", part: "hat" },
      undefined,
    ]);
  });

  it("is sewn in the door's teal", async () => {
    const { host } = await renderDoor();

    const kit = await TestBed.inject(ViewKitService).arrived;
    const palette = TestBed.inject(StagePaletteService).paletteOf(kit)();
    const teal = kit.threadOf(palette, palette.dyes.teal).stitch;
    expect(host.style.getPropertyValue("--fz-card-stitch")).toBe(cssHex(teal));
  });
});
