import {
  Component,
  type Signal,
  type WritableSignal,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { BarCardOpening } from "@fz/game-ui/bar_card";
import { coveringPage, risenWhenUncovered } from "./page_cover";
import { PageCoverService } from "./page_cover.service";

/** Returns an opening whose `open` the spec sets, as a card the bar opens would. */
function openingOf(open: Signal<boolean>): BarCardOpening {
  return {
    open,
    loading: signal(false),
    ask: () => Promise.resolve(),
    drop: () => undefined,
  };
}

/** A page that asks for a card as it is made, counting it as covering the page. */
@Component({ template: "" })
class AskingPageComponent {
  readonly opening = coveringPage(openingOf(signal(true)));
}

/** Returns whether a card is up, due as the spec sets it, as `risenWhenUncovered()` says. */
function risenOf(due: Signal<boolean>): Signal<boolean> {
  return TestBed.runInInjectionContext(() => risenWhenUncovered(due));
}

/** Counts a card on its way as covering the page, and returns its `open`, which the spec lowers as it closes. */
function cardAskedFor(): WritableSignal<boolean> {
  const open = signal(true);
  TestBed.inject(PageCoverService).cover(open);
  return open;
}

describe("risenWhenUncovered", () => {
  it("is down while the card is not due", () => {
    expect(risenOf(signal(false))()).toBe(false);
  });

  it("rises at once where the card is due over a page uncovered", () => {
    expect(risenOf(signal(true))()).toBe(true);
  });

  it("waits while the page is covered", () => {
    cardAskedFor();

    expect(risenOf(signal(true))()).toBe(false);
  });

  it("rises as the page is uncovered", () => {
    const asked = cardAskedFor();
    const risen = risenOf(signal(true));
    risen();

    asked.set(false);

    expect(risen()).toBe(true);
  });

  it("stays up as the page is covered once it has risen, as it covers the page itself", () => {
    const risen = risenOf(signal(true));
    risen();

    cardAskedFor();

    expect(risen()).toBe(true);
  });

  it("goes down as the card is due no longer", () => {
    const due = signal(true);
    const risen = risenOf(due);
    risen();

    due.set(false);

    expect(risen()).toBe(false);
  });

  it("waits again, once down, while the page is covered", () => {
    const due = signal(true);
    const risen = risenOf(due);
    risen();
    due.set(false);
    risen();
    cardAskedFor();

    due.set(true);

    expect(risen()).toBe(false);
  });
});

describe("coveringPage", () => {
  it("hands back the opening it is given", () => {
    const opening = openingOf(signal(false));

    expect(TestBed.runInInjectionContext(() => coveringPage(opening))).toBe(
      opening,
    );
  });

  it("counts the card as covering the page while its opening holds", () => {
    TestBed.runInInjectionContext(() => coveringPage(openingOf(signal(true))));

    expect(TestBed.inject(PageCoverService).covered()).toBe(true);
  });

  it("stops counting the card as its injection context ends", () => {
    const page = TestBed.createComponent(AskingPageComponent);

    page.destroy();

    expect(TestBed.inject(PageCoverService).covered()).toBe(false);
  });
});
