import {
  Component,
  type ElementRef,
  ViewContainerRef,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { collectErrors } from "@fz/phaser/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { paintRoles } from "@fz/style/testing";
import { type HeldLoad, OFFLINE, heldLoad } from "@fz/ui/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { LOAD_LOOKS } from "./load_looks";
import { LooksComponent } from "./looks.component";
import { LOOKS_FAILED_WORDS, looksOpening } from "./looks_opening";

/** Stands in for the page: a panel with Looks, busy while Looks loads, a tile outside it, and the place Looks goes. */
@Component({
  template: `
    <section #panel aria-label="Panel">
      <button
        type="button"
        [attr.aria-busy]="looks.loading() || null"
        (click)="looks.ask()"
      >
        Looks
      </button>
    </section>
    <button type="button">Crown</button>
    <ng-container #looksHost />
  `,
})
class LooksPageComponent {
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel");
  private readonly looksHost = viewChild.required("looksHost", {
    read: ViewContainerRef,
  });
  protected readonly looks = looksOpening(
    () => this.looksHost(),
    () => this.panel().nativeElement,
  );
}

/** Describes the page rendered, and what a spec does with it. */
interface RenderedPage {
  /** Lets the page settle. */
  readonly settle: () => Promise<void>;
}

/** Renders the page, Looks loaded as the game loads it, on a page painted in a dark palette, which its pictures are drawn in. */
async function renderPage(): Promise<RenderedPage> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(LooksPageComponent);
  return { settle: () => fixture.whenStable() };
}

/** Renders the page, Looks' chunk held until the spec lets it arrive or fail, and returns its load. */
async function renderHeldLooks(): Promise<RenderedPage & { looks: HeldLoad }> {
  const looks = heldLoad(LooksComponent);
  TestBed.configureTestingModule({
    providers: [{ provide: LOAD_LOOKS, useValue: looks.load }],
  });
  return { ...(await renderPage()), looks };
}

/** Returns the panel's button a name names. */
function panelButton(name: string): HTMLElement {
  return within(screen.getByRole("region", { name: "Panel" })).getByRole(
    "button",
    { name },
  );
}

/** Returns the tile outside the panel. */
function tile(): HTMLElement {
  return screen.getByRole("button", { name: "Crown" });
}

/**
 * Returns every Looks dialog in the page, shut or open. A shut one is
 * hidden, and Testing Library gives a hidden element no name, so the label
 * is read off each dialog.
 */
function looksDialogs(): HTMLElement[] {
  return screen
    .queryAllByRole("dialog", { hidden: true })
    .filter((dialog) => dialog.getAttribute("aria-label") === "Looks");
}

/** Returns Looks' dialog where it is open, or null. */
function openLooks(): HTMLElement | null {
  return screen.queryByRole("dialog", { name: "Looks" });
}

describe("looksOpening", () => {
  it("leaves Looks out of the page until it first opens, as it loads only then", async () => {
    await renderPage();

    expect(looksDialogs()).toEqual([]);
  });

  it("opens Looks as the panel asks", async () => {
    const { settle } = await renderPage();

    await userEvent.click(panelButton("Looks"));
    await settle();

    expect(openLooks()).toBeVisible();
  });

  it("closes it at Close, and opens the one it loaded again", async () => {
    const { settle } = await renderPage();
    await userEvent.click(panelButton("Looks"));
    await settle();
    const looks = openLooks();
    if (looks === null) throw new Error("Looks never opened.");
    await userEvent.click(within(looks).getByRole("button", { name: "Close" }));
    await settle();

    await userEvent.click(panelButton("Looks"));
    await settle();

    expect(looksDialogs()).toEqual([openLooks()]);
  });

  it("opens the one it loaded at once, its button never busy", async () => {
    const { settle } = await renderPage();
    await userEvent.click(panelButton("Looks"));
    await settle();
    const looks = openLooks();
    if (looks === null) throw new Error("Looks never opened.");
    await userEvent.click(within(looks).getByRole("button", { name: "Close" }));
    await settle();

    fireEvent.click(panelButton("Looks"));
    TestBed.tick();

    expect({
      busy: panelButton("Looks").getAttribute("aria-busy"),
      open: openLooks(),
    }).toEqual({ busy: null, open: looks });
  });

  describe("on a slow connection", () => {
    it("shows the panel's Looks busy while it loads", async () => {
      await renderHeldLooks();

      await userEvent.click(panelButton("Looks"));

      expect(panelButton("Looks")).toHaveAttribute("aria-busy", "true");
    });

    it("shows Looks busy no more once it opens", async () => {
      const { looks, settle } = await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));

      looks.arrive();
      await settle();

      expect(panelButton("Looks")).not.toHaveAttribute("aria-busy");
    });

    it("shows Looks busy no more once the opening is dropped", async () => {
      await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));

      await userEvent.keyboard("{Escape}");
      TestBed.tick();

      expect(panelButton("Looks")).not.toHaveAttribute("aria-busy");
    });

    it("opens once it has loaded", async () => {
      const { looks, settle } = await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));

      looks.arrive();
      await settle();

      expect(openLooks()).toBeVisible();
    });

    it("drops the opening at Escape, so it doesn't open over the stage later", async () => {
      const { looks, settle } = await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));

      await userEvent.keyboard("{Escape}");
      looks.arrive();
      await settle();

      expect(openLooks()).not.toBeInTheDocument();
    });

    it("drops the opening at a press outside the panel", async () => {
      const { looks, settle } = await renderHeldLooks();
      fireEvent.click(panelButton("Looks"));

      fireEvent.pointerDown(tile());
      looks.arrive();
      await settle();

      expect(openLooks()).not.toBeInTheDocument();
    });

    it("drops the opening as the focus leaves the panel, as Your picture takes it", async () => {
      const { looks, settle } = await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));

      tile().focus();
      looks.arrive();
      await settle();

      expect(openLooks()).not.toBeInTheDocument();
    });

    it("keeps the opening at a press in the panel", async () => {
      const { looks, settle } = await renderHeldLooks();
      fireEvent.click(panelButton("Looks"));

      fireEvent.pointerDown(screen.getByRole("region", { name: "Panel" }));
      looks.arrive();
      await settle();

      expect(openLooks()).toBeVisible();
    });

    it("says in the page's live region that it couldn't be loaded, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const { looks, settle } = await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));

      looks.fail();
      await settle();

      expect({
        said: TestBed.inject(AnnouncerService).message(),
        dialogs: looksDialogs(),
        errors,
      }).toEqual({ said: LOOKS_FAILED_WORDS, dialogs: [], errors: [OFFLINE] });
    });

    it("says nothing of a load that failed once the opening was dropped", async () => {
      collectErrors();
      const { looks, settle } = await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));

      await userEvent.keyboard("{Escape}");
      looks.fail();
      await settle();

      expect(TestBed.inject(AnnouncerService).message()).toBe("");
    });

    it("tries again at the next ask after a load that failed", async () => {
      collectErrors();
      const { looks, settle } = await renderHeldLooks();
      await userEvent.click(panelButton("Looks"));
      looks.fail();
      await settle();

      await userEvent.click(panelButton("Looks"));
      looks.arrive();
      await settle();

      expect(openLooks()).toBeVisible();
    });
  });
});
