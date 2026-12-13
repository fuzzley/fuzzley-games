import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { NOW } from "@fz/game-ui/stopwatch";
import { collectErrors } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { PICTURE_HANDOFF, type PictureHandoff } from "@fz/ui/picture";
import { render, screen, within } from "@testing-library/angular";
import type { UserEvent } from "@testing-library/user-event";
import { decorWords } from "../../rules/house/decor_words";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Look } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { lookOf } from "../../testing/looks";
import { printRisen } from "../../testing/painted";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { player, stopTime } from "../../testing/still_clock";
import { STAGE_ROLES } from "../../view/colors/palette";
import { FEEL } from "../../view/moment/feel";
import type { OnStage } from "../../view/stage/stage_view";
import { PageCoverService } from "../cover/page_cover.service";
import { HouseArtService } from "../pictures/house_art.service";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_HOUSE_ART } from "../tokens";
import type { TakenPicture } from "./picture_opening";
import {
  PAINT_FAILED_WORDS,
  YourPictureComponent,
} from "./your_picture.component";

/** A coral fuzzball in a sun hat, on the beach. */
const BEACH = lookOf({ dye: "coral", hat: "sunHat", backdrop: "beach" });

/** A gold fuzzball in a crown, on the plain backdrop. */
const CROWN = lookOf({ dye: "gold", hat: "crown" });

/** The coral fuzzball, standing in the parlor. */
const IN_THE_PARLOR = lookOf({
  dye: "coral",
  hat: "sunHat",
  backdrop: "room:parlor",
});

/** The parlor being decorated, the coral fuzzball standing small in it. */
const DECORATING: OnStage = {
  kind: "room",
  room: "parlor",
  decor: NEW_HOUSE.parlor,
  look: BEACH,
};

/** How the player answers the share sheet, or that the browser has none. */
type Sheet = "shares" | "puts away" | "refuses" | "none";

/** A download the fake browser began: the file's name and what its link held. */
interface Download {
  readonly name: string;
  readonly blob: Blob | undefined;
}

/** Stands in for the browser's share sheet, object links and downloads, keeping what it was handed. */
class FakeHandoff implements PictureHandoff {
  /** Each blob given a link and not let go, by its link. */
  readonly held = new Map<string, Blob>();
  readonly downloads: Download[] = [];
  readonly shared: ShareData[] = [];
  private made = 0;

  /**
   * @param sheet How its share sheet answers.
   * @param downloadsWork Whether its links download.
   */
  constructor(
    private readonly sheet: Sheet = "shares",
    private readonly downloadsWork = true,
  ) {}

  /** Takes pictures alone, as a sheet takes only the kinds of file it knows. */
  canShare(data: ShareData): boolean {
    return (
      this.sheet !== "none" &&
      (data.files ?? []).every((file) => file.type.startsWith("image/"))
    );
  }

  share(data: ShareData): Promise<void> {
    this.shared.push(data);
    switch (this.sheet) {
      case "shares":
        return Promise.resolve();
      case "puts away":
        return Promise.reject(new DOMException("Put away", "AbortError"));
      case "refuses":
      case "none":
        return Promise.reject(new DOMException("No press", "NotAllowedError"));
    }
  }

  urlFor(blob: Blob): string {
    const url = `blob:http://localhost/picture-${String(++this.made)}`;
    this.held.set(url, blob);
    return url;
  }

  letGo(url: string): void {
    this.held.delete(url);
  }

  download(url: string, name: string): void {
    if (!this.downloadsWork) throw new Error("No downloads here");
    this.downloads.push({ name, blob: this.held.get(url) });
  }
}

/** Hosts Your picture as the page does: a picture taken handed in, and put away as it asks to close. */
@Component({
  imports: [AnnouncerComponent, YourPictureComponent],
  template: `
    <fz-announcer />
    <app-your-picture [taken]="taken()" (closed)="close()" />
  `,
})
class PicturePageComponent {
  readonly taken = signal<TakenPicture | null>(null);
  closes = 0;

  protected close(): void {
    this.closes += 1;
    this.taken.set(null);
  }
}

/** Describes the page rendered, and what a spec does with it. */
interface RenderedPage {
  readonly fixture: ComponentFixture<PicturePageComponent>;
  readonly page: PicturePageComponent;
  readonly handoff: FakeHandoff;
  readonly settle: () => Promise<void>;
}

/** Renders the page on a page painted in a dark palette, the view's parts arrived, over a fake browser. */
async function renderPage(handoff = new FakeHandoff()): Promise<RenderedPage> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(PicturePageComponent, {
    providers: [{ provide: PICTURE_HANDOFF, useValue: handoff }],
  });
  await TestBed.inject(ViewKitService).arrived;
  return {
    fixture,
    page: fixture.componentInstance,
    handoff,
    settle: () => fixture.whenStable(),
  };
}

/** How long after a picture is taken its print rises, as its moment's flash is over. */
const PRINT_AFTER_MS = FEEL.flashMs;

