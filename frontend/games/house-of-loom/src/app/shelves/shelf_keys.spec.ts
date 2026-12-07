import { Component, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { DyeId } from "../../rules/catalog/dyes";
import type { CakeThingId, CakeThingSlot } from "../../testing/made_up/cake";
import type { PageRoom } from "../../view/tiles/pages";
import { type Swatch, SwatchesComponent } from "../swatches/swatches.component";
import {
  ShelfComponent,
  type ShelfTab,
  type ShelfTile,
} from "./shelf.component";

/**
 * The made-up cake's shelf without its stand, which the shelf's own spec
 * has and the keys need no more of: its topper, and its ribbon and
 * decorations under Sides.
 */
const TABS_WITHOUT_STAND: readonly ShelfTab<CakeThingSlot>[] = [
  { name: "Top", icon: "hat", parts: [{ id: "topper", name: "Toppers" }] },
  {
    name: "Sides",
    icon: "clinger",
    parts: [
      { id: "ribbon", name: "Ribbons" },
      { id: "decorations", name: "Decorations" },
    ],
  },
];

/** The ribbons' shelf of the made-up cake wearing its lace: Nothing, then each ribbon. */
const RIBBONS: readonly ShelfTile<CakeThingId>[] = [
  { kind: "nothing", worn: false },
  {
    kind: "thing",
    id: "bow",
    name: "Bow",
    worn: false,
    locked: false,
    marks: [],
  },
  {
    kind: "thing",
    id: "lace",
    name: "Lace",
    worn: true,
    locked: false,
    marks: [],
  },
];

/** Three of the game's dyes, enough for the swatches' keys to move between. */
const THREE_SWATCHES: readonly Swatch[] = [
  { id: "blue", name: "Blue", color: "#4a78b8" },
  { id: "coral", name: "Coral", color: "#d65d52" },
  { id: "teal", name: "Teal", color: "#3d998d" },
];

/**
 * Hosts the shelf as a game does, open on the ribbons with the swatches
 * over the tiles, in a room it is given; it keeps a list of the things
 * tapped and the dyes chosen.
 */
@Component({
  selector: "app-test-keys-host",
  imports: [ShelfComponent, SwatchesComponent],
  template: `
    <app-shelf
      part="ribbon"
      [tabs]="tabs"
      [tiles]="ribbons"
      [room]="room()"
      [pictureOf]="pictureOf"
      (tapped)="tapped.push($event)"
    >
      <app-swatches
        value="blue"
        label="Lace color"
        [swatches]="swatches"
        (chosen)="chosen.push($event)"
      />
    </app-shelf>
  `,
})
class KeysHostComponent {
  readonly tabs = TABS_WITHOUT_STAND;
  readonly ribbons = RIBBONS;
  readonly swatches = THREE_SWATCHES;
  readonly room = signal<PageRoom>({ columns: 2, rows: 2 });
  readonly tapped: (CakeThingId | null)[] = [];
  readonly chosen: DyeId[] = [];

  readonly pictureOf = (): undefined => undefined;
}

/** Renders the shelf with its swatches, in a room, and returns its host and a user to drive it. */
async function renderShelf(
  room: PageRoom,
): Promise<{ host: KeysHostComponent; user: UserEvent }> {
  const { fixture } = await render(KeysHostComponent);
  const host = fixture.componentInstance;
  host.room.set(room);
  await fixture.whenStable();
  return { host, user: userEvent.setup() };
}

/** Returns the tile its words name. */
function tile(name: string): HTMLElement {
  return within(screen.getByRole("grid")).getByRole("button", { name });
}

describe("The shelf and its swatches, by the keys", () => {
  it("take Tab from the tabs to the parts, the swatches, the tiles and the arrows, a stop each", async () => {
    const { user } = await renderShelf({ columns: 1, rows: 2 });
    const stops: (Element | null)[] = [];

    for (let stop = 0; stop < 6; stop++) {
      await user.tab();
      stops.push(document.activeElement);
    }

    expect(stops).toEqual([
      screen.getByRole("tab", { name: "Sides" }),
      screen.getByRole("tab", { name: "Ribbons" }),
      screen.getByRole("radio", { name: "Blue" }),
      tile("Nothing"),
      screen.getByRole("button", { name: "Previous page" }),
      screen.getByRole("button", { name: "Next page" }),
    ]);
  });

  // Two to a row: Nothing and Bow, then Lace.
  it.each([
    {
      does: "to its row's start on Home",
      key: "{Home}",
      from: "Bow",
      to: "Nothing",
    },
    {
      does: "to its row's end on End",
      key: "{End}",
      from: "Nothing",
      to: "Bow",
    },
    {
      does: "back on the left arrow",
      key: "{ArrowLeft}",
      from: "Bow",
      to: "Nothing",
    },
    {
      does: "forward on the right arrow",
      key: "{ArrowRight}",
      from: "Nothing",
      to: "Bow",
    },
    {
      does: "up a row on the up arrow",
      key: "{ArrowUp}",
      from: "Lace",
      to: "Nothing",
    },
    {
      does: "down a row on the down arrow",
      key: "{ArrowDown}",
      from: "Nothing",
      to: "Lace",
    },
  ])("move the focus from a tile $does", async ({ key, from, to }) => {
    const { user } = await renderShelf({ columns: 2, rows: 2 });
    tile(from).focus();

    await user.keyboard(key);

    expect(tile(to)).toHaveFocus();
  });

  it.each([
    { name: "Enter", key: "{Enter}" },
    { name: "Space", key: " " },
  ])("wear the tile in focus on $name", async ({ key }) => {
    const { host, user } = await renderShelf({ columns: 3, rows: 1 });
    tile("Bow").focus();

    await user.keyboard(key);

    expect(host.tapped).toEqual(["bow"]);
  });

  // The swatches' own spec holds their keys; this holds that the shelf
  // they sit in leaves those keys to them.
  it.each([
    { name: "Enter", key: "{Enter}" },
    { name: "Space", key: " " },
  ])(
    "leave $name to the swatches, which dye with the one in focus",
    async ({ key }) => {
      const { host, user } = await renderShelf({ columns: 3, rows: 1 });
      screen.getByRole("radio", { name: "Blue" }).focus();
      await user.keyboard("{ArrowRight}");

      await user.keyboard(key);

      expect(host.chosen).toEqual(["coral"]);
    },
  );
});
