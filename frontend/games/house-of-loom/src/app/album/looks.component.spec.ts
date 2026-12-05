import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { paintRoles } from "@fz/style/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { gameBegun } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { ALBUM_MOST } from "../../rules/look/album";
import type { Look } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { lookOf } from "../../testing/looks";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { VIEW_KIT, type ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { LooksComponent } from "./looks.component";

/** The look kept first: a beanie. */
const BEANIE = lookOf({ hat: "beanie" });

/** The look kept next: gold, in a crown, in the parlor. */
const CROWN = lookOf({ dye: "gold", hat: "crown", backdrop: "room:parlor" });

/** The look on the stage: round glasses. */
const SPECS = lookOf({ glasses: "roundSpecs" });

/** A game in the dressing room, the fuzzball in round glasses, with 2 looks kept, oldest first. */
const KEPT: Game = {
  ...gameBegun(NEW_HOUSE),
  look: SPECS,
  album: [BEANIE, CROWN],
};

/** Hosts Looks as the page does, opened and closed through its own signal, with the page's live region and the question asked before a look is deleted. */
@Component({
  imports: [AnnouncerComponent, ConfirmDialogComponent, LooksComponent],
  template: `
    <fz-announcer />
    <app-looks [open]="open()" (closed)="open.set(false)" />
    <fz-confirm-dialog />
  `,
})
class LooksPageComponent {
  readonly open = signal(true);
}

/** Describes Looks rendered, and what a spec does with it. */
interface RenderedLooks {
  readonly game: GameService;
  readonly page: LooksPageComponent;
  readonly settle: () => Promise<void>;
  /** Lets the view's parts arrive, where they were still loading, and the page settle. */
  readonly kitArrives: () => Promise<void>;
}

/** Renders Looks open over a game, the view's parts arrived or still loading, on a page painted in a dark palette. */
async function renderLooks(
  game: Game = KEPT,
  kit: "arrived" | "loading" = "arrived",
): Promise<RenderedLooks> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  let arrive: (arrived: ViewKit) => void = () => undefined;
  const held = new Promise<ViewKit>((resolve) => {
    arrive = resolve;
  });
  const { fixture } = await render(LooksPageComponent, {
    providers:
      kit === "loading"
        ? [{ provide: LOAD_VIEW_KIT, useValue: () => held }]
        : [],
  });
  const service = TestBed.inject(GameService);
  service.takeUp(game);
  const arrived = TestBed.inject(ViewKitService).arrived;
  if (kit === "arrived") await arrived;
  await fixture.whenStable();
  return {
    game: service,
    page: fixture.componentInstance,
    settle: () => fixture.whenStable(),
    kitArrives: async () => {
      arrive(VIEW_KIT);
      await arrived;
      await fixture.whenStable();
    },
  };
}

/** Returns Looks where it is open. */
function looks(): HTMLElement {
  return screen.getByRole("dialog", { name: "Looks" });
}

/** Returns the picture of each look kept, as Looks shows them, newest first. */
function pictures(): HTMLImageElement[] {
  return within(looks())
    .queryAllByRole("img")
    .filter((image) => image instanceof HTMLImageElement);
}

/** Returns the picture a look kept shows in the album, as the view draws it in the palette in use, or null while the house's drawings it needs load. */
function pictureOf(look: Look): string | null {
  const kit = TestBed.inject(ViewKitService).kit();
  if (kit === null) throw new Error("The view's parts never arrived.");
  const palette = TestBed.inject(StagePaletteService).paletteOf(kit)();
  const art = TestBed.inject(HouseArtService).art() ?? undefined;
  return kit.lookImageOf(look, NEW_HOUSE, palette, kit.FEEL, art);
}

