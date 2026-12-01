import { itemAt } from "@fz/core/records";
import { render, screen } from "@testing-library/angular";
import { ELEMENT_RULES, WIND_RULE } from "../../rules/elements/element_rules";
import { levelDealt } from "../../rules/run/saved_game";
import type { Pictures } from "../../scene/pictures";
import { PICTURES } from "../../testing/pictures";
import { SMALL_LEVELS } from "../../testing/small_levels";
import type { RunState } from "../../view/run_state";
import { gridOf, runStateOf } from "../play/shown";
import { LevelFiguresComponent } from "./level_figures.component";

/** Returns what the shell shows of the first of the small levels as it begins, with what a spec changes of it. */
function stateOf(changed: Partial<RunState> = {}): RunState {
  const rules = { elements: ELEMENT_RULES, wind: WIND_RULE };
  const inPlay = levelDealt(itemAt(SMALL_LEVELS, 0), 1, rules);
  const { game } = inPlay;
  const beats = {
    goalsLeft: game.goalsLeft,
    movesLow: false,
    card: null,
    starsLit: 0,
    wind: null,
  };
  return { ...runStateOf(inPlay, gridOf(game), beats), ...changed };
}

/** Returns a state whose level asks its first goal so many times over. */
function withGoals(state: RunState, count: number): RunState {
  const [shown] = state.goals;
  return {
    ...state,
    goals: shown ? Array.from({ length: count }, () => shown) : [],
  };
}

/** Returns the angle the wind's arrow is turned to, as its style says it. */
function arrowTurn(): string | undefined {
  return document
    .querySelector<HTMLElement>(".way fz-icon")
    ?.style.getPropertyValue("rotate");
}

/** Returns the element the figures are rendered in, the component's host. */
function figuresHost(): HTMLElement | null {
  return document.querySelector(".figures")?.parentElement ?? null;
}

/** Renders a level's figures, with the pieces' pictures unless told none. */
async function renderFigures(
  state: RunState,
  pictures: Pictures | null = PICTURES,
): Promise<LevelFiguresComponent> {
  const { fixture } = await render(LevelFiguresComponent, {
    inputs: { state, pictures },
  });
  return fixture.componentInstance;
}

