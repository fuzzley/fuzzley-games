import { itemAt } from "@fz/core/records";
import { cssRectStyle } from "@fz/phaser/layout";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { ELEMENT_RULES, WIND_RULE } from "../../rules/elements/element_rules";
import { levelDealt } from "../../rules/run/saved_game";
import { PICTURES } from "../../testing/pictures";
import { SMALL_LEVELS } from "../../testing/small_levels";
import type { RunState } from "../../view/run_state";
import { gridOf, runStateOf } from "../play/shown";
import {
  type BoardPanelStyles,
  BoardPanelsComponent,
} from "./board_panels.component";

/** Sample left and right panel positions over a wide board's canvas. */
const PANELS: BoardPanelStyles = {
  left: cssRectStyle({ x: 12, y: 20, width: 172, height: 300 }),
  right: cssRectStyle({ x: 600, y: 20, width: 172, height: 300 }),
};

/** Sample room left of the board when no panels fit. */
const BESIDE = cssRectStyle({ x: 12, y: 20, width: 100, height: 240 });

/** Returns what the shell shows of the third of the small levels as it begins. */
function stateOf(): RunState {
  const rules = { elements: ELEMENT_RULES, wind: WIND_RULE };
  const inPlay = levelDealt(itemAt(SMALL_LEVELS, 2), 1, rules);
  const { game } = inPlay;
  return runStateOf(inPlay, gridOf(game), {
    goalsLeft: game.goalsLeft,
    movesLow: false,
    card: null,
    starsLit: 0,
    wind: null,
  });
}

/** Options for rendering `<app-board-panels>`. */
interface Rendering {
  readonly panels?: BoardPanelStyles | null;
  readonly besideBoard?: Readonly<Record<string, string>> | null;
  readonly line?: string | null;
}

/** Describes `<app-board-panels>` rendered and its emitted actions. */
interface RenderedPanels {
  readonly component: BoardPanelsComponent;
  readonly hint: ReturnType<typeof vi.fn>;
  readonly restart: ReturnType<typeof vi.fn>;
}

/** Renders `<app-board-panels>` with the given inputs and spies on its outputs. */
async function renderPanels({
  panels = PANELS,
  besideBoard = null,
  line = null,
}: Rendering = {}): Promise<RenderedPanels> {
  const hint = vi.fn();
  const restart = vi.fn();
  const { fixture } = await render(BoardPanelsComponent, {
    inputs: { state: stateOf(), pictures: PICTURES, panels, besideBoard, line },
    on: { hint, restart },
  });
  return { component: fixture.componentInstance, hint, restart };
}

describe("BoardPanelsComponent", () => {
  it("lays the level panel and buttons at the styles given and exposes the panel's figures", async () => {
    const { component } = await renderPanels();

    expect(document.querySelector(".level-panel")).toHaveStyle(PANELS.left);
    expect(document.querySelector(".buttons")).toHaveStyle(PANELS.right);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      /Show me/,
    );
    expect(component.figures()?.goalPictures()).toHaveLength(2);
    expect(document.querySelector(".new-thing")).toBeNull();
  });

  it("shows the new-thing line inside the level panel when one is given", async () => {
    await renderPanels({ line: "Swap 2 fuzzballs to line up 3 of a kind." });

    expect(document.querySelector(".level-panel")).toContainElement(
      screen.getByText("Swap 2 fuzzballs to line up 3 of a kind."),
    );
  });

  it("emits hint and cancels pointerdown on Hint so focus stays on the board", async () => {
    const { hint } = await renderPanels();
    const button = screen.getByRole("button", { name: "Hint" });

    const notCancelled = fireEvent.pointerDown(button);
    await userEvent.click(button);

    expect(notCancelled).toBe(false);
    expect(hint).toHaveBeenCalledOnce();
  });

  it("emits restart when Restart is clicked", async () => {
    const { restart } = await renderPanels();

    await userEvent.click(screen.getByRole("button", { name: "Restart" }));

    expect(restart).toHaveBeenCalledOnce();
  });

  it("shows the new-thing line beside the board when no panels fit and room is given", async () => {
    const { component } = await renderPanels({
      panels: null,
      besideBoard: BESIDE,
      line: "Swap 2 fuzzballs to line up 3 of a kind.",
    });

    const line = screen.getByText("Swap 2 fuzzballs to line up 3 of a kind.");
    expect(line).toHaveStyle(BESIDE);
    expect(document.querySelector(".panel")).toBeNull();
    expect(component.figures()).toBeUndefined();
  });

  it.each<[string, Rendering]>([
    ["no line is given", { panels: null, besideBoard: BESIDE, line: null }],
    [
      "no room beside the board is given",
      { panels: null, besideBoard: null, line: "Swap 2 fuzzballs." },
    ],
  ])("shows nothing when no panels fit and %s", async (_, options) => {
    const { component } = await renderPanels(options);

    expect(document.querySelector(".panel")).toBeNull();
    expect(document.querySelector(".new-thing")).toBeNull();
    expect(component.figures()).toBeUndefined();
  });
});
