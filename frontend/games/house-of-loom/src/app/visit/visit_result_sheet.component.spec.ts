import { TestBed } from "@angular/core/testing";
import { NOW } from "@fz/game-ui/stopwatch";
import { cssHex } from "@fz/phaser/color";
import { paintRoles } from "@fz/style/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game, Progress } from "../../rules/game/game";
import type { RoomThingId } from "../../rules/catalog/room_things";
import { ROOMS } from "../../rules/catalog/rooms";
import type { ThingId } from "../../rules/catalog/wardrobe";
import { GUEST_ROOM } from "../../rules/house/guest_room";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Stars } from "../../rules/judge/judged";
import { BARE } from "../../rules/look/look";
import { type VisitKey, keyOf } from "../../rules/visits/visit";
import { GUESTS } from "../../rules/visits/guests";
import { NO_PROGRESS } from "../../rules/visits/progress";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import type { CardShown } from "../../view/moment/moment";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { VisitResultSheetComponent } from "./visit_result_sheet.component";

/** What the first request is granted by: a hat, glasses and something for the neck. */
const EVERY_WISH: readonly ThingId[] = ["crown", "roundSpecs", "scarf"];

/** What a picture drawn in the page is read from: an SVG of its own. */
const DRAWN = "data:image/svg+xml";

/** Returns progress with stars already earned from the first request. */
function starred(stars: Stars): Progress {
  return { ...NO_PROGRESS, stars: { "request:first-customer": stars } };
}

/** Describes the result rendered: the game it shows, and its host. */
interface RenderedResult {
  readonly game: GameService;
  readonly host: HTMLElement;
}

/** The time on the game's clock, in milliseconds, which moves only as a spec lets time pass. */
let clockMs = 0;

/** Renders the result on a page painted in a dark palette, the view's parts arrived unless a spec holds them, in full motion, the game begun at the front door with any of it given, and time faked from then on, the game's clock at 0 until time passes. */
async function renderResult(
  game: Partial<Game> = {},
  kit: "arrived" | "loading" = "arrived",
): Promise<RenderedResult> {
  clockMs = 0;
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(VisitResultSheetComponent, {
    providers: [
      { provide: NOW, useValue: () => clockMs },
      ...(kit === "loading"
        ? [{ provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) }]
        : []),
    ],
  });
  TestBed.inject(SettingsService).update({ lessMotion: false });
  const service = TestBed.inject(GameService);
  service.takeUp({
    ...gameBegun(NEW_HOUSE),
    place: { kind: "frontDoor" },
    ...game,
  });
  if (kit === "arrived") await TestBed.inject(ViewKitService).arrived;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  TestBed.tick();
  return { game: service, host: fixture.nativeElement as HTMLElement };
}

/** Begins a request, dresses its visitor in what is given, and presses Done, letting the page hear of it. */
function doneIn(
  game: GameService,
  visit: VisitKey,
  wearing: readonly ThingId[],
): void {
  game.play({ kind: "visit", visit });
  for (const id of wearing) game.play({ kind: "thing", id });
  game.play({ kind: "done" });
  TestBed.tick();
}

/** Returns the card Done's moment shows, failing where it shows none. */
function cardOf(game: GameService): CardShown {
  const card = game.lastPlayed()?.moment?.card;
  if (card === undefined) throw new Error("Done's moment shows no card");
  return card;
}

/** Lets time pass, on the game's clock too, and the page answer it. */
function pass(ms: number): void {
  clockMs += ms;
  vi.advanceTimersByTime(ms);
  TestBed.tick();
}

/** Returns the result where it shows, or null. */
function result(): HTMLElement | null {
  return screen.queryByRole("dialog");
}

/** Returns the result, failing where it doesn't show. */
function shownResult(): HTMLElement {
  return screen.getByRole("dialog");
}

/** Returns how many of the result's stars are lit. */
function litStars(): number {
  return shownResult().querySelectorAll('[data-lit="true"]').length;
}

