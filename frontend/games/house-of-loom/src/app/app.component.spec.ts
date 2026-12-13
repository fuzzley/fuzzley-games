import {
  type EnvironmentProviders,
  type Provider,
  inject,
  provideAppInitializer,
  provideEnvironmentInitializer,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  installCompressionStreams,
  installFakeViewport,
  openBarMenu,
  provideReportPicture,
} from "@fz/game-ui/testing";
import { LESS_MOTION_ATTRIBUTE } from "@fz/game-ui/motion";
import { NOW } from "@fz/game-ui/stopwatch";
import { AnnouncerService } from "@fz/ui/announcer";
import { ConfirmService } from "@fz/ui/confirm";
import { collectErrors, watchResizes } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import {
  MemoryStorage,
  OFFLINE,
  heldLoad,
  installObjectUrls,
  provideMemoryStorage,
} from "@fz/ui/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { decorWords } from "../rules/house/decor_words";
import { lookWords } from "../rules/look/look_words";
import { LIANA_SAYS } from "../rules/visits/liana_says";
import { provideChunksAtHand } from "../testing/chunks_at_hand";
import { lookOf } from "../testing/looks";
import { layShelvesOut } from "../testing/shelves_laid";
import { printRisen } from "../testing/painted";
import { MIDNIGHT_ROLES } from "../testing/stage_roles";
import { player, stopTime } from "../testing/still_clock";
import { WELCOME_CLOSED } from "../testing/welcomed";
import { STAGE_ROLES } from "../view/colors/palette";
import { LOAD_LOOKS } from "./album/load_looks";
import { LooksComponent } from "./album/looks.component";
import { AppComponent } from "./app.component";
import { provideHouseOfLoom } from "./app_providers";
import { HelpComponent } from "./help/help.component";
import { LOAD_HELP } from "./help/load_help";
import { HouseCardComponent } from "./house/house_card.component";
import { LOAD_HOUSE_CARD } from "./house/load_house_card";
import { LOAD_YOUR_PICTURE } from "./picture/load_your_picture";
import { YourPictureComponent } from "./picture/your_picture.component";
import { HouseArtService } from "./pictures/house_art.service";
import { GameService } from "./play/game.service";
import { SettingsService } from "./play/settings.service";
import { LOAD_SETTINGS } from "./settings/load_settings";
import { SETTINGS_FAILED_WORDS } from "./settings/settings_opening";
import { SettingsComponent } from "./settings/settings.component";
import { StagePaletteService } from "./play/stage_palette.service";
import { ViewKitService } from "./play/view_kit.service";

/** Describes the game rendered, and what a spec reads of it. */
interface RenderedApp {
  /** Lets the page settle. */
  readonly settle: () => Promise<void>;
  /** The app's own element, which the page's frame is laid out on. */
  readonly host: HTMLElement;
}

/** Answers Liana's welcome, which waits as every page loads, before the page renders, so it never loads to stand over a page a spec is about. */
const WELCOME_ANSWERED = provideEnvironmentInitializer(() => {
  inject(GameService).play(WELCOME_CLOSED);
});

/**
 * Renders the game, with what main.ts starts it with, every chunk it
 * loads on demand at hand and any providers given, on a page painted in a
 * dark palette, whose colors the felt is sewn in, its shelves laid out as
 * the design's phone lays them, Liana's welcome waiting, as every page
 * loads.
 */
async function renderAppAtWelcome(
  ...providers: (Provider | EnvironmentProviders)[]
): Promise<RenderedApp> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(AppComponent, {
    providers: [provideHouseOfLoom(), ...provideChunksAtHand(), ...providers],
  });
  layShelvesOut();
  await fixture.whenStable();
  return {
    settle: () => fixture.whenStable(),
    host: fixture.nativeElement as HTMLElement,
  };
}

/** Renders the game as {@link renderAppAtWelcome} does, Liana's welcome answered before the page renders. */
async function renderApp(...providers: Provider[]): Promise<RenderedApp> {
  return renderAppAtWelcome(WELCOME_ANSWERED, ...providers);
}

