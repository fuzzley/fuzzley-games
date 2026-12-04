import { Component, input, linkedSignal, output } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { deleteLook, keepLook } from "../../rules/look/kept_looks";
import { AlbumComponent, type AlbumLook } from "./album.component";

/** Returns a look of the made-up cake kept, its picture named for what it shows. */
function cakeLook(words: string): AlbumLook {
  return { picture: `data:image/png;base64,${btoa(words)}`, words };
}

/** The made-up cake's looks kept first, second and third. */
const PLAIN = cakeLook("A vanilla cake on a plate.");
const CANDLE = cakeLook("A vanilla cake with a candle.");
const BOW = cakeLook("A lemon cake with a bow.");

/** The look on the made-up cake now, which Keep this look keeps. */
const SHOWN = cakeLook("A lemon cake on a tray, with a cherry.");

/**
 * Hosts the album as a game does, its looks called "Cakes" and the host's
 * own, changed by `rules/look/kept_looks.ts` as the album asks: a look is
 * kept as the rules allow, and deleted unless the host is told to keep
 * them all; the album closes as a look is put on and as it asks; the page
 * has a live region of its own, ahead of the album, so it is checked first
 * and shows whether it spoke before the album closed; and each ask is
 * handed on, for a spec to see.
 */
@Component({
  imports: [AlbumComponent, AnnouncerComponent, ConfirmDialogComponent],
  template: `
    <fz-announcer />
    <app-album
      [open]="open()"
      heading="Cakes"
      [looks]="looks()"
      [most]="most()"
      (keep)="keepShown()"
      (wear)="wearAt($event)"
      (delete)="deleteAt($event)"
      (closed)="close()"
    />
    <fz-confirm-dialog />
  `,
})
class CakeShopComponent {
  /** The looks kept as the album opens, oldest first. */
  readonly kept = input.required<readonly AlbumLook[]>();
  readonly most = input.required<number>();
  readonly startsOpen = input(true);
  readonly deletes = input(true);

  readonly keep = output();
  readonly wear = output<number>();
  readonly delete = output<number>();
  readonly closed = output();

  protected readonly looks = linkedSignal(() => this.kept());
  protected readonly open = linkedSignal(() => this.startsOpen());

  protected keepShown(): void {
    this.keep.emit();
    const album = keepLook(this.looks(), SHOWN, this.most());
    if (album) this.looks.set(album);
  }

  protected wearAt(at: number): void {
    this.wear.emit(at);
    this.open.set(false);
  }

  protected deleteAt(at: number): void {
    this.delete.emit(at);
    const album = deleteLook(this.looks(), at);
    if (album && this.deletes()) this.looks.set(album);
  }

  protected close(): void {
    this.closed.emit();
    this.open.set(false);
  }
}

/** What a spec hosts the album with, but what it leaves to the defaults. */
interface AlbumInputs {
  readonly kept?: readonly AlbumLook[];
  readonly most?: number;
  readonly startsOpen?: boolean;
  readonly deletes?: boolean;
}

/** What a spec gets back from hosting the album: a person to drive it, and what it asked. */
interface HostedAlbum {
  readonly user: UserEvent;
  readonly keep: ReturnType<typeof vi.fn>;
  readonly wear: ReturnType<typeof vi.fn>;
  readonly delete: ReturnType<typeof vi.fn>;
  readonly closed: ReturnType<typeof vi.fn>;
}

/**
 * Hosts the album with the inputs given: open, keeping 4 looks at most,
 * holding {@link PLAIN}, {@link CANDLE} and {@link BOW}, kept in that order,
 * and deleting a look it is asked to, unless they say.
 */
async function renderAlbum({
  kept = [PLAIN, CANDLE, BOW],
  most = 4,
  startsOpen = true,
  deletes = true,
}: AlbumInputs = {}): Promise<HostedAlbum> {
  const asked = {
    keep: vi.fn(),
    wear: vi.fn(),
    delete: vi.fn(),
    closed: vi.fn(),
  };
  await render(CakeShopComponent, {
    inputs: { kept, most, startsOpen, deletes },
    on: asked,
  });
  return { user: userEvent.setup(), ...asked };
}

