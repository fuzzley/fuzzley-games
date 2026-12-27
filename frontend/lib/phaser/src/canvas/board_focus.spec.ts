import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
import { boardFocus } from "./board_focus";

/** Stands in for a board, with a card over it whose button may have the focus. */
@Component({
  selector: "fz-test-board",
  host: { role: "application", tabindex: "0" },
  template: `<button type="button">Resume</button>{{ words() }}`,
})
class TestBoardComponent {
  readonly boardFocus = boardFocus();
  readonly words = signal("");
}

/** Renders a board, and returns its element, its component and the options each focus it takes is given. */
async function renderBoard(): Promise<{
  board: HTMLElement;
  component: TestBoardComponent;
  given: (FocusOptions | undefined)[];
}> {
  const { fixture } = await render(TestBoardComponent);
  const board = screen.getByRole("application");
  const given: (FocusOptions | undefined)[] = [];
  const focus = board.focus.bind(board);
  vi.spyOn(board, "focus").mockImplementation((options) => {
    given.push(options);
    focus(options);
  });
  return { board, component: fixture.componentInstance, given };
}

describe("boardFocus", () => {
  it("puts the focus on the board after the next render, with the options given", async () => {
    const { board, component, given } = await renderBoard();

    component.boardFocus.focus({ focusVisible: false });
    const before = board.matches(":focus");
    component.words.set("Go");
    TestBed.tick();

    expect({ before, after: board.matches(":focus"), given }).toEqual({
      before: false,
      after: true,
      given: [{ focusVisible: false }],
    });
  });

  it("takes the focus for a press, leaving the page where it is", async () => {
    const { board, component, given } = await renderBoard();

    component.boardFocus.take();

    expect(board).toHaveFocus();
    expect(given).toEqual([{ preventScroll: true }]);
  });

  it("leaves the focus on a button on the board that has it", async () => {
    const { component } = await renderBoard();
    const button = screen.getByRole("button", { name: "Resume" });
    button.focus();

    component.boardFocus.take();

    expect(button).toHaveFocus();
  });

  it("can't be called outside an injection context", () => {
    expect(() => boardFocus()).toThrow(/boardFocus\(\)/);
  });
});
