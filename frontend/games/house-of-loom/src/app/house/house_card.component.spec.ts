import { TestBed } from "@angular/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { cssHex } from "@fz/phaser/color";
import { paintRoles } from "@fz/style/testing";
import { ThemeService } from "@fz/ui/theme";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Away, Game } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { BARE } from "../../rules/look/look";
import { LIANA_SAYS } from "../../rules/visits/liana_says";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { lookOf } from "../../testing/looks";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { StagePaletteService } from "../play/stage_palette.service";
import type { ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { HouseCardComponent } from "./house_card.component";

/** Describes the card rendered, and what a spec does with it. */
interface RenderedCard {
  readonly game: GameService;
  readonly kit: ViewKit;
  readonly settle: () => Promise<void>;
}

/** The parlor, its rug's shelf open. */
const PARLOR: Away = { kind: "room", room: "parlor", part: "rug" };

/** The dressing room, the neck's shelf open. */
const NECKS: Away = { kind: "dressingRoom", part: "neck" };

/** The first request, in play, as it arrived. */
const FIRST_IN_PLAY = {
  visit: "request:first-customer",
  arrived: BARE,
} as const satisfies Game["visit"];

/** Renders the card on a page painted in a dark palette, the view's parts arrived, the game begun, with any of it given, and the card opened over the place given, or none. */
async function renderCard(
  over?: Away,
  game: Partial<Game> = {},
): Promise<RenderedCard> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(HouseCardComponent);
  const service = TestBed.inject(GameService);
  service.takeUp({
    ...gameBegun(NEW_HOUSE),
    ...game,
    place:
      over === undefined ? { kind: "houseCard" } : { kind: "houseCard", over },
  });
  const kit = await TestBed.inject(ViewKitService).arrived;
  await fixture.whenStable();
  return { game: service, kit, settle: () => fixture.whenStable() };
}

/** Returns the open card. */
function card(): HTMLElement {
  return screen.getByRole("dialog", { name: "The house" });
}

/** Returns a button on the card, a place's tile or Close, by its name. */
function button(name: string): HTMLElement {
  return within(card()).getByRole("button", { name });
}

/** Returns the picture on a place's tile, or null where it shows none. */
function pictureOn(tile: HTMLElement): string | null {
  return tile.querySelector("img")?.getAttribute("src") ?? null;
}

/** Returns the stage's colors in the palette in use. */
function paletteOf(
  kit: ViewKit,
): ReturnType<ReturnType<StagePaletteService["paletteOf"]>> {
  return TestBed.inject(StagePaletteService).paletteOf(kit)();
}

/** Returns Liana's picture on the card, or null while it is made. */
function lianasPicture(): string | null {
  return card().querySelector(".liana img")?.getAttribute("src") ?? null;
}

/** Returns Liana's pictures on the card in the mode in use. */
function lianaPictures(
  kit: ViewKit,
): ReturnType<ViewKit["HOUSE_CARD"]["liana"]> {
  return kit.HOUSE_CARD.liana(TestBed.inject(ThemeService).mode());
}

/** Renders the card, as {@link renderCard} does, on timers a spec moves on itself, with Less motion on or off, the game's random drawing 0 each time, so each wait Liana takes is the least she may. */
async function renderCardMoving(lessMotion: boolean): Promise<RenderedCard> {
  vi.useFakeTimers({
    toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout"],
  });
  TestBed.configureTestingModule({
    providers: [{ provide: GAME_RANDOM, useValue: () => 0 }],
  });
  const rendered = await renderCard();
  TestBed.inject(SettingsService).update({ lessMotion });
  TestBed.tick();
  return rendered;
}

/** Moves the timers on, and has the card show where they leave it. */
function after(ms: number): void {
  vi.advanceTimersByTime(ms);
  TestBed.tick();
}

/** Waits for the house's drawings, which the card asks for as it opens. */
async function houseArtArrived(): Promise<
  NonNullable<ReturnType<HouseArtService["art"]>>
