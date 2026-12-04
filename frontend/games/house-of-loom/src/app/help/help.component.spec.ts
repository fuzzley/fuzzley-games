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

  it("opens with the design's lines on putting a thing on, charging the fur, decorating a room and a visit's wishes, then the styles", async () => {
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
      "Tap House, then tap a room. Tap a thing on the shelf to put it in the room. Tap a color to dye it. Tap a thing in the room to see what it does.",
      "A request or a guest has 3 wishes. Each wish you grant earns a star. Tap Done when you're happy.",
      'Styles. There are 8 styles, and most things have 1 or 2 of them. A wish can ask for one, such as "2 cozy things" or "Nothing silly". While a request or a guest is in play, tap the lightbulb to see these marks on the tiles.',
    ]);
  });

  it("lists the controls by touch, by mouse and by keys", async () => {
    await renderHelp();

    expect(controls()).toEqual([
      " | Touch | Mouse | Keyboard",
      "Put on | Tap a thing, or drag it onto the fuzzball | Click a thing, or drag it onto the fuzzball | Space or Enter",
      "Take off | Tap it again, or tap Nothing | Click it again, or click Nothing | Space or Enter",
      "Charge the fur | Hold the fuzzball | Hold the fuzzball | C",
      "Undo | Undo | Undo | Z",
      "Surprise me | Surprise me | Surprise me | S",
      "Done | Done | Done | D",
      "Change rooms | House | House | H",
      "Move along the shelf |  |  | Arrow keys",
    ]);
  });

  it("lists the 8 styles, each by its word beside its mark", async () => {
    await renderHelp();

    const styles = within(
      screen.getByRole("list", { name: "Styles" }),
    ).getAllByRole("listitem");

    expect(
      styles.map((item) => [
        textOf(item),
        item.querySelectorAll("fz-icon svg").length,
      ]),
    ).toEqual([
      ["Sunny", 1],
      ["Cozy", 1],
      ["Fancy", 1],
      ["Spooky", 1],
      ["Sporty", 1],
      ["Silly", 1],
      ["Starry", 1],
      ["Garden", 1],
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
