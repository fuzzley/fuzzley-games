import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { NOW } from "@fz/game-ui/stopwatch";
import { paintRoles } from "@fz/style/testing";
import { installFakeViewport } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import type { UserEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game, Progress } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Look } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { NO_PROGRESS } from "../../rules/visits/progress";
import { REQUESTS, photoOf } from "../../rules/visits/requests";
import { type VisitKey, keyOf } from "../../rules/visits/visit";
import { visitEntry } from "../../rules/visits/visits";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { player, stopTime } from "../../testing/still_clock";
import { STAGE_ROLES } from "../../view/colors/palette";
import { PageCoverService } from "../cover/page_cover.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { VisitArrivalSheetComponent } from "./visit_arrival_sheet.component";

/** Describes the sheets rendered: the game they show. */
interface RenderedSheets {
  readonly game: GameService;
}

/** Returns the progress of a player who has a star from every request before one, so it is open. */
function openTo(number: number): Progress {
  const stars = REQUESTS.slice(0, number - 1).map(
    ({ data }) => [keyOf(data), 1] as const,
  );
  return { ...NO_PROGRESS, stars: Object.fromEntries(stars) };
}

/** Renders the sheets on a page painted in a dark palette, the view's parts arrived unless a spec holds them, in full motion, the clock standing still, the game begun at the front door with any of it given, and time faked from then on. */
async function renderSheets(
  game: Partial<Game> = {},
  kit: "arrived" | "loading" = "arrived",
): Promise<RenderedSheets> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  await render(VisitArrivalSheetComponent, {
    providers: [
      { provide: NOW, useValue: () => 0 },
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
  stopTime();
  return { game: service };
}

/** Begins a visit, and lets the page hear of it. */
function begin(game: GameService, visit: VisitKey): void {
  game.play({ kind: "visit", visit });
  TestBed.tick();
}

/** Returns the photo a request brings, failing for a visit that brings none. */
function photoIn(key: VisitKey): Look {
  const photo = photoOf(visitEntry(key)?.data);
  if (photo === undefined) throw new Error(`${key} brings no photo`);
  return photo;
}

/** Returns how long after a tap its moment has a visit's card rise, failing where it shows none. */
function risesMs(game: GameService): number {
  const card = game.lastPlayed()?.moment?.card;
  if (card === undefined) throw new Error("The tap's moment shows no card");
  return card.fromMs;
}

/** Lets time pass, and the page answer it. */
function pass(ms: number): void {
  vi.advanceTimersByTime(ms);
  TestBed.tick();
}

/** Returns the sheet a visit arrives with, by the visit's name, where it shows, or null. */
function arrival(name: string): HTMLElement | null {
  return screen.queryByRole("dialog", { name });
}

/** Returns the sheet a visit arrives with, by the visit's name, failing where it doesn't show. */
function shownArrival(name: string): HTMLElement {
  return screen.getByRole("dialog", { name });
}

describe("VisitArrivalSheetComponent, as a visit arrives", () => {
  it("shows no sheet before a visit arrives", async () => {
    await renderSheets();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows no sheet until its moment has the card rise", async () => {
    const { game } = await renderSheets();

    begin(game, "request:first-customer");
    pass(risesMs(game) - 1);

    expect(arrival("First customer")).not.toBeInTheDocument();
  });

  it("waits to rise while the page is covered, as the settings are open", async () => {
    const { game } = await renderSheets();
    TestBed.inject(PageCoverService).cover(signal(true));

    begin(game, "request:first-customer");
    pass(risesMs(game));

    expect(arrival("First customer")).not.toBeInTheDocument();
  });

  it("rises as the page is uncovered, the settings closed", async () => {
    const { game } = await renderSheets();
    const settings = signal(true);
    TestBed.inject(PageCoverService).cover(settings);
    begin(game, "request:first-customer");
    pass(risesMs(game));

    settings.set(false);
    TestBed.tick();

    expect(shownArrival("First customer")).toBeVisible();
  });

  it("raises the sheet as its moment has the card rise, its line over its name, words, and no photo or kept line", async () => {
    const { game } = await renderSheets();

    begin(game, "request:first-customer");
    pass(risesMs(game));

    const sheet = shownArrival("First customer");
    expect(
      within(sheet).getByRole("heading", { name: "First customer" })
        .parentElement,
    ).toHaveTextContent(/^\s*Request 1\s*First customer\s*$/u);
    expect(sheet).toHaveAccessibleDescription(/Can I try a hat\?/u);
    expect({
      pictures: within(sheet).queryAllByRole("img"),
      kept: within(sheet).queryByText(/^Keeps/u),
    }).toEqual({ pictures: [], kept: null });
  });

  it("raises the sheet at once with Less motion, its card shown at once", async () => {
    const { game } = await renderSheets();
    TestBed.inject(SettingsService).update({ lessMotion: true });

    begin(game, "request:first-customer");
    pass(0);

    expect(arrival("First customer")).toBeVisible();
  });

  it("raises the sheet at once where the view's parts haven't arrived to play its moment", async () => {
    const { game } = await renderSheets({}, "loading");

    begin(game, "request:first-customer");
    pass(0);

    expect(arrival("First customer")).toBeVisible();
  });

  it("shows the visit's wishes as chips, each granted or not as the look arrives", async () => {
    const { game } = await renderSheets({ progress: openTo(19) });

    begin(game, "request:nothing-silly");
    pass(risesMs(game));

    expect(
      within(shownArrival("Nothing silly"))
        .getAllByRole("listitem")
        .map((chip) => chip.textContent.replace(/\s+/gu, " ").trim()),
    ).toEqual([
      "Nothing silly, not granted",
      "A hat, granted",
      "Glasses, not granted",
    ]);
  });

  it("reads a secret wish as A secret wish on arrival", async () => {
    const { game } = await renderSheets({ progress: openTo(21) });

    begin(game, "request:guess-what-i-like");
    pass(risesMs(game));

    expect(
      within(shownArrival("Guess what I like"))
        .getAllByRole("listitem")
        .map((chip) => chip.textContent.replace(/\s+/gu, " ").trim()),
    ).toEqual([
      "2 cozy things, not granted",
      "A hat, not granted",
      "A secret wish, not granted",
    ]);
  });

  it("shows and describes last what a request keeps as it is", async () => {
    const { game } = await renderSheets({ progress: openTo(20) });

    begin(game, "request:my-lucky-hat");
    pass(risesMs(game));

    const sheet = shownArrival("My lucky hat");
    expect(within(sheet).getByText("Keeps its hat.")).toBeVisible();
    expect(sheet).toHaveAccessibleDescription(/ Keeps its hat\.$/u);
  });

  it("shows the photo a request brings, said in words", async () => {
    const { game } = await renderSheets({ progress: openTo(28) });

    begin(game, "request:like-my-cousin");
    pass(risesMs(game));

    expect(
      within(shownArrival("Like my cousin")).getByRole("img", {
        name: lookWords(photoIn("request:like-my-cousin")),
      }),
    ).toHaveAttribute("src", expect.stringMatching(/^data:image\/svg/u));
  });

  it("raises a guest's sheet: its line, name, words and wishes, keeping nothing", async () => {
    const { game } = await renderSheets();

    begin(game, "guest:first-guest");
    pass(risesMs(game));

    const sheet = shownArrival("First guest");
    expect(within(sheet).getByText("Guest 1")).toBeVisible();
    expect(sheet).toHaveAccessibleDescription(
      "I'm staying the night. A bed, a rug, and a window to look out of. That's all I ask. A bed, not granted A rug, not granted A window, not granted",
    );
  });

  it.each([
    [
      "Start",
      (user: UserEvent) =>
        user.click(screen.getByRole("button", { name: "Start" })),
    ],
    ["Esc", (user: UserEvent) => user.keyboard("{Escape}")],
  ])("puts the sheet away at %s", async (_, press) => {
    const { game } = await renderSheets();
    begin(game, "request:first-customer");
    pass(risesMs(game));

    await press(player());
    TestBed.tick();

    expect(arrival("First customer")).not.toBeInTheDocument();
  });

  it("ignores a click beside it, on the stage", async () => {
    const { game } = await renderSheets();
    begin(game, "request:first-customer");
    pass(risesMs(game));

    await player().click(shownArrival("First customer"));
    TestBed.tick();

    expect(arrival("First customer")).toBeVisible();
  });

  it("keeps the sheet for the player's return where they leave before it rises", async () => {
    const { game } = await renderSheets();
    begin(game, "request:first-customer");
    const rises = risesMs(game);
    game.play({ kind: "house" });
    pass(rises);
    const atCard = arrival("First customer");

    game.play({ kind: "close" });
    TestBed.tick();

    expect([atCard, arrival("First customer")]).toEqual([
      null,
      expect.objectContaining({ open: true }),
    ]);
  });

  it("raises no sheet where the visit is done before it rises", async () => {
    const { game } = await renderSheets();
    begin(game, "request:first-customer");
    const rises = risesMs(game);

    game.play({ kind: "done" });
    TestBed.tick();
    pass(rises);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("raises no sheet for a visit begun before a game is taken up", async () => {
    const { game } = await renderSheets();
    begin(game, "request:first-customer");
    const rises = risesMs(game);

    game.takeUp(game.game());
    TestBed.tick();
    pass(rises);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    [390, 844, "middle"],
    [1280, 800, "end"],
  ] as const)(
    "stands the sheet at a window %i by %i in the %s",
    async (width, height, side) => {
      installFakeViewport(width, height);
      const { game } = await renderSheets();

      begin(game, "request:first-customer");
      pass(risesMs(game));

      expect(
        arrival("First customer")?.querySelector("[data-side]"),
      ).toHaveAttribute("data-side", side);
    },
  );
});
