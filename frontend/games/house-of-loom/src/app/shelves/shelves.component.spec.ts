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
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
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

/** Returns the open part's tiles. */
function tiles(): HTMLElement[] {
  return within(screen.getByRole("grid")).getAllByRole("button");
}

/** Returns a tile by its thing's name. */
function tile(name: string | RegExp): HTMLElement {
  return within(screen.getByRole("grid")).getByRole("button", { name });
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

    expect(host.querySelector("app-shelf")).not.toHaveClass("room-tabs");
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
      expect(within(tile("Beanie")).getByText("Hat stays as is")).toBeVisible();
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

      expect(host.querySelector("app-shelf")).toHaveClass("room-tabs");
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
