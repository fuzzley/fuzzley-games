import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { Wishes } from "../../rules/judge/judged";
import type { ChipWish } from "../wishes/chip_wish";
import type { SheetSide, VisitPicture } from "./sheet";
import { VisitArrivalComponent } from "./visit_arrival.component";

/** A made-up cake shop's birthday order's wishes: a candle, something berry, and a secret one for lace. */
const BIRTHDAY_WISHES: Wishes<ChipWish> = [
  { words: "A candle" },
  { words: "Something berry" },
  { words: "Lace", secret: true, hint: "I like things a little fancy." },
];

/** What the birthday order says as it arrives. */
const BIRTHDAY_SAYS =
  "It's my birthday! A candle, please, and something berry.";

/** The photo of a cake an order brings to be copied. */
const PHOTO: VisitPicture = {
  picture: "data:image/png;base64,Y2FrZQ==",
  words: "A lemon cake on a tray, with a cherry.",
};

/** What a spec shows the sheet with, but what it leaves to the defaults. */
interface ArrivalInputs {
  readonly open?: boolean;
  readonly granted?: Wishes<boolean>;
  readonly keeps?: string | null;
  readonly photo?: VisitPicture | null;
  readonly side?: SheetSide;
}

/** What a spec gets back from showing the sheet: a person to drive it, and how often it emitted `started`. */
interface ShownArrival {
  readonly user: UserEvent;
  readonly started: ReturnType<typeof vi.fn>;
}

/**
 * Shows the sheet of the made-up cake shop's birthday order, order 3, with
 * the inputs given: open, no wish granted, keeping nothing and bringing no
 * photo unless they say, at the side the sheet takes by itself.
 */
async function showArrival({
  open = true,
  granted = [false, false, false],
  ...more
}: ArrivalInputs = {}): Promise<ShownArrival> {
  const started = vi.fn();
  await render(VisitArrivalComponent, {
    inputs: {
      open,
      line: "Order 3",
      heading: "Birthday",
      says: BIRTHDAY_SAYS,
      wishes: BIRTHDAY_WISHES,
      granted,
      ...more,
    },
    on: { started },
  });
  return { user: userEvent.setup(), started };
}

/** Returns the sheet, by the order's name. */
function sheet(): HTMLElement {
  return screen.getByRole("dialog", { name: "Birthday" });
}

describe("VisitArrivalComponent", () => {
  it("stays shut until asked to open", async () => {
    await showArrival({ open: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is named by the visit's name and described by what it says, then its wishes", async () => {
    await showArrival();

    expect(sheet()).toHaveAccessibleDescription(
      `${BIRTHDAY_SAYS} A candle, not granted Something berry, not granted A secret wish, not granted`,
    );
  });

  it("is described last by what the visit keeps, where it keeps something", async () => {
    await showArrival({ keeps: "Keeps its stand." });

    expect(sheet()).toHaveAccessibleDescription(/ Keeps its stand\.$/);
  });

  it("shows the line over the visit's name", async () => {
    await showArrival();

    expect(
      within(sheet()).getByRole("heading", { name: "Birthday" }).parentElement,
    ).toHaveTextContent(/^\s*Order 3\s*Birthday\s*$/);
  });

  it("shows the visit's wishes as chips, each granted or not", async () => {
    await showArrival({ granted: [true, false, false] });

    expect(
      within(sheet())
        .getAllByRole("listitem")
        .map((chip) => chip.textContent.replace(/\s+/g, " ").trim()),
    ).toEqual([
      "A candle, granted",
      "Something berry, not granted",
      "A secret wish, not granted",
    ]);
  });

  it("shows what the visit keeps, where it keeps something", async () => {
    await showArrival({ keeps: "Keeps its stand." });

    expect(within(sheet()).getByText("Keeps its stand.")).toBeInTheDocument();
  });

  it("shows the photo the visit brings, named by what it shows", async () => {
    await showArrival({ photo: PHOTO });

    expect(
      within(sheet()).getByRole("img", { name: PHOTO.words }),
    ).toHaveAttribute("src", PHOTO.picture);
  });

  it("shows no photo, and nothing kept, where the visit brings and keeps none", async () => {
    await showArrival();

    expect({
      pictures: within(sheet()).queryAllByRole("img"),
      kept: within(sheet()).queryByText(/^Keeps/),
    }).toEqual({ pictures: [], kept: null });
  });

  it("emits started as Start is pressed", async () => {
    const { user, started } = await showArrival();

    await user.click(within(sheet()).getByRole("button", { name: "Start" }));

    expect(started).toHaveBeenCalledOnce();
  });

  it("ignores a click beside it, on the stage", async () => {
    const { user, started } = await showArrival();

    await user.click(sheet());

    expect(started).not.toHaveBeenCalled();
  });

  it("emits started as Esc is pressed", async () => {
    const { user, started } = await showArrival();

    await user.keyboard("{Escape}");

    expect(started).toHaveBeenCalledOnce();
  });

  it("stands in the middle of the window's foot unless the game says", async () => {
    await showArrival();

    expect(sheet().querySelector("[data-side]")).toHaveAttribute(
      "data-side",
      "middle",
    );
  });

  it.each<SheetSide>(["middle", "end"])(
    "stands at the side it is given: %s",
    async (side) => {
      await showArrival({ side });

      expect(sheet().querySelector("[data-side]")).toHaveAttribute(
        "data-side",
        side,
      );
    },
  );
});
