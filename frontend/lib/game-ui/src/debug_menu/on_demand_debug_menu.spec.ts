import {
  type Binding,
  Component,
  ErrorHandler,
  InjectionToken,
  ViewContainerRef,
  inject,
  input,
  output,
  outputBinding,
  signal,
  viewChild,
} from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import type { ComponentLoad } from "@fz/ui/on_demand";
import { type HeldLoad, OFFLINE, heldLoad, loadsSettled } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { SettingsDrawerComponent } from "../settings_drawer";
import { MENU_FAILED_WORDS, onDemandDebugMenu } from "./on_demand_debug_menu";
import { DEBUG_MENU } from "./tokens";

/** Supplies the debug menu's chunk loader for the test host. */
const LOAD_MENU = new InjectionToken<ComponentLoad>("LOAD_MENU");

/** Supplies optional extra bindings for the test host; null tests the default empty list. */
const MENU_BINDINGS = new InjectionToken<
  ((host: SettingsHostComponent) => readonly Binding[]) | null
>("MENU_BINDINGS");

/** Stands in for a game's debug menu with two outputs matching real games' menus. */
@Component({
  selector: "fz-test-debug-menu",
  template: `
    <section aria-labelledby="debug-heading">
      <h3 id="debug-heading">Debug</h3>
      <button type="button" (click)="played.emit()">Load state</button>
      <button type="button" (click)="playLine.emit()">Play line</button>
    </section>
  `,
})
class FakeDebugMenuComponent {
  readonly played = output();
  readonly playLine = output();
}

/** Stands in for a game's settings component hosting an on-demand debug menu. */
@Component({
  selector: "fz-test-settings-host",
  imports: [SettingsDrawerComponent],
  template: `
    <fz-settings-drawer [open]="open()" (closed)="closed.emit()">
      @if (menuLoading()) {
        <p>Loading the debug menu…</p>
      }
      <ng-container #menuHost />
    </fz-settings-drawer>
  `,
})
class SettingsHostComponent {
  readonly open = input.required<boolean>();
  readonly closed = output();
  readonly playLine = output();

  private readonly menuHost = viewChild.required("menuHost", {
    read: ViewContainerRef,
  });

  private readonly makeBindings = inject(MENU_BINDINGS);

  protected readonly menuLoading =
    this.makeBindings === null
      ? onDemandDebugMenu(inject(LOAD_MENU), () => this.menuHost(), this.open)
      : onDemandDebugMenu(
          inject(LOAD_MENU),
          () => this.menuHost(),
          this.open,
          this.makeBindings(this),
        );
}

/** Configures how the test settings host renders. */
interface RenderOptions {
  readonly debugMenu?: boolean;
  readonly open?: boolean;
  readonly menu?: HeldLoad;
  readonly useBindings?: boolean;
}

/** What a spec gets back from rendering the settings host. */
interface RenderedHost {
  readonly fixture: ComponentFixture<unknown>;
  readonly closed: ReturnType<typeof vi.fn>;
  readonly playLine: ReturnType<typeof vi.fn>;
  readonly reported: readonly unknown[];
  readonly setOpen: (open: boolean) => void;
  readonly settle: () => Promise<void>;
}

/** Default bindings forwarding both `played` (closing the drawer) and `playLine`. */
function defaultBindings(host: SettingsHostComponent): readonly Binding[] {
  return [
    outputBinding("played", () => {
      host.closed.emit();
    }),
    outputBinding("playLine", () => {
      host.playLine.emit();
    }),
  ];
}

/** Renders the settings drawer host with the given options. */
async function renderHost({
  debugMenu = true,
  open: initiallyOpen = true,
  menu,
  useBindings = true,
}: RenderOptions = {}): Promise<RenderedHost> {
  const closed = vi.fn();
  const playLine = vi.fn();
  const open = signal(initiallyOpen);
  const reported: unknown[] = [];
  const load: ComponentLoad =
    menu?.load ?? (() => Promise.resolve(FakeDebugMenuComponent));

  const { fixture } = await render(
    `<fz-test-settings-host
      [open]="open()"
      (closed)="closed()"
      (playLine)="playLine()"
    />`,
    {
      imports: [SettingsHostComponent],
      componentProperties: { open, closed, playLine },
      providers: [
        { provide: DEBUG_MENU, useValue: debugMenu },
        { provide: LOAD_MENU, useValue: load },
        {
          provide: MENU_BINDINGS,
          useValue: useBindings ? defaultBindings : null,
        },
        {
          provide: ErrorHandler,
          useValue: {
            handleError: (error: unknown) => {
              reported.push(error);
            },
          },
        },
      ],
    },
  );
  // A held load would keep the page from settling.
  if (menu) {
    fixture.detectChanges();
  } else {
    await loadsSettled(fixture);
  }
  return {
    fixture,
    closed,
    playLine,
    reported,
    setOpen: (shown) => {
      open.set(shown);
      fixture.detectChanges();
    },
    settle: () => loadsSettled(fixture),
  };
}

