import { render, screen } from "@testing-library/angular";
import type { Wishes } from "../../rules/judge/judged";
import type { ChipWish } from "./chip_wish";
import { WishChipsComponent } from "./wish_chips.component";

/** A made-up cake's wishes: a topper, a secret one for lace, and no stand. */
const CAKE_WISHES: Wishes<ChipWish> = [
  { words: "A topper" },
  { words: "Lace", secret: true, hint: "I like things a little fancy." },
  { words: "No stand" },
];

/** Renders the chips of the made-up cake's wishes, each granted or not. */
async function renderChips(granted: Wishes<boolean>): Promise<void> {
  await render(WishChipsComponent, {
    inputs: { wishes: CAKE_WISHES, granted },
  });
}

/** Returns what each chip reads, in order, its state as a screen reader hears it. */
function chipsRead(): string[] {
  return screen
    .getAllByRole("listitem")
    .map((chip) => chip.textContent.replace(/\s+/g, " ").trim());
}

/** Returns the mark each chip shows, in order. */
function marks(): (string | null)[] {
  return screen
    .getAllByRole("listitem")
    .map((chip) => chip.getAttribute("data-mark"));
}

describe("WishChipsComponent", () => {
  it("lists each wish by its words, then whether it is granted", async () => {
    await renderChips([true, true, false]);

    expect(chipsRead()).toEqual([
      "A topper, granted",
      "Lace, granted",
      "No stand, not granted",
    ]);
  });

  it("reads a secret wish not granted as A secret wish", async () => {
    await renderChips([false, false, false]);

    expect(chipsRead()[1]).toBe("A secret wish, not granted");
  });

  it("marks a granted wish with a check, one not granted with a ring, and a secret one with a question mark", async () => {
    await renderChips([true, false, false]);

    expect(marks()).toEqual(["granted", "secret", "open"]);
  });

  it("marks a secret wish granted with a check, as any granted wish", async () => {
    await renderChips([false, true, false]);

    expect(marks()).toEqual(["open", "granted", "open"]);
  });

  it("follows the wishes as they are granted", async () => {
    const { rerender } = await render(WishChipsComponent, {
      inputs: { wishes: CAKE_WISHES, granted: [false, false, false] },
    });

    await rerender({
      partialUpdate: true,
      inputs: { granted: [false, true, false] },
    });

    expect(chipsRead()[1]).toBe("Lace, granted");
  });
});
