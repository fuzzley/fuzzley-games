import { holdFaceLoads } from "./face_loads";

/** Describes a page's own font loading, whose `check()` says every face is in, and which has a `ready`. */
interface OwnFonts {
  readonly load: () => Promise<FontFace[]>;
  readonly check: () => boolean;
  readonly ready: Promise<unknown>;
}

/**
 * Gives the page a font loading of its own, which says every face is in and
 * has a `ready`, and returns it. It is taken off once the test finishes,
 * after any cleanup registered after it, so a spec may read what that
 * cleanup left.
 */
function giveOwnFonts(): OwnFonts {
  const own: OwnFonts = {
    load: () => Promise.resolve([]),
    check: () => true,
    ready: Promise.resolve(),
  };
  Object.defineProperty(document, "fonts", { configurable: true, value: own });
  onTestFinished(() => {
    Reflect.deleteProperty(document, "fonts");
  });
  return own;
}

describe("holdFaceLoads", () => {
  it("keeps each face the page is asked to load, in turn", () => {
    const faces = holdFaceLoads();

    void document.fonts.load("700 16px Figtree");
    void document.fonts.load("400 16px Figtree");

    expect(faces.asked).toEqual(["700 16px Figtree", "400 16px Figtree"]);
  });

  it("holds a load until the spec loads it", async () => {
    const faces = holdFaceLoads();
    const settled = vi.fn();
    void document.fonts.load("700 16px Figtree").then(settled);
    await Promise.resolve();
    const before = settled.mock.calls.length;

    faces.load();
    await Promise.resolve();

    expect([before, settled.mock.calls.length]).toEqual([0, 1]);
  });

  it("fails a load held once the spec fails it", async () => {
    const faces = holdFaceLoads();
    const loading = document.fonts.load("700 16px Figtree");

    faces.fail();

    await expect(loading).rejects.toThrow("No such face.");
  });

  it("says a face held isn't in until the spec loads it, over a page's own that says every face is", () => {
    giveOwnFonts();
    const faces = holdFaceLoads();
    void document.fonts.load("700 16px Figtree");
    const held = document.fonts.check("700 16px Figtree");

    faces.load();

    expect([held, document.fonts.check("700 16px Figtree")]).toEqual([
      false,
      true,
    ]);
  });

  it("says a face that failed to load isn't in", async () => {
    const faces = holdFaceLoads();
    const loading = document.fonts.load("700 16px Figtree");

    faces.fail();
    await loading.catch(() => undefined);

    expect(document.fonts.check("700 16px Figtree")).toBe(false);
  });

  it("keeps the rest of the page's own font loading while it holds the loads", () => {
    const own = giveOwnFonts();

    holdFaceLoads();

    expect(document.fonts.ready).toBe(own.ready);
  });

  it("keeps what the page's own font loading takes from its prototype", () => {
    const ready = Promise.resolve();
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: Object.create({ ready }) as object,
    });
    onTestFinished(() => {
      Reflect.deleteProperty(document, "fonts");
    });

    holdFaceLoads();

    expect(document.fonts.ready).toBe(ready);
  });

  it("puts the page's own font loading back once the test finishes", () => {
    const own = giveOwnFonts();
    // Registered before the stand-in's cleanup, so it runs after it.
    onTestFinished(() => {
      expect(document.fonts).toBe(own);
    });

    holdFaceLoads();

    expect(document.fonts).not.toBe(own);
  });

  it("takes its font loading off a page that had none once the test finishes", () => {
    // Registered first, so it runs last, after the cleanup it checks.
    onTestFinished(() => {
      expect("fonts" in document).toBe(false);
    });

    holdFaceLoads();

    expect("fonts" in document).toBe(true);
  });
});
