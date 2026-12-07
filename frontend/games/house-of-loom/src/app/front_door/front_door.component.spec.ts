import { TestBed } from "@angular/core/testing";
import { cssHex } from "@fz/phaser/color";
import { paintRoles } from "@fz/style/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { ROOMS } from "../../rules/catalog/rooms";
import { gameBegun } from "../../rules/game/act";
import type { Game, ShelfPlace } from "../../rules/game/game";
import { GUEST_ROOM } from "../../rules/house/guest_room";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { BARE } from "../../rules/look/look";
import { REQUESTS } from "../../rules/visits/requests";
import { keyOf } from "../../rules/visits/visit";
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

/** Returns a set's section, by its name. */
function setNamed(name: string): HTMLElement {
  return within(card()).getByRole("region", { name });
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

  it("lists each set in a section named by its name, in order", async () => {
    await renderDoor();

    expect(within(card()).getAllByRole("region")).toEqual([
      setNamed("Opening day"),
      setNamed("Static"),
      setNamed("Picky customers"),
      setNamed("The Fuzz Ball"),
      setNamed("House guests"),
    ]);
  });

  it("ends each request set's heading with its stars note", async () => {
    await renderDoor({
      progress: { stars: { "request:first-customer": 2 }, woven: undefined },
    });

    const names = ["Opening day", "Static", "Picky customers", "The Fuzz Ball"];
    expect(
      names.map(
        (name) =>
          within(card()).getByRole("heading", { name }).nextElementSibling
            ?.textContent,
      ),
    ).toEqual([
      "2 of 27 stars",
      "0 of 27 stars",
      "0 of 27 stars",
      "0 of 27 stars",
    ]);
  });

  it("numbers requests on from the set before it, and fills a star for each given", async () => {
    const tenth = REQUESTS[9]?.data;
    if (tenth === undefined) throw new Error("No 10th request.");
    const entries = [
      ...REQUESTS.slice(0, 9).map(({ data }) => [keyOf(data), 3] as const),
      [keyOf(tenth), 2] as const,
    ];
    await renderDoor({
      progress: {
        stars: Object.fromEntries(entries),
        woven: undefined,
      },
    });

    const labels = within(setNamed("Static"))
      .getAllByRole("button")
      .slice(0, 3)
      .map((visit) => visit.getAttribute("aria-label"));
    const stars = button("Request 10, 2 of 3 stars").querySelectorAll("svg");
    expect({
      labels,
      filled: [...stars].map((star) => star.classList.contains("filled")),
    }).toEqual({
      labels: [
        "Request 10, 2 of 3 stars",
        "Request 11, 0 of 3 stars",
        "Request 12, locked",
      ],
      filled: [true, true, false],
    });
  });

  it("offers the requests open, leaving them unmarked, and marks locked ones aria-disabled", async () => {
    await renderDoor({
      progress: { stars: { "request:first-customer": 2 }, woven: undefined },
    });

    expect(button("Request 1, 2 of 3 stars")).not.toHaveAttribute(
      "aria-disabled",
    );
    expect(button("Request 2, 0 of 3 stars")).not.toHaveAttribute(
      "aria-disabled",
    );
    expect(button("Request 3, locked")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("marks the request in play, and no other button", async () => {
    await renderDoor({ visit: FIRST_IN_PLAY });

    expect(
      within(card())
        .getAllByRole("button")
        .filter((each) => each.getAttribute("aria-current") === "true"),
    ).toEqual([button("Request 1, 0 of 3 stars")]);
  });

  it("lays each set's visits in as many columns as the longest set has", async () => {
    await renderDoor();

    expect(
      within(card())
        .getAllByRole("list")
        .map((visits) => visits.style.getPropertyValue("--columns")),
    ).toEqual(["9", "9", "9", "9", "9"]);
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

  it("notes the stars the house guests have given", async () => {
    await renderDoor({
      progress: { stars: { "guest:first-guest": 2 }, woven: undefined },
    });

    expect(
      within(setNamed("House guests")).getByText(/of 18 stars$/u),
    ).toHaveTextContent("2 of 18 stars");
  });

  it("offers the guests open, numbered from 1 again, the rest locked", async () => {
    await renderDoor({
      progress: { stars: { "guest:first-guest": 1 }, woven: undefined },
    });

    expect(
      within(setNamed("House guests"))
        .getAllByRole("button")
        .slice(0, 3)
        .map((visit) => [
          visit.getAttribute("aria-label"),
          visit.getAttribute("aria-disabled"),
        ]),
    ).toEqual([
      ["Guest 1, 1 of 3 stars", null],
      ["Guest 2, 0 of 3 stars", null],
      ["Guest 3, locked", "true"],
    ]);
  });

  it("marks the guest in play, and no other button", async () => {
    await renderDoor({ visit: FIRST_GUEST_IN_PLAY });

    expect(
      within(card())
        .getAllByRole("button")
        .filter((each) => each.getAttribute("aria-current") === "true"),
    ).toEqual([button("Guest 1, 0 of 3 stars")]);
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

  it("shows Dressing room as secondary and Close as the main button, in order", async () => {
    await renderDoor();

    expect(
      within(card())
        .getAllByRole("button")
        .slice(-2)
        .map((each) => [
          each.textContent.trim(),
          each.classList.contains("fz-button-secondary"),
        ]),
    ).toEqual([
      ["Dressing room", true],
      ["Close", false],
    ]);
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
    expect(host.style.getPropertyValue("--card-stitch")).toBe(cssHex(teal));
  });
});