/** Returns the album's dialog. */
function album(): HTMLElement {
  return screen.getByRole("dialog", { name: "Cakes" });
}

/** Returns what the album shows of each look, newest first. */
function looksShown(): (string | null)[] {
  return within(album())
    .getAllByRole("img")
    .map((picture) => picture.getAttribute("alt"));
}

/** Returns how many looks the album says it keeps, over its heading. */
function countShown(): string {
  return within(album()).getByText(/^\d+ of \d+ kept$/).textContent;
}

/** Returns a look's picture, the button that puts it on, by what it shows. */
function lookButton(look: AlbumLook): HTMLElement {
  return within(album()).getByRole("button", { name: look.words });
}

/** Returns the Delete of the look shown at a place, newest first. */
function deleteButton(shownAt: number): HTMLElement {
  const deletes = within(album()).getAllByRole("button", {
    name: "Delete this look",
  });
  const button = deletes[shownAt];
  if (!button) throw new Error(`No look is shown at ${String(shownAt)}`);
  return button;
}

/** Waits for the album to say something, and returns it. */
async function saidInAlbum(words: string): Promise<HTMLElement> {
  return within(album()).findByText(words, { selector: "fz-announcer" });
}

/**
 * Starts noting, in the order the page makes them, the album's dialog
 * closing and each change to what the page's own live region says, and
 * returns the list it notes them in.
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

/** Presses Keep this look. */
async function pressKeep(user: UserEvent): Promise<void> {
  await user.click(
    within(album()).getByRole("button", { name: "Keep this look" }),
  );
}