/**
 * Opens the settings at the bar's Settings, or at its menu's on a compact
 * bar, and presses their Report a bug, returning the report's dialog once
 * it opens.
 */
async function reportABug(
  { fromMenu }: { readonly fromMenu: boolean } = { fromMenu: false },
): Promise<HTMLElement> {
  const user = userEvent.setup();
  if (fromMenu) await openBarMenu(user);
  await user.click(
    screen.getByRole(fromMenu ? "menuitem" : "button", { name: "Settings" }),
  );
  const drawer = await screen.findByRole("dialog", { name: "Settings" });
  await user.click(
    within(drawer).getByRole("button", { name: "Report a bug" }),
  );
  return screen.findByRole("dialog", { name: "Report a bug" });
}

/** Takes the player into the parlor, the rug's shelf open, and lets the page settle. */
async function intoParlor(settle: () => Promise<void>): Promise<void> {
  const game = TestBed.inject(GameService);
  game.takeUp({
    ...game.game(),
    place: { kind: "room", room: "parlor", part: "rug" },
  });
  await settle();
}

/**
 * Begins the first request from the front door with Less motion, so each
 * of its sheets rises at once, puts its sheet away at Start, and hands the
 * fuzzball the focus, returning the game.
 */
async function inRequest(): Promise<GameService> {
  TestBed.inject(SettingsService).update({ lessMotion: true });
  await TestBed.inject(ViewKitService).arrived;
  const game = TestBed.inject(GameService);
  game.play({ kind: "house" });
  game.play({ kind: "frontDoor" });
  await screen.findByRole("dialog", { name: "At the front door" });
  game.play({ kind: "visit", visit: "request:first-customer" });
  await userEvent.click(await screen.findByRole("button", { name: "Start" }));
  screen.getByRole("button", { name: "Fuzzball" }).focus();
  return game;
}

/**
 * Begins the first request as {@link inRequest} does, grants its hat, and
 * presses Done in full motion, its moment playing, its result due as the
 * card rises, with time standing still; returns the game.
 */
async function doneInFullMotion(): Promise<GameService> {
  const game = await inRequest();
  TestBed.inject(SettingsService).update({ lessMotion: false });
  stopTime();
  game.play({ kind: "thing", id: "crown" });
  game.play({ kind: "done" });
  return game;
}

/** Returns how long after the last tap its moment has a visit's card rise, failing where it shows none. */
function cardRisesMs(game: GameService): number {
  const card = game.lastPlayed()?.moment?.card;
  if (card === undefined) throw new Error("The tap's moment shows no card");
  return card.fromMs;
}

/** Lets the spec's still clock pass on until Done's result is due, as its moment's card rises, and the page settle. */
async function resultDue(
  game: GameService,
  settle: () => Promise<void>,
): Promise<void> {
  await vi.advanceTimersByTimeAsync(cardRisesMs(game));
  await settle();
}

