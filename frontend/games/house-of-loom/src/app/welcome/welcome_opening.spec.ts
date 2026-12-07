import {
  Component,
  type Provider,
  ViewContainerRef,
  inject,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { collectErrors } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import {
  type HeldLoad,
  MemoryStorage,
  heldLoad,
  provideMemoryStorage,
} from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { SAVED_GAME_VERSION } from "../../rules/game/saved_game";
import { SAVED_GAME_KEY } from "../../rules/game/storage_keys";
import { LIANA_SAYS } from "../../rules/visits/liana_says";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { GameService } from "../play/game.service";
import { SavedGameService } from "../play/saved_game.service";
import { LOAD_WELCOME } from "./load_welcome";
import { WelcomeComponent } from "./welcome.component";
import { welcomeOpening } from "./welcome_opening";

/** Stands in for the page: the game kept taken up as it loads, and the place the welcome goes. */
@Component({ template: `<ng-container #welcomeHost />` })
class WelcomePageComponent {
  private readonly welcomeHost = viewChild.required("welcomeHost", {
    read: ViewContainerRef,
  });

  constructor() {
    inject(SavedGameService);
    welcomeOpening(() => this.welcomeHost());
  }
}

/** Describes the page rendered, the welcome's chunk held until the spec lets it arrive or fail, and how many loads were started. */
interface RenderedPage {
  readonly settle: () => Promise<void>;
  readonly welcome: HeldLoad;
  readonly loads: () => number;
}

/** Renders the page on a page painted in a dark palette, over the game kept in a store given, or a game begun anew, the welcome's chunk held, its loads counted. */
async function renderPage(...providers: Provider[]): Promise<RenderedPage> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const welcome = heldLoad(WelcomeComponent);
  let loads = 0;
  const { fixture } = await render(WelcomePageComponent, {
    providers: [
      ...providers,
      {
        provide: LOAD_WELCOME,
        useValue: () => {
          loads += 1;
          return welcome.load();
        },
      },
    ],
  });
  return { settle: () => fixture.whenStable(), welcome, loads: () => loads };
}

/** Returns Liana's welcome where it is open, or null. */
function shownWelcome(): HTMLElement | null {
  return screen.queryByRole("dialog", { name: LIANA_SAYS.hello });
}

/** Answers the welcome, closing it where the player is, as Esc does. */
function answer(): void {
  TestBed.inject(GameService).play({ kind: "welcome", answer: "close" });
  TestBed.tick();
}

/** Takes up a game whose welcome is answered, as a bug report's is taken up. */
function takeUpWelcomed(): void {
  const game = TestBed.inject(GameService);
  game.takeUp({ ...game.game(), welcomed: true });
  TestBed.tick();
}

/** Begins a new game, as Clear history does. */
function beginAnew(): void {
  TestBed.inject(GameService).newGame();
  TestBed.tick();
}

describe("welcomeOpening", () => {
  it("shows the welcome over a game kept, as every page loads, once it has loaded", async () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVED_GAME_KEY,
      JSON.stringify({ version: SAVED_GAME_VERSION }),
    );
    const { welcome, settle } = await renderPage(provideMemoryStorage(storage));

    welcome.arrive();
    await settle();

    expect(shownWelcome()).toBeVisible();
  });

  it("shows the welcome over a game begun anew, once it has loaded", async () => {
    const { welcome, settle } = await renderPage();

    welcome.arrive();
    await settle();

    expect(shownWelcome()).toBeVisible();
  });

  it("loads the welcome once, however often a new game begins", async () => {
    const { welcome, settle, loads } = await renderPage();
    welcome.arrive();
    await settle();
    answer();

    beginAnew();
    await settle();

    expect({ loads: loads(), shown: shownWelcome() !== null }).toEqual({
      loads: 1,
      shown: true,
    });
  });

  it("plays on without it where it can't be loaded, as the app's error handler is told why", async () => {
    const errors = collectErrors();
    const { welcome, settle } = await renderPage();

    welcome.fail();
    await settle();

    expect({ shown: shownWelcome(), errors: errors.length }).toEqual({
      shown: null,
      errors: 1,
    });
  });

  it("tries again the next time a welcome waits, where a load failed", async () => {
    collectErrors();
    const { welcome, settle, loads } = await renderPage();
    welcome.fail();
    await settle();
    takeUpWelcomed();

    beginAnew();

    expect(loads()).toBe(2);
  });
});
