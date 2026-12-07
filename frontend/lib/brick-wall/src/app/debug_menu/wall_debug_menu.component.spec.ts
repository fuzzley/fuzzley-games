import { Component, input } from "@angular/core";
import type { TuningSlider } from "@fz/core/tuning";
import {
  BUG_REPORT_SOURCE,
  type BugReportSource,
  packState,
} from "@fz/game-ui/bug_report";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import { installCompressionStreams } from "@fz/game-ui/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { DEPTHS } from "../../rules/field";
import { WallDebugService } from "../debug_service";
import {
  type DebugLineOffer,
  WallDebugMenuComponent,
} from "./wall_debug_menu.component";

interface MadeUpTuned {
  readonly pace: number;
  readonly rule: number;
}

type MadeUpId = keyof MadeUpTuned;

const DEFAULTS: MadeUpTuned = { pace: 12, rule: 4 };

const SLIDERS: readonly TuningSlider<MadeUpId>[] = [
  { id: "pace", name: "Flight speed", least: 4, most: 40, step: 1 },
  { id: "rule", name: "Hold count", least: 1, most: 10, step: 1 },
];

class MadeUpDebugService extends WallDebugService<MadeUpTuned> {
  constructor() {
    super(DEFAULTS, (tuned) => tuned.rule !== DEFAULTS.rule);
  }
}

function formatValue(id: MadeUpId, value: number): string {
  return id === "pace" ? `${String(value)} u/s` : `${String(value)} holds`;
}

function formatLines(tuned: MadeUpTuned): string {
  return `pace=${String(tuned.pace)}; rule=${String(tuned.rule)}`;
}

/** Hosts `<fz-wall-debug-menu>` over a concrete `WallDebugService` subclass. */
@Component({
  selector: "fz-test-wall-debug-host",
  imports: [WallDebugMenuComponent],
  template: `
    <fz-wall-debug-menu
      [debug]="debug()"
      [sliders]="sliders"
      [formatValue]="formatValue"
      [formatLines]="formatLines"
      [formatDescription]="formatDescription()"
      [lines]="lines()"
      (playLine)="playLine()"
      (loaded)="loaded()"
    />
  `,
})
class DebugHostComponent {
  readonly debug = input.required<MadeUpDebugService>();
  readonly sliders = SLIDERS;
  readonly formatValue = formatValue;
  readonly formatLines = formatLines;
  readonly formatDescription = input<
    ((id: MadeUpId, value: number) => string | undefined) | null
  >(null);
  readonly lines = input<readonly DebugLineOffer[]>([]);
  readonly playLine = vi.fn();
  readonly loaded = vi.fn();
}

/** Hosts `<fz-wall-debug-menu>` with custom `staleWords`. */
@Component({
  selector: "fz-test-wall-debug-stale-host",
  imports: [WallDebugMenuComponent],
  template: `
    <fz-wall-debug-menu
      [debug]="debug()"
      [sliders]="sliders"
      [formatValue]="formatValue"
      [formatLines]="formatLines"
      [staleWords]="staleWords()"
    />
  `,
})
class CustomStaleHostComponent {
  readonly debug = input.required<MadeUpDebugService>();
  readonly sliders = SLIDERS;
  readonly formatValue = formatValue;
  readonly formatLines = formatLines;
  readonly staleWords = input.required<string>();
}

interface RenderedMenu {
  readonly user: UserEvent;
  readonly debug: MadeUpDebugService;
  readonly host: DebugHostComponent;
  readonly container: HTMLElement;
  readonly detectChanges: () => void;
  readonly loadReport: ReturnType<typeof vi.fn>;
}

function makeReportSource(
  loadReport: (state: unknown) => Promise<boolean> = () =>
    Promise.resolve(true),
): BugReportSource {
  return {
    title: "Made Up",
    tag: "mu1",
    game: () => "Made Up · Level 1",
    settings: () => [],
    capture: () => ({ summary: "Level 1", value: { ok: true } }),
    load: loadReport,
  };
}

async function renderMenu(
  options: {
    readonly lines?: readonly DebugLineOffer[];
    readonly formatDescription?: (
      id: MadeUpId,
      value: number,
    ) => string | undefined;
  } = {},
): Promise<RenderedMenu> {
  const debug = new MadeUpDebugService();
  const loadReport = vi
    .fn<(state: unknown) => Promise<boolean>>()
    .mockResolvedValue(true);
  const { container, fixture } = await render(DebugHostComponent, {
    inputs: { debug, ...options },
    providers: [
      { provide: DEBUG_MENU, useValue: true },
      { provide: BUG_REPORT_SOURCE, useValue: makeReportSource(loadReport) },
    ],
  });
  return {
    user: userEvent.setup(),
    debug,
    host: fixture.componentInstance,
    container,
    detectChanges: () => {
      fixture.detectChanges();
    },
    loadReport,
  };
}

function slide(name: string, value: number): void {
  fireEvent.input(screen.getByRole("slider", { name }), {
    target: { value: String(value) },
  });
}

