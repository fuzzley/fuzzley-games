import { TestBed } from "@angular/core/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { Wishes } from "../../rules/judge/judged";
import type { ChipWish } from "../wishes/chip_wish";
import type { CardButton } from "./card_button";
import type { SheetSide } from "./sheet";
import {
  type ResultGift,
  VisitResultComponent,
} from "./visit_result.component";

/** What a made-up cake shop's result card does next. */
type ShopAction = "next" | "keep";

/** A made-up cake shop's garden party order's wishes: 2 berry things, a secret one for a rose, and no stand. */
const PARTY_WISHES: Wishes<ChipWish> = [
  { words: "2 berry things" },
  { words: "A rose", secret: true, hint: "I love flowers." },
  { words: "No stand" },
];

/** The rose the garden party order leaves, new to the player. */
const ROSE: ResultGift = {
  picture: "data:image/png;base64,cm9zZQ==",
  mark: "data:image/png;base64,YmFrZXI=",
  name: "Rose",
  isNew: true,
  thanks: "A whole garden! The baker iced you a rose.",
};

/** What the card says as the rose shows once it is open: its label, then the thanks, each said once, as the announcer marks a line said again. */
const GIFT_SAID = "New: Rose. A whole garden! The baker iced you a rose.";

/** The buttons the result card ends with: Next order, the main one, and Keep icing. */
const SHOP_BUTTONS: readonly CardButton<ShopAction>[] = [
  { action: "next", words: "Next order", main: true },
  { action: "keep", words: "Keep icing", main: false },
];

/** What a spec shows the card with, but what it leaves to the defaults. */
interface ResultInputs {
  readonly open?: boolean;
  readonly granted?: Wishes<boolean>;
  readonly lit?: number;
  readonly gift?: ResultGift | null;
  readonly side?: SheetSide;
}

/** What a spec gets back from showing the card: a person to drive it, what it pressed, and how often it closed. */
interface ShownResult {
  readonly user: UserEvent;
  readonly pressed: ShopAction[];
  readonly closed: ReturnType<typeof vi.fn>;
  readonly rerender: (inputs: ResultInputs) => Promise<void>;
}

/**
 * Shows the result of the made-up cake shop's garden party order, order 5,
 * with the inputs given: open, every wish granted, with no gift unless
 * they say, and every star earned lit, as the card lights them by itself.
 */
async function showResult({
  open = true,
  granted = [true, true, true],
  ...more
}: ResultInputs = {}): Promise<ShownResult> {
  const pressed: ShopAction[] = [];
  const closed = vi.fn();
  const { rerender } = await render(VisitResultComponent<ShopAction>, {
    inputs: {
      open,
      line: "Order 5: Garden party",
      wishes: PARTY_WISHES,
      granted,
      buttons: SHOP_BUTTONS,
      ...more,
    },
    on: { pressed: (action: ShopAction) => pressed.push(action), closed },
  });
  return {
    user: userEvent.setup(),
    pressed,
    closed,
    rerender: async (inputs) => {
      await rerender({ partialUpdate: true, inputs });
      TestBed.tick();
    },
  };
}

/** Returns the card, by its role alone, as its name is its title. */
function card(): HTMLElement {
  return screen.getByRole("dialog");
}

/** Returns which of the card's stars are lit, in order, by whether each is drawn filled rather than outlined. */
function litStars(): boolean[] {
  return [...card().querySelectorAll("[data-lit] svg")].map((star) =>
    star.classList.contains("filled"),
  );
}

