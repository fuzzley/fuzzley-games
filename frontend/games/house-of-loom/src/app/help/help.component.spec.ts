import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { HelpComponent } from "./help.component";

/** Describes How to play rendered, and how often it asked to close. */
interface RenderedHelp {
  readonly closed: ReturnType<typeof vi.fn>;
}

/** Renders How to play, open unless told otherwise. */
async function renderHelp(open = true): Promise<RenderedHelp> {
  const closed = vi.fn();
  await render(HelpComponent, {
    inputs: { open },
    on: { closed },
  });
  return { closed };
}

/** Returns an element's text, its runs of white space each one space. */
function textOf(element: Element): string {
  return element.textContent.replace(/\s+/g, " ").trim();
}

/** Returns each row of the controls' table, as its cells' text joined by " | ". */
function controls(): readonly string[] {
  return within(screen.getByRole("table", { name: "Controls" }))
    .getAllByRole("row")
    .map((row) => [...row.querySelectorAll("th, td")].map(textOf).join(" | "));
}

describe("HelpComponent", () => {
  it("stays shut until asked to open", async () => {
    await renderHelp(false);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens with the design's lines on putting a thing on, charging the fur and a request's wishes", async () => {
    await renderHelp();

    expect(
      [
        ...screen
          .getByRole("dialog", { name: "How to play" })
          .querySelectorAll("p"),
      ].map(textOf),
    ).toEqual([
      "Tap a thing to put it on. Tap it again, or tap Nothing, to take it off.",
      "Hold the fuzzball to charge its fur. Let go when you like what you see.",
      "A request or a guest has 3 wishes. Each wish you grant earns a star. Tap Done when you're happy.",
    ]);
  });

  it("lists the controls by touch, by mouse and by keys", async () => {
    await renderHelp();

    expect(controls()).toEqual([
      " | Touch | Mouse | Keyboard",
      "Put on or take off | Tap a thing | Click a thing | Space or Enter",
      "Build static | Hold the fuzzball | Hold the fuzzball | C",
      "Undo | Undo | Undo | Z",
      "Surprise me | Surprise me | Surprise me | S",
      "Done | Done | Done | D",
      "Move along the shelf |  |  | Arrow keys",
    ]);
  });

  it("asks to close from its close button", async () => {
    const { closed } = await renderHelp();

    await userEvent.click(
      screen.getByRole("button", { name: "Close How to play" }),
    );

    expect(closed).toHaveBeenCalledOnce();
  });
});
