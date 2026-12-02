import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { CakeThingSlot } from "../../testing/made_up/cake";
import { ShelfComponent, type ShelfTab } from "./shelf.component";

/** The made-up cake's shelf: its topper on a tab of its own, its ribbon and decorations under Sides, and its stand. */
const CAKE_TABS: readonly ShelfTab<CakeThingSlot>[] = [
  { name: "Top", icon: "hat", parts: [{ id: "topper", name: "Toppers" }] },
  {
    name: "Sides",
    icon: "clinger",
    parts: [
      { id: "ribbon", name: "Ribbons" },
      { id: "decorations", name: "Decorations" },
    ],
  },
  {
    name: "Stand",
    icon: "furniture",
    parts: [{ id: "stand", name: "Stands" }],
  },
];

/** Hosts the shelf as a game does: it keeps a list of each part the shelf asks for, and opens it while it `opens`. */
@Component({
  selector: "fz-test-shelf-host",
  imports: [ShelfComponent],
  template: `
    <fz-shelf [tabs]="tabs" [part]="part()" (opened)="open($event)">
      <p>What the game shows</p>
    </fz-shelf>
  `,
})
class ShelfHostComponent {
  readonly tabs = CAKE_TABS;
  readonly part = signal<CakeThingSlot>("topper");
  readonly opened: CakeThingSlot[] = [];
  opens = true;

  open(part: CakeThingSlot): void {
    this.opened.push(part);
    if (this.opens) this.part.set(part);
  }
}

/** Renders the shelf with a part open, and returns its host and a user to drive it. */
async function renderShelf(
  part: CakeThingSlot,
): Promise<{ host: ShelfHostComponent; user: UserEvent }> {
  const { fixture } = await render(ShelfHostComponent);
  const host = fixture.componentInstance;
  host.part.set(part);
  await fixture.whenStable();
  return { host, user: userEvent.setup() };
}

/** Returns the tab a word names. */
function tab(name: string): HTMLElement {
  return screen.getByRole("tab", { name });
}

describe("ShelfComponent", () => {
  it("shows a tab for each of the shelf's, named by its word, in order", async () => {
    await renderShelf("topper");

    expect(screen.getAllByRole("tab")).toEqual([
      tab("Top"),
      tab("Sides"),
      tab("Stand"),
    ]);
  });

  it("selects the tab whose part is open, and no other", async () => {
    await renderShelf("decorations");

    expect(
      screen
        .getAllByRole("tab")
        .map((each) => each.getAttribute("aria-selected")),
    ).toEqual(["false", "true", "false"]);
  });

  it("names the panel by the open tab, and shows in it what the game projects", async () => {
    await renderShelf("ribbon");

    expect(screen.getByRole("tabpanel", { name: "Sides" })).toHaveTextContent(
      "What the game shows",
    );
  });

  it("opens the first part of a tab as it is clicked", async () => {
    const { host, user } = await renderShelf("topper");

    await user.click(tab("Sides"));

    expect(host.opened).toEqual(["ribbon"]);
    expect(tab("Sides")).toHaveAttribute("aria-selected", "true");
  });

  it("opens nothing as the open tab is clicked", async () => {
    const { host, user } = await renderShelf("decorations");

    await user.click(tab("Sides"));

    expect(host.opened).toEqual([]);
    expect(host.part()).toBe("decorations");
  });

  it("keeps the open tab selected where the game doesn't open the part a tab asks for", async () => {
    const { host, user } = await renderShelf("topper");
    host.opens = false;

    await user.click(tab("Stand"));

    expect(host.opened).toEqual(["stand"]);
    expect(tab("Top")).toHaveAttribute("aria-selected", "true");
    expect(tab("Stand")).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("tabpanel", { name: "Top" })).toBeInTheDocument();
  });

  it("puts the open tab alone in the tab order", async () => {
    await renderShelf("stand");

    expect(
      screen.getAllByRole("tab").map((each) => each.getAttribute("tabindex")),
    ).toEqual(["-1", "-1", "0"]);
  });

  it("moves to the next tab on the right arrow, and opens it", async () => {
    const { host, user } = await renderShelf("topper");
    await user.tab();

    await user.keyboard("{ArrowRight}");

    expect(tab("Sides")).toHaveFocus();
    expect(host.opened).toEqual(["ribbon"]);
  });

  it("selects the tab of a part the game opens", async () => {
    const { host } = await renderShelf("topper");

    host.part.set("stand");
    await screen.findByRole("tabpanel", { name: "Stand" });

    expect(tab("Stand")).toHaveAttribute("aria-selected", "true");
  });
});