describe("WallDebugMenuComponent", () => {
  installCompressionStreams();

  it("renders sliders from TuningSlider definitions with formatted values", async () => {
    await renderMenu();

    const pace = screen.getByRole("slider", { name: "Flight speed" });
    const rule = screen.getByRole("slider", { name: "Hold count" });
    expect([
      pace.getAttribute("aria-valuetext"),
      rule.getAttribute("aria-valuetext"),
    ]).toEqual(["12 u/s", "4 holds"]);
  });

  it("shows optional slider descriptions when formatDescription returns text", async () => {
    await renderMenu({
      formatDescription: (id, value) =>
        id === "pace" ? `Moves ${String(value)} cells a second.` : undefined,
    });

    expect(
      screen.getByRole("slider", { name: "Flight speed" }),
    ).toHaveAccessibleDescription("Moves 12 cells a second.");
  });

  it("tunes numbers, updates formatted lines, and resets them on the debug service", async () => {
    const { user, debug, container } = await renderMenu();
    const linesBefore = container.querySelector("pre")?.textContent;

    slide("Flight speed", 24);
    const tuned = debug.tuning.tuning().pace;
    const linesAfterTune = container.querySelector("pre")?.textContent;
    await user.click(screen.getByRole("button", { name: "Reset the numbers" }));

    expect([
      linesBefore,
      tuned,
      linesAfterTune,
      debug.tuning.tuning().pace,
      container.querySelector("pre")?.textContent,
    ]).toEqual([
      "pace=12; rule=4",
      24,
      "pace=24; rule=4",
      DEFAULTS.pace,
      "pace=12; rule=4",
    ]);
  });

  it("announces off-record status and default stale words in a status region", async () => {
    await renderMenu();

    slide("Flight speed", 20);
    const afterPace = screen.getByText("This game won't save records.");
    expect(afterPace).toHaveAttribute("role", "status");

    slide("Hold count", 7);
    const afterRule = screen.getByText(
      "Certificates are stale while rule numbers are changed. This game won't save records.",
    );
    expect(afterRule).toHaveAttribute("role", "status");
  });

  it("uses custom staleWords when bound", async () => {
    const debug = new MadeUpDebugService();
    await render(CustomStaleHostComponent, {
      inputs: {
        debug,
        staleWords: "Certificates and bonus lines are stale.",
      },
      providers: [
        { provide: DEBUG_MENU, useValue: true },
        { provide: BUG_REPORT_SOURCE, useValue: makeReportSource() },
      ],
    });

    slide("Hold count", 7);

    expect(
      screen.getByText(
        "Certificates and bonus lines are stale. This game won't save records.",
      ),
    ).toHaveAttribute("role", "status");
  });

  it("lists Window plus every depth, updates from user choice, and reflects external depth changes", async () => {
    const { user, debug, detectChanges } = await renderMenu();
    const select = screen.getByRole("combobox", { name: "Board depth" });
    const options = Array.from(select.querySelectorAll("option"));

    expect(options.map((option) => option.value)).toEqual([
      "room",
      ...DEPTHS.map(String),
    ]);
    expect(options[0]?.textContent.trim()).toBe("Window");

    await user.selectOptions(select, "16");
    const chosen = debug.depth();
    await user.selectOptions(select, "room");
    const restored = debug.depth();

    debug.setDepth(19);
    detectChanges();
    const selectedAfterExternal = options.find(
      (option) => option.selected,
    )?.value;

    expect([chosen, restored, selectedAfterExternal]).toEqual([16, null, "19"]);
  });

  it("toggles Unlock every level and reflects external service updates", async () => {
    const { user, debug, detectChanges } = await renderMenu();
    const checkbox = screen.getByRole("checkbox", {
      name: "Unlock every level",
    });

    await user.click(checkbox);
    const afterClick = debug.everyLevelOpen();

    await user.click(checkbox);
    const afterUnclick = debug.everyLevelOpen();

    debug.openEveryLevel(true);
    detectChanges();

    expect([afterClick, afterUnclick]).toEqual([true, false]);
    expect(checkbox).toBeChecked();
  });

  it("renders available and unavailable data-driven line offers and emits playLine", async () => {
    const playCert = vi.fn();
    const playBonus = vi.fn();
    const { user, host } = await renderMenu({
      lines: [
        {
          id: "cert",
          label: "Play the certificate",
          available: true,
          description: "Plays level 1 on 14 rows.",
          play: playCert,
        },
        {
          id: "bonus",
          label: "Play the bonus line",
          available: false,
          description: "No bonus line holds this level.",
          play: playBonus,
        },
      ],
    });

    const certButton = screen.getByRole("button", {
      name: "Play the certificate",
    });
    expect(certButton).toHaveAccessibleDescription("Plays level 1 on 14 rows.");
    expect(
      screen.queryByRole("button", { name: "Play the bonus line" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("No bonus line holds this level."),
    ).toBeInTheDocument();

    await user.click(certButton);

    expect([
      host.playLine.mock.calls.length,
      playCert.mock.calls.length,
      playBonus.mock.calls.length,
    ]).toEqual([1, 1, 0]);
  });

  it("emits loaded when BugReportLoaderComponent loads a packed state", async () => {
    const { user, host, loadReport } = await renderMenu();
    const packed = await packState("mu1", { ok: true });

    await user.click(screen.getByRole("textbox", { name: "Load game state" }));
    await user.paste(packed);
    await user.click(screen.getByRole("button", { name: "Load" }));

    await vi.waitFor(() => {
      expect([
        loadReport.mock.calls.length,
        host.loaded.mock.calls.length,
      ]).toEqual([1, 1]);
    });
  });
});
