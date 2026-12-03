import {
  Component,
  type ElementRef,
  ViewContainerRef,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { collectErrors } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { type HeldLoad, heldLoad } from "@fz/ui/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import type { Game, Place, ShelfPlace } from "../../rules/game/game";
import { BARE } from "../../rules/look/look";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { GameService } from "../play/game.service";
import { LOAD_VISIT_CARDS } from "./load_visit_cards";
import { VisitCardsComponent } from "./visit_cards.component";
import {
  FRONT_DOOR_FAILED_WORDS,
  visitCardsOpening,
} from "./visit_cards_opening";

/** The dressing room, the neck's shelf open, where a spec comes to the front door from. */
const NECKS: ShelfPlace = { kind: "dressingRoom", part: "neck" };

/** The front door, come to over the dressing room. */
const AT_DOOR: Place = { kind: "frontDoor", over: NECKS };

/** Stands in for the page: the bar, with Sound; a shelf outside it; and the place the cards go. */
@Component({
  template: `
    <header #bar><button type="button">Sound</button></header>
    <button type="button">Beanie</button>
    <ng-container #visitsHost />
  `,
})
class VisitsPageComponent {
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>("bar");
  private readonly visitsHost = viewChild.required("visitsHost", {
    read: ViewContainerRef,
  });

  constructor() {
    visitCardsOpening(
      () => this.visitsHost(),
      () => this.bar().nativeElement,
    );
  }
}

/** Describes the page rendered, the cards' chunk held until the spec lets it arrive or fail, and how many loads were started. */
interface RenderedPage {
  readonly settle: () => Promise<void>;
  readonly cards: HeldLoad;
  readonly loads: () => number;
}

/** Renders the page on a page painted in a dark palette, the cards' chunk held, its loads counted. */
async function renderPage(): Promise<RenderedPage> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const cards = heldLoad(VisitCardsComponent);
  let loads = 0;
  const { fixture } = await render(VisitsPageComponent, {
    providers: [
      {
        provide: LOAD_VISIT_CARDS,
        useValue: () => {
          loads += 1;
          return cards.load();
        },
      },
    ],
  });
  return { settle: () => fixture.whenStable(), cards, loads: () => loads };
}

/** Takes up the game as it is, with any of it given. */
function takeUp(game: Partial<Game>): void {
  const service = TestBed.inject(GameService);
  service.takeUp({ ...service.game(), ...game });
  TestBed.tick();
}

/** Returns where the player is. */
function place(): Place {
  return TestBed.inject(GameService).game().place;
}

/** Returns the front door's card where it is open, or null. */
function frontDoor(): HTMLElement | null {
  return screen.queryByRole("dialog", { name: "At the front door" });
}

/** Lets what the page started run until the next task, as a load that failed hands on to the next, which `whenStable()` would wait for too. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve);
  });
}

/** Waits for the result of the first request done bare, which grants none of its wishes, and returns it. */
function doneResult(): Promise<HTMLElement> {
  return screen.findByRole(
    "dialog",
    { name: "No wishes granted" },
    { timeout: 3000 },
  );
}