/** Takes a picture of a look on the stage, or of what else stands on it, now on the game's clock, its print rising as the flash is over. */
function take(page: PicturePageComponent, on: Look | OnStage = BEACH): void {
  page.taken.set({
    on: "kind" in on ? on : { kind: "look", look: on, house: NEW_HOUSE },
    printsAtMs: TestBed.inject(NOW)() + PRINT_AFTER_MS,
  });
}

/** Renders the page with time standing still, takes a picture of a look, and lets it be painted and its print rise. */
async function renderShown(handoff?: FakeHandoff): Promise<RenderedPage> {
  const rendered = await renderPage(handoff);
  stopTime();
  take(rendered.page);
  await printRisen(rendered.settle, PRINT_AFTER_MS);
  return rendered;
}

/** Returns Your picture where it is open. */
function card(): HTMLElement {
  return screen.getByRole("dialog", { name: "Your picture" });
}

/** Presses one of the card's buttons, by its name. */
async function press(name: string): Promise<void> {
  await player().click(within(card()).getByRole("button", { name }));
}

/** Waits for the card to show some words and say them, and returns what it showed and said. */
async function toldInCard(
  words: string,
): Promise<{ shown: string; said: string }> {
  const said = await within(card()).findByText(words, {
    selector: "fz-announcer",
  });
  const shown = within(card()).getByText(words, { selector: "p" });
  return { shown: shown.textContent, said: said.textContent };
}

/** Lets pending microtasks and change detection settle while time stands still. */
async function settlePromises(settle: () => Promise<void>): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  TestBed.tick();
  await settle();
}