/** Returns what the album shows of a keep refused, under its heading, or null for nothing. */
function noticeShown(): string | null {
  return (
    within(album())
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

describe("AlbumComponent", () => {
  it("stays shut until asked to open", async () => {
    await renderAlbum({ startsOpen: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is named by the game's heading, and says how many looks it keeps of the most it may", async () => {
    await renderAlbum();

    expect(album()).toHaveAccessibleDescription("3 of 4 kept");
  });

  it("shows Keep this look first, then each look's picture, newest first", async () => {
    await renderAlbum();

    const [first] = within(album()).getAllByRole("listitem");
    expect({
      first: first?.textContent.trim(),
      pictures: within(album())
        .getAllByRole("img")
        .map((picture) => [
          picture.getAttribute("alt"),
          picture.getAttribute("src"),
        ]),
    }).toEqual({
      first: "Keep this look",
      pictures: [BOW, CANDLE, PLAIN].map((look) => [look.words, look.picture]),
    });
  });

  it("names each look's button by what it shows, and says what it does", async () => {
    await renderAlbum();

    expect(lookButton(CANDLE)).toHaveAccessibleDescription("Put this look on");
  });

  it("describes each look's Delete by what the look shows", async () => {
    await renderAlbum();

    expect(deleteButton(1)).toHaveAccessibleDescription(CANDLE.words);
  });

  describe("Keep this look", () => {
    it("asks the game to keep the look shown, which shows first once kept", async () => {
      const { user, keep } = await renderAlbum();

      await pressKeep(user);

      expect({
        asked: keep.mock.calls.length,
        shown: looksShown(),
        count: countShown(),
      }).toEqual({
        asked: 1,
        shown: [SHOWN, BOW, CANDLE, PLAIN].map((look) => look.words),
        count: "4 of 4 kept",
      });
    });

    it("says the look is kept, and how many the album keeps now", async () => {
      const { user } = await renderAlbum();

      await pressKeep(user);

      expect(await saidInAlbum("Look kept. 4 of 4.")).toBeInTheDocument();
    });

    it("asks with the album full too, for the game to refuse", async () => {
      const { user, keep } = await renderAlbum({ most: 3 });

      await pressKeep(user);

      expect({ asked: keep.mock.calls.length, shown: looksShown() }).toEqual({
        asked: 1,
        shown: [BOW, CANDLE, PLAIN].map((look) => look.words),
      });
    });

    it("shows and says there is no room where the game refuses", async () => {
      const { user } = await renderAlbum({ most: 3 });

      await pressKeep(user);

      const words = "No room for another look. Delete a look first.";
      expect({
        said: (await saidInAlbum(words)).textContent,
        shown: noticeShown(),
      }).toEqual({ said: words, shown: words });
    });

    it("shows no refusal once a look is deleted", async () => {
      const { user } = await renderAlbum({ most: 3 });
      await pressKeep(user);
      await saidInAlbum("No room for another look. Delete a look first.");

      await deleteShownAt(user, 0, "Delete");

      await vi.waitFor(() => {
        expect(countShown()).toBe("2 of 3 kept");
      });
      expect(noticeShown()).toBeNull();
    });
  });

  describe("a look's picture", () => {
    it("asks the game to put the look on, by its place in the album, oldest first", async () => {
      const { user, wear } = await renderAlbum();

      await user.click(lookButton(CANDLE));

      expect(wear.mock.calls).toEqual([[1]]);
    });

    it("says the look is on from the page, only once the game has closed the album", async () => {
      const { user } = await renderAlbum();
      const changes = noteChanges();

      await user.click(lookButton(PLAIN));
      await screen.findAllByText("Look on.", { selector: "fz-announcer" });

      expect(changes).toEqual(["album closed", "page says Look on."]);
    });
  });

  describe("a look's Delete", () => {
    it("asks first, saying what is lost", async () => {
      const { user } = await renderAlbum();

      await user.click(deleteButton(0));

      expect(
        await screen.findByRole("alertdialog", { name: "Delete this look?" }),
      ).toHaveAccessibleDescription("You can't get it back.");
    });

    it("asks the game to delete the look on a yes, by its place in the album, oldest first", async () => {
      const { user, delete: deleted } = await renderAlbum();

      await deleteShownAt(user, 1, "Delete");

      expect({ asked: deleted.mock.calls, shown: looksShown() }).toEqual({
        asked: [[1]],
        shown: [BOW, PLAIN].map((look) => look.words),
      });
    });

    it("says the look is deleted, and how many the album keeps now", async () => {
      const { user } = await renderAlbum();

      await deleteShownAt(user, 0, "Delete");

      expect(
        await saidInAlbum("Look deleted. 2 of 4 kept."),
      ).toBeInTheDocument();
    });

    it("says nothing where the game keeps the look", async () => {
      const { user, delete: deleted } = await renderAlbum({ deletes: false });

      await deleteShownAt(user, 0, "Delete");

      await vi.waitFor(() => {
        expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      });
      expect({
        asked: deleted.mock.calls,
        shown: looksShown(),
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({
        asked: [[2]],
        shown: [BOW, CANDLE, PLAIN].map((look) => look.words),
        said: "",
      });
    });

    it("keeps the look on a Cancel, and says nothing", async () => {
      const { user, delete: deleted } = await renderAlbum();

      await deleteShownAt(user, 0, "Cancel");

      expect({
        asked: deleted.mock.calls.length,
        shown: looksShown(),
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({
        asked: 0,
        shown: [BOW, CANDLE, PLAIN].map((look) => look.words),
        said: "",
      });
    });

    it.each([
      ["the newest", 0, [PLAIN, CANDLE, BOW], CANDLE.words],
      ["one between", 1, [PLAIN, CANDLE, BOW], PLAIN.words],
      ["the oldest", 2, [PLAIN, CANDLE, BOW], CANDLE.words],
      ["the only one", 0, [PLAIN], "Keep this look"],
    ])(
      "puts the focus on the look shown in its place once %s is deleted, or the one before, or Keep this look",
      async (_, shownAt, kept, focused) => {
        const { user } = await renderAlbum({ kept });

        await deleteShownAt(user, shownAt, "Delete");

        await vi.waitFor(() => {
          expect(
            within(album()).getByRole("button", { name: focused }),
          ).toHaveFocus();
        });
      },
    );
  });

  it.each([
    [
      "Close",
      (user: UserEvent) =>
        user.click(within(album()).getByRole("button", { name: "Close" })),
    ],
    ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
  ])("asks to close on %s", async (_, close) => {
    const { user, closed } = await renderAlbum();

    await close(user);

    expect({
      asked: closed.mock.calls.length,
      open: screen.queryByRole("dialog"),
    }).toEqual({ asked: 1, open: null });
  });
});
