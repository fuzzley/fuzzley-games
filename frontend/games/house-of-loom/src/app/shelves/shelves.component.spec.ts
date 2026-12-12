import { TestBed } from "@angular/core/testing";
import { resize, watchResizes } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import type { SpotId } from "../../rules/catalog/spots";
import type { Game } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Look } from "../../rules/look/look";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { DebugService } from "../debug/debug.service";
import { LIFT_CSS_PX, TileDragService } from "../drag/tile_drag.service";
import { HouseArtService } from "../pictures/house_art.service";
import { TilePicturesService } from "../pictures/tile_pictures.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { VIEW_KIT, type ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { NOTHING_HERE } from "../room/room_words";
import { LOAD_VIEW_KIT } from "../tokens";
import {
  type OnFuzzball,
  type TileAt,
  ShelvesComponent,
} from "./shelves.component";

/** Describes the shelves rendered, and what a spec does with them. */
interface RenderedShelves {
  readonly host: HTMLElement;
  readonly game: GameService;
  readonly settle: () => Promise<void>;
}

/** The room the specs lay the shelves out in, in CSS px: a phone's 4 tiles across, and room for 2 rows of them. */
const ROOM = { width: 366, height: 240 } as const;

/** Renders the shelves laid out in the specs' room, on a page painted in a dark palette, which their pictures are drawn in, the game in the dressing room with a look and a part open, the hats' with the plain fuzzball unless given, and where a tile lies on the stage and a drop lands on the fuzzball, where given. */
async function renderShelves(
  game: Partial<Game> = {},
  tileAt?: TileAt,
  onFuzzball?: OnFuzzball,
): Promise<RenderedShelves> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(ShelvesComponent, {
    inputs: {
      ...(tileAt === undefined ? {} : { tileAt }),
      ...(onFuzzball === undefined ? {} : { onFuzzball }),
    },
  });
  const host = fixture.nativeElement as HTMLElement;
  resize(host, ROOM.width, ROOM.height);
  const service = TestBed.inject(GameService);
  service.takeUp({ ...service.game(), ...game });
  await fixture.whenStable();
  return {
    host,
    game: service,
    settle: () => fixture.whenStable(),
  };
}

/** Returns a game's place in the dressing room, a part's shelf open. */
function open(
  part: Game["place"] & { kind: "dressingRoom" },
): Pick<Game, "place"> {
  return { place: part };
}

/** Returns what a game wears and where, with a part's shelf open. */
function wearing(
  look: Look,
  part: (Game["place"] & { kind: "dressingRoom" })["part"],
): Partial<Game> {
  return { look, ...open({ kind: "dressingRoom", part }) };
}

/** Returns the shelf's top-level tabs. */
function shelfTabs(): HTMLElement[] {
  return within(screen.getAllByRole("tablist")[0]!).getAllByRole("tab");
}

/** Returns the tab a word names, a shelf's tab or a part's. */
function tab(name: string): HTMLElement {
  return screen.getByRole("tab", { name });
}

/** Returns the grid of the page's tiles. */
function grid(): HTMLElement {
  return screen.getByRole("grid");
}

/** Returns the open part's tiles. */
function tiles(): HTMLElement[] {
  return within(grid()).getAllByRole("button");
}

/** Returns a tile by its thing's name. */
function tile(name: string | RegExp): HTMLElement {
  return within(grid()).getByRole("button", { name });
}

/** Returns the words the tiles of the page shown show, row by row. */
function tileWords(): string[][] {
  return within(grid())
    .getAllByRole("row")
    .map((row) =>
      within(row)
        .getAllByRole("button")
        .map((each) => each.textContent.trim()),
    );
}

/** Returns what each page dot is named, and whether it is the page shown. */
function dots(): [string, string | null][] {
  return screen
    .getAllByRole("button", { name: /^Page / })
    .map((dot) => [
      dot.getAttribute("aria-label") ?? "",
      dot.getAttribute("aria-current"),
    ]);
}

/** Lets the shelves' tiles show their pictures, once the view's parts arrive. */
async function picturesShown(settle: () => Promise<void>): Promise<void> {
  await TestBed.inject(ViewKitService).arrived;
  await settle();
}

/** Presses a tile's picture with the mouse and moves it past a tap's wobble, which lifts it where it can be dragged. */
function pressAndMove(name: string | RegExp): void {
  const picture = within(tile(name)).getByRole("presentation");
  fireEvent.pointerDown(picture, { pointerId: 1, button: 0 });
  fireEvent.pointerMove(window, {
    pointerId: 1,
    clientX: LIFT_CSS_PX + 1,
    clientY: 0,
  });
}

/** Drags a tile by its picture with the mouse to a point of the page, and lets go there. */
function dragTile(name: string | RegExp, toX: number, toY: number): void {
  pressAndMove(name);
  fireEvent.pointerMove(window, { pointerId: 1, clientX: toX, clientY: toY });
  fireEvent.pointerUp(window, { pointerId: 1, clientX: toX, clientY: toY });
}

