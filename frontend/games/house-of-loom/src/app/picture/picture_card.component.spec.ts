import { Component, input, linkedSignal, output } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { PICTURE_HANDOFF, type PictureHandoff } from "@fz/ui/picture";
import { render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import {
  type HandedPicture,
  PictureCardComponent,
} from "./picture_card.component";

/** How the player answers the share sheet, or that the browser has none. */
type Sheet = "shares" | "puts away" | "refuses" | "none";

/** A download the fake browser began: the file's name and what its link held. */
interface Download {
  readonly name: string;
  readonly blob: Blob | undefined;
}

/**
 * Stands in for the browser's share sheet, object links and downloads, as
 * `PictureService` and the card reach them, and keeps what it was handed.
 */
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

/** A picture of the made-up cake, as a game paints one. */
const CAKE: HandedPicture = {
  blob: new Blob(["a cake"], { type: "image/png" }),
  alt: "A lemon cake on a tray, with a cherry.",
  fileName: "cake.png",
};

/** Another picture of the made-up cake. */
const OTHER_CAKE: HandedPicture = {
  blob: new Blob(["another cake"], { type: "image/png" }),
  alt: "A vanilla cake on a plate.",
  fileName: "cake.png",
};

/**
 * Hosts the card as a game does, in a made-up cake shop's words, its
 * picture the host's own, put away as the card asks, and hands on the
 * card's asking to close, for a spec to see.
 */
@Component({
  imports: [PictureCardComponent],
  template: `
    <app-picture-card
      [picture]="picture()"
      heading="Your cake"
      line="400 by 400, baked on this device"
      caption="The Cake Shop"
      (closed)="close()"
    />
  `,
})
class CakeShopComponent {
  /** The picture handed to the card, until the card asks to close. */
  readonly handed = input.required<HandedPicture | null>();
  readonly closed = output();

  protected readonly picture = linkedSignal(() => this.handed());

  protected close(): void {
    this.closed.emit();
    this.picture.set(null);
  }
}

/** What a spec gets back from hosting the card. */
interface HostedCard {
  readonly fixture: ComponentFixture<CakeShopComponent>;
  readonly user: UserEvent;
  readonly closed: ReturnType<typeof vi.fn>;
}

/** Hosts the card over a fake browser, handed {@link CAKE} unless told otherwise. */
async function renderCard(
  handoff: FakeHandoff,
  handed: HandedPicture | null = CAKE,
): Promise<HostedCard> {
  const closed = vi.fn();
  const { fixture } = await render(CakeShopComponent, {
    inputs: { handed },
    on: { closed },
    providers: [{ provide: PICTURE_HANDOFF, useValue: handoff }],
  });
  return { fixture, user: userEvent.setup(), closed };
}

/** Returns the card's dialog. */
function card(): HTMLElement {
  return screen.getByRole("dialog", { name: "Your cake" });
}

/**
 * Waits for what a press set going to settle, the sheet's answer, the
 * service's and the card's, each a promise after the last, and for the page
 * to show it.
 */
async function settled(
  fixture: ComponentFixture<CakeShopComponent>,
): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

/** Presses one of the card's buttons, by its name. */
async function press(user: UserEvent, name: string): Promise<void> {
  await user.click(within(card()).getByRole("button", { name }));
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

describe("PictureCardComponent", () => {
  it("stays shut while it holds no picture", async () => {
    await renderCard(new FakeHandoff(), null);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is named by the game's heading, and described by its line", async () => {
    await renderCard(new FakeHandoff());

    expect(card()).toHaveAccessibleDescription(
      "400 by 400, baked on this device",
    );
  });

  it("shows the picture by what it shows, from a link of its own, over its caption", async () => {
    const handoff = new FakeHandoff();
    await renderCard(handoff);

    const print = within(card()).getByRole("figure");
    const picture = within(print).getByRole("img", { name: CAKE.alt });
    expect({
      shows: handoff.held.get(picture.getAttribute("src") ?? ""),
      caption: print.textContent.trim(),
    }).toEqual({ shows: CAKE.blob, caption: "The Cake Shop" });
  });

  describe("Save picture", () => {
    it("downloads the picture under its file's name", async () => {
      const handoff = new FakeHandoff();
      const { user } = await renderCard(handoff);

      await press(user, "Save picture");

      expect(handoff.downloads).toEqual([
        { name: "cake.png", blob: CAKE.blob },
      ]);
    });

    it.each([
      ["saved", true, "Picture saved"],
      ["not saved", false, "Couldn't save the picture"],
    ])("shows and says the picture is %s", async (_, downloads, words) => {
      const { user } = await renderCard(new FakeHandoff("shares", downloads));

      await press(user, "Save picture");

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
      await renderCard(new FakeHandoff(sheet));

      expect(
        within(card()).queryAllByRole("button", { name: "Share" }),
      ).toHaveLength(shares);
    });

    it("hands the sheet the picture under its file's name, titled by the caption", async () => {
      const handoff = new FakeHandoff();
      const { user } = await renderCard(handoff);

      await press(user, "Share");

      expect(
        handoff.shared.map(({ files, title }) => ({
          files: (files ?? []).map(({ name, type }) => ({ name, type })),
          title,
        })),
      ).toEqual([
        {
          files: [{ name: "cake.png", type: "image/png" }],
          title: "The Cake Shop",
        },
      ]);
    });

    it.each([
      ["shared", "shares", "Picture shared"],
      ["not shared", "refuses", "Couldn't share the picture"],
    ] as const)("shows and says the picture is %s", async (_, sheet, words) => {
      const { user } = await renderCard(new FakeHandoff(sheet));

      await press(user, "Share");

      expect(await toldInCard(words)).toEqual({
        shown: words,
        said: words,
      });
    });

    it("shows and says nothing where the player puts the sheet away", async () => {
      const { fixture, user } = await renderCard(new FakeHandoff("puts away"));

      await press(user, "Share");
      await settled(fixture);

      expect({
        shown: within(card())
          .getAllByRole("paragraph")
          .map((paragraph) => paragraph.textContent),
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ shown: ["400 by 400, baked on this device"], said: "" });
    });
  });

  it("shows nothing of what became of a picture once handed another", async () => {
    const { fixture, user } = await renderCard(new FakeHandoff());
    await press(user, "Save picture");
    await toldInCard("Picture saved");

    fixture.componentRef.setInput("handed", OTHER_CAKE);
    await fixture.whenStable();

    expect({
      picture: within(card()).getByRole("img").getAttribute("alt"),
      notice: within(card()).queryByText("Picture saved", { selector: "p" }),
    }).toEqual({ picture: OTHER_CAKE.alt, notice: null });
  });

  it.each([
    ["handed another", OTHER_CAKE, [OTHER_CAKE.blob]],
    ["put away", null, []],
  ])("lets go of a picture's link once %s", async (_, handed, held) => {
    const handoff = new FakeHandoff();
    const { fixture } = await renderCard(handoff);

    fixture.componentRef.setInput("handed", handed);
    await fixture.whenStable();

    expect([...handoff.held.values()]).toEqual(held);
  });

  it("lets go of its picture's link as it goes", async () => {
    const handoff = new FakeHandoff();
    const { fixture } = await renderCard(handoff);

    fixture.destroy();

    expect(handoff.held.size).toBe(0);
  });

  it.each([
    ["Close", (user: UserEvent) => press(user, "Close")],
    ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
  ])("asks to close on %s", async (_, close) => {
    const { user, closed } = await renderCard(new FakeHandoff());

    await close(user);

    expect({
      asked: closed.mock.calls.length,
      open: screen.queryByRole("dialog"),
    }).toEqual({ asked: 1, open: null });
  });
});
