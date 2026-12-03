import { installObjectUrls } from "./object_urls";

/** A picture's file, as a game makes one. */
const FILE = new File(["a picture"], "picture.png", { type: "image/png" });

/** Returns `URL`'s own functions that make and let go of object URLs, as a setup may give them, or undefined for each it lacks. */
function ownLinks(): (PropertyDescriptor | undefined)[] {
  return [
    Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
    Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
  ];
}

/** Gives `URL` links of its own, as a setup such as headless Phaser's does, until the test finishes, and returns them as {@link ownLinks} reads them. */
function standInLinks(): (PropertyDescriptor | undefined)[] {
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: (): string => "blob:http://localhost/the-page's",
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    writable: true,
    value: (): void => undefined,
  });
  onTestFinished(() => {
    Reflect.deleteProperty(URL, "createObjectURL");
    Reflect.deleteProperty(URL, "revokeObjectURL");
  });
  return ownLinks();
}

describe("installObjectUrls", () => {
  it("makes a link for each blob, holding the blob by it", () => {
    const held = installObjectUrls();

    const url = URL.createObjectURL(FILE);

    expect([...held]).toEqual([[url, FILE]]);
  });

  it("lets go of a link revoked", () => {
    const held = installObjectUrls();
    const kept = URL.createObjectURL(FILE);
    const gone = URL.createObjectURL(FILE);

    URL.revokeObjectURL(gone);

    expect([...held.keys()]).toEqual([kept]);
  });

  it("never makes one link twice, though one was let go", () => {
    installObjectUrls();
    const first = URL.createObjectURL(FILE);
    URL.revokeObjectURL(first);

    const second = URL.createObjectURL(FILE);

    expect(second).not.toBe(first);
  });

  it("takes its links away once the test finishes, where the page had none", () => {
    const before = ownLinks();
    // Registered before the helper's cleanup, so it runs after it.
    onTestFinished(() => {
      expect(ownLinks()).toEqual(before);
    });

    installObjectUrls();
  });

  it("gives the page back links of its own once the test finishes", () => {
    const pages = standInLinks();
    // Registered before the helper's cleanup, so it runs after it.
    onTestFinished(() => {
      expect(ownLinks()).toEqual(pages);
    });

    installObjectUrls();
  });
});
