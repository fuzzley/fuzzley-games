import { Component, computed, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import {
  CAKE_THINGS,
  type CakeThingId,
  type CakeThingSlot,
} from "../../testing/made_up/cake";
import type { PageRoom } from "../../view/pages";
import {
  ShelfComponent,
  type ShelfTab,
  type ShelfTile,
} from "./shelf.component";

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

/** A phone's room, which every part of the made-up cake fits in. */
const PHONE: PageRoom = { columns: 4, rows: 2 };

/** Returns the tiles of a part of the made-up cake: each thing in its slot, in the catalog's order. */
function cakeTiles(part: CakeThingSlot): readonly ShelfTile<CakeThingId>[] {
  return Object.values(CAKE_THINGS)
    .filter((thing) => thing.slot === part)
    .map(({ id, name }) => ({ id, name }));
}

/**
 * Hosts the shelf as a game does: it keeps a list of each part the shelf
 * asks for, and opens it while it `opens`; it keeps a list of the things
 * tapped, and of those whose pictures were asked for, each made but the
 * cherry's.
 */
@Component({
  selector: "fz-test-shelf-host",
  imports: [ShelfComponent],
  template: `
    <fz-shelf
      [tabs]="tabs"
      [part]="part()"
      [tiles]="tiles()"
      [room]="room()"
      [pictureOf]="pictureOf"
      (opened)="open($event)"
      (tapped)="tapped.push($event)"
    >
      <p>What the game shows</p>
    </fz-shelf>
  `,
})
class ShelfHostComponent {
  readonly tabs = CAKE_TABS;
  readonly part = signal<CakeThingSlot>("topper");
  readonly tiles = computed(() => cakeTiles(this.part()));
  readonly room = signal(PHONE);
  readonly opened: CakeThingSlot[] = [];
  readonly tapped: CakeThingId[] = [];
  readonly pictured: CakeThingId[] = [];
  opens = true;

  readonly pictureOf = (id: CakeThingId): string | undefined => {
    this.pictured.push(id);
    return id === "cherry" ? undefined : `/pictures/${id}.svg`;
  };

  open(part: CakeThingSlot): void {
    this.opened.push(part);
    if (this.opens) this.part.set(part);
  }
}

/** Renders the shelf with a part open, in a room, and returns its host and a user to drive it. */
async function renderShelf(
  part: CakeThingSlot,
  room = PHONE,
): Promise<{ host: ShelfHostComponent; user: UserEvent }> {
  const { fixture } = await render(ShelfHostComponent);
  const host = fixture.componentInstance;
  host.part.set(part);
  host.room.set(room);
  await fixture.whenStable();
  return { host, user: userEvent.setup() };
}

/**
 * Renders the shelf with no tab holding the open part, the stand, and
 * returns the list of each part it asks for and a user to drive it.
 */
async function renderNoTabOpen(): Promise<{
  opened: CakeThingSlot[];
  user: UserEvent;
}> {
  const opened: CakeThingSlot[] = [];
  await render(ShelfComponent<CakeThingSlot, CakeThingId>, {
    inputs: {
      tabs: CAKE_TABS.slice(0, 2),
      part: "stand",
      tiles: cakeTiles("stand"),
      room: PHONE,
      pictureOf: () => undefined,
    },
    on: { opened: (part: CakeThingSlot) => opened.push(part) },
  });
  return { opened, user: userEvent.setup() };
}

/** Returns the shelf's tabs, each of which opens its first part. */
function shelfTabs(): HTMLElement[] {
  return within(screen.getAllByRole("tablist")[0]!).getAllByRole("tab");
}

/** Returns the tab a word names, a shelf's tab or a part's. */
function tab(name: string): HTMLElement {
  return screen.getByRole("tab", { name });
}

/** Returns the grid of the page's tiles. */
function grid(): HTMLElement {
  return screen.getByRole("grid");
}

/** Returns the names of the tiles of the page shown, row by row. */
function tileNames(): string[][] {
  return within(grid())
    .getAllByRole("row")
    .map((row) =>
      within(row)
        .getAllByRole("button")
        .map((tile) => tile.textContent.trim()),
    );
}

/** Returns the tile a word names. */
function tile(name: string): HTMLElement {
  return within(grid()).getByRole("button", { name });
}

/** Returns what each dot is named, and whether it is the page shown. */
function dots(): [string, string | null][] {
  return screen
    .getAllByRole("button", { name: /^Page / })
    .map((dot) => [
      dot.getAttribute("aria-label") ?? "",
      dot.getAttribute("aria-current"),
    ]);
}

describe("ShelfComponent", () => {
  describe("its tabs", () => {
    it("shows a tab for each of the shelf's, named by its word, in order", async () => {
      await renderShelf("topper");

      expect(shelfTabs()).toEqual([tab("Top"), tab("Sides"), tab("Stand")]);
    });

    it("selects the tab whose part is open, and no other", async () => {
      await renderShelf("decorations");

      expect(
        shelfTabs().map((each) => each.getAttribute("aria-selected")),
      ).toEqual(["false", "true", "false"]);
    });

    it("names the panel by the open tab, and shows in it what the game projects", async () => {
      await renderShelf("stand");

      expect(screen.getByRole("tabpanel", { name: "Stand" })).toHaveTextContent(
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

      expect(shelfTabs().map((each) => each.getAttribute("tabindex"))).toEqual([
        "-1",
        "-1",
        "0",
      ]);
    });

    it("moves to the next tab on the right arrow, and opens it", async () => {
      const { host, user } = await renderShelf("topper");
      await user.tab();

      await user.keyboard("{ArrowRight}");

      expect(tab("Sides")).toHaveFocus();
      expect(host.opened).toEqual(["ribbon"]);
    });

    it("selects no tab, and shows no parts, where no tab holds the open part", async () => {
      await renderNoTabOpen();

      expect(
        screen
          .getAllByRole("tab")
          .map((each) => each.getAttribute("aria-selected")),
      ).toEqual(["false", "false"]);
    });

    it("opens the first part of a tab as it is clicked where no tab holds the open part", async () => {
      const { opened, user } = await renderNoTabOpen();

      await user.click(tab("Sides"));

      expect(opened).toEqual(["ribbon"]);
    });

    it("selects the tab of a part the game opens", async () => {
      const { host } = await renderShelf("topper");

      host.part.set("stand");
      await screen.findByRole("tabpanel", { name: "Stand" });

      expect(tab("Stand")).toHaveAttribute("aria-selected", "true");
    });
  });

  describe("its parts", () => {
    it("shows the open tab's parts as tabs of their own, named by the tab, the open one selected", async () => {
      await renderShelf("decorations");

      const parts = screen.getByRole("tablist", { name: "Sides" });

      expect(
        within(parts)
          .getAllByRole("tab")
          .map((each) => [each.textContent.trim(), each.ariaSelected]),
      ).toEqual([
        ["Ribbons", "false"],
        ["Decorations", "true"],
      ]);
    });

    it("shows no parts where the open tab has 1", async () => {
      await renderShelf("topper");

      expect(screen.getAllByRole("tablist")).toHaveLength(1);
    });

    it("names the open part's panel by its tab", async () => {
      await renderShelf("ribbon");

      expect(
        screen.getByRole("tabpanel", { name: "Ribbons" }),
      ).toHaveTextContent("What the game shows");
    });

    it("opens a part as it is clicked", async () => {
      const { host, user } = await renderShelf("ribbon");

      await user.click(tab("Decorations"));

      expect(host.opened).toEqual(["decorations"]);
      expect(tab("Decorations")).toHaveAttribute("aria-selected", "true");
    });

    it("opens nothing as the open part is clicked", async () => {
      const { host, user } = await renderShelf("ribbon");

      await user.click(tab("Ribbons"));

      expect(host.opened).toEqual([]);
    });

    it("keeps the open part selected where the game doesn't open the one asked for", async () => {
      const { host, user } = await renderShelf("ribbon");
      host.opens = false;

      await user.click(tab("Decorations"));

      expect(host.opened).toEqual(["decorations"]);
      expect(tab("Ribbons")).toHaveAttribute("aria-selected", "true");
      expect(tab("Decorations")).toHaveAttribute("aria-selected", "false");
    });
  });

  describe("its tiles", () => {
    it("shows the open part's tiles in a grid named by the part, each a button named by its word", async () => {
      await renderShelf("decorations");

      expect(
        within(screen.getByRole("grid", { name: "Decorations" })).getAllByRole(
          "button",
        ),
      ).toEqual([tile("Rose"), tile("Leaf"), tile("Pearl"), tile("Heart")]);
    });

    it("lays a page's tiles out in rows of the room's columns, the last left short", async () => {
      await renderShelf("decorations", { columns: 3, rows: 2 });

      expect(tileNames()).toEqual([["Rose", "Leaf", "Pearl"], ["Heart"]]);
    });

    it("puts one tile alone in the tab order", async () => {
      await renderShelf("decorations", { columns: 2, rows: 2 });

      expect(
        within(grid())
          .getAllByRole("button")
          .map((each) => each.getAttribute("tabindex")),
      ).toEqual(["0", "-1", "-1", "-1"]);
    });

    it("moves along a row and on to the next on the right arrow", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 2,
      });
      tile("Rose").focus();

      await user.keyboard("{ArrowRight}{ArrowRight}");

      expect(tile("Pearl")).toHaveFocus();
    });

    it("emits a tile's thing as it is clicked", async () => {
      const { host, user } = await renderShelf("topper");

      await user.click(tile("Flag"));

      expect(host.tapped).toEqual(["flag"]);
    });

    it("shows a tile's picture from the URL the game makes, as decoration", async () => {
      await renderShelf("topper");

      const picture = within(tile("Candle")).getByRole("presentation");

      expect(picture).toHaveAttribute("src", "/pictures/candle.svg");
    });

    it("shows no picture on a tile whose picture isn't made yet", async () => {
      await renderShelf("topper");

      expect(
        within(tile("Cherry")).queryByRole("presentation"),
      ).not.toBeInTheDocument();
    });

    it("asks for the pictures of the page shown, and no other's", async () => {
      const { host } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });
      const decorations = cakeTiles("decorations").map(({ id }) => id);

      expect(decorations.filter((id) => host.pictured.includes(id))).toEqual([
        "rose",
        "leaf",
      ]);
    });
  });

  describe("its pages", () => {
    it("shows no arrows or dots where the part fits on a page", async () => {
      await renderShelf("decorations");

      expect(
        screen.queryByRole("button", { name: "Next page" }),
      ).not.toBeInTheDocument();
    });

    it("shows a dot for each page, named by it and the pages, the page shown current", async () => {
      await renderShelf("decorations", { columns: 1, rows: 2 });

      expect(dots()).toEqual([
        ["Page 1 of 2", "page"],
        ["Page 2 of 2", null],
      ]);
    });

    it("turns to the next page with Next page", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });

      await user.click(screen.getByRole("button", { name: "Next page" }));

      expect(tileNames()).toEqual([["Pearl", "Heart"]]);
      expect(dots()[1]).toEqual(["Page 2 of 2", "page"]);
    });

    it("turns back with Previous page", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });
      await user.click(screen.getByRole("button", { name: "Next page" }));

      await user.click(screen.getByRole("button", { name: "Previous page" }));

      expect(tileNames()).toEqual([["Rose", "Leaf"]]);
    });

    it("dims Previous page on the first page, which it doesn't leave", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });
      const back = screen.getByRole("button", { name: "Previous page" });

      await user.click(back);

      expect(back).toHaveAttribute("aria-disabled", "true");
      expect(tileNames()).toEqual([["Rose", "Leaf"]]);
    });

    it("dims Next page on the last page, which it doesn't leave", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });
      const on = screen.getByRole("button", { name: "Next page" });
      await user.click(on);

      await user.click(on);

      expect(on).toHaveAttribute("aria-disabled", "true");
      expect(tileNames()).toEqual([["Pearl", "Heart"]]);
    });

    it("shows a page as its dot is clicked", async () => {
      const { user } = await renderShelf("topper", { columns: 1, rows: 1 });

      await user.click(screen.getByRole("button", { name: "Page 3 of 3" }));

      expect(tileNames()).toEqual([["Flag"]]);
    });

    it("leaves the dots out of the tab order, where the arrows turn the pages", async () => {
      await renderShelf("decorations", { columns: 1, rows: 2 });

      expect(
        screen
          .getAllByRole("button", { name: /^Page / })
          .map((dot) => dot.tabIndex),
      ).toEqual([-1, -1]);
    });

    it("goes back to the first page as another part opens", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });
      await user.click(screen.getByRole("button", { name: "Next page" }));

      await user.click(tab("Top"));

      expect(tileNames()).toEqual([["Candle", "Cherry"]]);
    });

    it("keeps the first tile shown in view as the room changes", async () => {
      const { host, user } = await renderShelf("topper", {
        columns: 1,
        rows: 1,
      });
      await user.click(screen.getByRole("button", { name: "Page 2 of 3" }));

      host.room.set({ columns: 2, rows: 1 });
      await screen.findByRole("button", { name: "Page 2 of 2" });

      expect(tileNames()).toEqual([["Candle", "Cherry"]]);
    });
  });
});