describe("ShelvesComponent", () => {
  watchResizes();

  it("stands the 7 tabs, the hats' open as a game begins", async () => {
    await renderShelves();

    expect(
      screen
        .getAllByRole("tab")
        .map((tab) => [
          tab.textContent.trim(),
          tab.getAttribute("aria-selected"),
        ]),
    ).toEqual([
      ["Fur", "false"],
      ["Face", "false"],
      ["Hats", "true"],
      ["Glasses", "false"],
      ["Neck", "false"],
      ["Clingers", "false"],
      ["Scene", "false"],
    ]);
  });

  it("leaves the dressing room's tabs' words their own size", async () => {
    const { host } = await renderShelves();

    expect(host).not.toHaveClass("room-tabs");
  });

  it("opens a tab's first part as it is chosen", async () => {
    const { game } = await renderShelves();

    await userEvent.click(screen.getByRole("tab", { name: "Fur" }));

    expect(game.game().place).toEqual({ kind: "dressingRoom", part: "cut" });
  });

  it("opens another part of the open tab", async () => {
    const { game } = await renderShelves(
      open({ kind: "dressingRoom", part: "cut" }),
    );

    await userEvent.click(screen.getByRole("tab", { name: "Color" }));

    expect(game.game().place).toEqual({ kind: "dressingRoom", part: "dye" });
  });

  describe("its tabs and parts", () => {
    it("selects the tab whose part is open, and no other", async () => {
      await renderShelves(open({ kind: "dressingRoom", part: "pattern" }));

      expect(
        shelfTabs().map((each) => each.getAttribute("aria-selected")),
      ).toEqual(["true", "false", "false", "false", "false", "false", "false"]);
    });

    it("names the panel by the open tab, and shows what the shelf says over its tiles in it", async () => {
      await renderShelves();

      expect(screen.getByRole("tabpanel", { name: "Hats" })).toHaveTextContent(
        "Nothing on",
      );
    });

    it("opens nothing as the open tab is clicked, keeping its open part", async () => {
      const { game } = await renderShelves(
        open({ kind: "dressingRoom", part: "pattern" }),
      );
      const played = vi.spyOn(game, "play");

      await userEvent.click(tab("Fur"));

      expect(played).not.toHaveBeenCalled();
      expect(game.game().place).toEqual({
        kind: "dressingRoom",
        part: "pattern",
      });
    });

    it("keeps the open tab selected where the game doesn't open the part a tab asks for", async () => {
      const { game } = await renderShelves({ place: { kind: "frontDoor" } });
      const played = vi.spyOn(game, "play");

      await userEvent.click(tab("Glasses"));

      expect(played).toHaveBeenCalledWith({ kind: "shelf", part: "glasses" });
      expect(tab("Hats")).toHaveAttribute("aria-selected", "true");
      expect(tab("Glasses")).toHaveAttribute("aria-selected", "false");
      expect(
        screen.getByRole("tabpanel", { name: "Hats" }),
      ).toBeInTheDocument();
    });

    it("puts the open tab alone in the tab order", async () => {
      await renderShelves();

      expect(shelfTabs().map((each) => each.getAttribute("tabindex"))).toEqual([
        "-1",
        "-1",
        "0",
        "-1",
        "-1",
        "-1",
        "-1",
      ]);
    });

    it("moves to the next tab on the right arrow, and opens it", async () => {
      const { game } = await renderShelves();
      const user = userEvent.setup();
      await user.tab();

      await user.keyboard("{ArrowRight}");

      expect(tab("Glasses")).toHaveFocus();
      expect(game.game().place).toEqual({
        kind: "dressingRoom",
        part: "glasses",
      });
    });

    it("selects the tab of a part the game opens", async () => {
      const { game, settle } = await renderShelves();

      game.play({ kind: "shelf", part: "neck" });
      await settle();

      expect(tab("Neck")).toHaveAttribute("aria-selected", "true");
      expect(
        screen.getByRole("tabpanel", { name: "Neck" }),
      ).toBeInTheDocument();
    });

    it("shows the open tab's parts as tabs of their own, named by the tab, the open one selected", async () => {
      await renderShelves(open({ kind: "dressingRoom", part: "pattern" }));

      const parts = screen.getByRole("tablist", { name: "Fur" });

      expect(
        within(parts)
          .getAllByRole("tab")
          .map((each) => [each.textContent.trim(), each.ariaSelected]),
      ).toEqual([
        ["Cut", "false"],
        ["Color", "false"],
        ["Pattern", "true"],
        ["Static", "false"],
      ]);
    });

    it("shows no parts where the open tab has 1", async () => {
      await renderShelves();

      expect(screen.getAllByRole("tablist")).toHaveLength(1);
    });

    it("names the open part's panel by its tab", async () => {
      await renderShelves(open({ kind: "dressingRoom", part: "cut" }));

      expect(screen.getByRole("tabpanel", { name: "Cut" })).toHaveTextContent(
        "Round",
      );
    });

    it("opens nothing as the open part is clicked", async () => {
      const { game } = await renderShelves(
        open({ kind: "dressingRoom", part: "cut" }),
      );
      const played = vi.spyOn(game, "play");

      await userEvent.click(tab("Cut"));

      expect(played).not.toHaveBeenCalled();
    });

    it("keeps the open part selected where the game doesn't open the one asked for", async () => {
      const { game } = await renderShelves({
        place: {
          kind: "houseCard",
          over: { kind: "dressingRoom", part: "cut" },
        },
      });
      const played = vi.spyOn(game, "play");

      await userEvent.click(tab("Color"));

      expect(played).toHaveBeenCalledWith({ kind: "shelf", part: "dye" });
      expect(tab("Cut")).toHaveAttribute("aria-selected", "true");
      expect(tab("Color")).toHaveAttribute("aria-selected", "false");
    });
  });

  describe("its tiles and states", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("shows the open part's tiles in a grid named by the part", async () => {
      await renderShelves(open({ kind: "dressingRoom", part: "charge" }));

      expect(
        within(screen.getByRole("grid", { name: "Static" })).getAllByRole(
          "button",
        ),
      ).toEqual([tile("Sleek"), tile("Soft"), tile("Fluffy"), tile("Frizzy")]);
    });

    it("lays a page's tiles out in rows of the room's columns, the last left short", async () => {
      const { host, settle } = await renderShelves(
        open({ kind: "dressingRoom", part: "charge" }),
      );
      resize(host, 308, 680);
      await settle();

      expect(tileWords()).toEqual([["Sleek", "Soft", "Fluffy"], ["Frizzy"]]);
    });

    it("puts one tile alone in the tab order", async () => {
      await renderShelves(open({ kind: "dressingRoom", part: "charge" }));

      expect(tiles().map((each) => each.getAttribute("tabindex"))).toEqual([
        "0",
        "-1",
        "-1",
        "-1",
      ]);
    });

    it("moves along a row and on to the next on the right arrow", async () => {
      const { host, settle } = await renderShelves(
        open({ kind: "dressingRoom", part: "charge" }),
      );
      resize(host, 308, 680);
      await settle();
      tile("Sleek").focus();

      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");

      expect(tile("Frizzy")).toHaveFocus();
    });

    it("shows no picture on a tile whose picture isn't made yet", async () => {
      TestBed.configureTestingModule({
        providers: [
          { provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) },
        ],
      });
      await renderShelves();

      expect(
        within(tile("Crown")).queryByRole("presentation"),
      ).not.toBeInTheDocument();
    });

    it("asks for the pictures of the page shown, and no other's", async () => {
      const { game, settle } = await renderShelves(
        open({ kind: "dressingRoom", part: "charge" }),
      );
      await TestBed.inject(ViewKitService).arrived;
      await settle();
      const asked = vi.spyOn(TestBed.inject(TilePicturesService), "pictureOf");

      game.play({ kind: "shelf", part: "hat" });
      await settle();

      expect(asked.mock.calls.map(([id]) => id)).toEqual([
        "beanie",
        "earmuffs",
        "nightcap",
        "partyHat",
        "propeller",
        "crown",
        "topHat",
      ]);
    });

    it("presses Nothing while a bare slot holds nothing, and leaves it undimmed", async () => {
      await renderShelves();

      expect(tiles()[0]).toHaveAccessibleName("Nothing");
      expect(tiles()[0]).toHaveAttribute("aria-pressed", "true");
      expect(tiles()[0]).not.toHaveAttribute("aria-disabled");
      expect(
        tiles()
          .slice(1)
          .every((each) => each.getAttribute("aria-pressed") === "false"),
      ).toBe(true);
    });

    it("leaves a tile the player owns undimmed, and shows no refusal as it is clicked", async () => {
      await renderShelves();

      expect(tile("Crown")).not.toHaveAttribute("aria-disabled");
      await userEvent.click(tile("Crown"));

      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });

    it("dims a locked tile and shows A gift to come as it is clicked", async () => {
      await renderShelves();

      expect(tile(/^Nightcap/)).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(tile(/^Nightcap/));

      expect(
        within(tile(/^Nightcap/)).getByText("A gift to come"),
      ).toBeVisible();
    });

    it("shakes a locked tile afresh at each click", async () => {
      await renderShelves();
      await userEvent.click(tile(/^Nightcap/));
      const first = tile(/^Nightcap/).getAttribute("data-shake");

      await userEvent.click(tile(/^Nightcap/));

      expect(tile(/^Nightcap/)).toHaveAttribute("data-shake");
      expect(tile(/^Nightcap/).getAttribute("data-shake")).not.toBe(first);
    });

    it("keeps A gift to come up to 2 seconds and takes it away after", async () => {
      await renderShelves();
      vi.useFakeTimers();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(tile(/^Nightcap/));

      await vi.advanceTimersByTimeAsync(1999);
      TestBed.tick();
      expect(screen.getByText("A gift to come")).toBeInTheDocument();

      await vi.advanceTimersByTimeAsync(1);
      TestBed.tick();
      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });

    it("keeps A gift to come 2 seconds from the last of two clicks", async () => {
      await renderShelves();
      vi.useFakeTimers();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(tile(/^Nightcap/));
      await vi.advanceTimersByTimeAsync(1500);

      await user.click(tile(/^Nightcap/));
      await vi.advanceTimersByTimeAsync(1500);
      TestBed.tick();

      expect(screen.getByText("A gift to come")).toBeInTheDocument();
    });

    it("takes A gift to come away as another part opens", async () => {
      await renderShelves();
      await userEvent.click(tile(/^Nightcap/));

      await userEvent.click(tab("Glasses"));
      await userEvent.click(tab("Hats"));

      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });

    it("takes A gift to come away as a page turns", async () => {
      await renderShelves();
      await userEvent.click(tile(/^Nightcap/));

      await userEvent.click(screen.getByRole("button", { name: "Next page" }));
      await userEvent.click(
        screen.getByRole("button", { name: "Previous page" }),
      );

      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });
  });

  describe("its pages", () => {
    it("shows no arrows or dots where the part fits on a page", async () => {
      await renderShelves(open({ kind: "dressingRoom", part: "charge" }));

      expect(
        screen.queryByRole("button", { name: "Next page" }),
      ).not.toBeInTheDocument();
    });

    it("shows a dot for each page, named by it and the pages, out of the tab order, the page shown current", async () => {
      await renderShelves();

      expect(dots()).toEqual([
        ["Page 1 of 3", "page"],
        ["Page 2 of 3", null],
        ["Page 3 of 3", null],
      ]);
      expect(
        screen
          .getAllByRole("button", { name: /^Page / })
          .map((dot) => dot.tabIndex),
      ).toEqual([-1, -1, -1]);
    });

    it("turns to the next page and back with Next page and Previous page", async () => {
      await renderShelves();

      await userEvent.click(screen.getByRole("button", { name: "Next page" }));

      expect(tile(/^Beret/)).toBeInTheDocument();
      expect(dots()[1]).toEqual(["Page 2 of 3", "page"]);

      await userEvent.click(
        screen.getByRole("button", { name: "Previous page" }),
      );

      expect(tile("Nothing")).toBeInTheDocument();
      expect(dots()[0]).toEqual(["Page 1 of 3", "page"]);
    });

    it("dims Previous page on the first page, which neither leaves it nor sounds", async () => {
      const { game } = await renderShelves();
      await TestBed.inject(ViewKitService).arrived;
      const back = screen.getByRole("button", { name: "Previous page" });

      await userEvent.click(back);

      expect(back).toHaveAttribute("aria-disabled", "true");
      expect(
        screen.getByRole("button", { name: "Next page" }),
      ).not.toHaveAttribute("aria-disabled");
      expect(tile("Nothing")).toBeInTheDocument();
      expect(game.aside()).toBeNull();
    });

    it("dims Next page on the last page, which neither leaves it nor sounds", async () => {
      const { game } = await renderShelves();
      await TestBed.inject(ViewKitService).arrived;
      const on = screen.getByRole("button", { name: "Next page" });
      await userEvent.click(
        screen.getByRole("button", { name: "Page 3 of 3" }),
      );
      const played = vi.spyOn(game, "soundPress");

      await userEvent.click(on);

      expect(on).toHaveAttribute("aria-disabled", "true");
      expect(
        screen.getByRole("button", { name: "Previous page" }),
      ).not.toHaveAttribute("aria-disabled");
      expect(tile(/^Antennae/)).toBeInTheDocument();
      expect(played).not.toHaveBeenCalled();
    });

    it("shows a page and sounds as its dot is clicked", async () => {
      const { game } = await renderShelves();
      await TestBed.inject(ViewKitService).arrived;

      await userEvent.click(
        screen.getByRole("button", { name: "Page 3 of 3" }),
      );

      expect(tile(/^Antennae/)).toBeInTheDocument();
      expect(game.aside()?.cues).toEqual([
        { kind: "play", atMs: 0, sound: "page" },
      ]);
    });

    it("goes back to the first page as another part opens", async () => {
      await renderShelves();
      await userEvent.click(screen.getByRole("button", { name: "Next page" }));

      await userEvent.click(tab("Glasses"));
      await userEvent.click(tab("Hats"));

      expect(tile("Nothing")).toBeInTheDocument();
      expect(dots()[0]).toEqual(["Page 1 of 3", "page"]);
    });

    it("keeps the first tile shown in view as the room changes", async () => {
      const { host, settle } = await renderShelves();
      resize(host, 366, 160);
      await settle();
      await userEvent.click(
        screen.getByRole("button", { name: "Page 3 of 5" }),
      );
      expect(tiles()[0]).toHaveAccessibleName(/^Beret/);

      resize(host, ROOM.width, ROOM.height);
      await settle();

      expect(dots()[1]).toEqual(["Page 2 of 3", "page"]);
      expect(tiles()[0]).toHaveAccessibleName(/^Beret/);
    });
  });

  it("shows the open part's tiles, a page at a time, the one worn pressed", async () => {
    await renderShelves(wearing(lookOf({ hat: "beanie" }), "hat"));

    expect(
      tiles().map((each) => [
        each.textContent.trim(),
        each.getAttribute("aria-pressed"),
      ]),
    ).toEqual([
      ["Nothing", "false"],
      ["Beanie", "true"],
      ["Earmuffs", "false"],
      [expect.stringMatching(/^Nightcap/), "false"],
      ["Party hat", "false"],
      [expect.stringMatching(/^Propeller cap/), "false"],
      ["Crown", "false"],
      [expect.stringMatching(/^Top hat/), "false"],
    ]);
  });

  it("shows each tile's picture once the view's parts arrive", async () => {
    const { settle } = await renderShelves();
    await TestBed.inject(ViewKitService).arrived;
    await settle();

    expect(within(tile("Crown")).getByRole("presentation")).toHaveAttribute(
      "src",
      expect.stringMatching(/^data:image\/svg\+xml,/),
    );
  });

  it("dips a tile pressed as far as the feel says, once the view's parts arrive", async () => {
    const { host, settle } = await renderShelves();

    const { FEEL } = await TestBed.inject(ViewKitService).arrived;
    await settle();

    expect(host.style.getPropertyValue("--shelf-press-dip")).toBe(
      String(FEEL.pressDip),
    );
  });

  it("dips a tile pressed as far as the debug menu tunes it", async () => {
    const { host, settle } = await renderShelves();
    const { FEEL } = await TestBed.inject(ViewKitService).arrived;

    TestBed.inject(DebugService).tuningFrom(FEEL).tune("pressDip", 0.12);
    await settle();

    expect(host.style.getPropertyValue("--shelf-press-dip")).toBe("0.12");
  });

  it("leaves a tile pressed to dip as the shelf's own while the view's parts load", async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) },
      ],
    });
    const { host } = await renderShelves();

    expect(host.style.getPropertyValue("--shelf-press-dip")).toBe("");
  });

  it("names a tile not yet owned as a gift to come", async () => {
    await renderShelves();

    expect(tile(/^Nightcap/)).toHaveAccessibleName("Nightcap, a gift to come");
  });

  it("unlocks the tile of a gift a request's first star weaves, named with its style while the request stays and Hint is on", async () => {
    const { game, settle } = await renderShelves(
      open({ kind: "dressingRoom", part: "glasses" }),
    );
    TestBed.inject(SettingsService).update({ hints: true });
    game.play({ kind: "visit", visit: "request:first-customer" });
    game.play({ kind: "thing", id: "crown" });

    game.play({ kind: "done" });
    await settle();

    expect(tile(/^Monocle/)).toHaveAccessibleName("Monocle, Fancy");
  });

  it("names a tile without its styles while a request stays and Hint is off, as it is at first", async () => {
    const { game, settle } = await renderShelves(
      open({ kind: "dressingRoom", part: "glasses" }),
    );

    game.play({ kind: "visit", visit: "request:first-customer" });
    await settle();

    expect(tile(/^Round glasses/)).toHaveAccessibleName("Round glasses");
  });

  it("names a tile with its styles as Hint is turned on while a request stays", async () => {
    const { game, settle } = await renderShelves(
      open({ kind: "dressingRoom", part: "glasses" }),
    );
    game.play({ kind: "visit", visit: "request:first-customer" });

    TestBed.inject(SettingsService).update({ hints: true });
    await settle();

    expect(tile(/^Round glasses/)).toHaveAccessibleName(
      "Round glasses, Cozy, Fancy",
    );
  });

  it("names a tile without its styles while no visit is in play, though Hint is on", async () => {
    const { settle } = await renderShelves(
      open({ kind: "dressingRoom", part: "glasses" }),
    );

    TestBed.inject(SettingsService).update({ hints: true });
    await settle();

    expect(tile(/^Round glasses/)).toHaveAccessibleName("Round glasses");
  });

  it("puts a gift on at its tile once its request has a star", async () => {
    const { game } = await renderShelves({
      ...open({ kind: "dressingRoom", part: "glasses" }),
      progress: { stars: { "request:first-customer": 1 }, woven: undefined },
    });

    await userEvent.click(tile("Monocle"));

    expect(game.game().look.glasses).toEqual({ id: "monocle" });
  });

  it("puts a thing on at its tile", async () => {
    const { game } = await renderShelves();

    await userEvent.click(tile("Crown"));

    expect(game.game().look.hat).toEqual({ id: "crown" });
  });

  it("takes a thing off at Nothing", async () => {
    const { game } = await renderShelves(
      wearing(lookOf({ hat: "crown" }), "hat"),
    );

    await userEvent.click(tile("Nothing"));

    expect(game.game().look.hat).toBeUndefined();
  });

  it("refuses a tile not yet owned, leaving the look as it was", async () => {
    const { game } = await renderShelves();

    await userEvent.click(tile(/^Nightcap/));

    expect(game.game().look).toEqual(lookOf({}));
    expect(game.lastPlayed()?.change).toEqual({
      kind: "refused",
      refusal: { why: "locked" },
    });
  });

  it.each([
    ["the fur's cut", lookOf({ cut: "curly" }), "cut", "Spiky"],
    ["the fur's dye", lookOf({ dye: "gold" }), "dye", "Teal"],
    ["the fur's charge", lookOf({}), "charge", "Frizzy"],
    ["a backdrop", lookOf({}), "backdrop", "Beach"],
  ] as const)("plays %s at its tile", async (_, look, part, name) => {
    const { game } = await renderShelves(wearing(look, part));
    const was = game.game().look;

    await userEvent.click(tile(name));

    expect(game.game().look).not.toEqual(was);
  });

  it("plays a room as a backdrop at its tile, on the shelf's second page", async () => {
    const { game, settle } = await renderShelves(
      open({ kind: "dressingRoom", part: "backdrop" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    await settle();

    await userEvent.click(tile("Bedroom"));

    expect(game.game().look.backdrop).toBe("room:bedroom");
  });

  it("sounds a page turned through the game, beside the moment playing", async () => {
    const { game } = await renderShelves(
      open({ kind: "dressingRoom", part: "backdrop" }),
    );
    await TestBed.inject(ViewKitService).arrived;

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(game.aside()?.cues).toEqual([
      { kind: "play", atMs: 0, sound: "page" },
    ]);
  });

  it("hands the game the place on the stage a tile lies, which a thing put on flies from", async () => {
    const tileAt = vi.fn<TileAt>(() => [-120, 340]);
    const { game } = await renderShelves({}, tileAt);
    const played = vi.spyOn(game, "play");
    vi.spyOn(tile("Crown"), "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 600, 84, 84),
    );

    await userEvent.click(tile("Crown"));

    expect(tileAt).toHaveBeenCalledWith(142, 642);
    expect(played).toHaveBeenCalledWith(
      { kind: "thing", id: "crown" },
      [-120, 340],
    );
  });

  describe("dragging a tile (C21)", () => {
    it("puts its thing on, let go on the fuzzball, flying from where it was let go", async () => {
      const tileAt = vi.fn<TileAt>(() => [-120, 340]);
      const { game, settle } = await renderShelves(
        {},
        tileAt,
        () => () => true,
      );
      await picturesShown(settle);
      const played = vi.spyOn(game, "play");

      dragTile("Crown", 200, 50);

      expect(tileAt).toHaveBeenCalledWith(200, 50);
      expect(played).toHaveBeenCalledWith(
        { kind: "thing", id: "crown" },
        [-120, 340],
      );
    });

    it("lifts the picture of a thing's tile in the dressing room", async () => {
      const { settle } = await renderShelves({}, undefined, () => () => true);
      await picturesShown(settle);

      pressAndMove("Crown");

      expect(TestBed.inject(TileDragService).lifted()?.picture).toBe(
        within(tile("Crown")).getByRole("presentation").getAttribute("src"),
      );
    });

    it("leaves the look as it was, let go anywhere else", async () => {
      const { game, settle } = await renderShelves(
        {},
        undefined,
        () => () => false,
      );
      await picturesShown(settle);

      dragTile("Crown", 200, 50);

      expect(game.game().look).toEqual(lookOf({}));
    });

    it.each([
      ["worn", wearing(lookOf({ hat: "crown" }), "hat"), "Crown"],
      ["a gift to come", {}, /^Nightcap/],
      [
        "on a kept part",
        {
          ...wearing(lookOf({ hat: "witchHat" }), "hat"),
          visit: {
            visit: "request:my-lucky-hat",
            arrived: lookOf({ hat: "witchHat" }),
          },
        },
        "Beanie",
      ],
    ] as const)(
      "lifts nothing from a tile %s, its tap its only answer",
      async (_, game, name) => {
        const { settle } = await renderShelves(
          game,
          undefined,
          () => () => true,
        );
        await picturesShown(settle);

        pressAndMove(name);

        expect(TestBed.inject(TileDragService).lifted()).toBeNull();
      },
    );

    it("lifts a tile's picture under the next finger once it is made, though a finger pressed the tile before it was", async () => {
      let arrive: (kit: ViewKit) => void = () => undefined;
      const held = new Promise<ViewKit>((resolve) => {
        arrive = resolve;
      });
      TestBed.configureTestingModule({
        providers: [{ provide: LOAD_VIEW_KIT, useValue: () => held }],
      });
      const { settle } = await renderShelves({}, undefined, () => () => true);
      fireEvent.pointerDown(tile("Crown"), {
        pointerId: 1,
        pointerType: "touch",
        button: 0,
      });
      arrive(VIEW_KIT);
      await picturesShown(settle);
      const picture = within(tile("Crown")).getByRole("presentation");

      fireEvent.pointerDown(picture, {
        pointerId: 2,
        pointerType: "touch",
        button: 0,
      });
      fireEvent.pointerMove(window, {
        pointerId: 2,
        pointerType: "touch",
        clientX: LIFT_CSS_PX + 1,
        clientY: 0,
      });

      expect(TestBed.inject(TileDragService).lifted()?.picture).toBe(
        picture.getAttribute("src"),
      );
    });

    it("lifts nothing from a room's tile, a room's things standing in their spots", async () => {
      const { settle } = await renderShelves(
        { place: { kind: "room", room: "parlor", part: "rug" } },
        undefined,
        () => () => true,
      );
      await picturesShown(settle);
      await vi.waitFor(() => {
        expect(TestBed.inject(HouseArtService).art()).not.toBeNull();
      }, CHUNK_WAIT);
      await settle();

      pressAndMove(/^Round rug/);

      expect(TestBed.inject(TileDragService).lifted()).toBeNull();
    });

    it("has a finger drag a tile in the dressing room, rather than scroll the shelves", async () => {
      const { host } = await renderShelves();

      expect(host.style.getPropertyValue("--shelf-tile-touch")).toBe("none");
    });

    it("lets a finger scroll the shelves up and down where they run taller than the room the page leaves them", async () => {
      const { host, game, settle } = await renderShelves();
      Object.defineProperties(host, {
        scrollHeight: { value: 318, configurable: true },
        clientHeight: { value: 248, configurable: true },
      });

      game.play({ kind: "shelf", part: "glasses" });
      await settle();

      expect(host.style.getPropertyValue("--shelf-tile-touch")).toBe("pan-y");
    });

    it("leaves a finger moved up a tile to the shelves where they scroll, lifting nothing", async () => {
      const { host, game, settle } = await renderShelves();
      Object.defineProperties(host, {
        scrollHeight: { value: 318, configurable: true },
        clientHeight: { value: 248, configurable: true },
      });
      game.play({ kind: "shelf", part: "glasses" });
      await settle();
      const picture = within(tile(/^Round glasses/)).getByRole("presentation");

      fireEvent.pointerDown(picture, {
        pointerId: 1,
        pointerType: "touch",
        button: 0,
      });
      fireEvent.pointerMove(window, {
        pointerId: 1,
        pointerType: "touch",
        clientX: 0,
        clientY: -(LIFT_CSS_PX + 4),
      });

      expect(TestBed.inject(TileDragService).lifted()).toBeNull();
    });

    it("reads that the shelves scroll as they change size, though no tile changes", async () => {
      const { host, settle } = await renderShelves();
      Object.defineProperties(host, {
        scrollHeight: { value: 318, configurable: true },
        clientHeight: { value: 248, configurable: true },
      });

      resize(host, ROOM.width, ROOM.height - 70);
      await settle();

      expect(host.style.getPropertyValue("--shelf-tile-touch")).toBe("pan-y");
    });

    it("leaves a finger on a room's tile to the browser", async () => {
      const { host } = await renderShelves({
        place: { kind: "room", room: "parlor", part: "rug" },
      });

      expect(host.style.getPropertyValue("--shelf-tile-touch")).toBe("");
    });
  });

  it("says what the open slot has on, and its styles", async () => {
    await renderShelves(wearing(lookOf({ hat: "beanie" }), "hat"));

    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent.replace(/\s+/g, " ").trim() ===
            "Beanie Cozy, Sporty",
      ),
    ).toBeInTheDocument();
  });

  it("says Nothing on over a bare slot's shelf", async () => {
    await renderShelves();

    expect(screen.getByText("Nothing on")).toBeInTheDocument();
  });

  it("names the dye in use where the open shelf has something on", async () => {
    await renderShelves(
      wearing(lookOf({ hat: { id: "crown", dye: "teal" } }), "hat"),
    );

    expect(screen.getByText("Teal")).toBeInTheDocument();
  });

  it("checks the swatch of the dye in use, in a group named for what it dyes", async () => {
    const { settle } = await renderShelves(
      wearing(lookOf({ hat: { id: "crown", dye: "teal" } }), "hat"),
    );
    await TestBed.inject(ViewKitService).arrived;
    await settle();

    expect(
      within(screen.getByRole("radiogroup", { name: "Crown color" })).getByRole(
        "radio",
        { name: "Teal" },
      ),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("dyes what the shelf has on at a swatch", async () => {
    const { game, settle } = await renderShelves(
      wearing(lookOf({ hat: "beanie" }), "hat"),
    );
    await TestBed.inject(ViewKitService).arrived;
    await settle();

    await userEvent.click(screen.getByRole("radio", { name: "Lime" }));

    expect(game.game().look.hat).toEqual({ id: "beanie", dye: "lime" });
  });

  it("dyes the pattern's second color at a swatch on the pattern's shelf", async () => {
    const { game, settle } = await renderShelves(
      wearing(lookOf({ pattern: "spots" }), "pattern"),
    );
    await TestBed.inject(ViewKitService).arrived;
    await settle();

    await userEvent.click(
      within(
        screen.getByRole("radiogroup", { name: "Pattern color" }),
      ).getByRole("radio", { name: "Gold" }),
    );

    expect(game.game().look.second).toBe("gold");
  });

  it("shows no swatch while the view's parts, whose colors they show, load", async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) },
      ],
    });
    await renderShelves(wearing(lookOf({ hat: "beanie" }), "hat"));

    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  });

  it("says the open part's line where its tab shows its parts", async () => {
    await renderShelves(wearing(lookOf({ cut: "curly" }), "cut"));

    expect(screen.getByText("8 big curls.")).toBeInTheDocument();
  });

  it("counts the clingers in the fur", async () => {
    await renderShelves(
      wearing(lookOf({ clingers: ["daisy", "star"] }), "clingers"),
    );

    expect(screen.getByText("2 of 8 in the fur")).toBeInTheDocument();
  });

  it("shakes every clinger off at Shake off", async () => {
    const { game } = await renderShelves(
      wearing(lookOf({ clingers: ["daisy", "star"] }), "clingers"),
    );

    await userEvent.click(screen.getByRole("button", { name: "Shake off" }));

    expect(game.game().look.clingers).toEqual([]);
  });

  it("moves the focus to the first tile as Shake off leaves the page where no tile has had it", async () => {
    await renderShelves(
      wearing(lookOf({ clingers: ["daisy", "star"] }), "clingers"),
    );
    screen.getByRole("button", { name: "Shake off" }).focus();

    await userEvent.keyboard("{Enter}");

    expect(tiles()[0]).toHaveFocus();
  });

  it("moves the focus to the tile the tiles' stop rests on as Shake off, pressed from the keys, leaves the page", async () => {
    await renderShelves(
      wearing(lookOf({ clingers: ["daisy", "star"] }), "clingers"),
    );
    tiles()[0]?.focus();
    await userEvent.keyboard("{ArrowRight}");
    screen.getByRole("button", { name: "Shake off" }).focus();

    await userEvent.keyboard("{Enter}");

    expect(tiles()[1]).toHaveFocus();
  });

  it("leaves the focus be as Shake off is pressed without it", async () => {
    await renderShelves(
      wearing(lookOf({ clingers: ["daisy", "star"] }), "clingers"),
    );

    // A click from user-event focuses the button first, as a mouse does.
    fireEvent.click(screen.getByRole("button", { name: "Shake off" }));

    expect(document.body).toHaveFocus();
  });

  it("offers no Shake off while no clinger is in the fur", async () => {
    await renderShelves(open({ kind: "dressingRoom", part: "clingers" }));

    expect(
      screen.queryByRole("button", { name: "Shake off" }),
    ).not.toBeInTheDocument();
  });

  it("opens the hats' shelf while the player is out of the dressing room", async () => {
    await renderShelves({ place: { kind: "frontDoor" } });

    expect(screen.getByRole("tab", { name: "Hats" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("keeps the shelf open as it was under the house card opened over the dressing room", async () => {
    await renderShelves({
      place: {
        kind: "houseCard",
        over: { kind: "dressingRoom", part: "neck" },
      },
    });

    expect(screen.getByRole("tab", { name: "Neck" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("lays a page out as the room it is given fits, a row of the phone's 4 where it fits 1", async () => {
    const { host, settle } = await renderShelves();

    resize(host, 366, 160);
    await settle();

    expect(tiles()).toHaveLength(4);
  });

  it("keeps the page as it is where the room changes by less than a tile", async () => {
    const { host, settle } = await renderShelves();

    resize(host, ROOM.width + 4, ROOM.height + 4);
    await settle();

    expect(tiles()).toHaveLength(8);
  });

  it("lays a page in as many columns as the page asks for at the fewest", async () => {
    const { host, settle } = await renderShelves();
    host.style.setProperty("--least-columns", "4");

    resize(host, 296, 130);
    await settle();

    expect(tiles()).toHaveLength(4);
  });

  it("lays a page's tiles smaller in a room too short for a row of them, as a phone on its side's", async () => {
    const { host, settle } = await renderShelves();

    resize(host, 308, 122);
    await settle();

    expect(tiles()).toHaveLength(5);
  });

  it("keeps the tiles as large as the page asks however short its room", async () => {
    const { host, settle } = await renderShelves();
    host.style.setProperty("--least-columns", "4");
    host.style.setProperty("--least-tile", "72px");

    resize(host, 312, 80);
    await settle();

    expect(tiles()).toHaveLength(4);
  });

  it("lays a second row where the gap the page asks for over the tiles leaves room for it", async () => {
    const { host, settle } = await renderShelves();
    host.style.setProperty("--shelf-gap", "4px");

    resize(host, 366, 229);
    await settle();

    expect(tiles()).toHaveLength(8);
  });

  it("lays its first page out for the room it first renders in, before the browser paints and any resize is reported, so its tiles never move as the page loads", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element): DOMRect {
        return this.localName === "app-shelves"
          ? new DOMRect(0, 0, 308, 680)
          : new DOMRect();
      },
    );
    paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);

    const { fixture } = await render("<app-shelves />", {
      imports: [ShelvesComponent],
    });
    await fixture.whenStable();

    expect(tiles()).toHaveLength(12);
  });

  it("lays a page out as the room it is given fits, 3 by 4 at the desk's", async () => {
    const { host, settle } = await renderShelves();

    resize(host, 308, 680);
    await settle();

    expect(tiles()).toHaveLength(12);
  });

  describe("with a request in play that keeps its hat", () => {
    /** The request that keeps its witch hat, in play as it arrived, its hats' shelf open. */
    const LUCKY: Partial<Game> = {
      ...wearing(lookOf({ hat: "witchHat" }), "hat"),
      visit: {
        visit: "request:my-lucky-hat",
        arrived: lookOf({ hat: "witchHat" }),
      },
    };

    it("locks the hats' tab", async () => {
      await renderShelves(LUCKY);

      expect(
        screen.getByRole("tab", { name: "Hats, locked" }),
      ).toBeInTheDocument();
    });

    it("leaves the other tabs open", async () => {
      await renderShelves(LUCKY);

      expect(screen.getByRole("tab", { name: "Glasses" })).toBeInTheDocument();
    });

    it("keeps the hat on at a hat's tile, which shakes and says so", async () => {
      const { game, settle } = await renderShelves(LUCKY);

      await userEvent.click(tile("Beanie"));
      await settle();

      expect(game.game().look.hat?.id).toBe("witchHat");
      expect(game.lastPlayed()?.change).toEqual({
        kind: "refused",
        refusal: { why: "kept", kept: "hat" },
      });
      expect(tile("Beanie")).toHaveAttribute("data-shake");
      expect(within(tile("Beanie")).getByText("Hat stays as is")).toBeVisible();
    });

    it("dims every tile on a kept part, Nothing too, and shakes Nothing as it is clicked", async () => {
      const { game, settle } = await renderShelves(LUCKY);

      expect(
        tiles().every((each) => each.getAttribute("aria-disabled") === "true"),
      ).toBe(true);

      await userEvent.click(tile("Nothing"));
      await settle();

      expect(game.game().look.hat?.id).toBe("witchHat");
      expect(game.lastPlayed()?.change).toEqual({
        kind: "refused",
        refusal: { why: "kept", kept: "hat" },
      });
      expect(tile("Nothing")).toHaveAttribute("data-shake");
      expect(
        within(tile("Nothing")).getByText("Hat stays as is"),
      ).toBeVisible();
    });

    it("names the kept tab's panel locked", async () => {
      await renderShelves(LUCKY);

      expect(
        screen.getByRole("tabpanel", { name: "Hats, locked" }),
      ).toBeInTheDocument();
    });

    it("locks a multi-part tab and each of its parts where every part is kept", async () => {
      await renderShelves({
        ...open({ kind: "dressingRoom", part: "cut" }),
        visit: {
          visit: "request:dont-touch-the-fur",
          arrived: lookOf({ cut: "tufts", dye: "orange" }),
        },
      });

      expect(tab("Fur, locked")).toBeInTheDocument();
      expect(tab("Cut, locked")).toBeInTheDocument();
      expect(
        screen.getByRole("tabpanel", { name: "Cut, locked" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("grid", { name: "Cut, locked" }),
      ).toBeInTheDocument();
    });

    it("says the request keeps its hat in place of the swatches, which would dye nothing", async () => {
      await renderShelves(LUCKY);

      expect(
        screen.getByText("This request keeps its hat."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    });

    it("names the hats' tiles locked", async () => {
      await renderShelves(LUCKY);

      expect(
        screen.getByRole("grid", { name: "Hats, locked" }),
      ).toBeInTheDocument();
    });

    it("opens every tab again once the request ends", async () => {
      const { game, settle } = await renderShelves(LUCKY);

      game.takeUp({ ...game.game(), visit: undefined });
      await settle();

      expect(screen.getByRole("tab", { name: "Hats" })).toBeInTheDocument();
    });
  });

  describe("in a room", () => {
    /** Returns the game in the parlor, a spot's shelf open. */
    function inParlor(part: SpotId): Partial<Game> {
      return { place: { kind: "room", room: "parlor", part } };
    }

    it("sets a room's tabs' words smaller, so Furniture fits its tab", async () => {
      const { host } = await renderShelves(inParlor("rug"));

      expect(host).toHaveClass("room-tabs");
    });

    it("stands a room's 7 tabs, the open spot's selected", async () => {
      await renderShelves(inParlor("rug"));

      expect(
        screen
          .getAllByRole("tab")
          .map((tab) => [
            tab.textContent.trim(),
            tab.getAttribute("aria-selected"),
          ]),
      ).toEqual([
        ["Walls", "false"],
        ["Rug", "true"],
        ["Window", "false"],
        ["Wall", "false"],
        ["Furniture", "false"],
        ["Corner", "false"],
        ["Above", "false"],
      ]);
    });

    it("opens a spot's shelf at its tab", async () => {
      const { game } = await renderShelves(inParlor("rug"));

      await userEvent.click(screen.getByRole("tab", { name: "Window" }));

      expect(game.game().place).toEqual({
        kind: "room",
        room: "parlor",
        part: "window",
      });
    });

    it("opens the floor's shelf beside the walls'", async () => {
      const { game } = await renderShelves(inParlor("walls"));

      await userEvent.click(screen.getByRole("tab", { name: "Floor" }));

      expect(game.game().place).toEqual({
        kind: "room",
        room: "parlor",
        part: "floor",
      });
    });

    it("unlocks the tile of a gift a guest's first star weaves, named with its style while the guest stays and Hint is on", async () => {
      const { game, settle } = await renderShelves(inParlor("rug"));
      TestBed.inject(SettingsService).update({ hints: true });
      game.play({ kind: "visit", visit: "guest:first-guest" });
      game.play({ kind: "spotShelf", spot: "rug" });
      game.play({ kind: "roomThing", id: "roundRug" });

      game.play({ kind: "done" });
      await settle();

      expect(tile(/^Flower rug/)).toHaveAccessibleName("Flower rug, Garden");
    });

    it("says over a bare spot's tiles that nothing is there", async () => {
      await renderShelves({
        ...inParlor("corner"),
        house: {
          ...NEW_HOUSE,
          parlor: decorOf({ walls: "paint", floor: "boards" }),
        },
      });

      expect(screen.getByText(NOTHING_HERE)).toBeInTheDocument();
    });

    it("shows the open spot's tiles, the thing in it pressed", async () => {
      await renderShelves(inParlor("rug"));

      expect(
        tiles()
          .slice(0, 4)
          .map((each) => [
            each.textContent.trim(),
            each.getAttribute("aria-pressed"),
          ]),
      ).toEqual([
        ["Nothing", "false"],
        ["Round rug", "false"],
        ["Braided rug", "true"],
        ["Striped runner", "false"],
      ]);
    });

    it("puts a thing in its spot at its tile", async () => {
      const { game } = await renderShelves(inParlor("rug"));

      await userEvent.click(tile("Striped runner"));

      expect(game.game().house.parlor.rug).toEqual({ id: "runner" });
    });

    it("takes the thing out of its spot at its tile again", async () => {
      const { game } = await renderShelves(inParlor("rug"));

      await userEvent.click(tile("Braided rug"));

      expect(game.game().house.parlor.rug).toBeUndefined();
    });

    it("keeps the walls at their tile again, as walls are never bare", async () => {
      const { game } = await renderShelves(inParlor("walls"));

      await userEvent.click(tile("Striped walls"));

      expect(game.game().house.parlor.walls).toEqual({ id: "stripes" });
    });

    it("dyes the thing in the open spot at a swatch", async () => {
      const { game } = await renderShelves(inParlor("rug"));
      await TestBed.inject(ViewKitService).arrived;

      await userEvent.click(screen.getByRole("radio", { name: "Lime" }));

      expect(game.game().house.parlor.rug).toEqual({
        id: "braided",
        dye: "lime",
      });
    });

    it("shows a thing's tile's picture once the house's drawings, which it asks for, arrive", async () => {
      const { settle } = await renderShelves(inParlor("rug"));
      await TestBed.inject(ViewKitService).arrived;
      await settle();
      const before = tile("Braided rug").querySelector("img");

      await vi.waitFor(() => {
        expect(TestBed.inject(HouseArtService).art()).not.toBeNull();
      }, CHUNK_WAIT);
      await settle();

      expect([
        before,
        tile("Braided rug").querySelector("img")?.getAttribute("src"),
      ]).toEqual([null, expect.stringMatching(/^data:image\/svg\+xml,/)]);
    });

    it("shows the room's under the house card opened over it", async () => {
      await renderShelves({
        place: {
          kind: "houseCard",
          over: { kind: "room", room: "parlor", part: "corner" },
        },
      });

      expect(
        screen.getByRole("tab", { name: "Corner", selected: true }),
      ).toBeInTheDocument();
    });
  });
});