describe("visitCardsOpening", () => {
  it("loads nothing while no visit is near", async () => {
    const { loads } = await renderPage();

    takeUp({ place: { kind: "room", room: "parlor", part: "rug" } });

    expect(loads()).toBe(0);
  });

  it.each<[string, Partial<Game>]>([
    [
      "the house card, a tap from the front door",
      { place: { kind: "houseCard" } },
    ],
    ["the front door", { place: AT_DOOR }],
    [
      "a visit in play",
      { visit: { visit: "request:first-customer", arrived: BARE } },
    ],
  ])("loads the cards at %s", async (_, game) => {
    const { loads } = await renderPage();

    takeUp(game);

    expect(loads()).toBe(1);
  });

  it("shows the front door's card once the cards have loaded", async () => {
    const { cards, settle } = await renderPage();
    takeUp({ place: AT_DOOR });

    cards.arrive();
    await settle();

    expect(frontDoor()).toBeVisible();
  });

  it("loads the cards once, however often a visit nears", async () => {
    const { cards, settle, loads } = await renderPage();
    takeUp({ place: { kind: "houseCard" } });
    cards.arrive();
    await settle();

    takeUp({ place: AT_DOOR });
    await settle();

    expect(loads()).toBe(1);
  });

  describe("while the cards load at the front door", () => {
    it("goes back where the player came from at Escape", async () => {
      await renderPage();
      takeUp({ place: AT_DOOR });

      await userEvent.keyboard("{Escape}");

      expect(place()).toEqual(NECKS);
    });

    it("goes back where the player came from at a press outside the bar", async () => {
      await renderPage();
      takeUp({ place: AT_DOOR });

      fireEvent.pointerDown(screen.getByRole("button", { name: "Beanie" }));

      expect(place()).toEqual(NECKS);
    });

    it("goes back where the player came from at a key pressed outside the bar", async () => {
      await renderPage();
      takeUp({ place: AT_DOOR });
      screen.getByRole("button", { name: "Beanie" }).focus();

      await userEvent.keyboard("z");

      expect(place()).toEqual(NECKS);
    });

    it.each([
      [
        "a press in the bar",
        () => userEvent.click(screen.getByRole("button", { name: "Sound" })),
      ],
      ["Tab", () => userEvent.tab()],
    ])("stays at the front door at %s", async (_, press) => {
      await renderPage();
      takeUp({ place: AT_DOOR });

      await press();

      expect(place()).toEqual(AT_DOOR);
    });

    it("stays where the player is at a key away from the front door", async () => {
      await renderPage();
      takeUp({ place: { kind: "houseCard", over: NECKS } });

      await userEvent.keyboard("{Escape}");

      expect(place()).toEqual({ kind: "houseCard", over: NECKS });
    });

    it("stays at the front door once the cards have loaded", async () => {
      const { cards, settle } = await renderPage();
      takeUp({ place: AT_DOOR });
      cards.arrive();
      await settle();

      fireEvent.pointerDown(screen.getByRole("button", { name: "Beanie" }));

      expect(place()).toEqual(AT_DOOR);
    });
  });

  describe("where the cards can't be loaded", () => {
    it("says so at the front door, back where the player came from, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const { cards, settle } = await renderPage();
      takeUp({ place: AT_DOOR });

      cards.fail();
      await settle();

      expect({
        said: TestBed.inject(AnnouncerService).message(),
        place: place(),
        errors: errors.length,
      }).toEqual({ said: FRONT_DOOR_FAILED_WORDS, place: NECKS, errors: 1 });
    });

    it("says nothing away from the front door", async () => {
      collectErrors();
      const { cards, settle } = await renderPage();
      takeUp({ place: { kind: "houseCard" } });

      cards.fail();
      await settle();

      expect(TestBed.inject(AnnouncerService).message()).toBe("");
    });

    it("tries again as the visit in play is done, and shows its result", async () => {
      collectErrors();
      const { cards, settle } = await renderPage();
      takeUp({ visit: { visit: "request:first-customer", arrived: BARE } });
      cards.fail();
      await settle();

      TestBed.inject(GameService).play({ kind: "done" });
      TestBed.tick();
      cards.arrive();
      await settle();

      expect(await doneResult()).toBeVisible();
    });

    it("tries again where the load on its way as the visit is done fails, and shows its result", async () => {
      collectErrors();
      const { cards, settle } = await renderPage();
      takeUp({ visit: { visit: "request:first-customer", arrived: BARE } });
      TestBed.inject(GameService).play({ kind: "done" });
      TestBed.tick();

      cards.fail();
      await nextTask();
      cards.arrive();
      await settle();

      expect(await doneResult()).toBeVisible();
    });

    it("tries again at the next place a visit nears from", async () => {
      collectErrors();
      const { cards, settle, loads } = await renderPage();
      takeUp({ place: { kind: "houseCard" } });
      cards.fail();
      await settle();

      takeUp({ place: AT_DOOR });

      expect(loads()).toBe(2);
    });
  });
});