/** Returns the result's buttons' names, in order. */
function buttons(): string[] {
  return within(shownResult())
    .getAllByRole("button")
    .map((button) => button.textContent.trim());
}

/** Begins the first request, grants its hat and presses Done, then lets the result rise. */
async function oneStar(): Promise<GameService> {
  const { game } = await renderResult();
  doneIn(game, "request:first-customer", ["crown"]);
  pass(cardOf(game).fromMs);
  return game;
}

/** Presses one of the result's buttons, by its name, in real time, as user-event waits on it, and lets the page answer. */
async function press(name: string): Promise<void> {
  vi.useRealTimers();
  await userEvent.click(within(shownResult()).getByRole("button", { name }));
  TestBed.tick();
}

afterEach(() => {
  vi.useRealTimers();
});

describe("VisitResultSheetComponent", () => {
  it("shows no result before Done's moment has the card rise", async () => {
    const { game } = await renderResult();

    doneIn(game, "request:first-customer", ["crown"]);
    pass(cardOf(game).fromMs - 1);

    expect(result()).not.toBeInTheDocument();
  });

  it("raises the result as the card rises, its title by the wishes granted, under the request's number and name", async () => {
    await oneStar();

    expect(shownResult()).toHaveAccessibleName("1 wish granted");
    expect(shownResult()).toHaveAccessibleDescription(
      /^Request 1: First customer/u,
    );
  });

  it("raises the result at once with Less motion", async () => {
    const { game } = await renderResult();
    TestBed.inject(SettingsService).update({ lessMotion: true });

    doneIn(game, "request:first-customer", ["crown"]);
    pass(0);

    expect(result()).toBeVisible();
  });

  it("rises at once, its stars lit and no gift drawn, where the view's parts haven't arrived to play Done's moment", async () => {
    const { game } = await renderResult({}, "loading");

    doneIn(game, "request:first-customer", ["crown"]);
    pass(0);

    expect(shownResult()).toHaveAccessibleName("1 wish granted");
    expect([litStars(), within(shownResult()).queryByText(/Monocle/u)]).toEqual(
      [1, null],
    );
  });

  it("lights no star as the card rises", async () => {
    await oneStar();

    expect(litStars()).toBe(0);
  });

  it("lights each star as its sound plays", async () => {
    const { game } = await renderResult();
    doneIn(game, "request:first-customer", EVERY_WISH);
    const card = cardOf(game);

    pass(card.litMs[1] ?? Number.NaN);

    expect(litStars()).toBe(2);
  });

  it("shows no gift until it is off the loom", async () => {
    const game = await oneStar();

    pass((cardOf(game).giftMs ?? Number.NaN) - cardOf(game).fromMs - 1);

    expect(within(shownResult()).queryByText(/Monocle/u)).toBeNull();
  });

  it("shows the gift woven on a first star as New, with Liana's line where a wish isn't granted", async () => {
    const game = await oneStar();

    pass((cardOf(game).giftMs ?? Number.NaN) - cardOf(game).fromMs);

    const sheet = shownResult();
    expect(within(sheet).getByText("New: Monocle")).toBeVisible();
    expect(
      within(sheet).getByText("Thank you! Liana wove you this."),
    ).toBeVisible();
  });

  it("draws the gift as its tile is drawn, Liana's face in its corner", async () => {
    const game = await oneStar();

    pass((cardOf(game).giftMs ?? Number.NaN) - cardOf(game).fromMs);

    expect(
      within(shownResult())
        .getAllByRole("presentation")
        .map((picture) => picture.getAttribute("src")?.startsWith(DRAWN)),
    ).toEqual([true, true]);
  });

  it("draws a guest's gift, a room thing, once the house's drawings arrive", async () => {
    const { game } = await renderResult({
      place: { kind: "room", room: "guestRoom", part: "big" },
      visit: { visit: "guest:first-guest", arrived: BARE },
    });
    game.play({ kind: "roomThing", id: "bed" });
    game.play({ kind: "done" });
    TestBed.tick();

    pass(cardOf(game).giftMs ?? Number.NaN);

    await vi.waitFor(() => {
      TestBed.tick();
      expect(within(shownResult()).getByText("New: Flower rug")).toBeVisible();
    }, CHUNK_WAIT);
    expect(
      within(shownResult())
        .getAllByRole("presentation")
        .map((picture) => picture.getAttribute("src")?.startsWith(DRAWN)),
    ).toEqual([true, true]);
  });

  it("shows the gift with the visitor's thanks where every wish is granted", async () => {
    const { game } = await renderResult();
    doneIn(game, "request:first-customer", EVERY_WISH);

    pass(cardOf(game).giftMs ?? Number.NaN);

    expect(
      within(shownResult()).getByText(
        "I look like a new fuzzball! Liana wove you this. Look closely.",
      ),
    ).toBeVisible();
  });

  it("shows the gift as Yours where every wish is granted again", async () => {
    const { game } = await renderResult({ progress: starred(1) });
    doneIn(game, "request:first-customer", EVERY_WISH);

    pass(cardOf(game).giftMs ?? Number.NaN);

    expect(within(shownResult()).getByText("Yours: Monocle")).toBeVisible();
  });

  it("shows no gift where a request already starred has a wish not granted", async () => {
    const { game } = await renderResult({ progress: starred(1) });
    doneIn(game, "request:first-customer", ["crown"]);

    pass(cardOf(game).untilMs);

    expect(within(shownResult()).queryByText(/Monocle/u)).toBeNull();
  });

  it("offers the next request, or to keep dressing, where a star is earned", async () => {
    await oneStar();

    expect(buttons()).toEqual(["Next request", "Keep dressing"]);
  });

  it("offers to keep dressing, or to choose a request, where no star is earned", async () => {
    const { game } = await renderResult();

    doneIn(game, "request:first-customer", []);
    pass(cardOf(game).fromMs);

    expect(buttons()).toEqual(["Keep dressing", "Choose a request"]);
  });

  it("begins the next request at Next request", async () => {
    const game = await oneStar();

    await press("Next request");

    expect(game.game().visit?.visit).toBe("request:beach-day");
  });

  it("puts the result away at Keep dressing, the request still in play", async () => {
    const game = await oneStar();

    await press("Keep dressing");

    expect(result()).not.toBeInTheDocument();
    expect(game.game().visit?.visit).toBe("request:first-customer");
  });

  it("puts the result away at Esc, the request still in play", async () => {
    const game = await oneStar();

    vi.useRealTimers();

    await userEvent.keyboard("{Escape}");
    TestBed.tick();

    expect(result()).not.toBeInTheDocument();
    expect(game.game().visit?.visit).toBe("request:first-customer");
  });

  it("goes to the front door at Choose a request", async () => {
    const { game } = await renderResult();
    doneIn(game, "request:first-customer", []);
    pass(cardOf(game).fromMs);

    await press("Choose a request");

    expect(game.game().place.kind).toBe("frontDoor");
  });

  it("sews the gift in Liana's berry, as the house card is sewn", async () => {
    const { host } = await renderResult();

    const kit = await TestBed.inject(ViewKitService).arrived;
    const palette = TestBed.inject(StagePaletteService).paletteOf(kit)();
    const berry = kit.HOUSE_CARD.thread(palette).stitch;
    expect(host.style.getPropertyValue("--gift-stitch")).toBe(cssHex(berry));
  });

  it("drops the result as a visit is begun, even the same one again", async () => {
    const game = await oneStar();
    game.play({ kind: "frontDoor" });

    game.play({ kind: "visit", visit: "request:first-customer" });
    TestBed.tick();

    expect(result()).not.toBeInTheDocument();
  });

  it("drops the result as a game is taken up, even with the same request in play", async () => {
    const game = await oneStar();

    game.takeUp(game.game());
    TestBed.tick();

    expect(result()).not.toBeInTheDocument();
  });
});

