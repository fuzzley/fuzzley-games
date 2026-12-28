import {
  type EnvironmentProviders,
  type Provider,
  inject,
  provideAppInitializer,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import {
  installCompressionStreams,
  installFakeViewport,
  openBarMenu,
  shellSpecProviders,
} from "@fz/game-ui/testing";
import { HELP_FAILED_WORDS } from "@fz/game-ui/help_dialog";
import { LESS_MOTION_ATTRIBUTE } from "@fz/game-ui/motion";
import {
  FakePhaserCanvas,
  collectErrors,
  provideFakePhaserCanvas,
  runShownScene,
  resize,
  watchResizes,
} from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { ARRIVAL_MS, AnnouncerService } from "@fz/ui/announcer";
import {
  type HeldLoad,
  MemoryStorage,
  figures,
  heldLoad,
  provideMemoryStorage,
  renderOnceFirst,
} from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { Textures } from "phaser";
import { layOut } from "../rules/field/field";
import { SLEEPER_KINDS } from "../rules/flocks/kinds";
import { endWords } from "../rules/run/describe";
import { takeUpRun } from "../rules/run/run";
import { savedGameOf } from "../rules/run/saved_game";
import { STEP_MS } from "../rules/stepper";
import { PINNED_TUNING } from "../rules/tuning";
import { STILL } from "../rules/you/steer";
import { PICTURES } from "../testing/pictures";
import { LIGHT_ROLES } from "../testing/roles";
import { playToLanding, startPlay } from "../testing/start_play";
import type { Pictures } from "../view/art/pictures";
import { ART_ROLES } from "../view/colors/art_palette";
import { PINNED_FEEL } from "../view/feel";
import { AppComponent } from "./app.component";
import { BoardComponent } from "./board/board.component";
import { provideFuzzSnoozeBugReports } from "./bug_report/fuzz_snooze_bug_reports";
import { HelpComponent } from "./help/help.component";
import { LOAD_HELP } from "./help/load_help";
import { GameService } from "./play/game.service";
import { SAVED_GAME } from "./play/saved_game";
import { SavedGameService } from "./play/saved_game.service";
import { SettingsService } from "./settings/settings.service";
import { RecordsService } from "./stats/records.service";

/** Describes the page rendered, and what a spec does with it. */
interface RenderedApp {
  readonly host: HTMLElement;
  readonly board: BoardComponent;
  /** Lets the page settle, what it loads among what it waits for. */
  readonly settle: () => Promise<unknown>;
}

/**
 * Renders the game on a fake canvas, and waits for its scene to be drawn.
 *
 * How to play loads at once, already imported, unless a provider given holds
 * its load, and the settings offer no debug menu, as a build for players
 * doesn't, so no test waits on either's chunk.
 */
async function renderApp(
  ...providers: (Provider | EnvironmentProviders)[]
): Promise<RenderedApp> {
  const { fixture } = await render(AppComponent, {
    providers: [
      provideFakePhaserCanvas(),
      provideFuzzSnoozeBugReports(),
      { provide: LOAD_HELP, useValue: () => Promise.resolve(HelpComponent) },
      { provide: DEBUG_MENU, useValue: false },
      ...providers,
    ],
  });
  await fixture.whenStable();
  return {
    host: fixture.nativeElement as HTMLElement,
    board: fixture.debugElement.query(By.directive(BoardComponent))
      .componentInstance as BoardComponent,
    settle: () => fixture.whenStable(),
  };
}

/** Renders the game as `main.ts` starts it, in a browser that keeps one left on its first wave. */
async function renderTakingUp(): Promise<void> {
  const field = layOut(1, "normal", PINNED_TUNING);
  const run = takeUpRun({ tuned: false, reported: false }, field);
  const storage = new MemoryStorage();
  storage.setItem(
    SAVED_GAME.key,
    JSON.stringify({
      version: SAVED_GAME.version,
      ...savedGameOf(run, field),
    }),
  );
  await renderApp(
    provideMemoryStorage(storage),
    provideAppInitializer(() => {
      inject(SavedGameService);
    }),
  );
}

/** Opens How to play from the bar's menu. */
async function askForHelp(user: UserEvent): Promise<void> {
  await openBarMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "How to play" }));
}

/** Opens How to play from the card the game starts from. */
async function pressHelpOnCard(user: UserEvent): Promise<void> {
  await user.click(screen.getByRole("button", { name: "How to play" }));
}

/** Returns How to play's dialog where it is open, or null. */
function helpDialog(): HTMLElement | null {
  return screen.queryByRole("dialog", { name: "How to play" });
}

