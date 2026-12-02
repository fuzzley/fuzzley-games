import { TestBed } from "@angular/core/testing";
import { PICTURE_HANDOFF } from "./picture_handoff";

/** A link the page clicked: where it led, the name it saved under, and whether it was in the page. */
interface LinkClick {
  readonly href: string;
  readonly download: string;
  readonly inPage: boolean;
}

/** Each link the page clicked in a test. */
let linkClicks: LinkClick[];

/** Keeps a link's click, which jsdom can't follow. */
function onLinkClick(event: MouseEvent): void {
  if (!(event.target instanceof HTMLAnchorElement)) return;
  const { href, download, isConnected } = event.target;
  linkClicks.push({ href, download, inPage: isConnected });
  event.preventDefault();
}

/**
 * Gives the page a share sheet that takes files, and returns what it was
 * handed, until the test finishes.
 */
function installShare(): ShareData[] {
  const shared: ShareData[] = [];
  Object.defineProperty(navigator, "canShare", {
    configurable: true,
    value: (data: ShareData): boolean => (data.files ?? []).length > 0,
  });
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: (data: ShareData): Promise<void> => {
      shared.push(data);
      return Promise.resolve();
    },
  });
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, "canShare");
    Reflect.deleteProperty(navigator, "share");
  });
  return shared;
}

/**
 * Gives the page the object URLs jsdom lacks, and returns those not yet let
 * go, by their blobs, until the test finishes.
 */
function installObjectUrls(): Map<string, Blob> {
  const held = new Map<string, Blob>();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: (blob: Blob): string => {
      const url = `blob:http://localhost/${String(held.size + 1)}`;
      held.set(url, blob);
      return url;
    },
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: (url: string) => held.delete(url),
  });
  onTestFinished(() => {
    Reflect.deleteProperty(URL, "createObjectURL");
    Reflect.deleteProperty(URL, "revokeObjectURL");
  });
  return held;
}

/** A picture's file, as a game shares one. */
const FILE = new File(["a picture"], "picture.png", { type: "image/png" });

describe("PICTURE_HANDOFF", () => {
  beforeEach(() => {
    linkClicks = [];
    window.addEventListener("click", onLinkClick);
  });

  afterEach(() => {
    window.removeEventListener("click", onLinkClick);
  });

  it("says the sheet takes nothing where the browser has none", () => {
    const handoff = TestBed.inject(PICTURE_HANDOFF);

    expect(handoff.canShare({ files: [FILE] })).toBe(false);
  });

  it("asks the browser's sheet whether it takes something", () => {
    installShare();
    const handoff = TestBed.inject(PICTURE_HANDOFF);

    expect(handoff.canShare({ files: [FILE] })).toBe(true);
  });

  it("hands the browser's sheet what is shared", async () => {
    const shared = installShare();
    const handoff = TestBed.inject(PICTURE_HANDOFF);

    await handoff.share({ files: [FILE], title: "A picture" });

    expect(shared).toEqual([{ files: [FILE], title: "A picture" }]);
  });

  it("makes and lets go of the browser's object URLs", () => {
    const held = installObjectUrls();
    const handoff = TestBed.inject(PICTURE_HANDOFF);
    const kept = handoff.urlFor(FILE);
    const gone = handoff.urlFor(FILE);

    handoff.letGo(gone);

    expect([...held.keys()]).toEqual([kept]);
  });

  it("downloads through a link in the page, under the file's name", () => {
    const handoff = TestBed.inject(PICTURE_HANDOFF);

    handoff.download("blob:http://localhost/1", "picture.png");

    expect(linkClicks).toEqual([
      {
        href: "blob:http://localhost/1",
        download: "picture.png",
        inPage: true,
      },
    ]);
  });

  it("leaves no link behind", () => {
    const handoff = TestBed.inject(PICTURE_HANDOFF);

    handoff.download("blob:http://localhost/1", "picture.png");

    expect(document.querySelector("a")).toBeNull();
  });
});
