import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import {
  REPORT_WAIT,
  installCompressionStreams,
  installFakeViewport,
  shellSpecProviders,
} from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import {
  type HeldLoad,
  heldLoad,
  loadsSettled,
  renderOnceFirst,
} from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import {
  FuzzSnoozeBugReports,
  provideFuzzSnoozeBugReports,
} from "../bug_report/fuzz_snooze_bug_reports";
import { layOut } from "../../rules/field/field";
import { PINNED_TUNING } from "../../rules/tuning";
import { startPlay } from "../../testing/start_play";
import { DebugMenuComponent } from "../debug/debug_menu.component";
import { LOAD_DEBUG_MENU } from "../debug/load_debug_menu";
import { GameService } from "../play/game.service";
import { SettingsComponent } from "./settings.component";
import { SettingsService } from "./settings.service";

/** Says whether the drawer offers the debug menu, as a build for players doesn't, and how its chunk loads. */
interface DebugOptions {
  readonly debugMenu?: boolean;
  /** The menu's load, held until the spec lets it arrive, or one that hands it over at once, already imported, where not given. */
  readonly menu?: HeldLoad;
}

/** What a spec gets back from rendering the settings. */
interface RenderedSettings {
  readonly user: UserEvent;
  readonly closed: ReturnType<typeof vi.fn>;
  /** Lets the page settle, the menu's load among what it waits for. */
  readonly settle: () => Promise<void>;
}

/** Renders the settings, open, with no debug menu unless asked for one, which is waited for unless its load is held. */
async function renderSettings({
  debugMenu = false,
  menu,
}: DebugOptions = {}): Promise<RenderedSettings> {
  const closed = vi.fn();
  const { fixture } = await render(SettingsComponent, {
    inputs: { open: true },
    on: { closed },
    providers: [
      provideFuzzSnoozeBugReports(),
      { provide: DEBUG_MENU, useValue: debugMenu },
      {
        provide: LOAD_DEBUG_MENU,
        useValue: menu?.load ?? (() => Promise.resolve(DebugMenuComponent)),
      },
    ],
  });
  // A held load would keep the page from settling.
  if (menu) fixture.detectChanges();
  else await loadsSettled(fixture);
  return {
    user: userEvent.setup(),
    closed,
    settle: () => loadsSettled(fixture),
  };
}

/** Returns a setting's list of choices, by its name. */
function choicesOf(name: string): HTMLElement {
  return screen.getByRole("radiogroup", { name });
}

/** Returns one of a setting's choices, by the setting's name and its own. */
function choiceOf(setting: string, name: string | RegExp): HTMLElement {
  return within(choicesOf(setting)).getByRole("radio", { name });
}

/** Returns the names of the choices a setting offers, in order. */
function offered(name: string): (string | null)[] {
  return within(choicesOf(name))
    .getAllByRole("radio")
    .map(({ textContent }) => textContent.trim());
}

