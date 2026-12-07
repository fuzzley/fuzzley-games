import { Component, computed, signal, viewChild } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import {
  CAKE_THINGS,
  type Cake,
  type CakeThingId,
  type CakeThingSlot,
  PLAIN_CAKE,
} from "../../testing/made_up/cake";
import type { PageRoom } from "../../view/tiles/pages";
import {
  ShelfComponent,
  type ShelfTab,
  type ShelfTile,
  type StyleMark,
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

/** The made-up cake's shelf while the game keeps its topper and its ribbon as they are, and not its decorations. */
const KEPT_TABS: readonly ShelfTab<CakeThingSlot>[] = [
  {
    name: "Top",
    icon: "hat",
    parts: [{ id: "topper", name: "Toppers", kept: "Topper stays as is" }],
  },
  {
    name: "Sides",
    icon: "clinger",
    parts: [
      { id: "ribbon", name: "Ribbons", kept: "Ribbon stays as is" },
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

/** The made-up cake's things the player has: all but the tray, a gift to come. */
const OWNED: ReadonlySet<CakeThingId> = new Set(
  Object.values(CAKE_THINGS)
    .map(({ id }) => id)
    .filter((id) => id !== "tray"),
);

/** The marks of the made-up cake's things that show their styles: its ribbons'. */
const MARKS: Partial<Record<CakeThingId, readonly StyleMark[]>> = {
  bow: [
    { icon: "style-fancy", word: "Fancy" },
    { icon: "style-silly", word: "Silly" },
  ],
  lace: [{ icon: "style-fancy", word: "Fancy" }],
};

/** Returns whether a cake has a thing on: in its slot, or among its decorations. */
function isOn(cake: Cake, part: CakeThingSlot, id: CakeThingId): boolean {
  return part === "decorations"
    ? cake.decorations.some((decoration) => decoration.id === id)
    : cake[part]?.id === id;
}

/**
 * Returns the tiles of a part of the made-up cake as it is: each thing in
 * its slot, in the catalog's order, and Nothing first on the ribbons', the
 * one shelf the made-up game offers it on.
 */
function cakeTiles(
  part: CakeThingSlot,
  cake: Cake = PLAIN_CAKE,
): readonly ShelfTile<CakeThingId>[] {
  const things = Object.values(CAKE_THINGS)
    .filter((thing) => thing.slot === part)
    .map(({ id, name }) => ({
      kind: "thing" as const,
      id,
      name,
      worn: isOn(cake, part, id),
      locked: !OWNED.has(id),
      marks: MARKS[id] ?? [],
    }));
  return part === "ribbon"
    ? [{ kind: "nothing", worn: cake.ribbon === undefined }, ...things]
    : things;
}

/**
 * Hosts the shelf as a game does: it keeps a list of each part the shelf
 * asks for, and opens it while it `opens`; it keeps a list of the things
 * tapped, and of those whose pictures were asked for, each made but the
 * cherry's.
 */
@Component({
  selector: "app-test-shelf-host",
  imports: [ShelfComponent],
  template: `
    <app-shelf
      [tabs]="tabs()"
      [part]="part()"
      [tiles]="tiles()"
      [room]="room()"
      [pictureOf]="pictureOf"
      (opened)="open($event)"
      (tapped)="tapped.push($event)"
      (turned)="turned.push($event)"
    >
      <p>What the game shows</p>
    </app-shelf>
  `,
})
class ShelfHostComponent {
  readonly shelf = viewChild.required(ShelfComponent);
  readonly tabs = signal(CAKE_TABS);
  readonly part = signal<CakeThingSlot>("topper");
  readonly cake = signal(PLAIN_CAKE);
  readonly tiles = computed(() => cakeTiles(this.part(), this.cake()));
  readonly room = signal(PHONE);
  readonly opened: CakeThingSlot[] = [];
  readonly tapped: (CakeThingId | null)[] = [];
  readonly turned: number[] = [];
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

/** Renders the shelf with a part of a cake open, in a room, and returns its host and a user to drive it. */
async function renderShelf(
  part: CakeThingSlot,
  room = PHONE,
  cake = PLAIN_CAKE,
): Promise<{ host: ShelfHostComponent; user: UserEvent }> {
  const { fixture } = await render(ShelfHostComponent);
  const host = fixture.componentInstance;
  host.part.set(part);
  host.room.set(room);
  host.cake.set(cake);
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

/** Returns the words the tiles of the page shown show, row by row. */
function tileWords(): string[][] {
  return within(grid())
    .getAllByRole("row")
    .map((row) =>
      within(row)
        .getAllByRole("button")
        .map((tile) => tile.textContent.trim()),
    );
}

/** Returns the tile its words name. */
function tile(name: string | RegExp): HTMLElement {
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

      expect(tileWords()).toEqual([["Rose", "Leaf", "Pearl"], ["Heart"]]);
    });

    it("puts one tile alone in the tab order", async () => {
      await renderShelf("decorations", { columns: 2, rows: 2 });

      expect(
        within(grid())
          .getAllByRole("button")
          .map((each) => each.getAttribute("tabindex")),
      ).toEqual(["0", "-1", "-1", "-1"]);
    });

    it("takes the focus on the first tile as the game asks, where no tile has had it", async () => {
      const { host } = await renderShelf("decorations", {
        columns: 2,
        rows: 2,
      });

      host.shelf().focusTiles();

      expect(tile("Rose")).toHaveFocus();
    });

    it("takes the focus on the tile the grid's stop rests on as the game asks", async () => {
      const { host, user } = await renderShelf("decorations", {
        columns: 2,
        rows: 2,
      });
      tile("Rose").focus();
      await user.keyboard("{ArrowRight}");
      tile("Leaf").blur();

      host.shelf().focusTiles();

      expect(tile("Leaf")).toHaveFocus();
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
      const decorations = Object.values(CAKE_THINGS)
        .filter((thing) => thing.slot === "decorations")
        .map(({ id }) => id);

      expect(decorations.filter((id) => host.pictured.includes(id))).toEqual([
        "rose",
        "leaf",
      ]);
    });
  });

  describe("a tile's states", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("offers Nothing where the game does, named Nothing", async () => {
      await renderShelf("ribbon");

      expect(within(grid()).getAllByRole("button")[0]).toHaveAccessibleName(
        "Nothing",
      );
    });

    it("presses Nothing while the part holds nothing, and no other tile", async () => {
      await renderShelf("ribbon");

      expect(
        within(grid())
          .getAllByRole("button")
          .map((each) => each.getAttribute("aria-pressed")),
      ).toEqual(["true", "false", "false"]);
    });

    it("presses the thing the part holds, and no other tile", async () => {
      await renderShelf("ribbon", PHONE, {
        ...PLAIN_CAKE,
        ribbon: { id: "lace" },
      });

      expect(
        within(grid())
          .getAllByRole("button")
          .map((each) => each.getAttribute("aria-pressed")),
      ).toEqual(["false", "false", "true"]);
    });

    it("emits null as Nothing is clicked", async () => {
      const { host, user } = await renderShelf("ribbon");

      await user.click(tile("Nothing"));

      expect(host.tapped).toEqual([null]);
    });

    it("shows each of a thing's styles as a mark beside its word, read after its name", async () => {
      await renderShelf("ribbon");

      expect(tile("Bow, Fancy, Silly")).toBeInTheDocument();
    });

    it("names a locked tile a gift to come, and dims it", async () => {
      await renderShelf("stand");

      expect(tile(/^Tray, a gift to come$/)).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });

    it("leaves a tile the player has undimmed", async () => {
      await renderShelf("stand");

      expect(tile("Plate")).not.toHaveAttribute("aria-disabled");
    });

    it("emits a locked tile's thing as it is clicked, for the game to refuse", async () => {
      const { host, user } = await renderShelf("stand");

      await user.click(tile(/^Tray/));

      expect(host.tapped).toEqual(["tray"]);
    });

    it("shows A gift to come on a locked tile as it is clicked", async () => {
      const { user } = await renderShelf("stand");

      await user.click(tile(/^Tray/));

      expect(within(tile(/^Tray/)).getByText("A gift to come")).toBeVisible();
    });

    it("shows nothing more on a tile the player has as it is clicked", async () => {
      const { user } = await renderShelf("stand");

      await user.click(tile("Plate"));

      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });

    it("shakes a locked tile afresh at each click", async () => {
      const { user } = await renderShelf("stand");
      await user.click(tile(/^Tray/));
      const first = tile(/^Tray/).getAttribute("data-shake");

      await user.click(tile(/^Tray/));

      expect(tile(/^Tray/)).toHaveAttribute("data-shake");
      expect(tile(/^Tray/).getAttribute("data-shake")).not.toBe(first);
    });

    it("keeps A gift to come up to 2 seconds", async () => {
      await renderShelf("stand");
      vi.useFakeTimers();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(tile(/^Tray/));

      await vi.advanceTimersByTimeAsync(1999);
      TestBed.tick();

      expect(screen.getByText("A gift to come")).toBeInTheDocument();
    });

    it("takes A gift to come away as another part opens", async () => {
      const { user } = await renderShelf("stand");
      await user.click(tile(/^Tray/));

      await user.click(tab("Top"));
      await user.click(tab("Stand"));

      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });

    it("takes A gift to come away as a page turns", async () => {
      const { user } = await renderShelf("stand", { columns: 1, rows: 1 });
      await user.click(screen.getByRole("button", { name: "Next page" }));
      await user.click(tile(/^Tray/));

      await user.click(screen.getByRole("button", { name: "Previous page" }));
      await user.click(screen.getByRole("button", { name: "Next page" }));

      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });

    it("takes A gift to come away after 2 seconds", async () => {
      await renderShelf("stand");
      vi.useFakeTimers();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(tile(/^Tray/));

      await vi.advanceTimersByTimeAsync(2000);
      TestBed.tick();

      expect(screen.queryByText("A gift to come")).not.toBeInTheDocument();
    });

    it("keeps A gift to come 2 seconds from the last of two clicks", async () => {
      await renderShelf("stand");
      vi.useFakeTimers();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(tile(/^Tray/));
      await vi.advanceTimersByTimeAsync(1500);

      await user.click(tile(/^Tray/));
      await vi.advanceTimersByTimeAsync(1500);
      TestBed.tick();

      expect(screen.getByText("A gift to come")).toBeInTheDocument();
    });
  });

  describe("a part the game keeps", () => {
    /** Renders the shelf with a part of the cake open while the game keeps its topper and its ribbon, and returns its host and a user. */
    async function renderKept(
      part: CakeThingSlot,
    ): Promise<{ host: ShelfHostComponent; user: UserEvent }> {
      const rendered = await renderShelf(part);
      rendered.host.tabs.set(KEPT_TABS);
      TestBed.tick();
      return rendered;
    }

    it("reads a tab the game keeps all of as locked", async () => {
      await renderKept("topper");

      expect(tab("Top, locked")).toBeInTheDocument();
    });

    it("reads a part the game keeps as locked, and its tab as it is where it keeps another part not", async () => {
      await renderKept("ribbon");

      expect(tab("Sides")).toBeInTheDocument();
      expect(tab("Ribbons, locked")).toBeInTheDocument();
    });

    it.each([
      ["topper", "Top, locked"],
      ["ribbon", "Ribbons, locked"],
    ] as const)(
      "names the open panel of a %s the game keeps as its tab is read, %s",
      async (part, name) => {
        await renderKept(part);

        expect(screen.getByRole("tabpanel", { name })).toBeInTheDocument();
      },
    );

    it("reads a kept part's tiles as locked", async () => {
      await renderKept("ribbon");

      expect(
        screen.getByRole("grid", { name: "Ribbons, locked" }),
      ).toBeInTheDocument();
    });

    it("dims each tile of a part it keeps, Nothing too", async () => {
      await renderKept("ribbon");

      expect(
        within(grid())
          .getAllByRole("button")
          .map((each) => each.getAttribute("aria-disabled")),
      ).toEqual(["true", "true", "true"]);
    });

    it("leaves Nothing undimmed on a part it doesn't keep", async () => {
      await renderShelf("ribbon");

      expect(tile("Nothing")).not.toHaveAttribute("aria-disabled");
    });

    it("emits a kept part's tile as it is clicked, for the game to refuse", async () => {
      const { host, user } = await renderKept("topper");

      await user.click(tile("Cherry"));

      expect(host.tapped).toEqual(["cherry"]);
    });

    it("shakes a kept part's tile as it is clicked, and shows the part's words", async () => {
      const { user } = await renderKept("topper");

      await user.click(tile("Cherry"));

      expect(tile("Cherry")).toHaveAttribute("data-shake");
      expect(
        within(tile("Cherry")).getByText("Topper stays as is"),
      ).toBeVisible();
    });

    it("shakes Nothing on a kept part as it is clicked, shows the part's words and emits it", async () => {
      const { host, user } = await renderKept("ribbon");

      await user.click(tile("Nothing"));

      expect(tile("Nothing")).toHaveAttribute("data-shake");
      expect(
        within(tile("Nothing")).getByText("Ribbon stays as is"),
      ).toBeVisible();
      expect(host.tapped).toEqual([null]);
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

      expect(tileWords()).toEqual([["Pearl", "Heart"]]);
      expect(dots()[1]).toEqual(["Page 2 of 2", "page"]);
    });

    it("turns back with Previous page", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });
      await user.click(screen.getByRole("button", { name: "Next page" }));

      await user.click(screen.getByRole("button", { name: "Previous page" }));

      expect(tileWords()).toEqual([["Rose", "Leaf"]]);
    });

    it("dims Previous page on the first page, which it doesn't leave", async () => {
      const { user } = await renderShelf("decorations", {
        columns: 2,
        rows: 1,
      });
      const back = screen.getByRole("button", { name: "Previous page" });

      await user.click(back);

      expect(back).toHaveAttribute("aria-disabled", "true");
      expect(
        screen.getByRole("button", { name: "Next page" }),
      ).not.toHaveAttribute("aria-disabled");
      expect(tileWords()).toEqual([["Rose", "Leaf"]]);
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
      expect(
        screen.getByRole("button", { name: "Previous page" }),
      ).not.toHaveAttribute("aria-disabled");
      expect(tileWords()).toEqual([["Pearl", "Heart"]]);
    });

    it("shows a page as its dot is clicked", async () => {
      const { user } = await renderShelf("topper", { columns: 1, rows: 1 });

      await user.click(screen.getByRole("button", { name: "Page 3 of 3" }));

      expect(tileWords()).toEqual([["Flag"]]);
    });

    it("emits the page an arrow or a dot shows, for the game to sound", async () => {
      const { host, user } = await renderShelf("topper", {
        columns: 1,
        rows: 1,
      });

      await user.click(screen.getByRole("button", { name: "Next page" }));
      await user.click(screen.getByRole("button", { name: "Page 3 of 3" }));

      expect(host.turned).toEqual([1, 2]);
    });

    it("emits nothing for an arrow dimmed, which shows no other page", async () => {
      const { host, user } = await renderShelf("topper", {
        columns: 1,
        rows: 1,
      });

      await user.click(screen.getByRole("button", { name: "Previous page" }));

      expect(host.turned).toEqual([]);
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

      expect(tileWords()).toEqual([["Candle", "Cherry"]]);
    });

    it("keeps the first tile shown in view as the room changes", async () => {
      const { host, user } = await renderShelf("topper", {
        columns: 1,
        rows: 1,
      });
      await user.click(screen.getByRole("button", { name: "Page 2 of 3" }));

      host.room.set({ columns: 2, rows: 1 });
      await screen.findByRole("button", { name: "Page 2 of 2" });

      expect(tileWords()).toEqual([["Candle", "Cherry"]]);
    });
  });
});
