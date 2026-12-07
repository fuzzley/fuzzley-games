import { render, screen } from "@testing-library/angular";
import type { Wishes } from "../../rules/judge/judged";
import type { ChipWish } from "./chip_wish";
import { WishChipsComponent } from "./wish_chips.component";

/** A request's wishes: a hat, a secret one for something starry, and no glasses. */
const REQUEST_WISHES: Wishes<ChipWish> = [
  { words: "A hat" },
  {
    words: "Something starry",
    secret: true,
    hint: "I like a bit of sparkle.",
  },
  { words: "No glasses" },
];

/** Renders the chips of a request's wishes, each granted or not. */
async function renderChips(granted: Wishes<boolean>): Promise<void> {
  await render(WishChipsComponent, {
    inputs: { wishes: REQUEST_WISHES, granted },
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
      "A hat, granted",
      "Something starry, granted",
      "No glasses, not granted",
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
      inputs: { wishes: REQUEST_WISHES, granted: [false, false, false] },
    });

    await rerender({
      partialUpdate: true,
      inputs: { granted: [false, true, false] },
    });

    expect(chipsRead()[1]).toBe("Something starry, granted");
  });
});