describe("LooksComponent", () => {
  it("says how many looks are kept of the most the album keeps", async () => {
    await renderLooks();

    expect(looks()).toHaveAccessibleDescription(
      `2 of ${String(ALBUM_MOST)} kept`,
    );
  });

  it("shows each look kept, newest first, named by its words", async () => {
    await renderLooks();

    expect(pictures().map((image) => image.alt)).toEqual([
      lookWords(CROWN),
      lookWords(BEANIE),
    ]);
  });

  it("shows a look kept as the view draws the fuzzball at rest, dressed", async () => {
    await renderLooks();

    expect(pictures()[1]?.getAttribute("src")).toBe(pictureOf(BEANIE));
  });

  it("shows a look kept in a room once the house's drawings, which it asks for, arrive", async () => {
    const { settle } = await renderLooks();

    await vi.waitFor(() => {
      expect(TestBed.inject(HouseArtService).art()).not.toBeNull();
    }, CHUNK_WAIT);
    await settle();

    expect(pictures()[0]?.getAttribute("src")).toBe(pictureOf(CROWN));
  });

  it("lets go of a look's picture as it is deleted, so it is drawn anew should it be kept again", async () => {
    const { game, settle } = await renderLooks({ ...KEPT, album: [BEANIE] });
    game.play({ kind: "keep" });
    await settle();
    game.play({ kind: "deleteKept", at: 1 });
    await settle();
    const drawn = vi.spyOn(VIEW_KIT, "lookImageOf");
    onTestFinished(() => {
      drawn.mockRestore();
    });

    game.play({ kind: "keep" });
    await settle();

    expect(drawn.mock.calls.map(([look]) => look)).toEqual([SPECS]);
  });

  it("draws nothing while Looks is shut", async () => {
    const { page, settle } = await renderLooks();

    page.open.set(false);
    await settle();

    expect(screen.queryAllByRole("img", { hidden: true })).toEqual([]);
  });

  it("keeps the look shown at Keep this look", async () => {
    const { game } = await renderLooks();

    await userEvent.click(
      within(looks()).getByRole("button", { name: "Keep this look" }),
    );

    expect(game.game().album).toEqual([BEANIE, CROWN, SPECS]);
  });

  it("says no look is kept where the album is full", async () => {
    await renderLooks({
      ...KEPT,
      album: Array.from({ length: ALBUM_MOST }, () => BEANIE),
    });

    await userEvent.click(
      within(looks()).getByRole("button", { name: "Keep this look" }),
    );

    expect(TestBed.inject(AnnouncerService).message()).toBe(
      "No room for another look. Delete a look first.",
    );
  });

  it("puts a look kept on again, its moment sounding the button, and closes Looks", async () => {
    const { game, settle } = await renderLooks();

    await userEvent.click(
      within(looks()).getByRole("button", { name: lookWords(BEANIE) }),
    );
    await settle();

    expect({
      look: game.game().look,
      sounds: game.moment()?.cues.map((cue) => cue.sound),
      open: screen.queryByRole("dialog", { name: "Looks" }),
    }).toEqual({
      look: BEANIE,
      sounds: ["button"],
      open: null,
    });
  });

  it("deletes a look once the player says to", async () => {
    const { game, settle } = await renderLooks();
    const [newest] = within(looks()).getAllByRole("button", {
      name: "Delete this look",
    });
    if (newest === undefined) throw new Error("Looks shows no Delete.");

    await userEvent.click(newest);
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await settle();

    expect(game.game().album).toEqual([BEANIE]);
  });

  describe("while the view's parts load", () => {
    it("counts every look kept", async () => {
      await renderLooks(KEPT, "loading");

      expect(looks()).toHaveAccessibleDescription(
        `2 of ${String(ALBUM_MOST)} kept`,
      );
    });

    it("shows every look kept, named by its words", async () => {
      await renderLooks(KEPT, "loading");

      expect(pictures().map((image) => image.alt)).toEqual([
        lookWords(CROWN),
        lookWords(BEANIE),
      ]);
    });

    it("draws each look kept once they arrive", async () => {
      const { kitArrives } = await renderLooks(KEPT, "loading");

      await kitArrives();

      expect(pictures()[1]?.getAttribute("src")).toBe(pictureOf(BEANIE));
    });

    it("keeps the look shown at Keep this look, and says so", async () => {
      const { game, settle } = await renderLooks(KEPT, "loading");

      await userEvent.click(
        within(looks()).getByRole("button", { name: "Keep this look" }),
      );
      await settle();

      expect({
        album: game.game().album,
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({
        album: [BEANIE, CROWN, SPECS],
        said: `Look kept. 3 of ${String(ALBUM_MOST)}.`,
      });
    });
  });
});
