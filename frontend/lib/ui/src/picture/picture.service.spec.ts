import { TestBed } from "@angular/core/testing";
import { PICTURE_HANDOFF, type PictureHandoff, PictureService } from ".";

/** How the player answers the share sheet, or that the browser has none. */
type Sheet = "shares" | "puts away" | "refuses" | "none";

/** A download the fake browser began: the file's name and what its URL held. */
interface Download {
  readonly name: string;
  readonly blob: Blob | undefined;
}

/** Says how a fake browser behaves. */
interface FakeBrowser {
  /** How its share sheet answers, `shares` unless given. */
  readonly sheet?: Sheet;
  /** Whether its links download, as they do unless told not to. */
  readonly downloads?: boolean;
  /** Whether it gives a blob a URL, as it does unless told not to. */
  readonly urls?: boolean;
}

/**
 * Stands in for the browser's share sheet, object URLs and downloads, and
 * keeps what it was handed.
 */
class FakeHandoff implements PictureHandoff {
  /** Each blob given a URL and not let go, by its URL. */
  readonly held = new Map<string, Blob>();
  readonly downloads: Download[] = [];
  readonly shared: ShareData[] = [];
  private readonly sheet: Sheet;
  private readonly downloadsWork: boolean;
  private readonly urlsWork: boolean;
  private made = 0;

  constructor({
    sheet = "shares",
    downloads = true,
    urls = true,
  }: FakeBrowser = {}) {
    this.sheet = sheet;
    this.downloadsWork = downloads;
    this.urlsWork = urls;
  }

  /** Takes pictures alone, as a sheet takes only the kinds of file it knows. */
  canShare(data: ShareData): boolean {
    return (
      this.sheet !== "none" &&
      (data.files ?? []).every((file) => file.type.startsWith("image/"))
    );
  }

  share(data: ShareData): Promise<void> {
    if (this.sheet === "none")
      throw new TypeError("navigator.share is not a function");
    this.shared.push(data);
    switch (this.sheet) {
      case "shares":
        return Promise.resolve();
      case "puts away":
        return Promise.reject(new DOMException("Put away", "AbortError"));
      case "refuses":
        return Promise.reject(new DOMException("No press", "NotAllowedError"));
    }
  }

  urlFor(blob: Blob): string {
    if (!this.urlsWork) throw new Error("Out of memory for URLs");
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

/** A picture, as a game paints one. */
const PICTURE = new Blob(["a picture"], { type: "image/png" });

/** Returns the service over a fake browser. */
function serviceOver(handoff: FakeHandoff): PictureService {
  TestBed.configureTestingModule({
    providers: [{ provide: PICTURE_HANDOFF, useValue: handoff }],
  });
  return TestBed.inject(PictureService);
}

describe("PictureService", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe("canShare", () => {
    it("says the sheet takes a picture where the browser shares it", () => {
      const pictures = serviceOver(new FakeHandoff());

      const shareable = pictures.canShare(
        new File([PICTURE], "picture.png", { type: "image/png" }),
      );

      expect(shareable).toBe(true);
    });

    it("says the sheet takes no file the browser won't share", () => {
      const pictures = serviceOver(new FakeHandoff());

      const shareable = pictures.canShare(
        new File(["<p>"], "picture.html", { type: "text/html" }),
      );

      expect(shareable).toBe(false);
    });

    it("says the sheet takes nothing where the browser has none", () => {
      const pictures = serviceOver(new FakeHandoff({ sheet: "none" }));

      const shareable = pictures.canShare(
        new File([PICTURE], "picture.png", { type: "image/png" }),
      );

      expect(shareable).toBe(false);
    });
  });

  describe("save", () => {
    it("downloads the picture under its name, and says it was saved", async () => {
      const browser = new FakeHandoff();
      const pictures = serviceOver(browser);

      const outcome = await pictures.save(PICTURE, "picture.png");

      expect(outcome).toBe("saved");
      expect(browser.downloads).toEqual([
        { name: "picture.png", blob: PICTURE },
      ]);
    });

    it("keeps the picture's URL while the browser may still read it", async () => {
      vi.useFakeTimers();
      const browser = new FakeHandoff();
      const pictures = serviceOver(browser);

      await pictures.save(PICTURE, "picture.png");
      vi.advanceTimersByTime(59_999);

      expect([...browser.held.values()]).toEqual([PICTURE]);
    });

    it("lets go of the picture's URL a minute after", async () => {
      vi.useFakeTimers();
      const browser = new FakeHandoff();
      const pictures = serviceOver(browser);

      await pictures.save(PICTURE, "picture.png");
      vi.advanceTimersByTime(60_000);

      expect(browser.held.size).toBe(0);
    });

    it("lets go of every URL it keeps once the app is gone", async () => {
      vi.useFakeTimers();
      const browser = new FakeHandoff();
      const pictures = serviceOver(browser);
      await pictures.save(PICTURE, "picture.png");
      await pictures.save(PICTURE, "picture-2.png");

      TestBed.resetTestingModule();

      expect(browser.held.size).toBe(0);
    });

    it("says it failed where the browser won't download", async () => {
      const pictures = serviceOver(new FakeHandoff({ downloads: false }));

      const outcome = await pictures.save(PICTURE, "picture.png");

      expect(outcome).toBe("failed");
    });

    it("says it failed where the browser won't give the picture a URL", async () => {
      const browser = new FakeHandoff({ urls: false });
      const pictures = serviceOver(browser);

      const outcome = await pictures.save(PICTURE, "picture.png");

      expect({ outcome, downloads: browser.downloads }).toEqual({
        outcome: "failed",
        downloads: [],
      });
    });

    it("lets go at once of the URL of a download that failed", async () => {
      const browser = new FakeHandoff({ downloads: false });
      const pictures = serviceOver(browser);

      await pictures.save(PICTURE, "picture.png");

      expect(browser.held.size).toBe(0);
    });
  });

  describe("share", () => {
    it("hands the sheet the picture as a file under its name, with its title", async () => {
      const browser = new FakeHandoff();
      const pictures = serviceOver(browser);

      await pictures.share(PICTURE, "picture.png", "A picture");

      const [data] = browser.shared;
      const [file] = data?.files ?? [];
      expect(data?.title).toBe("A picture");
      expect({ name: file?.name, type: file?.type }).toEqual({
        name: "picture.png",
        type: "image/png",
      });
      expect(await file?.text()).toBe("a picture");
    });

    it.each([
      ["shares", "shared"],
      ["puts away", "cancelled"],
      ["refuses", "failed"],
      ["none", "failed"],
    ] as const)(
      "says what happened where the sheet %s: %s",
      async (sheet, outcome) => {
        const pictures = serviceOver(new FakeHandoff({ sheet }));

        const happened = await pictures.share(
          PICTURE,
          "picture.png",
          "A picture",
        );

        expect(happened).toBe(outcome);
      },
    );
  });
});
