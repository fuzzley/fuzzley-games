import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { cssHex } from "@fz/phaser/color";
import { paintRoles } from "@fz/style/testing";
import { ThemeService } from "@fz/ui/theme";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { LIANA_SAYS } from "../../rules/visits/liana_says";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { player, stopTime } from "../../testing/still_clock";
import { STAGE_ROLES } from "../../view/colors/palette";
import { PageCoverService } from "../cover/page_cover.service";
import { LOAD_HOUSE_CARD } from "../house/load_house_card";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import type { ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_HOUSE_ART } from "../tokens";
import { LOAD_VISIT_CARDS } from "../visit/load_visit_cards";
import { BEAM_MS, WELCOME_WORDS, WelcomeComponent } from "./welcome.component";

/** Describes the welcome rendered, and what a spec does with it. */
interface RenderedWelcome {
  readonly game: GameService;
  readonly kit: ViewKit;
  readonly settle: () => Promise<void>;
}

/** Renders the welcome on a page painted in a dark palette, the view's parts arrived, over a game begun anew, with any of it given. */
async function renderWelcome(
  game: Partial<Game> = {},
): Promise<RenderedWelcome> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(WelcomeComponent);
  const service = TestBed.inject(GameService);
  service.takeUp({ ...gameBegun(NEW_HOUSE), ...game });
  const kit = await TestBed.inject(ViewKitService).arrived;
  await fixture.whenStable();
  return { game: service, kit, settle: () => fixture.whenStable() };
}

/** Returns the open welcome. */
function welcome(): HTMLElement {
  return screen.getByRole("dialog", { name: LIANA_SAYS.hello });
}

/** Returns a choice's button, by its title. */
function choice(title: string): HTMLElement {
  return within(welcome()).getByRole("button", { name: title });
}

/** Returns Liana's picture on the welcome, or null where it shows none. */
function lianasPicture(): string | null {
  return welcome().querySelector(".liana img")?.getAttribute("src") ?? null;
}

/** Returns the picture on a choice, or null where it shows none. */
function pictureOn(button: HTMLElement): string | null {
  return button.querySelector("img")?.getAttribute("src") ?? null;
}

/** Lets Liana's beam at a choice made pass, and the page answer it. */
function beamed(): void {
  vi.advanceTimersByTime(BEAM_MS);
  TestBed.tick();
}

/** Returns Liana at her welcome in the page's mode, each face as an image's address. */
function lianaFaces(kit: ViewKit): ReturnType<ViewKit["welcomeLiana"]> {
  return kit.welcomeLiana(TestBed.inject(ThemeService).mode());
}

