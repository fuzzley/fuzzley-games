import {
  Component,
  type ElementRef,
  ErrorHandler,
  InjectionToken,
  ViewContainerRef,
  computed,
  inject,
  input,
  inputBinding,
  output,
  viewChild,
} from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { DialogComponent } from "@fz/ui/dialog";
import type { ComponentLoad } from "@fz/ui/on_demand";
import { type HeldLoad, OFFLINE, heldLoad } from "@fz/ui/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { type BarCard, barCardOpening } from "./bar_card_opening";

/** Spoken when the test card chunk fails to load. */
const CARD_FAILED_WORDS =
  "The card couldn't be loaded. Check your connection and try again.";

/** Supplies the card definition for the test page. */
const TEST_CARD = new InjectionToken<BarCard>("TEST_CARD");

/** Stands in for an on-demand dialog opened from the bar. */
@Component({
  selector: "fz-test-bar-card",
  imports: [DialogComponent],
  template: `
    <fz-dialog [open]="open()" label="Test card" (closed)="closed.emit()">
      <p>{{ note() }}</p>
    </fz-dialog>
  `,
})
class FakeBarCardComponent {
  readonly open = input.required<boolean>();
  readonly note = input("No note");
  readonly closed = output();
}

/** Stands in for a game page with a bar, an outside control, and a card host. */
@Component({
  selector: "fz-test-bar-card-page",
  template: `
    <header #bar>
      <button
        type="button"
        [attr.aria-busy]="card.loading() || null"
        (click)="card.ask()"
      >
        Open card
      </button>
      <button type="button" (click)="card.drop()">Other bar button</button>
    </header>
    <button type="button">Outside</button>
    <ng-container #cardHost />
  `,
})
class BarCardPageComponent {
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>("bar");
  private readonly cardHost = viewChild.required("cardHost", {
    read: ViewContainerRef,
  });
  readonly card = barCardOpening(
    inject(TEST_CARD),
    () => this.cardHost(),
    () => this.bar().nativeElement,
  );
}

/** What a spec gets back from rendering the test page. */
interface RenderedPage {
  readonly fixture: ComponentFixture<BarCardPageComponent>;
  readonly reported: readonly unknown[];
  readonly settle: () => Promise<void>;
}

/** Renders the page with the given card configuration. */
async function renderPage(card: BarCard): Promise<RenderedPage> {
  const reported: unknown[] = [];
  const { fixture } = await render(BarCardPageComponent, {
    providers: [
      { provide: TEST_CARD, useValue: card },
      {
        provide: ErrorHandler,
        useValue: {
          handleError: (error: unknown) => {
            reported.push(error);
          },
        },
      },
    ],
  });
  return {
    fixture,
    reported,
    settle: () => fixture.whenStable(),
  };
}

/** Renders the page with an immediately resolving card load. */
function renderImmediatePage(
  bindings?: BarCard["bindings"],
): Promise<RenderedPage> {
  const load: ComponentLoad = () => Promise.resolve(FakeBarCardComponent);
  return renderPage({
    load,
    failedWords: CARD_FAILED_WORDS,
    ...(bindings === undefined ? {} : { bindings }),
  });
}

/** Renders the page with a held card load until the spec lets it arrive or fail. */
async function renderHeldPage(): Promise<RenderedPage & { card: HeldLoad }> {
  const card = heldLoad(FakeBarCardComponent);
  const page = await renderPage({
    load: card.load,
    failedWords: CARD_FAILED_WORDS,
  });
  return { ...page, card };
}

/** Returns a button inside the test bar. */
function barButton(name: string): HTMLElement {
  return within(screen.getByRole("banner")).getByRole("button", { name });
}

/** Returns the button outside the bar. */
function outsideButton(): HTMLElement {
  return screen.getByRole("button", { name: "Outside" });
}

/** Returns all rendered Test card dialogs, hidden or visible. */
function cardDialogs(): HTMLElement[] {
  return screen
    .queryAllByRole("dialog", { hidden: true })
    .filter((dialog) => dialog.getAttribute("aria-label") === "Test card");
}

/** Returns the visible Test card dialog, or null. */
function openCard(): HTMLElement | null {
  return screen.queryByRole("dialog", { name: "Test card" });
}

