import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import { installFakeViewport } from "@fz/game-ui/testing";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import {
  HouseOfLoomBugReports,
  provideHouseOfLoomBugReports,
} from "./house_of_loom_bug_reports";
import { reportedGameOf } from "./reported_game";

/** A game played a while: its welcome answered, on the Static shelf, crowned, a request given 2 stars. */
const PLAYED: Game = {
  ...gameBegun(NEW_HOUSE),
  welcomed: true,
  place: { kind: "dressingRoom", part: "charge" },
  look: lookOf({ dye: "violet", hat: "crown" }),
  progress: { stars: { "request:first-customer": 2 }, woven: undefined },
};

/** Describes the source rendered beside the question asked before something is lost, and the game it reports. */
interface RenderedReports {
  readonly source: HouseOfLoomBugReports;
  readonly game: GameService;
}

/** Returns the source the bug reports are handed, the game it reports as a game begins. */
function reports(): RenderedReports {
  TestBed.configureTestingModule({
    providers: [provideHouseOfLoomBugReports()],
  });
  return sourceAndGame();
}

/** Returns the source as `reports()` does, with the question asked before something is lost in the page. */
async function reportsAsking(): Promise<RenderedReports> {
  await render(ConfirmDialogComponent, {
    providers: [provideHouseOfLoomBugReports()],
  });
  return sourceAndGame();
}

/** Returns the source the bug reports are handed, and the game it reports. */
function sourceAndGame(): RenderedReports {
  return {
    source: TestBed.inject(HouseOfLoomBugReports),
    game: TestBed.inject(GameService),
  };
}

/** Returns a value as a report's link hands it back: written as JSON and read again. */
function reportedAs(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe("HouseOfLoomBugReports", () => {
  beforeEach(() => {
    // A system that allows motion, which jsdom alone doesn't say.
    installFakeViewport(390, 844);
  });

  it("is the source the bug reports are handed", () => {
    const { source } = reports();

    expect(TestBed.inject(BUG_REPORT_SOURCE)).toBe(source);
  });

  it("files a report under the game's name, its state under hl1", () => {
    const { source } = reports();

    expect({ title: source.title, tag: source.tag }).toEqual({
      title: "Liana's House of Loom",
      tag: "hl1",
    });
  });

  it("names the game, and where the player is", () => {
    const { source, game } = reports();
    game.takeUp(PLAYED);

    expect(source.game()).toBe("Liana's House of Loom · Dressing room, Static");
  });

  it("lists the settings as Settings names them, Less motion following the device until set, and Hint", () => {
    const { source } = reports();

    expect(source.settings()).toEqual([
      "Less motion: Off (device setting)",
      "Play sounds: On",
      "Hint: Off",
    ]);
  });

  it("lists Less motion as the player set it, and Hint as pressed", () => {
    const { source } = reports();
    TestBed.inject(SettingsService).update({
      lessMotion: true,
      sound: false,
      hints: true,
    });

    expect(source.settings()).toEqual([
      "Less motion: On",
      "Play sounds: Off",
      "Hint: On",
    ]);
  });

  it("takes the game as it is kept, summed up in a line", () => {
    const { source, game } = reports();
    game.takeUp(PLAYED);

    expect(source.capture()).toEqual({
      summary:
        "Dressing room, Static · A violet fuzzball, wearing: crown. · 2 stars",
      value: reportedGameOf(PLAYED),
    });
  });

  it("takes up a reported game at once while the game in play is as a game begins", async () => {
    const { source, game } = reports();

    const loaded = await source.load(reportedAs(reportedGameOf(PLAYED)));

    expect([loaded, game.game()]).toEqual([true, PLAYED]);
  });

  it("asks first where the game in play would be lost, and takes the reported one up on a yes", async () => {
    const { source, game } = await reportsAsking();
    game.takeUp({ ...gameBegun(NEW_HOUSE), look: lookOf({ hat: "beanie" }) });

    const loading = source.load(reportedAs(reportedGameOf(PLAYED)));
    await userEvent.click(
      within(
        await screen.findByRole("alertdialog", { name: "Load this game?" }),
      ).getByRole("button", { name: "Load" }),
    );

    expect([await loading, game.game()]).toEqual([true, PLAYED]);
  });

  it("keeps the game in play at Cancel", async () => {
    const { source, game } = await reportsAsking();
    const beanie = { ...gameBegun(NEW_HOUSE), look: lookOf({ hat: "beanie" }) };
    game.takeUp(beanie);

    const loading = source.load(reportedAs(reportedGameOf(PLAYED)));
    await userEvent.click(
      within(
        await screen.findByRole("alertdialog", { name: "Load this game?" }),
      ).getByRole("button", { name: "Cancel" }),
    );

    expect([await loading, game.game()]).toEqual([false, beanie]);
  });

  it("asks first where only the album holds something, which a report leaves out", async () => {
    const { source, game } = await reportsAsking();
    const kept = {
      ...gameBegun(NEW_HOUSE),
      album: [lookOf({ hat: "beanie" })],
    };
    game.takeUp(kept);

    const loading = source.load(reportedAs(reportedGameOf(PLAYED)));
    await userEvent.click(
      within(
        await screen.findByRole("alertdialog", { name: "Load this game?" }),
      ).getByRole("button", { name: "Cancel" }),
    );

    expect([await loading, game.game()]).toEqual([false, kept]);
  });

  it("refuses a state that holds no game, before asking anything", async () => {
    const { source, game } = await reportsAsking();
    game.takeUp(PLAYED);

    await expect(source.load("crown")).rejects.toThrow(
      "The state holds no House of Loom game.",
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
