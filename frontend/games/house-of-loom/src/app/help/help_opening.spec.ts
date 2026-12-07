import {
  Component,
  type ElementRef,
  ViewContainerRef,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { HELP_FAILED_WORDS } from "@fz/game-ui/help_dialog";
import { collectErrors } from "@fz/phaser/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { type HeldLoad, OFFLINE, heldLoad } from "@fz/ui/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { HelpComponent } from "./help.component";
import { helpOpening } from "./help_opening";
import { LOAD_HELP } from "./load_help";

/** Stands in for the page: a bar with How to play, a tile outside it, and the place How to play goes. */
@Component({
  template: `
    <header #bar>
      <button
        type="button"
        [attr.aria-busy]="help.loading() || null"
        (click)="help.ask()"
      >
        How to play
      </button>
      <button type="button">Sound</button>
    </header>
    <button type="button">Crown</button>
    <ng-container #helpHost />
  `,
})
class HelpPageComponent {
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>("bar");
  private readonly helpHost = viewChild.required("helpHost", {
    read: ViewContainerRef,
  });
  protected readonly help = helpOpening(
    () => this.helpHost(),
    () => this.bar().nativeElement,
  );
}

/** Describes the page rendered, and what a spec does with it. */
interface RenderedPage {
  /** Lets the page settle. */
  readonly settle: () => Promise<void>;
}

/** Renders the page, How to play loaded as the game loads it. */
async function renderPage(): Promise<RenderedPage> {
  const { fixture } = await render(HelpPageComponent);
  return { settle: () => fixture.whenStable() };
}

/** Renders the page, How to play's chunk held until the spec lets it arrive or fail, and returns its load. */
async function renderHeldHelp(): Promise<RenderedPage & { help: HeldLoad }> {
  const help = heldLoad(HelpComponent);
  TestBed.configureTestingModule({
    providers: [{ provide: LOAD_HELP, useValue: help.load }],
  });
  return { ...(await renderPage()), help };
}

/** Returns the bar's button a name names. */
function barButton(name: string): HTMLElement {
  return within(screen.getByRole("banner")).getByRole("button", { name });
}

/** Returns the tile outside the bar. */
function tile(): HTMLElement {
  return screen.getByRole("button", { name: "Crown" });
}

/**
 * Returns every How to play dialog in the page, shut or open. A shut one is
 * hidden, and Testing Library gives a hidden element no name, so the label
 * is read off each dialog.
 */
function helpDialogs(): HTMLElement[] {
  return screen
    .queryAllByRole("dialog", { hidden: true })
    .filter((dialog) => dialog.getAttribute("aria-label") === "How to play");
}

/** Returns How to play's dialog where it is open, or null. */
function openHelp(): HTMLElement | null {
  return screen.queryByRole("dialog", { name: "How to play" });
}

describe("helpOpening", () => {
  it("leaves How to play out of the page until it first opens, as it loads only then", async () => {
    await renderPage();

    expect(helpDialogs()).toEqual([]);
  });

  it("opens How to play as the bar asks", async () => {
    const { settle } = await renderPage();

    await userEvent.click(barButton("How to play"));
    await settle();

    expect(openHelp()).toBeVisible();
  });

  it("closes it at Escape", async () => {
    const { settle } = await renderPage();
    await userEvent.click(barButton("How to play"));
    await settle();

    await userEvent.keyboard("{Escape}");
    await settle();

    expect(openHelp()).not.toBeInTheDocument();
  });

  it("opens the one it loaded again", async () => {
    const { settle } = await renderPage();
    await userEvent.click(barButton("How to play"));
    await settle();
    await userEvent.keyboard("{Escape}");
    await settle();

    await userEvent.click(barButton("How to play"));
    await settle();

    expect(helpDialogs()).toEqual([openHelp()]);
  });

  describe("on a slow connection", () => {
    it("shows the bar's button busy while it loads", async () => {
      await renderHeldHelp();

      await userEvent.click(barButton("How to play"));
      // Not settled, as the page settles only once the load is in.
      TestBed.tick();

      expect(barButton("How to play")).toHaveAttribute("aria-busy", "true");
    });

    it("opens once it has loaded, its button no longer busy", async () => {
      const { help, settle } = await renderHeldHelp();
      await userEvent.click(barButton("How to play"));

      help.arrive();
      await settle();

      expect({
        dialog: openHelp(),
        busy: barButton("How to play").getAttribute("aria-busy"),
      }).toEqual({ dialog: expect.toBeVisible() as unknown, busy: null });
    });

    it("drops the opening at Escape, so it doesn't open over the stage later", async () => {
      const { help, settle } = await renderHeldHelp();
      await userEvent.click(barButton("How to play"));

      await userEvent.keyboard("{Escape}");
      help.arrive();
      await settle();

      expect({
        dialog: openHelp(),
        busy: barButton("How to play").getAttribute("aria-busy"),
      }).toEqual({ dialog: null, busy: null });
    });

    it("drops the opening as the focus leaves the bar", async () => {
      const { help, settle } = await renderHeldHelp();
      await userEvent.click(barButton("How to play"));

      tile().focus();
      help.arrive();
      await settle();

      expect(openHelp()).not.toBeInTheDocument();
    });

    it("drops the opening at a press outside the bar, where the press moved no focus", async () => {
      const { help, settle } = await renderHeldHelp();
      tile().focus();
      // A click that focuses no button, as Safari's.
      fireEvent.click(barButton("How to play"));

      fireEvent.pointerDown(tile());
      help.arrive();
      await settle();

      expect(openHelp()).not.toBeInTheDocument();
    });

    it("drops the opening at a key pressed outside the bar, where the press moved no focus", async () => {
      const { help, settle } = await renderHeldHelp();
      tile().focus();
      fireEvent.click(barButton("How to play"));

      fireEvent.keyDown(tile(), { key: " ", code: "Space" });
      help.arrive();
      await settle();

      expect(openHelp()).not.toBeInTheDocument();
    });

    it.each(["Tab", "Shift"])(
      "keeps the opening at %s outside the bar, which moves along the page or modifies a key",
      async (key) => {
        const { help, settle } = await renderHeldHelp();
        fireEvent.click(barButton("How to play"));

        fireEvent.keyDown(tile(), { key });
        help.arrive();
        await settle();

        expect(openHelp()).toBeVisible();
      },
    );

    it("keeps the opening at a press in the bar", async () => {
      const { help, settle } = await renderHeldHelp();
      fireEvent.click(barButton("How to play"));

      fireEvent.pointerDown(barButton("Sound"));
      help.arrive();
      await settle();

      expect(openHelp()).toBeVisible();
    });

    it("says in the page's live region that it couldn't be loaded, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const { help, settle } = await renderHeldHelp();
      await userEvent.click(barButton("How to play"));

      help.fail();
      await settle();

      expect({
        said: TestBed.inject(AnnouncerService).message(),
        busy: barButton("How to play").getAttribute("aria-busy"),
        dialogs: helpDialogs(),
        errors,
      }).toEqual({
        said: HELP_FAILED_WORDS,
        busy: null,
        dialogs: [],
        errors: [OFFLINE],
      });
    });

    it("says nothing of a load that failed once the opening was dropped", async () => {
      collectErrors();
      const { help, settle } = await renderHeldHelp();
      await userEvent.click(barButton("How to play"));

      await userEvent.keyboard("{Escape}");
      help.fail();
      await settle();

      expect(TestBed.inject(AnnouncerService).message()).toBe("");
    });

    it("loads it again at the next press after a load failed", async () => {
      collectErrors();
      const { help, settle } = await renderHeldHelp();
      await userEvent.click(barButton("How to play"));
      help.fail();
      await settle();

      await userEvent.click(barButton("How to play"));
      help.arrive();
      await settle();

      expect(openHelp()).toBeVisible();
    });
  });
});
