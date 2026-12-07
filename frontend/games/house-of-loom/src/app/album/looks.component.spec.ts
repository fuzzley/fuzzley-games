import { Component, input, linkedSignal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { paintRoles } from "@fz/style/testing";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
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

/** The look kept second: a scarf. */
const SCARF = lookOf({ neck: "scarf" });

/** The look kept third: gold, in a crown, in the parlor. */
const CROWN = lookOf({ dye: "gold", hat: "crown", backdrop: "room:parlor" });

/** The look on the stage: round glasses. */
const SPECS = lookOf({ glasses: "roundSpecs" });

/** A game in the dressing room, the fuzzball in round glasses, with 2 looks kept, oldest first. */
const KEPT: Game = {
  ...gameBegun(NEW_HOUSE),
  look: SPECS,
  album: [BEANIE, CROWN],
};

/** Hosts Looks as the page does, opened and closed through its own signal, with the page's live region ahead of Looks and the question asked before a look is deleted. */
@Component({
  imports: [AnnouncerComponent, ConfirmDialogComponent, LooksComponent],
  template: `
    <fz-announcer />
    <app-looks [open]="open()" (closed)="close()" />
    <fz-confirm-dialog />
  `,
})
class LooksPageComponent {
  readonly startsOpen = input(true);
  readonly open = linkedSignal(() => this.startsOpen());
  closes = 0;

  protected close(): void {
    this.closes += 1;
    this.open.set(false);
  }
}

/** Describes Looks rendered, and what a spec does with it. */
interface RenderedLooks {
  readonly game: GameService;
  readonly page: LooksPageComponent;
  readonly user: UserEvent;
  readonly settle: () => Promise<void>;
  /** Lets the view's parts arrive, where they were still loading, and the page settle. */
  readonly kitArrives: () => Promise<void>;
}

/** Renders Looks over a game, open unless told otherwise, the view's parts arrived or still loading, on a page painted in a dark palette. */
async function renderLooks(
  game: Game = KEPT,
  kit: "arrived" | "loading" = "arrived",
  startsOpen = true,
): Promise<RenderedLooks> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  let arrive: (arrived: ViewKit) => void = () => undefined;
  const held = new Promise<ViewKit>((resolve) => {
    arrive = resolve;
  });
  const { fixture } = await render(LooksPageComponent, {
    inputs: { startsOpen },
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
    user: userEvent.setup(),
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

/** Returns the Delete of the look shown at a place, newest first. */
function deleteButton(shownAt: number): HTMLElement {
  const deletes = within(looks()).getAllByRole("button", {
    name: "Delete this look",
  });
  const button = deletes[shownAt];
  if (!button) throw new Error(`No look is shown at ${String(shownAt)}`);
  return button;
}

/** Waits for Looks to say something in its live region, and returns it. */
async function saidInLooks(words: string): Promise<HTMLElement> {
  return within(looks()).findByText(words, { selector: "fz-announcer" });
}

/** Returns what Looks shows of a keep refused, under its heading, or null for nothing. */
function noticeShown(): string | null {
  return (
    within(looks())
      .queryByText(/^No room/, { selector: "p" })
      ?.textContent.trim() ?? null
  );
}

/** Presses a look's Delete, at its place newest first, and answers the question with a button of its. */
async function deleteShownAt(
  user: UserEvent,
  shownAt: number,
  answer: "Delete" | "Cancel",
): Promise<void> {
  await user.click(deleteButton(shownAt));
  const question = await screen.findByRole("alertdialog", {
    name: "Delete this look?",
  });
  await user.click(within(question).getByRole("button", { name: answer }));
}

/**
 * Starts noting, in the order the page makes them, Looks' dialog closing
 * and each change to what the page's own live region says, and returns the
 * list it notes them in.
 */
function noteChanges(): string[] {
  const noted: string[] = [];
  const observer = new MutationObserver((records) => {
    for (const { target, type } of records) {
      if (target instanceof HTMLDialogElement) {
        if (!target.open) noted.push("album closed");
        continue;
      }
      const region = (
        target instanceof Element ? target : target.parentElement
      )?.closest("fz-announcer");
      if (type !== "attributes" && region && !region.closest("dialog")) {
        noted.push(`page says ${region.textContent}`);
      }
    }
  });
  observer.observe(document.body, {
    subtree: true,
    attributeFilter: ["open"],
    childList: true,
    characterData: true,
  });
  onTestFinished(() => {
    observer.disconnect();
  });
  return noted;
}

describe("LooksComponent", () => {
  it("stays shut until asked to open", async () => {
    await renderLooks(KEPT, "arrived", false);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says how many looks are kept of the most the album keeps", async () => {
    await renderLooks();

    expect(looks()).toHaveAccessibleDescription(
      `2 of ${String(ALBUM_MOST)} kept`,
    );
  });

  it("shows Keep this look first, then each look kept, newest first, named by its words", async () => {
    await renderLooks();

    const [first] = within(looks()).getAllByRole("listitem");
    expect({
      first: first?.textContent.trim(),
      alts: pictures().map((image) => image.alt),
    }).toEqual({
      first: "Keep this look",
      alts: [lookWords(CROWN), lookWords(BEANIE)],
    });
  });

  it("names each look's button by what it shows, and says what it does", async () => {
    await renderLooks();

    expect(
      within(looks()).getByRole("button", { name: lookWords(BEANIE) }),
    ).toHaveAccessibleDescription("Put this look on");
  });

  it("describes each look's Delete by what the look shows", async () => {
    await renderLooks();

    expect(deleteButton(1)).toHaveAccessibleDescription(lookWords(BEANIE));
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

  describe("Keep this look", () => {
    it("keeps the look shown, shows it first, and says the new count", async () => {
      const { game, user } = await renderLooks();

      await user.click(
        within(looks()).getByRole("button", { name: "Keep this look" }),
      );

      expect({
        album: game.game().album,
        shown: pictures().map((image) => image.alt),
        said: (await saidInLooks(`Look kept. 3 of ${String(ALBUM_MOST)}.`))
          .textContent,
      }).toEqual({
        album: [BEANIE, CROWN, SPECS],
        shown: [lookWords(SPECS), lookWords(CROWN), lookWords(BEANIE)],
        said: `Look kept. 3 of ${String(ALBUM_MOST)}.`,
      });
    });

    it("shows and says there is no room where the album is full, leaving the album as it was", async () => {
      const full = Array.from({ length: ALBUM_MOST }, () => BEANIE);
      const { game, user } = await renderLooks({ ...KEPT, album: full });

      await user.click(
        within(looks()).getByRole("button", { name: "Keep this look" }),
      );

      const words = "No room for another look. Delete a look first.";
      expect({
        album: game.game().album,
        said: (await saidInLooks(words)).textContent,
        shown: noticeShown(),
      }).toEqual({ album: full, said: words, shown: words });
    });

    it("shows no refusal once a look is deleted", async () => {
      const { user } = await renderLooks({
        ...KEPT,
        album: Array.from({ length: ALBUM_MOST }, () => BEANIE),
      });
      await user.click(
        within(looks()).getByRole("button", { name: "Keep this look" }),
      );
      await saidInLooks("No room for another look. Delete a look first.");

      await deleteShownAt(user, 0, "Delete");

      await vi.waitFor(() => {
        expect(looks()).toHaveAccessibleDescription(
          `${String(ALBUM_MOST - 1)} of ${String(ALBUM_MOST)} kept`,
        );
      });
      expect(noticeShown()).toBeNull();
    });

    it("shows no refusal once Looks closes and reopens", async () => {
      const { page, user, settle } = await renderLooks({
        ...KEPT,
        album: Array.from({ length: ALBUM_MOST }, () => BEANIE),
      });
      await user.click(
        within(looks()).getByRole("button", { name: "Keep this look" }),
      );
      await saidInLooks("No room for another look. Delete a look first.");

      page.open.set(false);
      await settle();
      page.open.set(true);
      await settle();

      expect(noticeShown()).toBeNull();
    });

    it("does nothing and says nothing where the game ignores a keep", async () => {
      const { game, user } = await renderLooks({
        ...KEPT,
        place: { kind: "room", room: "parlor", part: "rug" },
      });

      await user.click(
        within(looks()).getByRole("button", { name: "Keep this look" }),
      );

      expect({
        album: game.game().album,
        notice: noticeShown(),
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ album: KEPT.album, notice: null, said: "" });
    });
  });

  describe("a look's picture", () => {
    it("puts a look kept on again, its moment sounding the button, and closes Looks", async () => {
      const { game, user, settle } = await renderLooks();

      await user.click(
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

    it("stays open and says nothing where the game ignores wearing a kept look", async () => {
      const { game, page, user, settle } = await renderLooks({
        ...KEPT,
        visit: { visit: "request:first-customer", arrived: SPECS },
      });

      await user.click(
        within(looks()).getByRole("button", { name: lookWords(BEANIE) }),
      );
      await settle();

      expect({
        look: game.game().look,
        closes: page.closes,
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ look: SPECS, closes: 0, said: "" });
    });

    it("says the look is on from the page, only once Looks has closed", async () => {
      const { user } = await renderLooks();
      const changes = noteChanges();

      await user.click(
        within(looks()).getByRole("button", { name: lookWords(BEANIE) }),
      );
      await screen.findAllByText("Look on.", { selector: "fz-announcer" });

      expect(changes).toEqual(["album closed", "page says Look on."]);
    });
  });

  describe("a look's Delete", () => {
    it("asks first, saying what is lost", async () => {
      const { user } = await renderLooks();

      await user.click(deleteButton(0));

      expect(
        await screen.findByRole("alertdialog", { name: "Delete this look?" }),
      ).toHaveAccessibleDescription("You can't get it back.");
    });

    it("deletes a look once the player says to, and says the new count", async () => {
      const { game, user } = await renderLooks();

      await deleteShownAt(user, 0, "Delete");

      expect({
        album: game.game().album,
        said: (
          await saidInLooks(`Look deleted. 1 of ${String(ALBUM_MOST)} kept.`)
        ).textContent,
      }).toEqual({
        album: [BEANIE],
        said: `Look deleted. 1 of ${String(ALBUM_MOST)} kept.`,
      });
    });

    it("says nothing where the game keeps the look", async () => {
      const { game, user } = await renderLooks({
        ...KEPT,
        place: { kind: "room", room: "parlor", part: "rug" },
      });

      await deleteShownAt(user, 0, "Delete");

      await vi.waitFor(() => {
        expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      });
      expect({
        album: game.game().album,
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ album: KEPT.album, said: "" });
    });

    it("keeps the look on a Cancel, and says nothing", async () => {
      const { game, user } = await renderLooks();

      await deleteShownAt(user, 0, "Cancel");

      expect({
        album: game.game().album,
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ album: KEPT.album, said: "" });
    });

    it.each([
      ["the newest", 0, [BEANIE, SCARF, CROWN], lookWords(SCARF)],
      ["one between", 1, [BEANIE, SCARF, CROWN], lookWords(BEANIE)],
      ["the oldest", 2, [BEANIE, SCARF, CROWN], lookWords(SCARF)],
      ["the only one", 0, [BEANIE], "Keep this look"],
    ])(
      "puts the focus on the look shown in its place once %s is deleted, or the one before, or Keep this look",
      async (_, shownAt, album, focused) => {
        const { user } = await renderLooks({ ...KEPT, album });

        await deleteShownAt(user, shownAt, "Delete");

        await vi.waitFor(() => {
          expect(
            within(looks()).getByRole("button", { name: focused }),
          ).toHaveFocus();
        });
      },
    );
  });

  it.each([
    [
      "Close",
      (user: UserEvent) =>
        user.click(within(looks()).getByRole("button", { name: "Close" })),
    ],
    ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
  ])("asks to close on %s", async (_, close) => {
    const { page, user } = await renderLooks();

    await close(user);

    expect({
      closes: page.closes,
      open: screen.queryByRole("dialog"),
    }).toEqual({ closes: 1, open: null });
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
      const { game, user, settle } = await renderLooks(KEPT, "loading");

      await user.click(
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
