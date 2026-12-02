import { TestBed } from "@angular/core/testing";
import { NOW } from "@fz/game-ui/stopwatch";
import { paintRoles } from "@fz/style/testing";
import { installFakeViewport } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game, Progress } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookWords } from "../../rules/look/look_words";
import type { Look } from "../../rules/look/look";
import { REQUESTS, photoOf } from "../../rules/visits/requests";
import { type VisitKey, keyOf } from "../../rules/visits/visit";
import { NO_PROGRESS } from "../../rules/visits/progress";
import { visitEntry } from "../../rules/visits/visits";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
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
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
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

/** Returns how long after a tap its moment has a visit's card rise. */
function risesMs(game: GameService): number {
  return game.lastPlayed()?.moment?.card?.fromMs ?? Number.NaN;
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

afterEach(() => {
  vi.useRealTimers();
});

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

  it("raises the sheet as its moment has the card rise, its line, name and words", async () => {
    const { game } = await renderSheets();

    begin(game, "request:first-customer");
    pass(risesMs(game));

    const sheet = shownArrival("First customer");
    expect(within(sheet).getByText("Request 1")).toBeVisible();
    expect(sheet).toHaveAccessibleDescription(/Can I try a hat\?/u);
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

  it("shows the visit's wishes as the look it arrives in grants them", async () => {
    const { game } = await renderSheets({ progress: openTo(20) });

    begin(game, "request:my-lucky-hat");
    pass(risesMs(game));

    expect(
      within(shownArrival("My lucky hat"))
        .getAllByRole("listitem")
        .map((chip) => chip.textContent.trim()),
    ).toEqual([
      "3 sunny things, not granted",
      "A sunny backdrop, not granted",
      "A seat, not granted",
    ]);
  });

  it("says what a request keeps as it is", async () => {
    const { game } = await renderSheets({ progress: openTo(20) });

    begin(game, "request:my-lucky-hat");
    pass(risesMs(game));

    expect(arrival("My lucky hat")).toHaveAccessibleDescription(
      /Keeps its hat\./u,
    );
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
      () => userEvent.click(screen.getByRole("button", { name: "Start" })),
    ],
    ["Esc", () => userEvent.keyboard("{Escape}")],
  ])("puts the sheet away at %s", async (_, press) => {
    const { game } = await renderSheets();
    begin(game, "request:first-customer");
    pass(risesMs(game));
    vi.useRealTimers();

    await press();
    TestBed.tick();

    expect(arrival("First customer")).not.toBeInTheDocument();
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
