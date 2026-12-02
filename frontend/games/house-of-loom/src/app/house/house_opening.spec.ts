import {
  Component,
  type ElementRef,
  ViewContainerRef,
  inject,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { collectErrors } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { type HeldLoad, OFFLINE, heldLoad } from "@fz/ui/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import type { Place } from "../../rules/game/game";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { ROOM_ART } from "../../view/art/room/room_art";
import { STAGE_ROLES } from "../../view/colors/palette";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { HouseCardComponent } from "./house_card.component";
import { HOUSE_FAILED_WORDS, houseOpening } from "./house_opening";
import { LOAD_HOUSE_CARD } from "./load_house_card";

/** The dressing room, the neck's shelf open, where a spec opens the card. */
const NECKS: Place = { kind: "dressingRoom", part: "neck" };

/** Stands in for the page: the bar, with House, busy while the card loads, and Sound; a shelf outside it; and the place the card goes. */
@Component({
  template: `
    <header #bar>
      <button
        type="button"
        [attr.aria-busy]="loading() || null"
        (click)="house()"
      >
        House
      </button>
      <button type="button">Sound</button>
    </header>
    <button type="button">Beanie</button>
    <ng-container #houseHost />
  `,
})
class HousePageComponent {
  private readonly game = inject(GameService);
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>("bar");
  private readonly houseHost = viewChild.required("houseHost", {
    read: ViewContainerRef,
  });
  protected readonly loading = houseOpening(
    () => this.houseHost(),
    () => this.bar().nativeElement,
  );

  /** Opens the house card, as the bar's House does. */
  protected house(): void {
    this.game.play({ kind: "house" });
  }
}

/** Describes the page rendered, the card's chunk held until the spec lets it arrive or fail. */
interface RenderedPage {
  /** Lets the page settle. */
  readonly settle: () => Promise<void>;
  /** The card's load. */
  readonly card: HeldLoad;
}

/** Renders the page on a page painted in a dark palette, which the card is drawn in, the card's chunk held. */
async function renderPage(): Promise<RenderedPage> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const card = heldLoad(HouseCardComponent);
  const { fixture } = await render(HousePageComponent, {
    providers: [{ provide: LOAD_HOUSE_CARD, useValue: card.load }],
  });
  return { settle: () => fixture.whenStable(), card };
}

/** Returns House. */
function house(): HTMLElement {
  return screen.getByRole("button", { name: "House" });
}

/** Returns every house card in the page, shut or open, read by its label, as a shut one has no name. */
function houseCards(): HTMLElement[] {
  return screen
    .queryAllByRole("dialog", { hidden: true })
    .filter((dialog) => dialog.getAttribute("aria-label") === "The house");
}

/** Returns the house card where it is open, or null. */
function openCard(): HTMLElement | null {
  return screen.queryByRole("dialog", { name: "The house" });
}