describe("AppComponent", () => {
  watchResizes();

  it("names the game in the page's one heading, in the bar", async () => {
    await renderApp();

    expect(
      within(screen.getByRole("banner")).getByRole("heading", {
        level: 1,
        name: "Liana's House of Loom",
      }),
    ).toBeInTheDocument();
  });

  it("sews the felt in the thread of the fuzzball's dye, padded and woven in the palette's colors", async () => {
    const { host, settle } = await renderApp();

    await TestBed.inject(ViewKitService).arrived;
    await settle();

    const own = (property: string): string =>
      host.style.getPropertyValue(property);
    expect({
      thread: own("--thread"),
      threadFelt: own("--thread-felt"),
      threadTint: own("--thread-tint"),
      padded: own("--padded"),
      paddedMain: own("--padded-main"),
      weave: own("--weave"),
    }).toEqual(TestBed.inject(StagePaletteService).felt());
  });

  it("draws a granted wish's mark in the palette's colors for it, wherever the page shows a visit's wishes", async () => {
    const { host, settle } = await renderApp();

    await TestBed.inject(ViewKitService).arrived;
    await settle();

    expect({
      granted: host.style.getPropertyValue("--wish-granted"),
      onGranted: host.style.getPropertyValue("--wish-on-granted"),
    }).toEqual(TestBed.inject(StagePaletteService).wish());
  });

  it("stands the shelves on the page, the hats' open as a game begins", async () => {
    await renderApp();

    expect(screen.getByRole("tab", { name: "Hats" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("puts a thing on at its tile in the shelves", async () => {
    await renderApp();

    await userEvent.click(
      within(screen.getByRole("grid")).getByRole("button", { name: "Beanie" }),
    );

    expect(TestBed.inject(GameService).game().look.hat).toEqual({
      id: "beanie",
    });
  });

  describe("the stage's keys", () => {
    it("play on the fuzzball, which has the focus as the page loads", async () => {
      await renderApp();

      await userEvent.keyboard("c");

      expect(TestBed.inject(GameService).game().look.charge).toBe(2);
    });

    it("play still after a press on the panel's words, which keeps the focus in the room", async () => {
      await renderApp();
      await userEvent.click(
        screen.getByRole("heading", { level: 2, name: "Anything goes" }),
      );

      await userEvent.keyboard("c");

      expect(TestBed.inject(GameService).game().look.charge).toBe(2);
    });

    it("play once for a key held down", async () => {
      await renderApp();

      await userEvent.keyboard("{c>3/}");

      expect(TestBed.inject(GameService).game().look.charge).toBe(2);
    });

    it("play nothing while the focus is in the bar", async () => {
      await renderApp();
      screen.getByRole("button", { name: "Sound" }).focus();

      await userEvent.keyboard("c");

      expect(TestBed.inject(GameService).game().look.charge).toBe(1);
    });
  });

  it("lets go of a hold as the player looks away from the room", async () => {
    let clockMs = 0;
    await renderApp({ provide: NOW, useValue: () => clockMs });
    await TestBed.inject(ViewKitService).arrived;
    const game = TestBed.inject(GameService);
    game.hold();
    clockMs += 500;

    screen.getByRole("button", { name: "Sound" }).focus();

    expect(game.game().look.charge).toBe(2);
  });

  it("plays Done's moment on as its result rises over the room and takes the focus", async () => {
    await renderApp();
    const game = await inRequest();

    game.play({ kind: "done" });
    const done = game.moment();
    const result = await screen.findByRole("dialog");

    expect({
      focused: result.contains(document.activeElement),
      playing: game.moment() === done,
    }).toEqual({ focused: true, playing: true });
  });

  it("plays the next visit's moment on as its sheet rises over the room and takes the focus", async () => {
    await renderApp();
    const game = await inRequest();
    game.play({ kind: "thing", id: "crown" });
    game.play({ kind: "done" });

    await userEvent.click(
      await screen.findByRole("button", { name: "Next request" }),
    );
    const begun = game.moment();
    const arrival = await screen.findByRole("dialog");

    expect({
      focused: arrival.contains(document.activeElement),
      playing: game.moment() === begun,
    }).toEqual({ focused: true, playing: true });
  });

  it.each([true, false])(
    "has the page's stylesheets keep to Less motion, set %s",
    async (on) => {
      await renderApp();

      TestBed.inject(SettingsService).update({ lessMotion: on });
      TestBed.tick();

      expect(document.documentElement.hasAttribute(LESS_MOTION_ATTRIBUTE)).toBe(
        on,
      );
    },
  );

  it("leaves Hint off the bar while no visit is in play", async () => {
    await renderApp();

    expect(screen.queryByRole("button", { name: "Hint" })).toBeNull();
  });

  it("offers Hint on the bar while a visit is in play, off at first", async () => {
    await renderApp();

    TestBed.inject(GameService).play({
      kind: "visit",
      visit: "request:first-customer",
    });
    TestBed.tick();

    expect(screen.getByRole("button", { name: "Hint" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("turns the hints on at Hint", async () => {
    await renderApp();
    TestBed.inject(GameService).play({
      kind: "visit",
      visit: "request:first-customer",
    });
    TestBed.tick();

    await userEvent.click(screen.getByRole("button", { name: "Hint" }));

    expect(TestBed.inject(SettingsService).hints()).toBe(true);
  });

  it("turns the hints off at Hint pressed again", async () => {
    await renderApp();
    TestBed.inject(GameService).play({
      kind: "visit",
      visit: "request:first-customer",
    });
    TestBed.inject(SettingsService).update({ hints: true });
    TestBed.tick();

    await userEvent.click(screen.getByRole("button", { name: "Hint" }));

    expect(TestBed.inject(SettingsService).hints()).toBe(false);
  });

  it("turns the sound off at Sound", async () => {
    await renderApp();

    await userEvent.click(screen.getByRole("button", { name: "Sound" }));

    expect(TestBed.inject(SettingsService).sound()).toBe(false);
  });

  it("turns the sound on at Sound, sounding the button beside the moment playing", async () => {
    await renderApp();
    const settings = TestBed.inject(SettingsService);
    settings.update({ sound: false });
    await TestBed.inject(ViewKitService).arrived;

    await userEvent.click(screen.getByRole("button", { name: "Sound" }));

    expect([
      settings.sound(),
      TestBed.inject(GameService).aside()?.cues,
    ]).toEqual([true, [{ kind: "play", atMs: 0, sound: "button" }]]);
  });

  it("opens How to play at the bar's How to play, once it has loaded", async () => {
    const { settle } = await renderApp();

    await userEvent.click(screen.getByRole("button", { name: "How to play" }));
    await settle();

    expect(screen.getByRole("dialog", { name: "How to play" })).toBeVisible();
  });

  it("shows the bar's How to play busy while How to play loads", async () => {
    const help = heldLoad(HelpComponent);
    await renderApp({ provide: LOAD_HELP, useValue: help.load });

    await userEvent.click(screen.getByRole("button", { name: "How to play" }));
    // Not settled, as the page settles only once the load is in.
    TestBed.tick();

    expect(screen.getByRole("button", { name: "How to play" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("drops How to play's opening at a press on the stage while it loads", async () => {
    const help = heldLoad(HelpComponent);
    const { settle } = await renderApp({
      provide: LOAD_HELP,
      useValue: help.load,
    });
    fireEvent.click(screen.getByRole("button", { name: "How to play" }));

    fireEvent.pointerDown(screen.getByRole("button", { name: "Surprise me" }));
    help.arrive();
    await settle();

    expect(
      screen.queryByRole("dialog", { name: "How to play" }),
    ).not.toBeInTheDocument();
  });

  it("opens Looks at the panel's Looks, once it has loaded", async () => {
    const { settle } = await renderApp();

    await userEvent.click(screen.getByRole("button", { name: "Looks" }));
    await settle();

    expect(screen.getByRole("dialog", { name: "Looks" })).toBeVisible();
  });

  it("drops Looks' opening at a press on the stage while it loads", async () => {
    const looks = heldLoad(LooksComponent);
    const { settle } = await renderApp({
      provide: LOAD_LOOKS,
      useValue: looks.load,
    });
    fireEvent.click(screen.getByRole("button", { name: "Looks" }));

    fireEvent.pointerDown(screen.getByRole("button", { name: "Surprise me" }));
    looks.arrive();
    await settle();

    expect(
      screen.queryByRole("dialog", { name: "Looks" }),
    ).not.toBeInTheDocument();
  });

  it("drops Looks' opening at Picture while both load, so only Your picture opens", async () => {
    const looks = heldLoad(LooksComponent);
    const picture = heldLoad(YourPictureComponent);
    const { settle } = await renderApp(
      { provide: LOAD_LOOKS, useValue: looks.load },
      { provide: LOAD_YOUR_PICTURE, useValue: picture.load },
    );
    stopTime();
    fireEvent.click(screen.getByRole("button", { name: "Looks" }));

    fireEvent.click(screen.getByRole("button", { name: "Picture" }));
    TestBed.tick();
    looks.arrive();
    picture.arrive();
    await printRisen(settle);

    expect([
      screen.queryByRole("dialog", { name: "Looks" }),
      screen.getByRole("dialog", { name: "Your picture" }),
    ]).toEqual([null, expect.any(HTMLElement)]);
  });

  it("shows Your picture at the panel's Picture, once its flash is over", async () => {
    const { settle } = await renderApp();
    stopTime();

    await player().click(screen.getByRole("button", { name: "Picture" }));
    await printRisen(settle);

    expect(screen.getByRole("dialog", { name: "Your picture" })).toBeVisible();
  });

  it("shows Your picture of the room at Picture in it, the fuzzball standing in it", async () => {
    const { settle } = await renderApp();
    const { game } = TestBed.inject(GameService);
    await intoParlor(settle);
    stopTime();

    await player().click(screen.getByRole("button", { name: "Picture" }));
    await TestBed.inject(HouseArtService).drawings();
    await printRisen(settle);

    const picture = screen.getByRole("dialog", { name: "Your picture" });
    expect(within(picture).getByRole("img")).toHaveAccessibleName(
      `${decorWords("parlor", game().house.parlor)} ${lookWords(game().look)}`,
    );
  });

  it("goes back to the dressing room at a tile pressed while the house card loads, putting its thing on", async () => {
    const card = heldLoad(HouseCardComponent);
    await renderApp({ provide: LOAD_HOUSE_CARD, useValue: card.load });
    await userEvent.click(screen.getByRole("button", { name: "House" }));

    await userEvent.click(
      within(screen.getByRole("grid")).getByRole("button", { name: "Beanie" }),
    );

    const { place, look } = TestBed.inject(GameService).game();
    expect([place.kind, look.hat]).toEqual(["dressingRoom", { id: "beanie" }]);
  });

  it("goes back to the dressing room at a stage's key pressed while the house card loads, playing it there", async () => {
    const card = heldLoad(HouseCardComponent);
    await renderApp({ provide: LOAD_HOUSE_CARD, useValue: card.load });
    await userEvent.click(screen.getByRole("button", { name: "House" }));
    screen.getByRole("button", { name: "Fuzzball" }).focus();

    await userEvent.keyboard("c");

    const { place, look } = TestBed.inject(GameService).game();
    expect([place.kind, look.charge]).toEqual(["dressingRoom", 2]);
  });

  it("opens the house card at the stage's House, once it has loaded", async () => {
    const { settle } = await renderApp();

    await userEvent.click(screen.getByRole("button", { name: "House" }));
    await settle();

    expect(screen.getByRole("dialog", { name: "The house" })).toBeVisible();
  });

  it("stays at the house card at a second press on House while it loads", async () => {
    const card = heldLoad(HouseCardComponent);
    await renderApp({ provide: LOAD_HOUSE_CARD, useValue: card.load });
    await userEvent.click(screen.getByRole("button", { name: "House" }));

    await userEvent.click(screen.getByRole("button", { name: "House" }));

    expect(TestBed.inject(GameService).game().place.kind).toBe("houseCard");
  });

  it("shows the stage's House busy while the house card loads", async () => {
    const card = heldLoad(HouseCardComponent);
    await renderApp({ provide: LOAD_HOUSE_CARD, useValue: card.load });

    await userEvent.click(screen.getByRole("button", { name: "House" }));
    // Not settled, as the page settles only once the load is in.
    TestBed.tick();

    expect(screen.getByRole("button", { name: "House" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("stands the fuzzball in the room at Dress up, the wardrobe's shelves back", async () => {
    const { settle } = await renderApp();
    const game = TestBed.inject(GameService);
    await intoParlor(settle);

    await userEvent.click(screen.getByRole("button", { name: "Dress up" }));
    await settle();

    expect([
      game.game().look.backdrop,
      screen.getAllByRole("tab").map((tab) => tab.textContent.trim()),
      screen.getByRole("tab", { selected: true }).textContent.trim(),
    ]).toEqual([
      "room:parlor",
      ["Fur", "Face", "Hats", "Glasses", "Neck", "Clingers", "Scene"],
      "Hats",
    ]);
  });

  it("hands the fuzzball the focus at Dress up pressed from the keys, so the stage's keys play on", async () => {
    const { settle } = await renderApp();
    await intoParlor(settle);
    screen.getByRole("button", { name: "Dress up" }).focus();

    await userEvent.keyboard("{Enter}");
    await settle();

    expect(screen.getByRole("button", { name: "Fuzzball" })).toHaveFocus();
  });

  it("leaves the focus where it is at Dress up pressed where a press takes none", async () => {
    const { settle } = await renderApp();
    await intoParlor(settle);
    const surprise = screen.getByRole("button", { name: "Surprise me" });
    surprise.focus();

    fireEvent.click(screen.getByRole("button", { name: "Dress up" }));
    await settle();

    expect(surprise).toHaveFocus();
  });

  it("opens the settings at Settings", async () => {
    await renderApp();

    await userEvent.click(screen.getByRole("button", { name: "Settings" }));

    expect(
      await screen.findByRole("dialog", { name: "Settings" }),
    ).toBeVisible();
  });

  it("leaves the settings and the Report a bug dialog out of the page until Settings first opens, as they load only then", async () => {
    await renderApp();

    expect(document.querySelector("app-settings, fz-bug-report-dialog")).toBe(
      null,
    );
  });

  it("says the settings couldn't be loaded, and opens none, as the app's error handler is told why", async () => {
    const errors = collectErrors();
    const settings = heldLoad(SettingsComponent);
    const { settle } = await renderApp({
      provide: LOAD_SETTINGS,
      useValue: settings.load,
    });
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));

    settings.fail();
    await settle();

    expect({
      said: TestBed.inject(AnnouncerService).message(),
      open: screen.queryByRole("dialog", { name: "Settings" }),
      errors,
    }).toEqual({ said: SETTINGS_FAILED_WORDS, open: null, errors: [OFFLINE] });
  });

  it("drops How to play's opening as Settings is asked for while both load, so only the settings open", async () => {
    const help = heldLoad(HelpComponent);
    const settings = heldLoad(SettingsComponent);
    const { settle } = await renderApp(
      { provide: LOAD_HELP, useValue: help.load },
      { provide: LOAD_SETTINGS, useValue: settings.load },
    );
    fireEvent.click(screen.getByRole("button", { name: "How to play" }));

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    help.arrive();
    settings.arrive();
    await settle();

    expect([
      screen.queryByRole("dialog", { name: "How to play" }),
      screen.getByRole("dialog", { name: "Settings" }),
    ]).toEqual([null, expect.any(HTMLElement)]);
  });

  it("shows the bar's Settings busy while the settings load", async () => {
    const settings = heldLoad(SettingsComponent);
    await renderApp({ provide: LOAD_SETTINGS, useValue: settings.load });

    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    // Not settled, as the page settles only once the load is in.
    TestBed.tick();

    expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("keeps the settings asked for as Done's moment plays open, with the focus, as its result comes due", async () => {
    const { settle } = await renderApp();
    const game = await doneInFullMotion();

    await player().click(screen.getByRole("button", { name: "Settings" }));
    await settle();
    await resultDue(game, settle);

    expect({
      focused: screen
        .getByRole("dialog", { name: "Settings" })
        .contains(document.activeElement),
      result: screen.queryByRole("dialog", { name: "1 wish granted" }),
    }).toEqual({ focused: true, result: null });
  });

  it("raises Done's result as the settings asked for over its moment close", async () => {
    const { settle } = await renderApp();
    const game = await doneInFullMotion();
    const user = player();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await settle();
    await resultDue(game, settle);

    await user.click(screen.getByRole("button", { name: "Close settings" }));
    await settle();

    expect(
      screen.getByRole("dialog", { name: "1 wish granted" }),
    ).toBeVisible();
  });

  it("opens the settings asked for as Done's moment plays once they load, though its result came due meanwhile", async () => {
    const settings = heldLoad(SettingsComponent);
    const { settle } = await renderApp({
      provide: LOAD_SETTINGS,
      useValue: settings.load,
    });
    const game = await doneInFullMotion();
    await player().click(screen.getByRole("button", { name: "Settings" }));
    // Not settled, as the page settles only once the load is in.
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(cardRisesMs(game));
    TestBed.tick();

    settings.arrive();
    await settle();

    expect([
      screen.queryByRole("dialog", { name: "1 wish granted" }),
      screen.getByRole("dialog", { name: "Settings" }),
    ]).toEqual([null, expect.any(HTMLElement)]);
  });

  it("frames a roomy window with the bar's room across the top", async () => {
    installFakeViewport(1280, 800);

    const { host } = await renderApp();

    expect({
      compact: host.classList.contains("compact"),
      bar: host.dataset["bar"],
    }).toEqual({ compact: false, bar: "top" });
  });

  it("frames an upright phone compact, with the bar's room along the bottom", async () => {
    installFakeViewport(390, 844);

    const { host } = await renderApp();

    expect({
      compact: host.classList.contains("compact"),
      bar: host.dataset["bar"],
    }).toEqual({ compact: true, bar: "bottom" });
  });

  it("takes up the game kept as the page loads, as main.ts starts it", async () => {
    const storage = new MemoryStorage();
    const hatted = lookOf({ hat: "beanie" });
    storage.setItem(
      "house-of-loom-game",
      JSON.stringify({ version: 1, look: hatted }),
    );

    await renderAppAtWelcome(
      provideMemoryStorage(storage),
      // A game taken up waits at Liana's welcome, so it is answered after
      // main.ts's providers take the game up.
      provideAppInitializer(() => {
        inject(GameService).play(WELCOME_CLOSED);
      }),
    );

    expect(
      within(screen.getByRole("grid")).getByRole("button", { name: "Beanie" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("gives the browser's toolbar the page's color, as main.ts starts the game", async () => {
    document.head.insertAdjacentHTML(
      "beforeend",
      '<meta name="theme-color" content="#ffffff">',
    );
    onTestFinished(() => {
      document.head.querySelector('meta[name="theme-color"]')?.remove();
    });

    await renderApp();

    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      "content",
      MIDNIGHT_ROLES.page,
    );
  });

  it("greets the player with Liana's welcome as the page loads", async () => {
    await renderAppAtWelcome();

    expect(
      await screen.findByRole("dialog", { name: LIANA_SAYS.hello }),
    ).toBeVisible();
  });

  it("opens the house card at the welcome's Just play, once it has loaded", async () => {
    const { settle } = await renderAppAtWelcome();

    await userEvent.click(
      await screen.findByRole("button", { name: "Just play" }),
    );
    await settle();

    expect(
      await screen.findByRole("dialog", { name: "The house" }),
    ).toBeVisible();
  });

  it("says what the game announces in a live region", async () => {
    const { settle } = await renderApp();

    TestBed.inject(AnnouncerService).say("Picture saved");
    await settle();

    expect(screen.getByText("Picture saved")).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("asks before something is lost, and hands the answer back", async () => {
    const { settle } = await renderApp();
    const asking = TestBed.inject(ConfirmService).ask({
      title: "Delete this look?",
      message: "You can't get it back.",
      confirmLabel: "Delete",
    });
    await settle();

    await userEvent.click(
      within(
        screen.getByRole("alertdialog", { name: "Delete this look?" }),
      ).getByRole("button", { name: "Delete" }),
    );

    expect(await asking).toBe(true);
  });

  describe("a bug report", () => {
    installCompressionStreams();

    it("opens filed as Liana's House of Loom's, from the settings' Report a bug", async () => {
      await renderApp();

      const report = await reportABug();

      const link = within(report).getByRole("link", { name: /^Open GitHub/ });
      expect(
        new URL(link.getAttribute("href") ?? "").searchParams.get("title"),
      ).toBe("[Liana's House of Loom] ");
    });

    it("says to save the picture first on a touch screen", async () => {
      installFakeViewport(390, 844).setCoarsePointer(true);
      installObjectUrls();
      const picture = new Blob(["png"], { type: "image/png" });
      await renderApp(provideReportPicture(picture));

      const report = await reportABug({ fromMenu: true });

      expect(report).toHaveAccessibleDescription(
        "Tap Save picture, then Open GitHub, and add the picture under Screenshot.",
      );
    });
  });
});
