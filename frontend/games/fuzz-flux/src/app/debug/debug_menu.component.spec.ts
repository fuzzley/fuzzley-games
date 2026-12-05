import { TestBed } from "@angular/core/testing";
import { DEBUG_MENU, DebugTuningComponent } from "@fz/game-ui/debug_menu";
import { provideReportPicture } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import {
  MemoryStorage,
  loadsSettled,
  provideMemoryStorage,
  renderOnceFirst,
} from "@fz/ui/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { squareOf } from "../../rules/board/cells";
import { BoardFrames } from "../../testing/board_frames";
import { BLUE_LINE, SEEDED_LEVELS } from "../../testing/small_levels";
import { TUNING_SLIDERS } from "../../view/debug/tuning_menu";
import { FEEL } from "../../view/timeline/feel";
import { provideFuzzFluxBugReports } from "../bug_report/fuzz_flux_bug_reports";
import { GameService } from "../play/game.service";
import { VIEW_KIT } from "../play/view_kit";
import { ProgressService } from "../stats/progress.service";
import { GAME_LEVELS } from "../tokens";
import { CERTIFICATE_FILES } from "./certificate_line";
import { DebugMenuComponent } from "./debug_menu.component";
import { DebugService } from "./debug.service";

/** The small set's certificates, as a file keeps them: the third level's line on its first deal, seed 7, the swap that lines up blue and one the board it leaves allows. */
const SMALL_CERTIFICATES = {
  "3": {
    "7": [
      [12, 13],
      [7, 8],
    ],
  },
};

/**
 * Describes how the debug menu is rendered: its set's certificates, loaded
 * as given, and whether it shows its sliders. Unless a test asks for them,
 * `<fz-debug-tuning>` shows only what the menu puts in it: its hundreds of
 * sliders, each named, make every query of the page slow enough to outlast
 * a test on a busy machine.
 */
interface MenuOptions {
  readonly certificates?: () => Promise<unknown>;
  readonly sliders?: boolean;
}

/** Describes the debug menu rendered, and what a spec does with it. */
interface RenderedMenu {
  /** How often it said it played something. */
  readonly played: ReturnType<typeof vi.fn>;
  /** Waits for the page, and the promises a press set going, to settle. */
  readonly settle: () => Promise<void>;
}

/** Renders the debug menu, the game on the third of the small levels, dealt on seeds unlike their numbers and opened by the second cleared, its set's certificates loaded as given, its sliders left out unless asked for. */
async function renderMenu({
  certificates = () => Promise.resolve(SMALL_CERTIFICATES),
  sliders = false,
}: MenuOptions = {}): Promise<RenderedMenu> {
  const played = vi.fn();
  if (!sliders) {
    TestBed.overrideTemplate(DebugTuningComponent, "<ng-content />");
  }
  const { fixture } = await render(DebugMenuComponent, {
    on: { played },
    providers: [
      { provide: GAME_LEVELS, useValue: SEEDED_LEVELS },
      { provide: DEBUG_MENU, useValue: true },
      {
        provide: CERTIFICATE_FILES,
        useValue: { small: certificates },
      },
      provideMemoryStorage(new MemoryStorage()),
      provideFuzzFluxBugReports(),
    ],
  });
  const game = TestBed.inject(GameService);
  game.useView(VIEW_KIT);
  TestBed.inject(ProgressService).recordCleared("2");
  await game.startLevel(3);
  await fixture.whenStable();
  return { played, settle: () => loadsSettled(fixture) };
}

/** Returns the slider of a number of the feel, by the label it shows, not its role and name, which would work out every slider's name. */
function slider(name: string): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(name);
}