describe("VisitResultSheetComponent, for a guest", () => {
  /** What the first guest's 3 wishes are granted by: a bed, a rug and a window. */
  const EVERY_GUEST_WISH: readonly RoomThingId[] = [
    "bed",
    "roundRug",
    "squareWindow",
  ];

  /** Returns the progress of a player who has a star from every guest before one, so it is open. */
  function guestsOpenTo(number: number): Progress {
    const stars = GUESTS.slice(0, number - 1).map(
      ({ data }) => [keyOf(data), 1] as const,
    );
    return { ...NO_PROGRESS, stars: Object.fromEntries(stars) };
  }

  /** Begins a guest's stay, puts what is given in the guest room, presses Done and lets the result rise. */
  async function stayed(
    visit: VisitKey,
    things: readonly RoomThingId[],
    progress: Progress = NO_PROGRESS,
  ): Promise<GameService> {
    const { game } = await renderResult({ progress });
    game.play({ kind: "visit", visit });
    for (const id of things) game.play({ kind: "roomThing", id });
    game.play({ kind: "done" });
    TestBed.tick();
    pass(cardOf(game).fromMs);
    return game;
  }

  it("raises the result over the guest room, under the guest's number and name", async () => {
    await stayed("guest:first-guest", ["bed"]);

    expect(shownResult()).toHaveAccessibleName("1 wish granted");
    expect(shownResult()).toHaveAccessibleDescription(/^Guest 1: First guest/u);
  });

  it("lights each star as its sound plays", async () => {
    const game = await stayed("guest:first-guest", EVERY_GUEST_WISH);

    pass((cardOf(game).litMs[2] ?? Number.NaN) - cardOf(game).fromMs);

    expect(litStars()).toBe(3);
  });

  it("shows the room thing a first star weaves, off the loom, with the guest's thanks where every wish is granted", async () => {
    const game = await stayed("guest:first-guest", EVERY_GUEST_WISH);

    pass((cardOf(game).giftMs ?? Number.NaN) - cardOf(game).fromMs);

    // The gift is drawn once the house's drawings arrive.
    await vi.waitFor(() => {
      TestBed.tick();
      expect(within(shownResult()).getByText("New: Flower rug")).toBeVisible();
    }, CHUNK_WAIT);
    expect(
      within(shownResult()).getByText(
        "I slept like a ball of wool. I wove you this. Well, Liana did.",
      ),
    ).toBeVisible();
  });

  it("offers the next guest, or to keep decorating, where a star is earned", async () => {
    await stayed("guest:first-guest", ["bed"]);

    expect(buttons()).toEqual(["Next guest", "Keep decorating"]);
  });

  it("offers to keep decorating, or to choose a guest, where no star is earned", async () => {
    await stayed("guest:first-guest", []);

    expect(buttons()).toEqual(["Keep decorating", "Choose a guest"]);
  });

  it("offers to keep decorating, or to choose a guest, after the last guest, though a star is earned", async () => {
    await stayed("guest:the-grand-tour", ["loom"], guestsOpenTo(6));

    expect(shownResult()).toHaveAccessibleName("1 wish granted");
    expect(buttons()).toEqual(["Keep decorating", "Choose a guest"]);
  });

  it("begins the next guest at Next guest, in the guest room stripped for it", async () => {
    const game = await stayed("guest:first-guest", ["bed"]);

    await press("Next guest");

    const { place, visit, house } = game.game();
    expect([place, visit?.visit, house[GUEST_ROOM]]).toEqual([
      { kind: "room", room: GUEST_ROOM, part: "big" },
      "guest:tea-for-two",
      ROOMS[GUEST_ROOM].decor,
    ]);
  });

  it("puts the result away at Keep decorating, the guest still in play in its room", async () => {
    const game = await stayed("guest:first-guest", ["bed"]);

    await press("Keep decorating");

    const { place, visit } = game.game();
    expect([result(), place, visit?.visit]).toEqual([
      null,
      { kind: "room", room: GUEST_ROOM, part: "big" },
      "guest:first-guest",
    ]);
  });

  it("goes to the front door at Choose a guest", async () => {
    const game = await stayed("guest:first-guest", []);

    await press("Choose a guest");

    expect(game.game().place.kind).toBe("frontDoor");
  });
});
