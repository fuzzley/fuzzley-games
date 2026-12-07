import { TestBed } from "@angular/core/testing";
import { resize, watchResizes } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { Game } from "../../rules/game/game";
import { lookOf } from "../../testing/looks";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { GameService } from "../play/game.service";
import { ViewKitService } from "../play/view_kit.service";
import { ShelvesComponent } from "./shelves.component";

/** Renders the shelves laid out at a size, the view's parts arrived so the swatches show, with any game given, and returns the game and a user to drive the keys. */
async function renderShelves(
  size: readonly [width: number, height: number],
  game: Partial<Game> = {},
): Promise<{ game: GameService; user: UserEvent }> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(ShelvesComponent);
  const host = fixture.nativeElement as HTMLElement;
  resize(host, ...size);
  const service = TestBed.inject(GameService);
  service.takeUp({ ...service.game(), ...game });
  await TestBed.inject(ViewKitService).arrived;
  await fixture.whenStable();
  return { game: service, user: userEvent.setup() };
}

/** Returns the tile its words name. */
function tile(name: string | RegExp): HTMLElement {
  return within(screen.getByRole("grid")).getByRole("button", { name });
}

describe("The shelves and their swatches, by the keys", () => {
  watchResizes();

  it("take Tab from the tabs to the parts, the swatches, the tiles and the arrows, a stop each", async () => {
    // Pattern sits under Fur (4 parts), wears spots with Gold swatches, and
    // spills its 6 tiles onto 2 pages in a 4-by-1 room so the arrows show.
    const { user } = await renderShelves([366, 160], {
      look: lookOf({ pattern: "spots", second: "gold" }),
      place: { kind: "dressingRoom", part: "pattern" },
    });
    const stops: (Element | null)[] = [];

    for (let stop = 0; stop < 6; stop++) {
      await user.tab();
      stops.push(document.activeElement);
    }

    expect(stops).toEqual([
      screen.getByRole("tab", { name: "Fur" }),
      screen.getByRole("tab", { name: "Pattern" }),
      screen.getByRole("radio", { name: "Gold" }),
      tile("Plain"),
      screen.getByRole("button", { name: "Previous page" }),
      screen.getByRole("button", { name: "Next page" }),
    ]);
  });

  // Four to a row on hats: Nothing, Beanie, Earmuffs, Nightcap;
  // then Party hat, Propeller cap, Crown, Top hat.
  it.each([
    {
      does: "to its row's start on Home",
      key: "{Home}",
      from: "Earmuffs",
      to: "Nothing",
    },
    {
      does: "to its row's end on End",
      key: "{End}",
      from: "Nothing",
      to: /^Nightcap/,
    },
    {
      does: "back on the left arrow",
      key: "{ArrowLeft}",
      from: "Beanie",
      to: "Nothing",
    },
    {
      does: "forward on the right arrow",
      key: "{ArrowRight}",
      from: "Nothing",
      to: "Beanie",
    },
    {
      does: "up a row on the up arrow",
      key: "{ArrowUp}",
      from: "Party hat",
      to: "Nothing",
    },
    {
      does: "down a row on the down arrow",
      key: "{ArrowDown}",
      from: "Nothing",
      to: "Party hat",
    },
  ])("move the focus from a tile $does", async ({ key, from, to }) => {
    const { user } = await renderShelves([366, 240]);
    tile(from).focus();

    await user.keyboard(key);

    expect(tile(to)).toHaveFocus();
  });

  it.each([
    { name: "Enter", key: "{Enter}" },
    { name: "Space", key: " " },
  ])("wear the tile in focus on $name", async ({ key }) => {
    const { game, user } = await renderShelves([366, 240]);
    tile("Crown").focus();

    await user.keyboard(key);

    expect(game.game().look.hat).toEqual({ id: "crown" });
  });

  // The swatches' own spec holds their keys; this holds that the shelves
  // they sit in leave those keys to them.
  it.each([
    { name: "Enter", key: "{Enter}" },
    { name: "Space", key: " " },
  ])(
    "leave $name to the swatches, which dye with the one in focus",
    async ({ key }) => {
      const { game, user } = await renderShelves([366, 240], {
        look: lookOf({ hat: { id: "crown", dye: "blue" } }),
        place: { kind: "dressingRoom", part: "hat" },
      });
      screen.getByRole("radio", { name: "Blue" }).focus();
      await user.keyboard("{ArrowRight}");

      await user.keyboard(key);

      expect(game.game().look.hat).toEqual({ id: "crown", dye: "coral" });
    },
  );
});