describe("SettingsComponent", () => {
  renderOnceFirst(renderSettings, shellSpecProviders());

  it("stays shut until asked to open", async () => {
    await render(SettingsComponent, { inputs: { open: false } });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the sound on for a new player", async () => {
    await renderSettings();

    expect(screen.getByRole("checkbox", { name: "Play sounds" })).toBeChecked();
  });

  it("turns the sound off, which the settings keep", async () => {
    const { user } = await renderSettings();

    await user.click(screen.getByRole("checkbox", { name: "Play sounds" }));

    expect(TestBed.inject(SettingsService).settings().sound).toBe(false);
  });

  it("shows what the player set before", async () => {
    await renderSettings();

    TestBed.inject(SettingsService).update({
      alwaysSpark: true,
      dragSpeed: "slow",
    });
    TestBed.tick();

    expect(
      screen.getByRole("checkbox", { name: "Always spark" }),
    ).toBeChecked();
    expect(choiceOf("Drag speed", "Slow")).toBeChecked();
  });

  describe("Speed", () => {
    it("offers the speeds, each with what it is like, saying what a change does", async () => {
      await renderSettings();

      expect(choiceOf("Speed", /^Normal/)).toHaveTextContent("The usual pace.");
      expect(choiceOf("Speed", /^Slow/)).toHaveTextContent(
        "The sleepyheads move at 3/4 speed.",
      );
      expect(choicesOf("Speed")).toHaveAccessibleDescription(
        "Changing this starts a new game.",
      );
    });

    it("starts a game at the speed chosen", async () => {
      const { user } = await renderSettings();

      await user.click(choiceOf("Speed", /^Slow/));

      expect(TestBed.inject(GameService).frame().field.speed).toBe("slow");
      expect(choiceOf("Speed", /^Slow/)).toBeChecked();
    });

    it("leaves the game alone at the speed in use", async () => {
      const { user } = await renderSettings();
      const game = TestBed.inject(GameService);
      startPlay(game);

      await user.click(choiceOf("Speed", /^Normal/));

      expect({
        asked: TestBed.inject(ConfirmService).prompt().title,
        runs: game.runs(),
      }).toEqual({ asked: "", runs: 0 });
    });

    it("starts a game at the speed checked where the one on the board was taken up at another, asking first", async () => {
      const { user } = await renderSettings();
      TestBed.inject(GameService).takeUp({
        marks: { tuned: false, reported: false },
        field: layOut(1, "slow", PINNED_TUNING),
      });

      await user.click(choiceOf("Speed", /^Normal/));

      expect(TestBed.inject(ConfirmService).prompt().title).toBe(
        "Start a new Normal game?",
      );
    });
  });

  describe("Touch controls", () => {
    it("offers the ways to slide, saying what the two that need it do", async () => {
      await renderSettings();

      expect(offered("Touch controls")).toEqual(["Drag", "Buttons", "Tap"]);
      expect(choicesOf("Touch controls")).toHaveAccessibleDescription(
        "Buttons shows a left and a right button. Tap slides you to where you tap.",
      );
    });

    it("sets the way chosen", async () => {
      const { user } = await renderSettings();

      await user.click(screen.getByRole("radio", { name: "Buttons" }));

      expect(TestBed.inject(SettingsService).settings().way).toBe("buttons");
      expect(screen.getByRole("radio", { name: "Buttons" })).toBeChecked();
    });
  });

  describe("Drag speed", () => {
    it("offers the speeds, saying how far each moves you", async () => {
      await renderSettings();

      expect(offered("Drag speed")).toEqual(["Normal", "Slow", "Fast"]);
      expect(choicesOf("Drag speed")).toHaveAccessibleDescription(
        "Slow moves you half as far as your finger. Fast moves you 1.5 times as far.",
      );
    });

    it("sets the speed chosen", async () => {
      const { user } = await renderSettings();

      await user.click(choiceOf("Drag speed", "Fast"));

      expect(TestBed.inject(SettingsService).settings().dragSpeed).toBe("fast");
    });
  });

  it("has sparks fly on their own at Always spark, which starts off", async () => {
    const { user } = await renderSettings();
    const box = screen.getByRole("checkbox", { name: "Always spark" });
    const atFirst = box.matches(":checked");

    await user.click(box);

    expect({
      atFirst,
      alwaysSpark: TestBed.inject(SettingsService).settings().alwaysSpark,
    }).toEqual({ atFirst: false, alwaysSpark: true });
    expect(box).toHaveAccessibleDescription("Sparks fly on their own.");
  });

  describe("Less motion", () => {
    it("says what it stops", async () => {
      await renderSettings();

      expect(
        screen.getByRole("checkbox", { name: "Less motion" }),
      ).toHaveAccessibleDescription(
        "The sky doesn't shake and you don't lean. A woken sleepyhead floats straight up and leaves less fluff.",
      );
    });

    it("is on where the device asks for less motion, until the player turns it off", async () => {
      installFakeViewport(390, 844).setReducedMotion(true);
      const { user } = await renderSettings();
      const box = screen.getByRole("checkbox", { name: "Less motion" });
      const atFirst = box.matches(":checked");

      await user.click(box);

      expect({
        atFirst,
        lessMotion: TestBed.inject(SettingsService).lessMotion(),
      }).toEqual({ atFirst: true, lessMotion: false });
    });
  });

  it.each([
    [
      "a checkbox",
      () => screen.getByRole("checkbox", { name: "Always spark" }),
    ],
    ["another choice", () => screen.getByRole("radio", { name: "Tap" })],
    ["another speed", () => choiceOf("Speed", /^Slow/)],
    ["the speed in use", () => choiceOf("Speed", /^Normal/)],
  ])("sounds as a button does at a press on %s", async (_what, control) => {
    const { user } = await renderSettings();

    await user.click(control());

    expect(TestBed.inject(GameService).takeSounds()).toEqual(["button"]);
  });

  it("offers the palettes", async () => {
    await renderSettings();

    expect(screen.getByText("Theme")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Midnight blue/ })).toBeVisible();
  });

  it("asks to close at its close button", async () => {
    const { user, closed } = await renderSettings();

    await user.click(screen.getByRole("button", { name: "Close settings" }));

    expect(closed).toHaveBeenCalledOnce();
  });

  it("offers to report a bug", async () => {
    await renderSettings();

    expect(
      screen.getByRole("button", { name: "Report a bug" }),
    ).toBeInTheDocument();
  });

  describe("the debug menu", () => {
    installCompressionStreams();

    it("isn't offered in a build for players, nor a report to load", async () => {
      await renderSettings();

      expect([
        screen.queryByRole("region", { name: "Debug" }),
        screen.queryByLabelText("Load game state"),
      ]).toEqual([null, null]);
    });

    it("is said to load while its chunk is on its way, then stands in its place", async () => {
      const menu = heldLoad(DebugMenuComponent);
      const { settle } = await renderSettings({ debugMenu: true, menu });
      const meanwhile = screen.queryByText("Loading the debug menu…");

      menu.arrive();
      await settle();

      expect(meanwhile).not.toBeNull();
      expect(meanwhile).not.toBeInTheDocument();
      expect(
        within(screen.getByRole("dialog")).getByRole("region", {
          name: "Debug",
        }),
      ).toBeInTheDocument();
    });

    it("has the drawer ask to close once it loads a report", async () => {
      const { user, closed } = await renderSettings({ debugMenu: true });
      const state = TestBed.inject(FuzzSnoozeBugReports).capture().value;

      await user.click(screen.getByLabelText("Load game state"));
      await user.paste(await packState("fz1", state));
      await user.click(screen.getByRole("button", { name: "Load" }));

      await vi.waitFor(() => {
        expect(closed).toHaveBeenCalledOnce();
      }, REPORT_WAIT);
    });
  });
});
