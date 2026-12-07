import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { FRAME_MS } from "@fz/core/testing";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { figure, figures } from "@fz/ui/testing";
import { FIRST_LIVES } from "../../rules/tuning";
import type { LevelEntry } from "../../rules/levels/levels";
import {
  SPEC_LEVEL,
  SPEC_LEVELS,
  STILL,
  TWO_SETS,
  clearToNext,
  loseBall,
  playToClear,
  provideSpecLevels,
} from "../../testing/play";
import { GameService } from "../play/game.service";
import { StatsService } from "../stats/stats.service";
import { ResultComponent } from "./result.component";

/** What a spec gets back from rendering the card. */
interface RenderedResult {
  readonly user: UserEvent;
  readonly game: GameService;
  readonly chooseLevel: ReturnType<typeof vi.fn>;
  readonly iconName: () => IconName | null;
  readonly detectChanges: () => void;
}

/** Renders the card over the specs' levels, or those given, with a run started at a level. */
async function renderAt(
  level: number,
  levels: readonly LevelEntry[] = SPEC_LEVELS,
): Promise<RenderedResult> {
  const chooseLevel = vi.fn();
  const { fixture } = await render(ResultComponent, {
    providers: provideSpecLevels(levels),
    on: { chooseLevel },
  });
  const game = TestBed.inject(GameService);
  await game.startAt(level);
  return {
    user: userEvent.setup(),
    game,
    chooseLevel,
    iconName: () => {
      const icon = fixture.debugElement.queryAll(
        By.directive(IconComponent),
      )[0];
      return icon ? icon.injector.get(IconComponent).name() : null;
    },
    detectChanges: () => {
      fixture.detectChanges();
    },
  };
}

/** Renders the card over a run lost on its second level, the card open, with a best kept before it if given. */
async function renderLost(bestBefore = 0): Promise<RenderedResult> {
  const rendered = await renderAt(SPEC_LEVEL.blasts);
  TestBed.inject(StatsService).recordEnd({
    ...rendered.game.run(),
    score: bestBefore,
  });
  clearToNext(rendered.game);
  for (let life = 0; life < FIRST_LIVES; life++) loseBall(rendered.game);
  rendered.game.tick(FRAME_MS, STILL);
  rendered.detectChanges();
  return rendered;
}

/** Renders the card over a run started on the second level and won on the third, the last, the card open, with a best kept before it if given. */
async function renderWon(bestBefore = 0): Promise<RenderedResult> {
  const rendered = await renderAt(2, TWO_SETS);
  TestBed.inject(StatsService).recordEnd({
    ...rendered.game.run(),
    score: bestBefore,
  });
  clearToNext(rendered.game);
  playToClear(rendered.game);
  rendered.game.tick(FRAME_MS, STILL);
  rendered.detectChanges();
  return rendered;
}

describe("ResultComponent", () => {
  it("stays shut while a run goes on", async () => {
    await renderAt(SPEC_LEVEL.steel);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("says a lost run is over, where and at what speed", async () => {
    await renderLost();

    expect(
      screen.getByRole("alertdialog", { name: "Game over" }),
    ).toHaveAccessibleDescription("Out of lives on level 2, at Normal speed");
  });

  it("shows the score, the best, the level reached and the levels cleared", async () => {
    await renderLost();

    expect(figures()).toEqual([
      ["Score", "2,400"],
      ["Best", "2,400"],
      ["Level", "2"],
      ["Cleared", "1"],
    ]);
  });

  it("calls a score above the best a new best, with the trophy", async () => {
    const { iconName } = await renderLost();

    expect(screen.getByText("New best!")).toBeVisible();
    // The trophy is hidden from assistive technology, which "New best!" tells.
    expect(iconName()).toBe("trophy");
  });

  it("shows the best a run fell short of, and no new best", async () => {
    await renderLost(9000);

    expect({
      best: figure("Best"),
      newBest: screen.queryByText("New best!"),
    }).toEqual({ best: "9,000", newBest: null });
  });

  it("calls no score a new best", async () => {
    const rendered = await renderAt(SPEC_LEVEL.steel);
    for (let life = 0; life < FIRST_LIVES; life++) loseBall(rendered.game);
    rendered.game.tick(FRAME_MS, STILL);

    rendered.detectChanges();

    expect(screen.queryByText("New best!")).not.toBeInTheDocument();
  });

  it("tries the level a run was lost on again", async () => {
    const { user, game } = await renderLost();

    await user.click(
      screen.getByRole("button", { name: "Try again from level 2" }),
    );

    expect(game.run()).toMatchObject({ level: 2, outcome: "ready" });
    expect(game.resultOpen()).toBe(false);
  });

  it("calls a won run what it is", async () => {
    await renderWon();

    expect(
      screen.getByRole("alertdialog", { name: "Every level cleared!" }),
    ).toHaveAccessibleDescription(
      "From level 2 to the last level, at Normal speed",
    );
    expect(figures()).toEqual([
      ["Score", "4,200"],
      ["Best", "4,200"],
      ["Level", "3"],
      ["Cleared", "2"],
    ]);
  });

  it("calls a won run's new best one with no second exclamation mark", async () => {
    await renderWon();

    expect(screen.getByText("New best")).toBeVisible();
  });

  it("starts a new game after a won run, at the level it started at", async () => {
    const { user, game } = await renderWon();

    await user.click(screen.getByRole("button", { name: "New game" }));

    expect(game.run()).toMatchObject({ level: 2, outcome: "ready" });
  });

  it("puts the card away and asks for the levels", async () => {
    const { user, game, chooseLevel } = await renderLost();

    await user.click(screen.getByRole("button", { name: "Choose a level" }));

    expect(game.resultClosed()).toBe(true);
    expect(chooseLevel).toHaveBeenCalledOnce();
  });

  it("puts the card away at Close, leaving the board to look at", async () => {
    const { user, game } = await renderLost();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(game.resultClosed()).toBe(true);
  });

  it("puts the card away on Escape, leaving the board to look at", async () => {
    const { user, game } = await renderLost();

    await user.keyboard("{Escape}");

    expect(game.resultClosed()).toBe(true);
  });

  it("opens on its heading so a Space press does not restart the run", async () => {
    const { user, game } = await renderLost();

    expect(screen.getByRole("heading", { name: "Game over" })).toHaveFocus();
    await user.keyboard(" ");

    expect(game.resultOpen()).toBe(true);
    expect(game.outcome()).toBe("over");
  });

  it("restarts on a fresh Enter press while the heading has focus", async () => {
    const { user, game } = await renderLost();

    await user.keyboard("{Enter}");

    expect(game.run()).toMatchObject({ level: 2, outcome: "ready" });
    expect(game.resultOpen()).toBe(false);
  });

  it("stays open when the backdrop is clicked", async () => {
    const { user, game } = await renderLost();

    await user.click(screen.getByRole("alertdialog"));

    expect(game.resultOpen()).toBe(true);
    expect(game.resultClosed()).toBe(false);
  });

  it("shows no trophy on a lost run without a new best", async () => {
    const { iconName } = await renderLost(9000);

    expect(iconName()).toBeNull();
  });

  it("shows the trophy on a won run even without a new best", async () => {
    const { iconName } = await renderWon(99_999);

    expect(iconName()).toBe("trophy");
    expect(screen.queryByText("New best")).not.toBeInTheDocument();
  });
});