describe("onDemandDebugMenu", () => {
  it("loads nothing when DEBUG_MENU is off", async () => {
    await renderHost({ debugMenu: false });

    expect(screen.queryByText("Loading the debug menu…")).toBeNull();
    expect(screen.queryByRole("region", { name: "Debug" })).toBeNull();
  });

  it("loads and renders the debug menu in the drawer when DEBUG_MENU is on", async () => {
    await renderHost();

    expect(
      within(screen.getByRole("dialog", { name: "Settings" })).getByRole(
        "region",
        { name: "Debug" },
      ),
    ).toBeInTheDocument();
  });

  it("works when optional bindings are omitted", async () => {
    await renderHost({ useBindings: false });

    expect(screen.getByRole("region", { name: "Debug" })).toBeInTheDocument();
  });

  it("wires the caller's output bindings onto the loaded menu", async () => {
    const { closed, playLine } = await renderHost();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Load state" }));
    await user.click(screen.getByRole("button", { name: "Play line" }));

    expect(closed).toHaveBeenCalledOnce();
    expect(playLine).toHaveBeenCalledOnce();
  });

  it("reports loading while the chunk is in flight", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    await renderHost({ menu });

    expect(screen.getByText("Loading the debug menu…")).toBeVisible();
  });

  it("clears loading and shows the menu once the chunk arrives", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    const { settle } = await renderHost({ menu });

    menu.arrive();
    await settle();

    expect(screen.queryByText("Loading the debug menu…")).toBeNull();
    expect(screen.getByRole("region", { name: "Debug" })).toBeInTheDocument();
  });

  it("announces MENU_FAILED_WORDS in the open drawer when the load fails", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    const { reported, settle } = await renderHost({ menu });

    menu.fail();
    await settle();

    expect(
      await within(screen.getByRole("dialog", { name: "Settings" })).findByText(
        MENU_FAILED_WORDS,
      ),
    ).toHaveAttribute("aria-live", "polite");
    expect(screen.queryByText("Loading the debug menu…")).toBeNull();
    expect(screen.queryByRole("region", { name: "Debug" })).toBeNull();
    expect(reported).toEqual([OFFLINE]);
  });

  it("begins loading after render even when the drawer starts closed, without announcing failure while shut", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    const { reported, settle } = await renderHost({ open: false, menu });

    menu.fail();
    await settle();

    expect(TestBed.inject(AnnouncerService).message()).toBe("");
    expect(reported).toEqual([OFFLINE]);
  });

  it("says nothing when a load fails after the drawer was closed", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    const { setOpen, settle } = await renderHost({ menu });
    setOpen(false);

    menu.fail();
    await settle();

    expect(TestBed.inject(AnnouncerService).message()).toBe("");
  });

  it("announces failure only once when reopened while a load is already in flight", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    const { setOpen, settle } = await renderHost({ menu });
    const say = vi.spyOn(TestBed.inject(AnnouncerService), "say");

    setOpen(false);
    setOpen(true);
    menu.fail();
    await settle();

    expect(say.mock.calls).toEqual([[MENU_FAILED_WORDS]]);
  });

  it("retries loading the next time the drawer opens after a failure", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    const { setOpen, settle } = await renderHost({ menu });
    menu.fail();
    await settle();

    setOpen(false);
    setOpen(true);
    menu.arrive();
    await settle();

    expect(screen.getByRole("region", { name: "Debug" })).toBeInTheDocument();
  });

  it("does not reload or show loading again on reopen once the menu is created", async () => {
    const menu = heldLoad(FakeDebugMenuComponent);
    const { setOpen, settle } = await renderHost({ menu });
    menu.arrive();
    await settle();

    setOpen(false);
    setOpen(true);

    expect(screen.queryByText("Loading the debug menu…")).toBeNull();
    expect(screen.getAllByRole("region", { name: "Debug" })).toHaveLength(1);
  });

  it.each([
    [
      "fails",
      (menu: HeldLoad) => {
        menu.fail();
      },
    ],
    [
      "arrives",
      (menu: HeldLoad) => {
        menu.arrive();
      },
    ],
  ])(
    "does not announce when destroyed before the load %s",
    async (_, finish) => {
      const menu = heldLoad(FakeDebugMenuComponent);
      const { fixture } = await renderHost({ menu });
      const announcer = TestBed.inject(AnnouncerService);

      fixture.destroy();
      finish(menu);
      await new Promise((resolve) => setTimeout(resolve));

      expect(announcer.message()).toBe("");
    },
  );
});
