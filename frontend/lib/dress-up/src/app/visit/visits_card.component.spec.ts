import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { Stars } from "../../rules/wishes";
import type { CardButton } from "./card_button";
import { type VisitSet, VisitsCardComponent } from "./visits_card.component";

/** What a made-up cake shop's visits card does besides choosing an order. */
type CounterAction = "bake" | "close";

/**
 * Returns a set of a made-up cake shop's visits, each with the stars given,
 * numbered from the first given, the first so many of them open.
 */
function setOf(
  name: string,
  visitWord: string,
  key: string,
  first: number,
  stars: readonly Stars[],
  open: number,
): VisitSet<string> {
  const earned = stars.reduce<number>((sum, each) => sum + each, 0);
  return {
    name,
    note: `${String(earned)} of ${String(stars.length * 3)} stars`,
    visitWord,
    visits: stars.map((given, at) => ({
      id: `${key}-${String(first + at)}`,
      number: first + at,
      stars: given,
      open: at < open,
    })),
  };
}

/**
 * The made-up cake shop's sets: the morning's orders, 1 to 9, all open;
 * the afternoon's, numbered on from them, 10 to 18, open to 13, the first
 * with no star; and the party's guests, the longest set, numbered from 1
 * again, 2 of 10 open.
 */
const SHOP_SETS: readonly VisitSet<string>[] = [
  setOf(
    "Morning orders",
    "Order",
    "morning",
    1,
    [3, 3, 2, 3, 1, 3, 2, 3, 3],
    9,
  ),
  setOf(
    "Afternoon orders",
    "Order",
    "afternoon",
    10,
    [3, 2, 1, 0, 0, 0, 0, 0, 0],
    4,
  ),
  setOf("Party guests", "Guest", "party", 1, [2, 0, 0, 0, 0, 0, 0, 0, 0, 0], 2),
];

/** The card's buttons: Bakery, then Close, the main one. */
const COUNTER_BUTTONS: readonly CardButton<CounterAction>[] = [
  { action: "bake", words: "Bakery", main: false },
  { action: "close", words: "Close", main: true },
];

/** What a spec shows the card with, but what it leaves to the defaults. */
interface CardInputs {
  readonly open?: boolean;
  readonly current?: string | null;
}

/** What a spec gets back from showing the card: a person to drive it, and what it emitted. */
interface ShownCard {
  readonly user: UserEvent;
  readonly chosen: string[];
  readonly pressed: CounterAction[];
  readonly closed: ReturnType<typeof vi.fn>;
}

/** Shows the made-up cake shop's visits card, open and with no visit in play unless the inputs say. */
async function showCard({
  open = true,
  ...more
}: CardInputs = {}): Promise<ShownCard> {
  const chosen: string[] = [];
  const pressed: CounterAction[] = [];
  const closed = vi.fn();
  await render(VisitsCardComponent<string, CounterAction>, {
    inputs: {
      open,
      heading: "At the counter",
      line: "18 orders and 10 guests",
      sets: SHOP_SETS,
      buttons: COUNTER_BUTTONS,
      ...more,
    },
    on: {
      chosen: (id: string) => chosen.push(id),
      pressed: (action: CounterAction) => pressed.push(action),
      closed,
    },
  });
  return { user: userEvent.setup(), chosen, pressed, closed };
}

/** Returns the card. */
function card(): HTMLElement {
  return screen.getByRole("dialog", { name: "At the counter" });
}

/** Returns a set's section, by its name. */
function setNamed(name: string): HTMLElement {
  return within(card()).getByRole("region", { name });
}

/** Returns the names of a set's visits, in order. */
function visitsIn(name: string): string[] {
  return within(setNamed(name))
    .getAllByRole("button")
    .map((visit) => visit.textContent.replace(/\s+/g, " ").trim());
}

/**
 * Returns a visit's tile, by its name, such as "Order 14, locked". An open
 * tile's name runs its word into its number in jsdom, where a browser
 * reads a space between them, so the space after the word is matched as
 * `\s*`.
 */
