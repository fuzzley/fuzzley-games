import { Component, type ElementRef, signal, viewChild } from "@angular/core";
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

/** Stands in for a board whose tab stop lies inside it, with a card beside that whose button may have the focus. */
@Component({
  selector: "fz-test-outer-board",
  template: `<div #play role="application" tabindex="0"></div>
    <button type="button">Resume</button>{{ words() }}`,
})
class TestOuterBoardComponent {
  readonly play = viewChild.required<ElementRef<HTMLElement>>("play");
  readonly boardFocus = boardFocus(this.play);
  readonly words = signal("");
}

/** Renders a board, one whose own element is its tab stop unless given another, and returns its tab stop, its component and the options each focus it takes is given. */
async function renderBoard(
  kind:
    | typeof TestBoardComponent
    | typeof TestOuterBoardComponent = TestBoardComponent,
): Promise<{
  board: HTMLElement;
  component: TestBoardComponent | TestOuterBoardComponent;
  given: (FocusOptions | undefined)[];
}> {
  const { fixture } = await render<
    TestBoardComponent | TestOuterBoardComponent
  >(kind);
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

  it("puts the focus on the tab stop inside a board after the next render, with the options given", async () => {
    const { board, component, given } = await renderBoard(
      TestOuterBoardComponent,
    );

    component.boardFocus.focus({ focusVisible: false });
    component.words.set("Go");
    TestBed.tick();

    expect(board).toHaveFocus();
    expect(given).toEqual([{ focusVisible: false }]);
  });

  it("takes the focus for a press on the tab stop inside a board, from a button beside it too", async () => {
    const { board, component, given } = await renderBoard(
      TestOuterBoardComponent,
    );
    screen.getByRole("button", { name: "Resume" }).focus();

    component.boardFocus.take();

    expect(board).toHaveFocus();
    expect(given).toEqual([{ preventScroll: true }]);
  });

  it("can't be called outside an injection context", () => {
    expect(() => boardFocus()).toThrow(/boardFocus\(\)/);
  });
});