describe("LevelFiguresComponent", () => {
  describe("the wind", () => {
    it("shows the way it blows and its moves to turn", async () => {
      await renderFigures(stateOf({ wind: { blows: "right", turnsIn: 3 } }));

      const way = screen.getByText("Wind").nextElementSibling;
      expect([way?.textContent, way?.nextElementSibling?.textContent]).toEqual([
        "right",
        "turns in 3",
      ]);
    });

    it("turns its arrow, which points down, the way it blows", async () => {
      await renderFigures(stateOf({ wind: { blows: "right", turnsIn: 3 } }));

      expect(document.querySelector(".way fz-icon")).toHaveStyle({
        rotate: "-90deg",
      });
    });

    it("turns its arrow the short way round as the wind turns, a quarter at a time", async () => {
      const { fixture } = await render(LevelFiguresComponent, {
        inputs: {
          state: stateOf({ wind: { blows: "left", turnsIn: 1 } }),
          pictures: PICTURES,
        },
      });
      const turns: (string | undefined)[] = [];

      for (const blows of ["down", "right", "up", "left"] as const) {
        fixture.componentRef.setInput(
          "state",
          stateOf({ wind: { blows, turnsIn: 3 } }),
        );
        fixture.detectChanges();
        turns.push(arrowTurn());
      }

      expect(turns).toEqual(["0deg", "-90deg", "-180deg", "-270deg"]);
    });

    it("shows no moves to turn for a wind that never does", async () => {
      await renderFigures(stateOf({ wind: { blows: "up", turnsIn: null } }));

      expect(screen.queryByText(/turns in/)).not.toBeInTheDocument();
    });

    it("shows nothing on a level with none", async () => {
      await renderFigures(stateOf());

      expect(screen.queryByText("Wind")).not.toBeInTheDocument();
    });
  });

  describe("a goal", () => {
    it("shows its picture, its name and what it still asks for", async () => {
      await renderFigures(stateOf());

      const name = screen.getByText("blue");
      expect(name.previousElementSibling?.querySelector("img")).toHaveAttribute(
        "src",
        PICTURES.kinds.blue,
      );
      expect(name.parentElement?.nextElementSibling).toHaveTextContent("3");
    });

    it("keeps its picture's room before the board has baked it", async () => {
      await renderFigures(stateOf(), null);

      expect(
        screen.getByText("blue").previousElementSibling?.querySelector("img"),
      ).toBeNull();
    });

    it("shows a check, said as done, once met", async () => {
      const state = stateOf();
      const [shown] = state.goals;

      await renderFigures({
        ...state,
        goals: shown ? [{ ...shown, left: 0, met: true }] : [],
      });

      expect(
        screen.getByText("blue").parentElement?.nextElementSibling,
      ).toHaveTextContent("done");
    });

    it("hands its picture over for the board's copies to fly to", async () => {
      const figures = await renderFigures(stateOf());

      expect(figures.goalPictures()).toHaveLength(1);
    });
  });

  describe("crowded", () => {
    /** The wind as a level that turns it shows it. */
    const turning = { wind: { blows: "down", turnsIn: 4 } } as const;

    it("marks the figures crowded where the wind's stands beside three goals", async () => {
      await renderFigures(withGoals(stateOf(turning), 3));

      expect(figuresHost()).toHaveClass("crowded");
    });

    it("marks them crowded beside a wind that never turns too", async () => {
      await renderFigures(
        withGoals(stateOf({ wind: { blows: "up", turnsIn: null } }), 3),
      );

      expect(figuresHost()).toHaveClass("crowded");
    });

    it("leaves the wind beside two goals uncrowded", async () => {
      await renderFigures(withGoals(stateOf(turning), 2));

      expect(figuresHost()).not.toHaveClass("crowded");
    });

    it("leaves three goals with no wind uncrowded", async () => {
      await renderFigures(withGoals(stateOf(), 3));

      expect(figuresHost()).not.toHaveClass("crowded");
    });
  });

  describe("the moves left", () => {
    it("say their word, the term, then their count", async () => {
      await renderFigures(stateOf({ movesLeft: 14, movesLow: false }));

      expect(screen.getByText("moves").nextElementSibling).toHaveTextContent(
        "14",
      );
    });

    it("say one move as one", async () => {
      await renderFigures(stateOf({ movesLeft: 1 }));

      expect(screen.getByText("move")).toBeInTheDocument();
    });

    it("show in the warning color once low", async () => {
      await renderFigures(stateOf({ movesLeft: 5, movesLow: true }));

      expect(screen.getByText("moves").parentElement).toHaveClass("low");
    });
  });

  describe("the stars in reach", () => {
    it("show lit with the moves left, and are said as left to earn", async () => {
      await renderFigures(stateOf({ starsInReach: 2 }));

      const stars = screen.getByText("2 stars left to earn").parentElement;
      expect(stars?.parentElement).toBe(
        screen.getByText("moves").parentElement,
      );
      expect(stars?.querySelectorAll("fz-icon.lit")).toHaveLength(2);
    });

    it("say one star as one", async () => {
      await renderFigures(stateOf({ starsInReach: 1 }));

      expect(screen.getByText("1 star left to earn")).toBeInTheDocument();
    });

    it("are said as earned once the Cleared card shows", async () => {
      await renderFigures(
        stateOf({
          starsInReach: 2,
          card: { what: "cleared", stars: 2, spare: 2 },
        }),
      );

      expect(screen.getByText("2 stars earned")).toBeInTheDocument();
    });

    it("are said as none left to earn under the Out of moves card", async () => {
      await renderFigures(stateOf({ starsInReach: 0, card: { what: "over" } }));

      expect(screen.getByText("0 stars left to earn")).toBeInTheDocument();
    });
  });
});
