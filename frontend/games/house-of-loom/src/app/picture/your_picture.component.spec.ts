import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { collectErrors } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { PICTURE_HANDOFF, type PictureHandoff } from "@fz/ui/picture";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { decorWords } from "../../rules/house/decor_words";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Look } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { lookOf } from "../../testing/looks";
import { painted } from "../../testing/painted";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES } from "../../view/colors/palette";
import { FEEL } from "../../view/moment/feel";
import type { OnStage } from "../../view/stage/stage_view";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_HOUSE_ART } from "../tokens";
import type { TakenPicture } from "./picture_opening";
import {
  PAINT_FAILED_WORDS,
  YourPictureComponent,
} from "./your_picture.component";

/** A coral fuzzball in a sun hat, on the beach. */
const BEACH = lookOf({ dye: "coral", hat: "sunHat", backdrop: "beach" });

/** The same fuzzball, standing in the parlor. */
const IN_THE_PARLOR = lookOf({
  dye: "coral",
  hat: "sunHat",
  backdrop: "room:parlor",
});

/** The parlor being decorated, the same fuzzball standing small in it. */
const DECORATING: OnStage = {
  kind: "room",
  room: "parlor",
  decor: NEW_HOUSE.parlor,
  look: BEACH,
};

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
  private made = 0;

  /** @param sheet Whether the browser has a share sheet. */
  constructor(private readonly sheet = true) {}

  canShare(): boolean {
    return this.sheet;
  }

  share(): Promise<void> {
    return Promise.resolve();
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
    page: fixture.componentInstance,
    handoff,
    settle: () => fixture.whenStable(),
  };
}

/** How long after a picture is taken its print rises, as its moment's flash is over. */
const PRINT_AFTER_MS = FEEL.flashMs;

/** Takes a picture of a look on the stage, or of what else stands on it, now, its print rising as the flash is over. */
function take(page: PicturePageComponent, on: Look | OnStage = BEACH): void {
  page.taken.set({
    on: "kind" in on ? on : { kind: "look", look: on, house: NEW_HOUSE },
    printsAtMs: Date.now() + PRINT_AFTER_MS,
  });
}

/** Renders the page with time standing still, takes a picture of a look, lets it be painted, and lets the time pass until its print rises. */
async function renderShown(handoff?: FakeHandoff): Promise<RenderedPage> {
  const rendered = await renderPage(handoff);
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  take(rendered.page);
  TestBed.tick();
  await painted();
  await vi.advanceTimersByTimeAsync(PRINT_AFTER_MS);
  TestBed.tick();
  return rendered;
}

/** Returns Your picture where it is open. */
function card(): HTMLElement {
  return screen.getByRole("dialog", { name: "Your picture" });
}

describe("YourPictureComponent", () => {
  it("shows nothing while no picture is taken", async () => {
    await renderPage();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("waits for its print to rise", async () => {
    const { page } = await renderPage();
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    take(page);
    TestBed.tick();
    await painted();
    await vi.advanceTimersByTimeAsync(PRINT_AFTER_MS - 1);
    TestBed.tick();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows nothing of a picture put away while it is painted", async () => {
    const { page } = await renderPage();
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    take(page);
    TestBed.tick();

    page.taken.set(null);
    TestBed.tick();
    await painted();
    await vi.advanceTimersByTimeAsync(PRINT_AFTER_MS);
    TestBed.tick();

    expect([screen.queryByRole("dialog"), page.closes]).toEqual([null, 0]);
  });

  it("shows Your picture as its print rises, saying its size and that it was made on this device", async () => {
    await renderShown();

    expect(card()).toHaveAccessibleDescription(
      "600 by 600, made on this device",
    );
  });

  it("shows the stage as it stood, its alt the stage's line", async () => {
    await renderShown();

    expect(within(card()).getByRole("img")).toHaveAccessibleName(
      lookWords(BEACH),
    );
  });

  it("saves the picture, painted 600 by 600, as the game's file", async () => {
    const { handoff } = await renderShown();
    vi.useRealTimers();

    await userEvent.click(
      within(card()).getByRole("button", { name: "Save picture" }),
    );

    const [download] = handoff.downloads;
    expect([download?.name, await download?.blob?.text()]).toEqual([
      "house-of-loom.png",
      "600x600",
    ]);
  });

  it("offers Share where the browser's share sheet takes the picture", async () => {
    await renderShown();

    expect(
      within(card()).getByRole("button", { name: "Share" }),
    ).toBeInTheDocument();
  });

  it("offers no Share where the browser has no share sheet", async () => {
    await renderShown(new FakeHandoff(false));

    expect(
      within(card()).queryByRole("button", { name: "Share" }),
    ).not.toBeInTheDocument();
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

  it("asks to close at Close", async () => {
    const { page } = await renderShown();
    vi.useRealTimers();

    await userEvent.click(
      within(card()).getByRole("button", { name: "Close" }),
    );

    expect([page.closes, screen.queryByRole("dialog")]).toEqual([1, null]);
  });

  it("shows a look in a room once the house's drawings arrive", async () => {
    const { page, settle } = await renderPage();

    take(page, IN_THE_PARLOR);
    await settle();

    await vi.waitFor(() => {
      expect(card()).toBeVisible();
    }, CHUNK_WAIT);
  });

  it("shows a room being decorated, the fuzzball standing in it, its alt the room and then the look", async () => {
    const { page, settle } = await renderPage();

    take(page, DECORATING);
    await settle();

    await vi.waitFor(() => {
      expect(within(card()).getByRole("img")).toHaveAccessibleName(
        `${decorWords("parlor", NEW_HOUSE.parlor)} ${lookWords(BEACH)}`,
      );
    }, CHUNK_WAIT);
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