/** Opens the settings from the bar's menu. */
async function openSettings(user: UserEvent): Promise<void> {
  await openBarMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "Settings" }));
}

describe("AppComponent", () => {
  renderOnceFirst(() => renderApp(), shellSpecProviders());

  it("puts the board in the page's main landmark", async () => {
    await renderApp();

    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("application", { name: "Fuzz Snooze, the sky" }),
    );
  });

  it("hands the board the focus as the page loads, so the keys play at once", async () => {
    await renderApp();

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("hands the board the focus back as the settings close", async () => {
    const user = userEvent.setup();
    await renderApp();
    await openSettings(user);

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("hands the board the focus as the menu's New game begins", async () => {
    const user = userEvent.setup();
    await renderApp();
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "New game" }));

    expect(screen.getByRole("application")).toHaveFocus();
  });

  it("pauses the game as the focus leaves the board", async () => {
    await renderApp();
    const game = TestBed.inject(GameService);
    startPlay(game);

    screen.getByRole("application").blur();

    expect(game.outcome()).toBe("paused");
  });

  it("hands the board the focus as the bar's Resume goes on with the game", async () => {
    const user = userEvent.setup();
    await renderApp();
    const game = TestBed.inject(GameService);
    startPlay(game);
    game.pause();
    TestBed.tick();
    const resume = within(screen.getByRole("banner")).getByRole("button", {
      name: "Resume",
    });
    resume.focus();

    await user.keyboard("{Enter}");
    TestBed.tick();

    expect({
      outcome: game.outcome(),
      focused: document.activeElement,
    }).toEqual({
      outcome: "playing",
      focused: screen.getByRole("application"),
    });
  });

  it("has the page's stylesheets keep to Less motion", async () => {
    await renderApp();

    TestBed.inject(SettingsService).update({ lessMotion: true });
    TestBed.tick();

    expect(document.documentElement).toHaveAttribute(LESS_MOTION_ATTRIBUTE);
  });

  describe("over an ended game", () => {
    /** Renders the page, and plays a game on it to its end, a best as the first that scored, and until its card opens. */
    async function renderEnded(): Promise<GameService> {
      await renderApp();
      const game = TestBed.inject(GameService);
      startPlay(game);
      playToLanding(game);
      game.tick(PINNED_FEEL.endCardMs, STILL, () => undefined);
      TestBed.tick();
      return game;
    }

    it("shows its card, with the wave it ended on and its score", async () => {
      const game = await renderEnded();

      const card = await screen.findByRole("alertdialog", {
        name: "New best!",
      });
      const { wave, score } = game.frame().field;
      expect(card).toBeVisible();
      expect(card).toHaveAccessibleDescription(endWords(wave, score));
    });

    it("starts another at Try again, and hands the board the focus", async () => {
      const user = userEvent.setup();
      const game = await renderEnded();

      await user.click(
        await screen.findByRole("button", { name: "Try again" }),
      );
      TestBed.tick();

      expect({
        outcome: game.outcome(),
        cards: screen.queryAllByRole("alertdialog"),
        focused: document.activeElement,
      }).toEqual({
        outcome: "ready",
        cards: [],
        focused: screen.getByRole("application"),
      });
    });

    it("sounds as a button does at Try again", async () => {
      const user = userEvent.setup();
      const game = await renderEnded();
      game.sounds.take();

      await user.click(
        await screen.findByRole("button", { name: "Try again" }),
      );

      expect(game.sounds.take()).toEqual(["button"]);
    });
  });

  it("names the game", async () => {
    await renderApp();

    expect(
      screen.getByRole("heading", { level: 1, name: "Fuzz Snooze" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["a roomy window", 1280, 800, { compact: false, bar: "top" }],
    ["an upright phone", 390, 844, { compact: true, bar: "bottom" }],
    ["a phone on its side", 844, 390, { compact: true, bar: "end" }],
  ])("frames %s with room for its bar", async (...of) => {
    const [, width, height, framed] = of;
    installFakeViewport(width, height);

    const { host } = await renderApp();

    expect({
      compact: host.classList.contains("compact"),
      bar: host.dataset["bar"],
    }).toEqual(framed);
  });

  it("shows nothing around the sky until the board is measured", async () => {
    await renderApp();

    expect(screen.queryAllByRole("term")).toEqual([]);
  });

  describe("around the sky, as measured", () => {
    watchResizes();

    it("shows the score and the wave, outside the board, where a screen reader reads them", async () => {
      await renderApp();

      expect(figures()).toEqual([
        ["Score", "0"],
        ["Wave", "1"],
      ]);
      expect(screen.getByRole("application")).not.toContainElement(
        screen.getByText("Score"),
      );
    });

    it("shows the best score at the speed the game is played at", async () => {
      await renderApp();

      TestBed.inject(RecordsService).recordEnd("normal", 1240);
      TestBed.tick();

      expect(figures()).toContainEqual(["Best", "1,240"]);
    });

    it("says what starts the game only once Play puts its card away", async () => {
      const user = userEvent.setup();
      await renderApp();
      const page = within(screen.getByRole("main"));
      const behindCard = page.queryByText("Press ← or → to start.");

      await user.click(screen.getByRole("button", { name: "Play" }));

      expect(behindCard).not.toBeInTheDocument();
      expect(page.getByText("Press ← or → to start.")).toBeInTheDocument();
    });

    it("has a screen reader told what starts a new game, though the last one waited too", async () => {
      const user = userEvent.setup();
      await renderApp();
      await user.click(screen.getByRole("button", { name: "Play" }));
      await openBarMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "New game" }));
      TestBed.tick();

      expect(TestBed.inject(AnnouncerService).message()).toBe(
        "Press Left or Right to start.",
      );
    });

    it("has it told once, however often the phone is turned", async () => {
      const user = userEvent.setup();
      await renderApp();
      const board = screen.getByRole("application");
      resize(board, 390, 784);
      await user.click(screen.getByRole("button", { name: "Play" }));
      TestBed.tick();
      const upright = document.querySelector("app-line");

      resize(board, 844, 330);
      TestBed.tick();

      // The announcer marks words said twice in a row, so these are the first.
      expect(TestBed.inject(AnnouncerService).message()).toBe(
        "Press Left or Right to start.",
      );
      expect(document.querySelector("app-line")).not.toBe(upright);
    });

    it("shows the buttons to slide by where the settings have the player use them", async () => {
      await renderApp();

      TestBed.inject(SettingsService).update({ way: "buttons" });
      TestBed.tick();

      expect(
        screen.getByRole("button", { name: "Slide left" }),
      ).toBeInTheDocument();
    });

    it("hands the board the focus as a finger lands on Jolt", async () => {
      await renderApp();
      const board = screen.getByRole("application");
      board.blur();

      await userEvent.pointer({
        keys: "[TouchA>]",
        target: screen.getByRole("button", { name: /^Jolt/ }),
      });
      TestBed.tick();

      expect(board).toHaveFocus();
    });
  });

  it("opens the settings from the bar's menu", async () => {
    const user = userEvent.setup();
    await renderApp();

    await openSettings(user);

    expect(
      await screen.findByRole("dialog", { name: "Settings" }),
    ).toBeVisible();
  });

  it("shuts the settings as they ask to close", async () => {
    const user = userEvent.setup();
    await renderApp();
    await openSettings(user);

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(
      screen.queryByRole("dialog", { name: "Settings" }),
    ).not.toBeInTheDocument();
  });

  describe("a game taken up as the page loads", () => {
    it("waits, paused, for the board's Resume", async () => {
      await renderTakingUp();

      expect(
        within(screen.getByRole("main")).getByRole("button", {
          name: "Resume",
        }),
      ).toBeVisible();
    });

    it("says where it stands, once the live region has been in the page a moment", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      onTestFinished(() => void vi.useRealTimers());
      await renderTakingUp();

      vi.advanceTimersByTime(ARRIVAL_MS);
      TestBed.tick();

      expect(document.querySelector("fz-announcer")).toHaveTextContent(
        "Paused on wave 1. Score 0. Press Enter to resume.",
      );
    });
  });

  describe("How to play", () => {
    it("opens from the bar's menu, and hands the board the focus back as it closes", async () => {
      const user = userEvent.setup();
      const { settle } = await renderApp();

      await askForHelp(user);
      await settle();
      const opened = helpDialog();
      await user.click(
        screen.getByRole("button", { name: "Close How to play" }),
      );
      await settle();

      expect(opened).not.toBeNull();
      expect(helpDialog()).not.toBeInTheDocument();
      expect(screen.getByRole("application")).toHaveFocus();
    });

    it("opens from the card the game starts from, which stays", async () => {
      const user = userEvent.setup();
      const { settle } = await renderApp();

      await pressHelpOnCard(user);
      await settle();

      expect(helpDialog()).toBeVisible();
      expect(TestBed.inject(GameService).outcome()).toBe("ready");
      expect(
        screen.getByRole("button", { name: "Play", hidden: true }),
      ).toBeInTheDocument();
    });

    it("says how to slide by touch as the settings have it", async () => {
      const user = userEvent.setup();
      const { settle } = await renderApp();
      TestBed.inject(SettingsService).update({ way: "tap" });

      await askForHelp(user);
      await settle();

      expect(
        within(helpDialog()!).getByRole("cell", { name: "Tap where to go" }),
      ).toBeInTheDocument();
    });

    it("asks for no new pictures once it is closed", async () => {
      const user = userEvent.setup();
      const { board, settle } = await renderApp();
      const later = vi.fn(() => PICTURES);
      const drawn = signal<() => Pictures>(() => PICTURES);
      vi.spyOn(board, "pictures").mockImplementation(() => drawn());
      await askForHelp(user);
      await settle();
      await user.keyboard("{Escape}");

      drawn.set(later);
      await settle();

      expect(helpDialog()).not.toBeInTheDocument();
      expect(later).not.toHaveBeenCalled();
    });

    describe("with the scene the board loads", () => {
      beforeEach(() => {
        paintRoles(ART_ROLES, LIGHT_ROLES);
      });

      /** Renders the game, and runs the scene the board hands its canvas, its first frame drawn. */
      async function renderWithScene(): Promise<RenderedApp> {
        const app = await renderApp();
        const run = await runShownScene(
          TestBed.inject(FakePhaserCanvas),
          screen.getByRole("application"),
        );
        run.advance(STEP_MS);
        await app.settle();
        return app;
      }

      it("has the scene encode no picture before it opens", async () => {
        const encode = vi.spyOn(Textures.TextureManager.prototype, "getBase64");

        await renderWithScene();

        expect(encode).not.toHaveBeenCalled();
      });

      it("shows the pictures the scene drew", async () => {
        const user = userEvent.setup();
        const { settle } = await renderWithScene();

        await askForHelp(user);
        await settle();

        expect(
          within(helpDialog()!)
            .getAllByRole("presentation")
            .map((picture) => picture.getAttribute("src")),
        ).toEqual(
          SLEEPER_KINDS.map(
            () => expect.stringMatching(/^data:image\/png/) as string,
          ),
        );
      });
    });

    describe("on a slow connection", () => {
      /** Renders the game with How to play's load held, and asks for it. */
      async function renderAsking(
        ask: (user: UserEvent) => Promise<void>,
      ): Promise<RenderedApp & { readonly help: HeldLoad }> {
        const help = heldLoad(HelpComponent);
        const app = await renderApp({
          provide: LOAD_HELP,
          useValue: help.load,
        });
        await ask(userEvent.setup());
        // Not settled, as the page settles only once the load is in.
        TestBed.tick();
        return { ...app, help };
      }

      it("has the menu's button busy while it loads", async () => {
        await renderAsking(askForHelp);

        expect(
          screen.getByRole("button", { name: "More actions" }),
        ).toHaveAttribute("aria-busy", "true");
      });

      it("has the card's button busy while it loads", async () => {
        await renderAsking(pressHelpOnCard);

        expect(
          screen.getByRole("button", { name: "How to play" }),
        ).toHaveAttribute("aria-busy", "true");
      });

      it("opens over the card once it has loaded, the card's button busy no more", async () => {
        const { help, settle } = await renderAsking(pressHelpOnCard);

        help.arrive();
        await settle();

        expect(helpDialog()).toBeVisible();
        expect(
          within(screen.getByRole("main")).getByRole("button", {
            name: "How to play",
            hidden: true,
          }),
        ).not.toHaveAttribute("aria-busy");
      });

      it("says it couldn't be loaded where it can't, the menu's button busy no more", async () => {
        const errors = collectErrors();
        const { help, settle } = await renderAsking(askForHelp);

        help.fail();
        await settle();

        expect(TestBed.inject(AnnouncerService).message()).toBe(
          HELP_FAILED_WORDS,
        );
        expect(
          screen.getByRole("button", { name: "More actions" }),
        ).not.toHaveAttribute("aria-busy");
        expect(errors).toHaveLength(1);
      });
    });
  });

  describe("a bug report", () => {
    installCompressionStreams();

    it("opens from the settings, filed as Fuzz Snooze's, the settings closed", async () => {
      const user = userEvent.setup();
      await renderApp();
      await openSettings(user);

      await user.click(screen.getByRole("button", { name: "Report a bug" }));
      const report = await screen.findByRole("dialog", {
        name: "Report a bug",
      });

      const link = within(report).getByRole("link", { name: /^Open GitHub/ });
      expect(
        new URL(link.getAttribute("href") ?? "").searchParams.get("title"),
      ).toBe("[Fuzz Snooze] ");
      expect(
        screen.queryByRole("dialog", { name: "Settings" }),
      ).not.toBeInTheDocument();
    });
  });
});