describe("houseOpening", () => {
  it("leaves the house card out of the page until the player first comes to it, as it loads only then", async () => {
    await renderPage();

    expect(houseCards()).toEqual([]);
  });

  it("shows House busy while the card loads", async () => {
    await renderPage();

    await userEvent.click(house());
    // Not settled, as the page settles only once the load is in.
    TestBed.tick();

    expect(house()).toHaveAttribute("aria-busy", "true");
  });

  it("loads the house's drawings as the card loads, not once it has", async () => {
    await renderPage();

    await userEvent.click(house());
    TestBed.tick();

    await vi.waitFor(() => {
      expect(TestBed.inject(HouseArtService).art()).toBe(ROOM_ART);
    });
  });

  it("opens the card once it has loaded", async () => {
    const { card, settle } = await renderPage();
    await userEvent.click(house());

    card.arrive();
    await settle();

    expect({
      open: openCard() !== null,
      busy: house().getAttribute("aria-busy"),
    }).toEqual({ open: true, busy: null });
  });

  it("opens the card for a game taken up at it", async () => {
    const { card, settle } = await renderPage();
    const game = TestBed.inject(GameService);

    game.takeUp({ ...game.game(), place: { kind: "houseCard" } });
    TestBed.tick();
    card.arrive();
    await settle();

    expect(openCard()).toBeVisible();
  });

  it("opens the card it made again, loading nothing more", async () => {
    const { card, settle } = await renderPage();
    await userEvent.click(house());
    card.arrive();
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await settle();

    await userEvent.click(house());
    await settle();

    expect(openCard()).toBeVisible();
  });

  describe("while the card loads", () => {
    /** Renders the page in the dressing room, the necks' shelf open, and opens the card, its chunk held. */
    async function loadingCard(): Promise<RenderedPage> {
      const page = await renderPage();
      const game = TestBed.inject(GameService);
      game.takeUp({ ...game.game(), place: NECKS });
      await userEvent.click(house());
      return page;
    }

    /** Returns where the player is. */
    function place(): Place {
      return TestBed.inject(GameService).game().place;
    }

    it("goes back where it was opened at Escape", async () => {
      await loadingCard();

      await userEvent.keyboard("{Escape}");

      expect([place(), house().getAttribute("aria-busy")]).toEqual([
        NECKS,
        null,
      ]);
    });

    it("goes back where it was opened at a press outside the bar", async () => {
      await loadingCard();

      fireEvent.pointerDown(screen.getByRole("button", { name: "Beanie" }));

      expect(place()).toEqual(NECKS);
    });

    it("goes back where it was opened at a key pressed outside the bar", async () => {
      await loadingCard();
      screen.getByRole("button", { name: "Beanie" }).focus();

      await userEvent.keyboard("z");

      expect(place()).toEqual(NECKS);
    });

    it.each([
      [
        "a press in the bar",
        () => userEvent.click(screen.getByRole("button", { name: "Sound" })),
      ],
      ["a key pressed in the bar", () => userEvent.keyboard("{Enter}")],
      ["Tab", () => userEvent.tab()],
    ])("stays at the card at %s", async (_, press) => {
      await loadingCard();

      await press();

      expect(place().kind).toBe("houseCard");
    });

    it("opens no card over where the player went back to, once it has loaded", async () => {
      const { card, settle } = await loadingCard();
      await userEvent.keyboard("{Escape}");

      card.arrive();
      await settle();

      expect(openCard()).toBeNull();
    });

    it("opens the card it went on loading at once at the next House", async () => {
      const { card, settle } = await loadingCard();
      await userEvent.keyboard("{Escape}");
      card.arrive();
      await settle();

      await userEvent.click(house());
      await settle();

      expect(openCard()).toBeVisible();
    });

    it("says nothing of a load that failed once the player went back", async () => {
      collectErrors();
      const { card, settle } = await loadingCard();
      await userEvent.keyboard("{Escape}");

      card.fail();
      await settle();

      expect(TestBed.inject(AnnouncerService).message()).toBe("");
    });
  });

  describe("where the card can't be loaded", () => {
    it("says so in the page's live region, back where it was opened, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const { card, settle } = await renderPage();
      const game = TestBed.inject(GameService);
      game.takeUp({ ...game.game(), place: NECKS });
      await userEvent.click(house());

      card.fail();
      await settle();

      expect({
        said: TestBed.inject(AnnouncerService).message(),
        busy: house().getAttribute("aria-busy"),
        place: TestBed.inject(GameService).game().place,
        cards: houseCards(),
        errors,
      }).toEqual({
        said: HOUSE_FAILED_WORDS,
        busy: null,
        place: NECKS,
        cards: [],
        errors: [OFFLINE],
      });
    });

    it("keeps Liana's news of a gift woven for the card she couldn't tell it on", async () => {
      collectErrors();
      const { card, settle } = await renderPage();
      const game = TestBed.inject(GameService);
      const woven = { kind: "item", id: "nightcap", name: "Nightcap" } as const;
      game.takeUp({
        ...game.game(),
        progress: { ...game.game().progress, woven },
      });
      await userEvent.click(house());

      card.fail();
      await settle();

      expect(game.game().progress.woven).toEqual(woven);
    });

    it("loads it again at the next House", async () => {
      collectErrors();
      const { card, settle } = await renderPage();
      await userEvent.click(house());
      card.fail();
      await settle();

      await userEvent.click(house());
      card.arrive();
      await settle();

      expect(openCard()).toBeVisible();
    });
  });
});