describe("DebugMenuComponent", () => {
  renderOnceFirst(
    () => renderMenu({ sliders: true }),
    [provideMemoryStorage(), provideReportPicture()],
  );

  it("offers a slider for each number of the feel, at the design's", async () => {
    await renderMenu({ sliders: true });

    expect({
      sliders: screen.getAllByRole("slider").length,
      swap: slider("Swap: time").valueAsNumber,
    }).toEqual({ sliders: TUNING_SLIDERS.length, swap: FEEL.swapMs });
  });

  it("tunes a number as its slider moves, and says the level keeps no records", async () => {
    await renderMenu({ sliders: true });

    fireEvent.input(slider("Swap: time"), { target: { value: "200" } });

    expect({
      tuned: TestBed.inject(DebugService).tuning.tuning().swapMs,
      status: screen.getByText("This level keeps no records"),
    }).toEqual({ tuned: 200, status: expect.toBeVisible() as unknown });
  });

  it("puts every number back at Reset the numbers", async () => {
    await renderMenu({ sliders: true });
    fireEvent.input(slider("Swap: time"), { target: { value: "200" } });

    await userEvent.click(
      screen.getByRole("button", { name: "Reset the numbers" }),
    );

    expect(TestBed.inject(DebugService).tuning.tuning()).toEqual(FEEL);
  });

  it("writes the numbers moved as the lines of FEEL they would replace, each by its id", async () => {
    await renderMenu({ sliders: true });

    fireEvent.input(slider("Swap: time"), { target: { value: "200" } });

    expect(
      screen.getByText(/^\/\/ src\/view\/timeline\/feel\.ts/),
    ).toHaveTextContent("swapMs: 200,");
  });

  it("offers each of the level's deals by its number and its seed, the one in play chosen", async () => {
    await renderMenu();
    await TestBed.inject(GameService).playDeal(2);
    TestBed.tick();

    const list = screen.getByRole("combobox", { name: "Deal" });

    expect({
      deals: within(list)
        .getAllByRole("option")
        .map((option) => option.textContent.trim()),
      chosen: (list as HTMLSelectElement).value,
    }).toEqual({
      deals: ["Deal 1, seed 7", "Deal 2, seed 11", "Deal 3, seed 13"],
      chosen: "2",
    });
  });

  it("says what Play the deal plays, and that it keeps no records", async () => {
    await renderMenu();

    expect(
      screen.getByRole("button", { name: "Play the deal" }),
    ).toHaveAccessibleDescription(
      "Plays level 3 again with the deal you pick. It keeps no records, even if you press Restart.",
    );
  });

  it("plays the deal chosen, off the record, and says so to the drawer", async () => {
    const { played } = await renderMenu();
    const user = userEvent.setup();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Deal" }),
      "3",
    );
    await user.click(screen.getByRole("button", { name: "Play the deal" }));

    await vi.waitFor(() => {
      expect(played).toHaveBeenCalledOnce();
    });
    expect({
      deal: TestBed.inject(GameService).inPlay().deal,
      offRecord: TestBed.inject(DebugService).offRecord(),
    }).toEqual({ deal: 13, offRecord: true });
  });

  it("keeps the drawer open where the player keeps the moves made", async () => {
    const { played, settle } = await renderMenu();
    const game = TestBed.inject(GameService);
    new BoardFrames(game).tap(
      squareOf(BLUE_LINE.from, 5),
      squareOf(BLUE_LINE.to, 5),
    );
    const confirm = TestBed.inject(ConfirmService);

    await userEvent.click(
      screen.getByRole("button", { name: "Play the deal" }),
    );
    confirm.cancel();
    await settle();

    expect({
      played: played.mock.calls.length,
      moves: game.inPlay().moves,
    }).toEqual({
      played: 0,
      moves: [BLUE_LINE],
    });
  });

  it("says what Play the certificate plays, and that it keeps no records", async () => {
    await renderMenu();

    expect(
      await screen.findByRole("button", { name: "Play the certificate" }),
    ).toHaveAccessibleDescription(
      "Plays level 3 again on deal 1 and clears it in 2 moves. It keeps no records.",
    );
  });

  it("says a line of one move clears its level in one", async () => {
    await renderMenu({
      certificates: () => Promise.resolve({ "3": { "7": [[12, 13]] } }),
    });

    expect(
      await screen.findByRole("button", { name: "Play the certificate" }),
    ).toHaveAccessibleDescription(
      "Plays level 3 again on deal 1 and clears it in 1 move. It keeps no records.",
    );
  });

  it.each([
    [
      "loading the certificates while they load",
      () => new Promise(() => undefined),
      "Loading the certificates…",
    ],
    [
      "the certificates couldn't be loaded where they fail to",
      () => Promise.reject(new Error("offline")),
      "The certificates couldn't be loaded. See the console.",
    ],
  ])(
    "says it is %s, and offers none to play",
    async (_, certificates: () => Promise<unknown>, words) => {
      const said = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined);
      onTestFinished(() => {
        said.mockRestore();
      });
      await renderMenu({ certificates });

      expect({
        said: await screen.findByText(words),
        button: screen.queryByRole("button", { name: "Play the certificate" }),
      }).toEqual({ said: expect.toBeVisible() as unknown, button: null });
    },
  );

  it("plays the certificate, off the record, and says so to the drawer", async () => {
    const { played } = await renderMenu();

    await userEvent.click(
      await screen.findByRole("button", { name: "Play the certificate" }),
    );

    await vi.waitFor(() => {
      expect(played).toHaveBeenCalledOnce();
    });
    expect(TestBed.inject(DebugService).offRecord()).toBe(true);
  });

  it("keeps the drawer open where the player keeps the moves made, at Play the certificate", async () => {
    const { played, settle } = await renderMenu();
    const game = TestBed.inject(GameService);
    new BoardFrames(game).tap(
      squareOf(BLUE_LINE.from, 5),
      squareOf(BLUE_LINE.to, 5),
    );
    const confirm = TestBed.inject(ConfirmService);

    await userEvent.click(
      await screen.findByRole("button", { name: "Play the certificate" }),
    );
    confirm.cancel();
    await settle();

    expect({
      played: played.mock.calls.length,
      moves: game.inPlay().moves,
    }).toEqual({ played: 0, moves: [BLUE_LINE] });
  });

  it("says there is no certificate for a deal it has none for, and offers none to play", async () => {
    await renderMenu();

    await TestBed.inject(GameService).playDeal(2);

    expect({
      said: await screen.findByText("No certificate for this deal."),
      button: screen.queryByRole("button", { name: "Play the certificate" }),
    }).toEqual({ said: expect.toBeVisible() as unknown, button: null });
  });

  it("offers to load a reported game, saying it keeps no records", async () => {
    await renderMenu();

    expect(
      screen.getByRole("textbox", { name: "Load game state" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /^If you load a game from a report, it keeps no records/,
      ),
    ).toBeInTheDocument();
  });
});
