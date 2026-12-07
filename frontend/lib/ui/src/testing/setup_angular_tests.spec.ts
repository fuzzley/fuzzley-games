import { InjectionToken } from "@angular/core";
import { TestBed, getTestBed } from "@angular/core/testing";
import { configure, getConfig } from "@testing-library/dom";
import { setupAngularTests } from "./setup_angular_tests";

/** Saves a property descriptor on an object and restores it when the test finishes. */
function restoreProperty(target: object, key: PropertyKey): void {
  const saved = Object.getOwnPropertyDescriptor(target, key);
  onTestFinished(() => {
    if (saved === undefined) {
      Reflect.deleteProperty(target, key);
    } else {
      Object.defineProperty(target, key, saved);
    }
  });
}

describe("setupAngularTests", () => {
  it("installs a default no-match matchMedia stub", () => {
    const query = window.matchMedia("(max-width: 700px)");
    const listener = (): void => {};

    query.addEventListener("change", listener);
    query.removeEventListener("change", listener);
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Angular CDK's BreakpointObserver still calls legacy listeners.
    query.addListener(listener);
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Angular CDK's BreakpointObserver still calls legacy listeners.
    query.removeListener(listener);

    expect({
      matches: query.matches,
      media: query.media,
      onchange: query.onchange,
      dispatched: query.dispatchEvent(new Event("change")),
    }).toEqual({
      matches: false,
      media: "(max-width: 700px)",
      onchange: null,
      dispatched: false,
    });
  });

  it("installs the dialog polyfill by default", () => {
    expect(typeof HTMLDialogElement.prototype.showModal).toBe("function");
  });

  it("leaves document.fonts absent by default", () => {
    expect("fonts" in document).toBe(false);
  });

  it("registers jest-dom matchers", () => {
    const node = document.createElement("div");
    document.body.append(node);
    onTestFinished(() => {
      node.remove();
    });

    expect(node).toBeInTheDocument();
  });

  it("installs matchMedia when the window lacks one", () => {
    restoreProperty(window, "matchMedia");
    Reflect.deleteProperty(window, "matchMedia");
    getTestBed().resetTestEnvironment();

    setupAngularTests({ dialogs: false });

    expect(window.matchMedia("(prefers-color-scheme: dark)").matches).toBe(
      false,
    );
  });

  it("keeps an existing matchMedia stub in place", () => {
    restoreProperty(window, "matchMedia");
    const custom = (): MediaQueryList => ({ matches: true }) as MediaQueryList;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: custom,
    });
    getTestBed().resetTestEnvironment();

    setupAngularTests({ dialogs: false });

    expect(Object.getOwnPropertyDescriptor(window, "matchMedia")?.value).toBe(
      custom,
    );
  });

  it("skips installing the dialog polyfill when dialogs is false", () => {
    restoreProperty(HTMLDialogElement.prototype, "showModal");
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    getTestBed().resetTestEnvironment();

    setupAngularTests({ dialogs: false });

    expect(typeof HTMLDialogElement.prototype.showModal).toBe("undefined");
  });

  it("stubs document.fonts as ready when fonts is true", async () => {
    restoreProperty(document, "fonts");
    getTestBed().resetTestEnvironment();

    setupAngularTests({ dialogs: false, fonts: true });

    expect(document.fonts.check("16px Figtree")).toBe(true);
    await expect(document.fonts.load("16px Figtree")).resolves.toEqual([]);
  });

  it("raises Testing Library's asyncUtilTimeout to 3 s", () => {
    const prior = getConfig().asyncUtilTimeout;
    onTestFinished(() => {
      configure({ asyncUtilTimeout: prior });
    });
    configure({ asyncUtilTimeout: 1_000 });
    getTestBed().resetTestEnvironment();

    setupAngularTests({ dialogs: false });

    expect(getConfig().asyncUtilTimeout).toBe(3_000);
  });

  describe("with per-test providers", () => {
    const FRESH = new InjectionToken<object>("FRESH");
    const seen = new Set<object>();

    // `beforeEach` must register during describe collection; resetting here
    // lets `setupAngularTests` re-initialize the TestBed that `test-setup.ts`
    // already initialized when the file loaded.
    getTestBed().resetTestEnvironment();
    setupAngularTests({
      dialogs: false,
      providers: () => [{ provide: FRESH, useValue: {} }],
    });

    it("provides what the factory returns", () => {
      const value = TestBed.inject(FRESH);

      expect(seen.has(value)).toBe(false);
      seen.add(value);
    });

    it("calls the provider factory fresh for another test", () => {
      const value = TestBed.inject(FRESH);

      expect(seen.has(value)).toBe(false);
      seen.add(value);
    });
  });
});