function visit(name: string): HTMLElement {
  const [word = "", ...rest] = name.split(" ");
  return within(card()).getByRole("button", {
    name: new RegExp(`^${word}\\s*${rest.join(" ")}$`),
  });
}

/** Returns one of the game's buttons, by its words. */
function button(words: string): HTMLElement {
  return within(card()).getByRole("button", { name: words });
}

describe("VisitsCardComponent", () => {
  it("stays shut until asked to open", async () => {
    await showCard({ open: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is named by its heading and described by the line over it", async () => {
    await showCard();

    expect(card()).toHaveAccessibleDescription("18 orders and 10 guests");
  });

  it("lists each set in a section named by its set's name, in order", async () => {
    await showCard();

    expect(within(card()).getAllByRole("region")).toEqual([
      setNamed("Morning orders"),
      setNamed("Afternoon orders"),
      setNamed("Party guests"),
    ]);
  });

  it("ends a set's heading with its note", async () => {
    await showCard();

    expect(
      within(card()).getByRole("heading", { name: "Afternoon orders" })
        .nextElementSibling,
    ).toHaveTextContent("6 of 27 stars");
  });

  it("numbers a set's visits on from the set before it, as the game hands them in", async () => {
    await showCard();

    expect(visitsIn("Afternoon orders").slice(0, 4)).toEqual([
      "Order 10, 3 of 3 stars",
      "Order 11, 2 of 3 stars",
      "Order 12, 1 of 3 stars",
      "Order 13, 0 of 3 stars",
    ]);
  });

  it("numbers a set's visits from 1 again, as the game hands them in", async () => {
    await showCard();

    expect(visitsIn("Party guests").slice(0, 4)).toEqual([
      "Guest 1, 2 of 3 stars",
      "Guest 2, 0 of 3 stars",
      "Guest 3, locked",
      "Guest 4, locked",
    ]);
  });

  it("fills a star for each a visit has given, and outlines the rest", async () => {
    await showCard();

    const stars = visit("Order 11, 2 of 3 stars").querySelectorAll("svg");
    expect([...stars].map((star) => star.classList.contains("filled"))).toEqual(
      [true, true, false],
    );
  });

  it("marks a locked visit, still found by its number", async () => {
    await showCard();

    expect(visit("Order 14, locked")).toHaveAttribute("aria-disabled", "true");
  });

  it("leaves an open visit unmarked", async () => {
    await showCard();

    expect(visit("Order 13, 0 of 3 stars")).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("marks the visit in play, and no other", async () => {
    await showCard({ current: "afternoon-12" });

    expect(
      within(card())
        .getAllByRole("button")
        .filter((each) => each.getAttribute("aria-current") === "true"),
    ).toEqual([visit("Order 12, 1 of 3 stars")]);
  });

  it("lays each set's visits in as many columns as the longest set has", async () => {
    await showCard();

    expect(
      within(card())
        .getAllByRole("list")
        .map((visits) => visits.style.getPropertyValue("--columns")),
    ).toEqual(["10", "10", "10"]);
  });

  it("hands on an open visit's id as it is chosen", async () => {
    const { user, chosen } = await showCard();

    await user.click(visit("Guest 2, 0 of 3 stars"));

    expect(chosen).toEqual(["party-2"]);
  });

  it("hands on nothing as a locked visit is chosen", async () => {
    const { user, chosen } = await showCard();

    await user.click(visit("Order 14, locked"));

    expect(chosen).toEqual([]);
  });

  it("shows the game's buttons in order, only the main one filled", async () => {
    await showCard();

    expect(
      within(card())
        .getAllByRole("button")
        .slice(-2)
        .map((button) => [
          button.textContent.trim(),
          button.classList.contains("fz-button-secondary"),
        ]),
    ).toEqual([
      ["Bakery", true],
      ["Close", false],
    ]);
  });

  it("hands on a button's action as it is pressed", async () => {
    const { user, pressed } = await showCard();

    await user.click(button("Bakery"));

    expect(pressed).toEqual(["bake"]);
  });

  it("emits closed as Esc is pressed", async () => {
    const { user, closed } = await showCard();

    await user.keyboard("{Escape}");

    expect(closed).toHaveBeenCalledOnce();
  });
});