> {
  const house = TestBed.inject(HouseArtService);
  await vi.waitFor(() => {
    expect(house.art()).not.toBeNull();
  }, CHUNK_WAIT);
  const art = house.art();
  if (art === null) throw new Error("The house's drawings never arrived.");
  return art;
}

describe("HouseCardComponent", () => {
  it("shows nothing while the player is away from the card", async () => {
    await render(HouseCardComponent);

    expect(
      screen.queryByRole("dialog", { name: "The house" }),
    ).not.toBeInTheDocument();
  });

  it("opens at the house card, Liana's line saying what it is about", async () => {
    await renderCard();

    expect(card()).toHaveAccessibleDescription(LIANA_SAYS.rooms);
  });

  it("says Liana's line for how far the game has come", async () => {
    await renderCard(undefined, {
      progress: { stars: { "request:first-customer": 2 }, woven: undefined },
    });

    expect(card()).toHaveAccessibleDescription(LIANA_SAYS.waiting);
  });

  it("has Liana tell of the gift a visit's first star wove since the card was last shown", async () => {
    const { game, settle } = await renderCard();
    game.play({ kind: "visit", visit: "request:first-customer" });
    game.play({ kind: "thing", id: "crown" });
    game.play({ kind: "done" });

    game.play({ kind: "house" });
    await settle();

    expect(card()).toHaveAccessibleDescription(
      "New off my loom: monocle. Try it!",
    );
  });

  it("has Liana move on from the gift once the card has been left", async () => {
    const { game, settle } = await renderCard(NECKS, {
      progress: {
        stars: { "request:first-customer": 1 },
        woven: { kind: "item", id: "monocle", name: "Monocle" },
      },
    });
    await userEvent.click(button("Close"));

    game.play({ kind: "house" });
    await settle();

    expect(card()).toHaveAccessibleDescription(LIANA_SAYS.waiting);
  });

  it("shows a tile to go to each place in the house, then Close", async () => {
    await renderCard();

    expect(within(card()).getAllByRole("button")).toEqual(
      [
        "Loom room",
        "Guest room",
        "Bedroom",
        "Dressing room",
        "Bath",
        "Parlor",
        "Front door",
        "Kitchen",
        "Close",
      ].map((name) => within(card()).getByRole("button", { name })),
    );
  });

  it("says the stars the game has earned at the front door", async () => {
    await renderCard(undefined, {
      progress: { stars: { "request:first-customer": 2 }, woven: undefined },
    });

    expect(within(card()).getByText("2 stars")).toBeInTheDocument();
  });

  it("lays the stars on the front door's mat, where its picture draws the mat", async () => {
    const { kit } = await renderCard();

    const mat = card().querySelector<HTMLElement>(".mat");
    const { x, y, width, height } = kit.HOUSE_CARD.mat;
    expect({
      left: mat?.style.left,
      top: mat?.style.top,
      width: mat?.style.width,
      height: mat?.style.height,
    }).toEqual({
      left: `${String(x * 100)}%`,
      top: `${String(y * 100)}%`,
      width: `${String(width * 100)}%`,
      height: `${String(height * 100)}%`,
    });
  });

  it("rings the front door's tile in its bell's Gold, rimmed in its dark shade, as the first place to play, and no other", async () => {
    const { kit } = await renderCard();

    const ringed = within(card())
      .getAllByRole("button")
      .filter((tile) => tile.classList.contains("ringed"));
    const { ring, rim } = kit.HOUSE_CARD.doorRing(paletteOf(kit));
    expect(
      ringed.map((tile) => [
        tile.querySelector(".name")?.textContent.trim(),
        tile.style.getPropertyValue("--ring"),
        tile.style.getPropertyValue("--ring-rim"),
      ]),
    ).toEqual([["Front door", ring, rim]]);
  });

  it("draws the front door's tile with its bell apart, its clapper over it as the door lays them, turning about the bell's crown", async () => {
    const { kit } = await renderCard();

    const door = button("Front door");
    const {
      door: picture,
      bell,
      clapper,
    } = kit.HOUSE_CARD.ringingDoor(paletteOf(kit));
    const { x, y } = kit.HOUSE_CARD.bellTurnsAt;
    expect({
      picture: pictureOn(door),
      bell: [...door.querySelectorAll(".bell img")].map((img) =>
        img.getAttribute("src"),
      ),
      turnsAt: door.style.getPropertyValue("--bell-turns-at"),
    }).toEqual({
      picture,
      bell: [bell, clapper],
      turnsAt: `${String(x * 100)}% ${String(y * 100)}%`,
    });
  });

  it("shows Liana at rest with her eyes open, her picture reaching past her square so her braids aren't cut off", async () => {
    const { kit } = await renderCard();

    expect({
      picture: lianasPicture(),
      reach: card()
        .querySelector<HTMLElement>(".liana")
        ?.style.getPropertyValue("--liana-reach"),
    }).toEqual({
      picture: lianaPictures(kit).rest,
      reach: String(kit.HOUSE_CARD.lianaReach),
    });
  });

  describe("Liana moving", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("has her blink now and then, her eyes shut a moment", async () => {
      const { kit } = await renderCardMoving(true);
      const { blink } = kit.HOUSE_CARD.lianaMoves;
      const pictures = lianaPictures(kit);

      after(blink.everyMs.least);
      const blinking = lianasPicture();
      after(blink.forMs);

      expect([blinking, lianasPicture()]).toEqual([
        pictures.blink,
        pictures.rest,
      ]);
    });

    it("has her wobble soon after the card opens, a frame at a time, where motion is allowed", async () => {
      const { kit } = await renderCardMoving(false);
      const { wobble } = kit.HOUSE_CARD.lianaMoves;
      const pictures = lianaPictures(kit);

      after(wobble.firstMs);
      const first = lianasPicture();
      after(1000 / wobble.fps);

      expect([first, lianasPicture()]).toEqual(pictures.wobble.slice(0, 2));
    });

    it("keeps her from wobbling with Less motion on", async () => {
      const { kit } = await renderCardMoving(true);

      after(kit.HOUSE_CARD.lianaMoves.wobble.firstMs);

      expect(lianasPicture()).toBe(lianaPictures(kit).rest);
    });

    it("shows her at rest again as the card opens anew", async () => {
      const { kit, game } = await renderCardMoving(false);
      after(kit.HOUSE_CARD.lianaMoves.wobble.firstMs);

      game.play({ kind: "close" });
      TestBed.tick();
      game.play({ kind: "house" });
      TestBed.tick();

      expect(lianasPicture()).toBe(lianaPictures(kit).rest);
    });
  });

  it("draws the house's cutaway behind its tiles, in the palette in use, as an image of its own", async () => {
    const { kit } = await renderCard();

    const cutaway =
      card().querySelector<HTMLElement>(".house")?.style.backgroundImage;
    expect({
      image: cutaway?.startsWith('url("data:image/svg+xml,'),
      cutaway,
    }).toEqual({
      image: true,
      cutaway: kit.HOUSE_CARD.cutaway(paletteOf(kit)),
    });
  });

  it("marks the room it was opened over as where the player is", async () => {
    await renderCard(PARLOR);

    expect(
      within(card())
        .getAllByRole("button")
        .filter((button) => button.getAttribute("aria-current") === "location")
        .map((button) => button.textContent.trim()),
    ).toEqual(["Parlor"]);
  });

  it("goes into a room at its tile", async () => {
    const { game, settle } = await renderCard();

    await userEvent.click(button("Kitchen"));
    await settle();

    expect(game.game().place).toMatchObject({ kind: "room", room: "kitchen" });
  });

  it("goes to the dressing room at its tile", async () => {
    const { game, settle } = await renderCard(PARLOR);

    await userEvent.click(button("Dressing room"));
    await settle();

    expect(game.game().place).toEqual({ kind: "dressingRoom", part: "hat" });
  });

  it("goes back where it was opened at the tile of the room the player is in, its Undo kept", async () => {
    const { game, settle } = await renderCard(PARLOR);
    const undo = game.game().undo;

    await userEvent.click(button("Parlor"));
    await settle();

    expect([game.game().place, game.game().undo]).toEqual([PARLOR, undo]);
  });

  it("goes to the front door at its tile, over the place it was opened over", async () => {
    const { game, settle } = await renderCard(PARLOR);

    await userEvent.click(button("Front door"));
    await settle();

    expect(game.game().place).toEqual({ kind: "frontDoor", over: PARLOR });
  });

  it("goes to the front door at its tile while a visit is in play there, the visit kept", async () => {
    const { game, settle } = await renderCard(NECKS, { visit: FIRST_IN_PLAY });

    await userEvent.click(button("Front door"));
    await settle();

    expect([game.game().place, game.game().visit]).toEqual([
      { kind: "frontDoor", over: NECKS },
      FIRST_IN_PLAY,
    ]);
  });

  it("goes back where it was opened at Close", async () => {
    const { game, settle } = await renderCard(PARLOR);

    await userEvent.click(button("Close"));
    await settle();

    expect([game.game().place, screen.queryByRole("dialog")]).toEqual([
      PARLOR,
      null,
    ]);
  });

  it("goes back where it was opened at Esc", async () => {
    const { game, settle } = await renderCard(PARLOR);

    await userEvent.keyboard("{Escape}");
    await settle();

    expect(game.game().place).toEqual(PARLOR);
  });

  it("draws the dressing room's tile as the fuzzball is dressed", async () => {
    const look = lookOf({ hat: "crown" });
    const { kit } = await renderCard(undefined, { look });

    expect(pictureOn(button("Dressing room"))).toBe(
      kit.HOUSE_CARD.dressed(
        look,
        NEW_HOUSE,
        paletteOf(kit),
        kit.FEEL,
        undefined,
      ),
    );
  });

  it("draws the dressing room's tile of a fuzzball standing in a room once the house's drawings arrive", async () => {
    const look = lookOf({ backdrop: "room:parlor" });
    const { kit, settle } = await renderCard(undefined, { look });
    const before = pictureOn(button("Dressing room"));

    const art = await houseArtArrived();
    await settle();

    expect([before, pictureOn(button("Dressing room"))]).toEqual([
      null,
      kit.HOUSE_CARD.dressed(look, NEW_HOUSE, paletteOf(kit), kit.FEEL, art),
    ]);
  });

  it("draws a room's tile as it is decorated once the house's drawings, which it asks for as it opens, arrive", async () => {
    const { kit, settle } = await renderCard();
    const before = pictureOn(button("Parlor"));

    const art = await houseArtArrived();
    await settle();

    expect([before, pictureOn(button("Parlor"))]).toEqual([
      null,
      kit.HOUSE_CARD.room(NEW_HOUSE.parlor, paletteOf(kit), art),
    ]);
  });

  it("sews the card in Liana's berry, in the palette's colors", async () => {
    const { kit } = await renderCard();

    // The felt patch the dialog holds, which wears the thread's colors.
    const felt = card().firstElementChild as HTMLElement;
    const { stitch, felt: cloth, tint } = kit.HOUSE_CARD.thread(paletteOf(kit));
    expect({
      thread: felt.style.getPropertyValue("--thread"),
      threadFelt: felt.style.getPropertyValue("--thread-felt"),
      threadTint: felt.style.getPropertyValue("--thread-tint"),
    }).toEqual({
      thread: cssHex(stitch),
      threadFelt: cssHex(cloth),
      threadTint: cssHex(tint),
    });
  });
});