describe("WelcomeComponent", () => {
  it("opens over a game begun anew, named by Liana's hello and described by her question", async () => {
    await renderWelcome();

    expect(welcome()).toHaveAccessibleDescription(WELCOME_WORDS.question);
  });

  it("stays shut over a game whose welcome is answered", async () => {
    await renderWelcome({ welcomed: true });

    expect(
      screen.queryByRole("dialog", { name: LIANA_SAYS.hello }),
    ).not.toBeInTheDocument();
  });

  it("waits while the page is covered, as the settings the player asked for load, for a game begun anew", async () => {
    const { game, settle } = await renderWelcome({ welcomed: true });
    TestBed.inject(PageCoverService).cover(signal(true));

    game.takeUp(gameBegun(NEW_HOUSE));
    await settle();

    expect(
      screen.queryByRole("dialog", { name: LIANA_SAYS.hello }),
    ).not.toBeInTheDocument();
  });

  it("opens as the page is uncovered, the settings closed", async () => {
    const { game, settle } = await renderWelcome({ welcomed: true });
    const settings = signal(true);
    TestBed.inject(PageCoverService).cover(settings);
    game.takeUp(gameBegun(NEW_HOUSE));
    await settle();

    settings.set(false);
    await settle();

    expect(welcome()).toBeVisible();
  });

  it.each([
    [WELCOME_WORDS.grantWishes.title, WELCOME_WORDS.grantWishes.line],
    [WELCOME_WORDS.justPlay.title, WELCOME_WORDS.justPlay.line],
  ])(
    "offers %s as a button its title names and its line describes",
    async (title, line) => {
      await renderWelcome();

      expect(choice(title)).toHaveAccessibleDescription(line);
    },
  );

  it("hands Grant wishes the focus as it opens", async () => {
    await renderWelcome();

    expect(choice("Grant wishes")).toHaveFocus();
  });

  it("says how to change rooms, beside House's icon", async () => {
    await renderWelcome();

    expect(within(welcome()).getByText(WELCOME_WORDS.hint)).toBeVisible();
  });

  it("begins the first request at Grant wishes, Liana beaming first", async () => {
    const { game, kit } = await renderWelcome();
    stopTime();
    const user = player();

    await user.click(choice("Grant wishes"));
    const beaming = lianasPicture();
    beamed();

    expect([beaming, game.game().visit?.visit]).toEqual([
      lianaFaces(kit).glad,
      "request:first-customer",
    ]);
  });

  it("opens the house card at Just play", async () => {
    const { game } = await renderWelcome();
    stopTime();
    const user = player();

    await user.click(choice("Just play"));
    beamed();

    expect(game.game().place.kind).toBe("houseCard");
  });

  it("sounds the button's press as a choice is taken", async () => {
    const { game } = await renderWelcome();

    await userEvent.click(choice("Just play"));

    expect(game.aside()?.cues).toEqual([
      { kind: "play", atMs: 0, sound: "button" },
    ]);
  });

  it("plays the first choice taken alone, however many are pressed", async () => {
    const { game } = await renderWelcome();
    stopTime();
    const user = player();

    await user.click(choice("Grant wishes"));
    await user.click(choice("Just play"));
    beamed();

    expect([game.game().place.kind, game.game().visit?.visit]).toEqual([
      "dressingRoom",
      "request:first-customer",
    ]);
  });

  it("closes on the dressing room at Esc, answered", async () => {
    const { game, settle } = await renderWelcome();

    await userEvent.keyboard("{Escape}");
    await settle();

    expect([
      screen.queryByRole("dialog", { name: LIANA_SAYS.hello }),
      game.game().place.kind,
      game.game().welcomed,
    ]).toEqual([null, "dressingRoom", true]);
  });

  it.each([
    ["Grant wishes", "left"],
    ["Just play", "right"],
  ] as const)(
    "has Liana look at %s as it takes the focus",
    async (title, face) => {
      const { kit } = await renderWelcome();

      choice(title).focus();
      TestBed.tick();

      expect(lianasPicture()).toBe(lianaFaces(kit)[face]);
    },
  );

  it("has Liana look away as a choice loses the focus", async () => {
    const { kit } = await renderWelcome();
    choice("Just play").focus();

    choice("Just play").blur();
    TestBed.tick();

    expect(lianasPicture()).toBe(lianaFaces(kit).rest);
  });

  it("has Liana look at the choice under a pointer", async () => {
    const { kit } = await renderWelcome();

    await userEvent.hover(choice("Just play"));

    expect(lianasPicture()).toBe(lianaFaces(kit).right);
  });

  it("has Liana look back at the choice with the focus as a pointer leaves another", async () => {
    const { kit } = await renderWelcome();
    await userEvent.hover(choice("Just play"));

    await userEvent.unhover(choice("Just play"));

    expect(lianasPicture()).toBe(lianaFaces(kit).left);
  });

  it("has Liana look right at Grant wishes on a phone on its side, where she stands beside both choices", async () => {
    installFakeViewport(667, 375);
    const { kit } = await renderWelcome();

    choice("Grant wishes").focus();
    TestBed.tick();

    expect(lianasPicture()).toBe(lianaFaces(kit).right);
  });

  it("has Liana blink every few seconds while it waits, then look back at Grant wishes, which has the focus", async () => {
    vi.useFakeTimers({
      toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout"],
    });
    try {
      const { kit } = await renderWelcome();

      vi.advanceTimersByTime(4000);
      TestBed.tick();
      const blinking = lianasPicture();
      vi.advanceTimersByTime(200);
      TestBed.tick();

      expect([blinking, lianasPicture()]).toEqual([
        lianaFaces(kit).blink,
        lianaFaces(kit).left,
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the front door and the player's parlor as the house card draws them", async () => {
    const { kit, settle } = await renderWelcome();
    const art = TestBed.inject(HouseArtService);
    await vi.waitFor(() => {
      expect(art.art()).not.toBeNull();
    }, CHUNK_WAIT);
    await settle();

    const palette = TestBed.inject(StagePaletteService).paletteOf(kit)();
    const roomArt = art.art();
    expect([
      pictureOn(choice("Grant wishes")),
      pictureOn(choice("Just play")),
    ]).toEqual([
      kit.HOUSE_CARD.door(palette),
      roomArt && kit.HOUSE_CARD.room(NEW_HOUSE.parlor, palette, roomArt),
    ]);
  });

  it("is sewn in Liana's berry, as the house card is", async () => {
    const { kit } = await renderWelcome();

    const palette = TestBed.inject(StagePaletteService).paletteOf(kit)();
    const { stitch } = kit.HOUSE_CARD.thread(palette);
    const sewn = welcome().querySelector<HTMLElement>(".card");
    expect(sewn?.style.getPropertyValue("--thread")).toBe(cssHex(stitch));
  });

  it("plays the choice made all the same at Esc while Liana beams at it", async () => {
    const { game } = await renderWelcome();
    stopTime();
    const user = player();
    await user.click(choice("Just play"));

    await user.keyboard("{Escape}");
    beamed();

    expect(game.game().place.kind).toBe("houseCard");
  });

  it("shows Just play's picture only once the house's drawings have arrived", async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LOAD_HOUSE_ART,
          useValue: () => new Promise(() => undefined),
        },
      ],
    });

    const { kit } = await renderWelcome();

    const palette = TestBed.inject(StagePaletteService).paletteOf(kit)();
    expect([
      pictureOn(choice("Grant wishes")),
      pictureOn(choice("Just play")),
    ]).toEqual([kit.HOUSE_CARD.door(palette), null]);
  });

  // A fetch ahead left unhandled as it fails fails the run, as Vitest fails
  // one for any rejection no handler takes.
  it("opens all the same where a chunk it fetches ahead can't be fetched", async () => {
    const offline = (): Promise<never> => Promise.reject(new Error("Offline"));
    TestBed.configureTestingModule({
      providers: [
        { provide: LOAD_HOUSE_CARD, useValue: offline },
        { provide: LOAD_VISIT_CARDS, useValue: offline },
      ],
    });

    const { settle } = await renderWelcome();
    await settle();

    expect(welcome()).toBeVisible();
  });

  it("fetches the house card's and the visits' cards' chunks ahead, as either choice opens one", async () => {
    const fetched: string[] = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LOAD_HOUSE_CARD,
          useValue: () => {
            fetched.push("house card");
            return new Promise(() => undefined);
          },
        },
        {
          provide: LOAD_VISIT_CARDS,
          useValue: () => {
            fetched.push("visits' cards");
            return new Promise(() => undefined);
          },
        },
      ],
    });

    await renderWelcome();

    expect(fetched).toEqual(["house card", "visits' cards"]);
  });
});