describe("barCardOpening", () => {
  it("leaves the card out of the page until first asked", async () => {
    await renderImmediatePage();

    expect(cardDialogs()).toEqual([]);
  });

  it("loads and opens the card when asked", async () => {
    const { settle } = await renderImmediatePage();

    await userEvent.click(barButton("Open card"));
    await settle();

    expect(openCard()).toBeVisible();
  });

  it("closes the card when its closed output emits", async () => {
    const { settle } = await renderImmediatePage();
    await userEvent.click(barButton("Open card"));
    await settle();

    await userEvent.keyboard("{Escape}");
    await settle();

    expect(openCard()).toBeNull();
  });

  it("reopens the existing card instance on a second ask", async () => {
    const { settle } = await renderImmediatePage();
    await userEvent.click(barButton("Open card"));
    await settle();
    await userEvent.keyboard("{Escape}");
    await settle();

    await userEvent.click(barButton("Open card"));
    await settle();

    expect(cardDialogs()).toEqual([openCard()]);
  });

  it("passes extra bindings derived from the card's open signal", async () => {
    const { settle } = await renderImmediatePage((open) => [
      inputBinding(
        "note",
        computed(() => (open() ? "Shown note" : "Hidden note")),
      ),
    ]);

    await userEvent.click(barButton("Open card"));
    await settle();

    expect(screen.getByText("Shown note")).toBeVisible();
  });

  describe("on a slow connection", () => {
    it("marks the bar button busy while loading", async () => {
      await renderHeldPage();

      await userEvent.click(barButton("Open card"));
      TestBed.tick();

      expect(barButton("Open card")).toHaveAttribute("aria-busy", "true");
    });

    it("opens once loaded and clears busy", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      card.arrive();
      await settle();

      expect(openCard()).toBeVisible();
      expect(barButton("Open card")).not.toHaveAttribute("aria-busy");
    });

    it("awaits the in-flight load on a second ask and announces failure only once", async () => {
      const { fixture, card, settle } = await renderHeldPage();
      const say = vi.spyOn(TestBed.inject(AnnouncerService), "say");
      const first = fixture.componentInstance.card.ask();
      let secondDone = false;

      const second = fixture.componentInstance.card.ask().then(() => {
        secondDone = true;
      });
      await Promise.resolve();
      const doneBeforeFailure = secondDone;
      card.fail();
      await Promise.all([first, second]);
      await settle();

      expect(doneBeforeFailure).toBe(false);
      expect(secondDone).toBe(true);
      expect(say.mock.calls).toEqual([[CARD_FAILED_WORDS]]);
    });

    it("opens if asked again after dropping while the first load is still in flight", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));
      await userEvent.click(barButton("Other bar button"));

      await userEvent.click(barButton("Open card"));
      card.arrive();
      await settle();

      expect(openCard()).toBeVisible();
      expect(barButton("Open card")).not.toHaveAttribute("aria-busy");
    });

    it("reuses a dropped load that arrived when asked again later", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));
      await userEvent.keyboard("{Escape}");
      card.arrive();
      await settle();

      await userEvent.click(barButton("Open card"));
      TestBed.tick();

      expect(openCard()).toBeVisible();
      expect(barButton("Open card")).not.toHaveAttribute("aria-busy");
      expect(cardDialogs()).toEqual([openCard()]);
    });

    it("stops dropping on focusin after the host is destroyed", async () => {
      const { fixture } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      fixture.destroy();
      fireEvent.focusIn(document.body);

      expect(fixture.componentInstance.card.loading()).toBe(true);
    });

    it("drops the pending opening when drop() is called", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      await userEvent.click(barButton("Other bar button"));
      card.arrive();
      await settle();

      expect(openCard()).toBeNull();
      expect(barButton("Open card")).not.toHaveAttribute("aria-busy");
    });

    it("leaves a loaded open card alone when drop() is called", async () => {
      const { settle } = await renderImmediatePage();
      await userEvent.click(barButton("Open card"));
      await settle();

      fireEvent.click(barButton("Other bar button"));
      await settle();

      expect(openCard()).toBeVisible();
    });

    it("drops the pending opening on Escape", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      await userEvent.keyboard("{Escape}");
      card.arrive();
      await settle();

      expect(openCard()).toBeNull();
      expect(barButton("Open card")).not.toHaveAttribute("aria-busy");
    });

    it("drops the pending opening when focus leaves the bar", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      outsideButton().focus();
      card.arrive();
      await settle();

      expect(openCard()).toBeNull();
    });

    it("keeps the pending opening when focus moves within the bar", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      barButton("Other bar button").focus();
      card.arrive();
      await settle();

      expect(openCard()).toBeVisible();
    });

    it("drops the pending opening on a pointer press outside the bar", async () => {
      const { card, settle } = await renderHeldPage();
      fireEvent.click(barButton("Open card"));

      fireEvent.pointerDown(outsideButton());
      card.arrive();
      await settle();

      expect(openCard()).toBeNull();
    });

    it("drops the pending opening on a non-passing key outside the bar", async () => {
      const { card, settle } = await renderHeldPage();
      fireEvent.click(barButton("Open card"));

      fireEvent.keyDown(outsideButton(), { key: " " });
      card.arrive();
      await settle();

      expect(openCard()).toBeNull();
    });

    it("keeps the pending opening on a passing key outside the bar", async () => {
      const { card, settle } = await renderHeldPage();
      fireEvent.click(barButton("Open card"));

      fireEvent.keyDown(outsideButton(), { key: "Tab" });
      card.arrive();
      await settle();

      expect(openCard()).toBeVisible();
    });

    it("announces failedWords and reports the error when the load fails", async () => {
      const { card, reported, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      card.fail();
      await settle();

      expect(TestBed.inject(AnnouncerService).message()).toBe(
        CARD_FAILED_WORDS,
      );
      expect(barButton("Open card")).not.toHaveAttribute("aria-busy");
      expect(cardDialogs()).toEqual([]);
      expect(reported).toEqual([OFFLINE]);
    });

    it("announces nothing when a dropped opening fails", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));

      await userEvent.keyboard("{Escape}");
      card.fail();
      await settle();

      expect(TestBed.inject(AnnouncerService).message()).toBe("");
    });

    it("retries loading on the next ask after a failed load", async () => {
      const { card, settle } = await renderHeldPage();
      await userEvent.click(barButton("Open card"));
      card.fail();
      await settle();

      await userEvent.click(barButton("Open card"));
      card.arrive();
      await settle();

      expect(openCard()).toBeVisible();
    });

    it.each([
      [
        "fails",
        (card: HeldLoad) => {
          card.fail();
        },
      ],
      [
        "arrives",
        (card: HeldLoad) => {
          card.arrive();
        },
      ],
    ])(
      "announces nothing if the host is destroyed before the load %s",
      async (_, finish) => {
        const { fixture, card } = await renderHeldPage();
        const announcer = TestBed.inject(AnnouncerService);
        await userEvent.click(barButton("Open card"));

        fixture.destroy();
        finish(card);
        await new Promise((resolve) => setTimeout(resolve));

        expect(announcer.message()).toBe("");
      },
    );
  });
});
