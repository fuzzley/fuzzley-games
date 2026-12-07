import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { figure } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { Direction } from "../../rules/geometry";
import {
  endedGame,
  playToTheEnd,
  provideFixedSeed,
  wonGame,
} from "../../testing/play";
import { runFrom } from "../../testing/run_picture";
import { GameService } from "../play/game.service";
import { StatsService } from "../stats/stats.service";
import { ResultComponent } from "./result.component";

/** A coiled snake heading up, one turn right from running into itself. */
const ABOUT_TO_HIT_SELF = runFrom(["..v*", ".@v.", ".^<.", "...."], {
  heading: "up",
  outcome: "playing",
  steps: 10,
});

/**
 * Renders the card, then plays a run one way to its end, and waits for the
 * card to open: at once, as jsdom asks for no motion.
 */
async function renderEnded(
  play: () => GameService = () => endedGame(),
): Promise<{
  fixture: ComponentFixture<ResultComponent>;
  user: UserEvent;
  game: GameService;
}> {
  const { fixture } = await render(ResultComponent, {
    providers: [provideFixedSeed()],
  });
  const game = play();
  game.tick(16);
  await screen.findByRole("alertdialog");
  return { fixture, user: userEvent.setup(), game };
}

/** Returns the icon shown above the card's title, or null when none shows. */
function iconName(fixture: ComponentFixture<ResultComponent>): IconName | null {
  const icon = fixture.debugElement.queryAll(By.directive(IconComponent))[0];
  return icon ? (icon.componentInstance as IconComponent).name() : null;
}

/** Returns a run played one way to its end. */
function endedBy(direction: Direction): () => GameService {
  return () => endedGame(direction);
}

/** Returns the game with a run that just ran into itself. */
function selfCrashedGame(): GameService {
  const game = TestBed.inject(GameService);
  game.takeUp(ABOUT_TO_HIT_SELF);
  game.turn("right");
  playToTheEnd(game);
  return game;
}

describe("ResultComponent", () => {
  it("opens over a run that crashed into the wall, saying why", async () => {
    await renderEnded();

    expect(
      screen.getByRole("alertdialog", { name: "Game over" }),
    ).toHaveAccessibleDescription("Ran into the wall, at Normal speed");
  });

  it("says when the snake ran into itself", async () => {
    await renderEnded(selfCrashedGame);

    expect(
      screen.getByRole("alertdialog", { name: "Game over" }),
    ).toHaveAccessibleDescription("Ran into itself, at Normal speed");
  });

  it("shows the score, the best and the snake's length", async () => {
    await renderEnded(endedBy("right"));

    expect([figure("Score"), figure("Best"), figure("Length")]).toEqual([
      "1",
      "1",
      "4",
    ]);
  });

  it("says when the run set a new best, with the trophy", async () => {
    const { fixture } = await renderEnded(endedBy("right"));

    expect({
      badge: screen.getByText("New best").textContent,
      icon: iconName(fixture),
    }).toEqual({ badge: "New best", icon: "trophy" });
  });

  it("says nothing of a best a run didn't beat, with no trophy", async () => {
    const { fixture } = await renderEnded();

    expect({
      badge: screen.queryByText("New best"),
      icon: iconName(fixture),
    }).toEqual({ badge: null, icon: null });
  });

  it("opens over a run that filled the board", async () => {
    await renderEnded(wonGame);

    expect(
      screen.getByRole("alertdialog", { name: "You filled the board!" }),
    ).toHaveAccessibleDescription("Every square filled, at Normal speed");
  });

  it("shows the trophy for filling the board, best or not", async () => {
    const { fixture } = await renderEnded(() => {
      TestBed.inject(StatsService).recordEnd("normal", 10, 13);
      return wonGame();
    });

    expect({
      badge: screen.queryByText("New best"),
      icon: iconName(fixture),
    }).toEqual({ badge: null, icon: "trophy" });
  });

  it("opens with focus on its heading", async () => {
    await renderEnded();

    expect(screen.getByRole("heading", { name: "Game over" })).toHaveFocus();
  });

  it("ignores Space on its heading so a held key cannot start a new run", async () => {
    const { user, game } = await renderEnded();

    await user.keyboard(" ");

    expect(game.outcome()).toBe("over");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("starts a new run on Enter from the heading", async () => {
    const { user, game } = await renderEnded();

    await user.keyboard("{Enter}");

    expect(game.outcome()).toBe("ready");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("starts a new run at New game", async () => {
    const { user, game } = await renderEnded();

    await user.click(screen.getByRole("button", { name: "New game" }));

    expect(game.outcome()).toBe("ready");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("starts a run at another speed", async () => {
    const { user, game } = await renderEnded();

    await user.click(screen.getByRole("button", { name: "Fast" }));

    expect(game.run()).toMatchObject({ speed: "fast", outcome: "ready" });
  });

  it("puts itself away at Close, leaving the board as it was", async () => {
    const { user, game } = await renderEnded();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(game.resultOpen()).toBe(false);
    expect(game.outcome()).toBe("over");
  });

  it("puts itself away on Escape, leaving the board as it was", async () => {
    const { user, game } = await renderEnded();

    await user.keyboard("{Escape}");

    expect(game.resultOpen()).toBe(false);
    expect(game.outcome()).toBe("over");
  });
});