describe("YourPictureComponent", () => {
  it("shows nothing while no picture is taken", async () => {
    await renderPage();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("waits for its print to rise", async () => {
    const { page, settle } = await renderPage();
    stopTime();

    take(page);
    await printRisen(settle, PRINT_AFTER_MS - 1);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("waits to rise while the page is covered, as the settings are open", async () => {
    const { page, settle } = await renderPage();
    TestBed.inject(PageCoverService).cover(signal(true));
    stopTime();

    take(page);
    await printRisen(settle, PRINT_AFTER_MS);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("rises as the page is uncovered, the settings closed", async () => {
    const { page, settle } = await renderPage();
    const settings = signal(true);
    TestBed.inject(PageCoverService).cover(settings);
    stopTime();
    take(page);
    await printRisen(settle, PRINT_AFTER_MS);

    settings.set(false);
    await settle();

    expect(card()).toBeVisible();
  });

  it("shows nothing of a picture put away while it is painted", async () => {
    const { page, settle } = await renderPage();
    stopTime();
    take(page);
    TestBed.tick();

    page.taken.set(null);
    await printRisen(settle, PRINT_AFTER_MS);

    expect([screen.queryByRole("dialog"), page.closes]).toEqual([null, 0]);
  });

  it("shows Your picture as its print rises, saying its size and that it was made on this device", async () => {
    await renderShown();

    expect(card()).toHaveAccessibleDescription(
      "600 by 600, made on this device",
    );
  });

  it("shows the picture by what it shows, from a link of its own, over the game's caption", async () => {
    const { handoff } = await renderShown();

    const print = within(card()).getByRole("figure");
    const picture = within(print).getByRole("img", { name: lookWords(BEACH) });
    const painted = handoff.held.get(picture.getAttribute("src") ?? "");
    expect({
      painted: [painted?.type, await painted?.text()],
      caption: print.textContent.trim(),
    }).toEqual({
      painted: ["image/png", "600x600"],
      caption: "Liana's House of Loom",
    });
  });

  describe("Save picture", () => {
    it("saves the picture, painted 600 by 600, as the game's file", async () => {
      const { handoff } = await renderShown();

      await press("Save picture");

      const [download] = handoff.downloads;
      expect([download?.name, await download?.blob?.text()]).toEqual([
        "house-of-loom.png",
        "600x600",
      ]);
    });

    it.each([
      ["saved", true, "Picture saved"],
      ["not saved", false, "Couldn't save the picture"],
    ])("shows and says the picture is %s", async (_, downloads, words) => {
      await renderShown(new FakeHandoff("shares", downloads));

      await press("Save picture");

      expect(await toldInCard(words)).toEqual({
        shown: words,
        said: words,
      });
    });
  });

  describe("Share", () => {
    it.each([
      ["offers Share where the browser's sheet takes the picture", "shares", 1],
      ["offers no Share where the browser has no sheet", "none", 0],
    ] as const)("%s", async (_, sheet, shares) => {
      await renderShown(new FakeHandoff(sheet));

      expect(
        within(card()).queryAllByRole("button", { name: "Share" }),
      ).toHaveLength(shares);
    });

    it("hands the sheet the picture under the game's file name, titled by the caption", async () => {
      const { handoff } = await renderShown();

      await press("Share");

      expect(
        handoff.shared.map(({ files, title }) => ({
          files: (files ?? []).map(({ name, type }) => ({ name, type })),
          title,
        })),
      ).toEqual([
        {
          files: [{ name: "house-of-loom.png", type: "image/png" }],
          title: "Liana's House of Loom",
        },
      ]);
    });

    it.each([
      ["shared", "shares", "Picture shared"],
      ["not shared", "refuses", "Couldn't share the picture"],
    ] as const)("shows and says the picture is %s", async (_, sheet, words) => {
      await renderShown(new FakeHandoff(sheet));

      await press("Share");

      expect(await toldInCard(words)).toEqual({
        shown: words,
        said: words,
      });
    });

    it("shows and says nothing where the player puts the sheet away", async () => {
      const { settle } = await renderShown(new FakeHandoff("puts away"));

      await press("Share");
      await settlePromises(settle);

      expect({
        shown: within(card())
          .getAllByRole("paragraph")
          .map((paragraph) => paragraph.textContent),
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ shown: ["600 by 600, made on this device"], said: "" });
    });
  });

  it("shows nothing of what became of a picture once another is taken", async () => {
    const { page, settle } = await renderShown();
    await press("Save picture");
    await toldInCard("Picture saved");

    take(page, CROWN);
    await printRisen(settle, PRINT_AFTER_MS);

    expect({
      picture: within(card()).getByRole("img").getAttribute("alt"),
      notice: within(card()).queryByText("Picture saved", { selector: "p" }),
    }).toEqual({ picture: lookWords(CROWN), notice: null });
  });

  it("lets go of a picture's link once another is taken", async () => {
    const { page, handoff, settle } = await renderShown();
    const [firstUrl] = handoff.held.keys();

    take(page, CROWN);
    await printRisen(settle, PRINT_AFTER_MS);

    expect({
      firstHeld: handoff.held.has(firstUrl ?? ""),
      heldCount: handoff.held.size,
    }).toEqual({ firstHeld: false, heldCount: 1 });
  });

  it("lets go of a picture's link once put away", async () => {
    const { page, handoff, settle } = await renderShown();

    page.taken.set(null);
    await settle();

    expect(handoff.held.size).toBe(0);
  });

  it("lets go of its picture's link as it goes", async () => {
    const { fixture, handoff } = await renderShown();

    fixture.destroy();

    expect(handoff.held.size).toBe(0);
  });

  it("rises as long as the feel has the print rise", async () => {
    const { settle } = await renderPage();

    await settle();

    expect(
      document
        .querySelector<HTMLElement>("app-your-picture")
        ?.style.getPropertyValue("--print-rise"),
    ).toBe(`${String(FEEL.printMs)}ms`);
  });

  it.each([
    [
      "Close",
      (user: UserEvent) =>
        user.click(within(card()).getByRole("button", { name: "Close" })),
    ],
    ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
  ])("asks to close on %s", async (_, close) => {
    const { page } = await renderShown();

    await close(player());

    expect([page.closes, screen.queryByRole("dialog")]).toEqual([1, null]);
  });

  it("shows a look in a room once the house's drawings arrive", async () => {
    const { page, settle } = await renderPage();
    stopTime();
    take(page, IN_THE_PARLOR);
    TestBed.tick();

    await TestBed.inject(HouseArtService).drawings();
    await printRisen(settle, PRINT_AFTER_MS);

    expect(card()).toBeVisible();
  });

  it("shows a room being decorated, the fuzzball standing in it, its alt the room and then the look", async () => {
    const { page, settle } = await renderPage();
    stopTime();
    take(page, DECORATING);
    TestBed.tick();

    await TestBed.inject(HouseArtService).drawings();
    await printRisen(settle, PRINT_AFTER_MS);

    expect(within(card()).getByRole("img")).toHaveAccessibleName(
      `${decorWords("parlor", NEW_HOUSE.parlor)} ${lookWords(BEACH)}`,
    );
  });

  it("says it couldn't make the picture where the house's drawings can't be loaded, and asks to close", async () => {
    const errors = collectErrors();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LOAD_HOUSE_ART,
          useValue: () => Promise.reject(new Error("offline")),
        },
      ],
    });
    const { page, settle } = await renderPage();

    take(page, IN_THE_PARLOR);
    await settle();

    await vi.waitFor(() => {
      expect(page.closes).toBe(1);
    });
    expect({
      said: TestBed.inject(AnnouncerService).message(),
      errors: errors.length,
    }).toEqual({ said: PAINT_FAILED_WORDS, errors: 1 });
  });

  it("says it couldn't make the picture where the canvas paints none, and asks to close", async () => {
    const errors = collectErrors();
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, "toBlob")
      .mockImplementation((callback) => {
        callback(null);
      });
    onTestFinished(() => {
      toBlob.mockRestore();
    });
    const { page, settle } = await renderPage();

    take(page);
    await settle();

    await vi.waitFor(() => {
      expect(page.closes).toBe(1);
    });
    expect({
      said: TestBed.inject(AnnouncerService).message(),
      errors: errors.length,
      dialog: screen.queryByRole("dialog"),
    }).toEqual({ said: PAINT_FAILED_WORDS, errors: 1, dialog: null });
  });
});