describe("VisitResultComponent", () => {
  it("stays shut until asked to open", async () => {
    await showResult({ open: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each<[Wishes<boolean>, string]>([
    [[true, true, true], "3 wishes granted!"],
    [[true, false, true], "2 wishes granted"],
    [[false, true, false], "1 wish granted"],
    [[false, false, false], "No wishes granted"],
  ])(
    "is named, for wishes granted %j, by its title: %s",
    async (granted, title) => {
      await showResult({ granted });

      expect(card()).toHaveAccessibleName(title);
    },
  );

  it("is described by the line over its title", async () => {
    await showResult();

    expect(card()).toHaveAccessibleDescription("Order 5: Garden party");
  });

  it("is described by its line, then the hint and the gift, where they show", async () => {
    await showResult({ granted: [true, false, true], gift: ROSE });

    expect(card()).toHaveAccessibleDescription(
      /^Order 5: Garden party A hint: "I love flowers\." New: Rose\s*A whole garden! The baker iced you a rose\.$/,
    );
  });

  it("lights every star earned, and no other, by itself", async () => {
    await showResult({ granted: [true, false, true] });

    expect(litStars()).toEqual([true, true, false]);
  });

  it("lights only as many stars as the game counts", async () => {
    await showResult({ lit: 1 });

    expect(litStars()).toEqual([true, false, false]);
  });

  it("lights each star as the game counts it up", async () => {
    const { rerender } = await showResult({ lit: 0 });

    await rerender({ lit: 2 });

    expect(litStars()).toEqual([true, true, false]);
  });

  it("lights no more stars than are earned, however many the game counts", async () => {
    await showResult({ granted: [false, true, false], lit: 3 });

    expect(litStars()).toEqual([true, false, false]);
  });

  it("shows the wishes as chips, each granted or not", async () => {
    await showResult({ granted: [true, false, true] });

    expect(
      within(card())
        .getAllByRole("listitem")
        .map((chip) => chip.textContent.replace(/\s+/g, " ").trim()),
    ).toEqual([
      "2 berry things, granted",
      "A secret wish, not granted",
      "No stand, granted",
    ]);
  });

  it("gives the hint at a secret wish not granted", async () => {
    await showResult({ granted: [true, false, true] });

    expect(
      within(card()).getByText('A hint: "I love flowers."'),
    ).toBeInTheDocument();
  });

  it("gives no hint once the secret wish is granted", async () => {
    await showResult();

    expect(within(card()).queryByText(/^A hint/)).not.toBeInTheDocument();
  });

  it("shows a new gift as New", async () => {
    await showResult({ gift: ROSE });

    expect(within(card()).getByText("New: Rose")).toBeInTheDocument();
  });

  it("shows the thanks with the gift", async () => {
    await showResult({ gift: ROSE });

    expect(within(card()).getByText(ROSE.thanks)).toBeInTheDocument();
  });

  it("shows a gift the player has as Yours", async () => {
    await showResult({ gift: { ...ROSE, isNew: false } });

    expect(within(card()).getByText("Yours: Rose")).toBeInTheDocument();
  });

  it("shows the gift's picture, then the mark in its corner, each as decoration", async () => {
    await showResult({ gift: ROSE });

    expect(
      within(card())
        .getAllByRole("presentation")
        .map((picture) => picture.getAttribute("src")),
    ).toEqual([ROSE.picture, ROSE.mark]);
  });

  it("says a gift shown once it is open, its name and the thanks, from a region of its own", async () => {
    const { rerender } = await showResult();

    await rerender({ gift: ROSE });

    expect(
      await within(card()).findByText(GIFT_SAID, { selector: "fz-announcer" }),
    ).toBeInTheDocument();
  });

  it("says nothing of a gift shown as it opens, which describes it", async () => {
    const { rerender } = await showResult({ open: false });

    await rerender({ open: true, gift: ROSE });

    expect(TestBed.inject(AnnouncerService).message()).toBe("");
  });

  it("says nothing of a gift shown as it shuts", async () => {
    const { rerender } = await showResult();

    await rerender({ open: false, gift: ROSE });

    expect(TestBed.inject(AnnouncerService).message()).toBe("");
  });

  it("says a gift once, however often the game hands it again while open", async () => {
    const { rerender } = await showResult();
    await rerender({ gift: ROSE });

    await rerender({ gift: { ...ROSE } });

    expect(TestBed.inject(AnnouncerService).message()).toBe(GIFT_SAID);
  });

  it("says a gift once, though it shuts and opens again over it", async () => {
    const { rerender } = await showResult();
    await rerender({ gift: ROSE });
    await rerender({ open: false });

    await rerender({ open: true });

    expect(TestBed.inject(AnnouncerService).message()).toBe(GIFT_SAID);
  });

  it("shows no gift where it is given none", async () => {
    await showResult({ gift: null });

    expect(within(card()).queryByText(/^(New|Yours):/)).not.toBeInTheDocument();
  });

  it("shows the game's buttons in order, only the main one filled", async () => {
    await showResult();

    expect(
      within(card())
        .getAllByRole("button")
        .map((button) => [
          button.textContent.trim(),
          button.classList.contains("fz-button-secondary"),
        ]),
    ).toEqual([
      ["Next order", false],
      ["Keep icing", true],
    ]);
  });

  it("hands on a button's action as it is pressed", async () => {
    const { user, pressed } = await showResult();

    await user.click(
      within(card()).getByRole("button", { name: "Keep icing" }),
    );

    expect(pressed).toEqual(["keep"]);
  });

  it("ignores a click beside it, on the stage", async () => {
    const { user, pressed, closed } = await showResult();

    await user.click(card());

    expect({ pressed, closed: closed.mock.calls.length }).toEqual({
      pressed: [],
      closed: 0,
    });
  });

  it("stands in the middle of the window's foot unless the game says", async () => {
    await showResult();

    expect(card().querySelector("[data-side]")).toHaveAttribute(
      "data-side",
      "middle",
    );
  });

  it("stands at the end of the window's foot where the game says", async () => {
    await showResult({ side: "end" });

    expect(card().querySelector("[data-side]")).toHaveAttribute(
      "data-side",
      "end",
    );
  });

  it("emits closed as Esc is pressed", async () => {
    const { user, closed } = await showResult();

    await user.keyboard("{Escape}");

    expect(closed).toHaveBeenCalledOnce();
  });
});
