import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { DialogComponent } from "@fz/ui/dialog";
import { render } from "@testing-library/angular";
import { PageCoverService } from "./page_cover.service";

/** A page with one dialog, open as the spec sets it. */
@Component({
  imports: [DialogComponent],
  template: `<fz-dialog [open]="open()" label="A card" />`,
})
class DialogPageComponent {
  readonly open = signal(false);
}

/** Returns whether the page is covered. */
function covered(): boolean {
  return TestBed.inject(PageCoverService).covered();
}

describe("PageCoverService", () => {
  it("says the page is uncovered while no dialog is open and no card is asked for", () => {
    expect(covered()).toBe(false);
  });

  it("says the page is covered while a dialog is open", async () => {
    const { fixture } = await render(DialogPageComponent);

    fixture.componentInstance.open.set(true);
    TestBed.tick();

    expect(covered()).toBe(true);
  });

  it("says the page is covered while a card the player asked for is on its way, before any dialog opens", () => {
    TestBed.inject(PageCoverService).cover(signal(true));

    expect(covered()).toBe(true);
  });

  it("says the page is uncovered once the card's opening falls", () => {
    const open = signal(true);
    TestBed.inject(PageCoverService).cover(open);

    open.set(false);

    expect(covered()).toBe(false);
  });

  it("stops counting a card at what counting it returned", () => {
    const stop = TestBed.inject(PageCoverService).cover(signal(true));

    stop();

    expect(covered()).toBe(false);
  });

  it("keeps counting the other cards as one stops", () => {
    const cover = TestBed.inject(PageCoverService);
    const stop = cover.cover(signal(true));
    cover.cover(signal(true));

    stop();

    expect(covered()).toBe(true);
  });
});
