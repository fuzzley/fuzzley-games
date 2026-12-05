import { TestBed } from "@angular/core/testing";
import { packState } from "@fz/game-ui/bug_report";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import { REPORT_WAIT, installCompressionStreams } from "@fz/game-ui/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { FEEL } from "../../view/moment/feel";
import { provideHouseOfLoomBugReports } from "../bug_report/house_of_loom_bug_reports";
import { REPORT_TAG, reportedGameOf } from "../bug_report/reported_game";
import { GameService } from "../play/game.service";
import { DebugMenuComponent } from "./debug_menu.component";
import { DebugService } from "./debug.service";

/** Describes the menu rendered, and how often it said it put a game in play. */
interface RenderedMenu {
  readonly played: ReturnType<typeof vi.fn>;
}

/** Renders the debug menu where it is offered, with the bug reports main.ts provides. */
async function renderMenu(): Promise<RenderedMenu> {
  const played = vi.fn();
  await render(DebugMenuComponent, {
    on: { played },
    providers: [
      provideHouseOfLoomBugReports(),
      { provide: DEBUG_MENU, useValue: true },
    ],
  });
  return { played };
}

/** Returns a slider by its name. */
function slider(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("slider", { name });
}

/** Returns the feel a moment would play at now. */
function feel(): typeof FEEL {
  return TestBed.inject(DebugService).feelOr(FEEL);
}

describe("DebugMenuComponent", () => {
  installCompressionStreams();

  it("offers a slider for each number of the feel", async () => {
    await renderMenu();

    expect(screen.getAllByRole("slider")).toHaveLength(
      Object.keys(FEEL).length,
    );
  });

  it("shows each number at the design's own, in its unit", async () => {
    await renderMenu();

    expect(slider("Tile pressed: dip time")).toHaveAttribute(
      "aria-valuetext",
      "90 ms",
    );
  });

  it("tunes the game's feel as a slider moves", async () => {
    await renderMenu();

    fireEvent.input(slider("Put on: flight time"), {
      target: { value: "480" },
    });

    expect(feel().flyMs).toBe(480);
  });

  it("puts every number back at Reset the numbers", async () => {
    await renderMenu();
    fireEvent.input(slider("Put on: flight time"), {
      target: { value: "480" },
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Reset the numbers" }),
    );

    expect(feel()).toEqual(FEEL);
  });

  it("opens every gift to come at Own everything, so one can be put on", async () => {
    await renderMenu();

    await userEvent.click(
      screen.getByRole("checkbox", { name: "Own everything" }),
    );
    TestBed.inject(GameService).play({ kind: "thing", id: "nightcap" });

    expect(TestBed.inject(GameService).game().look.hat).toEqual({
      id: "nightcap",
    });
  });

  it("says what Own everything does", async () => {
    await renderMenu();

    expect(
      screen.getByRole("checkbox", { name: "Own everything" }),
    ).toHaveAccessibleDescription(
      "Opens every tile and room thing until you reload the page. What you put on stays on.",
    );
  });

  it("puts a reported game in play from the field that loads one, and says so", async () => {
    const reported: Game = {
      ...gameBegun(NEW_HOUSE),
      welcomed: true,
      look: lookOf({ dye: "pink", hat: "crown" }),
    };
    const { played } = await renderMenu();
    const state = await packState(REPORT_TAG, reportedGameOf(reported));

    await userEvent.click(
      screen.getByRole("textbox", { name: "Load game state" }),
    );
    await userEvent.paste(state);
    await userEvent.click(screen.getByRole("button", { name: "Load" }));

    await vi.waitFor(() => {
      expect([
        TestBed.inject(GameService).game(),
        played.mock.calls.length,
      ]).toEqual([reported, 1]);
    }, REPORT_WAIT);
  });
});
